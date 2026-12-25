# Implementation Handoff: token-area-per-provider (autobyteus-687)

Status: **Ready for code review** (IR-003, after ARCH-REV-004: API-F-001 and API-F-002). Task size `Large`, architectural risk `High`, both unchanged.
Branch `codex/token-area-per-provider` (local, not pushed), code at `7b70bd37af`, tests at `200e79806a`, base merged: `origin/personal` `13324d3376`.
`origin/personal` has since moved to `58d0740f99` (autobyteus-834). It is not merged here: a trial merge has one conflict, in `docs/design-cases.md`; also changed on both sides are `GLOSSARY.md`, `generated/graphql.ts` and `active-collaboration-root-directory.ts`.

## Upstream Artifact Package

- Requirements: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/requirements-doc.md`
- Investigation: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/investigation-notes.md`
- Design: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/design-spec.md` (SR-023; step 7 is this round); solution history: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/solution-revision-record.md`
- Data contract: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/data-contract.md`; audit: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/audit-report.md`; probes: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/probes/`
- Architecture review: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/design-review-report.md` (ARCH-REV-004 on SR-023, pass), `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/architecture-review-revision-record.md`
- UI design (normative): `/Users/normy/autobyteus_org/autobyteus-web-design`, branch `personal`, commit `6d1adf32`, `tickets/done/token-area-687/`
- Triggering findings: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/api-e2e-execution-coverage-report.md` (API-REV-001: API-15, API-16, API-20), `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/code-review-report.md` (CRR-003)
- `spend-limits/` is another ticket (autobyteus-937). Nothing of it is built.

## What Changed

A run's usage is kept per runtime model with who paid. The server makes every sum; a page shows the answer and adds up nothing across runs. Token Statistics counts by the days of use. Usage from before the update becomes one row of its run, unchanged.

| Commit | Step |
| --- | --- |
| `6f3064291b` | 1 Rows: fold, repository, daily `billing`/`key_id`, `UsageBillingResolver`, key names |
| `46f0de5a71` | 2 and 3, server: figures, summaries, GraphQL, message types, Statistics, app-data migration, `RUN_USAGE_CHANGED` |
| `eb2d59fe96` | 2 to 4, web: store, scope, screens and texts in both languages |
| `9a601811f8` | 5 Prices, Antigravity names, Grok step, Codex cache writes |
| `c48b0a6d57` | 6 Dead partial-stream path, module docs (R-2 and R-5 were done in 1 and 2) |
| `6881d5f0e1` | Merge of `origin/personal` |
| `e61f3bd83e`, `0cff88fece` | No new folder cycle; two files back under 500 lines. No behavior change |
| `5932b76a2f` | CR-687-001: Run details sorts by every kind of cost it shows (`compareMoney` beside `moneyFigures`) |
| `7b70bd37af` | API-F-001, API-F-002: a row of a run keeps how many of its tokens have no price; one rule decides which tokens count; the page shows the number, or "part has no price" where nobody knows it |
| `200e79806a` | The Statistics probe checks those remarks |

### This round: tokens without a price (SR-023)

- `unpricedTokensOf` (`token-usage/projections/unpriced-tokens.ts`) is the only rule: contract § 3. The fold asks it for each call and adds the answer to the row's `unpriced_tokens`; a daily row asks it when it is read, because all its calls lack the same prices.
- Empty means "not known" and stays empty, in a row and in every sum with it. Only earlier usage with several price states has it.
- The migration writes the count in the same statement that makes the row.
- The page: `UsageMoneyFigures` shows the number (amber), "part has no price" (gray, not known) or nothing (0). Its only exception is a run's card with several rows, where the row below says it (DEC-030, `rowsBelow`). "No bill" stands only when the count is 0.
- The review's two suggestions are both done: the input that is in no part is never below 0, and the migration needs no second statement.
- The Analytics query has its own list of row fields. Without the new field there, every row of Token Statistics would have said "part has no price", and TypeScript does not notice it. `operationDocuments.spec.ts` now checks both lists.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| AC-002 (UC-001, 002, 005) | The count has exactly the tokens without a price, in a run, a Team or Org and Token Statistics | `unpriced-tokens` → `token-usage-run-record-state` → row codec → `usage-figures` → GraphQL and live message → `UsageMoneyFigures`, `usageFormatting`, summary cards, chart table | Done in IR-003 |
| UC-001 | One row per runtime model, live and after a restart | `token-usage-run-fold` → `token-usage-run-repository` (one transaction) → `token-usage-run-aggregate`, `usage-figures` → `tokenUsageMeterStore` → `RunUsageFigures`, `RuntimeModelUsageList` | Done |
| UC-002 | Team, Org and delegated usage from one sum; notice after each call | `AgentTokenUsageSummaryService`, `DelegatedRunAgentsReader`, `DelegationIndex.subtreeOfAgent`; `run-usage-feed` → `RunStatusService` → `useTokenUsageWorkspaceScope` | Done |
| UC-003 | Who paid, and the key's name | `UsageBillingResolver`, `codex-thread-billing`, `claudeBillingOf`, `RunKeys.heldKeyIdOf`, `token-usage-display-names` | Done |
| UC-004 | Prices of models that only a runtime offers; price step per call; Codex cache writes | `price-only-models`, `llm-model-pricing`, `antigravity-model-id`, `token-cost-calculator`, `grok-build-usage`, `codex-thread-token-usage` | Done |
| UC-005 | One set of figures for a period; runs by days of use | `token-usage-analytics-provider`, `statistics-provider`, Settings > Token Statistics | Done |
| UC-006 | R-1 to R-5 | See the removal check | Done |
| UC-007 | An event that comes twice, late or on two streams changes nothing | Highest `revision` in `tokenUsageMeterStore` | Done |
| UC-008 | Figures are current after a reconnect | Run-status catch-up and `viewRevisionOf` read again | Done |
| UC-009 | "Latest prompt" and the compaction note | `TokenUsageMeterPanel`, `tokenUsageCompactionMarks` | Done |

## Where The Code Differs From The Design

None changes approved behavior.

| Where | Difference | Why |
| --- | --- | --- |
| Claude start message without `apiKeySource` | `unknown` | The contract names only `none` and "else"; a missing field is not an answer |
| `pricing_summary_json` of the run record | A valid empty summary, not `{}` | An older build can still read a record written after the update |
| Model display name | Keeps the custom provider's name before the model | Two custom providers can offer one model name |
| `cache_state` | Also on the summary | The tokens line needs it to say "cache not reported" |
| `ownAgentsOf` | Returns agents and Team runs, not `ownAgentRunIds` | The records of a Team are asked by its run ID |
| `root_team_run_id`, `taskId` | Left out of the summary and of the statistics rows | Nothing reads them |
| Live event | `run_id`, `reports_model_call`, `output_throughput` with its model, `run_summary_after_event` | The speed card names the model of its reading |
| Text keys `spend.*` of the UI copy | Named `usage.*` | "Spend" belongs to autobyteus-937 |
| Price list | Also has `gpt-6.3-astra`, `gemini-4-carbon`, `gemini-4-hydrogen`, `gemini-helium`, `grok-4.5`, `grok-4.6` and older Claude models | REQ-008: every model that a runtime offers |
| `gemini-4-argon`, `gemini-3.7-flash`, `gpt-5.3-codex-spark`, `gpt-oss-120b` | `no_public_price` | Not on the providers' pages, 2026-12-24 |
| New files | `codex-thread-billing.ts`, `token-usage-update.ts`, `delegated-child.ts`, `claude-open-process-state.ts` | One concern each; two keep their owner under 500 lines |

Defects found on the way and fixed: unit prices of merged rows; and the run, Team and Org queries carried an unused fragment, which the node refuses (400). Specs with a mocked client did not show it; `graphql/queries/__tests__/operationDocuments.spec.ts` now checks every operation.

## Important Assumptions

- The models that each runtime offers were taken from the repository's recorded lists, not asked from the founder's signed-in runtimes. A newer model shows "Not in the price list" until it gets an entry.
- Prices were read on the official pages on 2026-12-24: platform.claude.com, developers.openai.com, aistudio.google.com, docs.grok.com (docs.x.ai redirects there). Each entry names its page.
- Codex has reported 0 cache writes in every recorded session. The non-zero case (AC-008) uses a recorded frame with made-up writes.

## Known Risks

- A Codex thread whose cumulative cache writes were already above 0 before the update would get them all on its first call after it: the old checkpoint does not know them. No recorded session has any.
- Earlier usage in which one Claude model appears under two names (with and without a date) counts as two models, so its row is "Earlier usage" without a name (shape 9).
- A record with unreadable `identity_summary_json` still makes the record reader fail, as before.
- An agent delegated in a Team shows its own figures without the Team's table.
- Billed amounts are estimates from list prices. Subscription amounts are what the use would cost, not what was paid.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Larger Requirement
- Reviewed root-cause classification: one total for unlike things; totals added up on the page
- Reviewed refactor decision: `Refactor Needed Now` (FU-004 deferred)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: one figures builder (`projections/usage-figures.ts`) for run, Team, Org, period, day and row

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`. The old figure columns stay unread, as designed (FU-004)
- Dead/obsolete code removed in scope: `Yes`: page sums, `mixed`, the dropped queries, comparison period, second summary schema, R-1 and R-5, 24 files deleted
- Shared structures remain tight: `Yes`
- Canonical shared design guidance reapplied: `Yes`
- Changed source files under 500 non-empty lines: `Yes`. Largest: `delegation-index.ts` 492, `claude-session.ts` 483
- Notes: changes above 220 lines are mostly removals (`tokenUsageMeterStore` +108/−466, `TokenUsageMeterPanel` +47/−405)
- Module cycles (`pnpm check:module-cycles --ticket`, target `13324d3376`, HEAD `0cff88fece`): 0 new pairs, exit 0. Review notes: new files of token usage and Codex billing joined groups that already held their folders; `components/usage` joined the web's existing group because the settings and workspace components use it; `token-usage/services` now uses `providers` for names by value, the direction it had for types. Accepted: none adds a pair, and three old pairs are gone

