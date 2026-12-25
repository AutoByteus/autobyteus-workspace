# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Approved | UC-001 to 015, REQ-001 to 010 | Approved by the Solution Designer within the direction, user informed |
| SR-002 | Design | First complete design | N/A | Requirements Approved, no design | Design Ready | REQ-001 to 010 (intent unchanged) | `Large` / `High`; to architecture review |
| SR-003 | Mixed | Architecture review round 1, ARCH-REV-001 (`design-review-report.md`) | AR-001 to AR-005 | Design Ready, review Fail | Requirements Approved, Design Ready | REQ-008, UC-009, AC-008, AC-010, DEC-007; UC-012, UC-013 | `Large` / `High`; to architecture review, round 2 |
| SR-004 | Design | Architecture review round 2, ARCH-REV-002 | AR-006 | Design Ready, review Fail | Design Ready | none (intent unchanged) | `Large` / `High`; to architecture review, round 3 |
| SR-005 | Design | Implementation, `Design Impact` IR-001 (`implementation-handoff.md`) | IMP-DI1 | Design Ready (Pass, ARCH-REV-003), step 4 blocked | Design Ready | UC-009, UC-012 on Grok (intent unchanged) | `Large` / `High`; to architecture review, round 4 |
| SR-006 | Design | Architecture review round 4, ARCH-REV-004 | AR-008 | Design Ready, review Fail | Design Ready | UC-012 on Grok (intent unchanged) | `Large` / `High`; to architecture review, round 5 |

## Revision Entries

### SR-001 — Requirements baseline

- Phase and classification: `Initial Baseline`
- Trigger: Task autobyteus-925
- Triggering finding IDs: N/A
- Prior authoritative status: N/A
- Current authoritative status: requirements Approved; design not started
- IDs affected: UC-001 to 015, REQ-001 to 010, AC-001 to 014, QR-001, 002, DEC-001 to 006
- Scenario-basis changes: N/A
- Why recorded: first complete baseline after probing every runtime except Antigravity
- Canonical sections changed: all of `requirements-doc.md`, `investigation-notes.md`
- Supplemental artifacts: `probes/`, `evidence/`, `follow-ups.md`
- Product design evidence: N/A
- Intended behavior changed: `Yes` (new behavior, as Ryan decided)
- Approval: approved by the Solution Designer within the direction, 2026-12-24; reference: the message "Requirements approved: what the agent does with a message that arrives during a command" in the Solution Designer's conversation
- Behavior-defining supplements: none
- Affected design/review basis: N/A
- Post-design task-size/risk classification: N/A
- Applied handoff-rule outcome: N/A
- Remaining gaps: ASM-001 (Antigravity not probed)
- Next action: architecture design

### SR-002 — First complete design

- Phase and classification: `Initial Baseline` of the design
- Trigger: requirements approved (SR-001)
- Triggering finding IDs: N/A
- Prior authoritative status: requirements Approved; no design
- Current authoritative status: requirements Approved (unchanged); design Ready
- IDs affected: all REQ and UC; intent unchanged
- Scenario-basis changes: none
- Why recorded: design complete and walked
- Canonical sections changed: `design-spec.md` (new); investigation notes, Architecture Investigation Findings
- Supplemental artifacts: none added
- Product design evidence: N/A
- Intended behavior changed: `No`
- Approval: SR-001 stays valid; the direction does not ask for the user's approval of the design
- Affected design/review basis: first review
- Post-design task-size/risk classification: `Large`, `High` (three runtimes, two packages, about 25 source files; concurrency and lifecycle change)
- Applied handoff-rule outcome: `Architecture Design Complete` with `Large` / `High` -> `/architecture_reviewer`; `solution-handoff.md`
- Remaining gaps: ASM-001, RSK-001, RSK-002
- Next action: architecture review

### SR-003 — Findings of the first architecture review

