// REQ-017 window side (CR-T5-004): a controlled row for B (private address) is classified only against the EMBEDDED
// node's machines (D1, joined), in the main window and in a window bound to C (a node on no private network).
import fs from "node:fs";
import { uiEntry } from "./ui.mjs";
const port = Number(process.argv[2]);
const nodes = JSON.parse(fs.readFileSync("/tmp/661-api/t5/nodes/nodes.json", "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const m = await uiEntry(port);
const now = new Date().toISOString();
await m.js(`window.electronAPI.upsertNodeRegistry({ type: 'add', node: { id: 'remote-api-b-private', name: 'B private', baseUrl: 'http://${nodes.b.machine.ip}:8000', nodeType: 'remote', createdAt: ${JSON.stringify(now)}, updatedAt: ${JSON.stringify(now)} } })`);
const rowOf = async (w) => { let t = null; for (let i = 0; i < 30; i++) { t = await w.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].map((e) => e.textContent.replace(/\\s+/g, ' ').trim()).find((x) => x.includes('${nodes.b.machine.ip}:8000') && !x.includes('Paired')) ?? null`); if (t && !/Checking/.test(t)) break; await sleep(2000); } return t?.slice(0, 300) ?? null; };
await m.nav("#/chat"); await m.nav("#/nodes");
const mainRow = await rowOf(m);
await m.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].find((e) => e.textContent.includes('B private'))?.scrollIntoView({ block: 'center' })`); await m.shot("shots/req017-window-main.png");
// C's window
const snap = await m.js(`window.electronAPI.getNodeRegistrySnapshot()`);
const c = (snap.nodes ?? snap).find((n) => (n.baseUrl ?? "").replace(/\/$/, "") === nodes.c.base);
await m.js(`window.electronAPI.openNodeWindow(${JSON.stringify(c.id)})`); await sleep(4000);
const w = await uiEntry(port, c.id);
await w.nav("#/nodes");
const cRow = await rowOf(w);
const cNetwork = await w.js(`(document.querySelector('[data-testid="this-node-card"]')?.textContent ?? '').replace(/\\s+/g, ' ').slice(0, 200)`);
await w.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].find((e) => e.textContent.includes('B private'))?.scrollIntoView({ block: 'center' })`); await w.shot("shots/req017-window-c.png");
console.log(JSON.stringify({ mainWindowRow: mainRow, cWindowThisNode: cNetwork, cWindowRow: cRow }, null, 1));
