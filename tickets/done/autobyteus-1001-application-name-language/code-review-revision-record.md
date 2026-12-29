# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-001 | N/A | `Fail` (9.8) | CR-001, CR-002 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 / IR-002 | `Fail` (9.8) | `Pass` (10) | CR-001, CR-002 |
| CRR-003 | `api-e2e-test-review-report.md` | Test-code review, round 1 / API-REV-001 | `Pass` (CRR-002, source review) | `Fail` | TR-001, TR-002 |
| CRR-004 | `api-e2e-test-review-report.md` | Test-code review, round 2 / API-REV-002 | `Fail` (CRR-003) | `Pass` | TR-001, TR-002 |

## Revision Entries

### CRR-001 — Initial source review: behavior holds, dead code left in touched files

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `Implementation Review`, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`
- Relevant solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Relevant architecture-review revision IDs: `ARCH-REV-003`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `N/A`
- Current authoritative result: `Fail`, `Local Fix` owned by implementation
- What changed in the review result and why: first result. All nine use cases are confirmed in the code. CR-001 (`Medium`) keeps category 10 at 8.
- Supported product scenario / material-premise basis changes: none; MP-001 and MP-002 confirmed

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (`Medium`), CR-002 (`Low`)
- Material score or classification changes: first scorecard, overall 9.8; category 8 at 9.5, category 10 at 8
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the phone and the two computer places are not shown on a rendered page yet

### CRR-002 — Dead code removed, requirement IDs right: source review passes

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `Implementation Review`, round 2
- Review scope: `Full Re-Audit`, because the fix changes the GraphQL type and the web's detail record
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`; CR-001, CR-002
- Relevant solution revision IDs: `SR-003`
- Relevant architecture-review revision IDs: `ARCH-REV-003`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-001)
- Current authoritative result: `Pass`
- What changed in the review result and why: both findings are resolved; the round 2 diff `b817f8569e..cbdb48faef` only removes code and corrects comments and documents.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (`Medium`) | Resolved | IR-002, `fa5ab5dd72`, `cbdb48faef` | `clearError`, `applicationDetails` in the store's return, `listBundles`, `writable` and `bundleResources` on the detail path are gone with their types; the generated file and both documents follow. A search of every member of the 36 touched source files finds none without a product reader |
| CR-002 | Open (`Low`) | Resolved | IR-002, `fa5ab5dd72` | The five places cite the IDs of the round 1 table |

- New or remaining finding IDs: None
- Material score or classification changes: category 8 from 9.5 to 10, category 10 from 8 to 10; overall 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the phone and the two computer places are not shown on a rendered page yet

### CRR-003 — Test-code review: two cases claim more than they check

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: successful API/E2E test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`; NL-01 to NL-15, MSP-1001-1
- Relevant solution revision IDs: `SR-003`
- Relevant architecture-review revision IDs: `ARCH-REV-003`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: source review `Pass` (CRR-002), unchanged
- Current authoritative result: test review `Fail`, `Local Fix` owned by API/E2E
- What changed in the review result and why: first test review. In NL-06 and NL-07 the search for `Garden` also matches the package ID, so it does not prove the search by the manifest's name (TR-001). NL-14 does not check that the removed application's run is still listed (TR-002).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: TR-001, TR-002
- Material score or classification changes: `N/A`
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: none beyond the execution report's

### CRR-004 — Test-code review passes: both cases prove what they claim

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: successful API/E2E test-code review, round 2
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`; NL-06, NL-07, NL-14, CTRL-01
- Relevant solution revision IDs: `SR-003`
- Relevant architecture-review revision IDs: `ARCH-REV-003`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `API-REV-002`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-003)
- Current authoritative result: `Pass`
- What changed in the review result and why: both findings are resolved in `47e49d576b`; only the desktop probe changed.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-001 | Open | Resolved | API-REV-002, `47e49d576b` | NL-06 and NL-07 search for `Garden Planner`, each from the full list. CTRL-01 fails exactly these two cases when the product no longer searches by the manifest's name |
| TR-002 | Open | Resolved | API-REV-002, `47e49d576b` | NL-14 requires `count the stripes` in the folder with the removed application's workspace root and no application tile; seen in `evidence/NL-14-after-removal.png` |

- New or remaining finding IDs: None
- Material score or classification changes: `N/A`
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: those of the execution report
