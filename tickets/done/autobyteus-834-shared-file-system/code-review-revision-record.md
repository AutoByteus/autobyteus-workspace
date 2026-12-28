# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review; IR-001 | N/A | Fail, `Local Fix` | CR-001 to CR-005 |
| CRR-002 | `code-review-report.md` | Implementation Review; IR-002 | Fail, `Local Fix` | Fail, `Local Fix` | CR-001 to CR-005 resolved; CR-006, CR-007 new |
| CRR-003 | `code-review-report.md` | Correction after the Solution Designer's answer; SR-008 | Fail, `Local Fix` | Fail, `Local Fix` and `Design Impact` | CR-008 new; CR-007 reworded |
| CRR-004 | `code-review-report.md` | Implementation Review; IR-003, IR-004 | Fail, `Local Fix` and `Design Impact` | Pass | CR-006, CR-007, CR-008 resolved |
| CRR-005 | `api-e2e-test-review-report.md` | Test-code review; API-REV-001 | Pass | Not Applicable for test code; `Requirement Gap` | TR-001 new |
| CRR-006 | `code-review-report.md` | Implementation Review; IR-005 | Pass (CRR-004); TR-001 open (CRR-005) | Pass | TR-001 resolved; CR-009, CR-010 new (Low) |
| CRR-007 | `api-e2e-test-review-report.md` | Test-code review; API-REV-002 | Pass | Pass | CR-009 resolved; CR-010 open (Low) |
| CRR-008 | `code-review-report.md` | Implementation Review; IR-006 | Pass | Fail, `Design Impact` | CR-010 resolved; CR-011 new (High) |
| CRR-009 | `code-review-report.md` | Addendum after the Solution Designer's decision; SR-014 | Fail, `Design Impact` | Pass | CR-011 resolved |
| CRR-010 | `code-review-report.md` | API/E2E Failure-Origin Review; API-REV-003 | Pass | Fail, `Design Impact` | CR-012, CR-013, CR-014 new (High) |
| CRR-011 | `code-review-report.md` | Implementation Review; IR-007 | Fail, `Design Impact` | Pass | CR-012, CR-013, CR-014 resolved |
| CRR-012 | `api-e2e-test-review-report.md` | Test-code review; API-REV-004 | Pass | Not Applicable (no test changed) | None |

## Revision Entries

### CRR-001 — First source review

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; no finding IDs
- Relevant solution revision IDs: SR-007
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail, `Local Fix`
- What changed in the review result and why: initial result. Two findings damage or lose files (CR-001, CR-002), two break approved behavior when a share is missing or comes back (CR-003, CR-004), one is structural (CR-005).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (High), CR-002 (High), CR-003 (High), CR-004 (High), CR-005 (Medium)
- Material score or classification changes: first score 9.5; category 1: 7, category 5: 8. Classification `Large`, `High` confirmed
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: macOS end to end and N-1; N-8 with the real relay; AC-022 on the page; UC-007 between real nodes
- Evidence: `review-evidence/crr-001/`

### CRR-002 — The five fixes, and read-only files

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; CR-001 to CR-005
- Relevant solution revision IDs: SR-007
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, `Local Fix` (CRR-001)
- Current authoritative result: Fail, `Local Fix`
- What changed in the review result and why: the five findings are resolved. A real mount showed that a save over a read-only file still goes through on Linux 7.0 (CR-006). It was there in round 1 and I missed it. The design's sentence on creates needs a rewording (CR-007).
- Supported product scenario / material-premise basis changes: S-5 added

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open, High | Resolved | IR-002, IMP-20 | `Create` read; my run of `saves.sh` on kernel 7.0 with the CR-006 refusal added: `failed: 0` |
| CR-002 | Open, High | Resolved | IR-002, IMP-21 | `Remove`, `Rename`, `MakeHardLink`, `forget` read; my run of `git-flush.sh`, same build: 202 of 202 |
| CR-003 | Open, High | Resolved | IR-002, IMP-23 | `reasonOf` read; the extension goes on trying after `unreachable`; unit tests only |
| CR-004 | Open, High | Resolved | IR-002, IMP-23 | `createWorkspace` read; the new test starts with an unregistered folder. The error's text is the sentence alone, which the start operations send as it is |
| CR-005 | Open, Medium | Resolved | IR-002, IMP-23, IMP-24, IMP-27 | No optional or nullable `fileShares` or `extensions` is left on these paths |