- Phase and classification: `Design Impact`, with one correction of the requirements found while solving AR-001
- Trigger: `design-review-report.md`, ARCH-REV-001, round 1, Fail
- Triggering finding IDs: AR-001, AR-002, AR-003, AR-004, AR-005
- Reality check: all five are real and accepted
- Prior authoritative status: requirements Approved (SR-001); design Ready (SR-002), review Fail
- Current authoritative status: requirements Approved (SR-003); design Ready (SR-003)
- What changed in the design:
  - AR-001: a message that waits in an AutoByteus turn gets its own state in the input admission and frees the claim, so every message reaches the turn at once and one model request takes them all (DS-009)
  - AR-002: the end signal of a resent prompt decides its end and its failure; what each kind of prompt may do is listed at `AcpTurnPrompts`
  - AR-004: the output so far goes to the log as bytes, to the result as text; the followed command's output is not collected in memory
  - AR-005: only `run_bash` uses the turn's contract; the terminal layer has its own option `onMovable`
  - AR-003: `skill_update_notices.md` in the docs row
  - Both suggestions of the report: when Claude's "moved" flag is set and cleared; a change that touches only one held-back owner
- What changed in the requirements: REQ-008, UC-009 and AC-010 said that an unread message ends with a stopped turn on every runtime. On AutoByteus it starts the next turn today, on purpose; that stays (DEC-007). AC-008 now also asks for the same turn, the time of REQ-001 and, on AutoByteus, the same model request
- Scenario-basis changes: none
- Canonical sections changed: `requirements-doc.md` (rows above); `design-spec.md` (most sections); `investigation-notes.md` (code facts, probes, inventory); `docs/design-cases.md` (Case 64, Case 60)
- Intended behavior changed: `Yes`, corrected to what AutoByteus does today; nothing new is built for it
- Approval: approved by the Solution Designer within the direction, 2026-12-24; reference: the message "Requirements corrected: Stop and a waiting message" in the Solution Designer's conversation
- Behavior-defining supplements: none
- Affected design/review basis: round 1 covered SR-002; round 2 is needed for SR-003
- Checks run: none on code (no product code exists yet); the design was walked again, two waiting messages in every end of a turn included
- Post-design task-size/risk classification: `Large`, `High`; the escalation trigger on the input admission was met and is part of the design now
- Applied handoff-rule outcome: `Architecture Design Complete` with `Large` / `High` -> `/architecture_reviewer`; `solution-handoff.md`
- Remaining gaps: ASM-001, RSK-001, RSK-002
- Next action: architecture review, round 2

### SR-004 — Dead code in the changed files

- Phase and classification: `Design Impact`
- Trigger: `design-review-report.md`, ARCH-REV-002, round 2, Fail
- Triggering finding IDs: AR-006. AR-001 to AR-005 are resolved
- Reality check: real; the search was repeated and confirms it
- Prior authoritative status: requirements Approved (SR-003); design Ready (SR-003), review Fail
- Current authoritative status: requirements Approved (SR-003, unchanged); design Ready (SR-004)
- What changed: `queuedEntryCount`, `isInterruptRequested` and `pendingCount` are in the removal plan. `processState` stays, with its reason. The same search over every changed file added `setMcpServers?` to the plan, recorded why `setCachedModuleForTesting` stays, and led to FU-003
- Suggestions taken over: `waitsInTurn` is now `keepWaitingInTurn`; a sentence at `AcpTurnPrompts` about a waiting client prompt
- Scenario-basis changes: none
- Canonical sections changed: `design-spec.md` (Removal Plan, Ownership Map, Interface Boundary Mapping, Design Walk); `follow-ups.md` (FU-003); `investigation-notes.md`; `docs/design-cases.md` (Case 65)
- Intended behavior changed: `No`
- Approval: SR-003 stays valid
- Affected design/review basis: round 2 covered everything else of SR-003, which is unchanged
- Checks run: the word search; no tests (no product code exists yet)
- Post-design task-size/risk classification: `Large`, `High` (unchanged)
- Applied handoff-rule outcome: `Architecture Design Complete` with `Large` / `High` -> `/architecture_reviewer`; `solution-handoff.md`
- Remaining gaps: ASM-001, RSK-001, RSK-002
- Next action: architecture review, round 3
- Review result (added 2026-12-24): Pass, ARCH-REV-003, round 3 (`design-review-report.md`); the reviewer handed the package to `/implementation_engineer`. Its open Low finding AR-007 is a wrong reference and is corrected in `design-spec.md` (Removal Plan) and `follow-ups.md` (FU-003); no design change

