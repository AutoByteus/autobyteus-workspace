import { ui, uiEntry } from "./ui.mjs";
import { pages } from "./cdp.mjs";
const port = Number(process.argv[2]);
const main = await uiEntry(port);
await main.nav("#/chat"); await main.nav("#/nodes");
let rows; for (let i = 0; i < 40; i++) { rows = await main.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].map((e) => ({ text: e.textContent.replace(/\\s+/g, ' ').trim().slice(0, 200), needsConnecting: !!e.querySelector('[data-testid^="node-access-code-"]') }))`); if (rows.some((r) => r.needsConnecting)) break; await new Promise((r) => setTimeout(r, 1000)); }
console.log(JSON.stringify({ d2MainRows: rows }, null, 1));
const bwin = (await pages(port)).find((p) => p.id === process.argv[3]);
if (bwin) { const w = await ui(port, bwin.url, (await pages(port)).filter((x) => x.url === bwin.url).findIndex((x) => x.id === bwin.id)); const g = await w.js(`(async () => { const r = await fetch(${JSON.stringify(process.argv[4])} + '/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: '{ peerNodes { nodeId } }' }) }); return { status: r.status, body: (await r.text()).slice(0, 160) }; })()`); console.log(JSON.stringify({ d2BWindowRequest: g })); }
await main.js(`document.querySelector('[data-testid="node-list-card"]')?.scrollIntoView({ block: 'start' })`); await main.shot("shots/d2-after-revoke.png");
