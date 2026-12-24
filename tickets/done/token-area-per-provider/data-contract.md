# Data Contract: Usage And Cost (autobyteus-687)

- Package `token-area-per-provider`, solution revision SR-023. Spend limits (C-7 to C-12) belong to the second ticket: `spend-limits/data-contract.md`
- Checked against `origin/personal` 959f3da568 (2026-12-23)
- Status: complete, validated and approved. The founder, 2026-12-23: "if you think its consistant and the data model is clean now. im satisfied as well you can go on with your work." This answers both questions he was asked: the screens, and moving stored totals after a backup (DEC-006). SR-019 makes the move safer than what he approved: nothing stored is changed or deleted (M-1)
- This file is the canonical contract. `design-spec.md` links here.

## Words (added to `GLOSSARY.md`)

- **Runtime model:** one agent runtime and one model that served model calls, with how they were paid and the key that paid. The Token Meter shows one row for each.
- **Billing:** `per_token` (each token costs money: a key, or a pay-per-use account without one, such as Gemini through a Google Cloud project), `subscription` (a sign-in such as Claude Max or ChatGPT Plus, not billed per token), `local` (a local model, no bill), `unknown` (the runtime cannot tell).
- **Key** (existing word, autobyteus-779): one labelled key of a provider in the Key Vault.

## 1. Stored Records

### C-1 `token_usage_run_runtime_models` (new): the only place a run's usage and cost are read from

