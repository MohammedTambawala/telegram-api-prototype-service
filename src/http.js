const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const { config, publicConfigStatus } = require("./config");
const logger = require("./logger");
const { getProvider, providers } = require("./providers");
const eventStore = require("./services/eventStore");

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(body, null, 2));
}

function sendText(res, statusCode, body) {
  res.writeHead(statusCode, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function sendStaticFile(res, filePath, contentType) {
  const content = fs.readFileSync(filePath);
  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": "no-store"
  });
  res.end(content);
}

function collectBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJson(req) {
  const rawBody = await collectBody(req);
  if (!rawBody.length) {
    return { rawBody, json: {} };
  }

  try {
    return { rawBody, json: JSON.parse(rawBody.toString("utf8")) };
  } catch {
    const error = new Error("Request body must be valid JSON.");
    error.statusCode = 400;
    throw error;
  }
}

async function handleWebhookEvent(req, res) {
  const provider = getProvider("telegram-bot");
  const { json } = await readJson(req);
  const secretHeader = req.headers["x-telegram-bot-api-secret-token"];
  const verification = provider.verifyWebhookSecret(secretHeader);

  if (!verification.verified) {
    logger.warn("Rejected Telegram webhook update", { reason: verification.reason });
    sendJson(res, 401, { ok: false, error: verification.reason });
    return;
  }

  const event = eventStore.addWebhookEvent({
    headers: {
      "user-agent": req.headers["user-agent"],
      "x-telegram-bot-api-secret-token": secretHeader ? "present" : "missing"
    },
    payload: json
  });

  logger.info("Received Telegram webhook update", event.summary);
  sendJson(res, 200, { ok: true, eventId: event.id, secret: verification });
}

async function handleSend(req, res) {
  const { json } = await readJson(req);
  const provider = getProvider(json.provider || "telegram-bot");
  const result = await provider.sendMessage(json);
  sendJson(res, 200, { ok: true, provider: provider.name, result });
}

async function handleTelegramMe(res) {
  const result = await getProvider("telegram-bot").getMe();
  sendJson(res, 200, { ok: true, result });
}

async function handleWebhookInfo(res) {
  const result = await getProvider("telegram-bot").getWebhookInfo();
  sendJson(res, 200, { ok: true, result });
}

async function handleSetWebhook(req, res) {
  const { json } = await readJson(req);
  const result = await getProvider("telegram-bot").setWebhook({
    url: json.url,
    secretToken: json.secretToken || config.telegram.webhookSecret,
    dropPendingUpdates: json.dropPendingUpdates
  });
  sendJson(res, 200, { ok: true, result });
}

async function handleDeleteWebhook(req, res) {
  const { json } = await readJson(req);
  const result = await getProvider("telegram-bot").deleteWebhook({
    dropPendingUpdates: json.dropPendingUpdates
  });
  sendJson(res, 200, { ok: true, result });
}

function notFound(res) {
  sendJson(res, 404, { ok: false, error: "Not found" });
}

function errorResponse(res, error) {
  const statusCode = error.statusCode || 500;
  const body = {
    ok: false,
    error: error.message || "Unexpected error"
  };

  if (error.details) {
    body.details = error.details;
  }

  logger.error("Request failed", { statusCode, error: body.error });
  sendJson(res, statusCode, body);
}

async function router(req, res) {
  const url = new URL(req.url, config.baseUrl);
  const method = req.method.toUpperCase();

  try {
    if (method === "GET" && url.pathname === "/") {
      sendStaticFile(res, path.join(process.cwd(), "public", "index.html"), "text/html; charset=utf-8");
      return;
    }

    if (method === "GET" && url.pathname === "/public/app.css") {
      sendStaticFile(res, path.join(process.cwd(), "public", "app.css"), "text/css; charset=utf-8");
      return;
    }

    if (method === "GET" && url.pathname === "/public/app.js") {
      sendStaticFile(res, path.join(process.cwd(), "public", "app.js"), "application/javascript; charset=utf-8");
      return;
    }

    if (method === "GET" && url.pathname === "/health") {
      sendJson(res, 200, { ok: true, providers, config: publicConfigStatus() });
      return;
    }

    if (method === "POST" && url.pathname === "/api/send") {
      await handleSend(req, res);
      return;
    }

    if (method === "GET" && url.pathname === "/api/telegram/me") {
      await handleTelegramMe(res);
      return;
    }

    if (method === "GET" && url.pathname === "/api/telegram/webhook") {
      await handleWebhookInfo(res);
      return;
    }

    if (method === "POST" && url.pathname === "/api/telegram/webhook") {
      await handleSetWebhook(req, res);
      return;
    }

    if (method === "DELETE" && url.pathname === "/api/telegram/webhook") {
      await handleDeleteWebhook(req, res);
      return;
    }

    if (method === "GET" && url.pathname === "/api/events") {
      sendJson(res, 200, { ok: true, events: eventStore.listEvents() });
      return;
    }

    if (method === "POST" && url.pathname === "/api/events/clear") {
      eventStore.clearEvents();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === "GET" && url.pathname === "/webhook/telegram") {
      sendJson(res, 200, {
        ok: true,
        message: "Telegram webhook endpoint is ready. Telegram sends updates here with POST after setWebhook."
      });
      return;
    }

    if (method === "POST" && url.pathname === "/webhook/telegram") {
      await handleWebhookEvent(req, res);
      return;
    }

    notFound(res);
  } catch (error) {
    errorResponse(res, error);
  }
}

module.exports = {
  router
};
