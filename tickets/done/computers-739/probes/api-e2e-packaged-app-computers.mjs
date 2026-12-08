#!/usr/bin/env node
// autobyteus-739 API/E2E journey API-L08 (SCN-A5, AC-006, REQ-007; the packaged-app risks of the implementation handoff):
// the packaged desktop app of this commit (the fresh-start build's AutoByteus.app) in an isolated instance, its own data,
// the test vault. Value-free: no credential, setup code or key is printed or stored.
//
// 1. The staged server holds docker/system-level.json (server package.json `files`), equal to the source.
// 2. The embedded server's PATH (the packaged macOS server takes the login shell's) resolves `docker`.
// 3. A real native agent (Anthropic haiku through the test vault) calls create_computer {} in the app: the result is
//    recorded with its code. On the shipped pin (the old base, DEC-008) the plain computer is expected to fail its
//    readiness (COMPUTER_START_FAILED), not COMPUTER_DOCKER_UNAVAILABLE or COMPUTER_IMAGE_UNKNOWN.
// 4. With AUTOBYTEUS_COMPUTER_NODE_IMAGE set as a node setting (the local node image on the new base), the agent creates
//    a computer with AutoByteus; the user opens the run in the app's window, clicks Open computer on the tool card, the
//    Computers tab's tile connects through the embedded node's real /ws/computer-desktop; typing in View changes nothing
//    in the computer's Chromium; after switching to Control, the typed address opens there (read through CDP inside).
//    The agent then destroys it; the instance stops.
//
//   AUTOBYTEUS_TEST_VAULT=<dir> node api-e2e-packaged-app-computers.mjs --app=<AutoByteus.app> --node-image=<tag> --output-dir=<dir>
import { execFile, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";

const here = path.dirname(new URL(import.meta.url).pathname);
const worktree = path.resolve(here, "../../../..");
const WebSocket = createRequire(path.join(worktree, "autobyteus-server-ts", "package.json"))("ws");
const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const appArg = arg("app", null);
const app = appArg ? fs.realpathSync(appArg) : null;
const nodeImage = arg("node-image", null);
const outputDir = path.resolve(arg("output-dir", "/tmp/cmp739-packaged"));
if (!app || !nodeImage || !process.env.AUTOBYTEUS_TEST_VAULT) { console.error("usage: AUTOBYTEUS_TEST_VAULT=<dir> node … --app=<.app> --node-image=<tag>"); process.exit(2); }
fs.mkdirSync(outputDir, { recursive: true });
const t0 = Date.now();
const lines = [];
const log = (line) => { const text = `[${((Date.now() - t0) / 1000).toFixed(1)}s] ${line}`; lines.push(text); process.stdout.write(`${text}\n`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (label, fn, ms = 120_000, every = 500) => {
  const deadline = Date.now() + ms; let last;
  while (Date.now() < deadline) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(every); }
  throw new Error(`timed out: ${label}${last ? ` (${String(last.message ?? last).slice(0, 200)})` : ""}`);
};
const sh = (cmd, args, opts = {}) => new Promise((resolve) => execFile(cmd, args, { maxBuffer: 32 * 1024 * 1024, ...opts },
  (e, out, err) => resolve({ code: e ? (e.code ?? 1) : 0, stdout: String(out), stderr: String(err) })));
const summary = { startedAt: new Date().toISOString(), app, nodeImage, result: "Fail", checks: {}, error: null };
let instance = null;
let dataRoot = null;
let credential = null;
const createdComputers = new Set();

try {
  // 1. The staged pin.
  const staged = path.join(app, "Contents/Resources/server/docker/system-level.json");
  summary.checks.stagedSystemLevel = { present: fs.existsSync(staged),
    equalToSource: fs.existsSync(staged) && fs.readFileSync(staged, "utf8") === fs.readFileSync(path.join(worktree, "autobyteus-server-ts/docker/system-level.json"), "utf8") };
  log(`staged system-level.json: ${JSON.stringify(summary.checks.stagedSystemLevel)}`);

  // The instance.
  // A short data root of this probe's own: the node's control socket path must stay under 104 bytes.
  dataRoot = fs.realpathSync(fs.mkdtempSync("/tmp/i739-"));
  const started = await sh("pnpm", ["--dir", worktree, "--silent", "isolated-app", "start", "--app", app, "--data-root", dataRoot], { env: { ...process.env } });
  const startJson = JSON.parse(started.stdout.trim());
  if (!startJson.ok) throw new Error(`isolated start: ${JSON.stringify(startJson.error).slice(0, 400)}`);
  instance = startJson.result;
  log(`instance ${instance.instanceId} server ${instance.backendUrl} control ${instance.controlPort}`);
  const serverData = path.join(instance.dataRoot, "server-data");

  // 2. The embedded server's PATH.
  const ps = await sh("ps", ["-axww", "-o", "pid=,command="]);
  const serverLine = ps.stdout.split("\n").find((l) => l.includes(`${app}/Contents/Resources/server/dist/app.js --port ${instance.serverPort}`));
  const serverPid = serverLine ? serverLine.trim().split(/\s+/)[0] : null;
  const environment = serverPid ? (await sh("ps", ["-wwE", "-p", serverPid, "-o", "command="])).stdout : "";
  const pathValue = / PATH=([^ ]+)/.exec(environment)?.[1] ?? null;
  const dockerDirs = (pathValue ?? "").split(":").filter((d) => d && fs.existsSync(path.join(d, "docker")));
  summary.checks.serverPath = { serverProcessFound: Boolean(serverLine), pathHasDockerIn: dockerDirs };
  log(`embedded server PATH resolves docker in: ${dockerDirs.join(", ") || "none"}`);

  // An owner credential for this probe (a setup code from the node's own CLI, exchanged; memory only).
  // The node's local control socket (what `node-access-cli.js access-code` asks), through the packaged server's own client.
  const { requestAccessCodeParts } = await import(path.join(app, "Contents/Resources/server/dist/node-access/services/local-control-socket.js"));
  const code = (await requestAccessCodeParts(serverData)).setupCode;
  const issued = await (await fetch(`${instance.backendUrl}/rest/node-access/setup-exchanges`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ setupCode: code, desktopName: "api739 probe" }) })).json();
  credential = issued.credential;
  if (typeof credential !== "string") throw new Error("no owner credential from the setup exchange");
  const gql = async (query, variables = {}) => {
    const body = await (await fetch(`${instance.backendUrl}/graphql`, { method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${credential}` }, body: JSON.stringify({ query, variables }) })).json();
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((e) => e.message).join("; ").slice(0, 300)}`);
    return body.data;
  };
  await gql("mutation($k: String!, $v: String!) { updateServerSetting(key: $k, value: $v) }", { k: "AUTOBYTEUS_COMPUTER_NODE_IMAGE", v: nodeImage });

  // The agent: native Anthropic haiku with the three tools, in a fresh workspace.
  const models = (await gql("mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }",
    { p: "ANTHROPIC", r: "autobyteus" })).ensureProviderModelCatalog.llmModels;
  const model = (models.find((m) => /haiku/i.test(m.modelIdentifier)) ?? models[0]).modelIdentifier;
  const workspace = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "api739-packaged-ws-")));
  const pkg = path.join(workspace, "package");
  fs.mkdirSync(path.join(pkg, "agents", "helper"), { recursive: true });
  fs.writeFileSync(path.join(pkg, "agents", "helper", "agent.md"), "---\nname: Helper\ndescription: Helps.\ncategory: test\nrole: worker\n---\n\nHelp briefly.\n");
  fs.writeFileSync(path.join(pkg, "agents", "helper", "agent-config.json"), JSON.stringify({ toolNames: [], skillNames: [] }));
  const def = (await gql("mutation($i: CreateAgentDefinitionInput!) { createAgentDefinition(input: $i) { id } }", { i: {
    name: "Computer User", role: "assistant", description: "Uses computers.", instructions: "Do exactly what you are asked with your tools, then answer in one line.",
    category: "test", toolNames: ["create_computer", "run_in_computer", "destroy_computer"], skillNames: [] } })).createAgentDefinition.id;
  const run = (await gql("mutation($i: CreateAgentRunInput!) { createAgentRun(input: $i) { success message runId } }", { i: {
    agentDefinitionId: def, workspaceRootPath: workspace, llmModelIdentifier: model, autoExecuteTools: true, runtimeKind: "autobyteus", llmConfig: null } })).createAgentRun;
  if (!run.success) throw new Error(run.message);
  const runId = run.runId;
  const turn = async (content, ms = 400_000) => {
    const frames = [];
    const ws = new WebSocket(`${instance.backendUrl.replace("http", "ws")}/ws/agent/${runId}?access_token=${encodeURIComponent(credential)}`);
    ws.on("message", (d) => { try { frames.push(JSON.parse(String(d))); } catch { /* not a frame */ } });
    await new Promise((resolve, reject) => { ws.once("open", resolve); ws.once("error", reject); });
    const id = `probe-${randomUUID()}`;
    ws.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { message_id: id, dedupe_key: `agent_run_input:probe:${id}`, context_file_paths: [], image_urls: [], content } }));
    await until("turn", () => frames.some((f) => f.type === "TURN_COMPLETED" || (f.type === "ERROR" && f.payload?.error_effect !== "diagnostic")), ms, 500);
    ws.close();
    return frames;
  };
  const records = () => { const f = path.join(serverData, "computers", "computers.json"); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")).computers ?? [] : []; };

  // 3. A plain computer on the shipped pin.
  const plainStarted = Date.now();
  const plainFrames = await turn("Call create_computer with no arguments ({}). Then tell me the computerId, or the error code if it refused.");
  const plainText = JSON.stringify(plainFrames);
  const plainCodes = [...new Set(plainText.match(/COMPUTER_[A-Z_]+/g) ?? [])];
  for (const r of records()) createdComputers.add(r.computerId);
  summary.checks.plainOnShippedPin = { codes: plainCodes, seconds: Math.round((Date.now() - plainStarted) / 1000), recordsAfter: records().length,
    dockerUnavailable: plainCodes.includes("COMPUTER_DOCKER_UNAVAILABLE"), imageUnknown: plainCodes.includes("COMPUTER_IMAGE_UNKNOWN") };
  log(`plain computer on the shipped pin: ${JSON.stringify(summary.checks.plainOnShippedPin)}`);

  // 4. A computer with AutoByteus, then the user's journey in the app's window.
  await turn(`Call create_computer with exactly these arguments: {"autobyteus": {"agentPackages": ["${pkg}"]}}. Then tell me the computerId.`);
  const nodeRecord = await until("the computer with AutoByteus ready", () => records().find((r) => r.node && r.state === "ready"), 180_000, 2_000);
  createdComputers.add(nodeRecord.computerId);
  const container = `autobyteus-${nodeRecord.computerId}`;
  log(`computer with AutoByteus ${nodeRecord.computerId} ready`);
  const tabUrls = async () => { const r = await sh("docker", ["exec", container, "curl", "-s", "-m", "5", "http://127.0.0.1:9222/json/list"]); try { return JSON.parse(r.stdout).map((t) => t.url); } catch { return []; } };

  // The app's window over raw CDP (the packaged window offers no Browser domain).
  const targets = await (await fetch(`http://127.0.0.1:${instance.controlPort}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === "page" && /renderer\/index\.html/.test(t.url));
  if (!pageTarget) throw new Error(`no renderer page among ${targets.length} targets`);
  const cdp = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((r) => cdp.once("open", r));
  let nextId = 1; const pending = new Map();
  cdp.on("message", (d) => { const m = JSON.parse(String(d)); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const send = (method, params = {}) => new Promise((resolve) => { const id = nextId++; pending.set(id, resolve); cdp.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true })).result?.result?.value;
  const shot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }); if (r.result?.data) fs.writeFileSync(path.join(outputDir, `API-L08-${name}.png`), Buffer.from(r.result.data, "base64")); };
  const mouseClick = async (x, y) => { for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); };
  const KEYS = { ".": ["Period", 190], "/": ["Slash", 191] };
  const typeText = async (text) => {
    for (const ch of text) {
      const [code, vk] = /[a-z]/.test(ch) ? [`Key${ch.toUpperCase()}`, ch.toUpperCase().charCodeAt(0)] : /[0-9]/.test(ch) ? [`Digit${ch}`, ch.charCodeAt(0)] : KEYS[ch];
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: ch, code, text: ch, windowsVirtualKeyCode: vk });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: ch, code, windowsVirtualKeyCode: vk });
      await sleep(30);
    }
  };
  const key = async (k, code, vk, modifiers = 0) => {
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers });
  };
  const ctrlL = async () => {
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Control", code: "ControlLeft", windowsVirtualKeyCode: 17, modifiers: 2 });
    await key("l", "KeyL", 76, 2);
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Control", code: "ControlLeft", windowsVirtualKeyCode: 17 });
  };
  // Open the run as a user does: the workspace row once, then its agent row once, then the run's row.
  const runRow = `[data-test="workspace-agent-run-row"][data-run-id="${runId}"]`;
  const has = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}) !== null`);
  const click = (selector) => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return false; e.scrollIntoView(); e.click(); return true; })()`);
  try {
    if (!(await has(runRow)) && !(await has('[data-test="workspace-agent-row"]'))) await click('[data-test="workspace-row"][aria-expanded="false"] > button');
    await until("the agent row or the run row", async () => (await has(runRow)) || (await has('[data-test="workspace-agent-row"]')), 30_000, 500);
    if (!(await has(runRow))) await click('[data-test="workspace-agent-row"][aria-expanded="false"]');
    await until("the run's row", () => has(runRow), 30_000, 500);
    await click(runRow);
  } catch (error) {
    const dom = await evaluate(`({ href: location.href, markers: [...new Set([...document.querySelectorAll('[data-test],[data-testid]')].map((e) => e.getAttribute('data-test') ?? e.getAttribute('data-testid')))].slice(0, 120),
      runRows: [...document.querySelectorAll('[data-run-id]')].map((e) => e.getAttribute('data-test')).slice(0, 20), text: document.body.innerText.slice(0, 1500) })`);
    fs.writeFileSync(path.join(outputDir, "API-L08-dom-at-run-row-timeout.json"), JSON.stringify(dom, null, 2).replaceAll(runId, "<runId>"));
    await shot("run-row-timeout");
    throw error;
  }
  await until("the Open computer button", () => evaluate(`document.querySelectorAll('[data-testid="tool-card-open-computer"]').length > 0`), 60_000, 1_000);
  const openButtons = await evaluate(`document.querySelectorAll('[data-testid="tool-card-open-computer"]').length`);
  await evaluate(`(() => { const b = [...document.querySelectorAll('[data-testid="tool-card-open-computer"]')].at(-1); b.scrollIntoView(); b.click(); return true; })()`);
  await until("the tile connected", () => evaluate(`(() => { const t = [...document.querySelectorAll('[data-testid="desktop-tile"]')].find((e) => e.textContent.includes('${nodeRecord.computerId}'));
    const c = t?.querySelector('canvas'); return Boolean(t && c && c.width > 200 && t.querySelector('[data-testid="desktop-tile-mode"]')); })()`), 60_000, 1_000);
  await sleep(2_000);
  await shot("tile-connected-view");
  const tileState = await evaluate(`(() => { const t = [...document.querySelectorAll('[data-testid="desktop-tile"]')].find((e) => e.textContent.includes('${nodeRecord.computerId}'));
    const r = t.querySelector('canvas').getBoundingClientRect(); return { status: t.querySelector('[data-testid="desktop-tile-status"]').textContent.trim(),
    mode: t.querySelector('[data-testid="desktop-tile-mode"]').textContent.trim(), canvas: { x: r.x, y: r.y, w: r.width, h: r.height },
    tabActive: document.querySelector('[data-testid="computers-panel"]') !== null }; })()`);
  log(`tile: ${JSON.stringify(tileState)}`);
  const typeAddress = async (address) => {
    // Inside the computer's Chromium window (the left half of its screen), then Ctrl+L, the address, Enter.
    await mouseClick(tileState.canvas.x + tileState.canvas.w / 4, tileState.canvas.y + tileState.canvas.h / 2);
    await sleep(400); await ctrlL(); await sleep(500); await typeText(address); await key("Enter", "Enter", 13); await sleep(4_000);
  };
  await typeAddress("example.com/cmp739view");
  const afterView = await tabUrls();
  await evaluate(`(() => { const t = [...document.querySelectorAll('[data-testid="desktop-tile"]')].find((e) => e.textContent.includes('${nodeRecord.computerId}')); t.querySelector('[data-testid="desktop-tile-mode"]').click(); return true; })()`);
  await sleep(4_000);
  const controlState = await evaluate(`(() => { const t = [...document.querySelectorAll('[data-testid="desktop-tile"]')].find((e) => e.textContent.includes('${nodeRecord.computerId}'));
    return { status: t.querySelector('[data-testid="desktop-tile-status"]').textContent.trim(), mode: t.querySelector('[data-testid="desktop-tile-mode"]').textContent.trim() }; })()`);
  await typeAddress("example.com/cmp739control");
  const afterControl = await tabUrls();
  await shot("tile-control-typed");
  summary.checks.journey = { openComputerButtons: openButtons, tileInView: tileState, tileInControl: controlState,
    viewTypingReached: afterView.some((u) => u.includes("cmp739view")), controlTypingReached: afterControl.some((u) => u.includes("cmp739control")),
    afterView, afterControl };
  log(`journey: ${JSON.stringify({ ...summary.checks.journey, afterView: undefined, afterControl: undefined })}`);
  cdp.close();

  // The agent destroys its computers.
  await turn(`Call destroy_computer for computerId ${nodeRecord.computerId}. Then answer done.`);
  await until("the computer removed", () => !records().some((r) => r.computerId === nodeRecord.computerId), 120_000, 2_000).catch(() => undefined);
  summary.checks.destroyed = !records().some((r) => r.computerId === nodeRecord.computerId);
  const c = summary.checks;
  summary.result = c.stagedSystemLevel.present && c.stagedSystemLevel.equalToSource && c.serverPath.pathHasDockerIn.length > 0
    && !c.plainOnShippedPin.dockerUnavailable && !c.plainOnShippedPin.imageUnknown
    && c.journey.openComputerButtons > 0 && !c.journey.viewTypingReached && c.journey.controlTypingReached && c.destroyed ? "Pass" : "Fail";
  log(`result ${summary.result}`);
} catch (error) {
  summary.error = error instanceof Error ? error.message : String(error);
  log(`FAILED: ${summary.error}`);
} finally {
  for (const id of createdComputers) await sh("docker", ["rm", "-f", "-v", `autobyteus-${id}`]);
  if (instance) {
    const stopped = await sh("pnpm", ["--dir", worktree, "--silent", "isolated-app", "stop", instance.instanceId]);
    try { const j = JSON.parse(stopped.stdout.trim()); summary.stop = { ok: j.ok, wasRunning: j.result?.wasRunning, dataRootRemoved: j.result?.dataRootRemoved }; } catch { summary.stop = stopped.stdout.slice(0, 300); }
  }
  if (dataRoot) fs.rmSync(dataRoot, { recursive: true, force: true });
  summary.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(outputDir, "API-L08-packaged-app-computers.json"), `${JSON.stringify(summary, null, 2)}\n`);
  fs.writeFileSync(path.join(outputDir, "API-L08-packaged-app-computers.log"), `${lines.join("\n")}\n`);
  process.exit(summary.result === "Pass" ? 0 : 1);
}
