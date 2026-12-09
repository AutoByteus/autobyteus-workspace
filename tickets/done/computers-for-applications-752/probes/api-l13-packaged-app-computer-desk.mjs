#!/usr/bin/env node
// autobyteus-752 API/E2E journey API-L13 (SCN-001, SCN-002, SCN-010; AC-001..AC-004 in real Studio): the demo
// `applications/computer-desk` in the packaged desktop app of this commit (the fresh-start build's AutoByteus.app), in an
// isolated instance with its own data and the test vault. Driven like a user through the app's window (raw CDP):
// 1. Import the demo's packed package; set its agent to a real model (Anthropic haiku through the test vault, the native
//    runtime: the demo's default Codex model needs the OpenAI key, refused since 2026-12-07); open it; Enter.
// 2. In the page (the real sandboxed iframe with its page token): ask the agent to create a computer. The page lists it
//    (`computers.list()`), the events list shows `ready`.
// 3. Show: the SDK's screen view connects over the embedded node's page route. Typing an address in View changes nothing
//    in the computer's Chromium; after Control, the typed address opens there (read through CDP inside the container).
// 4. Remove: the computer goes; the events list shows `removed (removed_by_application)`; the list is empty.
// Value-free: no credential, setup code or key is printed or stored.
//
//   AUTOBYTEUS_TEST_VAULT=<dir> node api-l13-packaged-app-computer-desk.mjs --app=<AutoByteus.app> --package=<computer-desk importable package> --output-dir=<dir>
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const here = path.dirname(new URL(import.meta.url).pathname);
const worktree = path.resolve(here, "../../../..");
const WebSocket = createRequire(path.join(worktree, "autobyteus-server-ts", "package.json"))("ws");
const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const app = arg("app", null) ? fs.realpathSync(arg("app")) : null;
const packageRoot = arg("package", null) ? fs.realpathSync(arg("package")) : null;
const outputDir = path.resolve(arg("output-dir", "/tmp/a752-l13"));
if (!app || !packageRoot || !process.env.AUTOBYTEUS_TEST_VAULT) { console.error("usage: AUTOBYTEUS_TEST_VAULT=<dir> node … --app=<.app> --package=<dir>"); process.exit(2); }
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
const summary = { startedAt: new Date().toISOString(), app, packageRoot, result: "Fail", checks: {}, error: null };
let instance = null;
let dataRoot = null;
let serverData = null;
const records = () => { const f = path.join(serverData, "computers", "computers.json"); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")).computers ?? [] : []; };
const seen = new Set();

try {
  dataRoot = fs.realpathSync(fs.mkdtempSync("/tmp/i752-"));
  const started = await sh("pnpm", ["--dir", worktree, "--silent", "isolated-app", "start", "--app", app, "--data-root", dataRoot], { env: { ...process.env } });
  const startJson = JSON.parse(started.stdout.trim());
  if (!startJson.ok) throw new Error(`isolated start: ${JSON.stringify(startJson.error).slice(0, 400)}`);
  instance = startJson.result;
  log(`instance ${instance.instanceId} server ${instance.backendUrl} control ${instance.controlPort}`);
  serverData = path.join(instance.dataRoot, "server-data");

  const { requestAccessCodeParts } = await import(path.join(app, "Contents/Resources/server/dist/node-access/services/local-control-socket.js"));
  const code = (await requestAccessCodeParts(serverData)).setupCode;
  const issued = await (await fetch(`${instance.backendUrl}/rest/node-access/setup-exchanges`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ setupCode: code, desktopName: "api752 probe" }) })).json();
  const credential = issued.credential;
  if (typeof credential !== "string") throw new Error("no owner credential from the setup exchange");
  const auth = { authorization: `Bearer ${credential}` };
  const gql = async (query, variables = {}) => {
    const body = await (await fetch(`${instance.backendUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json", ...auth }, body: JSON.stringify({ query, variables }) })).json();
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((e) => e.message).join("; ").slice(0, 300)}`);
    return body.data;
  };
  const rest = async (method, route, body) => {
    const response = await fetch(`${instance.backendUrl}/rest${route}`, { method, headers: { ...auth, ...(body === undefined ? {} : { "content-type": "application/json" }) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await response.text();
    try { return { status: response.status, body: text ? JSON.parse(text) : null }; } catch { return { status: response.status, body: text.slice(0, 300) }; }
  };

  // 1. Import, the model, Enter.
  const before = new Set((await gql("{ listApplications { id } }")).listApplications.map((a) => a.id));
  await gql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }", { input: { sourceKind: "LOCAL_PATH", source: packageRoot } });
  const application = (await gql("{ listApplications { id localApplicationId name } }")).listApplications.find((a) => !before.has(a.id));
  if (!application) throw new Error("the demo was not imported");
  const models = (await gql("mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }",
    { p: "ANTHROPIC", r: "autobyteus" })).ensureProviderModelCatalog.llmModels;
  const model = (models.find((m) => /haiku/i.test(m.modelIdentifier)) ?? models[0]).modelIdentifier;
  const configured = await rest("PUT", `/applications/${encodeURIComponent(application.id)}/execution-resource-configurations/deskAgent`, {
    executionResourceRef: { source: "bundle", kind: "AGENT", localId: "computer-desk-agent" },
    launchOverride: { kind: "AGENT", runtimeKind: "autobyteus", llmModelIdentifier: model },
  });
  summary.checks.setup = { application: application.localApplicationId, model, configured: configured.status, readiness: configured.body?.readiness ?? null };
  log(`setup: ${JSON.stringify(summary.checks.setup)}`);
  if (configured.status !== 200) throw new Error(`slot configuration: ${JSON.stringify(configured.body).slice(0, 300)}`);

  // The app's window over raw CDP.
  const targets = await (await fetch(`http://127.0.0.1:${instance.controlPort}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === "page" && /renderer\/index\.html/.test(t.url));
  if (!pageTarget) throw new Error(`no renderer page among ${targets.length} targets`);
  const cdp = new WebSocket(pageTarget.webSocketDebuggerUrl, { perMessageDeflate: false });
  await new Promise((r) => cdp.once("open", r));
  let nextId = 1; const pending = new Map(); const sessions = new Map();
  cdp.on("message", (d) => {
    const m = JSON.parse(String(d));
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Target.attachedToTarget") sessions.set(m.params.targetInfo.url, m.params.sessionId);
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve) => { const id = nextId++; pending.set(id, resolve); cdp.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const evaluate = async (expression, extra = {}) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true, ...extra.params }, extra.sessionId);
    if (r.result?.exceptionDetails) throw new Error(`evaluate: ${JSON.stringify(r.result.exceptionDetails).slice(0, 300)}`);
    return r.result?.result?.value;
  };
  const shot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }); if (r.result?.data) fs.writeFileSync(path.join(outputDir, `API-L13-${name}.png`), Buffer.from(r.result.data, "base64")); };
  const mouseClick = async (x, y) => { for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); };
  const KEYS = { ".": ["Period", 190], "/": ["Slash", 191], ":": ["Semicolon", 186] };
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

  // Open the application as a user does and Enter.
  await evaluate(`(() => { location.hash = ${JSON.stringify(`#/applications/${encodeURIComponent(application.id)}`)}; return true; })()`);
  await until("the Enter button", () => evaluate(`(() => { const b = document.querySelector('[data-testid="application-page-enter"]'); return Boolean(b && !b.disabled); })()`), 60_000, 1_000);
  await evaluate(`document.querySelector('[data-testid="application-page-enter"]').click(), true`);
  await until("the application's iframe", () => evaluate(`document.querySelector('iframe[sandbox]')?.src?.includes('/application-pages/') ?? false`), 90_000, 1_000);
  await sleep(3_000);
  await shot("entered");

  // A context inside the page's iframe: an out-of-process frame through auto-attach, else an isolated world in the frame.
  await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
  await sleep(1_000);
  let frameSession = [...sessions.entries()].find(([url]) => url.includes("/application-pages/"))?.[1] ?? null;
  let frameContext = null;
  if (frameSession) {
    await send("Runtime.enable", {}, frameSession);
  } else {
    const tree = (await send("Page.getFrameTree")).result.frameTree;
    const frames = [];
    const walk = (node) => { frames.push(node.frame); for (const child of node.childFrames ?? []) walk(child); };
    walk(tree);
    const frame = frames.find((f) => String(f.url).includes("/application-pages/"));
    if (!frame) throw new Error(`no application frame among ${frames.map((f) => f.url).join(", ").slice(0, 300)}`);
    frameContext = (await send("Page.createIsolatedWorld", { frameId: frame.id, worldName: "api752", grantUniveralAccess: true })).result.executionContextId;
  }
  summary.checks.frameAccess = frameSession ? "out-of-process frame" : "isolated world";
  const inPage = (expression) => evaluate(expression, frameSession ? { sessionId: frameSession } : { params: { contextId: frameContext } });
  await until("the demo's page rendered", () => inPage(`document.querySelector('[data-ask] textarea') !== null`), 60_000, 1_000);

  // 2. Ask the agent.
  const prompt = "Use the create_computer tool now with no arguments ({}), to create one computer. Do not destroy it. Then reply with its computerId only.";
  await inPage(`(() => { const t = document.querySelector('[data-ask] textarea'); t.value = ${JSON.stringify(prompt)}; t.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('[data-ask]').requestSubmit(); return true; })()`);
  const record = await until("the agent's computer ready", () => records().find((r) => r.state === "ready"), 400_000, 2_000);
  seen.add(record.computerId);
  log(`computer ${record.computerId} ready`);
  const listed = await until("the page lists it ready", async () => {
    await inPage(`document.querySelector('[data-refresh]').click(), true`);
    await sleep(1_000);
    return inPage(`(() => [...document.querySelectorAll('[data-computers] li.computer')].map((li) => ({ id: li.querySelector('code')?.textContent, state: li.querySelector('.badge')?.textContent })))()`)
      .then((items) => (items.some((i) => i.id === record.computerId && i.state === "ready") ? items : null));
  }, 60_000, 2_000);
  const eventsAfterReady = await until("the ready event listed", async () => {
    const items = await inPage(`[...document.querySelectorAll('[data-events] li')].map((li) => li.textContent)`);
    return items.some((t) => t.includes("ready") && t.includes(record.computerId)) ? items : null;
  }, 60_000, 2_000);
  await shot("listed");

  // 3. Show, View, Control.
  await inPage(`(() => { const li = [...document.querySelectorAll('[data-computers] li.computer')].find((e) => e.querySelector('code')?.textContent === ${JSON.stringify(record.computerId)});
    [...li.querySelectorAll('button')].find((b) => b.textContent === 'Show').click(); return true; })()`);
  await until("the screen's canvas", () => inPage(`(() => { const c = document.querySelector('[data-screen] canvas'); return Boolean(c && c.width > 200); })()`), 60_000, 1_000);
  await sleep(2_000);
  await shot("screen-view");
  const iframeRect = await evaluate(`(() => { const r = document.querySelector('iframe[sandbox]').getBoundingClientRect(); return { x: r.x, y: r.y }; })()`);
  const canvasRect = await inPage(`(() => { const r = document.querySelector('[data-screen] canvas').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
  const tabUrls = async () => { const r = await sh("docker", ["exec", `autobyteus-${record.computerId}`, "curl", "-s", "-m", "5", "http://127.0.0.1:9222/json/list"]); try { return JSON.parse(r.stdout).map((t) => t.url); } catch { return []; } };
  const typeAddress = async (address) => {
    await mouseClick(iframeRect.x + canvasRect.x + canvasRect.w / 4, iframeRect.y + canvasRect.y + canvasRect.h / 2);
    await sleep(400); await ctrlL(); await sleep(500); await typeText(address); await key("Enter", "Enter", 13); await sleep(4_000);
  };
  await typeAddress("example.com/cfa752view");
  const afterView = await tabUrls();
  await inPage(`document.querySelector('[data-mode="control"]').click(), true`);
  await until("the screen reconnected in Control", () => inPage(`(() => { const c = document.querySelector('[data-screen] canvas'); return Boolean(c && c.width > 200); })()`), 30_000, 1_000);
  await sleep(3_000);
  await typeAddress("example.com/cfa752control");
  const afterControl = await tabUrls();
  await shot("screen-control-typed");
  const screenNotice = await inPage(`document.querySelector('[data-screen-notice]')?.hidden === false ? document.querySelector('[data-screen-notice]').textContent : null`);

  // 4. Remove.
  await inPage(`(() => { const li = [...document.querySelectorAll('[data-computers] li.computer')].find((e) => e.querySelector('code')?.textContent === ${JSON.stringify(record.computerId)});
    [...li.querySelectorAll('button')].find((b) => b.textContent === 'Remove').click(); return true; })()`);
  await until("the computer removed", () => !records().some((r) => r.computerId === record.computerId), 60_000, 1_000);
  const eventsAfterRemove = await until("the removed event listed", async () => {
    await inPage(`document.querySelector('[data-refresh]').click(), true`);
    await sleep(1_000);
    const items = await inPage(`[...document.querySelectorAll('[data-events] li')].map((li) => li.textContent)`);
    return items.some((t) => t.includes("removed") && t.includes("removed_by_application") && t.includes(record.computerId)) ? items : null;
  }, 60_000, 2_000);
  const listAfterRemove = await inPage(`[...document.querySelectorAll('[data-computers] li')].map((li) => li.textContent.trim())`);
  const screenNoticeAfterRemove = await inPage(`document.querySelector('[data-screen-notice]')?.hidden === false ? document.querySelector('[data-screen-notice]').textContent : null`);
  await shot("removed");
  cdp.close();
  summary.checks.journey = {
    listed: listed.map((i) => i.state), eventsAfterReady: eventsAfterReady.length, screen: { canvas: { w: canvasRect.w, h: canvasRect.h } },
    viewTypingReached: afterView.some((u) => u.includes("cfa752view")), controlTypingReached: afterControl.some((u) => u.includes("cfa752control")),
    screenNoticeWhileShown: screenNotice, eventsAfterRemove: eventsAfterRemove.map((t) => t.replace(/^[^·]*·\s*/, "")), listAfterRemove, screenNoticeAfterRemove,
    containerGone: (await sh("docker", ["ps", "-a", "--filter", `name=^/autobyteus-${record.computerId}$`, "--format", "{{.Names}}"])).stdout.trim() === "",
  };
  log(`journey: ${JSON.stringify(summary.checks.journey)}`);
  const j = summary.checks.journey;
  summary.result = j.listed.includes("ready") && !j.viewTypingReached && j.controlTypingReached && j.containerGone
    && j.eventsAfterRemove.some((t) => t.includes("removed_by_application")) ? "Pass" : "Fail";
  log(`result ${summary.result}`);
} catch (error) {
  summary.error = error instanceof Error ? error.message : String(error);
  log(`FAILED: ${summary.error}`);
} finally {
  if (serverData) for (const r of records()) seen.add(r.computerId);
  for (const id of seen) await sh("docker", ["rm", "-f", "-v", `autobyteus-${id}`]);
  if (instance) {
    const stopped = await sh("pnpm", ["--dir", worktree, "--silent", "isolated-app", "stop", instance.instanceId]);
    try { const j = JSON.parse(stopped.stdout.trim()); summary.stop = { ok: j.ok, wasRunning: j.result?.wasRunning, dataRootRemoved: j.result?.dataRootRemoved }; } catch { summary.stop = stopped.stdout.slice(0, 300); }
  }
  if (dataRoot) fs.rmSync(dataRoot, { recursive: true, force: true });
  summary.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(outputDir, "API-L13-packaged-app-computer-desk.json"), `${JSON.stringify(summary, null, 2)}\n`);
  fs.writeFileSync(path.join(outputDir, "API-L13-packaged-app-computer-desk.log"), `${lines.join("\n")}\n`);
  process.exit(summary.result === "Pass" ? 0 : 1);
}
