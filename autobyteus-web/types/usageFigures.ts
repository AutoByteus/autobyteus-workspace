// Usage and cost as the node reports them (autobyteus-687, data contract C-5), one row per runtime and model. The page adds up
// nothing over runs: every total comes with the answer.

/** How the calls of a row were paid. */
export type UsageBilling = 'per_token' | 'subscription' | 'local' | 'unknown';
export type UsagePriceStatus = 'priced' | 'partly_priced' | 'no_price' | 'local';
export type UsageCacheState = 'positive' | 'zero_reported' | 'not_reported' | 'unsupported_or_local' | 'unknown';

/** The parts of a row. Cache writes the runtime does not split stay in `cacheWrite`; thinking is part of the output. */
export type UsagePart = 'uncachedInput' | 'cacheRead' | 'cacheWrite5m' | 'cacheWrite1h' | 'cacheWrite' | 'output' | 'thinking';
export interface UsagePartFigures {
  tokens: number;
  /** US dollars; null when the part has no price. */
  cost: number | null;
  /** Dollars per million tokens. `varies`: the price changed between calls. null: no price. */
  unitPrice: number | 'varies' | null;
}

export interface RuntimeModelUsage {
  runtimeModelKey: string;
  /** Empty, as `modelDisplayName`: usage of several runtimes or models from before it was recorded per runtime and model. */
  runtimeKind: string;
  modelDisplayName: string;
  billing: UsageBilling;
  /** null: no organization this node knows. `unreadable`: it is in another node's Key Vault, which can't be reached now. */
  organization: { id: string; label: string | null; state: 'named' | 'removed' | 'unreadable' } | null;
  calls: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadRate: number | null;
  cacheState: UsageCacheState;
  parts: Partial<Record<UsagePart, UsagePartFigures>>;
  cost: number | null;
  priceStatus: UsagePriceStatus;
  /** How many of the row's tokens have no price; null when that is not known (only usage from before it was counted). */
  unpricedTokens: number | null;
  missingPriceReasons: ('model_not_found' | 'no_public_price')[];
}

/** The three kinds of money, in US dollars. They are never added to each other. */
export interface UsageMoney {
  billedCost: number | null;
  unbilledApiPriceCost: number | null;
  otherCost: number | null;
  /** How many of all tokens have no price; null when that is not known of some of them. */
  unpricedTokens: number | null;
}

/** What any set of usage adds up to. */
export interface UsageTotals extends UsageMoney {
  inputTokens: number;
  outputTokens: number;
  cacheReadRate: number | null;
  cacheState: UsageCacheState;
}

export interface UsageFigures extends UsageTotals {
  /** In the order of their first use. */
  runtimeModels: RuntimeModelUsage[];
}
