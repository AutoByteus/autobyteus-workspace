# Code Review Report — autobyteus-852 (failure-origin review)

## Review Round Meta

- Ticket: autobyteus-852, iOS privacy policy dictation section
- Entry point: API/E2E failure-origin review (no source review on this route; no scorecard)
- Current revision: `CRR-001`
- Branch / commit reviewed: `codex/ios-privacy-dictation-852-api-e2e` at `1335f0b943`; candidate code at `5dbe8306b1` (ticket `516ac0893e`); base `a7ebaa88b0`
- Route: direct implementation, `Small` / `Low`; docs only. Classification kept.
- Revisions: SR-002, IR-002, API-REV-001
- Triggering report: `api-e2e-execution-coverage-report.md`, case API-02 (`others` group), Fail
- Reviewer: code_reviewer, 2026-12-15

## Review Scope

Only API-02's two failures. The policy text (AC-001 to AC-003) passed in API/E2E and is not reopened. No durable test changed.

## Failure Context

| Failure | Command | Expected | Observed |
| --- | --- | --- | --- |
| F-1 | `pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/node-access-boundaries.test.ts --no-watch` | exit 0 | exit 1: `expected [ 'NAS-80' ] to deeply equal []` |
| F-2 | `pnpm test:native-input-history` (after `nuxt prepare`) | exit 0 | exit 1, no tests collected: import of `~/services/agentCollaboration/agentRunCollaborationChildHydration` cannot be resolved |

## Origin Analysis

The change's reach: `git diff --name-only a7ebaa88b0 HEAD`, excluding `tickets/`, lists only `docs/privacy/ios-mobile-privacy-policy.md`. Neither failing test reads that file. The `autobyteus-server-ts`, `autobyteus-web`, `scripts` and `test-support` tree IDs are the same at `a7ebaa88b0`, `5dbe8306b1` and `516ac0893e` (API-02-focus.log). So both failures are already on the base.

- **F-1:** the contract `autobyteus-server-ts/docs/design/node_access_model.md:217` lists NAS-80, which autobyteus-848 added. The guard (`node-access-boundaries.test.ts:115`) needs each ID to appear as a whole word (`\bNAS-80\b`) in a test name. The only test of that route is titled `NAS-79/80` (`voice-input-routes.test.ts:131`), so the full ID `NAS-80` is not there. `git grep NAS-80` finds the ID only in the contract doc at `a7ebaa88b0`, `HEAD` and `origin/personal` (`0a9fc54e74`). The guard works as designed. The test name broke the contract's naming rule. **Origin: pre-existing (848), not this change.**
- **F-2:** `test-support/native-input-history/native-accepted-input-history.integration.test.ts:19` imports `agentRunCollaborationChildHydration`. Commit `c17a11f2ef` (autobyteus-461) deleted that module (72 lines) and did not update the harness. The module is also missing at `HEAD` and `origin/personal`. **Origin: pre-existing stale harness, not this change.**

No acceptance criterion depends on either failure. AC-001 to AC-003 cover the policy text, AC-004 is the public URL after merge, and AC-005 is sending the assessment. Fixing the failures needs test/harness code, which the Scope Guardrail rules out ("Any code … change"). Neither failure points to an implementation defect or a review gap: the implementation had no code to review that could have caught them.

## Candidate Finding And Mechanism Gate

| Candidate | Basis | Disposition |
| --- | --- | --- |
| F-1 is caused by this change | The diff touches no file the guard reads; tree IDs are identical | Reject |
| F-2 is caused by this change | The diff touches no web or test-support file; the module was removed by `c17a11f2ef` | Reject |
| F-1 and F-2 as pre-existing problems outside the ticket | Red on base and `origin/personal`; no in-scope AC affected | Promote as follow-ups |

## Findings

None in this ticket.

## Follow-ups

- **FU-852-004** (F-1) is already recorded by API/E2E, and the Solution Designer has routed it to autobyteus-854. Confirmed: pre-existing and urgent.
- **FU-852-005** (F-2) is already recorded by API/E2E and routed to autobyteus-827. Confirmed: pre-existing and urgent.

No new follow-up.

## Classification

**Pre-existing problem unrelated to this change** (follow-ups FU-852-004 and FU-852-005), not a `Local Fix`. The preliminary `Local Fix` is corrected: nothing in this ticket needs fixing, and no test or source change is required here. API/E2E records API-02's two failures as out of scope (base-red, with their follow-up IDs) and completes its result. The policy acceptance criteria are already proven.

## Recommended Recipient

API/E2E engineer (`/api_e2e_engineer`).

## Residual Risks

While the `others` group stays red, it cannot catch a new NAS-* naming regression or a native-input-history regression. The follow-up tickets own those risks. This docs-only ticket adds none.

## Latest Authoritative Result

`CRR-001`: failure-origin review of API-02 complete. Origin is pre-existing and unrelated, recorded under FU-852-004 and FU-852-005. Returned to API/E2E to record as out of scope.
