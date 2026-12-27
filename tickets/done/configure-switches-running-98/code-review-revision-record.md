# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, IR-002 | N/A | Fail (`Design Impact`) | CR-001, CR-002, CR-003 |
| CRR-002 | `code-review-report.md` | Implementation Review, IR-003 | Fail | Pass | CR-001, CR-002, CR-003 (resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review, API-REV-001 | Pass | Fail (`Design Impact`) | CR-004, CR-005, CR-006 |
| CRR-004 | `code-review-report.md` | Implementation Review, IR-004 | Fail | Fail (`Local Fix`) | CR-004, CR-005, CR-006 (resolved); CR-007, CR-008 |
| CRR-005 | `code-review-report.md` | Implementation Review, IR-005 | Fail | Pass | CR-007, CR-008 (resolved) |
| CRR-006 | `code-review-report.md` | Implementation Review, IR-006 | Pass | Pass | CR-009, CR-010 |
| CRR-007 | `code-review-report.md` | Implementation Review, IR-007 (merge) | Pass | Pass | CR-009, CR-010 (resolved) |
| CRR-008 | `api-e2e-test-review-report.md` | API/E2E test-code review, API-REV-004 | Pass (source, CRR-007) | Pass | None |

## Revision Entries

### CRR-001 — first source review

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`, IR-002
- Relevant solution revision IDs: SR-008
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `N/A`
- Current authoritative result: `Fail`, 9.5/10
- What changed in the review result and why: first result. A pick in a team's chat does not reach Configure while another member's model cannot be used (CR-001, shown by a probe).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

`None`

- New or remaining finding IDs: CR-001 (`High`), CR-002 (`Medium`), CR-003 (`Low`); follow-up FU-003
- Material score or classification changes: `N/A`
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: live runtimes not run; `CONV-03` failed once without a known cause

### CRR-002 — the three findings are resolved

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`, IR-003
- Relevant solution revision IDs: SR-009
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-001)
- Current authoritative result: `Pass`, 10/10
- What changed in the review result and why: a pick is saved whatever the other models do; one launch type; the test plan names every changed test.
- Supported product scenario / material-premise basis changes: S-1 made precise: the refusal needed an AutoByteus that was started while the model server was off. Still ordinary use.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open, High | Resolved | SR-009, ARCH-REV-007, IR-003 | `application-launch-save-service.ts` passes `requireUsableModels: picked === null`; the argument of `upsertOverride` is required, so no caller skips the check unnoticed. What still runs for a pick (entry, package values, override shape) asks no model. SR-009 checks no model rather than the picked one, as I had suggested; its reason holds: the switch has just checked it. New unit cases and SV-06: failed before (IMP-27), pass after (IMP-28, IMP-29) |
| CR-002 | Open, Medium | Resolved | SR-009, IR-003 | Neither type exists any more; the SDK's `ApplicationAgentModelChoice` is used in all four files; no new edge between modules |
| CR-003 | Open, Low | Resolved | IR-003 | Both rows, and four smaller ones, in the Test Impact Plan |

- New or remaining finding IDs: none
- Material score or classification changes: category 1: 7 to 10; category 2: 8 to 10; category 11: 9.5 to 10; overall 9.5 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: live runtimes not run; `CONV-03` failed once without a known cause

### CRR-003 — three failures of API/E2E round 1 come from the design

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; `API-23`, `API-23b` (F-1), `API-32` (F-2), `API-08` S3 (F-3)
- Relevant solution revision IDs: SR-009
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass` (CRR-002)
- Current authoritative result: `Fail`
- What changed in the review result and why: all three failures are real and in ordinary use. In each the design relied on existing code that behaves otherwise: the chat closes its connection after a pick, a Codex background command is not counted, and a conversation nobody has spoken in is handed over. All three could have been read in the code in rounds 1 and 2.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001, CR-002, CR-003 | Resolved | Resolved | IR-003 | Not touched by the failures; `API-14` (SV-06) passes for CR-001 |

- New or remaining finding IDs: CR-004, CR-005, CR-006 (all `High`)
- Material score or classification changes: category 1 from 10 to 7; `Design Impact`
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: a node stop once printed an incomplete shutdown, cause not known; `API-12` and `API-37` still to run

### CRR-004 — the failures are fixed; the merge left dead code

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Full Re-Audit`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`, IR-004
- Relevant solution revision IDs: SR-010 to SR-013
- Relevant architecture-review revision IDs: ARCH-REV-009, ARCH-REV-011
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-003)
- Current authoritative result: `Fail`, 9.8/10
- What changed in the review result and why: the three behavior findings are resolved. The merge of autobyteus-87 brought back a branch of `endRun` that no caller reaches any more (CR-007), and one comment names the old owner (CR-008).
- Supported product scenario / material-premise basis changes: MP-8 and MP-9 of the design review confirmed

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001, CR-002, CR-003 | Resolved | Resolved | IR-003 | Not undone by the merge |
| CR-004 | Open, High | Resolved | SR-010, ARCH-REV-009, IR-004 | `agent-chat.ts` `followSwitched`: after a pick and after a Continue the page is read, and the chat connects unless it says ended; a refused connection is read once and not tried in a loop. `API-23` and `API-23b` pass in the real page (IMP-42). Applications on the released SDK keep the gap: stated in REQ-007 and DEC-015 |
| CR-005 | Open, High | Resolved | SR-010, SR-011, ARCH-REV-009, IR-004 | `application-waiting-switches.ts` asks the live run after the comparison and before any stop, for an agent and a member; only a `running` row or no answer holds the switch, and an ended command reads as `completed`, `failed` or `unknown`, none of which does. SV-08 failed before and passes after (IMP-32) |
| CR-006 | Open, High | Resolved | SR-010, ARCH-REV-009, IR-004 | `activateStarted` asks once, before the switch and the restore; the commit of the plain start removes the pending switch. `API-08` passes 17 of 17 (IMP-42) |

- New or remaining finding IDs: CR-007 (`Medium`), CR-008 (`Low`); follow-up FU-011
- Material score or classification changes: category 1 from 7 to 10; category 10 from 10 to 8; `Local Fix`
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: a real Codex command holding a switch was not run; `API-12` and `API-37` still to run

### CRR-005 — the leftovers are gone

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 5
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`, IR-005
- Relevant solution revision IDs: SR-013
- Relevant architecture-review revision IDs: ARCH-REV-011
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-004)
- Current authoritative result: `Pass`, 10/10
- What changed in the review result and why: one commit, `c48826b71c`, removes the dead branch and corrects the comment. It also removes two unused names in files this ticket touches; both removals are right and change no behavior.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 to CR-006 | Resolved | Resolved | IR-003, IR-004 | Not touched by `c48826b71c` |
| CR-007 | Open, Medium | Resolved | IR-005 | `endRun` takes a prepared end only; both checks are gone; the handoff's row is corrected. Typecheck and the service's 102 tests pass (IMP-44) |
| CR-008 | Open, Low | Resolved | IR-005 | The comment names `ApplicationWaitingSwitches` |

