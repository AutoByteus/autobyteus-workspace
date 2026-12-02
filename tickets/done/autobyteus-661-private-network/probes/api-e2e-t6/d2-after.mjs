import { uiEntry } from "./ui.mjs";
const [port, bEntry] = [Number(process.argv[2]), process.argv[3]];
const main = await uiEntry(port);
await main.nav("#/chat"); await main.nav("#/nodes");
let rows; for (let i = 0; i < 40; i++) { rows = await main.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].map((e) => ({ key: e.dataset.testid.slice(9), text: e.textContent.replace(/\\s+/g, ' ').trim().slice(0, 260), needsConnecting: !!e.querySelector('[data-testid^="node-access-code-"]'), pair: !!e.querySelector('[data-testid^="node-pair-"]') }))`); if (rows.some((r) => r.needsConnecting)) break; await new Promise((r) => setTimeout(r, 1000)); }
await main.js(`document.querySelector('[data-testid="node-list-card"]')?.scrollIntoView({ block: 'start' })`); await main.shot("shots/d2-after-revoke.png");
const w = await uiEntry(port, bEntry);
await w.nav("#/chat"); await w.nav("#/nodes"); await new Promise((r) => setTimeout(r, 4000));
const winText = await w.js(`document.body.innerText.replace(/\\s+/g, ' ').slice(0, 700)`);
await w.shot("shots/d2-b-window-after-revoke.png");
console.log(JSON.stringify({ d2Rows: rows.map((r) => ({ ...r, key: r.key.slice(0, 8) + '…' })), bWindow: { raw401: /status code 40\d|Received status code/.test(winText), approved: winText.includes('This desktop is not connected to this node. Connect it on the Nodes page.'), text: winText.slice(0, 500) } }, null, 1));
