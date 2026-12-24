import { GraphQLSafeInt } from "graphql-scalars";
import { Arg, Field, Float, ObjectType, Query, Resolver } from "type-graphql";
import type { TokenUsageRunSummaryPayload } from "../../../agent-execution/domain/agent-run-token-usage.js";
import type { TokenUsageTaskStatisticsRow } from "../../../token-usage/domain/statistics-models.js";
import { RunUsageStatisticsProvider } from "../../../token-usage/providers/statistics-provider.js";
import { AgentTokenUsageSummaryService, type TeamTokenUsage } from "../../../token-usage/services/agent-token-usage-summary-service.js";
import { getStudioDelegatedRunAgents } from "../studio-application-api-services.js";
import { camelFields, toUsageFiguresGraphql, UsageFiguresGraphql } from "./usage-figures.js";

/** What an agent used with what it delegated, or a Team's or Org's total (data contract, C-5). */
@ObjectType()
export class TokenUsageRunSummaryGraphql extends UsageFiguresGraphql {
  @Field(() => String)
  runId!: string;

  /** How many delegated runs these figures include. */
  @Field(() => GraphQLSafeInt)
  delegatedRunCount!: number;

  @Field(() => GraphQLSafeInt, { nullable: true })
  latestPromptTokens!: number | null;

  @Field(() => GraphQLSafeInt, { nullable: true })
  effectiveContextWindowTokens!: number | null;

  @Field(() => Float, { nullable: true })
  contextWindowUsagePercent!: number | null;

  @Field(() => GraphQLSafeInt, { nullable: true })
  contextCompactionThresholdTokens!: number | null;

  @Field(() => String, { nullable: true })
  latestModelProvider!: string | null;

  @Field(() => String, { nullable: true })
  latestModelIdentifier!: string | null;

  @Field(() => String, { nullable: true })
  latestRuntimeKind!: string | null;

  @Field(() => Boolean)
  hasCacheWriteRateAssumption!: boolean;

  /** Sum of the summarized records' revisions; orders live and fetched summaries (D-9). */
  @Field(() => GraphQLSafeInt)
  revision!: number;
}

/** A Team's or Org's usage: all of it, and each of its own agents with what it delegated. */
@ObjectType()
export class TeamTokenUsageGraphql {
  @Field(() => TokenUsageRunSummaryGraphql)
  total!: TokenUsageRunSummaryGraphql;

  @Field(() => [TokenUsageRunSummaryGraphql])
  agents!: TokenUsageRunSummaryGraphql[];
}

@ObjectType()
export class TokenUsageTaskStatisticsRowGraphql {
  @Field(() => String)
  rowId!: string;

  @Field(() => String)
  rowKind!: string;

  @Field(() => String, { nullable: true })
  runId!: string | null;

  @Field(() => String, { nullable: true })
  rootTeamRunId!: string | null;

  @Field(() => String)
  displayName!: string;

  @Field(() => String, { nullable: true })
  summary!: string | null;

  @Field(() => String)
  createdAt!: string;

  @Field(() => String)
  createdTimeSource!: string;

  /** The run's whole life, not the period (C-6). */
  @Field(() => UsageFiguresGraphql)
  figures!: UsageFiguresGraphql;

  @Field(() => [TokenUsageTaskStatisticsRowGraphql])
  children!: TokenUsageTaskStatisticsRowGraphql[];
}

@ObjectType()
export class TokenUsageTaskStatisticsResultGraphql {
  @Field(() => [TokenUsageTaskStatisticsRowGraphql])
  rows!: TokenUsageTaskStatisticsRowGraphql[];

  /** Set when the period starts before the days of a run's usage were recorded: since when they are. */
  @Field(() => String, { nullable: true })
  countsFrom!: string | null;
}

const toSummary = (summary: TokenUsageRunSummaryPayload): TokenUsageRunSummaryGraphql =>
  ({ ...camelFields(summary), ...toUsageFiguresGraphql(summary) });
const toTeamUsage = ({ total, agents }: TeamTokenUsage): TeamTokenUsageGraphql =>
  ({ total: toSummary(total), agents: agents.map(toSummary) });
const toTaskRow = (row: TokenUsageTaskStatisticsRow): TokenUsageTaskStatisticsRowGraphql =>
  ({ ...row, figures: toUsageFiguresGraphql(row.figures), children: row.children.map(toTaskRow) });
const summaries = (): AgentTokenUsageSummaryService => new AgentTokenUsageSummaryService({ agents: getStudioDelegatedRunAgents() });

@Resolver()
export class TokenUsageStatisticsResolver {
  /** The runs with usage in these UTC days (`YYYY-MM-DD`, both included). */
  @Query(() => TokenUsageTaskStatisticsResultGraphql)
  async tokenUsageTaskStatisticsInPeriod(
    @Arg("startDate", () => String) startDate: string,
    @Arg("endDate", () => String) endDate: string,
  ): Promise<TokenUsageTaskStatisticsResultGraphql> {
    const { rows, countsFrom } = await new RunUsageStatisticsProvider().getRunsInPeriod(startDate, endDate);
    return { rows: rows.map(toTaskRow), countsFrom: countsFrom?.toISOString() ?? null };
  }

  /** Any agent with every run it delegated, at any depth. */
  @Query(() => TokenUsageRunSummaryGraphql)
  async getAgentRunTokenUsageSummary(@Arg("runId", () => String) runId: string): Promise<TokenUsageRunSummaryGraphql> {
    return toSummary(await summaries().getAgentSummary(runId));
  }

  @Query(() => TeamTokenUsageGraphql)
  async getTeamRunTokenUsage(@Arg("teamRunId", () => String) teamRunId: string): Promise<TeamTokenUsageGraphql> {
    return toTeamUsage(await summaries().getTeamUsage(teamRunId));
  }

  @Query(() => TeamTokenUsageGraphql)
  async getAgentOrgRunTokenUsage(@Arg("orgRunId", () => String) orgRunId: string): Promise<TeamTokenUsageGraphql> {
    return toTeamUsage(await summaries().getOrgUsage(orgRunId));
  }
}