One row per run and runtime model.

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `run_id` | The run | The usage fold, with the run record in one transaction | Run and roll-up summaries, Statistics |
| `runtime_model_key` | The row's identity in the run: a digest of the next seven fields. Needed because SQLite treats empty parts as different in a unique index. Unique with `run_id` | Fold | Fold (find the row), summaries (add rows of several runs) |
| `runtime_kind`, `model_provider`, `provider_name`, `model_identifier`, `model_value` | Who served the calls. Empty only in an earlier-usage row (M-1) | Fold | The name shown |
| `billing` | See Words | Fold, from C-4 | Row label; which total the cost belongs to |
| `key_id` | The key that paid; empty when none did, or when this node does not know it (a custom provider's key, a relay node's key, a runtime's own key) | Fold, from C-4 | Row label ("Anthropic · Company") |
| `first_observed_at` | First use in the run | Fold, once | Row order |
| `model_call_count` | Model calls | Fold | Row; the run's calls are the sum |
| Tokens: `accounting_input_tokens`, `standard_input_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens`, `cache_creation_5m_input_tokens`, `cache_creation_1h_input_tokens`, `accounting_output_tokens`, `reasoning_output_tokens` | Input, its parts, output, and the thinking part of output | Fold | Row, its details, the cards |
| Costs: `estimated_api_{input, standard_input, cache_read_input, cache_creation_input, cache_creation_5m_input, cache_creation_1h_input, output, reasoning_output, total}_cost` | Cost per part; empty when it has no price | Fold | Row, its details, the cards |
| `unpriced_tokens` | How many of the row's tokens have no price (§ 3). Empty when that is not known: only an earlier-usage row (M-1), also after new calls were added to it | Fold, per call | The count on the row and in every sum |
| `cache_state` | Whether the runtime reports cache reads | Fold | "Cache hit", "not reported", or "unknown" for that row |
| `pricing_summary_json` | Currency, price status, what has no price, unit prices | Fold | Row price status, unit prices |

An **earlier-usage row** is made by M-1 for usage from before the update. Its `cache_state` is `unknown` when several runtimes or models are in it and some cache use was reported: the old record keeps `positive` as soon as one call reported a hit, not whether another runtime reported nothing.

A row gets a call only when the call adds tokens or counts as a model call. A mere context reading, a Claude turn result that adds nothing, and a repeated event make no row.

### C-2 `token_usage_run_records` (kept)

In use: identity of the run, first and latest observation, `revision`, latest model and runtime, latest context reading, quality flags, reconciliation state, and from `identity_summary_json` the root team runs.

No longer read or written: the token, cost, currency, price, cache-state and call-count columns. They keep what they held on the day of the update and are the backup of the old figures. New records leave them at their defaults (`pricing_summary_json`, the one column without a default, gets `{}`). A follow-up removes them when no supported upgrade needs them any more (FU-004).

### C-3 `token_usage_analytics_daily_facets` (two new columns)

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `billing`, `key_id` | As in C-1; part of the daily row's identity. Days before the update: `local` when the stored price status says so, else `unknown`; no key | The daily projection, in the same transaction | Statistics. The second ticket reads a key's spend from here |

### C-3a `token_usage_run_days` (new)

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `run_id`, `day` | The run had usage on this UTC day. Unique together | The same transaction as the call | Statistics: which runs had usage in a period |

Without it, a run that was used in January and March would be listed for February. For usage from before the update M-1 writes every day from the run's first to its latest use, because nothing more exact exists; the page says so for such periods.

### C-3b `token_usage_analytics_coverage` (one new column)

`billing_recorded_from`: the moment this node began to record how usage was paid. Set by M-1 on a node with earlier usage (§ 4); empty on a node that recorded it from its first call. Read by Statistics for `counts_from`.

## 2. Messages

### C-4 The usage observation (inside the server)

| New Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `billing` | How the call was paid | `UsageBillingResolver`; Claude and Codex report what their own sign-in says | Fold, daily projection |
| `key_id` | The key it was paid with, or empty | `UsageBillingResolver`, from the run's held key | Same |
| `model_calls_in_total` | How many calls a turn total stands for; empty for a single call | Grok's turn report (`modelCalls`) | Price step (total divided by calls); call count |

| Runtime | `billing` | `key_id` |
| --- | --- | --- |
| DeepSeek Harness | `per_token` | The run's key (`RunKeys`) |
| AutoByteus's own runtime | `per_token`; `local` for Ollama and LM Studio | The run's key; empty for a custom provider and for Gemini through a Google Cloud project (no key exists) |
| Claude on its sign-in | `subscription` when its start message says `apiKeySource: none`, else `per_token` | Empty |
| Codex on its sign-in | `subscription` for account type `chatgpt`, `per_token` for `apiKey`; `unknown` when it cannot be read | Empty |
| Antigravity, Grok on their sign-in | `unknown` | Empty |
| A node that calls through a relay node | `per_token`, or `subscription` with a login token | Empty: the relay node's key |

**One model, one name.** Claude reports a call under the API's name (`claude-haiku-4-5-20251001`) and a turn result under its own (`claude-haiku-4-5`, or `claude-opus-5-5[1m]`). Both are stored without the date and the `[1m]` mark, so a run on one model has one row.

### C-5 The run summary (GraphQL, the live event, the shared message types)

Kept: token totals, calls, `revision`, latest prompt and context, latest model and runtime, `has_cache_write_rate_assumption`.
Removed: every single cost, currency, price-status and unit-price field; they belong to rows.

| Added | Meaning |
| --- | --- |
| `runtime_models[]` | The rows of C-1, added up over the summary's runs, in order of first use. Each: `runtime_model_key`, `runtime_kind`, `model_display_name` (empty only for earlier usage of several runtimes or models), `billing`, `key` (see below), calls, tokens, `cache_read_input_token_rate`, `cache_state`, costs, `price_status`, `unpriced_tokens`, `missing_price_reasons[]`, `unit_prices` |
| `runtime_models[].key` | `null` when no known key paid; else `{ id, label, state }`: `named` with its label; `removed` when this node's keys can be read and it is not among them; `unreadable` when they cannot be read now (the vault node is not reachable). `label` is set only for `named` |
| `cache_read_input_token_rate` | Cache reads as a share of the input of rows whose runtime reports cache use |
| `billed_cost` | Total of the `per_token` rows that have a cost; empty when none |
| `unbilled_api_price_cost` | What the `subscription` rows would cost at list prices; empty when none |
| `other_cost` | Total of rows whose billing is `unknown`; empty when none |
| `unpriced_tokens` | On each row and on the sum: how many of the tokens have no price, whatever else its row holds (§ 3). The sum of the rows; empty when one of them is empty, never a number that is too small |
| `delegated_run_count` | How many delegated runs these figures include |

`price_status` is one of `priced`, `partly_priced`, `no_price`, `local`. `missing_price_reasons[]` holds `model_not_found` or `no_public_price`. All costs are US dollars.

**The live event** to a page carries: the run, `reports_model_call`, the speed (TPS) reading with its model, and the run summary. Its per-call token and cost fields go: their only reader was the page's own adding-up. A page keeps the summary with the highest `revision`, so an event that arrives twice, late, or on two streams changes nothing.

### C-5a `RUN_USAGE_CHANGED` on `/ws/run-status` (new)

`{ kind, runId }`: the usage under this run changed. Told after the call is saved, for the run of the calling agent, each run above it, and its Org, whether or not any of them ever delegated a Task. The page then reads that run's sum again, one read at a time. The message carries no figures.

### C-5b The sums a page reads

| Query | Answer |
| --- | --- |
| `getAgentRunTokenUsageSummary(runId)` | One agent and every run it delegated, at any depth |
| `getTeamRunTokenUsage(teamRunId)`, `getAgentOrgRunTokenUsage(orgRunId)` (new) | `{ total, agents[] }`: the summary of all, and of each of its own agents with what it delegated |

**Which agents.** One rule for a Team and for each unit of an Org: its own agents are those of its file (current, leaving and former), together with those whose records name it as root Team. `agents[]` holds each of them that used tokens itself or delegated a run that did. `total` is the sum over exactly these agents. A delegated run has one delegator, so it counts for exactly one of them. The page has a row for the members its view shows (current ones, and one still leaving); a former member has no row and stays in the total. The latest prompt, context and model are always the agent's own, never a delegated run's. The live event carries the agent's own summary only. Runs on another node stay there and are not counted.

### C-6 Token Statistics

**One set of figures** is used for the whole period, for each day, week or month of the chart, and for each row of the table, all from the daily rows under the same filters (runtime, provider, model): tokens per part, calls, and the money fields of C-5, `unpriced_tokens` among them. A daily row needs no field for it: its identity contains the price status and the missing parts, since the first released version, so all calls in one daily row lack the same prices and the count follows from its tokens. The count of a period is therefore always known and is the sum of its days.

| Record | Content |
| --- | --- |
| By runtime and model row | The figures, with provider, `billing`, `key`, `price_status`, `unpriced_tokens`, `missing_price_reasons[]` and `unit_prices` |
| `counts_from` | `billing_recorded_from`, when the period starts before it; else empty. A day or week wholly before it has no `billed_cost`: "not recorded", never $0 |
| Run details | `{ rows, counts_from }`. Rows: the runs with usage in the period (C-3a); each has its run summary, marked as the run's whole life. A Team is listed when any of its members had usage in the period, and then whole: every member with usage, also those idle in the period, and the Team's whole figures. A delegated run is a row of its own and is not added to its delegator here. For days before `counts_from` a run is listed on every day between its first and its last use |

The page may group the table by runtime, provider, key or model. It then adds up the rows of the one answer it has; it reads nothing else and adds no calls.

## 3. Rules

- A run's usage is the sum of its rows, and is not stored again.
- Rows, run record, daily rows and run days of one call are written in one transaction.
- The kinds of money are never added to each other.
- **Which tokens of a call have no price.** Thinking is a part of output and is never counted beside it.

| The call's price status | Tokens counted |
| --- | --- |
| `estimated`, `local_no_api_bill` | 0 |
| `price_missing` | Input and output, all |
| `partial_price_missing` | Those of the parts named as missing: `standard_input_price` → standard input; `cache_read_input_price` → cache reads; `cache_creation_input_price` → cache writes without the 5 min and 1 h ones; `cache_creation_5m_input_price`, `cache_creation_1h_input_price` → each of them; `output_price` → output; `standard_input_tokens` → the input that is in no part. `reasoning_output_price` adds nothing (it is in output), nor does `pricing_tier_input_tokens` (the input was not reported, the rest has a price) |

- A call keeps the price status it had when it was made. A price that a later version adds does not price earlier calls.
- No key value, account data or provider text enters any record or message here.

## 4. Existing Data

**M-1, at the first start of the new version.** It only adds; no stored figure is changed or deleted.

1. SQL migration: create C-1 and C-3a, add the columns of C-3 and C-3b, set `billing` to `local` on daily rows whose price status says so, set `billing_recorded_from` to now where the coverage record exists.
2. App-data migration, before agents can run: every run record with usage and no rows gets one earlier-usage row, with token, cost, cache and price values copied unchanged and no key, and its run days. Runtime, provider and model are filled when the record's identity summary has exactly one value for each; otherwise they stay empty: the usage cannot be split afterwards. Billing is `local` when the price status is `local_no_api_bill`, else `unknown`. `unpriced_tokens` is all input and output for `price_missing`, 0 for `estimated` and `local_no_api_bill`, and empty for every other status: the old record says that a part had no price, not how much. Where it wrote such a row and `billing_recorded_from` is still empty (a version without a coverage record), it sets it to `coverage_start`: the server creates that record at the same start, just before this step. Without a coverage record (the standalone application host has none) it sets nothing.

Why not drop the old columns, as approved: an update from an older version runs the SQL step first and older app-data migrations after it, and those still use these columns. Dropping them would break such an update. Kept, they are also the backup, and an older build still shows the old figures.

## 5. Examples

A run on AutoByteus's own runtime with the Anthropic key "Company", then Codex on ChatGPT, then a model without a price.

```json
{ "delegated_run_count": 0,
  "billed_cost": 4.19, "unbilled_api_price_cost": 1.28, "other_cost": null, "unpriced_tokens": 2309800,
  "runtime_models": [
    { "runtime_kind": "autobyteus", "model_display_name": "claude-sonnet-5-5", "billing": "per_token",
      "key": { "id": "3f9c0a1b2c4d", "label": "Company", "state": "named" }, "model_call_count": 42, "price_status": "priced", "unpriced_tokens": 0, "estimated_api_total_cost": 4.19 },
    { "runtime_kind": "codex_app_server", "model_display_name": "gpt-6.1-terra", "billing": "subscription",
      "key": null, "model_call_count": 37, "price_status": "priced", "unpriced_tokens": 0, "estimated_api_total_cost": 1.28 },
    { "runtime_kind": "antigravity_cli", "model_display_name": "gemini-3.7-flash", "billing": "unknown",
      "key": null, "model_call_count": 9, "price_status": "no_price", "unpriced_tokens": 2309800, "missing_price_reasons": ["no_public_price"], "estimated_api_total_cost": null } ] }
```

Earlier usage of a run that used two models:

```json
{ "runtime_kind": null, "model_display_name": null, "billing": "unknown", "key": null, "cache_state": "unknown",
  "model_call_count": 118, "price_status": "partly_priced", "unpriced_tokens": null, "estimated_api_total_cost": 9.02 }
```

The notice: `{ "type": "RUN_USAGE_CHANGED", "payload": { "kind": "agent_team", "runId": "team_…" } }`

## 6. Validation

| Use Case | Walk | Result |
| --- | --- | --- |
| UC-001 | W1 a run on three runtimes; W2 read back; W6 one model on two keys | Rows in order of first use, each key its own row, rows add up to the run |
| UC-001 | Claude, dated name on calls, a compaction, then the turn result | Two rows before the naming rule of C-4; one with it |
| UC-002 | W3 several runs added up; a delegated run's call told to its Team, the host above it and the Org | One row per runtime model; the order of the notice needs no figures in it |
| UC-002 | A Team where one member delegated a Team that delegated again | All of it counts for that member, once, and once in the total |
| UC-002 | A member with no usage yet (Grok 2.x reports at the end of a turn) whose delegated agent already used tokens | The member is listed with that usage, and the total has it |
| UC-002 | A Team and an Org in which nobody ever delegated; a member removed while it works; a unit removed from the Org | The notice comes in all of them; the removed agent's usage stays in the total and has no row once it has left |
| UC-001, old data | W4 an old run after M-1; W5 a run across the update | Totals unchanged |
| UC-001, UC-002 | One model: a call of 259,000 tokens without a price, the app is updated and now has the price, a second call of 259,000. In a Team, another member made one call without a price | The run: 259,000 without a price, not 0. The Team: 518,000, not 0 (API-F-002) |
| UC-005 | The same in Token Statistics: day 1 has 518,000 without a price, day 2 none | Both days together 518,000: never less than one of its days |
| UC-001 | A call of 90,000 input (80,000 of it cache reads without a price) and 1,000 output | 80,000 |
| UC-001, old data | Earlier usage that was priced in part, then a new call | Not known, for the row, the run and every sum with it; the amounts stay |
| UC-003 | Renamed, removed key; vault node not reachable; a node that changed from its own keys to another node's vault | Name; "removed"; "unreadable", which `label: null` alone could not say; found among the node's own keys |
| UC-003 | A relayed node: Claude by login token, OpenAI by key, Ollama | `subscription`; `per_token`; `local`: Ollama is not relayed there |
| UC-005 | A run used on day 1 and day 60; period day 20 to 30 | Not listed, from C-3a; the daily rows have no run and could not answer |
| UC-005 | A Team of two, one member idle in the period | Listed whole, equal to the sum of its own agents over their whole life |
| UC-005, old data | Update from a version that had no coverage record | `billing_recorded_from` is the start of that first run of the new version, not empty |
| UC-007 | A page that keeps the highest `revision`: both orders, repeats, late copies | No state can count twice; the web test comes with the build |
| UC-003 | The real Claude and Codex sign-ins | "Claude Max", "chatgpt" / "plus" |

Prototype: `autobyteus-server-ts/tests/unit/token-usage/projections/token-usage-runtime-model-contract-prototype.test.ts` (real fold, price list and `RunKeys`). Probes: `probes/`. M-1 on made-up copies of every old shape is part of the build (design spec, shape inventory).

## 7. Own Review

Each fact has one store that is read; each field has a writer and a reader; no field repeats another; nothing is kept for later. `unpriced_tokens` in C-1 repeats nothing: a row adds up calls with and without a price and keeps only that there were both, so the count cannot be made from its other fields. Fields considered and left out: the account of a subscription (autobyteus-498: an account's email appears only on its page), a stored spend total, the key's label or provider in C-1, a currency per row (all US dollars), a mark that a price step was assumed (Grok always reports its calls).
