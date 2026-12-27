import type { DistinctValueSummary } from "./token-usage-distinct-value-summary.js";

export interface TokenUsageIdentitySummary {
  runtimeKinds: DistinctValueSummary<string>;
  modelProviders: DistinctValueSummary<string>;
  providerNames: DistinctValueSummary<string>;
  modelIdentifiers: DistinctValueSummary<string>;
  modelValues: DistinctValueSummary<string>;
  rootTeamRunIds: DistinctValueSummary<string>;
}
