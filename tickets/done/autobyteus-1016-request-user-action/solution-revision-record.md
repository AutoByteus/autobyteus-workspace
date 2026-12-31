# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Approved | UC-001 to UC-012, REQ-001 to REQ-015 | Behavior approved; the look goes to the Product Team |
| SR-002 | Requirements | The user's conversation of 2026-12-30 about the tool's input | N/A | Approved | Approved | UC-002, UC-004, UC-013; REQ-002, 003, 005, 008; AC-003, 007, 011, 012, 015; DEC-002, 003 | Three actions with their own arguments |
| SR-003 | Requirements | Product Team, first design for review, 2026-12-30 | Its three questions; a damaged file | Approved | Approved | UC-010; REQ-004, REQ-010; DEC-009 to DEC-011 | Gaps the design found are closed |

## Revision Entries

### SR-001 — One tool for actions and questions

- Classification: Initial Baseline
- Trigger: Task autobyteus-1016
- Prior status: N/A
- Current status: requirements Approved for behavior; design not started
- Why recorded: basis for the Product Design request and the architecture
- Sections: all of `requirements-doc.md` and `investigation-notes.md`
- Supplements added: `evidence/tool-use-measurement.md`
- Product design evidence: none yet
- Intended behavior changed: No (first baseline)
- Approval: Solution Designer within the direction, 2026-12-29; the user informed in the Solution Designer's conversation
- Task-size/risk classification: N/A
- Remaining gaps: the UI specification; ASM-001
- Next action: Product Design request; architecture investigation of the server part meanwhile

### SR-002 — Three actions, each with its own arguments

- Classification: Refinement (user change to intended behavior)
- Trigger: the user asked to settle the input before the design goes on, 2026-12-30
- Prior and current status: requirements Approved, design not started
- Changed: `action` is one of `answer_questions`, `review_files`, `other`; reviewing files is its own use case (UC-013);
  picking several choices is possible; no argument for a link; no taking back without a new request
- Intended behavior changed: Yes
- Approval: the user, in the Solution Designer's conversation, 2026-12-30: "this is actually quite nice", "you can send to the
  computer product designer, send a message to there to design the product UI"
- Affected basis: the Product Design request was paused and is sent again on this basis
- Measured on 2026-12-30: 62 of 63 and 0 of 27 (evidence, round 3)
- Remaining gaps: the UI specification; ASM-001
- Next action: Product Design; architecture investigation

### SR-003 — What the first design showed

- Classification: Refinement
- Trigger: the Product Team's first design (revision ce672a83 of its repository), 2026-12-30
- Prior and current status: requirements Approved; the look in review
- Changed: Send without any answer; a stopped agent keeps its request; the mark on the list's heading; hands on every row confirmed
- Correction: `requirements-doc.md` of SR-002 held its middle part several times and cut the rows DEC-002 and DEC-003, through
  a faulty edit. It is whole again; no requirement was lost
- Intended behavior changed: only where it was not yet said
- Approval: Solution Designer within the direction, 2026-12-30; the user informed
- Remaining gaps: the user's look at the design; the UI specification; ASM-001
- Next action: the design's correction and final package; architecture

### SR-004 — The waiting agent's row says it in words

- Classification: Refinement (user change to intended behavior)
- Trigger: the user, 2026-12-30: "on that agent itself, we might need to show, for example, needs user"
- Prior and current status: requirements Approved; the look in review
- Changed: REQ-010 and DEC-012: the row of the agent that waits says it in words; the rows above it keep the hand
- Intended behavior changed: Yes
- Approval: the user, in his words above. That only this row has words is the Solution Designer's proposal, shown to him with the design
- Product design evidence: `handoffs/product-design-revision-1.md`
- Remaining gaps: the user's look at the design; the UI specification; ASM-001
- Next action: the design's revision; architecture

### SR-005 — A cleaner look, and three places where the logic read wrong

