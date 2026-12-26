// Shared helpers of the autobyteus-97 API/E2E probes: a fixture application (one declared tool, a single agent and a team
// of two) on a test-owned built Studio node. Invented data only; no provider account, key or login is used.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import {
  builtServerEntry, removeOwnedTestRuntime, reserveLoopbackPort, startBuiltTestServer, testRuntimeRoot,
} from '../../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../..');
export { builtServerEntry, reserveLoopbackPort, testRuntimeRoot, removeOwnedTestRuntime };
export const TOOL = 'record_result';
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const note = (message) => console.log(`[${new Date().toISOString().slice(11, 23)}] ${message}`);

export const until = async (label, read, accept = Boolean, ms = 90_000, every = 100) => {
  const deadline = Date.now() + ms;
  let last;
  for (;;) {
    last = await read();
    if (accept(last)) return last;
    if (Date.now() > deadline) throw new Error(`Timed out: ${label}; last ${JSON.stringify(last)?.slice(0, 1500)}`);
    await sleep(every);
  }
};

/** Collects the checks of one case, prints each as it is made, and never stops the probe at the first failure. */
export const checks = (caseId) => {
  const failed = [];
  return {
    check(label, ok, detail) {
      console.log(`${ok ? 'PASS' : 'FAIL'} ${caseId} ${label}${detail === undefined ? '' : ` :: ${JSON.stringify(detail)?.slice(0, 600)}`}`);
      if (!ok) failed.push(label);
      return ok;
    },
    failed,
  };
};

const BACKEND = `const told = [];
const tell = (family) => async (envelope) => { told.push({ family, bindingId: envelope.event.binding?.bindingId ?? null,
  errorMessage: envelope.event.payload?.errorMessage ?? null }); };
const launchOf = (input) => ({ runtimeKind: input.runtimeKind, workspaceRootPath: input.workspace,
  llmModelIdentifier: input.model, autoExecuteTools: true });
export default { definitionContractVersion: '7',
  agentToolHandlers: { ${TOOL}: async (input) => ({ content: [{ type: 'text', text: 'APP result ' + input.note + ' stored' }] }) },
  eventHandlers: { runStarted: tell('RUN_STARTED'), runFailed: tell('RUN_FAILED'), runTerminated: tell('RUN_TERMINATED'), runOrphaned: tell('RUN_ORPHANED') },
  queries: {
    startSolo: async (input, context) => context.agentExecution.startAgent({ launchRequestId: input.launchRequestId,
      executionResourceRef: { source: 'bundle', kind: 'AGENT', localId: 'solo' }, launch: { kind: 'AGENT', ...launchOf(input) } }),
    startPair: async (input, context) => context.agentExecution.startAgentTeam({ launchRequestId: input.launchRequestId,
      executionResourceRef: { source: 'bundle', kind: 'AGENT_TEAM', localId: 'pair' },
      launch: { kind: 'AGENT_TEAM', mode: 'preset', launchPreset: launchOf(input) } }),
    say: async (input, context) => { try { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId,
      memberAddress: input.memberAddress }, input: { text: input.text } }); return { error: null }; }
      catch (error) { return { error: String(error?.message ?? error), code: error?.code ?? null }; } },
    get: async (input, context) => context.agentExecution.get(input.bindingId),
    stop: async (input, context) => context.agentExecution.terminate(input.bindingId),
    told: async () => told,
  } };`;

export const writeApplication = (packageRoot, applicationId = 'ab97') => {
  const app = path.join(packageRoot, 'applications', applicationId);
  const write = (relative, content) => {
    fs.mkdirSync(path.dirname(path.join(app, relative)), { recursive: true });
    fs.writeFileSync(path.join(app, relative), content);
  };
  const agent = (root, name) => {
    write(`${root}/${name}/agent.md`, `---\nname: ${name}\ndescription: AB97 ${name}\nrole: Assistant\n---\n\nFollow the request.\n`);
    write(`${root}/${name}/agent-config.json`, JSON.stringify({ toolNames: [TOOL], skillNames: [], inputProcessorNames: [],
      llmResponseProcessorNames: [], toolExecutionResultProcessorNames: [], toolInvocationPreprocessorNames: [],
      lifecycleProcessorNames: [], defaultLaunchConfig: null }));
  };
  write('ui/index.html', '<!doctype html><title>AB97</title><p>AB97 fixture</p>');
  write('application.json', JSON.stringify({ manifestVersion: '5', id: applicationId, name: 'AB97',
    ui: { entryHtml: 'ui/index.html', frontendSdkContractVersion: '7' }, backend: { bundleManifest: 'backend/bundle.json' },
    executionResourceSlots: [], agentTools: [{ name: TOOL, description: 'Hand a result to the AB97 application.',
      inputSchema: { type: 'object', properties: { note: { type: 'string', description: 'The result.' } }, required: ['note'] } }] }));
  agent('agents', 'solo');
  write('agent-teams/pair/team.md', '---\nname: pair\ndescription: Two agents of the AB97 application.\n---\nBoth hand results to the application.\n');
  write('agent-teams/pair/team-config.json', JSON.stringify({ coordinatorMemberName: 'lead',
    members: [{ memberName: 'lead', ref: 'lead', refScope: 'team_local' }, { memberName: 'helper', ref: 'helper', refScope: 'team_local' }],
    handoffs: [], avatarUrl: null, defaultLaunchConfig: null }));
  agent('agent-teams/pair/agents', 'lead');
  agent('agent-teams/pair/agents', 'helper');
  write('backend/bundle.json', JSON.stringify({ contractVersion: '1', entryModule: 'backend/entry.mjs', moduleFormat: 'esm',
    distribution: 'self-contained', targetRuntime: { engine: 'node', semver: '>=22 <27' },
    sdkCompatibility: { backendDefinitionContractVersion: '7', frontendSdkContractVersion: '7' },
    supportedExposures: { queries: true, commands: false, routes: false, graphql: false, notifications: false, eventHandlers: true, webSockets: false } }));
  write('backend/entry.mjs', BACKEND);
};

