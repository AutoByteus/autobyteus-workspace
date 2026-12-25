# Architecture Review Revision Record

The latest `design-review-report.md` remains authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / first design | SR-001, SR-002 | N/A | Fail | 9.4; Design Walk 7 | AR-001, AR-002, AR-003, AR-004, AR-005 |
| ARCH-REV-002 | Round 2 / design revised | SR-003 | Fail | Fail | 9.8; Removal And Legacy 8 | AR-001 to AR-005 resolved; AR-006 new |
| ARCH-REV-003 | Round 3 / design revised | SR-004 | Fail | Pass | 9.95; Removal And Legacy 9.5 | AR-006 resolved; AR-007 new (Low) |
| ARCH-REV-004 | Round 4 / IMP-DI1 | SR-005 | Pass | Fail | 9.8; Design Walk 8 | AR-007 resolved; AR-008 new |
| ARCH-REV-005 | Round 5 / design revised | SR-006 | Fail | Pass | 10; none below 10 | AR-008 resolved |
| ARCH-REV-006 | Round 6 / message box added | SR-007 to SR-010 | Pass | Fail | 9.8; Design Walk 8 | AR-009, AR-010 (Low) new |
| ARCH-REV-007 | Round 7 / design revised | SR-011 | Fail | Pass | 10; none below 10 | AR-009, AR-010 resolved |
| ARCH-REV-008 | Round 8 / Stop on Antigravity (CR-003) | SR-012 | Pass | Fail | 9.7; Boundary Encapsulation 8 | AR-011, AR-012 (Low), AR-013 (Low) new |
| ARCH-REV-009 | Round 9 / design revised | SR-013 | Fail | Pass | 10; none below 10 | AR-011, AR-012, AR-013 resolved |
| ARCH-REV-010 | Round 10 / calls of a Grok 2 turn (CR-006) | SR-014, SR-015 | Pass | Pass | 10; none below 10 | none |
| ARCH-REV-011 | Round 11 / the same for a stopped or failed turn (IR-009) | SR-016 | Pass | Pass | 10; none below 10 | none |

## Revision Entries

### ARCH-REV-001 — First review: structure sound, second message on AutoByteus is late

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, first complete design
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, N/A
- Relevant solution revision IDs: `SR-001`, `SR-002`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result or what baseline was established: first baseline. The structure, the owners and the Grok turn rules hold against the code and against my own Grok probes. Open: messages after the first on AutoByteus (AR-001), a failed resent message on Grok (AR-002), one doc (AR-003), bytes at the hand-over (AR-004), a new folder cycle (AR-005).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High), AR-002, AR-004, AR-005 (Medium), AR-003 (Low)
- Material classification changes: none; `Large` / `High` confirmed
- Score change and the resolved or new findings behind it: first score, 9.4. Category 2: 8 (AR-004); category 6: 8 (AR-005); category 11: 7 (AR-001, AR-002, AR-003); all others 10
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: no full-app run; Grok's methods aren't public; WSL and Antigravity not probed

### ARCH-REV-002 — Findings resolved; unused code missing from the removal plan

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, SR-003
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, AR-001 to AR-005
- Relevant solution revision IDs: `SR-003`
- Prior authoritative decision: `Fail` (ARCH-REV-001)
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result or what baseline was established: the new admission state was walked through refusal, Stop, shutdown, forced release, runtime failure, a held turn and the other backends, and holds. The corrected REQ-008 matches the code. One new finding, from a wider search for unused code.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-003, DS-009, Guidance 11 | Walked against `agent-run-input-admission-state.ts`, `agent-run.ts`, `agent-run-termination.ts`, `turn-input-intake.ts`; 24 orders in `probes/review-admission-order.mjs` |
| AR-002 | Open, Medium | Resolved | SR-003, `AcpTurnPrompts`, DS-007 | The rule covers every use of the old flag that decides an end |
| AR-003 | Open, Low | Resolved | SR-003, docs row | `skill_update_notices.md` is listed |
| AR-004 | Open, Medium | Resolved | SR-003, `MovedShellCall`, Guidance 1 | Bytes to the log, text only to the result |
| AR-005 | Open, Medium | Resolved | SR-003, Dependency Rules | Checker with all planned imports stubbed: 0 new pairs, exit 0 |

- New or remaining finding IDs: AR-006 (Medium)
- Material classification changes: none; `Large` / `High`
- Score change and the resolved or new findings behind it: 9.4 to 9.8. Categories 2, 6 and 11 rise to 10 (AR-001 to AR-005); category 10 falls to 8 (AR-006)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: no full-app run; Grok's methods aren't public; WSL and Antigravity not probed

