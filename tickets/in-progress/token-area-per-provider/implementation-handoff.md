# Implementation Handoff: token-area-per-provider (autobyteus-687)

Status: **In progress, not ready for review.** Design SR-022, ARCH-REV-003. Task size `Large`, architectural risk `High` (unchanged).

## Progress (design-spec.md, Change / Refactor Sequence)

| Step | State |
| --- | --- |
| 1 Rows | Started. Done: `domain/runtime-model.ts` with test; SQL migration `20261223120000_token_usage_runtime_models`; Prisma models. Open: row codec, repository, fold, accumulator, daily `billing`/`key_id`, `UsageBillingResolver`, `heldKeyIdOf`/`keyNames`/`heldList`, `claudeModelId` |
| 2 to 6 | Not started. Steps 1 and 2 ship together |

## Before Continuing

- Not done yet: a test of the SQL step (daily rows `local`/`unknown`, `billing_recorded_from` read through Prisma); the reviewer's two suggestions (`DelegationIndex.agentsOf`; `unitRunsOf` through the run services).

## Test Impact Plan

Written 2026-12-24 at `a70408d7f9` (base merged, 0 behind), before the rest of the code. Catalog groups picked by feature, then a search of all tests for the changed names (326 files name one of them; most only mention run status or a run-status fixture).

| Group | Why |
| --- | --- |
| `token-usage` | The feature |
| `migrations` | New SQL step and app-data migration; lists of migrations and of columns |
| `codex-runtime`, `claude-runtime`, `grok-runtime`, `antigravity-runtime`, `acp-runtime`, `deepseek-runtime`, `autobyteus-runtime` | What each reports about a call: billing, name, calls in a total, cache writes |
| `runtime-management` | Codex account type |
| `llm-providers` | Price list, price-only models |
| `collaboration`, `teams`, `orgs`, `agent-runs`, `run-history`, `streaming` | `AgentRunActivity`, `RunStatusService`, root directory, `DelegationIndex`, reader of delegated agents, usage event shape, member summaries that go |
| `app-runtime` | Standalone application host records usage without a coverage record |
| Key Vault groups (`tests/unit/secret-management`, `autobyteus-ts/tests/unit/secrets`) | `heldKeyIdOf`, `keyNames`, `heldList` |
| `phone`, `settings`, `web-shell` (demo) | Token tab on the phone, Token Statistics, demo answers of changed operations |
| `others` | Always |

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
| Live suites with a paid model | gated | Keep, not run: no billed call without approval |

## Checks Run

| Check | Result |
| --- | --- |
| `tests/unit/token-usage/domain/runtime-model.test.ts` | 4 passed |
| All SQL migrations on an empty scratch database | Applied, no error |
| Prisma validate; migrations against `schema.prisma` for the new tables and columns | Valid; no difference |
