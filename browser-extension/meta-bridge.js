(() => {
  if (window.__rustudioMetaChatInstalled) return;
  window.__rustudioMetaChatInstalled = true;

  const style = document.createElement("style");
  style.textContent = "#rustudio-chat-status{display:inline-flex;align-items:center;gap:6px;font:11px system-ui;padding:4px 8px;margin:0 0 6px 2px;border:1px solid #8885;border-radius:20px;opacity:.8;background:var(--surface-background,transparent);color:var(--primary-text,inherit)}#rustudio-chat-status i{width:7px;height:7px;border-radius:50%;background:#d97706}#rustudio-chat-status[data-on=true] i{background:#16a34a}";
  document.documentElement.appendChild(style);

  const status = document.createElement("div");
  status.id = "rustudio-chat-status";
  status.innerHTML = "<i></i><span>Rustudio disconnected</span>";

  let connected = false;
  let busy = false;
  let bypass = false;
  let approvalGranted = false;
  let lastProcessed = "";\n  let toolRounds = 0;
  let observerLock = false;
  const MAX_TOOL_ROUNDS = 6;
  const MAX_RESULT_CHARS = 60000;

  const sendRuntime = data => browser.runtime.sendMessage(data);
  const setStatus = value => { status.lastChild.textContent = value; };

  async function refreshStatus() {
    try {
      const r = await sendRuntime({type:"RUSTUDIO_MCP_STATUS"});
      connected = !!(r && r.connected);
      status.dataset.on = connected ? "true" : "false";
      if (!busy) setStatus(connected ? "Rustudio connected" : "Rustudio disconnected");
      window.__rustudioTools = r && r.tools || [];
    } catch (_) {
      connected = false;
      status.dataset.on = "false";
      if (!busy) setStatus("Rustudio disconnected");
      window.__rustudioTools = [];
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
    return Array.from(root.querySelectorAll('button,[role="button"]'))
      .filter(el => el.getClientRects().length)
      .find(el => /send|submit/i.test([el.getAttribute("aria-label"),el.getAttribute("title"),el.innerText].filter(Boolean).join(" ")) &&
        !/stop|cancel/i.test(el.innerText || ""));
  }

  async function submitPrompt(value) {
    const composer = findComposer();
    if (!composer) throw new Error("Meta AI message box was not found.");
    const form = composer.closest("form");
    writeComposer(composer, value);
    bypass = true;
    const button = sendButton(form);
    if (button) button.click();
    else composer.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",code:"Enter",bubbles:true}));
    setTimeout(() => { bypass = false; }, 1200);
  }

  function isApproval(text) {
    return /^(apply it|apply this|apply the changes?|yes,? apply|approve|confirm|go ahead and apply)$/i.test(text.trim());
  }

  function protocolPrompt(userText) {
    const tools = window.__rustudioTools || [];
    const catalog = tools.map(t => ({
      name:t.name,
      description:t.description || "",
      inputSchema:t.inputSchema || {type:"object",properties:{}}
    }));
    const approved = isApproval(userText);
    approvalGranted = approved;
    return userText +
      "\n\n[RUSTUDIO JSON BRIDGE — INTERNAL TOOL PROTOCOL]\n" +
      "You can operate the connected Roblox Studio through the Rustudio tools listed in this JSON catalog. " +
      "Use them for relevant Roblox Studio tasks, including searching and reading scripts, inspecting instances, properties, UI, parts, and other supported objects. " +
      "Do not assume a particular script name or hardcode a target. Discover the correct objects with available search/tree tools. " +
      "Only call tools that exist in the catalog and provide arguments matching their inputSchema. " +
      "When a tool is needed, respond with ONLY valid JSON in this exact shape: " +
      "{\"rustudio\":{\"calls\":[{\"tool\":\"exact_tool_name\",\"arguments\":{}}]}}. " +
      "After tool results are supplied, continue reasoning and make further calls if needed. " +
      "When finished, respond with ONLY valid JSON: {\"rustudio\":{\"done\":true,\"message\":\"normal user-facing answer\"}}. " +
      "For unrelated questions, do not call tools; answer normally. " +
      "Never claim an action succeeded unless its tool result confirms success. " +
      "Never call a mutating tool (write, set, update, create, delete, remove, publish, rename, move, or similar) unless the user has explicitly approved applying the change. " +
      "The extension independently enforces approval for mutating tool calls. " +
      (approvalGranted ? "The user has explicitly approved the pending change for this one operation.\n" : "No write approval has been granted.\n") +
      "TOOL CATALOG JSON:\n" + JSON.stringify(catalog);
  }

  function getAssistantNodes() {
    const selectors = ['[data-testid*="message"]','[data-testid*="response"]','[class*="message"]','[class*="response"]','[role="article"]'];
    return Array.from(new Set(selectors.flatMap(s => Array.from(document.querySelectorAll(s)))))
      .filter(el => el.getClientRects().length && !status.contains(el) && !el.closest("#rustudio-chat-status"));
  }

  function parseJsonReply(raw) {
    let candidate = raw.trim().replace(/^\`\`\`(?:json)?\s*/i,"").replace(/\s*\`\`\`$/,"").trim();
    if (!candidate.startsWith("{")) {
      const start = candidate.indexOf('{"rustudio"');
      if (start < 0) return null;
      candidate = candidate.slice(start);
    }
    const end = candidate.lastIndexOf("}");
    if (end < 0) return null;
    try {
      const parsed = JSON.parse(candidate.slice(0,end + 1));
      return parsed && parsed.rustudio ? parsed.rustudio : null;
    } catch (_) { return null; }
  }

  function stringifyLimited(value) {
    let out;
    try { out = JSON.stringify(value); } catch (_) { out = String(value); }
    return out.length > MAX_RESULT_CHARS ? out.slice(0,MAX_RESULT_CHARS) + "…[truncated]" : out;
  }

  function isMutatingTool(name) {
    return /(^|[_-])(set|write|edit|apply|update|create|delete|remove|destroy|publish|rename|move|insert|clone|save|configure)([_-]|$)/i.test(name) ||
      /set_source|execute_code|run_code/i.test(name);
  }


  function validateAgainstSchema(value, schema, path = "arguments") {
    if (!schema || typeof schema !== "object") return null;
    const type = schema.type;
    const actual = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
    if (type && type !== actual && !(type === "integer" && Number.isInteger(value)) &&
        !(Array.isArray(type) && type.some(t => t === actual || (t === "integer" && Number.isInteger(value))))) {
      return path + " must be " + (Array.isArray(type) ? type.join(" or ") : type) + ", got " + actual + ".";
    }
    if (schema.enum && !schema.enum.some(item => JSON.stringify(item) === JSON.stringify(value)))
      return path + " must match one of the allowed enum values.";
    if (actual === "object" && value !== null) {
      for (const key of schema.required || []) {
        if (!Object.prototype.hasOwnProperty.call(value, key)) return path + "." + key + " is required.";
      }
      const props = schema.properties || {};
      for (const [key, child] of Object.entries(value)) {
        if (props[key]) {
          const error = validateAgainstSchema(child, props[key], path + "." + key);
          if (error) return error;
        } else if (schema.additionalProperties === false) return path + "." + key + " is not an allowed property.";
      }
    }
    if (actual === "array" && schema.items) {
      for (let i = 0; i < value.length; i++) {
        const error = validateAgainstSchema(value[i], schema.items, path + "[" + i + "]");
        if (error) return error;
      }
    }
    return null;
  }

  async function executeTool(call) {
    if (!call || typeof call.tool !== "string" || !call.arguments || typeof call.arguments !== "object" || Array.isArray(call.arguments))
      return {ok:false,error:"Malformed tool call. Expected tool and arguments object."};
    const tools = window.__rustudioTools || [];
    const toolInfo = tools.find(t => t.name === call.tool);\n    if (!toolInfo) return {ok:false,error:"Tool is not available: " + call.tool};\n    const schemaError = validateAgainstSchema(call.arguments, toolInfo.inputSchema || {type:"object"}, "arguments");\n    if (schemaError) return {ok:false,error:"Invalid arguments for " + call.tool + ": " + schemaError + " Check the tool inputSchema and correct the JSON arguments."};
    if (isMutatingTool(call.tool) && !approvalGranted)
      return {ok:false,approval_required:true,error:"Blocked: user approval is required before changing Roblox Studio."};
    if (isMutatingTool(call.tool)) approvalGranted = false;
    const r = await sendRuntime({type:"RUSTUDIO_MCP_TOOL",name:call.tool,args:call.arguments});
    if (!r || !r.ok) return {ok:false,error:r && r.error || "Rustudio tool failed."};
    return {ok:true,result:r.result};
  }

  async function processProtocolReply(node, raw, round) {
    const payload = parseJsonReply(raw);
    if (!payload) return false;
    if (payload.done === true) {
      const message = typeof payload.message === "string" ? payload.message : "Rustudio task completed.";
      node.textContent = message;
      node.style.display = "";
      lastProcessed = "";
      setStatus("Rustudio connected");
      return true;
    }
    if (!Array.isArray(payload.calls) || !payload.calls.length) return false;
    node.style.display = "none";
    setStatus("Rustudio running tools…");
    const results = [];
    for (const call of payload.calls.slice(0,8)) {
      results.push({tool:call && call.tool || "unknown",...(await executeTool(call))});
    }
    toolRounds += 1;\n    if (toolRounds >= MAX_TOOL_ROUNDS) {
      await submitPrompt("[RUSTUDIO TOOL RESULTS]\n" + stringifyLimited(results) +
        "\nStop tool use now. Explain what you found and any remaining limitation in normal language.");
      return true;
    }
    await submitPrompt("[RUSTUDIO TOOL RESULTS — JSON]\n" + stringifyLimited(results) +
      "\nContinue the task. If another Rustudio operation is required, return the required JSON tool-call shape. Otherwise return the JSON final-answer shape.");
    return true;
  }

  async function inspectLatestAssistant() {
    if (observerLock || busy) return;
    const nodes = getAssistantNodes();
    if (!nodes.length) return;
    const node = nodes[nodes.length - 1];
    const raw = (node.innerText || node.textContent || "").trim();
    if (!raw || raw === lastProcessed || raw.length < 10) return;
    const payload = parseJsonReply(raw);
    if (!payload) return;
    lastProcessed = raw;
    observerLock = true;
    try { await processProtocolReply(node, raw, toolRounds); }
    catch (e) { node.style.display = ""; node.textContent = "Rustudio bridge error: " + e.message; setStatus("Rustudio error"); }
    finally { observerLock = false; }
  }

  async function submitUserMessage(composer, form, event) {
    if (busy || bypass) return;
    const userText = readComposer(composer).trim();
    if (!userText || !connected) return;
    busy = true;
    if (event) { event.preventDefault(); event.stopImmediatePropagation(); }
    setStatus("Preparing Rustudio tools…");
    try {
      const enriched = protocolPrompt(userText);
      writeComposer(composer, enriched);
      bypass = true;
      const button = sendButton(form);
      if (button) button.click();
      else composer.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",code:"Enter",bubbles:true}));
      setTimeout(() => { bypass = false; }, 1200);
      setStatus("Rustudio connected");
    } catch (e) {
      setStatus("Rustudio error: " + e.message);
    } finally { busy = false; }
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
    if (composer) submitUserMessage(composer, composer.closest("form"), event);
  }, true);

  document.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || bypass || busy) return;
    const composer = findComposer();
    if (composer && (composer.contains(event.target) || composer === event.target))
      submitUserMessage(composer, composer.closest("form"), event);
  }, true);

  new MutationObserver(() => {
    mount();
    inspectLatestAssistant();
  }).observe(document.documentElement,{childList:true,subtree:true,characterData:true});

  mount();
  refreshStatus();
  setInterval(refreshStatus,15000);
})();