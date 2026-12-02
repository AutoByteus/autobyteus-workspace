// api705 (autobyteus-705 REQ-002, AC-002/AC-004 at the real server): on a built server, a custom setting set and then
// deleted through GraphQL leaves the user's .env byte-identical, for four line-ending shapes. Test data only; the server's
// own data root and HOME are temporary; its launch owner credential is random and never printed.
// Usage: node env-roundtrip.mjs <server package dir (real path)> <out dir>
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const [serverDir, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((r) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const KEY = 'API705_ROUNDTRIP_SETTING';
const body = (nl, finalNewline) => {
  const lines = ['# a comment the user wrote', 'APP_ENV=test', 'LOG_LEVEL=WARN', '', 'export USER_EXPORT=kept', 'QUOTED="a value with spaces"', 'HTTP_ACCESS_LOG_MODE=off'];
  return lines.join(nl) + (finalNewline ? nl : '');
};
const variants = [
  { name: 'lf-no-final-newline', nl: '\n', final: false },
  { name: 'lf-final-newline', nl: '\n', final: true },
  { name: 'crlf-no-final-newline', nl: '\r\n', final: false },
  { name: 'crlf-final-newline', nl: '\r\n', final: true },
];
const results = [];
for (const v of variants) {
  const root = fs.mkdtempSync('/private/tmp/api705-env-');
  const dataDir = path.join(root, 'data'); const home = path.join(root, 'home');
  fs.mkdirSync(dataDir); fs.mkdirSync(home);
  const port = await freePort(); const base = `http://127.0.0.1:${port}`;
  const credential = `own_${randomBytes(32).toString('base64url')}`;
  const envFile = path.join(dataDir, '.env');
  fs.writeFileSync(envFile, body(v.nl, v.final));
  const log = fs.openSync(path.join(out, `${v.name}-server.log`), 'w');
  const child = spawn(process.execPath, [path.join(serverDir, 'dist', 'app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', dataDir], {
    cwd: serverDir, stdio: ['ignore', log, log],
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), AUTOBYTEUS_SERVER_HOST: base, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential } });
  let exited = null; child.on('exit', (code) => { exited = code; });
  const gql = async (query, variables) => {
    const res = await fetch(`${base}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${credential}` }, body: JSON.stringify({ query, variables }) });
    return res.json();
  };
  const r = { variant: v.name };
  try {
    const end = Date.now() + 180_000;
    while (Date.now() < end) { if (exited !== null) throw new Error(`server exited ${exited}`); if (await fetch(`${base}/rest/health`).then((x) => x.ok, () => false)) break; await sleep(500); }
    const before = fs.readFileSync(envFile);
    r.beforeBytes = before.length; r.beforeEndsWithNewline = /\n$/.test(before.toString());
    r.set = (await gql('mutation($k:String!,$v:String!){updateServerSetting(key:$k,value:$v)}', { k: KEY, v: 'v1' })).data?.updateServerSetting ?? null;
    const afterSet = fs.readFileSync(envFile).toString();
    r.setLineAdded = afterSet.includes(`${KEY}=v1`);
    r.afterSetTail = JSON.stringify(afterSet.slice(-40));
    r.deleted = (await gql('mutation($k:String!){deleteServerSetting(key:$k)}', { k: KEY })).data?.deleteServerSetting ?? null;
    const after = fs.readFileSync(envFile);
    r.afterBytes = after.length;
    r.byteIdentical = Buffer.compare(before, after) === 0;
    r.otherLinesIdentical = before.toString() === after.toString();
  } catch (error) { r.error = String(error).slice(0, 300); }
  finally { child.kill('SIGTERM'); await sleep(1500); fs.rmSync(root, { recursive: true, force: true }); }
  results.push(r);
  console.log(JSON.stringify(r));
}
fs.writeFileSync(path.join(out, 'env-roundtrip.json'), `${JSON.stringify(results, null, 1)}\n`);
process.exitCode = results.every((r) => r.setLineAdded && r.byteIdentical) ? 0 : 1;
