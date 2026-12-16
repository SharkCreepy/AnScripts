const browser = globalThis.browser || globalThis.chrome;

let mcpRequestId = 10;

async function rpc(endpoint, token, payload, sessionId) {
  const headers = {"Content-Type":"application/json","Accept":"application/json, text/event-stream"};
  if (token) headers.Authorization = "Bearer " + token;
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;
  const response = await fetch(endpoint,{method:"POST",headers,body:JSON.stringify(payload)});
  if (!response.ok) { const error = new Error("Rustudio MCP returned HTTP " + response.status); error.status = response.status; throw error; }
  const sid = response.headers.get("Mcp-Session-Id") || sessionId || null;
  const body = await response.text();
  if (!body) return {result:{},sessionId:sid};
  let parsed;
  if ((response.headers.get("content-type")||"").includes("text/event-stream")) {
    const events=body.split(/\r?\n\r?\n/),messages=[];
    for(const event of events){const data=event.split(/\r?\n/).filter(line=>line.startsWith("data:")).map(line=>line.slice(5).trim()).join("\n");if(!data||data==="[DONE]")continue;try{messages.push(JSON.parse(data));}catch(_){}}
    parsed=messages.find(item=>item&&(item.id===payload.id||item.result||item.error))||messages[messages.length-1]||{};
  } else parsed=JSON.parse(body);
  if (parsed.error) throw new Error(parsed.error.message||"MCP request failed");
  return {result:parsed.result||parsed,sessionId:sid};
}

function validConversationId(value) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function initializeMcp(endpoint,token) {
  const init=await rpc(endpoint,token,{jsonrpc:"2.0",id:++mcpRequestId,method:"initialize",params:{protocolVersion:"2025-03-26",capabilities:{},clientInfo:{name:"Rustudio Meta AI Extension",version:"0.3.5"}}});
  const sessionId=init.sessionId;
  const headers={"Content-Type":"application/json","Accept":"application/json, text/event-stream"}; if(token)headers.Authorization="Bearer "+token; if(sessionId)headers["Mcp-Session-Id"]=sessionId;
  const initializedResponse=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})});
  if(!initializedResponse.ok)throw new Error("Rustudio MCP initialization notification failed with HTTP "+initializedResponse.status);
  let cursor, activeSession=sessionId;
  const tools=[], seenCursors=new Set();
  for(let page=0;page<100;page++){const listed=await rpc(endpoint,token,{jsonrpc:"2.0",id:++mcpRequestId,method:"tools/list",params:cursor?{cursor}:{}},activeSession);activeSession=listed.sessionId||activeSession;tools.push(...(listed.result?.tools||[]));const next=listed.result?.nextCursor;if(!next)break;if(seenCursors.has(next))throw new Error("Rustudio MCP repeated a tools/list pagination cursor.");seenCursors.add(next);cursor=next;if(page===99)throw new Error("Rustudio MCP tool catalogue exceeded 100 pages.");}
  if(!tools.length)throw new Error("Connected, but Rustudio returned no MCP tools.");
  return {sessionId:activeSession,tools:[...new Map(tools.map(tool=>[tool.name,tool])).values()]};
}

async function getGlobalSettings() {
  const data=await browser.storage.local.get(["rustudioMcpSettings","rustudioMcpCatalog","rustudioSessionInfo"]);
  return {settings:data.rustudioMcpSettings||null,catalog:data.rustudioMcpCatalog||[],sessionInfo:data.rustudioSessionInfo||null};
}

async function readSessionInfo(endpoint,token,sessionId,tools) {
  // Rustudio exposes the live place/game context as an MCP tool. Fetch it
  // during connection so Meta AI receives the actual Studio session identity.
  const infoTool=(tools||[]).find(tool=>/^(get_)?session_info$/i.test(tool.name) || /session.?info/i.test(tool.name));
  if (!infoTool) return {available:false,error:"Rustudio did not expose a session-info tool.",tool:null};
  const response=await rpc(endpoint,token,{jsonrpc:"2.0",id:++mcpRequestId,method:"tools/call",params:{name:infoTool.name,arguments:{}}},sessionId);
  const result=response.result||{};
  let parsed=result.structuredContent||null;
  if (!parsed && Array.isArray(result.content)) {
    const textContent=result.content.filter(item=>item.type==="text"&&item.text).map(item=>item.text).join("\n");
    if (textContent) {
      try { parsed=JSON.parse(textContent); }
      catch (_) { parsed={raw:textContent}; }
    }
  }
  return {available:true,tool:infoTool.name,data:parsed||result,sessionId:response.sessionId||sessionId};
}

async function attachConversation(conversationId) {
  if(!validConversationId(conversationId)) throw new Error("Open an individual Meta AI conversation first.");
  const {rustudioMcpByConversation={}}=await browser.storage.local.get("rustudioMcpByConversation");
  const existing=rustudioMcpByConversation[conversationId];
  if(existing?.endpoint && existing?.tools?.length) return existing;
  const {settings}=await getGlobalSettings();
  if(!settings?.endpoint) throw new Error("Connect Rustudio once using the connection bar.");
  const initialized=await initializeMcp(settings.endpoint,settings.token||"");
  const sessionInfo=await readSessionInfo(settings.endpoint,settings.token||"",initialized.sessionId,initialized.tools);
  const saved={endpoint:settings.endpoint,token:settings.token||"",sessionId:sessionInfo.sessionId||initialized.sessionId,
    sessionInfo,
    tools:initialized.tools.map(t=>({name:t.name,description:t.description||"",inputSchema:t.inputSchema||{type:"object",properties:{}},annotations:t.annotations||{}})),
    connectedAt:Date.now()};
  rustudioMcpByConversation[conversationId]=saved;
  await browser.storage.local.set({rustudioMcpByConversation,rustudioMcpCatalog:saved.tools,rustudioSessionInfo:sessionInfo});
  return saved;
}