- Classification: Refinement
- Trigger: the user, 2026-12-30: "You will review the UI and the style and make the UI clean as well and the logic"
- Product design evidence: revision 521ef022 looked at in full; `handoffs/product-design-revision-2.md`
- Changed: a row above the waiting agent has a hand only while it is folded (DEC-011); a single question is its own heading
  (REQ-003); a closed request says that it was asked (REQ-009); wording "Needs you" (REQ-010, AC-008)
- Intended behavior changed: Yes, in how it is shown
- Approval: Solution Designer, asked by the user to make it clean; shown to him with the design
- Affected basis: the data contract is not touched; the list of runs a request concerns stays the same
- Remaining gaps: the user's look at the design; the UI specification; ASM-001
- Next action: the design's revision; architecture

### SR-006 — The cleaner design reviewed

- Classification: Refinement
- Trigger: the Product Team's revision f1030a6c, 2026-12-30
- Product design evidence: every state looked at in its pictures, and a question with several choices in the running design
- Changed: DEC-013 (a closed request on the phone is plain text), DEC-014 (text left with Back is not sent), Show as the main button
- Intended behavior changed: Yes, in how it is shown
- Approval: Solution Designer for look and logic; the user looks at it now
- Follow-ups: FU-003
- Remaining gaps: the user's word on the design; the UI specification; ASM-001
- Next action: his word, then the specification and final screens; `design-spec.md`

### SR-007 — The user's word on the design: the hand instead of words

- Classification: Refinement
- Trigger: the user, 2026-12-30, after trying the design, with two pictures: "I like your small hands to replace the [needs
  you]. ... The small hands is really great. ... Let's do not use needs you. Also, the small hand on the workspace is not
  needed. Please remove it."
- Changed: REQ-010, UC-005, AC-008, DEC-011, DEC-012; new DEC-015. The hand after the name on every row; no words; none on the
  list's heading; the chat's heading, the row's age and the row's buttons stay as today
- Intended behavior changed: Yes, in how it is shown
- Approval: the user, in his words above. For the marks only (corrected in SR-008: the card's look was not
  approved with them). The hand's place after the name, and that a closed folder and the
  strip of the closed list keep theirs, are the Solution Designer's, told to him
- Product design evidence: `handoffs/product-design-revision-3.md`
- Remaining gaps: the revised screens and the UI specification; ASM-001
- Next action: the design's revision and its specification; `design-spec.md`

### SR-008 — The card's look refused

- Classification: Refinement
- Trigger: the user, 2026-12-30, with a picture of one question with three choices: "is this UI really good? Is this really
  clean? ... There are three small squares and the send is below that and I feel like it doesn't have any style at all." With a second picture, one question in his own words: "And also this one as well. It's pretty ugly."
- Correction: SR-007 took his word on the marks as approval of the card too. It was not.
- Finding: twice the card was corrected by taking things away. That does not lead to a look he likes; he chooses between
  finished directions instead
- Changed: approval state only; behavior, data and marks unchanged
- Product design evidence: `handoffs/product-design-revision-4.md`
- Approval: open; the user chooses
- Next action: directions for the card; `design-spec.md` for everything that does not depend on its look

### SR-009 — The technical design

- Classification: Design, with one requirement added
- Trigger: architecture investigation and the design walk, 2026-12-30
- Changed: `design-spec.md` written; investigation notes completed; new UC-014, REQ-016, AC-016 and DEC-016 (the chat of an agent on another node shows
  its open card); new AC-017 (card and hand go at once on the device where he answered)
- Intended behavior changed: Yes, two gaps closed within the direction: without them he could not read a question in one kind of chat, and could answer
  twice while the agent still works
- Approval: Solution Designer, within the direction; the user is told
- Classification of the solution: Large, High risk
- Remaining gaps: the card's look (the user chooses) and the UI specification; ASM-001
- Next action: the directions for the card; then link the specification, and architecture review

### SR-010 — Direction A for the card

- Classification: Product design
- Trigger: the Product Team's three directions (2e34e971); the user's word, 2026-12-30: "You should review the UI yourself because you know the logic
  ... After you review, if it's a pass, then it's an automatic pass from my side."
