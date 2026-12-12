# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-83) | N/A | N/A | Approved | UC-001..UC-012; REQ-001..REQ-008; AC-001..AC-011; DEC-001..DEC-009 | Approved within the direction; architecture design next |
| SR-002 | Requirements | The user's added scope (Task comment, 2026-12-09: switch in place from the failure); two cuts told to the user during design | N/A | Approved (SR-001) | Approved | UC-003, UC-004, UC-013, UC-014; REQ-001, REQ-003, REQ-009, REQ-010; AC-011..AC-015; QR-002; DEC-004, DEC-010..DEC-014 | Approved within the direction; design continues on SR-002 |
| SR-003 | Design | Architecture design on SR-002 | N/A | Design not started | Design Ready | UC-001..UC-014 (design); U-001 narrowed, U-002/U-003 closed | Large / High; architecture review next |
| SR-004 | Requirements + Design | The user's Product review decisions (RI-1, RI-5, RI-6, RI-7, Q-1) and "yes one rule" | N/A | Approved SR-002; design SR-003 | Approved; design Ready | UC-006, UC-015; REQ-003, REQ-006, REQ-008, REQ-009, REQ-011; AC-004, AC-006, AC-007, AC-012, AC-016, AC-017; DEC-013, DEC-015 | Large / High; review after the Product result |
| SR-005 | Requirements + Design | Architecture review ARCH-REV-001 (Fail, Design Impact, AR-001..AR-011) | AR-001..AR-011 | SR-004 under review | Design Ready (SR-005) | REQ-004, REQ-007, REQ-010, REQ-011; UC-013 text; DEC-016..DEC-018; design SR-005 section | Large / High; back to architecture review |
| SR-006 | Design | Architecture review ARCH-REV-002 (Fail, Design Impact: AR-001, AR-004, AR-011) | AR-001, AR-004, AR-011 | SR-005 under review | Design Ready (SR-006) | design SR-006 section (one carrier per meaning) | Large / High; back to architecture review |
| SR-007 | Design | Architecture review ARCH-REV-003 (Fail, Design Impact: AR-012, AR-011) | AR-012, AR-011 | SR-006 under review | Design Ready (SR-007) | design SR-007 section (web consumers of `last_turn_failed`) | Large / High; back to architecture review |
| SR-008 | Design | Architecture review ARCH-REV-004 (Fail: AR-013, the Team row against the approved UI) | AR-013 | SR-007 under review | Design Ready (SR-008) | design SR-008 section; SR-007's Team-dot decision withdrawn | Large / High; back to architecture review |

## Revision Entries

### SR-001 — Failed turns shown everywhere, and a one-click Continue

- Phase and classification: Requirements, Initial Baseline
- Triggering evidence: the user's report (Task autobyteus-83, screenshot), server log, the operator run's traces (read only), PRB-001 and PRB-002 (reproduced on a built 1.5.16-beta.2 server with scripted Codex)
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements Approved; design not started
- IDs affected: all (baseline)
- Scenario-basis changes: N/A
- Why recorded: first coherent baseline
- Canonical sections changed: all (created)
- Supplements: `probes/prb-001-*`, `probes/prb-002-*` (evidence)
- Product design evidence: N/A
- Intended behavior changed: N/A (baseline)
- Approval: Solution Designer within the direction (no `Needs user` decision; the Task leaves the continue mechanism to the team); user informed in the Solution Designer's conversation, 2026-12-09
- Behavior-defining supplements: none
- Design/review basis: N/A
- Classification: N/A before design
- Handoff: none yet
- Downstream impact: architecture design
- Remaining gaps: U-001..U-003 for design
- Next action: architecture investigation and design

### SR-002 — Switch in place from the failure card; reset read when shown; no card for an unsent input

