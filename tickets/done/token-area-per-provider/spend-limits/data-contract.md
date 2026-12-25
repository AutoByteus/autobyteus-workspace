# Data Contract: Usage, Cost And Spend Limits (autobyteus-687)

- Package `token-area-per-provider`, solution revision SR-016
- Checked against `origin/personal` c13b29eb61 (2026-12-22, v1.5.20-beta.8), after the Key Vault rework (autobyteus-779), the runtime accounts (autobyteus-498) and autobyteus-888, which made Claude, Codex, Grok and Antigravity always use their own sign-in
- Status: complete and validated. The founder asked for it on 2026-12-21 before the UI design. One part changes stored data and needs his word before it ships: M-1 (DEC-006)
- This file is the canonical contract. `design-spec.md` links here.

## Words (added to `GLOSSARY.md`)

- **Runtime model:** one agent runtime and one model that served model calls, with how they were paid. The Token Meter shows one row for each.
- **Billing:** `per_token` (each token costs money: a key, or a pay-per-use account without one, such as Gemini through a Google Cloud project), `subscription` (a sign-in such as Claude Max or ChatGPT Plus, not billed per token), `local` (a local model, no bill), `unknown` (the runtime cannot tell).
- **Spend:** the estimated cost, from AutoByteus's price lists, of the model calls this node made with one key. It is not the provider's invoice.
- **Spend limit:** the most the owner wants this node to spend on one key in total, for example $490 of the $500 he paid in. It never starts again by itself: after paying in more he raises it, or resets what was spent and sets a new one. It is not a *usage limit*, which a provider or a plan sets.
- **Key** (existing word, autobyteus-779): one labelled key of a provider in the Key Vault.

## What Changed Against SR-003

| Was | Now | Why |
| --- | --- | --- |
| A limit belongs to a provider's single key | To one labelled key | Since autobyteus-779 a provider can hold several keys, for example "Company" and "Private" |
| Rows know that a key paid, not which | Rows name the key | "How much for this key" is what a limit needs and what the founder asked for |
| The page adds up live events per row (CR-8) | The page adds nothing; it shows the server's sums | One owner for every total. Removes the cause of F-004 (a call dropped or counted twice) |
| Whether a runtime's own next call can be stopped was unproven | Proven | All calls paid by a key ask `RunKeys` first |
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
| `cache_state` | Whether the runtime reports cache reads | Fold | "Cache hit" or "not reported" |
| `pricing_summary_json` | Currency, price status, what has no price, unit prices | Fold | Row price status, unit prices |

### C-2 `token_usage_run_records` (changed)

Keeps identity, first and latest observation, model calls, latest model and runtime, context reading, quality flags and the reconciliation state. Its token, cost, currency, price and cache-state columns move to C-1 (M-1).

### C-3 `token_usage_analytics_daily_facets` (two new columns, part of its identity)

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `billing`, `key_id` | As in C-1; empty for days before this change | The daily projection, in the same transaction | Statistics; **the spend of a key**: the sum of all its days, less what was spent before a reset (C-7) |

A key's spend is not stored a second time: these daily rows are its source.

### C-7 `key_spend_limits` (new): one row per key with a limit or a reset, on the node that spends

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `key_id` (primary key) | The key it limits | Settings | The limit check, Settings, Runtimes |
| `amount_usd` | The most to spend; above 0; empty when the key was reset and has no limit now | Settings | Same |
| `spent_before_reset_usd`, `reset_at` | The key's whole spend at the moment of its last reset, and that moment; both empty without a reset. An amount, not only a day, because daily rows cannot be cut within a day | Settings, with a reset | The spend sum; "since Dec 23" |

Created, changed and removed by the owner; removed together with its key. The key's name is not copied here: it is read from the Key Vault, so a renamed key shows its new name. A key from another node's vault can have a limit too, for what *this* node spends on it.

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
| `runtime_models[]` | The rows of C-1, added up over the summary's runs, in order of first use. Each: `runtime_model_key`, `runtime_kind`, `model_display_name` (empty: "before per-runtime recording"), `billing`, `key` (see below), calls, tokens, `cache_read_input_token_rate`, `cache_state`, costs, `currency`, `price_status`, `missing_price_reasons[]`, `unit_prices` |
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

### C-8 Spend and limits, for the screens

**The Spending tab** reads one answer:

| Field | Meaning |
| --- | --- |
| `counts_from` | The day of the update: spend is counted from then on (stored coverage start) |
| `unpriced_tokens` | Tokens on these keys without a price since `counts_from`, not counted |
| `keys[]` | A `KeySpend` for every labelled key of a cloud model provider, used or not, with its `provider` and `label`. The page groups and orders them |

Amounts are sent unrounded and only the page rounds, so a key's money reads the same everywhere.

**One key's spend (`KeySpend`)**

| Field | Meaning | Read By |
| --- | --- | --- |
| `key_id` | The key | Spending tab, Runtimes |
| `spent_usd` | All its spend since `counts_from`, or since its last reset | Same |
| `reset_at` | Empty without a reset | "since Dec 23" on the Spending tab |
| `limit` | `null`, or `{ amount_usd }` | Limit line |
| `state` | `no_limit`, `below`, `near` (from 80 %), `reached` | Colour and text |

