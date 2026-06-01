const crypto = require("crypto");
const { config } = require("../config");
const logger = require("../logger");

const events = [];

function summarizeWebhookPayload(payload) {
  const message = payload?.message || payload?.edited_message || payload?.channel_post;
  const callbackQuery = payload?.callback_query;
  const chatMember = payload?.my_chat_member;

  if (message) {
    return {
      kind: "message",
      chatId: message.chat?.id,
      chatType: message.chat?.type,
      from: message.from?.username || message.from?.first_name || message.from?.id,
      text: message.text || message.caption || "",
      messageId: message.message_id
    };
  }

  if (callbackQuery) {
    return {
      kind: "callback_query",
      from: callbackQuery.from?.username || callbackQuery.from?.first_name || callbackQuery.from?.id,
      data: callbackQuery.data || "",
      messageId: callbackQuery.message?.message_id,
      chatId: callbackQuery.message?.chat?.id
    };
  }

  if (chatMember) {
    return {
      kind: "chat_member",
      chatId: chatMember.chat?.id,
      status: chatMember.new_chat_member?.status
    };
  }

  return {
    kind: "telegram_update",
    updateId: payload?.update_id
  };
}

function addWebhookEvent({ payload, headers }) {
  const event = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    summary: summarizeWebhookPayload(payload),
    headers,
    payload
  };

  events.unshift(event);
  if (events.length > config.maxEvents) {
    events.length = config.maxEvents;
  }

  logger.appendJsonLine("webhooks.jsonl", event);
  return event;
}

function listEvents() {
  return events;
}

function clearEvents() {
  events.length = 0;
}

module.exports = {
  addWebhookEvent,
  listEvents,
  clearEvents
};