### SR-005 — A resent message is known at its end, not at its start

- Phase and classification: `Design Impact`
- Trigger: `implementation-handoff.md`, IR-001; `evidence/IMP-DI1-grok-remote-turn-ids.log`
- Triggering finding IDs: IMP-DI1
- Reality check: real. Grok's own wake-ups happen in daily use (a background command ends), and the old rule would have shown them in no turn
- Prior authoritative status: requirements Approved (SR-003); design Ready (SR-004), review Pass (ARCH-REV-003)
- Current authoritative status: requirements Approved (SR-003, unchanged); design Ready (SR-005)
- Cause: the rule "`remote-turn-` means a resent message" came from recordings in which only messages missed their turn. The recordings of autobyteus-882 and this ticket's `grok-both.log` already showed the same name on Grok's own wakes
- What changed: `prompt_running` keeps `startedByAgent`; the union `startedBy` is dropped. `prompt_completed` gains `mayBeResentMessage`, and `AcpTurnPrompts` uses up an expected message there. This is the implementer's option A. Its text comparison (`resentText`) is not needed: a `remote-turn-` announcement simply gives no notice
- New evidence: `probes/grok-prompt-names.mjs`, `evidence/grok-names-*.log`, seven cases on the real Grok 2.0.25
- Scenario-basis changes: none
- Canonical sections changed: `design-spec.md` (Data Contract, Ownership Map, DS-007, file mapping, Removal Plan, Risks, Design Walk, Guidance 9); `investigation-notes.md`; `docs/design-cases.md` (Case 66)
- Intended behavior changed: `No`
- Approval: SR-003 stays valid
- Affected design/review basis: ARCH-REV-003 covers everything except the Grok turn rule; steps 1 to 3 of the implementation are not affected
- Checks run: the seven probe cases; no repository tests
- Post-design task-size/risk classification: `Large`, `High` (unchanged)
- Applied handoff-rule outcome: `Architecture Design Complete` with `Large` / `High` -> `/architecture_reviewer`; `solution-handoff.md`
- Remaining gaps: ASM-001, RSK-001, RSK-002; the empty wake before a settled message (design spec, Risks)
- Next action: architecture review, round 4, of the changed rule; then step 4 of the implementation

### SR-006 — An empty wake does not use up an undecided message

- Phase and classification: `Design Impact`
- Trigger: `design-review-report.md`, ARCH-REV-004, round 4, Fail
- Triggering finding IDs: AR-008
- Reality check: real; the case is in this ticket's own recording `grok-names-goal-empty.log`
- Prior authoritative status: requirements Approved (SR-003); design Ready (SR-005), review Fail
- Current authoritative status: requirements Approved (SR-003, unchanged); design Ready (SR-006)
- Cause: SR-005 used one word, "expected", for two states, and the sentence about a prompt's end applied to both
- What changed: an end with `mayBeResentMessage` uses up one message settled as `runs_next`, and none when there is none. The recorded case is in the walk and the tests. The optional use of `entries` was considered and not taken; the reason is in Risks
- Scenario-basis changes: none
- Canonical sections changed: `design-spec.md` (Ownership Map, Risks, Design Walk, Guidance 9); `investigation-notes.md`
- Intended behavior changed: `No`
- Approval: SR-003 stays valid
- Affected design/review basis: round 4 confirmed the rest of SR-005
- Checks run: none by the designer; the reviewer's replay of all seven recordings is right with this rule
- Post-design task-size/risk classification: `Large`, `High` (unchanged)
- Applied handoff-rule outcome: `Architecture Design Complete` with `Large` / `High` -> `/architecture_reviewer`; `solution-handoff.md`
- Remaining gaps: ASM-001, RSK-001, RSK-002; the empty wake after a settlement (Risks)
- Next action: architecture review, round 5, of the corrected sentence