- New or remaining finding IDs: none
- Material score or classification changes: category 10 from 8 to 10
- Recommended recipient: `/api_e2e_engineer`; `/implementation_engineer` informed
- Remaining risks or uncertainty: as CRR-004

### CRR-006 — sixth source review, on the changed design

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 6
- Review scope: `Full Re-Audit`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`, IR-006
- Relevant solution revision IDs: SR-014 to SR-017
- Relevant architecture-review revision IDs: ARCH-REV-012 to ARCH-REV-015
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-001 (its round 2 was stopped by the change of requirements)
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass` (CRR-005), for the replaced design
- Current authoritative result: `Pass`, 9.9/10
- What changed in the review result and why: a Save stops a working agent, switches it and tells it to go on; the stored switch, the waiting and the way back are gone. Every use case was traced again. The removal is complete but for four texts
- Supported product scenario / material-premise basis changes: UC-007 withdrawn; UC-003 and UC-006 as changed by the user (DEC-001, DEC-011)

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved | Resolved | IR-006 | `savePick` still saves without the model check; `application-picked-model-save.test.ts` runs the real configuration service |
| CR-002, CR-003 | Resolved | Resolved | IR-006 | One launch type; CR-003's kind came back with other files as CR-010 |
| CR-004, CR-006 | Resolved | Resolved | IR-006 | `agent-chat.ts` and `activateStarted` not touched |
| CR-005 | Resolved | Resolved, by another rule | SR-014, IR-006 | A Codex command counts as work (`runWorkOf`); it ends with the stop and the agent is told (SV-08) |
| CR-007, CR-008 | Resolved | Resolved | IR-006 | `endRun` unchanged; the store of CR-008 is removed |

- New or remaining finding IDs: CR-009 (`Low`), CR-010 (`Low`)
- Material score or classification changes: categories 10 and 11 from 10 to 9.5
- Recommended recipient: `/api_e2e_engineer`; `/implementation_engineer` informed
- Remaining risks or uncertainty: the report's Residual Risks; first the merge with autobyteus-979 and the secret gate

### CRR-007 — the merge of `origin/personal`, and the two Low findings

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 7
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`, IR-007; CR-009, CR-010
- Relevant solution revision IDs: SR-017
- Relevant architecture-review revision IDs: ARCH-REV-015
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-003 (Pass, before the merge)
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass` (CRR-006)
- Current authoritative result: `Pass`, 10/10
- What changed in the review result and why: the merge keeps the behavior of both sides; both findings are closed; the secret gate passes
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-009 | Open (`Low`) | Resolved | IR-007 | `edfc3dd529`, the four places; a search for the removed behavior's sentences finds no other |
| CR-010 | Open (`Low`) | Resolved | IR-007 | The six files have their rows in the Test Impact Plan |

- New or remaining finding IDs: none
- Material score or classification changes: categories 10 and 11 from 9.5 to 10
- Recommended recipient: `/api_e2e_engineer`; `/implementation_engineer` informed
- Remaining risks or uncertainty: the report's Residual Risks; the test-code review of API/E2E's rounds 1 to 3 is still due

### CRR-008 — first review of API/E2E's durable tests

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: the six durable test files API/E2E changed in its rounds 1 to 3
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`, API-REV-004
- Relevant solution revision IDs: SR-016, SR-017
- Relevant architecture-review revision IDs: ARCH-REV-015
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-001 to API-REV-004
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: none for tests; source review `Pass` (CRR-007)
- Current authoritative result: `Pass`
- What changed in the review result and why: first result for the durable tests
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: API/E2E's residual risks; the Solution Designer's hold on push, merge and release