- New or remaining finding IDs: CR-006 (High), CR-007 (Low, Solution Designer)
- Material score or classification changes: 9.5 → 9.7; category 1 stays 7, category 5 from 8 to 10, category 10 from 10 to 9.5
- Recommended recipient: `/implementation_engineer`; `/solution_designer` for the wording of CR-007
- Remaining risks or uncertainty: the joined two-VM run on these commits; CR-003 with real clocks; the client limits C-14 and C-15; the open items of CRR-001
- Evidence: `review-evidence/crr-002/`

### CRR-003 — A limit accepted by mistake

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, correction of round 2
- Review scope: `N/A` (no new code)
- Triggering role, report path, and finding or case IDs: Solution Designer, `solution-revision-record.md` SR-008, `evidence/14-look-again-before-a-create.txt`; CR-007 and candidate C-14
- Relevant solution revision IDs: SR-008
- Relevant architecture-review revision IDs: ARCH-REV-005; SR-008 is under review
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, `Local Fix` (CRR-002)
- Current authoritative result: Fail, `Local Fix` (CR-006) and `Design Impact` (CR-008)
- What changed in the review result and why: CRR-002 rejected candidate C-14 because the server "cannot know". I took that from the handoff without testing it. The Solution Designer's prototype prevents the mixed file on all three systems, so C-14 is now finding CR-008.
- Supported product scenario / material-premise basis changes: C-14 from `Reject` to `Promote`

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-006 | Open, High | Open | CRR-002 | With the Implementation Engineer |
| CR-007 | Open, Low | Reworded, not committed | SR-008 | Both texts read in the worktrees |

- New or remaining finding IDs: CR-006 (High), CR-007 (Low, until committed), CR-008 (High)
- Material score or classification changes: scores unchanged (category 1 stays 7); `Design Impact` added
- Recommended recipient: `/implementation_engineer` for CR-006; CR-008 goes on through architecture review
- Remaining risks or uncertainty: as CRR-002, without C-14

