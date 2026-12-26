# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation review, round 1 / IR-001 | N/A | `Fail` | CR-001, CR-002 |
| CRR-002 | `code-review-report.md` | Implementation review, round 2 / IR-002 | `Fail` | `Pass` | CR-001, CR-002 |
| CRR-003 | `api-e2e-test-review-report.md` | Proportional test-code review / API-REV-001 | `Pass` (CRR-002) | `Pass` | None |
| CRR-004 | `code-review-report.md` | Implementation review, round 3 / IR-004, base merge | `Pass` (CRR-002) | `Pass` | None |
| CRR-005 | `api-e2e-test-review-report.md` | Proportional test-code review, round 2 / API-REV-002 | `Pass` (CRR-003) | `Pass` | None |

## Revision Entries

### CRR-001 — First source review

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `Implementation Review`, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`
- Relevant solution revision IDs: SR-001, SR-002, SR-003
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `N/A`
- Current authoritative result: `Fail`, 9.6; category 1 at 8, category 11 at 8
- What changed in the review result and why: first result. The structure follows the design. The agent pages can state
  that an installed extension is not installed, and three rules of the change have no test.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001, CR-002
- Material score or classification changes: `N/A`
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: see Residual Risks in the report

### CRR-002 — Both findings resolved

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `Implementation Review`, round 2
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`; CR-001, CR-002
- Relevant solution revision IDs: SR-001, SR-002, SR-003
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail`, 9.6 (CRR-001)
- Current authoritative result: `Pass`, 10
- What changed in the review result and why: both findings are fixed in `09f35c8ddf`; no new finding.
- Supported product scenario / material-premise basis changes: none. One new candidate, lost keyboard focus on a moving
  row (C-G), rejected as contrived.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open, `Medium` | Resolved | IR-002 | `extensionUnusableText(t, list, id)` says nothing while `list` is null; both callers pass the store's list. One case per page, red on the old code (IMP-18); rendered with the read held, failing and refused (IMP-20) |
| CR-002 | Open, `Medium` | Resolved | IR-002 | Listing: a case on the MCP catalog and one on the native composer, each with a user's run that has the tool. Calling: the real composition and lookup store, with a user's run that passes. Handler: refused and named. Each case fails with its guard removed (IMP-19). Plan rows corrected |

- New or remaining finding IDs: None
- Material score or classification changes: categories 1 and 11 from 8 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: see Residual Risks in the report

### CRR-003 — Test code of the first API/E2E round

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: successful API/E2E test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`; EAK-07 to
  EAK-11, KIT-LIVE cases A and B
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: source review `Pass` (CRR-002), unchanged
- Current authoritative result: `Pass`
- What changed in the review result and why: first test-code review; three test files, no finding.
- Supported product scenario / material-premise basis changes: DEC-009, a new operator on an older AutoByteus, accepted by
  the Solution Designer.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: AC-012 after the release; macOS, Windows, the packaged app and a physical desktop not tried

### CRR-004 — The base merge

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `Implementation Review`, round 3
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`, IR-004
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: source review `Pass`, 10 (CRR-002); test-code review `Pass` (CRR-003)
- Current authoritative result: `Pass`, 10
- What changed in the review result and why: nothing. The merge resolved two conflicts, an import block and the numbers of
  two design cases; the ticket's own change is the same before and after it.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: None
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: API/E2E's results predate the merge

### CRR-005 — The live test, corrected

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: successful API/E2E test-code review, round 2
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`, Round 2;
  LIVE-01, 02, 04, 05
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: test-code review `Pass` (CRR-003); source review `Pass` (CRR-004), unchanged
- Current authoritative result: `Pass`
- What changed in the review result and why: `0b56c6d869` makes the live test run both runtimes in one invocation, ask for
  what it asserts, and keep the account's connectors away. Round 1 missed the first of these.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: None
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: as CRR-003; the upgrade and desktop journeys ran before the merge
