import type { TokenUsageCreatedTimeSource, TokenUsageTaskStatisticsRow } from "../domain/statistics-models.js";
import type { TokenUsageRunRecord } from "../domain/token-usage-run-record.js";
import type { TokenUsageRun } from "../projections/token-usage-run-aggregate.js";
import { buildUsageFigures } from "../projections/usage-figures.js";
import { withNames, type UsageNames } from "./token-usage-display-names.js";

const UNKNOWN_AGENT_LABEL = "Unknown agent run";
const UNKNOWN_TEAM_LABEL = "Unknown team run";
const created = (record: TokenUsageRunRecord): { createdAt: string; createdTimeSource: TokenUsageCreatedTimeSource } =>
  record.runCreatedAt
    ? { createdAt: record.runCreatedAt.toISOString(), createdTimeSource: "RUN_HISTORY" }
    : { createdAt: record.firstObservedAt.toISOString(), createdTimeSource: "FIRST_USAGE_OBSERVED" };
const sortRows = (rows: TokenUsageTaskStatisticsRow[]): TokenUsageTaskStatisticsRow[] =>
  [...rows].sort((left, right) => right.createdAt.localeCompare(left.createdAt) || left.rowId.localeCompare(right.rowId));
const figuresOf = (runs: readonly TokenUsageRun[], names: UsageNames) => withNames(buildUsageFigures(runs.flatMap(({ rows }) => rows)), names);

/** Groups runs by exact run IDs; execution topology remains owned by TeamRun. */
export class TokenUsageTaskStatisticsTreeBuilder {
  buildRows(runs: readonly TokenUsageRun[], names: UsageNames): TokenUsageTaskStatisticsRow[] {
    const teams = new Map<string, TokenUsageRun[]>();
    for (const run of runs) {
      const { rootTeamRunId } = run.record;
      if (rootTeamRunId) teams.set(rootTeamRunId, [...teams.get(rootTeamRunId) ?? [], run]);
    }
    return sortRows([
      ...[...teams].map(([rootTeamRunId, members]) => this.teamRow(rootTeamRunId, members, names)),
      ...runs.filter(({ record }) => !record.rootTeamRunId).map((run) => this.runRow(run, "AGENT_RUN", names)),
    ]);
  }

  private teamRow(rootTeamRunId: string, members: readonly TokenUsageRun[], names: UsageNames): TokenUsageTaskStatisticsRow {
    const records = members.map(({ record }) => record);
    const first = [...records].sort((left, right) => left.firstObservedAt.getTime() - right.firstObservedAt.getTime())[0]!;
    return {
      rowId: `team:${rootTeamRunId}`,
      rowKind: "TEAM_RUN",
      runId: null,
      rootTeamRunId,
      displayName: records.find((record) => record.teamName)?.teamName ?? UNKNOWN_TEAM_LABEL,
      summary: records.find((record) => record.runSummary)?.runSummary ?? null,
      ...created(first),
      figures: figuresOf(members, names),
      children: sortRows(members.map((member) => this.runRow(member, "MEMBER_RUN", names))),
    };
  }

  private runRow(run: TokenUsageRun, rowKind: "AGENT_RUN" | "MEMBER_RUN", names: UsageNames): TokenUsageTaskStatisticsRow {
    const { record } = run;
    const { runId, rootTeamRunId } = record;
    return {
      rowId: rootTeamRunId ? `team:${rootTeamRunId}:agent:${runId}` : `agent:${runId}`,
      rowKind,
      runId,
      rootTeamRunId,
      displayName: record.memberDisplayName ?? record.agentName ?? record.agentDefinitionId ?? UNKNOWN_AGENT_LABEL,
      summary: record.runSummary,
      ...created(record),
      figures: figuresOf([run], names),
      children: [],
    };
  }
}
