const fs = require("fs");
const path = require("path");

function loadDotEnv(filePath = path.join(process.cwd(), ".env")) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separator = trimmed.indexOf("=");
    if (separator === -1) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadDotEnv();

const config = {
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || "0.0.0.0",
  baseUrl: process.env.BASE_URL || "http://localhost:3000",
  logDir: process.env.LOG_DIR || "logs",
  maxEvents: Number(process.env.MAX_EVENTS || 200),
  telegram: {
    apiBaseUrl: process.env.TELEGRAM_API_BASE_URL || "https://api.telegram.org",
    botToken: process.env.TELEGRAM_BOT_TOKEN || "",
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET || ""
  }
};

function publicConfigStatus() {
  return {
    port: config.port,
    baseUrl: config.baseUrl,
    telegram: {
      apiBaseUrl: config.telegram.apiBaseUrl,
      hasBotToken: Boolean(config.telegram.botToken),
      verifiesWebhookSecret: Boolean(config.telegram.webhookSecret),
      webhookPath: "/webhook/telegram"
    }
  };
}

module.exports = {
  config,
  publicConfigStatus
};
