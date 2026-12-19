import { describe, expect, it } from 'vitest';
import { AgentRunConfig } from '../../../../../src/agent-execution/domain/agent-run-config.js';
import { AgentRunContext } from '../../../../../src/agent-execution/domain/agent-run-context.js';
import { AgentRunEventType } from '../../../../../src/agent-execution/domain/agent-run-event.js';
import { TokenUsageEventEnrichmentTransformer } from '../../../../../src/agent-execution/events/processors/token-usage/token-usage-event-enrichment-transformer.js';
import { TokenUsageContextEnricher } from '../../../../../src/agent-execution/events/processors/token-usage/token-usage-context-enricher.js';
import { TokenUsageSnapshotDeltaNormalizer } from '../../../../../src/token-usage/projections/token-usage-snapshot-delta-normalizer.js';
import { TokenUsageComponentBasisResolver } from '../../../../../src/token-usage/projections/token-usage-component-basis-resolver.js';
import { TokenCostCalculator } from '../../../../../src/token-usage/pricing/token-cost-calculator.js';
import { MemberExecutionContext } from '../../../../../src/agent-collaboration/execution/domain/member-execution-context.js';
import { createTeamRootExecutionIdentity } from '../../../../../src/agent-collaboration/execution/domain/root-execution-identity.js';
import { RuntimeKind } from '../../../../../src/runtime-management/runtime-kind-enum.js';
import type { AgentRunEvent } from '../../../../../src/agent-execution/domain/agent-run-event.js';
import type { TokenUsageUpdatedPayload } from '../../../../../src/agent-execution/domain/agent-run-token-usage.js';
import type { TokenPriceConfigProvider } from '../../../../../src/token-usage/pricing/token-price-config-provider.js';
import { testMemberTaskCapability } from '../../../../fixtures/current-team-run-fixtures.js';
import { buildClaudeTokenUsageEvent } from '../../../../../src/agent-execution/backends/claude/session/claude-session-token-usage.js';

const runContext = new AgentRunContext({
  runId: 'member-run-1',
  runtimeContext: null,
  config: new AgentRunConfig({
    agentDefinitionId: 'agent-def-1',
    llmModelIdentifier: 'gpt-5.4-mini',
    autoExecuteTools: true,
    workspaceId: 'workspace-1',
    runtimeKind: RuntimeKind.CODEX_APP_SERVER,
    memberExecutionContext: new MemberExecutionContext({
      teamScoped: true, collaborationRole: "team_member", inOrganization: false,
      identity: {
        root: createTeamRootExecutionIdentity('team-run-1'),
        memberAddress: '/planner/worker',
        agentRunId: 'member-run-1',
      },
      collaboration: { outgoingHandoffs: () => [], deliverLogicalMessage: async () => ({ accepted: true }) },
      tasks: testMemberTaskCapability('team-run-1'),
    }),
  }),
});

const claudeRunContext = new AgentRunContext({
  runId: 'claude-run-1', runtimeContext: null,
  config: new AgentRunConfig({
    agentDefinitionId: 'agent-def-1', llmModelIdentifier: 'opus[1m]', autoExecuteTools: true,
    workspaceId: 'workspace-1',
    runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
  }),
});

const trustedPriceProvider = {
  resolvePolicy: async () => ({
    pricing_policy_key: 'catalog:openai:gpt-5.4-mini',
    price_config_id: 'catalog:openai:gpt-5.4-mini',
    model_provider: 'OPENAI',
    model_identifier: 'gpt-5.4-mini',
    model_value: 'gpt-5.4-mini',
    canonical_name: 'gpt-5.4-mini',
    currency: 'USD',
    input_price_per_million: 1,
    output_price_per_million: 4,
    cached_input_read_price_per_million: null,
    cached_input_write_price_per_million: null,
    cached_input_write_5m_price_per_million: null,
    cached_input_write_1h_price_per_million: null,
    input_price_tiers: [],
    pricing_status: 'trusted',
    trusted_dimensions: {
      input: true,
      output: true,
      cached_input_read: false,
      cached_input_write: false,
      cached_input_write_5m: false,
      cached_input_write_1h: false,
    },
    missing_reason: null,
    source: 'autobyteus_model_catalog',
    effective_from: null,
    effective_to: null,
    version: null,
  }),
} as unknown as TokenPriceConfigProvider;

