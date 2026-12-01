// Make B a CONTROLLED row at its private address in D1 (this T-5 commit predates F-T6-01's fix, so the exchange goes
// over loopback): remove the uncontrolled test entry, add B by code over loopback, then Change address (the window's own
// check, through the PAC) to http://<B private ip>:8000. Usage: node b-to-private.mjs <cdp> <code file>
import fs from "node:fs";
import { uiEntry } from "./ui.mjs";
const [port, codeFile] = [Number(process.argv[2]), process.argv[3]];
const nodes = JSON.parse(fs.readFileSync("/tmp/661-api/t5/nodes/nodes.json", "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const m = await uiEntry(port);
await m.js(`window.electronAPI.upsertNodeRegistry({ type: 'remove', entryId: 'remote-api-b-private' })`);
const code = fs.readFileSync(codeFile, "utf8").trim(); fs.rmSync(codeFile);
await m.nav("#/chat"); await m.nav("#/nodes");
await m.set("add-node-code", code); await sleep(800); await m.set("add-node-name", "B controlled"); await m.click("add-node-submit"); await sleep(8000);
const key = await m.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].find((e) => e.textContent.includes('B controlled'))?.dataset.testid.slice(9) ?? null`);
const before = await m.js(`document.querySelector('[data-testid="node-row-${key}"]')?.textContent.replace(/\\s+/g, ' ').trim().slice(0, 160)`);
const opened = await m.click(`node-change-address-${key}`) || (await m.click(`node-details-${key}`), await sleep(500), await m.click(`node-change-address-${key}`));
await sleep(600);
await m.set(`node-address-input-${key}`, `http://${nodes.b.machine.ip}:8000`);
await m.click(`node-address-save-${key}`); await sleep(8000);
const after = await m.js(`document.querySelector('[data-testid="node-row-${key}"]')?.textContent.replace(/\\s+/g, ' ').trim().slice(0, 200)`);
console.log(JSON.stringify({ key: key?.slice(0, 8) + "…", before, changeAddressOpened: opened, after, error: await m.text(`node-address-error-${key}`) }, null, 1));
