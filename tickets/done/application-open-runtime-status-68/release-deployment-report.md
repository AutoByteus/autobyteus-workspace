# Delivery / Release / Deployment Report: autobyteus-68

`T/` = this ticket folder, `tickets/done/application-open-runtime-status-68/`. Times are UTC.

## Release / Publication / Deployment Scope

Finalization into `origin/personal` and the beta `v1.5.22-beta.6`. No stable release, no deployment, no application SDK publish.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `31fc108e61`; test rules `TESTING.md` at `adc175d3dd`
- Deviations from the guide and why: the ticket branch is `fix/autobyteus-68-application-open-runtime-status` (recorded at bootstrap), not `codex/…`. Nothing else
- Proposed guide fixes: None

## Handoff Summary

- Handoff summary artifact: `T/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `T/delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `aae0b37b50`
- Latest tracked remote base reference checked: `origin/personal` `33dec7665f`
- Base advanced since bootstrap: `Yes` (API/E2E had seen `a76b79f826`; it moved again before delivery)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the validated state was committed, HEAD `618dea13f9`)
- Integration method: `Merge` (`fabec34e9b`)
- Integration result: `Completed`. One conflict, `docs/design-cases.md`: both sides had added a Case 92. By the file's own rule the later-merged case took the next free number (94) and names its old one; its text is unchanged
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` (`origin/personal` was unchanged at every later fetch until this delivery's own pushes)

### Rerun plan for the integrated base commits

Validated commit before the merge: `618dea13f9` (merge base `aae0b37b50`). Merged: `fabec34e9b`. Own: 63 files outside `tickets/`; incoming: 164; both: `TEST-CATALOG.md`, SDK contracts `src/index.ts`, two module documents, `mobile-shell-probe.mjs`, `docs/design-cases.md`. No lockfile or dependency change.

| Group | What ran | Result | Evidence (`T/evidence/delivery/`) |
| --- | --- | --- | --- |
| 1. Cheap gates | licensing, artifact hygiene, `check:test-catalog`, `check:module-cycles` (target and base `33dec7665f`, HEAD `fabec34e9b`; no new reciprocal folder pair, no finding), `check:contract-dist`; server and web `typecheck`; `codegen` through `web-generated-graphql-current` | Pass; typecheck test errors equal the baselines | `DEL-01`, `DEL-02` |
| 2. Both sides and the conflict | SDK contracts tests (`src/index.ts`); the phone probe's application cases (shared `mobile-shell-probe.mjs`); `design-cases.md` has no test | 32/32; see group 3 | `DEL-04`, `DEL-06` |
| 3. Ticket's tests over incoming code (bundle provider and manifest, `applicationStore`, application host) | application-platform unit and picked-model-save; `application-framework-boundaries`; 12 built-server application e2e files; 4 web specs; browser probe `application-setup-without-default-runtime`; phone `MSP-68`, `781`, `789`, `86` | Pass (42/42 e2e; phone cases pass) | `DEL-03` to `DEL-06`, `DEL-09` |
| 4. Incoming tests over ticket code | `brief-studio-imported-package` integration; `team-stream-clients-wait-for-connected`; 3 web specs; browser probe `application-name-language`; phone `MSP-1001`, `986` | Pass, apart from the notes below | `DEL-03`, `DEL-04`, `DEL-06`, `DEL-07`, `DEL-09` |

- Server unit, architecture and integration: 20 files, 196/196. Web specs: 7 files, 52/52, and `ApplicationRequiredExtensionsNotice.spec.ts` 7/7 after the comment edit.
- Phone: 26 of 27 passed; `MSP-986-9` (a tap on an earlier page's computer picture) missed once and passed alone (`DEL-07`). This ticket changes no viewer code; autobyteus-1001 recorded the same miss.
- Both browser probes failed their first run (`DEL-08`): the Nuxt dev server optimized the base's new dependencies and reloaded the page during the setup probe (all 7 cases had passed; FU-005), and the name-language probe needed `--browser-executable` because Playwright's own browser is not installed here. Both pass on the second run (`DEL-09`).
- Everything else stands with the commit it passed on.
- Post-integration verification result: `Passed`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's proof table and cases (API-REV-001, final confidence 96%, every category at least 95%), the files below opened by delivery, and the rerun above

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-68-14, API-68-20 (`timing-branch.json`, `timing-base.json`) | tap to page 231 / 247 / 243 ms with a runtime answering at once, after 3 s, never; base never reaches the page for the last two | Proven |
| AC-002 | API-68-15, API-68-20; rerun `DEL-09` | Enter on 6–10 ms after the setup shows | Proven |
| AC-003 | API-68-21 screenshots 1, 3, 9 and journal; API-68-12; rerun `DEL-05` | the signed-out sentence in the chat, `Failed` at both agents in Agent activity, then the same conversation answers (`"same":true`) | Proven |
| AC-004 | API-68-06, 14, 17; rerun `DEL-06`, `DEL-09` | a broken saved choice still shows "Not set up" | Proven |
| AC-005 | API-68-10 branch and base logs; rerun `DEL-05` | branch passes with 0 programs and 0 model lists; base fails the same test | Proven |
| AC-006 | API-68-11 branch and base logs; rerun `DEL-05` | the plain sentence, server answering; base shows paths | Proven |
| AC-007 | `application-model-no-longer-offered-built-server` (2 tests); rerun `DEL-05` | agent and team member | Proven |
| AC-008 | API-68-13; rerun `DEL-05` | standalone start ends with the sign-in reason | Proven |
| AC-009 | API-68-20 | the before/after table in the execution report matches the JSON files | Proven |
| AC-010 | API-68-04, 15; rerun `DEL-04`, `DEL-09` | saved-choice notice in both languages | Proven |
| AC-011 | API-68-14 screenshot `MSP-68-2-list-signed-out` | "Phone Signed Out" has no "Not set up"; only the broken one has | Proven |

- More evidence requested: None
- User check needed: `No` (the requirements' Delivery Conditions say the user's own test is not a condition)
- Accepted unverified risks (`DEC-*`): None
- Not tested: Windows; a model on a real account and the ChatGPT browser sign-in; the desktop app's native compile and packaging on this host
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Beta`
- Decided by: the requirements' Delivery Conditions ("a beta release afterwards (the user's standing rule for tickets that change AutoByteus). A stable release is not asked for."); the user, 2026-12-24: "after every ticket we need to release"
- The beta also carries what `personal` gained since `v1.5.22-beta.5`: autobyteus-1001, 1005 and 827. autobyteus-1001 was finalized without its own release ("No release without the user's word"); by `RELEASE.md` its change ships with the next release, and it asks users to update the computer and every node together
- Application SDK: not published. This ticket removes an optional field no application needs; it ships with the next SDK version. autobyteus-1001's `translations` is not in a published SDK either

