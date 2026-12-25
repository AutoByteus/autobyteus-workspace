# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review of the finished parts, IR-002 | N/A | Fail | CR-945-01 to CR-945-04 |
| CRR-002 | `code-review-report.md` | Implementation Review of the finished parts, IR-003 | Fail | Pass | CR-945-01 to CR-945-04 resolved |
| CRR-003 | `code-review-report.md` | Implementation Review of the complete ticket, IR-004 | Pass (finished parts) | Fail | CR-945-05, CR-945-06 |
| CRR-004 | `code-review-report.md` | Implementation Review of the two fixes, IR-005 | Fail | Pass | CR-945-05, CR-945-06 resolved |
| CRR-005 | `code-review-report.md` | Implementation Review of the Windows addition, IR-006 | Pass | Pass | None |
| CRR-006 | `code-review-report.md` | API/E2E Failure-Origin Review, API-REV-001 | Pass | Fail | CR-945-07, CR-945-08, CR-945-09, RG-1 |
| CRR-007 | `code-review-report.md` | Implementation Review of the fixes and D-14 to D-16, IR-007 | Fail | Pass | CR-945-07, CR-945-08, CR-945-09, RG-1 resolved |
| CRR-008 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review, API-REV-002 | Pass | Not Applicable | None |

## Revision Entries

### CRR-001 — First review of the finished parts: four findings in the VPN program

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` of the finished parts (VPN program, launcher `vpn` command, phone apps' one-tap flow)
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; no finding IDs
- Relevant solution revision IDs: SR-006, SR-007, SR-008
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail, 9.4 / 10; category 1 = 7, category 2 = 8, category 4 = 8
- What changed in the review result and why: first result. Commits reviewed: program `ac9a642`, workspace `df626dc18c` and `5ea971deba`
- Supported product scenario / material-premise basis changes: None. MP-004 is confirmed; its answer (AR-010) does not hold in one order of events (CR-945-02)

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-945-01 (High), CR-945-02 (High), CR-945-03 (Medium), CR-945-04 (Medium)
- Material score or classification changes: first scores. CR-945-02 is `Design Impact`; the others are `Local Fix`
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: no run on Windows, Docker Desktop or a real iPhone; the node's side is not built, so no end-to-end path was seen

### CRR-002 — The four findings are resolved; the finished parts pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`, program `git diff ac9a642..db78824`; launcher and phone apps unchanged
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; CR-945-01 to CR-945-04
- Relevant solution revision IDs: SR-009
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, 9.4 / 10
- Current authoritative result: Pass, 10 / 10
- What changed in the review result and why: all four findings are fixed, and the delta has no new one
- Supported product scenario / material-premise basis changes: SR-009 makes exact which network a lookup belongs to (C8). MP-007 is new upstream and confirmed

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-945-01 | Open, High | Resolved | IR-003 | `internal/vpn/server/watch.go` `reachedPortLocked`: a handshake counts only if made after the tunnel began to listen on the present port. `portproof_test.go` fails without it (M1). Q1: with a computer connected at the change, the port is unproven at first and proven after that computer connects on it |
| CR-945-02 | Open, High | Resolved | SR-009, ARCH-REV-004, IR-003 | `internal/vpn/server/keeper.go`, `internal/vpn/address/keeper.go`: the program's own clock is gone; a changed address waits for the next report of the same network. `lookup_test.go` covers both orders, a slow lookup, a start elsewhere, a save and the domain provider, and fails without the rule (M2). Q2: no race, no deadlock |
| CR-945-03 | Open, Medium | Resolved | SR-009, IR-003 | `internal/vpn/server/codes.go` `admit` refuses with the computer's name and leaves the code unused. `renewal_test.go`, with a restart, fails without it (M3). IMP-04 shows it on the built program |
| CR-945-04 | Open, Medium | Resolved | IR-003 | `go list`: only `tunnel` and `tunnel/tunneltest` import wireguard-go |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 from 7 to 10, category 2 from 8 to 10, category 4 from 8 to 10
- Recommended recipient: `/solution_designer`. This Pass does not start API/E2E
- Remaining risks or uncertainty: the node's reports are not built; a real router, Windows, Docker Desktop and a real iPhone were not tried

### CRR-003 — The complete ticket: one bug in Phone Setup, one wrong sentence

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Full Re-Audit`: workspace `480382a1bb..f090b08e44`, extensions `b3ec7c6..feddd17`, program `c0ab487..0c66797`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; no finding IDs
- Relevant solution revision IDs: SR-006, SR-007, SR-009, SR-010, SR-011
- Relevant architecture-review revision IDs: ARCH-REV-003, ARCH-REV-004
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10 / 10, for the finished parts
- Current authoritative result: Fail, 9.7 / 10; category 1 = 7, category 10 = 9.5
- What changed in the review result and why: the node, the extension package, the web app and the documents are new. Phone Setup's VPN tab waits for ever while the VPN program does not run. Everything else passes
- Supported product scenario / material-premise basis changes: SC-5 to SC-7 are new. MP-004, MP-005 and MP-007 are confirmed

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-945-01 to CR-945-04 | Resolved | Resolved | CRR-002 | The program changed by one README line since `db78824`. The node now sends the reports that CR-945-02's fix relies on: every 60 s, and before `start` and `setAddress` |

- New or remaining finding IDs: CR-945-05 (High), CR-945-06 (Low)
- Material score or classification changes: category 1 from 10 to 7, category 10 from 10 to 9.5. Both findings are `Local Fix`
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: no real WireGuard app, router, iPhone, Docker Desktop or Windows node was tried

### CRR-004 — Both findings are resolved; the ticket passes

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review`: workspace `3af8e0cc66..286e4de772`, extensions `feddd17..b878fef`; program unchanged
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; CR-945-05, CR-945-06
- Relevant solution revision IDs: N/A
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, 9.7 / 10
- Current authoritative result: Pass, 10 / 10
- What changed in the review result and why: both findings are fixed, and the change has no new one
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-945-05 | Open, High | Resolved | IR-005 | `vpnPhonesStore.ts` keeps `failure`; `VpnPhoneSetup.vue` shows "not ready" once the first question has failed, and `recover` asks every 2 s until a phone can be added. Two new cases fail without the fix (IMP-25). In the running app the reason shows, and the three steps come within 2 s (IMP-27) |
| CR-945-06 | Open, Low | Resolved | IR-005 | `private_network.md:147-150` says what `Due`, `Seen` and `UpdateDue` do |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 from 7 to 10, category 10 from 9.5 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: no real WireGuard app, router, iPhone, Docker Desktop or Windows node was tried

