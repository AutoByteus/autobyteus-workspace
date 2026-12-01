// REQ-017: B's row in D1's Manage Nodes once its check has finished (not "Checking…"). Usage: node req017-row.mjs <cdp> <shot>
import { uiEntry } from "./ui.mjs";
const [port, shot] = [Number(process.argv[2]), process.argv[3]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const m = await uiEntry(port);
await m.nav("#/chat"); await m.nav("#/nodes");
let row = null; const t0 = Date.now();
for (let i = 0; i < 30; i++) { row = await m.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].map((e) => e.textContent.replace(/\\s+/g, ' ').trim()).find((x) => x.includes('100.64.0.1:8000')) ?? null`); if (row && !/Checking/.test(row)) break; await sleep(2000); }
await m.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].find((e) => e.textContent.includes('100.64.0.1:8000'))?.scrollIntoView({ block: 'center' })`); await m.shot(shot);
console.log(JSON.stringify({ settledAfterMs: Date.now() - t0, row: row?.slice(0, 320) ?? null }, null, 1));
