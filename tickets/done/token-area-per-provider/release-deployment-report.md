# Delivery / Release / Deployment Report: token-area-per-provider (autobyteus-687)

## Release / Publication / Deployment Scope

Finalization into `origin/personal` and one beta release. No stable release and no deployment.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` as of `480382a1bb`
- Deviations from the guide and why: None
- Proposed guide fixes, and whether the user agreed: three, not asked yet. The Secret Gate says "Keep keys out of screenshots". It should also say that a user's own screenshot (names, workspaces, conversations) never becomes ticket evidence in this public repository. The gate cannot find it, and this one got through every stage. Second, for the separate signed-in Grok check: "without inventing a model call count" should say that the count equals the one that Grok reports. Third, API/E2E's row for `TESTING.md` (API-REV-003): a change to usage counting runs the free gated suites, the real Grok versions among them, before the merge

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`, `Updated`
- Delivery revision record: `delivery-revision-record.md`, `DR-004`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `13324d3376`
- Latest tracked remote base reference checked: `480382a1bb`
- Base advanced since the previous refresh: `Yes`. New base commits integrated: `Yes`
- Local checkpoint commit result: `Not needed` (everything was committed)
- Integration method and result: `Merge`, `Completed`: `40308ace20`, now `de68201ebe`
- Private screenshot: `evidence/founder-1.png` was taken out of the 80 unpushed commits. The trees differ only in that file; authors, dates and messages are the same. `evidence/delivery/commit-ids.txt`
- Validated before the merge: `26fecd8ccd` (code `200e79806a`). Own files 403, incoming 723, in both 4: `GLOSSARY.md`, `active-collaboration-root-directory.ts`, `generated/graphql.ts`, `docs/design-cases.md`
- Rerun plan (TESTING.md, "After a base refresh"); output in `evidence/delivery/integrated-reruns.txt`:

