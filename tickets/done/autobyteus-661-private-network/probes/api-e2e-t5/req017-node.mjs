// REQ-017, node side (D1's embedded node; B paired over the private network, both with the real extension).
// Usage: node req017-node.mjs <cdp> <node port> <step: blocked|offline|cleared>
import fs from "node:fs";
import { uiEntry } from "./ui.mjs";
const [port, srv, step] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const nodes = JSON.parse(fs.readFileSync("/tmp/661-api/t5/nodes/nodes.json", "utf8"));
const admin = fs.readFileSync("/tmp/661-api/t5/tn/admin-url", "utf8").trim();
const h = { authorization: `Bearer ${nodes.owner}`, "content-type": "application/json" };
const bgql = async (q) => (await (await fetch(`${nodes.b.base}/graphql`, { method: "POST", headers: h, body: JSON.stringify({ query: q }) })).json());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const m = await uiEntry(port);
const dgql = (q, v) => m.js(`fetch('http://127.0.0.1:${srv}/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: ${JSON.stringify(q)}, variables: ${JSON.stringify(v ?? {})} }) }).then((r) => r.json())`);
const availability = async () => (await dgql(`query($n:String!){ peerNodeAvailability(nodeId:$n){ available refusalCode unreachableReason } }`, { n: nodes.b.nodeId })).data?.peerNodeAvailability;
const blockedList = async () => (await dgql(`{ privateNetwork { state possiblyBlocked { nodeId name } } }`)).data?.privateNetwork;
if (step === "blocked") {
  const off = await bgql(`mutation{ setExtensionEnabled(id: "private-network", enabled: false){ id enabled } }`);
  await sleep(4000);
  const a = await availability(); const list = await blockedList();
  console.log(JSON.stringify({ step, bExtensionOff: off.data?.setExtensionEnabled, availability: a, possiblyBlocked: list?.possiblyBlocked?.map((p) => ({ ...p, nodeId: p.nodeId === nodes.b.nodeId ? "B" : p.nodeId })) }, null, 1));
}
if (step === "offline") {
  await fetch(`${admin}/online?on=0`); await sleep(6000);
  const a = await availability(); const list = await blockedList();
  console.log(JSON.stringify({ step, availability: a, possiblyBlocked: list?.possiblyBlocked }, null, 1));
}
if (step === "cleared") {
  await fetch(`${admin}/online?on=1`);
  await bgql(`mutation{ setExtensionEnabled(id: "private-network", enabled: true){ id enabled } }`);
  let a = null; for (let i = 0; i < 40; i++) { await sleep(3000); a = await availability(); if (a?.available) break; }
  // a blocked entry first, so "an answer clears it" is shown on the list, not only on the availability
  const list = await blockedList();
  console.log(JSON.stringify({ step, availability: a, possiblyBlocked: list?.possiblyBlocked }, null, 1));
}
