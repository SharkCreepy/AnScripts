(() => {
  if (window.__rustudioMetaChatInstalled) return;
  window.__rustudioMetaChatInstalled = true;
  const style = document.createElement("style");
  style.textContent = "#rustudio-chat-status{display:inline-flex;align-items:center;gap:6px;font:11px system-ui;padding:4px 8px;margin:0 0 6px 2px;border:1px solid #8885;border-radius:20px;opacity:.8;background:var(--surface-background,transparent);color:var(--primary-text,inherit)}#rustudio-chat-status i{width:7px;height:7px;border-radius:50%;background:#d97706}#rustudio-chat-status[data-on=true] i{background:#16a34a}";
  document.documentElement.appendChild(style);
  const status = document.createElement("div");
  status.id = "rustudio-chat-status";
  status.innerHTML = "<i></i><span>Rustudio disconnected</span>";
  let connected = false, busy = false, bypass = false;
  let activePath = null, activeName = null, originalSource = "";
  let proposedSource = "", proposedPath = "";
  async function message(data) { return browser.runtime.sendMessage(data); }
  async function tool(name, args) {
    const r = await message({type:"RUSTUDIO_MCP_TOOL",name,args});
    if (!r || !r.ok) throw new Error(r && r.error || "Rustudio MCP request failed");
    return r.result;
  }
  function textFrom(result) {
    return (result && result.content || []).filter(x => x.type === "text").map(x => x.text).join("\n");
  }
  function parseTree(result) {
    const raw = textFrom(result);
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
      return parsed.items || parsed.instances || parsed.results || parsed.scripts || [];
    } catch (_) { return []; }
  }
  function sourceFrom(result) {
    let value = textFrom(result);
    value = value.replace(/^-- [^\n]+ \(\d+ lines?\)\n/, "");
    return value.split("\n").map(line => line.replace(/^\s*\d+\t/, "")).join("\n");
  }
  async function refreshStatus() {
    try {
      const r = await message({type:"RUSTUDIO_MCP_STATUS"});
      connected = !!(r && r.connected);
      status.dataset.on = connected ? "true" : "false";
      status.lastChild.textContent = connected ? "Rustudio connected" : "Rustudio disconnected";
    } catch (_) {
      connected = false;
      status.dataset.on = "false";
      status.lastChild.textContent = "Rustudio disconnected";
    }
  }
  function findComposer() {
    const nodes = Array.from(document.querySelectorAll('[contenteditable="true"],textarea,[role="textbox"]'))
      .filter(el => el.getClientRects().length && !status.contains(el));
    return nodes.length ? nodes[nodes.length - 1] : null;
  }
  function readComposer(el) {
    return el.tagName === "TEXTAREA" || el.tagName === "INPUT" ? el.value : el.innerText || el.textContent || "";
  }
  function writeComposer(el, value) {
    el.focus();
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
      el.dispatchEvent(new Event("input", {bubbles:true}));
    } else {
      el.replaceChildren(document.createTextNode(value));
      el.dispatchEvent(new InputEvent("input", {bubbles:true,inputType:"insertText",data:value}));
    }
  }
  function sendButton(form) {
    const root = form || document;
    return Array.from(root.querySelectorAll('button,[role="button"]')).filter(el => el.getClientRects().length)
      .find(el => /send|submit/i.test([el.getAttribute("aria-label"),el.getAttribute("title"),el.innerText].filter(Boolean).join(" ")) && !/stop|cancel/i.test(el.innerText || ""));
  }
  function isApplyRequest(text) {
    return /^(apply it|apply the change|apply this|yes apply|confirm apply|apply)$/i.test(text.trim());
  }
  function scriptQuery(text) {
    const named = text.match(/\b(?:script|module|localscript)\s+(?:named|called)\s+["']?([^"'\n.!?]+)["']?/i);
    if (named) return named[1].trim();
    const direct = text.match(/(?:search|find|open|read|load|edit|fix|change|update|modify)(?:\\s+for)?(?:\\s+my)?\\s+(.+?)\\s+script\\b/i);
    if (direct) return direct[1].replace(/\\b(the|a|an)\\b/gi, "").trim();
    return "";
  }
  function asksForScript(text) {
    return /\b(script|luau|roblox studio|rustudio)\b/i.test(text) &&
      /\b(search|find|open|read|load|edit|fix|change|update|modify|inspect|analy[sz]e)\b/i.test(text);
  }
  async function findScripts(query) {
    const args = {path:"game",class:"LuaSourceContainer",limit:200};
    if (query) args.name = query;
    const result = await tool("get_tree", args);
    return {items:parseTree(result), raw:textFrom(result)};
  }
  function pathOf(item) { return item.path || item.fullName || item.id || ""; }
  async function handleApply() {
    if (!proposedSource || !proposedPath) return "There is no reviewed script ready to apply. Ask me to edit a script first.";
    const latest = sourceFrom(await tool("get_source", {path:proposedPath}));
    if (latest !== originalSource) return "I did not apply the change: the Studio script changed since it was read. Ask me to read it again first.";
    await tool("set_source", {path:proposedPath,source:proposedSource});
    originalSource = proposedSource;
    proposedSource = "";
    return "Applied the reviewed script to Rustudio: " + proposedPath;
  }
  async function enrichPrompt(userText) {
    if (!connected) return userText;
    if (isApplyRequest(userText)) return userText + "\n\n[RUSTUDIO ACTION RESULT]\n" + await handleApply();
    if (!asksForScript(userText)) return userText;
    const query = scriptQuery(userText);
    const found = await findScripts(query);
    if (!found.items.length) {
      return userText + "\n\n[RUSTUDIO SEARCH RESULT]\n" + (found.raw || "No matching scripts found. The MCP tree response could not be parsed.");
    }
    const items = found.items.slice(0, 30);
    let chosen = null;
    if (query) chosen = items.find(x => (x.name || "").toLowerCase() === query.toLowerCase()) ||
      items.find(x => (x.name || "").toLowerCase().includes(query.toLowerCase()));
    if (!chosen && items.length === 1) chosen = items[0];
    if (!chosen) {
      return userText + "\n\n[RUSTUDIO SCRIPT SEARCH RESULTS]\n" +
        items.map(x => (x.name || "Script") + " [" + (x.className || x.class || "LuaSourceContainer") + "] — " + pathOf(x)).join("\n") +
        "\nAsk which one to open or edit. Do not invent a path.";
    }
    const path = pathOf(chosen);
    if (!path) return userText + "\n\n[RUSTUDIO RESULT]\nA matching script was found, but MCP did not provide its path.";
    const sourceResult = await tool("get_source", {path});
    const source = sourceFrom(sourceResult);
    if (!source) return userText + "\n\n[RUSTUDIO RESULT]\nFound " + path + " but could not extract its source.\n" + textFrom(sourceResult);
    activePath = path;
    activeName = chosen.name || path;
    originalSource = source;
    proposedPath = path;
    proposedSource = "";
    return userText + "\n\n[RUSTUDIO SCRIPT LOADED AUTOMATICALLY]\nPath: " + path +
      "\nName: " + activeName +
      "\n\nAnalyze the complete source below. Preserve unrelated behavior. If asked to change it, return the COMPLETE revised script in one fenced lua code block. Do not apply anything to Studio; wait until the user explicitly says apply it.\n\nCOMPLETE ORIGINAL SOURCE:\n```lua\n" + source + "\n```";
  }
  async function submitFrom(composer, form, originalEvent) {
    if (busy || bypass) return;
    const userText = readComposer(composer).trim();
    if (!userText || !connected) return;
    busy = true;
    if (originalEvent) {
      originalEvent.preventDefault();
      originalEvent.stopImmediatePropagation();
    }
    status.lastChild.textContent = "Rustudio working…";
    try {
      const enriched = await enrichPrompt(userText);
      writeComposer(composer, enriched);
      bypass = true;
      const button = sendButton(form);
      if (button) button.click();
      else composer.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",code:"Enter",bubbles:true}));
      setTimeout(() => { bypass = false; refreshStatus(); }, 1200);
    } catch (e) {
      status.lastChild.textContent = "Rustudio error: " + e.message;
      setTimeout(refreshStatus, 5000);
    } finally { busy = false; }
  }
  function captureAssistantDraft() {
    if (!activePath) return;
    const selectors = ['[data-testid*="message"]','[data-testid*="response"]','[class*="message"]','[class*="response"]','[role="article"]'];
    const nodes = Array.from(new Set(selectors.flatMap(s => Array.from(document.querySelectorAll(s)))))
      .filter(el => el.getClientRects().length && !status.contains(el))
      .map(el => (el.innerText || "").trim()).filter(t => t.length > 40);
    if (!nodes.length) return;
    const reply = nodes[nodes.length - 1];
    const match = reply.match(/```(?:lua|luau)?\s*([\s\S]*?)```/i);
    if (match && match[1].trim().length > 20) {
      proposedSource = match[1].trim();
      proposedPath = activePath;
      status.lastChild.textContent = "Draft ready · say “apply it” to approve";
    }
  }
  function mount() {
    const composer = findComposer();
    if (!composer) return;
    const form = composer.closest("form");
    const host = form && form.parentElement || composer.parentElement;
    if (host && status.parentElement !== host) host.insertBefore(status, form || composer);
  }
  document.addEventListener("click", event => {
    if (bypass || busy) return;
    const target = event.target.closest && event.target.closest('button,[role="button"]');
    if (!target || !/send|submit/i.test([target.getAttribute("aria-label"),target.getAttribute("title"),target.innerText].filter(Boolean).join(" "))) return;
    const composer = findComposer();
    if (composer) submitFrom(composer, composer.closest("form"), event);
  }, true);
  document.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || bypass || busy) return;
    const composer = findComposer();
    if (composer && (composer.contains(event.target) || composer === event.target))
      submitFrom(composer, composer.closest("form"), event);
  }, true);
  new MutationObserver(() => { mount(); captureAssistantDraft(); }).observe(document.documentElement,{childList:true,subtree:true});
  mount();
  refreshStatus();
  setInterval(refreshStatus, 15000);
})();