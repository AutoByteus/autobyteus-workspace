# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation review, round 1 / IR-002 | N/A | Pass | CR-001 |
| CRR-002 | `code-review-report.md` | API/E2E failure origin, round 2 / API-REV-001 | Pass | Fail | CR-002, CR-001 |
| CRR-003 | `code-review-report.md` | Implementation review, round 3 / IR-003 | Fail | Pass | CR-002, CR-001 |
| CRR-004 | `code-review-report.md` | Implementation review, round 4 / IR-004 | Pass | Pass | None |
| CRR-005 | `code-review-report.md` | API/E2E failure origin, round 5 / API-REV-003 | Pass | Fail | CR-003 |
| CRR-006 | `code-review-report.md` | Implementation review, round 6 / IR-005 | Fail | Pass | CR-003, CR-004 |
| CRR-007 | `api-e2e-test-review-report.md` | Test-code review, round 1 / API-REV-004 | Pass | Fail | TR-001, TR-002, TR-003, CR-004 |
| CRR-008 | `code-review-report.md` | Implementation review, round 7 / IR-006 | Fail | Fail | CR-005, TR-001, CR-004 |
| CRR-009 | `code-review-report.md` | Implementation review, round 8 / IR-007 | Fail | Pass | CR-005 |
| CRR-010 | `api-e2e-test-review-report.md` | Test-code review, round 2 / API-REV-005 | Fail | Pass | TR-001, TR-002, TR-003 |
| CRR-011 | `code-review-report.md` | Implementation review, round 9 / IR-008 (base merge) | Pass | Fail | CR-006 |
| CRR-012 | `code-review-report.md` | Implementation review, round 10 / IR-009, IR-010 | Fail | Pass | CR-006 |
| CRR-013 | `api-e2e-test-review-report.md` | Test-code review, round 3 / API-REV-006 | Pass | Pass | None |

## Revision Entries

### CRR-001 — First source review passes with one Low

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; `N/A`
- Relevant solution revision IDs: SR-003, SR-005, SR-006
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `N/A`
- Current authoritative result: `Pass`, 10.0 / 10
- What changed in the review result and why: first result. Reviewed `ef0fee9692..9d872a16cd`.
- Supported product scenario / material-premise basis changes: none; MP-001 confirmed

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (Low, category 11: three test groups missing from the Test Impact Plan), open, passed with
- Material score or classification changes: `N/A`; `Large` / `High` unchanged
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the app, live Claude and AutoByteus, and WSL are untested; the merge needs new case numbers in `docs/design-cases.md`

### CRR-002 — The end of a stopped moved command is missing on AutoByteus

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E failure-origin review, round 2
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; BAM-03, BAM-03Q, J-AB-04
- Relevant solution revision IDs: SR-006 (design), SR-008
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass` (CRR-001)
- Current authoritative result: `Fail`, `Local Fix`, implementation
- What changed in the review result and why: API/E2E showed that the stop call's result usually lacks the end, and a notice starts a second turn. I confirmed the case as real use and proved the cause: the shell outlives the stop call by up to 4 ms, and `takeEndsSince` then does not wait (`evidence/review-stop-end-origin.log`, 2 of 30 against 30 of 30 when it collects 10 ms later).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Low), passed with | Open (Low) | IR-002 | The handoff is unchanged; API/E2E ran the three groups (`E-01`, `E-02`) |

- New or remaining finding IDs: CR-002 (High, category 1), CR-001 (Low, category 11)
- Material score or classification changes: category 1 from 10 to 7; overall 9.7. `Large` / `High` unchanged
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: WSL not run; DEC-009 open

### CRR-003 — The stop call reports the end; the review passes

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 3
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; CR-002, CR-001
- Relevant solution revision IDs: SR-006 (design), SR-008
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-002)
- Current authoritative result: `Pass`, 10.0 / 10
- What changed in the review result and why: a stop call that names the moved command's group now waits for its recorded end and returns it. The three limits the implementer named are accepted (candidates C-07 to C-09).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-002 | Open (High) | Resolved | IR-003, `8fbe5f2553`, `c59a10fcf9` | Code read; `evidence/review-stop-forms.log` (20 of 20); `IMP-26` (30 of 30, BAM-03 passes); the new cases fail on the unfixed source (`IMP-18b`) |
| CR-001 | Open (Low) | Resolved | IR-003, `a0efb2853b` | Test Impact Plan and Coverage decisions in `implementation-handoff.md` |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 from 7 to 10, category 11 from 9.5 to 10. `Large` / `High` unchanged
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: WSL not run (round 2's WSL remark is corrected in the report); DEC-009 open; new case numbers in `docs/design-cases.md` at the merge

### CRR-004 — The message box passes

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 4
- Review scope: `Full Re-Audit` (a new behavior in files no finding had touched)
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; `N/A`
- Relevant solution revision IDs: SR-009, SR-010, SR-011
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass` (CRR-003)
- Current authoritative result: `Pass`, 10.0 / 10
- What changed in the review result and why: UC-016 was added and reviewed (`a95655a730..42fcf0b2d6`). I traced it for standalone, Team, Org and peer runs. The runtime part's source is unchanged, so its result is carried.
- Supported product scenario / material-premise basis changes: SC-4 (write to a working agent) and SC-5 (the node refuses it) added

