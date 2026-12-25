# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-001 | N/A | `Pass` (9.9) | CR-001, CR-002 (both Low) |
| CRR-002 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-001 | `Pass` (9.9) | `Fail`, `Local Fix`, implementation | CR-003 (High, new); CR-001, CR-002 open |
| CRR-003 | `code-review-report.md` | Implementation Review, round 3 / IR-002 | `Fail` | `Pass` (10) | CR-001, CR-002, CR-003 resolved |
| CRR-004 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-002 | `Pass` (10) | `Fail`, `Design Impact` | CR-004 (High, new) |
| CRR-005 | `code-review-report.md` | Implementation Review, round 5 / IR-003 | `Fail` | `Pass` (10) | CR-004 resolved |
| CRR-006 | `api-e2e-test-review-report.md` | Proportional Test-Code Review, round 1 / API-REV-003 | `Pass` (10) | `Pass` | None |
| CRR-007 | `code-review-report.md` | Implementation Review, round 6 / IR-004 | `Pass` | `Pass` (10) | None |
| CRR-008 | `api-e2e-test-review-report.md` | Proportional Test-Code Review, round 2 / API-REV-004 | `Pass` (10) | `Not Applicable` | None |
| CRR-009 | `code-review-report.md` | Implementation Review, round 7 / IR-005 | `Not Applicable` | `Pass` (9.9) | CR-005 (Low, new) |
| CRR-010 | `api-e2e-test-review-report.md` | Proportional Test-Code Review, round 3 / API-REV-005 | `Pass` (9.9) | `Not Applicable` | CR-005 (Low) still open, for delivery |

## Revision Entries

### CRR-001 — Desktop Control passes source review

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`
- Relevant solution revision IDs: `SR-003`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `N/A`
- Current authoritative result: `Pass`, 9.9/10
- What changed in the review result and why: initial baseline
- Supported product scenario / material-premise basis changes: none; MP-1 to MP-5 confirmed

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (Low), CR-002 (Low)
- Material score or classification changes: `N/A`
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: `code-review-report.md`, "Residual Risks"

### CRR-002 — Input reaches a screen the user never shared

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 2
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`, API-P01 and API-P02
- Relevant solution revision IDs: `SR-003`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass` (CRR-001)
- Current authoritative result: `Fail`, `Local Fix`, implementation
- What changed in the review result and why: both failures have one cause in the session program. Actions keep using the stream found at the session's start, after that screen has gone or changed. Keys are affected too, which the failing cases did not show
- Supported product scenario / material-premise basis changes: SC-5 added; UC-003 `Contradicted`

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Low) | Open (Low) | IR-001 | Code unchanged |
| CR-002 | Open (Low) | Open (Low) | IR-001 | Code unchanged |

- New or remaining finding IDs: CR-003 (High), CR-001, CR-002 (Low)
- Material score or classification changes: category 1 from 9.5 to 7
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: a real undock is still only simulated with a virtual screen

### CRR-003 — Nothing is sent once the shared screen has changed or gone

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; CR-001, CR-002, CR-003
- Relevant solution revision IDs: `SR-003`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-002)
- Current authoritative result: `Pass`, 10/10
- What changed in the review result and why: all three findings are fixed and checked in the code
- Supported product scenario / material-premise basis changes: UC-003 `Confirmed` again

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Open (High) | Resolved | IR-002, extensions `5d7fb8b` | `desktop_session.py:295` and `:354`; IMP-09, IMP-10 |
| CR-001 | Open (Low) | Resolved | IR-002, extensions `5d7fb8b` | `desktop_session.py:244`; IMP-10 |
| CR-002 | Open (Low) | Resolved | IR-002, core `62359603f4`, extensions `5d7fb8b` | Both texts read |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 from 7 to 10, category 8 from 9.5 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: `code-review-report.md`, "Residual Risks"

### CRR-004 — A restart can lose the user's permission

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 4
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`, API-V02 (AC-002)
- Relevant solution revision IDs: `SR-003`, `SR-004`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `API-REV-002`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass` (CRR-003)
- Current authoritative result: `Fail`, `Design Impact`, solution designer
- What changed in the review result and why: GNOME ties the permission to an app id that depends on how the node was started. The design has no rule for it; the code follows the design
- Supported product scenario / material-premise basis changes: SC-6 added; UC-002 `Contradicted`; MP-4 wider than recorded; the emulated restart by the app held for API-V05

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001, CR-002, CR-003 | Resolved | Resolved | IR-002, API-REV-002 | API-P01, API-P02 pass |

- New or remaining finding IDs: CR-004 (High)
- Material score or classification changes: category 1 from 10 to 7
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: Register with the managed install's own `.desktop` file is not tried; a real update is API-V05

### CRR-005 — One fixed app id keeps the permission

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 5
- Review scope: `Full Re-Audit` of the extension; core and agents carried, no code change
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; CR-004
- Relevant solution revision IDs: `SR-005`
- Relevant architecture-review revision IDs: `ARCH-REV-003`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: `API-REV-002`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail`, `Design Impact` (CRR-004)
- Current authoritative result: `Pass`, 10/10
- What changed in the review result and why: the program registers one fixed app id in every session, and a failure to do so keeps the permission
- Supported product scenario / material-premise basis changes: UC-002 `Confirmed` again

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-004 | Open (High) | Resolved | SR-005, IR-003, extensions `1b917e5` | `index.mjs:609`, `desktop_session.py:377`; IMP-14, IMP-16 |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 from 7 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: real restarts and a real update (API-V02, API-V05); FU-011, cause unknown

