// Open a node's window from the desktop's main window and read its Manage Nodes "This node" card.
// Usage: node node-window.mjs <cdp> <node base url> [shot file]
import { pages } from "./cdp.mjs";
import { ui, uiEntry } from "./ui.mjs";
const [port, base, shot] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const main = await uiEntry(port);
const snap = await main.js(`window.electronAPI.getNodeRegistrySnapshot()`);
const entry = (snap.nodes ?? snap).find((n) => (n.baseUrl ?? "").replace(/\/$/, "") === base.replace(/\/$/, ""));
if (!entry) { console.log(JSON.stringify({ error: "no registry entry", bases: (snap.nodes ?? snap).map((n) => n.baseUrl) })); process.exit(1); }
const before = (await pages(port)).map((p) => p.id);
await main.js(`window.electronAPI.openNodeWindow(${JSON.stringify(entry.id)})`);
let target = null;
for (let i = 0; i < 60 && !target; i++) { await new Promise((r) => setTimeout(r, 500)); target = (await pages(port)).find((p) => !before.includes(p.id)); }
// reuse an already open window for that node
if (!target) { for (const p of await pages(port)) { const u = await ui(port, p.url); const ctx = await u.js(`window.electronAPI.getWindowContext()`); if (JSON.stringify(ctx).includes(base)) { target = p; break; } } }
const w = await ui(port, target.url, (await pages(port)).filter((p) => p.url === target.url).findIndex((p) => p.id === target.id));
const ctx = await w.js(`window.electronAPI.getWindowContext()`);
await w.nav("#/nodes");
await w.wait("this-node-card", 30000);
await new Promise((r) => setTimeout(r, 3000));
const controllers = await w.js(`[...document.querySelectorAll('[data-testid^="this-node-controller-"]')].map((e) => ({ id: e.dataset.testid.slice(21, 29) + '…', text: e.textContent.replace(/\\s+/g, ' ').trim(), revoke: !!e.querySelector('[data-testid^="this-node-revoke-"]') }))`);
const out = { entryId: entry.id, windowContext: JSON.stringify(ctx).slice(0, 200), thisNode: (await w.text("this-node-card"))?.slice(0, 160), controllers, createAccessCode: await w.exists("this-node-control"), targetId: target.id };
console.log(JSON.stringify(out, null, 1));
if (shot) { await w.js(`document.querySelector('[data-testid="this-node-controllers"]')?.scrollIntoView({ block: 'center' })`); await w.shot(shot); }
