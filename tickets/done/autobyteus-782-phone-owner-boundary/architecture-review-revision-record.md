# Architecture Review Revision Record — autobyteus-782-phone-owner-boundary

> **Do not push this folder before the fix is on `personal`**: the repository is public.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: Architecture Design Complete (Medium / High) | SR-001 | N/A | Fail (Design Impact) | 9.4; category 1 = 7 | AR-001 to AR-003 new |
| ARCH-REV-002 | Round 2: SR-002, answers ARCH-REV-001 | SR-002 | Fail | Pass | 10; none below 10 | AR-001 to AR-003 resolved |
| ARCH-REV-003 | Round 3: SR-003, answers CR-001 of CRR-001 | SR-003 | Pass | Fail (Design Impact) | 9.8; category 11 = 8 | AR-004 new |
| ARCH-REV-004 | Round 4: SR-004, answers ARCH-REV-003 | SR-004 | Fail | Pass | 10; none below 10 | AR-004 resolved |
| ARCH-REV-005 | Round 5: SR-006, answers CR-003 of CRR-003 | SR-005, SR-006 | Pass | Pass | 9.95; category 1 = 9.5 | AR-005 new (Low) |

## Revision Entries

### ARCH-REV-001 — One phone list and a closed data folder

- Canonical design review report: `tickets/in-progress/autobyteus-782-phone-owner-boundary/design-review-report.md`
- Review round and trigger: round 1. SR-001 @ `9b5dd22c01`, `handoff-to-architecture-review.md`.
- Triggering role, report path, and finding IDs: `/solution_designer`; N/A.
- Relevant solution revision IDs: SR-001
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- What changed: first review. The structure, the file rule and the module graph hold. The phone list lacks `application`; two acceptance criteria do not match the design.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High, category 1), AR-002 (Medium, category 11), AR-003 (Medium, category 2).
- Material classification changes: none (Medium / High).
- Score change: first score, 9.4.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: no node was started; REST and WebSocket entries are proved only by AC-005.

### ARCH-REV-002 — The three findings are resolved

- Canonical design review report: `tickets/in-progress/autobyteus-782-phone-owner-boundary/design-review-report.md`
- Review round and trigger: round 2. SR-002 @ `c03f4586ad`, base refreshed to `dd3f17beb8`.
- Triggering role, report path, and finding IDs: `/solution_designer`; `design-review-report.md` of ARCH-REV-001; AR-001 to AR-003.
- Relevant solution revision IDs: SR-002
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed: the phone list has `application`; AC-001 says what a mixed request answers; `folderChildren` has one stated error form.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open | Resolved | SR-002 | notes E-2 and the query list; design, file mapping and risks; AC-005 |
| AR-002 | Open | Resolved | SR-002 | AC-001; design DS-001; notes E-6 |
| AR-003 | Open | Resolved | SR-002 | UC-004, AC-006; design, Data Contract |

- New or remaining finding IDs: none.
- Material classification changes: none (Medium / High).
- Score change: 9.4 to 10. Category 1: 7 to 10. Category 2: 8 to 10. Category 11: 8 to 10.
- Recommended recipient: `/implementation_engineer`.
- Remaining risks or uncertainty: file writes, the skills path, a workspace above the data folder and a Docker node are read in code only; REST and WebSocket entries are proved only by AC-005.

### ARCH-REV-003 — Secrets outside the data folder

- Canonical design review report: `tickets/in-progress/autobyteus-782-phone-owner-boundary/design-review-report.md`
- Review round and trigger: round 3. SR-003 @ `bf5b914bc6`, after code review CRR-001 (CR-001).
- Triggering role, report path, and finding IDs: `/solution_designer`; `code-review-report.md`; CR-001.
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Pass (ARCH-REV-002)
- Current authoritative decision: Fail
- What changed: the file rule also closes the process file system and the server packages folder. Both are right, and my own search found no third place. Step 1 of the rule lets a deleted but still open file through.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 to AR-003 | Resolved | Resolved | SR-002 | Not touched by SR-003 |

- New or remaining finding IDs: AR-004 (Medium, category 11).
- Material classification changes: none (Medium / High).
- Score change: 10 to 9.8. Category 11: 10 to 8.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: `/proc` behavior is from the Linux manual, not run by this review; AC-011 proves it.

### ARCH-REV-004 — The file that is judged is the file that opens

- Canonical design review report: `tickets/in-progress/autobyteus-782-phone-owner-boundary/design-review-report.md`
- Review round and trigger: round 4. SR-004 @ `7dca63d9e2`.
- Triggering role, report path, and finding IDs: `/solution_designer`; `design-review-report.md` of ARCH-REV-003; AR-004.
- Relevant solution revision IDs: SR-003, SR-004
- Prior authoritative decision: Fail (ARCH-REV-003)
- Current authoritative decision: Pass
- What changed: step 1 of the file rule compares the opened file with the judged one. AC-011 has the deleted, open file.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-004 | Open | Resolved | SR-004 | design, "The Phone File Rule", steps 1 and 3, and the design walk; AC-011; a script on macOS: 12,355 ordinary files pass the comparison |

- New or remaining finding IDs: none.
- Material classification changes: none (Medium / High).
- Score change: 9.8 to 10. Category 11: 8 to 10.
- Recommended recipient: `/implementation_engineer`.
- Remaining risks or uncertainty: `/proc` behavior is from the Linux manual, not run by this review; AC-011 proves it first.

### ARCH-REV-005 — The request log is not part of the promise

- Canonical design review report: `tickets/in-progress/autobyteus-782-phone-owner-boundary/design-review-report.md`
- Review round and trigger: round 5. SR-006 @ `c07e9afd66`, after API/E2E case API-13 failed and CRR-003 classified it as a Requirement Gap.
- Triggering role, report path, and finding IDs: `/solution_designer`; `code-review-report.md`; CR-003.
- Relevant solution revision IDs: SR-005 (evidence decision, read only), SR-006
- Prior authoritative decision: Pass (ARCH-REV-004)
- Current authoritative decision: Pass
- What changed: QR-001, AC-006 and DEC-009 leave the node's existing request log out of the promise. Design and code are unchanged, and ARCH-REV-004 stands for both.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 to AR-004 | Resolved | Resolved | SR-002, SR-004 | Not touched by SR-006 |

- New or remaining finding IDs: AR-005 (Low, category 1): a reason in DEC-009 is not quite true.
- Material classification changes: none (Medium / High).
- Score change: 10 to 9.95. Category 1: 10 to 9.5.
- Recommended recipient: `/implementation_engineer`, nothing to build; the open work is API/E2E's case API-13.
- Remaining risks or uncertainty: the refusal on a running WSL node is untested (DEC-008).