## Persisted Data Transition Check

- Approved decision: `Migration Required` (design spec, Persisted Data / State Transition Decision; contract § 4)
- Follows the approved decision without a version-specific fallback: `Yes`
- Implementation: SQL `20261223120000_token_usage_runtime_models`; app-data `20261223_token_usage_earlier_usage_rows`, at startup, one transaction, only adds
- IR-003 changed the SQL step in place (new column `unpriced_tokens`), because no released build has it. **A database made by an earlier build of this branch must be made again**; this concerns only test installs.
- Focused checks: SQL step, unit cases on made-up copies of the old shapes, four shapes through a real server start, readiness of `token_usage_history`
- Deviation: `None`

## Environment Or Dependency Notes

- No new dependency. After changes in `autobyteus-ts` run its `build`; the contract packages' `dist/` is committed and current.
- Before folder runs of integration and e2e: `pnpm -C autobyteus-server-ts build`, then `test:integration:prepare`. That leaves untracked `dist/` folders of the application packages; they are not part of this change.
- All data is made up. Test servers ran under `env -i`. No billed call was made.

## Test Impact Plan

Written 2026-12-24 at `a70408d7f9` (base merged, 0 behind), before the rest of the code. Catalog groups picked by feature, then a search of all tests for the changed names (326 files name one of them; most only mention run status or a run-status fixture).