async function getSavedMcp(conversationId) {
  const saved=await attachConversation(conversationId);
  const {rustudioMcpByConversation={}}=await browser.storage.local.get("rustudioMcpByConversation");
  return {saved,rustudioMcpByConversation};
}

async function callMcpTool(conversationId,name,args) {
  const {saved,rustudioMcpByConversation}=await getSavedMcp(conversationId);
  if (!saved.tools.some(tool=>tool.name===name)) throw new Error("Rustudio MCP does not expose the "+name+" tool.");
  const meta=saved.tools.find(tool=>tool.name===name);
  const readOnly=meta?.annotations?.readOnlyHint===true || /^\\[read\\](?:\\s|$)/i.test(String(meta?.description||"").trimStart()) || (/^(get_tree|get_source|session_info|get_session_info)$/i.test(name) && meta?.annotations?.destructiveHint!==true);
  const request=()=>rpc(saved.endpoint,saved.token,{jsonrpc:"2.0",id:++mcpRequestId,method:"tools/call",params:{name,arguments:args||{}}},saved.sessionId);
  let response;
  for(let attempt=0;;attempt++) {
    try { response=await request(); break; }
    catch(error) {
      const transient=error instanceof TypeError || error.status===408 || error.status===429 || (error.status>=500 && error.status<=599);
      if(!readOnly || !transient || attempt>=2) throw error;
      await new Promise(resolve=>setTimeout(resolve,400*Math.pow(2,attempt)));
    }
  }
  if(response.sessionId && response.sessionId!==saved.sessionId) {
    saved.sessionId=response.sessionId;
    rustudioMcpByConversation[conversationId]=saved;
    await browser.storage.local.set({rustudioMcpByConversation});
  }
  const result=response.result;
  if(result?.isError) throw new Error((result.content||[]).map(item=>item.text||"").join("\n")||"MCP tool failed.");
  return result;
}

async function connectRustudio(endpoint,token) {
  endpoint=String(endpoint||"").trim(); token=String(token||"").trim();
  if(!/^https?:\/\//i.test(endpoint)) throw new Error("Enter the full Rustudio MCP URL, including https:// or http://.");
  const test=await initializeMcp(endpoint,token);
  const sessionInfo=await readSessionInfo(endpoint,token,test.sessionId,test.tools);
  await browser.storage.local.set({
    rustudioMcpSettings:{endpoint,token},
    rustudioSessionInfo:sessionInfo,
    rustudioMcpCatalog:test.tools.map(t=>({name:t.name,description:t.description||"",inputSchema:t.inputSchema||{type:"object",properties:{}},annotations:t.annotations||{}}))
  });
  return {connected:true,toolCount:test.tools.length,tools:test.tools.map(t=>t.name),sessionInfo};
}

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return;
  let task;
  if (message.type === "RUSTUDIO_MCP_CONNECT") {
    task = connectRustudio(message.endpoint, message.token).then(async result => {
      if (validConversationId(message.conversationId)) await attachConversation(message.conversationId);
      return {ok:true,...result};
    }).catch(error => ({ok:false,error:error.message||"Connection failed"}));
  } else if (message.type === "RUSTUDIO_MCP_SETTINGS") {
    task = browser.storage.local.get("rustudioMcpSettings").then(({rustudioMcpSettings}) => ({ok:true,settings:rustudioMcpSettings||{}}));
  } else if (message.type === "RUSTUDIO_MCP_STATUS") {
    task = (async () => {
      if (validConversationId(message.conversationId)) {
        try {
          const saved = await attachConversation(message.conversationId);
          return {connected:true,toolCount:saved.tools.length,tools:saved.tools,sessionInfo:saved.sessionInfo||null};
        } catch (error) {
          const {settings,catalog} = await getGlobalSettings();
          return {connected:false,configured:!!settings?.endpoint,toolCount:catalog.length,tools:catalog,sessionInfo:null,error:error.message};
        }
      }
      const {settings,catalog} = await getGlobalSettings();
      return {connected:!!settings?.endpoint,configured:!!settings?.endpoint,toolCount:catalog.length,tools:catalog,sessionInfo:null};
    })();
  } else if (message.type === "RUSTUDIO_MCP_DISCONNECT") {
    task = (async () => {
      if (!validConversationId(message.conversationId)) return {ok:false,error:"Invalid conversation ID."};
      const {rustudioMcpByConversation={}} = await browser.storage.local.get("rustudioMcpByConversation");
      delete rustudioMcpByConversation[message.conversationId];
      await browser.storage.local.set({rustudioMcpByConversation});
      return {ok:true,connected:false};
    })();
  } else if (message.type === "RUSTUDIO_MCP_TOOL") {
    task = callMcpTool(message.conversationId,message.name,message.args)
      .then(result => ({ok:true,result}))
      .catch(error => ({ok:false,error:error.message||"MCP call failed"}));
  } else {
    return;
  }
  Promise.resolve(task).then(sendResponse).catch(error => sendResponse({ok:false,error:error.message||"Extension background error"}));
  return true;
});