- Reviewed: every example of direction A in the browser on the computer, the pictures of all three on both devices. Two faults in the logic: a double
  click or Enter removes a picked answer, and Send is pale although it sends when all questions are optional
- Changed: DEC-017; `handoffs/product-design-revision-5.md`
- Intended behavior changed: No; REQ-003 and REQ-004 are met more strictly
- Approval: the user gave the approval of the UI to the Solution Designer's review
- Remaining gaps: the corrected screens and the UI specification; the phone in the browser, step by step; ASM-001
- Next action: review the corrected design; then link the specification, and architecture review

### SR-011 — The UI passes

- Classification: Product design; approval
- Trigger: the Product Team's revision 5 with specification (d0e4c2ab, interface 6de5197c)
- Reviewed: the whole specification, all 45 screens (English at reading size, Chinese as an overview), and the four corrections by hand in a browser on both
  devices: double click, second click, Enter, arrows, "No answer", missing answers, a file opened and changes asked for, a kept draft, the hands' number.
  No error on either page. Not checked: a real phone with its keyboard, a screen reader
- Changed: approval and supplement in the requirements; the design spec links the specification and says how a refused answer and a message on its way look;
  FU-004 added
- Intended behavior changed: No
- Approval: passed by the Solution Designer; the user, 2026-12-30: "After you review, if it's a pass, then it's an automatic pass from my side."
- Classification of the solution: Large, High risk
- Remaining gaps: ASM-001; real phone, for validation
- Next action: independent architecture review

### SR-012 — A delegating agent reads that an agent waits for the user

- Classification: Requirement Gap, closed within the direction; the package was in architecture review (SR-011)
- Trigger: the user, 2026-12-30: "Did we make the getAgentStatus also reflect the current agent status? Because for example, it's waiting for the user, right?"
- Finding: `get_agent_status` was not in the design. It would say "idle" of an agent that waits, the same as of a finished one
- Changed: UC-015, REQ-017, AC-018, DEC-018; design D-12, DS-007, two server files and the composition
- Intended behavior changed: Yes, one field added to one tool's answer
- Approval: the user raised it; Solution Designer within the direction, the user told
- Classification of the solution: unchanged, Large, High risk
- Next action: the architecture review continues on SR-012

### SR-013 — The way back of an answer, the card further back, and what an agent waits for

- Classification: Design Impact (ARCH-REV-001, AR-001 to AR-007); and a change of the user to REQ-017
- Trigger: the architecture review's Fail on SR-012; the user, 2026-12-30, on `waiting_for_user: true`: "if you already put waiting for user, why don't you
  give it more details? ... normally the data agent status is used by project task manager"
- Reality check: AR-001 a node that can't start the agent refuses, one act of his. AR-002 the same for a message in the box. AR-003 two agents ask in the same
  hour, one here and one on another node. AR-006 agents he waits for keep writing to the one that asked. Each has a reason and at most one
  coincidence. AR-004, AR-005 and AR-007 are about the structure. All seven read in the code and accepted
- Changed: design D-1, D-3 to D-5, D-9, D-11, D-12, new D-13 and D-14, contract C (`request`) and F, DS-003's way back, mapping, tests, walk; UC-015, REQ-017,
  AC-018, DEC-016 (known limits), DEC-018; `docs/design-cases.md` Case 98
- Not taken: Suggestion 2 (an answer that waits and is lost with a restart stays hidden on that device until a reload): two coincidences
- Intended behavior changed: only REQ-017, as the user asked
- Approval: the user's word for REQ-017; the rest is technical
- Classification of the solution: unchanged, Large, High risk
- Next action: architecture review, round 2

### SR-014 — Two evidence decisions for validation

- Classification: Evidence Decision; neither the requirements nor the design change
- Trigger: API/E2E, round 1, 2026-12-30: no test vault for the real models (API-03), and this Mac over the load limit
- DEC-020: the heavy checks run on this Mac now, also above a load of 20; none is dropped. The user, on seeing the limit: "just let it run ... No worry, we
  currently are good." It holds for this ticket; `TESTING.md` is unchanged