### CRR-006 — The tests API/E2E added pass

- Canonical review report updated: `api-e2e-test-review-report.md`; `code-review-report.md` unchanged
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: two test files and one test catalog group in core
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; API-D01, API-D02
- Relevant solution revision IDs: `SR-005`
- Relevant architecture-review revision IDs: `ARCH-REV-003`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: `API-REV-003`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass`, 10/10 (CRR-005)
- Current authoritative result: `Pass`
- What changed in the review result and why: first review of the durable tests; they prove REQ-003, REQ-005 and REQ-010 on a built node
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

No prior unresolved findings.

- New or remaining finding IDs: None
- Material score or classification changes: None
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: AC-011 after the releases; AC-007, AC-010 and the last part of AC-002 with the user present; FU-011, cause unknown

### CRR-007 — Contract version 6 on the new bases

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 6
- Review scope: `Targeted Delta Review`: core merge `6efea588d4`, extensions `d3b5802` and `72e6baf`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`; DR-001
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: `API-REV-003`
- Relevant delivery revision IDs: `DR-001`
- Prior authoritative result: `Pass`, 10/10 (CRR-005); test-code review `Pass` (CRR-006)
- Current authoritative result: `Pass`, 10/10
- What changed in the review result and why: Desktop Control is contract version 6; both features are kept at every place the two sides changed
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

No prior unresolved findings.

- New or remaining finding IDs: None
- Material score or classification changes: None
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: autobyteus-945 also uses 6; `origin/personal` has moved to `a2354bba4f`, which is not merged here

### CRR-008 — No durable test changed in API/E2E round 4

- Canonical review report updated: `api-e2e-test-review-report.md`; `code-review-report.md` unchanged
- Review entry point and round: Successful API/E2E Test-Code Review, round 2
- Review scope: the difference of all three repositories since CRR-007
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: `API-REV-004`
- Relevant delivery revision IDs: `DR-001`
- Prior authoritative result: `Pass`, 10/10 (CRR-007); test-code review `Pass` (CRR-006)
- Current authoritative result: `Not Applicable`
- What changed in the review result and why: round 4 changed only ticket documents and evidence
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

No prior unresolved findings.

- New or remaining finding IDs: None
- Material score or classification changes: None
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: autobyteus-945 also uses 6; `origin/personal` is at `427c1c59b9`, not merged here; AC-011 after the releases; AC-007, AC-010 and the last part of AC-002 with the user present

### CRR-009 — Contract version 7 on the new bases

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 7
- Review scope: `Targeted Delta Review`: core merge `118d3ddc72`, extensions merge `426a2e4`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md`
- Relevant solution revision IDs: `SR-006` (DEC-012, DEC-013)
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-005`
- Relevant API/E2E revision IDs: `API-REV-004`
- Relevant delivery revision IDs: `DR-002`
- Prior authoritative result: source review `Pass`, 10/10 (CRR-007); test-code review `Not Applicable` (CRR-008)
- Current authoritative result: `Pass`, 9.9/10
- What changed in the review result and why: autobyteus-945 released version 6, so Desktop Control is version 7; two document lines still say 6
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

No prior unresolved findings.

- New or remaining finding IDs: CR-005 (Low)
- Material score or classification changes: category 10 from 10 to 9.5
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the number until the merge; CR-005 for delivery's documentation sync

### CRR-010 — No durable test changed in API/E2E round 5

- Canonical review report updated: `api-e2e-test-review-report.md`; `code-review-report.md` unchanged
- Review entry point and round: Successful API/E2E Test-Code Review, round 3
- Review scope: the difference of all three repositories since CRR-009
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-005`
- Relevant API/E2E revision IDs: `API-REV-005`
- Relevant delivery revision IDs: `DR-002`
- Prior authoritative result: source review `Pass`, 9.9/10 (CRR-009); test-code review `Not Applicable` (CRR-008)
- Current authoritative result: `Not Applicable`
- What changed in the review result and why: round 5 changed only ticket documents and evidence
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-005 | Open (Low) | Open (Low) | CRR-009 | Both lines unchanged; delivery corrects them before the merge |

- New or remaining finding IDs: CR-005 (Low)
- Material score or classification changes: None
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: the contract number until the merge; AC-011 after the releases; the user's check after the release (DEC-013)
