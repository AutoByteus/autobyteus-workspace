// REQ-017, node side, on the T-6 stack (CR-661-01 rerun): D1's embedded node and B (paired over the private network,
// both with the pn-real stand-in running the real program). Usage: node req017-node2.mjs <cdp> <node port> <step: blocked|offline|cleared>
import fs from "node:fs";
import { uiEntry } from "./ui.mjs";
const [port, srv, step] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const s = JSON.parse(fs.readFileSync("/tmp/661-api/t6d/s/stack.json", "utf8"));
const h = { authorization: `Bearer ${s.owner}`, "content-type": "application/json" };
const bgql = async (q) => (await (await fetch(`${s.b.baseUrl}/graphql`, { method: "POST", headers: h, body: JSON.stringify({ query: q }) })).json());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const m = await uiEntry(port);
const dgql = (q, v) => m.js(`fetch('http://127.0.0.1:${srv}/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: ${JSON.stringify(q)}, variables: ${JSON.stringify(v ?? {})} }) }).then((r) => r.json())`);
const availability = async () => (await dgql(`query($n:String!){ peerNodeAvailability(nodeId:$n){ available refusalCode unreachableReason } }`, { n: s.b.nodeId })).data?.peerNodeAvailability;
const blockedList = async () => ((await dgql(`{ privateNetwork { state possiblyBlocked { nodeId name } } }`)).data?.privateNetwork?.possiblyBlocked ?? null)
  ?.map((p) => ({ ...p, nodeId: p.nodeId === s.b.nodeId ? "B" : p.nodeId.slice(0, 6) }));
const out = { step };
if (step === "blocked") {
  out.bExtensionOff = (await bgql(`mutation{ setExtensionEnabled(id: "pn-real", enabled: false){ id enabled } }`)).data?.setExtensionEnabled;
  await sleep(4000);
}
if (step === "offline") { await fetch(`${s.adminUrl}/online?on=0`); await sleep(6000); }
if (step === "cleared") {
  await fetch(`${s.adminUrl}/online?on=1`);
  out.bExtensionOn = (await bgql(`mutation{ setExtensionEnabled(id: "pn-real", enabled: true){ id enabled } }`)).data?.setExtensionEnabled;
  let a = null; for (let i = 0; i < 40; i++) { await sleep(3000); a = await availability(); if (a?.available) break; }
}
out.availability = await availability(); out.possiblyBlocked = await blockedList();
console.log(JSON.stringify(out, null, 1));
