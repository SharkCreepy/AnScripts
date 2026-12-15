import { useEffect, useMemo, useState } from "react";
import { Bot, ChevronRight, Code2, FileCode2, Folder, FolderOpen, GitBranch, Menu, MessageSquare, Plus, Send, Settings2, ShieldCheck, Smartphone, Sparkles, X, RefreshCw, PlugZap, Save, Search, AlertCircle, CheckCircle2 } from "lucide-react";
import { RustudioMCP, unpackToolResult, type McpTool } from "./mcp";

type TreeNode = { name?:string; path?:string; className?:string; class?:string; id?:string; children?:TreeNode[]; childCount?:number; child_count?:number };
const starterCode = "-- Connect to Rustudio to load a real script.\n-- Select a Script or LocalScript in the Explorer.";
function App() {
  const [endpoint,setEndpoint] = useState(localStorage.getItem("rustudio-mcp-endpoint") || "");
  const [bearerToken,setBearerToken] = useState(localStorage.getItem("rustudio-mcp-token") || "");
  const [client,setClient] = useState<RustudioMCP|null>(null);
  const [tools,setTools] = useState<McpTool[]>([]);
  const [connected,setConnected] = useState(false);
  const [connecting,setConnecting] = useState(false);
  const [error,setError] = useState("");
  const [tree,setTree] = useState<TreeNode[]>([]);
  const [selectedPath,setSelectedPath] = useState("");
  const [code,setCode] = useState(starterCode);
  const [originalCode,setOriginalCode] = useState(starterCode);
  const [loadingTree,setLoadingTree] = useState(false);
  const [loadingSource,setLoadingSource] = useState(false);
  const [showConnect,setShowConnect] = useState(false);
  const [showReview,setShowReview] = useState(false);
  const [mobilePanel,setMobilePanel] = useState(false);
  const [tab,setTab] = useState<"explorer"|"chat">("explorer");
  const [prompt,setPrompt] = useState("");
  const [messages,setMessages] = useState([{role:"assistant",text:"Connect your Rustudio session to inspect the live DataModel, open scripts, and prepare reviewed changes. This workspace does not send edits until you approve them."}]);
  const [search,setSearch] = useState("");
  const [metaBridgePending,setMetaBridgePending] = useState<string|null>(null);
  const dirty = code !== originalCode;
  const fileName = selectedPath.split(".").pop() || "No script selected";
  const filteredTree = useMemo(()=>tree.filter(x => !search || (x.path||x.name||"").toLowerCase().includes(search.toLowerCase())),[tree,search]);

  useEffect(()=>()=>{ client?.close(); },[client]);
  useEffect(()=>{
    function onMetaBridgeMessage(event:MessageEvent) {
      if (event.source !== window || event.origin !== location.origin) return;
      const data = event.data;
      if (!data || data.source !== "RUSTUDIO_META_EXTENSION") return;
      if (data.type === "META_ERROR") {
        setMetaBridgePending(null);
        setMessages(old=>[...old,{role:"assistant",text:"Meta AI bridge error: "+(data.error||"Unknown error")}]);
        return;
      }
      if (data.type === "META_REPLY") {
        setMetaBridgePending(null);
        const reply=String(data.text||"");
        const match=reply.match(/```(?:lua|luau)?\\s*([\\s\\S]*?)```/i);
        if (match && selectedPath) {
          setCode(match[1].trim());
          setMessages(old=>[...old,{role:"assistant",text:"Meta AI returned a code block. I've placed it in the editor as an unapproved draft. Review it before applying."},{role:"assistant",text:reply}]);
        } else {
          setMessages(old=>[...old,{role:"assistant",text:reply}]);
        }
      }
    }
    window.addEventListener("message",onMetaBridgeMessage);
    return ()=>window.removeEventListener("message",onMetaBridgeMessage);
  },[selectedPath]);
  async function connectBridge() {
    if (!endpoint.trim()) { setError("Paste the MCP URL shown by Rustudio."); return; }
    setConnecting(true); setError("");
    try {
      const next = new RustudioMCP(endpoint,bearerToken);
      const available = await next.connect();
      setClient(next); setTools(available); setConnected(true);
      localStorage.setItem("rustudio-mcp-endpoint",endpoint.trim());
      localStorage.setItem("rustudio-mcp-token",bearerToken.trim());
      setShowConnect(false);
      await loadTree(next);
    } catch(e:any) { setConnected(false); setError(e?.message || "Could not connect. Check the URL and browser access."); }
    finally { setConnecting(false); }
  }
  async function loadTree(active=client) {
    if (!active) return;
    setLoadingTree(true); setError("");
    try {
      const raw = unpackToolResult(await active.call("get_tree",{path:"game",depth:4,limit:1000}));
      const parsed = JSON.parse(raw);
      const rows = Array.isArray(parsed) ? parsed : parsed.instances || parsed.items || parsed.children || parsed.results || [];
      setTree(rows.map((x:any)=>({name:x.name,path:x.path||x.full_name||x.fullName||x.name,className:x.class||x.className||x.class_name,id:x.id,childCount:x.child_count||x.childCount})));
    } catch(e:any) { setError("Explorer load failed: "+(e?.message||"Unknown error")); }
    finally { setLoadingTree(false); }
  }
  async function openScript(path:string) {
    if (!client) return;
    setSelectedPath(path); setLoadingSource(true); setTab("explorer"); setMobilePanel(false); setError("");
    try {
      const raw = unpackToolResult(await client.call("get_source",{path}));
      const parsed = (()=>{try{return JSON.parse(raw)}catch{return null}})();
      const source = typeof parsed==="string" ? parsed : parsed?.source ?? parsed?.content ?? raw;
      setCode(source); setOriginalCode(source);
    } catch(e:any) { setError("Could not read script: "+(e?.message||"Unknown error")); }
    finally { setLoadingSource(false); }
  }
  async function applyChanges() {
    if (!client || !selectedPath || !dirty) return;
    setLoadingSource(true); setError("");
    try {
      const result = await client.call("set_source",{path:selectedPath,source:code});
      if ((result as any)?.isError) throw new Error(unpackToolResult(result));
      setOriginalCode(code); setShowReview(false);
      setMessages(old=>[...old,{role:"assistant",text:"Approved change sent to Rustudio for "+selectedPath+". Verify the script in the editor before publishing."}]);
    } catch(e:any) { setError("Apply failed: "+(e?.message||"Unknown error")); }
    finally { setLoadingSource(false); }
  }
  function sendMessage() {
    const value=prompt.trim(); if(!value)return;
    const requestId="meta-"+Date.now();
    const scriptContext=selectedPath ? "\\n\\nSelected Roblox Luau script ("+selectedPath+"):\\n```lua\\n"+code+"\\n```" : "";
    const fullPrompt=value+scriptContext+"\\n\\nReturn the complete corrected Luau script in a fenced code block. Preserve unrelated behavior. Do not claim to have edited Roblox directly.";
    setMessages(old=>[...old,{role:"user",text:value},{role:"assistant",text:"Sending your request to Meta AI through the Firefox extension…"}]);
    setMetaBridgePending(requestId);
    window.postMessage({source:"RUSTUDIO_AI",type:"SEND_TO_META_AI",requestId,prompt:fullPrompt},location.origin);
    setPrompt("");
  }
  const scriptRows=filteredTree.filter(x=>/Script$|ModuleScript|LocalScript|Script/.test(x.className||"") || /\\.lua(u)?$/i.test(x.path||""));
  return <div className="app-shell">
    <header className="topbar">
      <button className="icon-btn mobile-only" onClick={()=>setMobilePanel(!mobilePanel)}><Menu size={19}/></button>
      <div className="brand-mark"><Code2 size={18}/></div><div className="brand-name">Rustudio <span>AI</span></div>
      <div className="top-divider"/><div className="project-name">Live workspace <ChevronRight size={14}/></div><div className="top-spacer"/>
      <button className={connected?"connection-pill is-connected":"connection-pill"} onClick={()=>setShowConnect(true)}><span className="status-dot"/>{connected?"Rustudio connected":"Connect Rustudio"}</button>
      <button className="icon-btn" onClick={()=>setShowConnect(true)} aria-label="Connection settings"><Settings2 size={18}/></button>
    </header>
    <div className="workspace">
      <aside className={mobilePanel?"sidebar sidebar-open":"sidebar"}>
        <div className="sidebar-head"><span>LIVE EXPLORER</span><button className="tiny-btn" onClick={()=>loadTree()} disabled={!connected||loadingTree}><RefreshCw size={15}/></button></div>
        <div className="project-root"><FolderOpen size={16}/><strong>{connected?"DataModel":"No session"}</strong><span className="muted-count">{tree.length}</span></div>
        <div className="explorer-search"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find an instance"/></div>
        <div className="file-tree">
          {!connected && <div className="empty-state">Connect your Rustudio MCP endpoint to load the live Explorer.</div>}
          {loadingTree && <div className="empty-state">Loading instances…</div>}
          {connected && !loadingTree && filteredTree.length===0 && <div className="empty-state">No matching instances returned.</div>}
          {filteredTree.map((item,i)=><button key={item.id||item.path||i} className={selectedPath===item.path?"tree-item selected":"tree-item"} onClick={()=>item.className?.includes("Script")||/\\.lua(u)?$/i.test(item.path||"")?openScript(item.path||item.name||""):undefined}>
            {item.className?.includes("Script")||/\\.lua(u)?$/i.test(item.path||"")?<FileCode2 size={15}/>:<Folder size={15}/>}
            <span>{item.path||item.name}</span><small>{item.className||""}</small>
          </button>)}
        </div>
        <div className="sidebar-bottom">
          <div className="bridge-card"><div className="bridge-icon"><PlugZap size={17}/></div><div><strong>{connected?"Bridge ready":"Connect Rustudio"}</strong><p>{connected?tools.length+" tools available":"Paste your MCP endpoint."}</p></div><button className="bridge-action" onClick={()=>setShowConnect(true)}>Setup</button></div>
          <div className="profile-row"><div className="avatar">AI</div><div><strong>Rustudio AI</strong><small>Browser workspace</small></div><ShieldCheck size={16}/></div>
        </div>
      </aside>
      {mobilePanel&&<button className="scrim" onClick={()=>setMobilePanel(false)}/>}
      <main className="main-panel">
        <div className="tabbar"><button className={tab==="explorer"?"tab active":"tab"} onClick={()=>setTab("explorer")}><Code2 size={15}/> Script editor</button><button className={tab==="chat"?"tab active":"tab"} onClick={()=>setTab("chat")}><MessageSquare size={15}/> Assistant</button><div className="tab-spacer"/><span className="branch-label"><GitBranch size={13}/> {connected?"Rustudio live":"offline"}</span></div>
        {tab==="explorer"?<section className="editor-view">
          <div className="editor-toolbar"><div className="file-label"><FileCode2 size={15}/>{selectedPath||"Select a script"}{dirty&&<span className="unsaved-dot"/>}</div><div className="toolbar-spacer"/><button className="secondary-btn" onClick={()=>{setCode(originalCode)}} disabled={!dirty}>Discard</button><button className="run-btn" onClick={()=>setShowReview(true)} disabled={!dirty||!connected}><ShieldCheck size={14}/> Review & apply</button></div>
          {loadingSource?<div className="empty-state">Reading script from Rustudio…</div>:<div className="editor-area"><div className="line-numbers">{code.split("\n").map((_,i)=><div key={i}>{i+1}</div>)}</div><textarea className="code-editor" spellCheck={false} value={code} onChange={e=>setCode(e.target.value)} placeholder={starterCode}/></div>}
          <div className="editor-status"><span>{connected?"MCP connected":"Not connected"}</span><span>{code.split("\n").length} lines</span><span>{dirty?"Unsaved draft":"Synced source"}</span></div>
        </section>:<section className="chat-view"><div className="chat-scroll"><div className="welcome-block"><div className="welcome-icon"><Sparkles size={21}/></div><h1>Rustudio AI workspace</h1><p>Inspect scripts, understand project structure, and prepare controlled changes.</p><div className="suggestion-grid">{["Show project scripts","Explain selected script","Help debug an error"].map(x=><button key={x} onClick={()=>setPrompt(x)}><Sparkles size={14}/>{x}</button>)}</div></div><div className="messages">{messages.map((m,i)=><div className={"message "+m.role} key={i}><div className="message-avatar">{m.role==="assistant"?<Bot size={16}/>:"S"}</div><div className="message-content"><div className="message-author">{m.role==="assistant"?"Rustudio AI":"You"}</div><p>{m.text}</p></div></div>)}</div></div><div className="composer-wrap"><div className="composer"><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage()}}} placeholder="Ask about your connected project…" rows={2}/><div className="composer-footer"><span><ShieldCheck size={13}/> Writes require your approval</span><button className="send-btn" onClick={sendMessage} disabled={!prompt.trim()}><Send size={16}/></button></div></div><div className="disclaimer">Meta AI bridge requires the Rustudio Firefox extension. Returned code stays an unapproved draft.</div></div></section>}
      </main>
    </div>
    {showConnect&&<div className="modal-backdrop" onClick={()=>setShowConnect(false)}><div className="proposal-modal" onClick={e=>e.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">RUSTUDIO MCP BRIDGE</span><h2>Connect your Studio session</h2></div><button className="icon-btn" onClick={()=>setShowConnect(false)}><X size={18}/></button></div><p className="modal-copy">Paste the MCP endpoint shown in Rustudio. It contains a private access token. Do not share it or commit it to GitHub. It is stored only in this browser on this device.</p><input className="endpoint-input" value={endpoint} onChange={e=>setEndpoint(e.target.value)} placeholder="MCP endpoint URL" autoCapitalize="none" autoCorrect="off"/><input className="endpoint-input" style={{marginTop:8}} type="password" value={bearerToken} onChange={e=>setBearerToken(e.target.value)} placeholder="Bearer Token from Rustudio MCP Settings" autoCapitalize="none" autoCorrect="off"/>{error&&<div className="error-line"><AlertCircle size={15}/>{error}</div>}<div className="modal-actions"><button className="secondary-btn" onClick={()=>{setEndpoint("");setBearerToken("");localStorage.removeItem("rustudio-mcp-endpoint");localStorage.removeItem("rustudio-mcp-token");setConnected(false);setClient(null)}}>Clear saved URL</button><button className="run-btn" onClick={connectBridge} disabled={connecting}>{connecting?<RefreshCw size={14} className="spin"/>:<PlugZap size={14}/>} {connecting?"Connecting…":"Connect"}</button></div></div></div>}
    {showReview&&<div className="modal-backdrop" onClick={()=>setShowReview(false)}><div className="proposal-modal" onClick={e=>e.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">CHANGE APPROVAL</span><h2>Apply this script update?</h2></div><button className="icon-btn" onClick={()=>setShowReview(false)}><X size={18}/></button></div><div className="review-note"><ShieldCheck size={18}/><div><strong>This writes to your open Rustudio session.</strong><p>Target: {selectedPath}. Review the editor contents before approving.</p></div></div><div className="review-file"><FileCode2 size={16}/><span>{selectedPath}</span><span className="review-state">Modified</span></div><div className="modal-actions"><button className="secondary-btn" onClick={()=>setShowReview(false)}>Cancel</button><button className="run-btn" onClick={applyChanges} disabled={loadingSource}><Save size={14}/> {loadingSource?"Applying…":"Approve & apply"}</button></div></div></div>}
    {error&&!showConnect&&<div className="toast-error"><AlertCircle size={15}/>{error}<button onClick={()=>setError("")}><X size={14}/></button></div>}
  </div>;
}
export default App;
