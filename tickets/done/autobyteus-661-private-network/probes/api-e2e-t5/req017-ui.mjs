// REQ-017 in the window: the notice above the Private Network page, and B's row in Manage Nodes. Usage: node req017-ui.mjs <cdp> <shot-prefix>
import { uiEntry } from "./ui.mjs";
const [port, prefix] = [Number(process.argv[2]), process.argv[3]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const m = await uiEntry(port);
await m.nav("#/chat"); await m.nav("#/settings?section=extensions"); await sleep(4000);
const notice = await m.js(`(() => { const t = document.body.innerText.replace(/\\s+/g, ' '); const i = t.search(/doesn.t answer AutoByteus|is offline on your private network/); return i < 0 ? null : t.slice(Math.max(0, i - 120), i + 260); })()`);
await m.shot(`shots/${prefix}-extensions.png`);
await m.nav("#/nodes"); await sleep(6000);
const rows = await m.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].map((e) => e.textContent.replace(/\\s+/g, ' ').trim().slice(0, 260))`);
await m.js(`document.querySelector('[data-testid="paired-list-card"]')?.scrollIntoView({ block: 'start' })`); await m.shot(`shots/${prefix}-nodes.png`);
console.log(JSON.stringify({ notice, rows }, null, 1));
