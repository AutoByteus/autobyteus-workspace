# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative. The first part of this ticket (Switch button) had no architecture review.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1, first review of Grok 2.x agent runs | SR-006, SR-007 | N/A | Fail | 9.0; 7 (categories 5 and 8) | AR-001 to AR-005 |
| ARCH-REV-002 | 2, SR-009 after ARCH-REV-001 and the SDK experiment | SR-008, SR-009 | Fail | Fail | 9.7; 7 (category 2) | AR-001 to AR-005 resolved; AR-006, AR-007 new |
| ARCH-REV-003 | 3, SR-011 after ARCH-REV-002 | SR-010, SR-011 | Fail | Pass | 10.0; 9.5 (category 6) | AR-006, AR-007 resolved; AR-008 new |
| ARCH-REV-004 | 4, SR-014: the plan's usage limits | SR-012 to SR-014 | Pass | Pass | 10.0; 10 | AR-008 closed |
| ARCH-REV-005 | 5, SR-015: turns Grok starts itself | SR-015 | Pass | Fail | 9.7; 7 (category 2) | AR-009 new |
| ARCH-REV-006 | 6, SR-016: every turn Grok starts itself | SR-016 | Fail | Fail | 9.7; 7 (category 11) | AR-009 resolved; AR-010 new |
| ARCH-REV-007 | 7, SR-017: a message joins the turn Grok started itself | SR-017 | Fail | Pass | 10.0; 9.5 (category 10) | AR-010 resolved; AR-011 new (Low) |

## Revision Entries

### ARCH-REV-001 — Baseline for Grok 2.x agent runs

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1; the design package of the second part, commit `9afb2348d4`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`, none
- Relevant solution revision IDs: SR-006, SR-007
- Prior authoritative decision: N/A
- Current authoritative decision: Fail, `Design Impact`
- What baseline was established: readiness, reopen, session meta, effort, usage limits, dependencies and the removal of the old message hold, checked against the code and the real Grok 1.0.41, 1.0.116 and 2.0.25. Open: the readers of the new usage record, the model of a restored run, the token rule's claim for U-4, the capability gate

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002 (High), AR-003 (Medium), AR-004 (Medium), AR-005 (Low)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: first score, 9.0
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: signed-in 2.x is unseen (U-3, U-4; DEC-013 is with the user)
- Status after this round: paused on 2026-12-20 at the Solution Designer's request. The user wants Grok's official SDK (`@cursor/sdk`) looked at before anything is built. The round was complete when the request came; nothing was handed to implementation. The next round reviews the new solution revision

### ARCH-REV-002 — Five findings resolved, one case of the effort open

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2; design SR-009, requirements SR-008, commit `77a4ee2d10`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`, AR-001 to AR-005
- Relevant solution revision IDs: SR-008, SR-009
- Prior authoritative decision: Fail
- Current authoritative decision: Fail, `Design Impact`
- What changed: the model and the effort as session options were tried on the real Grok 1.0.48, 1.0.116 and 2.0.25 together with our tools and the approval setting (all hold). Every reader of token usage was checked against the new table. The module check was repeated with SR-009's imports

#### Prior Finding Resolution

| Finding | Prior Status | Current Status | Verified In |
| --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | Design, Data Contract, readers' table; the code of each reader |
| AR-002 | Open, High | Resolved | Design, Data Contract and Removal Plan; `review-model-option-tools.txt` |
| AR-003 | Open, Medium | Resolved, option (b) | Design Rules and Testing; DEC-013; notes U-4 |
| AR-004 | Open, Medium | Resolved | Design, Removal Plan and Target File Mapping |
| AR-005 | Open, Low | Resolved | REQ-010, AC-021, design DS-002 |

- New or remaining finding IDs: AR-006 (High), AR-007 (Low)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.0 to 9.7. Categories 1, 5 and 8 to 10 (AR-005, AR-002, AR-001); 10 to 9.5 (AR-004 resolved, AR-007 new); 2 from 8 to 7 (AR-003 resolved, AR-006 new)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: signed-in 2.x is unseen (U-3, U-4, U-6; DEC-013 is with the user)

### ARCH-REV-003 — One effort rule, Pass

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 3; design SR-011, requirements SR-010, commit `03395ea0e8`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`, AR-006, AR-007
- Relevant solution revision IDs: SR-010, SR-011
- Prior authoritative decision: Fail
- Current authoritative decision: Pass
- What changed: every run sends its model and an effort that model offers. The new type was checked against the ACP library, the new import with the module checker (0 new reciprocal pairs)

#### Prior Finding Resolution

| Finding | Prior Status | Current Status | Verified In |
| --- | --- | --- | --- |
| AR-006 | Open, High | Resolved | Design, Data Contract, "Model and effort"; REQ-017, AC-031; `model-state-sources.txt`, `review-effort-after-model-change.txt` |
| AR-007 | Open, Low | Resolved | Design, Change Scope and Testing |

- New or remaining finding IDs: AR-008 (Low)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.7 to 10.0. Category 2 from 7 to 10 (AR-006), 10 from 9.5 to 10 (AR-007), 6 from 10 to 9.5 (AR-008)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: signed-in 2.x is unseen (U-3, U-4, U-6; DEC-013 is with the user)

### ARCH-REV-004 — The plan's usage limits on 2.x, Pass

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 4; only the difference SR-011 to SR-014, commit `5e26a184d5`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`, none
- Relevant solution revision IDs: SR-012, SR-013 (evidence only), SR-014
- Prior authoritative decision: Pass
- Current authoritative decision: Pass
- What changed: `planUsage` has a reading, taken from a real signed-in answer. Walked up to Settings and Model Routing

