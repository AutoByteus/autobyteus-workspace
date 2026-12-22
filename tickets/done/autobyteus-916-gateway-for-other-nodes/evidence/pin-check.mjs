// What a computer with another certificate receives, on this process's runtime.
import { createHash, X509Certificate } from 'node:crypto';
import { createServer } from 'node:https';
import { pinnedFetchFor } from './pinned-fetch.mjs';
const { selfSignedCertificate } = await import(process.argv[2]);
const pem = selfSignedCertificate(), right = createHash('sha256').update(new X509Certificate(pem).raw).digest('base64url');
let requests = 0; const server = createServer({ key: pem, cert: pem, minVersion: 'TLSv1.3' }, (req, res) => { requests++; res.end(`authorization ${req.headers.authorization ? 'arrived' : 'missing'}, path ${req.url}`); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
for (const [label, fp] of [['right', right], ['wrong', 'A'.repeat(43)]]) {
  const url = new URL(`https://127.0.0.1:${server.address().port}/mcp/gateway#cert-sha256=${fp}`); const p = pinnedFetchFor(url);
  for (let i = 0; i < 2; i++) { const before = requests; let r; try { r = await (await p.fetch(url, { headers: { authorization: 'Bearer test' } })).text(); } catch (e) { r = `refused: ${e.cause?.message ?? e.message}`; } console.log(process.versions.electron ? 'electron' : 'node', label, i + 1, r, `| requests received: ${requests - before}`); }
  await p.close();
}
server.close();
