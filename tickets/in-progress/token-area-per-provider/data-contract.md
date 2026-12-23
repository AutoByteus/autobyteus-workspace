# Data Contract: Usage And Cost (autobyteus-687)

- Package `token-area-per-provider`, solution revision SR-018. Spend limits (C-7 to C-12) moved to the second ticket: `spend-limits/data-contract.md`
- Checked against `origin/personal` c13b29eb61 (2026-12-22, v1.5.20-beta.8), after the Key Vault rework (autobyteus-779), the runtime accounts (autobyteus-498) and autobyteus-888, which made Claude, Codex, Grok and Antigravity always use their own sign-in
- Status: complete and validated. The founder asked for it on 2026-12-21 before the UI design. One part changes stored data and needs his word before it ships: M-1 (DEC-006)
- This file is the canonical contract. `design-spec.md` links here.

## Words (added to `GLOSSARY.md`)

- **Runtime model:** one agent runtime and one model that served model calls, with how they were paid. The Token Meter shows one row for each.
- **Billing:** `per_token` (each token costs money: a key, or a pay-per-use account without one, such as Gemini through a Google Cloud project), `subscription` (a sign-in such as Claude Max or ChatGPT Plus, not billed per token), `local` (a local model, no bill), `unknown` (the runtime cannot tell).
- **Key** (existing word, autobyteus-779): one labelled key of a provider in the Key Vault.

## What Changed Against SR-003

| Was | Now | Why |
| --- | --- | --- |
| Rows know that a key paid, not which | Rows name the key | "How much for this key" is what the founder asked for, and since autobyteus-779 a provider can hold several keys, for example "Company" and "Private" |
| The page adds up live events per row (CR-8) | The page adds nothing; it shows the server's sums | One owner for every total. Removes the cause of F-004 (a call dropped or counted twice) |
| Grok's price step comes from a whole turn | From the average call | autobyteus-882 FU-004; Grok 2.x reports `modelCalls` with the turn |

## 1. Stored Records

### C-1 `token_usage_run_runtime_models` (new): the only store of a run's usage and cost

