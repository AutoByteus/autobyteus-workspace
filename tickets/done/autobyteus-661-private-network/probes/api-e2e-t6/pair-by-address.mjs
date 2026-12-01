// REQ-008/019 with CR-T6-001's address: in C's window, Pair by address with E's shown local-network address; in E's
// window the request is under Asking to pair; Accept; both list each other as paired.
import { uiEntry } from "./ui.mjs";
const [port, cBase, eBase, address] = [Number(process.argv[2]), process.argv[3], process.argv[4], process.argv[5]];
const main = await uiEntry(port);
const snap = await main.js(`window.electronAPI.getNodeRegistrySnapshot()`);
const idOf = (b) => (snap.nodes ?? snap).find((n) => (n.baseUrl ?? "").replace(/\/$/, "") === b).id;
const c = await uiEntry(port, idOf(cBase)); const e = await uiEntry(port, idOf(eBase));
await c.nav("#/nodes");
await c.set("pair-by-address-input", address);
await c.click("pair-by-address-submit");
const allowPrompt = await c.waitText("local-allow-prompt", /Allow/, 8000);
if (await c.exists("local-allow-pair")) await c.click("local-allow-pair");
const waiting = await c.waitText("paired-list-card", /Waiting|owner/i, 20000);
await e.nav("#/nodes");
let asking = null; for (let i = 0; i < 40 && !asking; i++) { asking = await e.js(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Accept$/.test(x.textContent.trim())); return b ? b.closest('[data-testid]')?.textContent.replace(/\\s+/g, ' ').trim().slice(0, 200) ?? 'accept-button' : null; })()`); if (!asking) { await new Promise((r) => setTimeout(r, 1500)); await e.nav("#/nodes"); } }
await e.shot("shots/e-asking-to-pair.png");
await e.js(`[...document.querySelectorAll('button')].find((x) => /^Accept$/.test(x.textContent.trim()))?.click()`);
await new Promise((r) => setTimeout(r, 5000));
const ePaired = await e.text("paired-list-card");
await c.nav("#/nodes"); await new Promise((r) => setTimeout(r, 2000));
const cPaired = await c.text("paired-list-card");
await c.shot("shots/c-paired-with-e.png");
console.log(JSON.stringify({ allowPrompt: allowPrompt?.slice(0, 200), cWaiting: waiting?.slice(-250), eAsking: asking, ePairedList: ePaired?.slice(-300), cPairedList: cPaired?.slice(-300) }, null, 1));
