# Release Report — release-v1.5.15-beta.5 (autobyteus-686): beta v1.5.15-beta.5

Status: **released** — all four workflows succeeded on **attempt 1** (no failed job, no rerun), 27 of 27 assets, GitHub **pre-release** (GitHub Latest stays `v1.5.14`); **iOS 1.5.15 (367)** uploaded to TestFlight ("UPLOAD SUCCEEDED with no errors", no ITMS message); Docker `:beta` moved to the new beta, `:latest` stays on `v1.5.14`; images at **system level 2**; nothing sent to App Store review. **The live release smoke passed 13 of 13, Claude, Codex and Grok all run for real** (no waiver was asked for or needed), and **the Extensions catalog check passed four times** (pre-flight, before the cut, right before the tag push, after publication). The one-time migration `20261130_message_sender_marks` is recorded as released and the notes say plainly that it cannot be rolled back.

## Release / Publication / Deployment Scope

- Release request (`handoff-release.md`): the Solution Designer, 2026-12-01 ~02:00 CET, for the Project Task Manager's Task autobyteus-686 and the founder's words of 2026-11-30 ~22:50 CET (every release = the latest `origin/personal`; the new version to include autobyteus-675 and the peer runtime switch). The gate was met (PM-verified 2026-12-01 01:52 CET). It replaces a Phase 1/Phase 2 request that was withdrawn the evening before; nothing of that request had run.
- Base `origin/personal` @ `8f293d0440`, 225 commits since `v1.5.15-beta.4` (`evidence/delivery/pretag-tickets.txt`); no `v1.5.15-beta.5` tag existed locally or on `origin`. The previous beta is `v1.5.15-beta.4`; GitHub Latest is `v1.5.14`.
- Content (first-parent merges): **autobyteus-675** one Model Routing switch (`4e56764bba`), **autobyteus-677** message sender and "New task" notice with the one-time `message-sender-marks` migration (`f47c335a44`), **autobyteus-18** peer runtime switch (`e9363062cb`), **autobyteus-654** small fixes (`40d4e0c4e3`), **autobyteus-37** application configuration and secret vault (`44bc84cd20`), **autobyteus-622** Claude Monitor/TaskStop (`5de1f1dc16`), **autobyteus-546** Rounds A and B, tests only (`5ef0fec8a4`, `24b80073db`), **autobyteus-680** Windows launcher (`a57e77f03e`), **autobyteus-674** person avatar (`fb7d6eadd9`), **autobyteus-673** context-file limit removed (`970df995c0`). Not in it: autobyteus-681 and the open follow-ups (`follow-ups.md`).
- Release-relevant files outside `tickets/` since beta.4 (`evidence/delivery/pretag-diff-scan.txt`): the `message-sender-marks` migration (5 files) and its registry entry (the first migration since beta.4); `RELEASE.md` (one paragraph, from 680); `scripts/public/docker/.../DockerRuntime.ps1` (680); the iOS app icon set drops the iPad @1x slots (546 Round A; `ios-icon:check` passes); the demo's GraphQL lists (`autobyteus-web/demo/`). **No Prisma, workflow, Docker, extensions-catalog or Android file changed.** The released migration order (`released-migration-order.json`) did not yet hold the new migration at `8f293d0440`; the release script records it.
- **Irreversible migration:** `20261130_message_sender_marks` converts stored runs once at a node's first start and cannot be rolled back (the founder's DEC-002 of 2026-11-30); the notes say so plainly in "What you need to do".

## Project Release Guide

