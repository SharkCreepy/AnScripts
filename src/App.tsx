import { useMemo, useState } from "react";
import { Bot, ChevronDown, ChevronRight, Code2, FileCode2, Folder, FolderOpen, GitBranch, Menu, MessageSquare, PanelLeft, Play, Plus, Send, Settings2, ShieldCheck, Smartphone, Sparkles, Terminal, X } from "lucide-react";

type FileItem = { name: string; kind: "folder" | "file"; indent?: number };
const initialFiles: FileItem[] = [
  { name: "Workspace", kind: "folder" },
  { name: "ServerScriptService", kind: "folder" },
  { name: "Main.server.lua", kind: "file", indent: 1 },
  { name: "ReplicatedStorage", kind: "folder" },
  { name: "Modules", kind: "folder", indent: 1 },
  { name: "BallController.lua", kind: "file", indent: 2 },
  { name: "MatchManager.lua", kind: "file", indent: 2 },
  { name: "StarterPlayer", kind: "folder" },
  { name: "StarterPlayerScripts", kind: "folder", indent: 1 },
  { name: "Client.client.lua", kind: "file", indent: 2 },
];

const starterCode = `-- MatchManager.lua
local MatchManager = {}

local MATCH_DURATION = 90
local remainingTime = MATCH_DURATION
local isRunning = false

function MatchManager.Start()
    if isRunning then return end
    isRunning = true
    remainingTime = MATCH_DURATION

    while isRunning and remainingTime > 0 do
        task.wait(1)
        remainingTime -= 1
    end

    if remainingTime <= 0 then
        MatchManager.End()
    end
end

function MatchManager.End()
    isRunning = false
    print("Match finished")
end

return MatchManager`;

