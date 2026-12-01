# Delivery / Release / Deployment Report — autobyteus-661 (Private Network, Tailscale first)

## Release / Publication / Deployment Scope

- Ticket `autobyteus-661-private-network`, `task_size: Large`, `architectural_risk: High`, reviewed route. Delivery rounds `DR-001` (blocked at the base refresh) and `DR-002` (delivered).
- Finalization into `origin/personal` as authorized by the Solution Designer's "WHOLE READY" (2026-12-01), then, on the founder's decision relayed by the Solution Designer ("Option A, and release now"; his words: release it, and further extensions continue in later tickets), a release in this order: the network program, the pin of its SHA-256s in the Private Network package, the package, the catalog entry and catalog, and the app as the next beta (`v1.5.15-beta.7`).

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, read on the integrated state (`origin/personal` `fb362a7e57` plus the ticket); delivery added the section "AutoByteus Network program" to it in `8bcb3523e0` (additions only; the founder has not confirmed the wording).
- Deviations from the guide and why:
  - **Order of the push.** The Solution Designer's first instruction was to push the finalize merge to `personal` and then release. Delivery pushed the merge together with the beta's release commit, 2 seconds before the tag, so that the Docker launcher published from `personal` (T-7 removed `setup-code`; no published image has `access-code`) was public only for the time the Server Docker Release took. Steps (1) to (4) do not need the merge on `personal`. The Solution Designer accepted this before the push.
  - **The program is released from `main`, from `25f22aa`** (the tested `cd8421a` plus one README-only commit). A workflow can be dispatched only from the default branch, so `AutoByteus/autobyteus-network` `main` was fast-forwarded from `8e2a6c5`, and the release tag points at `25f22aa`. The Solution Designer accepted this.
  - **The pin and the catalog entry were made by implementation and delivery, with no code or API/E2E review**, on the Solution Designer's condition (the placeholder refusal kept on a fixture). Delivery recomputed every archive's SHA-256 and ran the repository's tests itself.
  - The release smoke ran on the merge commit `9aaf5f68ff`, not on the release commit `d5f28a19c2`; the release commit changes only `autobyteus-web/package.json` and `released-migration-order.json`.
