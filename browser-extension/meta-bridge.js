(() => {
  if (window.__rustudioMetaChatInstalled) return;
  window.__rustudioMetaChatInstalled = true;

  const style = document.createElement("style");
  style.textContent = "#rustudio-chat-status{position:fixed;z-index:2147483646;display:flex;align-items:center;gap:9px;box-sizing:border-box;padding:9px 13px;border:1px solid rgba(148,163,184,.24);border-radius:13px;background:rgba(20,22,27,.96);color:#f3f4f6;box-shadow:0 5px 22px rgba(0,0,0,.24);font:12px/1.2 system-ui,sans-serif;backdrop-filter:blur(14px);pointer-events:none}#rustudio-chat-status i{width:8px;height:8px;flex:0 0 8px;border-radius:50%;background:#d97706;box-shadow:0 0 0 3px rgba(217,119,6,.13)}#rustudio-chat-status[data-on=true] i{background:#22c55e;box-shadow:0 0 0 3px rgba(34,197,94,.14)}#rustudio-chat-status span{font-weight:600;white-space:nowrap}#rustudio-chat-status small{margin-left:auto;color:#a1a1aa;font-size:11px;white-space:nowrap}";
  document.documentElement.appendChild(style);

  const status = document.createElement("div");
  status.id = "rustudio-chat-status";
  status.innerHTML = "<i></i><span>Rustudio disconnected</span><small>AI agent</small>";

  let connected = false;
  let busy = false;
  let bypass = false;
  let approvalGranted = false;
  let pendingMutations = [];
  let recentUserMessages = [];
  let activeTask = "";
  let executedCalls = new Map();
  let lastProcessed = "";
  let toolRounds = 0;
  let observerLock = false;
  const MAX_TOOL_ROUNDS = 10;
  const MAX_RESULT_CHARS = 60000;

  const sendRuntime = data => browser.runtime.sendMessage(data);
  const setStatus = value => { const label=status.querySelector("span"); if(label) label.textContent=value; };

  async function refreshStatus() {
    try {
      const r = await sendRuntime({type:"RUSTUDIO_MCP_STATUS"});
      connected = !!(r && r.connected);
      status.dataset.on = connected ? "true" : "false";
      if (!busy) setStatus(connected ? "Rustudio connected" : "Rustudio disconnected");
      window.__rustudioTools = r && r.tools || [];
      const meta=status.querySelector("small"); if(meta) meta.textContent=(window.__rustudioTools.length||0)+" tools";
    } catch (_) {
      connected = false;
      status.dataset.on = "false";
      if (!busy) setStatus("Rustudio disconnected");
      window.__rustudioTools = [];
      const meta=status.querySelector("small"); if(meta) meta.textContent="AI agent";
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
    return /^approve pending changes$/i.test(text.trim());
  }

  function isCancel(text) {
    return /^(cancel pending changes|discard changes|don't apply|do not apply)$/i.test(text.trim());
  }

  function describePending() {
    return pendingMutations.map((item,index) => ({
      number:index+1,
      tool:item.tool,
      arguments:item.arguments
    }));
  }

  async function applyPendingChanges() {
    if (!pendingMutations.length) return {ok:false,error:"There are no pending changes to approve."};
    const approved = pendingMutations.slice();
    pendingMutations = [];
    setStatus("Applying approved changes…");
    const results=[];
    for (let i=0;i<approved.length;i++) {
      const call=approved[i];
      const r=await sendRuntime({type:"RUSTUDIO_MCP_TOOL",name:call.tool,args:call.arguments});
      results.push({tool:call.tool,ok:!!(r&&r.ok),result:r&&r.result,error:r&&r.error});
      if (!r || !r.ok) {
        pendingMutations=approved.slice(i+1);
        break;
      }
    }
    return {ok:true,approved:approved.length,results,remaining:pendingMutations.length};
  }

  function protocolPrompt(userText) {
    const tools = window.__rustudioTools || [];
    const catalog = tools.map(t => ({
      name:t.name,
      description:t.description || "",
      inputSchema:t.inputSchema || {type:"object",properties:{}},
      annotations:t.annotations || {}
    }));
    approvalGranted = false;
    return userText +
      "\n\n[RUSTUDIO JSON BRIDGE — INTERNAL TOOL PROTOCOL]\n" +
      "PERSISTENT AGENT RULES: You are a general-purpose Roblox Studio engineering agent, not tied to any one game. Treat the latest user request as the active instruction and preserve its constraints throughout this task. Do not silently drop requested details. If a request is ambiguous, ask one focused clarification rather than guessing. " +
      "ACTIVE TASK CONTEXT: " + JSON.stringify(activeTask) + "\nRECENT USER MESSAGES: " + JSON.stringify(recentUserMessages) + "\n" +
      "You can operate the connected Roblox Studio through the Rustudio tools listed in this JSON catalog. " +
      "Use them for relevant Roblox Studio tasks, including searching and reading scripts, inspecting instances, properties, UI, parts, and other supported objects. " +
      "Do not assume a particular game, script name, folder layout, or target. Discover the project structure and relevant objects with available search/tree tools. " +
      "PERSISTENT PROJECT MEMORY — REQUIRED: Each Roblox experience you work on must have exactly one ModuleScript named Anscript-Memory directly inside ServerStorage. This is the agent's project knowledge base, not player save data. At the start of a task, discover ServerStorage and look for that exact ModuleScript. If it exists, read its COMPLETE source and use its verified entries as project context before inspecting or changing systems. If it does not exist, create it using available Rustudio tools, but queue the creation for explicit user approval like every other mutation. Do not assume a create/search tool exists; inspect the catalog and use the actual supported tools. " +
      "Anscript-Memory format: return a table with Version = 1, Project = game.Name, UpdatedAt = an ISO timestamp string, and Entries = an array of records. Each record has Id, Category, Summary, Details, RelatedPaths (array of full instance paths), and UpdatedAt. Include public methods Get(id), Search(query), List(category), Upsert(entry), and Remove(id). Search should case-insensitively match Id, Category, Summary, and Details. Upsert replaces an entry with the same Id or appends it; Remove deletes by Id. Keep the module valid Luau and return the table. " +
      "Memory quality rules: store only verified, reusable project facts—architecture, folder/script locations, system behavior, important configuration, known bugs, fixes, and user-approved design decisions. Never store guesses, temporary chat text, credentials, tokens, private personal data, or player-specific sensitive data. Use stable descriptive IDs, concise summaries, and exact RelatedPaths. Avoid duplicate or obsolete entries; update the existing entry rather than appending duplicates. " +
      "After completing an approved project change, update Anscript-Memory with the confirmed result and verify the ModuleScript source. If a task reveals a useful correction, propose the memory update for approval; never bypass the normal mutation approval queue. Do not claim memory was saved until the tool confirms it. If memory cannot be created or read because the required tools are unavailable, explain that clearly and continue safely without inventing memory contents. " +
      "Act as a general Roblox Studio engineering agent: inspect, plan, diagnose, explain, build, debug, and optimize any system in any experience. " +
      "For non-trivial tasks, gather context first, then make a concise plan. Prefer targeted tool calls over broad repeated scans. " +
      "Read the complete relevant source before proposing edits. Preserve unrelated behavior and avoid speculative refactors. " +
      "After approved edits, read changed objects back and verify the result where possible. " +
      "Only call tools that exist in the catalog and provide arguments matching their inputSchema. " +
      "When a tool is needed, respond with ONLY valid JSON in this exact shape: " +
      "{\"rustudio\":{\"calls\":[{\"tool\":\"exact_tool_name\",\"arguments\":{}}]}}. " +
      "After tool results are supplied, continue reasoning and make further calls if needed. " +
      "When finished, respond with ONLY valid JSON: {\"rustudio\":{\"done\":true,\"message\":\"normal user-facing answer\"}}. " +
      "For unrelated questions, do not call tools; answer normally. " +
      "Never claim an action succeeded unless its tool result confirms success. " +
      "Never call a mutating tool (write, set, update, create, delete, remove, publish, rename, move, or similar) unless the user has explicitly approved applying the change. " +
      "The extension independently enforces approval for every tool not explicitly marked read-only. " +\n      "Before asking for approval, explain each queued operation, its target, and expected effect; never claim it has already been applied. " +
      "No write approval is included in this model message. The extension executes only the exact queued calls after the user types APPROVE PENDING CHANGES. Never treat that phrase as permission for new or modified calls.\n" +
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

  function requiresApproval(toolInfo) {
    // Only tools explicitly marked read-only by MCP can run without approval.
    return toolInfo?.annotations?.readOnlyHint !== true;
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
    const toolInfo = tools.find(t => t.name === call.tool);
    if (!toolInfo) return {ok:false,error:"Tool is not available: " + call.tool};
    const schemaError = validateAgainstSchema(call.arguments, toolInfo.inputSchema || {type:"object"}, "arguments");
    if (schemaError) return {ok:false,error:"Invalid arguments for " + call.tool + ": " + schemaError + " Check the tool inputSchema and correct the JSON arguments."};
    const callKey=call.tool+":"+JSON.stringify(call.arguments);
    if (executedCalls.has(callKey)) return executedCalls.get(callKey);
    if (requiresApproval(toolInfo)) {
      if (!pendingMutations.some(item=>item.key===callKey)) {
        if (pendingMutations.length>=8) return {ok:false,error:"Approval queue is full. Ask the user to review fewer changes."};
        pendingMutations.push({key:callKey,tool:call.tool,arguments:call.arguments});
      }
      return {ok:false,approval_required:true,error:"Queued for explicit user approval. Do not attempt another write. Explain the exact proposed changes to the user and tell them to type 'approve pending changes' only if they want these queued operations executed."};
    }
    const r = await sendRuntime({type:"RUSTUDIO_MCP_TOOL",name:call.tool,args:call.arguments});
    if (!r || !r.ok) return {ok:false,error:r && r.error || "Rustudio tool failed."};
    const outcome={ok:true,result:r.result}; executedCalls.set(callKey,outcome); return outcome;
  }

  async function processProtocolReply(node, raw, round) {
    const payload = parseJsonReply(raw);
    if (!payload) return false;
    if (payload.done === true) {
      const message = typeof payload.message === "string" ? payload.message : "Rustudio task completed.";
      node.textContent = message;
      node.style.display = "";
      lastProcessed = "";
      setStatus(pendingMutations.length ? "Changes awaiting approval" : "Rustudio connected");
      return true;
    }
    if (!Array.isArray(payload.calls) || !payload.calls.length) return false;
    node.style.display = "none";
    setStatus("Rustudio running tools…");
    const results = [];
    for (const call of payload.calls.slice(0,8)) {
      results.push({tool:call && call.tool || "unknown",...(await executeTool(call))});
    }
    toolRounds += 1;
    if (toolRounds >= MAX_TOOL_ROUNDS) {
      await submitPrompt("[RUSTUDIO TASK CONTEXT]\n"+activeTask+"\n[TOOL RESULTS]\n" + stringifyLimited(results) +
        "\nStop tool use now. Explain what you found and any remaining limitation. Mention any queued changes and wait for explicit approval.");
      return true;
    }
    await submitPrompt("[RUSTUDIO TASK CONTEXT]\nOriginal request: "+activeTask+"\nRecent user instructions: "+stringifyLimited(recentUserMessages)+"\nPending changes: "+stringifyLimited(describePending())+"\n[TOOL RESULTS — JSON]\n" + stringifyLimited(results) +
      "\nContinue the same task and preserve all constraints. If changes are queued, explain them clearly and wait for exact user approval. Do not issue further write calls. Otherwise continue with read-only investigation or return the final-answer JSON.");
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
    if (isCancel(userText)) {
      pendingMutations=[]; setStatus("Pending changes discarded");
      if(event){event.preventDefault();event.stopImmediatePropagation();}
      writeComposer(composer,"The pending Rustudio changes are cancelled. Do not apply them.");
      bypass=true; const cancelButton=sendButton(form); if(cancelButton)cancelButton.click();
      setTimeout(()=>{bypass=false;},1200); return;
    }
    if (isApproval(userText)) {
      if(event){event.preventDefault();event.stopImmediatePropagation();}
      if(!pendingMutations.length){setStatus("No pending changes");return;}
      busy=true;
      try {
        const outcome=await applyPendingChanges();
        const feedback="[RUSTUDIO APPROVAL RESULT — JSON]\n"+stringifyLimited(outcome)+"\nVerify the approved changes by reading the affected objects back. Do not perform any additional writes without a new approval.";
        await submitPrompt(feedback);
      } catch(e){setStatus("Approval error: "+e.message);}
      finally{busy=false;}
      return;
    }
    // A new user request starts a new approval scope; old queued writes cannot carry over.
    if(pendingMutations.length) {
      pendingMutations=[];
      setStatus("Previous pending changes discarded");
    }
    recentUserMessages.push(userText);
    if(recentUserMessages.length>8) recentUserMessages.shift();
    activeTask=userText;
    executedCalls.clear();
    busy = true;
    toolRounds = 0;
    lastProcessed = "";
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

  function positionStatus() {
    const composer=findComposer();
    if(!composer || !status.isConnected) return;
    const rect=composer.getBoundingClientRect();
    if(!rect.width || !rect.height) return;
    const width=Math.min(rect.width,760);
    status.style.width=width+"px";
    status.style.left=(rect.left+(rect.width-width)/2)+"px";
    status.style.top=Math.max(8,rect.top-42)+"px";
  }

  function mount() {
    // Render in the page layer, outside the chat composer DOM.
    if(!status.isConnected) document.body.appendChild(status);
    positionStatus();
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
  window.addEventListener("resize",positionStatus,{passive:true});
  window.addEventListener("scroll",positionStatus,{passive:true,capture:true});
  refreshStatus();
  setInterval(refreshStatus,15000);
})();