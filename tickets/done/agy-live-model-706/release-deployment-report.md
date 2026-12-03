# Delivery / Release / Deployment Report — agy-live-model-706 (autobyteus-706)

Status: **Verified from evidence; held by the beta.8 release freeze and then resumed; finalization in progress** (this version is committed with the merge; the record commit that follows replaces the pending lines with the finalization facts). No release was requested for this ticket.

## Release / Publication / Deployment Scope

- Ticket delivery, direct route (`Medium` / `Low`), test code and one document sentence. It carries autobyteus-716 and autobyteus-717, which the PM closes when 706 merges. **No release was requested** and RELEASE.md's default is no release; this report covers verification, finalization on `origin/personal`, the user's checkout, the record copy and cleanup. The change ships with the next release the founder asks for.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as on `origin/personal` @ `ca6f2adb64` (the integrated worktree). Its Finalization Target, Secret Gate and hygiene rules applied.
- Deviations from the guide and why: `None`
- Proposed guide fixes, and whether the user agreed: `None` for RELEASE.md. A proposed rule for `TESTING.md` (live AGY tests take their model from the shared helper) is FU-010; it belongs to API/E2E as the document's owner.

## Handoff Summary

- Handoff summary artifact: `tickets/done/agy-live-model-706/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`
- Notes: written against the branch head, which equals the latest tracked base plus the ticket.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `ca6f2adb64`
- Latest tracked remote base reference checked: `origin/personal` @ `ca6f2adb64` at the start of delivery (2026-12-03 ~06:05Z) and when the freeze arrived; `251999bb7f` on resume (~07:52Z)
- Base advanced since bootstrap or previous refresh: `Yes`, during the freeze: two commits, the beta.8 release (`0aa999bdc2`, the version field of `autobyteus-web/package.json`) and its record (`251999bb7f`, ticket documents)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (no uncommitted tracked change; the only untracked paths were `*/dist/` build output, never committed)
- Integration method: `Merge` (`6928e52580`, on resume)
- Integration result: `Completed` (0 conflicts; no file changed by both sides)
- Rerun plan for the integrated base commits (the merged commit `6928e52580`; validated before it `3d547f2253`, code `5d93e52c86`):
  1. **Cheap whole-tree checks, reran:** `pnpm -C autobyteus-server-ts typecheck` PASS (0 production errors; 965 in 296 files, baseline 965 in 296); `pnpm -C autobyteus-web typecheck` PASS (0; 85 in 35, baseline 85 in 35). `evidence/delivery/dr001-typecheck-server.log`, `-web.log`.
  2. **Files resolved by hand:** none.
  3. **The ticket's own tests the base change reaches:** none (a version field and ticket documents).
  4. **Incoming tests that exercise the ticket's files:** none.
  - **What stands:** every implementation and API/E2E result.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` (`251999bb7f`); the last fetch before the push is pending, recorded in the record commit that follows
- Blocker (if applicable): `None`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's Acceptance-Criteria Proof and Cases (API-REV-002, 94.3%, no category below 90%), the logs and receipts named below (opened, not taken from the summary), the implementation handoff's Checks Run for the reused rows and the code and `git` for the reuse and regrep judgements.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement (`Proven`/`Not Proven`/`User Check`/`Accepted Risk (DEC-*)`) |
| --- | --- | --- | --- |
| AC-001 (one constant, one override name) | `agy-live-model.ts`; `git grep` for other AGY model env reads | one constant `AGY_LIVE_MODEL = process.env.AGY_E2E_MODEL?.trim() \|\| "gemini-4-hydrogen-medium"`; no other model env read in the server tests (the three web probes that do are FU-003, out of scope) | Proven |
| AC-002 (no live path still names the retired model) | `git grep -l gemini-3.8-flash -- autobyteus-server-ts/tests` (109 files), classified by delivery; the implementation's `IMP-ac002-grep` | 79 reference the scripted fixture CLI (which offers its own model list), 19 mention the Gemini API or Vertex (FU-001's class), 1 is the helper's unit test, and the other 10, read one by one: two helpers imported only by scripted-CLI suites, a migration-cost test that launches `codex_app_server`, a package builder whose consumers start no run, five unit tests and the recorded stdout and README with the id as a string. No live path | Proven |
| AC-003 (an unoffered model fails before any run, with the reason) | `API-03-red-retired.log`, `IMP-unit-live-red.log` | "The live AGY model 'gemini-3.8-flash-high' is not offered by the installed agy (offered: gemini-4-carbon-high, …)"; `Test Files 1 failed`; no run created; the four `AGY_LIVE=1` tests preflight in `beforeAll` | Proven |
| AC-004 (a run or copy on another runtime fails with the fallback reason) | `API-01-unit.log`; `API-06c` | the helper's comparison `Tests 7 passed (7)`; the delegated copy passes `expectAgyLaunch` (`copyRuntimeKind antigravity_cli`, `agyModel gemini-4-hydrogen-medium`) | Proven |
| AC-005 (a sample green, model and runtime recorded) | `API-06a`, `API-06b`, `API-06c` (receipts) and the implementation's greens | LIVE-CF-001..003 `Tests 3 passed`; SCN-001, SCN-002 (342.6 s) and Stop `Tests 3 passed`; 701's gate `launchToTaskEndMs` 184 635, `taskEndToOfflineMs` 60 181, pid `10003` throughout, `ALIVE`, model `gemini-4-hydrogen-medium`. Each green twice (implementation, then API/E2E on the final code) | Proven |
| AC-006 (the product question answered per path, with evidence) | the implementation handoff's "Answer: What A Person Sees…"; `API-02-uv-scripted.log`; `IMP-dlc-copy-notes` | three paths answered (new run refused with `AGY_MODEL_UNAVAILABLE`; a stopped run turns `error` naming the model; a delegated copy falls back with `launch_notes`); the scripted user-view suite `Tests 2 passed`; no product change needed | Proven |
| AC-007 (isolation and load rules kept) | the evidence headers; `API-summary.log` | every run under `env -i` with the vault variable; start loads 11.20, 12.14, 13.69, 16.07, 33.25, 37.71, 13.37, 35.81 (all ≤ 40); three starts refused at 41.29 and 43.43 and rerun later | Proven |
| AC-008 (server typecheck at baseline) | `IMP-typecheck-ir002.log` at `5d93e52c86` | `965 in 296 files (baseline 965 in 296 files)`, `[typecheck] PASS`; `5d93e52c86` is the last code commit | Proven |
| AC-009 (`agy-context-files-live` green; its base red recorded) | `API-06a`; `IMP-base-context-files*` | green `Tests 3 passed`; the base file on the same model fails with `expected undefined to be defined` and CF-003 `expected false to be true` | Proven |
| AC-010 (`agy-background-task-live` green; its red recorded) | `API-06b`; `IMP-sample-background-task-red*` | green `Tests 3 passed`; the red before the fix: SCN-001 `expected '' to contain 'NEXT_TURN_OK'` (the next turn arrived as a `SEGMENT_CONTENT_BATCH`) | Proven |
| AC-011 (`agy-restore-live` green; its red recorded; a commit naming 716) | `API-04r2-restore-live.log`, `IMP-unit-live-green-restore.log`, `git log` | the red before 716: "Agent Tools MCP run session … is already active"; the commits `541993d75e` and `f3300473c8` name autobyteus-716; after them the first failing assertion is `agy-restore-live.test.ts:99`, the step marked for autobyteus-718, so every earlier step passes. The last step stays red | 716: Proven. The last step: **Accepted Risk (DEC-009)** (a product defect, autobyteus-718) |
| AC-012 (`agy-image-input-live` green; its red recorded; a commit naming 717; drift rows listed) | `IMP-717-image-input-green.log`, `IMP-unit-live-image-input-red*`, `git log`, `follow-ups.md` | green `Tests 1 passed` at `8f14c009f1`; the red before: `expected '[]' to contain …` with four `read_file` steps; the commits `c2e01a1a5b`, `a683b7be84` and `5d93e52c86` name autobyteus-717 (`agy-mcp-team-live` green `Tests 2 passed`); FU-008 and FU-009 listed | Proven (the greens reused on the final code of each file) |

- More evidence requested (from whom, what, result): `None`
- User check needed: `No` — every critical criterion is directly proven by live runs against the real `agy`, or owned by 718 by decision; nothing needs the user's own accounts or nodes beyond the host login the live suites use by design.
- User check reference, when needed: `N/A`
- Re-verification after later re-integration: done on resume (`6928e52580`): both typechecks at baseline; no ticket file reached; the live results and the verdicts above are unchanged
- Judgement on the 94.3% (target 95%): accepted. The gap is API/E2E's own scoring of `agy-restore-live`'s expected red and of the implementation greens it reused; delivery verified that the reuse holds (the last commit to touch each reused file is the one its green ran on).
- Accepted unverified risks (`DEC-*`): **`DEC-009`**: `agy-restore-live`'s last step (restoring a run whose AGY conversation is gone must renew, as autobyteus-599 designed) is red with agy 1.5.22 because of a product defect, autobyteus-718. The decision covers exactly that: 706 stays test-only; the test is not changed to accept `AGY_STREAM_BEFORE_INIT`; the step is 718's reproduction and turns green with its fix.

## Release Decision

- Decision: `No release`
- Decided by: no release was requested; RELEASE.md's default is no release. API/E2E's report adds "release only on the founder's word".

## Docs Sync Result

- Docs sync artifact: `tickets/done/agy-live-model-706/docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/antigravity_cli_runtime.md` (one sentence on the shared live model of the opt-in live check)
- No-impact rationale (if applicable): `N/A`. One gap found: FU-010 (`TESTING.md` has no rule for the live AGY model; its owner, API/E2E, writes it).

## Ticket State Transition

- Ticket moved to `tickets/done/agy-live-model-706`: `Yes`
- Archived ticket path: `tickets/done/agy-live-model-706`

## Version / Tag / Release Commit

- Not applicable: no release, no version bump, no tag.

## Repository Finalization

- Hold: from the freeze message until the Solution Designer relayed its end on the Project Task Manager's word (beta.8 published and verified, `origin/personal` at `251999bb7f`). Before the freeze arrived a local finalize branch and merge had been checked and never pushed; that branch was deleted.
- Pending: recorded in the record commit that follows the merge.

## Release / Publication / Deployment

- Applicable: `No`
- Method: `N/A`
- Method reference / command: `N/A`
- Pipelines triggered and their results: none (no tag was pushed; the change adds no workflow file)

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| None | — | — | — | — |

- Published artifacts checked against what the release should produce: `N/A`
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (test code and one document sentence; no user-visible effect)
- Blocker (if applicable): `None`

## Post-Finalization Cleanup

- Pending: recorded in the record commit that follows the merge.

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

Not used.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `None`
- Archived release notes artifact used for release/publication: `None`
- Release notes status: `Not required`

## Deployment Steps

None: this repository deploys no hosted service, and the change is test code and one document sentence.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: none; no persisted data is affected (`requirements-doc.md` REQ-006: the live runs add conversations to the user's `agy` history, which is accepted).
- Delivery action required: `None`
- Result and evidence: no migration, no Prisma or data-contract change.

## Verification Checks

- The Secret Gate over the ticket's commits and over the merged state, and the artifact hygiene and licensing checks on the merged state: Pending: recorded in the record commit that follows the merge.

## Rollback Criteria

- Revert the merge on `personal`. It is test code and one document sentence; reverting restores live AGY suites that name a retired model (refused or silently on another runtime) and the four opt-in unit tests' old harness. Nothing else depends on the new helper yet (FU-010 proposes a rule that would). `agy-restore-live`'s red last step goes away with a revert, and with it the reproduction for autobyteus-718.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`
- Repository finalization complete: `Pending`
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `Pending`
- Unresolved blocker: `None` (the release freeze ended)
- Successful terminal package eligible for return: `No` (not until the finalization facts, the checkout update, the cleanup and the record copy are done)
- Terminal package sent to the Solution Designer: `No`
- Terminal message/reference: `None yet`
