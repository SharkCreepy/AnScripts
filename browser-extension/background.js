let rustudioTabId = null;
let metaTabId = null;
let requestQueue = Promise.resolve();

const META_URLS = ["https://www.meta.ai/*", "https://meta.ai/*"];

async function sendToRustudio(message) {
  if (rustudioTabId == null) return;
  try { await browser.tabs.sendMessage(rustudioTabId, message); } catch (_) {}
}

function waitForTabLoad(tabId) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      browser.tabs.onUpdated.removeListener(onUpdated);
      reject(new Error("Meta AI took too long to load."));
    }, 45000);
    function onUpdated(id, changeInfo) {
      if (id === tabId && changeInfo.status === "complete") {
        clearTimeout(timeout);
        browser.tabs.onUpdated.removeListener(onUpdated);
        resolve();
      }
    }
    browser.tabs.onUpdated.addListener(onUpdated);
  });
}

async function getOrCreateMetaTab() {
  let tab = null;
  if (metaTabId != null) {
    try { tab = await browser.tabs.get(metaTabId); } catch (_) { metaTabId = null; }
  }
  if (!tab) {
    const tabs = await browser.tabs.query({ url: META_URLS });
    tab = tabs[0] || null;
  }
  if (!tab) {
    tab = await browser.tabs.create({ url: "https://www.meta.ai/", active: false });
    metaTabId = tab.id;
    await waitForTabLoad(tab.id);
  } else {
    metaTabId = tab.id;
  }
  return tab;
}

async function ensureMetaBridge(tabId) {
  try {
    const result = await browser.tabs.sendMessage(tabId, { type: "META_AI_PING" });
    if (result && result.ready === true) return;
  } catch (_) {}
  await browser.tabs.executeScript(tabId, { file: "meta-bridge.js", runAt: "document_idle" });
  const result = await browser.tabs.sendMessage(tabId, { type: "META_AI_PING" });
  if (!result || result.ready !== true) throw new Error("Meta AI bridge did not initialize in the background tab.");
}

async function handleRequest(message, sender) {
  rustudioTabId = sender.tab?.id ?? rustudioTabId;
  const tab = await getOrCreateMetaTab();
  await ensureMetaBridge(tab.id);
  await browser.tabs.sendMessage(tab.id, {
    type: "META_AI_SEND",
    requestId: message.requestId,
    prompt: message.prompt
  });
}

browser.runtime.onMessage.addListener((message, sender) => {
  if (!message || !message.type) return;

  if (message.type === "RUSTUDIO_META_REQUEST") {
    requestQueue = requestQueue.then(() => handleRequest(message, sender)).catch(async error => {
      await sendToRustudio({
        type: "RUSTUDIO_META_ERROR",
        requestId: message.requestId,
        error: error?.message || "Could not start the Meta AI background tab."
      });
    });
    return Promise.resolve({ queued: true });
  }

  if (message.type === "META_AI_REPLY" || message.type === "META_AI_ERROR") {
    sendToRustudio({
      type: message.type === "META_AI_REPLY" ? "RUSTUDIO_META_REPLY" : "RUSTUDIO_META_ERROR",
      requestId: message.requestId,
      text: message.text,
      error: message.error
    });
    return Promise.resolve({ received: true });
  }
});
