# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-001 | N/A | Fail (Local Fix) | CR-001, CR-002, CR-003 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 / IR-002 | Fail (Local Fix) | Pass | CR-001, CR-002, CR-003 (resolved) |
| CRR-003 | `code-review-report.md` | Implementation Review, round 3 / code-reviewer skill update `6050a4c` (user request) | Pass | Fail (Design Impact) | CR-004 (new) |
| CRR-004 | `code-review-report.md` | Implementation Review, round 4 / IR-003 (SR-011), skill `6315efa` | Fail (Design Impact) | Fail (Local Fix) | CR-004 (resolved), CR-005 (new) |
| CRR-005 | `code-review-report.md` | Implementation Review, round 5 / IR-004 | Fail (Local Fix) | Pass | CR-005 (resolved) |

## Revision Entries

### CRR-001 — Full review of IR-001: one run machinery, application run deletion, studio observation

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001; commits `a32722eb86`, `876021724b`, `d8cabc0fef`, `29015e6148`, `37b41a4894`; Lead Radar `932b5ca`)
- Relevant solution revision IDs: `SR-010`
- Relevant architecture-review revision IDs: `ARCH-REV-008`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: `Fail`, overall 9.6/10. Runtime Correctness, Follows The Design, Real Dependencies, and Tests And API/E2E Readiness 10; Code Quality 9.5; Cleanup 8.
- What changed in the review result and why: this is the baseline. Every use case traces correctly from its real entry, the code follows the design's owners and planned dependency graph, and both recorded deviations hold. Cleanup fails on CR-002: the change removed the last live callers of the published-artifact store getters and left them, with the dead projection-service getter (FU-007) and test-only constructor defaults, in modules it touches.
- Supported product scenario / material-premise basis changes: none. Candidates C-04…C-11 were rejected (see the report).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (Low, category 4), CR-002 (Medium, category 5), CR-003 (Low, category 5)
- Material score or classification changes: N/A (baseline); `Local Fix`
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: real-node coverage for API/E2E after the fix round (report, Residual Risks). FU-007 moved into this ticket as part of CR-002.

### CRR-002 — Targeted delta review of IR-002: CR-001…CR-003 resolved

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. Fix commit `e7ebf6a440` stays within the files and behavior of CR-001…CR-003. No spine, production interface or data shape changed, and the projection service's one production construction already passed all four options.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-002), evidence `evidence/IMP-11-crr-001-fixes.txt`; commits `e7ebf6a440`, `ca10be1a79`
- Relevant solution revision IDs: `SR-010`
- Relevant architecture-review revision IDs: `ARCH-REV-008`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-001), overall 9.6
- Current authoritative result: `Pass`, overall 10; every category at 10
- What changed in the review result and why: all three findings are fixed and verified in the diff and by `git grep`. Categories 4 and 5 were re-scored; 1, 2, 3 and 6 are carried from CRR-001.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Low) | Resolved | IR-002, `e7ebf6a440` | The orphaned comment is removed from `agent-run-history-service.ts` (diff). |
| CR-002 | Open (Medium) | Resolved | IR-002, `e7ebf6a440` | `getPublishedArtifactProjectionService`, `getPublishedArtifactProjectionStore`, `getPublishedArtifactSnapshotStore` and their caches are removed. The projection service's four options are required, with type-only imports. `git grep` outside `tickets` finds none of the names. `getAgentRunMetadataService` keeps three other production callers. The publication test passes its own `AgentRunMetadataService`. IMP-11: typecheck PASS, 2,504 tests passed. FU-007 is done here. |
| CR-003 | Open (Low) | Resolved | IR-002, `e7ebf6a440` | The `application_orchestration.md` scope and shutdown paragraphs now match `application-execution-scope.ts` (l.132-139, l.214-225). `ProcessRunSupervisor` replaces the old name in `application_engine.md`, `standalone_agent_run_root.md`, `DESIGN.md` and two test comments. `git grep -i` of the old names finds hits only in `tickets` and the history record `docs/design-cases.md`. |

- New or remaining finding IDs: none
- Material score or classification changes: Code Quality 9.5 → 10, Cleanup 8 → 10, overall 9.6 → 10; no classification (Pass)
- Recommended recipient: API/E2E engineer, then an informational note to the implementation engineer
- Remaining risks or uncertainty: the real-node coverage listed in the report's Residual Risks

