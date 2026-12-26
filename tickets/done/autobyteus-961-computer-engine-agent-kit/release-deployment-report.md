# Delivery / Release / Deployment Report: autobyteus-961

## Release / Publication / Deployment Scope

Merge into `personal`, autobyteus-extensions `main` and autobyteus-agents `main`; then one beta after
`v1.5.21-beta.15`, Computer Engine 2.0.0, its catalog entry and the agent package (`release-request.md`).
No stable release. `task_size` Large, `architectural_risk` High, reviewed route.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` `5712e96675`; autobyteus-extensions `RELEASE.md`
  at `5395d69`
- Deviations from the guide and why: see "Release Results"
- Proposed guide fixes (not applied): the guide could say that `check-release-trust.mjs` and `desktop-release.sh` refuse
  an SSH alias `origin`, and need a process-only `url.<https>.insteadOf`

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`, status `Updated`
- Delivery revision record: `delivery-revision-record.md`, current `DR-002`

## Initial Delivery Integration Refresh

- Bootstrap base: `a7fef927d4`. Round 1 (DR-001) was blocked by six conflicts with `611f31392b`
- Implementation merged `personal` (IR-002); source review CRR-003 and API/E2E API-REV-002 passed on it
- Latest tracked base checked: `5712e96675`, merged by delivery as `20629e2fb5` (ticket records only, no conflict)
- Rerun plan for delivery's merge: not needed, only files under `tickets/` came in. The plan for the source merge is
  implementation's (IMP-29 to IMP-37) and stands
- Extensions `27a54b9` holds `main` `5395d69`; agents `211cbe3` holds `main` `c083f6b`
- Integration result: `Completed`

## Verification

- Evidence judged: `Sufficient`
- Relied on: the execution report's cases and criteria proof for both rounds. Round 1 files opened by delivery are
  listed in DR-001's version of this report (the execution report's text evidence and 27 screenshots). On the merged
  state: the case table (CLA-01, ENG-01, UPG-01, UPG-03, UPG-04, REU-10, REU-11) and the code reviewer's check of the
  new evidence files

| Acceptance-Criteria ID | Judgement |
| --- | --- |
| AC-001 to AC-006, AC-008 to AC-012 | `Proven` (merged cases, or round 1 cases whose code the merge did not change, as the execution report records per case) |
| AC-007 | `Proven` on Mac (UPG-04 on the merged build); Linux `Accepted Risk (DEC-010)` |
| AC-013 | `Proven`: `release-notes.md`, "What you need to do", engine update first, then the tick |

- API/E2E confidence 94% (under the 95% target): app journeys were not repeated on the merged state; the Solution
  Designer closed the round without them because the beta became urgent. They are listed in `handoff-summary.md`
- More evidence requested: none. User check needed: `No`

## Release Decision

- `Beta`, plus Computer Engine 2.0.0, catalog entry and agent package. Decided by the user, 2026-12-26
  (`release-request.md`; DEC-007, DEC-010)

## Checks Before The Push

- Secret Gate and privacy check on the three ticket branches: pass (21 server commits, 2 extensions, 1 agents; all
  identities `@localhost`)

## Release Results

Pending: filled in after the release.
