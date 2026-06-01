const fs = require("fs");
const path = require("path");
const { config } = require("./config");

function ensureLogDir() {
  fs.mkdirSync(path.resolve(config.logDir), { recursive: true });
}

function appendJsonLine(fileName, payload) {
  ensureLogDir();
  const filePath = path.join(config.logDir, fileName);
  const line = `${JSON.stringify({ at: new Date().toISOString(), ...payload })}\n`;
  fs.appendFileSync(filePath, line, "utf8");
}

function info(message, context = {}) {
  console.log(JSON.stringify({ level: "info", at: new Date().toISOString(), message, ...context }));
}

function warn(message, context = {}) {
  console.warn(JSON.stringify({ level: "warn", at: new Date().toISOString(), message, ...context }));
}

function error(message, context = {}) {
  console.error(JSON.stringify({ level: "error", at: new Date().toISOString(), message, ...context }));
}

module.exports = {
  appendJsonLine,
  info,
  warn,
  error
};
