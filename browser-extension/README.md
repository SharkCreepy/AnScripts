# Rustudio AI Meta AI bridge (prototype)

This Firefox WebExtension is an experimental bridge between the Rustudio AI website and an already-open Meta AI tab.

## Current limitations

- The selectors used to locate Meta AI's composer, send button, and response are heuristic and may need adjustment as Meta AI changes.
- The extension must be packaged and signed by Mozilla before ordinary Firefox for Android users can install it from a normal add-on listing. Do not assume loading an unpacked extension is available in stable Firefox Android.
- This prototype does not bypass login, CAPTCHA, rate limits, or other Meta AI safeguards. Sign in yourself in Firefox.
- Keep the Meta AI tab open. The first request may need you to check that the message was sent.
- The website-to-extension message bridge is not yet wired into the Rustudio AI React interface.

## Intended flow

1. Open Rustudio AI and Meta AI in separate Firefox tabs.
2. Select a Luau script in Rustudio.
3. Enter an instruction and explicitly send it to Meta AI.
4. The extension forwards the prompt to the Meta AI tab and returns the detected response.
5. Rustudio displays the returned suggestion for review. It must not write to Roblox until you approve the change.

## Permissions

The extension requests access only to the Rustudio GitHub Pages site, Meta AI, browser tabs, and extension storage. It does not collect credentials or send data to a separate server.