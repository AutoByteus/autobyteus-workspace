# Delivery / Release / Deployment Report — small-reds-725-round-b (autobyteus-725, Round B)

Status: **Verified from evidence; finalization in progress** (this version is committed with the merge; the record commit that follows replaces the pending lines with the finalization facts). No release was requested.

## Release / Publication / Deployment Scope

- Ticket delivery of Round B, direct route (`Medium` / `Low`), test code and test support only. **No release was requested** and RELEASE.md's default is no release; this report covers verification, finalization on `origin/personal`, the user's checkout, the record copy and cleanup. The change ships with the next release the founder asks for.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as on `origin/personal` @ `5838dae16b`. Its Finalization Target, Secret Gate and hygiene rules applied. No release freeze was in force.
- Deviations from the guide and why: `None`
- Proposed guide fixes, and whether the user agreed: `None` for RELEASE.md. Three rules are proposed for `TESTING.md` (docs-sync report); none is written, and the founder has not been asked yet (DEC-B1: one question at the end of 725).

## Handoff Summary

- Handoff summary artifact: `tickets/done/small-reds-725-round-b/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: written against the branch head, which equals the latest tracked base plus the ticket.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `bade199959`; the implementation rebased the branch onto `5838dae16b` before handing off.
- Latest tracked remote base reference checked: `origin/personal` @ `5838dae16b` (`git fetch origin personal`, 2026-12-03 ~20:00Z, at the start of delivery) and the last fetch before the merge is pending, recorded in the record commit that follows
- Base advanced since bootstrap or previous refresh: `No` (since the implementation's rebase)
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Not needed` (the only untracked paths were `*/dist/` build output, never committed)
- Integration method: `Already current`
- Integration result: `Completed` (nothing to integrate; 0 commits behind)
- Rerun plan for the integrated base commits: `Not needed — already current` for a delivery merge. The implementation's rebase is the one meeting point; delivery checked it from the code:
  1. **Cheap whole-tree checks:** both typechecks at baseline after the rebase (`evidence/setup/IMP-B-99`, server) and, closing the gap API/E2E named, delivery ran the server and **web** typechecks on the committed tree: `965 in 296 files` and `85 in 35 files`, both equal to the baselines, no production error.
  2. **Files resolved by hand:** none (the rebase was clean, no file shared).
  3. **Round B's tests the base changed:** the rebase brought in work-journal and activity-inspector source, a scripted-CLI fixture option and the base's own tests. None of Round B's changed files uses the fixture CLI or the changed tests; the four changed `src` files appear only in the 2 211-file import closure of the changed server tests (a server start loads them), and the base's own ticket tested them.
  4. **Incoming tests that exercise Round B's files:** none imports the AGY helper or the shared module.
  - **What stands:** the implementation's runs, which ran before the rebase on a tree whose headers do not record the commit, and API/E2E's run (`ec86f0a7e3`).
