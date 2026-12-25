import { Arg, Field, InputType, ObjectType, Query, Resolver } from "type-graphql";
import type {
  TokenUsageAnalyticsInput as DomainInput,
  TokenUsageAnalyticsRangePreset,
  TokenUsageAnalyticsResult,
} from "../../../token-usage/domain/token-usage-analytics.js";
import { TokenUsageAnalyticsProvider } from "../../../token-usage/providers/token-usage-analytics-provider.js";
import { RuntimeModelUsageGraphql, toRuntimeModelUsageGraphql, toUsageTotalsGraphql, UsageTotalsGraphql } from "./usage-figures.js";

@InputType()
class TokenUsageAnalyticsInputGraphql {
  @Field(() => String)
  rangePreset!: string;
  @Field(() => Date)
  startTime!: Date;
  @Field(() => Date)
  endTimeExclusive!: Date;
  @Field(() => String, { nullable: true })
  runtimeKind?: string | null;
  @Field(() => String, { nullable: true })
  providerKey?: string | null;
  @Field(() => String, { nullable: true })
  modelKey?: string | null;
}

@ObjectType()
class TokenUsageAnalyticsAppliedRangeGraphql {
  @Field(() => String)
  preset!: string;
  @Field(() => String)
  startTime!: string;
  @Field(() => String)
  endTimeExclusive!: string;
  @Field(() => String)
  granularity!: string;
}

@ObjectType()
class TokenUsageAnalyticsCoverageGraphql {
  @Field(() => String)
  status!: string;
  @Field(() => String)
  coverageStart!: string;
}

@ObjectType()
class TokenUsageAnalyticsAppliedFiltersGraphql {
  @Field(() => String, { nullable: true })
  runtimeKind!: string | null;
  @Field(() => String, { nullable: true })
  providerKey!: string | null;
  @Field(() => String, { nullable: true })
  modelKey!: string | null;
}

@ObjectType()
class TokenUsageAnalyticsBucketGraphql extends UsageTotalsGraphql {
  @Field(() => String)
  bucketStart!: string;
  @Field(() => String)
  bucketEndExclusive!: string;
}

@ObjectType()
class TokenUsageAnalyticsRowGraphql extends RuntimeModelUsageGraphql {
  @Field(() => String)
  providerDisplayName!: string;
  @Field(() => String)
  modelKey!: string;
}

@ObjectType()
class TokenUsageAnalyticsFiguresGraphql extends UsageTotalsGraphql {
  @Field(() => [TokenUsageAnalyticsRowGraphql])
  runtimeModels!: TokenUsageAnalyticsRowGraphql[];
}

@ObjectType()
class TokenUsageAnalyticsOptionGraphql {
  @Field(() => String)
  key!: string;
  @Field(() => String)
  displayName!: string;
}

@ObjectType()
class TokenUsageAnalyticsFilterOptionsGraphql {
  @Field(() => [String])
  runtimeKinds!: string[];
  @Field(() => [TokenUsageAnalyticsOptionGraphql])
  providers!: TokenUsageAnalyticsOptionGraphql[];
  @Field(() => [TokenUsageAnalyticsOptionGraphql])
  models!: TokenUsageAnalyticsOptionGraphql[];
}

@ObjectType()
class TokenUsageAnalyticsResultGraphql {
  @Field(() => TokenUsageAnalyticsAppliedRangeGraphql)
  appliedRange!: TokenUsageAnalyticsAppliedRangeGraphql;
  @Field(() => TokenUsageAnalyticsAppliedFiltersGraphql)
  appliedFilters!: TokenUsageAnalyticsAppliedFiltersGraphql;
  @Field(() => TokenUsageAnalyticsCoverageGraphql)
  coverage!: TokenUsageAnalyticsCoverageGraphql;
  /** Set when the period starts before it was recorded how usage was paid: since when it is. */
  @Field(() => String, { nullable: true })
  countsFrom!: string | null;
  @Field(() => TokenUsageAnalyticsFiguresGraphql)
  figures!: TokenUsageAnalyticsFiguresGraphql;
  @Field(() => [TokenUsageAnalyticsBucketGraphql])
  trendBuckets!: TokenUsageAnalyticsBucketGraphql[];
  @Field(() => TokenUsageAnalyticsFilterOptionsGraphql)
  filterOptions!: TokenUsageAnalyticsFilterOptionsGraphql;
}

const preset = (value: string): TokenUsageAnalyticsRangePreset => {
  if (["THIS_MONTH", "LAST_MONTH", "LAST_3_MONTHS", "LAST_12_MONTHS", "CUSTOM"].includes(value)) {
    return value as TokenUsageAnalyticsRangePreset;
  }
  throw new Error("TOKEN_USAGE_ANALYTICS_RANGE_PRESET_INVALID");
};
const compact = (value: string | null | undefined): string | null => value?.trim() || null;
const mapResult = (result: TokenUsageAnalyticsResult): TokenUsageAnalyticsResultGraphql => ({
  appliedRange: {
    preset: result.appliedRange.preset,
    startTime: result.appliedRange.startTime.toISOString(),
    endTimeExclusive: result.appliedRange.endTimeExclusive.toISOString(),
    granularity: result.appliedRange.granularity,
  },
  appliedFilters: result.appliedFilters,
  coverage: { status: result.coverage.status, coverageStart: result.coverage.coverageStart.toISOString() },
  countsFrom: result.countsFrom?.toISOString() ?? null,
  figures: {
    ...toUsageTotalsGraphql(result.figures),
    runtimeModels: result.figures.runtime_models.map((row) => ({
      ...toRuntimeModelUsageGraphql(row), providerDisplayName: row.provider_display_name, modelKey: row.model_key,
    })),
  },
  trendBuckets: result.trendBuckets.map(({ bucketStart, bucketEndExclusive, figures }) => ({
    ...toUsageTotalsGraphql(figures),
    bucketStart: bucketStart.toISOString(),
    bucketEndExclusive: bucketEndExclusive.toISOString(),
  })),
  filterOptions: result.filterOptions,
});

@Resolver()
export class TokenUsageAnalyticsResolver {
  @Query(() => TokenUsageAnalyticsResultGraphql)
  async tokenUsageAnalytics(
    @Arg("input", () => TokenUsageAnalyticsInputGraphql) input: TokenUsageAnalyticsInputGraphql,
  ): Promise<TokenUsageAnalyticsResultGraphql> {
    const domainInput: DomainInput = {
      rangePreset: preset(input.rangePreset),
      startTime: input.startTime,
      endTimeExclusive: input.endTimeExclusive,
      runtimeKind: compact(input.runtimeKind),
      providerKey: compact(input.providerKey),
      modelKey: compact(input.modelKey),
    };
    return mapResult(await new TokenUsageAnalyticsProvider().getAnalytics(domainInput));
  }
}
