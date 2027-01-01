// GK-02 to GK-06 (AC-013): the built server of the worktree with the real Grok CLI behind grok-acp-recorder.cjs, which
// notes when each tool-call message of Grok arrives. The skill's instance.mjs runs an agent, a Team member and an Org
// member against it; Stop, a failing command and approval mode are driven through the node's own socket.
// usage: node grok-start.mjs <superrepo worktree> <skill scripts folder> <steps: agent,team,org,fail,stop,approval>
// Expected (AC-013): without approval the tool_call record is at most 1 s after Grok announced the call, while the
// command runs, with the command in its arguments; the result comes once, at the end; `wait --minutes 0` names the
// command. With approval nothing is marked started before the user approves. Only invented text reaches the provider.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [worktree, scripts, stepList] = process.argv.slice(2);
const steps = new Set(stepList.split(","));
const MODEL = "grok-4.7";
const { startBuiltTestServer, removeOwnedTestRuntime, testRuntimeRoot } = await import(path.join(worktree, "test-support/live-e2e/test-runtime-bootstrap.mjs"));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = 0;
const check = (name, ok, seen) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name}${seen === undefined ? "" : `  [${seen}]`}`); };
const mark = (prefix) => `${prefix}${randomUUID().slice(0, 6).toUpperCase()}`;

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "gk1065-")));
const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const agent = (folder, name) => {
  write(path.join(folder, "agent.md"), `---\nname: ${name}\ndescription: ${name} of the test.\ncategory: test\n---\nYou do short orders exactly as written. Do nothing you were not asked for.\n`);
  write(path.join(folder, "agent-config.json"), JSON.stringify({ toolNames: [] }));
};
const pkg = path.join(root, "pkg");
agent(path.join(pkg, "agents", "writer"), "Writer");
const team = path.join(pkg, "agent-teams", "crew");
write(path.join(team, "team.md"), "---\nname: Crew\ndescription: Crew of the test.\n---\n\nWork.\n");
write(path.join(team, "team-config.json"), JSON.stringify({ coordinatorMemberName: "lead", handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
  members: ["lead", "maker"].map((memberName) => ({ memberName, ref: memberName, refType: "agent", refScope: "team_local" })) }));
agent(path.join(team, "agents", "lead"), "Lead");
agent(path.join(team, "agents", "maker"), "Maker");
const studio = path.join(pkg, "agent-orgs", "studio");
write(path.join(studio, "org.md"), "---\nname: Studio\ndescription: Org of the test.\n---\n\nWrite.\n");
write(path.join(studio, "org-config.json"), JSON.stringify({ handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
  members: [{ memberName: "writer", ref: "agent-org-owned-agent:studio:writer", refType: "agent", refScope: "org_local" }] }));
agent(path.join(studio, "agents", "writer"), "Studio Writer");

const recorder = path.join(root, "grok-recorder.cjs");
fs.copyFileSync(new URL("./grok-acp-recorder.cjs", import.meta.url), recorder);
fs.chmodSync(recorder, 0o755);
const acpFile = path.join(root, "acp.jsonl");
const runtimeRoot = path.join(testRuntimeRoot, `gk-1065-${randomUUID().slice(0, 8)}`);
const server = await startBuiltTestServer({ runtimeRoot, environment: {
  GROK_AUTH_PATH: process.env.GROK_AUTH_PATH, GROK_BUILD_COMMAND: recorder, REAL_GROK: process.env.REAL_GROK, ACP_RECORD: acpFile } });
const headers = { authorization: `Bearer ${server.ownerCredential}`, "content-type": "application/json" };
const gql = async (query, variables = {}) => {
  const answer = await (await fetch(`${server.serverUrl}/graphql`, { method: "POST", headers, body: JSON.stringify({ query, variables }) })).json();
  if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 600));
  return answer.data;
};

const memory = () => path.join(runtimeRoot, "memory");
const records = () => !fs.existsSync(memory()) ? [] : fs.readdirSync(memory(), { recursive: true })
  .filter((entry) => /raw_traces_(\d+|active)\.jsonl$/.test(entry))
  .flatMap((entry) => fs.readFileSync(path.join(memory(), entry), "utf8").split("\n").filter(Boolean)
    .map((line) => ({ ...JSON.parse(line), file: entry })))
  .sort((a, b) => a.ts - b.ts);
const acp = () => !fs.existsSync(acpFile) ? [] : fs.readFileSync(acpFile, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
const commandOf = (record) => JSON.stringify(record?.tool_args ?? {});
const clock = (ms) => new Date(ms).toISOString().slice(11, 23);

// A real agent has this user's rights here: stop at the first call that reaches past its own folders.
const guard = setInterval(() => {
  const bad = records().find((r) => r.trace_type === "tool_call" && /find \/|\/Users\/|~\/|Library\//.test(commandOf(r)));
  if (bad) { console.log(`FAIL a call reaches outside the test folders, stopping: ${commandOf(bad).slice(0, 200)}`); process.exit(3); }
}, 500);

/** One call of Grok's: its announcement and later messages, its records, and the journal's line. */
const report = (label, marker, { minRun }) => {
  const call = records().find((r) => r.trace_type === "tool_call" && commandOf(r).includes(marker));
  check(`${label}: a tool_call record holds the command in its arguments`, Boolean(call), call ? `${call.tool_name} ${commandOf(call).slice(0, 90)}` : "none");
  if (!call) return null;
  const id = String(call.tool_call_id);
  const messages = acp().filter((m) => id.endsWith(m.id));
  const announced = messages.find((m) => m.update === "tool_call");
  const results = records().filter((r) => r.trace_type === "tool_result" && r.tool_call_id === call.tool_call_id);
  const calls = records().filter((r) => r.trace_type === "tool_call" && r.tool_call_id === call.tool_call_id);
  const late = call.ts * 1000 - (announced?.at ?? NaN);
  console.log(`  Grok's messages: ${messages.map((m) => `${clock(m.at)} ${m.update === "tool_call" ? "announce" : "update"}${m.status ? ` ${m.status}` : ""}`).join(" | ")}`);
  console.log(`  records: tool_call ${clock(call.ts * 1000)}${results.map((r) => `, tool_result ${clock(r.ts * 1000)}`).join("")}`);
  check(`${label}: recorded at most 1 s after Grok announced the call`, Boolean(announced) && late <= 1000 && late >= -50, `${(late / 1000).toFixed(2)} s`);
  check(`${label}: one call record and one result record`, calls.length === 1 && results.length === 1, `${calls.length} and ${results.length}`);
  if (minRun && results[0]) check(`${label}: the record came while the command still ran`, results[0].ts - call.ts >= minRun, `${(results[0].ts - call.ts).toFixed(1)} s before the result`);
  const journal = path.join(memory(), path.dirname(call.file), "work_journal");
  const lines = !fs.existsSync(journal) ? [] : fs.readdirSync(journal).filter((f) => f.endsWith(".md"))
    .flatMap((f) => fs.readFileSync(path.join(journal, f), "utf8").split("\n")).filter((l) => l.includes(marker) && /^\[\d\d:\d\d:\d\d\] (Command|Tool)/.test(l));
  if (lines.length) console.log(`  journal: ${lines[0].slice(0, 110)}`);
  return { call, results, lines };
};

