# Code Review Revision Record: autobyteus-986

The latest `code-review-report.md` or `api-e2e-test-review-report.md` is authoritative for its result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation review, round 1, IR-001 | N/A | `Pass` | CR-001, CR-002 (both `Low`) |
| CRR-002 | `code-review-report.md` | Failure-origin review, round 2, API-REV-001 | `Pass` | `Fail` | CR-003 (`High`); CR-001, CR-002 open |
| CRR-003 | `code-review-report.md` | Implementation review, round 3, IR-002 | `Fail` | `Pass` | CR-001 to CR-003 resolved; CR-004 (`Low`) |
| CRR-004 | `api-e2e-test-review-report.md` | Test-code review, round 1, API-REV-002 | `Pass` (source) | `Fail` | CR-005 (`High`); CR-004 open |
| CRR-005 | `code-review-report.md` | Implementation review, round 4, IR-003 | `Fail` | `Pass` | CR-004, CR-005 resolved |

## Revision Entries

### CRR-001 — Initial source review: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `Implementation Review`, round 1
- Review scope: `Full Review`, `5de16f128b..0f588502d2`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`
- Relevant solution revision IDs: `SR-004`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `N/A`
- Current authoritative result: `Pass`, 9.9 / 10
- What changed in the review result and why: first result. The code follows the approved behavior and the design; two outdated texts are left.
- Supported product scenario / material-premise basis changes: none; MP-001 confirmed.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (`Low`, two document lines), CR-002 (`Low`, a comment and a test name)
- Material score or classification changes: category 10 at 9.2, all others 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the phone apps, a real computer, a page of the earlier SDK, the desktop Studio app, a connection from outside the home and the live case CFA-10 have not been run.

### CRR-002 — Failure origin of API-08 and API-12: Local Fix

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `API/E2E Failure-Origin Review`, round 2
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`, API-08 and API-12
- Relevant solution revision IDs: `SR-004`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass`, 9.9 / 10
- Current authoritative result: `Fail`, 9.7 / 10
- What changed in the review result and why: API-08 is a real defect. noVNC takes the focus on each touch of the picture, which closes the phone's keyboard; on Android the tap then misses. Round 1 should have caught it: I did not trace a touch while the keyboard is open. API-12 is not a defect of this ticket: the SDK's line holds no page pass, and Android's web view has added the address to every line of an application's page since autobyteus-781.
- Supported product scenario / material-premise basis changes: UC-005 is contradicted in the code until CR-003 is fixed.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open, `Low` | Open | - | Not changed yet |
| CR-002 | Open, `Low` | Open | - | Not changed yet |

- New or remaining finding IDs: CR-003 (`High`); CR-001, CR-002
- Material score or classification changes: category 1 from 10 to 7; `Local Fix`
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the fix must be run on the Android app and the iPhone; O-3 is held for evidence.

### CRR-003 — Review of the fix: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `Implementation Review`, round 3
- Review scope: `Targeted Delta Review`, `299c3266da`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; CR-003, CR-001, CR-002
- Relevant solution revision IDs: `SR-004`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail`, 9.7 / 10
- Current authoritative result: `Pass`, 9.95 / 10
- What changed in the review result and why: a touch on the picture no longer closes the phone's keyboard, and taps land. The added rule for a keyboard put away is needed, but also closes one that starts to float (`Low`).
- Supported product scenario / material-premise basis changes: UC-005 is confirmed again.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Open, `High` | Resolved | IR-002 | `useVncSession.ts` (`setScreenTakesFocus`), `MobileDesktopViewer.vue`; IMP-13 red, IMP-14 to IMP-16 pass |
| CR-001 | Open, `Low` | Resolved | IR-002 | Both document lines |
| CR-002 | Open, `Low` | Resolved | IR-002 | `usePictureZoom.ts` comment, two test names |

- New or remaining finding IDs: CR-004 (`Low`)
- Material score or classification changes: category 1 from 7 to 9.5, category 10 from 9.2 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the fix has not run on an iPhone or with a real computer; Gboard's small voice bar was not measured; O-3 is held for evidence.

### CRR-004 — Test code passes; the lost tap on the iPhone is a source defect: Local Fix

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: `Successful API/E2E Test-Code Review`, round 1
- Review scope: `N/A` (test-code review)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`, API-15
- Relevant solution revision IDs: `SR-004`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `API-REV-001`, `API-REV-002`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: source review `Pass` (CRR-003); no earlier test review
- Current authoritative result: `Fail`
- What changed in the review result and why: the changed test code has no finding. C-11, held for evidence since CRR-002, is now a finding: on the iPhone the tap layer of this ticket makes the next tap fail after a drag on the picture.
- Supported product scenario / material-premise basis changes: UC-002 fails at the first tap after such a drag, on the iPhone only.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Resolved | Resolved | API-REV-002 | API-06, 08, 09 and 14 pass in both apps |
| CR-004 | Open, `Low` | Open | - | Not changed yet |

- New or remaining finding IDs: CR-005 (`High`), CR-004 (`Low`)
- Material score or classification changes: no score in this review; `Local Fix`
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the cause inside the iPhone's web view is unknown; no real finger has tried it.

### CRR-005 — Review of the lost-tap fix: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: `Implementation Review`, round 4
- Review scope: `Targeted Delta Review`, `c31068982a`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; CR-005, CR-004
- Relevant solution revision IDs: `SR-004`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: `API-REV-002`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-004)
- Current authoritative result: `Pass`, 10 / 10
- What changed in the review result and why: on the iPhone the first tap after a scroll on the picture now works, and a keyboard that floats is no longer closed. The listener rests on measurements in the app; the reason inside WebKit is unknown, and I accept that.
- Supported product scenario / material-premise basis changes: UC-002 and UC-005 confirmed. C-15 (Gboard's small voice bar) rejected: the viewer no longer takes the focus away.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-005 | Open, `High` | Resolved | IR-003 | `computer-tap-layer.ts` and its test; IMP-18 red, IMP-19 cause, IMP-20 pass |
| CR-004 | Open, `Low` | Resolved | IR-003 | `MobileDesktopViewer.vue`, MSP-986-11; IMP-21, IMP-23 |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 from 9.5 (CRR-003) to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: no real iPhone; the changed keyboard code has not run on the iPhone; Back in full screen and after turning on Android not repeated.

### CRR-006 — Test code passes; the package is ready for delivery

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: `Successful API/E2E Test-Code Review`, round 2
- Review scope: `N/A` (test-code review)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`; API-15, 17, 19
- Relevant solution revision IDs: `SR-004`
- Relevant architecture-review revision IDs: `ARCH-REV-002`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: `API-REV-003`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: test review `Fail` (CRR-004); source review `Pass` (CRR-005)
- Current authoritative result: `Pass`
- What changed in the review result and why: CR-005 is proven fixed in the iPhone app with a real computer. The round's one test change, the Phone Setup specs moved to `remote-access` (`e7bd801a5d`), is right, and the Group Evaluation agrees with the groups' files.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-005 | Resolved in source | Resolved, proven in the app | API-REV-003 | `API-15-r3-ios-lost-tap.log`: one tap in all six rounds; `API-19-r3-ios-picture-tap-scroll.log` |
| CR-004 | Resolved in source | Resolved, proven in the app | API-REV-003 | `API-17-r3-android-floating.log` |

- New or remaining finding IDs: none
- Material score or classification changes: none; `Medium`, architectural risk `High`
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: no physical phone or real outside network; CR-005 seen fixed on iOS 26.1 only.
