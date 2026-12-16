const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("browser-extension/meta-bridge.js", "utf8");

function extractFunction(name, nextName) {
  const start = source.indexOf("  function " + name + "(");
  const end = source.indexOf("  function " + nextName + "(", start + 1);
  assert.notEqual(start, -1, name + " exists");
  assert.notEqual(end, -1, nextName + " exists");
  return source.slice(start, end).trim();
}

test("protocol parser accepts plain and fenced bridge JSON", () => {
  const parse = vm.runInNewContext("(" + extractFunction("parseJsonReply", "stringifyLimited") + ")");
  const plain = parse('{"rustudio":{"version":1,"action":"done","message":"ok"}}');
  assert.equal(plain.action, "done");
  const fenced = parse('Here is the result:\n```json\n{"rustudio":{"action":"call_tool","tool":"get_tree","arguments":{}}}\n```');
  assert.equal(fenced.action, "call_tool");
  assert.equal(fenced.tool, "get_tree");
});

test("parser ignores unrelated JSON and handles braces inside strings", () => {
  const parse = vm.runInNewContext("(" + extractFunction("parseJsonReply", "stringifyLimited") + ")");
  assert.equal(parse('{"other":{"value":1}}'), null);
  const parsed = parse('prefix {"rustudio":{"action":"done","message":"literal } brace"}} suffix');
  assert.equal(parsed.message, "literal } brace");
});

test("assistant detection excludes user bubbles and bridge handoffs", () => {
  assert.match(source, /data-message-author-role="user"/);
  assert.match(source, /RUSTUDIO_TASK_JSON\|RUSTUDIO_BRIDGE_/);
});

test("task execution has correlation and streamed-response stability guards", () => {
  assert.match(source, /activeRequestId=makeConversationUuid\(\)/);
  assert.match(source, /payload\.requestId!==activeRequestId/);
  assert.match(source, /lastCandidateAt/);
  assert.match(source, /Date\.now\(\)-lastCandidateAt<700/);
});

test("duplicate tool calls share an in-flight MCP operation", () => {
  assert.match(source, /const inFlightCalls = new Map\(\)/);
  assert.match(source, /if \(inFlightCalls\.has\(callKey\)\)/);
  assert.match(source, /inFlightCalls\.set\(callKey,operation\)/);
});

