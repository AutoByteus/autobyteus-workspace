// API-PC-12 (autobyteus-661 round 17, UI-001 / CR-PC-01): in the packaged desktop D1, add node C by address WITHOUT an
// access code. Its row is listed as Needs connecting: the notice's Connect is the only action (no row Pair), and the line
// "Agents here can't work with C yet." has no button. Rendered at 800 and 1440 px (one CDP session per width, so the
// viewport override holds), with the squeezed-text rule of MN-P. Never prints a code.
// `--connect` (off by default): then C's access code in the notice → Connect; the row becomes a controlled, unpaired row
// with exactly one Pair. Connect stores the credential with Electron's safeStorage (the macOS Keychain): under the safety
// rule's fresh HOME there is no login keychain, so macOS shows an authorization dialog on the owner's screen and blocks the
// app's main process (round 17). Use it only where no keychain prompt can reach a person.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { pages } from "./cdp.mjs";
const require = createRequire("/tmp/661-api/r16/clone/autobyteus-server-ts/package.json");
const WebSocket = require("ws");
const D = "/private/tmp/661-api/r16/pc12";
const [cp] = fs.readFileSync(`${D}/d1-ports`, "utf8").trim().split(" ");
const [cPort, cData] = fs.readFileSync(`${D}/c-info`, "utf8").trim().split(" ");
const C_ADDR = `127.0.0.1:${cPort}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const page = (await pages(cp)).find((p) => p.url.includes("index.html"));
const session = async () => {
  const ws = new WebSocket(page.webSocketDebuggerUrl, { perMessageDeflate: false });
  await new Promise((r, j) => { ws.once("open", r); ws.once("error", j); });
  let id = 0; const waiting = new Map();
  ws.on("message", (raw) => { const m = JSON.parse(String(raw)); const w = waiting.get(m.id); if (w) { waiting.delete(m.id); w(m); } });
  const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; waiting.set(n, (m) => m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result)); ws.send(JSON.stringify({ id: n, method, params })); });
  const js = async (expression) => { const r = await send("Runtime.evaluate", { expression: `(async () => (${expression}))()`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 600)); return r.result.value; };
  return { send, js, close: () => ws.close() };
};
const s = await session();
const sel = (id) => `document.querySelector('[data-testid="${id}"]')`;
const setValue = (id, value) => s.js(`(() => { const e = ${sel(id)}; if (!e) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, ${JSON.stringify(value)}); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
const rowFacts = () => s.js(`(() => {
  const row = [...document.querySelectorAll('[data-testid^="node-row-"]')].find((e) => e.textContent.includes(${JSON.stringify(C_ADDR)}));
  if (!row) return null;
  const key = row.dataset.testid.slice('node-row-'.length);
  const visible = (e) => e.offsetParent !== null;
  return {
    inControlled: !!row.closest('[data-testid="node-list"]'),
    needsConnecting: !!row.querySelector('[data-testid^="node-access-code-"]'),
    rowPair: !!row.querySelector('[data-testid^="node-pair-"]'),
    lineFixButton: !!row.querySelector('[data-testid^="node-fix-"]'),
    line: row.querySelector('[data-testid^="node-line-"]')?.textContent.replace(/\\s+/g, ' ').trim() ?? null,
    connect: !!row.querySelector('[data-testid^="node-access-connect-"]'),
    buttons: [...row.querySelectorAll('button')].filter(visible).map((b) => (b.getAttribute('aria-label') || b.textContent).replace(/\\s+/g, ' ').trim()),
    pairButtons: [...row.querySelectorAll('button')].filter((b) => visible(b) && ['Pair', '配对'].includes(b.textContent.trim())).length,
    text: row.textContent.replace(/\\s+/g, ' ').trim().slice(0, 300),
    key,
  };
})()`);
const squeezed = () => s.js(`[...document.querySelectorAll('section p, section h4')].flatMap((el) => { const text = el.textContent.replace(/\\s+/g, ' ').trim(); const box = el.getBoundingClientRect(); const card = el.closest('section').getBoundingClientRect(); return text.length >= 40 && box.width > 0 && box.width < 0.4 * card.width ? [{ text: text.slice(0, 60), width: Math.round(box.width), card: Math.round(card.width) }] : []; })`);
const shot = async (name) => { const { data } = await s.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }); fs.writeFileSync(`${D}/shots/${name}.png`, Buffer.from(data, "base64")); };
const atWidths = async (label) => {
  const out = {};
  for (const width of [800, 1440]) {
    await s.send("Emulation.setDeviceMetricsOverride", { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    await sleep(1200);
    await s.js(`(() => { const r = [...document.querySelectorAll('[data-testid^="node-row-"]')].find((e) => e.textContent.includes(${JSON.stringify(C_ADDR)})); r?.scrollIntoView({ block: 'center' }); return !!r; })()`);
    await sleep(500);
    out[width] = { row: await rowFacts(), squeezed: await squeezed() };
    await shot(`pc12-${label}-${width}`);
  }
  await s.send("Emulation.clearDeviceMetricsOverride");
  return out;
};
const result = {};
await s.js(`(async () => { location.hash = '#/nodes'; await new Promise((r) => setTimeout(r, 2500)); return location.hash; })()`);
// 1. Add C by address, no access code.
await setValue("add-node-address", `http://${C_ADDR}`); await setValue("add-node-name", "carol-c"); await sleep(500);
result.addSubmit = await s.js(`(() => { const b = ${sel("add-node-submit")}; if (!b) return null; b.click(); return true; })()`);
let row = null; for (let i = 0; i < 60; i++) { await sleep(1000); row = await rowFacts(); if (row?.needsConnecting && row.line) break; }
result.needsConnecting = await atWidths("needs-connecting");
// 2. Optional (see the header): C's access code into the notice → Connect.
if (process.argv.includes("--connect")) {
const cli = execFileSync(process.execPath, ["dist/node-access-cli.js", "access-code", "--data-dir", cData, "--address", C_ADDR],
  { cwd: "/tmp/661-api/r16/clone/autobyteus-server-ts", env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR }, encoding: "utf8" });
const code = cli.match(/abps_[A-Za-z0-9_-]+/)?.[0]; if (!code) throw new Error("no access code in the CLI's output");
row = await rowFacts();
await setValue(`node-access-code-${row.key}`, code); await sleep(400);
await s.js(`${sel(`node-access-connect-${row.key}`)}?.click()`);
for (let i = 0; i < 60; i++) { await sleep(1000); row = await rowFacts(); if (row && !row.needsConnecting && row.rowPair && row.line) break; }
result.connected = await atWidths("connected");
}
for (const phase of ["needsConnecting", "connected"]) for (const w of [800, 1440]) { const r = result[phase]?.[w]?.row; if (r) delete r.key; }
s.close();
console.log(JSON.stringify(result, null, 1));
