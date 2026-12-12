# Code Review Revision Record — autobyteus-83 `turn-failure-error-and-continue`

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (Full Review); implementation handoff `IR-002` | N/A | `Fail` (Design Impact CR-002; implementation Local Fixes CR-001, CR-003, CR-004, CR-005) | CR-001, CR-002, CR-003, CR-004, CR-005 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (Targeted Delta Review); implementation handoff `IR-003` (with `SR-012` / `ARCH-REV-009`) | `Fail` (CRR-001) | `Pass`, 10/10 | CR-001..CR-005 resolved |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review of `API-REV-001` (Fail) | `Pass` (CRR-002) | `Fail` — F-1 implementation defect plus a review gap (CR-006, Local Fix); F-2 Design Impact (CR-007); API-21 pre-existing (FU-007) | CR-006, CR-007 |
| CRR-004 | `code-review-report.md` | Amendment of CRR-003 (failure-origin): the design-level root cause of the recurring Continue bugs | `Fail` (CRR-003) | `Fail` — Design Impact CR-007, CR-008; CR-006 resolved through CR-008 | CR-006, CR-008 |
| CRR-005 | `code-review-report.md` | Implementation Review, round 5 (Full Re-Audit of the server change `ab42c4f080..2ea5768bcb`); implementation handoff `IR-004` (SR-013, SR-014) | `Fail` (CRR-004) | `Fail`, 9.8/10: CR-006, CR-007, CR-008 resolved; new CR-009 (Medium, cat 10, Local Fix) | CR-006, CR-007, CR-008, CR-009 |
| CRR-006 | `code-review-report.md` | Implementation Review, round 6 (Targeted Delta Review of `2ea5768bcb..5515538c62`); implementation handoff `IR-005` | `Fail` (CRR-005) | `Pass`, 10/10 | CR-009 |
| CRR-007 | `code-review-report.md` (CRR-007 section) | API/E2E Failure-Origin Review of `API-REV-002` | `Pass` (CRR-006) | `Fail`: CR-010 (High, Design Impact), CR-011 (High, Local Fix web) | CR-010, CR-011 |
| CRR-008 | `code-review-report.md` (CRR-008 section) | Implementation Review, round 7 (Targeted Delta Review of `51558b35a8..84c86ccc0f`); `IR-006` | `Fail` (CRR-007) | `Pass`, 10/10 | CR-010, CR-011 |
| CRR-009 | `api-e2e-test-review-report.md` | Proportional test-code review after `API-REV-003` Pass | `Pass` (CRR-008) | `Pass` | — |

## Revision Entries

### CRR-001 — Round 1: the stored failure is sound; Team/Org Continue, a refused switch, a new cycle, size and dead code fail

- Canonical review report updated: `tickets/in-progress/turn-failure-error-and-continue/code-review-report.md`
- Review entry point and round: Implementation Review, round 1. The handoff message mentions earlier reviewed rounds, but no code-review result existed, and `IR-002` records the first handoff to review.
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer (`/implementation_engineer`), `implementation-handoff.md` and `implementation-revision-record.md` (`IR-002`), HEAD `4b86a3293a`, base `origin/personal` `5fb7eccc55`
- Relevant solution revision IDs: `SR-009`, `SR-010`, `SR-011` (over `SR-001`..`SR-008`)
- Relevant architecture-review revision IDs: `ARCH-REV-001`..`ARCH-REV-008`
- Relevant implementation revision IDs: `IR-001`, `IR-002`
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: `Fail`. Score 9.2/10 overall; category 1 = 7, 5 = 8, 7 = 8, 10 = 8.
- What changed in the review result and why: baseline.
  - Sound:
    - the `turn_failure` writer and reader, the SR-010 walk rows (all traced), the native order and the replay fold
    - claims for live runs and the Model Routing claim
    - the web fold, the status display and the preface
  - Failing:
    - CR-001: a not-live Team member's or Org unit's Continue is refused, because the claim reads the memory dir from the recorder, which has not attached a lazily started member.
    - CR-005: a refused switch closes the form, against UI spec TR-008.
    - CR-002: two new depth-2 module pairs around `agent-execution/turn-failures`. The design's own rule makes this a Design Impact.
    - CR-003: `root-team-run.ts` goes from 500 to 503 lines.
    - CR-004: four dead items.
  - Named residuals judged:
    - R-18 text, `seq`, the journal line, Team tail reads: accepted or rejected candidates.
    - IMP-21: pre-existing, FU-006 (urgent).
    - The compositions cycle: FU-005.
