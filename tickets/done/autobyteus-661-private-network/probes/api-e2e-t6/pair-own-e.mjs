// O-T5-4 / own-account labels: pair D1's embedded node with E (a node of the same owner, not in this desktop's list) by
// a grant of relation "own"; read E's row in D1's main window (Paired nodes) and D1's record.
import fs from "node:fs";
import { uiEntry } from "./ui.mjs";
const [port, srv] = [Number(process.argv[2]), process.argv[3]];
const s = JSON.parse(fs.readFileSync("/tmp/661-api/t6c/s/stack.json", "utf8"));
const h = { authorization: `Bearer ${s.owner}`, "content-type": "application/json" };
const egql = async (q, v) => (await (await fetch(`${s.e.baseUrl}/graphql`, { method: "POST", headers: h, body: JSON.stringify({ query: q, variables: v }) })).json());
const m = await uiEntry(port);
const d1Id = (await m.js(`fetch('http://127.0.0.1:${srv}/rest/remote-access/status').then((r) => r.json())`)).nodeId;
const grant = (await egql(`mutation($n:String!){ createPairingGrant(relation:"own", forNodeId:$n){ grant } }`, { n: d1Id })).data.createPairingGrant.grant;
const paired = await m.js(`fetch('http://127.0.0.1:${srv}/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: 'mutation($a:String!,$g:String,$n:String){ pairWithNode(address:$a, grant:$g, nodeId:$n){ state peer{ name address relation account paired } } }', variables: { a: ${JSON.stringify(s.e.baseUrl)}, g: ${JSON.stringify(grant)}, n: ${JSON.stringify(s.e.nodeId)} } }) }).then((r) => r.json())`);
await m.nav("#/chat"); await m.nav("#/nodes"); await new Promise((r) => setTimeout(r, 6000));
const row = await m.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].map((e) => ({ inPaired: !!e.closest('[data-testid="paired-list"]'), text: e.textContent.replace(/\\s+/g, ' ').trim() })).find((r) => r.text.includes(${JSON.stringify(s.e.baseUrl.replace("http://", ""))})) ?? null`);
await m.js(`document.querySelector('[data-testid="paired-list-card"]')?.scrollIntoView({ block: 'start' })`); await m.shot("shots/own-node-label.png");
console.log(JSON.stringify({ d1Record: paired.data?.pairWithNode ?? paired.errors, eRow: row && { inPaired: row.inPaired, text: row.text.slice(0, 220) } }, null, 1));