- Post-integration verification result: `Passed`. Delivery's own checks on the committed tree (`evidence/delivery/dr001-*.log`, head `a8862bf7fc`): server and web typechecks; `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` (the web probes are the web package's only changes); `node --test scripts/desktop-package/*.test.mjs` `84/84` and `python3 -m unittest discover -s scripts/tests -p 'test_desktop_release*.py'` `24 OK`, both with the default `TMPDIR` (`/var/folders/…`); and an import of the shared AGY module, with its seven exports and its preflight failing for a model that is not offered.
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` (`5838dae16b`); the last fetch before the push is pending, recorded in the record commit that follows
- Blocker (if applicable): `None`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's Acceptance-Criteria Proof and Cases (API-REV-001, 92.8%, no category below 90%), the logs named below (opened), the implementation handoff for the reused rows and the B1 file list, the diffs, and delivery's own checks.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement (`Proven`/`Not Proven`/`User Check`/`Accepted Risk (DEC-*)`) |
| --- | --- | --- | --- |
| AC-B1 (lifecycle suite 4/4 live; same-cause samplers fixed or listed) | `B1/IMP-B1-01`, `-03`, `-04`; the reader diffs; the implementation handoff's list | `Tests 4 passed (4)` (path-claude and sdk-bundled-claude, idle and loaded); the 16 changed files load (`16 skipped`, `90 skipped` tests, exit 0); native transport `9` tests pass; the lifecycle reader takes each batch's items through `agentStreamFramesOf`, and the Claude team reader keeps the old filter (skip a non-string `type`, `{}` for a missing payload); no assertion was removed; the "not same-cause" and "already unpacking" groups are listed with reasons | Proven (the other 15 files by load and diff, not live) |
| AC-B1g (Grok order case: runs with queue records, or "not run: Grok usage") | `B1/IMP-B1-02-grok-order-not-run-usage-429.log` | the first turn answered `ACP_PROMPT_FAILED` 429 `subscription:free-usage-exhausted`; recorded "not run: Grok usage"; no waiting | Proven as the AC allows (not run) |
| AC-B2a (release-script tests green on macOS with the default `TMPDIR`) | `B2/IMP-B2a-*`, `api/API-01`, delivery's own run | node `# tests 84 / # pass 84 / # fail 0`; Python `Ran 24 tests … OK`; before the fix 27 and 2 red; each fixture resolves its temp folder with `realpathSync(mkdtempSync(…))` or `os.path.realpath(tempfile.mkdtemp(…))`; product scripts unchanged | Proven (three independent runs: implementation, API/E2E, delivery) |
| AC-B2b (the answer with its sources) | `B2/IMP-B2b-beta8-pretag-answer.md`; `RELEASE.md`; `.github/workflows/release-desktop.yml` | beta.8's pre-tag list ran neither file; the Node tests run in CI at `release-desktop.yml:420` and `:539`, the `ubuntu-22.04` and `ubuntu-24.04-arm` jobs; no workflow matches the Python test | Proven |
| AC-B2c (the Windows step's cause and a deterministic fix) | `B2/IMP-B2c-product-defect-finding.md`, DEC-B3, FU-001 | the cause is product code (the launcher swallows the cmdlet's throw and gives `127.0.0.1`), so no test-only fix is deterministic | Out of the round by decision (DEC-B3 / SR-002); FU-001 |
| AC-B3a (the model list recorded; one constant if needed; typecheck) | `B3/IMP-B3a-01..03` | AI Studio lists `gemini-3.8-flash` (53 Gemini models of 67); Vertex Express `countTokens` ok for it and 404 for a made-up control; no change needed; only IDs and statuses logged | Proven |
| AC-B3b (three probes on the shared default and preflight; a retired-model run fails at the preflight) | `B3/IMP-B3b-01..03`, the probes' diffs, delivery's module import | helper unit `7 passed`; the retired-model run fails with "The live AGY model 'gemini-3.8-flash-low' is not offered by the installed agy (offered: gemini-4-carbon-high, …)", and no AGY turn ran; the probes' old base red (ENOENT before the preflight) is fixed; the module imports from the probes' relative path and fails for an unoffered model | Proven (the probes past their preflight not run) |
| AC-BZ (one committed tree; both typechecks at baseline; evidence in `evidence/`; nothing of the user's touched; the vault untouched) | `setup/IMP-B-02`, `-99`; delivery's typechecks; `B3/IMP-B3a-01` | server `965 in 296` and web `85 in 35`, both equal to baseline; the vault was read for status and one key read-only, never set or changed | Proven |

- More evidence requested (from whom, what, result): `None`
- User check needed: `No` — every critical criterion is proven by suites, scripted runs and the release-script tests; the Gemini check used the test vault read-only; nothing needs the user's own accounts or nodes.
- User check reference, when needed: `N/A`
- Re-verification after later re-integration: `Not needed` unless the base moves again before the merge (then the rerun plan for the newly integrated commits only; pending)
- Judgement on the 92.8% (target 95%): accepted. The gap is API/E2E's own scoring of gated loads and probes run to their preflight. Delivery closed the one named gap (the web typecheck) and checked the points where reuse mattered: the rebase's meeting point, the deleted lines and the shared unpacking's behavior.
- Accepted unverified risks (`DEC-*`): none.

## Release Decision

- Decision: `No release`
- Decided by: no release was requested; RELEASE.md's default is no release. API/E2E's report adds "release only on the founder's word".

## Docs Sync Result

- Docs sync artifact: `tickets/done/small-reds-725-round-b/docs-sync-report.md`
- Docs sync result: `No impact`
- Docs updated: none
- No-impact rationale (if applicable): test code and test support only; every document that names a touched file stays true. Three `TESTING.md` rules are proposals for their owner and the founder (the `TMPDIR` wording is drafted as exact text in `evidence/proposals/`).

## Ticket State Transition

- Ticket moved to `tickets/done/small-reds-725-round-b`: `Yes`
- Archived ticket path: `tickets/done/small-reds-725-round-b`

## Version / Tag / Release Commit

- Not applicable: no release, no version bump, no tag.

## Repository Finalization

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
- Release notes handoff result: `Not required` (test code only; no user-visible effect)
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

None: this repository deploys no hosted service, and the change is test code.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: none; no persisted data is affected (temporary data roots; the test vault was read, never changed).
- Delivery action required: `None`
- Result and evidence: no migration, no Prisma or data-contract change.

## Verification Checks

- The Secret Gate over the ticket's commits and over the merged state, and the artifact hygiene and licensing checks on the merged state: Pending: recorded in the record commit that follows the merge.

## Rollback Criteria

- Revert the merge on `personal`. It is test code and test support only; reverting restores the reds this ticket fixed (the batch readers, the macOS temp-folder reds, the three probes' start) and the retired model in the probes. Nothing outside these tests depends on the shared module.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`
- Repository finalization complete: `Pending`
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `Pending`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `No` (not until the finalization facts, the checkout update, the record copy and the cleanup are done)
- Terminal package sent to the Solution Designer: `No`
- Terminal message/reference: `None yet`