Settings writes: save a key's limit (`key_id`, `amount_usd` or none, `reset_spent`). A reset and the new amount are saved in one step. There is no total over the keys, because they may count from different days; a total for a period is in Token Statistics. A reset changes no usage record. Refused: `AMOUNT_INVALID`, `KEY_NOT_FOUND`.

### C-9 Why a run has no usable key (existing `KeyProblem`, two new reasons)

`problem: SPEND_LIMIT_REACHED` with `limit: { amount_usd, spent_usd }`, beside the existing provider, label and vault. It travels the existing way: the failed turn, its card in every window, a refused start, and the DeepSeek Harness row in Settings, Agent Runtimes, whose `key` names the key or why it can't be used. Applications get the provider's name only, as today.

A turn that ends this way is also a **usage limit** (`error_kind: usage_limit`), so Model Routing offers or makes the switch as for any other limit.

**Near the limit:** a notice in each running conversation that uses the key: `{ provider, label, amount_usd, spent_usd }`. Sent by the one call that crosses 80 %, so nothing needs to remember it.

### C-10 Runtimes and `list_available_agent_runtimes`

| Added Field | On | Meaning |
| --- | --- | --- |
| `spend` | DeepSeek Harness, AutoByteus provider | `KeySpend` without the key's ID. The page also shows the label; the tool does not, because an agent cannot choose a key |
| `blocked` | Model, AutoByteus provider | A list, absent when nothing blocks, with one entry for each limit that blocks: `{ source: your_limit \| provider, by, until }`. `until` is empty when not known |

A model can run again when every entry is gone: at the latest `until`, or at an unknown time when any `until` is empty. The server works this out once, for routing and for the tool's text. `until` of a provider's entry is also filled from Anthropic's spend limit answer.

**A change shows at once.** The failed-turn card reads here whether the key in use is still at its limit. The server answers `spend` and `blocked` with source `your_limit` from the current limit, spend and key in use, never from the kept provider reading, and the page reads again after any change of a limit, of the key in use or of the keys. Only the provider's own limits may come from the kept reading.

"Not reported" and "unknown: reason" stay as they are.

**When a limit made Model Routing act**, the text names whose limit it was, so two existing messages carry it as data: the notice of an automatic switch and the problem of a run that could not go on get `limit: { source: your_limit | provider, provider, resets_at }`; `resets_at` only for a provider's limit.

### C-11 A provider's own refusal on AutoByteus's runtime

When the provider's answer says that balance, quota or a spend limit is used up, the failed turn gets `error_kind: usage_limit` and says who refused, in exactly one of two ways:

| Paid With | Field On The Failed Turn |
| --- | --- |
| A labelled key | `key_problem` with `problem: PROVIDER_LIMIT_REACHED` and the existing provider, label and vault |
| No labelled key (custom provider, Gemini through a Google Cloud project) | `limit_provider`: the provider's name |

The run also lets go of the key, as it does today when a provider rejects one. Without that, choosing another key and continuing would use the refused key again. Applications get the provider's name only.

**Which reset date a card shows:**

| The Turn Failed On | Date |
| --- | --- |
| The owner's limit (`SPEND_LIMIT_REACHED`) | None: it does not start again by itself |
| The provider's limit, on AutoByteus's own runtime or DeepSeek Harness | Read live from the C-10 entry with `source: provider`; none when there is no such entry |
| Another runtime's limit | Read live, as today |

While the date is being read, the card does not yet say what to do about it: advice for "no date" must not appear and then change.

| Provider Answer | Result |
| --- | --- |
| Kimi `exceeded_current_quota_error` | Usage limit |
| Anthropic 400 "specified API usage limits" (reset date in the text), "credit balance is too low" | Usage limit |
| Anthropic 429 monthly tier limit (no `retry-after`) | Usage limit |
| Kimi `rate_limit_reached_error`, any 429 with `retry-after`, 5xx, 529 | Ordinary provider error, as today |
| Anything unclear | Ordinary provider error |

### C-12 The outcome of a turn

`failed` follows `TURN_FAILED`. A later `TURN_COMPLETED` of the same turn does not change it.

## 3. Rules

- A run's usage is the sum of its rows; a key's spend is the sum of its days. Neither total is stored again.
- Rows, run record and daily rows of one call are written in one transaction.
- **What can spend on a key of this node:** AutoByteus's own runtime and DeepSeek Harness. The other runtimes use their own sign-in. Usage of a sign-in that bills per token (for example a Claude Console account) is shown as billed per token, but no limit covers it, because its calls do not pass through AutoByteus.
- **The limit is checked in one place:** where a call gets its key (`RunKeys.keyFor`), before a key the run already holds is given out. Calls outside a run (image, speech, video) and calls a relay node makes for others are checked where they get theirs.
- After a refusal, by the owner's limit or by the provider's, the run lets go of the key, and a continued run takes the key then in use. Another key therefore helps at once. At the owner's limit the call is refused before it leaves the node.
- Calls already running finish and are counted.
- **What a limit counts:** agents' model calls on this node. **What it does not count, and says so:** images, speech and video (they are not measured today), usage without a price, other nodes using the same key, and nodes that call through this one. At the limit they are refused all the same, except on other nodes.
- **How far it can be exceeded:** by the calls running at that moment, one per agent. On Grok 2.x, which reports usage only when a turn ends, by that turn.
- No key value, account data or provider text enters any record or message here.

