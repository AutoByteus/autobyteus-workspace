import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { initializePrisma, rootPrismaClient, shutdownPrisma } from "repository_prisma";
import { configureTokenUsageCapability } from "../../../../src/token-usage/providers/token-usage-capability.js";
import { RunUsageStatisticsProvider } from "../../../../src/token-usage/providers/statistics-provider.js";
import { AgentTokenUsageSummaryService } from "../../../../src/token-usage/services/agent-token-usage-summary-service.js";
import { buildCurrentTokenUsagePayload, createCurrentTokenUsageTestHarness } from "../../../helpers/token-usage-run-record-fixtures.js";

const runIds = new Set<string>();
const remember = (runId: string): string => {
  runIds.add(runId);
  return runId;
};
type Usage = NonNullable<Parameters<typeof buildCurrentTokenUsagePayload>[0]>;
const store = () => createCurrentTokenUsageTestHarness(rootPrismaClient).store;
const record = (usage: Usage) => store().recordObservation({ ...buildCurrentTokenUsagePayload(usage), billing: "per_token" });
const summaryOf = (runId: string, delegated: string[][] = []) => new AgentTokenUsageSummaryService({
  agents: { ownAgentsOf: async () => ({ agentRunIds: [], teamRunIds: [] }), agentRunIdsDelegatedBy: async (id) => id === runId ? delegated : [] },
  store: store(),
}).getAgentSummary(runId);

beforeAll(async () => {
  await shutdownPrisma();
  await initializePrisma({ datasourceUrl: process.env.DATABASE_URL });
  configureTokenUsageCapability({ kind: "READY" });
});

afterEach(async () => {
  const ids = [...runIds];
  runIds.clear();
  if (ids.length > 0) await rootPrismaClient.tokenUsageRunRecord.deleteMany({ where: { runId: { in: ids } } });
});

afterAll(async () => {
  await shutdownPrisma();
});

describe("token usage as stored and read back", () => {
  it("the summary read back is the one the live event carried: tokens, costs, prices and context", async () => {
    const runId = remember("current-store-components");
    const live = await record({
      runId, inputTokens: 115_908, standardInputTokens: 13_444, cacheReadTokens: 102_464, outputTokens: 5_979,
      inputCost: 0.31248, outputCost: 0.167412, totalCost: 0.479892, inputPricePerMillion: 8, outputPricePerMillion: 28,
      latestPromptTokens: 13_206, effectiveContextWindowTokens: 1_000_000, contextWindowUsagePercent: 1.3206,
    });

    const summary = await summaryOf(runId);
    expect(summary).toEqual(live.run_summary_after_event);
    expect(summary).toMatchObject({
      run_id: runId, model_call_count: 1, gross_input_tokens: 115_908, standard_input_tokens: 13_444, cache_read_input_tokens: 102_464, output_tokens: 5_979,
      cache_state: "positive", billed_cost: 0.479892, unpriced_tokens: 0,
      latest_prompt_tokens: 13_206, effective_context_window_tokens: 1_000_000, context_window_usage_percent: 1.3206,
      runtime_models: [{ runtime_kind: "autobyteus", model_display_name: "gpt-test", billing: "per_token", organization: null, price_status: "priced",
        estimated_api_input_cost: 0.31248, estimated_api_output_cost: 0.167412, estimated_api_total_cost: 0.479892,
        unit_prices: { output: { status: "single", price_per_million: 28 } } }],
    });
    expect(summary.cache_read_input_token_rate).toBeCloseTo(102_464 / 115_908, 8);
  });

  it("adds the runs an agent delegated once each, also one that never reported, and keeps the agent's own context", async () => {
    const [host, collaborator, copy] = ["rollup-host", "rollup-collaborator", "rollup-copy"].map(remember);
    await record({ runId: host!, inputTokens: 100, outputTokens: 10, latestPromptTokens: 1_000, effectiveContextWindowTokens: 10_000, contextWindowUsagePercent: 10 });
    // They report later, so theirs are the newest readings overall.
    await record({ runId: collaborator!, inputTokens: 20, outputTokens: 2, latestPromptTokens: 9_000, contextWindowUsagePercent: 90 });
    await record({ runId: copy!, inputTokens: 3, outputTokens: 1 });
    expect(await summaryOf(host!, [[collaborator!, copy!], ["rollup-never-reported"]])).toMatchObject({
      run_id: host, gross_input_tokens: 123, output_tokens: 13, model_call_count: 3, delegated_run_count: 1,
      latest_prompt_tokens: 1_000, context_window_usage_percent: 10,
    });
  });
});