### CRR-004 — Read-only files and mixed texts are fixed

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; CR-006, CR-008
- Relevant solution revision IDs: SR-008
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-003, IR-004
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, `Local Fix` and `Design Impact` (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why: both High findings are fixed and shown on Linux 7.0, Linux 6.8 and macOS; the design's wording is committed. The branch conflicts with the current target, which is integration work and listed in the report.
- Supported product scenario / material-premise basis changes: candidates C-17 to C-20 added; none promoted

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-006 | Open, High | Resolved | IR-003, IMP-28, IMP-33 to IMP-35 | `Create` read; without the refusal its Go test fails (my run) |
| CR-007 | Reworded, not committed | Resolved | SR-008, file server `ff25524` | Committed `DESIGN.md` and `design-spec.md:842-843` read |
| CR-008 | Open, High | Resolved | SR-008, IR-004, IMP-33 to IMP-35, IMP-38 | `again.go`, `changing.go`, `server.go` read; without "look again" four Go tests fail (my run); the save scripts end with `failed: 0` on the three systems |

- New or remaining finding IDs: None
- Material score or classification changes: 9.7 → 10; category 1 from 7 to 10, category 10 from 9.5 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the merge with `personal` (`fileShares` on the phone list, NAS and case numbers); several computers at once on SR-008; the open items of CRR-001
- Evidence: IMP-28 to IMP-38

### CRR-005 — No test code changed; three limits need a decision

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: `N/A` (no durable test changed)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`; questions Q1 to Q3, FU-834-09
- Relevant solution revision IDs: SR-007, SR-008
- Relevant architecture-review revision IDs: ARCH-REV-005, ARCH-REV-006
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004)
- Current authoritative result: `Not Applicable` for test code; `Requirement Gap` open
- What changed in the review result and why: API/E2E measured that a pulled disk can lose a save reported done, which REQ-005 with DEC-834-10 rules out, and two limits the requirements do not name. CRR-004's result on the source stands.
- Supported product scenario / material-premise basis changes: none until TR-001 is decided

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: TR-001 (Solution Designer)
- Material score or classification changes: none
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: N-1 with the signed app blocks the release; the merge with `personal`; the user-only checks in the execution report
- Evidence: `evidence/api-e2e/E09-disk.log`, `E19-mac-git-after-another.log`, `E19-AC009-three-computers-mac.log`, `E19-macos.log`

### CRR-006 — A Mac asks again about each file; the target is merged

- Canonical review report updated: `code-review-report.md` (and the state of TR-001 in `api-e2e-test-review-report.md`)
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; AR-014, AR-015, CRR-004's integration steps
- Relevant solution revision IDs: SR-009, SR-010
- Relevant architecture-review revision IDs: ARCH-REV-007, ARCH-REV-008
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-001 (before this change)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004); `Requirement Gap` (CRR-005)
- Current authoritative result: Pass
- What changed in the review result and why: SR-010 is built as designed and the merge is right. The tests do not hold one half of the door's rule, and one line of a document is wrong; both are Low.
- Supported product scenario / material-premise basis changes: S-6 added; candidates C-21 to C-24
- Correction: CRR-005 passed on "no work was lost" for the refused commits and called accepting them reasonable. It had been measured with one way of committing only. The architecture review tested it and found that ordinary edits on a Mac did remove another computer's change (AR-014).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-001 | Open, `Requirement Gap` | Resolved | SR-009, SR-010, IR-005 | REQ-004, REQ-005, AC-009, AC-011, DEC-834-10, 21 and 22 read; the limits stand in the three documents; the refused commits are gone (IMP-46) |

- New or remaining finding IDs: CR-009 (Low), CR-010 (Low)
- Material score or classification changes: 10 → 9.9; categories 10 and 11 at 9.5
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the Mac side again on joined nodes; QR-002 on a Mac; the phone's workspace menu; N-1
- Evidence: `review-evidence/crr-006/`, IMP-39 to IMP-47

### CRR-007 — The missing test of the door's rule

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E Test-Code Review, round 2
- Review scope: the one changed test
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`; R11, CR-009
- Relevant solution revision IDs: SR-010, SR-011
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-006)
- Current authoritative result: Pass
- What changed in the review result and why: the test CR-009 asked for is in the file server and is right.
- Supported product scenario / material-premise basis changes: none. SR-011 restates QR-002 for a Mac (25 s); no code change

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-009 | Open, Low | Resolved | API-REV-002, `dc633cd` | The test read; it fails without the condition (`R11-door-test.log`) |
| CR-010 | Open, Low | Open | — | `file_shares.md:24` is unchanged; to delivery's documentation sync |

- New or remaining finding IDs: CR-010 (Low)
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: N-1 blocks the release; restart and force-kill were not repeated with the new Mac mount options; the user-only checks in the execution report
- Evidence: `evidence/api-e2e/R11-door-test.log`

