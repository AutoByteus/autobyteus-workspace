# Handoff Summary: autobyteus-839

## What Was Delivered

Lead Radar, Proofline and the website now test the way the main product does:

- **A test catalog** (`TEST-CATALOG.md`) in each repository: every test belongs to one feature group.
- **Tests sit in their group's folder** (`<layer>/<group>/`). No test was removed and no assertion changed.
- **A check** inside the normal test command (`npm test`, `yarn test`) fails on a test outside a group's folder or a wrong catalog line.
- **`TESTING.md`** has the same steps and words as the main product: fast layers run whole on every change; slow layers run for the picked groups, and whole once per release candidate.

All three are merged to `main`. No tag, release or deployment.

| Repository | `main` before | `main` now |
| --- | --- | --- |
| Lead Radar (public) | `93fdd25` | `20900be` |
| Proofline (public) | `bed662f` | `63a1d69` |
| Website (private) | `6346051` | `da7fdbd` |

## How To Use It

- Nothing new to run: the normal test command includes the catalog check.
- Which slow suites to run for a change: `TESTING.md` "What Runs" in that repository.

## Branches Opened Before This Change

A branch of one of these repositories that adds a test in an old place will fail the normal test command after it merges `main`: move the test into its group's folder. In Proofline, `npm test` now selects `test/!(live)/**/*.test.js`.

## Verified

- AC-001 to AC-006 are proven by the API/E2E evidence (final confidence 95%); AC-007 by the merges above. Table in `release-deployment-report.md`.
- GitHub CI passed on each pushed branch: Lead Radar 269 passed, 42 skipped (the gated suites); Proofline on Linux x64 138 of 138, none skipped.

## Not Tested

- Proofline's live suite: it needs a real Token Factory key.
- The engine check of Proofline's `ci.yml` ran on GitHub; it was not repeated locally.
- The website's whole browser layer on the merged tree: the ticket changes no product code. `RELEASE.md` runs it before the next tag.

## Open Follow-ups

`follow-ups.md`, none urgent: FU-001 (Lead Radar's two guides disagree on when the real-node suite runs before a release), FU-003 (one website test fails the strict type check, already on `main`), FU-004 (git commits publish this Mac's host name). FU-002 was absorbed by the ticket.

## Rollback

Revert the ticket's commits on a repository's `main` (the website: its merge commit `da7fdbd`). Only tests, test settings and documents move; no release or data is affected.
