const statusEl = document.querySelector("#status");
const form = document.querySelector("#sendForm");
const sendResult = document.querySelector("#sendResult");
const eventsEl = document.querySelector("#events");
const webhookResult = document.querySelector("#webhookResult");

function pretty(value) {
  return JSON.stringify(value, null, 2);
}

async function loadHealth() {
  const response = await fetch("/health");
  const data = await response.json();
  const tg = data.config.telegram;
  const ready = tg.hasBotToken;
  statusEl.className = `status ${ready ? "ok" : "warn"}`;
  statusEl.textContent = ready
    ? "Ready: Telegram bot token loaded"
    : "Config needed: Telegram bot token";
}

function renderEvents(events) {
  if (!events.length) {
    eventsEl.innerHTML = '<div class="empty">No webhook payloads received yet.</div>';
    return;
  }

  eventsEl.innerHTML = events
    .map((event) => {
      const title = event.summary.kind || "event";
      const detail = event.summary.text || event.summary.status || event.summary.data || "";
      return `
        <article class="event">
          <div class="eventMeta">
            <span class="badge">${title}</span>
            <time>${event.receivedAt}</time>
          </div>
          ${detail ? `<p>${detail}</p>` : ""}
          <pre class="eventPayload">${pretty(event.payload)}</pre>
        </article>
      `;
    })
    .join("");
}

async function loadEvents() {
  const response = await fetch("/api/events");
  const data = await response.json();
  renderEvents(data.events || []);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  sendResult.textContent = "Sending...";

  const body = {
    chatId: document.querySelector("#chatId").value.trim(),
    text: document.querySelector("#text").value.trim(),
    disableLinkPreview: document.querySelector("#disableLinkPreview").checked,
    disableNotification: document.querySelector("#disableNotification").checked
  };

  const response = await fetch("/api/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  const data = await response.json();
  sendResult.textContent = pretty(data);
});

function webhookUrlFromInput() {
  const base = document.querySelector("#publicUrl").value.trim().replace(/\/+$/, "");
  return `${base}/webhook/telegram`;
}

async function callJson(url, options = {}) {
  const response = await fetch(url, options);
  return response.json();
}

document.querySelector("#checkBot").addEventListener("click", async () => {
  webhookResult.textContent = "Checking bot...";
  webhookResult.textContent = pretty(await callJson("/api/telegram/me"));
});

document.querySelector("#webhookInfo").addEventListener("click", async () => {
  webhookResult.textContent = "Checking webhook...";
  webhookResult.textContent = pretty(await callJson("/api/telegram/webhook"));
});

document.querySelector("#setWebhook").addEventListener("click", async () => {
  webhookResult.textContent = "Setting webhook...";
  const body = {
    url: webhookUrlFromInput(),
    dropPendingUpdates: document.querySelector("#dropPendingUpdates").checked
  };
  webhookResult.textContent = pretty(
    await callJson("/api/telegram/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    })
  );
});

document.querySelector("#deleteWebhook").addEventListener("click", async () => {
  webhookResult.textContent = "Deleting webhook...";
  webhookResult.textContent = pretty(
    await callJson("/api/telegram/webhook", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dropPendingUpdates: document.querySelector("#dropPendingUpdates").checked
      })
    })
  );
});

document.querySelector("#refreshEvents").addEventListener("click", loadEvents);
document.querySelector("#clearEvents").addEventListener("click", async () => {
  await fetch("/api/events/clear", { method: "POST" });
  await loadEvents();
});

loadHealth();
loadEvents();
setInterval(loadEvents, 5000);
