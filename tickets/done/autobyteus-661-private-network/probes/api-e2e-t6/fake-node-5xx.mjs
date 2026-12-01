// CR-T6-004 5xx case: a FAKE node on 127.0.0.1 (a test double, not a product server). It answers the setup exchange with
// a credential (so the desktop's real connect stores one), then main's owner check (GET owner-credentials) with whatever
// MODE says: 500 → the credential must be kept; 401 NODE_CREDENTIAL_INVALID → forgotten (the control).
// Usage: node fake-node-5xx.mjs <cdp>
import http from "node:http";
import { uiEntry } from "./ui.mjs";
const port = Number(process.argv[2]);
let mode = "500"; const seen = [];
const srv = http.createServer((q, s) => {
  seen.push(`${q.method} ${q.url} ${q.headers.authorization ? "auth" : "-"}`);
  if (q.url === "/rest/node-access/setup-exchanges") { s.writeHead(201, { "content-type": "application/json" }); return s.end(JSON.stringify({ credentialId: "owncred_fake5xx", credential: "own_fakeCredentialForApiE2E5xxCase000000000000" })); }
  if (q.url.startsWith("/rest/node-access/owner-credentials")) {
    if (mode === "500") { s.writeHead(500, { "content-type": "application/json" }); return s.end(JSON.stringify({ error: "boom" })); }
    s.writeHead(401, { "content-type": "application/json" }); return s.end(JSON.stringify({ error: "NODE_CREDENTIAL_INVALID", code: "NODE_CREDENTIAL_INVALID", message: "no" }));
  }
  s.writeHead(404); s.end("{}");
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`;
const m = await uiEntry(port);
const now = new Date().toISOString();
const id = "remote-api-fake-5xx";
await m.js(`window.electronAPI.upsertNodeRegistry({ type: 'add', node: { id: '${id}', name: 'Fake 5xx', baseUrl: '${base}', nodeType: 'remote', createdAt: '${now}', updatedAt: '${now}' } })`);
const connected = await m.js(`window.electronAPI.connectNode('${id}', 'apie2e-setup-code')`);
const state = async () => { const st = await m.js(`window.electronAPI.getNodeAccessStates()`); return (st.states ?? st)[id]; };
const afterConnect = await state();
const c500 = await m.js(`window.electronAPI.checkNodeAccess('${id}')`); const after500 = await state();
mode = "401";
const c401 = await m.js(`window.electronAPI.checkNodeAccess('${id}')`); const after401 = await state();
await m.js(`window.electronAPI.upsertNodeRegistry({ type: 'remove', entryId: '${id}' })`);
srv.close();
console.log(JSON.stringify({ connected: connected?.ok ?? connected, afterConnect, after500, after401, requests: seen }, null, 1));
