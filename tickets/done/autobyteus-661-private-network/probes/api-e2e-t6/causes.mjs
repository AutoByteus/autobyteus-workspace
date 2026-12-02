// T-6 fix (CR-T6-002/003): main's node requests time out at 20 s; NODE_UNREACHABLE gives plain-words causes, in Add
// node and on a row's Connect. Crafted access codes (a made-up node ID and setup code) point at: a server that accepts
// and never answers, a closed port, a name that does not resolve. Usage: node causes.mjs <cdp>
import net from "node:net";
import { randomBytes } from "node:crypto";
import { uiEntry } from "./ui.mjs";
const port = Number(process.argv[2]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const silent = net.createServer((s) => { s.on("error", () => {}); }); await new Promise((r) => silent.listen(0, "127.0.0.1", r));
const silentAddr = `127.0.0.1:${silent.address().port}`;
const code = (address) => `abps_${Buffer.from(JSON.stringify({ nodeId: `srv_${randomBytes(24).toString("base64url").slice(0, 32)}`, address, setupCode: randomBytes(16).toString("base64url"), expiresAt: new Date(Date.now() + 600000).toISOString() })).toString("base64url")}`;
const d = await uiEntry(port);
const addWith = async (address) => {
  await d.nav("#/chat"); await d.nav("#/nodes");
  await d.set("add-node-code", code(address)); await sleep(500);
  const t0 = Date.now(); await d.click("add-node-submit");
  let err = null; for (let i = 0; i < 80; i++) { await sleep(500); err = await d.text("add-node-code-error"); if (err) break; }
  return { address, ms: Date.now() - t0, error: err };
};
const out = [];
out.push(await addWith(silentAddr));
out.push(await addWith("127.0.0.1:1"));
out.push(await addWith("nohost-apie2e.invalid:8000"));
await d.js(`document.querySelector('[data-testid="node-list-card"]')?.scrollIntoView({ block: 'start' })`); await d.shot("shots/causes-add.png");
// a row's Connect: a never-connected row at a closed port
await d.set("add-node-address", "http://127.0.0.1:2"); await d.set("add-node-name", "Closed port"); await d.set("add-node-code", ""); await d.click("add-node-submit"); await sleep(4000);
const key = await d.js(`[...document.querySelectorAll('[data-testid^="node-access-code-"]')].map((e) => e.dataset.testid.slice('node-access-code-'.length)).find((k) => document.querySelector('[data-testid="node-row-' + k + '"]')?.textContent.includes('127.0.0.1:2')) ?? null`);
let rowConnect = null;
if (key) { await d.set(`node-access-code-${key}`, code("127.0.0.1:2")); const t0 = Date.now(); await d.click(`node-access-connect-${key}`); let e = null; for (let i = 0; i < 60; i++) { await sleep(500); e = await d.text(`node-access-error-${key}`); if (e) break; } rowConnect = { ms: Date.now() - t0, error: e }; }
await d.js(`document.querySelector('[data-testid="node-access-${key}"]')?.scrollIntoView({ block: 'center' })`); await d.shot("shots/causes-row-connect.png");
silent.close();
console.log(JSON.stringify({ add: out, rowConnect, rawSeen: JSON.stringify(out).match(/fetch failed|HTTP_\d|status code/g) ?? [] }, null, 1));