### ARCH-REV-003 — Pass

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 3, SR-004
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, AR-006
- Relevant solution revision IDs: `SR-004`; requirements at `SR-003`
- Prior authoritative decision: `Fail` (ARCH-REV-002)
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: the removal plan is complete, the reasons in its "kept" list hold, and FU-003 is rightly outside this ticket. Everything else is carried from ARCH-REV-002.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-006 | Open, Medium | Resolved | SR-004, Removal Plan | Callers of each named member searched again; the replacements for the test reads exist |

- New or remaining finding IDs: AR-007 (Low, a reference in the text)
- Material classification changes: none; `Large` / `High`
- Score change and the resolved or new findings behind it: 9.8 to 9.95. Category 10 rises from 8 to 9.5 (AR-006 resolved, AR-007 open)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: no full-app run; Grok's methods aren't public; WSL and Antigravity not probed

### ARCH-REV-004 — Deciding at the end is right; which message an end uses up is not

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 4, SR-005
- Triggering role, report path, and finding IDs: Implementation Engineer through the Solution Designer, `implementation-handoff.md`, IMP-DI1
- Relevant solution revision IDs: `SR-005`; requirements at `SR-003`
- Prior authoritative decision: `Pass` (ARCH-REV-003)
- Current authoritative decision: `Fail`, `Design Impact`, for the Grok turn rule only
- What changed in the review result or what baseline was established: the old rule, which I had passed in three rounds, was wrong: Grok announces its own wakes as `remote-turn-` too, and `grok-both.log` 52.8 already showed it. The new rule was replayed on all seven new recordings. One of them ends the turn too early when the rule is followed as written.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-007 | Open, Low | Resolved | `design-spec.md`, "kept" list | The text now says that only `postToolExecutionResult` is documented |

- New or remaining finding IDs: AR-008 (Medium)
- Material classification changes: none; `Large` / `High`
- Score change and the resolved or new findings behind it: 9.95 to 9.8. Category 10 rises to 10 (AR-007); category 11 falls to 8 (AR-008)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the empty wake after a settlement; Grok's methods and names aren't public; no full-app run; WSL and Antigravity not probed

### ARCH-REV-005 — Only a settled message is used up by a prompt's end

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 5, SR-006
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, AR-008
- Relevant solution revision IDs: `SR-006`; requirements at `SR-003`
- Prior authoritative decision: `Fail` (ARCH-REV-004)
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: the corrected sentence is the rule that brought all seven recordings out right in the replay. Nothing else in the design changed.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-008 | Open, Medium | Resolved | `design-spec.md`: Ownership Map (`AcpTurnPrompts`), Design Walk (UC-012), Guidance 9, Risks | `evidence/review-grok-end-rule.log`, first half: `goal-empty` gives one turn, U5 to U7, with "D" in it; the other six are right too |

- New or remaining finding IDs: none
- Material classification changes: none; `Large` / `High`
- Score change and the resolved or new findings behind it: 9.8 to 10; category 11 rises to 10 (AR-008)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: an empty wake after a settlement; a settlement after its prompt's end (never seen); Grok's methods and names aren't public; no full-app run; WSL and Antigravity not probed

### ARCH-REV-006 — The message box: a refused message would mark the running command as failed

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 6, SR-010
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; origin API/E2E, J-CL-01
- Relevant solution revision IDs: `SR-010`; `SR-007` to `SR-009` changed wording and evidence decisions only
- Prior authoritative decision: `Pass` (ARCH-REV-005)
- Current authoritative decision: `Fail`, `Design Impact`, for the added part only; the runtime part stays passed
- What changed in the review result or what baseline was established: the rule of the box, the end of "sending", the kept status, the Stop and the Enter key are right for all run kinds. One path of a failed send is missing. A probe with the app's own code shows its effect and that a small change avoids it.

#### Prior Finding Resolution

`N/A`: no finding was open.

- New or remaining finding IDs: AR-009 (Medium), AR-010 (Low)
- Material classification changes: none; `Large` / `High`
- Score change and the resolved or new findings behind it: 10 to 9.8; category 11 falls to 8 (AR-009)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the refusal was not provoked on a real node; sending twice to a peer node's agent; repository tests and full app not run

### ARCH-REV-007 — A refused message is shown like every other failed send

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 7, SR-011
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, AR-009, AR-010
- Relevant solution revision IDs: `SR-011`
- Prior authoritative decision: `Fail` (ARCH-REV-006)
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: the designer didn't take my smaller fix (`diagnostic`), because the refused message would stay in the tray as waiting. The reason holds, and the chosen form is better: one owner for all failed sends.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-009 | Open, Medium | Resolved | `design-spec.md`: DS-011, Ownership Map (`showFailedSend`, `foldAgentFrame`), overlap table, file mapping, removal plan, walk, Guidance 13 and 14 | `evidence/review-refused-send-sr011.log`: the card runs on and ends with success; the message has left the tray |
| AR-010 | Open, Low | Resolved | `requirements-doc.md` AC-015; Guidance 13; walk | Text read; it matches what the stores do |

