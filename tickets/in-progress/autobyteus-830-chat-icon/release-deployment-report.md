# Delivery / Release / Deployment Report — autobyteus-830

DR-001 · `task_size` Small · `architectural_risk` Low · direct route (code review `N/A — not applicable`).

## Release / Publication / Deployment Scope

REQ-006 / DEC-005 (the founder, 2026-12-14: "This ticket should release thanks"), in the design's Release Plan order:
AutoByteus beta, application SDK 0.4.2, Lead Radar 1.2.1, listing entry `autobyteus/lead-radar` 1.2.1 (SR-003: minimum
stays `1.5.16-beta.9`; AC-007 first). No stable AutoByteus release. No change to any user's node.

## Project Release Guide

- AutoByteus `RELEASE.md` and Lead Radar `RELEASE.md`, at the integrated state of this ticket.
- Deviations from the guide and why: see "Release / Publication / Deployment".

## Initial Delivery Integration Refresh

- Bootstrap base reference: AutoByteus `origin/personal` @ `cc354be40b`; Lead Radar `origin/main` @ `245a813`.
- Latest tracked remote base checked: `origin/personal` @ `a6116f224e`; `origin/main` @ `245a813`.
- Base advanced: AutoByteus `Yes` (40 commits: autobyteus-823 test catalog, autobyteus-98 records); Lead Radar `No`.
- Checkpoint commit: `Not needed` (clean, committed). Method: `Merge`, `--no-ff`, `b5e54a5f91`, no conflicts.
- Rerun plan (TESTING.md, rerun by impact), own = 7 non-ticket files (SDK chat panel, its tests, devkit test, the
  guide), incoming = test moves, catalog, `package.json` scripts; no file on both sides, no SDK package, lockfile or
  `.github` change:
  - cheap whole-tree checks: `node scripts/test-catalog/check.mjs` (new with 823) → `3573 test files in 65 groups … OK`.
    Licensing, hygiene and the Secret Gate run at finalization; the SDK `verify` run on the pushed branch builds and
    tests the four packages on the merged tip.
  - hand-resolved files: none.
  - the ticket's tests whose code or fixtures the base changed: none.
  - incoming tests exercising the ticket's code: none new. One moved architecture test
    (`application-agent-addressing-boundaries`) scans the frontend SDK source; its forbidden patterns do not occur in
    the three changed files (searched by hand; the test was not run).
- Delivery edits started only after the integrated state was current: `Yes`.

## Verification

- Evidence judged: `Sufficient` for AC-001..AC-005 (API-REV-001, 95.7%, lowest category 95%).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-04 (`API-04-06-ui-final-9-of-9.log`, `API-04-UI-830-01-launcher-idle.png`), API-05 (`-02-results.png`, `-03-sheet-half.png`) | 9/9 and 1/1; round blue icon button bottom right; title bar shows "Lead Radar" only, desktop and phone; chat opens | `Proven` |
| AC-002 | `API-06-facts.log`, `API-07-facts.log`, `IMP-02-sdk-build-test.log` | Name and title in all three states, `words ""`; SDK `ok 4`, `ok 5`, 48/48 | `Proven` |
| AC-003 | `API-04-UI-830-02-launcher-working.png`, `-03-launcher-new-reply.png`, `API-07-android-working.png` | White button with spinner; icon back with the dot after the turn | `Proven` |
| AC-004 | `-03-sheet-half.png`, `API-05-phone.log`, `API-06-ios-overflow.png`, `API-07-facts.log` | "Ask about these leads" on one line (160 ≤ 280); a 516 px hint stays one line with "…" on iOS; Android `scrollHeight` = `clientHeight` = 45 | `Proven` |
| AC-005 | `API-04`, `API-05`, `API-03-fresh-start.log`, `IMP-02`, `IMP-09` | ui 9/9, phone 1/1, Lead Radar 255 passed / 42 gated; SDK 15, 48, 14, 116 | `Proven` |
| AC-006, AC-007 | Release stage, proven by delivery | See "Release / Publication / Deployment" | pending |

- More evidence requested: `None`. User check needed: `No`.

## Release Decision

`Beta` AutoByteus release, SDK, application and listing releases — decided by the founder (DEC-005).

## Docs Sync Result

`docs-sync-report.md`: `Updated` (by implementation; version lines at the release steps).

## Release / Publication / Deployment

Pending.