### SR-007 — The app's message box cannot send while the agent works

- Phase and classification: `Requirement Gap`
- Trigger: message of `/api_e2e_engineer`, 2026-12-24; `evidence/api-e2e/J-CL/J-CL-composer-while-running.md`
- Triggering finding IDs: J-CL (message box)
- Reality check: real; reproduced in the app, and it is the first case the Task names
- Prior authoritative status: requirements Approved (SR-003); design Ready (SR-006), review Pass (ARCH-REV-005)
- Current authoritative status: requirements Approved (SR-003) except the proposed UC-016 / REQ-011 / AC-015, `Ready for Approval`; design unchanged and Ready for the approved part
- Cause: UC-001 assumed that the user can send to a working agent; the path was not traced from the message box
- What changed: the gap, a proposal and the question DEC-009 are recorded. FU-007 and FU-008 were sent
- Canonical sections changed: `requirements-doc.md` (status, UC-016, REQ-011, AC-015, DEC-009); `investigation-notes.md`; `follow-ups.md`
- Intended behavior changed: `Yes`, proposed: what the button and Enter do while an agent works
- Approval: open; needs Ryan (visible behavior)
- Affected design/review basis: none of the reviewed design. If approved, the design gains a part in `autobyteus-web`, which it leaves alone today
- Checks run: none; code and records read
- Post-design task-size/risk classification: to be repeated after the answer
- Applied handoff-rule outcome: none; approval hold. `/api_e2e_engineer` continues with every other check and reports the message box as Not Proven
- Remaining gaps: DEC-009, ASM-001, RSK-001, RSK-002
- Next action: Ryan's answer

### SR-008 — The recorded start time, not a new line in the desktop panel

- Phase and classification: `Requirement Gap` (wording)
- Trigger: message of `/api_e2e_engineer`, 2026-12-24; `evidence/api-e2e/J-CL/J-CL-02-answer-while-command-runs.md`, `J-CL-02-panel-running.png`
- Triggering finding IDs: AC-011
- Reality check: real as a contradiction in the text; no fault in the product
- Prior authoritative status: requirements Approved (SR-003), with DEC-009 open (SR-007); design Ready (SR-006)
- Current authoritative status: the same, with the corrected wording
- Cause: REQ-009 promised a start time in "the panel" and also "the existing views"; the desktop panel shows it only for Codex (`BackgroundTaskPanel.vue`, `snapshotView`), the phone's page for every runtime (`MobileBackgroundTasks.vue`)
- What changed: UC-014, REQ-009, AC-011 and DEC-010
- Intended behavior changed: `No` for the design, which only ever made the recorded time correct
- Approval: Solution Designer within the direction (DEC-010); Ryan informed
- Affected design/review basis: none
- Checks run: none; code read
- Applied handoff-rule outcome: none; the answer went to `/api_e2e_engineer`, which asked
- Remaining gaps: DEC-009, ASM-001, RSK-001, RSK-002
- Next action: Ryan's answer to DEC-009

### SR-009 — Evidence decision: the message box stays required

