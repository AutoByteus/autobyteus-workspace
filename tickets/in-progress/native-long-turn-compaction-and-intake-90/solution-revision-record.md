# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-90, its three comments, the user's robustness emphasis) | N/A | N/A | Approved | UC-001..UC-016, REQ-001..REQ-012, AC-001..AC-011, DEC-001..DEC-009 | Approved within the direction; user informed 2026-12-10 |
| SR-002 | Requirements refinement + Design | Architecture investigation (calibrated planner probe, recovery census, server dispatch reading) | N/A | Requirements Approved (SR-001) | Requirements Approved (SR-002); design Ready | UC-004, UC-005, REQ-005, REQ-007, REQ-010, AC-005, QR-001, DEC-006 (revised), DEC-010, DEC-011 (new) | Approved within the direction; design `design-spec.md`; Large / High → architecture review |
| SR-003 | Design revision | ARCH-REV-001 (Fail, Design Impact, 8.6) | AR-001..AR-009 | Design Ready (SR-002) | Design Ready (SR-003); requirements unchanged (SR-002) | UC-005, UC-006, UC-007, UC-012, UC-016 walks; REQ-003, REQ-005, REQ-008, REQ-009, REQ-011 design | All nine findings addressed in `design-spec.md`; back to architecture review |
| SR-004 | Design revision | ARCH-REV-002 (Fail, Design Impact, 9.8) | AR-010, AR-011 | Design Ready (SR-003) | Design Ready (SR-004); requirements unchanged (SR-002) | UC-006 (REQ-003) design; executor interface | Both findings addressed; back to architecture review |
| SR-005 | Design revision | Implementation report IR-001 (Steps 1-3; known risks and assumptions) | N/A | Design Ready (SR-004) | Design Ready (SR-005); requirements unchanged (SR-002) | REQ-005, REQ-006, REQ-007 design (planner `partial` shape); finalized-size wording | Sent to architecture review |
| SR-006 | Requirements refinement + Design | The user paused autobyteus-83 ("don't wait for that one, I might not do it", 2026-12-10) | N/A | Requirements Approved (SR-002); design SR-005 | Requirements Approved (SR-006); design Ready (SR-006) | REQ-013, AC-012, DEC-012 (new); External Contracts, Prerequisites, RISK-003; Change Sequence 4a | Approved within the direction; user informed; reviewed together with SR-005 |
| SR-007 | Wording (requirements + design) | The user: "do your design independently, imagine there is no ticket 83" (2026-12-10) | N/A | SR-006 | SR-007 | REQ-013 source, DEC-012 reasoning, External Contracts, Prerequisites, RISK-003; design Current-State, evidence, DS-005, assembler ownership, step 4a | No behavior or design change; references to autobyteus-83 removed; the media helper is this ticket's own |

## Revision Entries

### SR-001 — Native long-turn compaction, failure recovery and in-turn message intake

- Phase and classification: Requirements, `Initial Baseline`
- Triggering user feedback, Product package, investigation evidence, or role/report/round: the Task description (case 1, the designer's `target_unattainable` loop), comments 1-2 (case 2, the engineer's "prompt is too long" twice), comment 3 (merged scope: messages during a running native turn), the user's messages in this conversation (test vault available; compaction "as robust as possible"). Evidence: `investigation-notes.md`, `probes/`.
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements `Approved`; design not yet created
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: all (baseline)
- Scenario-basis or scenario-validity changes: rejected scenarios recorded (interrupting a tool for a message; stopping the turn to take a message in; persisting recovery state across restore; retuning the trigger)
- Why this baseline was recorded: first coherent basis for design
- Canonical requirements, investigation and design sections changed: `requirements-doc.md` (new), `investigation-notes.md` (new)
- Supplemental artifacts added: `probes/estimate.ts`, `probes/plan-at-failure.ts`, `probes/thinking-probe.ts` (evidence only; the designer's snapshot is read from the run's folder at run time and is not committed)
- Product design evidence or product decisions incorporated: the user's two named intake options and "like the other runtimes" (DEC-001)
- Intended behavior changed: `Yes` (baseline)
- Approval impact: approved by the Solution Designer within the direction; no decision needs the user; user informed in the Solution Designer's conversation, 2026-12-10
- Behavior-defining supplement versions and approval references: None
- Affected design/review basis invalidated or rebuilt: N/A
- Post-design task-size/risk classification and rationale changes: N/A before design completion
- Applied handoff-rule outcome / result-file reference: N/A
- Downstream and architecture-review impact: architecture to verify RISK-001 per native provider and settle the boundary step, calibration, fallback ladder, intake gate and size-refusal classification
- Remaining gaps, assumptions or blocked decisions: RISK-001..RISK-003, UNK-001 (design); UNK-002 is covered by REQ-009/REQ-011
- Next action: architecture design

