import { describe, expect, it } from 'vitest';
import type { AvailableAgentRuntimesReport } from '~/types/availableAgentRuntimes';
import { nodeReadingCatalog, switchableModels } from '../nodeReadingCatalog';

const REPORT: AvailableAgentRuntimesReport = {
  checkedAt: '2026-12-11T10:00:00.000Z',
  agentRuntimes: [
    { runtime: 'codex_app_server', name: 'Codex App Server', limits: 'not reported', models: [
      { id: 'gpt-5.5', name: 'GPT 5.5' },
      { id: 'gpt-5.5-mini', name: 'GPT 5.5 mini', blocked: { until: '2026-12-11T12:00:00.000Z', by: 'Weekly' } },
      { id: 'gpt-5.4', name: 'GPT 5.4' },
    ] },
    { runtime: 'claude_agent_sdk', name: 'Claude Agent SDK', limits: 'not reported', models: [{ id: 'sonnet', name: 'Sonnet' }] },
    { runtime: 'antigravity_cli', name: 'Antigravity', limits: 'not reported', models: 'unknown: the CLI is not signed in' },
    { runtime: 'grok_build', name: 'Grok Build', limits: 'not reported', models: [{ id: 'grok-x', name: 'Grok X', blocked: { until: null, by: 'No credit' } }] },
    { runtime: 'autobyteus', name: 'AutoByteus', providers: [
      { provider: 'LMSTUDIO', models: [{ id: 'qwen', name: 'Qwen' }] },
      { provider: 'Custom', models: 'unknown: the endpoint did not answer' },
    ] },
  ],
};
const FAILED = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5' };

describe('switchableModels (autobyteus-83 RI-1: only what can run now)', () => {
  const options = switchableModels(REPORT, FAILED);

  it('lists the models that can run now; not a blocked one, not the failed one, not what the node could not read', () => {
    expect(options.map((option) => `${option.runtimeKind}:${option.llmModelIdentifier}`)).toEqual([
      'codex_app_server:gpt-5.4', 'claude_agent_sdk:sonnet', 'autobyteus:qwen',
    ]);
  });

  it('names a model as the product\'s model menu does, and an AutoByteus model under its provider', () => {
    expect(options[0]).toMatchObject({ label: 'GPT 5.4', providerName: 'Codex App Server' });
    expect(options.at(-1)).toMatchObject({ providerName: 'LMSTUDIO' });
  });

  it('the same model of another runtime is not the failed one', () => {
    const same = switchableModels(REPORT, { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'gpt-5.5' });
    expect(same.map((option) => option.llmModelIdentifier)).toContain('gpt-5.5');
  });

  it('a runtime with no model left is not offered: nothing at all when nothing can run', () => {
    expect(switchableModels({ checkedAt: 'x', agentRuntimes: [REPORT.agentRuntimes[2]!, REPORT.agentRuntimes[3]!] }, FAILED)).toEqual([]);
  });
});

describe('nodeReadingCatalog: the model menu\'s source over a fixed list', () => {
  const catalog = nodeReadingCatalog(switchableModels(REPORT, FAILED));

  it('lists only runtimes that have a model, all usable, with their model counts', () => {
    expect(catalog.runtimes.value.map((runtime) => [runtime.runtimeKind, runtime.enabled])).toEqual([
      ['codex_app_server', true], ['claude_agent_sdk', true], ['autobyteus', true],
    ]);
    expect(catalog.enabledRuntimeKinds.value).toEqual(['codex_app_server', 'claude_agent_sdk', 'autobyteus']);
    expect(catalog.modelCount('codex_app_server')).toBe(1);
    expect(catalog.catalogState('codex_app_server')).toBe('ready');
  });

  it('groups a runtime\'s models by provider and finds a model by identity', () => {
    expect(catalog.modelGroups('autobyteus')).toEqual([{ providerName: 'LMSTUDIO', models: [expect.objectContaining({ llmModelIdentifier: 'qwen' })] }]);
    expect(catalog.findModel('claude_agent_sdk', 'sonnet')?.llmModelIdentifier).toBe('sonnet');
    expect(catalog.findModel('claude_agent_sdk', 'nope')).toBeNull();
    expect(catalog.modelLabel('claude_agent_sdk', 'nope')).toBe('nope');
  });

  it('searches across runtimes by every term; no terms, no results', () => {
    expect(catalog.search('son', ['claude_agent_sdk', 'codex_app_server']).map((option) => option.llmModelIdentifier)).toEqual(['sonnet']);
    expect(catalog.search('gpt 5.4', catalog.enabledRuntimeKinds.value).map((option) => option.llmModelIdentifier)).toEqual(['gpt-5.4']);
    expect(catalog.search('  ', catalog.enabledRuntimeKinds.value)).toEqual([]);
    expect(catalog.isSearching(['codex_app_server'])).toBe(false);
  });
});
