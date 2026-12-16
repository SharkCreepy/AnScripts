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
  assert.match(source, /bootstrapAttemptedConversations\.has\(conversationId\)/);
  assert.match(source, /await submitPrompt\(buildConnectionBootstrap\(\), "", null, \{allowFocusedEmpty:true\}\)/);
  assert.match(source, /The connection bootstrap already taught this chat how to call Rustudio/);
  assert.doesNotMatch(source, /const enriched = "\\[RUSTUDIO_TASK_JSON\\]/);
  assert.match(source, /const MAX_PROTOCOL_CHARS = 6800/);
  assert.match(source, /value\.length > MAX_PROTOCOL_CHARS/);
  assert.match(source, /Array\.isArray\(envelope\.toolDirectory\)/);
  assert.match(source, /Preserve requestId exactly in every response/);
});


test("Meta AI handoff uses ZeroScript composer mirror and native send selectors", () => {
  const start = source.indexOf("async function submitPrompt(");
  const end = source.indexOf("function isApproval(", start);
  const handoff = source.slice(start, end);
  assert.match(handoff, /findMetaComposerPair/);
  assert.match(source, /The visible Lexical editor is the source of truth/);
  assert.match(handoff, /existing\.trim\(\) !== allowedDraft\.trim\(\)/);
  assert.match(source, /Do not call get_source on an unverified path/);
  assert.match(source, /data-testid="composer-input"/);
  assert.match(source, /data-testid="composer-send-button"/);
  assert.match(source, /HTMLTextAreaElement\.prototype/);
  assert.match(handoff, /send\.click\(\)/);
  assert.match(handoff, /handoffInFlight/);
  assert.doesNotMatch(handoff, /clipboard|copy and paste/);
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


test("one-time bootstrap and result handoffs are sent automatically", () => {
  assert.match(source, /buildConnectionBootstrap\(\)/);
  assert.match(source, /async function submitPrompt/);
  assert.match(source, /automatic handoff/);
  assert.doesNotMatch(source, /Copy message for Meta AI/);
});

test("automatic Meta AI handoff refuses to overwrite an unrelated draft", () => {
  const start = source.indexOf("async function submitPrompt(");
  const end = source.indexOf("function isApproval(", start);
  const handoff = source.slice(start, end);
  assert.match(handoff, /composer already contains text that does not match the expected draft/);
  assert.match(handoff, /Meta AI draft was left untouched/);
  assert.match(handoff, /Meta AI did not accept the bridge message/);
  assert.match(handoff, /metaHandoffAccepted\(value, composerBeforeSend\)/);
});

test("connection bootstrap carries a detectable marker for send confirmation", () => {
  const start = source.indexOf("function buildConnectionBootstrap()");
  const end = source.indexOf("\n\n  // Send bridge instructions", start);
  const builder = source.slice(start, end);
  assert.match(builder, /\[RUSTUDIO_BRIDGE_CONNECTION_JSON\]/);
  assert.match(source, /const marker = String\(value\)\.match/);
  assert.match(source, /handoffVisibleOutsideComposer\(value\)/);
  assert.match(source, /function metaHandoffAccepted\(value, beforeText\)/);
  assert.match(source, /visibleText !== beforeText\.trim\(\)/);
  assert.match(source, /composer cleared or generation started/);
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

test("Meta AI automatic handoff uses the provider-specific DOM contract", () => {
  assert.match(source, /function findMetaComposerPair\(\)/);
  assert.match(source, /\[data-testid="composer-input"\]/);
  assert.match(source, /\[data-testid="composer-send-button"\]/);
  assert.match(source, /\[data-testid="composer-stop-button"\]/);
  assert.doesNotMatch(source, /data-copy-handoff/);
});

test("execution result JSON remains copyable without a copy-paste handoff", () => {
  assert.match(source, /data-copy-result/);
  assert.match(source, /navigator\.clipboard\.writeText\(value\)/);
  assert.doesNotMatch(source, /data-copy-handoff/);
});


test("connection bootstrap is a handshake and never requests game inspection", () => {
  const start = source.indexOf("function buildConnectionBootstrap()");
  const end = source.indexOf("\n\n  // Send bridge instructions", start);
  const bootstrap = source.slice(start, end);
  assert.match(bootstrap, /action:"done"/);
  assert.match(bootstrap, /Do not call get_tree or any other tool now/);
  assert.doesNotMatch(bootstrap, /compactToolDirectory/);
  assert.doesNotMatch(bootstrap, /action:"connect"/);
});

test("Android response scanning is bounded and mutation-driven", () => {
  const start = source.indexOf("function getAssistantNodes()");
  const end = source.indexOf("\n  function captureAssistantBaseline()", start);
  const scanner = source.slice(start, end);
  assert.match(scanner, /protocolNodes.length - 140/);
  assert.match(scanner, /nodes.length - 40/);
  assert.match(scanner, /textContent/);
  assert.equal(scanner.includes(".innerText"), false);
  const observerStart = source.indexOf("function startResponseObserver()");
  const observerEnd = source.indexOf("\n  function inspectLatestAssistant()", observerStart);
  const observer = source.slice(observerStart, observerEnd);
  assert.match(observer, /MutationObserver/);
  assert.doesNotMatch(observer, /setInterval/);
});

test("MCP connection reuses initialized session and has a request timeout", () => {
  const background = fs.readFileSync("browser-extension/background.js", "utf8");
  assert.match(background, /setTimeout\(\(\) => controller\.abort\(\), 25000\)/);
  assert.match(background, /attachConversation\(conversationId, preinitialized = null\)/);
  assert.match(background, /preinitialized \|\| await initializeMcp/);
  assert.match(background, /attachConversation\(message\.conversationId,connection\)/);
});