## Docs Sync Result

- Docs sync artifact: `T/docs-sync-report.md`
- Docs sync result: `Updated` (`42fba5a5e4`: CR-001's three texts)

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/application-open-runtime-status-68/`

## Version / Tag / Release Commit

- Version `1.5.22-beta.6`; release commit `db7a7106bc` (only `autobyteus-web/package.json`; no new app-data migration); annotated tag `v1.5.22-beta.6`, pushed 14:14

## Repository Finalization

- Bootstrap context source: investigation notes and `handoff-solution-design.md`; target `origin/personal` (`RELEASE.md`)
- Ticket branch commit result: `Completed` (tip `e4a75263f5`)
- Ticket branch push result: `Completed`, for the SDK dry run `RELEASE.md` requires before the merge (run 52535545966, `verify` passed)
- Secret Gate: `origin/personal..HEAD` before the first push, again on the merged state, and `v1.5.22-beta.5..HEAD` before the tag: all PASS
- Target advanced after verification: `No`
- Delivery-owned edits protected before re-integration: `Not needed`
- Target branch update and merge result: `Completed`; `finalize/application-open-runtime-status-68`, merge `b3c93e4486` (`--no-ff`; `HEAD^2` is the ticket tip, same tree)
- Push target branch result: `Completed`; `33dec7665f..b3c93e4486`, then the release commit `b3c93e4486..db7a7106bc`
- `release-application-sdk.yml` `verify` on `personal`: run 52536494716 passed
- User's checkout: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-workspace`: `Updated to db7a7106bc` by `--ff-only --no-overwrite-ignore`; the untracked `.claude/`, `.codex/`, `computer-tools/` and `tickets/linux-electron-invisible-text/` untouched. Fast-forwarded once more after this records commit; the terminal message names that commit
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- Method reference / command: `bash scripts/desktop-release.sh beta --branch finalize/application-open-runtime-status-68 --no-push`, then the two pushes

### Checks before tagging (merged state)

- Signing readiness (`check-release-trust.mjs`), licensing, artifact hygiene, Secret Gate: pass
- Extensions catalog and applications listing: built-in keys equal the repositories', both releases hold their files, a built node verifies the released listing
- Release smoke on `b3c93e4486`: **PASS**, all 15 rows, exit 0, no waiver: Claude 3/3, Codex 3/3, Grok 2.0.31 3/3, Grok 1.0.122 and 2.0.31 with a local model, Antigravity 2/2, AutoByteus 2/2. Models `haiku`, `gpt-5.6-luna`, `grok-4.7`
- Signed-in Grok 2.0.31 turn: exit 0, the one selected test passed, instruction marker present, one successful `list_available_agents`, turn completed, totals equal. Plan headroom complete and at most 80% used before and after; on-demand use did not increase

### Pipelines

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 52538880511 | success, after one rerun of the two macOS builds; updater files up at 15:12 |
| Android APK Release | 52538880647 | success |
| iOS App Store Connect Release | 52538880488 | success at 15:29, after two reruns |
| Server Docker Release | 52538880802 | success |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Desktop: `Build macOS ARM64` (job 162552495371) | Platform | 0 steps; "The job was not acquired by Runner of type hosted even after multiple attempts" | rerun failed jobs, 14:33 | passed |
| Desktop: `Build macOS Intel x64` (job 162552495552) | Platform | the same | the same rerun | passed |
| iOS: `Build And Test iOS App` (job 162552512410) | Platform | the same | rerun failed jobs, 14:33 | passed |
| iOS: `Archive And Upload To App Store Connect` (job 162584230893) | Platform | the same | rerun failed jobs, 15:22 | passed |

The watcher was stopped once by the application restart at 15:15 (the desktop's update to this beta) and once by GitHub API timeouts; the runs were polled again each time.

- Published artifacts checked against what the release should produce: `Pass`: 30 assets with the same set of names as `v1.5.22-beta.5`; both server package signatures and their archive digests; the APK digest; both Linux updater manifests against their AppImages; `latest-mac.yml` and `latest.yml` name `1.5.22-beta.6`; the Windows app's Linux archive parts and whole digest; updater files (15:12) newer than the server files (14:24). Docker `:beta` equals `:1.5.22-beta.6` (amd64, arm64). Docker `:latest` and GitHub "Latest" are still 1.5.21
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Used`: published on `v1.5.22-beta.6` (`T/evidence/delivery/beta-release-body.md`; a doubled "Full Changelog" line of the generated notes was removed)

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-68-application-open-runtime-status`
- Worktree cleanup result: `Completed` (no process ran from it; only ignored build output was left)
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (`fix/autobyteus-68-application-open-runtime-status` at `e4a75263f5` and `finalize/application-open-runtime-status-68` at `db7a7106bc`, both merged into `origin/personal`)
- Remote branch cleanup result: `Completed` (`fix/autobyteus-68-application-open-runtime-status` deleted)
- Temporary folders: the delivery's downloads, probe outputs and release-check folders under `/tmp/a68-delivery` removed

## Release Notes Summary

- Release notes artifact created before verification: `T/release-notes.md` (this ticket's lines)
- Published beta body: `T/evidence/delivery/beta-release-body.md`, put above the generated notes; it also carries autobyteus-1001's and 1005's lines and beta.5's action lines
- Tickets whose "What you need to do" lines were used: autobyteus-1001 and 996 (from beta.5); autobyteus-68 needs no user action

## Deployment Steps

None: no hosted service. Users update through the desktop updater or the launcher.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`
- Delivery action required: `None`

## Verification Checks

- The desktop on this computer updated itself to `v1.5.22-beta.6` and restarted the application at 15:15 (platform notice). No separate check of the change on the installed app was run
- Not checked: the contents of the macOS and Windows installers beyond their build jobs, and the TestFlight build beyond its upload job

## Rollback Criteria

Revert the merge `b3c93e4486` on `personal` and cut a new release; desktop updates never downgrade. This ticket has no data migration. (The beta also carries autobyteus-1001; a node that stays older than it cannot have its applications read by a newer window.)

## Final Status

- Verification complete: `Yes` (from the evidence)
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after this records commit is pushed
- Terminal message/reference: the `Delivery Completed` message to `/solution_designer`
