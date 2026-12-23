# Implementation Handoff: token-area-per-provider (autobyteus-687)

Status: **In progress, not ready for review.** Design SR-022, ARCH-REV-003. Task size `Large`, architectural risk `High` (unchanged).

## Progress (design-spec.md, Change / Refactor Sequence)

| Step | State |
| --- | --- |
| 1 Rows | Started. Done: `domain/runtime-model.ts` with test; SQL migration `20261223120000_token_usage_runtime_models`; Prisma models. Open: row codec, repository, fold, accumulator, daily `billing`/`key_id`, `UsageBillingResolver`, `heldKeyIdOf`/`keyNames`/`heldList`, `claudeModelId` |
| 2 to 6 | Not started. Steps 1 and 2 ship together |

## Before Continuing

- Build `autobyteus-ts` in this worktree: its `dist` is outdated, so the server typecheck fails on `node-certificate/certificate-fingerprint.js`.
- Not done yet: Test Impact Plan from the `TESTING.md` catalog; a test of the SQL step (daily rows `local`/`unknown`, `billing_recorded_from` read through Prisma); the reviewer's two suggestions (`DelegationIndex.agentsOf`; `unitRunsOf` through the run services).

## Checks Run

| Check | Result |
| --- | --- |
| `tests/unit/token-usage/domain/runtime-model.test.ts` | 4 passed |
| All SQL migrations on an empty scratch database | Applied, no error |
| Prisma validate; migrations against `schema.prisma` for the new tables and columns | Valid; no difference |