- Phase and classification: Requirements, user change to intended behavior (added scope) plus two decided cuts
- Triggering evidence: the Task's comment (PTM, 2026-12-09, the user's words: offer the runtime/model switch where the usage-limit failure is shown, ideally switch then continue as one flow); the design investigation: Settings refuses a live run (`standalone-stopped-run-selection-updater.ts:116-121`), live roots can switch an agent in their gate (`standalone-agent-run-root.ts:193`, `root-team-run.ts:388`), `availableAgentRuntimes` gives each model's block and reset, `FallbackChooser.fallbackLaunch` picks from history and the node fallback without the router (`fallback-chooser.ts:131-139`)
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: requirements Approved (SR-001); design in progress, not handed off
- Current authoritative requirements/design status: requirements Approved (SR-002); design to be completed on SR-002
- IDs affected: new UC-013, UC-014, REQ-009, REQ-010, AC-012..AC-015, DEC-010..DEC-014; changed UC-003, UC-004, REQ-001, REQ-003 (guidance text no longer says "in Settings"), AC-011, QR-002, DEC-004; rejected scenarios added (unsent input, switch from an older card); peer runs' Continue/Switch to FU-002
- Scenario-basis changes: UC-013/UC-014 from the user's own words; the unsent input moved to Rejected (DEC-011)
- Why recorded: intended behavior changed
- Canonical sections changed: Document Status, Problem And Desired Outcome, Use Cases, Rejected Scenarios, Scope Guardrail, Requirements, Acceptance Criteria, UI requirements, QR-002, Decisions, Traceability, Architecture Phase Input
- Supplements: none new
- Product design evidence: N/A
- Intended behavior changed: Yes (added in-place switch; the two cuts)
- Approval: Solution Designer within the direction: the Task comment sets the direction and leaves what is offered and how it looks to the team; no `Needs user` decision. The two cuts were told to the user on 2026-12-09; SR-002 told to the user in the Solution Designer's conversation on 2026-12-10
- Behavior-defining supplements: none
- Design/review basis: design-spec.md written on SR-002
- Classification: N/A before design
- Handoff: none yet
- Downstream impact: architecture design
- Remaining gaps: U-001 (reproduction in `/mobile`) carried into the design
- Next action: complete the design

### SR-003 — Architecture design

- Phase and classification: Design, initial design on requirements SR-002
- Triggering evidence: architecture investigation (investigation-notes.md, "Architecture Investigation Findings")
- Triggering finding IDs: N/A
- Prior status: requirements Approved (SR-002); design not started
- Current status: design-spec.md `Ready`
- IDs affected: all UCs (design); U-001 narrowed (reproduction in implementation), U-002 closed by design, U-003 closed by DEC-013
- Canonical sections changed: design-spec.md (created); investigation-notes.md (architecture findings, unknowns)
- Intended behavior changed: No
- Approval: no renewed approval needed (no change to intended behavior); user approval of the design not required by the direction
- Design/review basis: design-spec.md at SR-003
- Classification: `task_size` Large, `architectural_risk` High (stored record, wire contracts on three streams, web turn-end rendering for every runtime, a concurrency guarantee, a shared switch request)
- Handoff: per handoff rules (architecture review)
- Remaining gaps: escalation triggers in the design spec
- Next action: architecture review

### SR-004 — The user's Product review decisions integrated

