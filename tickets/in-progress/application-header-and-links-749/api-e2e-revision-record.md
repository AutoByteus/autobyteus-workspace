# API/E2E Revision Record — autobyteus-749

The latest coverage investigation and execution coverage report remain authoritative. This file records each round's baseline or delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` CRR-002, round 1 | IR-002, CRR-002, SR-009, DEC-005 | N/A | `Fail` / 90% |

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
