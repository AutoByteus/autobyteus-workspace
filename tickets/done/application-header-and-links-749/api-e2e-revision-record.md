# API/E2E Revision Record — autobyteus-749

The latest coverage investigation and execution coverage report remain authoritative. This file records each round's baseline or delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` CRR-002, round 1 | IR-002, CRR-002, SR-009, DEC-005 | N/A | `Fail` / 90% |
| API-REV-002 | `/code_reviewer`, CRR-004 (CR-003) and CRR-006 (CR-004), round 2 | IR-003, CRR-004, SR-010, IR-004, CRR-006, ARCH-REV-006 | `Fail` / 90% | `Pass` / 95% |

## Revision Entries

### API-REV-001 — Round 1 baseline: the browser, desktop and server journeys; HL-09 fails

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-002 Pass), round 1.
- Triggering finding or case IDs: first validation of `cc8e571e53` (product code `e6c941f45a`).
- Related revision IDs: IR-002, CRR-002, SR-009; DEC-005 (API-41 not run).
- Why this baseline was recorded: first completed API/E2E result.
- Coverage decisions or durable test paths changed:
  - Added: `application-header-and-links-probe.mjs`, `application-links-desktop-probe.mjs`, `application-owner-actions-and-link-trust.e2e.test.ts`.
  - Updated: the four probes that drove the removed bar (full-mode, configuration, setup-without-default-runtime, workspace-responsive).
  - Probe defects fixed during the round (test validity, not product): HL-10/FM-10 menu head; HL-13's sandbox report; API-22's AC-031 sticky geometry; API-40's in-frame input path and its log check; the `setApplicationsEnabled` mutation's selection.
  - The devkit baseline fix FU-749-05, commit `d9e09e49d8`.
- Cases added, changed, removed, or rechecked:
  - Run: R-01…R-05, G-01, G-02, F-01, F-02, FU-749-05, API-10…12, API-20…24, API-30, API-40, W-01, W-02.
  - API-41 not run (DEC-005).
  - W-03…W-06 left for the next round.
- Commands, environment, fixture, or broader-validation delta: `envrun.sh` (clean environment; node's bin added for corepack); a temporary harness for API-23; Playwright's Chromium for every browser run; the packaged app from F-01.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (inventory, Desktop plan "Input", Not Tested, "Round 1 Changes To The Plan"); `api-e2e-execution-coverage-report.md` (all); `api-e2e-test-progress.md`; `follow-ups.md` (FU-749-05 moved in and fixed, FU-749-06 added).
- Prior result and confidence: N/A
- Current result and confidence: `Fail` / 90%
- New or remaining failure IDs: HL-09 (after the Links switch saves, focus goes to BODY; Esc no longer closes the Configure panel).
- Recommended owner: implementation engineer (`Local Fix`), after the code reviewer's failure-origin review.
- Remaining risks, blocked evidence, or untested scope:
  - AC-001's desktop Full screen part (DEC-005, FU-749-04);
  - W-03…W-06 (round 2);
  - FU-749-06 (a load-sensitive Electron test outside 749).

### API-REV-002 — Round 2: HL-09 fixed, AFB-003 found and fixed, the whole suites, LT-03

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-004 for CR-003; CRR-006 for CR-004), round 2.
- Triggering finding or case IDs: HL-09 (round 1); W-03 AFB-003 (found in this round on `52d713ada3`).
- Related revision IDs: IR-003, CRR-004, SR-010, IR-004, CRR-006, ARCH-REV-006.
- Why this revision was recorded: the validation result changed from `Fail` to `Pass`.
- Coverage decisions or durable test paths changed: LT-03 added to `application-owner-actions-and-link-trust.e2e.test.ts` for SR-010's widened REQ-007 (a reload that drops an application forgets its trust only). A mutation check showed LT-03 catches the missing forget. No other test change.
- Cases added, changed, removed, or rechecked:
  - Rerun because a fix touches what they exercise:
    - API-10…12 (whole probe on `5a4fb357b7`) and W-01a for CR-003;
    - API-30, W-03 and W-04 on `48f3c1124e` for CR-004;
    - G-02's server typecheck for LT-03.
  - First and only run for this ticket, as TESTING.md places them: W-05 (whole server E2E) and W-06 (phone probe). Round 1 had deferred them; they are not reruns. W-06 was stopped on the founder's decision, because the phone shell does not reach 749's code. Its 9 desktop-window failures are the test environment's: Chrome for Testing drops the credential header on WebSocket upgrades (FU-749-07).
  - Carried over with reasons (investigation, "Round 2 Changes To The Plan"): R-02…R-05, G-01, F-01, F-02, FU-749-05, API-20…24, API-40, W-01, W-02. R-01 is superseded by W-03.
- Commands, environment, fixture, or broader-validation delta: ENV-4 (fresh clone `/private/tmp/api749r2`, scratch HOME); the phone bundle from `build:mobile-web`.

#### Prior Failure Resolution

| Prior Failure ID | Upstream Classification | Upstream Fix | Current Result |
| --- | --- | --- | --- |
| HL-09 | `Local Fix` (CR-003) | `857cece85c`: the switch uses `aria-disabled` and ignores presses while saving | `Pass`: focus stays on the switch, Esc closes Configure |
| W-03 AFB-003 | `Design Impact` (CR-004) | SR-010, `56effce537`: the catalog transition forgets link trust | `Pass`: the whole unit suite, 10052 tests |

- Canonical artifacts and sections updated:
  - `api-e2e-coverage-investigation.md` ("Round 2 Changes To The Plan");
  - `api-e2e-execution-coverage-report.md` (all);
  - `api-e2e-test-progress.md`;
  - `follow-ups.md` (FU-749-07, FU-749-08).
- Prior result and confidence: `Fail` / 90%
- Current result and confidence: `Pass` / 95%
- New or remaining failure IDs: none.
- Recommended owner: N/A (on to proportional test-code review).
- Remaining risks, blocked evidence, or untested scope:
  - AC-001's desktop Full screen part (DEC-005, FU-749-04);
  - FU-749-06 (outside 749);
  - the watcher's INCONCLUSIVE under load (FU-500-06);
  - FU-749-07 (the phone probe's desktop credential on WebSockets) and FU-749-08 (TESTING.md's phone-probe rule).