| Step | What | Result |
| --- | --- | --- |
| 1 Gates | Both typechecks; `codegen:check` (the types made again equal git's merge); contract dist; licensing; hygiene; test catalog; `check:module-cycles` against `480382a1bb` | Pass. 0 production errors, test errors at the baseline (760, 84). 0 new pairs; 8 review notes, the ones reviewed in CRR-004, accepted |
| 2 In both | Run directory: usage feed, place of a run, message router, Org units on other nodes. GraphQL: web queries, demo coverage | Pass |
| 3 Ticket's tests on incoming files, and 5 test setup (`no-file-shares.ts`, `vitest.config.ts`) | All of the ticket's server unit, migration and integration tests, the architecture tests, the Org migration; `tests/e2e/token-usage`, the startup updates, the scripted Antigravity and Grok runs | Pass |
| 4 Incoming tests on the ticket's files | All unit and integration tests that came in; node access and phone; delegation between two servers | Pass |
| 3 and 4, web | The token area, streaming, run status, queries, localization, and every web spec that came in | 79 files, 618 passed |
| Pages | Live Token tab with a scripted agent; Token Statistics probe, 9 scenarios | Pass |

  Server unit, migration, architecture and integration: 124 files, 1,194 passed. End to end: 23 files, 174 passed. Skipped: `codex-thread-bootstrapper.integration` (needs the real Codex program), two cases of the two-server suite, and the TPS test, which was then run by itself. Contract packages: 33, 41 and 9 passed.
  The TPS test failed twice before it passed, both times by my call: no path to Chrome, then an output folder that existed.
- What stands: the whole server unit and web runs of IR-003, and API-REV-002
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`
- Second refresh, after the founder's word: `674938a23c`, 4 commits (application SDK 0.6.1 version numbers, delivery records), merged in `de3c4eae7c`. No file is changed by both sides, and nothing that this ticket changes reads those numbers. Rerun plan: step 1 only. Frozen install, licensing, hygiene, test catalog, contract dist, module cycles and the Secret Gate: all exit 0. The results above stand

## Verification

- Evidence judged: `Sufficient`, for every criterion except AC-013
- Evidence relied on: the execution report (95%, no category under 93%), the files below, and the reruns above

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-14 `API-11-12-14-e2e.txt`; my app run | RUN-USAGE-E2E-003 passes; three rows with their own tokens, cache hit and cost | `Proven` |
| AC-002 | API-20, API-24 log and pictures; API-13, API-16 | Lead 259K, Team 777K, period 2.59M then 2.85M without a price, equal to the stored rows; the controls fail (13 and 7 tests) | `Proven` |
| AC-003 | API-20 log | Run records before and after the update: "no difference"; same text after a restart | `Proven` |
| AC-004, AC-005 | API-21 log, API-14 | Members add up to the total; a delegated run's later call shows in its member, live | `Proven` |
| AC-006 | API-14; recordings in API-01, API-12 | Each billing kind; for the real programs from recordings | `Proven` |
| AC-007, AC-008, AC-012, AC-028 | API-01, API-11, API-12 | Runs recorded in the handoff; their tests passed again after the merge | `Proven` |
| AC-009, AC-010, AC-011 | API-13, API-20-4, API-22 | Order by cost right both ways; English and Chinese numbers only, in a German browser | `Proven` |
| AC-013 | - | Closed by the founder's acceptance, 2026-12-24. He did not say that he looked at the app himself | `Accepted by the founder` |
| AC-014, AC-015 | API-21 log | Each call once; after the cut connection the page showed the missed usage in 0.2 s | `Proven` |
| AC-016 | API-03, web reruns | Component tests | `Proven` |
| AC-027 | API-23 | 0 key values found; the control finds 9 files | `Proven` |
| AC-029 | API-14 | Two keys apart; renamed, then removed, figures unchanged | `Proven` |

- More evidence requested: None
- User check needed: `Yes`: AC-013 was his to confirm
- What was prepared for him: the desktop app built from the merged code, with made-up runs. Before asking I opened it: `evidence/delivery/founder-check-run.png`, `founder-check-team-live.png`, `founder-check-analytics.png`. $6.96 + $3.60 = $10.56 API cost, and one message raised the Team live. The Claude and Codex rows were written into the sample's database; the Antigravity rows come from a scripted program
- User check reference: his word to the Solution Designer, recorded in the requirements doc (Document Status, AC-013) and in SR-024
- Re-verification after later re-integration: not needed; the second refresh reached nothing of this ticket

## Release Decision

- Decision: `Beta`, one release; no stable release
- Decided by: the founder, 2026-12-24, relayed by the Solution Designer (DEC-031)
- Hold of autobyteus-834 ("held before the file server release"): does not reach this beta. Its AutoByteus part has been out since 1.5.21-beta.4; what is held is the file server program and the extension, which are released from other repositories

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`, `Updated`

## Ticket State Transition

- Ticket moved to `tickets/done/token-area-per-provider`: `Yes`

## Repository Finalization

- Ticket branch: `codex/token-area-per-provider`
- Finalization target: `origin`, `personal`
- Merges into `origin/personal`, 2026-12-24, each with the same tree as the ticket branch and a passing Secret Gate: `5aba31aaea` (the software) and `a2354bba4f` (test fix `8e4290d804`, reviewed in CRR-006, and the Grok document)
- The user's checkout: updated with `--ff-only` after each push; its 53 uncommitted files were left as they were. It is updated once more after the push of this record, to the commit named in the terminal message
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`. Result: `Completed`: **`v1.5.21-beta.6`**, release commit `4ecc58c695` (version, and `20261223_token_usage_earlier_usage_rows` in the order of released migrations)
- Method: `scripts/desktop-release.sh beta --branch finalize/token-area-per-provider --no-push`, then the push of the commit and of the tag

### Checks before tagging, second run, on `a2354bba4f`: all pass

Licensing, hygiene, test catalog, Secret Gate `v1.5.21-beta.5..HEAD`, signing readiness, applications listing with the built node. The extensions catalog was checked in the first run, about an hour earlier. Release smoke: 15 of 15 (Claude `haiku`, Codex `gpt-5.6-luna`, Grok `grok-4.7`, Grok 1.0.116 and 2.0.25 with the local model). Signed-in Grok 2.x turn: 1 passed, `totalEqual` and `callsEqual` true, one successful `list_available_agents`. Grok plan within the rule before and after; on-demand use unchanged. Output: `evidence/delivery/release-checks-and-pipelines.txt`.

### Pipelines

| Pipeline | Run | Result |
| --- | --- | --- |
| Desktop Release | 51682479964 | Success, attempt 1 |
| Server Docker Release | 51682480051 | Success, attempt 1 |
| Android APK Release | 51682479968 | Success, attempt 2 |
| iOS App Store Connect Release | 51682479869 | Success, attempt 4; TestFlight upload 2026-12-25 00:45Z |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Android attempt 1, Build APK | `Platform` | "Could not GET 'https://repo.maven.apache.org/...'. Received status code 429 from server: Too Many Requests" | Failed job rerun | Success |
| iOS attempt 1, implementation checks | `Platform` | "WebContent process took 13.961460 seconds to launch"; then `testTenMinutesReachThePageIntact` passed its 20 s limit. The same test took 3 s in beta.5 and 8 s in beta.3; no iOS source changed | One rerun | The same tests passed |
| iOS attempts 2 and 3, upload | `Platform` | "The job was not acquired by Runner of type hosted even after multiple attempts"; no step ran, nothing was uploaded | Failed job rerun each time | Success |

- Published files: pre-release with 30 assets. All four `latest*.yml` (23:36Z) are newer than the six server files (23:13Z), name this version, and their sizes match the assets. Docker `1.5.21-beta.6` and `:beta` are one digest (`sha256:adb651726f9c`, amd64 and arm64). `:latest` is a different digest, and GitHub's latest release is still `v1.5.20`
- The app on the user's computer updated itself to this version at 2026-12-25 00:20Z and started. I did not look at his data
- Release notes: generated. No ticket in the range has a section for user actions that was not already in beta.4. `release-notes.md` is for the next stable release

### First run of the checks before tagging, on `5aba31aaea`: stopped the release

| Check | Result |
| --- | --- |
| Licensing, hygiene, Secret Gate `v1.5.21-beta.5..HEAD` | Pass |
| Desktop signing readiness | Pass. It refuses this computer's SSH alias of `origin`, so it ran with the plain GitHub address for that one command |
| Extensions catalog; applications listing with the built node | Pass; key equal, `voice-input` listed; listing verified, 2 entries |
| Grok plan before the checks | Within the rule |
| Release smoke | **Fail.** Claude, Codex, signed-in Grok, Grok 1.x, Antigravity and AutoByteus pass. Grok 2.x with the local model: 21 tests of `grok-build-real-versions.e2e.test.ts` fail |
| Signed-in Grok 2.x check | Not run: it uses the same outdated condition and would fail |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Release smoke, Grok 2.x | `Ours`: outdated tests; the product is right | `- "modelCallCount": 0, + "modelCallCount": 2`; `- "noCallCount": true, + "noCallCount": false`. No other difference | To API/E2E (API-REV-003), reviewed in CRR-006 | Fixed: 54 of 54 pass |

- Cause: REQ-030 and AC-028 count the calls that Grok's turn report names (`modelCalls`). The tests and `tests/e2e/helpers/grok-release-turn.ts:32` still require 0. The numbers received equal the calls that each test made.
- Why it was not seen earlier: the implementation handoff lists this file as not run, "needs the founder's approval". It uses the real Grok program with a local model and costs nothing. I took that line over and did not question it before the merge. Evidence: `evidence/delivery/release-smoke-failure.txt`

## Post-Finalization Cleanup

- Ticket worktree `autobyteus-worktrees/token-area-per-provider`: removed
- Local branches `codex/token-area-per-provider` (`ebbfc974f5`) and `finalize/token-area-per-provider` (`4ecc58c695`): removed, both contained in `personal`. Remote `codex/token-area-per-provider`: removed; `git ls-remote --heads` lists none
- The local backup with the old history (and the private screenshot): removed. It was never pushed
- Test copy of the app and my temporary folder: closed and removed
- Kept for autobyteus-937: branch `design/token-area-687` (`d6ade045`) in the `autobyteus-web-design` repository. It had no worktree any more when I looked; I did not remove one

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `release-notes.md`, `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Migration Required` (M-1; it only adds)
- Delivery action required: none on this computer. A node migrates its own data when it first starts a version with this change
- Result and evidence: API-20 and API-24 updated data that 1.5.21-beta.3 had written; run records identical, one row per run. The migration and startup tests passed again on the merged state
- A database made by an earlier build of this branch must be made again. No release has such a build

## Verification Checks

Secret Gate on `origin/personal..HEAD` before the merge: PASS, 79 commits. Pictures are not covered by it, so I looked at each one: all show made-up data, except the screenshot that is now removed. The added text has no name or address of this computer or its network and no e-mail address of the user.

## Rollback Criteria

Revert the merge on `personal`. A user can go back: I started 1.5.21-beta.3 on a copy of updated data. It started without a migration error, went on with a run and counted the new call. It does not show usage made with the newer version.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
