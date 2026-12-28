// Probe (autobyteus-687): after a refusal of its key, does the real Claude Agent SDK make another model call?
// A local fake provider answers the first call with a tool call and refuses every later one, as the provider relay
// does when RunKeys gives no key. Fake key, private HOME, no provider is reached, nothing is billed.
import http from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const [, , sdkPath, status, body] = process.argv;
const { query } = await import(sdkPath);
const calls = [];
const sse = (res, events) => {
  res.writeHead(200, { "content-type": "text/event-stream" });
  for (const e of events) res.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
  res.end();
};
const server = http.createServer((req, res) => {
  let raw = ""; req.on("data", (c) => (raw += c)); req.on("end", () => {
    if (!req.url.startsWith("/v1/messages")) { res.writeHead(404).end("{}"); return; }
    if (req.url.includes("count_tokens")) { res.writeHead(200, { "content-type": "application/json" }).end('{"input_tokens":1}'); return; }
    calls.push({ at: Date.now(), tools: (JSON.parse(raw).tools ?? []).length });
    if (calls.length > 1) { res.writeHead(Number(status), { "content-type": "application/json" }).end(body); return; }
    sse(res, [
      { type: "message_start", message: { id: "msg_1", type: "message", role: "assistant", model: "claude-sonnet-5-5", content: [], stop_reason: null, usage: { input_tokens: 10, output_tokens: 1 } } },
      { type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "toolu_1", name: "Bash", input: {} } },
      { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: '{"command":"echo one"}' } },
      { type: "content_block_stop", index: 0 },
      { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 5 } },
      { type: "message_stop" }]);
  });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const home = mkdtempSync(path.join(tmpdir(), "claude-refused-probe-"));
const started = Date.now();
let result = null;
const timer = setTimeout(() => { console.log(JSON.stringify({ status, timedOut: true, modelCalls: calls.length })); process.exit(0); }, 60000);
try {
  for await (const m of query({ prompt: "Run echo one, then echo two.", options: { cwd: home, model: "claude-sonnet-5-5", settingSources: [], permissionMode: "bypassPermissions", allowDangerouslySkipPermissions: true,
    env: { PATH: process.env.PATH, HOME: home, CLAUDE_CONFIG_DIR: path.join(home, ".claude"), ANTHROPIC_API_KEY: "sk-ant-fake", ANTHROPIC_BASE_URL: `http://127.0.0.1:${server.address().port}`, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" } } })) {
    if (m.type === "result") result = { subtype: m.subtype, is_error: m.is_error, text: String(m.result ?? "").slice(0, 160) };
  }
} catch (e) { result = { ...result, threw: String(e.message).slice(0, 120) }; }
clearTimeout(timer);
console.log(JSON.stringify({ status, modelCalls: calls.length, afterFirst: calls.length - 1, ms: Date.now() - started, result }));
process.exit(0);
