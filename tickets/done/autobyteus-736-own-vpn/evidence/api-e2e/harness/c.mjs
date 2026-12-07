// API/E2E (autobyteus-736) client inside a throwaway container. The owner credential is read from /root/cred (made in the
// container, never printed). Usage:
//   node /tools/c.mjs gql '<query>' [base]            GraphQL as the owner (prints the JSON answer)
//   node /tools/c.mjs rest METHOD PATH [json] [base]  REST as the owner (prints {status, body})
//   node /tools/c.mjs status URL                      a client's unauthenticated GET URL/rest/remote-access/status
//   node /tools/c.mjs watch URL SECONDS OUT           polls status every 500 ms, writes JSON lines to OUT, prints a summary
import fs from 'node:fs';
const [cmd, ...args] = process.argv.slice(2);
const cred = () => fs.readFileSync('/root/cred', 'utf8').trim();
const BASE = 'http://127.0.0.1:8000';
const status = async (url) => {
  try {
    const r = await fetch(`${url}/rest/remote-access/status`, { signal: AbortSignal.timeout(4000) });
    const t = await r.text(); let code = null; try { const j = JSON.parse(t); code = j.code ?? (j.nodeId ? 'nodeId' : null); } catch {}
    return { http: r.status, code };
  } catch (e) { return { http: 0, code: e.name === 'TimeoutError' ? 'TIMEOUT' : (e.cause?.code ?? 'ERROR') }; }
};
if (cmd === 'gql') {
  const r = await fetch(`${args[1] ?? BASE}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${cred()}` }, body: JSON.stringify({ query: args[0] }) });
  console.log((await r.text()).slice(0, 4000));
} else if (cmd === 'rest') {
  const [method, p, body, base] = args;
  const r = await fetch(`${base ?? BASE}${p}`, { method, headers: { authorization: `Bearer ${cred()}`, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body || undefined });
  console.log(JSON.stringify({ status: r.status, body: (await r.text()).replace(/abps_[A-Za-z0-9_-]+/g, 'abps_<redacted>').slice(0, 3000) }));
} else if (cmd === 'status') {
  console.log(JSON.stringify(await status(args[0])));
} else if (cmd === 'watch') {
  const [url, seconds, out] = args; const end = Date.now() + Number(seconds) * 1000; const rows = [];
  while (Date.now() < end) { const s = await status(url); rows.push({ t: Date.now(), ...s }); fs.appendFileSync(out, JSON.stringify(rows.at(-1)) + '\n'); await new Promise((r) => setTimeout(r, 500)); }
  const by = rows.reduce((m, r) => { const k = `${r.http}${r.code ? ' ' + r.code : ''}`; m[k] = (m[k] ?? 0) + 1; return m; }, {});
  console.log(JSON.stringify({ samples: rows.length, by }));
} else if (cmd === 'code-address') {
  // Create an access code as the owner and print only where it points (the code itself is never printed).
  const r = await fetch(`${BASE}/rest/node-access/access-codes`, { method: 'POST', headers: { authorization: `Bearer ${cred()}` } });
  const t = await r.text(); let address = null;
  try { const code = JSON.stringify(JSON.parse(t)).match(/abps_[A-Za-z0-9_-]+/)?.[0]; if (code) address = JSON.parse(Buffer.from(code.slice(5), 'base64url').toString()).address; } catch {}
  console.log(JSON.stringify({ status: r.status, address, body: address ? undefined : t.replace(/abps_[A-Za-z0-9_-]+/g, 'abps_<redacted>').slice(0, 400) }));
} else if (cmd === 'nodeid') {
  const r = await fetch(`${BASE}/rest/remote-access/status`, { headers: { authorization: `Bearer ${cred()}` } });
  const t = await r.text(); console.log(t.match(/"nodeId":"([^"]+)"/)?.[1] ?? '');
} else { console.error('usage'); process.exit(2); }
