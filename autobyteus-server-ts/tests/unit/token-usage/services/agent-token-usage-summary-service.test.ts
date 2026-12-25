import { describe, expect, it } from "vitest";
import { AgentTokenUsageSummaryService } from "../../../../src/token-usage/services/agent-token-usage-summary-service.js";
import { TokenUsageDisplayNames } from "../../../../src/token-usage/providers/token-usage-display-names.js";
import { AS_GIVEN, foldInto } from "../../../helpers/folded-token-usage-run.js";
import { buildCurrentTokenUsagePayload } from "../../../helpers/token-usage-run-record-fixtures.js";

const run = (runId: string, inputTokens: number, rootTeamRunId: string | null = null) => {
  const { record, rows } = foldInto(null, buildCurrentTokenUsagePayload({ runId, rootTeamRunId, inputTokens, outputTokens: 1, latestPromptTokens: inputTokens }), null, AS_GIVEN);
  return { record: record!, rows };
};
/** Who used what, the agents of the asked Team or Org, and for each agent the agents of every run it delegated. */
const serviceOver = (world: {
  usage: ReturnType<typeof run>[]; own?: string[]; teams?: string[]; delegated?: Record<string, string[][]>;
}) => new AgentTokenUsageSummaryService({
  agents: {
    ownAgentsOf: async () => ({ agentRunIds: world.own ?? [], teamRunIds: world.teams ?? [] }),
    agentRunIdsDelegatedBy: async (agentRunId) => world.delegated?.[agentRunId] ?? [],
  },
  store: {
    listRuns: async (runIds) => world.usage.filter(({ record }) => runIds.includes(record.runId)),
    listTeamRuns: async (teamRunIds) => world.usage.filter(({ record }) => teamRunIds.includes(record.rootTeamRunId ?? "")),
  },
  displayNames: new TokenUsageDisplayNames(),
});

describe("AgentTokenUsageSummaryService", () => {
  it("an agent's usage is its own and that of every run it delegated, each once; its context stays its own", async () => {
    const service = serviceOver({
      usage: [run("lead", 100), run("reviewer", 20), run("designer", 3), run("coder", 4)],
      delegated: { lead: [["reviewer"], ["designer", "coder"], ["never-reported"]] },
    });
    expect(await service.getAgentSummary(" lead ")).toMatchObject({
      run_id: "lead", gross_input_tokens: 127, model_call_count: 4, latest_prompt_tokens: 100, revision: 4,
      // The Team run with two agents is one delegated run, and a run that used nothing is none.
      delegated_run_count: 2,
    });
    expect(await service.getAgentSummary("reviewer")).toMatchObject({ gross_input_tokens: 20, delegated_run_count: 0 });
  });

  it("an agent without usage answers with nothing used, not with an error", async () => {
    expect(await serviceOver({ usage: [] }).getAgentSummary("new-run")).toMatchObject({
      run_id: "new-run", gross_input_tokens: 0, billed_cost: null, latest_prompt_tokens: null, runtime_models: [], revision: 0 });
    await expect(serviceOver({ usage: [] }).getAgentSummary(" ")).rejects.toThrow("runId is required");
  });

  it("Run details of a Team of two with one idle member: one agent, and the total is exactly it", async () => {
    const usage = await serviceOver({ usage: [run("writer", 100, "team")], own: ["writer", "idle"], teams: ["team"] }).getTeamUsage("team");
    expect(usage.agents.map((agent) => agent.run_id)).toEqual(["writer"]);
    expect(usage.total).toMatchObject({ run_id: "team", gross_input_tokens: 100, latest_prompt_tokens: null });
  });

  it.each(["getTeamUsage", "getOrgUsage"] as const)("%s: a member without a record is listed for the usage of the run it delegated", async (read) => {
    const service = serviceOver({ usage: [run("writer", 100, "team"), run("helper", 7)], own: ["writer", "lead"], teams: ["team"], delegated: { lead: [["helper"]] } });
    const { total, agents } = await service[read]("root");
    expect(agents.map((agent) => [agent.run_id, agent.gross_input_tokens, agent.delegated_run_count, agent.latest_prompt_tokens]))
      .toEqual([["writer", 100, 0, 100], ["lead", 7, 1, null]]);
    expect(total).toMatchObject({ gross_input_tokens: 107, delegated_run_count: 1 });
  });

  it("the agents add up to the total, also with an agent that only its usage names, and one that a member delegated to", async () => {
    const service = serviceOver({
      usage: [run("writer", 100, "team"), run("editor", 10, "team"), run("lost", 5, "team"), run("helper", 7)],
      own: ["writer", "editor"], teams: ["team"],
      // A member's delegated run that is itself a member counts for the member alone.
      delegated: { writer: [["editor", "helper"]] },
    });
    const { total, agents } = await service.getTeamUsage("team");
    expect(agents.map((agent) => [agent.run_id, agent.gross_input_tokens])).toEqual([["writer", 107], ["editor", 10], ["lost", 5]]);
    expect(total.gross_input_tokens).toBe(122);
    expect(total.revision).toBe(agents.reduce((sum, agent) => sum + agent.revision, 0));
  });
});
