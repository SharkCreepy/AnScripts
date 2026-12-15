let rustudioTabId = null;

browser.runtime.onMessage.addListener(async (message, sender) => {
  if (!message || !message.type) return;

  if (message.type === "RUSTUDIO_META_REQUEST") {
    rustudioTabId = sender.tab?.id ?? rustudioTabId;
    const tabs = await browser.tabs.query({ url: ["https://www.meta.ai/*", "https://meta.ai/*"] });
    if (!tabs.length) {
      if (rustudioTabId != null) browser.tabs.sendMessage(rustudioTabId, {
        type: "RUSTUDIO_META_ERROR",
        requestId: message.requestId,
        error: "Open Meta AI in another Firefox tab and sign in first."
      });
      return;
    }
    const target = tabs.find(tab => tab.active) || tabs[0];
    try {
      await browser.tabs.sendMessage(target.id, {
        type: "META_AI_SEND",
        requestId: message.requestId,
        prompt: message.prompt
      });
    } catch (error) {
      if (rustudioTabId != null) browser.tabs.sendMessage(rustudioTabId, {
        type: "RUSTUDIO_META_ERROR",
        requestId: message.requestId,
        error: "Could not reach the Meta AI tab. Reload it and try again."
      });
    }
  }

  if (message.type === "META_AI_REPLY" || message.type === "META_AI_ERROR") {
    if (rustudioTabId != null) {
      browser.tabs.sendMessage(rustudioTabId, {
        type: message.type === "META_AI_REPLY" ? "RUSTUDIO_META_REPLY" : "RUSTUDIO_META_ERROR",
        requestId: message.requestId,
        text: message.text,
        error: message.error
      });
    }
  }
});