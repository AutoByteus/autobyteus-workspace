// API-L11 (AC-009, REQ-013; autobyteus-752): an application on the real STANDALONE host (the server build's
// `startStandaloneApplicationHost`, as `autobyteus-app dev/start` runs it) has no computers. Temporary probe.
// - The demo `applications/computer-desk` (its packed importable package): the page's list (`GET /_autobyteus/computers`)
//   answers 409 COMPUTERS_NEED_STUDIO; its backend command `removeComputer` (context.computers.remove) is refused with
//   that code; its page loads.
// - The computer probe fixture (an agent with the computer tools on the scripted AGY CLI, since the demo's agent needs a
//   paid model): the backend's `context.computers.list()` / `remove()` throw ApplicationComputersError
//   COMPUTERS_NEED_STUDIO, and the agent's `create_computer` refuses as it does on a standalone host today.
//
// Usage (clean environment; the 752 server built and the demo packed first):
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//     node probes/api-l11-standalone-host.mjs <worktree> <evidence json>
// Value-free output.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [worktree, evidenceFile] = process.argv.slice(2);
if (!worktree || !evidenceFile) throw new Error("usage: <worktree> <evidence json>");
const serverRoot = path.join(worktree, "autobyteus-server-ts");
const { buildComputerProbePackage, COMPUTER_PROBE_APPLICATION_ID } = await import(pathToFileURL(path.join(serverRoot, "tests/fixtures/application-computers/build-package.mjs")).href);
const agy = path.join(serverRoot, "tests/fixtures/agy-failure-cli.mjs");
const out = { at: new Date().toISOString(), hosts: {} };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const withHost = async (label, packageRoot, localApplicationId, work) => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `a752-l11-${label}-`)));
  const dataRoot = path.join(root, "data");
  const home = path.join(root, "home");
  fs.mkdirSync(dataRoot); fs.mkdirSync(home);
  fs.writeFileSync(path.join(dataRoot, ".env"), "APP_ENV=test\n");
  const toolLog = path.join(root, "agy-tool-calls.jsonl");
  const entry = path.join(root, "host.mjs");
  fs.writeFileSync(entry, `import { startStandaloneApplicationHost } from ${JSON.stringify(pathToFileURL(path.join(serverRoot, "dist", "index.js")).href)};
let host;
try {
  host = await startStandaloneApplicationHost(${JSON.stringify({ packageRoot, localApplicationId, appDataDir: dataRoot, host: "127.0.0.1", port: 0 })});
  process.send({ kind: "ready", url: host.url });
  process.on("message", async (message) => { if (message === "close") { await host.close(); process.exit(0); } });
} catch (error) { console.error(error); process.exit(92); }
`);
  let logs = "";
  const host = spawn(process.execPath, [entry], {
    cwd: serverRoot,
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: root, APP_ENV: "test", AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "",
      ANTIGRAVITY_CLI_COMMAND: agy, RUN_AGY_FAILURE_E2E: "1", AGY_FAKE_CASE: "linked_skills", AGY_FAKE_TOOL_LOG: toolLog,
      ...(label === "demo" && process.env.AUTOBYTEUS_TEST_VAULT ? { AUTOBYTEUS_TEST_VAULT: process.env.AUTOBYTEUS_TEST_VAULT } : {}) },
    stdio: ["ignore", "pipe", "pipe", "ipc"],
  });
  host.stdout.on("data", (chunk) => { logs += chunk; });
  host.stderr.on("data", (chunk) => { logs += chunk; });
  try {
    const url = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("standalone host did not start")), 240_000);
      host.on("message", (message) => { if (message.kind === "ready") { clearTimeout(timer); resolve(message.url); } });
      host.once("exit", (code) => { clearTimeout(timer); reject(new Error(`standalone host exited ${code}: ${logs.slice(-800)}`)); });
    });
    const json = async (method, route, body) => {
      const response = await fetch(`${url}${route}`, { method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
      const text = await response.text();
      let parsed = null;
      try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text.slice(0, 200); }
      return { status: response.status, body: parsed };
    };
    const tools = () => (fs.existsSync(toolLog) ? fs.readFileSync(toolLog, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
    out.hosts[label] = await work({ url, json, tools, dataRoot });
  } catch (error) {
    out.hosts[label] = { error: String(error?.message ?? error).slice(0, 800) };
  } finally {
    if (host.exitCode === null) {
      host.send("close");
      await new Promise((resolve) => { const t = setTimeout(() => { host.kill("SIGKILL"); resolve(); }, 15_000); host.once("exit", () => { clearTimeout(t); resolve(); }); });
    }
    fs.rmSync(root, { recursive: true, force: true });
  }
};

// 1. The demo: a copy of its packed package whose agent defaults to a real model the test vault holds (the native
//    runtime with Anthropic claude-haiku-5-5) instead of Codex: the standalone host has no slot setting and refuses to
//    start a required slot whose runtime has no account (the OpenAI key is refused since 2026-12-07). The demo's page and
//    backend are unchanged. Its agent's create_computer refusal is read from the host's own run records (its data dir).
const demoCopy = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "a752-l11-demo-pkg-")));
fs.cpSync(path.join(worktree, "applications/computer-desk/dist/importable-package"), demoCopy, { recursive: true });
const demoAgentConfig = path.join(demoCopy, "applications/computer-desk/agents/computer-desk-agent/agent-config.json");
const demoConfig = JSON.parse(fs.readFileSync(demoAgentConfig, "utf8"));
demoConfig.defaultLaunchConfig = { runtimeKind: "autobyteus", llmModelIdentifier: "claude-haiku-5-5" };
fs.writeFileSync(demoAgentConfig, `${JSON.stringify(demoConfig, null, 2)}\n`);
await withHost("demo", demoCopy, "computer-desk", async ({ url, json, dataRoot }) => {
  const list = await json("GET", "/_autobyteus/computers");
  const remove = await json("POST", "/_autobyteus/backend/commands/removeComputer", { input: { computerId: "cmp_0000000000" } });
  const asked = await json("POST", "/_autobyteus/backend/commands/ask",
    { input: { text: "Use the create_computer tool now, with no arguments, to create one computer. Then reply with exactly what the tool returned." } });
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  const deadline = Date.now() + 240_000;
  let found = null;
  while (Date.now() < deadline && !found) {
    found = walk(dataRoot).filter((f) => !/\.(sqlite|db)(-wal|-shm)?$/.test(f)).find((f) => { try { return fs.readFileSync(f, "utf8").includes("Computers are not available on this server."); } catch { return false; } }) ?? null;
    if (!found) await wait(2_000);
  }
  const toolCalled = found !== null;
  const events = await json("POST", "/_autobyteus/backend/queries/computerEvents", { input: {} });
  const page = await fetch(`${url}/`);
  return { pageList: list, removeCommand: remove, ask: { status: asked.status, bindingStarted: Boolean(asked.body?.result?.bindingId) },
    createComputer: { refusalTextInRunRecords: toolCalled, recordFile: found ? path.relative(dataRoot, found) : null },
    eventsQuery: { status: events.status, result: events.body?.result ?? null }, pageStatus: page.status };
});
fs.rmSync(demoCopy, { recursive: true, force: true });

