# Data Contract — Token Usage Per Runtime Model (autobyteus-687)

- Package: `token-area-per-provider`, solution revision SR-003 (replaces the SR-002 draft)
- Status: Draft, waiting for the founder's answer on DEC-006 (stored data)
- This file is the canonical contract; `design-spec.md` links here.

## Words (added to `GLOSSARY.md` in this change)

- **Runtime model** (token usage): one runtime and one model that served model calls, with how they were billed: runtime kind, model provider, custom provider name when there is one, model, billing. Each has its own price list and its own bill. The Meter shows one row per runtime model.
- **Billing**: `api_key` (billed per token), `subscription` (a login such as Claude Max or ChatGPT Plus; not billed per token), `local` (a local model; no API bill), `unknown` (the runtime cannot tell).
- **Before per-runtime recording**: a run's usage recorded before this change, kept as one row because it has no split.
- Removed: the cost status `mixed` and the text "Mixed currencies/providers".

## Self-Review Of The SR-002 Draft (2026-12-06)

| ID | Problem in the SR-002 draft | Change |
| --- | --- | --- |
| CR-1 | The same usage was stored twice: run record totals and the rows; the "before" row was a subtraction of the two (one fact, two owners, an invariant to keep in sync forever) | Rows are the only store of usage and cost. Existing totals are copied once into one "before" row per run; the run record's usage, cost and pricing columns are then dropped (M-1) |
| CR-2 | `accounting_total_tokens` and `billable_output_tokens` repeat other fields (total = input + output; billable output = output, `token-usage-component-basis.ts` l.115-131) | Dropped from the row; total computed where shown |
| CR-3 | `cache_miss_input_tokens` was stored on records with no reader on the Meter | Not in the row |
| CR-4 | Row flag `cache_write_rate_assumed` in the summary had no stored source in the row | Removed from the row; it stays a summary flag read from the run record's quality flags (as today) |
| CR-5 | `unpriced_tokens` counted "parts of rows", which the row cannot tell apart | Counts the tokens of rows whose price status is `no_price`; a partly priced row names its missing parts itself |
| CR-6 | `billed_costs[]` / `unbilled_api_price_costs[]` were lists per currency, although every price is USD (no reader for a second entry) | One value each with its currency |
| CR-7 | `included_run_count` could not say "this agent and 3 delegated runs" or "4 members and 2 delegated runs" | `own_run_count` and `delegated_run_count` |
| CR-8 | Web would have to rebuild the row key from event fields (one fact derived twice) | The live per-call event carries `runtime_model_key`, set by the server fold |

## C-1 Stored: `token_usage_run_runtime_models` (new; the only store of a run's usage and cost)

