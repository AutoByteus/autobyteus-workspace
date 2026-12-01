// A real teammate: D1's node asks F (someone else's account) to pair over the private network; F's owner accepts.
import fs from "node:fs";
import { uiEntry } from "./ui.mjs";
const [port, srv] = [Number(process.argv[2]), process.argv[3]];
const f = JSON.parse(fs.readFileSync("/tmp/661-api/t6d/f.json", "utf8"));
const h = { authorization: `Bearer ${f.owner}`, "content-type": "application/json" };
const fgql = async (q, v) => (await (await fetch(`${f.base}/graphql`, { method: "POST", headers: h, body: JSON.stringify({ query: q, variables: v }) })).json());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const m = await uiEntry(port);
const asked = await m.js(`fetch('http://127.0.0.1:${srv}/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: 'mutation($a:String!,$m:String){ pairWithNode(address:$a, machine:$m){ state requestId } }', variables: { a: 'http://${f.machine.ip}:8000', m: ${JSON.stringify(f.machine.id)} } }) }).then((r) => r.json())`);
let pending = []; for (let i = 0; i < 20; i++) { pending = (await fgql(`{ pendingPairRequests { id name account machine } }`)).data?.pendingPairRequests ?? []; if (pending.length) break; await sleep(1000); }
const accepted = pending[0] ? (await fgql(`mutation($id:String!){ acceptPairRequest(id:$id){ relation paired account } }`, { id: pending[0].id })).data?.acceptPairRequest : null;
await sleep(3000);
await m.nav("#/chat"); await m.nav("#/nodes"); await sleep(6000);
const row = await m.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].map((e) => ({ text: e.textContent.replace(/\\s+/g, ' ').trim(), inPaired: !!e.closest('[data-testid="paired-list"]') })).find((r) => r.text.includes('${f.machine.ip}:8000')) ?? null`);
const all = await m.js(`document.body.innerText`);
await m.js(`document.querySelector('[data-testid="paired-list-card"]')?.scrollIntoView({ block: 'start' })`); await m.shot("shots/teammate-row.png");
console.log(JSON.stringify({ asked: asked.data?.pairWithNode ?? asked.errors, fSawRequest: pending[0] && { account: pending[0].account }, fAccepted: accepted, d1Row: row && { inPaired: row.inPaired, text: row.text.slice(0, 200) }, youSAnywhere: /you.s node|you’s/.test(all) }, null, 1));