- Supported product scenario / material-premise basis changes: none. SC-01 (stopped Team member Continue) and SC-02 (refused switch) come from REQ-005/REQ-009 and the UI spec's TR-008.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (High, 1), CR-002 (Medium, 5), CR-003 (Medium, 7), CR-004 (Medium, 10), CR-005 (High, 1)
- Material score or classification changes: baseline
- Recommended recipient: `/solution_designer` (Design Impact CR-002, plus urgent follow-up FU-006). It returns the package to implementation with the Local Fixes.
- Remaining risks or uncertainty: real-stack Team-member Continue (PRB-002, AC-012 b, AC-013) is unexercised until API/E2E. Team snapshot tail reads are not measured on a large Team.
- Evidence: `evidence/code-review/CRR-001-module-graph-result.txt`, `CRR-001-module-graph.cjs`, `CRR-001-module-graph-compare.cjs`, `CRR-001-claim-not-attached.json`

### CRR-002 — Round 2: all five findings resolved; Pass

- Canonical review report updated: `tickets/in-progress/turn-failure-error-and-continue/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. The delta `929e92fa8c..2ce75157db` stays within CR-001..CR-005's files and SR-012's move. The module graph was rerun at depth 1 and 2.
- Triggering role, report path, and finding or case IDs: Implementation Engineer (`/implementation_engineer`), `implementation-handoff.md` / `implementation-revision-record.md` (`IR-003`), answering CR-001..CR-005. Product source at `e95b0a074d` (server) and `ab42c4f080` (web).
- Relevant solution revision IDs: `SR-012`
- Relevant architecture-review revision IDs: `ARCH-REV-009`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-001), 9.2/10
- Current authoritative result: `Pass`, 10/10, no `Low` findings
- What changed in the review result and why: every CRR-001 finding is verified resolved in the current code (table below). New candidates C-13..C-15 were rejected with reasons: the kept cycle is recorded in SR-012, ARCH-REV-009 and FU-005; the frame difference is ARCH-REV-009's named residual; `openTurnFailureId` now has a production reader.
- Supported product scenario / material-premise basis changes: none. SC-03 now refers to SR-012's leaf rule.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (High, cat 1) | Resolved | `IR-003`, `e95b0a074d` | `claim(runId, turnId, memoryDir)` (`turn-failure-claims.ts`); `continueTurn` passes `input.memoryDir`, the one source; Team `agent-team-stream-handler.ts:265-273` and Org `agent-org-stream-handler.ts:250-256` resolve it, null → `NOT_CONTINUABLE`; handler tests for Team and Org through the real claim over an unattached recorder (`continuationOverUnattachedRecorder`) |
| CR-002 | Open (Medium, cat 5, Design Impact) | Resolved | `SR-012`, `ARCH-REV-009`, `IR-003` | The continuation moved to `agent-collaboration/execution/services/`; `AgentRun` no longer imports the reader (`agent-run.ts:213`). Depth 1: 82 → 82 pairs; depth 2: 114 → 114 pairs; `turn-failures` imports only `domain` and `input` (`evidence/code-review/CRR-002-module-graph-result.txt`) |
| CR-003 | Open (Medium, cat 7) | Resolved | `e95b0a074d` | `root-team-run.ts` is 500 non-empty lines (duplicate import lines merged) |
| CR-004 | Open (Medium, cat 10) | Resolved | `e95b0a074d` | `failureOf?`, `AgentMemoryService.getRunDir` and the `TaskRootStatus` import were removed (grep); `openTurnFailureId` now has a production reader at `agent-run.ts:213` |
| CR-005 | Open (High, cat 1) | Resolved | `ab42c4f080` | The `pending` watcher was removed from `TurnFailureSegment.vue`; the form closes only through `watch(open)` (accept) or Cancel. `TurnFailureSegment.spec.ts` now asserts TR-008 (form open, buttons enabled, resubmit possible) and adds an accept/Cancel case |

- New or remaining finding IDs: None
- Material score or classification changes: categories 1, 5, 7 and 10 back to 10; overall 9.2 → 10
- Recommended recipient: `/api_e2e_engineer`, then an informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: Team-member and Org-unit Continue after a stop or restart, on a real stack (PRB-002, AC-012 b, AC-016 b); ARCH-REV-009's named frame difference; the CRR-001 residuals carry.
- Evidence: `evidence/code-review/CRR-002-module-graph-result.txt`, `CRR-002-module-pairs-and-cycles.cjs`

### CRR-003 — Failure-origin review of API-REV-001: a stopped Org's units cannot be continued, and their rows cannot read Error

- Canonical review report updated: `tickets/in-progress/turn-failure-error-and-continue/code-review-report.md` (new section "API/E2E Failure-Origin Review (CRR-003)"; meta and Latest Authoritative Result updated)
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer (`/api_e2e_engineer`), `api-e2e-execution-coverage-report.md`, `API-REV-001`. Failing cases: API-13 (TFC-04, 04d, 04e, 04f) and API-13b (TFC-04b). Test committed in `7b60c7b3c4`; product source `ab42c4f080`.
- Relevant solution revision IDs: `SR-006`..`SR-008` (carriers), `SR-012`
- Relevant architecture-review revision IDs: `ARCH-REV-009`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-002)
- Current authoritative result: `Fail`
- What changed in the review result and why:
  - F-1: the Org `CONTINUE_TURN` path restores the container but not the unit root. `LiveAgentRoots.placeOf` then finds no live root, so a plain Continue gives `not_accepted` and a switch gives `switch_refused` "no live run on this node holds the agent".
  - A typed message restores the unit root (`live-agent-org-container.ts:84-97`). The design names the step (design-spec:51, :286). This is an implementation defect, and an earlier review gap: CRR-002 verified the claim but not the post/switch on the Org path, and accepted a handler test with fake roots.
  - F-2: the web's Org rows read the run-status feed. For a stopped Org, the feed lists no agents (`run-own-agents-reader.ts:82-85`), so it answers `not_found`. The design's carrier for Org rows (`org-view-composition.ts`) feeds only the Org stream. Design Impact.
  - API-21: `809acffadb` is on the base. Pre-existing; FU-007.
- Supported product scenario / material-premise basis changes: SC-06 (Continue on a stopped Org's unit) and SC-07 (a stopped Org's rows read Error) added, both supported normal scenarios from REQ-004, REQ-005 and REQ-009.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved (CRR-002) | Resolved for the claim; its Org-unit scenario reopened as CR-006 | `API-REV-001` | TFC-04, 04d, 04e, 04f |
| CR-002..CR-005 | Resolved | Resolved (unaffected) | — | 13 passing built-server cases, including TFC-08 (refused switch) |

- New or remaining finding IDs: CR-006 (High, cat 1, Local Fix, implementation); CR-007 (High, cat 1, Design Impact, Solution Designer)
- Material score or classification changes: not re-scored (failure-origin round); category 1 now carries two open High findings
- Recommended recipient: `/solution_designer`, with CR-006 for the same implementation round
- Remaining risks or uncertainty: TFC-10 did not provably hit ARCH-REV-009's window (API/E2E's honest limit).

### CRR-004 — The recurring Continue bugs have one design cause: two owners for admitting, restoring and delivering an input

- Canonical review report updated: `code-review-report.md`, subsection "Design-level root cause of the recurring Continue bugs (CR-008)"
- Review entry point and round: API/E2E Failure-Origin Review, amendment of round 3
- Review scope: `N/A`
- Triggering role: the user asked me to consider whether the repeated bugs point to a design or ownership problem, rather than fixing them one by one.
- Relevant solution revision IDs: `SR-005`..`SR-012` (DS-007, `LiveAgentRoots`)
- Relevant architecture-review revision IDs: `ARCH-REV-001`..`ARCH-REV-009`
- Relevant implementation revision IDs: `IR-002`, `IR-003`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-003)
- Current authoritative result: `Fail`
- What changed in the review result and why:
  - CR-001 and CR-006 are the same structural failure. Continue hand-copies each root kind's message-path admission and restore (three handlers), then delivers through `LiveAgentRoots`. That is a global live-root lookup built for Model Routing on live runs, with a premise the user's Continue on stopped runs does not meet.
  - Recorded as CR-008 (Design Impact, category 4). CR-006 is reclassified from a separate Local Fix to "resolved through CR-008", to avoid a fix layered on a fix.
  - The same "one owner for a fact" question is raised for CR-007's carrier decision.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-006 | Open (Local Fix) | Open, to be resolved through CR-008 | CRR-003 | the three hand-copied restores: `continue-turn-command.ts:31-38`, `agent-team-stream-handler.ts:253-273`, `agent-org-stream-handler.ts:244-256`; the delivery lookup at `live-agent-roots.ts:33,42` and `live-agent-root-of.ts` |
| CR-001 | Resolved (claim) | Resolved; its class of bug is now covered by CR-008 | CRR-002 | — |

- New or remaining finding IDs: CR-006 (High, cat 1), CR-007 (High, cat 1, Design Impact), CR-008 (Medium, cat 4, Design Impact)
- Material score or classification changes: category 4 now carries CR-008; CR-006 is no longer a separate implementation Local Fix
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: whether a stopped run's message path can carry a notice-only input with a claim and a switch first is for the Solution Designer to confirm; the message path's admission may refuse some cases Continue must accept.

### CRR-005 — The redesign holds: one owner per kind of run for admit, restore and deliver; one leftover method

- Canonical review report updated: `code-review-report.md` (rewritten for this round; the CRR-003/CRR-004 failure-origin analysis stays in this record)
- Review entry point and round: Implementation Review, round 5
- Review scope: `Full Re-Audit` of `ab42c4f080..2ea5768bcb` (server only). The change reshapes DS-007, changes `continueTurn`'s interface, touches the Team message path and the feed's Org census, and spreads beyond the prior findings' files. The web, autobyteus-ts and contracts are unchanged and carry.
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md` / `implementation-revision-record.md` (`IR-004`), answering CR-006, CR-007 and CR-008
- Relevant solution revision IDs: `SR-013`, `SR-014`
- Relevant architecture-review revision IDs: `ARCH-REV-010`, `ARCH-REV-011`, `ARCH-REV-012`
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: `API-REV-001` (its five failing cases now pass unedited in the implementer's IMP-52; API/E2E reruns them as its own result)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-004)
- Current authoritative result: `Fail`, 9.8/10, one `Medium`
- What changed in the review result and why:
  - The structure CR-008 asked for is in place, checked per kind of run against the message path: the standalone manager's `postUserMessage`, the Team's `admitForInput`, the Org container's `rootOfUnit`.
  - `FailedTurnContinuation` no longer uses `LiveAgentRoots`.
  - The feed's Org census reads the Org tree's parts.
  - Known Risks 1–3 and Deviations 18–22 were judged (C-17..C-21).
  - New: `LiveAgentRoots.postNotice` / `LiveAgentRoot.postNotice` lost their only purpose and have no production caller (CR-009).
- Supported product scenario / material-premise basis changes: SC-08 (SR-014 contract) and SC-09 added.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-006 | Open (High, cat 1), to be resolved through CR-008 | Resolved | `SR-014`, `IR-004`, `2ea5768bcb` | `agent-org-stream-handler.ts`: `restoreForInput`, then `run.unitRootOf(target, { restore: true })`, then `unitInputTarget`, then `continueTurn({ target })`. `LiveAgentOrgContainer.rootOfUnit` is shared with the `post_message` command and the mentions. Handler tests for a stopped Org's agent unit and Team unit through the real binder; TFC-04/04d/04e/04f pass (IMP-52) |
| CR-007 | Open (High, cat 1, Design Impact) | Resolved | `SR-013`, `ARCH-REV-010`, `IR-004` | `createRunStatusAgentsOf` lists `RunOwnAgentsReader.orgUnitAgentsOf` (the tree rows' parts) for `agent_org`, with folders per unit root; `run-status-agents.test.ts` over real stores and a real `RunStatusService`; TFC-04b passes (IMP-52) |
| CR-008 | Open (Medium, cat 4, Design Impact) | Resolved | `SR-014`, `ARCH-REV-012`, `IR-004` | The three hand-copied restores are gone. Admit/restore per kind: `resolveRoot` (the same as `postUserMessage`), `admitForInput` (message, mentions and Continue), `unitRootOf` (command, mention and Continue). Delivery goes through the restored root (`AgentInputTarget`). `LiveAgentRoots` is used only by Model Routing (`run-events-composition.ts:121-139`) |
| CR-001..CR-005 | Resolved | Resolved (unaffected) | — | — |

- New or remaining finding IDs: CR-009 (Medium, cat 10, Local Fix, implementation)
- Material score or classification changes: categories 1 and 4 back to 10; category 10 = 8; overall 9.8
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: see the report's Residual Risks
- Evidence: `evidence/code-review/CRR-005-module-graph-result.txt`

### CRR-006 — CR-009 fixed; Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 6
- Review scope: `Targeted Delta Review`. `2ea5768bcb..5515538c62` touches only the three files of CR-009 and changes no shared interface or behavior. CRR-005's Full Re-Audit carries for everything else.
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md` / `implementation-revision-record.md` (`IR-005`), answering CR-009
- Relevant solution revision IDs: N/A (no design change)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: `IR-005`
- Relevant API/E2E revision IDs: N/A (next: the rerun of API-REV-001)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail`, 9.8 (CRR-005)
- Current authoritative result: `Pass`, 10/10
- What changed in the review result and why: CR-009 is resolved. Category 10 goes back to 10.
- Supported product scenario / material-premise basis changes: SC-09 now passes; C-22 (the dropped guard) is rejected because the guard was unreachable.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-009 | Open (Medium, cat 10) | Resolved | `IR-005`, `5515538c62` | `LiveAgentRoots.postNotice` and the `LiveAgentRoot.postNotice` member are gone. `grep -rn postNotice src` leaves only `AgentInputTarget` and the private per-kind actions in `live-agent-root-of.ts`. `liveAgentRootOf` returns a root that only switches. The post tests moved onto `agentInputTargetOf`, and `LiveAgentRoots.switchAgentRuntime` gained direct tests. IMP-62 M27..M29 are caught; IMP-60 passes 18/18 unedited |
| CR-001..CR-008 | Resolved | Resolved (unaffected) | — | — |

- New or remaining finding IDs: none
- Recommended recipient: `/api_e2e_engineer` (primary); `/implementation_engineer` (informational)
- Remaining risks or uncertainty: see the report's Residual Risks

### CRR-007 — Failure origin of API-REV-002: Org agent units are not in the agent catalog; the phone doesn't hold a collapsed Team's state

- Canonical review report updated: `code-review-report.md` (new top section "CRR-007"; CRR-006's sections kept below it)
- Review entry point and round: API/E2E Failure-Origin Review (after implementation round 6)
- Review scope: the failing cases' paths only. TFC-04h/04k: Org handler → `unitRootOf` → `StandaloneAgentRunRoot.switchAgentRuntime` → `StandaloneInPlaceRuntimeSwitch.plan/commit` → the agent catalog. MSP-83-2: `buildMobileRunListRows` → `teamRunStatus` → `runStatusStore` holds.
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (`API-REV-002`). Cases: API-13f TFC-04h, TFC-04k; API-30b MSP-83-2; and the Org-row ambiguity of MSP-83-3
- Relevant solution revision IDs: `SR-008`, `SR-013`, `SR-014`
- Relevant architecture-review revision IDs: `ARCH-REV-012`
- Relevant implementation revision IDs: `IR-005`
- Relevant API/E2E revision IDs: `API-REV-002`
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass`, 10/10 (CRR-006)
- Current authoritative result: `Fail`. Two High findings in category 1. Classification: `Design Impact` (CR-010) plus an implementation `Local Fix` (CR-011).
- What changed in the review result and why:
  - CR-010: a contained Org agent unit has no agent-catalog row (`agent-run-provisioning-service.ts:135-136`). The in-place switch requires one (`standalone-in-place-runtime-switch.ts:92-93`; commit `cataloged`). Since 646, Model Routing has had the same refusal for Org units.
  - CR-011: the phone holds run states only for unfolded trees (`useMobileRunTree.ts:59-67`). A collapsed Team row has no state and reads Stopped (`workspaceHistoryTeamBranchStatus.ts:41-46`).
  - Both are pre-existing mechanisms that block in-scope acceptance criteria (REQ-009 and REQ-004), so both belong to this ticket.
  - The recurring cause: three of the last four defects come from a contained `StandaloneAgentRunRoot` hitting a source that only knows top-level runs.
  - Review gaps admitted:
    - CR-010: CRR-005 stopped its trace at the root and accepted a double of `root.switchAgentRuntime`.
    - CR-011: CRR-001/002 never traced the phone's collapsed Team row back to its hold.
- Supported product scenario / material-premise basis changes:
  - The SR-014 walk's premise "switch on that unit root" is unfounded (CR-010).
  - The SR-008 walk line 783 premise, that the phone's collapsed Team row has a feed state, fails because the row is not held (CR-011).
  - Whether the Org row should show Error goes to the Solution Designer (the desktop and the phone both show Running/Stopped).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001..CR-009 | Resolved | Resolved | — | TFC-04, 04b, 04d, 04e, 04f, 04i, 04j and 13 pass in API-REV-002 |

- New or remaining finding IDs: CR-010 (High, Design Impact), CR-011 (High, Local Fix)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: a delegated run's Switch and continue was not run (by code it has a catalog row). The Org row's status is ambiguous.

### CRR-008 — CR-010 and CR-011 fixed; the Org row reads Error (DEC-021); Pass

- Canonical review report updated: `code-review-report.md` (CRR-008 section at the top)
- Review entry point and round: Implementation Review, round 7
- Review scope: `Targeted Delta Review`. Only the files of CR-010, CR-011 and DEC-021 changed, and no shared wire or stored shape changed.
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md` / `implementation-revision-record.md` (`IR-006`)
- Relevant solution revision IDs: `SR-015` (`DEC-021` B)
- Relevant architecture-review revision IDs: `ARCH-REV-013`
- Relevant implementation revision IDs: `IR-006`
- Relevant API/E2E revision IDs: `API-REV-002` (the next round reruns TFC-04h, 04k, MSP-83-2 and 83-3, plus Model Routing on an Org unit)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-007)
- Current authoritative result: `Pass`, 10/10
- What changed in the review result and why:
  - The contained unit's standing comes from its Org through one `standingOf`, used by `plan()` and the commit. Traced end to end for each kind of root, with a test that has no double on the chain.
  - The phone holds every listed run, by the desktop's rule.
  - The Org row applies the shared Team/Org display rule.
- Supported product scenario / material-premise basis changes: SR-015's walk was verified in the code. DEC-021 (B) adds the Org row's Error.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-010 | Open (High, Design Impact) | Resolved | `SR-015`, `ARCH-REV-013`, `IR-006`, `84c86ccc0f` | `standingOf` (`agent-run-history-catalog-service.ts:124-133`) feeds `plan()` and the commit. Production wiring is at `process-run-supervisor.ts:204-205, 287-291`. No queue re-entry. `org-unit-runtime-switch.test.ts` runs the real chain. IMP-73: TFC-04h and 04k pass |
| CR-011 | Open (High, Local Fix) | Resolved | `IR-006` | `useMobileRunTree.ts:54-56` holds every shown run; the feed counts holders; `useMobileRunTreeHolds.spec.ts`. IMP-74: MSP-83-2 passes |
| CR-001..CR-009 | Resolved | Resolved | — | — |

- New or remaining finding IDs: none
- Recommended recipient: `/api_e2e_engineer` (primary); `/implementation_engineer` (informational)
- Remaining risks or uncertainty: see the report's CRR-008 Residual risks

### CRR-009 — Test-code review after API-REV-003: Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: the eight durable test paths API/E2E added or changed in `7b60c7b3c4`, `8001605b71` and `4c7acb67c6`:
  - the built-server TFC suite
  - the phone module and its wiring
  - TF-D-07
  - LT90-E2E-003, MH-01 and RS-10
  - the scripted Codex fixture
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (`API-REV-003`, Pass, 95%)
- Relevant solution revision IDs: `SR-015`
- Relevant architecture-review revision IDs: `ARCH-REV-013`
- Relevant implementation revision IDs: `IR-006`
- Relevant API/E2E revision IDs: `API-REV-003`
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-008, source)
- Current authoritative result: `Pass` (test code)
- What changed in the review result and why: all nine proportional checks pass, with no findings.
  - The rewritten assertions match the approved behavior; MH-01 is stricter than before.
  - The deferred checks are asserted.
  - Gated skips have reasons.
  - One observation, not a finding: TFC-18 reads the feed once per state.
- New or remaining finding IDs: none
- Recommended recipient: `/delivery_engineer`