One row per run per runtime model. Every field has a writer and a named reader.

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `run_id` | The run | Run fold (same transaction as the run record); M-1 | Summary builder; Statistics run details |
| `runtime_model_key` | The row's identity within the run: digest of runtime kind, model provider, provider name, model identifier (or model value), billing. Needed because SQLite treats NULL parts as distinct in a unique index | Run fold; M-1 (`before_per_runtime_recording`) | Run fold (find the row); summary builder (sum rows of several runs); web (live merge) |
| `runtime_kind`, `model_provider`, `provider_name`, `model_identifier`, `model_value` | Who served the calls (null on the before row) | Run fold | Summary builder → display name (`resolveTokenUsageModelDisplayName` reads all five) |
| `billing` | `api_key` / `subscription` / `local` / `unknown` (`unknown` on the before row) | Run fold, from the observation (C-3) | Summary builder (billed vs not-billed); row label |
| `first_observed_at` | First usage of this runtime model in the run | Run fold (once); M-1 (record's first observation) | Summary builder (row order) |
| `model_call_count` | Model calls | Run fold; M-1 (record's `usage_report_count`) | Row "42 calls" |
| `accounting_input_tokens` | Gross input | Run fold; M-1 | Row; cards (sum of rows) |
| `standard_input_tokens` | Uncached input | same | Row breakdown |
| `cache_read_input_tokens` | Cache hits | same | Row breakdown; cache-hit rate |
| `cache_creation_input_tokens` | All cache writes | same | Row breakdown |
| `cache_creation_5m_input_tokens`, `cache_creation_1h_input_tokens` | The 5-minute and 1-hour parts, when the provider reports them | same | Row breakdown |
| `accounting_output_tokens` | Output | same | Row; cards |
| `reasoning_output_tokens` | Thinking (part of output) | same | Row; cards |
| `estimated_api_{input, standard_input, cache_read_input, cache_creation_input, cache_creation_5m_input, cache_creation_1h_input, output, reasoning_output, total}_cost` | Cost per component at this runtime model's price list (null when unpriced) | same | Row breakdown; billed / not-billed figures |
| `cache_state` | Whether the runtime reports cache reads | same | Row "cache hit" vs "not reported" |
| `pricing_summary_json` | Currency, price statuses, missing price reasons, unit prices (existing `TokenUsagePricingSummary`) | same | Row price status, "No price — model not in price list", unit prices |

Not included (no reader): latest use per row, context readings per row, per-call history.

## C-2 Stored: `token_usage_run_records` (changed)

- Keeps: run identity and attribution, first/latest observation, model call count, latest model/runtime, context reading and compaction threshold, quality flags, snapshot series state, Claude reconciliation state, idempotency digests, revision.
- Drops (moved to rows by M-1): the 13 token columns, 9 cost columns, `currency`, `api_cost_status`, `pricing_summary_json`, `cache_state`.

## C-3 Stored: `token_usage_analytics_daily_facets.billing` (new column, part of the facet identity)

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `billing` | As in C-1; null (shown "unknown") for facets written before this change | Analytics projection writer | Statistics "by runtime and model" table |

## C-4 Exchanged: the token-usage observation (server-internal `TOKEN_USAGE_UPDATED` and the live per-call event)

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `billing` (new) | How this call was billed | Runtime backends: Claude from each turn's `system/init` `apiKeySource` (`ANTHROPIC_API_KEY`, `apiKeyHelper`, `/login managed key` → `api_key`; `none` with a first-party login → `subscription`); Codex from `account/read` `account.type` (`apiKey` → `api_key`, `chatgpt` → `subscription`; relayed Codex → `api_key`); native AutoByteus → `api_key`, LM Studio/Ollama → `local`; Antigravity, Grok Build → `unknown` | Run fold (row) |
| `runtime_model_key` (new, live event only) | The row this call was added to | Run fold | Web live Team partial aggregate |

## C-5 Exchanged: the run summary (GraphQL `TokenUsageRunSummary`, the live `run_summary_after_event`, the strict DTOs in `autobyteus-team-stream-contracts` and `autobyteus-agent-presentation-contracts`)

Kept: token totals (now summed from rows), cache rates, model call count, revision, latest prompt and context fields, latest model and runtime, TPS inputs, `has_cache_write_rate_assumption`.

Removed: `estimated_api_*_cost` (9), `currency`, `api_cost_status`, `missing_price_dimensions`, `pricing_policy_key`, `selected_pricing_tier_id`, `unit_prices`, `billable_output_tokens`, `cache_miss_input_tokens`.

Added:

| Field | Meaning | Read By |
| --- | --- | --- |
| `runtime_models[]` | Rows summed by key over the summary's runs, in order of first use: `runtime_model_key`, `runtime_kind`, `model_display_name`, `billing`, `model_call_count`, the C-1 token fields, `cache_read_input_token_rate`, `cache_state`, the C-1 cost fields, `currency`, `price_status` (`priced` / `partly_priced` / `no_price` / `local`), `missing_price_reasons[]`, `unit_prices` | "By runtime and model" table |
| `latest_runtime_model_key` | The row of the latest model call (`latest_runtime_kind`/model do not carry billing) | "Now" marker |
| `billed_cost` (`currency`, `amount`) | Sum over `api_key` rows that have a cost; null when none | Cost card |
| `unbilled_api_price_cost` (`currency`, `amount`) | Sum over `subscription` rows: their list price, not billed per token; null when none | Cost card second line |
| `unpriced_tokens` | Tokens of rows with `price_status = no_price` | Cost card "N tokens have no price" |
| `own_run_count`, `delegated_run_count` | Runs the totals cover: the agent itself or the team's members, and the runs delegated from them | Panel line "Totals cover this agent and 3 delegated runs" |

All fields are written by the summary builder (one owner). `price_status` is derived from the row's pricing summary: all components priced → `priced`; some → `partly_priced`; none → `no_price`; local runtime → `local`. A before row whose old summary mixed several statuses reads `partly_priced`.

## C-6 Exchanged: Token Statistics (GraphQL)

| Record | Change | Read By |
| --- | --- | --- |
| Run details row | Runs with usage in the period (first observed ≤ period end, latest observed ≥ period start); each carries its `runtime_models[]` (lifetime, labelled so) | Run details table |
| By runtime and model row | From the daily facets of the period (usage observed in it), keyed by runtime model with `billing` | Per-runtime-model table |

## M-1: One-Time Transition (Prisma SQL migration, runs at startup like every schema migration)

1. Create `token_usage_run_runtime_models`; add `token_usage_analytics_daily_facets.billing`.
2. For every run record with usage, insert one row `before_per_runtime_recording` copying its token, cost, cache-state and pricing-summary values unchanged; `first_observed_at` and `model_call_count` from the record; billing `unknown`.
3. Drop the moved columns from `token_usage_run_records`.

All in one SQL migration, so the copy happens before the drop (the Data Migration Guideline warns that dropping inputs first makes conversion impossible). Values are copied, not changed; totals per run are identical before and after. Volume on this node: 2,885 run records. A database backup is taken before the first start of the new build.

## Identities, Relationships, Invariants

- A run has 1..n rows once it has usage; a row belongs to one run; `(run_id, runtime_model_key)` is unique.
- A run's usage is the sum of its rows; nothing else stores it.
- Rows are created by the first contributing observation of a runtime model (or by M-1) and only grow; nothing deletes them.
- The Claude Agent SDK end-of-turn top-up belongs to the session's selected model and is priced with that model's price list, as its calls are (fixes audit P-03).

## Examples

Row, Codex on a ChatGPT login:

```json
{ "run_id": "computer_use_operator_1a2b", "runtime_model_key": "sha256:…", "runtime_kind": "codex_app_server",
  "model_provider": "OPENAI", "provider_name": null, "model_identifier": "gpt-6.1-terra", "model_value": "gpt-6.1-terra",
  "billing": "subscription", "first_observed_at": "2026-12-01T09:14:03Z", "model_call_count": 37,
  "accounting_input_tokens": 8100000, "standard_input_tokens": 648000, "cache_read_input_tokens": 7452000,
  "cache_creation_input_tokens": 0, "accounting_output_tokens": 51000, "reasoning_output_tokens": 12000,
  "estimated_api_total_cost": 1.28, "cache_state": "positive",
  "pricing_summary_json": { "currencies": { "status": "single", "value": "USD" }, "apiCostStatuses": { "status": "single", "value": "estimated" }, "missingPriceDimensions": [] } }
```

Before row of a run from October (M-1): `{ "run_id": "solution_designer_9a83…", "runtime_model_key": "before_per_runtime_recording", "runtime_kind": null, "billing": "unknown", "model_call_count": 691, "accounting_input_tokens": 318597514, "estimated_api_total_cost": 159.71, … }`

Summary of the mock-up run:

```json
{ "gross_input_tokens": 22800000, "output_tokens": 145000, "own_run_count": 1, "delegated_run_count": 0,
  "latest_runtime_model_key": "sha256:codex…",
  "billed_cost": { "currency": "USD", "amount": 4.19 },
  "unbilled_api_price_cost": { "currency": "USD", "amount": 1.28 },
  "unpriced_tokens": 2309800,
  "runtime_models": [
    { "runtime_kind": "claude_agent_sdk", "model_display_name": "claude-sonnet-5-5", "billing": "api_key", "model_call_count": 42, "price_status": "priced", "estimated_api_total_cost": 4.19, "currency": "USD" },
    { "runtime_kind": "codex_app_server", "model_display_name": "gpt-6.1-terra", "billing": "subscription", "model_call_count": 37, "price_status": "priced", "estimated_api_total_cost": 1.28, "currency": "USD" },
    { "runtime_kind": "antigravity_cli", "model_display_name": "gemini-4-neon-medium", "billing": "unknown", "model_call_count": 9, "price_status": "no_price", "missing_price_reasons": ["model_not_found"], "estimated_api_total_cost": null, "currency": null } ] }
```

## Validation

| Flow | Reads / writes | Result |
| --- | --- | --- |
| W1 live switch: Claude (API key) → Codex (subscription) → Antigravity (no price) | fold writes record + rows | 3 rows in order of first use; billed total = API-key row; subscription apart; 40,500 unpriced tokens; rows sum to the fold's totals |
| W2 reopen | rows read back | identical summary |
| W3 Team / Org / delegated roll-up | rows of several runs summed by key | 2 rows from 3 member runs; 130,000 Claude input |
| W4 old run after M-1 | one before row | the run's totals and cost unchanged, billing unknown |
| W5 run active across the upgrade | before row + new rows | sum equals the run's full totals |
| Billing, Claude | real Claude Agent SDK 0.3.280, stopped before any model call | `apiKeySource: none`, `subscriptionType: Claude Max` |
| Billing, Codex | real Codex 0.172.0 `account/read` | `type: chatgpt`, `planType: plus` |

Prototype: `autobyteus-server-ts/tests/unit/token-usage/projections/token-usage-runtime-model-contract-prototype.test.ts` (real fold and price list, synthesized payloads; all 5 pass, 2026-12-06). Probes: `probes/claude-billing-probe.mjs`, `probes/codex-billing-probe.py`.

Not yet validated (design step): M-1 against a copy of real released-shape records (a synthesized fixture of every record shape, per the Data Migration Guideline's shape inventory).

## Stored-Data Decision

- `Migration Required` (M-1), because CR-1 makes the rows the only store of usage: existing totals must move into rows so that every run is read one way.
- Kept: every run's totals and costs, value for value. Changed: where they are stored. Lost: nothing.
- Needs the founder (DEC-006): this changes stored token data; a backup is taken first.
- Alternative (not recommended): keep the run record's totals and add rows only for new usage; no migration, but the same usage lives in two places and the "before" part is a subtraction that must stay right forever.
