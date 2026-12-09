# API/E2E Revision Record — autobyteus-80

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative. This file keeps one entry per completed API/E2E validation result.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-005 Pass, round 1 | SR-011, ARCH-REV-009, IR-004, CRR-005 | N/A | Pass / 94.6% |

## Revision Entries

### API-REV-001 — Baseline: application run deletion and live app-run status on built nodes, in the studio and on the standalone host

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` CRR-005 (Pass on code `db89ac26d3`; it replaces CRR-002 and its CRR-003 withdrawal), round 1. Lead Radar at `932b5ca`.
- Triggering finding or case IDs: the reviewer's real-node items 1–7 (Lead Radar Delete per status; AC-006; team removal; the built studio's run view, team view and `agentActivityRevision` re-read; restart with an ATTACHED binding; the standalone host with Brief Studio; the SDK gates and an app built with an older SDK).
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-011, ARCH-REV-009, IR-004, CRR-005.
- Why this baseline or coverage/execution revision was recorded: first completed API/E2E result for the ticket.
- Coverage decisions or durable test paths changed:
  - Added: autobyteus-80 `autobyteus-server-ts/tests/e2e/applications/application-run-deletion.e2e.test.ts` (ARD-01…04); `autobyteus-server-ts/tests/e2e/applications/application-runs-outside-collaboration.e2e.test.ts` (AOC, from the ticket probe, its tool-result reading fixed); Lead Radar `tests/e2e/search-deletion.e2e.test.ts` (API-80-01, 02, 03, 05, 06, 07).
  - Updated: autobyteus-80 `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` (`deleteProbeBinding`); Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` (UI-80-01, UI-80-02; `enterApplication` follows the studio since autobyteus-732).
  - Not kept: API-80-04 (a real node cannot make a launch fail after Lead Radar's own checks; AC-003 rests on IMP-08 and API-80-01's second delete).
- Cases added, changed, removed, or rechecked: reused IMP-01…IMP-13 (AE-R01…R03); ran AE-01…AE-04, WS-01 (with WS-01b…e), WS-02, WS-03, API-80-01…03, 05…08, ARD-01…04, AOC, UI-80-01…03, FS-01, FS-02, LIVE-01, LIVE-01b; LIVE-02 Not Tested (FU-014).
- Commands, environment, fixture, or broader-validation delta: built nodes in temp data folders under `env -i`; Lead Radar's scripted model and Tavily stand-in; the studio web (`nuxt dev`) in headless Chromium; base build `1b9c6c9737` as the control for API-17, the team view and LIVE-02; fresh clones for FS-01/FS-02; real `codex app-server` behind a recording wrapper (LIVE-01b); host-only workarounds as root (`setpriv`, a `sqlite3` shim, hidden `/.dockerenv`).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (all sections, CRR-005 basis and added cases), `api-e2e-execution-coverage-report.md` (complete), `api-e2e-test-progress.md`, `follow-ups.md` (FU-010…FU-014), `evidence/`, `probes/` (UI-80-03, LIVE-01/01b, LIVE-02 probes; `codex-tee.sh`; `ae04-page.cjs`; `fs02-sdk-verify.sh`).
- Prior result and confidence: N/A.
- Current result and confidence: Pass, 94.6% (95% target not met: live-model evidence on Codex and Claude was tried and is blocked from outside this ticket; no category below 90%; every acceptance criterion proven).
- New or remaining failure IDs: none in scope. Found outside the ticket: FU-010 (urgent), FU-011 (Low), FU-012 (urgent), FU-013 (urgent), FU-014 (Low).
- Recommended owner: Code Reviewer (proportional test-code review of the durable test paths above).
- Remaining risks, blocked evidence, or untested scope: no real model's turn on Codex (quota until 2026-12-10 08:49) or Claude (vault key rejected); integration variables withheld from app runs proven by factory tests only; the studio renderer proven in Chromium, not the Electron shell (no shell code changed); the AC-011 SDK version row and Lead Radar's `^0.1.3` wait for the SDK publish (DEC-004).
