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
    const data=body.split("\n").filter(line=>line.startsWith("data:")).map(line=>line.slice(5).trim()).join("\n");
    parsed=data?JSON.parse(data):{};
  } else parsed=JSON.parse(body);
  if (parsed.error) throw new Error(parsed.error.message||"MCP request failed");
  return {result:parsed.result||parsed,sessionId:sid};
}

async function getSavedMcp() {
  const {rustudioMcp}=await browser.storage.local.get("rustudioMcp");
  if (!rustudioMcp?.endpoint || !rustudioMcp?.tools?.length) throw new Error("Connect Rustudio MCP first.");
  return rustudioMcp;
}

async function callMcpTool(name,args) {
  const saved=await getSavedMcp();
  if (!saved.tools.some(tool=>tool.name===name)) throw new Error("Rustudio MCP does not expose the "+name+" tool.");
  const meta=saved.tools.find(tool=>tool.name===name);
  const readOnly=meta?.annotations?.readOnlyHint===true || /^(get|list|search|find|read|fetch|inspect|query|describe|discover|tree|lookup)[_-]/i.test(name);
  const request=()=>rpc(saved.endpoint,saved.token,{jsonrpc:"2.0",id:++mcpRequestId,method:"tools/call",params:{name,arguments:args||{}}},saved.sessionId);
  let response;
  for(let attempt=0;;attempt++){
    try { response=await request(); break; }
    catch(error) {
      const transient=error instanceof TypeError || error.status===408 || error.status===429 || (error.status>=500 && error.status<=599);
      if(!readOnly || !transient || attempt>=2) throw error;
      await new Promise(resolve=>setTimeout(resolve,400*Math.pow(2,attempt)));
    }
  }
  if (response.sessionId && response.sessionId!==saved.sessionId) {
    saved.sessionId=response.sessionId;
    await browser.storage.local.set({rustudioMcp:saved});
  }
  const result=response.result;
  if (result?.isError) throw new Error((result.content||[]).map(item=>item.text||"").join("\n")||"MCP tool failed.");
  return result;
}

async function connectRustudio(endpoint,token) {
  endpoint=String(endpoint||"").trim(); token=String(token||"").trim();
  if (!/^https?:\/\//i.test(endpoint)) throw new Error("Enter the full Rustudio MCP URL, including https:// or http://.");
  const init=await rpc(endpoint,token,{jsonrpc:"2.0",id:1,method:"initialize",params:{protocolVersion:"2025-03-26",capabilities:{},clientInfo:{name:"Rustudio Meta AI Extension",version:"0.2.1"}}});
  const sessionId=init.sessionId;
  const headers={"Content-Type":"application/json"}; if(token)headers.Authorization="Bearer "+token; if(sessionId)headers["Mcp-Session-Id"]=sessionId;
  await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})});
  const listed=await rpc(endpoint,token,{jsonrpc:"2.0",id:2,method:"tools/list",params:{}},sessionId);
  const tools=listed.result.tools||[];
  if(!tools.length)throw new Error("Connected, but Rustudio returned no MCP tools.");
  await browser.storage.local.set({rustudioMcp:{endpoint,token,sessionId:listed.sessionId,tools:tools.map(t=>({name:t.name,description:t.description||"",inputSchema:t.inputSchema||{type:"object",properties:{}},annotations:t.annotations||{}})),connectedAt:Date.now()}});
  return {connected:true,toolCount:tools.length,tools:tools.map(t=>t.name)};
}

browser.runtime.onMessage.addListener(message=>{
  if(!message||!message.type)return;
  if(message.type==="RUSTUDIO_MCP_CONNECT")return connectRustudio(message.endpoint,message.token).then(result=>({ok:true,...result})).catch(error=>({ok:false,error:error.message||"Connection failed"}));
  if(message.type==="RUSTUDIO_MCP_STATUS")return browser.storage.local.get("rustudioMcp").then(({rustudioMcp})=>({connected:!!rustudioMcp?.sessionId&&!!rustudioMcp?.tools?.length,toolCount:rustudioMcp?.tools?.length||0,tools:rustudioMcp?.tools||[]}));
  if(message.type==="RUSTUDIO_MCP_DISCONNECT")return browser.storage.local.remove("rustudioMcp").then(()=>({ok:true,connected:false}));
  if(message.type==="RUSTUDIO_MCP_TOOL")return callMcpTool(message.name,message.args).then(result=>({ok:true,result})).catch(error=>({ok:false,error:error.message||"MCP call failed"}));
});
