#!/usr/bin/env node
// REL-01 (API/E2E, autobyteus-46: AC-012, AC-014, REQ-013, REQ-015, SCN-007, residual 1 of the code review): the
// maintainer's way from a real packed application to a node that lists, installs and updates it, with throwaway keys,
// everything local and nothing published.
//
//   1. the real brief-studio package (`autobyteus-app pack`) packed with the documented command
//      `tar -C dist/importable-package -czf <id>-<version>.tar.gz .`;
//   2. the published repository's own steps, run as its workflow `release-listing.yml` runs them (the `run:` steps of its
//      `check` and `release` jobs, read from the file, in order): `node --test "tests/*.test.mjs"`, `check-listing.mjs`,
//      `sign-listing.mjs`, and the `gh release view/create/upload --clobber` step against a stand-in `gh` that records its calls
//      and stores the assets as release `listing`;
//   3. a loopback HTTPS publisher that serves the stored assets under the URL shape of the real release
//      (`/AutoByteus/autobyteus-applications/releases/download/listing/<asset>`);
//   4. built nodes: one with the override pointing at that URL and the throwaway public key (lists, installs, updates,
//      removes), one that installs the same package file (share-the-file path), one with no override (the built-in source).
//
// Negative controls: a wrong checksum, a wrong `requires` and a key that is not the repository's public key stop the
// repository's scripts; a listing signed with another key is UNVERIFIED on the node.
//
// Usage: node api-release-emulation.mjs --worktree <worktree> --package-root <dist/importable-package> --repo <repository folder>
//          --workflow <release-listing.yml> --out <new empty folder>
// Prerequisite: `pnpm -C autobyteus-server-ts build`; `openssl`, `tar`, `python3` with PyYAML. Never uses the real signing key.
import { execFileSync, spawn } from 'node:child_process';
import { createHash, createPrivateKey, sign } from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const arg = (name) => { const index = process.argv.indexOf(`--${name}`); return index >= 0 ? process.argv[index + 1] : undefined; };
const worktree = path.resolve(arg('worktree'));
const packageRoot = path.resolve(arg('package-root'));
const repoSource = path.resolve(arg('repo'));
const workflowFile = path.resolve(arg('workflow'));
const out = path.resolve(arg('out'));
if (fs.existsSync(out) && fs.readdirSync(out).length > 0) throw new Error('--out must be a new, empty folder');
fs.mkdirSync(out, { recursive: true });