- Phase: Requirements and design (user change to intended behavior)
- Triggering evidence: the Product Team's review with the user (RI-1, RI-5, RI-6, RI-7, Q-1; `product-ticket.md` of the Product ticket) and the user's "yes one rule" in the Solution Designer's conversation (2026-12-10); the Solution Designer's consistency check of `ui-ux-spec.md` (two text fixes and the one rule requested)
- Prior status: requirements SR-002 Approved; design SR-003 with the architecture reviewer (web part marked provisional)
- Current status: requirements Approved (SR-004, the user's decisions); design Ready (SR-004); the Product spec's final approved revision to be recorded when it returns
- IDs affected: UC-006, UC-015 (new); REQ-003, REQ-006, REQ-008, REQ-009, REQ-011 (new); AC-004, AC-006, AC-007, AC-012, AC-016, AC-017 (new); DEC-013 (superseded), DEC-015 (new); UI section
- Canonical sections changed: requirements (status, use cases, scope, requirements, ACs, UI section, decisions, traceability); design (approval basis, intended change, terminology, scope, use cases, data contract, persisted data, spines, ownership: continue notice, chat rows, input preface, native input keep; off-spine, tradeoffs, file mapping, sequence, walk)
- Intended behavior changed: Yes (the user's decisions)
- Approval: the user's own decisions (2026-12-10); the Product design approval completes with the Solution Designer's consistency check once the two fixes and the one rule are in the spec
- Classification: `task_size` Large, `architectural_risk` High (unchanged; adds a stored trace field, the native request order, and a shared notice text)
- Handoff: to `/architecture_reviewer` once the Product Team returns its approved result (supplement approval must be current)
- Note (2026-12-10): the Product UI/UX spec is `Approved` and integrated (design `0ac618ab`, fixes `dfc70df0`); its final path is recorded in the requirements and design. Supplement approval is current; the package goes to architecture review.

### SR-005 — Answers to ARCH-REV-001

- Phase: Design (Design Impact), with three decisions within the direction (DEC-016 Model Routing's claim order, DEC-017 one added error text, DEC-018 a closed Task's worker stays offline) and stale requirements text fixed (AR-010)
- Triggering evidence: `design-review-report.md` (ARCH-REV-001, Fail, 8.5/10); verified in code (`running-agents.ts:47-48`, `configured-agent-execution-handle.ts:122-128`, the overlays, `agent-run-history-service.ts:216`, `team-run-history-service.ts:222-223`, `run-event-types.ts:7-17` (no turn id), `launch-fallback-ports.ts`, `model-routing.ts:10-16`)
- Prior status: SR-004 design under review; current: design Ready (SR-005)
- Intended behavior changed: No (REQ-004/REQ-007/REQ-010/REQ-011 now reached where they were not). The DEC-016 interaction is new because Continue is new; DEC-017 adds one error text
- Approval: within the direction; the user is informed of DEC-016 and DEC-017
- Classification: `Large` / `High`
- Handoff: `/architecture_reviewer`

### SR-006 — One carrier per meaning (ARCH-REV-002)

- Phase: Design (Design Impact); intended behavior unchanged
- Triggering evidence: `design-review-report.md` ARCH-REV-002. Verified: `run-status-service.ts:51,210,225,252,266` (OFFLINE answers); `runStatusStore.ts:55,62-63` (`isLive` = not offline)
- Change: `status` keeps its meaning (live or not) everywhere; the open failure travels as `last_turn_failed` on the client contracts; the web's status word reads both in `displayedRunStatus`. SR-005's display conversion is dropped
- Classification: `Large` / `High`. Handoff: `/architecture_reviewer`

### SR-007 — The web consumer side (ARCH-REV-003)

- Phase: Design (Design Impact); intended behavior unchanged. The user decided in the reviewer's round to keep the separate `turn_failures.jsonl` (no change)
- Evidence: the renderer search (`<StatusDot`, `AgentStatusDisplay`, `mobileRunSubjectLine`, `mobileRunActivityLabel`, `currentStatus`) in `autobyteus-web`
- Change: where the web keeps the flag per status source; every renderer through `displayedRunStatus`; `runStatusOf` unchanged; a Team's aggregate dot unchanged by decision
- Handoff: `/architecture_reviewer`

### SR-008 — The Team row follows the Team rule (ARCH-REV-004)

- Phase: Design (Design Impact). The approved UI spec (UXJ-001, VIS-016) is followed; SR-007's decision to leave the Team dot unchanged is withdrawn as wrong. The user said on 2026-12-10 that the Solution Designer adjusts an approved UI only where it is unreasonable; this one was judged reasonable, so no requirement or UI change
- Change: `RunState.lastTurnFailed` on the feed; `displayedTeamStatus` on the web; the Team-row renderers listed
- Handoff: `/architecture_reviewer`

- Note (2026-12-10, SR-008, no new revision): DEC-019, from the implementation engineer's question: on the native runtime, a failed call's kept input keeps its text and drops its media. It is within REQ-006's direction, and the user is informed.

- Note (2026-12-11, SR-008, no new revision): base refresh. `origin/personal` `f527ea0a18` (with autobyteus-90) merged in, at the user's request ("make sure your worktree is based on the latest"). The native kept-input rule (REQ-006, DEC-019) is now owned by 90's `LlmRequestRecovery.restore` (REQ-013); 83's duplicate in the assembler was dropped in the merge. No change to behavior or to the design's other parts. See design-spec.md, "SR-008 note: base refresh onto autobyteus-90".

### SR-009 — A failed turn is a record of the run's raw traces (the user's decision, 2026-12-11)

- Phase: Design (Design Impact); intended behavior unchanged (every REQ, AC and UC as approved)
- Triggering evidence: the user's decision in the Solution Designer's conversation (2026-12-11): "each [raw trace] file … only belong[s] to a certain specific runtime … what's the point of having a separate … turn failure"; DEC-020. It reverses the choice to keep `turn_failures.jsonl` from the ARCH-REV-003 round (SR-007)
- Investigation: investigation-notes.md, "Failure record in raw traces (SR-009)" and "Tail read cost (SR-009)"
- Change: the `turn_failure` raw trace (data contract first); one decider (`AgentTurnFailures`) and one writer (`AgentRunMemoryRecorder`: the accumulator for Codex and Claude, a failure-only listener for the native runtime); "closed" and "continued" read from the traces; `TurnFailureStore` becomes memory-only `TurnFailureClaims`; `TurnFailureRecorder`, `turn-failures-into-replay.ts` and the file format removed; the not-live reader keeps its signatures and reads the file's tail
- Canonical sections changed: design-spec.md "SR-009 revision" (authoritative where it differs); requirements-doc.md DEC-020; investigation-notes.md
- Approval: the requirements stay Approved (no behavior change); the storage decision is the user's (DEC-020)
- Classification: unchanged, `Large` / `High`
- Implementation impact: the engineer holds the server storage work since 2026-12-11 (built at `23f5931e34`); the web side continues unchanged
- Handoff: `/architecture_reviewer`

### SR-010 — The derived facts by turn identity; the archive walk (ARCH-REV-006)

- Phase: Design (Design Impact); intended behavior unchanged
- Triggering evidence: `design-review-report.md` ARCH-REV-006, AR-014 (Medium) and AR-015 (Medium), both verified (`agent-turn-failures.ts:113-120`; `run-memory-file-store.ts:300-312`)
- Change:
  - open, continued, closed and the replay position are defined by turn id;
  - the late classification is kept;
  - "continued" means a continue sender's notice is among the next turn's records;
  - the backward read has no cap, and when the active file has no turn record it walks the archive segments newest to oldest, through `RunMemoryFileStore.listCompleteRawTraceArchiveSegments` and `getCompleteRawTraceArchiveSegmentPathByFileName` (delegating to `RawTraceArchiveManager`) with a backward line reader;
  - seven walk rows added
- Canonical sections changed: design-spec.md "SR-010 revision"
- Approval: unchanged. Classification: `Large` / `High`
- Handoff: `/architecture_reviewer`

### SR-011 — The backward read belongs to the JSONL owner (ARCH-REV-007)

- Phase: Design (Design Impact); intended behavior unchanged
- Triggering evidence: `design-review-report.md` ARCH-REV-007, AR-016 (Medium), verified (`jsonl-log-file.ts:167,212-235`; `run-memory-file-store.ts:252,260`)
- Change: `scanJsonlRecordsFromEnd` in `jsonl-log-file.ts`; `RunMemoryFileStore.scanActiveRawTracesFromEnd` / `scanCompleteArchiveSegmentFromEnd`; the server reader withdrawn; SR-010's "nothing else reads backwards" corrected. The reviewer's R-18 refusal-text note is recorded as an accepted residual
- Canonical sections changed: design-spec.md "SR-011 revision"
- Approval: unchanged. Classification: `Large` / `High`
- Handoff: `/architecture_reviewer`

- Note (2026-12-11, SR-011, no new revision): ARCH-REV-008 Pass (10/10) on SR-011 with SR-009/SR-010, `design-review-report.md` at `5290847a04`. The reviewer delivered the implementation handoff to `/implementation_engineer`; the hold on the server storage work ends with it. Informational; no repeated handoff.

### SR-012 — The reader is a leaf; the continuation sits with the roots (CRR-001 CR-002)

- Phase: Design (Design Impact, from code review); intended behavior unchanged
- Triggering evidence: `code-review-report.md` CRR-001 CR-002 (Medium), verified: the two new depth-2 pairs come from this design's Dependency Rules allowing both directions (DESIGN Case 45)
- Change: `AgentRun`'s flag from its lifecycle state's open failure (no trace read in `agent-execution/domain`); `FailedTurnContinuation` moved to `agent-collaboration/execution/services`; Dependency Rules rewritten; CR-004's `openTurnFailureId` item withdrawn (it gets a production reader). The four Local Fixes (CR-001, CR-003, CR-004, CR-005) are listed in the same section so the round goes to implementation as one
- Project document: `docs/design-cases.md` Case 46 added
- Follow-up FU-006 (urgent) sent to `/project_task_manager` on 2026-12-11
- Approval: unchanged. Classification: `Large` / `High`
- Handoff: `/architecture_reviewer` (the handoff rule for a revised Large/High package), with the Local Fixes for the implementation round

- Note (2026-12-11, SR-012, no new revision): ARCH-REV-009 Pass (10/10) on SR-012, `design-review-report.md` at `70e770e71b`. The reviewer delivered the implementation handoff with the Local Fixes (CR-001, CR-003, CR-004 adjusted, CR-005) to `/implementation_engineer`. Informational; no repeated handoff.

### SR-013 — A stopped Org's rows read their units' agents from the run-status feed (CRR-003 CR-007)

- Phase: Design (Design Impact, from the API/E2E failure-origin review); intended behavior unchanged (REQ-004, AC-002/AC-003 on an Org)
- Triggering evidence: `code-review-report.md` CRR-003 F-2 / CR-007 (High), verified: `run-own-agents-reader.ts:82-85`, `collaboration-composition.ts:337`, `agent-org-agent-statuses.ts:21-25`, `runTreeStore.ts:37,160`; API-13b TFC-04b (`answer:"not_found"`, `agents:[]`)
- Change: `RunOwnAgentsReader.orgUnitAgentsOf` (from the Org's own tree); the feed's `agentsOf` uses it for `agent_org`; the census `partsOf` unchanged; carrier rows corrected. CR-006 (Local Fix) carried in the same section for one implementation round
- Project document: `docs/design-cases.md` Case 47
- Approval: unchanged. Classification: `Large` / `High`
- Handoff: `/architecture_reviewer`

- Note (2026-12-11, SR-013, no new revision): ARCH-REV-010 Pass (10/10) on SR-013, `design-review-report.md` at `0b40cd0be3`. The reviewer handed CR-007 (SR-013) and the Local Fix CR-006 to `/implementation_engineer`. Informational; no repeated handoff.

### SR-014 — Continue delivers through the root its handler restored (CRR-004 CR-008)

- Phase: Design (Design Impact, from the code reviewer's root-cause amendment, asked for by the user); intended behavior unchanged
- Triggering evidence: `code-review-report.md` CRR-004 CR-008 (Medium, cat 4), verified: three hand-written restores (`continue-turn-command.ts:31-38`, `agent-team-stream-handler.ts:253-273`, `agent-org-stream-handler.ts:244-256`) shaped to match `LiveAgentRoots.placeOf`, a live-run lookup from Model Routing; CR-001 and CR-006 are that mismatch
- Change: `AgentInputTarget` bound to the root the message path's admission restored (`agentInputTargetOf`, one translation per root kind); `FailedTurnContinuation` drops `LiveAgentRoots`; the Team handler's three restore copies become one `admitForInput`; the Org container's `unitRootOf` replaces `restoreUnitRootOf`; `LiveAgentRoots` stays Model Routing's. CR-006 is resolved by construction. CR-007's one-census question answered (not taken; FU-008)
- Approval: unchanged. Classification: `Large` / `High`
- Handoff: `/architecture_reviewer`; the implementation round replaces CR-006's container method from `859062b7a7`

- Note (2026-12-11, SR-014 amended, no new revision): answers to ARCH-REV-011 (Fail 9.6) AR-017 and AR-018 and its three residuals, in design-spec.md "SR-014 answers to ARCH-REV-011":
  - the standalone kind's stored memory folder (`getStandaloneLocation` with the metadata's folder);
  - Continue's agent-stream restore is `resolveRoot`, as `postUserMessage`, with no early ready, and the reason;
  - the composition injects the binders (`standaloneInputTarget`, `teamInputTarget`, `unitInputTarget`) over one `agentInputTargetOf`;
  - `OrgUnitRoot`; `NoticePostOutcome` moves to the domain;
  - `admitForInput` runs once per input.
  Route: `/architecture_reviewer`

- Note (2026-12-11, SR-014, no new revision): ARCH-REV-012 Pass (10/10) on SR-014 as amended (AR-017, AR-018 resolved; CRR-004 CR-008 resolved in design), `design-review-report.md` at `0049394a59`. Reviewer's note: the `OrgUnitRoot` import adds the depth-2 edge `services/agent-streaming → agent-org-execution/container`, inside an existing strongly connected component, no new pair. Implementation handoff delivered by the reviewer; informational, no repeated handoff.

### SR-015 — A contained unit's standing comes from its Org; the phone holds every listed run; the Org row shows Error (CRR-007)

- Phase: Design (Design Impact CR-010, from the API/E2E round-2 failure-origin review) with a Local Fix (CR-011) and a decision on intended display (DEC-021)
- Triggering evidence: `code-review-report.md` CRR-007 (CR-010 High, CR-011 High), verified (`standalone-in-place-runtime-switch.ts:92-93`, `agent-run-runtime-switch-commit.ts:57`, `agent-run-history-catalog-service.ts:150-161,214`, `useMobileRunTree.ts:59-67`, `RunListRow.vue:39,183`); API-13 TFC-04h/04k, API-30 MSP-83-2/83-3
- Change:
  - `AgentRunHistoryCatalogService.standingOf`: a contained unit's standing comes from its Org's row, for the switch's plan and commit;
  - Model Routing for Org agent units starts working (646 DEC-003; decided within the direction);
  - the list of contained-unit sources on the Continue, Switch and Status paths;
  - the phone holds each listed run (CR-011);
  - the Org row shows Error by the Team rule (DEC-021 (B)).
- Requirements: DEC-021 added. It clarifies where REQ-004's "everywhere the status shows" applies (the Org row); REQ and AC text unchanged. The user handed the decision to the Solution Designer on 2026-12-11
- Classification: `Large` / `High`. Handoff: `/architecture_reviewer`
- Review: ARCH-REV-013 Pass on SR-015 (10/10), `design-review-report.md` at `93d60b3cc1`; the reviewer forwarded it to `/implementation_engineer` with CR-011 and the DEC-021 (B) Org row. The reviewer noted that 646 DEC-003 reads "every run (started by a person, delegated, Team members)": it does not name Orgs, but "every run" covers an Org's agent unit. The scope call stands.
- Coordination (no SR): on 2026-12-11 the Project Task Manager asked for one line with the merge commit before autobyteus-83 merges into `origin/personal` (or right after). The 781 team cuts the next 1.5.16 beta, and the Mac-side manager may want 83 in it. This is recorded as a delivery constraint in requirements-doc.md, External Contracts And Dependencies. No hold applies.
- Coordination (no SR): on 2026-12-11 the Project Task Manager put a HOLD on landing into `origin/personal` until v1.5.16-beta.5 (cut from `ae1be23c77`) is published. It is recorded as an active delivery constraint in requirements-doc.md. Work on the branch continues. 83's beta is v1.5.16-beta.6.
- Coordination (no SR): the landing hold was lifted on 2026-12-11 (v1.5.16-beta.5 tagged at `7a2d6fab58`). The merge-commit line to the Project Task Manager still applies. v1.5.16-beta.6, with 83, comes only when the founder asks and after the Mac-side manager's "go", which waits for the iOS smoke fix on `origin/personal`.