| Group | Why |
| --- | --- |
| `token-usage` | The feature |
| `migrations` | New SQL step and app-data migration; lists of migrations and of columns |
| `codex-runtime`, `claude-runtime`, `grok-runtime`, `antigravity-runtime`, `acp-runtime`, `deepseek-runtime`, `autobyteus-runtime` | What each reports about a call: billing, name, calls in a total, cache writes |
| `runtime-management` | Codex account type |
| `llm-providers`, `ts-llm` | Price list, price-only models |
| `collaboration`, `teams`, `orgs`, `agent-runs`, `run-history`, `streaming` | `AgentRunActivity`, `RunStatusService`, root directory, `DelegationIndex`, reader of delegated agents, usage event shape, member summaries that go |
| `app-runtime` | Standalone application host records usage without a coverage record |
| `node-access`, `ts-other` (`autobyteus-ts/tests/unit/secrets`) | Key Vault: `heldKeyIdOf`, `keyNames`, `heldList` |
| `stream-contracts` | Usage summary, Team member frames, run-status notice, runtime names |
| `server-lifecycle` | Readiness of `token_usage_history`, Prisma import, compositions |
| `compaction` | Two live suites read the summary's shape |
| `phone`, `settings`, `web-shell` (demo) | Token tab on the phone, Token Statistics, demo answers of changed operations |
| `others` | Always |