#### Prior Finding Resolution

| Finding | Prior Status | Current Status | Verified In |
| --- | --- | --- | --- |
| AR-008 | Open, Low | Closed | The import is implemented as accepted |

- New or remaining finding IDs: none
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: category 6 from 9.5 to 10 (AR-008)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the scale of `usedPercent` (U-3), U-4 and U-6, all before the tag
- Not covered: APIF-001 (API-REV-002), a 2.x turn that Grok starts itself never ends. Its cause review is separate

### ARCH-REV-005 — Turns Grok starts itself on 2.x, one name form missing

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 5; only the difference SR-014 to SR-015, commit `ff101d019c`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; CR-004 (CRR-004), APIF-001
- Relevant solution revision IDs: SR-015
- Prior authoritative decision: Pass
- Current authoritative decision: Fail, `Design Impact`
- What changed: the basis of UC-018. Rounds 1 to 4 had accepted "prompt signals proven on 2.x" from a recording that hid the IDs. The new turn rules were walked with the code and tried on both real versions, also with Stop in the gap and a late cancel: they hold. A goal's turns end under a name the new rule does not know

#### Prior Finding Resolution

| Finding | Prior Status | Current Status | Verified In |
| --- | --- | --- | --- |
| CR-004 (source review) | Open, High | Resolved for background commands; the same failure remains for goals, AR-009 | Design, Data Contract; `self-started-turns-*.txt`; `review-self-started-names.txt` |

- New or remaining finding IDs: AR-009 (High)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 10.0 to 9.7. Category 2 from 10 to 7 (AR-009)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: `/loop` on 2.x was not run. U-3's scale, U-4 and U-6 as before

### ARCH-REV-006 — Goals are recognized; a message during a goal can wait without limit

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 6; only the difference SR-015 to SR-016, commit `908fa3303c`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`, AR-009
- Relevant solution revision IDs: SR-016
- Prior authoritative decision: Fail
- Current authoritative decision: Fail, `Design Impact`
- What changed: the name rule needs no list any more, and the notes have their own texts. SR-016 was tried as a prototype through the real AutoByteus server with real Grok 2.0.25. The goal's turns open and end; a message sent in the middle of a goal mostly loses the race against Grok's next turn

#### Prior Finding Resolution

| Finding | Prior Status | Current Status | Verified In |
| --- | --- | --- | --- |
| AR-009 | Open, High | Resolved | Design, Data Contract, walk and tests; `self-started-turns-*.txt`; names on 1.0.48 and for `/compact`; the prototype |

- New or remaining finding IDs: AR-010 (High). In round 5 I had proven the waiting message only on raw Grok, with the message sent at once; the path through `AgentRun` was not walked
- Material classification changes: none; `Medium` / `High` confirmed. The fix may touch the shared input admission
- Score change and the resolved or new findings behind it: 9.7, unchanged. Category 2 from 7 to 10 (AR-009), 11 from 10 to 7 (AR-010)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: a goal created by a signed-in model; U-3's scale, U-4 and U-6 as before

### ARCH-REV-007 — A message joins the turn Grok started itself

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 7; only the difference SR-016 to SR-017, commit `ac396eae43`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`, AR-010
- Relevant solution revision IDs: SR-017
- Prior authoritative decision: Fail
- Current authoritative decision: Pass
- What changed: a message is sent into Grok's own turn at once, by the dispatch Claude and Codex use; one rule in `AcpTurnPrompts` says when a turn is over. AC-022 and DEC-018 changed within REQ-012. I ran the designer's prototype with a stress case of mine: 136 messages and 19 Stops at random moments of a goal on 2.0.25, and the command cases on 1.0.48

#### Prior Finding Resolution

| Finding | Prior Status | Current Status | Verified In |
| --- | --- | --- | --- |
| AR-010 | Open, High | Resolved | Design, Data Contract, DS-006, walk and tests; `join-own-turn.txt`; `review-join-stress.txt` |

- New or remaining finding IDs: AR-011 (Low): three more texts state the old rule
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.7 to 10.0. Category 11 from 7 to 10 (AR-010), 10 from 10 to 9.5 (AR-011)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: three points where the prototype falls short of the design, listed in the report; the 2.x note is not prototyped; U-3's scale, U-4 and U-6 as before
