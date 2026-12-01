// Add a node through the real Add node form with an access code (kept in memory, never printed).
// Usage: node add-by-code.mjs <cdp port> <name> <code-file>   (the code file is deleted after reading)
import fs from "node:fs";
import { ui } from "./ui.mjs";
const [port, name, file] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const code = fs.readFileSync(file, "utf8").trim(); fs.rmSync(file);
const d = await ui(port);
await d.nav("#/nodes");
await d.set("add-node-code", code);
await new Promise((r) => setTimeout(r, 800));
const read = await d.text("add-node-code-read");
const address = await d.js(`document.querySelector('[data-testid="add-node-address"]')?.value ?? null`);
if (name !== "-") await d.set("add-node-name", name);
await d.click("add-node-submit");
await new Promise((r) => setTimeout(r, 8000));
const errors = { code: await d.text("add-node-code-error"), address: await d.text("add-node-address-error"), name: await d.text("add-node-name-error") };
const rows = await d.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].map((e) => ({ key: e.dataset.testid.slice(9), text: e.textContent.replace(/\\s+/g, ' ').trim().slice(0, 160), inControlled: !!e.closest('[data-testid="node-list"]'), inPaired: !!e.closest('[data-testid="paired-list"]'), needsConnecting: !!e.querySelector('[data-testid^="node-access-code-"]') }))`);
console.log(JSON.stringify({ read, addressFilled: address, errors, rows }, null, 1));
