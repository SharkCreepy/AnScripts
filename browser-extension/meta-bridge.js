(() => {
  if (window.__rustudioMetaPanelInstalled) return;
  window.__rustudioMetaPanelInstalled = true;

  const style = document.createElement("style");
  style.textContent = `
    #rustudio-mcp-panel{font:13px/1.4 system-ui,-apple-system,sans-serif;color:var(--primary-text, #222);background:var(--surface-background, #f7f7f7);border:1px solid var(--web-wash, #d8d8d8);border-radius:14px;padding:11px;margin:8px 0;max-width:100%;box-sizing:border-box}
    #rustudio-mcp-panel *{box-sizing:border-box}
    #rustudio-mcp-panel .rm-row{display:flex;align-items:center;gap:8px}
    #rustudio-mcp-panel .rm-title{font-weight:700;flex:1}
    #rustudio-mcp-panel .rm-status{font-size:12px;display:flex;align-items:center;gap:6px;color:#b45309}
    #rustudio-mcp-panel .rm-dot{width:8px;height:8px;border-radius:50%;background:#d97706}
    #rustudio-mcp-panel[data-connected="true"] .rm-status{color:#15803d}
    #rustudio-mcp-panel[data-connected="true"] .rm-dot{background:#16a34a}
    #rustudio-mcp-panel input{width:100%;min-width:0;margin-top:8px;padding:10px;border:1px solid #9995;border-radius:9px;background:transparent;color:inherit;font:inherit}
    #rustudio-mcp-panel button{border:0;border-radius:9px;padding:9px 13px;font:600 13px system-ui;cursor:pointer}
    #rustudio-mcp-panel .rm-start{background:#242424;color:#fff;white-space:nowrap}
    #rustudio-mcp-panel .rm-start:disabled{opacity:.55}
    #rustudio-mcp-panel .rm-disconnect{background:transparent;color:inherit;border:1px solid #9998}
    #rustudio-mcp-panel .rm-help{font-size:11px;opacity:.7;margin:7px 0 0}
    #rustudio-mcp-panel .rm-error{color:#dc2626;font-size:12px;margin-top:7px;overflow-wrap:anywhere}
    #rustudio-mcp-panel .rm-connected-note{font-size:12px;opacity:.8;margin-top:6px}
  `;
  document.documentElement.appendChild(style);

  const panel = document.createElement("section");
  panel.id = "rustudio-mcp-panel";
  panel.innerHTML = `
    <div class="rm-row">
      <div class="rm-title">Rustudio MCP</div>
      <div class="rm-status"><span class="rm-dot"></span><span class="rm-status-text">Disconnected</span></div>
    </div>
    <div class="rm-fields">
      <input class="rm-endpoint" type="url" placeholder="Rustudio MCP URL" autocomplete="off" autocapitalize="off" spellcheck="false">
      <input class="rm-token" type="password" placeholder="Bearer token (if required)" autocomplete="off">
      <div class="rm-row" style="margin-top:8px">
        <button class="rm-start" type="button">Start connection</button>
      </div>
      <p class="rm-help">Enter your Rustudio MCP endpoint. Credentials are stored in this extension on this device.</p>
    </div>
    <div class="rm-connected-view" hidden>
      <div class="rm-connected-note"></div>
      <div class="rm-row" style="margin-top:8px"><button class="rm-disconnect" type="button">Disconnect</button></div>
    </div>
    <div class="rm-error" hidden></div>
  `;

  const $ = selector => panel.querySelector(selector);
  const statusText = $(".rm-status-text");
  const fields = $(".rm-fields");
  const connectedView = $(".rm-connected-view");
  const errorBox = $(".rm-error");
  const startButton = $(".rm-start");

  function setStatus(connected, count) {
    panel.dataset.connected = connected ? "true" : "false";
    statusText.textContent = connected ? "Connected" : "Disconnected";
    fields.hidden = connected;
    connectedView.hidden = !connected;
    $(".rm-connected-note").textContent = connected ? "Rustudio MCP is responding · " + count + " tools available." : "";
    errorBox.hidden = true;
  }

  async function checkSaved() {
    try {
      const result = await browser.runtime.sendMessage({type:"RUSTUDIO_MCP_STATUS"});
      if (result?.connected) setStatus(true,result.toolCount);
      else setStatus(false,0);
    } catch (_) { setStatus(false,0); }
  }

  startButton.addEventListener("click", async () => {
    const endpoint = $(".rm-endpoint").value.trim();
    const token = $(".rm-token").value.trim();
    if (!endpoint) {
      errorBox.textContent = "Enter your Rustudio MCP URL first.";
      errorBox.hidden = false;
      return;
    }
    startButton.disabled = true;
    startButton.textContent = "Connecting…";
    errorBox.hidden = true;
    try {
      const result = await browser.runtime.sendMessage({type:"RUSTUDIO_MCP_CONNECT",endpoint,token});
      if (!result?.ok) throw new Error(result?.error || "Connection failed.");
      setStatus(true,result.toolCount);
    } catch (error) {
      errorBox.textContent = error.message || "Could not connect to Rustudio.";
      errorBox.hidden = false;
      setStatus(false,0);
    } finally {
      startButton.disabled = false;
      startButton.textContent = "Start connection";
    }
  });

  $(".rm-disconnect").addEventListener("click", async () => {
    await browser.runtime.sendMessage({type:"RUSTUDIO_MCP_DISCONNECT"});
    setStatus(false,0);
  });

  function findComposer() {
    const candidates = [...document.querySelectorAll('[contenteditable="true"],textarea,[role="textbox"]')]
      .filter(el=>el.getClientRects().length);
    return candidates[candidates.length-1] || null;
  }
  function mount() {
    const composer = findComposer();
    if (!composer || !composer.parentElement) return false;
    const host = composer.closest("form") || composer.parentElement.parentElement || composer.parentElement;
    if (panel.parentElement !== host) {
      if (panel.parentElement) panel.remove();
      host.insertBefore(panel,host.firstChild);
    }
    return true;
  }

  const observer = new MutationObserver(()=>mount());
  observer.observe(document.documentElement,{childList:true,subtree:true});
  mount();
  checkSaved();
})();