### CRR-005 — The Windows addition passes

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 5
- Review scope: `Targeted Delta Review`: workspace `cc20fff3ef..1db6cbf876` without `tickets/`, program `0c66797..69d9606`, extensions `b878fef..9e0ff5c`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; no finding IDs
- Relevant solution revision IDs: SR-012, SR-013
- Relevant architecture-review revision IDs: ARCH-REV-005, ARCH-REV-006
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: N/A (running, no result yet)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10 / 10
- Current authoritative result: Pass, 10 / 10
- What changed in the review result and why: an approved addition (REQ-017, AC-014) was reviewed; no finding. The two points beyond the design's words are accepted
- Supported product scenario / material-premise basis changes: SC-8 is new. MP-008 is new upstream and confirmed

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: None
- Material score or classification changes: None
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: no real Windows computer, WSL or phone has run it (accepted in SR-012 until the beta)

### CRR-006 — API/E2E round 1: two bugs, one design decision, one open requirement

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 6
- Review scope: the cases API-24, API-29, API-31 and API-32 on workspace `1db6cbf876`, program `69d9606`, extensions `9e0ff5c`
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; API-24, API-29, API-31, API-32
- Relevant solution revision IDs: SR-012, SR-013
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-004, IR-005, IR-006
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10 / 10
- Current authoritative result: Fail; no scores in this round
- What changed in the review result and why: live runs showed two faults that CRR-003 had missed. The `vpn` command asks a node that has not started its extensions yet (API-29), and the press on "New code" stays in the page's address and repeats (API-31). Both were visible in the source. Probes R4 and R5 reproduce them; R4 also shows the repeat after "Add a phone"
- Supported product scenario / material-premise basis changes: SC-9 to SC-12 and CAND-24 to CAND-27 are new

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: CR-945-07 (High), CR-945-08 (High), CR-945-09 (Medium), RG-1
- Material score or classification changes: the 10 for categories 1 and 11 no longer stands. CR-945-07 and CR-945-08 are `Local Fix`, CR-945-09 is `Design Impact`, RG-1 is `Requirement Gap`
- Recommended recipient: `/solution_designer`, with the request to pass the two code fixes on at once
- Remaining risks or uncertainty: a signed VPN program, "Deny", and the macOS question after an update were not tried

### CRR-007 — The two bugs are fixed and the design's three answers are built; the ticket passes

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 7
- Review scope: `Targeted Delta Review`: workspace `7f1805a58d..9040f2c0ea` without `tickets/`, program `69d9606..316b242`, extensions `9e0ff5c..209cd1f`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; CR-945-07, CR-945-08
- Relevant solution revision IDs: SR-014, SR-015, SR-016
- Relevant architecture-review revision IDs: ARCH-REV-007, ARCH-REV-008
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, no scores (CRR-006)
- Current authoritative result: Pass, 10 / 10
- What changed in the review result and why: all four points of CRR-006 are resolved. The two points beyond the findings' words are accepted. The race check and the PowerShell launcher, which IR-007 had not run, were run here and pass
- Supported product scenario / material-premise basis changes: None. CAND-28 to CAND-31 were looked at and rejected

#### Prior Finding Resolution

| Finding | Previous status | Current status | Evidence |
| --- | --- | --- | --- |
| CR-945-07 | Open, High | Resolved | `extension-starts.ts`; IMP-33: five restarts, `starting` then `running` |
| CR-945-08 | Open, High | Resolved | `PhonesPanel.vue`, `VpnPhoneSetup.vue`; IMP-34 |
| CR-945-09 | Open, Medium | Resolved | D-14: `onMac`, `portMac`, `helpMac`; IMP-36 |
| RG-1 | Open | Resolved | REQ-015, D-15: `lastAnswered`; IMP-35 |

- New or remaining finding IDs: None
- Material score or classification changes: categories 1 and 11 are 10 again
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: `--hostname` on a real Docker, a real Mac firewall and a real router

### CRR-008 — API/E2E passed and changed no durable test

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E Test-Code Review, round 8
- Review scope: durable tests changed by API/E2E in its two rounds: none
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; no failing case
- Relevant solution revision IDs: SR-014, SR-015, SR-016
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-007, source review)
- Current authoritative result: Not Applicable; the source review's Pass stands
- What changed in the review result and why: API/E2E round 2 passed with 94%. Git confirms that it changed no test
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

None open. CR-945-07, CR-945-08, CR-945-09 and RG-1 are now also confirmed on the real system (API-29, API-31, API-24, API-32).

- New or remaining finding IDs: None
- Material score or classification changes: None
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: AC-013 waits for the releases; AC-007 and AC-010 on the user's phone; a real Windows PC