- `RELEASE.md` at `8f293d0440` (one paragraph newer than beta.4's, from 680, about the public launcher scripts), followed end to end: the desktop signing-readiness check, the Extensions catalog check, the Server Docker system-level check, licensing and hygiene checks, the Secret Gate over everything the release adds, the live release smoke, then `scripts/desktop-release.sh beta --branch finalize/release-v1.5.15-beta.5 --no-push`.
- Deviations: none. The finalize branch was merged `--no-ff` as the guide says (beta.4 had fast-forwarded). Proposed fixes to RELEASE.md: none.
- Every test process ran under `env -i` with an allowlist (PATH, HOME, USER, LOGNAME, TMPDIR, `AUTOBYTEUS_TEST_VAULT`); this shell holds the host server's environment, including `DATABASE_URL`, which a test server must never inherit. No process touched the founder's app, database or nodes.

## Checks Before Tagging

| Check | Result |
| --- | --- |
| `node scripts/desktop-package/check-release-trust.mjs` (process-only HTTPS rewrite of the `github.com-ryan` alias; the shared remote is unchanged), 2026-12-01 00:55Z | exit 0; witness `v1.5.14-beta.6`, run 44901757001, fingerprint `e26a2e74…`, attempt 1 (`preflight-signing-trust.txt`) |
| **Extensions catalog check** (`catalog-check.sh`), 2026-12-01 00:56Z | **PASS**: the built-in `EXTENSIONS_CATALOG_PUBLIC_KEY_PEM` is not empty and equals the extensions repository's `catalog-public-key.pem`; the release `catalog` holds `extensions-catalog.json` (894 bytes, sha256 `3ec9b391…f96f`) and its `.sig`; the catalog lists `voice-input` 1.0.0; the signature verifies with the built-in key; the source file is unchanged since beta.4. Public data only; the private key was never opened (`preflight-extensions-catalog-check.txt`). Repeated before the cut, right before the tag push and after publication (`pretag-extensions-catalog-check-before-the-cut.txt`, `…-before-push.txt`, `postpublish-extensions-catalog-check.txt`): identical each time |
| Provider usability (`preflight-provider-*.txt`) | Claude signed in, one tiny turn on haiku answered; Codex signed in, one tiny turn on gpt-5.6-luna answered; Grok logged in (no probe turn: quota kept for the smoke) |
| Machine and GitHub | 370 GiB free on `/`; 10 CPUs, 64 GB; `gh` signed in with `repo`, `workflow`, `read:org`; 15 of 15 required release secrets present; the last runs of the four release workflows are beta.4's, all success; nothing queued or running |
| `pnpm install --frozen-lockfile`; `pnpm -C autobyteus-server-ts prebuild` | exit 0 / exit 0 |
| `node scripts/server-package/check-system-level.mjs` | exit 0: "System level 2: the system part is unchanged (61cd87f9…)" |
| `python3 scripts/check_licensing.py` / `check_repository_artifact_hygiene.py` | exit 0 ("Licensing is consistent") / exit 0 (107686 tracked files) |
| `scripts/check_secrets.sh v1.5.15-beta.4..HEAD` | **PASS** (the Secret Gate over everything the release adds, 225 commits) |
| `pnpm --dir autobyteus-web ios-icon:check` | exit 0: every slot matches the logo |
| The iOS job's bundled-demo gate, reproduced locally (`build:mobile-web --demo`) | exit 0: "The demo answers all 266 compiled operations" (265 in beta.4) |
| `pnpm test-vault status` under `env -i` | `STATE READY`; the provider keys the smoke needs are configured (IDs only, never values) |
| **Live release smoke**, run 1 (2026-12-01 00:59:19Z to 01:01:28Z, on `8f293d0440`, no load imposed, under `env -i`) | **exit 0, 13 of 13 PASS**: Claude 3/3, **Codex 3/3**, **Grok 3/3**, Antigravity 2/2, AutoByteus 2/2; models `claude haiku, codex gpt-5.6-luna, grok grok-4.7`; durations live 100 s, antigravity 19 s, autobyteus 8 s. The host's own load: 1-minute average 32.45 before, 21.99 to 34.39 during, 38.84 at the end (`pretag-release-smoke-run1.log`, `.load-samples.log`, `.grok-startups.jsonl`) |

- **No waiver was asked for or needed:** Claude, Codex and Grok all ran for real and passed (Grok's standing usage-limit waiver was not used).
- Evidence: `evidence/delivery/`. A passing smoke deletes its own step logs, so the printed summary in `pretag-release-smoke-run1.log` is the record.

## Release Decision

- Decision: `Beta`. Decided by: the Task and the founder's words of 2026-11-30 ~22:50 CET (every release = the latest `origin/personal`; a new version including autobyteus-675 and the peer runtime switch), through the Project Task Manager and the Solution Designer.

## Release Notes

- `release-notes.md` (this folder), put above the generated notes of the pre-release with **one** `**Full Changelog**` line (the generated body had two identical lines; the duplicate removed, as in beta.4). It starts with `## What you need to do`:
  - the **irreversible first-start conversion** of stored runs (677) with its safety steps, the 22 s measurement on synthetic data and "Rolling back is not supported: contact support instead";
  - **Model Routing is one switch, off by default**; anyone who relied on the automatic usage-limit switch must turn it on; the old setting is gone and may stay listed under Server Settings as a custom setting to delete;
  - the **two statements of the beta.4 notes that are no longer true** (the switch works with Model Routing off; the router cannot answer switch requests, 40-second wait), and `tickets/done/usage-limit-fallback-646/release-notes.md` corrected the same way (its 40-second sentence removed, its setting bullet replaced);
  - Windows launcher: run the install command again; desktop and Docker nodes as in beta.4; phone apps (TestFlight 1.5.15 build 367); pointers to older notes.
  - Then `## What's new since v1.5.15-beta.4` (all ten merged tickets that are user-visible; 546's test-only rounds are not mentioned) and `## Good to know`, including "Not in this release" (the one-response-one-block fix, the earlier-pages notice, the other node's owner reading "You") and the exhaustion-memory weakness. No internal IDs.
- Tickets' "What you need to do" sections used: 675's and 677's ("Upgrading") as the Task required; 680's install-again action; 673, 674, 622, 654, 37 and the peer runtime switch state that no user action is needed.
- **Not changed:** beta.4's published GitHub release page still carries the two now-untrue statements (this delivery edited only this release's notes and 646's source notes in the repository; `tickets/done/release-v1.5.15-beta.4/release-notes.md` is the record of what beta.4 published and was left as it is).

## Version / Tag / Release Commit

- With the HTTPS rewrite: `bash scripts/desktop-release.sh beta --branch finalize/release-v1.5.15-beta.5 --no-push`; its trust check passed (witness `v1.5.14-beta.6`, run 44901757001). `pnpm -C autobyteus-server-ts migrations:record-released` **added `20261130_message_sender_marks`** to `released-migration-order.json` (the first migration since beta.4; the registry-order test passed, `Tests 1 passed`). Release commit **`f5fbce68d3`** (`chore(release): bump workspace release version to 1.5.15-beta.5`; two files: `autobyteus-web/package.json` and `released-migration-order.json`), annotated tag **`v1.5.15-beta.5`** (tag object `1aa7147f00`, pointing at `f5fbce68d35430332013a0a299798406d2e126fa`).
- Branch: the ticket branch `codex/release-v1.5.15-beta.5` (one archive commit `c67ac8dc74`) was merged `--no-ff` into `finalize/release-v1.5.15-beta.5` (`bccd6fa62a`) on `origin/personal` `8f293d0440`. Secret Gate `origin/personal..HEAD` PASS (3 commits) before the push; hygiene and licensing passed on the merged state. `origin/personal` fast-forwarded `8f293d0440 → f5fbce68d3`, then the tag, at 2026-12-01T01:06:20Z. **The Project Task Manager was told in one line just before the tag push.** The tag has not been moved or deleted. `origin/personal` did not move from the start of delivery to the push.

## Release / Publication / Deployment

- Applicable: `Yes`. Method: `Release Script` (RELEASE.md, Cutting The Release).

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 46550643649 | success, attempt 1 (macOS Intel x64 and ARM64 passed the first time; no rerun) |
| Server Docker Release | 46550643591 | success, attempt 1 |
| Android APK Release | 46550643608 | success, attempt 1 |
| iOS App Store Connect Release | 46550643576 | success, attempt 1 |

- No job failed, so there is no failed-job table and no rerun. Android and Docker were seen finished at 01:15Z, iOS at 01:33Z and Desktop at 01:34Z (28 minutes after the push; beta.4: 25).

### iOS

- **Build: 1.5.15 (367)** (`iOS build number: 367`; `MARKETING_VERSION: 1.5.15`, `CURRENT_PROJECT_VERSION: 367`).
- Xcode_27.2, iPhoneOS SDK 27.2; "all 14 slots match the logo (on #1E3A8A)" (18 in beta.4: the iPad @1x slots were dropped by autobyteus-546 Round A); "The demo answers all 266 compiled operations" (265 in beta.4; the same count the local pre-tag reproduction gave); "Executed 91 tests, with 1 test skipped and 0 failures"; the UI smoke suite `Selected tests` passed (8 tests, 0 failures; the demo-scan test passed in 14.6 s).
- Upload: **"UPLOAD SUCCEEDED with no errors"**, Delivery UUID `b111b74e-3b91-44cc-9908-ed0b0305bc08`; **no ITMS message** (0 lines). Nothing sent to App Store review (`evidence/delivery/rollout-ios-key-lines.txt`).

### Published artifacts checked (`evidence/delivery/published-state.txt`)

- **Pre-release, not a draft**; **GitHub Latest stays `v1.5.14`**; target `f5fbce68d35430332013a0a299798406d2e126fa`.
- **27 of 27 assets** (2 Android, 6 server packages, 15 desktop files, 4 `latest*.yml`); the four `latest*.yml` (01:34:31Z) are newer than all six `autobyteus-server-*` files (last 01:14:58Z).
- Docker (registry API): **`:1.5.15-beta.5` = `:beta` = index `sha256:a6a8943f60…`**, linux/amd64 `sha256:72b495b44e…` and linux/arm64 `sha256:ad8566d6f8…`, the package jobs' digests ("The pushed … index lists linux/amd64 sha256:72b495b4… and linux/arm64 sha256:ad8566d6…"; "Moved `…-server:beta` to `…-server:1.5.15-beta.5`"). **`:latest` = `:1.5.14` = `sha256:70dee9a69e…`, unchanged**; `:1.5.15-beta.4` is still `sha256:949f43b9f0…`.
- **System level 2:** both image builds "System level 2: the system part is unchanged (61cd87f9…)" and "Wrote server-package.json: 1.5.15-beta.5 linux-<arch>, Node modules 127, system level 2, 67 migrations" (66 in beta.4, plus the new one); the released server package descriptions (x64 and arm64) have `systemLevel: 2`.
- Notes: the body starts with `## What you need to do` and equals `release-notes.md` plus one `**Full Changelog**` line.
- The Extensions catalog check passed again after publication, against the **tagged** source (`git show v1.5.15-beta.5:…`).
- **Not done, and only the founder can:** the packaged beta was **not run** here (the Task allows no test against his real data or nodes, and this delivery made no isolated install of the published beta). Unverified until he does them: updating the desktop app to beta.5 and the first-start conversion of his own stored runs (the only run of it on data of his size was 677's synthetic one, 22 s); a real usage-limit switch with Model Routing on (no gate can make a provider report a limit); the iPhone TestFlight update (optional: no phone-app source change).
- Release/publication result: `Completed`. Release notes handoff result: `Used`.

### How each of the founder's nodes gets the update (nothing was done to any of them)

- **Mac desktop app:** it updates itself. The Updater offers a beta to an install with **Settings > Updates > Receive beta updates** on, as soon as the release has its `latest*.yml` (01:34:31Z, after all six server packages). After the update, the app's first start runs the one-time conversion of the stored runs of its own node (22 s on synthetic data of his size; irreversible). This delivery did not restart, update or touch his running app.
- **docker-8001 and docker-8003** (the local containers `autobyteus-server-0` on port 8001 and `autobyteus-server-2` on port 8003, both on the `:beta` image tag; a third local node, `autobyteus-server-1`, is on port 50433): a desktop asks the Docker nodes whose registry entry has the automatic-update switch on for the same version 2 minutes after it starts (then every 60 minutes), and each node installs the signed server package in place, without a new image; the six server files were on the release 20 minutes before `latest*.yml`, so the nodes have them by then. For a node with the switch off: the node card's "Update to 1.5.15-beta.5", or `autobyteus-docker update --all` (in place), or `autobyteus-docker upgrade --all --tag beta` (a new image, system level 2 unchanged). Each node converts its own stored runs at its first start of the new server (irreversible). I did not read his node registry or settings, so I cannot say which nodes have the switch on.
- **ryan-ai-linux:** a separate machine with its own installation and its own teams. Its install type is not visible from this Mac and it was not touched. If it is a Docker node registered with the automatic-update switch on, the Mac app updates it as above; if it is a Linux desktop with **Receive beta updates** on, its AppImage updates itself from `latest-linux.yml` (the signed Linux records `*.AppImage.release.json[.sig]` are on the release); if it runs the server package, `autobyteus-docker update` or the node's update card. Whichever way, it converts its own stored runs once at its first start of this version.

## Repository Finalization

- Release commit `f5fbce68d3` and the tag are on `origin` (above). The record commit (this folder with the published state, `delivery-revision-record.md`, the iOS build number in the notes, `follow-ups.md`) follows on `origin/personal` as a fast-forward after a fetch and a Secret Gate.
- The founder's checkout, the worktree cleanup and the record copy: recorded in `delivery-revision-record.md` and the terminal message.

## Rollback Criteria

- Revert the release commit and the merges on `personal` and cut a new release. Desktop updates never downgrade; turning beta updates off waits for the next newer stable. `:beta` only moves forward; pin `:1.5.15-beta.4` or `:1.5.14` (the stable, which `:latest` still is) to go back on Docker.
- **This beta carries a migration that cannot be rolled back.** `20261130_message_sender_marks` rewrites stored runs once at a node's first start (a copy per file, an atomic rewrite, a re-read, then the copy is deleted: no backup folder remains), and no earlier version was checked against the converted files. RELEASE.md's Rollback: code moves forward with the data, no code makes older builds read it; problems are fixed forward with a newer release, and users who need to go back are told to contact support. The notes say so. Earlier irreversible conversions still stand (v1.5.14's saved organization runs; beta.3's removal of the old built-in Voice Input).
- Removing the migration from the registry, or editing `released-migration-order.json` by hand, is not a rollback: a node that already ran it keeps its converted runs.
- Changing the catalog key (or its built-in copy) would make every installed app refuse the other catalog; RELEASE.md says it is a coordinated change, never a fix for a failed run.

## Final Status

- Verification complete (RELEASE.md's checks, the Extensions catalog check ×4, the live smoke 13 of 13, the iOS icon and demo gates): `Yes`
- Repository finalization complete: recorded in `delivery-revision-record.md` after the record commit
- Release complete: `Yes` (four workflows green on attempt 1, 27 of 27 assets, pre-release, Docker `:beta` moved and `:latest` unchanged, TestFlight uploaded)
- Unresolved blocker: `None`. Unverified by design: the packaged beta on the founder's machine and nodes, and a real usage-limit switch (his checks above).