- Phase and classification: `Evidence Decision` (DEC-011)
- Trigger: request of `/api_e2e_engineer`, 2026-12-24, for round 2; `api-e2e-execution-coverage-report.md`, AC-001 and AC-003
- Triggering finding IDs: J-CL-01
- Reality check: real; the same gap as SR-007
- Prior authoritative status: requirements Approved (SR-003, wording SR-008), DEC-009 open; design Ready (SR-006)
- Current authoritative status: the same
- What changed: DEC-011. The app's own connection is accepted as evidence for what the agent does with the user's message; sending from the message box is not accepted as an unverified risk
- Intended behavior changed: `No`
- Approval: Solution Designer (an evidence choice that drops nothing); Ryan informed
- Affected design/review basis: none
- Checks run: none; the report read
- Applied handoff-rule outcome: `Evidence Decision` -> `/api_e2e_engineer`; `solution-handoff.md`
- Remaining gaps: DEC-009, ASM-001, RSK-001, RSK-002
- Next action: API/E2E finishes round 2; Ryan's answer to DEC-009 decides what follows

### SR-010 — The message box sends to a working agent

- Phase and classification: requirements approved, design extended
- Trigger: Ryan's answer to DEC-009, 2026-12-25, in the Solution Designer's conversation
- Triggering finding IDs: J-CL-01 (message box)
- Prior authoritative status: requirements Approved (SR-003, wording SR-008) with UC-016 / REQ-011 / AC-015 open; design Ready (SR-006); API/E2E round 2 Blocked on DEC-009 only
- Current authoritative status: requirements Approved (SR-010); design Ready (SR-010)
- What changed: DEC-009 decided (Stop while the box is empty, Send once there is something to send); DEC-012 (Enter only sends). Design: DS-010 and DS-011, five source files of `autobyteus-web`, three of its docs. Two gaps behind the box found while tracing: "sending" never ended for a running Team or Org member, and a failed send would have shown a working agent as Error without Stop
- Scenario-basis changes: UC-016 is `Changed`, Supported Normal Scenario
- Canonical sections changed: `requirements-doc.md`; `design-spec.md` (all sections that name SR-010, UC-016, DS-010 or DS-011); `investigation-notes.md`; `follow-ups.md` (FU-013); `docs/design-cases.md` (Case 67)
- Intended behavior changed: `Yes`, approved by Ryan
- Approval: Ryan for DEC-009; Solution Designer within it for DEC-012, Ryan informed
- Affected design/review basis: nothing reviewed so far changes; the runtime part and its validation stay valid
- Checks run: none; code, tests and recorded evidence read
- Post-design task-size/risk classification: `Large`, `High` for the whole solution (unchanged); the added part alone is small and of low risk
- Applied handoff-rule outcome: `Architecture Design Complete` with `Large` / `High` -> `/architecture_reviewer`; `solution-handoff.md`
- Remaining gaps: ASM-001, RSK-001
- Next action: architecture review, round 6, of the added part only

### SR-011 — A refused message does not touch the running turn

- Phase and classification: design correction (`Design Impact`)
- Trigger: ARCH-REV-006, `design-review-report.md` round 6
- Triggering finding IDs: AR-009 (Medium), AR-010 (Low)
- Reality check: AR-009 passes. A user writes to a working agent for the reason the ticket exists; one coincidence, the refusal (its Task is being closed, or its record cannot be read)
- Prior authoritative status: design Ready (SR-010), review Fail for the added part
- Current authoritative status: requirements Approved; design Ready (SR-011)
- What changed: `showFailedSend` in `pendingTray.ts` shows every send that failed or was refused, in the form `failLocalSubmission` has today; the projector uses it instead of `handleError`. The reviewer's smaller fix was not taken, because the refused message would stay shown as waiting (Tradeoffs). AC-015, Guidance 13 and the walk say when the button is Send and when Stop after a failure. FU-014 added
- Intended behavior changed: `No`; AC-015 states what REQ-011 already implies
- Affected design/review basis: UC-016's failure path only
- Checks run: none by me; the reviewer's probe log covers both forms
- Post-design task-size/risk classification: `Large`, `High` (unchanged)
- Applied handoff-rule outcome: `Architecture Design Complete` with `Large` / `High` -> `/architecture_reviewer`; `solution-handoff.md`
- Remaining gaps: ASM-001, RSK-001
- Next action: architecture review, round 7, of the two findings