### CRR-003 — Re-audit under the updated skill: eleven categories, module graph comparison

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/code-review-report.md`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Full Re-Audit` under skill `6050a4c`. No code changed since CRR-002 (code HEAD `e7ebf6a440`). Every check is re-mapped to the eleven categories, and the dependency category is redone with the base-vs-branch module graph the updated skill requires.
- Triggering role, report path, and finding or case IDs: the user asked for a re-check after the code-reviewer skill update (`autobyteus-agents` `6050a4c`, 2026-12-09 12:00 UTC). CRR-001 and CRR-002 had used `fd011e6`.
- Relevant solution revision IDs: `SR-010` (Dependency Rules rows 426, 428-429)
- Relevant architecture-review revision IDs: `ARCH-REV-008`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-002), overall 10 on six categories
- Current authoritative result: `Fail`, overall 9.8 on eleven categories. Dependency Graph And Direction is 8; every other category is 10.
- What changed in the review result and why:
  - The module graph comparison (`evidence/CRR-003-module-graph-diff.txt`) shows the change creates one new two-way module pair, `application-orchestration` ↔ `run-history` (CR-004).
  - The back edge is one import of a projector that parses a contracts-owned shape and sits in orchestration (Case 12).
  - Rounds 1-2 relied on rule-based boundary tests and a trace of the changed files' imports, which cannot show a new pair.
- Supported product scenario / material-premise basis changes: none; candidates C-12 (promoted) and C-13 (rejected) added

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved | Resolved (category 8 under the new scorecard) | CRR-002 | unchanged code |
| CR-002 | Resolved | Resolved (category 10) | CRR-002 | unchanged code |
| CR-003 | Resolved | Resolved (category 10) | CRR-002 | unchanged code |

- New or remaining finding IDs: CR-004 (Medium, category 5)
- Material score or classification changes: the scorecard moves to eleven categories; Dependency Graph And Direction 10 → 8; `Design Impact`
- Recommended recipient: Solution Designer. API/E2E and the implementation engineer are told the CRR-002 Pass is superseded.
- Remaining risks or uncertainty: none beyond the report's Residual Risks. The rest of the module graph matches the plan: three new edges, seven removed, and no module entering or leaving the existing strongly connected set.

### CRR-004 — IR-003 resolves CR-004; the updated table-ownership rule finds CR-005

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review` of `6760481505` (one file move, eight importers, two boundary tests). The skill's new rules in `6315efa` (dependencies static imports show; one owner per table) were applied to everything the change adds.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-003), `evidence/IMP-12-sr-011-move.txt`; commits `6760481505`, `d8e1abfa8e`
- Relevant solution revision IDs: `SR-011`
- Relevant architecture-review revision IDs: `ARCH-REV-009`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-003), overall 9.8; Dependency Graph And Direction 8
- Current authoritative result: `Fail`, overall 9.8; Ownership Clarity And Boundary Encapsulation 8; every other category 10
- What changed in the review result and why:
  - CR-004 is resolved: against the base there is no new two-way pair and one fewer pair overall (`evidence/CRR-004-module-graph-diff.txt`).
  - The updated Principle 13 (`6315efa`) makes a second writer of a table a finding: `deleteBinding` deletes the journal store's rows with its own SQL and table check (CR-005).
  - Pre-existing items found under the new rules go to follow-ups: FU-008, FU-009, and FU-006's evidence.
- Supported product scenario / material-premise basis changes: none; candidates C-14…C-17 added

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-004 | Open (Medium) | Resolved | SR-011, IR-003, `6760481505` | The projector and key moved to `agent-execution/domain/application-execution-context.ts` (imports only the contracts package); the module graph has no `run-history`, `agent-execution` or `agent-team-execution` → `application-orchestration` edge, and no new two-way pair against the base; the boundary tests forbid all three outright (IMP-12 mutations) |
| CR-001…CR-003 | Resolved | Resolved | CRR-002 | unchanged code |

- New or remaining finding IDs: CR-005 (Medium, category 4)
- Material score or classification changes: Dependency Graph And Direction 8 → 10; Ownership Clarity And Boundary Encapsulation 10 → 8; `Local Fix`
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: the C-14 candidate (two live-ownership rules), which I had mentioned to the user as a possible CR-005, is judged a follow-up under ticket-scope (no use case of this ticket reads it) and recorded in FU-006's evidence

### CRR-005 — IR-004 resolves CR-005: the journal's owner deletes its own rows

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/code-review-report.md`
- Review entry point and round: Implementation Review, round 5
- Review scope: `Targeted Delta Review` of `db89ac26d3` (four files: the journal store, the binding store, a new unit test, one doc paragraph); skill unchanged at `6315efa`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-004), `evidence/IMP-13-crr-004-journal-owner.txt`; commits `db89ac26d3`, `205feeb698`
- Relevant solution revision IDs: `SR-011`
- Relevant architecture-review revision IDs: `ARCH-REV-009`
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-004), overall 9.8
- Current authoritative result: `Pass`, overall 10; all eleven categories at 10
- What changed in the review result and why: the journal store exports `deleteLaunchRequestJournalEvents(db, launchRequestId)` behind its own initialization check; `deleteBinding` calls it in its transaction; the binding store's copy of the table check and its journal SQL are gone. The import is one-way inside `application-orchestration/stores`, so the module graph is unchanged from CRR-004.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-005 | Open (Medium) | Resolved | IR-004, `db89ac26d3` | The diff; `grep -rln __autobyteus_execution_event_journal src` finds only the journal store and a frozen migration copy. The new test covers the absent journal, a scoped delete, a rolled-back caller and a repeat, and cleans its temp folder. IMP-13: the mutation fails 2 tests; 19/19 targeted and 222/222 suite tests pass; typecheck PASS. |
| CR-001…CR-004 | Resolved | Resolved | CRR-002, CRR-004 | unchanged |