Corrected 2026-12-24 after CR-687-002: `server-lifecycle`, `compaction` and `stream-contracts` were missing, and `ts-llm`, `node-access` and `ts-other` were not named by their catalog IDs. Every changed test file was then matched to its group with the folder lines of `TEST-CATALOG.md`; none is outside the groups above. Shared helpers and fixtures belong to no group.

Not picked: projects, user files, context files, terminal, applications' packages, skills, remote access, updater, Android and iOS shells: none reads usage, and the shared types they use do not change.

| Behavior | Tests | Decision |
| --- | --- | --- |
| Row identity | `unit/token-usage/domain/runtime-model` | Added |
| Fold, record, accumulator | `token-usage-run-fold`, `-model-call-fold`, `-compaction-ingestion`, `claude-sdk-*`, `token-usage-run-accumulator`, `token-usage-analytics-atomicity`, `token-usage-record-repository` | Update: totals from rows; add row, run day, one transaction |
| Mixed providers | `token-usage-mixed-provider-reproduction` | Update: rows, no `mixed` |
| Contract prototype | `token-usage-runtime-model-contract-prototype` | Remove in step 6; its cases move to the fold tests |
| Sums, price status | `token-usage-pricing-summary`, `-unit-price-summary`, `team-run-token-usage-rollup`, `-analytics-aggregation-policy`, `-range-policy` | Update; mixed-currency, cost-quality and comparison cases removed with the behavior; add `usage-figures` |
| Agent, Team and Org sums | `standalone-run-token-usage-summary-service`, `delegated-run-agents-reader`, `team-run-service`, `org-*` | Rename and update; add former members, members without a record |
| Who paid | None | Add `usage-billing-resolver`, Claude and Codex session cases, `run-keys`, `node-keyrings`, `shared-vault-client` cases |
| Statistics | `statistics-provider.integration`, `token-usage-analytics-graphql.e2e`, `token-usage-ledger-*` | Update to C-6; remove the two dropped queries' cases |
| Old data | None | Add the migration's fixtures 1 to 14, the SQL step, the real startup order; update migration lists |
| Notice | `run-status-service`, `run-status-dtos`, `runStatusFeed`, `active-root-place-of` | Update; add `run-usage-feed` with the real directory and tree |
| Page | `tokenUsageMeterStore`, `useTokenUsageWorkspaceScope`, `TokenUsageMeterPanel`, statistics specs, `demo*`, `mobileBuildChecks` | Update; page sums' cases replaced by "highest revision" (four orders of AC-014) |
| Prices | `token-price-config-provider`, `token-cost-calculator`, `token-pricing-schedule-selector` | Update; add price-only models, Grok step, Codex cache writes |
| Server start and readiness (`server-lifecycle`) | `prisma-import-lifecycle`, `app-data-capability-readiness`, `token-usage-current-schema-readiness` | Update: the new tables and migration; the rest of the group is kept |
| Contract packages (`stream-contracts`) | `token-usage-run-summary-dto`, `team-member-frames`, `run-status-dtos`, `agent-presentation-contracts` | Update: the new shapes; the rest of the group is kept |
| Compaction (`compaction`) | `autobyteus-compaction-cache-reuse-live`, `autobyteus-compaction-token-reading-live` | Update: they read the new summary. **Changed and not run**: they call a paid model. The rest of the group is kept |
| Live suites with a paid model | gated | Keep, not run: no billed call without approval |