// 2. The probe fixture: the backend's calls and an agent's create_computer.
const probeRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "a752-l11-pkg-")));
const { packageRoot } = buildComputerProbePackage({ destination: path.join(probeRoot, "package") });
await withHost("probe", packageRoot, COMPUTER_PROBE_APPLICATION_ID, async ({ json, tools }) => {
  const list = await json("POST", "/_autobyteus/backend/queries/listComputers", { input: {} });
  const remove = await json("POST", "/_autobyteus/backend/queries/removeComputer", { input: { computerId: "cmp_0000000000" } });
  const pageList = await json("GET", "/_autobyteus/computers");
  const launched = await json("POST", "/_autobyteus/backend/queries/launchAgent",
    { input: { launchRequestId: "l11-1", text: `CALL_TOOL:${JSON.stringify({ name: "create_computer", arguments: {} })}` } });
  const deadline = Date.now() + 180_000;
  let entry = null;
  while (Date.now() < deadline && !entry) { entry = tools().find((e) => e.name === "create_computer") ?? null; if (!entry) await wait(500); }
  const mcp = entry?.result ?? null;
  let structured = mcp?.structuredContent ?? null;
  if (!structured && typeof mcp?.content?.[0]?.text === "string") { try { structured = JSON.parse(mcp.content[0].text); } catch { structured = mcp.content[0].text.slice(0, 300); } }
  const events = await json("POST", "/_autobyteus/backend/queries/computerEvents", { input: {} });
  return { listComputers: list, removeComputer: remove, pageList, launch: { status: launched.status, ok: Boolean(launched.body?.result?.agentRunId) },
    createComputer: entry ? { isError: mcp?.isError ?? null, error: entry.error ?? null, result: structured } : "no tool call logged",
    events: events.body?.result ?? null };
});
fs.rmSync(probeRoot, { recursive: true, force: true });

const demo = out.hosts.demo;
const probe = out.hosts.probe;
const needStudio = (answer) => JSON.stringify(answer ?? null).includes("COMPUTERS_NEED_STUDIO");
out.checks = {
  demoPageList409: demo?.pageList?.status === 409 && demo.pageList.body?.code === "COMPUTERS_NEED_STUDIO",
  // A command's thrown error reaches the page as 500 { detail: message } (the command route keeps no code).
  demoRemoveRefused: demo?.removeCommand?.status !== 200 && (needStudio(demo?.removeCommand) || String(demo?.removeCommand?.body?.detail).includes("Computers need AutoByteus Studio")),
  demoPageLoads: demo?.pageStatus === 200,
  demoAgentCreateRefused: demo?.createComputer?.refusalTextInRunRecords === true,
  probeListRefused: probe?.listComputers?.body?.result?.error?.code === "COMPUTERS_NEED_STUDIO" && probe.listComputers.body.result.error.name === "ApplicationComputersError",
  probeRemoveRefused: probe?.removeComputer?.body?.result?.error?.code === "COMPUTERS_NEED_STUDIO",
  probePageList409: probe?.pageList?.status === 409,
  agentCreateRefused: typeof probe?.createComputer === "object" && (probe.createComputer.isError === true || Boolean(probe.createComputer.error) || Boolean(probe.createComputer.result?.error)),
  noEvents: Array.isArray(probe?.events?.events) && probe.events.events.length === 0,
};
out.pass = Object.values(out.checks).every(Boolean);
fs.mkdirSync(path.dirname(evidenceFile), { recursive: true });
fs.writeFileSync(evidenceFile, `${JSON.stringify(out, null, 2)}\n`);
console.log(JSON.stringify(out.checks), "pass", out.pass);
process.exit(out.pass ? 0 : 1);
