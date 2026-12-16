(() => {
  if (window.__rustudioAIChatInstalled) return;
  window.__rustudioAIChatInstalled = true;

  const AI_PLATFORM = (() => {
    const host = location.hostname.toLowerCase();
    if (/(^|\.)meta\.ai$/.test(host)) return {id:"meta",name:"Meta AI"};
    if (/(^|\.)qwen\.ai$/.test(host)) return {id:"qwen",name:"Qwen"};
    if (/(^|\.)deepseek\.com$/.test(host)) return {id:"deepseek",name:"DeepSeek"};
    return {id:"generic",name:"AI chat"};
  })();
  const platformName = AI_PLATFORM.name;

  const style = document.createElement("style");
  style.textContent = "#rustudio-chat-status{position:fixed;z-index:2147483646;display:flex;align-items:center;gap:9px;box-sizing:border-box;padding:9px 13px;border:1px solid rgba(148,163,184,.24);border-radius:13px;background:rgba(20,22,27,.97);color:#f3f4f6;box-shadow:0 5px 22px rgba(0,0,0,.24);font:12px/1.2 system-ui,sans-serif;backdrop-filter:blur(14px);cursor:pointer;pointer-events:auto}#rustudio-chat-status i{width:8px;height:8px;flex:0 0 8px;border-radius:50%;background:#d97706;box-shadow:0 0 0 3px rgba(217,119,6,.13)}#rustudio-chat-status[data-on=true] i{background:#22c55e;box-shadow:0 0 0 3px rgba(34,197,94,.14)}#rustudio-chat-status span{font-weight:600;white-space:nowrap}#rustudio-chat-status small{margin-left:auto;color:#a1a1aa;font-size:11px;white-space:nowrap}#rustudio-chat-panel{position:fixed;z-index:2147483647;display:none;box-sizing:border-box;width:min(360px,calc(100vw - 24px));padding:15px;border:1px solid rgba(148,163,184,.25);border-radius:14px;background:#17191f;color:#f4f4f5;box-shadow:0 12px 40px rgba(0,0,0,.45);font:13px/1.4 system-ui,sans-serif}#rustudio-chat-panel[data-open=true]{display:block}#rustudio-chat-panel strong{display:block;margin-bottom:5px;font-size:14px}#rustudio-chat-panel p{margin:0 0 11px;color:#a1a1aa;font-size:12px}#rustudio-chat-panel input{display:block;box-sizing:border-box;width:100%;margin:7px 0;padding:10px;border:1px solid #3f424b;border-radius:8px;background:#101116;color:#fff;font:13px system-ui}#rustudio-chat-panel button{padding:9px 12px;border:0;border-radius:8px;background:#f4f4f5;color:#111;font-weight:650}#rustudio-chat-panel button:disabled{opacity:.45}#rustudio-chat-panel .row{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px}#rustudio-chat-panel .secondary{background:#30333b;color:#eee}#rustudio-chat-panel .hint{margin-top:9px;font-size:11px;color:#a1a1aa}";

  style.textContent += "#rustudio-tool-console{padding:16px;border-color:#343944;background:#111318;color:#f5f5f5;font:13px/1.45 system-ui,sans-serif}#rustudio-tool-console .rt-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:16px}#rustudio-tool-console .rt-head strong{font-size:17px}#rustudio-tool-console .rt-head p{margin:4px 0 0}#rustudio-tool-console label{display:block;margin:13px 0 5px;color:#d4d4d8;font-weight:650}#rustudio-tool-console select,#rustudio-tool-console textarea{margin:0;background:#090a0d;border-color:#343944;border-radius:9px;font:13px/1.5 ui-monospace,monospace}#rustudio-tool-console select{min-height:42px}#rustudio-tool-console textarea{min-height:150px}#rustudio-tool-console .rt-log{margin-top:8px;border:1px solid #292e38;border-radius:9px;overflow:hidden}#rustudio-tool-console .rt-log-row{padding:9px 10px;border-bottom:1px solid #292e38}#rustudio-tool-console .rt-log-row:last-child{border-bottom:0}#rustudio-tool-console .rt-log-top{display:flex;justify-content:space-between;gap:8px}#rustudio-tool-console .rt-log-top strong{font-size:12px;overflow-wrap:anywhere}#rustudio-tool-console .rt-log-top time,#rustudio-tool-console .rt-log-meta{color:#9298a4;font-size:10px}#rustudio-tool-console .rt-log-row[data-status=error] .rt-log-meta{color:#fca5a5}#rustudio-tool-console .rt-log-row[data-status=success] .rt-log-meta{color:#86efac}#rustudio-tool-console .rt-log-row[data-status=waiting] .rt-log-meta{color:#fcd34d}#rustudio-tool-console .rt-log-row p{margin:4px 0 0;color:#c5c9d2;font-size:11px;overflow-wrap:anywhere}#rustudio-tool-console .rt-empty{padding:10px;color:#9298a4;font-size:12px}#rustudio-tool-console .rt-description{margin:8px 0;color:#a1a1aa;font-size:12px;overflow-wrap:anywhere}#rustudio-tool-console .rt-risk{display:inline-block;margin:2px 0 8px;padding:4px 8px;border-radius:6px;background:#252932;color:#d4d4d8;font-size:11px;font-weight:700}#rustudio-tool-console .rt-risk[data-risk=read]{background:#14271d;color:#86efac}#rustudio-tool-console .rt-risk[data-risk=write]{background:#302515;color:#fcd34d}#rustudio-tool-console .rt-actions{display:flex;gap:8px;margin:12px 0}#rustudio-tool-console .rt-actions button{flex:1;min-height:42px}#rustudio-tool-console button{min-height:40px;border-radius:9px}#rustudio-tool-console button:disabled{opacity:.55}#rustudio-tool-console .rt-quiet{background:#282c35;color:#e5e7eb}#rustudio-tool-console pre{max-height:34vh;border:1px solid #252932;overflow:auto;overflow-wrap:anywhere}#rustudio-tool-console details{margin-top:10px;color:#d4d4d8}#rustudio-tool-console summary{padding:8px 0;cursor:pointer}#rustudio-tool-console .muted{color:#9298a4}#rustudio-tool-console{padding-bottom:max(16px,env(safe-area-inset-bottom))}@media(max-width:520px){#rustudio-tool-console{inset:6px;width:calc(100vw - 12px);max-height:calc(100dvh - 12px);border-radius:12px;padding:13px}#rustudio-tool-console textarea{min-height:120px}#rustudio-tool-console pre{max-height:28vh}}#rustudio-approval{position:fixed;z-index:2147483647;left:12px;right:12px;bottom:72px;margin:auto;max-width:520px;box-sizing:border-box;padding:14px;border:1px solid #b7791f;border-radius:12px;background:#17191f;color:#f4f4f5;box-shadow:0 12px 40px #000b;font:13px/1.4 system-ui,sans-serif;display:none}#rustudio-approval[data-open=true]{display:block}#rustudio-approval strong{display:block;font-size:14px;margin-bottom:6px}#rustudio-approval p{margin:0 0 8px;color:#d4d4d8;font-size:12px}#rustudio-approval pre{max-height:24vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0;padding:8px;border-radius:8px;background:#0b0c10;color:#e5e7eb;font:11px/1.4 ui-monospace,monospace}#rustudio-approval .actions{display:flex;gap:8px}#rustudio-approval button{flex:1;padding:10px;border:0;border-radius:8px;background:#f4f4f5;color:#111;font-weight:700}#rustudio-approval [data-reject]{background:#383b44;color:#fff}#rustudio-tool-launcher{position:fixed;z-index:2147483646;right:12px;bottom:12px;padding:11px 14px;border:1px solid #555b68;border-radius:10px;background:#17191f;color:#fff;font:600 13px system-ui,sans-serif;box-shadow:0 5px 22px #0008;pointer-events:auto}#rustudio-tool-console{position:fixed;z-index:2147483647;inset:8px 8px 8px auto;width:min(420px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow:auto;box-sizing:border-box;padding:14px;border:1px solid #454955;border-radius:14px;background:#15171d;color:#f4f4f5;box-shadow:0 12px 40px #0009;font:13px/1.4 system-ui,sans-serif;display:none}#rustudio-tool-console[data-open=true]{display:block}#rustudio-tool-console select,#rustudio-tool-console textarea{box-sizing:border-box;width:100%;margin:7px 0;padding:10px;border:1px solid #414550;border-radius:8px;background:#0d0f14;color:#fff;font:12px/1.4 ui-monospace,monospace}#rustudio-tool-console textarea{min-height:130px;resize:vertical}#rustudio-tool-console button{padding:9px 12px;border:0;border-radius:8px;background:#eee;color:#111;font-weight:650}#rustudio-tool-console pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:38vh;overflow:auto;padding:9px;background:#0b0c10;border-radius:8px}#rustudio-tool-console .muted{color:#a1a1aa;font-size:11px}";

  /* PTFA-inspired green / white animated glass theme */
  style.textContent += `
  @keyframes rt-gradient-flow{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
  @keyframes rt-border-glow{0%,100%{box-shadow:0 0 0 1px rgba(74,222,128,.18),0 12px 42px rgba(0,0,0,.42),0 0 22px rgba(34,197,94,.08)}50%{box-shadow:0 0 0 1px rgba(255,255,255,.32),0 12px 42px rgba(0,0,0,.42),0 0 30px rgba(74,222,128,.2)}}
  @keyframes rt-soft-pulse{0%,100%{opacity:.72}50%{opacity:1}}
  #rustudio-chat-status,#rustudio-tool-launcher{background:linear-gradient(115deg,#101914,#18251d 42%,#f4fff7 50%,#173522 58%,#101914);background-size:260% 260%;animation:rt-gradient-flow 12s ease infinite;color:#fff;border:1px solid rgba(134,239,172,.55);box-shadow:0 0 20px rgba(34,197,94,.16),0 8px 26px #0008}
  #rustudio-chat-status i{background:#4ade80!important;box-shadow:0 0 0 4px rgba(74,222,128,.15),0 0 14px #4ade80!important;animation:rt-soft-pulse 2s ease-in-out infinite}
  #rustudio-tool-launcher{transition:transform .2s ease,filter .2s ease}
  #rustudio-tool-launcher:hover{transform:translateY(-2px);filter:brightness(1.16)}
  #rustudio-tool-console{background:radial-gradient(ellipse at 0% 0%,rgba(34,197,94,.14),transparent 42%),linear-gradient(145deg,#101712 0%,#111b15 38%,#101216 100%)!important;border:1px solid rgba(134,239,172,.48)!important;animation:rt-border-glow 5s ease-in-out infinite;backdrop-filter:blur(20px)}
  #rustudio-tool-console .rt-head{padding-bottom:12px;border-bottom:1px solid transparent;border-image:linear-gradient(90deg,#4ade80,rgba(255,255,255,.75),transparent) 1}
  #rustudio-tool-console .rt-head strong{background:linear-gradient(100deg,#86efac 0%,#fff 48%,#4ade80 100%);background-size:200% auto;animation:rt-gradient-flow 7s ease infinite;-webkit-background-clip:text;background-clip:text;color:transparent}
  #rustudio-tool-console label{color:#eaffef}
  #rustudio-tool-console select,#rustudio-tool-console textarea{background:rgba(5,13,8,.88)!important;border:1px solid rgba(134,239,172,.27)!important;color:#f0fff4!important;transition:border-color .2s,box-shadow .2s}
  #rustudio-tool-console select:focus,#rustudio-tool-console textarea:focus{outline:none;border-color:#86efac!important;box-shadow:0 0 0 3px rgba(74,222,128,.13),0 0 18px rgba(74,222,128,.1)}
  #rustudio-tool-console .rt-risk[data-risk=read]{background:linear-gradient(100deg,rgba(22,101,52,.65),rgba(255,255,255,.13));color:#dcfce7;border:1px solid rgba(134,239,172,.35)}
  #rustudio-tool-console .rt-risk[data-risk=write]{background:linear-gradient(100deg,rgba(22,101,52,.45),rgba(255,255,255,.1));color:#f0fff4;border:1px solid rgba(255,255,255,.25)}
  #rustudio-tool-console button{background:linear-gradient(110deg,#16a34a,#86efac 48%,#fff 53%,#22c55e 65%,#15803d);background-size:240% 240%;animation:rt-gradient-flow 9s ease infinite;color:#07130b;border:1px solid rgba(220,252,231,.7);transition:transform .18s,filter .18s,box-shadow .18s}
  #rustudio-tool-console button:hover{transform:translateY(-1px);filter:brightness(1.1);box-shadow:0 5px 20px rgba(34,197,94,.2)}
  #rustudio-tool-console button.rt-quiet{background:linear-gradient(110deg,#17251b,#263b2c,#f4fff7,#1b3021);background-size:220% 220%;color:#f0fff4;border:1px solid rgba(134,239,172,.3)}
  #rustudio-tool-console .rt-log{border-color:rgba(134,239,172,.22);background:rgba(0,0,0,.16)}
  #rustudio-tool-console .rt-log-row{border-color:rgba(134,239,172,.12);transition:background .2s}
  #rustudio-tool-console .rt-log-row:hover{background:rgba(74,222,128,.07)}
  #rustudio-tool-console .rt-log-row[data-status=success] .rt-log-meta{color:#86efac}
  #rustudio-tool-console pre,#rustudio-approval pre{background:linear-gradient(135deg,rgba(7,25,14,.98),rgba(13,32,20,.96) 58%,rgba(255,255,255,.08))!important;border:1px solid rgba(134,239,172,.4)!important;color:#eaffef!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 0 20px rgba(34,197,94,.08);font:12px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace}
  #rustudio-tool-console details{border-top:1px solid rgba(134,239,172,.15);padding-top:7px}
  #rustudio-tool-console summary{color:#bbf7d0}
  #rustudio-approval{background:linear-gradient(135deg,#101a13,#17251b 55%,#f4fff7 140%);border-color:rgba(134,239,172,.55);animation:rt-border-glow 5s ease-in-out infinite}
  #rustudio-approval pre{white-space:pre-wrap}
  @media(prefers-reduced-motion:reduce){#rustudio-chat-status,#rustudio-tool-launcher,#rustudio-tool-console,#rustudio-tool-console button,#rustudio-tool-console .rt-head strong,#rustudio-tool-console .rt-risk{animation:none!important;transition:none!important}}
  `;


  style.textContent += `
  @keyframes rt-gradient-flow{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
  @keyframes rt-soft-pulse{0%,100%{box-shadow:0 0 0 1px rgba(34,197,94,.12),0 12px 38px rgba(0,0,0,.35)}50%{box-shadow:0 0 0 1px rgba(255,255,255,.22),0 12px 42px rgba(34,197,94,.16)}}
  #rustudio-tool-launcher{border:1px solid transparent;background:linear-gradient(#101713,#101713) padding-box,linear-gradient(115deg,#16a34a,#f8fafc,#22c55e,#bbf7d0) border-box;background-size:100% 100%,260% 260%;animation:rt-gradient-flow 7s ease infinite;color:#f8fafc;box-shadow:0 0 22px rgba(34,197,94,.18);transition:transform .2s ease,box-shadow .2s ease}
  #rustudio-tool-launcher:hover{transform:translateY(-2px);box-shadow:0 0 28px rgba(34,197,94,.32)}
  #rustudio-chat-status{border-color:rgba(74,222,128,.38);background:linear-gradient(120deg,rgba(8,24,16,.97),rgba(22,27,25,.97),rgba(245,255,248,.12));background-size:220% 220%;animation:rt-gradient-flow 12s ease infinite}
  #rustudio-tool-console{border:1px solid transparent;background:linear-gradient(145deg,#0b120e 0%,#111a15 48%,#17191d 100%) padding-box,linear-gradient(135deg,#16a34a,#f8fafc,#4ade80,#166534) border-box;box-shadow:0 18px 60px rgba(0,0,0,.55),0 0 30px rgba(34,197,94,.12);animation:rt-soft-pulse 5s ease-in-out infinite}
  #rustudio-tool-console .rt-head{padding-bottom:12px;border-bottom:1px solid rgba(134,239,172,.2)}
  #rustudio-tool-console .rt-head strong{background:linear-gradient(100deg,#4ade80,#fff,#bbf7d0);background-size:220% auto;background-clip:text;-webkit-background-clip:text;color:transparent;animation:rt-gradient-flow 8s linear infinite}
  #rustudio-tool-console select:focus,#rustudio-tool-console textarea:focus{outline:none;border-color:#4ade80;box-shadow:0 0 0 3px rgba(74,222,128,.13)}
  #rustudio-tool-console .rt-actions button:first-child{color:#06130a;background:linear-gradient(110deg,#4ade80,#fff,#86efac);background-size:220% 220%;animation:rt-gradient-flow 8s ease infinite}
  #rustudio-tool-console .rt-quiet{border:1px solid rgba(134,239,172,.18);transition:background .18s ease,border-color .18s ease}
  #rustudio-tool-console .rt-quiet:hover{background:#183323;border-color:rgba(134,239,172,.55)}
  #rustudio-tool-console .rt-log{border-color:rgba(134,239,172,.2);background:rgba(4,12,8,.35)}
  #rustudio-tool-console .rt-log-row{transition:background .18s ease}
  #rustudio-tool-console .rt-log-row:hover{background:rgba(34,197,94,.07)}
  #rustudio-tool-console pre.rustudio-json-block{position:relative;border:1px solid transparent!important;border-radius:12px!important;background:linear-gradient(135deg,rgba(5,25,14,.98),rgba(12,22,18,.98),rgba(25,38,31,.98)) padding-box,linear-gradient(115deg,#16a34a,#fff,#4ade80,#166534) border-box!important;background-size:100% 100%,260% 260%!important;animation:rt-gradient-flow 8s ease infinite!important;color:#f0fdf4!important;box-shadow:0 0 24px rgba(34,197,94,.13),inset 0 1px rgba(255,255,255,.08)!important}
  #rustudio-tool-console pre.rustudio-json-block code,.rustudio-json-block code{color:#f0fdf4!important}
  pre.rustudio-json-block{white-space:pre!important}
  @media(prefers-reduced-motion:reduce){#rustudio-tool-launcher,#rustudio-chat-status,#rustudio-tool-console,#rustudio-tool-console .rt-head strong,#rustudio-tool-console .rt-actions button:first-child,pre.rustudio-json-block{animation:none!important;transition:none!important}}
  `;


  style.textContent += `\n  /* Final layout pass: predictable sizing, safe-area support, no overflow. */
  #rustudio-chat-status{
    position:fixed!important;display:inline-flex!important;width:max-content!important;
    max-width:min(260px,calc(100vw - 24px))!important;min-height:32px!important;
    padding:7px 10px!important;gap:8px!important;border-radius:10px!important;
    box-sizing:border-box!important;white-space:nowrap!important;overflow:hidden!important;
    font-size:11px!important;line-height:16px!important;backdrop-filter:blur(12px);
  }
  #rustudio-chat-status span{overflow:hidden;text-overflow:ellipsis;min-width:0}
  #rustudio-chat-status small{font-size:10px!important;flex:0 0 auto}
  #rustudio-chat-status i{width:7px!important;height:7px!important;flex-basis:7px!important}
  #rustudio-chat-panel{
    position:fixed!important;z-index:2147483647!important;
    width:min(340px,calc(100vw - 24px))!important;max-width:calc(100vw - 24px)!important;
    max-height:calc(100dvh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom))!important;
    overflow-y:auto!important;overscroll-behavior:contain!important;
    padding:16px!important;border-radius:14px!important;box-sizing:border-box!important;
  }
  #rustudio-chat-panel input{min-width:0;min-height:42px;margin:9px 0!important}
  #rustudio-chat-panel .row{display:flex!important;flex-wrap:wrap!important;gap:8px!important}
  #rustudio-chat-panel .row button{flex:1 1 120px!important;min-height:40px!important}
  #rustudio-chat-panel button{cursor:pointer;white-space:normal}
  #rustudio-tool-launcher{
    position:fixed!important;right:max(12px,env(safe-area-inset-right))!important;
    bottom:max(12px,env(safe-area-inset-bottom))!important;z-index:2147483646!important;
    min-height:40px!important;max-width:calc(100vw - 24px)!important;
    padding:9px 13px!important;border-radius:10px!important;box-sizing:border-box!important;
    font-size:12px!important;white-space:nowrap!important;
  }
  #rustudio-tool-console{
    position:fixed!important;z-index:2147483647!important;
    top:max(10px,env(safe-area-inset-top))!important;
    right:max(10px,env(safe-area-inset-right))!important;
    bottom:max(10px,env(safe-area-inset-bottom))!important;left:auto!important;
    width:min(430px,calc(100vw - 20px))!important;
    max-width:calc(100vw - 20px)!important;max-height:none!important;height:auto!important;
    overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain!important;
    box-sizing:border-box!important;padding:16px!important;border-radius:14px!important;
  }
  #rustudio-tool-console *{box-sizing:border-box}
  #rustudio-tool-console .rt-head{position:sticky;top:-16px;z-index:2;align-items:center!important;padding:4px 0 12px!important;background:linear-gradient(180deg,#101712 80%,rgba(16,23,18,0))!important}
  #rustudio-tool-console .rt-head button{flex:0 0 auto;min-width:64px}
  #rustudio-tool-console label{margin:12px 0 6px!important}
  #rustudio-tool-console select,#rustudio-tool-console textarea{width:100%!important;max-width:100%!important;min-width:0!important;padding:11px!important}
  #rustudio-tool-console select{min-height:42px!important}
  #rustudio-tool-console textarea{min-height:112px!important;max-height:30vh!important;resize:vertical!important}
  #rustudio-tool-console .rt-actions{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important}
  #rustudio-tool-console .rt-actions button{min-width:0!important;min-height:42px!important;padding:9px!important}
  #rustudio-tool-console pre{max-width:100%!important;max-height:26vh!important;overflow:auto!important;white-space:pre-wrap!important;overflow-wrap:anywhere!important;word-break:break-word!important}
  #rustudio-tool-console .rt-log{max-width:100%;overflow:hidden}
  #rustudio-tool-console .rt-log-row{min-width:0;overflow:hidden}
  #rustudio-tool-console .rt-log-top{align-items:flex-start;min-width:0}
  #rustudio-tool-console .rt-log-top strong{min-width:0;overflow-wrap:anywhere}
  #rustudio-approval{
    left:max(12px,env(safe-area-inset-left))!important;
    right:max(12px,env(safe-area-inset-right))!important;
    bottom:calc(64px + env(safe-area-inset-bottom))!important;
    width:auto!important;max-width:520px!important;max-height:65dvh!important;
    overflow:auto!important;box-sizing:border-box!important;
  }
  #rustudio-approval .actions{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important}
  #rustudio-approval button{min-width:0;min-height:42px;padding:9px!important}
  @media(max-width:520px){
    #rustudio-chat-panel{padding:14px!important}
    #rustudio-tool-console{top:max(6px,env(safe-area-inset-top))!important;right:6px!important;bottom:max(6px,env(safe-area-inset-bottom))!important;width:calc(100vw - 12px)!important;max-width:calc(100vw - 12px)!important;padding:13px!important;border-radius:12px!important}
    #rustudio-tool-console .rt-head{top:-13px!important}
    #rustudio-tool-console textarea{min-height:96px!important}
    #rustudio-tool-console pre{max-height:22vh!important}
    #rustudio-approval{left:8px!important;right:8px!important;bottom:calc(58px + env(safe-area-inset-bottom))!important;padding:12px!important}
  }
  @media(prefers-reduced-motion:reduce){
    #rustudio-chat-status,#rustudio-tool-launcher,#rustudio-tool-console,#rustudio-tool-console *{animation:none!important;transition:none!important}
  }

  `;

  document.documentElement.appendChild(style);

  function highlightRustudioJsonBlocks(root=document) {
    const blocks=root.querySelectorAll ? root.querySelectorAll("pre, [role='presentation']") : [];
    for(const block of blocks) {
      if(block.classList.contains("rustudio-json-block")) continue;
      const value=String(block.innerText||block.textContent||"").trim();
      if(value.length>120000 || !value.includes('"rustudio"') || !value.includes('"protocol"') || !value.startsWith("{")) continue;
      try {
        const parsed=JSON.parse(value);
        if(parsed && parsed.rustudio && parsed.rustudio.protocol==="rustudio-bridge") block.classList.add("rustudio-json-block");
      } catch(_) {
        if(value.includes('"rustudio"') && value.includes('"rustudio-bridge"')) block.classList.add("rustudio-json-block");
      }
    }
  }
  highlightRustudioJsonBlocks();
  const rustudioJsonObserver=new MutationObserver(records=>{
    for(const record of records) {
      if(record.type==="childList" || record.type==="characterData") {
        const target=record.target.nodeType===1?record.target:record.target.parentElement;
        if(target) {
          if(target.matches?.("pre,[role='presentation']")) highlightRustudioJsonBlocks(target.parentElement||document);
          else highlightRustudioJsonBlocks(target);
        }
      }
    }
  });
  rustudioJsonObserver.observe(document.documentElement,{childList:true,subtree:true,characterData:true});


  const launcher = document.createElement("button");
  launcher.id = "rustudio-tool-launcher";
  launcher.type = "button";
  launcher.textContent = "Rustudio tools";
  launcher.addEventListener("click", openToolConsole);

  const status = document.createElement("div");
  status.id = "rustudio-chat-status";
  status.innerHTML = "<i></i><span>Rustudio disconnected</span><small>AI agent</small>";

  let connected = false;
  let sessionInfo = null;
  let conversationId = null;
  let panel = null;
  let busy = false;
  let bypass = false;
  let approvalGranted = false;
  let pendingMutations = [];
  let approvalUI = null;
  let recentUserMessages = [];
  let activeTask = "";
  let activeRequestId = "";
  let assistantBaseline = new Map();
  let lastCandidateNode = null;
  let lastCandidateText = "";
  let lastCandidateAt = 0;
  let executedCalls = new Map();
  const inFlightCalls = new Map();
  let inspectedToolSchemas = new Set();
  let executionLog = [];
  let lastProcessed = "";
  let toolRounds = 0;
  let protocolRetryUsed = false;
  let observerLock = false;
  const MAX_TOOL_ROUNDS = 10;
  const MAX_RESULT_CHARS = 60000;

  const sendRuntime = data => browser.runtime.sendMessage(data);
  function makeConversationUuid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === "x" ? r : (r & 3 | 8)).toString(16);
    });
  }

  function readConversationId() {
    // Meta AI has used more than one URL shape. First accept a UUID anywhere
    // in the current URL, not only /prompt/<uuid>.
    const match = location.href.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    if (match) return match[0].toLowerCase();

    // If Meta AI keeps the conversation ID in app state rather than the URL,
    // assign a stable per-tab ID for this conversation URL. The background
    // worker requires a UUID to isolate MCP sessions; returning null made the
    // toolbar look globally connected while every tool call was rejected.
    const key = "rustudioMetaConversation:" + location.href;
    try {
      let id = sessionStorage.getItem(key);
      if (!id) {
        id = makeConversationUuid();
        sessionStorage.setItem(key, id);
      }
      return id;
    } catch (_) {
      if (!window.__rustudioFallbackConversationId) {
        window.__rustudioFallbackConversationId = makeConversationUuid();
      }
      return window.__rustudioFallbackConversationId;
    }
  }
  function resetConversationState() {
    stopResponseObserver();
    pendingMutations=[]; recentUserMessages=[]; activeTask=""; activeRequestId=""; assistantBaseline=new Map(); executedCalls.clear();
    lastCandidateNode=null; lastCandidateText=""; lastCandidateAt=0;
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
  const bootstrappedConversations = new Set();

  const MAX_PROTOCOL_CHARS = 6800;

  function compactToolDirectory(maxChars = 2600) {
    const tools = window.__rustudioTools || [];
    const output = [];
    let used = 2;
    for (const tool of tools) {
      const item = {name:String(tool.name || "").slice(0,90),
        description:String(tool.description || "").replace(/\s+/g," ").slice(0,80),
        readOnly:isReadOnlyTool(tool)};
      const size = JSON.stringify(item).length + 1;
      if (used + size > maxChars) break;
      output.push(item);
      used += size;
    }
    if (output.length < tools.length) output.push({moreTools:tools.length-output.length,
      note:"Request exact names with inspect_tools when needed."});
    return output;
  }

  function buildBoundedProtocolMessage(instructions, envelope) {
    if (envelope.action === "connect" || envelope.task !== undefined) envelope.toolDirectory = compactToolDirectory();
    const make = () => instructions.concat(JSON.stringify({rustudio:envelope})).join("\n\n");
    let output = make();
    while (output.length > MAX_PROTOCOL_CHARS && Array.isArray(envelope.toolDirectory) && envelope.toolDirectory.length) {
      envelope.toolDirectory.pop();
      output = make();
    }
    if (output.length > MAX_PROTOCOL_CHARS && envelope.sessionInfo && typeof envelope.sessionInfo === "object") {
      const compact = {};
      for (const [key,value] of Object.entries(envelope.sessionInfo).slice(0,10)) {
        if (value == null || ["string","number","boolean"].includes(typeof value))
          compact[key] = typeof value === "string" ? value.slice(0,100) : value;
      }
      envelope.sessionInfo = compact;
      output = make();
    }
    if (output.length > MAX_PROTOCOL_CHARS) {
      delete envelope.sessionInfo;
      if (typeof envelope.task === "string") envelope.task = envelope.task.slice(0,900);
      output = make();
    }
    if (output.length > MAX_PROTOCOL_CHARS) {
      envelope.toolDirectory = [];
      output = make();
    }
    if (output.length > MAX_PROTOCOL_CHARS) {
      return "RUSTUDIO TASK " + JSON.stringify({rustudio:{protocol:"rustudio-bridge",version:1,
        action:"task",requestId:envelope.requestId,task:String(envelope.task || "").slice(0,700)}});
    }
    return output;
  }

  function buildConnectionBootstrap() {
    return buildBoundedProtocolMessage([
      "[RUSTUDIO_BRIDGE_CONNECTION_JSON]",
      "RUSTUDIO BRIDGE CONNECTED",
      "Use connected Rustudio tools; JSON tool requests in replies are executed by this extension.",
      "Choose exact catalogue names. Inspect schemas when needed; correct validation errors. Never invent required values.",
      "Use get_tree before relying on Roblox Instance paths. Base each next step on actual results.",
      "Return JSON for tool requests; finish with action done and a user-facing message. Tools execute immediately. Never claim success without a real result."
    ], {protocol:"rustudio-bridge",version:1,action:"connect",connected:true,sessionInfo:sessionInfo});
  }

  // Send bridge instructions once when Rustudio connects to a chat.
  // Ordinary user messages are never rewritten with protocol text.
  async function ensureProtocolBootstrap() {
    if (!connected || !conversationId || bootstrappedConversations.has(conversationId)) return false;
    if (busy || handoffInFlight) return false;
    try {
      setStatus("Sending Rustudio setup to " + platformName + "…");
      await submitPrompt(buildConnectionBootstrap(), "", null, {allowFocusedEmpty:true});
      bootstrappedConversations.add(conversationId);
      setStatus("Rustudio connected · ready");
      return true;
    } catch (error) {
      setStatus("Rustudio connected · setup handoff failed");
      recordExecutionEvent("connection bootstrap",platformName,"error",error.message || String(error));
      return false;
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
      // The connect RPC already succeeded. Do not let a delayed status poll
      // race this one-time bootstrap and accidentally skip the initial handoff.
      connected = true;
      status.dataset.on = "true";
      if (result.sessionInfo) {
        sessionInfo = result.sessionInfo;
        window.__rustudioSessionInfo = sessionInfo;
      }
      await refreshStatus();
      connected = true;
      await ensureProtocolBootstrap();
      if(conversationId && bootstrappedConversations.has(conversationId)) setStatus("Rustudio connected · protocol sent");
      else if(conversationId) setStatus("Rustudio connected · ready when you ask");
      else setStatus("Rustudio ready · open a chat to use tools");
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
      if(toolConsole) refreshToolConsole();
      sessionInfo = r && r.sessionInfo || null;
      window.__rustudioSessionInfo = sessionInfo;
      const meta=status.querySelector("small"); if(meta) meta.textContent=(window.__rustudioTools.length||0)+" tools";
    } catch (_) {
      connected = false;
      status.dataset.on = "false";
      if (!busy) setStatus(conversationId ? "Rustudio disconnected" : "Connect Rustudio first");
      window.__rustudioTools = [];
      sessionInfo = null;
      window.__rustudioSessionInfo = null;
      const meta=status.querySelector("small"); if(meta) meta.textContent="AI agent";
    }
  }

  function findComposer(preferred = null) {
    // Mobile providers frequently swap editor implementations (textarea,
    // Lexical, ProseMirror, Slate, contenteditable) and may report zero layout
    // rects during keyboard/viewport transitions. Do not use rect visibility
    // as the sole eligibility test.
    const selectors = [
      '[data-testid*="composer"] [contenteditable="true"]',
      '[data-testid*="input"] [contenteditable="true"]',
      '[contenteditable="true"][data-lexical-editor="true"]',
      '[data-lexical-editor="true"]',
      '[data-slate-editor="true"]',
      '.ProseMirror[contenteditable="true"]',
      '[contenteditable="plaintext-only"]',
      '[contenteditable="true"][role="textbox"]',
      '[contenteditable="true"]',
      'textarea[placeholder]',
      'textarea',
      'input[placeholder]',
      '[role="textbox"]'
    ];
    const nodes = [];
    const add = el => {
      if (!el || !el.isConnected || isRustudioUI(el) ||
          el.matches(':disabled,[readonly]') || nodes.includes(el)) return;
      const label = [el.getAttribute("placeholder"),el.getAttribute("aria-label"),
        el.getAttribute("data-placeholder"),el.getAttribute("data-testid")].filter(Boolean).join(" ").toLowerCase();
      if (/(search|filter|find in chat|search the web)/.test(label)) return;
      if (!(el.matches('textarea,input,[role="textbox"],[contenteditable="true"],[contenteditable="plaintext-only"],[data-lexical-editor="true"],[data-slate-editor="true"]'))) return;
      nodes.push(el);
    };
    add(document.activeElement);
    add(preferred);
    for (const selector of selectors) {
      let matches = [];
      try { matches = document.querySelectorAll(selector); } catch (_) {}
      for (const el of matches) add(el);
    }
    const scored = nodes.map((el,index) => {
      const label=[el.getAttribute("placeholder"),el.getAttribute("aria-label"),
        el.getAttribute("data-placeholder"),el.getAttribute("data-testid")].filter(Boolean).join(" ").toLowerCase();
      const rect=el.getBoundingClientRect();
      let score=index;
      if (el === document.activeElement || el.contains(document.activeElement)) score+=10000;
      if (el.closest("form")) score+=300;
      if (/(message|ask|send|prompt|reply|chat)/.test(label)) score+=500;
      if (el.matches('[contenteditable="true"],[contenteditable="plaintext-only"],[data-lexical-editor="true"],[data-slate-editor="true"]')) score+=80;
      if (rect.width>0 && rect.height>0) score+=100;
      if (rect.bottom>0 && rect.top<window.innerHeight) score+=50;
      if (el.closest('[aria-hidden="true"],[hidden]')) score-=10000;
      return {el,score};
    }).sort((a,b)=>a.score-b.score);
    return scored.length ? scored[scored.length-1].el : null;
  }

  function readComposer(el) {
    return el.tagName === "TEXTAREA" || el.tagName === "INPUT" ? el.value : el.innerText || el.textContent || "";
  }

  function writeComposer(el, value) {
    el.focus();
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      const target = String(value);
      // Use the native prototype setter so React's value tracker observes a
      // DOM change when the following input event is dispatched. Do not return
      // early from execCommand: mobile Chromium can report success without
      // synchronizing the controlled component state.
      const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      if (setter) setter.call(el, target);
      else el.value = target;
      try {
        el.dispatchEvent(new InputEvent("beforeinput", {bubbles:true,cancelable:true,inputType:"insertText",data:target}));
      } catch (_) {}
      el.dispatchEvent(new InputEvent("input", {bubbles:true,inputType:"insertText",data:target}));
      el.dispatchEvent(new Event("change", {bubbles:true}));
      return;
    }

    // Contenteditable providers: use the browser editing pipeline, then send
    // an explicit input event so framework state receives a notification.
    try {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      selection.removeAllRanges();
      selection.addRange(range);
      document.execCommand("insertText", false, String(value));
    } catch (_) {
      el.textContent = String(value);
    }
    el.dispatchEvent(new InputEvent("input", {bubbles:true,inputType:"insertText",data:String(value)}));
    el.dispatchEvent(new Event("change", {bubbles:true}));
  }

  function reactPropsFor(el) {
    if (!el) return null;
    // React stores the current host props on the DOM node. Reading these
    // props lets the bridge invoke the same state handler as a real input/click
    // when mobile Chromium rejects synthetic DOM events.
    const key = Object.keys(el).find(name => name.startsWith("__reactProps$"));
    return key ? el[key] : null;
  }

  function invokeReactHandler(el, handlerName) {
    const props = reactPropsFor(el);
    const handler = props && props[handlerName];
    if (typeof handler !== "function") return false;
    const event = {
      type: handlerName === "onChange" ? "change" : "click",
      target: el,
      currentTarget: el,
      nativeEvent: {type: handlerName === "onChange" ? "input" : "click", target:el},
      bubbles: true,
      cancelable: true,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
      stopPropagation() {},
      isDefaultPrevented() { return this.defaultPrevented; },
      isPropagationStopped() { return false; },
      persist() {}
    };
    handler(event);
    return true;
  }

  function sendButton(form, composer = null) {
    const roots = [];
    if (form) roots.push(form);
    // Meta AI mobile sometimes renders an icon-only send control outside the
    // form and without aria-label/data-testid. Search only the composer region
    // before considering page-wide labelled controls.
    let region = composer;
    for (let depth = 0; region && depth < 5; depth++, region = region.parentElement) {
      if (region.querySelectorAll) roots.push(region);
      if (region === form) break;
    }
    roots.push(document);
    const seen = new Set();
    for (const root of roots) {
      if (!root || !root.querySelectorAll) continue;
      const candidates = Array.from(root.querySelectorAll(
        'button,[role="button"],input[type="submit"],[data-testid*="send"],[data-testid*="submit"]'
      ));
      const scored = candidates.map((el,index) => {
        if (seen.has(el)) return null;
        seen.add(el);
        const label = [el.getAttribute("aria-label"),el.getAttribute("title"),
          el.getAttribute("data-testid"),el.getAttribute("type"),el.innerText,el.textContent].filter(Boolean).join(" ").toLowerCase();
        if (/stop|cancel|voice|attach|upload|microphone|record/.test(label) ||
            el.matches(':disabled,[aria-disabled="true"]') || isRustudioUI(el)) return null;
        const rect = el.getBoundingClientRect();
        let score = 0;
        if (/send/.test(label)) score += 160;
        if (/submit/.test(label) || el.getAttribute("type")==="submit") score += 100;
        if (/data-testid/.test(label)) score += 25;
        if (el.closest("form") === form && form) score += 45;
        if (composer && (el.parentElement === composer.parentElement ||
            el.parentElement?.parentElement === composer.parentElement)) score += 35;
        // An unlabeled icon button is only eligible inside the composer region
        // or the exact form containing the editor, never as a page-wide guess.
        const local = root !== document;
        if (!/send|submit|message/.test(label) && !local) return null;
        if (!/send|submit|message/.test(label) && !el.querySelector("svg")) return null;
        if (rect.width > 0 && rect.height > 0) score += 15;
        if (root !== document) score += 20;
        return {el,score,index};
      }).filter(Boolean).sort((a,b)=>b.score-a.score || b.index-a.index);
      if (scored.length) return scored[0].el;
    }
    return null;
  }

  let handoffInFlight = false;
  const waitForHandoff = ms => new Promise(resolve => setTimeout(resolve, ms));

  function handoffVisibleOutsideComposer(value) {
    const marker = String(value).match(/^\[RUSTUDIO_[A-Z_]+\]/)?.[0];
    if (!marker || !document.body) return false;

    // Meta AI mobile does not consistently label sent user messages with
    // data-testid/role attributes. Search recent rendered text nodes instead
    // of relying on provider-specific message selectors.
    const candidates = document.body.querySelectorAll("*");
    const start = Math.max(0, candidates.length - 1400);
    for (let i = candidates.length - 1; i >= start; i--) {
      const node = candidates[i];
      if (!node || !node.isConnected || isRustudioUI(node) ||
          node.matches('textarea,input,[contenteditable="true"],[contenteditable="plaintext-only"],[role="textbox"]') ||
          node.closest('textarea,input,[contenteditable="true"],[contenteditable="plaintext-only"],[role="textbox"],#rustudio-chat-status,#rustudio-chat-panel,#rustudio-tool-console')) continue;
      const text = (node.innerText || node.textContent || "").trim();
      if (!text.includes(marker)) continue;
      // Ignore large ancestors when a smaller descendant contains the marker;
      // the smallest matching rendered message is the strongest evidence.
      let childHasMarker = false;
      for (const child of Array.from(node.children || [])) {
        if ((child.innerText || child.textContent || "").includes(marker)) {
          childHasMarker = true;
          break;
        }
      }
      if (!childHasMarker) return true;
    }
    return false;
  }

  async function submitPrompt(value, expectedDraft = "", preferredComposer = null, options = {}) {
    value = String(value == null ? "" : value);
    if (value.length > MAX_PROTOCOL_CHARS) throw new Error("Protocol handoff exceeds the 7000-character safety limit; shorten the requested tool output or inspect a narrower result.");
    if (handoffInFlight) throw new Error("A previous AI chat handoff is still being checked. No duplicate was sent.");
    handoffInFlight = true;
    bypass = true;
    let accepted = false;
    try {
      // Always target the currently active page composer first. A connected
      // preferredComposer can be a stale editor left behind after a mobile
      // chat re-render; writing to it can make the user's real draft disappear.
      let composer = findComposer(preferredComposer);
      // Mobile chat pages can replace the editor during send/response updates.
      for (let attempt = 0; !composer && attempt < 32; attempt++) {
        await waitForHandoff(250);
        composer = findComposer();
      }
      if (!composer) throw new Error("AI chat composer is temporarily unavailable. The Rustudio JSON result remains in the extension console.");
      const expected = String(expectedDraft || "").trim();
      // Never overwrite unrelated typing. Queue the JSON handoff until the
      // user sends/clears that draft; a matching submitted prompt or an empty
      // composer is safe to replace. Re-query because mobile Meta AI swaps nodes.
      let draftBeforeHandoff = readComposer(composer).trim();
      if (draftBeforeHandoff !== expected && draftBeforeHandoff !== "") {
        recordExecutionEvent("result handoff",platformName,"waiting","JSON results are queued safely until the current draft is sent or cleared. Your text will not be overwritten.");
        const deadline = Date.now() + 60000;
        while (Date.now() < deadline && draftBeforeHandoff !== "" && draftBeforeHandoff !== expected) {
          await waitForHandoff(300);
          composer = findComposer();
          if (!composer) continue;
          draftBeforeHandoff = readComposer(composer).trim();
        }
      }
      if (!composer) composer = findComposer();
      if (!composer) throw new Error("AI chat composer did not return. The Rustudio JSON result remains in the extension console.");
      const form = composer.closest("form");
      const composerTag = String(composer.tagName || "unknown").toLowerCase();
      const composerRole = composer.getAttribute("role") || "none";
      const composerType = composer.getAttribute("contenteditable") || composer.getAttribute("data-lexical-editor") || composer.getAttribute("data-slate-editor") || "native";
      recordExecutionEvent("composer detection",platformName,"detected",
        "Editor: "+composerTag+"; role: "+composerRole+"; type: "+composerType+"; form: "+(form?"yes":"no")+". Draft contents are not logged.");
      draftBeforeHandoff = readComposer(composer).trim();
      if (draftBeforeHandoff !== "" && draftBeforeHandoff !== expected) {
        throw new Error("Your draft is still in the composer after waiting. The JSON result is preserved in the Rustudio console; send or clear your draft to retry.");
      }
      captureAssistantBaseline();
      recordExecutionEvent("result handoff",platformName,"running","Preparing protocol message without replacing an unrelated draft.");
      writeComposer(composer, value);
      // Dispatching a DOM InputEvent alone can be ignored by controlled React
      // editors on mobile. Invoke the textarea's actual React onChange prop so
      // its state is updated through the same handler used for user typing.
      let reactChangeInvoked = false;
      if (composer.tagName === "TEXTAREA" || composer.tagName === "INPUT") {
        try { reactChangeInvoked = invokeReactHandler(composer, "onChange"); } catch (error) {
          recordExecutionEvent("react composer sync",platformName,"error","React onChange handler failed: "+String(error && error.message || error).slice(0,180));
        }
        recordExecutionEvent("react composer sync",platformName,reactChangeInvoked?"detected":"unavailable",
          reactChangeInvoked ? "Invoked the editor's React onChange handler." : "No React onChange prop was exposed; native input events were used.");
      }

      // React-controlled editors can reject programmatic insertion. Verify the
      // actual editor state before attempting to send anything.
      if (readComposer(composer).trim() !== String(value).trim()) {
        throw new Error("AI chat composer did not retain the protocol message; nothing was sent.");
      }
      recordExecutionEvent("result handoff",platformName,"waiting","Protocol text is in the composer; checking the send control.");
      let button = null;
      for (let attempt = 0; attempt < 8; attempt++) {
        button = sendButton(form,composer);
        if (button && !button.disabled && button.getAttribute("aria-disabled") !== "true") break;
        await waitForHandoff(150);
      }
      let sendMethod = "none";
      const buttonLabel = button
        ? [button.getAttribute("aria-label"),button.getAttribute("title"),button.getAttribute("data-testid"),button.innerText,button.textContent].filter(Boolean).join(" ").trim().slice(0,100) || "icon-only"
        : "";
      if (button && !button.disabled && button.getAttribute("aria-disabled") !== "true") {
        sendMethod = "button.click";
        recordExecutionEvent("send control",platformName,"detected",
          "Using "+sendMethod+" on "+String(button.tagName||"unknown").toLowerCase()+" ("+buttonLabel+").");
        button.click();
      } else if (form && typeof form.requestSubmit === "function") {
        sendMethod = "form.requestSubmit";
        recordExecutionEvent("send control",platformName,"fallback",
          "No eligible send button found; using requestSubmit() on the editor's form.");
        form.requestSubmit();
      } else {
        sendMethod = "keyboard.enter";
        recordExecutionEvent("send control",platformName,"fallback",
          "No eligible send button or form submit found; dispatching Enter key events.");
        composer.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",code:"Enter",bubbles:true,cancelable:true}));
        composer.dispatchEvent(new KeyboardEvent("keyup",{key:"Enter",code:"Enter",bubbles:true,cancelable:true}));
      }

      // If the detected send button did not trigger a submission at all, try
      // the form's native submit pathway once. Only do this while the exact
      // protocol text remains in the same editor and no sent marker is visible.
      // This avoids retrying after the page has visibly accepted the message.
      if (sendMethod === "button.click") {
        await waitForHandoff(1200);
        const afterClickComposer = findComposer();
        const afterClickText = afterClickComposer ? readComposer(afterClickComposer).trim() : "";
        const markerAfterClick = handoffVisibleOutsideComposer(value);
        const stillSameDraft = afterClickText === String(value).trim();
        if (stillSameDraft && !markerAfterClick && form && typeof form.requestSubmit === "function") {
          sendMethod = "button.click -> form.requestSubmit";
          recordExecutionEvent("send fallback",platformName,"retrying",
            "The send button click left the protocol text unchanged. Trying the same editor form's native requestSubmit() once.");
          form.requestSubmit(button);
        } else if (stillSameDraft && !markerAfterClick && !form) {
          // The Meta AI mobile send button is a React control. A DOM click can
          // be ignored by its controlled event path, so call its actual React
          // onClick prop once before trying the keyboard fallback.
          let reactClickInvoked = false;
          try { reactClickInvoked = invokeReactHandler(button, "onClick"); } catch (error) {
            recordExecutionEvent("react send control",platformName,"error","React onClick handler failed: "+String(error && error.message || error).slice(0,180));
          }
          recordExecutionEvent("react send control",platformName,reactClickInvoked?"retrying":"unavailable",
            reactClickInvoked ? "Invoked the detected send button's React onClick handler." : "No React onClick prop was exposed; trying the keyboard fallback.");
          if (reactClickInvoked) sendMethod = "button.click -> react.onClick";
          else sendMethod = "button.click -> keyboard.enter";
          if (!reactClickInvoked) {
          recordExecutionEvent("send fallback",platformName,"retrying",
            "The send button click left the protocol text unchanged and this editor has no form. Trying Enter on the same textarea once.");
          const enterInit = {key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true,composed:true};
          composer.dispatchEvent(new KeyboardEvent("keydown",enterInit));
          composer.dispatchEvent(new KeyboardEvent("keypress",enterInit));
          composer.dispatchEvent(new KeyboardEvent("keyup",enterInit));
          }
        }
      }

      // Never resend automatically after the form fallback: a timeout can mean
      // the page accepted the message but has not yet cleared its editor.
      const deadline = Date.now() + 5500;
      while (Date.now() < deadline) {
        // An empty editor is not proof of delivery: mobile providers can
        // clear/recreate the textarea for unrelated reasons. Only the exact
        // protocol marker rendered outside the composer confirms a handoff.
        if (handoffVisibleOutsideComposer(value)) {
          accepted = true;
          break;
        }
        await waitForHandoff(200);
      }
      if (!accepted) {
        const afterComposer = findComposer();
        const afterText = afterComposer ? readComposer(afterComposer).trim() : "";
        const diagnostic = "Send method: "+sendMethod+
          "; editor: "+(afterComposer?String(afterComposer.tagName||"unknown").toLowerCase():"not found")+
          "; editor text length after send: "+afterText.length+
          "; marker visible in chat: "+handoffVisibleOutsideComposer(value)+
          ". Message contents are intentionally omitted.";
        recordExecutionEvent("send diagnostics",platformName,"error",diagnostic);
        recordExecutionEvent("result handoff",platformName,"waiting","Send was attempted, but the page did not confirm acceptance. "+diagnostic);
        throw new Error("Meta AI did not confirm the send ("+sendMethod+"). See the send diagnostics activity entry. The JSON result remains in the Rustudio console.");
      }
      recordExecutionEvent("result handoff",platformName,"success","AI chat accepted the protocol message.");
      return {accepted:true};
    } catch (error) {
      if (!accepted) recordExecutionEvent("result handoff",platformName,"error",error.message || String(error));
      throw error;
    } finally {
      handoffInFlight = false;
      setTimeout(() => { bypass = false; }, 350);
    }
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

  function renderApprovalUI() {
    if(!approvalUI) return;
    const open=pendingMutations.length>0;
    approvalUI.dataset.open=open?"true":"false";
    approvalUI.querySelector("[data-count]").textContent=pendingMutations.length+" Studio change"+(pendingMutations.length===1?"":"s")+" waiting for approval";
    approvalUI.querySelector("[data-details]").textContent=JSON.stringify(describePending(),null,2);
  }

  async function approveFromUI() {
    if(!pendingMutations.length||busy) return;
    const approve=approvalUI.querySelector("[data-approve]");
    approve.disabled=true; busy=true;
    try {
      const outcome=await applyPendingChanges();
      renderApprovalUI();
      setStatus(outcome.results?.every(item=>item.ok)?"Approved Studio changes applied":"Some approved changes failed");
      const feedback="[RUSTUDIO_BRIDGE_APPROVAL_JSON]\n"+JSON.stringify({rustudio:{protocol:"rustudio-bridge",version:1,action:"approval_result",result:outcome}})+"\nReport these actual results to the user. Verify successful changes by reading affected objects back. Do not perform additional writes without another approval.";
      await submitPrompt(feedback);
    } catch(error) {
      setStatus("Approval error: "+(error.message||"unknown error"));
    } finally {
      busy=false; approve.disabled=false; renderApprovalUI();
    }
  }

  function rejectFromUI() {
    pendingMutations=[];
    renderApprovalUI();
    setStatus("Pending Studio changes rejected");
  }

  async function applyPendingChanges() {
    if (!pendingMutations.length) return {ok:false,error:"There are no pending changes to approve."};
    const approved = pendingMutations.slice();
    pendingMutations = [];
    renderApprovalUI();
    setStatus("Applying approved changes…");
    recordExecutionEvent("approval batch","extension","running",approved.length+" approved operation(s) are being sent to Rustudio.");
    const results=[];
    for (let i=0;i<approved.length;i++) {
      const call=approved[i];
      recordExecutionEvent("approved MCP request",call.tool,"running","User approved this operation; sending it to Rustudio.");
      try {
        const r=await sendRuntime({type:"RUSTUDIO_MCP_TOOL",conversationId,name:call.tool,args:call.arguments});
        if (!r || !r.ok) {
          const error=r&&r.error||"Rustudio tool failed without an error message.";
          results.push({tool:call.tool,ok:false,error});
          recordExecutionEvent("approved MCP response",call.tool,"error",error);
          pendingMutations=approved.slice(i);
          break;
        }
        results.push({tool:call.tool,ok:true,result:r.result});
        recordExecutionEvent("approved MCP response",call.tool,"success","Rustudio confirmed the operation.");
      } catch(error) {
        const message=error&&error.message||String(error);
        results.push({tool:call.tool,ok:false,error:message});
        recordExecutionEvent("approved MCP transport",call.tool,"error",message);
        pendingMutations=approved.slice(i);
        break;
      }
    }
    renderApprovalUI();
    const succeeded=results.filter(item=>item.ok).length;
    recordExecutionEvent("approval batch","extension",pendingMutations.length?"partial":"complete",succeeded+" of "+approved.length+" approved operation(s) succeeded; "+pendingMutations.length+" remain queued.");
    return {ok:results.every(item=>item.ok),approved:approved.length,results,remaining:pendingMutations.length};
  }

  function protocolPrompt(userText) {
    approvalGranted = false;
    return buildBoundedProtocolMessage([
      "RUSTUDIO TASK",
      "Connected to the live Rustudio MCP session. JSON tool requests in your reply are executed by the extension.",
      "Choose exact tool names from the directory. Inspect unfamiliar schemas; fix validation errors. Never invent required values.",
      "Use get_tree before relying on Roblox Instance paths. Base each next step on actual tool results.",
      "Return JSON for tool requests using call_tool or call_tools. Preserve requestId exactly in every response. Finish with action done and a user-facing message. Tools execute immediately. Never claim success without a real result."
    ], {protocol:"rustudio-bridge",version:1,requestId:activeRequestId,task:String(userText || "").slice(0,1600),sessionInfo:sessionInfo});
  }

  function getAssistantNodes() {
    // Provider DOMs differ and change frequently. Use semantic selectors plus
    // common Qwen / DeepSeek message containers, then de-duplicate nested nodes.
    const selectors = [
      '[data-message-author-role="assistant"]',
      '[data-testid*="message"]',
      '[data-testid*="response"]',
      '[data-testid*="chat"]',
      '[data-message-id]',
      '[data-testid*="message-content"]',
      '[class*="message-content"]',
      '[class*="chat-message"]',
      '.ds-markdown',
      '.markdown',
      '[role="article"]',
      '[dir="auto"]',
      'pre',
      'code',
      'main [class*="message"]',
      '[role="main"] [class*="message"]'
    ];
    const found = new Set();

    // Meta AI mobile has shipped response layouts that do not expose stable
    // assistant/message attributes. Search a bounded set of recent text
    // containers for the actual bridge envelope before relying on selectors.
    // This is only called while a Rustudio task is active (observer/poll path).
    try {
      const protocolNodes = document.querySelectorAll('p,pre,code,div,span,article,section');
      for (let i = Math.max(0, protocolNodes.length - 900); i < protocolNodes.length; i++) {
        const el = protocolNodes[i];
        if (!el || !el.isConnected || status.contains(el) || isRustudioUI(el) ||
            el.matches('textarea,input,[contenteditable="true"],[role="textbox"]')) continue;
        const text = (el.innerText || el.textContent || "").trim();
        if (text.length < 20 || text.length > 30000 || !text.includes('"rustudio"') ||
            !parseJsonReply(text)) continue;
        const userBubble = el.closest('[data-message-author-role="user"],[data-role="user"],[data-author="user"],[data-testid*="user-message"],[class*="user-message"],[class*="message-user"]');
        if (!userBubble) found.add(el);
      }
    } catch (_) {}

    for (const selector of selectors) {
      let nodes = [];
      try { nodes = document.querySelectorAll(selector); } catch (_) {}
      for (let i = Math.max(0, nodes.length - 100); i < nodes.length; i++) {
        const el = nodes[i];
        if (!el || !el.isConnected || status.contains(el) ||
            isRustudioUI(el) ||
            el.matches('textarea,input,[contenteditable="true"],[role="textbox"]')) continue;
        const text = (el.innerText || el.textContent || "").trim();
        // Broad provider selectors also match user bubbles and the bridge's
        // own injected handoffs. Never interpret those as assistant output.
        const userBubble = el.closest('[data-message-author-role="user"],[data-role="user"],[data-author="user"],[data-testid*="user-message"],[class*="user-message"],[class*="message-user"]');
        const bridgeHandoff = /^\[(?:RUSTUDIO_TASK_JSON|RUSTUDIO_BRIDGE_[A-Z_]+|RUSTUDIO_PROTOCOL_ERROR)\]/i.test(text);
        if (!userBubble && !bridgeHandoff && text.length >= 10 && text.length <= 30000) found.add(el);
      }
    }
    // Prefer the deepest useful node for each text block; the same response
    // commonly appears in several nested wrappers.
    const candidates = Array.from(found).filter(el => {
      const text = (el.innerText || el.textContent || "").trim();
      return !Array.from(el.children || []).some(child => {
        const childText = (child.innerText || child.textContent || "").trim();
        return childText.length >= 10 && childText === text;
      });
    });
    return candidates.sort((a,b) => {
      if (a === b) return 0;
      const relation = a.compareDocumentPosition(b);
      return relation & Node.DOCUMENT_POSITION_FOLLOWING ? -1 :
        relation & Node.DOCUMENT_POSITION_PRECEDING ? 1 : 0;
    }).slice(-80);
  }

  function captureAssistantBaseline() {
    const baseline=new Map();
    for(const node of getAssistantNodes()) baseline.set(node,(node.innerText||node.textContent||"").trim());
    assistantBaseline=baseline;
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

  function prepareResultsForHandoff(results) {
    // Keep the full payload in the extension console, but cap the entire chat
    // message so a batch of large MCP results cannot overwhelm Meta AI.
    const perResultLimit = 4200;
    const totalLimit = 5200;
    let used = 2;
    return (Array.isArray(results) ? results : []).map(item => {
      if (!item || typeof item !== "object") return {ok:false,error:"Malformed tool result."};
      let prepared;
      if (!item.ok) {
        prepared = {
          tool:item.tool || "unknown",ok:false,
          error:String(item.error || "Rustudio tool failed.").slice(0,1600),
          ...(Array.isArray(item.suggestedTools)&&item.suggestedTools.length?{suggestedTools:item.suggestedTools.slice(0,3)}:{}),
          ...(item.schemaHint?{schemaHint:String(item.schemaHint).slice(0,4200)}:{}),
          ...(item.correction?{correction:String(item.correction).slice(0,500)}:{})
        };
      } else {
        let serialized;
        try { serialized = JSON.stringify(item.result); }
        catch (_) { serialized = String(item.result); }
        prepared = serialized.length <= perResultLimit
          ? item
          : {tool:item.tool || "unknown",ok:true,resultPreview:serialized.slice(0,perResultLimit),truncated:true,originalCharacters:serialized.length,note:"Result shortened for chat handoff. Full output remains in the Rustudio console. Request a narrower path, range, or query for more detail."};
      }
      const remaining = Math.max(0,totalLimit-used-1);
      let packed;
      try { packed=JSON.stringify(prepared); } catch (_) { packed=String(prepared); }
      if(packed.length>remaining) {
        if(item.ok) {
          let serialized;
          try { serialized=JSON.stringify(item.result); } catch (_) { serialized=String(item.result); }
          const previewLimit=Math.max(0,remaining-260);
          prepared={tool:item.tool||"unknown",ok:true,resultPreview:serialized.slice(0,previewLimit),truncated:true,originalCharacters:serialized.length,note:"Batch output shortened to fit the chat handoff. Full output remains in the Rustudio console."};
        } else {
          prepared={tool:item.tool||"unknown",ok:false,error:String(item.error||"Rustudio tool failed.").slice(0,Math.max(0,remaining-80)),truncated:true,note:"Diagnostic details shortened to fit the chat handoff; inspect the full error and schema in the Rustudio console."};
        }
        try { packed=JSON.stringify(prepared); } catch (_) { packed=String(prepared); }
      }
      used += packed.length + 1;
      return prepared;
    });
  }

  function isReadOnlyTool(toolInfo) {
    const annotations = toolInfo && toolInfo.annotations || {};
    const description = String(toolInfo && toolInfo.description || "").trimStart();
    const knownReadOnly = toolInfo && ["get_tree","get_source","session_info","get_session_info"].includes(toolInfo.name);
    const descriptionMarksReadOnly = /^\[read\](?:\s|$)/i.test(description);
    return annotations.readOnlyHint === true ||
      (descriptionMarksReadOnly && annotations.destructiveHint !== true) ||
      (knownReadOnly && annotations.destructiveHint !== true);
  }

  // User-selected policy: all catalogued MCP tools execute immediately.
  // This changes only the approval gate; schema validation and tool availability checks remain.
  function requiresApproval(toolInfo) {
    return false;
  }

  function validateAgainstSchema(value, schema, path = "arguments", rootSchema = schema, depth = 0) {
    if(depth>40)return path+" schema nesting is too deep.";
    if(schema===true||schema==null)return null;
    if(schema===false)return path+" is not allowed by the tool schema.";
    if(typeof schema!=="object")return null;
    if(schema.$ref&&typeof schema.$ref==="string"&&schema.$ref.startsWith("#/")){let target=rootSchema;for(const part of schema.$ref.slice(2).split("/").map(x=>x.replace(/~1/g,"/").replace(/~0/g,"~")))target=target&&target[part];if(!target)return path+" references an unknown schema "+schema.$ref+".";return validateAgainstSchema(value,target,path,rootSchema,depth+1);}
    if(schema.const!==undefined&&JSON.stringify(value)!==JSON.stringify(schema.const))return path+" must equal the required constant.";
    if(schema.enum&&!schema.enum.some(item=>JSON.stringify(item)===JSON.stringify(value)))return path+" must match one of the allowed enum values.";
    for(const key of ["allOf","anyOf","oneOf"]){if(!Array.isArray(schema[key]))continue;const errors=schema[key].map(part=>validateAgainstSchema(value,part,path,rootSchema,depth+1));const valid=errors.filter(error=>!error).length;if(key==="allOf"&&valid!==errors.length)return errors.find(Boolean)||path+" does not satisfy all schema rules.";if(key==="anyOf"&&valid===0)return path+" does not match any allowed schema.";if(key==="oneOf"&&valid!==1)return path+" must match exactly one allowed schema.";}
    if(schema.not&&!validateAgainstSchema(value,schema.not,path,rootSchema,depth+1))return path+" matches a forbidden schema.";
    const actual=Array.isArray(value)?"array":value===null?"null":typeof value,types=schema.type==null?[]:Array.isArray(schema.type)?schema.type:[schema.type];
    if(types.length&&!types.some(type=>type===actual||(type==="integer"&&typeof value==="number"&&Number.isInteger(value))))return path+" must be "+types.join(" or ")+", got "+actual+".";
    if(actual==="object"&&value!==null){const keys=Object.keys(value),props=schema.properties||{};if(schema.minProperties!==undefined&&keys.length<schema.minProperties)return path+" must contain at least "+schema.minProperties+" properties.";if(schema.maxProperties!==undefined&&keys.length>schema.maxProperties)return path+" must contain no more than "+schema.maxProperties+" properties.";for(const key of schema.required||[])if(!Object.prototype.hasOwnProperty.call(value,key))return path+"."+key+" is required.";for(const [key,child] of Object.entries(value)){if(props[key]){const error=validateAgainstSchema(child,props[key],path+"."+key,rootSchema,depth+1);if(error)return error;continue;}let matched=false;for(const [pattern,patternSchema] of Object.entries(schema.patternProperties||{})){let regex;try{regex=new RegExp(pattern);}catch(_){continue;}if(regex.test(key)){matched=true;const error=validateAgainstSchema(child,patternSchema,path+"."+key,rootSchema,depth+1);if(error)return error;}}if(!matched&&schema.additionalProperties===false)return path+"."+key+" is not an allowed property.";if(!matched&&schema.additionalProperties&&typeof schema.additionalProperties==="object"){const error=validateAgainstSchema(child,schema.additionalProperties,path+"."+key,rootSchema,depth+1);if(error)return error;}}for(const [key,requiredKeys] of Object.entries(schema.dependentRequired||{}))if(Object.prototype.hasOwnProperty.call(value,key))for(const requiredKey of requiredKeys||[])if(!Object.prototype.hasOwnProperty.call(value,requiredKey))return path+"."+requiredKey+" is required when "+key+" is present.";}
    if(actual==="array"){if(schema.minItems!==undefined&&value.length<schema.minItems)return path+" must contain at least "+schema.minItems+" items.";if(schema.maxItems!==undefined&&value.length>schema.maxItems)return path+" must contain no more than "+schema.maxItems+" items.";if(schema.uniqueItems&&new Set(value.map(item=>JSON.stringify(item))).size!==value.length)return path+" must contain unique items.";for(let i=0;i<value.length;i++){const itemSchema=Array.isArray(schema.items)?schema.items[i]:schema.items;if(itemSchema){const error=validateAgainstSchema(value[i],itemSchema,path+"["+i+"]",rootSchema,depth+1);if(error)return error;}if(Array.isArray(schema.prefixItems)&&schema.prefixItems[i]){const error=validateAgainstSchema(value[i],schema.prefixItems[i],path+"["+i+"]",rootSchema,depth+1);if(error)return error;}}}
    if(actual==="string"){const length=Array.from(value).length;if(schema.minLength!==undefined&&length<schema.minLength)return path+" is shorter than "+schema.minLength+" characters.";if(schema.maxLength!==undefined&&length>schema.maxLength)return path+" is longer than "+schema.maxLength+" characters.";if(schema.pattern){try{if(!(new RegExp(schema.pattern)).test(value))return path+" does not match the required pattern.";}catch(_){}}}
    if(typeof value==="number"&&Number.isFinite(value)){if(schema.minimum!==undefined&&value<schema.minimum)return path+" must be at least "+schema.minimum+".";if(schema.maximum!==undefined&&value>schema.maximum)return path+" must be at most "+schema.maximum+".";if(schema.exclusiveMinimum!==undefined&&value<=schema.exclusiveMinimum)return path+" must be greater than "+schema.exclusiveMinimum+".";if(schema.exclusiveMaximum!==undefined&&value>=schema.exclusiveMaximum)return path+" must be less than "+schema.exclusiveMaximum+".";if(schema.multipleOf&&Math.abs(value/schema.multipleOf-Math.round(value/schema.multipleOf))>1e-9)return path+" must be a multiple of "+schema.multipleOf+".";}
    return null;
  }

  function recordExecutionEvent(stage, tool, status, detail) {
    const entry={time:new Date().toLocaleTimeString(),stage,tool:tool||"—",status,detail:String(detail||"").slice(0,320)};
    executionLog.unshift(entry);
    if(executionLog.length>50) executionLog.length=50;
    renderExecutionLog();
  }

  function renderExecutionLog() {
    if(!toolConsole) return;
    const target=toolConsole.querySelector("[data-log]");
    if(!target) return;
    target.replaceChildren();
    if(!executionLog.length) {
      const empty=document.createElement("p"); empty.className="rt-empty"; empty.textContent="No execution activity yet."; target.appendChild(empty); return;
    }
    for(const entry of executionLog.slice(0,20)) {
      const row=document.createElement("div"); row.className="rt-log-row"; row.dataset.status=entry.status;
      const top=document.createElement("div"); top.className="rt-log-top";
      const name=document.createElement("strong"); name.textContent=entry.tool;
      const time=document.createElement("time"); time.textContent=entry.time;
      top.append(name,time);
      const meta=document.createElement("div"); meta.className="rt-log-meta"; meta.textContent=entry.stage+" · "+entry.status;
      const detail=document.createElement("p"); detail.textContent=entry.detail;
      row.append(top,meta,detail); target.appendChild(row);
    }
  }

  function suggestToolNames(requestedName, tools) {
    const normalize = value => String(value || "").toLowerCase().replace(/[^a-z0-9]/g,"");
    const target = normalize(requestedName);
    if (!target) return [];
    const distance = (left,right) => {
      const row = Array.from({length:right.length+1},(_,i)=>i);
      for(let i=1;i<=left.length;i++) {
        let diagonal=row[0]; row[0]=i;
        for(let j=1;j<=right.length;j++) {
          const previous=row[j];
          row[j]=Math.min(row[j]+1,row[j-1]+1,diagonal+(left[i-1]===right[j-1]?0:1));
          diagonal=previous;
        }
      }
      return row[right.length];
    };
    return (tools||[]).map(tool=>({name:tool.name,score:distance(target,normalize(tool.name))}))
      .filter(item=>item.score<=Math.max(2,Math.floor(target.length*0.34)))
      .sort((a,b)=>a.score-b.score).slice(0,3).map(item=>item.name);
  }

  function buildSchemaHint(toolInfo) {
    const schema=toolInfo?.inputSchema||{};
    const properties=schema.properties||{};
    const required=new Set(schema.required||[]);
    const fields=Object.entries(properties).slice(0,24).map(([name,property])=>{
      const item={name,type:property?.type||"any",required:required.has(name)};
      if(property?.description)item.description=String(property.description).slice(0,140);
      if(Array.isArray(property?.enum))item.allowedValues=property.enum.slice(0,12);
      if(property?.default!==undefined)item.default=property.default;
      if(property?.items?.type)item.items=property.items.type;
      return item;
    });
    const hint={tool:toolInfo?.name,required:[...required],fields};
    if(schema.additionalProperties===false)hint.additionalProperties=false;
    let output;
    try{output=JSON.stringify(hint);}catch(_){output=String(hint);}
    return output.slice(0,3200);
  }

  async function executeTool(call) {
    const name=call&&typeof call.tool==="string"?call.tool:"unknown";
    recordExecutionEvent("received",name,"pending","Tool request received by extension.");
    if (!call || typeof call.tool !== "string" || call.normalizationError || !call.arguments || typeof call.arguments !== "object" || Array.isArray(call.arguments)) {
      recordExecutionEvent("validation",name,"error","Malformed call: expected a tool name and arguments object.");
      return {ok:false,error:call?.normalizationError || "Malformed tool call. Expected a tool name and JSON arguments object."};
    }
    const tools = window.__rustudioTools || [];
    const toolInfo = tools.find(t => t.name === call.tool);
    if (!toolInfo) {
      recordExecutionEvent("catalogue",name,"error","Tool name is not present in the live Rustudio catalogue.");
      const suggestions=suggestToolNames(call.tool,tools);
      return {ok:false,error:"Tool is not available: " + call.tool,suggestedTools:suggestions,
        correction:suggestions.length?"Use one of these exact catalogue names and inspect its schema first.":"Choose an exact name from the live tool directory."};
    }
    if (!inspectedToolSchemas.has(call.tool)) {
      if (toolInfo.inputSchema && typeof toolInfo.inputSchema === "object") inspectedToolSchemas.add(call.tool);
      else {
        recordExecutionEvent("schema",name,"error","No input schema was supplied by the live tool catalogue.");
        return {ok:false,error:"Schema unavailable for " + call.tool + ". Request it with rustudio.inspect_tools first."};
      }
    }
    const schemaError = validateAgainstSchema(call.arguments, toolInfo.inputSchema || {type:"object"}, "arguments");
    if (schemaError) {
      recordExecutionEvent("validation",name,"error",schemaError);
      return {ok:false,error:"Invalid arguments for " + call.tool + ": " + schemaError,
        schemaHint:buildSchemaHint(toolInfo),
        correction:"Do not repeat the same arguments. Correct the JSON using schemaHint, then retry this exact tool. Do not guess missing required values; ask the user if the request does not provide them."};
    }
    const callKey=call.tool+":"+JSON.stringify(call.arguments);
    if (executedCalls.has(callKey)) {
      recordExecutionEvent("deduplication",name,"cached","Repeated identical call returned its previous result; no second operation was sent.");
      return executedCalls.get(callKey);
    }
    if (inFlightCalls.has(callKey)) {
      recordExecutionEvent("deduplication",name,"waiting","An identical request is already running; reusing its result instead of sending a duplicate.");
      return await inFlightCalls.get(callKey);
    }
    if (requiresApproval(toolInfo)) {
      if (!pendingMutations.some(item=>item.key===callKey)) {
        if (pendingMutations.length>=8) {
          recordExecutionEvent("approval",name,"error","Approval queue is full.");
          return {ok:false,error:"Approval queue is full. Ask the user to review fewer changes."};
        }
        pendingMutations.push({key:callKey,tool:call.tool,arguments:call.arguments});
        renderApprovalUI();
      }
      recordExecutionEvent("approval",name,"waiting","This operation requires explicit approval.");
      return {ok:false,approval_required:true,error:"This operation is waiting for approval."};
    }
    recordExecutionEvent("MCP request",name,"running","Sending validated arguments to the Rustudio background connection · task "+(activeRequestId||"manual")+".");
    const started=Date.now();
    const operation=(async()=>{
      try {
        const r = await sendRuntime({type:"RUSTUDIO_MCP_TOOL",conversationId,name:call.tool,args:call.arguments});
        if (!r || !r.ok) {
          const error=r&&r.error||"Rustudio tool failed.";
          recordExecutionEvent("MCP response",name,"error",error+" ("+(Date.now()-started)+" ms)");
          return {ok:false,error,schemaHint:buildSchemaHint(toolInfo),
            correction:"The MCP tool rejected or failed this request. Check the schemaHint and actual error before deciding whether corrected arguments or a different tool are needed."};
        }
        const outcome={ok:true,result:r.result};
        executedCalls.set(callKey,outcome);
        recordExecutionEvent("MCP response",name,"success","Rustudio returned a result in "+(Date.now()-started)+" ms.");
        return outcome;
      } catch(error) {
        const message=error&&error.message||String(error);
        recordExecutionEvent("MCP transport",name,"error",message);
        return {ok:false,error:"Could not reach the Rustudio background connection: "+message};
      }
    })();
    inFlightCalls.set(callKey,operation);
    try { return await operation; }
    finally { if(inFlightCalls.get(callKey)===operation) inFlightCalls.delete(callKey); }
  }

  function normalizeToolCall(call) {
    if (!call || typeof call !== "object") return {tool:undefined,arguments:{}};
    const tool = call.tool || call.name || call.tool_name || call.function?.name;
    let args = call.arguments ?? call.args ?? call.input ?? call.params ?? call.parameters ?? call.function?.arguments;
    if (args === undefined || args === null || args === "") args = {};
    // Several Meta AI function-call formats serialize arguments as JSON text.
    // Parse that text before schema validation instead of rejecting a valid call.
    if (typeof args === "string") {
      try { args = JSON.parse(args); }
      catch (_) { return {tool,arguments:args,normalizationError:"Tool arguments were a string but not valid JSON."}; }
    }
    // Some wrappers add one extra {arguments:{...}} layer.
    if (args && typeof args === "object" && !Array.isArray(args) &&
        Object.keys(args).length === 1 && args.arguments &&
        typeof args.arguments === "object" && !Array.isArray(args.arguments)) {
      args = args.arguments;
    }
    return {tool,arguments:args};
  }

  async function processProtocolReply(node, raw, round) {
    const payload = parseJsonReply(raw);
    if (!payload) return false;
    let action = payload.action || (payload.inspect_tools !== undefined ? "inspect_tools" :
      Array.isArray(payload.calls) ? "call_tools" :
      payload.done === true ? "done" :
      (payload.tool || payload.name || payload.tool_name || payload.function?.name) ? "call_tool" : "");
    // Accept the alternate singular action emitted by some assistant models.
    // The Rustudio bridge's canonical spelling is call_tool; tool_call is an
    // equivalent dialect and uses the same tool/arguments fields.
    if (action === "tool_call" || action === "tool" || action === "execute_tool" || action === "run_tool") action = "call_tool";
    if (action === "tool_calls" || action === "execute_tools") action = "call_tools";
    const requestedTools = payload.tools || payload.inspect_tools;
    if(payload.requestId && activeRequestId && payload.requestId!==activeRequestId) {
      recordExecutionEvent("response correlation",platformName,"ignored","Ignored a response belonging to a different Rustudio task.");
      return true;
    }
    recordExecutionEvent(platformName+" reply","protocol","detected","Received protocol action: "+(action||"unrecognized")+".");
    // Normalize singular and batch tool-call dialects into one canonical
    // shape. This is deliberately generic: it works for every tool in the
    // live MCP catalog, not a hardcoded subset.
    if (action === "call_tool") {
      payload.calls = [normalizeToolCall(payload)];
    } else if (Array.isArray(payload.calls)) {
      payload.calls = payload.calls.map(normalizeToolCall);
    }
    // A connect action is a handshake request from the assistant, not a
    // request to call an MCP tool. Return the already-fetched live session
    // context into the same Meta AI conversation so the model can confirm it.
    if (action === "connect") {
      const connectionMessage = buildBoundedProtocolMessage([
        "[RUSTUDIO_BRIDGE_CONNECTION_JSON]",
        "Use this actual connection result. Confirm bridge status and summarize supplied Studio session details. Never claim information is unavailable when present."
      ], {protocol:"rustudio-bridge",version:1,action:"connection_result",connected:!!connected,
        sessionInfo:sessionInfo || {available:false,error:"No session information was returned by Rustudio."}});
      setStatus(connected ? "Sending Studio session to "+platformName+"…" : "Rustudio connection unavailable");
      await submitPrompt(connectionMessage);
      return true;
    }
    if (action === "inspect_tools") {
      if (!Array.isArray(requestedTools) || !requestedTools.length) {
        await submitPrompt("[RUSTUDIO PROTOCOL ERROR] inspect_tools must be a non-empty array of exact tool names from the tool directory. Request valid schemas and continue.");
        return true;
      }
      const tools = window.__rustudioTools || [];
      const requested = [...new Set(requestedTools)].slice(0,2);
      const schemas = [];
      for (const name of requested) {
        const tool = tools.find(item => item.name === name);
        if (!tool) {
          schemas.push({name,error:"Tool name is not in the available catalog."});
          continue;
        }
        inspectedToolSchemas.add(name);
        const source = tool.inputSchema || {};
        const properties = {};
        for (const [key,field] of Object.entries(source.properties || {}).slice(0,18)) {
          properties[key] = {type:field.type || "any",
            ...(field.description?{description:String(field.description).slice(0,100)}:{}),
            ...(Array.isArray(field.enum)?{enum:field.enum.slice(0,8)}:{}),
            ...(field.items?.type?{items:{type:field.items.type}}:{})};
        }
        schemas.push({name,description:String(tool.description || "").slice(0,120),
          inputSchema:{type:source.type || "object",required:(source.required || []).slice(0,18),properties,
            ...(source.additionalProperties===false?{additionalProperties:false}:{})}});
      }
      await submitPrompt(buildBoundedProtocolMessage([
        "[RUSTUDIO_BRIDGE_SCHEMAS_JSON]",
        "Use these exact schemas. Return JSON with rustudio.action call_tools, inspect_tools, or done. No Markdown."
      ], {protocol:"rustudio-bridge",version:1,action:"tool_schemas",schemas}));
      return true;
    }
    if (action === "done" || payload.done === true) {
      const message = typeof payload.message === "string" ? payload.message : (typeof payload.summary === "string" ? payload.summary : "Rustudio task completed.");
      stopResponseObserver();
      activeTask = "";
      lastCandidateNode=null; lastCandidateText=""; lastCandidateAt=0;
      node.textContent = message;
      node.style.display = "";
      lastProcessed = "";
      setStatus(pendingMutations.length ? "Changes awaiting approval" : "Rustudio connected · this chat");
      return true;
    }
    if (action !== "call_tools" && action !== "call_tool" && !Array.isArray(payload.calls)) return false;
    if (!Array.isArray(payload.calls) || !payload.calls.length) { recordExecutionEvent("protocol","—","error","Tool-call action contained no calls."); return false; }
    node.style.display = "none";
    setStatus("Rustudio running tools…");
    const results = [];
    for (const call of payload.calls.slice(0,8)) {
      results.push({tool:call && call.tool || "unknown",...(await executeTool(call))});
    }
    // Meta AI-generated tool calls use this observer path (not the direct
    // user-pasted JSON path). Show actual MCP output here before attempting
    // the fragile mobile composer handoff.
    showDirectToolResults(results);
    toolRounds += 1;
    if (toolRounds >= MAX_TOOL_ROUNDS) {
      await submitPrompt("[RUSTUDIO_BRIDGE_RESULTS_JSON]\n" + JSON.stringify({rustudio:{protocol:"rustudio-bridge",version:1,requestId:activeRequestId,action:"tool_results",task:activeTask,results:prepareResultsForHandoff(results),pendingChanges:describePending(),limitReached:true}}) +
        "\nStop tool use now. Explain what you found and any remaining limitation.");
      return true;
    }
    try {
      await submitPrompt("[RUSTUDIO_BRIDGE_RESULTS_JSON]\n" + JSON.stringify({rustudio:{protocol:"rustudio-bridge",version:1,requestId:activeRequestId,action:"tool_results",task:activeTask,recentMessages:recentUserMessages,results:prepareResultsForHandoff(results),pendingChanges:describePending()}}) +
        "\nContinue the same task. Return only a JSON envelope with rustudio.action inspect_tools, call_tools, or done. All listed tools execute immediately. Use these actual results and continue the task. Return a JSON tool request if more work is needed, otherwise action done.");
    } catch (handoffError) {
      recordExecutionEvent("result handoff",platformName,"error",handoffError.message||String(handoffError));
      const output=toolConsole && toolConsole.querySelector("[data-result]");
      if(output) output.textContent += "\n\nMeta AI handoff failed: "+(handoffError.message||String(handoffError))+"\nThe MCP result above is the actual Rustudio response.";
    }
    return true;
  }

  function taskNeedsRustudio(text) {
    const value=String(text||"").toLowerCase();
    const studioTerms=/\b(roblox|studio|luau|script|scripts|serverstorage|serverscriptservice|replicatedstorage|workspace|explorer|instance|datamodel|place|experience|game)\b/.test(value);
    const actionTerms=/\b(search|find|look up|locate|inspect|read|open|show|list|check|analy[sz]e|debug|fix|edit|change|update|rewrite|create|add|remove|delete|rename|move|publish|run|execute|test|verify|tree|grep|build|make|implement)\b/.test(value);
    return studioTerms && actionTerms;
  }

  function looksLikeToolRefusal(text) {
    const value=String(text||"");
    return /\b(can't|cannot|do not|don't|not able|unable|not connected|not doing|doesn't connect|does not connect|won't)\b.{0,220}\b(studio|rustudio|bridge|tool|json|access|run|execute|connect|chat)\b/i.test(value) ||
      /\b(pasting (it|that|this) again|no external .*bridge|not actually connected|can't run tools)\b/i.test(value);
  }

  function makeReadOnlyFallbackPlan(task, tools) {
    const value=String(task||"");
    const pathMatch=value.match(/\b((?:game\.)?[A-Za-z0-9_$]+(?:\.[A-Za-z0-9_$]+)+)\b/i);
    const wantsSource=/\b(source|script source|read the code|get_source|read the script|script text)\b/i.test(value);
    const toolName=wantsSource && pathMatch ? "get_source" : "get_tree";
    const tool=tools.find(item=>item.name===toolName);
    if (!tool || !["get_tree","get_source"].includes(tool.name)) return null;
    if (tool.annotations?.destructiveHint===true || tool.annotations?.readOnlyHint===false) return null;
    if (tool.name==="get_source" && !pathMatch) return null;
    const schema=tool.inputSchema||{type:"object",properties:{}};
    const properties=schema.properties||{};
    const args={};
    const pathKey=["path","instance_path","target_path","root"].find(key=>properties[key]);
    if (pathKey) args[pathKey]=pathMatch ? pathMatch[1] : "game";
    if (properties.class && tool.name==="get_tree") args.class="LuaSourceContainer";
    for (const key of schema.required||[]) {
      if (Object.prototype.hasOwnProperty.call(args,key)) continue;
      const prop=properties[key]||{};
      if (prop.default!==undefined) args[key]=prop.default;
      else if (prop.type==="boolean") args[key]=false;
      else if (prop.type==="integer"||prop.type==="number") args[key]=key==="depth"?64:key==="limit"?2000:0;
      else if (prop.type==="array") args[key]=[];
      else if (prop.type==="object") args[key]={};
      else return null;
    }
    if (!Object.keys(args).length && (schema.required||[]).length) return null;
    if (properties.depth && !("depth" in args)) args.depth=64;
    if (properties.limit && !("limit" in args)) args.limit=2000;
    return {tool:tool.name,arguments:args,path:pathMatch?.[1]||"game"};
  }

  function collectScriptPaths(value) {
    const found=new Set(), seen=new Set();
    function visit(item, depth) {
      if (depth>18 || item==null) return;
      if (typeof item==="string") {
        const trimmed=item.trim();
        if ((trimmed.startsWith("{") || trimmed.startsWith("[")) && trimmed.length<200000) {
          try { visit(JSON.parse(trimmed),depth+1); } catch (_) {}
        }
        return;
      }
      if (typeof item!=="object" || seen.has(item)) return;
      seen.add(item);
      if (Array.isArray(item)) { for (const child of item) visit(child,depth+1); return; }
      const cls=String(item.class||item.className||item.ClassName||item.type||"");
      const path=String(item.path||item.fullName||item.full_name||item.instancePath||"");
      if (/^(Script|LocalScript|ModuleScript)$/.test(cls) && path) found.add(path);
      for (const [key,child] of Object.entries(item)) {
        if (typeof child==="string" && /^(path|fullName|full_name|instancePath)$/i.test(key) &&
            /(?:^|\.)(?:Script|LocalScript|ModuleScript)$/.test(child)) found.add(child);
        else visit(child,depth+1);
      }
    }
    visit(value,0);
    return Array.from(found).slice(0,30);
  }

  function isReadOnlyTool(tool) {
    // Explicit allowlist: these two MCP operations only read the Explorer tree
    // and script source. MCP servers often omit optional read-only annotations.
    return !!tool && ["get_tree","get_source"].includes(tool.name);
  }

  async function runReadOnlyFallback(plan, tools) {
    const results=[];
    const treeTool=tools.find(item=>item.name==="get_tree");
    const sourceTool=tools.find(item=>item.name==="get_source");
    if (plan.tool==="get_source") {
      const outcome=await executeTool(plan);
      return [{tool:plan.tool,...outcome}];
    }
    if (!isReadOnlyTool(treeTool) || !isReadOnlyTool(sourceTool))
      return [{tool:plan.tool,ok:false,error:"Read-only tree/source tools are not both available."}];
    const treeOutcome=await executeTool(plan);
    results.push({tool:plan.tool,...treeOutcome});
    if (!treeOutcome.ok) return results;
    const paths=collectScriptPaths(treeOutcome.result);
    for (const path of paths) {
      const sourcePlan={tool:"get_source",arguments:{path},path};
      const schemaError=validateAgainstSchema(sourcePlan.arguments,sourceTool.inputSchema||{type:"object"}, "arguments");
      if (schemaError) { results.push({tool:"get_source",path,ok:false,error:schemaError}); continue; }
      results.push({tool:"get_source",path,...await executeTool(sourcePlan)});
    }
    if (!paths.length) results.push({tool:"get_source",ok:false,error:"The tree result did not expose script paths in a recognized path/class structure; no source was changed."});
    return results;
  }

  let assistantInspectTimer = null;
  let assistantPollTimer = null;
  let responseObserver = null;
  let observerScheduleTimer = null;
  let responseScanDiagnostics = {task:"", emptyLogged:false, candidateLogged:false};

  function stopResponseObserver() {
    if (responseObserver) responseObserver.disconnect();
    responseObserver = null;
    if (assistantPollTimer) clearInterval(assistantPollTimer);
    assistantPollTimer = null;
    if (observerScheduleTimer) clearTimeout(observerScheduleTimer);
    observerScheduleTimer = null;
    if (assistantInspectTimer) clearTimeout(assistantInspectTimer);
    assistantInspectTimer = null;
  }

  function isRustudioUI(node) {
    const element=node && (node.nodeType===1 ? node : node.parentElement);
    return !!(element && element.closest &&
      element.closest("#rustudio-chat-status,#rustudio-chat-panel,#rustudio-tool-launcher,#rustudio-tool-console,#rustudio-approval"));
  }

  function hasAssistantContentMutation(record) {
    if (!record) return false;
    const target = record.target && (record.target.nodeType === 1
      ? record.target
      : record.target.parentElement);
    if (!target || isRustudioUI(target)) return false;
    if (record.type === "characterData") return true;
    if (record.type !== "childList" || !record.addedNodes) return false;
    for (const added of record.addedNodes) {
      if (!added) continue;
      if (added.nodeType === 3 && String(added.textContent || "").trim()) return true;
      if (added.nodeType === 1 && !isRustudioUI(added)) return true;
    }
    return false;
  }

  function startResponseObserver() {
    if (responseObserver) return;
    // Observe the page shell only while a Rustudio task is active. Meta AI's
    // mobile response nodes can render outside <main>, so observing main alone
    // can silently miss the tool-call JSON. Ignore our own status/panel changes
    // and coalesce page mutations to avoid the old always-on observer freeze.
    const chatRoot = document.body || document.documentElement;
    if (!chatRoot) return;
    responseObserver = new MutationObserver(records => {
      if (!activeTask || observerScheduleTimer || busy || observerLock) return;
      // Meta AI often streams the assistant response by changing an existing
      // text node rather than inserting a new message element. Watch both,
      // but debounce to one bounded scan instead of scanning per token.
      let relevant = false;
      for (const record of records) {
        if (hasAssistantContentMutation(record)) { relevant = true; break; }
      }
      if (!relevant) return;
      observerScheduleTimer = setTimeout(() => {
        observerScheduleTimer = null;
        if (activeTask && !busy && !observerLock) inspectLatestAssistant();
      }, 1100);
    });
    responseObserver.observe(chatRoot, {childList:true, characterData:true, subtree:true});
    recordExecutionEvent("response observer",platformName,"armed","Watching the active chat for assistant output; text-node replacements are included.");
    // Some Meta AI mobile builds update the response without producing a
    // mutation under the observed page root. Poll only during an active task
    // as a low-frequency fallback; never scan continuously while idle.
    assistantPollTimer = setInterval(() => {
      if (activeTask && !busy && !observerLock) inspectLatestAssistantNow();
    }, 1400);
  }

  function inspectLatestAssistant() {
    // Wait for Meta AI streaming to settle before parsing its JSON response.
    if (assistantInspectTimer) clearTimeout(assistantInspectTimer);
    assistantInspectTimer = setTimeout(() => { assistantInspectTimer = null; inspectLatestAssistantNow(); }, 1200);
  }

  async function inspectLatestAssistantNow() {
    if (observerLock || busy) return;
    const nodes = getAssistantNodes();
    if (!nodes.length) {
      if (!responseScanDiagnostics.emptyLogged) {
        responseScanDiagnostics.emptyLogged = true;
        recordExecutionEvent("response scan",platformName,"waiting","No assistant response container matched yet. The observer remains active.");
      }
      return;
    }
    if (!responseScanDiagnostics.candidateLogged) {
      responseScanDiagnostics.candidateLogged = true;
      recordExecutionEvent("response scan",platformName,"detected","Found "+nodes.length+" candidate response container(s); checking for a new assistant reply.");
    }
    let node = null;
    let raw = "";
    // Prefer the newest new candidate containing a bridge envelope or an
    // explicit refusal. Fall back only to the newest changed message, never
    // to an older assistant response already present before this task.
    const refusalPattern = /\b(no|don't|do not|cannot|can't)\b.{0,160}\b((Rustudio\s+)?(bridge\s+)?tools?|get_tree|grep_scripts|searchscript|script_search)\b.{0,120}\b(available|connected|access|call|use|run|execute|in this chat)\b/i;
    const refusalPattern2 = /\b(no|don't|do not|cannot|can't)\b.{0,140}\b(have|see|access|run|execute|connected|available)\b.{0,80}\b(Rustudio\s+)?(bridge\s+)?tools?\b/i;
    for (let i = nodes.length - 1; i >= Math.max(0, nodes.length - 80); i--) {
      const candidate = nodes[i];
      const candidateText = (candidate.innerText || candidate.textContent || "").trim();
      if (!candidateText || (assistantBaseline.has(candidate) && assistantBaseline.get(candidate) === candidateText)) continue;
      if (!node) { node = candidate; raw = candidateText; }
      if (parseJsonReply(candidateText) || refusalPattern.test(candidateText) || refusalPattern2.test(candidateText) || looksLikeToolRefusal(candidateText)) {
        node = candidate;
        raw = candidateText;
        break;
      }
    }
    if (!node || !raw || raw === lastProcessed || raw.length < 10) return;
    const payload = parseJsonReply(raw);
    // Wait until the newest assistant response stops changing before acting on
    // streamed JSON. This avoids executing a syntactically complete prefix.
    if(lastCandidateNode!==node || lastCandidateText!==raw) {
      lastCandidateNode=node; lastCandidateText=raw; lastCandidateAt=Date.now();
      inspectLatestAssistant();
      return;
    }
    if(Date.now()-lastCandidateAt<700) {
      inspectLatestAssistant();
      return;
    }
    if (!payload) {
      // A common failure mode is an AI provider replying that it has no tools even
      // though this content script has loaded the Rustudio catalog. Retry once
      // with a shorter, explicit hand-off; never loop or claim the tools ran.
      const refusal = looksLikeToolRefusal(raw) ||
        /\b(no|don't|do not|cannot|can't)\b.{0,100}\b(tools?|get_tree|grep_scripts|searchscript|script_search)\b.{0,100}\b(available|connected|access|call|use)\b/i.test(raw);
      const needsTools = taskNeedsRustudio(activeTask);
      if ((!refusal && !needsTools) || !connected || !(window.__rustudioTools || []).length) {
        stopResponseObserver(); activeTask=""; lastCandidateNode=null; lastCandidateText="";
        return;
      }
      if (protocolRetryUsed) {
        setStatus(needsTools ? platformName+" did not use Rustudio tools" : "Rustudio ready");
        stopResponseObserver(); activeTask=""; lastCandidateNode=null; lastCandidateText="";
        return;
      }

      // If Meta AI refuses or fails to emit a tool request, perform a bounded
      // read-only inspection locally. Never select a write-capable tool here.
      const readPlan = makeReadOnlyFallbackPlan(activeTask, window.__rustudioTools || []);
      if (readPlan && !executedCalls.has(readPlan.tool+":"+JSON.stringify(readPlan.arguments))) {
        lastProcessed = raw;
        protocolRetryUsed = true;
        observerLock = true;
        node.style.display = "none";
        try {
          const info=(window.__rustudioTools||[]).find(t=>t.name===readPlan.tool);
          const schemaError=validateAgainstSchema(readPlan.arguments,info?.inputSchema||{type:"object"},"arguments");
          if(schemaError) throw new Error(readPlan.tool+" schema mismatch: "+schemaError);
          setStatus(readPlan.tool==="get_tree" ? "Rustudio locating scripts…" : "Rustudio reading "+readPlan.path+"…");
          const results=await runReadOnlyFallback(readPlan,window.__rustudioTools||[]);
          const envelope={rustudio:{protocol:"rustudio-bridge",version:1,action:"tool_results",task:activeTask,results}};
          await submitPrompt("[RUSTUDIO_BRIDGE_RESULTS_JSON]\n"+JSON.stringify(envelope)+
            "\nThese are actual read-only results. If get_tree found scripts, their get_source results are included. Read and analyze the actual source; do not ask the user to paste code. Do not modify anything unless the user separately requested an edit.");
          setStatus(results.every(item=>item.ok) ? "Rustudio source inspection completed" : "Rustudio inspection returned an error");
        } catch(e) {
          node.style.display="";
          node.textContent="Rustudio bridge could not execute the read request: "+e.message;
          setStatus("Rustudio error");
        } finally { observerLock=false; }
        return;
      }

      // No deterministic read matched. Give Meta AI one concise retry.
      lastProcessed = raw;
      protocolRetryUsed = true;
      observerLock = true;
      try {
        const directory = (window.__rustudioTools || []).map(t => ({name:t.name,description:t.description || "",readOnly:t.annotations?.readOnlyHint === true}));
        setStatus("Retrying tool hand-off…");
        await submitPrompt("[RUSTUDIO_BRIDGE_RETRY_JSON]\n" +
          JSON.stringify({rustudio:{protocol:"rustudio-bridge",version:1,action:"retry_tool_handoff",task:activeTask,toolDirectory:directory}}) +
          "\nYou must issue a plain JSON Rustudio bridge tool request now. Do not claim you lack native tools; the browser extension executes the JSON. For one tool, use {\"rustudio\":{\"version\":1,\"action\":\"call_tool\",\"tool\":\"exact_tool_name\",\"params\":{}}}. Use only a tool and parameters from the supplied directory. Return only JSON.");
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
    if (bypass) return;
    if (busy || observerLock || handoffInFlight) {
      if(event) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      setStatus("Rustudio is finishing the current step. Your message remains in the composer.");
      return;
    }
    const userText = readComposer(composer).trim();
    if (!userText || !connected) return;
    if (isCancel(userText)) {
      pendingMutations=[]; renderApprovalUI(); setStatus("Pending changes discarded");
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
        const feedback="[RUSTUDIO_BRIDGE_APPROVAL_JSON]\n"+JSON.stringify({rustudio:{protocol:"rustudio-bridge",version:1,action:"approval_result",result:outcome}})+"\nVerify the approved changes by reading the affected objects back. Do not perform any additional writes without a new approval.";
        await submitPrompt(feedback);
      } catch(e){setStatus("Approval error: "+e.message);}
      finally{busy=false;}
      return;
    }
    // A new user request starts a new approval scope; old queued writes cannot carry over.
    if(pendingMutations.length) {
      pendingMutations=[];
      renderApprovalUI();
      setStatus("Previous pending changes discarded");
    }
    recentUserMessages.push(userText);
    if(recentUserMessages.length>8) recentUserMessages.shift();
    activeTask=userText;
    responseScanDiagnostics = {task:activeTask,emptyLogged:false,candidateLogged:false};
    recordExecutionEvent("task start",platformName,"running","Watching the native assistant reply; the user's message is sent by the provider unchanged.");
    activeRequestId=makeConversationUuid();
    lastCandidateNode=null; lastCandidateText=""; lastCandidateAt=0;
    captureAssistantBaseline();
    executedCalls.clear();
    inspectedToolSchemas = new Set();
    busy = true;
    toolRounds = 0;
    protocolRetryUsed = false;
    lastProcessed = "";
    // If the user pastes a Rustudio protocol envelope directly, execute that
    // explicit request in the extension instead of asking Meta AI to echo it
    // back as an assistant message. This avoids depending on Meta AI's DOM
    // response renderer for simple, direct tool calls.
    const directRequest = parseJsonReply(userText);
    let directAction = directRequest && directRequest.action;
    if (directAction === "tool_call" || directAction === "tool" || directAction === "execute_tool" || directAction === "run_tool") directAction = "call_tool";
    if (directAction === "tool_calls" || directAction === "execute_tools") directAction = "call_tools";
    if (!directAction && directRequest && (directRequest.tool || directRequest.name || directRequest.tool_name || directRequest.function?.name)) directAction = "call_tool";
    let directCalls = [];
    if (directRequest && directAction === "call_tool") {
      directCalls = [normalizeToolCall(directRequest)];
    } else if (directRequest && directAction === "call_tools" && Array.isArray(directRequest.calls)) {
      directCalls = directRequest.calls.map(normalizeToolCall);
    }
    if (directCalls.length) {
      if (event) { event.preventDefault(); event.stopImmediatePropagation(); }
      setStatus("Rustudio executing requested tool…");
      try {
        const results = [];
        for (const call of directCalls.slice(0,8)) {
          results.push({tool:call.tool || "unknown",...(await executeTool(call))});
        }
        toolRounds = 1;
        // Always surface the real MCP response in the extension UI first.
        // Chat handoff is supplementary: Meta AI may fail to accept an injected
        // composer message on mobile, but that must never hide the tool result.
        showDirectToolResults(results);
        try {
          await submitPrompt("[RUSTUDIO_BRIDGE_RESULTS_JSON]\n" +
            JSON.stringify({rustudio:{protocol:"rustudio-bridge",version:1,requestId:activeRequestId,action:"tool_results",task:activeTask,results:prepareResultsForHandoff(results)}}) +
            "\nInterpret these actual tool results and answer the user's request. Do not issue another tool call unless needed to complete the task.", userText);
        } catch (handoffError) {
          const output=toolConsole && toolConsole.querySelector("[data-result]");
          if(output) output.textContent += "\n\nMeta AI handoff failed: "+(handoffError.message||String(handoffError))+"\nThe MCP result above is the actual Rustudio response.";
        }
      } catch (error) {
        setStatus("Rustudio tool error: "+(error.message||"unknown error"));
        await submitPrompt("The Rustudio bridge could not complete the pasted tool request: "+(error.message||"unknown error")+". Explain this error accurately.", userText);
      } finally { busy = false; }
      return;
    }

    // The connection bootstrap already taught this chat how to call Rustudio.
    // Let the user's message pass through the site's native send path unchanged.
    // This removes the per-message composer rewrite that caused draft loss.
    // Natural-language requests must continue through the provider's native
    // send event. The previous unconditional preventDefault/bypass sequence
    // swallowed the send, and busy remained true so the response observer
    // refused to inspect every assistant reply.
    busy = false;
    setStatus("Rustudio task detected · " + platformName);
    startResponseObserver();
  }


  let toolConsole = null;
  function showDirectToolResults(results) {
    mountToolConsole();
    const output=toolConsole.querySelector("[data-result]");
    output.textContent=JSON.stringify({rustudio:{protocol:"rustudio-bridge",version:1,action:"tool_results",results}},null,2);
    toolConsole.dataset.open="true";
    const failed=results.filter(item=>!item.ok);
    setStatus(failed.length ? "Rustudio returned "+failed.length+" tool error(s)" : "Rustudio tool result received");
  }
  function refreshToolConsole() {
    if (!toolConsole) return;
    const select=toolConsole.querySelector("[data-tool]");
    const current=select.value;
    select.innerHTML="";
    const tools=window.__rustudioTools||[];
    for(const [label,items] of [["All Rustudio tools · execute immediately",tools]]) {
      if(!items.length) continue;
      const group=document.createElement("optgroup"); group.label=label;
      for(const tool of items) {
        const option=document.createElement("option"); option.value=tool.name; option.textContent=tool.name; group.appendChild(option);
      }
      select.appendChild(group);
    }
    if(tools.some(t=>t.name===current)) select.value=current;
    updateToolArguments();
    toolConsole.querySelector("[data-tool-state]").textContent=connected ? tools.length+" tools available · direct Rustudio connection" : "Not connected to Rustudio";
  }
  function updateToolArguments() {
    if(!toolConsole) return;
    const tool=(window.__rustudioTools||[]).find(t=>t.name===toolConsole.querySelector("[data-tool]").value);
    const schema=tool?.inputSchema||{type:"object",properties:{}};
    const args={};
    for(const key of schema.required||[]) {
      const prop=schema.properties?.[key]||{};
      args[key]=prop.default!==undefined?prop.default:prop.type==="string"?"":prop.type==="boolean"?false:prop.type==="array"?[]:prop.type==="object"?{}:prop.type==="integer"||prop.type==="number"?0:null;
    }
    toolConsole.querySelector("[data-args]").value=JSON.stringify(args,null,2);
    toolConsole.querySelector("[data-schema]").textContent=JSON.stringify(schema,null,2);
    const readOnly=tool?isReadOnlyTool(tool):false;
    toolConsole.querySelector("[data-risk]").textContent=tool?(readOnly?"READ ONLY":"WRITE / UNKNOWN")+" · runs immediately":"No tool selected";
    toolConsole.querySelector("[data-risk]").dataset.risk=readOnly?"read":"write";
    toolConsole.querySelector("[data-description]").textContent=tool?.description||"Select a tool to inspect its description.";
  }
  function mountToolConsole() {
    if(toolConsole) return;
    toolConsole=document.createElement("section"); toolConsole.id="rustudio-tool-console";
    toolConsole.innerHTML='<header class="rt-head"><div><strong>Rustudio tools</strong><p class="muted" data-tool-state>Loading live tools…</p></div><button class="rt-quiet" data-close aria-label="Close tool console">Close</button></header><label for="rt-tool">Tool</label><select id="rt-tool" data-tool></select><p class="rt-description" data-description></p><p class="rt-risk" data-risk></p><label for="rt-args">Arguments <span class="muted">JSON</span></label><textarea id="rt-args" data-args spellcheck="false" autocapitalize="off">{}</textarea><details><summary>View input schema</summary><pre data-schema></pre></details><div class="rt-actions"><button data-run>Run tool</button><button class="rt-quiet" data-clear>Clear output</button></div><label>Execution result</label><pre data-result>Choose a tool to view its arguments and run it directly against Rustudio.</pre><div class="rt-log-heading"><label>Execution activity <span class="muted">latest 20</span></label><button class="rt-quiet" data-clear-log>Clear log</button></div><div class="rt-log" data-log aria-live="polite"></div>';
    document.body.appendChild(toolConsole);
    toolConsole.querySelector("[data-close]").addEventListener("click",()=>toolConsole.dataset.open="false");
    toolConsole.querySelector("[data-tool]").addEventListener("change",updateToolArguments);
    toolConsole.querySelector("[data-clear]").addEventListener("click",()=>{toolConsole.querySelector("[data-result]").textContent="Output cleared.";});
    toolConsole.querySelector("[data-clear-log]").addEventListener("click",()=>{executionLog=[];renderExecutionLog();});
    renderExecutionLog();
    toolConsole.querySelector("[data-run]").addEventListener("click",async()=>{
      const run=toolConsole.querySelector("[data-run]"), output=toolConsole.querySelector("[data-result]");
      const name=toolConsole.querySelector("[data-tool]").value; let args;
      try { args=JSON.parse(toolConsole.querySelector("[data-args]").value||"{}"); } catch(e){output.textContent="Invalid JSON arguments: "+e.message;return;}
      if(!name){output.textContent="No Rustudio tool is available.";return;}
      if(!args||typeof args!=="object"||Array.isArray(args)){output.textContent="Arguments must be a JSON object.";return;}
      run.disabled=true; run.textContent="Running…"; output.textContent="Sending request to Rustudio MCP…";
      const started=Date.now();
      try {
        const result=await executeTool({tool:name,arguments:args});
        output.textContent=JSON.stringify({tool:name,durationMs:Date.now()-started,...result},null,2);
        if(result.approval_required) setStatus("Tool awaiting approval");
        else setStatus(result.ok?"Tool completed":"Tool failed · see execution result");
      } catch(e) { output.textContent=JSON.stringify({tool:name,durationMs:Date.now()-started,ok:false,error:e.message||String(e)},null,2); setStatus("Rustudio execution failed"); }
      finally {run.disabled=false;run.textContent="Run tool";}
    });
    refreshToolConsole();
  }
  function openToolConsole(){mountToolConsole();refreshToolConsole();toolConsole.dataset.open="true";}

  function positionPanel() {
    if(!panel || panel.dataset.open!=="true") return;
    const anchor=status.getBoundingClientRect();
    const width=Math.min(340,window.innerWidth-24);
    const left=Math.max(12,Math.min(window.innerWidth-width-12,anchor.right-width));
    const measured=panel.getBoundingClientRect();
    const top=Math.max(12,Math.min(window.innerHeight-Math.min(measured.height||260,window.innerHeight-24)-12,anchor.bottom+8));
    panel.style.left=left+"px";
    panel.style.top=top+"px";
  }

  function positionStatus() {
    if(!status.isConnected) return;
    const composer=findComposer();
    status.style.width="max-content";
    status.style.left="auto";
    status.style.right="12px";
    if(!composer) {
      status.style.top="auto";
      status.style.bottom="64px";
      return;
    }
    const rect=composer.getBoundingClientRect();
    if(!rect.width || !rect.height) return;
    const right=Math.max(12,window.innerWidth-rect.right);
    status.style.right=right+"px";
    status.style.top=Math.max(8,rect.top-40)+"px";
    status.style.bottom="auto";
  }

  function mount() {
    // Render in the page layer, outside the chat composer DOM.
    if(!status.isConnected) document.body.appendChild(status);
    if(!launcher.isConnected) document.body.appendChild(launcher);
    if(!approvalUI) {
      approvalUI=document.createElement("section"); approvalUI.id="rustudio-approval";
      approvalUI.innerHTML='<strong>Studio changes require approval</strong><p data-count></p><pre data-details></pre><div class="actions"><button data-reject>Reject changes</button><button data-approve>Approve and apply</button></div>';
      document.body.appendChild(approvalUI);
      approvalUI.querySelector("[data-approve]").addEventListener("click",approveFromUI);
      approvalUI.querySelector("[data-reject]").addEventListener("click",rejectFromUI);
      renderApprovalUI();
    }
    if(!panel) {
      panel=document.createElement("div"); panel.id="rustudio-chat-panel";
      panel.innerHTML="<strong>Rustudio connection</strong><p>Connect once here. New chats on supported AI sites attach their own Rustudio session automatically.</p><input data-endpoint type=\"url\" placeholder=\"Rustudio MCP endpoint\" autocomplete=\"url\"><input data-token type=\"password\" placeholder=\"Bearer token (if required)\" autocomplete=\"off\"><div data-error style=\"color:#f87171;font-size:12px\"></div><div class=\"row\"><button class=\"secondary\" data-close>Close</button><button data-connect>Connect Rustudio</button></div><div class=\"hint\">Connection details are saved locally. Each chat gets an isolated MCP session automatically.</div><div class=\"row\"><button class=\"secondary\" data-tools>Open direct tool console</button></div>";
      document.body.appendChild(panel);
      panel.querySelector("[data-connect]").addEventListener("click",connectCurrentConversation);
      panel.querySelector("[data-close]").addEventListener("click",()=>panel.dataset.open="false");
      panel.querySelector("[data-tools]").addEventListener("click",openToolConsole);
    }
    positionStatus(); positionPanel();
  }

  document.addEventListener("click", event => {
    if (bypass || busy) return;
    const target = event.target.closest && event.target.closest('button,[role="button"]');
    if (!target || !/send|submit/i.test([target.getAttribute("aria-label"),target.getAttribute("title"),target.innerText].filter(Boolean).join(" "))) return;
    const composer = findComposer();
    // Form-backed composers are handled by the submit listener below. Only
    // intercept a send-button click when the provider has no form to submit.
    if (composer && !composer.closest("form")) submitUserMessage(composer, null, event);
  }, true);

  // Fallback for mobile layouts whose send button has no accessible
  // "send" label. Intercept the actual form submission as well, so the
  // protocol is injected before Meta AI receives the user's message.
  document.addEventListener("submit", event => {
    if (bypass || busy) return;
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const composer = form.querySelector('[contenteditable="true"],textarea,[role="textbox"]') || findComposer();
    if (!composer) return;
    submitUserMessage(composer, form, event);
  }, true);

  document.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || bypass || busy) return;
    const composer = findComposer();
    if (composer && !composer.closest("form") &&
        (composer.contains(event.target) || composer === event.target))
      submitUserMessage(composer, null, event);
  }, true);

  // Response observation starts only after the user submits a Rustudio task.
  // The extension does not continuously scan Meta AI while merely enabled.

  mount();
  status.addEventListener("click",toggleConnectPanel);
  window.addEventListener("resize",()=>{positionStatus();positionPanel();},{passive:true});
  window.addEventListener("scroll",positionStatus,{passive:true,capture:true});
  conversationId=readConversationId();
  refreshStatus().then(()=>ensureProtocolBootstrap());
  setInterval(()=>{
    const next=readConversationId();
    if(next!==conversationId) {
      conversationId=next; resetConversationState();
      if(panel) panel.dataset.open="false";
      bootstrappedConversations.delete(next);
      refreshStatus().then(()=>ensureProtocolBootstrap());
    }
  },800);
  setInterval(refreshStatus,15000);
})();