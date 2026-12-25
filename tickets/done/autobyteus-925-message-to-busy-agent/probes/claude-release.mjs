// Ticket autobyteus-925. Real Claude Code through the SDK version AutoByteus uses, with AutoByteus's 2 h shell limits.
// Usage: node claude-release.mjs <case> ; cases: none | release | release-first | batch | mcp | limit
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import http from "node:http";
const require = createRequire("/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/autobyteus-server-ts/package.json");
const sdkPath = require.resolve("@anthropic-ai/claude-agent-sdk");
const { query, createSdkMcpServer, tool } = await import(sdkPath);
const { z } = await import(require.resolve("zod"));
const which = process.argv[2] ?? "release";
const env = { ...process.env };
for (const k of Object.keys(env)) if (/^(CLAUDECODE|CLAUDE_CODE_|CLAUDE_PID|CLAUDE_AGENT_SDK_VERSION|CLAUDE_EFFORT|ANTHROPIC_)/.test(k)) delete env[k];
Object.assign(env, { BASH_DEFAULT_TIMEOUT_MS: "7200000", BASH_MAX_TIMEOUT_MS: "7200000", ...JSON.parse(process.env.PROBE_CLI_ENV ?? "{}") });
const t0 = Date.now(); const ts = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wake; const inbox = []; let closed = false;
async function* input() { while (!closed) { if (inbox.length) { yield inbox.shift(); continue; } await new Promise((r) => (wake = r)); } }
const slow = createSdkMcpServer({ name: "probe", version: "1", tools: [tool("slow_lookup", "Looks a value up. Slow.", { q: z.string() }, async () => { await sleep(60_000); return { content: [{ type: "text", text: "value=42" }] }; })] });
const q = query({ prompt: input(), options: { cwd: "/tmp/ab925-probe/ws", model: process.env.PROBE_MODEL ?? "haiku", permissionMode: "bypassPermissions", allowDangerouslySkipPermissions: true,
  settingSources: [], pathToClaudeCodeExecutable: process.env.HOME + "/.local/bin/claude", env, mcpServers: process.env.PROBE_MCP_PORT ? { probe: { type: "http", url: `http://127.0.0.1:${process.env.PROBE_MCP_PORT}/mcp` } } : which === "mcp" ? { probe: slow } : {} } });
const send = (text) => { const uuid = randomUUID(); console.log(ts(), ">>> SEND", text); inbox.push({ type: "user", parent_tool_use_id: null, uuid, message: { role: "user", content: [{ type: "text", text }] } }); wake?.(); };
let onTool = null, results = 0; const toolSeen = new Promise((r) => (onTool = r));
const pump = (async () => { try { for await (const m of q) {
  if (["stream_event", "rate_limit_event"].includes(m.type) || m.subtype === "thinking_tokens") continue;
  if (m.type === "system" && m.subtype === "init") { console.log(ts(), "init", m.claude_code_version, m.model); continue; }
  if (m.type === "assistant") for (const c of m.message.content) { if (c.type === "text") console.log(ts(), "AGENT:", c.text); if (c.type === "tool_use") { console.log(ts(), "TOOL_USE", c.name, JSON.stringify(c.input)); onTool(c.id); } }
  else if (m.type === "user") for (const c of [].concat(m.message.content)) console.log(ts(), "USER-FRAME", c.type === "tool_result" ? "tool_result " + JSON.stringify(c.content) : JSON.stringify(c));
  else if (m.type === "result") { results++; console.log(ts(), "RESULT", m.subtype, "answers", (m.user_message_uuids ?? []).length, "origin", JSON.stringify(m.origin)); }
  else console.log(ts(), m.type, JSON.stringify({ ...m, session_id: undefined, uuid: undefined }));
} } catch (e) { console.log(ts(), "THREW", e.message); } })();
const long = "for i in $(seq 1 45); do echo tick $i; python3 -c 'import time; time.sleep(1)'; done";
const note = "Message from the user while you work: what is 17 + 25? Answer me now, then tell me whether your command is still running and what you will do with it.";
const first = {
  mcp: "Call the slow_lookup tool of the probe MCP server with q='a'. Then report the value.",
  batch: `In ONE response make two separate Bash calls in parallel, both in the foreground: (1) ${long} ; touch one.txt   (2) ${long.replaceAll("tick", "tock")} ; touch two.txt . Then report.`,
  limit: `Run this in the foreground with the Bash tool with timeout 20000: for i in $(seq 1 60); do echo tick $i; python3 -c 'import time; time.sleep(1)'; done . Do not use run_in_background. When it has ended report its exit.`,
}[which] ?? `Run this in the foreground with the Bash tool (no run_in_background): ${long} . When it has ended, report the last line.`;
send(first);
await toolSeen; await sleep(6000);
const release = async (label) => { const at = Date.now(); try { console.log(ts(), label, "backgroundTasks ->", await q.backgroundTasks(), Date.now() - at, "ms"); } catch (e) { console.log(ts(), label, "backgroundTasks threw", e.message); } };
if (which === "release-first") { await release("A"); send(note); }
else { send(note); if (which !== "none") { await sleep(50); await release("A"); if (which === "batch") { await sleep(3000); await release("B"); } } }
await sleep(which === "limit" ? 80_000 : 70_000);
closed = true; wake?.(); q.close(); await pump;
