let mcpRequestId = 10;

async function rpc(endpoint, token, payload, sessionId) {
  const headers = {"Content-Type":"application/json","Accept":"application/json, text/event-stream"};
  if (token) headers.Authorization = "Bearer " + token;
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  let response, body;
  try {
    response = await fetch(endpoint,{method:"POST",headers,body:JSON.stringify(payload),signal:controller.signal});
    if (!response.ok) { const error = new Error("Rustudio MCP returned HTTP " + response.status); error.status = response.status; throw error; }
    body = await response.text();
  } catch (error) {
    if (error && error.name === "AbortError") throw new Error("Rustudio MCP request timed out after 25 seconds.");
    throw error;
  } finally { clearTimeout(timeout); }
  const sid = response.headers.get("Mcp-Session-Id") || sessionId || null;
  if (!body) return {result:{},sessionId:sid};
  let parsed;
  if ((response.headers.get("content-type")||"").includes("text/event-stream")) {
    const data=body.split("\n").filter(line=>line.startsWith("data:")).map(line=>line.slice(5).trim()).join("\n");
    parsed=data?JSON.parse(data):{};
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
  const headers={"Content-Type":"application/json"}; if(token)headers.Authorization="Bearer "+token; if(sessionId)headers["Mcp-Session-Id"]=sessionId;
  await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})});
  const listed=await rpc(endpoint,token,{jsonrpc:"2.0",id:++mcpRequestId,method:"tools/list",params:{}},sessionId);
  const tools=listed.result.tools||[];
  if(!tools.length)throw new Error("Connected, but Rustudio returned no MCP tools.");
  return {sessionId:listed.sessionId||sessionId,tools};
}

async function getGlobalSettings() {
  const data=await browser.storage.local.get(["rustudioMcpSettings","rustudioMcpCatalog"]);
  return {settings:data.rustudioMcpSettings||null,catalog:data.rustudioMcpCatalog||[]};
}

async function attachConversation(conversationId, preinitialized = null) {
  if(!validConversationId(conversationId)) throw new Error("Open an individual Meta AI conversation first.");
  const {rustudioMcpByConversation={}}=await browser.storage.local.get("rustudioMcpByConversation");
  const existing=rustudioMcpByConversation[conversationId];
  if(!preinitialized && existing?.endpoint && existing?.tools?.length) return existing;
  const {settings}=await getGlobalSettings();
  if(!settings?.endpoint) throw new Error("Connect Rustudio once using the connection bar.");
  const initialized=preinitialized || await initializeMcp(settings.endpoint,settings.token||"");
  const saved={endpoint:settings.endpoint,token:settings.token||"",sessionId:initialized.sessionId,
    tools:initialized.tools.map(t=>({name:t.name,description:t.description||"",inputSchema:t.inputSchema||{type:"object",properties:{}},annotations:t.annotations||{}})),
    connectedAt:Date.now()};
  rustudioMcpByConversation[conversationId]=saved;
  await browser.storage.local.set({rustudioMcpByConversation,rustudioMcpCatalog:saved.tools});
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
  const readOnly=meta?.annotations?.readOnlyHint===true;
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
  await browser.storage.local.set({
    rustudioMcpSettings:{endpoint,token},
    rustudioMcpCatalog:test.tools.map(t=>({name:t.name,description:t.description||"",inputSchema:t.inputSchema||{type:"object",properties:{}},annotations:t.annotations||{}}))
  });
  return {connected:true,toolCount:test.tools.length,tools:test.tools.map(t=>t.name),_connection:test};
}

browser.runtime.onMessage.addListener(message=>{
  if(!message||!message.type)return;
  if(message.type==="RUSTUDIO_MCP_CONNECT")return connectRustudio(message.endpoint,message.token)
    .then(async result=>{
      const connection=result._connection;
      delete result._connection;
      if(validConversationId(message.conversationId)) await attachConversation(message.conversationId,connection);
      return {ok:true,...result};
    }).catch(error=>({ok:false,error:error.message||"Connection failed"}));
  if(message.type==="RUSTUDIO_MCP_SETTINGS")return browser.storage.local.get("rustudioMcpSettings").then(({rustudioMcpSettings})=>({ok:true,settings:rustudioMcpSettings||{}}));
  if(message.type==="RUSTUDIO_MCP_STATUS")return (async()=>{
    if(validConversationId(message.conversationId)) {
      try { const saved=await attachConversation(message.conversationId); return {connected:true,toolCount:saved.tools.length,tools:saved.tools}; }
      catch(error) { const {catalog}=await getGlobalSettings(); return {connected:false,configured:!!(await getGlobalSettings()).settings?.endpoint,toolCount:catalog.length,tools:catalog,error:error.message}; }
    }
    const {settings,catalog}=await getGlobalSettings();
    return {connected:!!settings?.endpoint,configured:!!settings?.endpoint,toolCount:catalog.length,tools:catalog};
  })();
  if(message.type==="RUSTUDIO_MCP_DISCONNECT")return (async()=>{
    if(!validConversationId(message.conversationId))return {ok:false,error:"Invalid conversation ID."};
    const {rustudioMcpByConversation={}}=await browser.storage.local.get("rustudioMcpByConversation");
    delete rustudioMcpByConversation[message.conversationId];
    await browser.storage.local.set({rustudioMcpByConversation});
    return {ok:true,connected:false};
  })();
  if(message.type==="RUSTUDIO_MCP_TOOL")return callMcpTool(message.conversationId,message.name,message.args).then(result=>({ok:true,result})).catch(error=>({ok:false,error:error.message||"MCP call failed"}));
});
