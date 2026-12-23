# Code Review Revision Record (autobyteus-782)

> Do not push this folder before the fix is on `personal` (QR-002).

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation review, IR-001 | N/A | `Fail` | CR-001, CR-002 |
| CRR-002 | `code-review-report.md` | Implementation review, IR-002 | `Fail` | `Pass` | CR-001, CR-002 |
| CRR-003 | `code-review-report.md` | Failure-origin review, API-REV-001 | `Pass` | `Fail` | CR-003 |
| CRR-004 | `code-review-report.md` | Implementation review, IR-003 | `Fail` | `Pass` | CR-003 |
| CRR-005 | `api-e2e-test-review-report.md` | Test-code review, API-REV-002 | `Pass` | `Pass` | None |

## Revision Entries

### CRR-001 — A phone can still become the owner on Linux and Windows desktop nodes

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `Implementation Review`, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`
- Relevant solution revision IDs: SR-002
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: `Fail`, 9.7/10; category 1: 7, category 10: 9.5
- What changed in the review result and why: first result. The list, the field check and the file rule work as designed; the operating system's `/proc` files, outside the data folder, still give a phone the node's launch owner credential.
- Supported product scenario / material-premise basis changes: MP-1 added.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None | | | | |

- New or remaining finding IDs: CR-001 (`High`, `Requirement Gap`), CR-002 (`Low`, `Local Fix`)
- Material score or classification changes: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: CR-001 was reproduced with the built server code in a container, not on a complete node or a real Linux or Windows desktop; the update copy (C-2) is read from the code only.

### CRR-002 — A phone no longer reads AutoByteus's secrets outside the data folder

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `Implementation Review`, round 2
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`; CR-001, CR-002
- Relevant solution revision IDs: SR-003, SR-004
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-001)
- Current authoritative result: `Pass`, 10.0/10
- What changed in the review result and why: the file rule judges the file that opens and closes the process file system and the server packages folder. The old statements are gone.
- Supported product scenario / material-premise basis changes: UC-009 and REQ-008 approved (DEC-007); MP-1 covered by them.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open, `High` | Resolved | SR-003, SR-004, IR-002 | `src/node-files/phone-file-access.ts` read against the design's five steps; the Docker suite fails on the old rule (IMP-09) and passes on `4c7de0e943` (IMP-13); the update copy exists only from a server stop on (`docker/starter/update-run.mjs:128,137,141`) and its folder is closed |
| CR-002 | Open, `Low` | Resolved | IR-002 | All six places read in the diff `329d3e853a..4c7de0e943` |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 from 7 to 10, category 10 from 9.5 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: not shown on WSL. Correction: CRR-001's REST reply with the credential in its body does not happen on a running node (IMP-17); `fileContent` was the leak.

### CRR-003 — The path of a refused file is in the request log, and the requirement does not say whether it may be

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `API/E2E Failure-Origin Review`, round 3
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`, API-13
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-002)
- Current authoritative result: `Fail`, `Requirement Gap`
- What changed in the review result and why: the general request log writes the address of every refused request. QR-001 and AC-006 forbid the path in the log without exception; autobyteus-436 allowed exactly this line. The Solution Designer decides which holds. API/E2E's preliminary `Local Fix` is not confirmed.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None | | | | |

- New or remaining finding IDs: CR-003
- Material score or classification changes: none; the scorecard is not repeated
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: none beyond the decision. Review gap: rounds 1 and 2 did not compare QR-001 with the request log.

### CRR-004 — The code meets the corrected log requirement unchanged

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `Implementation Review`, round 4
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`; CR-003
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-003 (no code change)
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-003)
- Current authoritative result: `Pass`, 10.0/10 (carried from CRR-002)
- What changed in the review result and why: QR-001 and AC-006 now leave the node's request log out. A closed file's refusal writes no line of its own on any way in.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Open, `Requirement Gap` | Resolved | SR-006, ARCH-REV-005, IR-003 | `requirements-doc.md` QR-001, AC-006, DEC-009; the refusal's callers read in the code; no source in `4c7de0e943..771ffe9481` |

- New or remaining finding IDs: None
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: API-13 has not run against the new text. Correction to CRR-003: two copies of the server's output lie outside the data folder and can be read by a phone (AR-005, DEC-009).

### CRR-005 — The two changed test files

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: test-code review, round 1
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`; API-03, API-08, API-13
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-004, source)
- Current authoritative result: `Pass`
- What changed in the review result and why: first review of the test files API/E2E changed. The three new cases prove what they claim, and each was shown to fail for its reason.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None | | | | |

- New or remaining finding IDs: None
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: not run on a WSL node (DEC-008), Linux x64, Windows, Mac Intel or the Android app.
