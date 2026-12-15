let rustudioTabId = null;

async function sendToRustudio(message) {
  if (rustudioTabId == null) return;
  try {
    await browser.tabs.sendMessage(rustudioTabId, message);
  } catch (_) {
    // The Rustudio tab may have been closed or reloaded.
  }
}

browser.runtime.onMessage.addListener(async (message, sender) => {
  if (!message || !message.type) return;

  if (message.type === "RUSTUDIO_META_REQUEST") {
    rustudioTabId = sender.tab?.id ?? rustudioTabId;
    const tabs = await browser.tabs.query({
      url: ["https://www.meta.ai/*", "https://meta.ai/*"]
    });

    if (!tabs.length) {
      await sendToRustudio({
        type: "RUSTUDIO_META_ERROR",
        requestId: message.requestId,
        error: "Open https://www.meta.ai/ in another Firefox tab and sign in first."
      });
      return;
    }

    const target = tabs.find(tab => tab.active) || tabs[0];

    try {
      // Firefox Android can occasionally miss a declarative content-script
      // injection. Inject on demand before sending the request.
      try {
        await browser.tabs.sendMessage(target.id, { type: "META_AI_PING" });
      } catch (_) {
        await browser.tabs.executeScript(target.id, {
          file: "meta-bridge.js",
          runAt: "document_idle"
        });
      }

      await browser.tabs.sendMessage(target.id, {
        type: "META_AI_SEND",
        requestId: message.requestId,
        prompt: message.prompt
      });
    } catch (error) {
      await sendToRustudio({
        type: "RUSTUDIO_META_ERROR",
        requestId: message.requestId,
        error: "Firefox could not inject or reach the Meta AI bridge. Reload the Meta AI tab, check extension site permissions, and try again. Details: " + (error?.message || "unknown error")
      });
    }
    return;
  }

  if (message.type === "META_AI_REPLY" || message.type === "META_AI_ERROR") {
    await sendToRustudio({
      type: message.type === "META_AI_REPLY" ? "RUSTUDIO_META_REPLY" : "RUSTUDIO_META_ERROR",
      requestId: message.requestId,
      text: message.text,
      error: message.error
    });
  }
});
