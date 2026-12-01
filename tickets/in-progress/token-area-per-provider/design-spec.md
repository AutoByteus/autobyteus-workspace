# Design Spec — Token Area Per Runtime Model

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline: `requirements-doc.md` SR-001, approved by the Solution Designer within the founder's direction (2026-12-01, "Design the data contract first … each runtime has their own like a token money. Reflect the real fact."), user informed.
- Design status: `Contract Draft — waiting for the founder's answer on DEC-006 (new stored data)`. The rest of the design follows the contract after his answer (design step 3).
- Canonical investigation notes: `investigation-notes.md` (same folder)
- Authorities read (2026-12-01): `references/architecture-design.md`, `references/design-principles.md`, repository `DESIGN.md` (rules 1–13), `autobyteus-server-ts/docs/design/data_migration_guideline.md` (sections 1–4; 5–10 headings), `GLOSSARY.md` (no token-usage words yet).
- Project design-principle conflicts: none.

## Terminology (added to `GLOSSARY.md` in this change)

- **Runtime model** (token usage): one runtime and one model that served model calls, together with how they were billed: runtime kind, model provider, custom provider name when there is one, model, billing. Each has its own price list and its own bill. The Meter shows one row per runtime model.
- **Billing** (token usage): how a runtime model's usage is paid: `api_key` (billed per token), `subscription` (a login such as Claude Max or ChatGPT Plus; not billed per token), `local` (a local model; no API bill), `unknown` (the runtime cannot tell).
- **Before per-runtime recording**: usage a run recorded before this change, which has no runtime-model split.
- Removed word: the cost status `mixed` and the text "Mixed currencies/providers".

## Data Contract

- Contract location: this section; `autobyteus-server-ts/docs/modules/token_usage.md` is updated to it in the implementation.
- Shown to the founder: Solution Designer's message of 2026-12-01 (this round). Answer: pending.

### C-1 Stored: `token_usage_run_runtime_models` (new table; one row per run per runtime model)

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `run_id` | The run (same value as `token_usage_run_records.run_id`) | Run fold, with the run record in the same transaction | Summary builder (rows of one run, of a roll-up's runs) |
| `runtime_model_key` | Digest of runtime kind, model provider, provider name, model identifier (or model value), billing; unique per `run_id` | Run fold | Run fold (find the row to add to); summary builder (group across runs); web (row identity for live merge) |
| `runtime_kind`, `model_provider`, `provider_name`, `model_identifier`, `model_value` | Who served the calls | Run fold, from the observation | Summary builder → model display name (`resolveTokenUsageModelDisplayName` reads all five) |
| `billing` | `api_key` / `subscription` / `local` / `unknown` | Run fold, from the observation's `billing` (C-3) | Summary builder (billed vs not-billed totals); Meter row label |
| `first_observed_at` | First usage of this runtime model in the run | Run fold (set once) | Summary builder (row order: first use) |
| `model_call_count` | Model calls of this runtime model | Run fold (`reports_model_call`) | Meter row "42 calls" |
| token columns: `accounting_input_tokens`, `standard_input_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens`, `cache_creation_5m_input_tokens`, `cache_creation_1h_input_tokens`, `accounting_output_tokens`, `reasoning_output_tokens`, `billable_output_tokens`, `accounting_total_tokens` | This runtime model's tokens (same meanings as the run record's columns) | Run fold | Meter row and its breakdown; cards (totals across rows) |
| cost columns: `estimated_api_{input, standard_input, cache_read_input, cache_creation_input, cache_creation_5m_input, cache_creation_1h_input, output, reasoning_output, total}_cost` | This runtime model's cost per component, at its price list | Run fold | Meter row cost and its breakdown; billed / not-billed totals |
| `cache_state` | Whether this runtime reports cache reads | Run fold | Meter row "cache hit" vs "not reported" |
| `pricing_summary_json` | Currency, price status, missing price reasons, unit prices (existing `TokenUsagePricingSummary` shape) | Run fold | Meter row price status, "No price — model not in price list", unit prices |

Not included (no reader): latest-observed time per row, per-row context readings, per-call history.

### C-2 Stored: `token_usage_analytics_daily_facets.billing` (new column; part of the facet identity)

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `billing` | As in C-1; `unknown` for facets written before this change | Analytics projection writer | Statistics "by runtime and model" table (billed vs not billed) |

### C-3 Exchanged: the token-usage observation (`TOKEN_USAGE_UPDATED` payload, server-internal and the live per-call event)

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `billing` (new) | How this call was billed | Each runtime backend: Claude from the turn's `system/init` `apiKeySource` (`ANTHROPIC_API_KEY`, `apiKeyHelper`, `/login managed key` → `api_key`; `none` with first-party login → `subscription`); Codex from `account/read` `account.type` (`apiKey` → `api_key`, `chatgpt` → `subscription`; a relayed Codex → `api_key`); native AutoByteus → `api_key`, LM Studio/Ollama → `local`; Antigravity and Grok Build → `unknown` until they report it | Run fold (row key); web live Team partial aggregate (row key) |

