#!/usr/bin/env node
// autobyteus-739 delivery recheck (design Change Sequence step 11): the packaged desktop app built from the pinned
// commit, in an isolated instance with its own data and the test vault. Adapted from api-e2e-packaged-app-computers.mjs,
// whose plain computer failed on the old pin. Value-free: no credential, setup code or key is printed or stored.
// 1. The staged docker/system-level.json equals the source.
// 2. A real native agent calls create_computer {}: a plain computer becomes ready, from the pinned published image.
// 3. The user's journey: Open computer, the tile connects, View typing does not reach, Control typing opens the address.
// 4. The agent destroys it; the instance stops.
//
//   AUTOBYTEUS_TEST_VAULT=<dir> node delivery-plain-computer-recheck.mjs --app=<AutoByteus.app> --output-dir=<dir>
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
const outputDir = path.resolve(arg("output-dir", "/tmp/del739/probe-out"));
if (!app || !process.env.AUTOBYTEUS_TEST_VAULT) { console.error("usage: AUTOBYTEUS_TEST_VAULT=<dir> node … --app=<.app>"); process.exit(2); }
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
const summary = { startedAt: new Date().toISOString(), app, result: "Fail", checks: {}, error: null };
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
  dataRoot = fs.realpathSync(fs.mkdtempSync("/tmp/del739i-"));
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
    body: JSON.stringify({ setupCode: code, desktopName: "del739 probe" }) })).json();
  credential = issued.credential;
  if (typeof credential !== "string") throw new Error("no owner credential from the setup exchange");
  const gql = async (query, variables = {}) => {
    const body = await (await fetch(`${instance.backendUrl}/graphql`, { method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${credential}` }, body: JSON.stringify({ query, variables }) })).json();
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((e) => e.message).join("; ").slice(0, 300)}`);
    return body.data;
  };

  // The agent: native Anthropic haiku with the three tools, in a fresh workspace.
  const models = (await gql("mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }",
    { p: "ANTHROPIC", r: "autobyteus" })).ensureProviderModelCatalog.llmModels;
  const model = (models.find((m) => /haiku/i.test(m.modelIdentifier)) ?? models[0]).modelIdentifier;
  const workspace = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "del739-ws-")));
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

  // 2. A plain computer on the pinned published image.
  const pin = JSON.parse(fs.readFileSync(path.join(worktree, "autobyteus-server-ts/docker/system-level.json"), "utf8")).baseImages.default;
  const plainStarted = Date.now();
  const plainFrames = await turn("Call create_computer with no arguments ({}). Then tell me the computerId, or the error code if it refused.", 1_200_000);
  // The tool's own description names COMPUTER_NOT_FOUND (computer-tool-contract.ts); that sentence is not a refusal.
  const DESCRIPTION_SENTENCE = "gives COMPUTER_NOT_FOUND: create a new one";
  const framesNamingNotFound = plainFrames.filter((f) => JSON.stringify(f).includes("COMPUTER_NOT_FOUND")).map((f) => f.type);
  const plainCodes = [...new Set(JSON.stringify(plainFrames).replaceAll(DESCRIPTION_SENTENCE, "").match(/COMPUTER_[A-Z_]+/g) ?? [])];
  const record = await until("the plain computer ready", () => records().find((r) => !r.node && r.state === "ready"), 60_000, 2_000);
  createdComputers.add(record.computerId);
  const container = `autobyteus-${record.computerId}`;
  const image = (await sh("docker", ["inspect", container, "--format", "{{.Config.Image}}"])).stdout.trim();
  summary.checks.plain = { codes: plainCodes, framesNamingNotFound, secondsIncludingModelAndPull: Math.round((Date.now() - plainStarted) / 1000), state: record.state,
    image, imageIsThePin: image === `autobyteus/chrome-vnc@${pin}` };
  log(`plain computer: ${JSON.stringify(summary.checks.plain)}`);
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
  const shot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }); if (r.result?.data) fs.writeFileSync(path.join(outputDir, `step11-${name}.png`), Buffer.from(r.result.data, "base64")); };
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
    fs.writeFileSync(path.join(outputDir, "step11-dom-at-run-row-timeout.json"), JSON.stringify(dom, null, 2).replaceAll(runId, "<runId>"));
    await shot("run-row-timeout");
    throw error;
  }
  await until("the Open computer button", () => evaluate(`document.querySelectorAll('[data-testid="tool-card-open-computer"]').length > 0`), 60_000, 1_000);
  const openButtons = await evaluate(`document.querySelectorAll('[data-testid="tool-card-open-computer"]').length`);
  await evaluate(`(() => { const b = [...document.querySelectorAll('[data-testid="tool-card-open-computer"]')].at(-1); b.scrollIntoView(); b.click(); return true; })()`);
  await until("the tile connected", () => evaluate(`(() => { const t = [...document.querySelectorAll('[data-testid="desktop-tile"]')].find((e) => e.textContent.includes('${record.computerId}'));
    const c = t?.querySelector('canvas'); return Boolean(t && c && c.width > 200 && t.querySelector('[data-testid="desktop-tile-mode"]')); })()`), 60_000, 1_000);
  await sleep(2_000);
  await shot("tile-connected-view");
  const tileState = await evaluate(`(() => { const t = [...document.querySelectorAll('[data-testid="desktop-tile"]')].find((e) => e.textContent.includes('${record.computerId}'));
    const r = t.querySelector('canvas').getBoundingClientRect(); return { status: t.querySelector('[data-testid="desktop-tile-status"]').textContent.trim(),
    mode: t.querySelector('[data-testid="desktop-tile-mode"]').textContent.trim(), canvas: { x: r.x, y: r.y, w: r.width, h: r.height },
    tabActive: document.querySelector('[data-testid="computers-panel"]') !== null }; })()`);
  log(`tile: ${JSON.stringify(tileState)}`);
  const typeAddress = async (address) => {
    // Inside the computer's Chromium window (the left half of its screen), then Ctrl+L, the address, Enter.
    await mouseClick(tileState.canvas.x + tileState.canvas.w / 4, tileState.canvas.y + tileState.canvas.h / 2);
    await sleep(400); await ctrlL(); await sleep(500); await typeText(address); await key("Enter", "Enter", 13); await sleep(4_000);
  };
  await typeAddress("example.com/del739view");
  const afterView = await tabUrls();
  await evaluate(`(() => { const t = [...document.querySelectorAll('[data-testid="desktop-tile"]')].find((e) => e.textContent.includes('${record.computerId}')); t.querySelector('[data-testid="desktop-tile-mode"]').click(); return true; })()`);
  await sleep(4_000);
  const controlState = await evaluate(`(() => { const t = [...document.querySelectorAll('[data-testid="desktop-tile"]')].find((e) => e.textContent.includes('${record.computerId}'));
    return { status: t.querySelector('[data-testid="desktop-tile-status"]').textContent.trim(), mode: t.querySelector('[data-testid="desktop-tile-mode"]').textContent.trim() }; })()`);
  await typeAddress("example.com/del739control");
  const afterControl = await tabUrls();
  await shot("tile-control-typed");
  summary.checks.journey = { openComputerButtons: openButtons, tileInView: tileState, tileInControl: controlState,
    viewTypingReached: afterView.some((u) => u.includes("del739view")), controlTypingReached: afterControl.some((u) => u.includes("del739control")),
    afterView, afterControl };
  log(`journey: ${JSON.stringify({ ...summary.checks.journey, afterView: undefined, afterControl: undefined })}`);
  cdp.close();

  // The agent destroys its computers.
  await turn(`Call destroy_computer for computerId ${record.computerId}. Then answer done.`);
  await until("the computer removed", () => !records().some((r) => r.computerId === record.computerId), 120_000, 2_000).catch(() => undefined);
  summary.checks.destroyed = !records().some((r) => r.computerId === record.computerId);
  const c = summary.checks;
  summary.result = c.stagedSystemLevel.present && c.stagedSystemLevel.equalToSource && c.serverPath.pathHasDockerIn.length > 0
    && c.plain.codes.length === 0 && c.plain.state === "ready" && c.plain.imageIsThePin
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
  fs.writeFileSync(path.join(outputDir, "step11-packaged-app-computers.json"), `${JSON.stringify(summary, null, 2)}\n`);
  fs.writeFileSync(path.join(outputDir, "step11-packaged-app-computers.log"), `${lines.join("\n")}\n`);
  process.exit(summary.result === "Pass" ? 0 : 1);
}
