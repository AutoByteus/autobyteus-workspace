// API/E2E temporary probe (autobyteus-732): does an app-started team run get its history summary ("what it was asked")?
// Usage: node team-summary-probe.mjs <repo root> <label>   (run under env -i; test data only)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [root, label] = process.argv.slice(2);
const boot = await import(pathToFileURL(path.join(root, 'test-support/live-e2e/test-runtime-bootstrap.mjs')).href);
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(root, 'autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs')).href);
const AGY = path.join(root, 'autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs');
const runtimeRoot = path.join(boot.testRuntimeRoot, `summary-probe-${label}-${Date.now()}`);
const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'summary-probe-')));
const out = { label, steps: {} };
const env = () => boot.createSanitizedTestEnvironment({ HOME: tmp, OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  ANTIGRAVITY_CLI_COMMAND: AGY, RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills' });
const port = await boot.reserveLoopbackPort();
let server = await boot.startBuiltTestServer({ runtimeRoot, port, timeoutMs: 240000, environment: env() });
const gql = async (query, variables = {}) => { const r = await fetch(`${server.serverUrl}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) }); return r.json(); };
const rest = async (method, route, body) => { const r = await fetch(`${server.serverUrl}/rest${route}`, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => null) }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const history = async () => (await gql(`{ listWorkspaceRunHistory(limitPerAgent: null) { workspaceRootPath teamDefinitions { runs { teamRunId summary } } } }`)).data?.listWorkspaceRunHistory ?? [];
const summaryOf = async (id) => (await history()).flatMap((g) => g.teamDefinitions.flatMap((t) => t.runs)).find((r) => r.teamRunId === id)?.summary ?? '(not listed)';
try {
  const pkg = buildConfigurationProbePackage({ destination: path.join(tmp, 'package') });
  await gql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }`, { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  const appId = (await gql('{ listApplications { id localApplicationId } }')).data.listApplications.find((a) => a.localApplicationId === 'configuration-probe').id;
  out.steps.enter = (await rest('POST', `/applications/${encodeURIComponent(appId)}/backend/ensure-ready`)).body?.state;
  await gql(`mutation { updateServerSetting(key: "AUTOBYTEUS_SHOW_APPLICATION_RUNS", value: "true") }`).catch(() => null);
  const page = await rest('GET', `/applications/${encodeURIComponent(appId)}/page`);
  const started = await rest('POST', `${page.body.pagePath}/backend/queries/launchProbeRun`, { input: { launchRequestId: 'summary-probe', text: 'Find leads for this target: summary probe' } });
  const teamRunId = started.body?.result?.teamRunId;
  out.steps.launched = { status: started.status, teamRunId };
  await sleep(8000);
  out.steps.summaryAfter8s = await summaryOf(teamRunId);
  const activity = await gql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId request status } }`, { id: appId });
  out.steps.activity = activity.data?.applicationAgentActivity ?? activity.errors?.map((e) => e.message);
  await server.stop();
  server = await boot.startBuiltTestServer({ runtimeRoot, port, timeoutMs: 240000, environment: env() });
  await sleep(4000);
  out.steps.summaryAfterRestart = await summaryOf(teamRunId);
  const indexFile = path.join(runtimeRoot, 'memory', 'team_run_history_index.json');
  out.steps.indexRowSummary = fs.existsSync(indexFile) ? JSON.stringify(JSON.parse(fs.readFileSync(indexFile, 'utf8'))).match(new RegExp(`"teamRunId":"${teamRunId}"[^}]*`))?.[0] : '(no index file)';
} catch (error) { out.error = String(error?.stack ?? error); }
finally {
  await server.stop().catch(() => server.child.kill('SIGKILL'));
  await boot.removeOwnedTestRuntime(runtimeRoot);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(JSON.stringify(out, null, 2));
}
