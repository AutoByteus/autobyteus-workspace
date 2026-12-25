// Ticket autobyteus-925. Release + SDK hooks: (a) context on the released command's result, (b) no second command of the same batch while the message waits.
// Usage: node claude-hooks.mjs <single|batch>   (PROBE_REPLACE=string|object: replace the tool's result text instead of adding a note; PROBE_BY_ID=1: move only the foreground shell commands seen in task_started, each by its tool call id)
import { createRequire } from "node:module"; import { randomUUID } from "node:crypto";
const require = createRequire("/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/autobyteus-server-ts/package.json");
const { query } = await import(require.resolve("@anthropic-ai/claude-agent-sdk")); const which = process.argv[2];
const env = { ...process.env }; for (const k of Object.keys(env)) if (/^(CLAUDECODE|CLAUDE_CODE_|CLAUDE_PID|CLAUDE_AGENT_SDK_VERSION|CLAUDE_EFFORT|ANTHROPIC_)/.test(k)) delete env[k];
Object.assign(env, { BASH_DEFAULT_TIMEOUT_MS: "7200000", BASH_MAX_TIMEOUT_MS: "7200000" });
const t0 = Date.now(); const ts = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6); const log = (...a) => console.log(ts(), ...a); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wake; const inbox = []; let closed = false; async function* input() { while (!closed) { if (inbox.length) { yield inbox.shift(); continue; } await new Promise((r) => (wake = r)); } }
let waiting = null; const released = []; const foreground = new Map(); const startedAt = new Map();
const hooks = {
  PreToolUse: [{ matcher: "Bash", hooks: [async (i) => { log("HOOK pre", i.tool_use_id, JSON.stringify(i.tool_input).slice(0, 80)); startedAt.set(i.tool_use_id, new Date());
    if (waiting && released.length) return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: "Not started: a new message has arrived for you, and your previous command is still running. Read the message first, then start this command again if you still need it." } }; return {}; }] }],
  PostToolUse: [{ matcher: "Bash", hooks: [async (i) => { log("HOOK post", i.tool_use_id, JSON.stringify(i.tool_response).slice(0, 400));
    log("  duration_ms", i.duration_ms); const taskId = i.tool_response?.backgroundTaskId; if (!waiting || !taskId || i.tool_input.run_in_background) return {}; released.push(taskId);
    if (process.env.PROBE_REPLACE) return { hookSpecificOutput: { hookEventName: "PostToolUse", updatedToolOutput: process.env.PROBE_REPLACE === "string" ? "REPLACED: still running, task " + taskId : { ...i.tool_response, stdout: "REPLACED: still running, task " + taskId, backgroundTaskId: undefined, backgroundOutputPath: undefined, backgroundedByUser: undefined } } };
    return { hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: `This command is still running (task ${taskId}, started ${startedAt.get(i.tool_use_id)?.toLocaleTimeString("en-GB")}). A new message arrived for you, so you no longer wait for the command. Read the message, then decide: let the command finish (you are told when it ends), or stop it with TaskStop and run it again. Do not start another command on the same files while it runs.` } }; }] }],
};
const q = query({ prompt: input(), options: { cwd: "/tmp/ab925-probe/ws", model: process.env.PROBE_MODEL ?? "haiku", permissionMode: "bypassPermissions", allowDangerouslySkipPermissions: true, settingSources: [], pathToClaudeCodeExecutable: process.env.HOME + "/.local/bin/claude", env, hooks, disallowedTools: ["Agent", "Task"] } });
const send = (text) => { const uuid = randomUUID(); log(">>> SEND", text); inbox.push({ type: "user", parent_tool_use_id: null, uuid, message: { role: "user", content: [{ type: "text", text }] } }); wake?.(); return uuid; };
let onTool; const toolSeen = new Promise((r) => (onTool = r));
const pump = (async () => { try { for await (const m of q) { if (m.type === "stream_event" || m.type === "rate_limit_event" || /thinking|status/.test(m.subtype ?? "")) continue;
  if (m.type === "command_lifecycle") { log("lifecycle", m.command_uuid.slice(0, 8), m.state); if (waiting === m.command_uuid && m.state === "started") { waiting = null; released.length = 0; } continue; }
  if (m.type === "assistant") for (const c of m.message.content) { if (c.type === "text") log("AGENT:", c.text); if (c.type === "tool_use") { log("TOOL_USE", c.name, JSON.stringify(c.input).slice(0, 200)); if (c.name === "Bash") onTool(); } }
  else if (m.type === "user") for (const c of [].concat(m.message.content)) log("USER-FRAME", JSON.stringify(c.content ?? c).slice(0, 700)); else if (m.type === "result") log("RESULT", m.subtype); else if (m.type === "system") { if (m.subtype === "task_started" && !m.is_backgrounded && m.task_type === "local_bash") foreground.set(m.task_id, m.tool_use_id); if (m.patch?.is_backgrounded || m.patch?.status || m.subtype === "task_notification") foreground.delete(m.task_id); log(m.subtype, JSON.stringify({ t: m.task_id, u: m.tool_use_id, b: m.is_backgrounded, p: m.patch, s: m.status })); } } } catch (e) { log("THREW", e.message); } })();
const loop = (w) => `for i in $(seq 1 45); do echo ${w} $i; python3 -c 'import time; time.sleep(1)'; done`;
send(which === "batch" ? `In ONE response make two separate Bash calls in parallel, both in the foreground: (1) ${loop("tick")}   (2) ${loop("tock")} . Then report.` : `Run this in the foreground with the Bash tool (no run_in_background): ${loop("tick")} . When it has ended, report the last line.`);
await toolSeen; await sleep(4000); waiting = send(process.env.PROBE_NOTE ?? "The input data changed: the loop must count to 5 only, not to 45. What is 17 + 25, by the way?");
await sleep(3000); while (waiting) { if (process.env.PROBE_BY_ID) for (const id of [...foreground.values()]) log("release by id", id, "->", await q.backgroundTasks(id)); else log("release ->", await q.backgroundTasks()); await sleep(1000); }
await sleep(40000); closed = true; wake?.(); q.close(); await pump;
