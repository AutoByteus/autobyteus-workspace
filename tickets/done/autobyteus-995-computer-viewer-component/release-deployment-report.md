# Delivery / Release / Deployment Report: autobyteus-995

## Release / Publication / Deployment Scope

Merge into `origin/personal`, a new AutoByteus beta, then the application SDK on npm. No stable release. Release results are added under "Release / Publication / Deployment" as they happen.

## Project Release Guide

- Release guide: `RELEASE.md` at the repository root, as on `origin/personal` `cd65def067`
- Deviations from the guide and why: recorded with the release results
- Proposed guide fixes: recorded with the release results

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `cd65def067`
- Latest tracked remote base reference checked: `origin/personal` `cd65def067`
- Base advanced since bootstrap or previous refresh: `No`
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Not needed`
- Integration method: `Already current`
- Integration result: `Completed`
- Rerun plan for the integrated base commits: `Not needed — already current`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Commit IDs Changed At Delivery

FU-001 named two private applications and this repository is public. Before anything was pushed, that one row was reworded in the commit that added it; the commits after it were rebuilt with the same authors, dates and messages. `git diff` between the old and new heads lists `follow-ups.md` only. Earlier reports cite the old IDs:

| Cited in earlier reports | On the branch now |
| --- | --- |
| `96756a27e9` | `b2124c1f90` |
| `9f39d203fe` | `67eb33dc03` |
| `86b79c181f` | `b98b74594a` |
| `3cefa401fd` | `9ab734131e` |
| `e047fd4cc9` | `7e0790db6a` |
| `4c948653a4` | `e2df53d9dd` |

The product commits (`3736f57a6c` to `ee8048cb1a`) are unchanged. All 41 pictures in the ticket folder were also looked at: test screens only. Separately, and not changed by this ticket: 73 files of earlier tickets already on public `personal` name one of those applications.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-001, Pass, 95%), its cases and evidence files; `api-e2e-test-review-report.md` (CRR-002); `code-review-report.md` (CRR-001)

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-002, AC-003, AC-004, AC-008 | API-09 probe results (Chromium, WebKit), API-10 `API-10-13-14-desktop-journeys.txt` | `Result: Pass, 16/16 cases` in both; on a real computer: View only reaches nothing, typed text and Escape arrive in control, Give back stops it, maximized and restored | `Proven` |
| AC-002 (clipboard) | API-11 `API-11-clipboard-desktop.txt` | `clipboard-read` `denied` in the application frame | `Proven` |
| AC-005, AC-006 | API-15 `API-15-android-journeys.txt`, API-17 | the `MARK ok` lines: the phone's viewer opens in control from Take over and in view from Maximize and a tap; the page says View only after leaving | `Proven` |
| AC-007 | API-10/13/14 journeys, API-15 | "This computer was removed" without Try again; "Too many screens are open. Close one first." with Try again | `Proven` (one phone path reads "can't be shown", accepted by the design, FU-005) |
| AC-009 | the pictures against `evidence/prototype/desktop.png` | the same bar, texts, buttons and frame | `Proven` |
| AC-010 | API-07 `API-07-public-type-surface.txt` | `removed public entries or names: 0`, `differing: 0` | `Proven` |
| AC-011 | API-05, API-16 | Computer Desk has no controls or messages of its own; the guide shows the viewer first | `Proven` |

- More evidence requested: `None`
- User check needed: `No`
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Beta`, then the application SDK packages on npm
- Decided by: the user, 2026-12-28 (DEC-002 in `requirements-doc.md`)
- Release smoke waiver, the user's words at delivery, 2026-12-28: "so I don't have for codex usage now waive for codex and grok if both has no limits". Read as: Codex is waived for this release (no usage left); Grok is waived only if it has no limit. Grok's limit was checked and it has headroom, so Grok is tested.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
