import { uiEntry } from "./ui.mjs";
const [port, entry, key] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const w = await uiEntry(port, entry);
await w.click("local-allow-pair");
await new Promise((r) => setTimeout(r, 6000));
console.log(JSON.stringify({ row: await w.js(`document.querySelector('[data-testid="node-row-${key}"]')?.textContent.replace(/\\s+/g, ' ').trim() ?? null`) }));
