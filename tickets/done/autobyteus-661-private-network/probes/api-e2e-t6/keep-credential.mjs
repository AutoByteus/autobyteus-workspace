// CR-T6-004: main's credential check keeps the credential on a 5xx and on a timeout. Usage: node keep-credential.mjs <cdp> <mode: 5xx|timeout|after>
import { uiEntry } from "./ui.mjs";
const [port, mode] = [Number(process.argv[2]), process.argv[3]];
const m = await uiEntry(port);
const snap = await m.js(`window.electronAPI.getNodeRegistrySnapshot()`);
const entry = (snap.nodes ?? snap).find((n) => (n.baseUrl ?? "").includes("100.64.0.1:8000"));
if (mode === "after") {
  const g = await m.js(`fetch('http://100.64.0.1:8000/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: '{ peerNodes { nodeId } }' }) }).then(async (r) => ({ status: r.status, body: (await r.text()).slice(0, 80) })).catch((e) => ({ error: String(e) }))`);
  const st = await m.js(`window.electronAPI.getNodeAccessStates()`);
  console.log(JSON.stringify({ mode, state: (st.states ?? st)[entry.id], windowGraphql: g }));
} else {
  const t0 = Date.now();
  const r = await m.js(`window.electronAPI.checkNodeAccess(${JSON.stringify(entry.id)})`);
  console.log(JSON.stringify({ mode, ms: Date.now() - t0, state: (r.states ?? r)[entry.id], ok: r.ok }));
}