### C-4 Exchanged: the run summary (GraphQL `TokenUsageRunSummary`, the live `run_summary_after_event`, the strict DTO schemas in `autobyteus-team-stream-contracts` and `autobyteus-agent-presentation-contracts`)

Kept: token totals, cache rates, model call count, revision, latest prompt and context fields, latest model/runtime, TPS inputs.

Removed (clean cut; their facts move into rows): `estimated_api_*_cost` (9 fields), `currency`, `api_cost_status`, `missing_price_dimensions`, `pricing_policy_key`, `selected_pricing_tier_id`, `unit_prices`, `has_cache_write_rate_assumption` (becomes a row flag).

Added:

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `runtime_models[]` | One entry per runtime model in order of first use, summed over the summary's runs; a first entry `before_per_runtime_recording` when the runs' records hold usage that no row holds | Summary builder | Meter "By runtime and model" table |
| `runtime_models[].runtime_model_key`, `runtime_kind`, `model_display_name`, `billing`, `model_call_count`, the token fields of C-1, `cache_read_input_token_rate`, `cache_state`, the cost fields of C-1, `currency`, `price_status` (`priced` / `partly_priced` / `no_price` / `local`), `missing_price_reasons[]`, `unit_prices`, `cache_write_rate_assumed` | As in C-1 | Summary builder | Meter row and row detail |
| `latest_runtime_model_key` | The runtime model of the latest model call | Summary builder | Meter "now" marker on that row |
| `billed_costs[]` (`currency`, `total_cost`) | Sum over rows with `billing = api_key` that have a cost | Summary builder | Cost card main figure |
| `unbilled_api_price_costs[]` (`currency`, `total_cost`) | Sum over `subscription` rows: their list price, not billed per token | Summary builder | Cost card second line |
| `unpriced_tokens` | Tokens of rows (or parts of rows) without a price | Summary builder | Cost card "N tokens have no price" |
| `included_run_count` | How many runs the totals cover (1 for a single run; host + delegated copies; team members and their delegated runs) | Summary builder | Panel line "Totals cover this agent and 3 delegated runs" |

### C-5 Exchanged: Token Statistics (GraphQL)

| Record | Change | Read By |
| --- | --- | --- |
| Run details row | Runs selected by usage in the period (first observed ≤ end of period and latest observed ≥ start); each row carries the run's `runtime_models[]` (lifetime, labelled "lifetime usage of runs active in this period") | Run details table |
| By runtime and model row | Built from the daily facets of the period (usage observed in the period), keyed by runtime model including `billing` | Per-runtime-model table |

### Identities, Relationships, Invariants

- A run has 0..n runtime-model rows; a row belongs to exactly one run (`run_id`); `(run_id, runtime_model_key)` is unique. The reference sits on the row.
- Invariant (QR-001): for usage recorded after this change, a run's rows sum to its run record's token and cost totals; the run record and its rows are written in one SQLite transaction.
- Lifecycle: a row is created by the first contributing observation of that runtime model in the run and only grows; nothing deletes rows (same as run records).
- The before-per-runtime-recording entry is not stored: the summary builder derives it as run record totals minus the sum of rows (it exists only for runs with usage before the change).
- The Claude Agent SDK end-of-turn top-up belongs to the session's selected model (the reconciler admits only the selected row) and is priced with that model's price list, the same policy as its calls (fixes audit P-03).

### Examples

Stored row (C-1), Codex on a ChatGPT login:

```json
{ "run_id": "computer_use_operator_1a2b", "runtime_model_key": "sha256:…", "runtime_kind": "codex_app_server",
  "model_provider": "OPENAI", "provider_name": null, "model_identifier": "gpt-6.1-terra", "model_value": "gpt-6.1-terra",
  "billing": "subscription", "first_observed_at": "2026-12-01T09:14:03Z", "model_call_count": 37,
  "accounting_input_tokens": 8100000, "cache_read_input_tokens": 7452000, "accounting_output_tokens": 51000,
  "estimated_api_total_cost": 1.28, "cache_state": "positive",
  "pricing_summary_json": { "currencies": { "status": "single", "value": "USD" }, "apiCostStatuses": { "status": "single", "value": "estimated" }, "missingPriceDimensions": [] } }
```

Summary (C-4) of the mock-up run:

