import { createAgentOrgRootExecutionIdentity, createTeamRootExecutionIdentity } from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { parseTeamStreamServerMessage } from "@autobyteus/team-stream-contracts";
import { agentPresentationMessageSchema } from "@autobyteus/agent-presentation-contracts";
import { AgentRunPresentationAdapter } from "../../../../src/agent-collaboration/execution/events/collaboration-agent-presentation-adapter.js";
import { projectAgentPresentationMessage } from "../../../../src/agent-collaboration/execution/events/agent-presentation-message-projector.js";
import { describe, expect, it } from "vitest";
import {
  createTokenUsageUpdatedPayload,
  type TokenUsageRunSummaryPayload,
} from "../../../../src/agent-execution/domain/agent-run-token-usage.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { createTeamAgentExecutionBinding } from "../../../../src/agent-team-execution/domain/team-agent-execution-binding.js";
import { TeamAgentEventAdapter } from "../../../../src/agent-team-execution/services/team-agent-event-adapter.js";
import { projectTeamAgentEventMessage } from "../../../../src/services/agent-streaming/team-agent-event-websocket-projector.js";
import { type ResolvedTokenPricingPolicy } from "../../../../src/token-usage/pricing/token-pricing-policy.js";
import { TokenUsageDisplayNames } from "../../../../src/token-usage/providers/token-usage-display-names.js";
import { foldInto, summaryOfRuns } from "../../../helpers/folded-token-usage-run.js";

const pricingPolicy: ResolvedTokenPricingPolicy = {
  pricing_policy_key: "catalog:openai:gpt-5.6-sol",
  price_config_id: "price-config-1",
  model_provider: "OPENAI",
  model_identifier: "gpt-5.6-sol",
  model_value: "gpt-5.6-sol",
  canonical_name: "GPT 5.6 Sol",
  currency: "USD",
  input_price_per_million: 10,
  output_price_per_million: 30,
  cached_input_read_price_per_million: 1,
  cached_input_write_price_per_million: 6,
  cached_input_write_5m_price_per_million: 6,
  cached_input_write_1h_price_per_million: 10,
  input_price_tiers: [],
  pricing_status: "trusted",
  trusted_dimensions: {
    input: true,
    output: true,
    cached_input_read: true,
    cached_input_write: true,
    cached_input_write_5m: true,
    cached_input_write_1h: true,
  },
  missing_reason: null,
  source: "test-catalog",
  effective_from: null,
  effective_to: null,
  version: "1",
};

const productionFixture = async (): Promise<{ event: AgentRunEvent; summary: TokenUsageRunSummaryPayload }> => {
  const observation = createTokenUsageUpdatedPayload({
    runId: "member-run-1",
    observedAt: "2026-08-20T10:05:00.000Z",
    payload: {
      usage_event_id: "usage-event-1",
      idempotency_key: "member-run-1:turn-1",
      root_team_run_id: "team-run-1",
      agent_definition_id: "agent-definition-1",
      workspace_id: "workspace-1",
      runtime_kind: "codex_app_server",
      ingestion_kind: "codex_thread_token_usage",
      usage_scope: "per_turn",
      reports_model_call: true,
      input_token_semantic: "gross_includes_cache",
      reported_input_tokens: 300,
      reported_output_tokens: 50,
      reported_total_tokens: 350,
      accounting_input_tokens: 300,
      accounting_output_tokens: 50,
      accounting_total_tokens: 350,
      standard_input_tokens: 180,
      cache_miss_input_tokens: 180,
      cache_read_input_tokens: 80,
      cache_creation_input_tokens: 40,
      cache_creation_5m_input_tokens: 10,
      cache_creation_1h_input_tokens: 20,
      cache_state: "positive",
      reasoning_output_tokens: 12,
      billable_input_tokens: 300,
      billable_output_tokens: 50,
      model_provider: "OPENAI",
      model_identifier: "gpt-5.6-sol",
      model_value: "gpt-5.6-sol",
      latest_prompt_tokens: 200,
      effective_context_window_tokens: 128_000,
      context_window_usage_percent: 0.15625,
    },
  });
  const folded = foldInto(null, observation, pricingPolicy);
  const summary = await new TokenUsageDisplayNames().named(summaryOfRuns(folded));
  return {
    summary,
    event: {
      eventType: AgentRunEventType.TOKEN_USAGE_UPDATED,
      runId: observation.run_id,
      statusHint: null, occurredAt: 1795452909697,
      payload: {
        ...folded.authoritativePayload,
        run_summary_after_event: summary,
      },
    },
  };
};