const work = path.join(root, "work");
fs.mkdirSync(work, { recursive: true });
const credentialFile = path.join(root, "script", "credential");
write(credentialFile, server.ownerCredential);
fs.chmodSync(credentialFile, 0o600);
const answerFile = path.join(root, "script", "answer.json");
write(answerFile, JSON.stringify({ instanceId: "probe", address: server.serverUrl, credentialFile, memoryFolder: memory(), workFolder: work, nodeJsProgram: process.execPath }));
const run = (...args) => new Promise((resolve) => {
  const child = spawn(process.execPath, [path.join(scripts, "instance.mjs"), ...args, "--instance", answerFile], { cwd: root });
  let out = "";
  child.stdout.on("data", (chunk) => { out += chunk; });
  child.stderr.on("data", (chunk) => { out += chunk; });
  child.on("close", (exit) => { console.log(`\n$ instance.mjs ${args.join(" ")}\n${out.trimEnd().split("\n").slice(0, 14).join("\n")}\n[exit ${exit}]`); resolve({ out, exit }); });
});

const open = async (runId, onFrame) => {
  const socket = new WebSocket(`${server.serverUrl.replace("http", "ws")}/ws/agent/${runId}`, { headers });
  await new Promise((resolve, reject) => {
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.type === "CONNECTED") resolve();
      onFrame({ at: Date.now(), type: message.type, payload: message.payload ?? {} });
    };
    socket.onerror = () => reject(new Error("socket error"));
  });
  return {
    say: (content) => { const id = `gk-${randomUUID()}`; socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { content, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } })); },
    send: (type, payload) => socket.send(JSON.stringify({ type, payload })),
    close: () => socket.close(),
  };
};
const until = async (what, predicate, ms = 120_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) { const value = predicate(); if (value) return value; }
  throw new Error(`not seen within ${ms / 1000} s: ${what}`);
};
const createRun = async (autoExecuteTools) => {
  const made = (await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}", { i: {
    agentDefinitionId: "writer", runtimeKind: "grok_build", llmModelIdentifier: MODEL, autoExecuteTools, workspaceRootPath: work } })).createAgentRun;
  if (!made.success) throw new Error(made.message);
  return made.runId;
};

