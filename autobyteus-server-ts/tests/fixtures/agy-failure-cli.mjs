#!/usr/bin/env node
import { createHash, randomUUID } from "node:crypto";
import { appendFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";

const arg = process.argv[2];
const argValue = (name) => process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null;
if (arg === "--version") {
  // auto_compaction models the AGY version proven to stream compactions as checkpoint steps;
  // AGY_FAKE_VERSION overrides the reported version (e.g. an older CLI for the detection gate).
  process.stdout.write(process.env.AGY_FAKE_VERSION ? `${process.env.AGY_FAKE_VERSION}\n`
    : process.env.AGY_FAKE_CASE === "auto_compaction" ? "1.2.16\n" : "agy version 1.2.11\n");
} else if (arg === "--help") {
  process.stdout.write("--agent --new-project --add-dir --conversation --input-format --output-format --dangerously-skip-permissions\n");
} else if (process.argv.includes("-p") && process.argv.includes("/usage")) {
  // `agy -p /usage --output-format json`: AGY_FAKE_USAGE_FILE (read on every call) holds the answer, so a test can
  // script a used-up limit group (autobyteus-32 U4b); without it the command fails, as an unreadable usage does.
  if (process.env.AGY_FAKE_USAGE_FILE && existsSync(process.env.AGY_FAKE_USAGE_FILE)) process.stdout.write(readFileSync(process.env.AGY_FAKE_USAGE_FILE, "utf8"));
  else { process.stderr.write("Error: usage unavailable\n"); process.exitCode = 1; }
} else if (arg === "login") {
  // `agy login --status`, which names the signed-in account: a query, not a run. This CLI knows no account.
  process.stderr.write("Error: no account information\n"); process.exitCode = 1;
} else if (arg === "models") {
  // AGY_FAKE_EXTRA_MODELS (comma-separated ids) lists more models while it is set, so a test can retire a model
  // after a run was configured with it (as a provider retiring a model does).
  const extra = (process.env.AGY_FAKE_EXTRA_MODELS ?? "").split(",").filter(Boolean).map((id) => `${id}\tRetiring test model\n`);
  process.stdout.write(["gemini-3.8-flash-low\tGemini test\n", ...extra].join(""));
} else {
  // Optional launch log so a test can assert the exact argv the server used (one JSON line per launch).
  if (process.env.AGY_FAKE_ARGV_LOG) {
    appendFileSync(process.env.AGY_FAKE_ARGV_LOG, JSON.stringify({ argv: process.argv.slice(2), cwd: process.cwd() }) + "\n");
  }
  const runtimeError = process.env.AGY_FAKE_CASE === "runtime_error";
  const linkedSkills = process.env.AGY_FAKE_CASE === "linked_skills";
  // Native image DONE uses a UUID conversation; the test owns that conversation's (temporary) AGY brain files.
  const imageDone = process.env.AGY_FAKE_CASE === "image_done";
  const nativeArguments = process.env.AGY_FAKE_CASE === "native_arguments";
  const nativeToolResults = process.env.AGY_FAKE_CASE === "native_tool_results";
  const autoCompaction = process.env.AGY_FAKE_CASE === "auto_compaction";
  const interruptResend = process.env.AGY_FAKE_CASE === "interrupt_resend";
  const contextFiles = process.env.AGY_FAKE_CASE === "context_files";
  const usageReport = process.env.AGY_FAKE_CASE === "usage_report";
  // AGY_FAKE_LOST_CONVERSATIONS_FILE (autobyteus-599): one conversation ID per line that this "AGY" no longer has. Resuming
  // one answers as AGY 1.5.14 does (PRB-004): the warning on stderr, then a NEW conversation and exit 0 at the end. A line
  // `silent:<id>` opens a new conversation WITHOUT the warning (a conflict that is not a lost session, AC-003); `gone:<id>` is
  // agy 1.5.22's answer (below).
  const requested = argValue("--conversation");
  const lostFile = process.env.AGY_FAKE_LOST_CONVERSATIONS_FILE;
  const lostLines = lostFile && existsSync(lostFile) ? readFileSync(lostFile, "utf8").split("\n").filter(Boolean) : [];
  const lostConversation = Boolean(requested) && lostLines.includes(requested);
  const replaced = lostConversation || (Boolean(requested) && lostLines.includes(`silent:${requested}`));
  if (lostConversation) process.stderr.write(`warning: conversation "${requested}" not found\n`);
  // A line `gone:<id>` answers as agy 1.5.22 does (autobyteus-718; evidence/IMP-agy-unknown-conversation-probe-706.txt of 718):
  // the error on stderr, a `result` ERROR naming the conversation on stdout BEFORE any `init`, then exit 1.
  if (Boolean(requested) && lostLines.includes(`gone:${requested}`)) {
    const error = `conversation "${requested}" not found`;
    process.stderr.write(`error: ${error}\n`);
    process.stdout.write(JSON.stringify({ event: "result", result: { conversation_id: requested, status: "ERROR", response: "", error,
      duration_seconds: 0.0000785, num_turns: 0, usage: { input_tokens: 0, output_tokens: 0, thinking_tokens: 0, cache_read_tokens: 0,
        total_tokens: 0 }, finished_reason: "error" } }) + "\n", () => process.exit(1));
    await new Promise(() => {}); // nothing else runs: the process exits once the line is written
  }
  // These independent fixtures all model exact conversation binding on resume.
  const conversation_id = runtimeError || linkedSkills || nativeArguments || nativeToolResults || autoCompaction || interruptResend || contextFiles
    || usageReport
    ? (replaced ? randomUUID() : requested || randomUUID())
    : imageDone ? process.env.AGY_FAKE_CONVERSATION_ID || randomUUID() : "controlled-failure-conversation";
  // AGY_FAKE_PROCESS_LOG: this process's lifecycle on its own clock, one JSON line per event in time order:
  // `launch` (with the cwd, which names the run), `turn_end` (logged before the turn's final `result` line is
  // written), `background_exit` (logged before a background step's exit message is written), `sigterm` and `exit`.
  // A test can then prove that a replacement started only after the previous process exited, or measure a window
  // that no server observation can shorten (the idle-shutdown grace starts only after the logged turn end).
  const processLogFile = process.env.AGY_FAKE_PROCESS_LOG;
  const processLog = (event, details = {}) => processLogFile && appendFileSync(processLogFile,
    JSON.stringify({ event, pid: process.pid, conversation_id, at: Date.now(), ...details }) + "\n");
  if (processLogFile) {
    processLog("launch", { cwd: process.cwd() });
    process.on("exit", () => processLog("exit"));
  }
  // AGY_FAKE_SIGNED_OUT_FILE (autobyteus-925): while that file exists a run does not start, answered as agy 1.5.23 does
  // signed out (SD-B5): a `result` ERROR before any `init`, then exit 1.
  if (process.env.AGY_FAKE_SIGNED_OUT_FILE && existsSync(process.env.AGY_FAKE_SIGNED_OUT_FILE)) {
    process.stdout.write(JSON.stringify({ event: "result", result: { conversation_id: requested ?? "", status: "ERROR",
      error: "authentication failed or timed out", response: "" } }) + "\n", () => process.exit(1));
    await new Promise(() => {}); // nothing else runs: the process exits once the line is written
  }
  if (interruptResend || process.env.AGY_FAKE_SIGTERM_EXIT_DELAY_MS) {
    // On SIGTERM the process keeps running for AGY_FAKE_SIGTERM_EXIT_DELAY_MS (below the server's SIGKILL
    // escalation), as a real AGY finishing its shutdown does, which makes the "previous runtime still stopping"
    // window deterministic.
    process.on("SIGTERM", () => {
      processLog("sigterm");
      setTimeout(() => process.exit(0), Number(process.env.AGY_FAKE_SIGTERM_EXIT_DELAY_MS ?? 0));
    });
  } else if (processLogFile) {
    // Logs the SIGTERM, then ends by the signal at once, as Node's default does without a handler.
    const onSigterm = () => {
      processLog("sigterm");
      process.off("SIGTERM", onSigterm);
      process.kill(process.pid, "SIGTERM");
    };
    process.on("SIGTERM", onSigterm);
  }
  const emit = (value) => {
    if (value.event === "result") processLog("turn_end", { status: value.result?.status ?? null });
    process.stdout.write(JSON.stringify(value) + "\n");
  };
  // As the real CLI does: headless AGY reports `always-proceed` only with skip-permissions, else `request-review`.
  const permission_mode = process.argv.includes("--dangerously-skip-permissions") ? "always-proceed" : "request-review";
  // `init.tools` is the CLI's tool registry. Default: the eight names of the capsule allowlist (as agy 1.5.15 lists them), so the server's
  // AGY_CAPSULE_TOOL_NOT_IN_REGISTRY warning stays quiet. AGY_FAKE_INIT_TOOLS: a JSON array to emit instead, or `ABSENT` for no field (autobyteus-588).
  const registry = process.env.AGY_FAKE_INIT_TOOLS ?? JSON.stringify(["view_file", "write_to_file", "replace_file_content", "grep_search",
    "list_dir", "find_by_name", "run_command", "generate_image"]);
  emit({ event: "init", conversation_id, init: { agent: argValue("--agent"),
    model: argValue("--model"), cwd: process.cwd(), permission_mode, ...(registry === "ABSENT" ? {} : { tools: JSON.parse(registry) }) } });
  // AGY never reports DONE for a daemon step; later steps and result still arrive (AGY 1.2.12, probe P1).
  let turns = 0;
  const daemonStep = (step_index) => emit({ event: "step_update", step_update: { conversation_id, step_index,
    step_type: "tool", state: "ACTIVE", tool_name: "run_command",
    tool_info: { parameters: { CommandLine: "python3 -m http.server 5199", IsDaemon: true } } } });
  // AGY_FAKE_REPLY_USAGE (a JSON AGY `usage` object, e.g. {"input_tokens":100,"output_tokens":7,"thinking_tokens":0,
  // "cache_read_tokens":0,"total_tokens":107}) puts that usage on every reply step, so each turn records token usage
  // as a real AGY model call does (autobyteus-469 AC-006: a run's token total over its delegated runs).
  const replyUsage = process.env.AGY_FAKE_REPLY_USAGE ? { usage: JSON.parse(process.env.AGY_FAKE_REPLY_USAGE) } : {};
  const reply = (step_index, text_delta) => emit({ event: "step_update", step_update: { conversation_id, step_index,
    step_type: "agent_response", state: "DONE", text_delta, ...replyUsage } });
  // linked_skills: reads the capsule's skills from this process's cwd (as AGY does) or calls the
  // AutoByteus agent-tools MCP server named in the capsule's mcp_config.json (as an AGY agent does).
  const readCapsuleSkills = () => {
    const root = path.join(process.cwd(), ".agents", "skills");
    let names = [];
    try { names = readdirSync(root).sort(); } catch { /* No skills folder: report none. */ }
    return names.map((name) => {
      const entry = path.join(root, name);
      const symlink = lstatSync(entry).isSymbolicLink();
      const read = (file) => {
        try { return readFileSync(path.join(entry, file), "utf8").trim(); } catch (error) { return `UNREADABLE:${error.code}`; }
      };
      return { name, symlink, target: symlink ? readlinkSync(entry) : null, skillMd: read("SKILL.md"), marker: read("marker.md") };
    });
  };
  // linked_skills: opens every path listed under "Reference files:" in the message (as a worker agent
  // reads its Task's files) and reports each one's size and sha256, or the error code.
  const readReferenceFiles = (content) => {
    const block = content.slice(content.indexOf("Reference files:"));
    return [...block.matchAll(/^- (\/.*)$/gm)].map(([, file]) => {
      try { const bytes = readFileSync(file); return { path: file, size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") }; }
      catch (error) { return { path: file, error: error.code }; }
    });
  };
  // linked_skills: `READ_AGENT_PROMPT` reports the agent prompt the server materialized for this run
  // (`.agents/agents/<--agent>/agent.md` in the capsule, the file AGY loads), so a test can prove which
  // definition instructions a run or a delegated copy actually received.
  const readAgentPrompt = () => {
    try { return readFileSync(path.join(process.cwd(), ".agents", "agents", argValue("--agent") ?? "", "agent.md"), "utf8"); }
    catch (error) { return `UNREADABLE:${error.code}`; }
  };
  const callAgentTool = async (name, args) => {
    const config = JSON.parse(readFileSync(path.join(process.cwd(), ".agents", "mcp_config.json"), "utf8"));
    const server = config.mcpServers?.autobyteus_agent_tools;
    if (!server) throw new Error("autobyteus_agent_tools is not configured for this run");
    const { Client, StreamableHTTPClientTransport } = await import("@modelcontextprotocol/client");
    const client = new Client({ name: "agy-fake-cli", version: "1.0.0" });
    // AGY_FAKE_TOOL_TIMEOUT_MS raises the MCP client's 60 s request timeout for tests that hold a tool call open on purpose.
    const timeout = Number(process.env.AGY_FAKE_TOOL_TIMEOUT_MS) || undefined;
    // Node's fetch also gives up after 300 s without response headers, and the server sends none until a tool returns:
    // with a raised timeout that fetch limit is off, so the request timeout above is the only one.
    const undici = timeout ? await import("undici") : null;
    const dispatcher = undici && new undici.Agent({ headersTimeout: 0, bodyTimeout: 0 });
    await client.connect(new StreamableHTTPClientTransport(new URL(server.serverUrl), {
      requestInit: { headers: server.headers ?? {} },
      ...(dispatcher ? { fetch: (url, init) => undici.fetch(url, { ...init, dispatcher }) } : {}),
    }));
    // AGY_FAKE_TOOL_LOG: one JSON line per tool call with its result or the error the MCP client raised, so a test can
    // read the exact outcome the agent saw (a protocol error ends the scripted turn with no `CALLED:` reply).
    const log = (entry) => { if (process.env.AGY_FAKE_TOOL_LOG) appendFileSync(process.env.AGY_FAKE_TOOL_LOG, JSON.stringify({ name, arguments: args, ...entry }) + "\n"); };
    try {
      // @modelcontextprotocol/client 2.x: callTool(params, options) (1.x took a result schema second).
      const result = await client.callTool({ name, arguments: args }, timeout ? { timeout } : undefined);
      log({ result });
      return result;
    } catch (error) {
      log({ error: { message: String(error?.message ?? error), code: error?.code ?? null, cause: error?.cause?.code ?? null } });
      throw error;
    } finally { await client.close(); await dispatcher?.destroy(); }
  };
  // linked_skills: `LIST_TOOLS` replies `TOOLS:[{name, description, inputSchema}, …]`, the agent tools this run's
  // Agent Tools MCP session exposes, so a test can prove which tools (and which texts) an agent actually has.
  const listAgentTools = async () => {
    const config = JSON.parse(readFileSync(path.join(process.cwd(), ".agents", "mcp_config.json"), "utf8"));
    const server = config.mcpServers?.autobyteus_agent_tools;
    if (!server) return [];
    const { Client, StreamableHTTPClientTransport } = await import("@modelcontextprotocol/client");
    const client = new Client({ name: "agy-fake-cli", version: "1.0.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL(server.serverUrl),
      { requestInit: { headers: server.headers ?? {} } }));
    try { return (await client.listTools()).tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })); }
    finally { await client.close(); }
  };
  // linked_skills: `BACKGROUND_STEP:{"seconds":N,"exitCode":C,"label"?:L}` leaves one daemon run_command step open at turn end
  // (a background task), then after N seconds writes the exit message AGY writes when such a command exits
  // (`<HOME>/.gemini/antigravity-cli/brain/<conversation>/.system_generated/messages/<uuid>.json`). The exit is
  // never written if this process stops first, as a real daemon dies with AGY. `label` is appended to the command line
  // (a long command, as a real one can be).
  const backgroundStepTurn = (spec) => {
    const step_index = turns * 10 + 1;
    const CommandLine = `sleep ${spec.seconds} # background step ${step_index}${spec.label ? ` ${spec.label}` : ""}`;
    emit({ event: "step_update", step_update: { conversation_id, step_index, step_type: "tool", state: "ACTIVE",
      tool_name: "run_command", tool_info: { parameters: { CommandLine, IsDaemon: true } } } });
    setTimeout(() => {
      processLog("background_exit", { step_index });
      const dir = path.join(process.env.HOME ?? "", ".gemini", "antigravity-cli", "brain", conversation_id, ".system_generated", "messages");
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, `${randomUUID()}.json`), JSON.stringify({ sourceMetadata: { tool: { stepIndex: step_index } },
        content: `Background command '${CommandLine}' finished with result: Command exited with code ${spec.exitCode ?? 0}\nLog: (fixture)` }));
    }, Number(spec.seconds) * 1_000);
    reply(turns * 10 + 2, "STARTED");
    emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "STARTED" } });
  };
  // linked_skills + AGY_FAKE_ROUTER_PLAN (autobyteus-32): this run acts as the node's Model Router agent. A message with
  // "Runtime request <id>." is answered by the plan file (read per request):
  //   { "mode": "valid" | "invalid_then_valid" | "silent", "delayMs": n, "runtime": "...", "model": "...",
  //     "invalidModel": "...", "reason": "...", "readRuntimes": true }
  // "silent" ends the turn without answering. Each request is logged to AGY_FAKE_ROUTER_LOG
  // (`{requestId, addresses, receivedAt, answeredAt, results}`) so a test can see the order and timing of requests.
  const routerTurn = async (requestId, content) => {
    const plan = JSON.parse(readFileSync(process.env.AGY_FAKE_ROUTER_PLAN, "utf8"));
    const addresses = [...content.matchAll(/^- (\/\S+) — /gm)].map(([, address]) => address);
    const receivedAt = Date.now();
    // `crash`: the router's CLI process dies mid-turn (C-05), after logging that it got the request.
    if (plan.mode === "crash") {
      if (process.env.AGY_FAKE_ROUTER_LOG) appendFileSync(process.env.AGY_FAKE_ROUTER_LOG, JSON.stringify({ requestId, addresses, receivedAt, crashed: true }) + "\n");
      process.exit(7);
    }
    // `throw`: the turn fails with an error the CLI reports (an uncaught error, as a missing module would be).
    if (plan.mode === "throw") {
      if (process.env.AGY_FAKE_ROUTER_LOG) appendFileSync(process.env.AGY_FAKE_ROUTER_LOG, JSON.stringify({ requestId, addresses, receivedAt, threw: true }) + "\n");
      throw new Error("Scripted router failure: Cannot find package 'scripted-missing-module'");
    }
    const results = [];
    if (plan.readRuntimes) results.push({ tool: "list_available_agent_runtimes", ok: !(await callAgentTool("list_available_agent_runtimes", {})).isError });
    if (plan.delayMs) await new Promise((resolve) => setTimeout(resolve, plan.delayMs));
    const choices = (model) => addresses.map((agent) => ({ agent, runtime: plan.runtime, model, settings: plan.settings ?? {},
      reason: plan.reason ?? "Scripted router choice." }));
    if (plan.mode === "invalid_then_valid") {
      const invalid = await callAgentTool("propose_runtime_and_model", { requestId, choices: choices(plan.invalidModel ?? "no-such-model") });
      results.push({ tool: "propose_runtime_and_model", isError: invalid.isError === true, text: invalid.content?.[0]?.text ?? null });
    }
    if (plan.mode !== "silent") {
      const valid = await callAgentTool("propose_runtime_and_model", { requestId, choices: choices(plan.model) });
      results.push({ tool: "propose_runtime_and_model", isError: valid.isError === true, text: valid.content?.[0]?.text ?? null });
    }
    if (process.env.AGY_FAKE_ROUTER_LOG) appendFileSync(process.env.AGY_FAKE_ROUTER_LOG,
      JSON.stringify({ requestId, addresses, receivedAt, answeredAt: Date.now(), budget: /Answer within ([^.]+)\./.exec(content)?.[1], results }) + "\n");
    const text = plan.mode === "silent" ? "NOT_ANSWERED" : "ROUTED";
    reply(turns * 10, text);
    emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: text } });
  };
  const linkedSkillsTurn = async (line) => {
    let content = "";
    try { content = String(JSON.parse(line)?.message?.content ?? ""); } catch { /* Not a user event. */ }
    const routingRequest = process.env.AGY_FAKE_ROUTER_PLAN ? /Runtime request (\S+?)\./.exec(content) : null;
    if (routingRequest && !content.includes("CALL_TOOL:")) { await routerTurn(routingRequest[1], content); return; }
    const backgroundStep = /BACKGROUND_STEP:(\{[^}]*\})/.exec(content);
    if (backgroundStep && !content.includes("CALL_TOOL:")) { backgroundStepTurn(JSON.parse(backgroundStep[1])); return; }
    // `REPLY_FILE:<absolute path>` answers with that file's text as it is (every other reply here is quoted), so a test
    // gets an agent answer in real Markdown: fenced code, tables, math, as a model writes it (autobyteus-23).
    const replyFile = /REPLY_FILE:(\/\S+)/.exec(content);
    if (replyFile && !content.includes("CALL_TOOL:")) {
      const text = readFileSync(replyFile[1], "utf8");
      reply(turns * 10, text);
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: text } });
      return;
    }
    // `GENERATE_IMAGE:<absolute path>` writes that file and streams the own-MCP generate_image call as AGY 1.2.14 does
    // (same step shape as case mcp_calls), so any run, a delegated copy included, gets a real generated-output artifact.
    const generateImage = /GENERATE_IMAGE:(\/\S+)/.exec(content);
    if (generateImage && !content.includes("CALL_TOOL:")) {
      const step_index = turns * 10 + 1;
      const parameters = { Arguments: { prompt: "fixture image", output_file_path: generateImage[1] },
        ServerName: "autobyteus_agent_tools", ToolName: "generate_image" };
      const step = (state, extra = {}) => emit({ event: "step_update", step_update: { conversation_id, step_index, state,
        step_type: "tool", tool_name: "call_mcp_tool", tool_info: { name: "call_mcp_tool", parameters, ...extra } } });
      step("ACTIVE");
      writeFileSync(generateImage[1], "fake image bytes");
      step("DONE", { output: JSON.stringify({ file_path: generateImage[1] }) });
      reply(turns * 10 + 2, "GENERATED");
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "GENERATED" } });
      return;
    }
    // `CREATED_COMPUTER:<computerId>` streams a finished own-MCP create_computer call whose result names that computer, as
    // a run sees it when the Computer Engine made one (no engine here), so its card offers Open (autobyteus-996).
    const createdComputer = /CREATED_COMPUTER:(cmp_[a-z0-9_]+)/.exec(content);
    if (createdComputer && !content.includes("CALL_TOOL:")) {
      const step_index = turns * 10 + 1;
      const parameters = { Arguments: {}, ServerName: "autobyteus_agent_tools", ToolName: "create_computer" };
      const step = (state, extra = {}) => emit({ event: "step_update", step_update: { conversation_id, step_index, state,
        step_type: "tool", tool_name: "call_mcp_tool", tool_info: { name: "call_mcp_tool", parameters, ...extra } } });
      step("ACTIVE");
      step("DONE", { output: JSON.stringify({ computerId: createdComputer[1], workspaceFolder: "/computer/workspace", sharedFolders: [], node: null }) });
      reply(turns * 10 + 2, "COMPUTER_CREATED");
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "COMPUTER_CREATED" } });
      return;
    }
    // `WRITE_FILE_HOLD:<path>` starts an own-MCP write_file call for that path (step ACTIVE, nothing written yet) and
    // leaves the turn running, so the run records a pending file change whose file does not exist until the run stops
    // (a file still being written while its owner runs).
    const writeFileHold = /WRITE_FILE_HOLD:(\S+)/.exec(content);
    if (writeFileHold && !content.includes("CALL_TOOL:")) {
      const parameters = { Arguments: { path: writeFileHold[1], content: "not written yet" },
        ServerName: "autobyteus_agent_tools", ToolName: "write_file" };
      emit({ event: "step_update", step_update: { conversation_id, step_index: turns * 10 + 1, state: "ACTIVE",
        step_type: "tool", tool_name: "call_mcp_tool", tool_info: { name: "call_mcp_tool", parameters } } });
      return;
    }
    // Emit the tool result in the conversation as AGY does, not just as a string in a CALLED: reply.
    const step = async (ToolName, Arguments, index) => {
      const parameters = { ToolName, Arguments, ServerName: "autobyteus_agent_tools" };
      const frame = { conversation_id, step_index: turns * 10 + index, step_type: "tool", tool_name: "call_mcp_tool" };
      const tool = { name: frame.tool_name, parameters };
      emit({ event: "step_update", step_update: { ...frame, state: "ACTIVE", tool_info: tool } });
      const result = await callAgentTool(ToolName, Arguments);
      const output = result.content[0].text;
      emit({ event: "step_update", step_update: { ...frame, state: "DONE", tool_info: { ...tool, output } } });
      if (result.isError) throw new Error(`${ToolName} refused`);
      return result.structuredContent;
    };
    // ASK_USER_STEPS: one or more requests from this turn. Use the genuine MCP result
    // and AGY's eager step shape. No request_id, stored record or feed entry is fabricated.
    const asks = /ASK_USER_STEPS:(\[.*\])/.exec(content);
    if (asks && !content.includes("CALL_TOOL:")) {
      const config = JSON.parse(readFileSync(path.join(process.cwd(), ".agents", "mcp_config.json"), "utf8"));
      if (!config.mcpServers.autobyteus_agent_tools.tools?.request_user_action?.eager) throw new Error("not eager");
      let index = turns * 10;
      for (const args of JSON.parse(asks[1])) {
        const tool_name = "mcp_autobyteus_agent_tools_request_user_action";
        const frame = { conversation_id, step_index: ++index, step_type: "tool", tool_name };
        const tool = { name: tool_name, parameters: { ...args, toolSummary: "Ask user" } };
        emit({ event: "step_update", step_update: { ...frame, state: "ACTIVE", tool_info: tool } });
        const result = await callAgentTool("request_user_action", args);
        if (result.isError) throw new Error("request refused: " + result.content[0].text);
        emit({ event: "step_update", step_update: { ...frame, state: "DONE",
          tool_info: { ...tool, output: result.content[0].text } } });
      }
      if (content.includes("KEEP_WORKING ASK_USER_STEPS:")) {
        await new Promise(resolve => setTimeout(resolve, 12_000));
      }
      const text = "Waiting for your input.";
      reply(++index, text);
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: text } });
      return;
    }
    // autobyteus-771: stream a real delegation and its own-MCP result, including a held launch.
    const streamed = /DELEGATION_STEP:(\{.*\})/.exec(content);
    if (streamed) {
      await step("delegate_task", JSON.parse(streamed[1]), 1);
      const text = "Delegation requested.";
      reply(turns * 10 + 2, text);
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: text } });
      return;
    }
    // autobyteus-778: the user requests work; the linked test skill supplies the launch policy.
    if (content.includes("Please assign the copy edit. [proof-778]")) {
      const skill = readCapsuleSkills().find(entry => entry.name === "choose-editor");
      const policy = JSON.parse(/Editor policy: (\{.*\})/.exec(skill?.skillMd ?? "")?.[1] ?? "null");
      if (!policy) throw new Error("Missing editor policy in linked skill");
      const report = await step("list_available_agent_runtimes", { runtime: policy.runtime }, 1);
      const roster = await step("list_available_agents", { team: policy.team }, 2);
      const model = report.agentRuntimes[0].models.find(row => row.id === policy.model && !row.blocked);
      const member = roster.team.members.find(row => row.name === policy.member);
      const result = await step("delegate_task", { recipient_address: roster.team.address, description: "Edit the copy.",
        runtime_model: { members: [{ name: member.name, runtime: policy.runtime, model: model.id }] } }, 3);
      if (!result.delegated) throw new Error(result.message);
      const text = "Copy edit assigned.";
      reply(turns * 10 + 4, text);
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: text } });
      return;
    }
    // `AGENT_TOOL_STEPS` streams four tool steps in AGY 1.2.14's shape (ACTIVE and DONE both carry the call, as in
    // `mcp_calls`), each with an argument the shared summary reads: an own-MCP `send_message_to` (`recipient_address`),
    // an own-MCP `get_project_task` (`task_id`), a native `run_command` (`CommandLine`, with a leading `cd`) and a native
    // `view_file` (`AbsolutePath`), then replies AGENT_TOOL_STEPS_DONE (autobyteus-609: earlier-trace cards against live cards).
    if (content.includes("AGENT_TOOL_STEPS") && !content.includes("CALL_TOOL:") && !content.includes("CALL_TOOLS:")) {
      const own = (ToolName, Arguments) => ["call_mcp_tool", { Arguments, ServerName: "autobyteus_agent_tools", ToolName }];
      const calls = [
        [...own("send_message_to", { recipient_address: "/release_notes_writer", content: "Check the notes." }), { output: "{\"accepted\": true}" }],
        [...own("get_project_task", { task_id: "autobyteus-609" }), { output: "{\"task_id\": \"autobyteus-609\", \"status\": \"IN_PROGRESS\"}" }],
        ["run_command", { CommandLine: "cd /agy/probe-609 && ls -la docs" }, { output: "notes-609.md" }],
        ["view_file", { AbsolutePath: "/agy/probe-609/docs/notes-609.md" }, { output: "{\"lines\": 3}" }],
      ];
      calls.forEach(([tool_name, parameters, extra], offset) => {
        const step = { conversation_id, step_index: turns * 100 + offset + 1, step_type: "tool", tool_name };
        emit({ event: "step_update", step_update: { ...step, state: "ACTIVE", tool_info: { name: tool_name, parameters } } });
        emit({ event: "step_update", step_update: { ...step, state: "DONE", tool_info: { name: tool_name, parameters, ...extra } } });
      });
      reply(turns * 100 + calls.length + 1, "AGENT_TOOL_STEPS_DONE");
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "AGENT_TOOL_STEPS_DONE" } });
      return;
    }
    // HOLD_TURN opens one long tool step and leaves the turn running (the agent reads Running) until the
    // user stops it or its run is terminated. A message that also asks for a tool call is not held.
    if (content.includes("HOLD_TURN") && !content.includes("CALL_TOOL:") && !content.includes("CALL_TOOLS:")) {
      emit({ event: "step_update", step_update: { conversation_id, step_index: turns * 10, step_type: "tool",
        state: "ACTIVE", tool_name: "run_command", tool_info: { parameters: { CommandLine: "sleep 600 # HOLD_TURN" } } } });
      return;
    }
    // `CALL_TOOLS:[{"name","arguments","delayMs"?,"untilFile"?}, …]` issues every call at once (parallel tool calls in
    // one turn, as a model batches them), each after its own optional delay, and replies `CALLED_ALL:[results]`. With
    // `untilFile` (an absolute path) a call waits until the test creates that file, so the turn stays busy for exactly as
    // long as the test needs (no timing bound).
    const parallelTools = /CALL_TOOLS:(\[.*\])/s.exec(content);
    const requestedTool = /CALL_TOOL:(\{.*\})/s.exec(content);
    const delegation = /DELEGATE:(\{.*\})/s.exec(content);
    const call = requestedTool ? JSON.parse(requestedTool[1]) : null;
    const text = parallelTools ? `CALLED_ALL:${JSON.stringify(await Promise.all(JSON.parse(parallelTools[1]).map(async (each) => {
      if (each.delayMs) await new Promise((resolve) => setTimeout(resolve, each.delayMs));
      while (each.untilFile && !existsSync(each.untilFile)) await new Promise((resolve) => setTimeout(resolve, 100));
      return callAgentTool(each.name, each.arguments);
    })))}`
      : call ? `CALLED:${JSON.stringify(await callAgentTool(call.name, call.arguments))}`
      : content.includes("LIST_TOOLS") ? `TOOLS:${JSON.stringify(await listAgentTools())}`
      : content.includes("READ_SKILLS") ? `SKILLS:${JSON.stringify(readCapsuleSkills())}`
      : content.includes("READ_REFERENCE_FILES") ? `REFERENCES:${JSON.stringify(readReferenceFiles(content))}`
      : content.includes("READ_AGENT_PROMPT") ? `AGENT_PROMPT:${JSON.stringify(readAgentPrompt())}`
      // `ECHO_INPUT` replies with the exact provider input of this turn (JSON string), so a test can see
      // everything AGY received in one turn (for example a platform notice combined with the message).
      : content.includes("ECHO_INPUT") ? `ECHO:${JSON.stringify(content)}`
      : delegation ? `DELEGATED:${JSON.stringify(await callAgentTool("delegate_task", JSON.parse(delegation[1])))}`
        : "OK";
    reply(turns * 10, text);
    emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: text } });
  };
  readline.createInterface({ input: process.stdin }).on("line", (line) => {
    turns += 1;
    if (nativeArguments) {
      import("./agy-native-arguments-turn.mjs").then(({ nativeArgumentsTurn }) =>
        nativeArgumentsTurn({ line, conversationId: conversation_id, emit })).catch((error) => {
        emit({ event: "result", result: { conversation_id, status: "ERROR", error: String(error), response: "" } });
      });
      return;
    }
    if (nativeToolResults) {
      import("./agy-native-tool-results-turn.mjs").then(({ nativeToolResultsTurn }) =>
        nativeToolResultsTurn({ line, conversationId: conversation_id, emit })).catch((error) => {
        emit({ event: "result", result: { conversation_id, status: "ERROR", error: String(error), response: "" } });
      });
      return;
    }
    if (runtimeError) {
      const content = String(JSON.parse(line)?.message?.content ?? "");
      if (process.env.AGY_FAKE_INPUT_LOG) appendFileSync(process.env.AGY_FAKE_INPUT_LOG,
        JSON.stringify({ conversation_id, turns, content }) + "\n");
      // A message that asks for a tool call is served as an ordinary turn, so an agent on this case can still act (for
      // example delegate: autobyteus-646 UL-11, a delegator whose own launch is blocked by live limits).
      if (content.includes("CALL_TOOL:")) {
        linkedSkillsTurn(line).catch((error) => emit({ event: "result", result: { conversation_id, status: "ERROR",
          error: String(error?.message ?? error), response: "" } }));
        return;
      }
      if (content === "Continue the same work.") {
        reply(turns * 10, "NEXT_USER_TURN_OK");
        emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "NEXT_USER_TURN_OK" } });
        return;
      }
      // AGY_FAKE_NO_REPLY_FIRST_TURN_MARKER=<absolute file path> (runtime-switch-delegated-restore, AC-003/AC-005/AC-007):
      // the conversation's very first turn (across every process this scripted CLI runs for it, a restore or a switch
      // included) fails before any reply or tool work, as the user's real run did (a delegated run's provider usage
      // limit on its very first turn, never a reply). The marker file, not this process's own turn count, remembers
      // that the one failure already happened: a later turn in a new process (the same session restored, or a fresh
      // session after a switch) is an ordinary successful turn, so a test can prove the run resumes or continues with
      // its Task in context.
      const noReplyMarker = process.env.AGY_FAKE_NO_REPLY_FIRST_TURN_MARKER;
      if (noReplyMarker && !existsSync(noReplyMarker)) {
        writeFileSync(noReplyMarker, "1");
        emit({ event: "result", result: { conversation_id, status: "ERROR",
          error: "Individual quota reached. Please upgrade your subscription to increase your limits. Resets in 3h28m50s.", response: "" } });
        return;
      }
      if (noReplyMarker) {
        reply(turns * 10, "RESUMED_TURN_OK");
        emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "RESUMED_TURN_OK" } });
        return;
      }
      // Real-use sequence: useful partial assistant work and a completed tool precede the provider failure.
      reply(turns * 10, "PARTIAL_WORK_PRESERVED");
      const tool = { conversation_id, step_index: turns * 10 + 1, step_type: "tool", tool_name: "run_command" };
      emit({ event: "step_update", step_update: { ...tool, state: "ACTIVE",
        tool_info: { parameters: { CommandLine: "echo COMPLETED_WORK_PRESERVED" } } } });
      emit({ event: "step_update", step_update: { ...tool, state: "DONE",
        tool_info: { output: "COMPLETED_WORK_PRESERVED" } } });
      const messages = {
        quota: "Individual quota reached. Please upgrade your subscription to increase your limits. Resets in 3h28m50s.",
        unfamiliar: "Workspace service temporarily unavailable. Reference W-771; try again later.",
        structured: { message: "Read limit reached. Try again after the provider permits requests.", diagnostic: "PRIVATE_RESPONSE_MARKER" },
        empty: "   ", malformed: { message: { value: "PRIVATE_RESPONSE_MARKER" } },
        credential: 'Workspace unavailable token=PRIVATE_AGY_SECRET <img src=x onerror=alert(1)>',
      };
      const kind = content.replace("Report runtime case: ", "");
      emit({ event: "result", result: { conversation_id, status: "ERROR", error: messages[kind],
        response: "PRIVATE_RESPONSE_MARKER token=PRIVATE_AGY_SECRET" } });
      return;
    }
    if (linkedSkills) {
      linkedSkillsTurn(line).catch((error) => emit({ event: "result", result: { conversation_id, status: "ERROR",
        error: String(error?.message ?? error), response: "" } }));
      return;
    }
    if (interruptResend) {
      // HOLD opens a long tool step and leaves the turn running until the user stops it; any other
      // message is answered with REPLY:<content>, so a test can tell which message each turn served.
      const content = String(JSON.parse(line)?.message?.content ?? "");
      // HOLD_MS:<n> keeps one tool step open for n ms, then ends the turn normally with REPLY:<content>.
      const holdMs = /HOLD_MS:(\d+)/.exec(content);
      if (holdMs) {
        const step = { conversation_id, step_index: turns * 10, step_type: "tool", tool_name: "run_command" };
        emit({ event: "step_update", step_update: { ...step, state: "ACTIVE", tool_info: { parameters: { CommandLine: "sleep" } } } });
        setTimeout(() => {
          emit({ event: "step_update", step_update: { ...step, state: "DONE", tool_info: { output: "done" } } });
          reply(turns * 10 + 1, `REPLY:${content}`);
          emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: `REPLY:${content}` } });
        }, Number(holdMs[1]));
        return;
      }
      if (content.includes("HOLD")) {
        emit({ event: "step_update", step_update: { conversation_id, step_index: turns * 10, step_type: "tool",
          state: "ACTIVE", tool_name: "run_command", tool_info: { parameters: { CommandLine: "sleep 600" } } } });
        return;
      }
      reply(turns * 10, `REPLY:${content}`);
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: `REPLY:${content}` } });
      return;
    }
    if (contextFiles) {
      // Records each raw user input line (AGY_FAKE_INPUT_LOG), then, as an AGY agent does with attached files,
      // opens every absolute path listed as `- /…` with view_file (output `sha256:<hex>`, or the error code)
      // and replies `VIEWED:<count>`.
      const content = JSON.parse(line)?.message?.content;
      if (process.env.AGY_FAKE_INPUT_LOG) appendFileSync(process.env.AGY_FAKE_INPUT_LOG,
        JSON.stringify({ conversation_id, turns, line: JSON.parse(line) }) + "\n");
      const files = typeof content === "string" ? [...content.matchAll(/^- (\/.*)$/gm)].map(([, file]) => file) : [];
      files.forEach((AbsolutePath, index) => {
        const step = { conversation_id, step_index: turns * 100 + index + 1, step_type: "tool", tool_name: "view_file" };
        emit({ event: "step_update", step_update: { ...step, state: "ACTIVE", tool_info: { parameters: { AbsolutePath } } } });
        try {
          const output = `sha256:${createHash("sha256").update(readFileSync(AbsolutePath)).digest("hex")}`;
          emit({ event: "step_update", step_update: { ...step, state: "DONE", tool_info: { output } } });
        } catch (error) {
          emit({ event: "step_update", step_update: { ...step, state: "ERROR", tool_info: { error: String(error.code) } } });
        }
      });
      reply(turns * 100, `VIEWED:${files.length}`);
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: `VIEWED:${files.length}` } });
      return;
    }
    if (usageReport) {
      // Turn N replays the Nth turn of a real AGY 1.2.16 recording, rebound to this process's conversation: its
      // DONE `agent_response` step with that model call's `usage` (`input_tokens` excludes `cache_read_tokens`,
      // `total_tokens = input + output`), then its `result` verbatim (cumulative `usage` per process, which the
      // per-step usage sums to). Beyond the recording the turn fails, so a test never reads invented usage.
      const recording = new URL("./agy-compaction/agy-stream-auto-compaction-twice.stdout.jsonl", import.meta.url);
      const rows = readFileSync(recording, "utf8").split("\n").filter(Boolean).map((row) => JSON.parse(row));
      const recordedTurns = [];
      let stepUsage = [];
      for (const row of rows) {
        const step = row.event === "step_update" ? row.step_update : null;
        if (step?.step_type === "agent_response" && step.state === "DONE" && step.usage) stepUsage.push(step.usage);
        if (row.event === "result") { recordedTurns.push({ result: row.result, stepUsage }); stepUsage = []; }
      }
      const recorded = recordedTurns[turns - 1];
      if (!recorded) {
        emit({ event: "result", result: { conversation_id, status: "ERROR", error: "no recorded turn", response: "" } });
        return;
      }
      recorded.stepUsage.forEach((usage, index) => emit({ event: "step_update", step_update: { conversation_id,
        step_index: turns * 10 + index, step_type: "agent_response", state: "DONE",
        ...(index === recorded.stepUsage.length - 1 ? { text_delta: recorded.result.response } : {}), usage } }));
      if (!recorded.stepUsage.length) reply(turns * 10, recorded.result.response);
      emit({ event: "result", result: { ...recorded.result, conversation_id } });
      return;
    }
    if (autoCompaction) {
      // Real AGY 1.2.16 shape (probes A15/A17): the automatic compaction is a checkpoint DONE step
      // inside the turn, after user_input and before the reply. Turn 2 compacts; others do not.
      const base = (turns - 1) * 3;
      emit({ event: "step_update", step_update: { conversation_id, step_index: base, step_type: "user_input", state: "DONE" } });
      if (turns === 2) emit({ event: "step_update", step_update: { conversation_id, step_index: base + 1,
        step_type: "checkpoint", state: "DONE", duration_seconds: 7.293076 } });
      const text = turns === 1 ? "BEFORE_COMPACTION_REPLY" : turns === 2 ? "AFTER_COMPACTION_REPLY" : "LATER_REPLY";
      reply(base + 2, text);
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: text } });
      return;
    }
    if (process.env.AGY_FAKE_CASE === "daemon_background" && turns === 1) {
      daemonStep(2);
      const echo = { conversation_id, step_index: 3, step_type: "tool", tool_name: "run_command" };
      emit({ event: "step_update", step_update: { ...echo, state: "ACTIVE",
        tool_info: { parameters: { CommandLine: "echo AFTER_ONE" } } } });
      emit({ event: "step_update", step_update: { ...echo, state: "DONE", tool_info: { output: "AFTER_ONE" } } });
      reply(4, "DONE");
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "DONE" } });
    } else if (process.env.AGY_FAKE_CASE === "daemon_background") {
      reply(4 + turns, "SECOND_TURN_OK");
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "SECOND_TURN_OK" } });
    } else if (process.env.AGY_FAKE_CASE === "daemon_hold") {
      daemonStep(2); // The turn then stays open until the user stops it.
    } else if (process.env.AGY_FAKE_CASE === "tool_denied") {
      const base = { conversation_id, step_index: 1, step_type: "tool", tool_name: "generate_image" };
      emit({ event: "step_update", step_update: { ...base, state: "ACTIVE",
        tool_info: { parameters: { ImageName: "blue_dog", Prompt: "blue dog" } } } });
      emit({ event: "step_update", step_update: { ...base, state: "ERROR",
        tool_info: { error: "permission denied token=PRIVATE_AGY_SECRET", output: "/private/SECRET_IMAGE" } } });
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "Image unavailable." } });
    } else if (process.env.AGY_FAKE_CASE === "mcp_calls") {
      // Step shapes as AGY 1.2.14 streams them: ACTIVE and terminal steps both carry the full call_mcp_tool wrapper.
      const step = (step_index, state, tool_name, parameters, extra = {}) => emit({ event: "step_update",
        step_update: { conversation_id, step_index, state, step_type: "tool", tool_name,
          tool_info: { name: tool_name, parameters, ...extra } } });
      const call = (step_index, tool_name, parameters, state, extra) => {
        step(step_index, "ACTIVE", tool_name, parameters);
        step(step_index, state, tool_name, parameters, extra);
      };
      const imagePath = process.env.AGY_FAKE_MCP_IMAGE_PATH;
      // AGY_FAKE_MCP_SCHEMA_PATH names the schema file this read opens (a real-shaped `<home>/.gemini/antigravity-cli/mcp/...` path in the journal test).
      call(1, "view_file", { AbsolutePath: process.env.AGY_FAKE_MCP_SCHEMA_PATH ?? "/agy/mcp/autobyteus_agent_tools/delegate_task.json" }, "DONE",
        { output: "{\"lines\": 1}" });
      call(2, "call_mcp_tool", { Arguments: { description: "Summarise the report.", recipient_address: "/researcher" },
        ServerName: "autobyteus_agent_tools", ToolName: "delegate_task" }, "DONE",
      { output: "{\n  \"target_agent_run_id\": \"run-7318\",\n  \"message\": \"Task delegated.\"\n}" });
      call(3, "call_mcp_tool", { Arguments: { note: "hello", options: { count: 2, tags: ["a", "b"] } },
        ServerName: "shape-test", ToolName: "echo_args" }, "DONE", { output: "ECHO:{\"note\": \"hello\"}" });
      call(4, "call_mcp_tool", { Arguments: {}, ServerName: "shape-test", ToolName: "json_result" }, "DONE",
        { output: "{\n  \"marker\": \"JSON-MARKER-4471\",\n  \"nested\": {\n    \"ok\": true\n  }\n}" });
      call(5, "call_mcp_tool", { Arguments: { reason: "probe" }, ServerName: "shape-test", ToolName: "always_fails" },
        "ERROR", { output: "PROBE-FAILURE-9920: deliberate failure",
          error: { type: "TOOL_ERROR", message: "PROBE-FAILURE-9920: deliberate failure" } });
      call(6, "call_mcp_tool", { Arguments: { content: "no server name" }, ToolName: "send_message_to" }, "DONE",
        { output: "{\"accepted\": true}" });
      if (imagePath) {
        const generate = { Arguments: { prompt: "blue dog", output_file_path: imagePath },
          ServerName: "autobyteus_agent_tools", ToolName: "generate_image" };
        step(7, "ACTIVE", "call_mcp_tool", generate);
        writeFileSync(imagePath, "fake image bytes");
        step(7, "DONE", "call_mcp_tool", generate, { output: JSON.stringify({ file_path: imagePath }) });
      }
      // Browser contract regression: only successful own-MCP open_tab becomes canonical.
      const browser = { tab_id: "browser-7318", status: "opened", url: "about:blank", title: "AGY probe" };
      const open = { Arguments: { url: "about:blank", reuse_existing: false },
        ServerName: "autobyteus_agent_tools", ToolName: "open_tab" };
      call(8, "call_mcp_tool", open, "DONE", { output: JSON.stringify(browser) });
      call(9, "call_mcp_tool", { ...open, Arguments: { url: "about:blank", reuse_existing: true } }, "DONE",
        { output: { content: [{ type: "text", text: JSON.stringify({ ...browser, status: "reused" }) }] } });
      call(10, "call_mcp_tool", { ...open, ServerName: "shape-test" }, "DONE", { output: browser });
      call(11, "open_tab", { url: "about:blank" }, "DONE", { output: browser });
      call(12, "call_mcp_tool", { Arguments: {}, ServerName: "autobyteus_agent_tools", ToolName: "list_tabs" },
        "DONE", { output: { tabs: [browser] } });
      call(13, "call_mcp_tool", open, "ERROR",
        { output: null, error: { message: "BROWSER-PROBE: navigation failed" } });
      call(14, "call_mcp_tool", open, "DONE", { output: null });
      reply(15, "MCP_DONE");
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "MCP_DONE" } });
    } else if (process.env.AGY_FAKE_CASE === "journal_reads") {
      // Antigravity's current read tool `read_file` (size-only results) and a long `run_command` result recorded as the runtime's spill
      // sentence naming the file that holds the full output (autobyteus-561); then the agent reads that file.
      const spillPath = process.env.AGY_FAKE_SPILL_PATH ?? "/home/user/.gemini/antigravity-cli/brain/abc/.system_generated/steps/2/output.txt";
      const step = (step_index, state, tool_name, parameters, extra = {}) => emit({ event: "step_update",
        step_update: { conversation_id, step_index, state, step_type: "tool", tool_name, tool_info: { name: tool_name, parameters, ...extra } } });
      const call = (step_index, tool_name, parameters, output) => { step(step_index, "ACTIVE", tool_name, parameters); step(step_index, "DONE", tool_name, parameters, { output }); };
      call(1, "read_file", { Path: "/home/user/project/src/index.ts", StartLine: 1, EndLine: 40 }, "40 lines, 1234 bytes");
      call(2, "run_command", { CommandLine: "ls -R /home/user/project" },
        `The tool's output was truncated due to being too long. You can find the full output in a file at file://${spillPath}\n\nHere is a preview with the middle of the output truncated:\nsrc/index.ts\nsrc/util.ts\n<truncated 120 lines>\ntests/util.test.ts\n`);
      call(3, "read_file", { Path: spillPath }, "163 lines, 9000 bytes");
      reply(4, "READS_DONE");
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "READS_DONE" } });
    } else if (imageDone && process.env.AGY_FAKE_IMAGE_STEPS) {
      // Several native images in one turn (comma-separated step indices). Before each image after the first,
      // the turn waits until the test creates AGY_FAKE_IMAGE_GATE_<n> (n = 2, 3, …), so the test can open the
      // earlier images while the agent is still working, as a user watching the Artifacts tab does.
      const steps = process.env.AGY_FAKE_IMAGE_STEPS.split(",").map(Number);
      const gate = process.env.AGY_FAKE_IMAGE_GATE;
      (async () => {
        for (const [position, step_index] of steps.entries()) {
          if (gate && position > 0) {
            while (!existsSync(`${gate}_${position + 1}`)) await new Promise((resolve) => setTimeout(resolve, 50));
          }
          const base = { conversation_id, step_index, step_type: "tool", tool_name: "generate_image" };
          emit({ event: "step_update", step_update: { ...base, state: "ACTIVE",
            tool_info: { parameters: { ImageName: `image_${step_index}`, Prompt: `image ${step_index}` } } } });
          emit({ event: "step_update", step_update: { ...base, state: "DONE", tool_info: {} } });
        }
        emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "Images generated." } });
      })();
    } else if (imageDone) {
      const base = { conversation_id, step_index: 1, step_type: "tool", tool_name: "generate_image" };
      emit({ event: "step_update", step_update: { ...base, state: "ACTIVE",
        tool_info: { parameters: { ImageName: "blue_dog", Prompt: "blue dog" } } } });
      emit({ event: "step_update", step_update: { ...base, state: "DONE", tool_info: {} } });
      emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "Image generated." } });
    } else {
      emit({ event: "result", result: { conversation_id, status: "ERROR",
        error: "token=PRIVATE_AGY_SECRET", response: "PRIVATE_AGY_SECRET response" } });
    }
  });
}