const executionBinding = () => createTeamAgentExecutionBinding({
  root: createTeamRootExecutionIdentity("team-run-1"),
  memberAddress: "/member",
  agentRunId: "member-run-1",
});

describe("Team token usage event", () => {
  it("carries the run's summary as it was built, and nothing else of the call", async () => {
    const execution = executionBinding();
    const { event, summary } = await productionFixture();
    const adapted = new TeamAgentEventAdapter(() => execution).adapt(event);
    if (adapted.kind !== "publish") throw new Error("Expected the token event to be admitted.");
    const projected = parseTeamStreamServerMessage(projectTeamAgentEventMessage(execution, adapted.event, 9));
    expect(projected).toEqual({
      type: "TOKEN_USAGE_UPDATED",
      payload: { change_sequence: 9, agent_run_id: "member-run-1", run_id: "member-run-1", reports_model_call: true,
        output_throughput: null, run_summary_after_event: summary },
    });
    expect(summary).toMatchObject({ gross_input_tokens: 300, model_call_count: 1, revision: 1, latest_runtime_kind: "codex_app_server",
      runtime_models: [{ model_display_name: "gpt-5.6-sol", unit_prices: { cache_creation_1h_input: { price_per_million: 10 } } }] });
  });

  it("admits a call whose usage could not be saved: it has no summary", async () => {
    const { event } = await productionFixture();
    event.payload.run_summary_after_event = null;
    expect(new TeamAgentEventAdapter(executionBinding).adapt(event)).toMatchObject({
      kind: "publish", event: { details: { run_summary_after_event: null } } });
  });

  it("rejects usage that names another Team than the agent's", async () => {
    const { event } = await productionFixture();
    event.payload.root_team_run_id = "other-team-run";
    expect(new TeamAgentEventAdapter(executionBinding).adapt(event)).toMatchObject({
      kind: "rejected", code: "TEAM_AGENT_EVENT_ADMISSION_FAILED", message: expect.stringContaining("root_team_run_id does not match") });
  });
});

describe("per-call TPS on the Team and Org/collaboration routes", () => {
  const reading = { method: "end_to_end", output_tokens: 1762, duration_ms: 16940 } as const;

  it("carries output_throughput and its model through Team adaptation and the strict Team projection", async () => {
    const execution = executionBinding();
    for (const value of [reading, null]) {
      const fixture = await productionFixture();
      fixture.event.payload.output_throughput = value;
      const adapted = new TeamAgentEventAdapter(() => execution).adapt(fixture.event);
      if (adapted.kind !== "publish") throw new Error("Expected the token event to be admitted.");
      const projected = parseTeamStreamServerMessage(projectTeamAgentEventMessage(execution, adapted.event, 3));
      if (projected.type !== "TOKEN_USAGE_UPDATED") throw new Error("Expected a projected token event.");
      expect(projected.payload.output_throughput).toEqual(value && { ...value, model: "gpt-5.6-sol" });
    }
  });

  it("carries output_throughput through the collaboration presentation adapter and strict DTO", async () => {
    const identity = {
      root: createAgentOrgRootExecutionIdentity("org-run-1"), memberAddress: "/member", agentRunId: "member-run-1",
    };
    const fixture = await productionFixture();
    const payload = { ...fixture.event.payload, root_team_run_id: null, run_summary_after_event: null, output_throughput: reading };
    const adapted = new AgentRunPresentationAdapter(() => identity as never).adapt({ ...fixture.event, payload });
    if (adapted.kind !== "publish") throw new Error(`Expected admission: ${JSON.stringify(adapted)}`);
    const message = agentPresentationMessageSchema.parse(projectAgentPresentationMessage(adapted.event));
    if (message.type !== "TOKEN_USAGE_UPDATED") throw new Error("Expected a token presentation message.");
    expect(message.payload.output_throughput).toEqual({ ...reading, model: "gpt-5.6-sol" });
    expect(() => agentPresentationMessageSchema.parse({ ...message,
      payload: { ...message.payload, output_throughput: { ...reading, model: null, duration_ms: 16940.5 } } })).toThrow();
  });
});
