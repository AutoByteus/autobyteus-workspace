// DEC-042: copy the test vault's keys once into a separate sharing test node on this Mac. Prints no value, ever.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const [W, READER, PORT] = process.argv.slice(2);
const home = os.homedir();
const DATA = path.join(home, '.autobyteus-test', 'sharing-node');
const KEYFILE = path.join(home, '.autobyteus-test', 'vault-access-key');
const base = `http://127.0.0.1:${PORT}`;
if (fs.existsSync(KEYFILE)) throw new Error('access key file exists already; nothing done');
fs.mkdirSync(DATA, { recursive: true, mode: 0o700 }); fs.chmodSync(DATA, 0o700);
if (!fs.existsSync(path.join(DATA, '.env'))) fs.writeFileSync(path.join(DATA, '.env'), `APP_ENV=production\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${PORT}\n`, { mode: 0o600 });
const owner = `own_${randomBytes(32).toString('base64url')}`;
const env = { ...process.env, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: owner };
for (const k of Object.keys(env)) if (k === 'AUTOBYTEUS_TEST_VAULT' || /_API_KEY$|_TOKEN$/.test(k)) delete env[k];
const log = fs.openSync(path.join(path.dirname(DATA), 'sharing-node.log'), 'a', 0o600);
const child = spawn(process.execPath, [path.join(W, 'autobyteus-server-ts/dist/app.js'), '--port', PORT, '--host', '127.0.0.1', '--data-dir', DATA],
  { cwd: path.join(W, 'autobyteus-server-ts'), env, detached: true, stdio: ['ignore', log, log] });
child.unref();
console.log('server pid', child.pid);
const call = async (method, route, body) => {
  const res = await fetch(base + route, { method, headers: { authorization: `Bearer ${owner}`, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
};
for (let i = 0; ; i++) {
  try { if ((await fetch(`${base}/rest/health`)).ok) break; } catch {}
  if (i > 240) throw new Error('server did not start; see sharing-node.log');
  await new Promise((r) => setTimeout(r, 500));
}
const view = await call('GET', '/rest/vault');
console.log('vault state', view.status, view.json?.vault?.kind, view.json?.vault?.state);
const { openVerifiedTestVault } = await import(path.join(READER, 'vault/open-test-vault.js'));
const { readSecretEntry } = await import(path.join(READER, 'vault/read-secret-entry.js'));
const { secretId } = await import(path.join(READER, 'vault/secret-id.js'));
const ids = ['provider.openai.api-key', 'provider.anthropic.api-key', 'provider.mistral.api-key', 'provider.deepseek.api-key', 'provider.grok.api-key',
  'provider.kimi.api-key', 'provider.qwen.api-key', 'provider.glm.api-key', 'provider.minimax.api-key', 'provider.lmstudio.api-key',
  'provider.google.ai-studio.api-key', 'provider.google.vertex-express.api-key', 'search.serpapi.api-key', 'search.serper.api-key',
  'search.vertex-ai.api-key', 'test.github.token', 'test.tavily.api-key'];
const vault = await openVerifiedTestVault(path.join(home, '.autobyteus-test', 'vault'));
try {
  for (const id of ids) {
    if (!(await vault.store.hasEntry(secretId(id)))) continue;
    if (id === 'search.vertex-ai.api-key') { console.log(id, 'skipped: needs its serving config'); continue; }
    const value = (await readSecretEntry(vault.store, vault.rootKey, vault.metadata, secretId(id))).revealToTrustedConsumer();
    const body = { label: 'Default', value, ...(id === 'provider.qwen.api-key' ? { baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1' } : {}) };
    const r = await call('POST', `/rest/vault/keyrings/${encodeURIComponent(id)}/keys`, body);
    console.log(id, r.status, r.status >= 300 ? (r.json?.code ?? '') : 'added');
  }
} finally { vault.close(); }
const share = await call('PUT', '/rest/vault/sharing', { sharing: true });
console.log('sharing', share.status, share.status >= 300 ? share.json?.code : (share.json?.addresses ?? []).map((a) => `${a.reach} ${a.address}`).join(' | '));
const made = await call('POST', '/rest/vault/sharing/access-keys', { name: 'Tests on this Mac' });
if (made.status !== 201 || typeof made.json?.accessKey !== 'string') throw new Error(`access key not created: ${made.status} ${made.json?.code}`);
fs.writeFileSync(KEYFILE, made.json.accessKey, { mode: 0o600, flag: 'wx' });
console.log('access key file written', (fs.statSync(KEYFILE).mode & 0o777).toString(8));