const results = [];
const record = (id, ok, detail) => { results.push({ id, result: ok ? 'Pass' : 'Fail', detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}: ${detail}`); };
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
/** Runs a child process without blocking this process's event loop (the publisher below is served by it). */
const exec = (command, args, options) => new Promise((resolve) => {
  const child = spawn(command, args, { ...options, stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const timer = setTimeout(() => child.kill('SIGKILL'), 300_000);
  child.on('close', (status) => { clearTimeout(timer); resolve({ status, stdout, stderr }); });
});

const bootstrap = await import(pathToFileURL(path.join(worktree, 'test-support/live-e2e/test-runtime-bootstrap.mjs')).href);
const { startBuiltTestServer, createSanitizedTestEnvironment, reserveLoopbackPort, resolveTestDatabaseLocation, removeOwnedTestRuntime, testRuntimeRoot } = bootstrap;

// --- keys and certificate (throwaway) ---------------------------------------------------------------------------------
const keys = path.join(out, 'keys');
fs.mkdirSync(keys);
const privateKeyFile = path.join(keys, 'signing-key.pem');
execFileSync('openssl', ['genpkey', '-algorithm', 'ed25519', '-out', privateKeyFile], { stdio: 'ignore' });
const publicKeyFile = path.join(keys, 'listing-public-key.pem');
execFileSync('openssl', ['pkey', '-in', privateKeyFile, '-pubout', '-out', publicKeyFile], { stdio: 'ignore' });
const strangerKeyFile = path.join(keys, 'stranger-key.pem');
execFileSync('openssl', ['genpkey', '-algorithm', 'ed25519', '-out', strangerKeyFile], { stdio: 'ignore' });
const tls = path.join(out, 'tls');
fs.mkdirSync(tls);
execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-keyout', path.join(tls, 'key.pem'),
  '-out', path.join(tls, 'cert.pem'), '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1,DNS:localhost'], { stdio: 'ignore' });

// --- 1. the documented pack command ------------------------------------------------------------------------------------
const manifest = JSON.parse(fs.readFileSync(path.join(packageRoot, 'applications/brief-studio/application.json'), 'utf8'));
const bundle = JSON.parse(fs.readFileSync(path.join(packageRoot, 'applications/brief-studio', manifest.backend.bundleManifest), 'utf8'));
const releases = path.join(out, 'package-releases');
fs.mkdirSync(releases);
const packFile = (version) => {
  const file = path.join(releases, `${manifest.id}-${version}.tar.gz`);
  execFileSync('tar', ['-C', packageRoot, '-czf', file, '.']);
  return file;
};
const v100 = packFile('1.0.0');
const entries = execFileSync('tar', ['-tzf', v100], { encoding: 'utf8' }).split('\n').filter(Boolean);
const outsideApplication = entries.filter((name) => name !== './' && name !== './applications/' && !name.startsWith('./applications/brief-studio'));
record('REL-01a', fs.statSync(v100).size < 100 * 1024 * 1024 && entries.some((name) => /^\.\/applications\/brief-studio\/application\.json$/.test(name)),
  `the documented tar command packed ${entries.length} entries, ${fs.statSync(v100).size} bytes; entries outside applications/${manifest.id}/: ${JSON.stringify(outsideApplication)} (the docs say the file holds exactly one folder)`);

// --- the repository: a copy, with the throwaway public key and one entry -----------------------------------------------
const repo = path.join(out, 'repo');
fs.cpSync(repoSource, repo, { recursive: true });
fs.copyFileSync(publicKeyFile, path.join(repo, 'listing-public-key.pem'));
const port = await new Promise((resolve) => { const probe = https.createServer(); probe.listen(0, '127.0.0.1', () => { const p = probe.address().port; probe.close(() => resolve(p)); }); });
const publisherUrl = `https://127.0.0.1:${port}`;
const iconSvg = fs.readFileSync(path.join(packageRoot, 'applications/brief-studio', manifest.icon));
const entryFor = (version, file, extra = {}) => ({
  id: `acme/${manifest.id}`, name: manifest.name, description: manifest.description, publisher: 'Acme Test', version,
  icon: `data:image/svg+xml;base64,${iconSvg.toString('base64')}`,
  requires: { manifestVersion: String(manifest.manifestVersion), frontendSdkContractVersion: String(manifest.ui.frontendSdkContractVersion), backendDefinitionContractVersion: String(bundle.sdkCompatibility.backendDefinitionContractVersion) },
  packageUrl: `${publisherUrl}/packages/${path.basename(file)}`, sha256: sha256(fs.readFileSync(file)), ...extra,
});
const listingFile = path.join(repo, 'applications-listing.json');
const writeListing = (listedEntries) => fs.writeFileSync(listingFile, `${JSON.stringify({ applications: listedEntries }, null, 2)}\n`);

// --- 3. the publisher (serves package files and the stored release assets) ----------------------------------------------
const releaseStore = path.join(out, 'release-store');
const assetPath = '/AutoByteus/autobyteus-applications/releases/download/listing';
const publisher = https.createServer({ key: fs.readFileSync(path.join(tls, 'key.pem')), cert: fs.readFileSync(path.join(tls, 'cert.pem')) }, (request, response) => {
  const url = request.url ?? '';
  const file = url.startsWith('/packages/') ? path.join(releases, path.basename(url)) : url.startsWith(`${assetPath}/`) ? path.join(releaseStore, 'listing', path.basename(url)) : null;
  if (!file || !fs.existsSync(file)) { response.writeHead(404).end(); return; }
  const body = fs.readFileSync(file);
  response.writeHead(200, { 'content-length': body.length }).end(body);
});
await new Promise((resolve) => publisher.listen(port, '127.0.0.1', resolve));

// --- 2. the workflow's own steps ------------------------------------------------------------------------------------------
const workflow = JSON.parse(execFileSync('python3', ['-I', '-c', 'import json,sys,yaml; print(json.dumps(yaml.safe_load(open(sys.argv[1]))))', workflowFile], { encoding: 'utf8' }));
const stepsOf = (job) => workflow.jobs[job].steps.filter((step) => typeof step.run === 'string');
const bin = path.join(out, 'bin');
fs.mkdirSync(bin);
const ghLog = path.join(out, 'gh-calls.log');
fs.writeFileSync(path.join(bin, 'gh'), `#!/bin/sh
# A stand-in for the GitHub CLI: records every call, keeps releases as folders under ${releaseStore}.
echo "gh $*" >> "${ghLog}"
case "$1 $2" in
  "release view") [ -d "${releaseStore}/$3" ] ;;
  "release create") mkdir -p "${releaseStore}/$3" ;;
  "release upload") tag="$3"; shift 3; for item in "$@"; do case "$item" in --*) ;; *) cp "$item" "${releaseStore}/$tag/";; esac; done ;;
  *) echo "unexpected gh call: $*" >&2; exit 2 ;;
esac
`, { mode: 0o755 });
const runnerTemp = path.join(out, 'runner-temp');
fs.mkdirSync(runnerTemp);
const expression = (text, env) => text.replace(/\$\{\{\s*([^}]+?)\s*\}\}/g, (_, name) => env[name.replace(/^secrets\.|^github\./, '')] ?? '');
const runSteps = async (job, extraEnv = {}) => {
  const outcome = [];
  for (const step of stepsOf(job)) {
    const stepEnv = Object.fromEntries(Object.entries(step.env ?? {}).map(([key, value]) => [key, expression(String(value), { APPLICATIONS_LISTING_SIGNING_KEY: fs.readFileSync(privateKeyFile, 'utf8'), token: 'not-a-token', ...extraEnv })]));
    const run = await exec('bash', ['-ec', step.run], {
      cwd: repo,
      env: { PATH: `${bin}:${process.env.PATH}`, HOME: out, RUNNER_TEMP: runnerTemp, NODE_EXTRA_CA_CERTS: path.join(tls, 'cert.pem'), ...stepEnv },
    });
    outcome.push({ name: step.name, status: run.status, tail: `${run.stdout}${run.stderr}`.trim().split('\n').slice(-3).join(' | ').slice(0, 400) });
    if (run.status !== 0) break;
  }
  return outcome;
};
const failed = (outcome) => outcome.find((step) => step.status !== 0);

writeListing([entryFor('1.0.0', v100)]);
const check = await runSteps('check');
record('REL-01b', !failed(check) && check.length === 2, `the check job's ${check.length} run steps pass: ${check.map((step) => `${step.name}: exit ${step.status}`).join('; ')}; last output: ${check.at(-1)?.tail}`);

// negative controls on the repository's own scripts
const node = (script, extra = []) => exec(process.execPath, [path.join(repo, 'scripts', script), ...extra], { cwd: repo, env: { ...process.env, NODE_EXTRA_CA_CERTS: path.join(tls, 'cert.pem') } });
writeListing([entryFor('1.0.0', v100, { sha256: '0'.repeat(64) })]);
const wrongSha = await node('check-listing.mjs', ['--listing', 'applications-listing.json']);
record('REL-01c1', wrongSha.status !== 0 && /hashes to/.test(wrongSha.stdout + wrongSha.stderr), `a wrong sha256 stops the check: exit ${wrongSha.status}`);
writeListing([entryFor('1.0.0', v100, { requires: { manifestVersion: '5', frontendSdkContractVersion: '1', backendDefinitionContractVersion: '7' } })]);
const wrongRequires = await node('check-listing.mjs', ['--listing', 'applications-listing.json']);
record('REL-01c2', wrongRequires.status !== 0 && /requires says/.test(wrongRequires.stdout + wrongRequires.stderr), `a wrong requires stops the check: exit ${wrongRequires.status}`);
writeListing([entryFor('1.0.0', v100)]);
const strangerSign = await exec(process.execPath, [path.join(repo, 'scripts/sign-listing.mjs'), '--listing', 'applications-listing.json', '--public-key', 'listing-public-key.pem', '--out', path.join(out, 'stranger-release')],
  { cwd: repo, env: { ...process.env, APPLICATIONS_LISTING_SIGNING_KEY: fs.readFileSync(strangerKeyFile, 'utf8') } });
record('REL-01c3', strangerSign.status !== 0 && /does not match the public key/.test(strangerSign.stdout + strangerSign.stderr), `a key that is not the repository's stops the signing: exit ${strangerSign.status}; nothing written: ${!fs.existsSync(path.join(out, 'stranger-release'))}`);

// the release job: sign, then the gh step (first release: create + upload)
const release1 = await runSteps('release');
const calls1 = fs.readFileSync(ghLog, 'utf8').trim().split('\n');
const stored = () => fs.existsSync(path.join(releaseStore, 'listing')) ? fs.readdirSync(path.join(releaseStore, 'listing')).sort() : [];
record('REL-01d', !failed(release1) && JSON.stringify(stored()) === JSON.stringify(['applications-listing.json', 'applications-listing.json.sig']) && calls1.some((line) => line.startsWith('gh release create listing')) && calls1.some((line) => /gh release upload listing .*--clobber/.test(line)),
  `the release job's steps ran in order: ${release1.map((step) => `${step.name}: exit ${step.status}`).join('; ')}; gh calls: ${calls1.map((line) => line.slice(0, 60)).join(' | ')}; the release holds ${stored().join(', ')}`);

// --- 4. nodes ---------------------------------------------------------------------------------------------------------------
const owned = [];
const servers = [];
const startNode = async (label, environment) => {
  const runtimeRoot = path.join(testRuntimeRoot, `rel-${label}-${process.pid}-${Date.now()}`);
  const database = resolveTestDatabaseLocation(`file:./db/rel-${label}-${process.pid}.db`);
  owned.push({ runtimeRoot, database });
  const server = await startBuiltTestServer({
    runtimeRoot, databaseUrlOverride: database.databaseUrl, port: await reserveLoopbackPort(), timeoutMs: 240_000,
    environment: createSanitizedTestEnvironment({ HOME: fs.mkdtempSync(path.join(out, `home-${label}-`)), OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9', ...environment }),
  });
  servers.push(server);
  const graphql = async (query, variables = {}) => (await (await fetch(`${server.serverUrl}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) })).json());
  const rest = async (method, route, body, headers = {}) => { const response = await fetch(`${server.serverUrl}/rest${route}`, { method, headers: { ...headers, ...(body && !Buffer.isBuffer(body) ? { 'content-type': 'application/json' } : {}) }, body: body && !Buffer.isBuffer(body) ? JSON.stringify(body) : body ? new Uint8Array(body) : undefined }); return { status: response.status, body: await response.json().catch(() => null) }; };
  return { server, graphql, rest, runtimeRoot, view: async () => (await graphql('query { applicationListing(refresh: true) { status items { listingId name version publisher installedVersion updateAvailable needsNewerAutoByteus } } }')).data.applicationListing };
};
const listingEnv = (publicKeyFileForNode) => ({
  AUTOBYTEUS_APPLICATIONS_LISTING_URL: `${publisherUrl}${assetPath}/applications-listing.json`,
  AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY: fs.readFileSync(publicKeyFileForNode, 'utf8'), NODE_EXTRA_CA_CERTS: path.join(tls, 'cert.pem'),
});
const applications = async (node) => (await node.graphql('{ listApplications { id localApplicationId packageId } }')).data.listApplications;
try {
  const listed = await startNode('listed', listingEnv(publicKeyFile));
  const view1 = await listed.view();
  record('REL-01e', view1.status === 'VERIFIED' && view1.items.length === 1 && view1.items[0].listingId === `acme/${manifest.id}` && view1.items[0].installedVersion === null,
    `the node verifies the released listing and shows ${view1.items.map((item) => `${item.name} ${item.version} by ${item.publisher}`).join(', ')} (status ${view1.status})`);
  const installed = await listed.graphql('mutation($id: String!) { installListedApplication(listingId: $id) { status items { listingId installedVersion } } }', { id: `acme/${manifest.id}` });
  const apps = await applications(listed);
  const app = apps.find((item) => item.localApplicationId === manifest.id);
  const page = app ? await listed.rest('GET', `/applications/${encodeURIComponent(app.id)}/page`) : { status: 0 };
  record('REL-01f', !installed.errors && Boolean(app) && page.status === 200, `Install from the released listing installs the real application and its page opens (page ${page.status}, package ${app?.packageId}); errors: ${JSON.stringify(installed.errors?.map((entry) => entry.message))}`);

  // a second release run: version 1.0.1 replaces the assets (--clobber), the node offers Update and updates
  const v101 = packFile('1.0.1');
  writeListing([entryFor('1.0.1', v101)]);
  const check2 = await runSteps('check');
  const release2 = await runSteps('release');
  const calls2 = fs.readFileSync(ghLog, 'utf8').trim().split('\n').slice(calls1.length);
  record('REL-01g', !failed(check2) && !failed(release2) && !calls2.some((line) => line.startsWith('gh release create')) && calls2.some((line) => /gh release upload listing .*--clobber/.test(line)),
    `the second release run only replaces the assets (calls: ${calls2.map((line) => line.slice(0, 50)).join(' | ')})`);
  const view2 = await listed.view();
  const updated = await listed.graphql('mutation($id: String!) { updateListedApplication(listingId: $id) { status items { listingId installedVersion } } }', { id: `acme/${manifest.id}` });
  const view3 = await listed.view();
  record('REL-01h', view2.items[0]?.updateAvailable === true && !updated.errors && view3.items[0]?.installedVersion === '1.0.1' && (await applications(listed)).find((item) => item.localApplicationId === manifest.id)?.id === app?.id,
    `Update available ${view2.items[0]?.updateAvailable}, then installed ${view3.items[0]?.installedVersion}, same application id: ${(await applications(listed)).find((item) => item.localApplicationId === manifest.id)?.id === app?.id}`);

  // a listing signed by another key: the node refuses it
  const strangerListing = fs.readFileSync(path.join(releaseStore, 'listing/applications-listing.json'));
  fs.writeFileSync(path.join(releaseStore, 'listing/applications-listing.json.sig'), sign(null, strangerListing, createPrivateKey(fs.readFileSync(strangerKeyFile))).toString('base64'));
  const strangerView = await listed.view();
  record('REL-01i', strangerView.status === 'UNVERIFIED' && strangerView.items.every((item) => item.version === null), `a listing signed with another key is ${strangerView.status} and offers nothing; ${strangerListing.length} bytes unchanged`);
  const remove = await listed.graphql('mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }', { id: `application-listing:acme/${manifest.id}` });
  record('REL-01j', !remove.errors && !(await applications(listed)).some((item) => item.localApplicationId === manifest.id), 'Remove works while the listing is unverified (installed applications are unaffected by the list)');
  await listed.server.stop();

  // the share-the-file path with the same package file, on a node with no override
  const filed = await startNode('filed', {});
  const upload = await filed.rest('POST', `/application-package-files?fileName=${encodeURIComponent(path.basename(v100))}&replace=false`, fs.readFileSync(v100), { 'content-type': 'application/octet-stream' });
  const fileApp = (await applications(filed)).find((item) => item.localApplicationId === manifest.id);
  const filePage = fileApp ? await filed.rest('GET', `/applications/${encodeURIComponent(fileApp.id)}/page`) : { status: 0 };
  record('REL-01k', upload.status === 200 && Boolean(fileApp) && filePage.status === 200, `the same documented file installs as a file (upload ${upload.status}, package ${upload.body?.packageId}, page ${filePage.status})`);

  // a node with no override: the built-in source (no release exists before OA-002)
  const builtIn = await startNode('builtin', {});
  const view = await builtIn.view();
  const realUrl = 'https://github.com/AutoByteus/autobyteus-applications/releases/download/listing/applications-listing.json';
  const head = await fetch(realUrl, { method: 'HEAD', redirect: 'follow' }).then((response) => response.status, () => 0);
  record('REL-01l', (head === 404 && view.status === 'UNREACHABLE') || (head === 200 && view.status === 'VERIFIED'),
    `the real release URL answers HTTP ${head}; a node with the built-in source shows ${view.status} (before the first release: UNREACHABLE; after it: VERIFIED with its entries)`);
} catch (error) {
  record('REL-01-run', false, `stopped: ${error?.stack || error}`);
} finally {
  for (const server of servers) await server.stop().catch(() => undefined);
  for (const target of owned) await removeOwnedTestRuntime(target.runtimeRoot, target.database).catch(() => undefined);
  await new Promise((resolve) => publisher.close(resolve));
  fs.rmSync(keys, { recursive: true, force: true });
  fs.writeFileSync(path.join(out, 'result.json'), `${JSON.stringify({ finishedAt: new Date().toISOString(), result: results.every((item) => item.result === 'Pass') ? 'Pass' : 'Fail', results }, null, 2)}\n`);
  console.log(`${results.every((item) => item.result === 'Pass') ? 'Pass' : 'Fail'}: ${path.join(out, 'result.json')}`);
  process.exitCode = results.every((item) => item.result === 'Pass') ? 0 : 1;
}