One row per run and runtime model.

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `run_id` | The run | The usage fold, with the run record in one transaction | Run and roll-up summaries, Statistics |
| `runtime_model_key` | The row's identity in the run: a digest of the next six fields. Needed because SQLite treats empty parts as different in a unique index | Fold | Fold (find the row), summaries (add rows of several runs) |
| `runtime_kind`, `model_provider`, `provider_name`, `model_identifier`, `model_value` | Who served the calls | Fold | The name shown |
| `billing` | See Words | Fold, from C-4 | Row label; which total the cost belongs to |
| `key_id` | The key that paid; empty when none did, or when this node does not know it (a custom provider's key, a relay node's key, a runtime's own key) | Fold, from C-4 | Row label ("Anthropic · Company") |
| `first_observed_at` | First use in the run | Fold, once | Row order |
| `model_call_count` | Model calls | Fold | Row |
| Tokens: `accounting_input_tokens`, `standard_input_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens`, `cache_creation_5m_input_tokens`, `cache_creation_1h_input_tokens`, `accounting_output_tokens`, `reasoning_output_tokens` | Input, its parts, output, and the thinking part of output | Fold | Row, its details, the cards |
| Costs: `estimated_api_{input, standard_input, cache_read_input, cache_creation_input, cache_creation_5m_input, cache_creation_1h_input, output, reasoning_output, total}_cost` | Cost per part; empty when it has no price | Fold | Row, its details, the cards |
| `cache_state` | Whether the runtime reports cache reads. An earlier-usage row without one runtime and model has no rate unless nothing was reported: the old record keeps `positive` as soon as one call reported a hit (`summarizeCacheState`), not whether another runtime reported nothing | Fold | "Cache hit", "not reported", or "unknown" for that row |
| `pricing_summary_json` | Currency, price status, what has no price, unit prices | Fold | Row price status, unit prices |

### C-2 `token_usage_run_records` (changed)

Keeps identity, first and latest observation, model calls, latest model and runtime, context reading, quality flags and the reconciliation state. Its token, cost, currency, price and cache-state columns move to C-1 (M-1).

### C-3 `token_usage_analytics_daily_facets` (two new columns, part of its identity)

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `billing`, `key_id` | As in C-1; empty for days before this change | The daily projection, in the same transaction | Statistics. The second ticket reads a key's spend from here |

## 2. Messages

### C-4 The usage observation (inside the server)

| New Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `billing` | How the call was paid | Each runtime's backend (table below) | Fold, daily projection |
| `key_id` | The key it was paid with, or empty | Same | Same |
| `model_calls_in_total` | How many calls a turn total stands for; empty for a single call | Grok's turn report (`modelCalls`) | Price step (total divided by calls); call count |

| Runtime | `billing` | `key_id` |
| --- | --- | --- |
| DeepSeek Harness | `per_token` | The run's key (`RunKeys`) |
| AutoByteus's own runtime | `per_token`; `local` for Ollama and LM Studio | The run's key; empty for a custom provider and for Gemini through a Google Cloud project (no key exists) |
| Claude on its sign-in | `subscription` when its start message says `apiKeySource: none`, else `per_token` | Empty |
| Codex on its sign-in | `subscription` for account type `chatgpt`, `per_token` for `apiKey` | Empty |
| Antigravity, Grok on their sign-in | `unknown` | Empty |
| A node that calls through a relay node | `per_token`, or `subscription` with a login token | Empty: the relay node's key |

### C-5 The run summary (GraphQL, the live event, the shared message types)

Kept: token totals, cache rates, calls, `revision`, latest prompt and context, latest model and runtime, `has_cache_write_rate_assumption`.
Removed: every single cost, currency, price-status and unit-price field; they belong to rows.

| Added | Meaning |
| --- | --- |
| `runtime_models[]` | The rows of C-1, added up over the summary's runs, in order of first use. Each: `runtime_model_key`, `runtime_kind`, `model_display_name` (empty only for earlier usage of several runtimes or models), `billing`, `key` (see below), calls, tokens, `cache_read_input_token_rate`, `cache_state`, costs, `currency`, `price_status`, `missing_price_reasons[]`, `unit_prices` |
| `runtime_models[].key` | `null` when no known key paid; else `{ id, label }`, with `label: null` when the key was removed |
| `latest_runtime_model_key` | The row of the latest call |
| `billed_cost` | Total of the `per_token` rows that have a cost; empty when none |
| `unbilled_api_price_cost` | What the `subscription` rows would cost at list prices; empty when none |
| `other_cost` | Total of rows whose billing is `unknown`, the "before" row included; empty when none |
| `unpriced_tokens` | Tokens of rows with `price_status: no_price` |
| `own_run_count`, `delegated_run_count` | The runs these figures cover |

`price_status` is one of `priced`, `partly_priced`, `no_price`, `local`. All costs are US dollars.

**The live event** to a page carries: the run, `reports_model_call`, the speed (TPS) reading and the run summary. Its per-call token and cost fields go: their only reader was the page's own adding-up. A page keeps the summary with the highest `revision`, so an event that arrives twice, late, or on two streams changes nothing. A Team, Org or delegating run's figures are the server's sums, read again when one of its runs changes, one read at a time. An Org run's sum does not exist today and is new.

### C-6 Token Statistics

**One set of figures** is used for the whole period, for each day, week or month of the chart, and for each row of the table, all from the daily rows under the same filters (runtime, provider, model):

| Figure | Meaning |
| --- | --- |
| Tokens per part | Uncached input, cache reads, cache writes (5 minutes, 1 hour), output, thinking; calls |
| `input_tokens_without_cache_figures` | Input of rows whose runtime reports no cache use. The cache hit rate leaves it out |
| `billed_cost`, `unbilled_api_price_cost`, `other_cost`, `unpriced_tokens` | As in C-5 |

| Record | Content |
| --- | --- |
| By runtime and model row | The figures, with `billing`, `key`, `price_status`, `missing_price_reasons[]` and `unit_prices` |
| `counts_from` (new) | The day spend counts from, when the period starts before the update; else empty. A day or week wholly before it has no spend figure: "not recorded", never $0 |
| Run details row | Runs with usage in the period; each has its `runtime_models[]`, marked as the run's whole life |

What was spent in the period is `billed_cost`; there is no second total. Spend per key is the table grouped by key: each row has its `key`. A period that ends before the update has no `billed_cost`: "Not recorded".

## 3. Rules

- A run's usage is the sum of its rows, and is not stored again.
- Rows, run record and daily rows of one call are written in one transaction.
- No key value, account data or provider text enters any record or message here.

## 4. Existing Data

**M-1, once, at the first start of the new version** (one SQL migration):

1. Create `token_usage_run_runtime_models`; add the columns of C-3.
2. Give every run with usage one row for its earlier usage: token, cost, cache and price values copied unchanged, no key. Runtime, provider and model are filled when the run's identity summary has exactly one value for each (`identitySummary`, status `single`); otherwise they stay empty: the usage cannot be split afterwards. Billing is `local` when the price status is `local_no_api_bill`, else `unknown`. The same holds for daily rows from before the change.
3. Drop the moved columns from `token_usage_run_records`.

Copying and dropping are one step, so the copy is always first. A run's totals are the same before and after. A backup of the database is taken first. Usage from before has no key, so what was billed counts from the day of the update.

## 5. Examples

A run on AutoByteus's own runtime with the Anthropic key "Company", then Codex on ChatGPT, then a model without a price.

```json
{ "own_run_count": 1, "delegated_run_count": 0,
  "billed_cost": 4.19, "unbilled_api_price_cost": 1.28, "other_cost": null, "unpriced_tokens": 2309800,
  "latest_runtime_model_key": "…codex…",
  "runtime_models": [
    { "runtime_kind": "autobyteus", "model_display_name": "claude-sonnet-5-5", "billing": "per_token",
      "key": { "id": "3f9c0a1b2c4d", "label": "Company" }, "model_call_count": 42, "price_status": "priced", "estimated_api_total_cost": 4.19 },
    { "runtime_kind": "codex_app_server", "model_display_name": "gpt-6.1-terra", "billing": "subscription",
      "key": null, "model_call_count": 37, "price_status": "priced", "estimated_api_total_cost": 1.28 },
    { "runtime_kind": "antigravity_cli", "model_display_name": "gemini-4-neon-medium", "billing": "unknown",
      "key": null, "model_call_count": 9, "price_status": "no_price", "missing_price_reasons": ["model_not_found"], "estimated_api_total_cost": null } ] }
```

## 6. Validation

| Use Case | Walk | Result |
| --- | --- | --- |
| UC-001 | W1 a run on three runtimes; W2 read back; W6 one model on two keys | Rows in order of first use, each key its own row, rows add up to the run |
| UC-002 | W3 several runs added up | One row per runtime model |
| UC-001, old data | W4 an old run after M-1; W5 a run across the update | Totals unchanged |
| UC-007 | A page that keeps the highest `revision`: both orders, repeats, late copies | No state can count twice; the web test comes with the build |
| UC-003 | The real Claude and Codex sign-ins | "Claude Max", "chatgpt" / "plus" |

Prototype: `autobyteus-server-ts/tests/unit/token-usage/projections/token-usage-runtime-model-contract-prototype.test.ts` (10 of 10; real fold, price list and `RunKeys`). Probes: `probes/`.

Still open, for the build: M-1 on made-up copies of every shape of old record.

## 7. Own Review

Added on 2026-12-22 after the review of the UI design: the figures of a period, a day and a table row are one set (C-6) and an Org run has a server sum. All come from columns that C-1 and C-3 already have; no stored field was added. Dropped: a mark that a price step was assumed, because Grok always reports its calls.

Corrected on 2026-12-21 after the Product Designer's questions: `api_key` became `per_token`, because Gemini through a Google Cloud project, a Claude Console sign-in and a relay node also cost per token without a key this node knows.

Each fact has one store (run total, key name); each field has a writer and a reader; no field repeats another; nothing is kept for later. Fields considered and left out: the account of a subscription (autobyteus-498: an account's email appears only on its page and on the failed-turn card), a stored spend total, the key's label or provider in C-1.
