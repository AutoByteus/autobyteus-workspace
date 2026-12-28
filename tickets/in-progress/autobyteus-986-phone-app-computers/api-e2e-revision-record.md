# API/E2E Revision Record: autobyteus-986

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md`, round 1 | SR-004, ARCH-REV-002, CRR-001 | N/A | Fail / 78% |
| API-REV-002 | `code_reviewer`, `code-review-report.md`, round 3 (fix for API-08) | CRR-002, IR-002, CRR-003 | Fail / 78% | Pass / 95% |
| API-REV-003 | `code_reviewer`, `code-review-report.md`, round 4 (fix for CR-005, CR-004) | CRR-004, IR-003 | Pass / 95% | Pass / 95% |

## Revision Entries

### API-REV-001: first validation of autobyteus-986

- Triggering role, report path, and round: `code_reviewer`; `code-review-report.md` (pass, CRR-001); round 1
- Triggering finding or case IDs: none
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-004,
  ARCH-REV-002, CRR-001, code `0f588502d2` (HEAD `ba01e95da3`)
- Why this baseline or coverage/execution revision was recorded: first completed validation result
- Coverage decisions or durable test paths changed:
  `autobyteus-web/tests/e2e/phone/mobile-applications-986-cases.mjs` (MSP-986-9, -10 added, -7 strengthened);
  `autobyteus-web/tests/e2e/phone/fixtures/application-sdk-0.7.1/` (added)
- Cases added, changed, removed, or rechecked: API-01..API-13 (baseline)
- Commands, environment, fixture, or broader-validation delta: baseline, as in the execution report

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log, `evidence/`
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 78%
- New or remaining failure IDs: API-08 (AC-002, Android: tap with the keyboard open), API-12 (AC-010, Android log)
- Recommended owner: API-08 `Local Fix`, implementation engineer; API-12 `Unclear`
- Remaining risks, blocked evidence, or untested scope: physical phones and a real outside network (user checks);
  Marketing and Job Search pages on a phone (API-13, private repositories); Android soft keyboard in the Computers view

### API-REV-002: the fix for API-08 validated

- Triggering role, report path, and round: `code_reviewer`; `code-review-report.md` (pass, CRR-003, round 3); API/E2E round 2
- Triggering finding or case IDs: API-08 (`Local Fix`, CR-003); CR-004 named as open and not holding
- Related revision IDs: CRR-002, IR-002, CRR-003; code `299c3266da` (HEAD `dff559d2b0`)
- Why recorded: completed rerun after the fix
- Coverage decisions or durable test paths changed: none by me. MSP-986-11 (implementer's) `Still Valid`
- Cases added, changed, removed, or rechecked: rerun API-02, 06, 08, 09, 12; added API-14, 15, 16; reused API-01, 03, 04,
  05, 07, 10, 11; API-13 still `Not Tested`
- Commands, environment, fixture, or broader-validation delta: Android now has Back, full screen, turning and two
  fingers (through the WebView's debugging port) with the keyboard open; the journey node also offers a node desktop
  (`AUTOBYTEUS_STARTER_SOCKET`) for the Computers view; iPhone keyboard, Computers view, pinch and lost-tap tests added to the temporary XCUITest; run-time copies of the sample page for the lost-tap check

#### Prior Failure Resolution

| Prior Case / Finding | Round 1 Result | Round 2 Result | How It Was Rechecked |
| --- | --- | --- | --- |
| API-08 / AC-002 (Android: tap with the keyboard open missed) | Fail | Pass | the same journey on a real computer; the keyboard stays open and every tap arrives once |
| API-12 / AC-010 (Android log holds the page pass) | Fail | Pass (in scope) | the lines are still written; CRR-002 rules them outside this ticket (FU-006), AC-010 met. Typed text: none in any log |
| CR-001, CR-002 (named in round 1's notes) | open, Low | resolved | by the code review (CRR-003) |

- Canonical artifacts and sections updated: coverage investigation (round 2), execution coverage report, test progress
  log, `evidence/`
- Prior result and confidence: `Fail`, 78%
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: `None`
- Remaining risks, blocked evidence, or untested scope: physical phones and a real outside network (user checks);
  Marketing and Job Search pages on a phone (API-13); Gboard's voice bar (API-16); on iPhone the first tap after a drag from the picture is lost (API-15, Low)

### API-REV-003: the fixes for CR-005 and CR-004 validated

- Triggering role, report path, and round: `code_reviewer`; `code-review-report.md` (pass, round 4); API/E2E round 3
- Triggering finding or case IDs: CR-005 (`High`), CR-004 (`Low`), both found by the test review CRR-004 and fixed in IR-003
- Related revision IDs: CRR-004, IR-003; fix `c31068982a` (HEAD `11eca44540`); then `origin/personal` merged as `e373138023`
- Why recorded: completed rerun after the fix and a merge of the base
- Coverage decisions or durable test paths changed: `phoneAccessStore.spec.ts` moved to `stores/__tests__/remote-access/`,
  `TEST-CATALOG.md` regrouped (`e7bd801a5d`)
- Cases added, changed, removed, or rechecked: rerun API-02, 06, 07, 08, 10, 12, 14, 15; added API-17 (floating
  keyboard), API-18 (fresh-start build, missed before), API-19 (tap and drag on the picture); reused API-01, 03, 04, 05,
  09, 11; API-13 and 16 still `Not Tested`
- Commands, environment, fixture, or broader-validation delta: the desktop app is built from a fresh clone; new iOS
  simulator and Android emulator; the node was started again after an account switch

#### Prior Failure Resolution

| Prior Case / Finding | Before | Round 3 Result | How It Was Rechecked |
| --- | --- | --- | --- |
| CR-005 / API-15 (iPhone: the first tap after a drag on the picture was lost) | Lost 4 of 4 | Pass | iPhone app: six drag variants, the first tap works |
| CR-004 (a floating keyboard closed once) | Open | Resolved | Android app with Gboard floating: typing goes on. A tap on the picture still closes it (O-6) |

- Canonical artifacts and sections updated: coverage investigation (round 3), execution coverage report, test progress
  log, `evidence/`
- Prior result and confidence: `Pass`, 95% (then CRR-004 returned the change)
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: `None`
- Remaining risks, blocked evidence, or untested scope: physical phones and a real outside network (user checks);
  Marketing and Job Search pages on a phone (API-13); Gboard's voice bar (API-16); CR-005 seen fixed on iOS 26.1 only
