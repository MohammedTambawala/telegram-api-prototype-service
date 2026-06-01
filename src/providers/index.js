const telegramBot = require("./telegramBot");

const providers = new Map([[telegramBot.name, telegramBot]]);

function getProvider(name = "telegram-bot") {
  const provider = providers.get(name);
  if (!provider) {
    const error = new Error(`Unsupported messaging provider '${name}'.`);
    error.statusCode = 400;
    throw error;
  }
  return provider;
}

module.exports = {
  getProvider,
  providers: Array.from(providers.keys())
};
