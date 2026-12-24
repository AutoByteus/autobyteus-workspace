# Design Spec: Token Usage Per Runtime And Model (autobyteus-687)

## Solution And Approval Basis

- Current solution revision ID: `SR-023`
- Approved requirements baseline: `requirements-doc.md` SR-019, approved by the founder on 2026-12-23 ("if you think its consistant and the data model is clean now. im satisfied as well you can go on with your work"); his answer covers the screens and moving stored totals (DEC-006)
- Behavior-defining supplements: `data-contract.md` (SR-023, same approval); UI design, `tickets/done/token-area-687/` in `/Users/normy/autobyteus_org/autobyteus-web-design`, branch `personal`, commit `6d1adf32` (same approval)
- User approval of the design: `Not required` (technical design within the approved direction)
- Design status: `Ready`
- Canonical investigation notes: `investigation-notes.md`, section "Architecture Investigation (2026-12-23)"
- Authorities read (2026-12-23): the team's `shared/design-principles.md`; `DESIGN.md`; `autobyteus-server-ts/docs/design/data_migration_guideline.md`; `GLOSSARY.md`; `docs/design-cases.md`
- Conflicts between the project's and the general principles: `None`

Paths below are relative to `autobyteus-server-ts/src/` (server) and `autobyteus-web/` (web) unless they start with another package.

## Current-State Read

One model call becomes `TOKEN_USAGE_UPDATED` in the runtime's adapter. The run event pipeline enriches it (context, token basis, price) and persists it: `TokenUsageRunAccumulator.recordObservation` folds it into one `token_usage_run_records` row for the run and one `token_usage_analytics_daily_facets` row for the day, in one transaction. The saved event then goes to the agent's own stream and to its Team's or Org's stream.

The cause of the wrong figures is the shape: one total per run, whatever served it. `mergeTokenUsagePricingSummaries` turns two price statuses into `mixed`, and the page writes "Mixed currencies/providers" (`probes`: reproduction test A, B, C). Who was billed is not recorded at all. The web page keeps its own second set of sums: it adds each live event to a Team total (`stores/tokenUsageMeterStore.ts` `applyPersistedEventToPartialTeamAggregate`), with one seen-set shared by both streams, which drops the second stream's copy (F-004). Token Statistics has two owners of "usage in a period": Analytics (daily rows) and `statistics-provider.ts` (runs created in the period).

Constraints: SQL migrations run before app-data migrations, and released ones still use `token_usage_run_records` as it is; delegated runs on another node keep their usage there; Antigravity and Grok do not say how they are paid.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: stored records, a migration, seven runtime adapters, the shared stream contracts, GraphQL, and the Token tab and Token Statistics pages (about 150 files with tests)
- Architectural risk: `High`
- Risk rationale: a new stored source of truth for usage, a startup migration over every user's records, and a changed live event contract across server and web
- Escalation trigger: any need to change or delete stored figures; a runtime that cannot report billing as designed; a second place that sums usage

## Architecture Investigation Evidence

| Source / Probe | Reference | Observation | Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Fold | `token-usage/projections/token-usage-run-fold.ts`; `token-usage-run-record-state.ts` `applyTokenUsageContribution` | One place admits every contribution | Rows are written there, nowhere else | None |
| Transaction | `token-usage/services/token-usage-run-accumulator.ts` l.43-58 | Record and daily row share one transaction | Rows and run day join it | None |
| Claude names | Prototype test W10 (real tracker, result builder, fold) | A compacted Haiku run yields two model names | `claudeModelId` | None |
| Claude turn result | `projections/claude-sdk-model-usage-reconciler.ts` | A result that matches no model carries no tokens | No row without a model from new usage | None |
| Run keys | `secret-management/run-keys.ts`; `agent-run-termination.ts` l.187-199, `agent-run-resource-manager.ts` l.137 | The run's key is held until its last events are saved | `heldKeyIdOf` at the time of the call is right | None |
| Relays | `credential-proxy/provider-relays/provider-relay-access.ts` `routeFor`, `routeForNativeProvider` | The only owner of where calls go | `UsageBillingResolver` asks it | None |
| Claude, Codex sign-in | `probes/`; `runtime-management/codex/codex-account-sign-in.ts` | `apiKeySource`; `account.type` | Billing reported by the adapter | Antigravity, Grok: unknown |
| Upgrade order | `docs/design/data_migration_guideline.md` §4 "Deployment order"; `20260819_token_usage_run_records_v1`, `agent-org-flat-team-families-v1` | They run after the SQL step and use the table | Additive SQL, old columns stay | None |
| Tree | `agent-collaboration/delegation/child-rows-feed.ts`; `delegation-index.ts` l.193, l.358, l.371 | `chainOf` and `agentsOf` answer for any run, live or stopped. `runOfAgent` answers only for runs that a Task entry names | `chainOf` for the runs above; not `runOfAgent` for the run itself | None |
| Run of a live agent | `agent-collaboration/execution/services/active-collaboration-root-directory.ts` `placeOf`; `root-team-run.ts` l.234-238, l.456-492 | Every live root is registered, with or without a Task, until all its agents have stopped. `hasAgentExecution` leaves out a member that left; `ownsAgentRun` includes it | `RunUsageFeed` asks this directory | None |
| Org units | `agent-org-execution/container/org-container-directory.ts` l.230-248; `agent-org-containers.ts` l.158-163 | The container file keeps former units. `OrgContainerDirectory.unitRunsOf` gives current units; `AgentOrgRunManager.unitRunsOf` (`storedUnitRuns`) gives current and former ones | The second one for sums | None |
| Agents of a run | `delegation-index.ts` l.371-384, l.141-143; `team-membership-committer.ts` l.65, l.91 | `agentsOf` includes former members; what it keeps is dropped when the members change | Source of own agents | None |
| Coverage record | `server-runtime.ts` l.158, l.187 | Created at every start before the app-data migrations run | Date of M-1 on old versions | None |
| Key names | `autobyteus-ts/src/secrets/shared-vault-client.ts` l.54-57, l.94-106 | While a vault is not reachable and no key is held, every `list()` asks again and waits for its timeout | Names answer from the list held | None |
| Run status feed (web) | `services/runStatus/runStatusFeed.ts` l.141-150, l.174-178 | Reconnect and hidden page are already handled for one notice | The usage notice uses the same path | None |
| OpenAI cache writes | developers.openai.com, prompt caching guide (2026-12-23): `ordinary = input_tokens - cached_tokens - cache_write_tokens` | Cache writes are part of the input | Codex `cacheWriteInputTokens` maps to `cache_creation_input_tokens`; the token basis already subtracts it | Codex has reported 0 so far |
| Prices | Official pages, 2026-12-23 (see Guidance) | Public prices exist for every model of AC-007 (`gemini-3.8-flash` is in the catalog); not found for `gemini-3.7-flash` | Price-only list | Read again when coding |

## Intended Change

A run's usage is stored per runtime model, with how it was paid and by which key. Every total is a server sum of those rows. The page shows sums and reads them again when told.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-009; server `token-usage`, the runtime adapters' usage events, the key and relay reads they need, the run-status notice, GraphQL, stream contracts; web Token tab and Token Statistics; one migration
- Derived consumers of the changed records: run, member, standalone, Team and Org summaries (rebuilt from rows); Statistics (daily rows, run days); root-restore admission and Org attribution (`isAgentOrgTokenAttributionReady`, still from the record); the startup schema check (columns updated); live summaries on the agent, Team, Org and peer streams (one shape); `test-support/live-e2e` (updated). Phone apps do not read usage
- Deliberately left alone: turn outcomes, usage limits and the Model Router; compaction; TPS measurement; the daily rows' `provider_key` and `model_key`; peer nodes' usage (stays on their node, as today); media usage (FU-001)
- Follow-ups: FU-001 to FU-004

## Terminology

