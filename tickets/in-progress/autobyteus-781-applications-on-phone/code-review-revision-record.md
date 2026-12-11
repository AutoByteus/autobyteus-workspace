# Code Review Revision Record

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) is authoritative for its current result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001 at `fd8707c8c4`) | N/A | Fail (Local Fix) | CR-001, CR-002, CR-003, CR-004, CR-005 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (IR-002 at `46f2736aba`) | Fail (Local Fix) | Pass | CR-001, CR-002, CR-003, CR-004, CR-005 (all resolved) |
| CRR-003 | `api-e2e-test-review-report.md` | Post-API/E2E test-code review, round 1 (API-REV-001 at `a909bf252c`) | N/A (first test review) | Pass | None |

## Revision Entries

### CRR-001 — Initial implementation review of IR-001

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001; AR-016, AR-017 implemented)
- Relevant solution revision IDs: SR-014
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail. Overall 9.4/10. Category 4 is 8, category 8 is 9.2, category 10 is 8, category 11 is 8; the others are 10.
- What changed in the review result and why: this is the baseline.
  - The access boundary, the data contracts, the spines and the dependency graph pass: no new or grown cycle at file or module level, server or web.
  - Three Medium findings fail it:
    - stale server e2e cases and a web probe stub (CR-001; 2 of 11 failed when run);
    - a composable member only its test reads (CR-002);
    - the team's own baseline scope chosen in two files (CR-003).
  - Two Low findings: a misplaced doc comment (CR-004) and a doc overstatement (CR-005).
- Supported product scenario / material-premise basis changes: none. MP-001..MP-003 are confirmed.

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (Medium), CR-002 (Medium), CR-003 (Medium), CR-004 (Low), CR-005 (Low)
- Material score or classification changes: N/A (baseline). Classification: `Local Fix`, implementation.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty:
  - Real devices, nodes and the iPad split are left to API/E2E.
  - The not-set-up hint wording and native setting controls are UI-spec gaps for the Solution Designer, not code findings.

### CRR-002 — Targeted delta review of IR-002: CRR-001 findings resolved

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. IR-002 touches only the files of CR-001..CR-005, plus the shared test harness `test-support/node-access/owner-credential-attachment.mjs` that CR-001's tests need. No server source, interface or data shape changed.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` ("CRR-001 Resolution (IR-002)"; IMP-09..IMP-14)
- Relevant solution revision IDs: SR-014
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001, 9.4/10)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: each finding was verified at `46f2736aba` (table below).
  - Two new candidates were rejected:
    - C-9: NAS-05's ordered log lines over concurrent upgrades; 6 of 6 reruns passed.
    - C-10: the harness treats a page pass as the request's credential, which mirrors real use.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Medium) | Resolved | IR-002 | Diff of the two e2e files, probe and harness. IMP-09 11/11 and IMP-10 5/5 with receipt. My NAS-05 reruns: 6/6. |
| CR-002 | Open (Medium) | Resolved | IR-002 | `useApplicationLaunchSetup.ts:234-238`; grep finds no reader; the spec asserts `gateState` |
| CR-003 | Open (Medium) | Resolved | IR-002 | `applicationSlotScope.ts:50-59`, slot editor `:20,33`; the rule appears once (grep) |
| CR-004 | Open (Low) | Resolved | IR-002 | `useMobileSubjectRestore.ts:11-14` |
| CR-005 | Open (Low) | Resolved | IR-002 | `node_access_model.md:104-107` |

- New or remaining finding IDs: none
- Material score or classification changes: categories 4, 10 and 11 went from 8 to 10, and category 8 from 9.2 to 10. The overall score went from 9.4 to 10. The result is Pass.
- Recommended recipient: `/api_e2e_engineer`; then an informational notice to `/implementation_engineer`.
- Remaining risks or uncertainty:
  - For API/E2E, on isolated nodes and simulators only:
    - real devices and WebViews;
    - AC-007 activation;
    - the phone bundle probe;
    - the iPad split;
    - running the web probe.
  - UI-spec copy and control gaps for the Solution Designer.

### CRR-003 — Proportional review of the API/E2E durable test code (API-REV-001)

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: post-API/E2E test-code review, round 1
- Review scope: `N/A` (test review). The durable test paths reviewed:
  - `autobyteus-web/tests/e2e/mobile-applications-781-cases.mjs` (added)
  - `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` (updated)
  - `autobyteus-ios/AutoByteusMobileUITests/ApplicationsRealNodeUITests.swift` (added)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (MSP-781-1..8, API-01..03, API-10..12)
- Relevant solution revision IDs: SR-014
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for test review; the source review is CRR-002, Pass
- Current authoritative result: Pass
- What changed in the review result and why: all nine proportional checks pass.
  - The cases enter through the real triggers: pairing link, taps, owner REST, real restarts and removal.
  - They assert visible behavior and node facts against the named ACs.
  - They are isolated on their own node and wait on conditions.
  - r8 ran 8/8 with 0 unknown browser errors, and the evidence holds no page pass.
  - Two observations, not findings: the Swift test's node starter is a ticket evidence script (still reachable, as TESTING.md allows), and MSP-781-7 accepts both ends of the existing removed-phone path (FU-781-06).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: none
- Material score or classification changes: N/A (test review)
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: as the execution report states: Proofline's real dossier needs a real key, so it was not exercised; no Tailscale origin was used; the Android steps are not a repository test.