test("connection bootstraps once per chat and ordinary messages are not rewritten", () => {
  assert.match(source, /async function ensureProtocolBootstrap\(\)/);
  assert.match(source, /bootstrappedConversations\.has\(conversationId\)/);
  assert.match(source, /await submitPrompt\(buildConnectionBootstrap\(\), "", null, \{allowFocusedEmpty:true\}\)/);
  assert.match(source, /The connection bootstrap already taught this chat how to call Rustudio/);
  assert.doesNotMatch(source, /const enriched = "\\[RUSTUDIO_TASK_JSON\\]/);
  assert.match(source, /const MAX_PROTOCOL_CHARS = 6800/);
  assert.match(source, /value\.length > MAX_PROTOCOL_CHARS/);
  assert.match(source, /Array\.isArray\(envelope\.toolDirectory\)/);
  assert.match(source, /Preserve requestId exactly in every response/);
});


test("handoffs always use the current composer and refuse to overwrite focused drafts", () => {
  const start = source.indexOf("async function submitPrompt(");
  const end = source.indexOf("\n  function protocolPrompt(", start);
  const handoff = source.slice(start, end);
  assert.match(handoff, /let composer = findComposer\(preferredComposer\)/);
  assert.doesNotMatch(handoff, /preferredComposer && preferredComposer\.isConnected/);
  assert.match(handoff, /JSON results are queued safely until the current draft is sent or cleared/);
  assert.match(handoff, /The JSON result is preserved in the Rustudio console/);
  assert.match(handoff, /draftBeforeHandoff !== "" && draftBeforeHandoff !== expected/);
  assert.doesNotMatch(handoff, /You are typing in the chat\. Your draft was left untouched/);
});


test("mobile composer detection supports active and provider-specific editor types", () => {
  const start = source.indexOf("function findComposer(");
  const end = source.indexOf("\n  function readComposer(", start);
  const finder = source.slice(start, end);
  assert.match(finder, /findComposer\(preferred = null\)/);
  assert.match(finder, /add\(document\.activeElement\)/);
  assert.match(finder, /add\(preferred\)/);
  assert.match(finder, /\[data-slate-editor="true"\]/);
  assert.match(finder, /\.ProseMirror/);
  assert.doesNotMatch(finder, /!el\.getClientRects\(\)\.length/);
});


test("normal Rustudio tasks preserve native send and leave the response observer unlocked", () => {
  const start = source.indexOf("async function submitUserMessage(");
  const end = source.indexOf("\n\n  let toolConsole", start);
  const handler = source.slice(start, end);
  const nativePath = handler.slice(handler.indexOf("// The connection bootstrap already taught"));
  assert.match(nativePath, /busy = false/);
  assert.match(nativePath, /startResponseObserver\(\)/);
  assert.doesNotMatch(nativePath, /^\s*(?:event\.)?(?:preventDefault|stopImmediatePropagation)\(/m);
  assert.doesNotMatch(nativePath, /^\s*bypass = true/m);
  assert.match(handler, /if \(event\) \{ event\.preventDefault\(\); event\.stopImmediatePropagation\(\); \}/);
  assert.doesNotMatch(handler, /await submitPrompt\(enriched/);
});


test("one-time bootstrap and JSON result handoffs preserve unrelated drafts", () => {
  assert.match(source, /allowFocusedEmpty:true/);
  assert.match(source, /draftBeforeHandoff !== "" && draftBeforeHandoff !== expected/);
  assert.match(source, /JSON results are queued safely until the current draft is sent or cleared/);
  assert.match(source, /The JSON result is preserved in the Rustudio console/);
});


test("protocol handoff supports provider send controls and native form submission", () => {
  const start = source.indexOf("function sendButton(");
  const end = source.indexOf("\n\n  let handoffInFlight", start);
  const sender = source.slice(start, end);
  assert.match(sender, /data-testid\*="send"/);
  assert.match(sender, /aria-label/);
  assert.doesNotMatch(sender, /filter\(el => el\.getClientRects\(\)\.length\)/);
  assert.match(source, /form\.requestSubmit\(\)/);
  assert.match(source, /await ensureProtocolBootstrap\(\)/);
  assert.match(source, /connected = true;/);
});


test("connection bootstrap carries a detectable marker for send confirmation", () => {
  const start = source.indexOf("function buildConnectionBootstrap()");
  const end = source.indexOf("\n\n  // Send bridge instructions", start);
  const builder = source.slice(start, end);
  assert.match(builder, /\[RUSTUDIO_BRIDGE_CONNECTION_JSON\]/);
  assert.match(source, /const marker = String\(value\)\.match/);
});


test("response observer recognizes text-node replacements", () => {
  const helper = vm.runInNewContext("(" + extractFunction("hasAssistantContentMutation", "startResponseObserver") + ")", {isRustudioUI: () => false});
  const parent = {nodeType:1, parentElement:null, closest:()=>null};
  const textNode = {nodeType:3, textContent:'{"rustudio":{"action":"call_tool"}}', parentElement:parent};
  const textReplacement = {type:"childList",target:parent,addedNodes:[textNode]};
  assert.equal(helper(textReplacement), true);
  assert.equal(helper({type:"characterData",target:textNode}), true);
  assert.equal(helper({type:"childList",target:parent,addedNodes:[{nodeType:3,textContent:"  ",parentElement:parent}]}), false);
});

test("response observer reports its activation and first scan state", () => {
  assert.match(source, /recordExecutionEvent\("response observer",platformName,"armed"/);
  assert.match(source, /No assistant response container matched yet/);
  assert.match(source, /Found "\+nodes\.length\+" candidate response container/);
});


test("Meta AI tool-call dialect normalizes args and params", () => {
  const start = source.indexOf("  function normalizeToolCall(");
  const end = source.indexOf("\n  async function processProtocolReply(", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const normalize = vm.runInNewContext("(" + source.slice(start, end).trim() + ")");
  const argsCall = normalize({action:"call_tool",tool:"get_tree",args:{path:"game"}});
  assert.equal(argsCall.tool,"get_tree");
  assert.deepEqual(JSON.parse(JSON.stringify(argsCall.arguments)),{path:"game"});
  const paramsCall = normalize({action:"call_tool",tool:"get_source",params:'{"path":"game.ServerScriptService.Script"}'});
  assert.equal(paramsCall.tool,"get_source");
  assert.deepEqual(JSON.parse(JSON.stringify(paramsCall.arguments)),{path:"game.ServerScriptService.Script"});
});

test("handoff confirmation scans unlabelled mobile chat messages without trusting the composer", () => {
  const start = source.indexOf("function handoffVisibleOutsideComposer(");
  const end = source.indexOf("\n\n  async function submitPrompt(", start);
  const helper = source.slice(start, end);
  assert.match(helper, /document\.body\.querySelectorAll\("\*"\)/);
  assert.match(helper, /node\.closest\('textarea,input,\[contenteditable=/);
  assert.match(helper, /isRustudioUI\(node\)/);
  assert.match(helper, /candidates\.length - 1400/);
  assert.doesNotMatch(helper, /\[data-message-author-role="user"\]/);
});

test("Meta AI mobile send detection searches the composer region for icon-only submit controls", () => {
  const start = source.indexOf("function sendButton(");
  const end = source.indexOf("\n\n  let handoffInFlight", start);
  const sender = source.slice(start, end);
  assert.match(sender, /function sendButton\(form, composer = null\)/);
  assert.match(sender, /for \(let depth = 0; region && depth < 5/);
  assert.match(sender, /input\[type="submit"\]/);
  assert.match(sender, /el\.querySelector\("svg"\)/);
  assert.match(source, /button = sendButton\(form,composer\)/);
});

test("handoff logs composer and send-method diagnostics without exposing draft contents", () => {
  const start = source.indexOf("async function submitPrompt(");
  const end = source.indexOf("\n  function isApproval(", start);
  const handoff = source.slice(start, end);
  assert.match(handoff, /recordExecutionEvent\("composer detection"/);
  assert.match(handoff, /recordExecutionEvent\("send control"/);
  assert.match(handoff, /sendMethod = "button\.click"/);
  assert.match(handoff, /sendMethod = "form\.requestSubmit"/);
  assert.match(handoff, /sendMethod = "keyboard\.enter"/);
  assert.match(handoff, /recordExecutionEvent\("send diagnostics"/);
  assert.match(handoff, /editor text length after send/);
  assert.doesNotMatch(handoff, /recordExecutionEvent\([^\n]*readComposer\(composer\)/);
});

test("Meta AI handoff falls back to native form submit only when button click leaves protocol text unchanged", () => {
  const start = source.indexOf("async function submitPrompt(");
  const end = source.indexOf("\n  function isApproval(", start);
  const handoff = source.slice(start, end);
  assert.match(handoff, /sendMethod === "button\.click"/);
  assert.match(handoff, /await waitForHandoff\(1200\)/);
  assert.match(handoff, /afterClickText === String\(value\)\.trim\(\)/);
  assert.match(handoff, /!markerAfterClick && form && typeof form\.requestSubmit === "function"/);
  assert.match(handoff, /form\.requestSubmit\(button\)/);
  assert.match(handoff, /Never resend automatically after the form fallback/);
});

test("Meta AI standalone textarea falls back to Enter when send click does not submit", () => {
  const start = source.indexOf("async function submitPrompt(");
  const end = source.indexOf("\n  function isApproval(", start);
  const handoff = source.slice(start, end);
  assert.match(handoff, /stillSameDraft && !markerAfterClick && !form/);
  assert.match(handoff, /button\.click -> keyboard\.enter/);
  assert.match(handoff, /keyCode:13,which:13/);
  assert.match(handoff, /composer\.dispatchEvent\(new KeyboardEvent\("keydown",enterInit\)\)/);
  assert.match(handoff, /composer\.dispatchEvent\(new KeyboardEvent\("keypress",enterInit\)\)/);
  assert.match(handoff, /composer\.dispatchEvent\(new KeyboardEvent\("keyup",enterInit\)\)/);
});

test("native textarea handoff always synchronizes React through the native setter and input event", () => {
  const start = source.indexOf("function writeComposer(");
  const end = source.indexOf("\n\n  function sendButton(", start);
  const writer = source.slice(start, end);
  assert.match(writer, /Object\.getOwnPropertyDescriptor\(proto, "value"\)\?\.set/);
  assert.match(writer, /setter\.call\(el, target\)/);
  assert.match(writer, /new InputEvent\("beforeinput"/);
  assert.match(writer, /new InputEvent\("input"/);
  assert.match(writer, /new Event\("change"/);
  assert.doesNotMatch(writer, /if \(inserted && String\(el\.value \|\| ""\)\.trim\(\) === target\.trim\(\)\) return/);
});

test("handoff success requires the protocol marker in chat, not an empty composer", () => {
  const start = source.indexOf("async function submitPrompt(");
  const end = source.indexOf("\n  function isApproval(", start);
  const handoff = source.slice(start, end);
  assert.match(handoff, /if \(handoffVisibleOutsideComposer\(value\)\) \{\s*accepted = true;/);
  assert.doesNotMatch(handoff, /composerCleared \|\| handoffVisibleOutsideComposer/);
});

test("React-controlled mobile composer can invoke its real onChange and send onClick handlers", () => {
  assert.match(source, /function reactPropsFor\(el\)/);
  assert.match(source, /name\.startsWith\("__reactProps\$"\)/);
  assert.match(source, /function invokeReactHandler\(el, handlerName\)/);
  assert.match(source, /invokeReactHandler\(composer, "onChange"\)/);
  assert.match(source, /invokeReactHandler\(button, "onClick"\)/);
  assert.match(source, /button\.click -> react\.onClick/);
});