describe('TokenUsageEventEnrichmentTransformer', () => {
  it.each([
    [RuntimeKind.AUTOBYTEUS, { phase: 'completed', compaction_operation_id: 'op' }, 'op'],
    [RuntimeKind.CLAUDE_AGENT_SDK, { status: 'compacted', provider_event_id: 'op', boundary_key: 'key' }, 'op'],
    [RuntimeKind.CLAUDE_AGENT_SDK, { status: 'compacted', boundary_key: 'key' }, 'key'],
    [RuntimeKind.AUTOBYTEUS, { phase: 'failed', compaction_operation_id: 'op' }, null],
    [RuntimeKind.AUTOBYTEUS, { phase: 'completed' }, null],
    [RuntimeKind.CLAUDE_AGENT_SDK, { status: 'compacted' }, null],
    [RuntimeKind.CODEX_APP_SERVER, { status: 'compacted', provider_event_id: 'op' }, null],
    [RuntimeKind.GROK_BUILD, { status: 'compacted', provider_event_id: 'op' }, null],
  ] as const)('emits a reading flag only for an identified completion: %s %j', async (runtimeKind, payload, operation) => {
    const runId = runContext.runId;
    const context = new AgentRunContext({ runId, runtimeContext: null, config: new AgentRunConfig({
      ...runContext.config, runtimeKind,
    }) });
    const status = { eventType: AgentRunEventType.COMPACTION_STATUS, statusHint: null, runId,
      payload: { ...payload, turn_id: 'turn' } };
    const output = await new TokenUsageEventEnrichmentTransformer().transform({ runContext: context, events: [status] });
    expect(output[0]).toBe(status);
    expect(output).toHaveLength(operation ? 2 : 1);
    if (!operation) return;
    const id = runId + ':compaction_completed:' + operation;
    expect(output[1]).toMatchObject({ eventType: AgentRunEventType.TOKEN_USAGE_UPDATED, runId, payload: {
      usage_event_id: id, idempotency_key: id, run_id: runId, root_team_run_id: 'team-run-1', turn_id: 'turn',
      runtime_kind: runtimeKind, reports_model_call: false, ingestion_kind: 'compaction_completed',
      latest_prompt_tokens: null, output_throughput: null, quality_flags: [], reported_total_tokens: null,
    } });
  });

  it('preserves SDK single/multiple/unknown identity through parser and actual context enrichment', async () => {
    const transformer = new TokenUsageEventEnrichmentTransformer();
    const row = (canonicalModel?: string) => ({ inputTokens: 10, outputTokens: 2,
      cacheReadInputTokens: 0, cacheCreationInputTokens: 0, costUSD: 0.01, costBasis: 'list',
      ...(canonicalModel ? { canonicalModel } : {}) });
    for (const [modelUsage, expectedKind, expectedId] of [
      [{ 'claude-opus-5-5[1m]': row('claude-opus-5-5') }, 'matched', 'claude-opus-5-5'],
      [{ haiku: row(), 'claude-opus-5-5[1m]': row('claude-opus-5-5') }, 'matched', 'claude-opus-5-5'],
      [undefined, 'missing', null],
    ] as const) {
      const sdkEvent = buildClaudeTokenUsageEvent({ chunk: { type: 'result', modelUsage },
        runId: 'claude-run-1', turnId: `turn-${expectedKind}`, sessionId: 'session-1',
        model: 'opus[1m]', queryKind: 'create',
        selectedBinding: { selectedModelValue: 'opus[1m]', selectedResolvedRawModelId: 'claude-opus-5-5[1m]', resolution: 'resolved' } });
      const output = await transformer.transform({ runContext: claudeRunContext, events: [{
        eventType: AgentRunEventType.TOKEN_USAGE_UPDATED, runId: 'claude-run-1',
        payload: sdkEvent!.params, statusHint: null,
      }] });
      const payload = output[0]!.payload as unknown as TokenUsageUpdatedPayload;
      expect(payload.selected_match_state).toBe(expectedKind);
      expect(payload.model_identifier).toBe(expectedId);
      expect(payload.model_value).toBe(expectedId);
      expect(payload.pricing_status).not.toBe('trusted');
      expect(payload.quality_flags).not.toContain('claude_sdk_identity_invalid_at_context');
    }
  });
  it('replaces a raw token usage event with one enriched event carrying canonical team identity, deltas, and cost', async () => {
    const transformer = new TokenUsageEventEnrichmentTransformer(
      new TokenUsageContextEnricher(),
      new TokenUsageComponentBasisResolver(),
      new TokenUsageSnapshotDeltaNormalizer({
        getLatestCumulativeSnapshot: async () => null,
      } as never),
      new TokenCostCalculator(trustedPriceProvider),
    );
    const inputEvent: AgentRunEvent = {
      eventType: AgentRunEventType.TOKEN_USAGE_UPDATED,
      runId: 'payload-run-should-be-overridden',
      payload: {
        idempotency_key: 'codex:thread-1:turn-1:last',
        turn_id: 'turn-1',
        runtime_kind: 'wrong-runtime',
        ingestion_kind: 'codex_thread_token_usage',
        usage_scope: 'per_turn',
        input_token_semantic: 'gross_includes_cache',
        reported_input_tokens: 100,
        reported_output_tokens: 25,
        reported_total_tokens: 125,
        model_provider: 'OPENAI',
        provider_name: 'Codex snapshot should survive enrichment',
        model_identifier: 'gpt-5.4-mini',
      },
      statusHint: null,
    };

    const output = await transformer.transform({ runContext, events: [inputEvent] });

    expect(output).toHaveLength(1);
    expect(output[0]).toEqual(expect.objectContaining({
      eventType: AgentRunEventType.TOKEN_USAGE_UPDATED,
      runId: 'member-run-1',
    }));
    const payload = output[0]!.payload as unknown as TokenUsageUpdatedPayload;
    expect(payload.run_id).toBe('member-run-1');
    expect(payload.runtime_kind).toBe(RuntimeKind.CODEX_APP_SERVER);
    expect(payload.root_team_run_id).toBe('team-run-1');
    expect(payload.task_id).toBeNull();
    expect(payload.agent_definition_id).toBe('agent-def-1');
    expect(payload.workspace_id).toBe('workspace-1');
    expect(payload.provider_name).toBe('Codex snapshot should survive enrichment');
    expect(payload.accounting_input_tokens).toBe(100);
    expect(payload.accounting_output_tokens).toBe(25);
    expect(payload.accounting_total_tokens).toBe(125);
    expect(payload.meter_delta_total_tokens).toBe(125);
    expect(payload.api_cost_status).toBe('estimated');
    expect(payload.estimated_api_input_cost).toBe(0.0001);
    expect(payload.estimated_api_output_cost).toBe(0.0001);
    expect(payload.estimated_api_total_cost).toBe(0.0002);
    expect(payload.quality_flags).toContain('runtime_kind_overridden_by_run_context');
  });

  it('preserves cumulative source counters and defers missing provider deltas to the durable fold', async () => {
    const transformer = new TokenUsageEventEnrichmentTransformer(
      new TokenUsageContextEnricher(),
      new TokenUsageComponentBasisResolver(),
      new TokenUsageSnapshotDeltaNormalizer(),
      new TokenCostCalculator(trustedPriceProvider),
    );

    const output = await transformer.transform({
      runContext,
      events: [{
        eventType: AgentRunEventType.TOKEN_USAGE_UPDATED,
        runId: 'member-run-1',
        payload: {
          idempotency_key: 'codex:thread-1:turn-2:total',
          turn_id: 'turn-2',
          runtime_kind: RuntimeKind.CODEX_APP_SERVER,
          ingestion_kind: 'codex_thread_token_usage',
          usage_scope: 'cumulative_snapshot',
          snapshot_series_key: 'codex_thread:thread-1',
          input_token_semantic: 'gross_includes_cache',
          reported_input_tokens: 140,
          reported_output_tokens: 50,
          reported_total_tokens: 190,
          model_provider: 'OPENAI',
          model_identifier: 'gpt-5.4-mini',
        },
        statusHint: null,
      }],
    });

    const payload = output[0]!.payload as unknown as TokenUsageUpdatedPayload;
    expect(payload.previous_snapshot_event_id).toBeNull();
    expect(payload.accounting_input_tokens).toBeNull();
    expect(payload.accounting_output_tokens).toBeNull();
    expect(payload.accounting_total_tokens).toBeNull();
    expect(payload.estimated_api_total_cost).toBeNull();
    expect(payload.quality_flags).toContain('cumulative_snapshot_provider_delta_missing');
    expect(payload.raw_event_json).toMatchObject({
      autobyteus_cumulative_snapshot_source_tokens: expect.objectContaining({
        reported_input_tokens: 140,
        reported_output_tokens: 50,
        reported_total_tokens: 190,
      }),
    });
  });
});
