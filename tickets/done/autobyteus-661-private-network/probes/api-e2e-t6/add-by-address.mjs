import { uiEntry } from "./ui.mjs";
const [port, address, name] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const d = await uiEntry(port);
await d.nav("#/chat"); await d.nav("#/nodes");
await d.set("add-node-address", address); await d.set("add-node-name", name);
await d.click("add-node-submit"); await new Promise((r) => setTimeout(r, 6000));
console.log(JSON.stringify(await d.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].map((e) => e.textContent.replace(/\\s+/g, ' ').trim().slice(0, 120))`)));