function App() {
  const [activeTab, setActiveTab] = useState<"chat" | "code">("chat");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState([
    { role: "assistant", text: "I'm ready to help with your Roblox project. Ask me to explain, create, or improve a script. Changes will be shown for review before anything is applied." }
  ]);
  const [selectedFile, setSelectedFile] = useState("MatchManager.lua");
  const [code, setCode] = useState(starterCode);
  const [mobilePanel, setMobilePanel] = useState(false);
  const [showProposal, setShowProposal] = useState(false);
  const [connected, setConnected] = useState(false);

  const fileCount = useMemo(() => initialFiles.filter(f => f.kind === "file").length, []);

  function sendMessage() {
    const value = prompt.trim();
    if (!value) return;
    setMessages(old => [...old, { role: "user", text: value }, { role: "assistant", text: "I can prepare that change. The live Rustudio bridge is not configured in this prototype yet, so I won't claim to have edited your game. When the bridge is connected, I'll inspect the relevant scripts, propose a patch, and wait for your approval." }]);
    setPrompt("");
  }

  return <div className="app-shell">
    <header className="topbar">
      <button className="icon-btn mobile-only" onClick={() => setMobilePanel(!mobilePanel)} aria-label="Toggle explorer"><Menu size={19}/></button>
      <div className="brand-mark"><Code2 size={18}/></div>
      <div className="brand-name">Rustudio <span>AI</span></div>
      <div className="top-divider"/>
      <div className="project-name">Untitled project <ChevronDown size={14}/></div>
      <div className="top-spacer"/>
      <div className={`connection-pill ${connected ? "is-connected" : ""}`}><span className="status-dot"/>{connected ? "Rustudio connected" : "Bridge not connected"}</div>
      <button className="icon-btn settings-btn" aria-label="Settings"><Settings2 size={18}/></button>
    </header>

    <div className="workspace">
      <aside className={`sidebar ${mobilePanel ? "sidebar-open" : ""}`}>
        <div className="sidebar-head"><span>PROJECT</span><button className="tiny-btn" aria-label="Add file"><Plus size={16}/></button></div>
        <div className="project-root"><FolderOpen size={16}/> <strong>PTFA Project</strong><span className="muted-count">{fileCount}</span></div>
        <div className="file-tree">
          {initialFiles.map((file, i) => <button key={file.name} className={`tree-item ${selectedFile === file.name ? "selected" : ""}`} style={{ paddingLeft: 12 + (file.indent || 0) * 17 }} onClick={() => { if (file.kind === "file") { setSelectedFile(file.name); setActiveTab("code"); setMobilePanel(false); } }}>
            {file.kind === "folder" ? <><ChevronRight size={13}/><Folder size={15}/></> : <><span className="tree-spacer"/><FileCode2 size={15}/></>}
            <span>{file.name}</span>
          </button>)}
        </div>
        <div className="sidebar-bottom">
          <div className="bridge-card">
            <div className="bridge-icon"><Smartphone size={17}/></div>
            <div><strong>Connect Rustudio</strong><p>Link your open Studio session.</p></div>
            <button className="bridge-action" onClick={() => setConnected(false)}>Setup</button>
          </div>
          <div className="profile-row"><div className="avatar">S</div><div><strong>Workspace</strong><small>Local session</small></div><Settings2 size={16}/></div>
        </div>
      </aside>

      {mobilePanel && <button className="scrim" onClick={() => setMobilePanel(false)} aria-label="Close explorer"/>}

      <main className="main-panel">
        <div className="tabbar">
          <button className={activeTab === "chat" ? "tab active" : "tab"} onClick={() => setActiveTab("chat")}><MessageSquare size={15}/> AI Assistant</button>
          <button className={activeTab === "code" ? "tab active" : "tab"} onClick={() => setActiveTab("code")}><Code2 size={15}/> {selectedFile}</button>
          <div className="tab-spacer"/>
          <span className="branch-label"><GitBranch size={13}/> main</span>
        </div>

        {activeTab === "chat" ? <section className="chat-view">
          <div className="chat-scroll">
            <div className="welcome-block">
              <div className="welcome-icon"><Sparkles size={21}/></div>
              <h1>Build with Rustudio AI</h1>
              <p>Your Roblox scripting workspace. Describe what you want to build or change.</p>
              <div className="suggestion-grid">
                {["Explain a script","Create a new command","Fix a bug","Improve performance"].map(item => <button key={item} onClick={() => setPrompt(item)}><Sparkles size={14}/>{item}</button>)}
              </div>
            </div>
            <div className="messages">
              {messages.map((m, i) => <div className={`message ${m.role}`} key={i}>
                <div className="message-avatar">{m.role === "assistant" ? <Bot size={16}/> : "S"}</div>
                <div className="message-content"><div className="message-author">{m.role === "assistant" ? "Rustudio AI" : "You"}</div><p>{m.text}</p></div>
              </div>)}
            </div>
          </div>
          <div className="composer-wrap">
            <div className="composer">
              <textarea value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder="Ask Rustudio AI to build or change something..." rows={2}/>
              <div className="composer-footer"><span><ShieldCheck size={13}/> Review changes before applying</span><button className="send-btn" onClick={sendMessage} disabled={!prompt.trim()}><Send size={16}/></button></div>
            </div>
            <div className="disclaimer">AI can make mistakes. Review scripts before publishing.</div>
          </div>
        </section> : <section className="editor-view">
          <div className="editor-toolbar"><div className="file-label"><FileCode2 size={15}/>{selectedFile}<span className="unsaved-dot"/></div><div className="toolbar-spacer"/><button className="secondary-btn" onClick={() => setShowProposal(true)}>Review changes</button><button className="run-btn" onClick={() => setShowProposal(true)}><Play size={14}/> Apply</button></div>
          <div className="editor-area"><div className="line-numbers">{code.split("\n").map((_, i) => <div key={i}>{i + 1}</div>)}</div><textarea className="code-editor" spellCheck={false} value={code} onChange={e => setCode(e.target.value)}/></div>
          <div className="editor-status"><span>Lua</span><span>UTF-8</span><span>{code.split("\n").length} lines</span></div>
        </section>}
      </main>
    </div>

    {showProposal && <div className="modal-backdrop" onClick={() => setShowProposal(false)}><div className="proposal-modal" onClick={e => e.stopPropagation()}>
      <div className="modal-heading"><div><span className="eyebrow">CHANGE REVIEW</span><h2>Review before applying</h2></div><button className="icon-btn" onClick={() => setShowProposal(false)}><X size={18}/></button></div>
      <div className="review-note"><ShieldCheck size={18}/><div><strong>No live changes have been made.</strong><p>This prototype edits only the text shown in this browser.</p></div></div>
      <div className="review-file"><FileCode2 size={16}/><span>{selectedFile}</span><span className="review-state">Draft</span></div>
      <div className="modal-actions"><button className="secondary-btn" onClick={() => setShowProposal(false)}>Back to editor</button><button className="run-btn" onClick={() => setShowProposal(false)}>Got it</button></div>
    </div></div>}
  </div>;
}

export default App;