// Architecture review round 3 (AR-009): an application's saved Codex model is no longer offered. Starts a single agent and a
// team, once on the build as it is and once with the runtime check taken out as SR-005 plans (built file restored afterwards).
// Scripted Codex app-server only: no account, no spend. Run from autobyteus-server-ts, after `pnpm build`:
//   env -i PATH="<node 22 bin>:/usr/bin:/bin" HOME=<temp> TMPDIR=<temp>/tmp node ../tickets/.../start-model-not-offered.mts <out.json>
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = path.resolve(process.cwd(), '..');
const from = (p: string) => import(pathToFileURL(path.join(root, p)).href);
const { createSanitizedTestEnvironment, removeOwnedTestRuntime, reserveLoopbackPort, startBuiltTestServer, testRuntimeRoot } = await from('test-support/live-e2e/test-runtime-bootstrap.mjs');
const { buildConfigurationProbePackage } = await from('autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs');
const built = path.join(root, 'autobyteus-server-ts/dist/application-platform/launch-configuration/application-launch-configuration-service.js');
const original = fs.readFileSync(built, 'utf8');
const withoutCheck = original.replace('view.effectiveConfiguration && view.issues.length === 0', 'false');
if (withoutCheck === original) throw new Error('no check in this build');
const temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'model-not-offered-')));
const codex = path.join(temp, 'codex');
fs.writeFileSync(codex, `#!/bin/sh\nexec "${process.execPath}" "${path.join(root, 'autobyteus-server-ts/tests/fixtures/codex-usage-limit-app-server.mjs')}" "$@"\n`, { mode: 0o755 });
const results: any[] = []; const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
try {
  for (const [build, text] of [['as it is', original], ['check taken out', withoutCheck]]) {
    fs.writeFileSync(built, text);
    const dir = path.join(temp, build.replace(/\W+/g, '-')); fs.mkdirSync(path.join(dir, 'home/codex'), { recursive: true });
    const log = path.join(dir, 'turns.jsonl'); const runtimeRoot = path.join(testRuntimeRoot, `not-offered-${process.pid}-${Date.now()}`);
    const server = await startBuiltTestServer({ runtimeRoot, port: await reserveLoopbackPort(), timeoutMs: 400_000, environment: createSanitizedTestEnvironment({ HOME: path.join(dir, 'home'), CODEX_HOME: path.join(dir, 'home/codex'), OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9', CODEX_APP_SERVER_COMMAND: codex, CODEX_FAKE_MODEL: 'gpt-offered', CODEX_FAKE_LOG: log }) });
    try {
      const rest = async (method: string, route: string, body?: unknown) => { const r = await fetch(`${server.serverUrl}/rest${route}`, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => null) as any }; };
      const gql = async (query: string, variables = {}) => { const r = await fetch(`${server.serverUrl}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) }); const b: any = await r.json(); if (b.errors) throw new Error(JSON.stringify(b.errors)); return b.data; };
      const { packageRoot } = buildConfigurationProbePackage({ destination: path.join(dir, 'package'), agent: true, runtimeKind: 'codex_app_server', model: 'gpt-gone' });
      await gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: packageRoot } });
      const id = encodeURIComponent((await gql('{ listApplications { id localApplicationId } }')).listApplications.find((a: any) => a.localApplicationId === 'configuration-probe').id);
      const setup = (await rest('GET', `/applications/${id}/execution-resource-configurations`)).body.readiness;
      await rest('POST', `/applications/${id}/backend/ensure-ready`);
      const page = (await rest('GET', `/applications/${id}/page`)).body.pagePath;
      for (const [subject, query] of [['agent', 'launchProbeAgentRun'], ['team', 'launchProbeRun']]) {
        const start = await rest('POST', `${page}/backend/queries/${query}`, { input: { launchRequestId: `probe-${subject}`, text: 'Hello' } });
        const row: any = { build, subject, readiness: setup.status, issues: setup.issues, startStatus: start.status, startReply: start.status === 200 ? 'started' : start.body };
        const bindingId = start.body?.result?.bindingId;
        if (bindingId) { const t = Date.now(); while (Date.now() - t < 15_000) { const chat = await rest('GET', `${page}/agent-conversations/${encodeURIComponent(bindingId)}${subject === 'team' ? `?member=${encodeURIComponent('/probe')}` : ''}`); row.chat = chat.body?.entries ?? chat.body; if (JSON.stringify(row.chat).match(/CODEX_OK|TURN_FAILURE/)) break; await sleep(300); } }
        row.codexTurns = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n').map((l) => { const { model, mode } = JSON.parse(l); return { model, mode }; }) : [];
        results.push(row); console.log(JSON.stringify(row).replaceAll(temp, '<temp>').slice(0, 2500));
      }
    } finally { await server.stop().catch(() => {}); await removeOwnedTestRuntime(runtimeRoot).catch(() => {}); }
  }
} catch (error) { console.error(error); process.exitCode = 1;
} finally { fs.writeFileSync(built, original); fs.rmSync(temp, { recursive: true, force: true }); if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(results, null, 2).replaceAll(temp, '<temp>')); process.exit(); }
