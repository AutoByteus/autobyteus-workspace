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
- Delivery revision record: `delivery-revision-record.md`, current `DR-003`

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

### Merges and tags

| Repository | Result |
| --- | --- |
| autobyteus-workspace `personal` | `5712e96675..952f099851` (ticket merge), then release commit `0398aec419`; tag `v1.5.21-beta.16` |
| autobyteus-extensions `main` | `5395d69..d4108b0` (ticket merge), tag `computer-engine-v2.0.0` on `d4108b0`, then catalog commit `93bfd4d` |
| autobyteus-agents `main` | `c083f6b..e5a82b5` (merge of pull request 244: the tick, and autobyteus-965 FU-001) |

### Checks before the tag, on merged state `952f099851`

- Licensing, artifact hygiene, secret gate (`v1.5.21-beta.15..HEAD`, 105 commits), release trust, extensions catalog
  (built-in key equals the repository key, assets present) and applications listing (verified, 2 entries): pass
- Release smoke: Codex 3/3, Grok 3/3 and a Grok 1.x and 2.x tool call, Antigravity 2/2, AutoByteus 2/2: pass. Claude 3/3:
  failed on the account's weekly limit, so the script exited 1. **Waived by the user** (2026-12-26, asked to wait for the
  reset or skip: "Yeah skip."). A real `claude` with a scripted model passed earlier (CLA-01); no live Claude model turn
  ran on this change. The notes list this as a known gap
- Signed-in Grok 2.x release turn, run on its own: pass. Grok usage stayed within the guide's limit

### Release `v1.5.21-beta.16`

| Workflow (run) | Result |
| --- | --- |
| Android (51998900047) | success |
| Server Docker (51998900096) | success |
| Desktop (51998900156) | success |
| iOS (51998900049) | success on attempt 2 (tests passed; uploaded to App Store Connect) |

- Release: pre-release, 30 assets, all uploaded; updater files published after the server files. Latest stable stays
  `v1.5.20`
- Notes: "What you need to do" from autobyteus-959, 965, 97 and 961, then the change list. Claude and Linux gaps listed
- Release failures: iOS attempt 1, platform (known flaky simulator case, autobyteus-784 F-4): `DemoUITests`
  `testTryDemoThenLeaveDemoThenColdLaunch`, "Failed to terminate org.autobyteus.mobile", 1 of 10 UI tests; unit tests
  passed. Action: reran the failed job

### Computer Engine 2.0.0 and catalog

- Extension release run 52003417990: success. `computer-engine-2.0.0.tar.gz` and its `.sha256`; public download digest
  matches, contents equal the tag
- Catalog run 52003560946: success. Public catalog equals `main`; its signature verifies with the repository key and the
  app's built-in key; only the Computer Engine entry changed (2.0.0, contract 10)
- Install on an isolated node (throwaway data folder, the public catalog): pass. Not installed, then installed `2.0.0`, enabled and ready, with the five
  computer tools and the `autobyteus-computers` skill. The node was built from the released source; folder deleted after

### Agent package

- Pull request 244 merged; the private-information check passed

### Deviations

- Claude rows of the release smoke waived by the user (above)
- The release notes were edited before all four workflows had succeeded (guide, "Beta notes with a user action", step 3):
  the desktop update was already offered to installs, and users needed the actions with it
- Proposed guide fix (not applied): step 3 could say "once the updater files are published" instead of "after all four
  workflows have succeeded"

### Tickets whose notes were used

autobyteus-959, 965, 97 and 961.

### User checkouts

- autobyteus-agents: fast-forwarded to `e5a82b5`; autobyteus-extensions: fast-forwarded to `93bfd4d`
- autobyteus-workspace-superrepo: fast-forwarded to `952f099851` after the merge; brought up to date again after this
  record is pushed (final commit in the terminal message). Its uncommitted files are left as they are