### SR-002 — Refinements found in design, and the architecture design

- Phase and classification: Requirements `Refinement Within Direction` and Design `Initial Design`
- Triggering evidence: `probes/calibrated-plan.ts` (the calibrated normal plan fits the designer's context in all six cases; real counts 211,565–260,324 against the 305,110 target); the census of the recovery position's readers; reading the server's dispatch (`agent-run.ts`, `agent-run-input-admission-state.ts`, `agent-run-compaction-recovery.ts`).
- Triggering finding IDs: N/A
- Prior authoritative status: requirements Approved (SR-001); design not created
- Current authoritative status: requirements Approved (SR-002); design Ready
- IDs affected and what changed:
  - REQ-005, AC-005, DEC-006: the last fallback keeps no recent messages instead of shortening kept tool results; when even that cannot fit, the "cannot fit" outcome.
  - UC-005, REQ-007: "cannot fit" ends the turn with its message; no wait and no input hint (the hint's action would not work).
  - UC-004, DEC-010: a failure after a final answer never blocks the next turn (today it blocks every next turn, agents' messages included, until the user writes).
  - REQ-010: exception while a turn waits for the user's retry: messages wait with it.
  - QR-001, DEC-011: a message counts as delivered when the turn takes it; several messages in one step are taken one per boundary.
  - External contracts and Prerequisites: the 83 ordering dependency.
- Why: each is within the Task's direction ("never stuck", "one clear action that works", "no loss") and follows from design evidence; none changes a product choice the user made.
- Canonical sections changed: `requirements-doc.md` (rows above), `design-spec.md` (new), `investigation-notes.md` (architecture evidence)
- Supplemental artifacts added: `probes/calibrated-plan.ts` (evidence; reads the designer's snapshot at run time)
- Intended behavior changed: `Yes` (the rows above)
- Approval impact: approved by the Solution Designer within the direction; user informed in the Solution Designer's conversation
- Post-design classification: Large / High (`design-spec.md`)
- Downstream impact: architecture review of `design-spec.md`
- Remaining gaps: RISK-001 (live checks beyond Anthropic depend on vault keys), RISK-002, RISK-003, UNK-001 (now logged)
- Next action: architecture review

### SR-003 — Design revision after ARCH-REV-001

- Phase and classification: Design `Revision` (requirements unchanged at SR-002)
- Trigger: `design-review-report.md` ARCH-REV-001, Fail (Design Impact), findings AR-001..AR-009; each was checked against the code before revising.
- Changes in `design-spec.md`:
  - AR-001: the offer lifecycle gains `claimed`. An offer becomes the turn's when its user raw trace is recorded. The boundary's take-to-append section is not abortable, and its `finally` settles each claimed offer (taken or refused). `close` refuses only pending offers. `AgentRuntime.stop()` closes the intake. `stopped` is removed from the result.
  - AR-002: `applyDispatchResult` cancels an undelivered input under the root-shutdown fence instead of requeuing it. Terminate, Team stop and server stop are walked.
  - AR-003: acceptance per plan shape (`normal` ≤ target, `no_recent` ≤ input budget) on a calibrated finalized size. The builder and validator change to Modify.
  - AR-004: every raw-estimate reader uses the calibrated projection: fit check, output-limit room, transcript check and finalized size. The port receives the budget.
  - AR-005: the runner owns the one-resend count and its reset; `LlmPhase` only classifies.
  - AR-006: the held hint stays with the recovery block in `memory/compaction`. The turn-ending texts go to `agent/loop/turn-failure-messages.ts`. The `memory → agent` rule now lists today's edges, with no new edge.
  - AR-007: the removal plan adds the termination no-turn pieces, `settleUndeterminedDispatchAfterTermination`, the `delivery` field and its writers, `acknowledged`/`dispatched`, and `retireTurn`'s new rule under the coordinator.
  - AR-008: the failure policy is defined per site (boundary or after-final) and the retryable set is defined. An after-final failure never holds.
  - AR-009: step 4 also waits for 83. A classified size refusal restores with the inputs' media for its one resend. The observation is defined for a refusal without numbers.
  - Found while revising: today an aborted compaction is recorded as a failure (`pending-compaction-executor.ts:97-102`). In the design a Stop is not a failure; the operation stays pending (REQ-011).
- Intended behavior changed: `No` (all within the approved requirements)
- Approval impact: none (design only)
- Post-design classification: Large / High (unchanged)
- Next action: architecture review round 2

### SR-004 — Design revision after ARCH-REV-002

- Phase and classification: Design `Revision` (requirements unchanged at SR-002)
- Trigger: ARCH-REV-002, Fail (Design Impact), AR-010 (Medium) and AR-011 (Low); both confirmed.
- Changes in `design-spec.md`:
  - AR-010: every classified size refusal restores with the accepted inputs' media kept, whether it is the first or the second (the reviewer's proposed fix). `LlmPhase` needs no count. After a second refusal the hard-cap request it recorded compacts at the next turn's first boundary, from that refusal's fresh observation. The clause "the second refusal restores with 83's rule" and its walk row are corrected.
  - AR-011: `execute` takes `projectedNextRequestTokens` (computed by `LlmPhase`; `null` after a final answer). `abandonCompactionAttempt` is added to the `MemoryManager` facade row. The executor's calls go through `memoryManager.*`.
- Intended behavior changed: `No`
- Next action: architecture review round 3

### SR-005 — Summary input bound and finalized-size correction (from IR-001)

- Phase and classification: Design `Revision` (requirements unchanged at SR-002)
- Trigger: the implementation engineer's IR-001 state report (`implementation-handoff.md`, Important Assumptions and Known Risks).
- Changes in `design-spec.md`:
  - New planner shape `partial`. When the compactable history does not fit one transcript summary request, the planner compacts the oldest units that fit, and the rest stay as retained. It is accepted when the context got smaller, and the next boundary continues. A single message larger than the summarizer's capacity is `cannot_fit`. Before this, the transcript attempt failed `input_budget_exceeded` at the hard cap, and every held retry failed the same way, contrary to REQ-006/REQ-007.
  - Correction: the finalized size counts messages only, and the validator adds the overhead once. The SR-004 text counted it twice; the implementation already does it this way.
- Accepted implementation decisions (no design change): `cannot_fit` ends the turn as a final error answer with the REQ-007 text; the summary-fit check adds the schema estimate of the tools it actually sends; a turn input that alone exceeds the input budget is sent and handled by Step 4's refusal path (walk row added).
- Intended behavior changed: `No`
- Next action: architecture review of SR-005; implementation adds the `partial` shape (Step 1 area, independent of autobyteus-83)

### SR-006 — autobyteus-83 paused: this ticket carries the failed-call input rule

- Phase and classification: Requirements `Refinement Within Direction` and Design `Revision`
- Trigger: the user, 2026-12-10: 83 is paused, "don't wait for that one, I might not do it".
- Evidence: on this branch `assembleRequest` captures the recovery snapshot before appending the input (`llm-request-assembler.ts:74-77`), so a failed request drops the input from the context. Step 4's resend and Step 5's taken messages need it kept (REQ-003, REQ-008, REQ-009).
- Changes:
  - Requirements: new REQ-013 (an accepted input stays on a failed request: text kept; media kept only for a size refusal's resend), AC-012, DEC-012. External Contracts and Prerequisites no longer wait for 83. RISK-003 is reworded.
  - Design: Change Sequence step 4a carries 83's assembler rule (83 commit `1d8ea66ca6` as a reference, not a merge). Steps 4 and 5 no longer wait. DS-005 wording updated, a walk row added, and RISK-003 updated.
- Why within the direction: the Task requires no loss of messages; 83's rule was already approved in 83 (REQ-006/DEC-019) and is adopted unchanged.
- Intended behavior changed: `Yes` (REQ-013 is new in this ticket)
- Approval impact: approved by the Solution Designer within the direction; user informed in this conversation
- Next action: architecture review of SR-005 + SR-006 together

### SR-007 — The ticket stands on its own

- Phase and classification: Requirements and Design `Wording` (no behavior or structure change)
- Trigger: the user, 2026-12-10: "You will do your design independently. Just imagine that there is no ticket 83."
- Changes:
  - REQ-013 and DEC-012 state their own reasons: the media rule exists because an unexplained refusal may be caused by the media.
  - The 83 contract row, prerequisite and RISK-003 are removed or closed.
  - The design cites this branch's code instead of 83's branch.
  - Step 4a's media-free copy is a new helper owned beside the recovery snapshot, not 83's function.
- Intended behavior changed: `No`. Design structure changed: `No` (no new review round; the architecture reviewer and implementation engineer are informed).
