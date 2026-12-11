# Code Review Report — autobyteus-83 `turn-failure-error-and-continue`

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (REQ-001..REQ-011, UC-001..UC-015, AC-001..AC-017, DEC-001..DEC-020)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-001..SR-012; SR-012 "the reader is a leaf, the continuation sits with the roots" is authoritative where it differs from the earlier Dependency Rules)
- Supplemental Task Artifacts Reviewed As Context: Product UI/UX spec `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (UXJ-003, UXJ-005, TR-007, TR-008); `follow-ups.md` (FU-001..FU-006); `product-design-request.md`
- Relevant Solution Revision IDs: `SR-009`..`SR-012` (over `SR-001`..`SR-008`)
- Design Review Report Reviewed As Context: `design-review-report.md` (`ARCH-REV-009` Pass on `SR-012`)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-001`..`ARCH-REV-009`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-003)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`, `IR-002`, `IR-003`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: `2`
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1):
  - `git diff --stat 929e92fa8c..2ce75157db` (CRR-001's commit to IR-003's head) changes only:
    - the files of CR-001..CR-005
    - SR-012's move of `failed-turn-continuation.ts` into `agent-collaboration/execution/services/`; its five importers change only their import path
    - `AgentRun`'s flag source (SR-012)
    - tests
    - the web demo (the refused-switch state)
    - docs
  - No shared data shape or wire contract changed. `TurnFailureClaims.claim` gains a `memoryDir` parameter; its only caller is `FailedTurnContinuation`.
  - autobyteus-ts and the contract packages are unchanged since `aa64de5dba`.
  - Every structural check that the delta touches was rerun, including the module graph at depth 1 and 2. The other checks carry from CRR-001.
- Trigger: implementation handoff `IR-003` from `/implementation_engineer`, answering CRR-001 and ARCH-REV-009 (SR-012); HEAD `2ce75157db`; product source last changed in `e95b0a074d` (server) and `ab42c4f080` (web); base `origin/personal` `5fb7eccc55`
- Prior Review Round Reviewed: `1` (CRR-001, Fail)
- Latest Authoritative Round: `2`
- Coverage Investigation / Execution Coverage / API/E2E Revision Record / Delivery Revision Record: N/A (implementation review)
- Failing Case IDs / Exact Failing Commands / Failure Evidence Paths: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none (unchanged from CRR-001).

## Review Scope

- Changed implementation and behavior reviewed (round 2 delta):
  - CR-001: `TurnFailureClaims.claim(runId, turnId, memoryDir)` now gets the directory from `FailedTurnContinuation.continueTurn(input.memoryDir)`. The three handlers resolve that directory: the standalone run's config, `RootTeamRun.memberMemoryDirOf`, and the Org's `memberMemoryDir`. Each answers `not_continuable` when the directory is null.
  - CR-002 / SR-012: `failed-turn-continuation.ts` moved to `agent-collaboration/execution/services/`. `AgentRun.lastTurnFailedOf` reads its own lifecycle state and no longer imports the reader.
  - CR-003: imports merged in `root-team-run.ts`.
  - CR-004: removals.
  - CR-005: the `pending` watcher in `TurnFailureSegment.vue` was removed; the spec was corrected and a new case added.
- Files / areas reviewed: the files above; their tests (`turn-failure-claims.test.ts`, `failed-turn-continuation.test.ts`, `agent-run.test.ts`, `agent-team-stream-handler.test.ts`, `agent-org-stream-handler.test.ts`, `continue-notice.test.ts`, `tests/helpers/turn-failure-fakes.ts`, `TurnFailureSegment.spec.ts`); the module graph; docs for the stale continuation path.
- Round 1 scope (CRR-001, Full Review), carried for unaffected areas:
  - the writer and reader in autobyteus-ts and the server
  - the SR-010 walk rows
  - native order
  - replay
  - the Model Routing claim
  - the preface rule
  - the web fold, status display and picker
- Explicit exclusions: generated GraphQL and contract `dist` files; locale catalogs beyond the keys the card uses; the web demo's scripted refusal (demo-only data).

## Use Cases And Behavior Basis

- Approved requirements basis understood: unchanged from CRR-001.
- Design spec's use cases and production paths verified against the implementation: DS-007 retraced after the fix:
  - Team: `continueMemberTurn` → restore root → `memberMemoryDirOf` → `continueTurn` → `claim(…, memoryDir)` → `turnFailureStateOf(memoryDir)`. No recorder state is needed.
  - Org: the same, through `memberMemoryDir`.
  - Standalone: unchanged.
  - `claimOpen` (Model Routing, live run) still asks the recorder, which is right for a live agent.
  - SR-012's `AgentRun` flag: `offline` → `openTurnFailureId !== null`; otherwise `status === "error"`. `openFailureTurnId` is set by the failure (`declareTurnFailure`), restored at attach (`restoreOpenTurnFailure`), and cleared when a newer turn starts (`agent-turn-lifecycle-state.ts:365-368`).
- Design review report and round confirmed: `ARCH-REV-009` Pass on `SR-012`.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none. ARCH-REV-009 names one possible difference: `AgentRun`'s offline frame and the not-live carriers can disagree only for a turn stopped before it wrote any record. It is recorded under Residual Risks.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001, UC-002 | Confirmed (carried from CRR-001) | — | — |
| UC-003 | Confirmed (carried) | — | — |
| UC-004, UC-005 | Confirmed | standalone: `continue-turn-command.ts` → `activated.run.config.memoryDir`. Team: `agent-team-stream-handler.ts:265-273` (`memberMemoryDirOf`, null → `NOT_CONTINUABLE`). Org: `agent-org-stream-handler.ts:250-256`. Claim: `turn-failure-claims.ts` `claim(runId, turnId, memoryDir)`. Tests through the real claim with nothing attached to the recorder: `agent-team-stream-handler.test.ts` and `agent-org-stream-handler.test.ts` (second click `already_continued`, `postNotice` once, recorder still unattached), and `turn-failure-claims.test.ts` | — |
| UC-007 (Error status) | Confirmed | `AgentRun.lastTurnFailedOf` (`agent-run.ts:213`), from lifecycle state; `agent-run.test.ts` three new cases | — |
| UC-009, UC-010 | Confirmed (carried) | `claimOpen` unchanged | — |
| UC-011, UC-012 | Confirmed (carried) | — | — |
| UC-013 | Confirmed | continuation unchanged apart from the directory source. Web: the form closes only through `watch(open)` (accept → `continued`) or Cancel (`TurnFailureSegment.vue:141-150`). `TurnFailureSegment.spec.ts` asserts that the form stays open on `switch_refused`, with the buttons enabled and a resubmit possible, and closes on accept and on Cancel | — |
| UC-014, UC-015 | Confirmed (carried) | — | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Entry Surface | Shape | Forward Production Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-01 | REQ-005, REQ-009, UC-004, UC-005, UC-013, AC-012 (b), AC-013 | User | the user | continue a Team member's failed turn after the Team was stopped or the server restarted (PRB-002) | card Continue / Switch and continue in the Team view | Normal | `CONTINUE_TURN` → `continueMemberTurn` → `restoreForInput` → `memberMemoryDirOf` → `continueTurn` → `claim(…, memoryDir)` | the turn continues | REQ-005, REQ-009; PRB-002 | Supported Normal Scenario | Use (now passes) |
| SC-02 | REQ-009, UC-013; UI spec UXJ-005, TR-008, VIS-014 | User | the user | pick another model after a refused switch | Switch form | Normal | `switch_refused` → `pending = null` → the form stays | refusal line, form open | TR-008 | Supported Normal Scenario | Use (now passes) |
| SC-03 | SR-012 Dependency Rules (design-spec "SR-012 revision") | Contract | — | `turn-failures` is a leaf: it imports only `agent-execution/domain`, `agent-execution/input` and autobyteus-ts; no new two-way pair | — | — | module graph | no new pair | design-spec SR-012 | Contract | Use (now passes) |
| SC-04 | the `>500` source limit | Contract | — | — | — | — | — | ≤ 500 | skill rule | Contract | Use (now passes) |
| SC-05 | DESIGN.md rule 11, Principle 17 | Contract | — | no dead code in touched files | — | — | — | — | DESIGN.md | Contract | Use (now passes) |

### Candidate Finding And Mechanism Gate

CRR-001's candidates C-01..C-12 keep their dispositions; C-01..C-05 are now resolved (see the revision record). New candidates for this round:

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-13 | `agent-execution/turn-failures` still belongs to the depth-2 strongly connected component (240 → 241 modules) | SC-03 | — | Its only outgoing edges go down to `agent-execution/domain` and `agent-execution/input` (constants, notice text, input types), and both were already in the base component. So any module that imports `domain` and is imported from inside the component joins it. No new two-way pair, and no edge goes back up from the leaf | `evidence/code-review/CRR-002-module-graph-result.txt` | Reject | Follow-up (FU-005, already recorded) | A kept cycle that the leaf only touches through existing base edges. SR-012 and ARCH-REV-009 (design-review-report "Kept cycle (FU-005, not a finding)") record it, and the reason holds |
| C-14 | `AgentRun`'s offline flag (lifecycle state) and the not-live carriers (trace reader) can differ for a turn stopped before it wrote any record | SR-012 | — | named and accepted by ARCH-REV-009 | design-review-report | Reject | — | Recorded residual whose reason holds |
| C-15 | `openTurnFailureId` kept, against CR-004's original list | SC-05 | — | it now has a production reader, `agent-run.ts:213` | grep | Reject | — | No longer dead |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | CR-001 and CR-005 resolved (Use Cases table). The rest carries from CRR-001 | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | TR-008 / UXJ-005 / VIS-014 hold (`TurnFailureSegment.vue:141-150`; spec; IMP-42 screenshot named in the handoff) | — |
| Data contract followed | 2 | Pass (carried from CRR-001; no shape changed) | — | — |
| Persisted-data transition decision followed | 2 | Pass (carried) | — | — |
| Reusable owned structures | 2 | Pass (carried) | — | — |
| Shared-structure tightness | 2 | Pass (carried) | — | — |
| Data-flow spine preserved | 3 | Pass | DS-007 order unchanged: handler → continuation → claim → switch/post → `markContinued`. Only the directory's source moved to the handler, which already resolves it as part of admission | — |
| Off-spine concern clarity | 3 | Pass (carried) | — | — |
| Task design health | 4 | Pass (carried) | — | — |
| Ownership boundary preservation | 4 | Pass | one source for the run's memory directory along the continuation (`continueTurn` input), read by both the claim and `turnFailureOf`. `AgentRun` reads only its own lifecycle state | — |
| Existing capability reuse | 4 | Pass (carried) | — | — |
| Repeated coordination ownership | 4 | Pass (carried) | — | — |
| No unjustified duplication | 4 | Pass (carried) | — | — |
| Empty indirection | 4 | Pass (carried) | — | — |
| Authoritative Boundary Rule | 4 | Pass | the handlers call `FailedTurnContinuation` only; none reaches the claims or the recorder | — |
| Dependency graph check | 5 | Pass — deviation recorded, reason holds | AST module graph, base `5fb7eccc55` vs HEAD (type-only and dynamic imports counted). Depth 1: pairs 82 → 82, SCC 88 → 88. Depth 2: pairs 114 → 114, no new pair. `turn-failures` imports only `domain` and `input` (SR-012 leaf rule). The one-module growth of the depth-2 component is the kept cycle recorded in SR-012 / ARCH-REV-009 / FU-005 (C-13). Evidence: `evidence/code-review/CRR-002-module-graph-result.txt`, `CRR-002-module-pairs-and-cycles.cjs` | — |
| Visible dependencies | 5 | Pass | `FailedTurnContinuation` deps are `{claims, roots}`, passed in | — |
| Interface clarity | 6 | Pass | `claim(runId, turnId, memoryDir)`: one subject, whose location the caller resolved; `claimOpen(runId)` for the live, turn-less case | — |
| Separation of concerns / file responsibility | 7 | Pass | `root-team-run.ts` 500 | — |
| File placement | 7 | Pass | the continuation sits with `LiveAgentRoots` in `agent-collaboration/execution/services`; the reader, claims and notice form the leaf `agent-execution/turn-failures` (SR-012) | — |
| Flat-vs-over-split | 7 | Pass (carried) | — | — |
| Naming | 8 | Pass | `lastTurnFailedOf`, `continuationOverUnattachedRecorder` read as their responsibility | — |
| Patch-on-patch | 9 | Pass | the fix removes the second source instead of adding a fallback (no `memoryDirOf ?? …`) | — |
| Test scenarios clear and requirement-aligned | 11 | Pass | real claim over an unattached recorder at the handler level for both Team and Org. The corrected TR-008 case plus an accept/Cancel case. Mutations M13..M15 are recorded as caught (IMP-44) | — |
| Test fixtures reusable / coherent | 11 | Pass | `continuationOverUnattachedRecorder` in the shared `turn-failure-fakes.ts`, beside `RunTraceFixture` | — |
| No stale / compat-only tests | 11 | Pass | the stale `getRunDir` mock was removed from `local-memory-run-view-projection-provider.test.ts` | — |
| API/E2E readiness | 11 | Pass | real-stack Team-member Continue (AC-012 b / AC-016 b, PRB-002) and the two-client races (AC-008, AC-015) are ready for API/E2E | — |

## Source File Size And Structure Audit (If Applicable)

Effective lines are non-empty lines (`grep -cv '^\s*$'`). Only the files the round-2 delta changed are listed; the rest carry from CRR-001.

| Source File | Before (base) | After | `>500` Check | `>220` Delta | SoC | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/agent-team-execution/domain/root-team-run.ts` | 500 | 500 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/domain/agent-run.ts` | 472 | 480 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-collaboration/execution/services/failed-turn-continuation.ts` | 0 (moved) | 90 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/turn-failures/turn-failure-claims.ts` | 0 | 74 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/projects/services/project-task-service.ts` | 469 | 474 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/components/conversation/segments/TurnFailureSegment.vue` | 0 | 139 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | carried |
| No legacy old-behavior retention in changed scope | Pass | carried |
| Dead code removed in the touched files and modules | Pass | CR-004 resolved: `failureOf?`, `AgentMemoryService.getRunDir` and the `TaskRootStatus` import were removed; `openTurnFailureId` now has a production reader (C-15) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None. The CRR-001 items were resolved in `e95b0a074d`.

## Docs-Impact Verdict

- Docs impact: `Yes`, done.
- Why: `agent_execution.md` (the recorder attaches to native runs for the failure record) and `run_events.md` (the continuation's new location; the not-live carrier wording) were updated. No live doc names the old `agent-execution/turn-failures/failed-turn-continuation` path (`git grep`; only the historical design case in `docs/design-cases.md:627` quotes it, as history).
- Files or areas likely affected: none further.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| ARCH-REV-001..009 premises | Confirmed | — |

None new.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — (CR-001, CR-005 resolved) |
| 2 | Data Contract And Data-Model Tightness | 10 (carried from CRR-001) | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — (CR-002 resolved) |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — (CR-003 resolved) |
| 8 | Naming Quality And Local Readability | 10 (carried) | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 (carried) | — |
| 10 | Cleanup Completeness | 10 | — (CR-004 resolved) |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10 / 10. No open finding.

## Findings

None open. CR-001..CR-005 are resolved; the CRR-002 entry in `code-review-revision-record.md` gives the per-finding verification.

## Follow-ups

- Follow-ups this review added: None.
- Kept: `FU-005` (kept module cycles, now also holding the leaf's membership of the depth-2 component, C-13); `FU-006` (mobile-demo crawl on the base; recorded on autobyteus-16 per `a10128e8e6`).

## Classification

- N/A (Pass).

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule), then an informational notice to `/implementation_engineer`.

Routing note: API/E2E next; after its pass, the proportional test-code review.

## Residual Risks

- ARCH-REV-009's named difference: `AgentRun`'s offline frame and the not-live carriers can disagree only for a turn that started and was stopped before it wrote any record.
- Team-member and Org-unit Continue after a stop or restart is proven at the handler level through the real claim, not yet on a built server. API/E2E should run PRB-002 / AC-012 (b) / AC-016 (b) on a real stack, including a member that has not started since a restart.
- Carried from CRR-001:
  - the R-18 refusal text after a restart (accepted in SR-011)
  - the native record's `seq`
  - the journal line
  - Team snapshot tail reads, not measured on a large Team
- Not run by implementation (left to API/E2E): the two-client Continue/Switch race (AC-008, AC-015); real Codex and Claude; a native run through a built server; UL-16 live router; `test:electron` and `mobile-shell`; a real phone.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10/10`; no category below 10.
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: all five CRR-001 findings are verified resolved in the current code; the module graph matches SR-012's leaf rule; the review passes with no `Low` findings.