### SR-012 — Stop on Antigravity keeps the waiting messages

- Phase and classification: requirements clarified (`Requirement Gap`), design extended
- Trigger: CRR-005, `code-review-report.md` round 5; origin API-REV-003 (J3-STOPQ-AGY, SDD-20)
- Triggering finding IDs: CR-003 (High)
- Reality check: passes. The user corrects a working agent, sees "Queued" and presses Stop so that it acts on the message. No coincidence
- Prior authoritative status: requirements Approved (SR-011), design Ready (SR-011), API/E2E round 3 Fail on this point only
- Current authoritative status: requirements Approved (SR-012); design Ready (SR-012)
- What changed: REQ-008, REQ-010, UC-009 and UC-010 say what Stop does with a waiting message on every runtime where one waits; AC-016 new; DEC-013 (it starts the next turn), DEC-014 (a program that dies by itself: FU-017). Design: DS-012, three source files of the Antigravity backend, two docs. Design case 68
- Intended behavior changed: `Yes`, within the direction: "never lost" and "at once" are Ryan's; the answer is the one the other runtimes give
- Approval: Solution Designer within the direction, Ryan informed in the Solution Designer's conversation, 2026-12-25
- Affected design/review basis: Stop on Antigravity only. The runtime part, the message box and their validation stay valid
- Checks run: none executed; code, tests, docs and the recorded evidence read
- Post-design task-size/risk classification: `Large`, `High` (unchanged; the part itself changes a runtime's lifecycle)
- Applied handoff-rule outcome: `Architecture Design Complete` with `Large` / `High` -> `/architecture_reviewer`; `solution-handoff.md`
- Remaining gaps: ASM-001, RSK-001
- Next action: architecture review, round 8, of SR-012

### SR-013 — After a Stop, the end of the program is still proven

- Phase and classification: design correction (`Design Impact`)
- Trigger: ARCH-REV-008, `design-review-report.md` round 8
- Triggering finding IDs: AR-011 (Medium), AR-012 (Low), AR-013 (Low)
- Reality check: AR-011 passes. Saving Team settings for a working member with a waiting message is normal use (MP-004); a Stop that cannot confirm the end is one coincidence and was seen (MP-003)
- Prior authoritative status: design Ready (SR-012), review Fail for SR-012 only
- Current authoritative status: requirements Approved; design Ready (SR-013)
- What changed: the backend keeps the program it started until its end is proven, in every state; `terminate` sets `ended`, ends what there is, waits for an unanswered start, and only then accepts. The order at Stop, the fence and a Stop before the text are said exactly. A failed reopening shows its reason when that is safe. Two edges in the dependency table
- Intended behavior changed: `No`; AC-016 names what "ends" means
- Affected design/review basis: DS-012 only
- Checks run: none by me; the reviewer's model over the real `AgentRun` covers the three cases with this rule ("proving")
- Post-design task-size/risk classification: `Large`, `High` (unchanged)
- Applied handoff-rule outcome: `Architecture Design Complete` with `Large` / `High` -> `/architecture_reviewer`; `solution-handoff.md`
- Remaining gaps: ASM-001, RSK-001
- Next action: architecture review, round 9, of the three findings

### SR-014 — A beta release belongs to the ticket

- Phase and classification: requirements, delivery scope; evidence-only correction of two design sentences
- Trigger: Ryan, 2026-12-25, in the Solution Designer's conversation; `release-deployment-report.md` (DR-001), Notes For Later Rounds
- Triggering finding IDs: TR-001 (already fixed in IR-006)
- Prior authoritative status: requirements Approved, design Ready (SR-013); delivery Blocked at the base merge (DR-001)
- Current authoritative status: requirements Approved, design Ready (SR-014); delivery still waits for the merge
- What changed: DEC-015, a beta release after the merge. The design says what the code does since IR-006: ending the agent while it reopens cancels the message without an error
- Intended behavior of the software changed: `No`
- Approval: Ryan (DEC-015)
- Affected design/review basis: none
- Checks run: none
- Post-design task-size/risk classification: `Large`, `High` (unchanged)
- Applied handoff-rule outcome: no rule; sent to `/delivery_engineer` because Ryan asked for it
- Next action: the merge (`/implementation_engineer`, DR-001), the usual route, then finalization and the beta

### SR-015 — A Grok 2 turn that took a message is counted and priced right

- Phase and classification: design correction (`Design Impact`), with a requirement that names the preserved behavior
- Trigger: CRR-011, `code-review-report.md` round 9, after the base merge (IR-008)
- Triggering finding IDs: CR-006 (High); `FU-022` is the same case and no follow-up
- Reality check: passes. Writing to an agent while it writes its answer in a long conversation is normal use, and since REQ-011 the message box offers it; no coincidence is needed. The message that just misses the turn needs one, passes too, and is accepted as low risk (DEC-017)
- Prior authoritative status: requirements Approved, design Ready (SR-014); source review Fail
- Current authoritative status: requirements Approved, design Ready (SR-015)
- What changed: REQ-012, AC-017, DEC-016, DEC-017; DS-013, Guidance 18 to 20; the session notes which calls a message brought after a finished answer, and Grok's usage builder adds them to Grok's number
- Intended behavior changed: `No`; `REQ-030` and `AC-028` of the token area are kept. One accepted loss: no usage for a message that just missed its turn
- Approval: Solution Designer within the direction, Ryan informed in the Solution Designer's conversation, 2026-12-25
- After the handoff, same day: Ryan accepts small problems a user would not care about (his words in DEC-017). DEC-016 stays, because a cost shown twice as high is not small and the change is; rarer count differences are accepted
- Affected design/review basis: the usage of Grok 2 turns only. The merge, the message flow and the other runtimes stay valid
- Checks run: 19 cases on real Grok 2.0.25 with a scripted local model; the rule replayed over them, 22 of 22 prompts with usage right (`evidence/grok-call-count.log`). No product code run
- Post-design task-size/risk classification: `Large`, `High` (unchanged; the part itself is small)
- Applied handoff-rule outcome: `Architecture Design Complete` with `Large` / `High` -> `/architecture_reviewer`; `solution-handoff.md`
- Remaining gaps: ASM-001, RSK-001
- Next action: architecture review, round 10, of SR-015

### SR-016 — The same count for a stopped or failed turn

- Phase and classification: design correction (`Design Impact`), one condition
- Trigger: IR-009, `implementation-handoff.md`; `evidence/IMP-76-grok-stopped-turn-counts.log`
- Reality check: passes. Stop after writing to an agent that has run commands is normal use. The effect is small (one call too few, seldom a price step), but the fix is one condition in code that is being written, so it is made (Ryan, 2026-12-25: small problems with an easy fix get fixed)
- Prior authoritative status: design Ready (SR-015, ARCH-REV-010 Pass); implementation waits for this decision
- Current authoritative status: requirements Approved, design Ready (SR-016)
- What changed: the implementer's proposal is accepted: nothing is taken off when the prompt has called a tool. `toolCalled` replaces `lastUnfinished` instead of being added to it, because without a tool call the last added call is always the one that was cut off. DS-013, Guidance 18 to 20
- Intended behavior changed: `No` (REQ-012, AC-017)
- Affected design/review basis: the count of a stopped or failed Grok 2 prompt that took a message
- Checks run: two more cases on real Grok 2.0.25; the final rule replayed over my 21 cases, none wrong (`evidence/grok-call-count.log`). For the 8 cases of IMP-76 the implementer's run of the same condition is the proof. No product code run
- Post-design task-size/risk classification: `Large`, `High` (unchanged; this correction is one condition)
- Applied handoff-rule outcome: `Architecture Design Complete` with `Large` / `High` -> `/architecture_reviewer`; `solution-handoff.md`
- Next action: a short architecture review, round 11, of this condition
