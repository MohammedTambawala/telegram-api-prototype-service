const { config } = require("../config");
const logger = require("../logger");

function assertProviderConfigured() {
  if (!config.telegram.botToken) {
    const error = new Error("Missing Telegram configuration: TELEGRAM_BOT_TOKEN");
    error.statusCode = 400;
    throw error;
  }
}

function apiUrl(method) {
  return `${config.telegram.apiBaseUrl}/bot${config.telegram.botToken}/${method}`;
}

async function callTelegram(method, payload = {}) {
  assertProviderConfigured();

  const response = await fetch(apiUrl(method), {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const responseText = await response.text();
  let responseBody;
  try {
    responseBody = responseText ? JSON.parse(responseText) : null;
  } catch {
    responseBody = { raw: responseText };
  }

  const record = {
    provider: "telegram-bot",
    method,
    request: {
      url: apiUrl(method).replace(config.telegram.botToken, "<redacted>"),
      payload
    },
    response: {
      ok: response.ok && Boolean(responseBody?.ok),
      status: response.status,
      body: responseBody
    }
  };

  if (!record.response.ok) {
    logger.appendJsonLine("telegram-errors.jsonl", record);
    const error = new Error(`Telegram API ${method} failed.`);
    error.statusCode = response.status || 502;
    error.details = responseBody;
    throw error;
  }

  return record.response;
}

function buildMessage(input) {
  const chatId = input.chatId || input.chat_id || input.to;
  const text = input.text || input.message;

  if (!chatId || !text) {
    const error = new Error("Telegram text messages require 'chatId' and 'text'.");
    error.statusCode = 400;
    throw error;
  }

  const payload = {
    chat_id: chatId,
    text
  };

  if (input.disableNotification) {
    payload.disable_notification = true;
  }

  if (input.disableLinkPreview) {
    payload.link_preview_options = {
      is_disabled: true
    };
  }

  return payload;
}

async function sendMessage(input) {
  const payload = buildMessage(input);
  const response = await callTelegram("sendMessage", payload);

  logger.appendJsonLine("sends.jsonl", {
    provider: "telegram-bot",
    method: "sendMessage",
    request: { payload },
    response
  });

  return response;
}

async function getMe() {
  return callTelegram("getMe");
}

async function getWebhookInfo() {
  return callTelegram("getWebhookInfo");
}

async function setWebhook({ url, secretToken, dropPendingUpdates = false }) {
  if (!url || !url.startsWith("https://")) {
    const error = new Error("Telegram webhook URL must be a public HTTPS URL.");
    error.statusCode = 400;
    throw error;
  }

  const payload = {
    url,
    drop_pending_updates: Boolean(dropPendingUpdates),
    allowed_updates: ["message", "edited_message", "callback_query", "my_chat_member"]
  };

  if (secretToken) {
    payload.secret_token = secretToken;
  }

  return callTelegram("setWebhook", payload);
}

async function deleteWebhook({ dropPendingUpdates = false } = {}) {
  return callTelegram("deleteWebhook", {
    drop_pending_updates: Boolean(dropPendingUpdates)
  });
}

function verifyWebhookSecret(headerValue) {
  if (!config.telegram.webhookSecret) {
    return { verified: true, skipped: true };
  }

  if (headerValue !== config.telegram.webhookSecret) {
    return { verified: false, reason: "Telegram webhook secret token mismatch." };
  }

  return { verified: true };
}

module.exports = {
  name: "telegram-bot",
  buildMessage,
  sendMessage,
  getMe,
  getWebhookInfo,
  setWebhook,
  deleteWebhook,
  verifyWebhookSecret
};
