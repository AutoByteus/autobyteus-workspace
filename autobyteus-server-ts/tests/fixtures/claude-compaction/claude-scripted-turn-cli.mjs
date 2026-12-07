#!/usr/bin/env node
// Scripted stand-in for the Claude CLI (autobyteus-60): the Claude Agent SDK starts it as `claude`, and each user
// message says what the turn does. No model, no account, no network. The compaction frames have the shapes recorded in
// `claude-compaction-frames.ts` (SDK 0.3.280, CLI 2.1.283); every operation gets its own uuids.
//
// A node uses it through CLAUDE_CODE_EXECUTABLE_PATH. The message text ends with `SCRIPT_FILE:<path>`, a JSON file:
//   { "gates": "<dir>", "steps": [ <step>, ... ] }
// Steps:
//   {"text": "..."}              one assistant text block
//   {"tool": "<command>"}        a Bash tool call and its result
//   {"compacting": true}         `system/status` compacting
//   {"compacted": true}          `system/status` compact_result success, then `system/compact_boundary`
//   {"compactionFailed": true}   `system/status` compact_result failed
//   {"gate": "<name>"}           writes <dir>/<name>.reached, then waits until <dir>/<name> exists
//   {"burst": [<step>, ...]}     the frames of these steps written to stdout in one write
// The turn ends with a successful `result` that answers the message.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";

const MODEL = "claude-fake-sonnet";
const args = process.argv.slice(2);
/** The SDK writes `--name=value` for some options and `--name value` for others. */
const argumentOf = (name) => args.find((value) => value.startsWith(`${name}=`))?.slice(name.length + 1)
  ?? (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const sessionId = argumentOf("--session-id") ?? argumentOf("--resume") ?? randomUUID();

const line = (value) => `${JSON.stringify(value)}\n`;
const emit = (frames) => process.stdout.write(frames.map(line).join(""));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = (value) => ({ ...value, session_id: sessionId, uuid: randomUUID() });
const system = (subtype, value) => frame({ type: "system", subtype, ...value });
const assistant = (content) => frame({ type: "assistant", parent_tool_use_id: null,
  message: { id: `msg_${randomUUID()}`, type: "message", role: "assistant", model: MODEL, content, stop_reason: null,
    usage: { input_tokens: 1, output_tokens: 1 } } });

const framesOf = (step) => {
  if (typeof step.text === "string") return [assistant([{ type: "text", text: step.text }])];
  if (typeof step.tool === "string") {
    const id = `toolu_${randomUUID().replaceAll("-", "")}`;
    return [
      assistant([{ type: "tool_use", id, name: "Bash", input: { command: step.tool } }]),
      frame({ type: "user", parent_tool_use_id: null,
        message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: `ran: ${step.tool}` }] } }),
    ];
  }
  if (step.compacting) return [system("status", { status: "compacting" })];
  if (step.compacted) {
    const parent = randomUUID();
    return [
      system("status", { status: null, compact_result: "success" }),
      system("compact_boundary", { logical_parent_uuid: parent, compact_metadata: { trigger: "auto", pre_tokens: 128715,
        post_tokens: 1546, cumulative_dropped_tokens: 127169, duration_ms: 16593 } }),
    ];
  }
  if (step.compactionFailed) return [system("status", { status: null, compact_result: "failed", compact_error: "too_few_groups" })];
  throw new Error(`claude-scripted-turn-cli: unknown step ${JSON.stringify(step)}`);
};

const passGate = async (gates, name) => {
  fs.writeFileSync(path.join(gates, `${name}.reached`), String(Date.now()));
  while (!fs.existsSync(path.join(gates, name))) await sleep(25);
};

const runTurn = async (script, inputUuid) => {
  emit([system("init", { cwd: process.cwd(), tools: ["Bash"], mcp_servers: [], model: MODEL, permissionMode: "default",
    apiKeySource: "none", claude_code_version: "2.1.283" })]);
  let lastText = "";
  for (const step of script.steps) {
    if (typeof step.gate === "string") { await passGate(script.gates, step.gate); continue; }
    const steps = step.burst ?? [step];
    for (const each of steps) if (typeof each.text === "string") lastText = each.text;
    emit(steps.flatMap(framesOf));
    // A real turn spends at least a model or tool round trip between two outputs.
    await sleep(40);
  }
  emit([frame({ type: "result", subtype: "success", is_error: false, duration_ms: 1, duration_api_ms: 1, num_turns: 1,
    result: lastText, stop_reason: "end_turn", terminal_reason: "completed", api_error_status: null, total_cost_usd: 0,
    usage: { input_tokens: 1, output_tokens: 1 }, modelUsage: {}, permission_denials: [],
    user_message_uuids: inputUuid ? [inputUuid] : [] })]);
};

const textOf = (content) => (typeof content === "string" ? content
  : (content ?? []).map((block) => (block.type === "text" ? block.text : "")).join(""));

const serve = () => {
  let turns = Promise.resolve();
  readline.createInterface({ input: process.stdin }).on("line", (raw) => {
    if (!raw.trim()) return;
    const message = JSON.parse(raw);
    if (message.type === "control_request") {
      emit([{ type: "control_response", response: { subtype: "success", request_id: message.request_id,
        response: { commands: [], models: [{ value: MODEL, displayName: "Claude Fake Sonnet", description: "Scripted test model." }],
          account: {}, output_style: "default", available_output_styles: [] } } }]);
      return;
    }
    if (message.type !== "user") return;
    const text = textOf(message.message?.content);
    const file = text.match(/SCRIPT_FILE:(\S+)/)?.[1];
    const script = file ? JSON.parse(fs.readFileSync(file, "utf8")) : { steps: [{ text: "No script." }] };
    turns = turns.then(() => runTurn(script, message.uuid)).catch((error) => {
      process.stderr.write(`${error.stack ?? error}\n`);
      process.exit(70);
    });
  }).on("close", () => process.exit(0));
};

if (args.join(" ") === "--version") process.stdout.write("2.1.283 (Claude Code)\n");
else if (args.join(" ") === "auth status --json") process.stdout.write(`${JSON.stringify({ loggedIn: true, authMethod: "claude.ai", apiProvider: "firstParty" })}\n`);
else if (args.includes("--input-format") && args.includes("stream-json")) serve();
else { process.stderr.write(`claude-scripted-turn-cli: unsupported ${args.join(" ")}\n`); process.exitCode = 9; }