try {
  await gql("mutation($i:ImportAgentPackageInput!){importAgentPackage(input:$i){packageId}}", { i: { sourceKind: "LOCAL_PATH", source: pkg } });
  console.log(`# model ${MODEL}; Grok ${process.env.GROK_VERSION}`);
  const launch = ["--runtime", "grok_build", "--model", MODEL];
  const silent = (word) => `Run the shell command \`sleep 25 && echo ${word}\` in the foreground and wait for it. Then reply with exactly the command's output.`;

  /** A silent 25 s command of one member, sent through the script: the wait names it while it runs. */
  const named = async (label, member, sent, word) => {
    const first = await sent;
    check(`${label}: the run command ends while the command runs and names it`, first.exit === 3 && new RegExp(`works: .*sleep 25.*${word}.* since \\d\\d:\\d\\d:\\d\\d`).test(first.out), `exit ${first.exit}`);
    const now = await run("wait", "--minutes", "0");
    check(`${label}: wait --minutes 0 names ${member}'s command`, now.exit === 3 && now.out.includes(word) && (member === "the agent" || now.out.includes(`--- ${member} (`)), now.out.trim().split("\n").at(-1).slice(0, 150));
    const end = await run("wait");
    check(`${label}: the turn ends with the command's output`, end.exit === 0 && end.out.includes(word), `exit ${end.exit}`);
    report(label, word, { minRun: 20 });
  };

  if (steps.has("agent")) {
    console.log("\n## GK-02 an agent: a silent command");
    const word = mark("AGENT");
    await named("agent", "the agent", run("run", "--agent", "writer", ...launch, "--minutes", "0.2", "--text", silent(word)), word);
  }
  if (steps.has("team")) {
    console.log("\n## GK-03 a Team member: an AutoByteus tool, then a silent command");
    await run("run", "--team", "crew", ...launch);
    const word = mark("TEAM");
    const order = `First call the tool get_handoff_rules once. Then ${silent(word)}`;
    await named("Team member", "maker", run("say", "--to", "/maker", "--minutes", "0.3", "--text", order), word);
    const tool = records().filter((r) => r.tool_name === "get_handoff_rules");
    const calls = tool.filter((r) => r.trace_type === "tool_call"), results = tool.filter((r) => r.trace_type === "tool_result");
    check("AutoByteus tool call: one call record and one result record", calls.length === 1 && results.length === 1 && calls[0].tool_call_id === results[0].tool_call_id, `${calls.length} and ${results.length}`);
    const messages = calls[0] ? acp().filter((m) => String(calls[0].tool_call_id).endsWith(m.id)) : [];
    const announced = messages.find((m) => m.update === "tool_call");
    console.log(`  Grok's messages: ${messages.map((m) => `${clock(m.at)} ${m.update === "tool_call" ? "announce" : "update"}${m.status ? ` ${m.status}` : ""}`).join(" | ")}`);
    if (calls[0] && announced) check("AutoByteus tool call: recorded at most 1 s after Grok announced it", calls[0].ts * 1000 - announced.at <= 1000, `${((calls[0].ts * 1000 - announced.at) / 1000).toFixed(2)} s, result ${(results[0].ts - calls[0].ts).toFixed(2)} s later`);
  }
  if (steps.has("org")) {
    console.log("\n## GK-04 an Org member: a silent command");
    await run("run", "--org", "studio", ...launch);
    const word = mark("ORG");
    await named("Org member", "writer", run("say", "--to", "/writer", "--minutes", "0.2", "--text", silent(word)), word);
  }
  if (steps.has("fail")) {
    console.log("\n## GK-05 a command that fails");
    const word = mark("FAIL");
    await run("run", "--agent", "writer", ...launch, "--text", `Run the shell command \`sleep 8; echo ${word}; exit 7\` once. Do not retry. Reply with the exit code.`);
    const seen = report("failing command", word, { minRun: 6 });
    if (seen?.results[0]) console.log(`  result record: ${JSON.stringify(seen.results[0].tool_error ?? seen.results[0].tool_result).slice(0, 160)}`);
  }
  if (steps.has("stop")) {
    console.log("\n## GK-05 Stop while a silent command runs");
    const word = mark("STOP");
    const runId = await createRun(true);
    const frames = [];
    const socket = await open(runId, (frame) => frames.push(frame));
    socket.say(`Run the shell command \`sleep 47 && echo ${word}\` in the foreground and wait for it. Then reply with its output.`);
    await until("the call record", () => records().find((r) => r.trace_type === "tool_call" && commandOf(r).includes(word)));
    await sleep(4_000);
    check("Stop: the card is running before Stop", frames.some((f) => f.type === "TOOL_EXECUTION_STARTED"));
    socket.send("INTERRUPT_GENERATION", { command_id: randomUUID() });
    await until("the turn's end", () => frames.find((f) => f.type === "TURN_INTERRUPTED"));
    await sleep(3_000);
    const seen = report("stopped command", word, {});
    const ofCall = frames.filter((f) => f.payload.invocation_id === seen?.call.tool_call_id).map((f) => f.type);
    console.log(`  frames of the call: ${ofCall.join(", ")}`);
    check("Stop: started once, interrupted once, nothing after", ofCall.filter((t) => t === "TOOL_EXECUTION_STARTED").length === 1 && ofCall.filter((t) => t === "TOOL_EXECUTION_INTERRUPTED").length === 1 && !ofCall.includes("TOOL_EXECUTION_SUCCEEDED"));
    if (seen?.results[0]) console.log(`  result record: ${JSON.stringify(seen.results[0].tool_error ?? seen.results[0].tool_result).slice(0, 160)}`);
    socket.close();
  }
  if (steps.has("approval")) {
    console.log("\n## GK-06 approval mode: approve one call, deny another");
    const runId = await createRun(false);
    const frames = [];
    const socket = await open(runId, (frame) => frames.push(frame));
    const ofCall = (id) => frames.filter((f) => f.payload.invocation_id === id).map((f) => f.type);
    const asked = (from) => until("an approval request", () => frames.slice(from).find((f) => f.type === "TOOL_APPROVAL_REQUESTED"));

    const word = mark("OK");
    const file = path.join(work, `${word}.txt`);
    socket.say(`Run the shell command \`sleep 12 && echo ${word} > ${word}.txt && cat ${word}.txt\` in the foreground. Then reply with its output.`);
    let request = await asked(0);
    const id = request.payload.invocation_id;
    await sleep(6_000);
    const waiting = records().filter((r) => r.tool_call_id === id);
    check("approval: while it waits, nothing is marked started", !ofCall(id).includes("TOOL_EXECUTION_STARTED"), ofCall(id).join(", "));
    check("approval: while it waits, the command has not run", !fs.existsSync(file));
    console.log(`  records while it waits: ${waiting.map((r) => r.trace_type).join(", ") || "none"}`);
    const approvedAt = Date.now();
    socket.send("APPROVE_TOOL", { invocation_id: id });
    await until("the call's end", () => frames.find((f) => f.payload.invocation_id === id && /TOOL_EXECUTION_(SUCCEEDED|FAILED)/.test(f.type)));
    await until("the turn's end", () => frames.find((f) => f.type === "TURN_COMPLETED"));
    await sleep(1_500);
    console.log(`  frames of the approved call: ${ofCall(id).join(", ")}; approved at ${clock(approvedAt)}`);
    const started = frames.find((f) => f.payload.invocation_id === id && f.type === "TOOL_EXECUTION_STARTED");
    check("approval: started only after the approval, once", Boolean(started) && started.at >= approvedAt && ofCall(id).filter((t) => t === "TOOL_EXECUTION_STARTED").length === 1);
    const mine = records().filter((r) => r.tool_call_id === id);
    check("approval: one call record and one result record", mine.filter((r) => r.trace_type === "tool_call").length === 1 && mine.filter((r) => r.trace_type === "tool_result").length === 1, mine.map((r) => r.trace_type).join(", "));
    check("approval: the command ran after the approval", fs.existsSync(file));

    const other = mark("NO");
    const from = frames.length;
    socket.say(`Run the shell command \`echo ${other} > ${other}.txt\`. If it is refused, reply with the single word REFUSED and try nothing else.`);
    request = await asked(from);
    const denied = request.payload.invocation_id;
    await sleep(2_000);
    socket.send("DENY_TOOL", { invocation_id: denied });
    await until("the turn's end", () => frames.slice(from).find((f) => f.type === "TURN_COMPLETED" || f.type === "TURN_INTERRUPTED"));
    await sleep(1_500);
    console.log(`  frames of the denied call: ${ofCall(denied).join(", ")}`);
    check("deny: never marked started, denied once", !ofCall(denied).includes("TOOL_EXECUTION_STARTED") && ofCall(denied).filter((t) => t === "TOOL_DENIED").length === 1);
    const its = records().filter((r) => r.tool_call_id === denied);
    check("deny: one call record and one result record, and no file", its.filter((r) => r.trace_type === "tool_result").length === 1 && its.filter((r) => r.trace_type === "tool_call").length <= 1 && !fs.existsSync(path.join(work, `${other}.txt`)), its.map((r) => r.trace_type).join(", "));
    socket.close();
  }

  console.log("\n## every tool call of every agent in this run, as recorded");
  for (const r of records().filter((r) => r.trace_type === "tool_call")) console.log(`  ${r.tool_name}  ${commandOf(r).slice(0, 130)}`);
} catch (error) {
  failed += 1;
  console.log(`FAIL the run stopped: ${error.stack}\n${server.output().split("\n").slice(-30).join("\n")}`);
} finally {
  clearInterval(guard);
  await server.stop();
  await removeOwnedTestRuntime(runtimeRoot);
  fs.rmSync(root, { recursive: true, force: true });
  console.log(failed ? `\n${failed} FAILED` : "\nall checks passed");
  process.exit(failed ? 1 : 0);
}