### CRR-008 — Unmounting when macOS refuses, and network drives

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 5
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; N1-A, N1-B (`release-deployment-report.md`)
- Relevant solution revision IDs: SR-012, SR-013
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-002 (before this change)
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: Pass (CRR-006, CRR-007)
- Current authoritative result: Fail, `Design Impact`
- What changed in the review result and why: SR-013 is built as designed. Its fast order needs the stream, and "Stop sharing" on the other computer ends the stream first: a refused Mac then keeps the folder for 5.2 s, over AC-013's 5 s.
- Supported product scenario / material-premise basis changes: S-7 added; candidates C-25 to C-28; C-26 (macOS's question still open) is held for evidence

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-010 | Open, Low | Resolved | DR-001, documents update | `file_shares.md`: "the owner and his phones" |

- New or remaining finding IDs: CR-011 (High)
- Material score or classification changes: 9.9 → 9.7; category 1 at 7; categories 10 and 11 at 10
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the signed app with macOS's protection on; C-26; one unmount over 15 s without a known cause
- Evidence: `review-evidence/crr-008/`, evidence 18, IMP-48 to IMP-52

### CRR-009 — CR-011 closed by a changed limit

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 5, addendum
- Review scope: CR-011 and C-26 only; the code is the one CRR-008 reviewed (`b56bb72`, `3842a84`)
- Triggering role, report path, and finding or case IDs: Solution Designer, `solution-revision-record.md`, SR-014; CR-011
- Relevant solution revision IDs: SR-014 (DEC-834-26)
- Relevant architecture-review revision IDs: ARCH-REV-009; none for SR-014
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: Fail, `Design Impact` (CRR-008)
- Current authoritative result: Pass
- What changed in the review result and why: AC-013 has its own limit for a refused folder whose connection has just ended. The code meets it.
- Supported product scenario / material-premise basis changes: C-26 falls under the same limit and is no longer held for evidence

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-011 | Open, High | Resolved by a requirement decision | SR-014, DEC-834-26 | AC-013 and DEC-834-26 read at `9f66a15899`; 26 of 27 runs between 5.19 and 5.27 s, the one over 15 s is named in the decision |

- New or remaining finding IDs: none
- Material score or classification changes: 9.7 → 10; category 1 at 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: N1-A with the signed app and macOS's protection on
- Evidence: `review-evidence/crr-008/`

### CRR-010 — With the signed app, "Don't Allow" still blocks Disconnect

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 6
- Review scope: the origin of F-01, F-02 and F-03
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`; F-01 to F-03; E35 to E39, E41
- Relevant solution revision IDs: SR-013, SR-014
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: Pass (CRR-009)
- Current authoritative result: Fail, `Design Impact`
- What changed in the review result and why: three premises of SR-013 do not hold on a real Mac: that Disconnect can finish once the folder is gone, that the folder can be mounted again, and that a refused folder is unmounted before its stream ends.
- Supported product scenario / material-premise basis changes: UC-005, and the state shown in UC-004, are contradicted on a Mac that refuses
- Correction: CRR-008 and CRR-009 called Turn off after "Don't Allow" right. I had not followed what the node does before the extension's `stop`, though this ticket added that line. I also rejected C-27 without looking at the other failures that end in the same stuck row.

#### Prior Finding Resolution

None was open.

- New or remaining finding IDs: CR-012, CR-013, CR-014 (High)
- Material score or classification changes: 10 → 9.7; category 1 at 7
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: why macOS refuses only some unmounts; a quit in which it refuses; how long it refuses the next mount
- Evidence: `evidence/api-e2e/R3-*`

### CRR-011 — A connection ends with the unmount

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 7
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; CR-012 to CR-014
- Relevant solution revision IDs: SR-015 (DEC-834-27)
- Relevant architecture-review revision IDs: ARCH-REV-010
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-003 (before this change)
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: Fail, `Design Impact` (CRR-010)
- Current authoritative result: Pass
- What changed in the review result and why: SR-015 is built as designed, with the three notes of ARCH-REV-010. The implementer also fixed an unmount that took a newer mount for its own.
- Supported product scenario / material-premise basis changes: UC-005 is confirmed again; candidates C-29 to C-31, all rejected

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-012 | Open, High | Resolved | SR-015, IR-007, `fc0bbf5` | `drop`, `takeUp`; mutations 1 to 4; IMP-53, steps 2, 6 and 7 |
| CR-013 | Open, High | Resolved | SR-015, IR-007, `fc0bbf5` | `mount`, `keep`, `shareRow`; mutations 5 to 8, 13 and 14; IMP-53, steps 3 to 5; IMP-55 |
| CR-014 | Open, High | Resolved by a requirement decision | SR-015, DEC-834-27 | AC-013 read; 5.26 s in IMP-53, step 5 |

- New or remaining finding IDs: none
- Material score or classification changes: 9.7 → 10; category 1 at 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: this build in the signed app with macOS's protection on; Remove there
- Evidence: evidence 19, IMP-53 to IMP-55

### CRR-012 — The signed app on a refusing Mac passes

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: successful API/E2E test-code review, round 3
- Review scope: whether a durable test changed; the round's evidence read against its report
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`; E35 to E43, E47, E48
- Relevant solution revision IDs: SR-015
- Relevant architecture-review revision IDs: ARCH-REV-010
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: Pass (CRR-011)
- Current authoritative result: Not Applicable
- What changed in the review result and why: no durable test changed. CRR-011's main open point, this build in the signed app with macOS's protection on and Remove there, is now proven.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: both ways to unmount failing, seen only with stand-ins; a mount held over 30 s, not seen; Update while refused; a real external disk's question (DEC-834-25); a real NAS; Intel Mac and x86 Linux in this round
