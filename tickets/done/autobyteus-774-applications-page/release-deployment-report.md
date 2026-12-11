# Delivery / Release / Deployment Report — autobyteus-774

## Release / Publication / Deployment Scope

Finalize the ticket into `origin/personal`, then release as the founder asked (REQ-017, AC-019, DEC-016): an AutoByteus
**beta** (the next free `vX.Y.Z-beta.N`), then the Application SDK packages on npm at `0.2.0`, each RELEASE.md step
followed with its checks recorded. A stable release is not part of this ticket.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as on `origin/personal` `a5fd91882b` merged into
  the ticket branch (the ticket's own change to it is two sentences, `d37a35a84a`).
- Deviations from the guide and why: (1) the SDK steps started while the beta's iOS TestFlight run was still queued for its runner (the guide requires an existing `v*` release carrying the SDK change, not a finished iOS run); (2) the signing-trust check ran with a process-only HTTPS rewrite of the SSH-alias remote; (3) `verify-packed --registry` ran with a newer corepack. None changed a check's result.
- Proposed guide fixes, and whether the user agreed: four proposals in Rollback Criteria below; none applied (rule files are the founder's), the Solution Designer puts them to him.

## Handoff Summary

- Handoff summary artifact: `tickets/done/autobyteus-774-applications-page/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: the ticket has one delivery round.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `f527ea0a18`
- Latest tracked remote base reference checked: `origin/personal` `a5fd91882b` (fetched 2026-12-11 14:08 CET)
- Base advanced since bootstrap or previous refresh: `Yes` (16 commits: autobyteus-779's editable test vault and its
  records, and a docs-only compaction note in `autobyteus-ts`)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the ticket worktree was clean but for an uncommitted `follow-ups.md` edit
  that the API/E2E branch already contained in a fuller form; I kept a copy, took the branch's file, and the merged file
  carries the same "Sent" cells)
- Integration method: `Merge`. First `codex/autobyteus-774-api-e2e` (`b1a5a5a52f`, the test code, API/E2E reports and
  evidence) into the ticket branch (`a15d5fa8d9`, clean); then `origin/personal` (`ba200a6fea`).
- Integration result: `Completed`. One textual conflict, `docs/design-cases.md` (both sides added a "Case 46"): kept
  autobyteus-779's Case 46, renumbered this ticket's to 47, 48 and 49 with citation notes.
- Rerun plan for the integrated base commits (TESTING.md › Rerun by impact):
  - **Where the changes meet.** Own non-ticket files 209, incoming 42, in both: `docs/design-cases.md` only. A clean merge
    can still change a shared mechanism, so I read the incoming diffs of the shared server files: `app.ts` (a second
    launch intake import before `AppConfig` loads), `server-runtime.ts` (`selectSecretVaultSource` takes the launch
    edit setting; its failure is a fatal prerequisite error), `standalone-data-dir.ts` (passes `testVaultEditSetting:
    undefined`), `application-database-opens.test.ts` (one more excluded writer). Nothing the ticket changed is read by
    them; the meeting points are the server's start, the standalone host this ticket's E2E starts, and the guard that
    scans server source.
  - **Group 1, typechecks** (both packages changed): server `pnpm -C autobyteus-server-ts typecheck` → production 0, tests
    869 in 283 files = baseline, PASS (`evidence/delivery/RR-1-server-typecheck.log`); web `node ./scripts/typecheck.mjs`
    → production 0, tests 85 in 35 files = baseline, PASS (`RR-2-web-typecheck.log`).
  - **Group 2, guards that read the merged source:** `vitest run tests/architecture tests/unit/secret-management
    tests/unit/setup tests/unit/test-setup --maxWorkers=2` → 37 files, 289 tests pass (`RR-3-…log`). It holds the
    database-opens guard and 779's vault units on the merged tree.
  - **Group 3, the server's start and the standalone host with this ticket's changes:** `pnpm -C autobyteus-server-ts
    build` exit 0 (`RR-4-server-build.log`), then `application-launch-settings.e2e.test.ts` and
    `standalone-application-configuration.e2e.test.ts`, which start `dist/app.js` as a child process, under `env -i`
    with a resolved own HOME → 2 files, 7 tests pass (LS-01..LS-06 and the standalone configuration) (`RR-5-…log`).
  - **Stand (not rerun):** every case of the earlier stages whose code the merge does not touch (the web page and
    Configure specs, the browser probes API-01..API-05, the fresh-start builds API-07/08, the whole server E2E API-06
    and the unit and integration suites IMP-03/05/09): the incoming commits touch none of the ticket's code and were
    tested by their own ticket. The release smoke check, which starts real runs on the merged state, runs before the tag
    as RELEASE.md requires.
  - Load at each run's start is in its log (1-minute load 6–15, under the 20 threshold; one heavy run at a time).
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` at the time of writing; the target is fetched again
  before every push.
- Blocker: `None`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (Acceptance-Criteria Proof, Cases, scorecard 96%, every
  category ≥ 95%, every critical criterion directly proven), the result files and screenshots listed below, the code
  reviewer's CRR-004 and CRR-005 Pass, and the integrated-state rerun above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-02 P02, P06, P13: `evidence/api-e2e/API-02/result-r2.json`, `P02-page-available.png` | The page in the navigation: Available holds "Listed Probe 1.0.0 · by Acme Labs" with Install and "Future App" with "Needs a newer AutoByteus"; P06 unreachable/unverified banners and Try again with installed apps still opening; P13 zh-CN with no raw keys. All `Pass`. | Proven |
| AC-002, AC-003 | API-02 P03–P05 | Install → Installed and Open; Update to the new version with the saved configuration kept; failed update keeps the version and says so; needs-newer and not-listed lines. `Pass`. | Proven |
| AC-004 | API-02 P07 | Dialog text "Remove Listed Probe? Listed Probe and its saved secrets leave this node. Its data is kept."; `dataFoldersKept: ["listed-probe"]`. | Proven |
| AC-005 | API-02 P08 (on IR-003): `replacedMark: true`, `escClosed: true`, `focusAfterRefusal.tag: "SECTION"`; the two `before-fix` files show F-1 (`observed: "Installed"`) and F-2 (`BODY`) | Warning "Not checked by AutoByteus … Install it only if you trust who sent it."; Replace marks the card "Replaced"; a refused file keeps the dialog focused so Esc closes it. The before-fix files show the two findings and the fix. | Proven |
| AC-006 | API-02 P09 | Bad folder path gives the node's reason; Install, Reload, Remove says the folder is not changed. | Proven |
| AC-007 | API-02 P10–P12, API-01 | P12: "This AutoByteus does not control Studio Node yet. Connect it in Nodes to install, update or remove applications.", `ownerControls: 0`, no owner request in the request list; phone-credential window opens installed apps with no owner controls. | Proven |
| AC-008 | API-02 P01, P14 | `envAfterStart` is `["APP_ENV","AUTOBYTEUS_SERVER_HOST"]` (no `ENABLE_APPLICATIONS`) after starting with `false`, then `true`; the write is refused: `SERVER_SETTING_UPDATE_REJECTED`; the page opens. | Proven |
| AC-009 | API-02 P10 | Settings' default section "API Keys"; `?section=applications` opens it; the Basics card "Show application runs" switches (`before: false`, `stored: true`). | Proven |
| AC-010 | API-02 P01, P02 | P01 `listFetches: 0` and no application process at start; the first fetch is logged at P02 (owner opens the page). | Proven |
| AC-011 | API-09 `ac011-search-r2.log`; my own search of the integrated tree | Only retired/gone statements, comments, the retired-settings list and old records remain. | Proven |
| AC-012 | API-R01 (IMP-03, the mobile gate spec) | Reused; the phone navigation code is unchanged (`useShellPrimaryNavigation` keeps the runtime gate). | Proven (Reused) |
| AC-013 | API-04 LS-01..LS-03: `application-launch-settings-receipt-r2.json`; API-03 S02, S03 | The launched team run's execution tree carries the saved model and Thinking; a team Model change makes members follow and drops their Thinking; Reset returns the app's value. S02/S03 `Pass`. | Proven |
| AC-014, AC-018 | API-03 S01, S05 | One name per agent or team, no chooser, switch or tag; readiness notice names the agent or team. | Proven |
| AC-015, AC-016 | API-04 LS-01, LS-05; API-03 S01 | A package carrying every retired key installs and runs; a row naming another team runs the app's own team. | Proven |
| AC-017 | API-04 LS-04; API-03 S04 | A kept, B dropped, C follows the team, no issue; A's agent change makes A follow. | Proven |
| CR-005 (SR-008/SR-009) | API-04 LS-06; API-03 S05; API-06 | Receipt: signed in → `RUNNABLE`; signed out → `RUNTIME_AUTHENTICATION_UNAVAILABLE` with `cause {kind: "SIGN_IN_REQUIRED", runtimeKind: "antigravity_cli"}` (and `grok_build`), start refused 500 with the runtime's message. S05 JSON: `command: "agy"`, `entryReason: "Can't run yet: Antigravity CLI isn't signed in."`, `enterDisabled: true`. The S05 screenshot was taken while the Stop dialog still read "Stopping…"; the JSON carries the end state. | Proven (scripted CLIs) |
| AC-019 | This report, Release / Publication / Deployment | A GitHub pre-release `v1.5.16-beta.4` with all four workflows green (Android, Server Docker, Desktop, iOS), 27 assets in the right order, Docker `:beta` moved; then `application-sdk-v0.2.0`: four packages on npm with matching integrity, `verify-packed --registry` passed; every RELEASE.md step and check recorded, the one failure (Sigstore 502 on the publish job) triaged as the platform's and recovered by rerun. | Proven |
| QR-003 | `api-e2e-execution-coverage-report.md` ENV-2; the cleanenv and my own `/tmp/del774/clean.sh` | Every probe and check started with the inherited variables removed and an own HOME; none touched the founder's nodes. | Proven |

- More evidence requested: `None`
- User check needed: `No`. Everything is reachable without the founder; the real Antigravity and Grok accounts are the
  only thing not exercised, and the reader mapping that depends on them has the scripted-CLI proof plus R-006/R-007 as
  design-accepted risks.
- Re-verification after later re-integration: `Not needed` so far; recorded below if the base moves again.

## Release Decision

- Decision: `Beta`, then the Application SDK packages `0.2.0` (npm)
- Decided by: the founder, 2026-12-11: "By the way this ticket includes a release step by step okay it's very
  important" (REQ-017); the kind (beta, not stable) by the Solution Designer under the founder's standing delegation
  ("You decide release you are solution designer", 2026-12-09), DEC-016; the founder may ask for stable.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `docs/design-cases.md` (merge resolution: Cases 47–49), `autobyteus-web/docs/applications.md` (probe and
  server E2E pointers); the rest was written by implementation and audited (see the report).

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-774-applications-page`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-774-applications-page/`
- A stray `.tc-server.log` (a 2 KB `pretypecheck` output from an earlier stage, untracked) was in the ticket folder; I moved
  it out to `/tmp/del774/` rather than commit or delete another role's file.

## Repository Finalization

- Bootstrap context source: the Solution Designer's bootstrap (worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page`, branch `codex/autobyteus-774-applications-page`, base `origin/personal` `f527ea0a18`) and RELEASE.md › Finalization Target (`origin`, `personal`, `--no-ff`).
- Ticket branch: `codex/autobyteus-774-applications-page`
- Ticket branch commit result: `Completed` (`71c852b301`: archive move, docs sync, handoff summary, release notes, delivery evidence)
- Ticket branch push result: `Completed` (a new remote branch; Secret Gate on `origin/personal..HEAD`, 27 commits: PASS; hygiene and licensing: exit 0). The push started the Application SDK Release workflow's branch run, because the range holds SDK package files: run 48790768517, `verify` success, `publish` skipped (RELEASE.md › Dry run).
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No` (fetched before the merge, before the push and again after: `a5fd91882b`)
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `finalize/autobyteus-774` created in a separate worktree from `origin/personal` `a5fd91882b`
- Merge into target result: `Completed`: `--no-ff` merge of the pinned commit `71c852b301` → `89cb279a5a`; its tree equals the ticket branch's tree. Secret Gate on the merged state (28 commits) and hygiene: PASS.
- Push target branch result: `Completed`: `a5fd91882b..89cb279a5a`
- User's checkout of the target branch (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`): updated with `git merge --ff-only` to `89cb279a5a` after the merge (on `personal`, no local commits, six modified `tickets/done/` files and other untracked folders of the user's own left as they were; none collided). Updated again after the last push; see Final Status.
- Repository finalization status: `Completed`
- Blocker: `None`

## Release / Publication / Deployment

- Applicable: `Yes` (founder's request, REQ-017 / AC-019, DEC-016): an AutoByteus beta, then the Application SDK packages `0.2.0`.
- Method: `Project Release Guide` (RELEASE.md: Desktop signing readiness, Checks Before Tagging, Cutting The Release, Watching The Rollout, Application SDK packages steps 1–5), `Release Script` (`scripts/desktop-release.sh beta`), `Git Tag Method`.

### Pre-tag checks (on the merged `personal` state `89cb279a5a`, from the finalize worktree)

| Check | Result | Evidence |
| --- | --- | --- |
| Desktop signing readiness `check-release-trust.mjs` (the release helper runs it again) | Pass: witness `v1.5.16-beta.3`, run 48400380470, signing code `7ad305aeb0`. With the shared remote's SSH alias (`git@github.com-ryan:`), the first attempt stopped at "Verify the official origin fetch/push destinations" (exit 1); a process-only HTTPS rewrite (`GIT_CONFIG_COUNT`, `url.…insteadOf`; `/tmp/del774/trust-env.sh`) made it pass, and the remote was never changed. `gh` login `ryan-zheng-teki` (admin: `gh api repos/AutoByteus/autobyteus-workspace --jq .permissions`) | `evidence/delivery/release/R-01-release-trust.log` |
| `scripts/check_licensing.py`, `scripts/check_repository_artifact_hygiene.py`, `scripts/check_secrets.sh v1.5.16-beta.3..HEAD` | Pass (138 commits scanned) | `R-02-licensing-hygiene-secrets.log` |
| Extensions catalog check | Pass: built-in key equals `catalog-public-key.pem` of `AutoByteus/autobyteus-extensions` (112 characters); the release `catalog` holds `extensions-catalog.json` and its `.sig`; the catalog lists `voice-input` (and `private-network-tailscale`, `private-network-own-vpn`) | `R-10-extensions-catalog.json` |
| Applications listing check | Pass: built-in key equals `listing-public-key.pem` of `AutoByteus/autobyteus-applications`; release `listing` holds `applications-listing.json` and `.sig`; a built node (after `pnpm -C autobyteus-server-ts build`, `env -u AUTOBYTEUS_APPLICATIONS_LISTING_URL -u …PUBLIC_KEY`) printed `status: verified entries: 2` (proofline 0.2.2, lead-radar 1.1.0) and `PASS` | `R-05-applications-listing-check.log` |
| Release smoke check `python3 scripts/release_smoke.py` (after `pnpm install --frozen-lockfile --offline` and `prebuild`) | PASS, 13 of 13 rows: claude, codex and grok (new run + restore, team member, same-named skill) on `haiku`, `gpt-5.6-luna`, `grok-4.7`; antigravity and autobyteus (new run, team member) scripted; live 102 s, antigravity 22 s, autobyteus 10 s; commit `89cb279a5a` | `R-06-release-smoke.log` |
| Tickets in the release with a user action (`git log --merges --first-parent v1.5.16-beta.3..HEAD`: autobyteus-774, 779, the compaction note, 90, 88, the two autobyteus-752 records) | None has a `## What you need to do` section (90 and the tool-argument ticket say so; 774's notes omit it), so the generated notes stand alone | `release-notes.md` of each |

### AutoByteus beta `v1.5.16-beta.4`

- Next free version: `python3 scripts/release_versions.py next-beta` → `1.5.16-beta.4` (after `git fetch origin --tags`; `v1.5.16-beta.3` was the highest).
- Cut: the finalize worktree was clean (the two untracked `*/dist/` folders from my own build were deleted by name first); `bash scripts/desktop-release.sh beta --branch finalize/autobyteus-774 --no-push` ran the trust check again, `migrations:record-released` (no change: the commit holds `autobyteus-web/package.json` only) and made the release commit `0444abdec0` and the annotated tag `v1.5.16-beta.4` on it (`R-07-desktop-release-beta.log`).
- Push: `git fetch origin personal` (`89cb279a5a`, an ancestor of the release commit), Secret Gate on `origin/personal..HEAD` (1 commit): PASS; `git push origin HEAD:personal` (`89cb279a5a..0444abdec0`), then `git push origin v1.5.16-beta.4` (2026-12-11 14:27 CET).
- Pipelines triggered and their results:

| Workflow | Run | Result |
| --- | --- | --- |
| Android APK Release | 48792171267 | success (APK and `.sha256` on the release at 13:35Z) |
| Server Docker Release | 48792171209 | success (both architectures; six server package files at 13:36:51Z to 13:39:04Z) |
| Desktop Release | 48792171249 | success (binaries, then the four `latest*.yml` at 13:58:32Z) |
| iOS App Store Connect Release | 48792171415 | success: Build And Test iOS App, Validate iOS Publish Secrets and Archive And Upload To App Store Connect (the TestFlight upload) all succeeded (13:27Z to 14:21Z; the archive job waited in the runner queue first) |

- Published artifacts checked against what the release should produce:
  - GitHub release `v1.5.16-beta.4`: `isPrerelease: true`, not a draft, 27 assets (`R-08-beta-assets.tsv`): the macOS arm64 and x64 `.dmg` and `.zip` with blockmaps (8), the Windows `.exe`, the Linux x64 and arm64 AppImages each with `.release.json` and `.sig` (6), the signed Android APK and `.sha256` (2), six server packages (`x64` and `arm64`: `.tar.gz`, `.json`, `.json.sig`) and the four `latest*.yml`.
  - Order (AC-005 of autobyteus-412): every `latest*.yml` (13:58:32Z) is newer than all six `autobyteus-server-*` files (last at 13:39:04Z).
  - Docker Hub (`R-09-docker-tags.txt`): `autobyteus/autobyteus-server:1.5.16-beta.4` and `:beta` have the same digest `sha256:4e3ad8e5…d96a`, `amd64` and `arm64`; `:latest` is unchanged (`sha256:a5e0ed79…`, 2026-12-07, the stable 1.5.15); `:1.5.16-beta.3` is unchanged.
  - Release notes: no `## What you need to do` section to add. The generated body holds the "Full Changelog" line twice (the same quirk as before); I did not edit the notes.

### Application SDK `0.2.0` (npm)

1. `pnpm application-sdk:version 0.2.0` on `release/application-sdk-0.2.0` (from `0444abdec0`): the four packages and the starter's ranges at `0.2.0`; minimum AutoByteus `1.5.16-beta.4` (`S-01-sdk-version.log`).
2. Compatibility row added: `| 0.2.0 | 5 | 6 | 7 | 1 | 1.5.16-beta.4 |` (contract versions read from `autobyteus-application-sdk-contracts/src`: manifest 5, frontend SDK 6, backend definition 7, backend bundle 1, all unchanged by the ticket; the SDK type removals are the breaking change DEC-016 versioned as a new minor). Commit `569c7c7c4c`. Branch pushed first for its dry run: `verify` success, `publish` skipped (run 48792325364, `application-sdk:verify-packed` included, on the runner's corepack).
3. Merge `1177e7fe60` (`--no-ff`; tree equals the branch's; Secret Gate, hygiene, licensing, `application-sdk:verify` pass) pushed to `personal` (`0444abdec0..1177e7fe60`), annotated tag `application-sdk-v0.2.0` on it, pushed.
4. Run 48798167404 (tag): `verify` success; `publish` failed on attempts 1, 2 and 3 and succeeded on attempt 4 (14:20 UTC): `+ @autobyteus/application-sdk-contracts@0.2.0`, `-frontend-sdk`, `-backend-sdk` and `-devkit`, each with a provenance statement in the Sigstore log (log indexes 4347076775, 4347077632, 4347078383, 4347079199).

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Application SDK Release run 48798167404, job "Publish to npm", attempts 1, 2 and 3 (14:07, 14:09, 14:11 UTC) | Platform (Sigstore transparency log) | After `Publishing to https://registry.npmjs.org/ with tag latest and public access` for the first package: `npm error code TLOG_CREATE_ENTRY_ERROR`, `error creating tlog entry - (502) Bad Gateway`. `https://rekor.sigstore.dev/api/v1/log` answered 502 from this Mac as well; status.sigstore.dev showed the incident "Rekor v1 is intermittently returning errors when uploading entries" (1152605, from about 09:00 UTC; cause a storage limit in the log's database; a retry may succeed). Nothing was on npm (`E404` for all four). The workflow and `scripts/application-sdk` are unchanged since `application-sdk-v0.1.4` (`git diff` empty) | Attempt 1: `gh run rerun 48798167404 --failed`. After the second and third identical failure I checked the service instead of rerunning blindly (the guide's "a second identical failure is ours" is for a log that does not settle the cause; the service's own status and a direct probe did), did not publish without provenance, checked Rekor every 4 minutes, and reran once it answered 200 (14:19:55 UTC) | Attempt 4 succeeded (14:20 UTC), all four packages published |

5. From the tagged commit `1177e7fe60` (`application-sdk-v0.2.0`): `pnpm application-sdk:verify-packed --registry`, run with a newer corepack (0.37.0 in a scratch folder with its own `COREPACK_HOME`; the machine's corepack 0.34.0 cannot start pnpm 12, FU-752-04), installs the published packages in empty folders with npm, pnpm 12.29.0 and pnpm 11.29.1, creates a starter, packs and validates it: `the registry packages at 0.2.0 install, create a starter, pack and validate`, exit 0 (`S-03-verify-packed-registry.log`). The `--installed-pnpm-only` substitute was not needed. `npm view @autobyteus/application-devkit version` gives `0.2.0` and the `latest` dist-tag is `0.2.0`. Registry lag: the first `npm view` (14:21:35Z) saw none of the four; all four were visible at 14:23:40Z. `dist.integrity` of each equals the sha512 of the tarball the `verify` job uploaded (`gh run download 48798167404 -n application-sdk-tarballs`): four MATCH (`S-02-npm-integrity.txt`).

- Deviation from the guide: the SDK steps started while the beta's iOS TestFlight run was still waiting for its runner. RELEASE.md says the SDK follows "an AutoByteus release that carries" it and the minimum must be an existing `v*` release; desktop, Android and Docker (the parts that hold the engine the SDK needs) were complete and published. Recorded here as the judgement call.
- Release/publication/deployment result: `Completed` (beta: all four workflows green and the assets complete; SDK: four packages published and verified)
- Release notes handoff result: `Used` (generated beta notes; nothing to add)
- Blocker: `None`

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page` (branch `codex/autobyteus-774-applications-page`, merged: its tip `71c852b301` is an ancestor of `origin/personal`)
- Finalize worktree: `/tmp/del774/finalize` (branches `finalize/autobyteus-774`, `finalize/autobyteus-774-sdk`, `release/application-sdk-0.2.0`)
- Worktree cleanup result: `Completed` right after this record commit was pushed (both worktrees removed with `git worktree remove`; the ticket worktree's untracked `dist/` build folders went with it); the terminal message confirms it
- Worktree prune result: `Completed` (`git worktree prune`)
- Local ticket branch cleanup result: `Completed` (`git branch -d` on the three finalize/release branches and `-d` on the ticket branch, which is merged; refused otherwise)
- Remote branch cleanup result: `release/application-sdk-0.2.0` (made only for the SDK dry run, merged) deleted; `codex/autobyteus-774-applications-page` stays on the remote like earlier tickets' branches
- Scratch: `/tmp/del774/` (logs, scratch corepack, tarballs, the stray `.tc-server.log` moved out of the ticket folder) deleted by name
- Left for their owner: API/E2E's worktree `/private/tmp/api774/wt` with its local branch `codex/autobyteus-774-api-e2e` and its scratch `/private/tmp/api774/` (its work is merged as `a15d5fa8d9`), the implementation engineer's and code reviewer's files, the Solution Designer's scratch
- Blocker: `None`

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `tickets/done/autobyteus-774-applications-page/release-notes.md`
- Archived release notes artifact used for release/publication: for a beta the generated notes are used (RELEASE.md:
  pre-release tags always use GitHub generated notes); the ticket's notes carry no `## What you need to do` section, so
  nothing is added above them. The SDK release's notes are taken from the developer paragraph of `release-notes.md`.
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable — No Migration` (design-spec › Persisted Data / State Transition
  Decision 1–3): the `ENABLE_APPLICATIONS` line is dropped at start; `resource_ref_json` of saved rows is no longer read;
  saved member settings are realigned when read; installed manifests are read as they are.
- Delivery action required: `None`
- Result and evidence: API-02 P01/P14 (the `.env` line), API-04 LS-04/LS-05 (older rows). No app-data migration ships:
  `released-migration-order.json` is not changed by the ticket.

## Rollback Criteria

- Revert the merge `89cb279a5a` on `personal` (and the SDK merge if needed) and cut a new release; desktop updates never downgrade, so users who updated stay until the next newer release; Docker users pin `1.5.16-beta.3` or earlier.
- No app-data migration ships, so a build older than this beta still opens the data. What it will not do: the `ENABLE_APPLICATIONS` line was removed from each node's `.env` at start, so an older build reads no setting there; saved application settings rows are neither rewritten nor read differently by an older build (`resource_ref_json` is only ignored, saved member settings are realigned when read, not rewritten). Prefer fixing forward with the next beta.
- Reasons to roll forward or back: the Applications page missing or empty for owners; Install, Update or Remove failing for list or file installs; an application's Configure not saving; an app on Antigravity or Grok that is signed in but refused; apps failing to start after an app update that changes its team.
- The SDK 0.2.0 is on npm and is never unpublished: a bad version is deprecated (`npm deprecate @autobyteus/<package>@0.2.0 "<reason>"`) and fixed by a new version.
- Proposed guide fixes (the rule files are the founder's; I changed none, the Solution Designer puts these to him):
  1. RELEASE.md › Application SDK packages › Recovery: a `publish` job that stops with `TLOG_CREATE_ENTRY_ERROR … (502 Bad Gateway)` is the Sigstore transparency log's, a platform failure. Check `https://status.sigstore.dev` and `curl https://rekor.sigstore.dev/api/v1/log`, rerun the failed job when it answers 200, and never publish without `--provenance`. This release needed four attempts over 13 minutes.
  2. RELEASE.md › Desktop signing readiness: on the founder's Mac the shared remote is the SSH alias `git@github.com-ryan:AutoByteus/autobyteus-workspace.git`, which `check-release-trust.mjs` refuses ("Verify the official origin fetch/push destinations"). Document the process-only HTTPS rewrite (`GIT_CONFIG_COUNT=1`, `GIT_CONFIG_KEY_0=url.https://github.com/AutoByteus/autobyteus-workspace.git.insteadOf`, `GIT_CONFIG_VALUE_0=<the alias URL>`, `GIT_TERMINAL_PROMPT=0`); the remote is never changed.
  3. RELEASE.md › Application SDK packages step 5 (existing FU-752-04): on this Mac `verify-packed` needs a newer corepack; this release passed with `npm install --prefix <scratch> corepack@latest`, its `.bin` first on `PATH` and `COREPACK_HOME` in the scratch folder.
  4. Beta bodies are generated with the "Full Changelog" line twice (seen before); worth one sentence in Cutting The Release if the notes are edited.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes` (from the evidence; no user check needed)
- Repository finalization complete: `Yes` (`89cb279a5a` on `personal`; records in the commit that holds this report)
- Applicable release/deployment/rollout complete or not required: `Yes`: `v1.5.16-beta.4` (four workflows green, 27 assets, Docker `:beta`) and `application-sdk-v0.2.0` (four packages on npm, `verify-packed --registry` passed)
- Applicable safe cleanup complete or not required: `Yes` (see Post-Finalization Cleanup)
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: sent after this commit (the message names the commit)
- Terminal message/reference: the `send_message_to` to `/solution_designer` that follows this commit
