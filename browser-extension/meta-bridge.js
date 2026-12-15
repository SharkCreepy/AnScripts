(() => {
  if (window.__rustudioMetaChatInstalled) return;
  window.__rustudioMetaChatInstalled = true;

  const style = document.createElement("style");
  style.textContent = "#rustudio-chat-status{position:fixed;z-index:2147483646;display:flex;align-items:center;gap:9px;box-sizing:border-box;padding:9px 13px;border:1px solid rgba(148,163,184,.24);border-radius:13px;background:rgba(20,22,27,.97);color:#f3f4f6;box-shadow:0 5px 22px rgba(0,0,0,.24);font:12px/1.2 system-ui,sans-serif;backdrop-filter:blur(14px);cursor:pointer;pointer-events:auto}#rustudio-chat-status i{width:8px;height:8px;flex:0 0 8px;border-radius:50%;background:#d97706;box-shadow:0 0 0 3px rgba(217,119,6,.13)}#rustudio-chat-status[data-on=true] i{background:#22c55e;box-shadow:0 0 0 3px rgba(34,197,94,.14)}#rustudio-chat-status span{font-weight:600;white-space:nowrap}#rustudio-chat-status small{margin-left:auto;color:#a1a1aa;font-size:11px;white-space:nowrap}#rustudio-chat-panel{position:fixed;z-index:2147483647;display:none;box-sizing:border-box;width:min(360px,calc(100vw - 24px));padding:15px;border:1px solid rgba(148,163,184,.25);border-radius:14px;background:#17191f;color:#f4f4f5;box-shadow:0 12px 40px rgba(0,0,0,.45);font:13px/1.4 system-ui,sans-serif}#rustudio-chat-panel[data-open=true]{display:block}#rustudio-chat-panel strong{display:block;margin-bottom:5px;font-size:14px}#rustudio-chat-panel p{margin:0 0 11px;color:#a1a1aa;font-size:12px}#rustudio-chat-panel input{display:block;box-sizing:border-box;width:100%;margin:7px 0;padding:10px;border:1px solid #3f424b;border-radius:8px;background:#101116;color:#fff;font:13px system-ui}#rustudio-chat-panel button{padding:9px 12px;border:0;border-radius:8px;background:#f4f4f5;color:#111;font-weight:650}#rustudio-chat-panel button:disabled{opacity:.45}#rustudio-chat-panel .row{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px}#rustudio-chat-panel .secondary{background:#30333b;color:#eee}#rustudio-chat-panel .hint{margin-top:9px;font-size:11px;color:#a1a1aa}";
  document.documentElement.appendChild(style);

  const status = document.createElement("div");
  status.id = "rustudio-chat-status";
  status.innerHTML = "<i></i><span>Rustudio disconnected</span><small>AI agent</small>";

  let connected = false;
  let conversationId = null;
  let panel = null;
  let busy = false;
  let bypass = false;
  let approvalGranted = false;
  let pendingMutations = [];
  let recentUserMessages = [];
  let activeTask = "";
  let executedCalls = new Map();
  let inspectedToolSchemas = new Set();
  let lastProcessed = "";
  let toolRounds = 0;
  let protocolRetryUsed = false;
  let observerLock = false;
  const MAX_TOOL_ROUNDS = 10;
  const MAX_RESULT_CHARS = 60000;

  const sendRuntime = data => browser.runtime.sendMessage(data);
  function readConversationId() {
    const match = location.pathname.match(/\/prompt\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})(?:\/|$)/i);
    return match ? match[1] : null;
  }
  function resetConversationState() {
    pendingMutations=[]; recentUserMessages=[]; activeTask=""; executedCalls.clear();
    inspectedToolSchemas=new Set(); lastProcessed=""; toolRounds=0; protocolRetryUsed=false; busy=false;
  }
  async function toggleConnectPanel() {
    if (!panel) return;
    const opening=panel.dataset.open!=="true";
    panel.dataset.open=opening?"true":"false";
    if (opening) {
      const settings=await sendRuntime({type:"RUSTUDIO_MCP_SETTINGS"});
      panel.querySelector('[data-endpoint]').value=settings?.settings?.endpoint||"";
      panel.querySelector('[data-token]').value=settings?.settings?.token||"";
      positionPanel();
    }
  }
  async function connectCurrentConversation() {
    const button=panel.querySelector('[data-connect]');
    const endpoint=panel.querySelector('[data-endpoint]').value.trim();
    const token=panel.querySelector('[data-token]').value.trim();
    button.disabled=true; button.textContent="Connecting…";
    try {
      const result=await sendRuntime({type:"RUSTUDIO_MCP_CONNECT",conversationId,endpoint,token});
      if(!result?.ok) throw new Error(result?.error||"Connection failed.");
      panel.dataset.open="false";
      await refreshStatus();
      if(conversationId) setStatus("Rustudio connected · this chat");
      else setStatus("Rustudio ready · any chat");
    } catch(error) {
      panel.querySelector('[data-error]').textContent=error.message||"Connection failed.";
    } finally { button.disabled=false; button.textContent="Connect Rustudio"; }
  }
  const setStatus = value => { const label=status.querySelector("span"); if(label) label.textContent=value; };

  async function refreshStatus() {
    try {
      const r = await sendRuntime({type:"RUSTUDIO_MCP_STATUS",conversationId});
      connected = !!(r && r.connected);
      status.dataset.on = connected ? "true" : "false";
      if (!busy) setStatus(connected ? (conversationId ? "Rustudio connected · this chat" : "Rustudio ready · any chat") : (conversationId ? "Connect Rustudio" : "Connect Rustudio first"));
      window.__rustudioTools = r && r.tools || [];
      const meta=status.querySelector("small"); if(meta) meta.textContent=(window.__rustudioTools.length||0)+" tools";
    } catch (_) {
      connected = false;
      status.dataset.on = "false";
      if (!busy) setStatus(conversationId ? "Rustudio disconnected" : "Connect Rustudio first");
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
    const find = root => Array.from(root.querySelectorAll('button,[role="button"]'))
      .filter(el => el.getClientRects().length)
      .find(el => /send|submit/i.test([el.getAttribute("aria-label"),el.getAttribute("title"),el.innerText].filter(Boolean).join(" ")) &&
        !/stop|cancel/i.test(el.innerText || ""));
    return (form && find(form)) || find(document);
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
      const r=await sendRuntime({type:"RUSTUDIO_MCP_TOOL",conversationId,name:call.tool,args:call.arguments});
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
    // Send a compact tool directory first. Meta AI requests full schemas only
    // for the tools it intends to use, avoiding a huge prompt full of irrelevant schemas.
    const catalog = tools.map(t => ({
      name:t.name,
      description:t.description || "",
      readOnly:t.annotations?.readOnlyHint === true
    }));
    approvalGranted = false;
    return userText +
      "\n\n[RUSTUDIO AGENT PROTOCOL — JSON ONLY FOR TOOL CONTROL]\n" +
      "You are a general-purpose Roblox Studio engineering agent. Work on any experience, not a hardcoded game or script. Understand the user's actual request; do not invent targets or assume names/paths. " +
      "TOOL DISCOVERY: The JSON below is a directory of every available tool. Read tool names and descriptions carefully. Choose the smallest relevant set. Before calling ANY tool, request its full input schema using {\"rustudio\":{\"inspect_tools\":[\"exact_tool_name\"]}}. You may inspect several relevant tools together (maximum 8). Do not guess arguments or call a tool before its schema has been returned. If no listed tool can do the task, say so instead of inventing a tool. " +
      "After receiving schemas, use only those schemas exactly. For unknown objects or scripts, first use relevant search/tree/list tools; then inspect the exact result. Read the complete relevant script before proposing edits. " +
      "TOOL CALL FORMAT: When ready to call tools, output ONLY {\"rustudio\":{\"calls\":[{\"tool\":\"exact_tool_name\",\"arguments\":{}}]}}. You can make up to 8 calls per response. " +
      "ERROR RECOVERY: Tool results include exact errors. If arguments are invalid, read the schema/error, correct the arguments, and try again. Do not repeat an identical failed call. If a tool is unavailable or the error indicates a permission/connection problem, explain it. Never blindly retry a write after a timeout, network failure, or ambiguous server error because it may already have executed. " +
      "SAFETY: Tools marked read-only may run immediately. Every other tool requires explicit user approval. Before approval, explain each exact operation, target, and effect. Never treat an earlier approval as permission for new or changed operations. " +
      "TASK CONTEXT: " + JSON.stringify(activeTask) + "\nRECENT USER MESSAGES: " + JSON.stringify(recentUserMessages) + "\nPENDING CHANGES: " + stringifyLimited(describePending()) + "\n" +
      "PROJECT MEMORY: If ServerStorage contains a ModuleScript named Anscript-Memory, find and read its complete source at the start of relevant Studio tasks and use verified entries as project context. Do not assume it exists. If it is missing, do not create it automatically; propose creation and queue it for explicit approval. " +
      "If Anscript-Memory exists, it should store verified reusable project facts only, with Version, Project, UpdatedAt, Entries, and methods Get, Search, List, Upsert, Remove. Each entry should contain Id, Category, Summary, Details, RelatedPaths, UpdatedAt. Do not store guesses, credentials, private data, or temporary chat content. Update it only through the normal approval process and verify the source afterward. " +
      "After tool results arrive, continue the same task, preserving all constraints. Use additional discovery/schema requests or tool calls as needed. Verify completed changes by reading affected objects back. Never claim success without tool confirmation. " +
      "When finished, output ONLY {\"rustudio\":{\"done\":true,\"message\":\"user-facing answer\"}}. For unrelated questions, answer normally without tools. " +
      "TOOL DIRECTORY JSON:\n" + JSON.stringify(catalog);
  }

  function getAssistantNodes() {
    const selectors = ['[data-testid*="message"]','[data-testid*="response"]','[class*="message"]','[class*="response"]','[role="article"]'];
    return Array.from(new Set(selectors.flatMap(s => Array.from(document.querySelectorAll(s)))))
      .filter(el => el.getClientRects().length && !status.contains(el) && !el.closest("#rustudio-chat-status"));
  }

  function parseJsonReply(raw) {
    // Meta AI sometimes wraps the protocol object in prose or Markdown.
    // Extract the first balanced JSON object containing a top-level rustudio key.
    const source = String(raw || "").trim();
    const marker = source.indexOf('"rustudio"');
    if (marker < 0) return null;
    let start = source.lastIndexOf("{", marker);
    while (start >= 0) {
      let depth = 0, inString = false, escaped = false, end = -1;
      for (let i = start; i < source.length; i++) {
        const ch = source[i];
        if (inString) {
          if (escaped) escaped = false;
          else if (ch === "\\") escaped = true;
          else if (ch === '"') inString = false;
          continue;
        }
        if (ch === '"') inString = true;
        else if (ch === "{") depth++;
        else if (ch === "}" && --depth === 0) { end = i + 1; break; }
      }
      if (end > start) {
        try {
          const parsed = JSON.parse(source.slice(start, end));
          if (parsed && parsed.rustudio && typeof parsed.rustudio === "object") return parsed.rustudio;
        } catch (_) {}
      }
      start = source.lastIndexOf("{", start - 1);
    }
    return null;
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
    if (!inspectedToolSchemas.has(call.tool)) return {ok:false,error:"Schema not inspected for " + call.tool + ". First request it with rustudio.inspect_tools."};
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
    const r = await sendRuntime({type:"RUSTUDIO_MCP_TOOL",conversationId,name:call.tool,args:call.arguments});
    if (!r || !r.ok) return {ok:false,error:r && r.error || "Rustudio tool failed."};
    const outcome={ok:true,result:r.result}; executedCalls.set(callKey,outcome); return outcome;
  }

  async function processProtocolReply(node, raw, round) {
    const payload = parseJsonReply(raw);
    if (!payload) return false;
    if (payload.inspect_tools !== undefined) {
      if (!Array.isArray(payload.inspect_tools) || !payload.inspect_tools.length) {
        await submitPrompt("[RUSTUDIO PROTOCOL ERROR] inspect_tools must be a non-empty array of exact tool names from the tool directory. Request valid schemas and continue.");
        return true;
      }
      const tools = window.__rustudioTools || [];
      const requested = [...new Set(payload.inspect_tools)].slice(0,8);
      const schemas = [];
      for (const name of requested) {
        const tool = tools.find(item => item.name === name);
        if (!tool) {
          schemas.push({name,error:"Tool name is not in the available catalog."});
          continue;
        }
        inspectedToolSchemas.add(name);
        schemas.push({name,description:tool.description || "",inputSchema:tool.inputSchema || {type:"object",properties:{}},annotations:tool.annotations || {}});
      }
      await submitPrompt("[RUSTUDIO TOOL SCHEMAS — JSON]\n" + stringifyLimited(schemas) +
        "\nUse these exact schemas. Validate every argument against the schema. Now perform the task using the relevant tools. If another tool is needed, request its schema first. Output tool calls or the final-answer JSON.");
      return true;
    }
    if (payload.done === true) {
      const message = typeof payload.message === "string" ? payload.message : "Rustudio task completed.";
      node.textContent = message;
      node.style.display = "";
      lastProcessed = "";
      setStatus(pendingMutations.length ? "Changes awaiting approval" : "Rustudio connected · this chat");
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

  function taskNeedsRustudio(text) {
    const value=String(text||"").toLowerCase();
    const studioTerms=/\\b(roblox|studio|luau|script|scripts|serverstorage|serverscriptservice|replicatedstorage|workspace|explorer|instance|datamodel|place|experience|game)\\b/.test(value);
    const actionTerms=/\\b(search|find|look up|locate|inspect|read|open|show|list|check|analy[sz]e|debug|fix|edit|change|update|rewrite|create|add|remove|delete|rename|move|publish|run|execute|test|verify|tree|grep)\\b/.test(value);
    return studioTerms && actionTerms;
  }

  async function inspectLatestAssistant() {
    if (observerLock || busy) return;
    const nodes = getAssistantNodes();
    if (!nodes.length) return;
    const node = nodes[nodes.length - 1];
    const raw = (node.innerText || node.textContent || "").trim();
    if (!raw || raw === lastProcessed || raw.length < 10) return;
    const payload = parseJsonReply(raw);
    if (!payload) {
      // A common failure mode is Meta AI replying that it has no tools even
      // though this content script has loaded the Rustudio catalog. Retry once
      // with a shorter, explicit hand-off; never loop or claim the tools ran.
      const refusal = /\b(no|don't|do not|cannot|can't)\b.{0,100}\b(tools?|get_tree|grep_scripts|searchscript|script_search)\b.{0,100}\b(available|connected|access|call|use)\b/i.test(raw) ||
        /\b(no|don't|do not|cannot|can't)\b.{0,100}\b(connected|available)\b.{0,60}\b(tools?|Rustudio)\b/i.test(raw);
      const needsTools = taskNeedsRustudio(activeTask);
      if ((!refusal && !needsTools) || !connected || !(window.__rustudioTools || []).length) return;
      if (protocolRetryUsed) { setStatus(needsTools ? "Meta AI did not use Rustudio tools" : "Rustudio ready"); return; }
      lastProcessed = raw;
      protocolRetryUsed = true;
      observerLock = true;
      try {
        const directory = (window.__rustudioTools || []).map(t => ({name:t.name,description:t.description || "",readOnly:t.annotations?.readOnlyHint === true}));
        setStatus("Retrying tool hand-off…");
        await submitPrompt(`[RUSTUDIO BRIDGE — AUTOMATIC TOOL HAND-OFF]\nThe user's request requires Roblox Studio work. Your previous answer did not issue a tool request. Rustudio is connected through this extension; its tools are not native Meta AI tools, but you can invoke them by returning the bridge's exact JSON protocol. Do not ask the user to paste scripts, copy JSON, reconnect, or run commands manually. Select the most relevant read-only discovery tool from the directory, then request its schema using exactly this shape: {"rustudio":{"inspect_tools":["exact_tool_name"]}}. Continue the original task after the schema is supplied. If the directory truly has no suitable tool, explain which capability is missing.\nOriginal user request: ${activeTask}\nAvailable tool directory: ${stringifyLimited(directory)}`);
      } catch (e) { setStatus("Bridge hand-off failed"); }
      finally { observerLock = false; }
      return;
    }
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
    inspectedToolSchemas = new Set();
    busy = true;
    toolRounds = 0;
    protocolRetryUsed = false;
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

  function positionPanel() {
    if(!panel || !status.isConnected) return;
    const rect=status.getBoundingClientRect();
    panel.style.left=Math.max(12,Math.min(window.innerWidth-372,rect.left))+"px";
    panel.style.top=Math.min(window.innerHeight-230,rect.bottom+8)+"px";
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
    if(!panel) {
      panel=document.createElement("div"); panel.id="rustudio-chat-panel";
      panel.innerHTML="<strong>Rustudio connection</strong><p>Connect once here. New Meta AI chats attach their own Rustudio session automatically.</p><input data-endpoint type=\"url\" placeholder=\"Rustudio MCP endpoint\" autocomplete=\"url\"><input data-token type=\"password\" placeholder=\"Bearer token (if required)\" autocomplete=\"off\"><div data-error style=\"color:#f87171;font-size:12px\"></div><div class=\"row\"><button class=\"secondary\" data-close>Close</button><button data-connect>Connect Rustudio</button></div><div class=\"hint\">Connection details are saved locally. Each chat gets an isolated MCP session automatically.</div>";
      document.body.appendChild(panel);
      panel.querySelector("[data-connect]").addEventListener("click",connectCurrentConversation);
      panel.querySelector("[data-close]").addEventListener("click",()=>panel.dataset.open="false");
    }
    positionStatus(); positionPanel();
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
  status.addEventListener("click",toggleConnectPanel);
  window.addEventListener("resize",()=>{positionStatus();positionPanel();},{passive:true});
  window.addEventListener("scroll",positionStatus,{passive:true,capture:true});
  conversationId=readConversationId();
  refreshStatus();
  setInterval(()=>{
    const next=readConversationId();
    if(next!==conversationId) {
      conversationId=next; resetConversationState();
      if(panel) panel.dataset.open="false";
      refreshStatus();
    }
  },800);
  setInterval(refreshStatus,15000);
})();