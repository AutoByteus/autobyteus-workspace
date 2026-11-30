# API/E2E Coverage Investigation — test-maintenance-546, Round A

## Investigation Meta

- Requirements Doc: `tickets/in-progress/test-maintenance-546/requirements-doc.md` (SR-001; REQ-014/015 added in SR-003)
- Investigation Notes: `tickets/in-progress/test-maintenance-546/investigation-notes.md` (verification table)
- Solution Revision Record: `tickets/in-progress/test-maintenance-546/solution-revision-record.md` (SR-001..SR-003)
- Design Spec: `tickets/in-progress/test-maintenance-546/design-spec.md` (SR-002, Round A items A1–A15)
- Supplemental Task Artifacts: `evidence/SD-verify/`, `handoff-implementation-round-a.md`
- Design Review Report / Architecture Review Revision Record: `N/A — not applicable` (direct route, Medium/Low)
- Implementation Handoff: `tickets/in-progress/test-maintenance-546/implementation-handoff.md` (IR-002)
- Implementation Revision Record: `tickets/in-progress/test-maintenance-546/implementation-revision-record.md`
- Code Review Report / Revision Record: `N/A — not applicable`
- API/E2E Revision Record: `tickets/in-progress/test-maintenance-546/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 1 (Round A)
- Trigger: implementation handoff IR-002
- Prior Investigation Reviewed: None
- Latest Authoritative Investigation: this file
- Round 2 (API-REV-002): IR-003, the Local Fix for delivery DR-001. Plan: rerun the changed probe (`github-skill-sources-probe.mjs`) 6 times on the merged head (API-05), and review the fix against the product code it waits on (API-06). The other Round A cases still stand: IR-003 changes only that probe, and delivery reran the rest by impact on the merge.

## Current Requirement And Design Basis

Round A (REQ-001..008, AC-001..008): tests, probes, fixtures, the iOS icon set and TESTING.md follow the current product; no product source changes. Known and owned elsewhere (SR-003): large-hub L-010 stays failing (product defect, Round C, REQ-014); file-preview N-001..N-009 stay failing (journey rebuild, Round B, REQ-015) while the probe's Round A repairs (fixture load, tree rows, instance stop on every exit) hold.

## Supported Scenarios And Real Usage

- UC-001: an engineer runs the suites, probes and specs on the base; UC-002: a failing probe leaves no instance.
- The "real use" of these tests is their own run: clean environment (`env -i`), their gates, isolated data.

## Changed Behavior Summary

| Boundary | Change Type | Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| Server E2E/integration/unit test files (A1–A4, A9, A10) | Changed (tests) | IMP-A1..A4, A9, A10 | rerun independently in one clean run; include every user of the two changed shared fixtures |
| Shared fixtures `faithful-upgrade-ledger.ts` (`SERVER_OWN_PATHS`, `skipFolder`), `released-task-agent-layout-fixtures.ts` | Changed | — | users beyond the implementation's 12 files: 3 more startup-migration E2E files, `removed-skill-access-mode-history-graphql.e2e`, 3 per-migration unit tests |
| Web probes and specs (A11–A15) | Changed | IMP-A11..A15 | case-ID spec rerun; probes reused (same code, readable evidence) |
| iOS icon set (A7) | Changed | IMP-A7 | rerun `ios-icon:check` + contract check |
| TESTING.md (A3, A6, A11) | Changed | diff | review |

## Changed Surface And Boundary Classification

Tests and fixtures only; no product surface. The material risk is a test made to pass by loosening what it proves: reviewed by diff (A1, A2, A4, A10, A12, A14, A15) before running.

## Project Execution Discovery

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/test-maintenance-546`, branch `codex/test-maintenance-546`, base `0fdf69b620`, HEAD `e27015f506` (no product source change since base; server `dist` built on 2026-11-30 from the unchanged source).
- Testing guideline: `TESTING.md` (clean environment for E2E; gates in the files; "File watching on a busy Mac"; one heavy run at a time).
- Changed build-input paths: none of the build-input list (tests, probes, an asset catalog, TESTING.md) → no fresh-start build.
- Secrets: none.

## Existing Durable Coverage Inventory

| Path / Test | Validity Decision | Evidence | Action |
| --- | --- | --- | --- |
| request-origin, OT, standalone containment, restart-reminder, the startup-migration files, package-auto-refresh, studio contract, watcher unit | Still Valid (updated) | IMP-A1..A4, A9, A10; diff review | rerun (API-01) |
| other users of the changed fixtures (`collaborators-to-delegated-runs`, `append-only-message-logs`, `agent-org-units-conversion-cost` startup E2E; `removed-skill-access-mode-history-graphql.e2e`; per-migration units `task-agent-own-run-v1`, `append-only-message-logs-v1`, `delegated-copy-own-file-complete-v1`) | Still Valid by reading | not run upstream | rerun (API-01) |
| `mobile-shell-case-ids.spec.ts` | Still Valid | IMP-A11 | rerun (API-02) |
| default-collapse, large-hub, file-preview, SIR-002, IP-03, RSW-01, WEB-002 probes | Still Valid (updated) | IMP-A12..A15 | Reused |
| iOS icon checks | Still Valid | IMP-A7 | rerun (API-03) |

## Planned Cases

| Case ID | Criteria | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- |
| API-R1 | AC-006 (A12–A15) | Reused | IMP-A12, IMP-A13, IMP-A14, IMP-A15 | probe code unchanged since those runs; evidence lists the results and the expected L-010 / N-001 failures |
| API-R2 | AC-004 (A5), typechecks | Reused | IMP-A5, IMP-TC | unchanged |
| API-R3 | AC-001 | Reused | `investigation-notes.md`, `evidence/SD-verify/` | the verification table |
| API-01 | AC-002, AC-003, AC-004, AC-007 + fixture users | Existing Test | one `env -i` vitest run of the server files (gates set), then the unit/integration trio and the per-migration units | independent rerun; fixture users not run upstream |
| API-02 | AC-008 | Existing Test | `pnpm -C autobyteus-web exec vitest run tests/e2e/__tests__/mobile-shell-case-ids.spec.ts` | cheap rerun |
| API-03 | AC-005 (A7) | Existing Test | `ios-icon:check`, iOS contract check | cheap rerun |
| API-04 | REQ-002..008 (no loosening) | Review | diff review of A1, A2, A4, A10, A12, A14, A15 | the main risk of test maintenance |

- Test progress log needed: `Yes`

## Durable Coverage To Add / Update / Remove

None planned.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Follow-Up |
| --- | --- | --- | --- | --- |
| uid-0 skips | no root run here | Low | No | — |
| RR-11 | needs a pre-526 build (`RESTART_REMINDER_BASE_SERVER_DIR`) | Low (reads only the last item) | No | — |
| large-hub at 50 Teams | 12-Team seed used upstream | Low | No | — |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required: `No`