describe("Run Statistics: the runs that had usage in the period (C-6)", () => {
  const at = (observedAt: string) => ({ observedAt });
  const statistics = () => new RunUsageStatisticsProvider(store());

  it("lists a run by the days it was used, with the usage of its whole life", async () => {
    const runId = remember("statistics-agent");
    await record({ runId, ...at("2032-05-31T23:59:59.000Z"), runCreatedAt: "2032-05-30T08:00:00.000Z", agentName: "Research Agent", inputTokens: 100, totalCost: 1 });
    await record({ runId, ...at("2032-06-02T10:00:00.000Z"), inputTokens: 10, totalCost: 0.5 });
    remember("statistics-older");
    await record({ runId: "statistics-older", ...at("2032-05-31T10:00:00.000Z") });

    const { rows } = await statistics().getRunsInPeriod("2032-06-01", "2032-06-02");
    expect(rows).toMatchObject([{ rowId: `agent:${runId}`, rowKind: "AGENT_RUN", displayName: "Research Agent",
      createdAt: "2032-05-30T08:00:00.000Z", createdTimeSource: "RUN_HISTORY",
      figures: { gross_input_tokens: 110, billed_cost: 1.5, runtime_models: [{ model_display_name: "gpt-test" }] }, children: [] }]);
    expect((await statistics().getRunsInPeriod("2032-06-01", "2032-06-01")).rows).toEqual([]);
  });

  it("lists a Team whole when any member was used in the period: its members' figures add up to it", async () => {
    const [designer, engineer] = ["statistics-designer", "statistics-engineer"].map(remember);
    const team = { rootTeamRunId: "statistics-team", teamName: "Team New", runSummary: "Build a feature" };
    await record({ ...team, runId: designer!, memberDisplayName: "Solution Designer", ...at("2032-06-29T10:05:00.000Z"), inputTokens: 100, totalCost: 1.1 });
    await record({ ...team, runId: engineer!, memberDisplayName: "Implementation Engineer", ...at("2032-07-03T10:10:00.000Z"), inputTokens: 50, totalCost: 0.55 });

    const { rows } = await statistics().getRunsInPeriod("2032-07-01", "2032-07-31");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ rowId: "team:statistics-team", rowKind: "TEAM_RUN", runId: null, displayName: "Team New", figures: { gross_input_tokens: 150 } });
    expect(rows[0]!.figures.billed_cost).toBeCloseTo(1.65, 10);
    expect(rows[0]!.children.map((member) => [member.displayName, member.rowKind, member.figures.gross_input_tokens]).sort())
      .toEqual([["Implementation Engineer", "MEMBER_RUN", 50], ["Solution Designer", "MEMBER_RUN", 100]]);
  });

  it("refuses a day that is none and a period that ends before it starts", async () => {
    await expect(statistics().getRunsInPeriod("2032-02-31", "2032-03-01")).rejects.toThrow("TOKEN_USAGE_STATISTICS_DATE_INVALID:startDate");
    await expect(statistics().getRunsInPeriod("2032-03-02", "2032-03-01")).rejects.toThrow("TOKEN_USAGE_STATISTICS_PERIOD_INVALID");
  });
});
