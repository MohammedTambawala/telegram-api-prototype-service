const http = require("http");
const { config, publicConfigStatus } = require("./config");
const { router } = require("./http");
const logger = require("./logger");

const server = http.createServer(router);

server.listen(config.port, config.host, () => {
  logger.info("Telegram API prototype service started", {
    url: `http://localhost:${config.port}`,
    host: config.host,
    config: publicConfigStatus()
  });
});

process.on("SIGINT", () => {
  logger.info("Shutting down service");
  server.close(() => process.exit(0));
});
