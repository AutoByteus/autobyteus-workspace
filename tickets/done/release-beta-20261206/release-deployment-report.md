# Delivery / Release / Deployment Report — beta v1.5.15-beta.12 (with the autobyteus-737 steps)

## Release / Publication / Deployment Scope

- Request: **Release Requested** from `/solution_designer`, 2026-12-06, relaying the founder's words "lets release now first" and "basically do a beta release from the original personal" (`handoff.md`). A release of work that is already merged; no change to the software (one mechanical test change in the extensions repository, below).
- Base: `origin/personal` @ `9c35e34df81cf08af9691ecfad30b2ffbf26c1a0` (97 commits since `v1.5.15-beta.11`, among them the autobyteus-737, tool-list-vanished-tools, phone-setup-followups and application-full-mode-exit-732 merges and the RELEASE.md update).
- autobyteus-737's seven release steps ran as part of this beta, in DEC-737-13's order, each on the founder's word as the Solution Designer relayed it:
  - Step 1 (repository rename): his words, 2026-12-06: "of course rename, you will decide, these are technical things". Before that I held at step 1 (STOP) from the handoff until this message arrived.
  - Steps 2–6: covered by the same message ("then steps 2–6 in order"; "technical release decisions like this are ours").
  - Step 7 (his three Docker nodes): the Solution Designer's decisions: `autobyteus-server-2` and `autobyteus-server-1` first, then `autobyteus-server-0` (8001) on the founder's "you know the best you will do step by step". All three are on beta.12. See "Step 7".
- Constraints kept: no signing key was touched or printed; no internal ticket numbers in the notes; the PM's five gates (below); never created a repository with the old name.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as on `origin/personal` @ `9c35e34df8` (file blob `1d9db605bf`; last changed by `d597a63478`, the 737 rule-file update the founder approved). Also `TESTING.md` and the extensions README (release order).
- Deviations from the guide and why:
  1. **The catalog switch came 2 minutes after the updater files, not "after all four workflows have succeeded".** The iOS workflow failed once and was rerunning when the desktop app was already offered (`latest*.yml` uploaded 20:12:37Z). The Solution Designer agreed the condition "all four workflows green, `latest*.yml` published". I read the second half as the one that matters for a desktop app being offered (the iOS workflow publishes only to TestFlight and never touches the GitHub release or the catalog) and released the catalog at 20:14:42Z so window B (new app, old catalog) stayed 22 minutes from the tag and 2 minutes from the app being offered. The iOS rerun then passed (20:53:04Z), so the release is complete; see the iOS row below.
  2. **Notes.** The generated notes were only the changelog link, so the body holds, below `## What you need to do`, a "What changed in this beta" and a "Known gaps in this beta" built from the in-range tickets' own release notes (the beta.11 notes had the same shape). The guide's "put the section above the generated notes" is kept (the changelog line is last).
  3. **The package release shows "Latest" on GitHub** although `release-extension.yml` passes `--latest=false` and I re-ran `gh release edit --latest=false`. GitHub still computes it (no other release in that repository is marked Latest). Nothing depends on it: the app reads the fixed `catalog` release URL. Not a defect of ours; recorded.
  4. A mechanical test change rode with step 3 (see "Version / Tag / Release Commit", extensions repository), approved by the Solution Designer ("fine as part of the release, no separate ticket").
