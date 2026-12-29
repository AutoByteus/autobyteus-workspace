// What an application's agent reports when its runtime can't be used and nothing checked it before (autobyteus-68, SR-005).
// Takes the runtime check out of the BUILT launch configuration (restored afterwards), then starts a single agent and a team.
// No account and no spend: the real Codex and Claude command lines run with an empty home; "missing" names no program;
// "silent" is a program that never answers. "model gone": the real command line, and a provider on this computer that refuses the
// model with the words the real provider uses. Run from autobyteus-server-ts, after `pnpm build`:
//   env -i PATH="<node 22 bin>:<codex and claude>:/usr/bin:/bin" HOME=<temp> TMPDIR=<temp>/tmp node ../tickets/in-progress/application-open-runtime-status-68/probes/start-without-check.mts <out.json>
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = path.resolve(process.cwd(), '..');
const from = (p: string) => import(pathToFileURL(path.join(root, p)).href);
const { createSanitizedTestEnvironment, removeOwnedTestRuntime, reserveLoopbackPort, startBuiltTestServer, testRuntimeRoot } = await from('test-support/live-e2e/test-runtime-bootstrap.mjs');
const { buildConfigurationProbePackage } = await from('autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs');
const built = path.join(root, 'autobyteus-server-ts/dist/application-platform/launch-configuration/application-launch-configuration-service.js');
const original = fs.readFileSync(built, 'utf8');
const withoutCheck = original.replace('view.effectiveConfiguration && view.issues.length === 0', 'false');
if (withoutCheck === original) console.log('no check in this build: nothing taken out');
const temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'start-without-check-')));
const silent = path.join(temp, 'silent'); fs.writeFileSync(silent, '#!/bin/sh\nexec sleep 600\n', { mode: 0o755 });
const shim = path.join(temp, 'shim'); fs.writeFileSync(shim, '#!/bin/sh\necho "codex is not installed on this node yet." >&2\nexit 127\n', { mode: 0o755 });
const asked: any[] = [];
const provider = http.createServer((request, response) => { let body = ''; request.on('data', (d) => { body += d; }); request.on('end', () => {
  let model: unknown = null; try { model = JSON.parse(body).model; } catch { /* no body */ }
  if (request.method === 'POST' && model) asked.push({ path: request.url!.split('?')[0], model });
  const codex = request.url!.startsWith('/codex');
  response.writeHead(codex ? 400 : 404, { 'content-type': 'application/json' }).end(JSON.stringify(codex
    ? { detail: `The '${model}' model is not supported when using Codex with a ChatGPT account.` }
    : { type: 'error', error: { type: 'not_found_error', message: `model: ${model}` }, request_id: 'req_probe' }));
}); });
await new Promise<void>((r) => provider.listen(0, '127.0.0.1', r)); const providerUrl = `http://127.0.0.1:${(provider.address() as any).port}`;
const codexConfig = `model_provider = "probe"\n[model_providers.probe]\nname = "probe"\nbase_url = "${providerUrl}/codex"\nwire_api = "responses"\n`;
const cases: any[] = [
  { name: 'Codex model gone', runtimeKind: 'codex_app_server', model: 'gpt-gone-1', codexConfig, environment: {} },
  { name: 'Claude model gone', runtimeKind: 'claude_agent_sdk', model: 'claude-gone-1', environment: { ANTHROPIC_BASE_URL: providerUrl, ANTHROPIC_AUTH_TOKEN: 'probe-pass' } },
  { name: 'Codex signed out', runtimeKind: 'codex_app_server', model: 'gpt-6.1-terra', environment: {} },
  { name: 'Codex missing', runtimeKind: 'codex_app_server', model: 'gpt-6.1-terra', environment: { CODEX_APP_SERVER_COMMAND: path.join(temp, 'no-codex') } },
  { name: 'Codex silent', runtimeKind: 'codex_app_server', model: 'gpt-6.1-terra', environment: { CODEX_APP_SERVER_COMMAND: silent } },
  { name: 'Claude signed out', runtimeKind: 'claude_agent_sdk', model: 'sonnet', environment: {} },
  { name: 'Claude missing', runtimeKind: 'claude_agent_sdk', model: 'sonnet', environment: { PATH: '/usr/bin:/bin' } },
  // The shim AutoByteus itself writes for a runtime that is not installed (runtime-shim.ts).
  { name: 'Codex not installed yet', runtimeKind: 'codex_app_server', model: 'gpt-6.1-terra', environment: { CODEX_APP_SERVER_COMMAND: shim } },
  { name: 'AutoByteus, no key', runtimeKind: 'autobyteus', model: 'gpt-6.1-terra', environment: {} },
];
const only = process.env.ONLY; const results: any[] = [];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
try {
  fs.writeFileSync(built, withoutCheck);
  for (const c of cases.filter((c) => !only || c.name.includes(only))) {
    const dir = path.join(temp, c.name.replace(/\W+/g, '-')); fs.mkdirSync(path.join(dir, 'home/codex'), { recursive: true });
    if (c.codexConfig) fs.writeFileSync(path.join(dir, 'home/codex/config.toml'), c.codexConfig);
    const runtimeRoot = path.join(testRuntimeRoot, `without-check-${process.pid}-${Date.now()}`);
    const server = await startBuiltTestServer({ runtimeRoot, port: await reserveLoopbackPort(), timeoutMs: 400_000, environment: createSanitizedTestEnvironment({ HOME: path.join(dir, 'home'), CODEX_HOME: path.join(dir, 'home/codex'), OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9', ...c.environment }) });
    try {
      const rest = async (method: string, route: string, body?: unknown) => { const r = await fetch(`${server.serverUrl}/rest${route}`, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => null) as any }; };
      const gql = async (query: string, variables = {}) => { const r = await fetch(`${server.serverUrl}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) }); const b: any = await r.json(); if (b.errors) throw new Error(JSON.stringify(b.errors)); return b.data; };
      const { packageRoot } = buildConfigurationProbePackage({ destination: path.join(dir, 'package'), agent: true, runtimeKind: c.runtimeKind, model: c.model });
      await gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: packageRoot } });
      const id = encodeURIComponent((await gql('{ listApplications { id localApplicationId } }')).listApplications.find((a: any) => a.localApplicationId === 'configuration-probe').id);
      let t = Date.now(); const setup = (await rest('GET', `/applications/${id}/execution-resource-configurations`)).body.readiness.status; const setupMs = Date.now() - t;
      const opened = (await rest('POST', `/applications/${id}/backend/ensure-ready`)).status;
      const page = (await rest('GET', `/applications/${id}/page`)).body.pagePath;
      for (const [subject, query] of [['agent', 'launchProbeAgentRun'], ['team', 'launchProbeRun']]) {
        asked.length = 0; t = Date.now(); const start = await rest('POST', `${page}/backend/queries/${query}`, { input: { launchRequestId: `probe-${subject}`, text: 'Hello' } }); const startSeconds = (Date.now() - t) / 1000;
        const row: any = { case: c.name, subject, setup, setupMs, opened, startStatus: start.status, startSeconds, startReply: start.status === 200 ? 'started' : start.body };
        const bindingId = start.body?.result?.bindingId;
        if (bindingId) { let entries: any[] = [];
          while (Date.now() - t < 60_000) { const chat = await rest('GET', `${page}/agent-conversations/${encodeURIComponent(bindingId)}${subject === 'team' ? `?member=${encodeURIComponent('/probe')}` : ''}`); entries = chat.body?.entries ?? []; row.chatStatus = chat.status; if (entries.some((e) => e.kind === 'TURN_FAILURE')) break; await sleep(300); }
          row.errorAfterSeconds = (Date.now() - t) / 1000; row.chat = entries;
          // The run's own record is what the agents area draws.
          const records: string[] = []; const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (e.name.endsWith('.jsonl') && /turn_failure/i.test(fs.readFileSync(f, 'utf8'))) records.push(path.basename(path.dirname(f)).replace(/_[0-9a-f]{32}$/, '')); } }; walk(runtimeRoot);
          row.runRecordsWithTheFailure = records;
        }
        if (c.name.includes('model gone')) row.modelsAskedOfTheProvider = [...new Set(asked.map((a) => a.model))];
        results.push(row); console.log(JSON.stringify(row).replaceAll(temp, '<temp>').slice(0, 2500));
      }
    } finally { await server.stop().catch(() => {}); await removeOwnedTestRuntime(runtimeRoot).catch(() => {}); }
  }
} catch (error) { console.error(error); process.exitCode = 1;
} finally { fs.writeFileSync(built, original); fs.rmSync(temp, { recursive: true, force: true }); if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(results, null, 2).replaceAll(temp, '<temp>')); process.exit(); }
