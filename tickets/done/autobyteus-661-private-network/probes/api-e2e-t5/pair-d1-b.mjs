// Pair D1's embedded node with B over the private network (one click with a grant), both with the real extension.
import fs from "node:fs";
import { uiEntry } from "./ui.mjs";
const [port, srv] = [Number(process.argv[2]), process.argv[3]];
const nodes = JSON.parse(fs.readFileSync("/tmp/661-api/t5/nodes/nodes.json", "utf8"));
const h = { authorization: `Bearer ${nodes.owner}`, "content-type": "application/json" };
const bgql = async (query, variables) => (await (await fetch(`${nodes.b.base}/graphql`, { method: "POST", headers: h, body: JSON.stringify({ query, variables }) })).json());
const m = await uiEntry(port);
const d1 = await m.js(`(async () => { const st = await fetch('http://127.0.0.1:${srv}/rest/extensions/private-network/actions/status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'null' }).then((r) => r.json()); const id = await fetch('http://127.0.0.1:${srv}/rest/remote-access/status').then((r) => r.json()); return { nodeId: id.nodeId, machine: st.output.machine }; })()`);
const grant = (await bgql(`mutation($n:String!,$m:String){ createPairingGrant(relation:"own", forNodeId:$n, forMachine:$m){ grant } }`, { n: d1.nodeId, m: d1.machine.id })).data.createPairingGrant.grant;
const paired = await m.js(`fetch('http://127.0.0.1:${srv}/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: 'mutation($a:String!,$g:String,$n:String,$m:String){ pairWithNode(address:$a, grant:$g, nodeId:$n, machine:$m){ state peer{ nodeId address machine account relation paired } } }', variables: { a: 'http://${nodes.b.machine.ip}:8000', g: ${JSON.stringify(grant)}, n: ${JSON.stringify(nodes.b.nodeId)}, m: ${JSON.stringify(nodes.b.machine.id)} } }) }).then((r) => r.json())`);
const bPeers = (await bgql(`{ peerNodes { nodeId address machine relation paired } }`)).data.peerNodes;
fs.writeFileSync("/tmp/661-api/t5/nodes/d1.json", JSON.stringify(d1));
console.log(JSON.stringify({ d1: { nodeId: d1.nodeId.slice(0, 8) + "…", machine: d1.machine }, pairWithNode: paired.data?.pairWithNode ?? paired.errors, bPeers: bPeers.map((p) => ({ ...p, nodeId: p.nodeId.slice(0, 8) + "…" })) }, null, 1));
