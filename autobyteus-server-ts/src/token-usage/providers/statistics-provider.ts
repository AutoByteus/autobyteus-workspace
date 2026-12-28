import type { TokenUsageTaskStatisticsResult } from "../domain/statistics-models.js";
import { countsFrom } from "../services/token-usage-analytics-range-policy.js";
import { TokenUsageTaskStatisticsTreeBuilder } from "./task-statistics-tree-builder.js";
import { TokenUsageDisplayNames } from "./token-usage-display-names.js";
import { TokenUsageRunStore } from "./token-usage-run-store.js";

const DAY_MS = 86_400_000;

const utcDay = (date: string, field: string): Date => {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00.000Z`) : null;
  if (!day || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) {
    throw new Error(`TOKEN_USAGE_STATISTICS_DATE_INVALID:${field}`);
  }
  return day;
};

/**
 * The runs that had usage in a period, each with the figures of its whole life. A Team is listed when any member had
 * usage in the period, and then whole, so its figures are those of its page.
 */
export class RunUsageStatisticsProvider {
  constructor(
    private readonly store: Pick<TokenUsageRunStore, "listRunIdsWithUsage" | "listRuns" | "listTeamRuns" | "billingRecordedFrom"> = new TokenUsageRunStore(),
    private readonly displayNames = new TokenUsageDisplayNames(),
    private readonly treeBuilder = new TokenUsageTaskStatisticsTreeBuilder(),
  ) {}

  /** Both dates are UTC days (`YYYY-MM-DD`) and belong to the period. */
  async getRunsInPeriod(startDate: string, endDate: string): Promise<TokenUsageTaskStatisticsResult> {
    const startDay = utcDay(startDate, "startDate");
    const endDayExclusive = new Date(utcDay(endDate, "endDate").getTime() + DAY_MS);
    if (startDay >= endDayExclusive) throw new Error("TOKEN_USAGE_STATISTICS_PERIOD_INVALID");
    const active = await this.store.listRuns(await this.store.listRunIdsWithUsage({ startDay, endDayExclusive }));
    const teamRunIds = [...new Set(active.flatMap(({ record }) => record.rootTeamRunId ?? []))];
    const runs = [
      ...active.filter(({ record }) => !record.rootTeamRunId),
      ...await this.store.listTeamRuns(teamRunIds),
    ].filter(({ rows }) => rows.length > 0);
    const names = await this.displayNames.namesOf(runs.flatMap(({ rows }) => rows.map(({ identity }) => identity)));
    return {
      rows: this.treeBuilder.buildRows(runs, names),
      countsFrom: countsFrom(startDay, await this.store.billingRecordedFrom()),
    };
  }
}