- DEC-019: the measurement with real models needs the user, since it uses his sign-ins; asked, not answered yet
- Also: FU-001 names that a delegating agent can't read what an agent on another node asks
- Next action: the user's answer to DEC-019

### SR-015 — A run that is put away takes its request with it

- Classification: Design Impact
- Trigger: API-REV-001, API-F-001 (`MSP-1016-10`); CRR-003, CR-005, High: after an archive on the computer the row goes on both devices, and the form stays open on the phone
- Reality check: one user puts a run away on one device while the other still shows its chat. A reason, no coincidence; AC-009 names it. Accepted
- Cause: the design let only the row go, and its walk looked at rows. AC-009 says "the marks and the form"
- Decided: archive ends the request, as delete does (DEC-021); one notice, from the guard that every archive and delete passes; the runs below an archived one too; the group
  archive goes through that guard; the web's rule for "lacked, but waits" goes
- Found in the walk by the same question: a Task closed by the node that delegated the run also left the form open here. The feed now asks that record
- Changed: design D-15, DS-008, the lifecycle of C, UC-010's rows, boundaries, mapping, removals, tests, walk; UC-010 and REQ-011 say "form"; DEC-021; `docs/design-cases.md` Case 100.
  AR-008 and AR-009 (Low, ARCH-REV-002) are written in
- Intended behavior changed: No; UC-010 and REQ-011 now say what AC-009 said
- Approval: Solution Designer within the direction; the user is told
- Classification of the solution: unchanged, Large, High risk
- Remaining gaps: DEC-019 waits for the user
- Next action: architecture review of SR-015; then implementation, source review, and API/E2E with `MSP-1016-10` unchanged

### SR-016 — A refused group archive says why

- Classification: Design Impact
- Trigger: ARCH-REV-003, Fail: AR-010 (Medium), AR-011 (Low)
- Reality check: AR-010, he clicks "Archive all runs" while an agent that one of the runs delegated to works on. One act, a reason, no coincidence. AR-011 is about two
  sentences on today's code; both read again and wrong. Both accepted
- Changed: D-15 (`failureReasons`; the guard looks one step down; only the Workspaces view reads six), mapping, interface, tests, walk; UC-016, REQ-018, AC-019, DEC-022;
  FU-005 by the reviewer
- Intended behavior changed: Yes, outside the tool: the group archive refuses what every other archive refuses, and says why. autobyteus-461 decided the rule
- Approval: Solution Designer within the direction; the user is told
- Classification of the solution: unchanged, Large, High risk
- Remaining gaps: DEC-019 waits for the user
- Next action: architecture review, round 4

### SR-017 — The final test with real models may use his sign-ins

- Classification: Evidence Decision; neither the requirements nor the design change
- Trigger: the user's answer to DEC-019, 2026-12-30: "Yeah, of course the tester will use my signed ones", "Signed in runtime, You should ask the tester to write it in its memory."
- DEC-019: decided. The gated measurement runs with his Codex, Claude and Antigravity sign-ins on this Mac, on the finished build.
  He means it as a standing rule: the tester notes it in its memory
- Also: architecture review round 4 passed SR-016 (ARCH-REV-004)
- Intended behavior changed: No
- Remaining gaps: none for the user
- Next action: API/E2E runs it in its next round (`handoffs/evidence-decision-019.md`)

### Receipt (2026-12-30)

`Terminal`. Checked by the Solution Designer against DR-001: the merge faac764019 and the records a1568251ea are in `origin/personal`; the merged code tells `runsPutAway` from the guard, with the runs
below an archived one, and `lackedRunIds` is gone; `MSP-1016-10` passes for delete and archive, `MSP-1016-13` shows the reason of a refused run; the live measurement (`API-10-final.md`) is 20, 21 and 21 of 21
wanted and 0 of 9 unwanted per runtime. The worktree and branches are gone. Not released. FU-001 to FU-005 went to the Project Task Manager with the result.
