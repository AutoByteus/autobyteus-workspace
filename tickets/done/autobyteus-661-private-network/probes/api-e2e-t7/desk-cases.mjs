// API/E2E (autobyteus-661 T-7): the packaged desktop's "Needs connecting" box with access codes, against two
// test-owned Docker nodes: abx661-t7-new (this branch) on 127.0.0.1:18761, abx661-t7-old (released, older than access
// codes) on 127.0.0.1:18762. Driven over raw CDP in an isolated instance. Codes are made on the nodes (docker exec) and
// kept in memory; the printed evidence masks them.
import { execFileSync } from "node:child_process";
import { evaluate, pages } from "./cdp.mjs";

const CDP = Number(process.argv[2]);
const NEW = { url: "http://127.0.0.1:18761", name: "T7 New Node", container: "abx661-t7-new" };
const OLD = { url: "http://127.0.0.1:18762", name: "T7 Old Node", container: "abx661-t7-old" };
const T = {
  malformed: "This is not a whole access code. Copy it again, from “abps_” to its end.",
  expired: "This access code has expired. Create a new one on the node’s computer.",
  another: (name) => `This access code is for another node, not ${name}.`,
  used: "The access code was used or has expired. Create a new one on the node’s computer.",
};
let failures = 0; let count = 0;
const check = (id, ok, detail) => { count++; if (!ok) failures++; console.log(`${ok ? "PASS" : "FAIL"} ${id}${detail === undefined ? "" : ` :: ${typeof detail === "string" ? detail : JSON.stringify(detail)}`}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const page = (await pages(CDP))[0];
const js = (expr) => evaluate(page.webSocketDebuggerUrl, expr);
const cli = (node, ...args) => execFileSync("docker", ["exec", node.container, "node", "/opt/autobyteus/server-package/dist/node-access-cli.js", ...args, "--data-dir", "/home/autobyteus/data"], { encoding: "utf8" });
const accessCode = () => /Access code: (abps_\S+)/.exec(cli(NEW, "access-code", "--address", "127.0.0.1:18761"))[1];
const decode = (code) => JSON.parse(Buffer.from(code.slice(5), "base64url").toString());
const encode = (fields) => `abps_${Buffer.from(JSON.stringify(fields)).toString("base64url")}`;
const exchange = async (node, setupCode) => (await fetch(`${node.url}/rest/node-access/setup-exchanges`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ setupCode, desktopName: "API/E2E direct" }) })).status;

// The page's own helpers: rows by name, type a code and press Connect, read the row's error and whether it still needs connecting.
const rowsJs = `[...document.querySelectorAll('[data-testid^="node-access-code-"]')].map((input) => { const key = input.dataset.testid.slice('node-access-code-'.length); const box = document.querySelector('[data-testid="node-access-' + CSS.escape(key) + '"]'); return { key, text: box ? box.textContent : '' }; })`;
const rowKeyOf = async (name) => (await js(rowsJs)).find((r) => r.text.includes(name))?.key ?? null;
const paste = async (key, code) => js(`(async () => {
  const input = document.querySelector('[data-testid="node-access-code-' + CSS.escape(${JSON.stringify(key)}) + '"]');
  if (!input) return { gone: true };
  input.value = ${JSON.stringify(code)}; input.dispatchEvent(new Event('input', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 200));
  document.querySelector('[data-testid="node-access-connect-' + CSS.escape(${JSON.stringify(key)}) + '"]').click();
  for (let i = 0; i < 100; i++) { await new Promise((r) => setTimeout(r, 150)); const b = document.querySelector('[data-testid="node-access-connect-' + CSS.escape(${JSON.stringify(key)}) + '"]'); if (!b || !b.disabled || b.textContent.trim() !== 'Connecting…') break; }
  await new Promise((r) => setTimeout(r, 1500));
  const err = document.querySelector('[data-testid="node-access-error-' + CSS.escape(${JSON.stringify(key)}) + '"]');
  return { error: err ? err.textContent.trim() : null, stillNeedsConnecting: !!document.querySelector('[data-testid="node-access-' + CSS.escape(${JSON.stringify(key)}) + '"]') };
})()`);
const addNode = (node) => js(`(async () => {
  const set = (id, v) => { const e = document.querySelector('[data-testid="' + id + '"]'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
  set('add-node-address', ${JSON.stringify(node.url)}); set('add-node-name', ${JSON.stringify(node.name)});
  const collab = document.querySelector('[data-testid="add-node-collaborate"]'); const box = collab?.matches('input') ? collab : collab?.querySelector('input');
  if (box && box.checked) box.click();
  await new Promise((r) => setTimeout(r, 200));
  document.querySelector('[data-testid="add-node-submit"]').click();
  await new Promise((r) => setTimeout(r, 4000));
  return [...document.querySelectorAll('[data-testid]')].map((e) => e.dataset.testid).filter((t) => t.startsWith('node-access') || t.startsWith('add-node-')).join(',');
})()`);

try {
  await js(`(async () => { location.hash = '#/nodes'; await new Promise((r) => setTimeout(r, 2500)); return location.hash; })()`);
  console.log("add new:", await addNode(NEW));
  console.log("add old:", await addNode(OLD));
  const newKey = await rowKeyOf(NEW.name); const oldKey = await rowKeyOf(OLD.name);
  const realNodeId = decode(accessCode()).nodeId; // (this code is not used further)
  check("D-00 both nodes added by address show 'Needs connecting' with the code box", Boolean(newKey && oldKey), { newKey, oldKey, newRowKnowsNodeId: newKey === realNodeId });

  // D-01 malformed: refused before connecting.
  const m1 = await paste(newKey, "abps_not a whole code");
  const m2 = await paste(newKey, encode({ nodeId: "not-a-node", address: "127.0.0.1:18761", setupCode: "x", expiresAt: new Date(Date.now() + 600000).toISOString() }));
  check("D-01 malformed codes (broken text; a field that is not a node ID): the malformed message, still needs connecting", m1.error === T.malformed && m2.error === T.malformed && m1.stillNeedsConnecting && m2.stillNeedsConnecting, { m1, m2 });

  // D-02 expired, carrying a REAL fresh setup code: refused before any request (the setup code is still unused).
  const fresh = decode(accessCode());
  const ex = await paste(newKey, encode({ ...fresh, expiresAt: new Date(Date.now() - 60000).toISOString() }));
  const exUnused = await exchange(NEW, fresh.setupCode);
  check("D-02 an expired code: the expired message; its real setup code was never sent (a direct exchange afterwards: 201)", ex.error === T.expired && ex.stillNeedsConnecting && exUnused === 201, { ex, directExchangeAfter: exUnused });

  // D-03 another node's code (a different node ID), carrying a REAL fresh setup code of this node.
  const fresh2 = decode(accessCode());
  const an = await paste(newKey, encode({ ...fresh2, nodeId: "srv_AnotherNode0000000000000000000000" }));
  const anUnused = await exchange(NEW, fresh2.setupCode);
  check("D-03 a code for another node: the 'another node' message; its setup code was never sent (direct exchange afterwards: 201)", an.error === T.another(NEW.name) && an.stillNeedsConnecting && anUnused === 201, { an, directExchangeAfter: anUnused, rowKey: newKey });

  // D-04 a used code: the node refuses it.
  const usedCode = accessCode();
  const usedFirst = await exchange(NEW, decode(usedCode).setupCode);
  const us = await paste(newKey, usedCode);
  check("D-04 a code already used: the node refuses it ('used or has expired'); still needs connecting", usedFirst === 201 && us.error === T.used && us.stillNeedsConnecting, { usedFirst, us });

  // D-05 a valid access code connects.
  const ok = await paste(newKey, accessCode());
  check("D-05 a valid access code connects: the Needs-connecting box is gone", ok.gone === true || ok.stillNeedsConnecting === false, ok);

  // D-06 the older node: its own CLI prints a bare setup code; pasted as it is, it connects.
  const oldOut = cli(OLD, "setup-code");
  const bare = /Setup code: (\S+)/.exec(oldOut)?.[1];
  check("D-06a the released node's CLI prints a bare setup code (it has no access-code)", Boolean(bare), oldOut.replace(/Setup code: \S+/, "Setup code: …").trim());
  const ob = await paste(oldKey, bare);
  check("D-06b the bare setup code connects the older node", ob.gone === true || ob.stillNeedsConnecting === false, ob);
  const after = await js(rowsJs);
  check("D-07 no row needs connecting any more", after.length === 0, after.map((r) => r.key));
} catch (error) {
  check("UNEXPECTED", false, String(error?.stack ?? error).slice(0, 1500));
}
console.log(`\nSUMMARY ${count - failures}/${count} pass`);
process.exit(failures ? 1 : 0);
