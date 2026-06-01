# Telegram API Prototype Service

Small prototype service for Phase 4:

- Send Telegram messages through the Telegram Bot API.
- Receive Telegram webhook updates.
- Log and display incoming updates.
- Configure credentials with environment variables.
- Set, check, and delete the Telegram webhook from the dashboard.
- Include sample requests and webhook payloads.

The flow is simple: create a bot with BotFather, put the bot token in `.env`, start the app, and tell Telegram your public webhook URL.

## 1. Create A Telegram Bot

1. Open Telegram.
2. Search for `@BotFather`.
3. Send:

```text
/newbot
```

4. Follow BotFather's prompts.
5. Copy the bot token. It looks like:

```text
123456789:AAExampleTokenText
```

Keep this token private.

## 2. Configure The App

Copy `.env.example` to `.env`:

```powershell
copy .env.example .env
```

If this project already had an older `.env` from the previous prototype, replace its contents with the Telegram variables below.

Edit `.env`:

```env
PORT=3000
HOST=0.0.0.0
BASE_URL=http://localhost:3000

TELEGRAM_BOT_TOKEN=your_botfather_token
TELEGRAM_API_BASE_URL=https://api.telegram.org
TELEGRAM_WEBHOOK_SECRET=choose_a_private_webhook_secret

LOG_DIR=logs
MAX_EVENTS=200
```

`TELEGRAM_WEBHOOK_SECRET` is optional but recommended. When set, Telegram sends it in the `X-Telegram-Bot-Api-Secret-Token` header and the app rejects webhook posts without the matching secret.

## 3. Run Locally

```powershell
npm start
```

Open:

```text
http://localhost:3000
```

Click **Check Bot** on the dashboard. If the token is correct, Telegram returns bot details.

## 4. Get Your Chat ID

For direct messages, the user must start the bot first:

1. Open your bot in Telegram.
2. Press **Start** or send any message.
3. If your webhook is already connected, the chat ID appears in **Incoming Updates**.

If you do not have the webhook connected yet, you can temporarily call Telegram's `getUpdates` in the browser:

```text
https://api.telegram.org/botYOUR_BOT_TOKEN/getUpdates
```

Look for:

```json
"chat": {
  "id": 123456789
}
```

Use that number as the dashboard **Chat ID**.

## 5. Send A Message

Dashboard:

1. Put the chat ID in **Chat ID or @username**.
2. Type a message.
3. Click **Send**.

PowerShell sample:

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:3000/api/send `
  -ContentType "application/json" `
  -Body (Get-Content samples/send-message.json -Raw)
```

Sample body:

```json
{
  "chatId": "123456789",
  "text": "Hello from the Telegram API prototype service",
  "disableLinkPreview": false,
  "disableNotification": false
}
```

## 6. Receive Messages With A Webhook

Telegram requires a public HTTPS webhook URL. `localhost` will not receive updates from Telegram directly.

For quick local testing:

1. Keep the app running:

```powershell
npm start
```

2. In another PowerShell window, start a tunnel:

```powershell
ngrok http 3000
```

3. Copy the public HTTPS URL, for example:

```text
https://example.ngrok-free.app
```

4. Open your dashboard at that ngrok URL:

```text
https://example.ngrok-free.app
```

5. In **Webhook Setup**, paste only the base URL:

```text
https://example.ngrok-free.app
```

6. Click **Set Webhook**.
7. Click **Status** to confirm Telegram saved:

```text
https://example.ngrok-free.app/webhook/telegram
```

Now send a message to your bot in Telegram. The update should appear in **Incoming Updates**.

## Deploy

This project can be deployed to any Node web host that supports public HTTPS.

### Render

1. Push this project to GitHub.
2. In Render, create a Blueprint or Web Service from the repo.
3. The included `render.yaml` provides the basic service settings.
4. Add these environment variables:

```text
TELEGRAM_BOT_TOKEN=your_botfather_token
TELEGRAM_WEBHOOK_SECRET=choose_a_private_webhook_secret
TELEGRAM_API_BASE_URL=https://api.telegram.org
HOST=0.0.0.0
```

5. Deploy.
6. Open the deployed dashboard.
7. Set the webhook with your deployed base URL:

```text
https://your-service.onrender.com
```

The app will register:

```text
https://your-service.onrender.com/webhook/telegram
```

### Docker

```powershell
docker build -t telegram-api-prototype .
docker run --env-file .env -p 3000:3000 telegram-api-prototype
```

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | Dashboard |
| `GET` | `/health` | Service/config status |
| `POST` | `/api/send` | Send a Telegram text message |
| `GET` | `/api/events` | Latest received webhook updates |
| `POST` | `/api/events/clear` | Clear in-memory updates |
| `GET` | `/api/telegram/me` | Check bot token with `getMe` |
| `GET` | `/api/telegram/webhook` | Check Telegram webhook status |
| `POST` | `/api/telegram/webhook` | Set Telegram webhook |
| `DELETE` | `/api/telegram/webhook` | Delete Telegram webhook |
| `GET` | `/webhook/telegram` | Human-readable endpoint status |
| `POST` | `/webhook/telegram` | Telegram webhook update receiver |

## Logs

Webhook updates are kept in memory for display and appended to:

```text
logs/webhooks.jsonl
```

Outbound send attempts are appended to:

```text
logs/sends.jsonl
```

Telegram API failures are appended to:

```text
logs/telegram-errors.jsonl
```

## Official References

- [Telegram Bot API](https://core.telegram.org/bots/api)
- [Telegram Bot API `sendMessage`](https://core.telegram.org/bots/api#sendmessage)
- [Telegram Bot API `setWebhook`](https://core.telegram.org/bots/api#setwebhook)