```json
{ "gross_input_tokens": 22800000, "output_tokens": 145000, "included_run_count": 1,
  "latest_runtime_model_key": "sha256:codex…",
  "billed_costs": [{ "currency": "USD", "total_cost": 4.19 }],
  "unbilled_api_price_costs": [{ "currency": "USD", "total_cost": 1.28 }],
  "unpriced_tokens": 2309800,
  "runtime_models": [
    { "runtime_kind": "claude_agent_sdk", "model_display_name": "claude-sonnet-5-5", "billing": "api_key", "model_call_count": 42, "price_status": "priced", "estimated_api_total_cost": 4.19, "currency": "USD" },
    { "runtime_kind": "codex_app_server", "model_display_name": "gpt-6.1-terra", "billing": "subscription", "model_call_count": 37, "price_status": "priced", "estimated_api_total_cost": 1.28, "currency": "USD" },
    { "runtime_kind": "antigravity_cli", "model_display_name": "gemini-4-neon-medium", "billing": "unknown", "model_call_count": 9, "price_status": "no_price", "missing_price_reasons": ["model_not_found"], "estimated_api_total_cost": null, "currency": null } ] }
```

A run with usage only from before this change: `runtime_models` = one entry `before_per_runtime_recording` with the record's totals and cost; billed/not-billed split unknown (shown as "estimate recorded before per-runtime recording").

### Data Contract Validation

| Use Case / Scenario | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 / SCN-001 (live switch) | Each call folds into the run record and its runtime-model row | observation incl. `billing` | run record, row | Yes (prototype W1: three rows in order of first use; billed USD total over the API-key row; subscription row apart; 40,500 unpriced tokens; rows sum to the record) |
| UC-001 / SCN-002 (reopen) | Summary rebuilt from stored rows | rows, run record | — | Yes (W2: serialized rows rebuild the identical summary) |
| UC-002 / SCN-003 (Team, Org) | Roll-up sums rows of all included runs by key | rows of member runs | — | Yes (W3: two members on Claude + one on Codex → 2 rows, 130,000 Claude input, 3 runs) |
| UC-002 / SCN-004 (delegated copies) | Same as W3 over host + delegated runs | rows | — | Yes (same builder) |
| SCN-002 old run | Record without rows | record | — | Yes (W4: one before-row with the record's totals and cost) |
| Run active across the upgrade | Before-row = record − rows | record, rows | — | Yes (W5) |
| UC-003 / SCN-005 billing | Backend sets `billing` | Claude `system/init.apiKeySource`, Codex `account/read` | — | Yes for Claude and Codex (probes); Antigravity/Grok → `unknown` |
| UC-005 / SCN-007 Statistics | Run details by activity overlap; per-model table from facets | run records, rows, facets | — | Yes (no new period store needed) |
| Refusal: observation that adds nothing (reading-only, zero remainder) | Fold skips the row as it skips facets today (D-4) | — | — | Yes |

- Checks run against real dependencies (2026-12-01):
  - `probes/claude-billing-probe.mjs` with the real Claude Agent SDK 0.3.280, stopped before any model call: `apiKeySource: "none"`, `subscriptionType: "Claude Max"`, `apiProvider: "firstParty"` (`probes/claude-billing-probe.out`).
  - `probes/codex-billing-probe.py` with the real Codex 0.172.0 `account/read` (private CODEX_HOME, copied auth, deleted after): `account.type: "chatgpt"`, `planType: "plus"`.
  - Contract prototype `autobyteus-server-ts/tests/unit/token-usage/projections/token-usage-runtime-model-contract-prototype.test.ts` (real fold, real catalog, synthesized payloads): W1–W5 pass.
- Contract changes the validation caused:
  - A per-run per-day store was considered for Statistics periods and dropped: run details use activity overlap with lifetime figures (labelled), and usage observed in a period comes from the existing daily facets.
  - `billing` became part of the row key (the same model on an API key and on a subscription are two bills).
  - The Claude end-of-turn top-up is priced with its model's policy (it lands in that model's row; an unpriced top-up would otherwise mark a priced row "partly priced").

## Persisted Data / State Transition Decision

- Decision: `Directly Usable — No Migration` for every existing record; new data is added.
  - `token_usage_run_runtime_models`: new table (Prisma schema migration creates it empty). Old runs have no rows; their usage shows as "before per-runtime recording", which is true. No backfill (no source exists: per-call ledger is empty).
  - `token_usage_analytics_daily_facets.billing`: new nullable column; absence means `unknown`, a truthful meaning (Data Migration Guideline §3: optional field with a truthful absence).
  - `token_usage_run_records`: unchanged; its merged pricing summary stays readable and is used only for the before-per-runtime-recording entry.
- Checklist (guideline §2): 1 need: no data migration; 2 availability: unaffected (no startup gate added); 3 source shapes: current run records and facets, read-only counts recorded in investigation notes; 4 disposition: every existing row kept as is; 5 commit: the new rows are written in the run fold's existing transaction; 6 current-only boundary: current code reads the new table and the new column only; 7 cost: one extra upsert per contributing observation; 8 references: `run_id` within the token-usage store; 9 evidence: fold and summary tests; 10 reviewed by the architecture reviewer.
- Backup: the Task requires one before a change to stored token data; nothing existing is changed. A copy of the database is still taken by the delivery engineer before the first start of the new build on the founder's machine.

## (Remaining sections)

Spines, owners, file mapping, removal plan, sequence and classification are written after the founder answers DEC-006.
