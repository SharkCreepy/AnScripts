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
