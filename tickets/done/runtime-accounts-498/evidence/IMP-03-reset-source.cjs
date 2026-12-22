// IMP-03 | node IMP-03-reset-source.cjs | fd3d09f28c | macOS arm64, Node 22 | 2026-12-21
// The current card's reset expression and the actual web cache with test-owned readings.
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');
const root = resolve(__dirname, '../../../..');
const ts = require(resolve(root, 'autobyteus-server-ts/node_modules/typescript'));
const web = name => readFileSync(resolve(root, 'autobyteus-web', name), 'utf8');
const card = web('components/conversation/segments/TurnFailureSegment.vue');
assert(card.includes('resetOf(await readNodeRuntimes(), props.segment.runtimeKind, props.segment.llmModelIdentifier)'));
const js = ts.transpileModule(web('services/runContinuation/nodeRuntimeReading.ts'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const resets = { Default: '2027-01-02T10:45:00.000Z', Work: '2027-01-02T13:00:00.000Z' };
let active = 'Default';
let queries = 0;
const runtime = 'codex_app_server', id = 'gpt-5.5';
const client = { query: async () => {
  queries++;
  const entry = { runtime, name: 'Codex', limits: 'not reported',
    models: [{ id, name: 'GPT', blocked: { by: 'Weekly', until: resets[active] } }] };
  return { data: { availableAgentRuntimes: { checkedAt: 'test', agentRuntimes: [entry] } } };
} };
const modules = {
  '~/graphql/queries/availableAgentRuntimesQueries': { AvailableAgentRuntimes: {} },
  '~/utils/apolloClient': { getApolloClient: () => client },
  '~/stores/windowNodeContextStore': { useWindowNodeContextStore: () => ({
    bindingRevision: 1, waitForBoundBackendReady: async () => true
  }) },
};
const api = {};
new Function('require','exports',js)(name => modules[name], api);
const { resetOf, readNodeRuntimes, forgetNodeRuntimeReading } = api;
async function show(scenario, failed) {
  const segment = { runtimeKind: runtime, llmModelIdentifier: id, accountLabel: failed };
  const actual = resetOf(await readNodeRuntimes(), segment.runtimeKind, segment.llmModelIdentifier);
  console.log(JSON.stringify({scenario, active, failed, queries, actual, expected: resets[failed]}));
  if (actual !== resets[failed]) process.exitCode = 1;
}
(async () => {
  await show('first failure', 'Default');
  active = 'Work';
  await show('Continue within 30s fails on Work', 'Work');
  forgetNodeRuntimeReading();
  await show('Work after cache reset', 'Work');
  forgetNodeRuntimeReading();
  await show('replayed Default failure after reload, or Default finishes after switch', 'Default');
})();
