import type { Billing, RuntimeModelIdentity } from "./runtime-model.js";
import type { TokenUsageCostTotals } from "./token-usage-accounting-summary.js";
import type { CacheState } from "./token-usage-component-basis.js";
import type { TokenUsageUnitPrices } from "./token-usage-unit-price-summary.js";

/** What is known of a row's price (data contract, C-5). */
export type UsagePriceStatus = "priced" | "partly_priced" | "no_price" | "local";
export const MISSING_PRICE_REASONS = ["model_not_found", "no_public_price"] as const;
export type MissingPriceReason = typeof MISSING_PRICE_REASONS[number];

/** Tokens and calls, the same for a row and for a sum of rows. */
export interface UsageTokenFigures {
  model_call_count: number;
  gross_input_tokens: number;
  standard_input_tokens: number;
  cache_read_input_tokens: number;
  cache_creation_input_tokens: number;
  cache_creation_5m_input_tokens: number;
  cache_creation_1h_input_tokens: number;
  output_tokens: number;
  reasoning_output_tokens: number;
  /** Cache reads as a share of the input of the usage whose runtime reports cache use; null when none does. */
  cache_read_input_token_rate: number | null;
  cache_state: CacheState;
}

/** The kinds of money, in US dollars. They are never added to each other; null: there is none of that kind. */
export interface UsageMoneyFigures {
  /** Usage billed per token that has a cost. */
  billed_cost: number | null;
  /** What usage on a subscription would cost at list prices. */
  unbilled_api_price_cost: number | null;
  /** Usage whose billing is unknown. */
  other_cost: number | null;
  /** How many of all tokens have no price; null when that is not known of some of them. */
  unpriced_tokens: number | null;
}

/** One runtime model's figures. Its costs are null where there is no price, and for a local model. */
export interface RuntimeModelFigures extends UsageTokenFigures, TokenUsageCostTotals {
  runtime_model_key: string;
  identity: RuntimeModelIdentity;
  price_status: UsagePriceStatus;
  /** How many of the row's tokens have no price; null when that is not known. */
  unpriced_tokens: number | null;
  missing_price_reasons: MissingPriceReason[];
  unit_prices: TokenUsageUnitPrices;
}

/** The figures of any set of rows: a run, a Team, a period, a day. The rows are in the order of their first use. */
export interface UsageFigures extends UsageTokenFigures, UsageMoneyFigures {
  runtime_models: RuntimeModelFigures[];
}

/**
 * The organization that paid: `removed` when this node's organizations can be read and it is not among them, `unreadable` while they
 * cannot be read. The label is set only for `named`.
 */
export interface UsageOrganization {
  id: string;
  label: string | null;
  state: "named" | "removed" | "unreadable";
}

/** A row as it is shown and sent: with the names of today, not the identity it is stored under. */
export interface NamedRuntimeModelFigures extends Omit<RuntimeModelFigures, "identity"> {
  runtime_kind: string | null;
  /** Null only for earlier usage of several runtimes or models. */
  model_display_name: string | null;
  billing: Billing;
  organization: UsageOrganization | null;
}

export interface NamedUsageFigures extends Omit<UsageFigures, "runtime_models"> {
  runtime_models: NamedRuntimeModelFigures[];
}