#### Prior Finding Resolution

None open. CR-001 and CR-002 stay resolved.

- New or remaining finding IDs: None. Candidates C-10 to C-13 rejected
- Material score or classification changes: none; `Large` / `High` unchanged
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the box is not yet run on Claude, Codex and Grok 2 (AC-015); no real node refusal; WSL not run; the merge conflicts in `claude-session.ts` and `docs/design-cases.md`

### CRR-005 — Stop on Antigravity loses a waiting message

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E failure-origin review, round 5
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; `J3-STOPQ-AGY`, `SDD-20`, `J3-STOPQ-NODE`
- Relevant solution revision IDs: SR-011
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass` (CRR-004)
- Current authoritative result: `Fail`, `Requirement Gap`, Solution Designer
- What changed in the review result and why: API/E2E showed that a message waiting on Antigravity is lost at Stop. I confirmed the case as real use and traced the cause: Stop ends the run for good, the queue then offers the message to the ended backend, and its refusal removes the message. The base does the same; the message box exposes it.
- Supported product scenario / material-premise basis changes: SC-6 added; UC-010 on Antigravity is `Contradicted` at Stop

#### Prior Finding Resolution

None open. CR-001 and CR-002 stay resolved.

- New or remaining finding IDs: CR-003 (High, category 1)
- Material score or classification changes: category 1 from 10 to 7; overall 9.7. `Large` / `High` unchanged
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: a teammate's waiting message at that Stop and Grok 1.x were read in the code, not run

### CRR-006 — On Antigravity a waiting message survives Stop

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 6
- Review scope: `Full Re-Audit` of the Antigravity part (the lifecycle of its run changes); the other parts carried, no source change
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; CR-003
- Relevant solution revision IDs: SR-012, SR-013
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail`, `Requirement Gap` (CRR-005)
- Current authoritative result: `Pass`, 10.0 / 10
- What changed in the review result and why: Stop now ends the turn and the program, not the run, so the queue lives on. Reviewed `ef046de0d9..6e2e61c370`. I probed the one way of ending the agent that no recorded check covered: 6 of 6.
- Supported product scenario / material-premise basis changes: SC-6 now has an approved outcome (AC-016); SC-7 (end the agent right after a Stop) added

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Open (High) | Resolved | SR-012, SR-013, IR-005, `3c7e207605` | Code read; `IMP-36` and `IMP-37` (`LOST`, then `kept`); `IMP-38` (17 of 17, seven broken copies caught); `IMP-44` (real `agy`); `IMP-46` (Team member, teammate's message) |

- New or remaining finding IDs: CR-004 (Low, category 10: three outdated test texts), open, passed with. Candidates C-15 to C-19 rejected
- Material score or classification changes: category 1 from 7 to 10, category 10 from 10 to 9.5. `Large` / `High` unchanged
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: a Team member and a failed reopening on real `agy` not run; WSL not run; two merge conflicts with `origin/personal`

### CRR-007 — The tests are sound; ending the agent after a Stop shows an internal error

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: proportional test-code review, round 1
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; its two judgements `FU-019` and `FU-020`
- Relevant solution revision IDs: SR-012, SR-013
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass` (CRR-006)
- Current authoritative result: `Fail`, `Local Fix`, Implementation Engineer
- What changed in the review result and why: I overruled `FU-019`. The wait this ticket adds lets a user reach the error, so it is this ticket's. In CRR-006 I had rejected the same path as `C-18` without looking at what the user is shown. `FU-020` stays a follow-up.
- Supported product scenario / material-premise basis changes: none; SC-7 covers the sequence

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-004 | Open (Low) | Resolved | API-REV-004, `01f3dca144` | Diff of the three texts |

- New or remaining finding IDs: TR-001 (Medium, implementation); TR-002, TR-003 (Low, API/E2E, in its next round)
- Material score or classification changes: none; no score in this entry point. `Large` / `High` unchanged
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: `FU-020` was not run on the base; WSL, Linux and Windows not run; two merge conflicts with `origin/personal`

### CRR-008 — TR-001 is fixed; the fix loses a waiting skill or tool-list notice

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 7
- Review scope: `Targeted Delta Review` of IR-006
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; TR-001
- Relevant solution revision IDs: SR-012, SR-013
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-007, test-code review); source review `Pass` (CRR-006)
- Current authoritative result: `Fail`, 9.7 / 10, `Local Fix`, Implementation Engineer
- What changed in the review result and why: the error is gone. The new answer "forwarded" for a text the program never got also reaches the notice services, which record the notice as delivered. My probe shows the regression against the sources before IR-006.
- Supported product scenario / material-premise basis changes: none; SC-7 covers the sequence

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-001 | Open (Medium) | Resolved in the source; `J4-TERM` in the app is API/E2E's | IR-006, `277699671a` | Diff; `IMP-48`, `IMP-49`, `IMP-53` |
| TR-002, TR-003 | Open (Low) | Open, API/E2E's next round | - | - |

- New or remaining finding IDs: CR-005 (High, category 1: it breaks a preserved behavior). Candidate C-22 rejected
- Material score or classification changes: category 1 from 10 to 7; category 10 from 9.5 to 10 (CR-004 was resolved in CRR-007). `Large` / `High` unchanged
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the tool-list notice was read in the code, not run; two sentences of `design-spec.md` are outdated since TR-001

### CRR-009 — CR-005 is fixed; the source review passes

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 8
- Review scope: `Targeted Delta Review` of IR-007
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; CR-005
- Relevant solution revision IDs: SR-012, SR-013
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-008)
- Current authoritative result: `Pass`, 10 / 10
- What changed in the review result and why: the `forwarded` fact now says when the text never reached the program, and both notice services keep such a notice pending.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-005 | Open (High) | Resolved | IR-007, `c03c382bc2` | Diff and both services read; `IMP-55` (my probe included), `IMP-56` |
| TR-002, TR-003 | Open (Low) | Open, API/E2E's next round | - | - |

- New or remaining finding IDs: none new. Candidates C-23 to C-25 rejected
- Material score or classification changes: category 1 from 7 to 10. `Large` / `High` unchanged
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the notice journey was not run on real `agy`; two sentences of `design-spec.md` are outdated since TR-001

### CRR-010 — The test-code review passes; the ticket is ready for delivery

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: test-code review, round 2
- Review scope: the three durable test files changed in `2a2dad910c`; other results of round 1 carried
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; TR-001, TR-002, TR-003
- Relevant solution revision IDs: SR-012, SR-013
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-006, IR-007
- Relevant API/E2E revision IDs: API-REV-005
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: test-code review `Fail` (CRR-007); source review `Pass` (CRR-009)
- Current authoritative result: `Pass`
- What changed in the review result and why: both weak assertions now prove the approved outcome, and each is shown to fail without it.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-001 | Open (Medium) | Resolved | IR-006, API-REV-005 | `R5-E4-STOP.log` with its control, `R5-J4-TERM.md` and its picture |
| TR-002 | Open (Low) | Resolved | API-REV-005 | Diff; `R5-SDD.log`, `R5-SDD-CTL.log` |
| TR-003 | Open (Low) | Resolved | API-REV-005 | Diff |

- New or remaining finding IDs: none
- Material score or classification changes: none; no score in this entry point. `Large` / `High` unchanged
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: WSL, Linux and Windows not run; an Org member's Stop not run in the app; two merge conflicts with `origin/personal`; two sentences of `design-spec.md` (353, 733) outdated since TR-001

### CRR-011 — The base merge is right; together the two sides show a wrong Grok cost

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 9
- Review scope: `Targeted Delta Review` of the merge `569d39421b`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; DR-001
- Relevant solution revision IDs: SR-014
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-008
- Relevant API/E2E revision IDs: API-REV-005
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: `Pass` (CRR-009, CRR-010)
- Current authoritative result: `Fail`, 9.7 / 10, `Design Impact`, Solution Designer
- What changed in the review result and why: the merged base chooses Grok's price step by the call count Grok reports. For a turn that took a message while Grok wrote, that count is one short, so the cost can be shown twice as high. `FU-022` named only the statistics; I overruled it. `FU-021` stays a follow-up.
- Supported product scenario / material-premise basis changes: SC-8 added

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None open | - | - | - | - |

- New or remaining finding IDs: CR-006 (High, category 1). Candidates C-27 and C-28 rejected
- Material score or classification changes: category 1 from 10 to 7. `Large` / `High` unchanged
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the first case of `agy-stop-waiting-messages.e2e.test.ts` is not steady (API/E2E's next round); nobody ran the app or a real model on the merged tree

### CRR-012 — Grok's calls and cost are right again; the source review passes

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 10
- Review scope: `Targeted Delta Review` of IR-009 and IR-010, `59f14dc98c..4bbc41d79b`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; CR-006
- Relevant solution revision IDs: SR-015, SR-016
- Relevant architecture-review revision IDs: ARCH-REV-010, ARCH-REV-011
- Relevant implementation revision IDs: IR-009, IR-010
- Relevant API/E2E revision IDs: API-REV-005 (before the merge)
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: `Fail` (CRR-011)
- Current authoritative result: `Pass`, 10 / 10
- What changed in the review result and why: the server adds the model calls that Grok's number leaves out when a message is taken after an answer, also for a stopped or failed turn. Count and price step are right on real Grok 2.0.25.
- Supported product scenario / material-premise basis changes: none; SC-8 is now approved as AC-017

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-006 | Open (High) | Resolved | SR-015, SR-016, IR-009, IR-010, `f1716e09e3`, `7039a7c840` | Diff; `IMP-72`, `IMP-78`, `IMP-79`; the rule read against four recordings of a real model |

- New or remaining finding IDs: none new. Candidates C-29 to C-31 rejected
- Material score or classification changes: category 1 from 7 to 10. `Large` / `High` unchanged
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: nobody ran the app or a real model on the merged tree; the first case of `agy-stop-waiting-messages.e2e.test.ts` is not steady; one sentence of `token_usage.md` for delivery's docs sync

### CRR-013 — The unsteady Stop test is fixed at its cause; the ticket is ready for delivery

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: proportional test-code review, round 3
- Review scope: the one durable test file changed in `972f002010`
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; `E6-STOPWAIT`, `R6-SECRETS`
- Relevant solution revision IDs: SR-015, SR-016
- Relevant architecture-review revision IDs: ARCH-REV-010, ARCH-REV-011
- Relevant implementation revision IDs: IR-008 to IR-010
- Relevant API/E2E revision IDs: API-REV-006
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: `Pass` (CRR-010 for test code, CRR-012 for source)
- Current authoritative result: `Pass`
- What changed in the review result and why: `sendWaiting` waits for each acknowledgment, as the product's senders do; the order assertion is unchanged. The secret scan's one finding is a false positive, and delivery adds the allowlist entry at its gate.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None open | - | - | - | - |

- New or remaining finding IDs: none
- Material score or classification changes: none. `Large` / `High` unchanged
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: `origin/personal` moved 42 commits past the merged base, not validated here; one sentence of `token_usage.md` for the docs sync
