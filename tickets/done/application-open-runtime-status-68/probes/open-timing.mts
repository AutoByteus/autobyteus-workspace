// How long the reads behind opening an application take, by how the application's runtime answers (autobyteus-68).
// No model, no account: the scripted Codex CLI. Run from autobyteus-server-ts, after `pnpm build`, in a clean environment:
//   env -i PATH="<node 22 bin>:/usr/bin:/bin" HOME=<temp> TMPDIR=<temp>/tmp node ../tickets/in-progress/application-open-runtime-status-68/probes/open-timing.mts <out.json>
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = path.resolve(process.cwd(), '..');
const from = (p: string) => import(pathToFileURL(path.join(root, p)).href);
const { createSanitizedTestEnvironment, removeOwnedTestRuntime, reserveLoopbackPort, startBuiltTestServer, testRuntimeRoot } = await from('test-support/live-e2e/test-runtime-bootstrap.mjs');
const { buildConfigurationProbePackage } = await from('autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs');
const here = path.dirname(new URL(import.meta.url).pathname);
const temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'open-timing-')));
const state = path.join(temp, 'state'); fs.mkdirSync(state); fs.mkdirSync(path.join(temp, 'cli')); fs.mkdirSync(path.join(temp, 'bin'));
fs.symlinkSync(path.join(root, 'autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs'), path.join(temp, 'cli/codex'));
fs.chmodSync(path.join(here, 'slow-codex.mjs'), 0o755); fs.symlinkSync(path.join(here, 'slow-codex.mjs'), path.join(temp, 'bin/codex'));
const set = (f: string, v: string) => fs.writeFileSync(path.join(state, f), v);
const lines = (f: string) => { try { return fs.readFileSync(path.join(state, f), 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
set('codex-account', 'signedIn'); set('codex-models', 'gpt-5.6-luna'); set('codex-turn', 'complete');
const APPS = Number(process.env.APPS ?? 2), MEMBERS = Number(process.env.MEMBERS ?? 3);
const packages = Array.from({ length: APPS }, (_, n) => {
  const built = buildConfigurationProbePackage({ destination: path.join(temp, `package-${n}`), applicationId: `open-probe-${n}`, runtimeKind: 'codex_app_server', model: 'gpt-5.6-luna' });
  const team = path.join(built.applicationRoot, 'agent-teams/probe-team'); const agents = path.join(team, 'agents');
  fs.rmSync(agents, { recursive: true, force: true });
  const launch = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna' };
  const members = Array.from({ length: MEMBERS }, (_, i) => `member-${i}`);
  for (const m of members) { fs.mkdirSync(path.join(agents, m), { recursive: true });
    fs.writeFileSync(path.join(agents, m, 'agent.md'), `---\nname: ${m}\ndescription: ${m}.\ncategory: Testing\nrole: ${m}\n---\nAnswer.\n`);
    fs.writeFileSync(path.join(agents, m, 'agent-config.json'), JSON.stringify({ toolNames: [], skillNames: [], defaultLaunchConfig: launch })); }
  fs.writeFileSync(path.join(team, 'team-config.json'), JSON.stringify({ coordinatorMemberName: members[0], members: members.map((m) => ({ memberName: m, ref: m, refScope: 'team_local' })), handoffs: [], avatarUrl: null, defaultLaunchConfig: { ...launch, llmConfig: null } }));
  return built.packageRoot; });
const runtimeRoot = path.join(testRuntimeRoot, `open-timing-${process.pid}-${Date.now()}`); const home = path.join(temp, 'home'); fs.mkdirSync(home);
const start = async () => startBuiltTestServer({ runtimeRoot, port: await reserveLoopbackPort(), timeoutMs: 400_000, environment: createSanitizedTestEnvironment({ HOME: home, OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9', CODEX_APP_SERVER_COMMAND: path.join(temp, 'bin/codex'), CODEX_APP_SERVER_REQUEST_TIMEOUT_MS: '15000', FAKE_RUNTIME_STATE_DIR: state }) });
const results: any[] = [];
const measure = async (what: string, work: () => Promise<any>) => {
  const lists = lines('model-lists.log'), servers = lines('codex-app-server.pids'), t = Date.now(); const answer = await work();
  const row = { what, seconds: +((Date.now() - t) / 1000).toFixed(2), modelListsAsked: lines('model-lists.log') - lists, codexProcessesStarted: lines('codex-app-server.pids') - servers, answer };
  results.push(row); console.log(JSON.stringify(row)); return row; };
let server: any;
const rest = async (method: string, route: string) => { const r = await fetch(`${server.serverUrl}/rest${route}`, { method }); return { status: r.status, body: await r.json().catch(() => null) as any }; };
const gql = async (query: string, variables = {}) => { const r = await fetch(`${server.serverUrl}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) }); const b: any = await r.json(); if (b.errors) throw new Error(JSON.stringify(b.errors)); return b.data; };
const view = (id: string) => async () => { const { status, body } = await rest('GET', `/applications/${encodeURIComponent(id)}/execution-resource-configurations`); return { status, readiness: body?.readiness?.status, codes: [...new Set((body?.readiness?.issues ?? []).map((i: any) => i.code))] }; };
try {
  server = await start();
  for (const [n, source] of packages.entries()) await measure(`import application ${n + 1} of ${APPS}`, async () => { await gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source } }); });
  const ids = (await gql('{ listApplications { id localApplicationId } }')).listApplications.filter((a: any) => a.localApplicationId.startsWith('open-probe')).map((a: any) => a.id);
  for (const delay of ['0', '1000', 'never']) { set('model-list-delay', delay); for (const n of [1, 2]) await measure(`setup read ${n}, model list after ${delay} ms, 1 team of ${MEMBERS}`, view(ids[0])); }
  set('model-list-delay', '0'); await measure('start the application (ensure-ready)', async () => (await rest('POST', `/applications/${encodeURIComponent(ids[0])}/backend/ensure-ready`)).status);
  for (const delay of ['0', '1000']) { set('model-list-delay', delay); await server.stop(); await measure(`server start with ${APPS} applications, model list after ${delay} ms`, async () => { server = await start(); }); }
} finally { await server?.stop().catch(() => {}); await removeOwnedTestRuntime(runtimeRoot).catch(() => {}); fs.rmSync(temp, { recursive: true, force: true }); if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(results, null, 2)); process.exit(); }
