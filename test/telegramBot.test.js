const assert = require("node:assert/strict");
const test = require("node:test");
const telegramBot = require("../src/providers/telegramBot");

test("builds Telegram sendMessage payload", () => {
  const payload = telegramBot.buildMessage({
    chatId: "123456789",
    text: "Hello",
    disableLinkPreview: true,
    disableNotification: true
  });

  assert.deepEqual(payload, {
    chat_id: "123456789",
    text: "Hello",
    disable_notification: true,
    link_preview_options: {
      is_disabled: true
    }
  });
});

test("accepts legacy 'to' as chat id for simple API calls", () => {
  const payload = telegramBot.buildMessage({
    to: "123456789",
    text: "Hello"
  });

  assert.deepEqual(payload, {
    chat_id: "123456789",
    text: "Hello"
  });
});
