# Rustudio AI

A mobile-first AI scripting workspace for Roblox projects.

## Current prototype

- Responsive AI chat workspace and project explorer
- Editable Lua code editor
- Change-review modal with explicit no-live-write messaging
- Rustudio bridge status placeholder

## Run locally

```bash
npm install
npm run dev
```

## Integration status

The browser UI does **not** yet connect to the Rustudio MCP server. ChatGPT's Rustudio MCP tools are available inside this conversation, but a standalone web app cannot call those conversation tools directly. A small local bridge/service is required to expose an authenticated, permissioned interface to the app. Never put MCP credentials or GitHub tokens in browser code.

Next milestone: define a local Rustudio bridge API for reading the Explorer and scripts, proposing diffs, and applying a user-approved patch. Keep read and write permissions separate, and require confirmation for every live write.

## Android Chromium build (Quetta)

The Firefox add-on remains in `browser-extension/manifest.json`. A separate Manifest V3 package is built for Chromium-based Android browsers such as Quetta.

To obtain it:
1. Open the repository's **Actions** tab.
2. Select **Build Chromium extension** and run it, or use the latest successful run triggered by a push.
3. Download the `rustudio-ai-chromium` artifact.
4. Extract the ZIP and import the extension folder/package through Quetta's extension manager.

The Chromium package uses a Manifest V3 service worker and the same Meta AI bridge protocol. Browser compatibility still needs an on-device test in Quetta; successful packaging does not guarantee every mobile browser API behaves identically.
