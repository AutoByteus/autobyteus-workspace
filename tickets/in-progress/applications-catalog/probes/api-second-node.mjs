#!/usr/bin/env node
// DSK-02 helper (autobyteus-46, API/E2E): a second, test-owned node for the desktop window to be bound to, with its own
// signed application listing. Ticket-owned automation, not product code.
//
// It starts a built node on its own runtime root and database (the repository's `startBuiltTestServer`), a loopback HTTPS
// publisher serving a listing signed with a throwaway key and the package file it names, turns Applications on, and writes
// `{ serverUrl, ownerCredential }` to --info-file (mode 600, owned by --owner-uid) for the desktop probe, which runs as
// another user. The info file is the only place the node's owner credential goes: it is never printed, and it is deleted
// when this process ends (SIGTERM or SIGINT), together with the node, the publisher and the runtime root.
//
// Usage (as root: the repository's test runtime and database folders belong to the worktree):
//   node api-second-node.mjs --worktree=<worktree> --info-file=<path> --owner-uid=<uid> [--work-dir=<new folder>]
import { execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const worktree = path.resolve(arg('worktree', process.cwd()));
const infoFile = path.resolve(arg('info-file'));
const ownerUid = Number(arg('owner-uid', '0'));
const workDir = path.resolve(arg('work-dir') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'api46-second-node-')));
fs.mkdirSync(workDir, { recursive: true });

const serverDir = path.join(worktree, 'autobyteus-server-ts');
const { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID: APP_ID } = await import(
  pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const { create } = createRequire(path.join(serverDir, 'package.json'))('tar');
const bootstrap = await import(pathToFileURL(path.join(worktree, 'test-support/live-e2e/test-runtime-bootstrap.mjs')).href);
const { startBuiltTestServer, createSanitizedTestEnvironment, reserveLoopbackPort, resolveTestDatabaseLocation, removeOwnedTestRuntime, testRuntimeRoot, executeGraphql } = bootstrap;

const FIELDS = [{ key: 'greeting', label: 'Greeting', kind: 'text', default: 'hello' }, { key: 'apiKey', label: 'API key', kind: 'secret' }];
const ICON = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

// the package file and the signed listing
const packageRoot = path.join(workDir, 'pkg');
buildConfigurationProbePackage({ destination: packageRoot, applicationId: APP_ID, fields: FIELDS });
const archive = path.join(workDir, `${APP_ID}-1.0.0.tar.gz`);
await create({ gzip: true, file: archive, cwd: packageRoot, portable: true }, ['applications']);
const packageBytes = fs.readFileSync(archive);
const keys = generateKeyPairSync('ed25519');
const tls = path.join(workDir, 'tls');
fs.mkdirSync(tls);
execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2',
  '-keyout', path.join(tls, 'key.pem'), '-out', path.join(tls, 'cert.pem'), '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1,DNS:localhost'], { stdio: 'ignore' });
const files = new Map();
const publisher = https.createServer({ key: fs.readFileSync(path.join(tls, 'key.pem')), cert: fs.readFileSync(path.join(tls, 'cert.pem')) }, (request, response) => {
  const body = files.get(request.url);
  if (!body) { response.writeHead(404).end(); return; }
  response.writeHead(200, { 'content-length': body.length }).end(body);
});
await new Promise(resolve => publisher.listen(0, '127.0.0.1', resolve));
const publisherUrl = `https://127.0.0.1:${publisher.address().port}`;
files.set(`/${APP_ID}-1.0.0.tar.gz`, packageBytes);
const listing = Buffer.from(JSON.stringify({ applications: [{
  id: `acme/${APP_ID}`, name: 'Configuration Probe', description: 'Takes a text and a secret.', publisher: 'Acme', version: '1.0.0', icon: ICON,
  requires: {}, packageUrl: `${publisherUrl}/${APP_ID}-1.0.0.tar.gz`, sha256: createHash('sha256').update(packageBytes).digest('hex'),
}] }));
files.set('/applications-listing.json', listing);
files.set('/applications-listing.json.sig', Buffer.from(sign(null, listing, keys.privateKey).toString('base64')));

// the node
const suffix = `api46-second-${process.pid}-${Date.now()}`;
const runtimeRoot = path.join(testRuntimeRoot, suffix);
const database = resolveTestDatabaseLocation(`file:./db/${suffix}.db`);
const homeFolder = fs.mkdtempSync(path.join(os.tmpdir(), 'api46-second-home-'));
const server = await startBuiltTestServer({
  runtimeRoot, databaseUrlOverride: database.databaseUrl, port: await reserveLoopbackPort(), timeoutMs: 240_000,
  environment: createSanitizedTestEnvironment({
    HOME: homeFolder, OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
    AUTOBYTEUS_APPLICATIONS_LISTING_URL: `${publisherUrl}/applications-listing.json`,
    AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    NODE_EXTRA_CA_CERTS: path.join(tls, 'cert.pem'),
  }),
});
// `executeGraphql` attaches the node's owner credential and throws on any GraphQL error
const enabled = await executeGraphql(server.serverUrl, 'mutation($enabled: Boolean!) { setApplicationsEnabled(enabled: $enabled) { enabled } }', { enabled: true });
if (enabled?.setApplicationsEnabled?.enabled !== true) throw new Error('Applications could not be turned on');

fs.writeFileSync(infoFile, JSON.stringify({ serverUrl: server.serverUrl, ownerCredential: server.ownerCredential }), { mode: 0o600 });
fs.chownSync(infoFile, ownerUid, ownerUid);
console.log(`second node ready at ${server.serverUrl} (listing at ${publisherUrl}); info file written`);

let stopping = false;
const stop = async () => {
  if (stopping) return;
  stopping = true;
  fs.rmSync(infoFile, { force: true });
  try { await server.stop(); } catch (error) { console.log(`node stop: ${error?.message ?? error}`); }
  await new Promise(resolve => { publisher.closeAllConnections?.(); publisher.close(resolve); });
  await removeOwnedTestRuntime(runtimeRoot, database).catch(() => undefined);
  fs.rmSync(homeFolder, { recursive: true, force: true });
  fs.rmSync(workDir, { recursive: true, force: true });
  console.log('second node stopped and removed');
  process.exit(0);
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
setInterval(() => undefined, 60_000);