- Proposed guide fixes, and whether the user agreed: (1) RELEASE.md's "Deployment" says finalizing a change under `scripts/public/docker/` publishes it at once; add that the same applies when the launcher and the server move together: push the merge with the release commit and the tag in one go, so the window is the Docker run (about 8 minutes here). Not yet agreed. (2) A release workflow that needs a macOS runner has no fallback when the runner pool is saturated (below); an observation, no proposal.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md` (updated for the release; status `Verified from evidence; finalized on personal; released as beta v1.5.15-beta.7`)
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`
- Notes: `docs-sync-report.md`, `release-notes.md`, `follow-ups.md` (FU-661-01…16) are in the same folder.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `80420a8bf6` (2026-11-26).
- Latest tracked remote base reference checked: `fb362a7e57` (fetched at the start of DR-001, again at DR-002, before the ticket-branch push, before the merge, and right before the push to `personal`: unchanged since the first DR-002 fetch).
- Base advanced since bootstrap or previous refresh: `Yes` (64 commits since the last merge at the start of DR-001: autobyteus-685 Rounds C, D1, D2 and autobyteus-688 Part A).
- New base commits integrated into the ticket branch: `Yes` (merge 4 `532a917b52`, by implementation).
- Local checkpoint commit result: `Completed` (`f6cfb950db` the reviewers' and the Solution Designer's untracked ticket documents; `2f9dfe799d` their updates after merge 4).
- Integration method: `Merge`. Delivery's trial merge found 3 conflicts (`AddNodePanel.vue`, `remote-nodes-page-probe.mjs`, `settings.md`) and was aborted; the resolution went to implementation (`delivery-base-refresh-request.md`), then code review (CRR-049, CR-PC-03, CRR-050), API/E2E (API-REV-020, Pass 94%) and the test-code review (CRR-051, Not Applicable).
- Integration result: `Completed`
- Post-integration executable checks rerun: `Yes`. Delivery on `a9c73e6ec5`: server typecheck (production 0, tests 969/298 = baseline), web typecheck (0; 85/35 = baseline), `codegen:check`, `AddNodePanel.spec` and `NodeSections.spec` 9/9, `tests/app-data-migrations`, `tests/unit/app-data-migrations`, `tests/architecture` 95 files / 771 tests, `check_licensing.py`, `check_repository_artifact_hygiene.py` (`evidence/delivery/`).
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` (0 commits behind at every later fetch)

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report `api-e2e-execution-coverage-report.md` (rounds 1 to 18; final confidence 94% in API-REV-019 and API-REV-020, no category below 92%) and the files it names; the PoC report `poc-report.md` (phases A to C, run by the founder on his own devices; its evidence is kept outside the repository in `/Users/normy/autobyteus_org/autobyteus-661-poc/`); the integrated-state rerun (round 18) and delivery's own checks above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (REQ-001, 002: Install, Turn on, Sign in; card shows address, account, machines; the computer's own Tailscale app unchanged) | `poc-report.md` Phase A row 1, Phase C ★C2 and round 2 table; T-5 rounds 7, 9, 11 (extension card states, Off/Starting text, page follows the network) | The founder signed in two real machines with his own account (`abx-test-mac` 100.118.91.87, `abx-test-linux` 100.76.233.27, later `macbookpro` and `abx-test-linux-2`); both `joined`; "On Tailscale · ryan.zheng.work@gmail.com", "Connected to your private network as macbookpro."; his Mac's Tailscale app unchanged (only read with `tailscale status --json`); machines list read from the real account. Device approval and key expiry: test control only (DEC-661-02). | Proven (approval and expiry: Accepted Risk DEC-661-02) |
| AC-002 (REQ-003, 014: the caller is attached; no port on the computer's interfaces; a request to the private port without the program is refused) | API-PC-01 `evidence/api-e2e-pc-r16/net/go-test.log` and `net/mutation.log`; API-T4 PN-03/05; PoC phase B check 4, phase C check 4 and PC-F1 rows; `pc10/pc10-pair.json` | `go-test.log`: `--- PASS: TestTheProcessAgainstTheTestNetwork`, `TestABuildWithThePeerAPIServerRefusesToStart`, `TestABuildWithLogUploadRefusesToStart`; `mutation.log`: with the guard off and the build tag removed the step fails "joined, the program listens on 0.0.0.0:58436, beyond loopback" (the listener phase C found). `pc10-pair.json`: `programListenersAllLoopback: true`. PoC round 2: Mac's only TCP listener 127.0.0.1:55209, 192.168.2.158:55209 refused; Linux's only TCP listener 127.0.0.1:38149; `info` answered only on a private-network connection (loopback gets the 404 shape); forged `autobyteus-caller` header 404 and forged first line 400 on both nodes. CI run 46578636079 green on three operating systems. | Proven |
| AC-003 (REQ-004, 005: Found; Visible off removes it; off by default, no discovery answer) | API-T4-01 PN-03 (stand-in machine list); PoC phase C check 4 row (the Mac's Found list) | Visible off: `info` answers the 404 "not found" shape before Linux was visible; after: `abx-test-linux 100.117.33.119 · added by you`, machine `n2NuHojKw211CNTRL`, account the founder's, "this AutoByteus does not control it" with Control. | Proven |
| AC-004 (REQ-006: two own nodes, Pair is one click, paired on both rows) | API-PC-10 (`pc10-pair.json`: `pairMs 6031`, `d1RecordOfB` and `bRecordOfD1` each with the other's machine, `relation own`, `paired true`, `d1ToB.available` and `bToD1.available` true); API-PC-05 (integration test red on the old connector); PoC round 2 row 6a | One click, 6 s, "Paired · Private network … Agents on both nodes can work together."; on real hardware the Mac's record of Linux is `machine ngWY8z8P8E11CNTRL` and Linux's record of the Mac is `nJAPwQkgfo11CNTRL` (`macbookpro`, no longer the founder's own Mac as in round 1); no test process connected to the peer directly. | Proven |
| AC-005 (REQ-006: a teammate's node, Pair then Accept; Reject and Cancel store nothing) | API-01 (PRQ-01…03, `pairing-requests-real-servers.e2e.test.ts`, NAS-50); API-T6D-02 `evidence/api-e2e-t6-r4/teammate-row.png`; API-M4-03 | The screenshot (opened) shows the third row "Paired · Private network · Unpair · Teammate · user-3@fake-control.example.net's node · peer only" after the other owner's Accept over the private network; no "you's". The Accept path ran in automation only: the PoC's case 2 (Pair, then Accept between two real accounts) was not run (Solution Designer, 2026-12-01); the AC's Verification column is "Automated". | Proven (automated, as its Verification column says) |
| AC-006 (REQ-007: signed calls work; unpaired, bad signature, stale, reused nonce, other machine are refused) | API-R1 (unit, two-server RC-20, node-access-model e2e), API-PC-06 (`remote-delegation-two-server` 61/61 on merge 2; first run 59/61 under load average 300, whole-file rerun 61/61), API-M4-03 | `t3-two-server/remote-two-server-receipt.json` (61 cases recorded); the one-click and private-network cases pass; NAS-47 machine rule PN-05. | Proven |
| AC-007 (REQ-008: pair by plain address on a LAN, Accept; own nodes one click) | API-01 PRQ-01; API-T6D-05 (Pair by address with "Visible as Node E at 192.168.2.158:54711", Waiting, Accept, both teammates) | Both records at the typed local address. | Proven |
| AC-008 (REQ-009: Unpair both sides; a machine removed in Tailscale is refused within a minute) | API-R1 (RC-19, NAS-52), API-T6D-06; PoC Phase A row 9 | The founder removed the test machine in the admin console: last 200 at 06:10:06Z, every request from 06:10:07Z failed, the program reported `signedOut` by 06:10:12Z. | Proven |
| AC-009 (REQ-010: the desktop reaches a private node through its own node; adding by access code and opening its window work) | PoC phase C check 5 (a), (b), (c) and round 2 row 5; API-T6D-03; API-PC-10 | The test desktop controls `abx-test-linux` with an access code; `resolveProxy` gives `PROXY 127.0.0.1:60887` (the relay) for 100.117.33.119, DIRECT for unlisted and public addresses, and DIRECT after Off (PAC removed within 13 s); the helper held 10 connections to the relay and none to the node; the node's window opens and works. The test Mac has a system Tailscale, so "no system Tailscale" is shown by the absence of any direct connection, to the Solution Designer's pass criteria. | Proven |
| AC-010 (REQ-011: the phone with the Tailscale app opens the node on home Wi-Fi and mobile data) | PoC phase B check 7 | The founder's phone: `GET http://100.69.112.78:8000/rest/health` returned `{"status":"ok"…}` on home Wi-Fi (~07:27Z) and on 4G (~07:50Z), screenshots. The phone page and a credentialed phone request over that address were not opened (FU-661-16). | Proven for reachability and admission; the rest is unchanged Phone Access (residual, FU-661-16) |
| AC-011 (REQ-012: released data shaped like the founder's → "Pair again", no secret, switch deleted) | API-03 (T-3), API-PC-07 `pc07/pc07-ledger-peers.json`, API-T6D-07 (`migrated-paired-before-update.png`) | A v1.5.15-beta.4 build wrote peers with `peerSecret` and `ENABLE_REMOTE_COLLABORATION` in `.env`; this build's ledger rows `20261130_message_sender_marks` (id 73) then `20261201_peers_to_node_keys` (id 74), both SUCCEEDED; peers after: `addedAt address name nodeId`; `.env` loses the key; the row shows "Paired before the update · Pair again". | Proven |
| AC-012 (REQ-013: restart rejoins by itself; pairing works; a network change recovers) | PoC phase B check 8 (B5), phase C round 2 (reboot at ~16:35Z) | Restart: both programs rejoined on saved state (≈5 s and ≈0.5 s), same name, IP and machine ID; `/rest/remote/info` 200 again; after the Mac's reboot `macbookpro` rejoined with no sign-in. Network change: not tested. | Proven (restart); network change Accepted Risk DEC-661-01 |
| AC-013 (REQ-018: local discovery on one LAN, Pair then Accept, off removes it) | API-T4-02 (`evidence/t4-local-mdns/gated-run.txt`: "AC-013 announced: found with its name, node ID and address; switched off" 1 passed); PoC phase B check 11 | Two computers on one LAN, both ways: found about 2 s after announcing, gone about 2 s after withdrawal, with avahi on 5353 and ufw active. | Proven |
| REQ-015…017, 019…022 (card states; shared machines; access rules; Manage Nodes; access code; Controlled by) | T-5 rounds, T-6 rounds 12 and 13 (API-T6D-01…09), T-7 round 5 (N-01…19, L-01…08, D-00…07), API-PC-08/11/12, API-M4-02; DEC-661-03 | Each listed in the execution report with its evidence; the access-code expiry panel: "Expires in 1:00 · works once", then "This code expired.", and the setup code refused with 401 `NODE_SETUP_CODE_INVALID` (`expiry-check3.log`); MN-01…08, MN-P and MN-C2 pass at 800/2560 px × three Display sizes × en/zh-CN, screenshots read. REQ-017's detection is a heuristic proven on the test control (check 10 excluded). | Proven (REQ-017: test control only, disclosed) |

- Evidence decisions accepted as unverified risk: `DEC-661-01` (AC-012 network change), `DEC-661-02` (AC-001 approval and expiry on the test control), `DEC-661-03` (the PowerShell launcher's one unexercised LAN branch).
- More evidence requested (from whom, what, result): `None`. One residual is recorded as a follow-up, not a send-back: FU-661-16 (the phone page over the private address).
- User check needed: `No`. The founder's own devices were used by the PoC he ran.
- Re-verification after later re-integration: `Not needed` (the base did not move after DR-002's refresh).

## Release Decision

- Decision: `Beta` for the app (`v1.5.15-beta.7`), preceded by the network program `v0.1.0`, the package `private-network-v1.0.0` and the catalog release.
- Decided by: the founder, through the Solution Designer's message of 2026-12-01: "Option A, and release now … release it, and further extensions continue in later tickets"; the order and "the next beta" are the Solution Designer's, from the founder.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-web/docs/settings.md`, `autobyteus-web/docs/remote_access.md`, `autobyteus-server-ts/docs/modules/agent_tools.md`, `autobyteus-server-ts/docs/modules/private_network.md`, `RELEASE.md`, and (other repository) the network program's `README.md`.

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-661-private-network`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-661-private-network/`

## Version / Tag / Release Commit

- App: release commit `d5f28a19c2` `chore(release): bump workspace release version to 1.5.15-beta.7` (`autobyteus-web/package.json`; `released-migration-order.json` gains `20261201_peers_to_node_keys`); annotated tag `v1.5.15-beta.7` on it. Release helper: `bash scripts/desktop-release.sh beta --branch finalize/autobyteus-661-private-network --no-push`, with the process-only HTTPS rewrite for the signing-trust check (witness: Desktop Release run 44901757001 on `v1.5.14-beta.6`).
- Network program (`AutoByteus/autobyteus-network`): tag `v0.1.0` at `25f22aa`, GitHub release (not a pre-release), workflow `Release` run 46741785198.
- Package (`AutoByteus/autobyteus-extensions`): annotated tag `private-network-v1.0.0` at `8c2ea2e`, workflow `Release an extension` run 46743414173; catalog commit `0f3077a`, workflow `Release the catalog` run 46744718855.

## Repository Finalization

- Bootstrap context source: the Solution Designer's bootstrap and `RELEASE.md` (`origin/personal`, ticket branch `codex/<ticket>`).
- Ticket branch: `codex/autobyteus-661-private-network`
- Ticket branch commit result: `Completed` (`8bcb3523e0`: docs sync, release notes, handoff summary, archive move).
- Ticket branch push result: `Completed` (`8faf971b83..8bcb3523e0`, fast-forward; Secret Gate on `origin/personal..HEAD`: 96 commits, pass).
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No` (`fb362a7e57` at the merge and at the push).
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `Completed` (`finalize/autobyteus-661-private-network` created from `origin/personal` `fb362a7e57` in its own worktree).
- Merge into target result: `Completed` (`--no-ff`, merge commit `9aaf5f68ff`; `git diff HEAD codex/autobyteus-661-private-network --quiet`: the tree equals the ticket branch; Secret Gate on the merged state: 97 commits, pass).
- Push target branch result: `Completed` (`fb362a7e57..d5f28a19c2` at 21:07:05Z: the merge plus the release commit; Secret Gate on that range: 98 commits, pass). The record commit is below.
- User's checkout of the target branch (path): `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`: `Updated to d5f28a19c2` right after the push (fast-forward; 47 dirty lines before and after, so nothing of the founder's was touched); updated again to the record commit that holds this report (its hash is in the terminal message).
- Repository finalization status: `Completed`
- Other repositories: `AutoByteus/autobyteus-network` `main` fast-forwarded `8e2a6c5..25f22aa` (the branch `codex/autobyteus-661-network-program` is the same commit); `AutoByteus/autobyteus-extensions` `main` fast-forwarded `5427a1a..8c2ea2e`, then `0f3077a` (the branch `codex/autobyteus-661-private-network` is at `8c2ea2e`). Their local checkouts are left on `main`.

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide` and `Release Script` (`scripts/desktop-release.sh beta`); the other two repositories' own workflows (`release.yml`, `release-extension.yml`, `release-catalog.yml`).
- Pipelines triggered and their results:

| Pipeline | Run | Result |
| --- | --- | --- |
| Network program `Release` (version 0.1.0, publish) | 46741785198 | success; 5 archives and `SHA256SUMS` |
| `Release an extension` (tag `private-network-v1.0.0`) | 46743414173 | success; package and `.sha256` |
| `Release the catalog` | 46744718855 | success; Test, Check every listed package, Sign, Publish |
| Docker launcher access code (Windows), on the push to `personal` | 46745279877 | success |
| Server Docker Release (`v1.5.15-beta.7`) | 46745285616 | success |
| Android APK Release | 46745285407 | success |
| iOS App Store Connect Release | 46745285239 | success |
| Desktop Release | 46745285298 | success on attempt 3 (22:22Z); attempts 1 and 2 failed in `Build macOS Intel x64` (below) |

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| Desktop Release `46745285298`, attempt 1, job `Build macOS Intel x64` (`142994159971`) | Platform | 0 steps ran; job started 21:08:37Z and was cancelled at 21:23:37Z (15 min); annotation "The job was not acquired by Runner of type hosted even after multiple attempts"; notice "Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times" (the job's label is `macos-15`); no workflow file of the release changed since beta.6 (`git diff --stat v1.5.15-beta.6 v1.5.15-beta.7 -- .github/workflows` shows only the two new CI files `docker-launcher-windows.yml` and `private-network-windows.yml`); the other four builds and the signing job passed | `gh run rerun 46745285298 --failed` at 21:35Z, only after the whole run had completed | attempt 2: failed the same way |
| Desktop Release `46745285298`, attempt 2, job `Build macOS Intel x64` (`143012036602`) | Platform | identical: 0 steps, 21:35:24Z to 21:50:24Z, the same annotation | the log settles the cause (the runner never started a step), so a third rerun of only the failed job at 21:52Z | attempt 3: the job got a runner (13 steps) and the whole run succeeded at 22:22Z |

- Published artifacts checked against what the release should produce:
  - **Network program** `v0.1.0`: 5 archives and `SHA256SUMS` (recomputed with `shasum -a 256 -c`: 5 OK); each archive holds the program, `THIRD_PARTY_NOTICES.txt` and `README.md`; no `LICENSE` file; the darwin-arm64 binary's build info shows `-tags=ts_omit_logtail,ts_omit_peerapiserver`, `-trimpath=true`, `vcs.revision=25f22aa…`.
  - **Package** `private-network-v1.0.0`: `private-network-1.0.0.tar.gz` (14,230 bytes; `extension.json`, `server/index.mjs`, `ui/index.html`) and `.sha256` `4d30c2b6…dd2b`, recomputed equal. The five `PROGRAM_SHA256` pins equal the published `SHA256SUMS`, checked by delivery before the merge.
  - **Catalog:** the published `catalog` release holds `extensions-catalog.json` (1,941 bytes) and `.sig` (updated 21:04:18Z); with the app's built-in key (read from the merged state, again from the tag's source after publication): non-empty and equal to `catalog-public-key.pem` (fingerprint `75d4d2f8…ad4c`), the Ed25519 signature over the exact bytes verifies, one byte more does not, and it lists `voice-input@1.0.0` and `private-network@1.0.0` with the package's SHA-256 (`evidence/delivery/release/catalog-check-1…3`). The private signing key was never opened.
  - **App beta `v1.5.15-beta.7`:** `isPrerelease` true; the release has 27 assets, the same count as beta.6 (Android 2, server packages 6, desktop 19); every `latest*.yml` (22:21:41Z) is newer than all six `autobyteus-server-*` files (21:16:44Z to 21:16:53Z); GitHub "Latest" is still `v1.5.14`; the body is the "What you need to do" section above one `**Full Changelog**` line (`evidence/delivery/release/github-release-body-v1.5.15-beta.7.md`).
  - **Docker:** `autobyteus/autobyteus-server:1.5.15-beta.7` and `:beta` share the index digest `sha256:6afd5fce…addc3`; `:latest` is still the `v1.5.14` digest `70dee9a6…161f`; `:1.5.15-beta.6` unchanged (`0fb4055c…9fbd`). The Server Docker Release's Publish Server Image finished at 21:15:23Z; the signed packages at 21:16:57Z.
  - **The launcher window** (the Docker launcher on `personal` asks nodes for `access-code`, which no earlier image has): personal pushed 21:07:05Z, tag 21:07:07Z, image published 21:15:23Z, so 8 min 18 s; signed server packages 21:16:57Z, 9 min 52 s. The Windows launcher access-code job on the pushed commit (`46745279877`) passed.
  - **iOS:** TestFlight upload succeeded; build number 369 (read from `Resolve iOS Release Metadata`); the iOS test run executed its suites with 0 failures.
  - **Desktop signing and notarization** run only on the release runners; their jobs passed on attempt 3 (macOS ARM64 and Intel, Windows, Linux x64 and ARM64, Linux signing job). Delivery did not install or run a desktop installer.
- Release/publication/deployment result: `Completed` (all four release runs succeeded, the assets are complete, and the notes are in place)
- Release notes handoff result: `Used` (the "What you need to do" section of `release-notes.md` above the generated notes; the other ticket in the release with a notes file, `codex-client-cleanup-lock`, has none).
- Blocker (if applicable): None

## Post-Finalization Cleanup

Performed after this report was committed and pushed (the record commit); the results are in the terminal message and the record copy's README: the ticket worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network` (untracked `*/dist/` build output only is removed with `--force`), the finalize worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/finalize-autobyteus-661`, the local branches `codex/autobyteus-661-private-network` and `finalize/autobyteus-661-private-network`, and delivery's `/tmp/dlv661` working folder. Remote branches: the ticket branch `codex/autobyteus-661-private-network` stays (merged; the founder may delete it), as do the branches in the two other repositories. Other roles' `/tmp` folders (`/tmp/661-api`, the PoC's `/Users/normy/autobyteus_org/autobyteus-661-poc/`) are not delivery's to delete.

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

Not used.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `tickets/done/autobyteus-661-private-network/release-notes.md` (written in `tickets/in-progress/` before verification).
- Archived release notes artifact used for release/publication: the same file; its "What you need to do" section, `four bullets (pair again; update the launcher with the nodes; allow the local network first; no collaboration switch), is the part of the GitHub release body above the generated notes`.
- Release notes status: `Updated`

## Deployment Steps

None beyond the release (this repository deploys no hosted service). Users upgrade the nodes with `autobyteus-docker upgrade --all --tag beta` or `autobyteus-docker update`, and the desktop with its updater (beta channel).

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Discard or Rebuild` of the existing pairings (the founder's D-3: acceptable loss, paired again) and of the collaboration switch (D-4).
- Delivery action required: `None` (the sealed migration `20261201_peers_to_node_keys` does it at the node's first start).
- Result and evidence: released data from `v1.5.15-beta.4` through both migrations (API-PC-07, `evidence/api-e2e-pc-r16/pc07/pc07-ledger-peers.json`); the registry order is recorded for this release in `released-migration-order.json`.
- Migration completion, validation, recovery and rollout evidence: not `Migration Required`.

## Verification Checks

The checks of this release (all pass; logs in `evidence/delivery/` and `evidence/delivery/release/`): licensing; artifact hygiene; Secret Gate over `v1.5.15-beta.6..HEAD` (197 commits) and the pushed range; the release smoke (13 scenarios on five runtimes, PASS); signing readiness; the Extensions catalog check before, right before the tag push and after publication (below).

## Rollback Criteria

A beta cannot be unpublished by tag. If a defect shows, fix forward with the next beta. The pairing migration is one way (the old shared secrets are deleted); going back to an older app means pairing again there. The extension and the program are separate downloads: removing `private-network` from the catalog (a catalog release without the entry) stops new installs without touching an app.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`, completed after this report was committed (see the terminal message)
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: `Yes`, after the record commit and the cleanup (this report is written before sending)
- Terminal message/reference: the `send_message_to` to `/solution_designer` that carries this report, the record commit and the record copy's path
