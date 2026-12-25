import type { TokenUsageRunSummaryPayload } from "../../agent-execution/domain/agent-run-token-usage.js";
import {
  createAgentOrgRootExecutionIdentity,
  createTeamRootExecutionIdentity,
  type RootExecutionIdentity,
} from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import { buildTokenUsageRunSummary, type TokenUsageRun, type TokenUsageRunFigures } from "../projections/token-usage-run-aggregate.js";
import { TokenUsageDisplayNames, withNames } from "../providers/token-usage-display-names.js";
import { TokenUsageRunStore } from "../providers/token-usage-run-store.js";

/** A run's own agents, and what each agent delegated, from the runs' files and the Task entries. */
export type UsageAgents = Readonly<{
  ownAgentsOf(root: RootExecutionIdentity): Promise<Readonly<{ agentRunIds: readonly string[]; teamRunIds: readonly string[] }>>;
  /** The agents of each run this agent delegated, at every depth: one list per run. */
  agentRunIdsDelegatedBy(agentRunId: string): Promise<readonly (readonly string[])[]>;
}>;

/** What a Team or an Org used: all of it, and each of its own agents with what it delegated. */
export type TeamTokenUsage = Readonly<{ total: TokenUsageRunSummaryPayload; agents: TokenUsageRunSummaryPayload[] }>;

/** An agent's own run and the runs it delegated that used tokens. */
type AgentUsage = Readonly<{ agentRunId: string; own: TokenUsageRun | null; delegatedRuns: readonly (readonly TokenUsageRun[])[] }>;

const required = (value: string, field: string): string => {
  const normalized = value.trim();
  if (!normalized) throw new Error(`${field} is required.`);
  return normalized;
};
const used = ({ rows }: TokenUsageRun): boolean => rows.length > 0;
const runsOf = ({ own, delegatedRuns }: AgentUsage): TokenUsageRun[] => [...(own ? [own] : []), ...delegatedRuns.flat()];

/**
 * What an agent used together with every run it delegated, at any depth, and the same for a Team and an Org: the sum over
 * its own agents. A delegated run has one delegator, so it counts for one agent and once in the total.
 */
export class AgentTokenUsageSummaryService {
  constructor(private readonly dependencies: Readonly<{
    agents: UsageAgents;
    store?: Pick<TokenUsageRunStore, "listRuns" | "listTeamRuns">;
    displayNames?: TokenUsageDisplayNames;
  }>) {}

  async getAgentSummary(runId: string): Promise<TokenUsageRunSummaryPayload> {
    const [usage] = await this.usageOf([required(runId, "runId")]);
    return this.displayNames.named(this.summaryOf(usage!));
  }

  getTeamUsage(teamRunId: string): Promise<TeamTokenUsage> {
    return this.usageOfOwnAgents(createTeamRootExecutionIdentity(required(teamRunId, "teamRunId")));
  }

  getOrgUsage(orgRunId: string): Promise<TeamTokenUsage> {
    return this.usageOfOwnAgents(createAgentOrgRootExecutionIdentity(required(orgRunId, "orgRunId")));
  }

  private async usageOfOwnAgents(root: RootExecutionIdentity): Promise<TeamTokenUsage> {
    const { agentRunIds, teamRunIds } = await this.dependencies.agents.ownAgentsOf(root);
    // A Team's file that cannot be read, or that lost an agent, hides no usage: the records name their Team too.
    const recorded = await this.store.listTeamRuns(teamRunIds);
    const ownIds = new Set([...agentRunIds, ...recorded.map(({ record }) => record.runId)]);
    const usages = (await this.usageOf([...ownIds])).filter((usage) => runsOf(usage).some(used));
    const total = buildTokenUsageRunSummary({
      runId: root.rootRunId,
      agent: null,
      runs: usages.flatMap(runsOf),
      delegatedRunCount: usages.reduce((sum, { delegatedRuns }) => sum + delegatedRuns.length, 0),
    });
    // The total holds every row that an agent has, so its names are all the names.
    const names = await this.displayNames.namesOf(total.runtime_models.map(({ identity }) => identity));
    return { total: withNames(total, names), agents: usages.map((usage) => withNames(this.summaryOf(usage), names)) };
  }

  private async usageOf(agentRunIds: readonly string[]): Promise<AgentUsage[]> {
    const ownIds = new Set(agentRunIds);
    const delegated = await Promise.all(agentRunIds.map(async (agentRunId) =>
      (await this.dependencies.agents.agentRunIdsDelegatedBy(agentRunId)).map((ids) => ids.filter((id) => !ownIds.has(id)))));
    const runs = new Map((await this.store.listRuns([...ownIds, ...delegated.flat(2)])).map((run) => [run.record.runId, run]));
    return agentRunIds.map((agentRunId, index) => ({
      agentRunId,
      own: runs.get(agentRunId) ?? null,
      delegatedRuns: delegated[index]!
        .map((ids) => ids.flatMap((id) => runs.get(id) ?? []).filter(used))
        .filter((run) => run.length > 0),
    }));
  }

  private summaryOf(usage: AgentUsage): TokenUsageRunFigures {
    return buildTokenUsageRunSummary({
      runId: usage.agentRunId,
      agent: usage.own?.record ?? null,
      runs: runsOf(usage),
      delegatedRunCount: usage.delegatedRuns.length,
    });
  }

  private get store(): Pick<TokenUsageRunStore, "listRuns" | "listTeamRuns"> {
    return this.dependencies.store ?? new TokenUsageRunStore();
  }

  private get displayNames(): TokenUsageDisplayNames {
    return this.dependencies.displayNames ?? new TokenUsageDisplayNames();
  }
}