**IR-003.** Changed tests are in `token-usage`, `migrations`, `stream-contracts` and `run-history` (`operationDocuments.spec.ts`), all in the plan already.

| Behavior | Tests | Decision |
| --- | --- | --- |
| Which tokens have no price | `unit/token-usage/projections/unpriced-tokens` | Added |
| Count per call, kept in the row, summed, or not known | `usage-figures`, `token-usage-analytics-aggregation-policy`, `token-usage-record-repository.integration`, `token-usage-analytics-graphql.e2e` | Update. The last one expected the wrong 0; it is 240 |
| Count of earlier usage | `token-usage-earlier-usage-rows-migration` | Add the four price states, and a new call on an unknown count |
| Remarks on the page | `TokenUsageMeterPanel`, `TokenUsageTaskStatisticsTable`, `TokenUsageBreakdown`, `TokenUsageTrendChart`, `token-statistics-ui-probe` | Update |
| Queries ask for every field of a row | `operationDocuments` | Update |
| Org migrations on old data | `agent-org-flat-team-families-v1` | Its fixture builds a database from named SQL steps; it now has this ticket's |

## Local Implementation Checks Run

IR-003, at the end of the table, covers more than the rounds before: **10 tests of the Org migration (`tests/app-data-migrations/agent-org-flat-team-families-v1`) had been failing since step 1 of this ticket, and my earlier runs did not include that folder.** Only their fixture was at fault: it had no tables of this ticket. They pass now.


| Check | Commit | Result |
| --- | --- | --- |
| Server typecheck, web typecheck | `0cff88fece`, `6881d5f0e1` | Pass, 0 production errors, test errors at the baseline (760, 84) |
| `check:contract-dist`, `check:test-catalog`, `codegen:check`, licensing, hygiene, web boundary, localization boundary and literals | `6881d5f0e1` | Pass |
| Server unit: token usage, agent execution, collaboration, run history, migrations, teams, services, runtime management, startup, compositions, API, architecture | `e61f3bd83e` | 607 files, 5,402 passed |
| Server integration (token usage, agent execution, migrations, run history, API) and `tests/e2e/token-usage` | `e61f3bd83e` | 42 files, 196 passed |
| Collaboration, run history, Claude backend, architecture | `0cff88fece` | 186 files, 1,467 passed |
| Start of a server on old data (`token-usage-earlier-usage-startup.e2e`) | `e61f3bd83e` | Pass |
| Web: stores, composables, settings, workspace, usage, streaming, run status, team execution, localization, GraphQL, architecture, `mobileBuildChecks` | `e61f3bd83e` | 414 files, 3,695 passed |
| `autobyteus-ts` `tests/unit/llm` | `e61f3bd83e` | 682 passed, 1 failed: FU-005, not from this ticket |
| Contract packages | `46f0de5a71`; again in the tree of `5932b76a2f` | 33, 9 and 41 passed |
| **IR-002:** settings, usage, compaction and token stores of the web, with the new sort cases (they fail without the fix) | tree of `5932b76a2f` | 88 files, 755 passed |
| **IR-002:** `server-lifecycle` unit and integration (with all of `tests/unit/config`), `tests/unit/agent-execution/compaction` | tree of `5932b76a2f` | 50 files, 297 passed; 2 tests skipped, one file of them whole (`download-utils.integration`) |
| **IR-002:** `tests/unit/secret-management`; `autobyteus-ts` `tests/unit/secrets` | tree of `5932b76a2f` | 186 and 42 passed |
| **IR-002:** web typecheck, web boundary, localization boundary and literals, `check:test-catalog` | tree of `5932b76a2f` | Pass, 0 production errors, 84 test errors at the baseline |
| **IR-002:** `check:module-cycles --ticket` | `5932b76a2f` | Exit 0, 0 new pairs, the same 8 review notes as before |
| **IR-003:** all of the server's `pnpm test:unit` (unit, app-data migrations, architecture, work journal) | tree of `7b70bd37af` | 1,305 files, 11,745 passed, 9 skipped, 1 failed: `tracked-imports`, because the new files were not yet in git; passes after `git add` |
| **IR-003:** server integration (token usage, startup, config, events), `tests/e2e/token-usage`, `tests/e2e/app-data-migrations` | tree of `7b70bd37af` | Pass after the two corrections in the plan above (fixture, 0 → 240) |
| **IR-003:** contract packages | tree of `7b70bd37af` | 33, 41 and 9 passed |
| **IR-003:** all of the web's Vitest | code of `200e79806a` | 910 files, 7,583 passed, 5 skipped, 1 failed: `server-setting-descriptions-catalog`, not from this ticket; the base has it too (FU-912-01 in `tickets/done/autobyteus-912-add-key-always/follow-ups.md`, same 41 against 42) |
| **IR-003:** `token-statistics-ui-probe`, real server and Chrome, made-up data | code of `200e79806a` | 9 scenarios pass |
| **IR-003:** both typechecks, module cycles, contract dist, test catalog, codegen, web boundary, localization boundary and literals | `7b70bd37af` | Pass, 0 production errors, test errors at the baseline (760, 84), 0 new pairs, the same 8 notes |