- New or remaining finding IDs: none
- Material classification changes: none; `Large` / `High`
- Score change and the resolved or new findings behind it: 9.8 to 10; category 11 rises to 10 (AR-009, AR-010)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: a refusal was not provoked on a real node; FU-014; full app not run

### ARCH-REV-008 — Stop on Antigravity: the message is kept, but ending the agent proves nothing any more

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 8, SR-012
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; origin API-REV-003 and `code-review-report.md` CR-003
- Relevant solution revision IDs: `SR-012`
- Prior authoritative decision: `Pass` (ARCH-REV-007)
- Current authoritative decision: `Fail`, `Design Impact`, for SR-012 only; the runtime part and the message box stay passed
- What changed in the review result or what baseline was established: the choice (the run stays, the next turn opens the conversation again), the order at Stop and the order of the messages are right, shown with the real `AgentRun` and a fake program. The design's states lose the old program after a Stop, so `terminate` can accept while it still runs, and it fails while the new one opens.

#### Prior Finding Resolution

`N/A`: no finding was open.

- New or remaining finding IDs: AR-011 (Medium), AR-012 (Low), AR-013 (Low)
- Material classification changes: none; `Large` / `High`
- Score change and the resolved or new findings behind it: 10 to 9.7; category 4 falls to 8 (AR-011), 6 and 11 to 9.5 (AR-013, AR-012)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: no real or scripted `agy` was run in this round; a failed Stop was modelled, not provoked

### ARCH-REV-009 — After a Stop, `terminate` proves again that no program is left

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 9, SR-013
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, AR-011, AR-012, AR-013
- Relevant solution revision IDs: `SR-013`
- Prior authoritative decision: `Fail` (ARCH-REV-008)
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: the backend keeps two separate facts, what the run can do and the program it started last until its end is proven. `terminate` has an order for each state and waits for the start's own answer. The rule holds in a model over the real `AgentRun`.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-011 | Open, Medium | Resolved | `design-spec.md`: Ownership Map (`AgyAgentRunBackend`), overlap table, walk, Guidance 16; AC-016 | `evidence/review-agy-terminate-sr013.log`: 208 releases at different moments, always accepted with no program left; a failed Stop is refused while the program lives |
| AR-012 | Open, Low | Resolved | Ownership Map, walk, AC-016 | Text read; the Stop before the text was modelled too |
| AR-013 | Open, Low | Resolved | Dependency Rules, two rows | Text read; they match the imports |

- New or remaining finding IDs: none
- Material classification changes: none; `Large` / `High`
- Score change and the resolved or new findings behind it: 9.7 to 10; categories 4, 6 and 11 rise to 10 (AR-011, AR-013, AR-012)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: neither the real nor the scripted `agy` was run by me; a failed Stop was modelled, not provoked

### ARCH-REV-010 — The number of model calls in a Grok 2 turn: the rule holds, also for text and a tool call in one reply

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 10, SR-015
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; origin `code-review-report.md` CR-006 (CRR-011)
- Relevant solution revision IDs: `SR-014`, `SR-015`
- Prior authoritative decision: `Pass` (ARCH-REV-009)
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: DS-013 is added. The ACP session notes which calls messages brought after an answer, Grok's builder adds them to Grok's number. The 19 cases had no reply with text and a tool call together; nine more cases on the real Grok 2.0.25 show the rule right there too (`evidence/review-grok-call-count.log`).

#### Prior Finding Resolution

`N/A`: no finding was open.

- New or remaining finding IDs: none
- Material classification changes: none; `Large` / `High`
- Score change and the resolved or new findings behind it: none, 10
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: a reply with the tool call before its text would be counted one too high; none in 996 real tool calls, accepted under DEC-017

### ARCH-REV-011 — The number of model calls in a stopped or failed Grok 2 turn

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 11, SR-016
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; origin IR-009 in `implementation-handoff.md`, `evidence/IMP-76-grok-stopped-turn-counts.log`
- Relevant solution revision IDs: `SR-016`
- Prior authoritative decision: `Pass` (ARCH-REV-010)
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: ARCH-REV-010 passed a rule that was one call short when a turn with a tool call was stopped or failed after a taken message; neither the design's cases nor mine held all three together. The corrected condition follows from what Grok counts, and holds in the implementer's eight orders and in four of my five new ones.

#### Prior Finding Resolution

`N/A`: no finding was open.

- New or remaining finding IDs: none
- Material classification changes: none; `Large` / `High`
- Score change and the resolved or new findings behind it: none, 10
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: Stop between two tool calls of one unfinished reply, right after a taken message, counts one too many; accepted under DEC-017
