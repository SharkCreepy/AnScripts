export type McpTool = { name: string; description?: string; inputSchema?: unknown };
type Rpc = { jsonrpc: "2.0"; id?: number; method: string; params?: unknown };
export class RustudioMCP {
  endpoint: string;
  sessionId?: string;
  private nextId = 1;
  tools: McpTool[] = [];
  constructor(endpoint: string, private bearerToken = "") { this.endpoint = endpoint.trim().replace(/\/$/, ""); }
  private async request(payload: Rpc): Promise<any> {
    const headers: Record<string,string> = { "Content-Type":"application/json", "Accept":"application/json, text/event-stream" };
    if (this.bearerToken.trim()) headers["Authorization"] = `Bearer ${this.bearerToken.trim()}`;
    if (this.sessionId) headers["Mcp-Session-Id"] = this.sessionId;
    const response = await fetch(this.endpoint, { method:"POST", headers, body:JSON.stringify(payload) });
    if (!response.ok) throw new Error(`Rustudio returned HTTP ${response.status}: ${response.statusText}`);
    const sid = response.headers.get("Mcp-Session-Id"); if (sid) this.sessionId = sid;
    const type = response.headers.get("content-type") || "";
    if (type.includes("text/event-stream")) {
      const raw = await response.text();
      const data = raw.split("\n").filter(x => x.startsWith("data:")).map(x => x.slice(5).trim()).join("\n");
      if (!data) return {};
      const parsed = JSON.parse(data);
      if (parsed.error) throw new Error(parsed.error.message || "MCP request failed");
      return parsed.result;
    }
    const body = await response.text();
    if (!body) return {};
    const parsed = JSON.parse(body);
    if (parsed.error) throw new Error(parsed.error.message || "MCP request failed");
    return parsed.result ?? parsed;
  }
  async connect() {
    await this.request({jsonrpc:"2.0",id:this.nextId++,method:"initialize",params:{protocolVersion:"2025-03-26",capabilities:{},clientInfo:{name:"Rustudio AI Web",version:"0.2.0"}}});
    await fetch(this.endpoint,{method:"POST",headers:{"Content-Type":"application/json",...(this.sessionId?{"Mcp-Session-Id":this.sessionId}:{}),...(this.bearerToken.trim()?{"Authorization":`Bearer ${this.bearerToken.trim()}`}:{})},body:JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})});
    const result = await this.request({jsonrpc:"2.0",id:this.nextId++,method:"tools/list",params:{}});
    this.tools = result.tools || [];
    return this.tools;
  }
  async call(name:string,args:Record<string,unknown> = {}) {
    return this.request({jsonrpc:"2.0",id:this.nextId++,method:"tools/call",params:{name,arguments:args}});
  }
  async close() {
    if (this.sessionId) await fetch(this.endpoint,{method:"DELETE",headers:{"Mcp-Session-Id":this.sessionId}}).catch(()=>{});
  }
}
export function unpackToolResult(result:any): string {
  if (result?.isError) throw new Error(result.content?.map((x:any)=>x.text).join("\n") || "Rustudio tool failed");
  const texts = (result?.content || []).filter((x:any)=>x.type==="text").map((x:any)=>x.text);
  return texts.length ? texts.join("\n") : JSON.stringify(result,null,2);
}
