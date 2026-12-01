import { uiEntry } from "./ui.mjs";
const [port, entry, key] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const w = await uiEntry(port, entry);
let t; for (let i = 0; i < 20; i++) { await w.nav("#/chat"); await w.nav("#/nodes"); t = await w.js(`document.querySelector('[data-testid="node-row-${key}"]')?.textContent.replace(/\\s+/g, ' ').trim() ?? null`); if (t && !/Waiting|before the update/.test(t)) break; }
await w.js(`document.querySelector('[data-testid="node-row-${key}"]')?.scrollIntoView({ block: 'center' })`); await w.shot("shots/migrated-paired-again.png");
console.log(JSON.stringify({ row: t }));
