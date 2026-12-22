# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation review, IR-001 | N/A | Pass | CR-001 (Low) |
| CRR-002 | `code-review-report.md` | Failure-origin review, API-REV-001 (API-F-001) | Pass | Fail, `Design Impact` | CR-002 (High, new), CR-001 (Low, open) |
| CRR-003 | `api-e2e-test-review-report.md`, `code-review-report.md` | Test-code review, API-REV-002; CR-002 withdrawn | Fail, `Design Impact` | Pass | CR-002 (withdrawn), CR-001 (Low, open) |
| CRR-004 | `api-e2e-test-review-report.md` | Test-code review, API-REV-003 (secret gate, DR-001) | Pass | Pass | None new; CR-001 (Low, open) |

## Revision Entries

### CRR-001 — Source review of the phone's account switch

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; no finding IDs
- Relevant solution revision IDs: `SR-010`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `N/A`
- Current authoritative result: `Pass`, 10.0 (9.95); category 8 at 9.5
- What changed in the review result and why: initial baseline.
- Supported product scenario / material-premise basis changes: `None` (MP-1 confirmed)

#### Prior Finding Resolution

`None`

- New or remaining finding IDs: CR-001 (Low, two comments; to be fixed with the next change of these files)
- Material score or classification changes: `N/A`
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: no real vendor account; no real network loss or device; iOS UI test not run; base not merged.

### CRR-002 — One tap can switch the account twice

- Canonical review report updated: `code-review-report.md`, section "Round 2"
- Review entry point and round: API/E2E Failure-Origin Review, round 2
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`; API-F-001, API-13 / MSP-902-16
- Relevant solution revision IDs: `SR-010`, `SR-011`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass` (CRR-001)
- Current authoritative result: `Fail`, `Design Impact`; 9.7, category 1 at 7
- What changed in the review result and why: the browser repeats a switch request that got no answer, and the node runs it again
  over a later choice. The design's "a switch is sent once" (E-11) is wrong. Round 1 had accepted it.
- Supported product scenario / material-premise basis changes: E-11's premise rejected; MP-1's scenario stands and is the one that fails.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Low) | Open (Low) | IR-001 | No product source changed since |

- New or remaining finding IDs: CR-002 (High), CR-001 (Low)
- Material score or classification changes: category 1 from 10 to 7; size Medium and risk High unchanged
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: iOS open; two runs of about 5 minutes were not repeated, unexplained.

### CRR-003 — Test code passes; CR-002 is withdrawn

- Canonical review reports updated: `api-e2e-test-review-report.md` (new), `code-review-report.md` (section "Round 3")
- Review entry point and round: Successful API/E2E Test-Code Review, round 1, with a correction of the failure-origin review
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`, Pass; API-F-001 withdrawn, MSP-902-16 removed
- Relevant solution revision IDs: `SR-010`, `SR-011`, `SR-013` (withdraws SR-012)
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `API-REV-002`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail`, `Design Impact` (CRR-002)
- Current authoritative result: `Pass`
- What changed in the review result and why: the user says that he would not make the second switch the failure needs. I had called
  the sequence "ordinary" without evidence. Three changed test files reviewed, no finding.
- Supported product scenario / material-premise basis changes: C-7 from `Promote` to `Reject`. "Sent once" (E-11) stays wrong as a fact.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-002 | Open (High) | Withdrawn; follow-up `FU-902-09` | API-REV-002 | The user's words of 2026-12-22; no code changed |
| CR-001 | Open (Low) | Open (Low) | IR-001 | No product source changed since |

- New or remaining finding IDs: CR-001 (Low)
- Material score or classification changes: category 1 from 7 to 10; overall 10.0 (9.95)
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: `FU-902-09`; no physical phone; real accounts only with the user (K-5)

### CRR-004 — The relay fixture records no query

- Canonical review report updated: `api-e2e-test-review-report.md`, section "Round 2"
- Review entry point and round: Successful API/E2E Test-Code Review, round 2
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`; API-14
- Relevant solution revision IDs: `SR-013`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `API-REV-003`
- Relevant delivery revision IDs: `DR-001`
- Prior authoritative result: `Pass` (CRR-003)
- Current authoritative result: `Pass`
- What changed in the review result and why: one fixture and one testing rule reviewed; no finding. Round 1 had missed the token in the
  committed relay logs: it searched for email addresses only.
- Supported product scenario / material-premise basis changes: `None`

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Low) | Open (Low) | IR-001 | Not part of this change |

- New or remaining finding IDs: CR-001 (Low)
- Material score or classification changes: `None`
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: as CRR-003