/** Every platform database row of one binding in the execution event journal, oldest first. */
export const journalRows = (runtimeRoot, bindingId) => {
  const databases = fs.readdirSync(runtimeRoot, { recursive: true }).filter((file) => path.basename(String(file)) === 'platform.sqlite');
  return databases.flatMap((file) => {
    const db = new DatabaseSync(path.join(runtimeRoot, String(file)), { readOnly: true });
    try {
      db.exec('PRAGMA busy_timeout = 5000');
      return db.prepare('select family, binding_json, payload_json from __autobyteus_execution_event_journal order by journal_sequence').all()
        .filter((row) => String(row.binding_json).includes(bindingId))
        .map((row) => ({ family: String(row.family), payload: JSON.parse(String(row.payload_json)) }));
    } finally {
      db.close();
    }
  });
};

/** A test-owned built Studio node with the fixture application imported. */
export const startNode = async ({ runtimeRoot, port, home, environment, packageRoot, importPackage = true }) => {
  const server = await startBuiltTestServer({ runtimeRoot, port: port ?? await reserveLoopbackPort(), timeoutMs: 300_000,
    environment: { HOME: home, OLLAMA_HOSTS: 'http://127.0.0.1:9', AUTOBYTEUS_SHOW_APPLICATION_RUNS: 'true', ...environment } });
  const gql = async (query, variables = {}) => {
    const reply = await fetch(`${server.serverUrl}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, variables }) });
    const body = await reply.json();
    if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
    return body.data;
  };
  const rest = async (method, route, body, credential) => {
    const headers = body === undefined ? {} : { 'content-type': 'application/json' };
    if (credential) headers.authorization = `Bearer ${credential}`;
    const reply = await fetch(`${server.serverUrl}/rest${route}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await reply.text();
    return { status: reply.status, body: text ? JSON.parse(text) : null };
  };
  if (importPackage) await gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
    { input: { sourceKind: 'LOCAL_PATH', source: packageRoot } });
  const applicationId = (await gql('{ listApplications { id localApplicationId } }')).listApplications
    .find((application) => application.localApplicationId === 'ab97').id;
  const ready = await rest('POST', `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`);
  if (ready.status !== 200) throw new Error(`ensure-ready ${ready.status} ${JSON.stringify(ready.body)}`);
  const pagePath = async () => (await rest('GET', `/applications/${encodeURIComponent(applicationId)}/page`)).body.pagePath;
  const q = async (name, input) => {
    const answer = await rest('POST', `${await pagePath()}/backend/queries/${name}`, { input });
    if (answer.status !== 200) throw new Error(`${name}: ${answer.status} ${JSON.stringify(answer.body)}`);
    return answer.body.result;
  };
  const node = {
    server, gql, rest, q, applicationId, runtimeRoot, pagePath,
    async binding(bindingId) {
      const binding = await q('get', { bindingId });
      return { status: binding?.status ?? null, lastErrorMessage: binding?.lastErrorMessage ?? null };
    },
    async bindingReads(bindingId, status, ms = 90_000) {
      return until(`binding ${status}`, () => node.binding(bindingId), (value) => value.status === status, ms);
    },
    journal: (bindingId) => journalRows(runtimeRoot, bindingId).map((row) => row.family),
    journalRows: (bindingId) => journalRows(runtimeRoot, bindingId),
    /** What the application's backend was told for one binding. */
    async told(bindingId) { return (await q('told', {})).filter((event) => event.bindingId === bindingId); },
    async say(bindingId, text, memberAddress = null) { return q('say', { bindingId, memberAddress, text }); },
    async conversation(bindingId, memberAddress = null) {
      const member = memberAddress ? `?member=${encodeURIComponent(memberAddress)}` : '';
      return (await rest('GET', `${await pagePath()}/agent-conversations/${encodeURIComponent(bindingId)}${member}`)).body;
    },
    async stop() { if (server.child.exitCode === null) await server.stop().catch(() => server.child.kill('SIGKILL')); },
  };
  return node;
};
