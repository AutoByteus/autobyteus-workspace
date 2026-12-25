import type {
  TokenUsageAnalyticsDailyFacet,
  TokenUsageAnalyticsFilterOptions,
  TokenUsageAnalyticsInput,
  TokenUsageAnalyticsResult,
} from "../domain/token-usage-analytics.js";
import { buildUsageFigures } from "../projections/usage-figures.js";
import { SqlTokenUsageAnalyticsRepository } from "../repositories/sql/token-usage-analytics-repository.js";
import { buildTokenUsageAnalyticsBuckets, tokenUsageAnalyticsCoverageFor } from "../services/token-usage-analytics-aggregation-policy.js";
import { countsFrom, TokenUsageAnalyticsRangePolicy } from "../services/token-usage-analytics-range-policy.js";
import { TokenUsageDisplayNames, withNames, type UsageNames } from "./token-usage-display-names.js";

type Option = TokenUsageAnalyticsFilterOptions["providers"][number];

const optionsOf = (options: readonly Option[]): Option[] =>
  [...new Map(options.map((option) => [option.key, option])).values()]
    .sort((left, right) => left.displayName.localeCompare(right.displayName) || left.key.localeCompare(right.key));

/** Usage in a period: every figure, for the period, a bucket or a row, is a sum of daily facets under the same filters. */
export class TokenUsageAnalyticsProvider {
  constructor(
    private readonly repository = new SqlTokenUsageAnalyticsRepository(),
    private readonly rangePolicy = new TokenUsageAnalyticsRangePolicy(),
    private readonly displayNames = new TokenUsageDisplayNames(),
  ) {}

  async getAnalytics(input: TokenUsageAnalyticsInput, now = new Date()): Promise<TokenUsageAnalyticsResult> {
    const plan = this.rangePolicy.plan(input, now);
    const snapshot = await this.repository.readSnapshot(plan, input);
    const names = await this.displayNames.namesOf(snapshot.filterFacets.map(({ identity }) => identity));
    return {
      appliedRange: { ...plan.selected, preset: plan.preset, granularity: plan.granularity },
      appliedFilters: { runtimeKind: input.runtimeKind, providerKey: input.providerKey, modelKey: input.modelKey },
      coverage: tokenUsageAnalyticsCoverageFor(plan.selected, snapshot.coverageStart),
      countsFrom: countsFrom(plan.selected.startTime, snapshot.billingRecordedFrom),
      figures: this.figuresOf(snapshot.selectedFacets, names),
      trendBuckets: buildTokenUsageAnalyticsBuckets(snapshot.selectedFacets, plan.selected, plan.granularity),
      filterOptions: this.filterOptionsOf(snapshot.filterFacets, names),
    };
  }

  private figuresOf(facets: readonly TokenUsageAnalyticsDailyFacet[], names: UsageNames): TokenUsageAnalyticsResult["figures"] {
    const facetByRuntimeModel = new Map(facets.map((facet) => [facet.runtimeModelKey, facet]));
    const figures = withNames(buildUsageFigures(facets), names);
    return {
      ...figures,
      runtime_models: figures.runtime_models.map((row) => {
        const { identity, modelKey } = facetByRuntimeModel.get(row.runtime_model_key)!;
        return { ...row, provider_display_name: names.providerName(identity), model_key: modelKey };
      }),
    };
  }

  private filterOptionsOf(facets: readonly TokenUsageAnalyticsDailyFacet[], names: UsageNames): TokenUsageAnalyticsFilterOptions {
    return {
      runtimeKinds: [...new Set(facets.flatMap(({ identity }) => identity.runtimeKind ?? []))].sort(),
      providers: optionsOf(facets.map(({ providerKey, identity }) => ({ key: providerKey, displayName: names.providerName(identity) }))),
      models: optionsOf(facets.map(({ modelKey, identity }) => ({ key: modelKey, displayName: names.modelName(identity) ?? "" }))),
    };
  }
}
