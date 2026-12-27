# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / handoff of SR-002, replaced by SR-003 during the review | SR-003 | N/A | Fail | 9.0; 7 (categories 1, 3, 11) | AR-001 to AR-005 |
| ARCH-REV-002 | Round 2 / SR-004 | SR-004 | Fail | Fail | 9.5; 7 (categories 3, 11) | AR-001 to AR-006 |
| ARCH-REV-003 | Round 3 / SR-005 | SR-005 | Fail | Pass | 9.95; 9.5 (category 1) | AR-002, AR-006, AR-007 |
| ARCH-REV-004 | Round 4 / SR-006 (DI-01) | SR-006 | Pass | Fail | 9.8; 8 (category 1) | AR-007, AR-008 |
| ARCH-REV-005 | Round 5 / SR-007 | SR-007 | Fail | Pass | 10; 10 | AR-008 |
| ARCH-REV-006 | Round 6 / SR-008 (DI-02) | SR-008 | Pass | Pass | 9.95; 9.5 (category 1) | AR-009 |
| ARCH-REV-007 | Round 7 / SR-009 (CR-001) | SR-009 | Pass | Pass | 10; 10 | AR-009 |
| ARCH-REV-008 | Round 8 / SR-010 (CR-004 to CR-006) | SR-010 | Pass | Fail | 9.6; 8 (categories 3, 11) | AR-010, AR-011 |
| ARCH-REV-009 | Round 9 / SR-011 | SR-011 | Fail | Pass | 10; 10 | AR-010, AR-011 |
| ARCH-REV-010 | Round 10 / SR-012 (autobyteus-87 merged) | SR-012 | Pass | Fail | 9.6; 8 (categories 2, 11) | AR-012 |
| ARCH-REV-011 | Round 11 / SR-013 | SR-013 | Fail | Pass | 10; 10 | AR-012 |
| ARCH-REV-012 | Round 12 / SR-014 (the user's change of DEC-001) | SR-014 | Pass | Fail | 9.5; 8 (categories 3, 11) | AR-013 to AR-016 |
| ARCH-REV-013 | Round 13 / SR-015 | SR-015 | Fail | Pass | 10; 10 | AR-013 to AR-016 |
| ARCH-REV-014 | Round 14 / SR-016 (no way back, no stored switch) | SR-016 | Pass | Fail | 9.5; 7 (category 3) | AR-017 to AR-020 |
| ARCH-REV-015 | Round 15 / SR-017 | SR-017 | Fail | Pass | 10; 10 | AR-017 to AR-020 |

## Revision Entries

### ARCH-REV-001 — First review of Configure switching existing conversations

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 1; the Solution Designer's handoff
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, none
- Relevant solution revision IDs: `SR-003` (SR-002 was replaced before a result was handed off)
- Prior authoritative decision: `N/A`
- Current authoritative decision: `Fail` (`Design Impact`, with one `Requirement Gap`)
- What baseline was established: owners, stored row, team path, interfaces, files, removal and dependencies hold against the code at `a7fef927d4` (86 modules, 61 pairs, one cyclic group of 80; the change adds none). What the design takes from autobyteus-97 was judged on that ticket's design at `0530e63095`, in review. Four situations of one agent conversation do not, and one consequence for an open chat needs the user's word.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None | | | | |

- New or remaining finding IDs: AR-001 (High), AR-002 (High), AR-003 (Medium), AR-004 (High, `Requirement Gap`), AR-005 (Medium)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: first score, 9.0
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: autobyteus-97 can still change; read, not run; the lost-session line in AR-003 and the exact moment in AR-005 follow from the code

### ARCH-REV-002 — SR-004 answers round 1; two gaps left

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 2; SR-004 (`4f2b2c1bf3`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-004; AR-001 to AR-005
- Relevant solution revision IDs: `SR-004`
- Prior authoritative decision: `Fail` (ARCH-REV-001)
- Current authoritative decision: `Fail` (`Design Impact`)
- What changed in the review result: four findings resolved, one narrowed, one new. The requirement changes stay inside the user's direction.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-004 | DS-002 keeps the binding open; DS-005.2 is one queue operation; `attachBinding` on a live run stores ATTACHED and appends no event |
| AR-002 | Open, High | Open, narrowed | SR-004 | Resolved for another runtime (`applyRuntimeSelection` undo). Another model of the same runtime leaves no pending switch: `continuationFor` |
| AR-003 | Open, Medium | Resolved | SR-004 | Row compared with `factsOf` before any stop, `from` from the same reading; `savePick` writes no row for the picked conversation |
| AR-004 | Open, High | Resolved for connected chats | SR-004, DEC-009 | `AgentChatModel.apply` answers `turn_ended` for `TURN_COMPLETED`; the connection stays. A page that never connected: AR-006 |
| AR-005 | Open, Medium | Resolved | SR-004 | Nothing is closed |

- New or remaining finding IDs: AR-002 (High, narrowed), AR-006 (High, new)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.0 to 9.5. Category 1: 7 to 10 (AR-004); category 2: 8 to 10 (AR-003); category 3 stays 7 (AR-002); category 11 stays 7 (AR-001 and AR-005 resolved, AR-006 new)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: autobyteus-97 can still change; read, not run

### ARCH-REV-003 — SR-005 closes the last two gaps

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 3; SR-005 (`377b379941`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-005; AR-002, AR-006
- Relevant solution revision IDs: `SR-005`
- Prior authoritative decision: `Fail` (ARCH-REV-002)
- Current authoritative decision: `Pass`
- What changed in the review result: both open findings resolved; one `Low` about stale revision names

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-002 | Open, High, narrowed | Resolved | SR-005, DS-002 | Launch read before the commit, stored again with `same_session` for both kinds of commit; walked through every failure of `persistAndPublish`: where the pending switch is already cleared, the run is quarantined and left alone |
| AR-006 | Open, High | Resolved | SR-005, DS-006, DEC-010, DEC-012 | `ended` no longer for FAILED; agrees with the SDK contract's text; only the released chat's `load` reads it |

- New or remaining finding IDs: AR-007 (`Low`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.5 to 9.95. Categories 3 and 11: 7 to 10 (AR-002, AR-006); category 1: 10 to 9.5 (AR-007)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: autobyteus-97 can still change; read, not run; the premise of step 2 is unproved

### ARCH-REV-004 — SR-006: a run nobody has spoken in starts plainly

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 4; SR-006 (`623f21caa5`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-006; DI-01 of the Implementation Engineer
- Relevant solution revision IDs: `SR-006`
- Prior authoritative decision: `Pass` (ARCH-REV-003)
- Current authoritative decision: `Fail` (`Design Impact`)
- What changed in the review result: the premise named as unproved in ARCH-REV-003 failed (DI-01). The answer is right, but its rule also reaches the Model Router's run, whose input the activity inspector does not count. The rest of the design stays passed.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-007 | Open, Low | Resolved | SR-006 | Both documents name SR-006 and DEC-013 |

- New or remaining finding IDs: AR-008 (`Medium`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.95 to 9.8. Category 1: 9.5 to 8 (AR-007 resolved, AR-008 new)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: how often a router's turn ends without text was not measured

### ARCH-REV-005 — SR-007: the Model Router's request counts as conversation

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 5; SR-007 (`902f8563fd`, `074b119042`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-007; AR-008
- Relevant solution revision IDs: `SR-007`
- Prior authoritative decision: `Fail` (ARCH-REV-004)
- Current authoritative decision: `Pass`
- What changed in the review result: the one open finding is resolved

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-008 | Open, Medium | Resolved | SR-007, DS-002 | The inspector counts `MODEL_ROUTER_REQUEST_SENDER_ID`; file mapping, walk, tests and Risks agree. Every other notice sender checked in the code: none is an agent's first input |

- New or remaining finding IDs: none
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.8 to 10. Category 1: 8 to 10 (AR-008)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: autobyteus-97 can still change; the plain start on Claude and the other external runtimes is read, not run

### ARCH-REV-006 — SR-008: each switch of a live agent counts

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 6; SR-008 (`13b9eebab0`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-008; DI-02 of the Implementation Engineer
- Relevant solution revision IDs: `SR-008`
- Prior authoritative decision: `Pass` (ARCH-REV-005)
- Current authoritative decision: `Pass`
- What changed in the review result: the consequence for autobyteus-844's take-back, which no round had named, is accepted (DEC-014). That stopped conversations and team members keep the take-back was read in the code and holds.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None open | | | | |

- New or remaining finding IDs: AR-009 (`Low`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 10 to 9.95. Category 1: 10 to 9.5 (AR-009)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: autobyteus-97 can still change; the take-back of a team member was read, not run

### ARCH-REV-007 — SR-009: a pick is saved whatever the other models do

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 7; SR-009 (`50308a159e`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-009; CR-001 of the Code Reviewer
- Relevant solution revision IDs: `SR-009`
- Prior authoritative decision: `Pass` (ARCH-REV-006), which did not hold for UC-009 in a team (CR-001)
- Current authoritative decision: `Pass`
- What changed in the review result: every earlier round had passed "runs the same save" without asking what that save refuses. The design's answer is right. No reader of a saved override relies on its models having been usable.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-009 | Open, Low | Resolved | SR-008 corrected (`462e126f58`) | DEC-014 and Key Tradeoffs: a row only for a switch that starts a new session |

- New or remaining finding IDs: none
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.95 to 10. Category 1: 9.5 to 10 (AR-009)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: autobyteus-97 is not merged; that the other conversations follow while a model is down was read, not run

### ARCH-REV-008 — SR-010: the chat connects again, Codex is asked, an empty chat is never handed over

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 8; SR-010 (`a31f948fdb`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-010; CR-004, CR-005, CR-006 of the Code Reviewer (CRR-003), reproduced by API/E2E
- Relevant solution revision IDs: `SR-010`
- Prior authoritative decision: `Pass` (ARCH-REV-007), which did not hold for these three
- Current authoritative decision: `Fail` (`Design Impact`)
- What changed in the review result: CR-004 (DS-007) and CR-006 (DS-002) are resolved in the design. CR-005 is resolved for a single agent; in a team the repetition stops while another member works, so a Codex member that has finished waits for somebody else's turn (AR-010). Rounds 1 to 7 had missed all three; CR-004's cause was written down here as a residual risk.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None open | | | | |

- New or remaining finding IDs: AR-010 (`Medium`), AR-011 (`Low`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 10 to 9.6. Categories 3 and 11: 10 to 8 (AR-010); category 5: 10 to 9.5 (AR-011)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: nothing of SR-010 is built or run; AR-010 is read from the code, not run

### ARCH-REV-009 — SR-011: a member's own background command is asked again while others work

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 9; SR-011 (`2e10b76185`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-011; AR-010, AR-011
- Relevant solution revision IDs: `SR-011`, with `SR-010`
- Prior authoritative decision: `Fail` (ARCH-REV-008)
- Current authoritative decision: `Pass`
- What changed in the review result: the reason of a wait decides whether it is asked again. ARCH-REV-008 had asked to keep the rule with the binding for a dispatch that has not returned, "because that turn's end is told"; that is not so for this one case, since the turn has ended by then. It needs two coincidences and only delays, so it stays a residual risk.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-010 | Open, Medium | Resolved | SR-011 | DS-005 *Ask again*; the walk's row for the team; tests; AC-003 |
| AR-011 | Open, Low | Resolved | SR-011 | DS-005 *Ask before the switch*; reuse table; file mapping |

- New or remaining finding IDs: none
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.6 to 10. Categories 3 and 11: 8 to 10 (AR-010); category 5: 9.5 to 10 (AR-011)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: nothing of SR-010 and SR-011 is built or run

### ARCH-REV-010 — SR-012: the waiting switch after the merge of autobyteus-87

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 10; SR-012 (`63791705fb`, `2471159cfd`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-012; the merge checks of autobyteus-87
- Relevant solution revision IDs: `SR-012`
- Prior authoritative decision: `Pass` (ARCH-REV-009)
- Current authoritative decision: `Fail` (`Design Impact`)
- What changed in the review result: the three merge checks are answered rightly for a switch that waits when the update comes. A Save made after the update is stored on the agent that is about to leave, in every conversation not opened since (AR-012). Both named limits are judged: the instant of a live change is accepted; the joining member's default model is accepted only for a Save made before it joined.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None open | | | | |

- New or remaining finding IDs: AR-012 (`Medium`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 10 to 9.6. Categories 2 and 11: 10 to 8 (AR-012)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: AR-012 is read from the merged code, not run; the merge itself is not made yet

### ARCH-REV-011 — SR-013: a Save after an update waits for the member that has yet to join

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 11; SR-013 (`c12ee2b503`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-013; AR-012
- Relevant solution revision IDs: `SR-013`, with `SR-010` to `SR-012`
- Prior authoritative decision: `Fail` (ARCH-REV-010)
- Current authoritative decision: `Pass`
- What changed in the review result: the row names place and agent. The designer added the attempt after the restore, before a Continue, which my preferred way had left out.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-012 | Open, Medium | Resolved | SR-013 | Data Contract; DS-005 *Whose switch it is*; the walk's row; AC-019, DEC-018 |

- New or remaining finding IDs: none
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.6 to 10. Categories 2 and 11: 8 to 10 (AR-012)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: read against the merged code, not run; the merge of autobyteus-87 into the branch is not made yet

### ARCH-REV-012 — SR-014: a Save stops a working agent, switches it, and it goes on by itself

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 12; SR-014 (`c55ec58f6e`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-014; the user's new decision on DEC-001
- Relevant solution revision IDs: `SR-014`
- Prior authoritative decision: `Pass` (ARCH-REV-011)
- Current authoritative decision: `Fail` (`Design Impact`)
- What changed in the review result: the way of a single agent, the ways back, the page's events and the removal hold against the code. The stop of a team member is another one than the account change's: its list of interrupted members also names those with only a background task (AR-013), and it waits for the interrupt without a limit (AR-014). What the earlier rounds found on waiting for an agent (MP-8, the checks for SR-011) is withdrawn with the waiting.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None open | | | | |

- New or remaining finding IDs: AR-013 (`Medium`), AR-014 (`Medium`), AR-015 (`Low`), AR-016 (`Low`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 10 to 9.5. Categories 3 and 11: 10 to 8 (AR-014, AR-013); 7 and 9: 10 to 9.5 (AR-016, AR-015)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: read, not run; that an interrupt can stay unanswered was run by autobyteus-498 with Claude

### ARCH-REV-013 — SR-015: a team member's stop has the limit, and it is told the truth

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 13; SR-015 (`71d54a54cb`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-015; AR-013 to AR-016
- Relevant solution revision IDs: `SR-015`, with `SR-014`
- Prior authoritative decision: `Fail` (ARCH-REV-012)
- Current authoritative decision: `Pass`
- What changed in the review result: agent and member are stopped by the same two steps. The person's Stop of a member and "stop working and save" gain the limit too.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-013 (a member with only a background task was told that its turn did not finish) | Open, Medium | Resolved | SR-015 | DS-002 step 2; the walk's row; the test with the exact text |
| AR-014 (a member's stop waited for its interrupt without a limit) | Open, Medium | Resolved | SR-015 | DS-002 step 3; Change Scope; the handle's row in the file mapping; Risks |
| AR-015 (`turn-failure-records.ts` was not in the mapping) | Open, Low | Resolved | SR-015 | File mapping |
| AR-016 (`already_switched` had no outcome) | Open, Low | Resolved | SR-015 | The results below the interface table |

- New or remaining finding IDs: none
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.5 to 10. Categories 3 and 11: 8 to 10 (AR-014, AR-013); 7 and 9: 9.5 to 10 (AR-016, AR-015)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: read, not run

### ARCH-REV-014 — SR-016: the platform's standard switch; a run that does not start is not ended

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 14; SR-016 (`34f1d0601a`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-016; the user's decision on DEC-011
- Relevant solution revision IDs: `SR-016`
- Prior authoritative decision: `Pass` (ARCH-REV-013)
- Current authoritative decision: `Fail` (`Design Impact`)
- What changed in the review result: the removal of the way back and of the stored switch holds, and so does reading the last choice in the queue. Without the way back a run can now stay down. For a conversation whose last answer had failed nobody ends it, so the chat can't start it again (AR-017). A team member's reason stops at the page's connection (AR-018). Checks and walks of stored switches (SR-012, SR-013) are withdrawn from the report.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-002 (the way back for the same runtime) | Resolved | No longer applies | SR-016, DEC-011 | There is no way back |
| AR-012 (a Save after an update named the wrong agent) | Resolved | Answered otherwise | SR-016, DEC-021, FU-010 | The agent is compared, the conversation left alone and not counted |

- New or remaining finding IDs: AR-017 (`High`), AR-018 (`Medium`), AR-019 (`Low`), AR-020 (`Low`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 10 to 9.5. Category 3: 10 to 7 (AR-017); 7: 10 to 8 (AR-018); 1 and 11: 10 to 9.5 (AR-019, AR-020)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: read, not run

### ARCH-REV-015 — SR-017: a run that is down is ended with the switch, and the reason reaches the chat

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 15; SR-017 (`518979d4ad`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-017; AR-017 to AR-020
- Relevant solution revision IDs: `SR-017`, with `SR-014` to `SR-016`
- Prior authoritative decision: `Fail` (ARCH-REV-014)
- Current authoritative decision: `Pass`
- What changed in the review result: every single agent's conversation whose run a switch leaves down is ended at once, so the next message can bring it back.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-017 (nobody ended a FAILED conversation whose new runtime did not start) | Open, High | Resolved | SR-017 | DS-002, *When something fails*; `transition` read; walks; tests |
| AR-018 (a member's failed start reached the chat without its reason) | Open, Medium | Resolved | SR-017 | *How the reason reaches the chat*; the member's result followed to `deliverInput` |
| AR-019 (`runtime_switch.md` in three places) | Open, Low | Resolved | SR-017, FU-013 | The document's table and *When it does not work* |
| AR-020 (a pick's effect on the other conversations was not said) | Open, Low | Resolved | SR-017 | Key Tradeoffs |

- New or remaining finding IDs: none
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.5 to 10. Category 3: 7 to 10 (AR-017); 7: 8 to 10 (AR-018); 1 and 11: 9.5 to 10 (AR-019, AR-020)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: read, not run
