(() => {
  if (window.__rustudioMetaBridgeLoaded) return;
  window.__rustudioMetaBridgeLoaded = true;

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const visible = element => !!(element && element.getClientRects().length);
  let processing = false;

  function findComposer() {
    const candidates = [
      ...document.querySelectorAll('[contenteditable="true"], textarea, [role="textbox"]')
    ].filter(visible);
    return candidates.find(el => {
      const label = [
        el.getAttribute("aria-label"),
        el.getAttribute("data-placeholder"),
        el.getAttribute("placeholder")
      ].filter(Boolean).join(" ").toLowerCase();
      return !label || /message|ask|prompt|type/.test(label);
    }) || candidates[candidates.length - 1];
  }

  function setComposerText(element, text) {
    element.focus();
    if (element.tagName === "TEXTAREA" || element.tagName === "INPUT") {
      const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value")?.set;
      if (setter) setter.call(element, text);
      else element.value = text;
      element.dispatchEvent(new Event("input", { bubbles: true }));
      element.dispatchEvent(new Event("change", { bubbles: true }));
    } else {
      element.textContent = text;
      element.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
    }
  }

  function findSendButton() {
    return [...document.querySelectorAll("button,[role=button]")].filter(visible).find(button => {
      const label = [button.getAttribute("aria-label"), button.getAttribute("title"), button.innerText]
        .filter(Boolean).join(" ").toLowerCase();
      return /send|submit/.test(label) && !/stop|cancel/.test(label);
    });
  }

  function visibleAssistantText() {
    const selectors = ['[data-testid*="message"]','[data-testid*="response"]','[class*="message"]','[class*="response"]','[role="article"]'];
    const nodes = [...new Set(selectors.flatMap(selector => [...document.querySelectorAll(selector)]))]
      .filter(visible)
      .map(node => (node.innerText || "").trim())
      .filter(text => text.length > 30);
    return nodes.length ? nodes[nodes.length - 1] : "";
  }

  async function sendPrompt(message) {
    if (processing) throw new Error("Meta AI is already processing another request. Wait for its reply.");
    processing = true;
    const { requestId, prompt } = message;
    try {
      const composer = findComposer();
      if (!composer) {
        throw new Error("Meta AI is not ready. Open its background tab once, sign in if needed, then return to Rustudio.");
      }
      const previousText = visibleAssistantText();
      setComposerText(composer, prompt);
      await sleep(400);
      const send = findSendButton();
      if (send) send.click();
      else composer.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true }));

      let lastText = "";
      let stableCount = 0;
      const started = Date.now();
      while (Date.now() - started < 120000) {
        await sleep(1200);
        const current = visibleAssistantText();
        if (current && current !== previousText && current === lastText) stableCount++;
        else stableCount = 0;
        lastText = current;
        if (current && current !== previousText && stableCount >= 3) {
          await browser.runtime.sendMessage({ type: "META_AI_REPLY", requestId, text: current });
          return;
        }
      }
      throw new Error("Timed out waiting for Meta AI. Check its tab and try again.");
    } catch (error) {
      await browser.runtime.sendMessage({ type: "META_AI_ERROR", requestId, error: error?.message || "Meta AI request failed." });
    } finally {
      processing = false;
    }
  }

  browser.runtime.onMessage.addListener(message => {
    if (!message || !message.type) return;
    if (message.type === "META_AI_PING") return Promise.resolve({ ready: true });
    if (message.type === "META_AI_SEND") return sendPrompt(message).then(() => ({ accepted: true }));
  });
})();