"Runtime model" and "Billing": `data-contract.md` § Words, added to `GLOSSARY.md`. "Row" here means one record of C-1.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | adapter → pipeline → accumulator → one record → summary → meter | Same path; the fold also writes the call's row; summary built from rows | DS-001, DS-002 |
| UC-002 | Changed | Team: page adds events; Org: none; standalone: refetch on the host's own calls only; a member's figures leave out what it delegated | Saved call → notice to the run and all above → page reads the server's sum: a Team or Org with each member's figures, one agent with what it delegated | DS-002, DS-003 |
| UC-003 | Changed | Not recorded | `UsageBillingResolver` in the pipeline | DS-001, DS-005 |
| UC-004 | Changed | `TokenPriceConfigProvider` → catalog | Same, plus price-only list, Antigravity base name, price step per call | DS-001 |
| UC-005 | Changed | Analytics provider and statistics provider answer differently | Daily rows for every figure; run days choose the runs | DS-004 |
| UC-006 | Refactored | R-1 to R-5 | Removal plan | - |
| UC-007 | Changed | Both streams → one seen-set → the second is dropped | Both streams → keep the higher `revision` | DS-002 |
| UC-008 | Changed | Nothing reads again | Stream snapshot and run-status catch-up → read again | DS-002, DS-003 |
| UC-009 | Changed (text) | Compaction mark, live only | Unchanged mark; label "Latest prompt" | DS-002 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `data-contract.md` | Stored records, messages, M-1 | REQ-001 to 007, 010, 030, 031 | Canonical contract | Approved |
| UI design: `tickets/done/token-area-687/` in `/Users/normy/autobyteus_org/autobyteus-web-design`, branch `personal`, commit `6d1adf32`: `ui-ux-spec.md`, `ui-copy.md`, `visual-references/` (91 pictures) | Normative UI, words, screenshots | REQ-002 to 005, 007, 010 to 013, 017 | Port as listed in the file mapping | Approved; final package checked by the Solution Designer on 2026-12-23 |
| `audit-report.md`, `probes/` | Evidence | - | Background | N/A |
| `spend-limits/` | Second ticket | - | Out of scope; must not be implemented here | N/A |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement`
- Current design issue found: `Yes`
- Structural triggers that fire:
  - One fact with several owners: Team totals on the page and on the server; "usage in a period" in two providers; two near-identical summary schemas in two contract packages. Response: one owner each (below), the others removed.
  - A file near its limit with several jobs: `tokenUsageMeterStore.ts` (497 lines). Response: its adding-up goes; what stays is one map and the reads.
  - A repeated branch per runtime: who paid. Response: one resolver, not a branch per consumer.
- Deliberate deviations from a principle: old columns stay in the table unread (clean-cut removal, Principle 16). Reason: released migrations still use them, so removing them now breaks an update; the guideline §6 allows such inert residue; FU-004 removes them.
- Root cause classification: `Shared Structure Looseness` (one total for unlike things) and `Duplicated Policy Or Coordination` (totals on the page)
- Refactor needed now: `Yes`
- Evidence: reproduction tests; autobyteus-880's probe for F-004
- Design response: rows per runtime model; one figures builder; totals only on the server
- Refactor rationale: adding rows beside today's sums would keep both and let them differ
- Intentional deferrals: FU-004

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: `data-contract.md` (records C-1 to C-3b, messages C-4 to C-6, examples, validation)
- Shown to the user: the review report of 2026-12-23; his answer is recorded in `requirements-doc.md`
- Identities: a row by `(run_id, runtime_model_key)`; a daily row by `(bucket_start, facet_key)`; a run day by `(run_id, day)`. `runtime_model_key` is one function used for rows and daily rows
- Invariants: a run's usage is the sum of its rows; one call's writes are one transaction; no kind of money is added to another

### Data Contract Validation

In `data-contract.md` § 6. Checks run: contract prototype 7 of 7 and reproduction 3 of 3 (2026-12-23, `env -i`, made-up data). Changes they caused: one name per Claude model (W10), run days, `billing_recorded_from`, the key's `state`.

## Persisted Data / State Transition Decision

- Stored subject: `token_usage_run_records` (one per run; the audit saw 2,885 on the founder's node, read-only), `token_usage_analytics_daily_facets`, `token_usage_analytics_coverage` (one record); SQLite
- Change: two new tables, three new columns, usage read from the new table
- Decision: `Migration Required`
- Rationale: rows cannot be read from an old record without either a second reader for old runs or a copy. A copy is one INSERT per run with usage; a permanent second reader would be a compatibility branch in every summary
- Privacy: no key value or account enters; only the key's ID

### Migration Plan

- Current schema: `token_usage_run_records` after `20260819_token_usage_run_records_v1`
- Trigger: `Startup`. Owner: `app-data-migrations/migrations/token-usage-earlier-usage-rows/` (`TokenUsageEarlierUsageRowsMigration`), id `20261223_token_usage_earlier_usage_rows` (or the day it is written; after `20261220_label_saved_keys`), appended at the end of the registry; `requiredOnStartup`, `STARTUP_ONLY`, `prerequisiteMigrationIds: ["20260819_token_usage_run_records_v1"]`, `holdsBackCapabilities: ["token_usage_history"]`
- Normal runtime: reads and writes only the new shape
- Historical shapes: frozen codecs of `app-data-migrations/frozen/server/token-usage/**`; the row key function is copied into the migration
- Completion marker: the app-data migration ledger. Idempotent by structure: only records with usage and no rows are selected
- Restart safety: one transaction; a stop leaves nothing half done
- Backup: the untouched old columns. No file copy is made: nothing is changed or deleted, so there is nothing a copy could restore
- Rollback: an older build works on the data as before and shows the old figures; usage made with the newer build is missing there. Release notes say so
- Concurrent access: one server process per database, before agents start

| Step | Source | Target | Owner | Validation | Failure |
| --- | --- | --- | --- | --- | --- |
| 1 | Schema | Tables of C-1, C-3a; columns of C-3 (`billing` default `unknown`, `key_id`), C-3b; indexes: unique `(run_id, runtime_model_key)`, unique `(run_id, day)`, `day`; `UPDATE` daily rows to `local` where the single stored price status is `local_no_api_bill`; `billing_recorded_from` = now where a coverage record exists (integer milliseconds, as Prisma stores `DateTime`; checked with a Prisma read) | `prisma/migrations/<date>_token_usage_runtime_models` | Startup schema check | Server does not start on a half schema (as today) |
| 2 | Record with usage, no rows | One earlier-usage row; run days from first to latest use; `billing_recorded_from` = `coverage_start` where it is still empty and a row was written; an `UPDATE` that touches nothing when there is no coverage record | The app-data migration | Sum of rows = record's figures, in the transaction | A database error: `FAILED`, retried at the next start, history held back, the app opens and new runs work. One unreadable part of one record: figures copied, that part `unknown`, warning, `SUCCEEDED_WITH_WARNINGS` |

**Checklist (guideline §2).** (1) Need: a required fact only old data can supply. (2) Availability: only `token_usage_history` waits, as with its predecessor. (3) Shapes: below. (4) Disposition: with usage → row; no usage → skipped; already has rows → skipped; unreadable JSON part → row with `unknown`. (5) Commit: one SQLite transaction. (6) Boundary: frozen codecs; end of registry; earlier migrations classified: `20260819_token_usage_run_records_v1` is a writer, but it is our prerequisite, so it can never finish after ours; the two provider/model-name backfills write the old ledger it reads; `agent-org-flat-team-families-v1` changes only root attribution: none; every other: none (they touch no token table). The registry test names each. (7) Cost: one read per record, one insert per run with usage and one per day used. (8) References: `run_id` only; a deleted run keeps its usage as today. (9) Evidence: fixtures below, an upgrade test through the real runner from the ledger, and one from a copy of a made-up database of the last release. (10) Lessons: the predecessor (`token-usage-run-records-v1`) and autobyteus-461; rejected: dropping columns, a new table for records, a file backup.

**Shape inventory** (each with a fixture):

| # | Shape Of The Old Record | Result |
| --- | --- | --- |
| 1 | One runtime, provider and model, priced | Named row, `unknown` billing, values equal, `unpriced_tokens` 0 |
| 2 | Several models, status `mixed` (108 on the founder's node) | Unnamed row, `partly_priced`, `unpriced_tokens` empty, cache `unknown` when some cache use was reported |
| 3 | Local model only | `local`, no cost, `unpriced_tokens` 0 |
| 4 | No price at all; part of the price missing | `no_price`, `unpriced_tokens` = input + output; `partly_priced`, `unpriced_tokens` empty |
| 5 | Custom provider with a stored name | Named with provider name |
| 6 | Only a context reading, no usage | No row, no day |
| 7 | Imported from the old ledger, few fields | Row with what exists |
| 8 | Used on several days | Every day from first to latest use |
| 9 | Claude record whose identity summary has a dated and an undated name | Unnamed by the rule "exactly one value"; names that differ only by date or `[1m]` count as one |
| 10 | Unreadable `pricing_summary_json` or `identity_summary_json` | Figures copied, unnamed or price reasons unknown, warning |
| 11 | Daily rows: local, priced, mixed | `local`; `unknown`; `unknown` |
| 12 | Usage, but no coverage record at the SQL step (a version before 2026-08-22); the same with a first M-1 that failed | `billing_recorded_from` = `coverage_start`, the first start of the new version; the same after the retry |
| 13 | No usage at all | `billing_recorded_from` stays empty |
| 14 | Usage, and no coverage record at the app-data step either (standalone application host) | Rows and days written, no date, no failure |

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | `Primary End-to-End` | UC-001, 003, 004 | - | A runtime's model call | Row, record, daily row and run day saved | `TokenUsageRunAccumulator` | The only place usage is written |
| DS-002 | `Return-Event` | UC-001, 007, 008, 009 | DS-001 at accumulator | Saved event with the run's summary | Token tab of that agent | `tokenUsageMeterStore` | Every call once, newest reading |
| DS-003 | `Return-Event` | UC-002, 008 | DS-001 at accumulator | Saved event | Team, Org or host total read again | `RunUsageFeed` (server), `useTokenUsageWorkspaceScope` (web) | One owner for sums |
| DS-004 | `Primary End-to-End` | UC-005 | - | Period and filters chosen | Chart, table, run list | `TokenUsageAnalyticsProvider`, `RunUsageStatisticsProvider` | One meaning of a period |
| DS-005 | `Bounded Local` | UC-003 | DS-001 at enrichment | Observation | Observation with `billing`, `key_id` | `UsageBillingResolver` | One rule for who paid |
| DS-006 | `Bounded Local` | UC-001 (old data) | - (startup) | Old record | Earlier-usage row | The migration | Old totals stay visible |

**Area:** the files of the Target Mapping.

## Primary Execution Spine(s)

- DS-001: `Runtime adapter -> AgentRun event pipeline -> TokenUsageEventEnrichmentTransformer (context, billing DS-005, token basis, price) -> TokenUsageRunPersistenceTransformer -> TokenUsageRunStore -> TokenUsageRunAccumulator -> foldTokenUsageObservation -> SqlTokenUsageRunRepository (record, row, day) + TokenUsageAnalyticsProjectionWriter (daily row)`
- DS-004: `TokenUsageAnalyticsView -> GraphQL tokenUsageAnalytics -> TokenUsageAnalyticsProvider -> SqlTokenUsageAnalyticsRepository -> buildUsageFigures -> page`; run list: `-> GraphQL tokenUsageTaskStatisticsInPeriod -> RunUsageStatisticsProvider -> run days -> records of those runs, and of every member of their Teams (by root Team) -> rows -> buildTokenUsageRunSummary -> TaskStatisticsTreeBuilder -> page`

## Return Or Event Spine(s)

- DS-002: `saved event (summary, revision) -> agent stream and Team / Org stream -> tokenUsageRunSummaryMapper -> tokenUsageMeterStore.keep(summary) (higher revision wins) -> panel`. After a (re)connect: `stream snapshot applied -> scope reads the open view's figures again`.
- DS-003: `AgentRunActivity (TOKEN_USAGE_UPDATED) -> RunUsageFeed (activeRoots.rootOwning, tree.chainOf, containerOf) -> RunStatusService.usageChanged -> /ws/run-status RUN_USAGE_CHANGED -> RunStatusFeed -> runStatusStore.usageRevision -> scope reads the total (one in flight, one more if told meanwhile)`.

## Bounded Local / Internal Spines

- DS-005 at `TokenUsageEventEnrichmentTransformer`: the node is relayed (`ProviderRelayAccess.isRelayed()`) **and** the route of this call is a relay (`kind: "relay"`)? → its credential kind, no key; else own runtime → local or `per_token` with the held key; else DeepSeek Harness → `per_token` with the held key; else what the adapter reported; else `unknown`. Both conditions are needed: DeepSeek Harness has a relay route on every node, and on a relayed node Ollama, LM Studio and custom providers still have a direct one.
- DS-003 at the scope: `idle -> reading -> (told again) -> reading once more -> idle`. Keeps QR-002.

## Spine Narratives

| Spine ID | Short Narrative | Main Nodes | Governing Owner | Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | A call is described, priced and folded. The fold finds or makes the call's row, adds to it, and updates the record's latest facts. All is saved together or not at all | adapter, pipeline, accumulator, repository | Accumulator | Billing, price, key |
| DS-002 | The event carries the agent's new summary. The page keeps it if its revision is higher | streams, store | Store | Names of keys and models |
| DS-003 | The node says "usage under this run changed" to whoever shows a run above the agent. The page asks for the sum | feed, status service, scope | Feed | Reconnect, hidden page |
| DS-004 | Every figure of a period is a sum of daily rows; the run list takes the runs with a day in the period | providers, repositories | Providers | Labels |

## Spine Actors / Main-Line Nodes

Runtime adapters; the event pipeline; `TokenUsageRunAccumulator`; `RunUsageFeed`; `RunStatusService`; the two Statistics providers; `tokenUsageMeterStore`; `useTokenUsageWorkspaceScope`.

## Ownership Map

```text
TokenUsageRunAccumulator (token-usage/services/token-usage-run-accumulator.ts; existing, modified)
- Decides: the order of calls per run; what is saved together
- Holds or writes: now record + daily row; after record, row, run day, daily row
- Creates / Starts: none
- Publishes to: none (returns the event with the run's summary)
- Used by: DS-001
- Does not own: who paid (UsageBillingResolver), price (TokenCostCalculator), sums over runs (run aggregate)

foldTokenUsageObservation (token-usage/projections/token-usage-run-fold.ts; existing, modified)
- Decides: whether an event is new, what it adds; after: which row it adds to
- Holds or writes: none (returns { kind, record, changedRow | null, contributes, authoritativePayload })
- Used by: DS-001
- Does not own: storage

usage figures builder (token-usage/projections/usage-figures.ts; planned; replaces token-usage-cost-summary-aggregate.ts)
- Decides: every sum of rows: tokens, cache rate, price status, the three kinds of money, unpriced tokens (the sum of its usages' counts; empty when one is empty)
- Used by: DS-002, DS-003, DS-004
- Does not own: latest prompt, revision, run counts (run aggregate); labels; which tokens have no price

unpricedTokensOf (token-usage/projections/unpriced-tokens.ts; planned, SR-023)
- Decides: how many of the tokens of a price status and its missing parts have no price; the only place of this rule (data contract, § 3)
- Used by: DS-001 (the fold, per call, before it adds to the row), DS-004 (the codec of a daily row)
- Does not own: sums

UsageBillingResolver (agent-execution/events/processors/token-usage/usage-billing-resolver.ts; planned)
- Decides: billing and key ID of a call
- Used by: DS-005
- Does not own: where calls go (ProviderRelayAccess); which key a run holds (RunKeys); how Claude or Codex is signed in (their adapters)

RunKeys (secret-management/run-keys.ts; existing, modified)
- Decides / holds: the key each run works with
- After: also answers heldKeyIdOf(runId, keyring)
- Does not own: labels (NodeKeyrings)

NodeKeyrings (secret-management/keyrings/node-keyrings.ts; existing, modified)
- After: also answers keyNames(): each known key's label, from the node's own keys and the connected vault, and whether the answer is complete. It waits for the vault only during the first attempt since the start, whether that succeeds or fails; after it, it answers from the list held (`complete: false` when none is) and tries again behind, so no model call and no page waits for a vault that cannot be reached
- Does not own: which run used a key

RunUsageFeed (agent-collaboration/delegation/run-usage-feed.ts; planned)
- Decides: which runs are told that usage under them changed: the live root that owns the agent (a member that left the Team but still works included), each run above it, and the Org of any of them, each once. An agent no live root owns: its own run
- Publishes to: RunStatusService.usageChanged
- Used by: DS-003
- Does not own: figures; the connection

RunStatusService (agent-collaboration/execution/run-status-service.ts; existing, modified)
- After: tells a held run's subscribers `usageChanged`, as it does `treeChanged`

TokenUsageAnalyticsProvider (token-usage/providers/token-usage-analytics-provider.ts; existing, modified)
- Decides: period figures, buckets, rows, counts_from, filter options
RunUsageStatisticsProvider (token-usage/providers/statistics-provider.ts; existing, modified: only the run list stays)
- Decides: which runs had usage in a period; that a Team is listed whole

tokenUsageMeterStore (stores/tokenUsageMeterStore.ts; existing, modified)
- Now: summaries, and its own Team sums
- After: holds, per agent run, its own live summary (highest revision); per agent, Team and Org, the last sum read from the server; reads them
- Does not own: adding up

useTokenUsageWorkspaceScope (composables/useTokenUsageWorkspaceScope.ts; existing, modified)
- Decides: which figures the open view shows, and when they are read again. Figures come from the sum read; an agent's own live summary gives its latest prompt and context, and also its figures while it has no delegated runs and the live revision is higher
```

GraphQL resolvers and the stream mappers are thin.

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner Behind It | Why | Must Not Secretly Own |
| --- | --- | --- | --- |
| `TokenUsageRunStore` | Accumulator, repository, run aggregate | One door for other subsystems (existing) | Sums |
| GraphQL types | Providers | Transport | Price status, billing rules |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk If On The Main Line |
| --- | --- | --- | --- | --- | --- |
| Billing | DS-001 | Enrichment | `UsageBillingResolver` | One rule for seven runtimes | A branch per consumer |
| Price | DS-001 | Enrichment, accumulator | `TokenPriceConfigProvider`, `TokenCostCalculator` | Exists | - |
| Antigravity's effort suffix | DS-001 | Price lookup | `antigravityBaseModelId` in `runtime-management/antigravity-model-id.ts` | A naming habit of one runtime | Spreads into the price code |
| Claude's model name | DS-001 | Claude adapter | `claudeModelId` in `agent-execution/domain/claude-sdk-usage.ts` | Same | Two rows for one model |
| Names of models and keys | DS-002, 004 | Summary readers | `TokenUsageDisplayNames` (existing display projection, plus `NodeKeyrings.keyNames`) | Names change; rows keep IDs | Stored labels that go stale |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places Searched | Existing Holder(s) | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Tell views that something under a run changed | `chainOf`, `CHANGED`, `rowsChanged` | server collaboration, stream contracts | `ChildRowsFeed`, `RUN_TREE_CHANGED` | Extend the channel; new small feed | `ChildRowsFeed` publishes tree snapshots; usage has another source and no view stream |
| The run of a live agent | `placeOf`, `runOfAgent`, `ownsAgentRun` | server | `ActiveCollaborationRootDirectory` | Extend with `rootOwning` | `placeOf` leaves out a member that left; the tree knows only runs with a Task |
| Agent events on the node | `subscribeToEvents`, `activity` | server | `AgentRunActivity` | Extend: listener also gets the event type | - |
| Read again after reconnect or a hidden page | `heldTreeChanges`, `lost` | web services | `RunStatusFeed` | Extend to both notices | - |
| Which way a runtime is paid | `apiKeySource`, `account/read`, `relayCredentialKind`, `billing` | server | Sign-in readers, relay access | Create `UsageBillingResolver`, which asks them | They answer "signed in?", not "who pays this call" |
| Local provider | `ollama`, `lmstudio`, `local_no_api_bill` | server, autobyteus-ts | `token-price-config-provider.ts` l.10-11 | Extend: export `isLocalModel`, used by price and billing | - |
| Key label | `label`, `keyrings` | secret-management | `NodeKeyrings.view` | Extend | - |
| Own agents of a Team or Org run; what one agent delegated | `agentRunIds`, `agentsOf`, `unitRunsOf`, `delegatorAgentRunId` | run-history, delegation, Org container and services | `DelegatedRunAgentsReader`, `DelegationIndex`, `AgentOrgRunManager.unitRunsOf` | Extend the first two with `ownAgentRunIds`, `agentRunIdsDelegatedBy`; reuse the third | - |
| Codex account type | `account/read` | runtime-management/codex | `codex-account-sign-in.ts` | Extend its answer | - |
| Date-suffixed model names | `\d{8}`, `[1m]` | server, autobyteus-ts | None outside migrations | Create | No holder |
| Prices without offering a model | `pricing`, `supported-model` | autobyteus-ts/llm | `supported-model-definitions.ts` offers every entry | Create `price-only-models.ts` | An entry there would make the model selectable |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| One runtime and model with its billing and key | Runtime model | Yes | Yes | "model row", "provider row" | Glossary |
| How it is paid | Billing | Yes | Yes | On screen "API cost" (DEC-028) | Contract value `per_token` in code only |
| Usage from before | Earlier usage | Yes | Yes | "before row" in old notes | Use "earlier usage" in code |
| Notice | `RUN_USAGE_CHANGED` | Yes | Yes | - | Beside `RUN_TREE_CHANGED` |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Team total | Page store; server aggregate | One owner: server | The page's copy caused F-004 | Page sums removed |
| 1 | Usage in a period | Analytics provider; statistics provider | One owner: Analytics | Two answers for one question | `totalCostInPeriod`, `usageStatisticsInPeriod` removed |
| 1 | Sums and price status | `token-usage-cost-summary-aggregate.ts`; `token-usage-analytics-aggregation-policy.ts` (cost quality); `buildTokenUsageModelDisplayEntries`; web `mergeStatus` | One owner: `usage-figures.ts` | Same rule four times | Others removed |
| 1 | Local model | Price provider; billing | One owner: `isLocalModel` | Same fact | Shared function |
| 1 | Summary schema | Two contract packages | One owner: `autobyteus-agent-presentation-contracts` | Near-identical | Team contract imports it |
| 2 | Row identity | Fold; daily projection | One owner: `runtimeModelKey()` | Statistics groups by it | `identity_key` of new daily rows is this key; reads group by the key computed from the columns, so days before the update group too |
| 2 | "Usage changed" and "tree changed" | `RunUsageFeed`; `ChildRowsFeed` | Separate owners | Sources differ (agent events; Task records); a change to tree rows touches only the second | - |
| 2 | Model calls | Record column; rows | One owner: rows | Two counts could differ | Column no longer used |
| 2 | Which run a member's summary is from | Agent stream; Team stream | One store map by agent run | Highest revision decides | Team member map removed |
| 2 | An agent with what it delegated | Standalone, Team member and Org member queries, each with its own rule | One owner: `AgentTokenUsageSummaryService` | Only the standalone one counted delegated runs | One query for any agent; the other three go |
| 3 | - | - | Nothing new | - | Settled |

## Ownership Boundaries

`TokenUsageRunStore` stays the only way in for other subsystems. Repositories are used by the accumulator and the two providers. The page gets figures only from summaries and Statistics answers. `RunKeys` gives out a key's ID, never the key, to billing.

## Boundary Encapsulation Map

| Authoritative Boundary | Encapsulates | Upstream Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `TokenUsageRunStore` | Accumulator, repository, aggregate | Pipeline, GraphQL, Team, Org and run services | Reading the tables elsewhere | Add a query here |
| `usage-figures.ts` | Adding rows | Aggregate, Analytics provider | Summing costs in GraphQL or web | Add a figure here |
| `ProviderRelayAccess` | Relay settings | `UsageBillingResolver` | Reading relay settings | Extend route |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `events/default-agent-run-event-pipeline.ts` | `UsageBillingResolver`, `getSecretVaultRuntime`, `getProcessProviderRelayAccess` | wiring | Allowed |
| `usage-billing-resolver.ts` | types of `RunKeys`, `ProviderRelayAccess`, `SecretManagementService.keyringOf`; `token-usage/pricing` `isLocalModel` | DS-005 | Allowed; received by constructor |
| `token-usage/**` | `secret-management/keyrings` (key names) | names, received by constructor of the display names reader | Allowed |
| `token-usage/**` | `secret-management/run-keys`, `credential-proxy/**` | - | Forbidden |
| `token-usage/pricing/token-price-config-provider.ts` | `runtime-management/antigravity-model-id.ts` | price lookup | Allowed |
| `agent-collaboration/delegation/run-usage-feed.ts` | types of `DelegationIndex`, `AgentRunActivity`, `ActiveCollaborationRootDirectory` | DS-003 | Allowed; the import check of ARCH-REV-001 found no new cycle |
| `agent-collaboration/**` | `token-usage/**` for figures | - | Forbidden (the notice has none; the existing restore admission stays) |
| `app-data-migrations/migrations/token-usage-earlier-usage-rows/**` | `token-usage/**` | - | Forbidden (sealed area; frozen copies) |
| web components `components/usage/**` | stores | - | Forbidden: they get figures as props |
| web, any | adding up usage of several runs | - | Forbidden |

| Contract | Owner: Path | Files That Import It | Spine |
| --- | --- | --- | --- |
| Run summary, usage event | `autobyteus-agent-presentation-contracts/src/token-usage-presentation-dto.ts` | Team contract, server projectors, web mapper | DS-002 |
| `RUN_USAGE_CHANGED` | `autobyteus-collaboration-stream-contracts/src/run-status-dtos.ts` | `RunStatusService`, web feed and store | DS-003 |

Collaborators come by constructor from `default-agent-run-event-pipeline.ts` (billing) and `compositions/collaboration-composition.ts` (feed, next to `ChildRowsFeed`). Process-wide bindings used: `getSecretVaultRuntime()` and `getProcessProviderRelayAccess()`, both existing, both read when a call is recorded (after start); the resolver receives them as functions, as `LifecycleStatusEventTransformer` does. New ones: `None`.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `UsageBillingResolver.resolve({ runId, runtimeKind, modelProvider, reported })` → `{ billing, keyId }` | A call | Who paid | Run ID | Never throws; a failed read gives `unknown` and logs once per run |
| `RunKeys.heldKeyIdOf(runId, keyring)` → `Promise<string \| null>` | A run's key | ID of the held key; waits for a running lookup; `null` when none or failed | Run ID, keyring | Changes nothing |
| `NodeKeyrings.keyNames()` → `{ labels: Map<keyId, label>, complete }` | Keys of the node | `complete` is false when a connected vault is not `READY` | Key ID | No value, no request beyond today's list. Asked only when a row has a key. Uses `SharedVaultClient.heldList()`: the list held, renewed behind when due; waits only for the first attempt since the start, successful or not |
| `ActiveCollaborationRootDirectory.rootOwning(agentRunId)` → root or `null` | A live agent | The root whose `ownsAgentRun` says yes, the agent's own run first | Agent run ID | Shares its search with `placeOf` |
| `runtimeModelKey(identity)` | Runtime model | The digest | Seven fields | One function |
| `buildUsageFigures(sources)` | Rows or daily rows | Figures of C-5 | - | Pure |
| `unpricedTokensOf(pricingSummary, tokenTotals)` → `bigint \| null` | One call, or the calls of one daily row | Tokens without a price | - | Pure. `null` for a summary with several price statuses, which neither caller has. `RuntimeModelUsage.unpricedTokens` holds the result: a row reads its column, a daily row calls this |
| `DelegatedRunAgentsReader.ownAgentRunIds(root)` | Team or Org run | A Team: `agentsOf(team)`, former members included. An Org: the same for each unit run, current and former | Root identity | The unit runs come from `AgentOrgRunManager.unitRunsOf`, given by the composition root as a function; the reader's `unitRunsOf` (current units) stays for the Team tab. `AgentTokenUsageSummaryService` adds the agents whose records name the Team, or a Team unit, as root Team, so a file that cannot be read hides no usage |
| `DelegationIndex.subtreeOfAgent(agentRunId)`; `DelegatedRunAgentsReader.agentRunIdsDelegatedBy(agentRunId)` | An agent | The runs whose newest Task entry names it as `delegatorAgentRunId`, and all below them; their agents | Agent run ID (unique on the node) | Open and closed; peer runs left out, as in `subtreeOf` |
| GraphQL `getAgentRunTokenUsageSummary(runId)` | An agent | It and what it delegated | Agent run ID | Exists; now serves every agent. `getStandaloneRunTokenUsageSummary`, `getTeamMemberTokenUsageSummary`, `getAgentOrgMemberTokenUsageSummary` go |
| GraphQL `getTeamRunTokenUsage(teamRunId)`, `getAgentOrgRunTokenUsage(orgRunId)` | Team or Org run | `{ total, agents[] }`: one summary per own agent (former ones included) that used tokens or delegated a run that did; `total` over exactly these and what they delegated | Run ID | The first replaces `getTeamRunTokenUsageSummary`; the second is new |
| GraphQL `tokenUsageTaskStatisticsInPeriod(startDate, endDate)` → `{ rows, countsFrom }` | Runs with usage in whole UTC days | Run list | Dates | Name kept; the other two statistics queries go |
| `tokenUsageMeterStore.keep(summary)`, `read(ref)` | Figures | Highest revision of a live summary; reads a sum | Agent run ID; `{ kind, runId }` | One read in flight per ref |

No wrapper that only forwards is added.

## Interface Boundary Check

All of the above: singular responsibility `Yes`; explicit identity `Yes`; ambiguous selector risk `Low`. `read` takes the same `{ kind, runId }` as run status.

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `token-usage` | Rows, sums, prices, Statistics | DS-001, 002, 004 | Extend |
| `agent-execution` (events, adapters) | Describing a call, who paid | DS-001, 005 | Extend |
| `secret-management` | Held key, key names | DS-005 | Extend |
| `agent-collaboration` | The notice | DS-003 | Extend |
| `app-data-migrations`, `prisma` | Old data | DS-006 | Extend |
| `autobyteus-ts/llm` | Prices | DS-001 | Extend |
| web `components/usage` | Showing figures | DS-002 to 004 | Create (from the design) |

## Draft And Final File Responsibility Mapping

One pass was enough; the result is the Target Mapping below. Files that share a structure: every place that shows figures uses `types/usageFigures.ts` and `components/usage/**`.

## Reusable Owned Structures Check

| Repeated Structure | Shared File | Subsystem | Why | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Figures of rows | `token-usage/domain/usage-figures.ts` (types), `projections/usage-figures.ts` | token-usage | Run, period, bucket, row | Yes | Yes | A place for labels or runs |
| GraphQL figures type | `api/graphql/types/usage-figures.ts` | API | Summary and Statistics | Yes | Yes | A resolver |
| Web figures type | `types/usageFigures.ts` | web | Same | Yes | Yes | A store |

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Redundant Removed? | Risk | Action |
| --- | --- | --- | --- | --- |
| Row (C-1) | Yes | Yes: no total tokens, no billable tokens, no cache-miss (derived or unread) | Low | - |
| Run summary | Yes | Yes: no costs beside rows | Low | - |
| Usage event for pages | Yes | Yes | Low | - |

## Applied Patterns

Observer (existing `AgentRunActivity`) for DS-003. No other.

## Target Subsystem / Folder / File Mapping

Tests follow each file (DESIGN.md rule 11) and are not listed one by one.

| Path | Change | Responsibility | Replaced By / Notes |
| --- | --- | --- | --- |
| **Prices (`autobyteus-ts/src/llm`)** | | | |
| `price-only-models.ts` | Add | Models priced but not offered: provider, name, price or `no_public_price`, source page, date | Not selectable anywhere |
| `llm-model-pricing.ts`, `model-pricing-types.ts` | Modify | Look in the catalog, then the price-only list; reason `no_public_price` | |
| `llm-factory.ts` | Modify only if the lookup needs it | - | |
| **Server: domain** | | | |
| `token-usage/domain/runtime-model.ts` | Add | `Billing`, runtime-model identity, `runtimeModelKey()`, the row type | |
| `token-usage/domain/usage-figures.ts` | Add | Figures, price status, missing reasons | |
| `token-usage/domain/token-usage-run-record.ts` | Modify | Record without usage fields | |
| `token-usage/domain/token-usage-accounting-summary.ts` | Modify | Token and cost field lists without unread fields | |
| `token-usage/domain/token-usage-analytics.ts`, `statistics-models.ts` | Modify | Rows, buckets and run list on figures; no comparison, no cost quality, no per-model statistics | |
| `token-usage/domain/{agent-org-token-attribution,token-usage-component-basis,token-usage-distinct-value-summary,token-usage-snapshot-checkpoint,token-usage-unit-price-summary}.ts` | Keep | | |
| **Server: projections, pricing, services** | | | |
| `projections/unpriced-tokens.ts` | Add (SR-023) | `unpricedTokensOf` | The filter on `no_price` in `usage-figures.ts` goes |
| `projections/token-usage-run-fold.ts` | Modify | Also returns the changed row and `contributes` (R-4) | |
| `projections/token-usage-run-record-state.ts` | Modify | Latest facts on the record; adding to a row | |
| `projections/usage-figures.ts` | Add | `buildUsageFigures` | |
| `projections/token-usage-cost-summary-aggregate.ts` | Remove | | `usage-figures.ts` |
| `projections/token-usage-run-aggregate.ts` | Modify | Summary of runs: figures, revision, latest context, count of delegated runs | |
| `projections/token-usage-model-display-projection.ts` | Modify | Names only; `buildTokenUsageModelDisplayEntries` goes (R-5) | |
| `projections/token-usage-analytics-contribution.ts` | Modify | `billing`, `key_id`; `identity_key` = `runtimeModelKey()` | |
| `projections/token-usage-pricing-summary.ts`, `token-usage-unit-price-summary.ts` | Modify | No mixed-currency branch | |
| `projections/{claude-sdk-model-usage-reconciler,token-usage-snapshot-delta-normalizer,token-usage-component-basis-resolver,cumulative-snapshot-reconciliation-metadata}.ts` | Keep | | |
| `pricing/token-cost-calculator.ts` | Modify | Price step from total ÷ `model_calls_in_total` | |
| `pricing/token-price-config-provider.ts` | Modify | `isLocalModel` exported; Antigravity base name | |
| `pricing/{token-pricing-policy,token-pricing-schedule-selector}.ts` | Keep | | |
| `services/token-usage-run-accumulator.ts` | Modify | Loads rows, saves record, row, day, daily row | |
| `services/token-usage-analytics-aggregation-policy.ts` | Modify | Buckets and coverage; cost quality, partition and reconciliation of mixed costs go | `usage-figures.ts` |
| `services/token-usage-analytics-range-policy.ts` | Modify | No comparison period | |
| `services/token-usage-analytics-projection-writer.ts` | Modify | New fields | |
| `services/standalone-run-token-usage-summary-service.ts` → `agent-token-usage-summary-service.ts` | Rename, modify | `AgentTokenUsageSummaryService`: any agent with what it delegated; the own agents and the total of a Team or Org | |
| `providers/token-usage-analytics-provider.ts` | Modify | Figures, rows, `counts_from`, filter options | |
| `providers/statistics-provider.ts` | Modify | Run list by run days; a Team whole | |
| `providers/{task-statistics-tree-builder,token-usage-run-store}.ts` | Modify | Summaries from rows; Org sum | |
| `providers/token-usage-display-names.ts` | Add | Model, provider and key names for summaries and Statistics | |
| `providers/{token-usage-display-field-capturer,token-usage-capability}.ts` | Keep | | |
| `repositories/sql/token-usage-run-repository.ts`, `token-usage-run-record-codec.ts`, `token-usage-run-summary-codec.ts`, `token-usage-compact-state-codec.ts` | Modify | Record without usage; `pricing_summary_json` written as `{}` | |
| `repositories/sql/token-usage-runtime-model-codec.ts` | Add | Row to and from SQL | |
| `repositories/sql/token-usage-analytics-repository.ts`, `token-usage-analytics-record-codec.ts` | Modify | Two columns; no comparison read | |
| **Server: describing a call** | | | |
| `agent-execution/domain/agent-run-token-usage.ts` | Modify | `billing`, `key_id`, `model_calls_in_total`; summary payload of C-5 | |
| `agent-execution/domain/claude-sdk-usage.ts` | Modify | `claudeModelId()`; the identity check uses it | |
| `agent-execution/events/processors/token-usage/usage-billing-resolver.ts` | Add | Who paid | |
| `agent-execution/events/processors/token-usage/token-usage-event-enrichment-transformer.ts` | Modify | Billing before the Claude-result shortcut | |
| `agent-execution/events/processors/token-usage/{token-usage-context-enricher,token-usage-run-persistence-transformer}.ts` | Modify where fields change | | |
| `agent-execution/events/default-agent-run-event-pipeline.ts` | Modify | Wiring | |
| `agent-execution/backends/claude/session/{claude-session,claude-call-usage-tracker,claude-session-token-usage}.ts` | Modify | `apiKeySource` of the start message → `billing`; one model name | |
| `agent-execution/backends/claude/session/claude-text-segment-projector.ts` | Modify | R-1: dead partial-stream path goes | |
| `agent-execution/backends/codex/backend/codex-agent-run-backend.ts`, `codex/thread/{codex-thread,codex-thread-token-usage}.ts`, `codex/events/codex-thread-lifecycle-event-converter.ts` | Modify | Billing read once per thread; cache writes | |
| `runtime-management/codex/codex-account-sign-in.ts` | Modify | Also answers the account type | |
| `agent-execution/backends/grok/grok-build-usage.ts` | Modify | `model_calls_in_total` | |
| `runtime-management/antigravity-model-id.ts` | Add | `antigravityBaseModelId()` | |
| `agent-execution/backends/{antigravity/stream/agy-stream-event-converter,deepseek-harness/deepseek-harness-call-usage,autobyteus/events/autobyteus-stream-event-converter,acp/events/acp-session-update-converter}.ts` | Keep | Billing comes from the resolver | |
| `secret-management/run-keys.ts`, `keyrings/node-keyrings.ts` | Modify | `heldKeyIdOf`; `keyNames` | |
| `autobyteus-ts/src/secrets/shared-vault-client.ts` | Modify | `heldList()` | |
| **Server: notices, streams, API** | | | |
| `agent-collaboration/execution/agent-run-activity.ts` | Modify | Listener also gets the event type | |
| `agent-collaboration/delegation/run-usage-feed.ts` | Add | DS-003 | |
| `agent-collaboration/execution/services/active-collaboration-root-directory.ts` | Modify | `rootOwning` | |
| `agent-collaboration/execution/run-status-service.ts` | Modify | `usageChanged` | |
| `compositions/collaboration-composition.ts` | Modify | Wiring | |
| `agent-collaboration/execution/events/{agent-presentation-event,agent-presentation-message-projector,collaboration-agent-presentation-adapter}.ts`, `agent-team-execution/domain/team-agent-event.ts`, `agent-team-execution/services/{team-agent-event-adapter,team-run-agent-access}.ts`, `services/agent-streaming/{team-agent-event-websocket-projector,agent-run-event-message-mapper}.ts` | Modify | One details type and mapper (R-2); per-call token and cost fields go | |
| `agent-collaboration/delegation/delegation-index.ts` | Modify | `subtreeOfAgent` | |
| `run-history/services/{agent-org-member-run-view-projection-service,org-unit-member-views}.ts` | Modify | Their usage reads go | `AgentTokenUsageSummaryService` |
| `run-history/services/delegated-run-agents-reader.ts`, `agent-org-execution/services/agent-org-run-service.ts`, `agent-team-execution/services/team-run-service.ts` | Modify | Agents and sums of Team and Org | |
| `agent-collaboration/execution/services/root-restore-admission.ts`, `startup/app-data-capability-readiness.ts` | Keep | | |
| `startup/token-usage-current-schema-readiness.ts` | Modify | Columns in use, new tables and unique indexes | |
| `api/graphql/types/usage-figures.ts` | Add | | |
| `api/graphql/types/token-usage-cost-summary.ts` | Remove | | `usage-figures.ts` |
| `api/graphql/types/{token-usage-stats,token-usage-analytics,agent-org-run}.ts`, `api/graphql/schema.ts` | Modify | C-5, C-6; old statistics queries go | |
| **Stored data** | | | |
| `prisma/schema.prisma`, `prisma/migrations/<date>_token_usage_runtime_models/` | Modify, Add | Step 1 | |
| `app-data-migrations/migrations/token-usage-earlier-usage-rows/` | Add | Step 2 | |
| `app-data-migrations/app-data-migration-registry.ts` | Modify | Appended | |
| **Contracts** | | | |
| `autobyteus-agent-presentation-contracts/src/token-usage-presentation-dto.ts` | Modify | The one summary and event schema | |
| `autobyteus-team-stream-contracts/src/token-usage-run-summary-dto.ts` | Remove | | The one above, plus the Team's root ID |
| `autobyteus-team-stream-contracts/src/team-agent-message-dtos.ts`, `autobyteus-collaboration-stream-contracts/src/run-status-dtos.ts` | Modify | | |
| **Web: figures (from the design branch)** | | | |
| `types/usageFigures.ts`, `components/usage/{FactLine,RunRuntimeModels,RuntimeModelUsageList,RuntimeModelUsageParts,UsageMoneyFigures}.vue`, `components/usage/usageFormatting.ts`, `components/workspace/usage/RunUsageFigures.vue`, `localization/messages/{en,zh-CN}/tokenArea.ts` | Add | As designed | Not to port: `prototype/**`, `plugins/00.prototype-state.client.ts`, `Partial<UsageFigures>`, the name-based member filter, the unread fields `latestRuntimeModelKey` and `ownRunCount` |
| `components/workspace/usage/{TokenUsageMeterPanel,TeamTokenUsageSummary,TokenUsageThroughputCard}.vue`, `components/settings/TokenUsageStatistics.vue`, `components/settings/token-usage/{TokenUsageRunDetailsView,TokenUsageTaskStatisticsTable}.vue`, `components/settings/token-usage/analytics/{TokenUsageAnalyticsControls,TokenUsageAnalyticsSummaryCards,TokenUsageAnalyticsView,TokenUsageBreakdown,TokenUsageTrendChart}.vue` | Modify | As designed | |
| `components/settings/token-usage/analytics/coverageText.ts` | Add | | |
| `components/settings/token-usage/tokenUsageStatisticsUi.ts` | Modify | As designed: only what Run details still uses | `components/usage/usageFormatting.ts` |
| `components/workspace/usage/tokenUsageFormatting.ts` | Modify | Only what the panel still uses (context); cost and mixed texts go | `components/usage/usageFormatting.ts` |
| `components/settings/token-usage/{TokenUsageCostBreakdown,TokenUsageModelStatisticsTable}.vue`, `analytics/TokenUsageAnalyticsCoverage.vue`, `utils/tokenUsageAnalyticsPresentation.ts` | Remove | | `components/usage/**` |
| **Web: data** | | | |
| `stores/tokenUsageMeterStore.ts` | Modify | One map, totals, reads | |
| `stores/{tokenUsageTeamAggregate,tokenUsageUnitPriceSummary}.ts` | Remove | | Server sums |
| `stores/{tokenUsageAnalytics,tokenUsageRunStatistics}.ts`, `types/{tokenUsageAnalytics,tokenUsageRunStatistics,tokenUsageMeter}.ts` | Modify | C-6, C-5 | |
| `types/tokenUsageCostSummary.ts`, `graphql/queries/token_usage_cost_summary_fragment.ts` | Remove | | `types/usageFigures.ts`, `graphql/queries/usage_figures_fragment.ts` (Add) |
| `graphql/queries/{token_usage_meter,token_usage_analytics,token_usage_run_statistics}_queries.ts`, `generated/graphql.ts` | Modify | | |
| `composables/{useTokenUsageWorkspaceScope,tokenUsageTeamMemberRows}.ts` | Modify | What is shown, when read again; Org total | |
| `services/runStatus/runStatusFeed.ts`, `stores/runStatusStore.ts` | Modify | Hold and catch up both notices; `usageRevision` | |
| `services/agentStreaming/{tokenUsageRunSummaryMapper,teamStreamDtoAdapters,agentStreamMessageProjector,agentStreamSnapshotApplication,TeamStreamingService}.ts`, `services/agentStreaming/handlers/tokenUsageHandler.ts`, `services/agentStreaming/protocol/messageTypes.ts`, `services/teamExecution/{teamExecutionViewState,teamExecutionViewModels}.ts`, `services/agentOrgExecution/agentOrgStreamingService.ts` | Modify | One mapper; an applied snapshot asks for the summaries again | |
| `stores/{tokenUsageThroughput,tokenUsageCompactionMarks}.ts` | Keep | | |
| `localization/messages/{en,zh-CN}/{token-usage-settings,shell,settings.generated,settings,index}.ts`, `demo/runtime.ts`, `tests/e2e/fixtures/token-meter-tps.page.vue`, `test-support/live-e2e/live-e2e-harness.ts` (repository root) | Modify | | |
| **Documents** | | | |
| `autobyteus-server-ts/docs/modules/{token_usage,agent_orgs,standalone_agent_run_root}.md`, `autobyteus-web/docs/token_meter.md` | Modify | The last two of the server name queries that go | |
| `GLOSSARY.md`, `docs/design-cases.md` (Case 68; 64 and 65 until the merges with autobyteus-944 and autobyteus-834) | Modify | Written with this design | |

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `token-usage/{domain,projections,pricing,services,providers,repositories}` | Existing split | Yes | Low | New files fit it |
| `components/usage/` | Off-spine (display) | Yes | Low | Used by the Token tab and Settings, so in neither |

## Legacy Removal Policy (Mandatory)

- Obsolete in this scope: the removal plan
- Compatibility paths kept: `None`. The old columns are not a path: no code reads or writes them

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By | Notes |
| --- | --- | --- | --- |
| The rule "tokens of rows without a price" in `projections/usage-figures.ts` and its copy in web `usageFormatting.ts` `groupFigures` | Wrong as soon as a row has both (API-F-002); two owners | `unpricedTokensOf`; the page adds up the rows' counts | SR-023 |
| Page sums: `applyPersistedEventToPartialTeamAggregate`, generations, `seenUsageKeys`, `mergeStatus`, `mergeCurrency`, unit-price merging | Second owner | Server sums, `revision` | F-004, R-3 |
| `mixed` status, "Mixed currencies/providers", mixed-currency branches | Cannot happen: every cost is in dollars and each row has one price list | Row `price_status` | REQ-004 |
| `getTotalCost`, `getStatisticsPerRuntimeModel`, `totalCostInPeriod`, `usageStatisticsInPeriod`, `UsageStatistics` | Second answer for a period | Analytics | |
| Comparison period, `activeDayCount`, cost quality | Not in the approved UI | - | |
| Per-call token, cost and price fields of the page event | Only the page sums read them | Summary | |
| One of the two summary schemas and mappers | R-2 | Shared contract | |
| R-1 partial-stream path in `claude-session.ts`, `claude-text-segment-projector.ts` | Dead: nothing reaches it (audit R-1) | - | |
| R-5 `buildTokenUsageModelDisplayEntries`, `TokenUsageModelDisplayEntry` | Dead (audit R-5) | - | |
| `isUncountedCallsTurn` comment "neither the model nor the call count" | Untrue with `modelCalls` | New comment; the function stays for turns without a count | |
| Three of the four agent and member summary queries, and their store reads | Same question, two answers (only one counted delegated runs) | `getAgentRunTokenUsageSummary`, `agents[]` | |
| Contract prototype test | Its job ends | The real fold tests | Remove at the end |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Instead |
| --- | --- | --- | --- |
| Read an old record when a run has no rows | No migration | `Rejected`: two readers forever | M-1 |
| Write old columns too | Rollback | `Rejected` (guideline: no dual writes) | Release note |
| Keep old GraphQL fields | Older pages | `Rejected`: page and server ship together | - |

## Concrete Examples

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Total of a Team | Told "usage changed", reads the server's sum | Adds the event to its own total | Two streams and lost messages make the second wrong |
| Who paid | `resolver.resolve(...)` once in the pipeline | `if (runtimeKind === ...)` in a summary, a store and Statistics | One rule |
| Price step | 750,000 input over 5 calls: step for 150,000 | Step for 750,000 | AC-028 |

## Change / Refactor Sequence

Each step ends with green tests of its area. The reproduction test changes in step 2.

1. Rows: domain, SQL migration, fold, repository, billing, held key, Claude names. The old columns still feed the summary.
2. Summaries from rows, contracts, GraphQL, Statistics, app-data migration, schema check; the record stops using its usage columns. Server and web change together here.
3. The notice, the store, the scope; agent, Team and Org answers (UC-002, 007, 008).
4. The screens and texts from the design branch, both languages.
5. Prices, Antigravity names, Grok step, Codex cache writes.
6. R-1, R-2 remainder, R-5; prototype test removed; module docs.

Steps 1 and 2 are one release: nothing ships between them.

## Key Tradeoffs

- Unread columns stay until FU-004: untidy, but no figure is touched and updates from old versions work.
- A total is read, not pushed: one small read per call while the tab is open, in exchange for one owner of sums.
- Run days are a third small table: without it Run details would list runs that were idle in the period.

## Risks

- Large change of shared types: mitigated by the order above and by doing server and web together.
- A vault node that is not reachable: handled by `unreadable`.
- Prices change: each entry has its source page and date.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 live, reopened, restart | `Fixed` | Claude's two model names gave two rows; `claudeModelId` |
| UC-001 old run gets a new call | `Pass` | Capability is held back until M-1 is done, so no row can exist first |
| UC-001, 002, 005 one model that gets its price between two calls: run, Team, period | `Fixed` | The count took only rows in which nothing had a price, so it fell to 0 (API-F-002); each row carries its own count, written per call |
| UC-001 one runtime model, priced in part: Token tab, opened run in Run details | `Fixed` | The amount moved above the row, the remark did not (API-F-001); the count or the remark stands under every amount |
| UC-002 Team, host, Org, delegated in several depths; delegated run on another node | `Pass` | A peer's usage stays on its node, as today; not counted in "Includes n delegated runs" |
| UC-002 a Team or Org without any Task | `Fixed` | The tree knows only runs with a Task, so the notice never came (AR-001); the directory of live roots knows every live agent's run |
| UC-002 a member or unit removed, also while it still works | `Fixed` | Former units fell out of the Org total, and no source separated former members (AR-002); the server answers for every agent, the page shows its view's members |
| UC-002 a member without a record that delegated | `Fixed` | A Team's agents came from records only, an Org's from files (AR-008); one rule for both |
| UC-003 a relayed node with a local model | `Fixed` | The first step of DS-005 caught it (AR-006); it now needs a relayed route too |
| UC-002 a member that delegated: its figures, the members' sum and the total | `Fixed` | The approved screens count a member's delegated runs; the member queries did not. A run has one delegator (`DelegatedRunResolver` refuses any other), so every delegated run is one agent's and the agents add up to the total. Total and agents come in one answer, so they are of one moment |
| UC-003 each runtime, relayed node, custom provider, failed account read | `Pass` | - |
| UC-003 key renamed, removed, vault away, own key after connecting to a vault | `Fixed` | `label: null` said "removed" for a key that only could not be read; `state` |
| UC-004 prices, no public price, Grok with and without count | `Pass` | - |
| UC-005 today, a past period, before the update, across it | `Fixed` | Period by first and last use listed idle runs; run days |
| UC-005 a Team with a member idle in the period | `Fixed` | Only the active members were added up under the label of the whole life (AR-003); a Team is listed whole |
| UC-003 vault not reachable while agents work | `Fixed` | Every call could wait for the vault's timeout to get a label; names come from the list held, and only the first attempt since the start is waited for (AR-009) |
| UC-007 four orders, repeats, late | `Pass` | - |
| UC-008 reconnect, hidden page, read fails | `Fixed` | Totals came back by the notice, members did not; an applied snapshot reads the view's figures again |
| UC-009 compaction, reload | `Pass` | - |
| Update from a version before `20260819`, and a failed M-1 | `Fixed` | Dropping columns broke it; additive M-1. A version without a coverage record left `billing_recorded_from` empty (AR-005); the migration sets it |
| Stop during a call; last call of a stopped run | `Pass` | Key is released after the last save |
| Overlap check settled; no hidden edges; every removal has its replacement | `Pass` | - |

## Guidance For Implementation

- Reproduction to start from: `autobyteus-server-ts/tests/unit/token-usage/projections/token-usage-mixed-provider-reproduction.test.ts` (asserts today's behavior; rewrite its expectations: rows, no `mixed`), and W10 in `token-usage-runtime-model-contract-prototype.test.ts` (two Claude names). F-004: the four orders of AC-014 on `tokenUsageMeterStore`.
- Run server tests with `env -i PATH="$PATH" HOME="$HOME" npx vitest run <files>`; one heavy run at a time. Only made-up data; never the founder's database, nodes, keys or settings. No billed call without his approval.
- `claudeModelId`: remove a trailing `[1m]`, then a trailing `-` and eight digits.
- `price_status` of a sum: all `estimated` → `priced`; all `price_missing` → `no_price`; all local → `local`; else `partly_priced`. `missing_price_reasons` from the stored missing reasons: `model_not_found` or `no_public_price`.
- Cache hit: cache reads ÷ input of rows whose `cache_state` is `positive` or `zero_reported`; empty when there is none.
- Prices, official pages read on 2026-12-23, dollars per million tokens. **Read them again when writing the entries.**

| Model | Input | Cache read | Cache write | Output | Source |
| --- | --- | --- | --- | --- | --- |
| `claude-fable-5-2` | 8 | 0.20 | 10 (5 min), 16 (1 h) | 40 | platform.claude.com/docs/en/models/fable-5-2/overview |
| `claude-opus-5-6` | 4 | 0.20 | 5 (5 min), 8 (1 h) | 20 | same page (input, output, cache read 5% of input); writes 1.25 and 2 times input: confirm on the pricing page |
| `claude-sonnet-5-6` | 2 | 0.10 | 2.50 (5 min), 4 (1 h) | 10 | same |
| `gpt-6.2-astra` (above 272,000 input) | 8 (16) | 0.40 (0.80) | 10 (20) | 40 (60) | developers.openai.com/api/docs/pricing |
| `gpt-6.2-sol`, `gpt-6.1-sol` (above 272,000) | 2 (4) | 0.10 (0.20) | 2.50 (5) | 10 (15) | same |
| `gemini-4-neon` | 3 | 0.15 | - (from 2027-01-12: 1.25 × input) | 15 | aistudio.google.com/docs/pricing |
| `gemini-3.1-pro` (as `gemini-3.1-pro-preview`; above 200,000) | 2 (4) | 0.20 (0.40) | - | 12 (18) | same |
| `gemini-3.7-flash` | Not on the page read: `no_public_price` unless found | | | | same |

- Before closing REQ-008, compare the price list with the models that each runtime offers in the app's own model lists; every one has a price or `no_public_price`.
- Codex cache writes: `cacheWriteInputTokens` / `cache_write_input_tokens` → `cache_creation_input_tokens`, in the total and in the last call; Codex does not say 30 minutes or 12 hours: priced at the default (30 minutes).
- Views and their read: a run, or a delegated agent or Team member opened inside another run → that agent; Team → Team; Org → Org. The notice followed is that of the run the view belongs to. A member who left the Team or Org has no row and stays in the total.
- Tests that must exist: the notice in a Team and in an Org without any Task, and for a member that left but still works (`RunUsageFeed` with the real directory and tree); an Org total after a unit was removed; a Team and an Org whose member has no record while its delegated run has usage; billing on a relayed node for a login token, a key, DeepSeek Harness and Ollama; Run details for a Team of two with one idle member; M-1 with shapes 12 to 14 through the real startup order; names with a vault that never answers: one wait, then none.
- UI texts the founder has not seen, both rare: a key whose name cannot be read now; the tooltip on "Runs with usage" for days before the update.
- **SR-023, one change for API-F-001 and API-F-002:**
  - Server: `unpriced_tokens` (nullable) in the C-1 table, added to the same SQL migration, because nothing of it is released; Prisma model, row type, codec, startup schema check. `addToRuntimeModelRow` adds the call's count; empty plus anything stays empty. M-1 writes it from `api_cost_status` (data contract, § 4). Rows and sums carry it in GraphQL and in the shared summary, nullable.
  - Page: `unpricedTokens: number | null` on a row and on totals. `groupFigures` adds the rows' counts, empty when one is empty.
  - `UsageMoneyFigures`, when there is an amount: a count above 0 → the amber line, as now; empty → `usage.partlyPriced`, gray as in a row; 0 → nothing. When there is no amount: "No price" as now; "No bill" only when the count is 0. `RunUsageFigures` with several rows leaves out the remark for an empty count, not the amber line (VIS-04, DEC-030). Everywhere else it stands: the only row of a run, members and total of a Team or Org, a row of Run details, a group.
  - A row's own remark (A-5) follows its count too: not 0 → "part has no price".
  - Tests: the walks of the data contract, § 6, that name API-F-002, through the real fold and through the daily rows; every missing part of § 3 alone and two together; M-1 shapes 1 to 4 and a new call on a row with an empty count; the five places above with a count, with none and with an empty one; `TokenUsageTrendChart` has its column for a period of a day with and a day without.
  - After it: source review, then API/E2E with API-15, API-16 and API-20.
- Do not build anything from `spend-limits/`.
