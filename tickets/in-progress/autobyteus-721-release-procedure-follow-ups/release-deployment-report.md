# Delivery / Release / Deployment Report — autobyteus-721, round 1 (DR-001)

## Release / Publication / Deployment Scope

- **No release.** The ticket changes release tooling only (a gate script and its test, two workflow triggers, one design case, one TESTING.md row). Nothing was tagged, published or deployed, and no signing key, secret or Docker daemon was touched.
- Round 1 of 2: round 1 is finalized into `personal`; RELEASE.md (`2280db8890`) and TESTING.md's new signing-file row (`8fdbab7fcc`) are **held for the founder's yes** (the PM's ruling, 2026-12-03; SR-002). The ticket stays in `tickets/in-progress/`.

## Project Release Guide

- Release guide: `RELEASE.md` at `origin/personal` `c7810e742c` (this ticket's three changes to it are held, not applied).
- Deviations from the guide and why: none. The guide's finalization rules were followed (secret gate and hygiene check before each push; finalize on a `finalize/` branch; the user's checkout fast-forwarded).
- Proposed guide fixes, and whether the user agreed: the three changes of `2280db8890` (the asset count 27; the reviewed-versions sentence; the hand-start and close-PR bullet) are the ticket's own proposals; the founder has not answered. Two wording nits from the code review are in the docs-sync report.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`. Status: `Updated`.
- Delivery revision record: `delivery-revision-record.md`. Current delivery revision ID: `DR-001`.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `251999bb7f`.
- Latest tracked remote base reference checked: `origin/personal` @ `c7810e742c` (autobyteus-45 merged during delivery, after the PM named `8e1609ec00`; confirmed by `git fetch` at the start of delivery, again after the checks, and right before the push). The first plan ran on `8e1609ec00`; the second base move is recorded below.
- Base advanced since bootstrap: `Yes`, twice. (1) `251999bb7f` → `8e1609ec00`: 47 commits, 40 non-merge; 71 changed files outside `tickets/`: 52 server tests, 16 server source files, 3 server docs. (2) `8e1609ec00` → `c7810e742c` (autobyteus-45, the application SDK publishing): 7 files outside `tickets/`: `RELEASE.md` (one sentence removed near L570), `TESTING.md` (a paragraph in rule 12 about the devkit watcher), `docs/custom-application-development.md`, and four files in `autobyteus-application-devkit/` (one source line, one test, two test helpers).
- New base commits integrated into the ticket branch: `No`. The ticket branch is the implementer's and is not touched. The round's five commits (`9a68c5a725`, `394f4eaf76`, `d4bd1b5970`, `362c25e0cb`, `4dad9d417c`) were cherry-picked onto `origin/personal` in a separate delivery worktree (`autobyteus-721-delivery`, branch `delivery/autobyteus-721-round-1`), without the two held commits.
- Local checkpoint commit result: `Not needed`.
- Integration method: cherry-pick of the round's commits onto the latest base (equivalent to a rebase of those commits), then a `--no-ff` merge of that delivery branch into `finalize/autobyteus-721-round-1` made from `origin/personal` `c7810e742c`. Integration result: `Completed`, no conflicts, on both bases.
- Rerun plan for the integrated base commits (merged commit: the delivery tree on `8e1609ec00`; validated before: `362c25e0cb` on `251999bb7f`). The second base move is in "Second base move" after this table:

| Group | What the plan says | What ran, and the result |
| --- | --- | --- |
| Where the two sides meet | The ticket changed 6 files (`.github/workflows/docker-launcher-windows.yml`, `.github/workflows/private-network-windows.yml`, `TESTING.md`, `docs/design-cases.md`, `scripts/desktop-package/check-release-trust.mjs`, `…/desktop-signing-witness.test.mjs`); the base changed 71 files, all under `autobyteus-server-ts/`. **Overlap: none.** No lockfile, `package.json`, `tsconfig`, script, workflow or contract file on the base side (`evidence/delivery/rerun-plan-*.txt`) | — |
| 1. Cheap whole-tree checks | Both typechecks (TESTING.md: after every merge) | Server typecheck exit 0: production errors 0, test-file errors 965 in 296 files, equal to the baseline. Web typecheck exit 0: production 0, test files 85 in 35, equal to the baseline (`evidence/delivery/typechecks.txt`). `pnpm install --frozen-lockfile` and the server `prebuild` first. `codegen:check` and `check:contract-dist` not needed (no GraphQL, generated or contract file on either side) |
| 2. Files resolved by hand | None | No conflict, so nothing to rerun |
| 3. The ticket's own tests whose code or data the base changed | The base changed no file the ticket's tests read (`scripts/desktop-package/`, the five pinned files, the workflows) | Ran anyway (seconds, and the drift test reads the real files on the merged tree): `node --test scripts/desktop-package/*.test.mjs` under `env -i` with a resolved `TMPDIR`: 84/84, tests (a) to (g) and `different signer code refuses` ok. The real gate on the merged head: exit 0, code to tag `7ad305aeb0`, witness v1.5.15-beta.8 run 47051619179. `actionlint` on the two workflows: exit 0 |
| 4. Incoming tests that exercise code the ticket changed | Search of the 71 incoming files for `check-release-trust`, `codePins`, `reviewedSigningCode`, the two workflow names, `desktop-package/`, `workflow_dispatch`, `autobyteus-661-**` | **None.** Also, the existing script tests that run the real checker, which no earlier stage had run (AC-010 had been "existing tests; read"): `python3 -m unittest discover -s scripts/tests -p 'test_desktop_release*.py'` under `env -i`: 24 tests, OK (`test_desktop_release_trust_boundary.py` refuses on the origin URL before the new check; `test_desktop_release_beta.py` uses a stand-in checker) |
| Stands | Every other result: the implementation checks (IMP-01 to 07), API/E2E's cases and the code reviews were run on the same five files, unchanged by the base. The whole server and web suites are not placed here by TESTING.md ("Cheap gates and whole suites": no server source, web source or contract changed by this ticket) | — |

### Second base move (`8e1609ec00` → `c7810e742c`, autobyteus-45), and what was rerun

| Group | What the plan says | What ran, and the result |
| --- | --- | --- |
| Where the two sides meet | The ticket changed 6 files outside `tickets/`; the new base commits changed 7, none of them the same (`RELEASE.md` and `TESTING.md` are named on both sides, but in different hunks: the ticket's `TESTING.md` change is the table row at L44 and the base's is in rule 12, near L710; the ticket changes `RELEASE.md` not at all in round 1). No workflow, `scripts/desktop-package/` or pinned signing file on the base side | Search of the base's changed file list for `.github/`, `scripts/desktop-package`, `validate_linux_updater`: none |
| 1. Cheap whole-tree checks | Both typechecks on the finalize head | Server: production errors 0, test-file errors 965 in 296 files (baseline 965 in 296). Web: production errors 0, test-file errors 85 in 35 files (baseline 85 in 35). Both `PASS` (`evidence/delivery/typechecks-on-c7810e742c-tree.txt`) |
| 2. Files resolved by hand | None (the merge was clean) | `TESTING.md` read for meaning on the merged head: row L44 carries the new trigger text; rule 12's devkit-watcher paragraph is intact; `RELEASE.md` on the merged head equals the base's (round 1 does not touch it) |
| 3. The ticket's own tests whose data the base changed | The base changed none of their files | Ran anyway on the finalize head under `env -i` with a resolved `TMPDIR`: `node --test scripts/desktop-package/*.test.mjs` 84/84 (`desktop-tests-on-c7810e742c-tree.log`); the release script tests 24 OK (`release-script-tests-on-c7810e742c-tree.log`); the real gate exit 0, code to tag `7ad305aeb0`, witness v1.5.15-beta.8, run 47051619179 (`gate-on-c7810e742c-tree.txt`); `actionlint` on both workflows exit 0 |
| 4. Incoming tests that exercise code the ticket changed | The base's changed tests and helpers searched for `check-release-trust`, `reviewedSigningCode`, `desktop-package`, the two workflow names, `workflow_dispatch` | None found (`autobyteus-cli-engine.test.mjs`, `slow-watcher-hooks.mjs`, `slow-watcher.mjs`). The devkit tests were not run: nothing of the ticket reaches them |
| Stands | Everything else, as in the first table | — |

- Found while running the release script tests: with the default macOS `TMPDIR`, 2 subtests of `test_desktop_release_clean_image_step.py` fail (`/var/folders` vs `/private/var/folders`); under `env -i` with a resolved `TMPDIR` all 24 pass. Not this ticket's file; recorded as FU-721-02 (same cause as FU-721-01).

- Post-integration verification result: `Passed`. Delivery edits started only after the integrated state was current: `Yes`.
- Handoff state current with latest tracked remote base: `Yes` for `c7810e742c` (re-checked right before the push; see the Finalization Record).

## Verification

- Evidence judged: `Sufficient`.
- Evidence relied on: `api-e2e-execution-coverage-report.md` (round 1, 96%, Cases API-721-01 to 07), `evidence/api-e2e/`, `code-review-report.md` (CRR-001, own mutation and own digests), `api-e2e-test-review-report.md` (CRR-002), `implementation-handoff.md` (IMP-01 to 07), the probe `probes/published-linux-signatures.txt`, and the rerun plan above.

| Acceptance-Criteria ID | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (the gate refuses a changed workflow) | API-721-01; `evidence/api-e2e/ac-001-cli-mutated.log`; code in `check-release-trust.mjs` | The only output is "Signing code at the commit to tag is not the latest reviewed version: .github/workflows/release-desktop.yml. Review the change and append it to reviewedSigningCode; no tag created…", `exit 1`, before any witness read (the call precedes `check()` in the CLI main). The scratch branch was never pushed; none remains | Proven |
| AC-002 (the head passes with a current witness) | API-721-02; `ac-002-cli-head.log`; my own run on the merged head (`evidence/delivery/gate-on-merged-head.txt`) | Both: `exit 0`, "Desktop signing code to tag: 7ad305aeb0", witness `v1.5.15-beta.8`, run 47051619179, `signingCode: '7ad305aeb0'` (the old gate's witness was v1.5.14-beta.6) | Proven |
| AC-003, AC-004 (any listed version is a witness; refusals unchanged) | IMP-01, API-721-04 (`desktop-package-clean-head.log`), my rerun | 84/84 on each tree; (a) accepts an older reviewed version and names it, (b) refuses files that equal no single version, (e) refuses a commit that equals an older version only; the 23 older refusal cases pass, `different signer code refuses` included | Proven |
| AC-005 (the record of what releases were checked with) | `investigation-notes.md` (the witness table), `probes/published-linux-signatures.txt` | 14 releases (v1.5.14-beta.6 … v1.5.15-beta.8), 28 records, last line "ALL VERIFIED"; the 13 releases after beta.6 were checked against v1.5.14-beta.6, run 44901757001 | Proven |
| AC-006 (drift is caught by a test) | API-721-03; `ac-006-drift-mutation.log` | One byte appended to `sign-release.mjs`: `not ok 32 - (f) repository drift…`, the error names that file, 83 pass, 1 fails; the file was restored; the clean control is 84/84 | Proven |
| AC-007 (RELEASE.md says 27) | `2280db8890` | Written correctly (27; same as the table), **held for the founder's yes** | Not delivered in round 1 (held by the PM's ruling) |
| AC-008 (both Windows workflows start by hand and pass) | `ac-008-dispatch-before-merge.log` (HTTP 422 on all four attempts: the branch is not on GitHub, and `personal` has no trigger yet); after the merge: runs 47093480477 and 47093487149, both success (Repository Finalization, below) | Not testable before the merge by design; proven by delivery on `personal` (Repository Finalization, below) | Proven (both manual runs passed on `personal` @ `59294f2dde`) |
| AC-009 (the guides carry the hand-start command and the close-PR step) | TESTING.md row (delivered); RELEASE.md bullet (`2280db8890`) | The command is in TESTING.md's row. The close-PR-before-finalize step is in the held RELEASE.md commit | Partly delivered; the rest held |
| AC-010 (the release helpers still call the gate; rotation works) | `desktop-release.sh` unchanged (lines 184 and 234); `generate-desktop-signing-key.mjs` still imports `check()` with an unchanged signature; my run of the 24 release script tests | Gate called before any version change, also with `--no-push` (the trust-boundary test: exit 1, nothing changed); the provisioning tests (the code that calls `check()` for rotation) are among the 84 | Proven |

- More evidence requested: `None`. User check needed: `No`. Accepted unverified risks (`DEC-*`): none.
- Re-verification after later re-integration: see Repository Finalization.

## Release Decision

- Decision: `No release`. Decided by: the ticket's own scope (release tooling follow-ups). A release is available whenever the founder asks; the next beta or stable will run the new gate.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`. Result: `Updated` (the delivered TESTING.md row and Case 38); RELEASE.md and one TESTING.md row held.
- Docs updated: TESTING.md "Docker launcher on Windows" row; `docs/design-cases.md` Case 38 (both written before delivery).

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `No`. Round 2 follows the founder's yes; the ticket stays in `tickets/in-progress/autobyteus-721-release-procedure-follow-ups/`.

## Version / Tag / Release Commit

- Not applicable (no release).

## Repository Finalization

- Finalization target: `personal` (RELEASE.md "Finalization Target"). Finalize branch: `finalize/autobyteus-721-round-1`, created from `origin/personal` `c7810e742c`, with the delivery branch `delivery/autobyteus-721-round-1` merged `--no-ff` (merge commit `8aa5d6b924`), then the report-update commit `59294f2dde`.
- Right before the push: `git fetch` (base unchanged, `c7810e742c`), `origin/personal` an ancestor of the head (a fast-forward push). Secret Gate `scripts/check_secrets.sh origin/personal..HEAD`: exit 0, 8 commits, "PASS (no secrets found)". Hygiene: the push touches six files outside the ticket folder (the two workflows, `TESTING.md`, `docs/design-cases.md`, the gate script and its test) and the ticket's own documents; no env, key or vault file; no untracked file other than generated `dist/` folders (not added). `git diff --check` found one nit: a blank line at the end of `scripts/desktop-package/desktop-signing-witness.test.mjs` (reviewed code, cosmetic, not changed by delivery).
- Pushed: `git push origin HEAD:personal`: `c7810e742c..59294f2dde`. No tag, no release, no deployment.
- The held commits (`2280db8890`, `8fdbab7fcc`) were NOT pushed. The ticket branch `codex/autobyteus-721-release-procedure-follow-ups` and its worktree were not touched, pushed or removed.

### AC-008: both Windows checks start by hand and pass (proven on `personal` after the merge)

Evidence: `evidence/delivery/ac-008-windows-runs.txt` (run ids, steps, attempts, the failed attempt's cause line).

| Run | Workflow | Started by | Commit | Result |
| --- | --- | --- | --- | --- |
| 47093480477 | Docker launcher access code (Windows) | `gh workflow run docker-launcher-windows.yml --ref personal` | `59294f2dde` | success (every step; the access-code cases against the fake Docker) |
| 47093487149 | Private Network hand-over (Windows) | `gh workflow run private-network-windows.yml --ref personal` | `59294f2dde` | success (the hand-over tests over a named pipe) |
| 47093409075 | Docker launcher access code (Windows) | the push to `personal` (its own file is in the path filter) | `59294f2dde` | attempt 1: **failure** in the real `Get-NetIPConfiguration` step (`launcher-access-code-smoke.ps1:112`: `Exception setting "NetAdapter"`); attempt 2 (rerun of the failed job, same commit): success |

- Judgement: AC-008 `Proven`: both workflows start with `workflow_dispatch` (the earlier HTTP 422 is gone because `personal` now carries the trigger) and each started run passed on the first attempt. The one failure is a runner flake in a file this ticket does not touch (the ticket changed only the two workflows' triggers): the launcher cases before it passed, the manual run and the rerun on the same commit passed. It is recorded as FU-721-03 (not urgent) instead of being hidden.
- Not proven here: the push-triggered path for `private-network-windows.yml` (the ticket removed it; there is no push trigger left to test).

## Post-Finalization Cleanup

- Background tasks of this delivery (the run watchers): all stopped before this record and before the result was sent.
- The user's checkout of `personal` (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`, at `8e1609ec00`, 47 uncommitted entries): only `git fetch` and `git merge --ff-only origin/personal`, no stash, reset, checkout or commit; its `git status --porcelain` list is compared before and after (before: 47 entries); the commit it ends on is in the result message.
- To be removed by exact name after the final push (the result message confirms it): the delivery worktree `autobyteus-721-delivery` with its branches `delivery/autobyteus-721-round-1` and `finalize/autobyteus-721-round-1`, and my scratch folder `/tmp/del721`. **Kept:** the ticket worktree `autobyteus-721-release-procedure-follow-ups` and its branch (the held commits live only there), and the remote state (nothing of the ticket branch was pushed).
- Ticket folder stays in `tickets/in-progress/`.

## Release Notes Summary

- Release notes status: `Not required`. Nothing here is visible to users of the app; RELEASE.md says release notes are user-facing and functional.

## Environment Or Persisted-Data Transition Notes

- Persisted data affected: `No`. Published releases are untouched. Delivery action required: `None`.

## Rollback Criteria

- Revert the round-1 merge commit on `personal`. The previous gate returns (it passes on the v1.5.14-beta.6 witness and does not check the commit to tag). Nothing else depends on the new behavior; no data changed.

## Follow-ups

- **FU-721-01 (urgent: fails on the base):** the 27 provisioning cases on macOS with the default `TMPDIR`: in `follow-ups.md`, sent with this result.
- **FU-721-03 (not urgent; a runner flake found by the AC-008 runs):** the real `Get-NetIPConfiguration` step of the Windows launcher smoke failed once (attempt 1), passed on rerun and on the manual run; in `follow-ups.md`, sent with this result.
- **FU-721-02 (urgent: fails on the base; found by delivery):** 2 subtests of `scripts/tests/test_desktop_release_clean_image_step.py`, same cause; in `follow-ups.md`, sent with this result (best done in the same Task as FU-721-01).
- autobyteus-708 Round 2 must use design **Case 39** (Case 38 is now this ticket's).
