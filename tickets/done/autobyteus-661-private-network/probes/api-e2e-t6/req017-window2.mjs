// REQ-017 window side on a commit with T-6's fix: B is CONTROLLED at its private address in D1. With B not answering
// (machine online), B's row is classified against the EMBEDDED node's machines: in D1's main window and in C's window
// (C is on no private network, so its own list is empty).
import fs from "node:fs";
import { uiEntry } from "./ui.mjs";
const port = Number(process.argv[2]);
const stack = JSON.parse(fs.readFileSync("/tmp/661-api/t6c/s/stack.json", "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rowOf = async (w) => { let t = null; for (let i = 0; i < 40; i++) { t = await w.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].map((e) => e.textContent.replace(/\\s+/g, ' ').trim()).find((x) => x.includes('100.64.0.1:8000')) ?? null`); if (t && !/Checking/.test(t) && /Not reachable|answer/.test(t)) break; await sleep(2000); } return t?.slice(0, 320) ?? null; };
const m = await uiEntry(port);
await m.nav("#/chat"); await m.nav("#/nodes");
const mainRow = await rowOf(m);
await m.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].find((e) => e.textContent.includes('100.64.0.1:8000'))?.scrollIntoView({ block: 'center' })`); await m.shot("shots/req017-window-main.png");
const snap = await m.js(`window.electronAPI.getNodeRegistrySnapshot()`);
const c = (snap.nodes ?? snap).find((n) => (n.baseUrl ?? "").replace(/\/$/, "") === stack.c.baseUrl);
await m.js(`window.electronAPI.openNodeWindow(${JSON.stringify(c.id)})`); await sleep(5000);
const w = await uiEntry(port, c.id);
await w.nav("#/chat"); await w.nav("#/nodes");
const cThis = (await w.js(`(document.querySelector('[data-testid="this-node-card"]')?.textContent ?? '').replace(/\\s+/g, ' ')`)).slice(0, 160);
const cRow = await rowOf(w);
await w.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].find((e) => e.textContent.includes('100.64.0.1:8000'))?.scrollIntoView({ block: 'center' })`); await w.shot("shots/req017-window-c.png");
console.log(JSON.stringify({ mainWindowRow: mainRow, cWindowThisNode: cThis, cWindowRow: cRow }, null, 1));
