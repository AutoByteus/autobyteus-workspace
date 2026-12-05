# Delivery / Release / Deployment Report

## Release / Publication / Deployment Scope

- Ticket `lead-radar-application` (Task autobyteus-36), Large / High, Reviewed route. Two repositories: the AutoByteus ticket branch (ticket documents only; the application's source is not in it) and the private application repository `AutoByteus/autobyteus-lead-radar` (branch `codex/lead-radar-application`, tests at `f401f16`, source `bd9f1b7`).
- Delivery result of this round: **Blocked** on decisions that are the user's and on an open prerequisite (below). Nothing was merged into `personal`, nothing was pushed to the AutoByteus remote, nothing was tagged or published, the ticket was not moved to `done`.

## Project Release Guide

- AutoByteus: `RELEASE.md` at `origin/personal` `9ffd975a3b`; updated in this ticket (pre-merge checks bullet). Application repository: `RELEASE.md` **Created** (commit `2775fb2`).
- Deviations from the guide and why: the guide names a macOS main-checkout path; this container's main checkout is `/home/autobyteus/workspace/autobyteus-workspace`. `scripts/tests` has one root-only failure (below).
- Proposed guide fixes: none beyond what was written.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` (merge base before refresh `1fd5d41883`)
- Latest tracked remote base reference checked: `9ffd975a3b` (fetched 2026-12-04)
- Base advanced since bootstrap or previous refresh: `Yes` (6 commits: `bc375a61c7`, `d9d3bf1d66`, `ad7263b654` beta.9 bump, `92b2079c62` the Dockerfile copies the frontend SDK manifest (autobyteus-730), `c4552efb5b`, `9ffd975a3b` beta.10 bump)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed` (`2f77244b53`: API/E2E's four round-3 documents and `evidence/api-e2e/`, committed with `git commit --only` first; nothing of other roles; the four untracked `dist/` folders of the SDK packages were left out)
- Integration method: `Merge` (`f28158d1f0`, no conflicts)
- Integration result: `Completed`
- Rerun plan for the integrated base commits: the base commits touch `autobyteus-server-ts/docker/Dockerfile.monorepo`, `autobyteus-web/package.json` (version), two server e2e test files and another ticket's documents. The ticket changes nothing outside `tickets/`, so the two changes do not meet in code; the cheap gates and the checks the standing rule names ran on the merged state:

Cases where the two sides meet (the application on the platform): API/E2E's real-node, browser and live cases ran on a server built from `239c1ef6a8`. The six base commits change no server source (`git diff --name-only HEAD~1 HEAD` of the merge lists only the Dockerfile, the web `package.json` version, two server e2e test files and another ticket's documents), so those results **stand**; they are not rerun.

| Command (in the merged worktree) | Result |
| --- | --- |
| `python3 -m unittest discover -s scripts/tests -p 'test_install_from_lockfile.py'` | Ran 8, OK (the inherited FU-014 failure Lead Radar's ticket saw before is gone: the Dockerfile fix `92b2079c62` is in the base) |
| `python3 -m unittest discover -s scripts/tests -p 'test_docker_build_context_sources.py'` | Ran 9, OK |
| `python3 -m unittest discover -s scripts/tests` (the whole family) | Ran 278, 3 skipped, 1 failure: `test_public_docker_launcher_shared_workspace…test_targeted_destroy_reports_partial_cleanup_when_state_delete_fails` (`0 == 0`). It makes a folder read-only with `chmod 0500` and expects the launcher to fail; this container runs as uid 0 and root writes into such a folder (checked: `touch` in a 0500 folder succeeds as root). The branch changes nothing under `scripts/`. Environment failure, not the ticket's |
| `npx vitest run tests/architecture --no-watch` in `autobyteus-server-ts` (the whole folder) | 15 files, 75 tests passed (66 s) |
| `scripts/check_secrets.sh origin/personal..HEAD` (gitleaks) | PASS, 59 commits |

- Post-integration verification result: `Passed` (apart from the one environment failure)
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` as of 2026-12-04 (`9ffd975a3b`); it must be refreshed again before any finalization

## Verification

- Evidence judged: `Sufficient` for everything that can be proven now; the remaining parts are covered by recorded decisions, a prerequisite, or the release gate, and none is hidden.
- Evidence relied on: `api-e2e-execution-coverage-report.md` (Acceptance-Criteria Proof, round 3, final confidence 85%; the target of 95% is not met, and the report says why), `api-e2e-test-review-report.md` (CRR-007 Pass), `code-review-report.md` (CRR-006 Pass), CI runs on the application repository (47280112274 `bd9f1b7`, 47288498979 `66b3b37`, 47294874711 `f401f16`: all success). Files I opened: `evidence/api-e2e/API-25-round3-live-codex.log` (a real Codex run to `done`: 7 leads, 5 drafts, every `quoteCheck` `verified`, "the key found in node output or responses: false"); `API-37-round3-standalone-host.log` (key `Set`, `tavilyKey: set`, a real call reaches api.tavily.com and answers 401 shown as "Tavily refused your API key…"); `API-10-39-round3b-both-files-stand-in-fix-vitest.log` (2 files, 20 tests passed); `API-33-36-39-round3-ui-vitest.log` (5 passed); `API-02-round3-repeat-github-actions-run-f401f16.json.txt` (run success, every step).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-015 a | API-01, API-02, API-10 (CI run files above) | clean-clone build, validate, package, secret gate, CI success | Proven |
| AC-002 (setup page, key blocks entry) | API-10, 11, 33, 39 (UI vitest log) | 5 UI cases pass | Proven |
| AC-002 (no Codex login) | API-24 round 3 log | quarantined as expected until P-2 | Not Proven: prerequisite P-2 (`autobyteus-55`) open |
| AC-003 | API-29, API-37 | key absent outside the vault; four mutants make the byte search fail | Proven (stand-in and synthetic key, as the criterion allows) |
| AC-004 flow | API-25, API-38 | Codex full run `done`, leads, quotes `verified`, drafts | Proven (stand-in) |
| AC-004 count of 8, AC-005, AC-008 a (432/433) and d, AC-016/017 on real results | none | no Tavily key assigned | Accepted unverified with a release gate (DEC-021): not accepted for release |
| AC-006, 007, 008 b/c, 009, 013, 014 | API-14, 15, 17..21, 31, 32, 34, 35 | per the report; UI cases pass | Proven |
| AC-010 | none | no Claude login assigned | Accepted Risk (DEC-017) |
| DEC-009 / native runtime | API-38 | qwen `done` in 2 of 3 runs, gemma 0 of 3; Nebius not run | Accepted Risk (DEC-018 revised) |
| AC-011 | `framework-evaluation.md` present with findings and follow-ups FU-001..FU-007 | | Proven (delivery) |
| AC-012 | app repo README (read in full) | install, setup per runtime, settings and vault, limits, privacy, develop | Proven (delivery) |
| AC-015 a, AC-015 b (install from a file) | API-40 (addendum on the released v1.5.15-beta.10): `API-40-addendum-beta10-run4-record.log` (line "RESULT 29/29 checks ok"), `-run4-results.json`, `-fresh-clone-ci-job-2775fb2.log`, `-assets.txt` | a fresh clone of the application head `2775fb2` builds the release file (sha256 `e974c182…092e`) and the node's `Install it yourself → From a file` installs it, then setup page, entry blocked until the key, one Codex search `done` (7 leads, 5 drafts) with the stand-in; the installed files are byte-identical to the release file. The only non-zero step is gitleaks (3 hits): I read each line (test-fixture constants in `tests/secret-gate.test.ts`, `tests/support/fake-app-context.ts`, `tests/tavily.test.ts`), `scripts/check_secrets.sh` passes | Proven (stand-in Tavily, no Docker, UI = the worktree's web) |
| AC-015 b (install from the list) | API-40 screenshot -03 | beta.10's list says "AutoByteus has no applications to offer yet." | Not Proven; waits for the first release and the listing entry |

- More evidence requested: `None` this round. API/E2E's DEC-021 run is the real-Tavily gate, below.
- User check needed: `Yes`, for decisions and the Tavily run, not for UI: Ryan's DEC-019, and a Tavily key for the test vault or his own search (DEC-021).
- Re-verification after later re-integration: required; rerun the table above on the new base.

- API-40 observations used: a fresh node has Applications off (README fixed, application repository commit `49ace5c`: switch it on in Server Settings; a Docker node's owner installs from the desktop app, since the phone web cannot open these settings); the header pill partly covered at 1440 px is cosmetic and goes to the Solution Designer's pre-release round (no claim in this ticket).

- Round DR-002 (2026-12-04, after the code reviewer's second handoff, IR-007 page fixes `4346d7c` and `b573e86`, CRR-008 and CRR-010 Pass; CRR-009 and CRR-011 Not Applicable): base refreshed again, `origin/personal` `cfd111ac9a` merged by `9cfe53c8c1`, clean; the three new base commits change only documents under `tickets/` (autobyteus-730's records), so nothing reruns; the two named checks pass again (8 and 9 tests) and the secret gate passes. The earlier `scripts/tests`, `tests/architecture` results stand (no code changed in either repository's platform side).
- API-41 and API-42 (release from `b573e86`, sha256 `a8485d8f…86a8`, 43,278 bytes) on released beta.10: I opened `API-42-ir007b-new-release-run.log` (RESULT 56/56 checks ok; the key absent from the node's output and answers), `API-42-ir007b-fresh-clone-ci-job-b573e86.log` (only gitleaks exits non-zero: the same 3 fixture hits), `API-42-ir007b-release-content-comparison.txt` (the source diff `4346d7c..b573e86` is `src/frontend/styles.css` +1 line and `tests/topbar-style.test.ts` +4 lines), and the control run on the previous release (`d9b51b41…`). Judged: Proven (header overlap 0 px² at every width; the search box 52 px at 1440, 1024, 560 and 390 px and on the 480 px canvas; the old release fails the control). No acceptance criterion changes; the round-3 result stays Pass at 85%.

- DEC-016 applied (2026-12-04, Ryan's decision relayed by the Solution Designer: Apache-2.0): application repository commit `2f1ab2f` (pushed to the private branch) adds `LICENSE` (copied from `applications/brief-studio/LICENSE`), sets `package.json` `license` to `Apache-2.0`, README "Licence", and drops the licence precondition from `RELEASE.md`. A fresh clone of `2f1ab2f`: `npm ci --include=dev`, typecheck, `npm test` (11 files passed, 2 skipped; 184 tests passed, 20 skipped: the two gated e2e files), build, `validate --target package`, `package:release` (sha256 `89b9beda…9fe87`, checksum OK), `scripts/check_secrets.sh` all exit 0; the release file holds only `applications/lead-radar/` and the devkit's `README.md`. The package does not carry the `LICENSE` file (the devkit packs only `applications/lead-radar/`); the repository and its release page show it.

- LICENSE inside the release file (2026-12-04, the Solution Designer's request: Apache-2.0 section 4(a); FW-018): application repository commit `a0f7f8c` (pushed to the private branch) makes `scripts/package-release.mjs` copy `LICENSE` to the root of `dist/importable-package/` before the tar, and fail if the release file lacks it; `RELEASE.md` check 4 says so. Fresh clone of `a0f7f8c`: `npm ci --include=dev`, typecheck, `npm test` (184 passed, 20 skipped), build, validate, `package:release` all exit 0; `tar -tzf` shows `./LICENSE`, `./README.md` and `./applications/…`; the extracted `LICENSE` is byte-identical to the repository's; `autobyteus-app validate --target package` passes on the package folder after the copy and on the extracted release file; the checksum is OK; the secret gate passes. **New sha256 `51528757…68a2`** (43 KB; tarballs are not reproducible, compare contents). Not done by me: an import on a node (the API-40/42 install path ran on the file without `LICENSE`; the difference is one root file). The pre-release API/E2E round should install the final file once.

## Release Round (DR-003, 2026-12-04): Ryan said publish

- Decisions relayed by the Solution Designer (`requirements-doc.md`, commit `e4fc9b633f`): Ryan, "publish this product, then I can set this key in the setup page"; DEC-019 squash the AutoByteus branch, push `personal` only after the project manager lifts the freeze; DEC-021 revised (no release hold for a test key; Ryan's first search with his own key is the real-Tavily proof; no lead count, no Claude or Nebius tested claim); DEC-022 (do not wait for P-2; the README says so). The project manager answered: listing steps allowed (the beta is out), push to `personal` after its word, which came later (freeze lifted).
- README (application commit `5bd0431`, `06bf650`): the P-2 sentence in Setup, and "AutoByteus v1.5.15-beta.10 or later". Pre-tag checks on a fresh clone of `06bf650` (the commit released): `npm ci --include=dev`, typecheck, `npm test` (184 passed, 20 skipped), build, validate, `package:release` all exit 0; `tar -tzf` lists `./LICENSE`, `./README.md`, `./applications/…`; checksum OK; `scripts/check_secrets.sh` passes; file-name checks print nothing; gitleaks over the history: the same 3 fixture hits (read, as above); CI on `06bf650` success (run 47320858946).
- Steps, in order: `gh repo edit AutoByteus/autobyteus-lead-radar --visibility public` (now `PUBLIC`, licence detected `apache-2.0`); `origin/main` fast-forwarded from `e7be169` to `06bf650`; tag `v1.0.0` on `06bf650`; GitHub release `https://github.com/AutoByteus/autobyteus-lead-radar/releases/tag/v1.0.0` (not a pre-release) with `lead-radar-1.0.0.tar.gz` (47,022 bytes) and `lead-radar-1.0.0.tar.gz.sha256`; notes from `release-notes.md`.
- **SHA-256 `60ec76dc59b302626800f9820a026cc208a8e942b6aee4a7cbc3fc9bfe4ea01a`.** Downloaded the assets into an empty folder: `sha256sum -c` OK; the file lists `./LICENSE`, `./README.md` and `./applications/lead-radar/…` only.
- Listing: `AutoByteus/autobyteus-applications`, branch from the current `main` (Proofline kept), entry `autobyteus/lead-radar` 1.0.0 built from the released files (requires manifest 5, frontend SDK contract 6, backend definition contract 7), `node --test` 15 pass, `check-listing.mjs` "lists 2 applications; every package checks out"; pull request #2, check passed (release job skipped by design), squash-merged as `fa768fd7c2`; "Release the listing" run `47321175960` on `main`: both jobs (`check`, `release`) success.
- Signed list verified by me: downloaded `applications-listing.json` and `.sig` from the release `listing`; the public key in the repository equals `listing-public-key.pem` on `main`; `openssl pkeyutl -verify -pubin -rawin` on the Ed25519 signature (base64-decoded): "Signature Verified Successfully"; the list holds `autobyteus/proofline` 0.2.0 and `autobyteus/lead-radar` 1.0.0 (sha256 `60ec76dc59b3…`); the package URL answers HTTP 200.
- Not done / left: install from the list on a node (AC-015 b, list) is the check after the release; the packaged desktop window was not exercised; Ryan's first real search is the real-Tavily proof (DEC-021 revised).

## Release Decision

- Decision (DR-003): `Stable` release 1.0.0 of the application, on Ryan's word ("publish"). (DR-001/DR-002 had decided `No release` while the gates were open.) The release is Ryan's. Gates before it: DEC-021 (a passing real-Tavily search; option 2, releasing without one, is not accepted), the first release's listing entry (AC-015 b). No claim of a lead count, of a tested Claude run, or of Nebius in any README or release note until those pass.
- Decided by: the ticket's `requirements-doc.md` (DEC-016, DEC-017, DEC-018, DEC-021) and `handoff.md`; no user request to release.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated` (AutoByteus `RELEASE.md`; application repository `RELEASE.md` created)

## Ticket State Transition

- Ticket moved to `tickets/done/lead-radar-application`: `Yes` (in the finalizing commit)
- Archived ticket path: `tickets/done/lead-radar-application/`

## Version / Tag / Release Commit

Not applicable this round (`package.json` version 1.0.0, unchanged).

## Repository Finalization

- Bootstrap context source: `handoff.md` (finalization target `origin/personal`; `pushRemote` = `no_push`, DEC-019)
- Ticket branch: `codex/lead-radar-application`
- Ticket branch commit result: delivery documents committed locally (see `delivery-revision-record.md`)
- Ticket branch push result: not pushed (`no_push`, DEC-019)
- Finalization target: `origin/personal`
- Target advanced after verification: not applicable yet
- Merge into target / push: **not done**. Reason: the branch's net change is ticket documents only, but its 59 commits include the earlier `applications/lead-radar/` source with an Apache-2.0 `LICENSE` (e.g. `80c1fa36f5`), later removed, while the application repository is private (DEC-015). DEC-016 is now decided as Apache-2.0, so that history matches the decision and a normal merge exposes no licence conflict; squash or merge, and pushing `personal`, are still Ryan's word (DEC-019).
- User's checkout of the target branch: `/home/autobyteus/workspace/autobyteus-workspace`, on `personal` at `130b3056fa`; not updated because nothing was finalized
- Repository finalization status: `Completed` (DR-005: Ryan lifted his stop, "Yes, go ahead. the delivery engineer to go ahead", relayed by the Solution Designer; the project manager had lifted the freeze on `personal`). One squashed commit on `origin/personal` `0ce9abfd1c`, changing only `tickets/done/lead-radar-application/` (261 files; the AutoByteus `RELEASE.md` edit is not in it: see `docs-sync-report.md`); secret gate PASS; install-from-lockfile and docker-context checks OK; pushed fast-forward only. Its hash is in the terminal message to the Solution Designer.
- Blocker: DEC-019 (squash or merge, and push), Ryan's; P-2 (`autobyteus-55`) is open (the ticket handoff says delivery waits for it).
- Application repository: branch `codex/lead-radar-application` is pushed at `f401f16` (private); the `RELEASE.md` commit `2775fb2` is on top. `main` is the initial commit `e7be169`; merging into `main` is held with the same decision.

## Release / Publication / Deployment

- Applicable: `No` this round. Method when it is: application `RELEASE.md` (local `package:release`, `gh release create`, listing entry as a draft pull request).
- Pipelines triggered: none.
- Release/publication/deployment result: `Not required` now
- Release notes handoff result: `Not required` now (written at the release, with the claims limits above)

## Post-Finalization Cleanup

- Dedicated ticket worktree: `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application`; cleanup `Not required` yet (kept; the ticket is not finalized). Application clone `/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar` kept.
- Scratch: `/tmp/lr-delivery`, `/tmp/lr-shim` (mine; delete at completion). The four untracked `*/dist/` folders in the worktree are build output from earlier stages; never committed.

## Escalation / Reroute

- Classification: `Unclear` (decision needed upstream; not a defect)
- Recommended recipient: `/solution_designer`
- Why final handoff could not complete: finalization needs Ryan's DEC-019; the release needs DEC-021's key; P-2 is open.

## Release Notes Summary

- Release notes status: `Updated` (`release-notes.md`; used as the GitHub release notes of v1.0.0)

## Environment Or Persisted-Data Transition Notes

- Delivery action required: `None`

## Final Status

- Verification complete: `Yes`, with the listed unproven and accepted parts
- Repository finalization complete: `Yes`
- Applicable release/deployment complete or not required: `Not required` this round
- Applicable safe cleanup complete or not required: `No`
- Unresolved blocker: `None`. Follow-ups FU-008 (API-24 rerun and removing the README's Codex-login note, under autobyteus-55) and FU-009 (Ryan's own real-Tavily search) are not part of this ticket
- Successful terminal package eligible for return: `No`
- Terminal package sent to the Solution Designer: `No` (a `Blocked` message is sent)