**Merge and reruns** (TESTING.md). Merge `6881d5f0e1`; validated before it: `c48b0a6d57`. In both sets: `demo/graphql/unreachable-operations.json`, `generated/graphql.ts`, `GLOSSARY.md`, `docs/design-cases.md`. One conflict, in `docs/design-cases.md`: autobyteus-944 has Case 64, so this ticket's is Case 65. The generated types were made again from the merged schema. The runs above at `6881d5f0e1` and later are after the merge. No lockfile, Prisma or test-setup change came in.

## Frontend Rendered-Result Check

- Surfaces: Token tab (agent, Team, Org, delegated agent), Settings > Token Statistics (Analytics, Run details)
- References: the approved package named above, VIS-01 to 07, 09 to 11, 13 to 16, 20, 22, 27, 29, 33, 34, 36, 37, 40
- Rendered: English and Simplified Chinese, 390 and 1440 px, with the data of the approved pictures; four comparisons in `evidence/ui-comparison/`. They match except for dates
- `token-statistics-ui-probe` against a real server: 9 scenarios pass at `e61f3bd83e`; `token-meter-tps-transport.e2e` (scripted CLI, real server, sockets and browser) passes at `e61f3bd83e`; `token-meter-tps-probe` passed at `eb2d59fe96`
- IR-003: the remarks were looked at in Run details (English at 1440 px, Chinese at 390 px) and Analytics (English): amber number, gray "part has no price", nothing for 0. The run card in the Token tab was checked in its component only
- Corrected on the way: the refused queries described above
- Not seen: the Team and Org tables inside a live run (rendered from their components); the packaged desktop app; a real phone

## Downstream Coverage Hints / Suggested Scenarios

- API-15 and API-16 again: calls before and after a price, and a call with only a part priced. Server, page and period must give one number.
- API-20 again, on installs made new: earlier usage of all four price states, then a new call in each. An unknown count stays unknown.
- A Team in which one member's count is unknown: its total says "part has no price", without a number.
- A Team whose member delegates a copy on another runtime: the member's row and the total grow while it works (AC-005); reconnect in between (AC-015).
- A run that changes from one key to another, then rename and remove the first key (AC-029).
- An update from an older version with usage, then a new call in an old run.
- German system locale with the app in English (AC-011).

## API / E2E / Executable Coverage Still Required

- Adapted to the new shapes but not run, because they call paid models or real CLIs: `grok-build-live`, `token-usage-runtime-graphql`, `codex-compaction`, `autobyteus-compaction-cache-reuse-live`, `autobyteus-compaction-token-reading-live`, `anthropic-prompt-caching-live`, `claude-5-5-live`. `grok-build-real-versions` was not run either. They need the founder's approval.
- Whole suites were not run.
- AC-013, the founder's own check in the desktop app.