## 4. Existing Data

**M-1, once, at the first start of the new version** (one SQL migration):

1. Create `token_usage_run_runtime_models` and `key_spend_limits`; add the columns of C-3.
2. Give every run with usage one row, "before per-runtime recording": its token, cost, cache and price values copied unchanged, billing `unknown`, no key.
3. Drop the moved columns from `token_usage_run_records`.

Copying and dropping are one step, so the copy is always first. A run's totals are the same before and after. A backup of the database is taken first. Usage from before has no key, so spend counts from the day of the update.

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

A key near its limit, and the same key after the limit:

```json
{ "key_id": "3f9c0a1b2c4d", "spent_usd": 163.2,
  "limit": { "amount_usd": 200 }, "state": "near" }
{ "problem": "SPEND_LIMIT_REACHED", "keyring": "provider.anthropic.api-key", "label": "Company", "vault": null,
  "limit": { "amount_usd": 200, "spent_usd": 201.4 } }
```

## 6. Validation

| Use Case | Walk | Result |
| --- | --- | --- |
| UC-001 | W1 a run on three runtimes; W2 read back; W6 one model on two keys | Rows in order of first use, each key its own row, rows add up to the run |
| UC-002 | W3 several runs added up | One row per runtime model |
| UC-001, old data | W4 an old run after M-1; W5 a run across the update | Totals unchanged |
| UC-007 | A page that keeps the highest `revision`: both orders, repeats, late copies | No state can count twice; the web test comes with the build |
| UC-010, UC-013, UC-014 | W7 spend per key | Other keys and subscriptions are left out; unpriced tokens are named. W7 was run with a monthly sum; the total is the same sum without a start day (to rerun in the build) |
| UC-011 | W8 crossing 80 % | One warning, nothing stored |
| UC-012 | W9 the limit stops a run that already holds its key; another key lets it go on. W9b shows that today a held key is given out without a question, so the check must come before it | As required |
| UC-012, a relayed node | The real Claude Agent SDK 0.3.x against a local fake provider: the first call answered, the second refused | It makes no further call, and shows the refusal's text |
| UC-003 | The real Claude and Codex sign-ins | "Claude Max", "chatgpt" / "plus" |
| UC-014, UC-015 | Anthropic's free check with a key over its limit | Answers with the limit and its end date |
| UC-012, DeepSeek Harness | Read: each call goes through the local relay with the run's pass, which asks `RunKeys` (`provider-relay-access.ts` `routeFor`, `provider-relay-proxy-routes.ts`) | Same gate. Its behaviour after a refusal is tested in the build |

Prototype: `autobyteus-server-ts/tests/unit/token-usage/projections/token-usage-runtime-model-contract-prototype.test.ts` (10 of 10; real fold, price list and `RunKeys`). Probes: `probes/`.

Still open, for the build: M-1 on made-up copies of every shape of old record.

## 7. Own Review

Added on 2026-12-22 after the review of the UI design: the figures of a period, a day and a table row are one set (C-6), an Org run has a server sum, and a switch notice says whose limit it was. All come from columns that C-1 and C-3 already have; no stored field was added. Dropped: a mark that a price step was assumed, because Grok always reports its calls.

Simplified again on 2026-12-23 after the founder's words that a limit is money he has paid in, not a monthly amount: `period`, `counts_from` of a limit and its reset date are gone. He then asked for a reset by hand after paying in more; it needs the two fields in C-7.

Simplified on 2026-12-23 with the Spending tab: Token Statistics no longer has a second total and its own list of keys, because its table can be grouped by key; the answer for the Spending tab has every key. The tokens without a price and the counting day are given once, not per key. No stored field changed.

Added on 2026-12-22 after the founder's words "I don't have any transparency how much I spend": spend was visible per key and per run, but nowhere in total.

Corrected on 2026-12-22 after the Product Designer read the shipped card: a block has a source and can be more than one; the failed turn says which provider refused; a card's date comes from the limit that stopped it. Found on the way: a run kept a key its provider had refused for lack of balance.

Corrected on 2026-12-21 after the Product Designer's questions: `api_key` became `per_token`, because Gemini through a Google Cloud project, a Claude Console sign-in and a relay node also cost per token without a key this node knows. Limits exist only for labelled keys of cloud model providers (not LM Studio, custom providers, web search).

Each fact has one store (run total, key spend, key name, limit); each field has a writer and a reader; no field repeats another; nothing is kept for later. Fields considered and left out: the account of a subscription (autobyteus-498: an account's email appears only on its page and on the failed-turn card), a stored spend total, a stored "warned" mark, the key's label or provider in C-1 and C-7, limits per agent, run or employee.