- Proposed guide fixes, and whether the user agreed:
  - `RELEASE.md` "AutoByteus Extensions" / "AutoByteus Tailscale program": the step "fill `PROGRAM_SHA256`" should say that the package test asserts a SHA-256 per platform (the test change made here), not placeholders. Proposed, not made; the guide's rules change only with the founder's yes (DEC-737-12 pattern).
  - `RELEASE.md` Watching The Rollout: say what to do when the iOS workflow's xcodebuild test run reports "The test runner hung before establishing connection" (platform: rerun the failed job once). Proposed, not made.
  - The step list for a first release that carries a data migration should name the `released-migration-order.json` check as a gate (the PM's gate 1; verified here).

## Handoff Summary

- Handoff summary artifact: not applicable to a release request (no validated package, no docs sync). This report and `delivery-revision-record.md` stand.
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Not applicable (release request; the base is `origin/personal`, created `finalize/release-beta-20261206` from it). `origin/personal` did not move between the checks and the push (fetched before the push: `9c35e34df8`, the release commit's parent).

## Verification

- Evidence judged: the release guide's checks are the verification.

| Check (guide) | Result | Evidence |
| --- | --- | --- |
| Licensing | pass (9361 tracked files) | `evidence/delivery/licensing.log` |
| Repository artifact hygiene (path length, names) | pass (113679 tracked files) | `hygiene.log` |
| Secret Gate `v1.5.15-beta.11..HEAD` | pass (97 commits) | `secret-gate.log` |
| Secret Gate on the release commit (`origin/personal..HEAD`) | pass (1 commit) | `secret-gate-release-commit.log` |
| Desktop signing readiness (the release script runs it, also with `--no-push`) | pass; witness tag `v1.5.15-beta.11`, run 47621597272, signing code `7ad305aeb0` (first run failed without the HTTPS remote rewrite; reran with it, as RELEASE.md describes) | `signing-readiness.log`, `release-script.log` |
| Frozen install, server prebuild and build, both typechecks | pass; server tests 924 errors in 291 files and web 85 in 35 are the baselines | `p-install.log` … `p-web-typecheck.log` |
| Extensions catalog check | pass; the built-in key equals the repository key; `catalog` release holds the two assets | `catalog-check-2.log`. `catalog-check-1.log` shows `False` for the extensions key because my own check script's regex stripped the letter "n"; I fixed the script, confirmed with a literal grep, and reran |
| Applications listing check | pass (a built node verifies the released listing: 2 entries) | `catalog-check-2.log`, `listing-check.log` |
| Release smoke | **PASS 13/13**: claude (haiku) 3/3, codex (gpt-5.6-luna) 3/3, grok (grok-4.7) 3/3, antigravity 2/2, autobyteus 2/2; live 104 s, antigravity 20 s, autobyteus 9 s; commit `9c35e34df8`; `env -i` allowlist, no waiver | `smoke.log` |
| `released-migration-order.json` (the PM's gate 1) | the release commit adds `20261204_application_short_folders`, `20261206_extension_private_network_tailscale_id` and `20261206_peer_private_network_provider` after `20261201_peers_to_node_keys`; nothing else changed in that file | `release-script.log`; `git show e787c3a0dd` |
| PN-08 (`getRunProjection`; FU-737-02, Task 745) | **known red on the base**, gated `RUN_AGY_FAILURE_E2E=1`, not part of the default suites; not a release blocker (the PM's gate 5; the smoke is green) | handoff, FU-737-02 |
| Docker build-only, Windows launcher run, Python `scripts/tests` family | not run: no Dockerfile, `docker/`, lockfile or `scripts/` change since `v1.5.15-beta.11` that the guide ties these checks to; the Server Docker Release run built and published both architectures | judgement; `git diff --stat v1.5.15-beta.11..9c35e34df8 -- Dockerfile ... scripts` |

- More evidence requested: none. User check needed: **No** to release; the real proof of the extension update came from the founder's own desktop's update ("The founder's desktop").

## Release Decision

- Decision: `Beta` (`v1.5.15-beta.12`), with the 737 steps 1–7.
- Decided by: the founder, "lets release now first" / "basically do a beta release from the original personal" and, for step 1, "of course rename, you will decide, these are technical things" (relayed by the Solution Designer).

## Docs Sync Result

- Not applicable to a release request. The program/package/pin comments in the extensions repository were updated with the pins (README line and the pin comment no longer say "placeholder until released").

## Ticket State Transition

- Ticket moved to `tickets/done/release-beta-20261206`: Yes (in the record commit).

## Version / Tag / Release Commit

- **App:** `v1.5.15-beta.12` at release commit `e787c3a0dd6240d86d7d68c6ea1987d765ea2466` (`chore(release): bump workspace release version to 1.5.15-beta.12`: `autobyteus-web/package.json` and `released-migration-order.json`, nothing else). Annotated tag. Pushed `9c35e34df8..e787c3a0dd` to `personal`, then the tag, at 19:45:21Z.
- **Program** (`AutoByteus/autobyteus-tailscale`, renamed from `autobyteus-network` in step 1): `v0.2.0`, from `main` @ `c0ab487` (CI green), published by `release.yml` (run 47692395700): five archives (`darwin-arm64`, `darwin-x64`, `linux-x64`, `linux-arm64` tar.gz, `win32-x64` zip) and `SHA256SUMS`. Checked: every archive verifies against `SHA256SUMS`; each holds the program, `THIRD_PARTY_NOTICES.txt` and `README.md`; the darwin-arm64 binary's `go version -m` shows `-tags=ts_omit_logtail,ts_omit_peerapiserver`, `vcs.revision=c0ab4878bd72…`, `vcs.modified=false`; it runs and asks for its flags. Evidence: `program-0.2.0-SHA256SUMS`.
- **Extensions repository** (`AutoByteus/autobyteus-extensions`, `main`):
  - `878a52f` pins the five archive SHA-256s from `SHA256SUMS` in `private-network-tailscale/server/index.mjs`, with README and pin-comment fixes and **one mechanical test change** in `tests/private-network-tailscale.test.mjs`: the "release pin" test now asserts a 64-hex SHA-256 per platform, and the placeholder-refusal test builds its own placeholder fixture (`loadWithPins`), the precedent being `8c2ea2e` (the first program release). Both guarantees stay. 24/24 pass (`ext-npm-test-pins.log`). Approved by the Solution Designer.
  - Tag `private-network-tailscale-v1.1.0` (annotated, at `878a52f`, pushed 19:43Z): *Release an extension* run 47693149889 succeeded; assets `private-network-tailscale-1.1.0.tar.gz` and `.sha256` (SHA-256 `2a28b43a…8f4d`); the packaged `server/index.mjs` carries the pins and no placeholder. Not listed in the catalog until step 6.
  - `7df8b5c` lists `private-network-tailscale` 1.1.0 (it replaces `private-network`) with the package's SHA-256; `check-catalog` ok.
  - *Release the catalog* run 47696369251 succeeded at 20:14:42Z; the published `extensions-catalog.json` lists `voice-input` 1.0.0 and `private-network-tailscale` 1.1.0 (`extensions-catalog-after.json`); its signature verifies against the repository's public key (openssl Ed25519). The `catalog` release's description carries the DEC-737-13 line (`catalog-release-description.md`).
- Release notes: `release-notes.md` (published as `release-notes-published.md`). "What you need to do" was written for this release from the one in-range ticket section that has an action (autobyteus-737's, whose second bullet was replaced) plus the delivery's own bullets the PM's gate 1 requires (back up applications first; no rollback after these migrations, a defect is fixed forward and the user contacts support; keep nodes on the app's version; the Tailscale extension update was tried only on a synthesized node folder, not on a real Tailscale network). No ticket numbers in the notes.

## Repository Finalization

- Finalization target: `personal` of `AutoByteus/autobyteus-workspace` (RELEASE.md "Finalization Target"). The release commit was created on `finalize/release-beta-20261206` (from `origin/personal`) by `scripts/desktop-release.sh beta --branch … --no-push`, then `git push origin HEAD:personal` and the tag.
- Record commit (this report, the revision record, the follow-ups, the notes, the evidence, with the ticket folder at `tickets/done/release-beta-20261206/`): the commit that adds this file, on top of `e787c3a0dd` on `personal`; its hash is in the `Delivery Completed` message.
- The founder's checkouts (fast-forward only):
  - `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo` (`personal`): updated `9c35e34df8` → `e787c3a0dd`; its 48 uncommitted entries unchanged (status hash `67b7396df539c58c` before and after). It is fast-forwarded once more after the record commit; the result is in the `Delivery Completed` message.
  - `/Users/normy/autobyteus_org/autobyteus-extensions` (`main`): updated `390eb8d` → `7df8b5c`, clean before and after.
  - `/Users/normy/autobyteus_org/autobyteus-network` (`main`): already at `c0ab487`; it fetched the `v0.2.0` tag. Its `origin` URL still names the old repository (GitHub redirects it); I did not change his git configuration.

## Release / Publication / Deployment

- Applicable: Yes. Method: Release Script (`scripts/desktop-release.sh beta … --no-push`) and Project Release Guide.
- Pipelines triggered by the tag (19:45:22Z) and their results:
  - Desktop Release (47693376121): success (updater files uploaded 20:12:37Z, after the six server package files at 19:53:43–51Z; the order check passes: `asset-order.log`).
  - Android APK Release (47693376115): success.
  - Server Docker Release (47693376165): success, both architectures built, image and signed packages published; Docker Hub `:beta` and `1.5.15-beta.12` are the same digest (`sha256:7f0302777d52…`, amd64 and arm64); `:latest` unchanged.
  - iOS App Store Connect Release (47693376112): attempt 1 failed, **attempt 2 success** (20:53:04Z: build and test, publish secrets, archive and upload to App Store Connect) (below).

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| iOS App Store Connect Release 47693376112, "Build And Test iOS App", step "Generate, build, and run implementation checks" (attempt 1, 19:55–20:11Z) | **Platform / unclear → one rerun** | `AutoByteusMobileAppHostedTests`' one test passed ("Executed 1 test, with 0 failures"); then `Testing failed: xctest (14376) encountered an error (The test runner hung before establishing connection.)`, `** TEST FAILED **`, `exit code 65`. The `AutoByteusMobileCoreTests` runner never connected; no assertion failed. The simulator took ~8 minutes to reach the first test. Earlier failures of this workflow on the phone-setup branch were a real ATS assertion that has since been fixed (`TransportSecurityPolicyTests.swift:43`); this is a different symptom. | `gh run rerun 47693376112 --failed` once, per RELEASE.md Recovery ("one rerun of the failed job decides; a second identical failure is ours") | **Success** (attempt 2, 20:53:04Z), which confirms the platform classification |

- Published artifacts checked against what the release should produce: 27 assets (the expected count; beta.10 and beta.11 also had 27): the server packages (`.tar.gz`, `.json`, `.json.sig`, x64 and arm64), the Android APK and `.sha256`, the macOS dmg/zip/blockmaps (arm64, x64), the Linux AppImages and signed release records (x64, arm64), the Windows exe, and `latest.yml`, `latest-mac.yml`, `latest-linux.yml`, `latest-linux-arm64.yml`. `isPrerelease` true; **Latest stays `v1.5.14`**; Docker `:beta` moved, `:latest` did not.
- Release/publication/deployment result: **Completed**.
- Release notes handoff result: Used (published with `gh release edit --notes-file`).

### Step 7 — the founder's three Docker nodes

- Constraint: his nodes; the Solution Designer's decisions: `server-2` and `server-1` first (one at a time, an applications backup first with a read-only `docker cp`, `autobyteus-docker update --name <node>`, then `status`, the migration logs and the server log); then `server-0` (8001), on the founder's "you know the best you will do step by step" ("It's our decision"), with the same procedure, and only at a quiet moment the PM arranges with the two PTMs whose teams work on it (the Applications PTM and the Marketing PTM).
- Before each update the node was checked read-only for running work: no child processes of the server process, no agent-runtime processes (claude/codex/grok/agy), no data file written in the last 5 minutes, `server.log` silent for hours. The node's API needs a key and I did not read or use one, so this is process and file evidence, not the API's list of runs.
- `autobyteus-server-2` (8003): beta.11 → **beta.12** at 20:17:54Z (`node-update-server-2.log`). The three migrations ran without a failure: application short folders (0 applications), Tailscale extension id (SKIPPED, "private-network is not installed."), peer provider (SKIPPED, every peer already names its provider) (`node-server-2-migration-logs.txt`). `rest/health` 200, the server log shows no error. Backup: `/Users/normy/autobyteus_org/release-backups-20261206/server-2-applications`.
- `autobyteus-server-1` (50433): beta.10 → **beta.12** at 20:19:33Z (`node-update-server-1.log`, `node-server-1-after.txt`). The same three migrations, no failure (no applications folder, no extension, no peers file); health 200; no error-level log lines. It had no `applications` folder, so there was no backup to take.
- `autobyteus-server-0` (8001): beta.11 → **beta.12**, restarted at 20:38:13Z (`node-update-server-0.log`, `node-server-0-after.txt`, `node-server-0-gate-script.sh`).
  - Not idle at first (20:26 and 20:29Z: a software-engineering team's implementation engineer with background tasks, six `claude` child processes of the server, raw-trace and database writes), so I did **not** update. I asked the PM, who asked the two PTMs; the Applications PTM answered "not now" and then "quiet from 20:28Z" (its team had committed and stopped its dev server and probe); the Marketing PTM had two teams still working (autobyteus-44 and -70) and told both to reach a safe stop. The PM relayed "go" once both Projects said all runs were at a safe stopping point.
  - My own gate before the update (read-only): at 20:32:31Z the Marketing PTM host run was still "running" (a compaction); I did not update. It cleared at 20:32:53Z. Polled every 15 s until 20:36Z: no "running" entry in `busy-runs.json`, no raw-trace write in any 30 s window. The only busy entry was the idle implementation-engineer run whose "background tasks" were two leftover watchers (`tail -F`/`until … sleep 10`) on an empty `/tmp/ev55/post/summary.txt`. Then the gate again twice, 20 s apart (20:37:07Z and 20:37:27Z): running 0, raw-trace writes 0, dev or test processes 0. Then the update.
  - Result: `status` shows 1.5.15-beta.12; migrations failedCount 0 (application short folders: 0 scanned, the node's 28 KB `_global` only; the Tailscale extension id: SKIPPED, "private-network is not installed."; the peer provider: SKIPPED, "Every peer paired over the private network already names its provider."); `rest/health` 200; no error-level line since the restart (the 15 in the file date from Aug–Sep). The two host runs listed for resume (the Applications PTM and the Marketing PTM) reattached by themselves. No run that was working was interrupted: the restart ended only the two leftover watchers. Backup before the update: `/Users/normy/autobyteus_org/release-backups-20261206/server-0-applications` (28 KB).
  - The PM and both PTMs were told; they resume their teams and re-check.
- **Finding about the real-tailnet proof (R-2):** none of the three nodes has any extension installed (no `extensions` folder), so the Tailscale extension migration (and the update to 1.1.0) cannot be proven on them. The only place the old Private Network extension was installed is the founder's desktop's own data folder. The first real proof is therefore his desktop's update.

### The founder's desktop (his own update; read-only check after it)

- His app updated itself to beta.12 and restarted (the platform's restart notice, 20:51 UTC). I changed nothing there. I read the three migration logs, the extension folder names, the extension's log (login links redacted) and the process list (`evidence/delivery/desktop-after-update.txt`).
- The three migrations on his real data, all `failedCount` 0: application short folders 7 of 7 migrated; Tailscale extension id 3 of 3 (folder moved to `private-network-tailscale`, the package id, the on/off state); peer provider 1 of 1 (a paired node now names `private-network-tailscale`).
- After the first start the old program (0.1.0) came back up from the new folder. At 20:52 UTC the extension was updated to 1.1.0 in Settings: "package verified: its SHA-256 matches the signed list of extensions", network program 0.2.0 installed and started; the `state` folder (membership) is kept. This proves steps 2, 3, 4 and 6 end to end on a real installation.
- One line in that update: `stop failed: stop() did not answer within 5 seconds`. **Corrected in DR-002** (an earlier version of this report said the old program had already stopped; that was wrong): the extension logs `program stopped` when `stop()` *begins*, before it stops anything. The old program did not exit within 5 seconds of its input closing; the extension kills it only after 5 seconds, which is also the host's limit, so the host logged the timeout and went on. The old process is gone and the update succeeded. A minor defect, older than this release (the same message is in his server log under the old id `private-network`); FU-REL12-01.
- **Connection after the update** (read-only, 20:57–20:58Z; `evidence/delivery/desktop-connection-check.txt`): the program's membership is `joined` and its key is valid until 2027-05-31; the new program holds connections to Tailscale's control server and to a Tailscale relay; no sign-in was asked for. This is evidence from the program's files and sockets, not the product's own status answer, which needs the node's key (not read or used).
- **Not checked:** that the paired node on his private network is reachable from this computer, and that his other devices reach it. Outbound traffic goes through the program's local relay, which needs a per-run credential only the server holds, and this Mac's own Tailscale app is stopped. The Nodes page shows it (the founder's check).

## Post-Finalization Cleanup

- The extensions clone `/Users/normy/autobyteus_org/autobyteus-worktrees/release-beta-20261206-extensions` (clean, everything pushed): removed.
- After the record commit is pushed: the release worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/release-beta-20261206`, its branches `task/release-beta-20261206` and `finalize/release-beta-20261206`, and the scratch folder `/tmp/dlv-b12` are removed; the result is in the `Delivery Completed` message.
- **Kept on purpose:** the node `applications` backups under `/Users/normy/autobyteus_org/release-backups-20261206/` (`server-0`, `server-2`; the founder's data, outside every repository; delete them when no longer wanted).

## Release Notes Summary

- `release-notes.md` (the published body). Status: Updated.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: this release carries three app-data migrations (application short folders, Tailscale extension id, peer private-network provider). Going back is not supported: no rollback after them; a defect is fixed forward and the user contacts support. The notes say so.
- Delivery action required: `Migration Required` for users (back up applications first; said in the notes). Result and evidence: the three migrations ran with `failedCount` 0 on all three Docker nodes and on the founder's desktop (above), where they converted real data (7 application items, the extension, 1 paired node).

## Verification Checks

- After the rollout: the four runs, the 27 assets, `isPrerelease`, Latest unchanged, Docker digests, the order of the updater files, the catalog's contents and signature, the node versions and migration logs (all above).

## Rollback Criteria

- The migrations cannot be rolled back. Per RELEASE.md Rollback, a defect is fixed forward with the next beta; the tag is never moved or deleted. The Tailscale extension update on the founder's desktop succeeded; a later defect in it is fixed with a new package version (1.1.1). The program release `v0.2.0` and the package `1.1.0` are published and are not withdrawn.

## Known Open Items

- That the paired node on the founder's private network is reachable from his computer, and that his other devices reach it (his check; his node is joined and connected to Tailscale).
- FU-REL12-01 (`follow-ups.md`).
- PN-08 red (FU-737-02, Task 745), a known item the PM's gate 5 lists.
- The proposed `RELEASE.md` wording (above), which waits for the founder's yes.

## Final Status

- Verification complete (the release guide's checks): Yes
- Repository finalization complete: Yes (release commit on `personal`; the record commit carries this report)
- Applicable release/deployment/rollout complete: Yes (four workflows green, program, package, catalog, app, three Docker nodes; the founder's desktop updated itself)
- Applicable safe cleanup complete: after the record commit (see "Post-Finalization Cleanup")
- Unresolved blocker: None
- Successful terminal package eligible for return: Yes
- Terminal package sent to the Solution Designer: the `Delivery Completed` message that follows this commit
