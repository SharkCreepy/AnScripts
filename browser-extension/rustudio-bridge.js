(() => {
  if (window.__rustudioMetaBridgeLoaded) return;
  window.__rustudioMetaBridgeLoaded = true;

  window.addEventListener("message", event => {
    if (event.source !== window || event.origin !== location.origin) return;
    const data = event.data;
    if (!data || data.source !== "RUSTUDIO_AI" || data.type !== "SEND_TO_META_AI") return;

    browser.runtime.sendMessage({
      type: "RUSTUDIO_META_REQUEST",
      requestId: data.requestId,
      prompt: data.prompt
    }).catch(error => {
      window.postMessage({
        source: "RUSTUDIO_META_EXTENSION",
        type: "META_ERROR",
        requestId: data.requestId,
        error: error.message || "Extension communication failed."
      }, location.origin);
    });
  });

  browser.runtime.onMessage.addListener(message => {
    if (!message || !message.type || !message.type.startsWith("RUSTUDIO_META_")) return;
    window.postMessage({
      source: "RUSTUDIO_META_EXTENSION",
      type: message.type === "RUSTUDIO_META_REPLY" ? "META_REPLY" : "META_ERROR",
      requestId: message.requestId,
      text: message.text,
      error: message.error
    }, location.origin);
  });
})();