- New or remaining finding IDs: none
- Material score or classification changes: Ownership Clarity And Boundary Encapsulation 8 → 10; overall 9.8 → 10; no classification (Pass)
- Recommended recipient: API/E2E engineer, then an informational note to the implementation engineer
- Remaining risks or uncertainty: the real-node coverage in the report's Residual Risks

### CRR-006 — Test-code review of API-REV-001: three test fixes

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: the five durable test paths of API-REV-001 (platform `d95b2799c5` and earlier; Lead Radar `f14f698` on `932b5ca`); skill at `a36a1c9`
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-001; ARD-01…04, AOC-01…04, API-80-01/02/03/05/06/07, UI-80-01/02)
- Relevant solution revision IDs: `SR-011`
- Relevant architecture-review revision IDs: `ARCH-REV-009`
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-005, implementation review)
- Current authoritative result: `Fail` (test-code review)
- What changed in the review result and why: three test assertions don't prove what they claim. ARD-03's `toContain("running")` also matches the field name `background_tasks_running`, so it passes on an offline member (TR-003). API-80-06 accepts any error body as the node's refusal (TR-001). ARD-01 and ARD-02 check "no feed publish" with no settle time (TR-004).
- Supported product scenario / material-premise basis changes: none

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-003 | New | Open (Medium) | API-REV-001, `d95b2799c5` | `application-run-deletion.e2e.test.ts:355-358`; `evidence/ARD-01-04-application-run-deletion.txt:151-158` (offline frames contain `background_tasks_running`) |
| TR-001 | New | Open (Low) | API-REV-001, Lead Radar `f14f698` | `search-deletion.e2e.test.ts:345-346`; `evidence/API-80-06-refusal-and-retry.txt` |
| TR-004 | New | Open (Low) | API-REV-001 | `application-run-deletion.e2e.test.ts:316, 345` |

- New or remaining finding IDs: TR-001, TR-003, TR-004 (all `Local Fix`, test code)
- Material score or classification changes: N/A (the test review has no scorecard)
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty: none beyond the execution report's. The doc-paragraph candidate was rejected; it is already covered by FU-011

### CRR-007 — Test-code review round 2 (API-REV-002): TR-001, TR-003, TR-004 resolved

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E Test-Code Review, round 2
- Review scope: the round-2 test diff only: platform `d95b2799c5..5d4ed954e3` (one test file, +16/-3; nothing else outside `tickets/`) and Lead Radar `f14f698..961567b` (one test file, +2/-1); skill at `a36a1c9`
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` round 2, `api-e2e-revision-record.md` (API-REV-002), `evidence/R2-ARD-01-03-API-80-06-rerun.txt`
- Relevant solution revision IDs: `SR-011`
- Relevant architecture-review revision IDs: `ARCH-REV-009`
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: `API-REV-001`, `API-REV-002`
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-006)
- Current authoritative result: `Pass`
- What changed in the review result and why: ARD-03 now reads the member's own status field and waits for it, with no fixed sleep. API-80-06 now requires the refusal to name the held run. ARD-01 and ARD-02 now settle before checking that nothing was published.
- Supported product scenario / material-premise basis changes: none

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-003 | Open (Medium) | Resolved | API-REV-002, `5d4ed954e3` | diff; receipt l.19 `"status": "running"`; ARD-01…03 3 passed, twice |
| TR-001 | Open (Low) | Resolved | API-REV-002, Lead Radar `961567b` | diff; receipt l.25; API-80-06 1 passed under setpriv |
| TR-004 | Open (Low) | Resolved | API-REV-002, `5d4ed954e3` | diff (`sleep(1_500)` at both checks) |

- New or remaining finding IDs: none
- Material score or classification changes: N/A (the test review has no scorecard)
- Recommended recipient: Delivery engineer
- Remaining risks or uncertainty: the execution report's residual risks; open follow-ups FU-001…FU-014 are as recorded in `follow-ups.md`
