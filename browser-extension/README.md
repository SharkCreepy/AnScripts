# Rustudio AI — Meta AI extension

The extension adds a Rustudio MCP connection panel directly above the Meta AI composer.

## Setup
1. Open Meta AI in Firefox.
2. Enter the Rustudio MCP endpoint and bearer token if Rustudio requires one.
3. Press **Start connection**.
4. The panel reports **Connected** only after the MCP initialize and tools/list requests succeed.

## Notes
- This version removes the separate AnScripts website from the extension flow.
- The extension stores the MCP endpoint, token, session ID, and tool names in Firefox extension storage on this device.
- The MCP server must be reachable from Firefox and allow the extension's cross-origin request.
- This is a connection indicator and MCP handshake, not yet a full script-selection or code-editing interface.
- Meta AI login remains the user's responsibility.
