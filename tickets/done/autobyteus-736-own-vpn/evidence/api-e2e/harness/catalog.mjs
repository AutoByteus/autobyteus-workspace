// API/E2E (autobyteus-736): the development catalog for the throwaway VPN networks, served on the host's loopback (the
// containers reach it as host.docker.internal). Entries: Your VPN (packed by the extensions repository's own pack.mjs
// at the branch's commit), and two stand-in overlay providers (`pn-joins` reports joined, `pn-never` never does).
// Signed with a throwaway key; the public key is written to <dir>/catalog-key.pem. Usage: node catalog.mjs <extensions worktree> <dir>
import { execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [extRepo, dir] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
const repo = path.join(dir, 'ext');
fs.rmSync(repo, { recursive: true, force: true }); fs.mkdirSync(repo);
execFileSync('/bin/sh', ['-c', `git -C '${extRepo}' archive HEAD | tar -x -C '${repo}'`]);
const platforms = ['darwin-arm64', 'darwin-x64', 'linux-x64', 'linux-arm64', 'win32-x64'];
const standin = (id, joins) => {
  const folder = path.join(repo, id);
  fs.mkdirSync(path.join(folder, 'server'), { recursive: true }); fs.mkdirSync(path.join(folder, 'ui'), { recursive: true });
  fs.writeFileSync(path.join(folder, 'extension.json'), JSON.stringify({ id, name: joins ? 'Stand-in Overlay' : 'Never Joins Overlay',
    description: 'API/E2E stand-in overlay network provider (autobyteus-736).', version: '1.0.0', contractVersion: 2, offeredOn: 'every-node',
    provides: 'private-network', platforms }, null, 2));
  fs.writeFileSync(path.join(folder, 'ui', 'index.html'), '<!doctype html><title>stand-in</title>');
  fs.writeFileSync(path.join(folder, 'server', 'index.mjs'), `const JOINS = ${joins};
export default {
  async install() {}, async start() {}, async stop() {},
  async status() { return { ready: JOINS, message: JOINS ? 'Ready.' : 'Not joined.' }; },
  actions: {
    async status() { return JOINS ? { state: 'joined', machine: { name: 'standin', ip: '100.64.0.9', id: 'mS', account: 'owner@example.com' }, message: 'joined' } : { state: 'notJoined', message: 'Not joined.' }; },
    async machines() { return []; },
    async relay() { throw new Error('no relay'); },
  },
};
`);
};
standin('pn-joins', true); standin('pn-never', false);
const { packExtension } = await import(pathToFileURL(path.join(repo, 'scripts', 'pack.mjs')).href);
const files = new Map();
const PORT = Number(process.env.API736_CATALOG_PORT ?? 47360);
const base = `http://host.docker.internal:${PORT}`;
const entries = [];
for (const id of ['private-network-own-vpn', 'pn-joins', 'pn-never']) {
  const { file, sha256, description } = await packExtension(id, { outDir: path.join(dir, 'dist') });
  files.set(path.basename(file), fs.readFileSync(file));
  entries.push({ ...description, packageUrl: `${base}/${path.basename(file)}`, sha256 });
}
const keys = generateKeyPairSync('ed25519');
const catalog = Buffer.from(JSON.stringify({ extensions: entries }));
files.set('extensions-catalog.json', catalog);
files.set('extensions-catalog.json.sig', Buffer.from(sign(null, catalog, keys.privateKey).toString('base64')));
fs.writeFileSync(path.join(dir, 'catalog-key.pem'), keys.publicKey.export({ type: 'spki', format: 'pem' }));
const server = http.createServer((req, res) => { const b = files.get(new URL(req.url, 'http://x').pathname.slice(1)); res.statusCode = b ? 200 : 404; res.end(b ?? ''); });
server.listen(PORT, '127.0.0.1', () => console.log(`catalog ${base}/extensions-catalog.json entries=${entries.map((e) => `${e.id}@${e.version}`).join(',')} sha=${createHash('sha256').update(catalog).digest('hex').slice(0, 12)}`));
