# Release Report — release-v1.5.15-beta.6 (autobyteus-689): beta v1.5.15-beta.6

Status: **released** — all four workflows succeeded on **attempt 1** (no failed job, no rerun), 27 of 27 assets, GitHub **pre-release** (GitHub Latest stays `v1.5.14`); **iOS 1.5.15 (368)** uploaded to TestFlight ("UPLOAD SUCCEEDED with no errors", no ITMS message); Docker `:beta` moved to the new beta, `:latest` stays on `v1.5.14`; images at **system level 2**; nothing sent to App Store review. **The live release smoke passed 13 of 13, Claude, Codex and Grok all run for real** (no waiver was asked for or needed), and **the Extensions catalog check passed four times**. **No migration, so no data conversion and a safe rollback.**

## Release / Publication / Deployment Scope

- Release request (`handoff-release.md`): the Solution Designer, 2026-12-01, for the Project Task Manager's Task autobyteus-689. The gate message was "START NOW": autobyteus-688 found that the conversation-order bug the founder saw in beta.5 fails on the `v1.5.15-beta.5` tag and passes on `origin/personal` `e11a7373a2`, and the founder's standing word is to release immediately when it is already fixed.
- Base `origin/personal` @ `e11a7373a2`, 32 commits since `v1.5.15-beta.5` (`evidence/delivery/pretag-tickets.txt`); no `v1.5.15-beta.6` tag existed locally or on `origin`. The previous beta is `v1.5.15-beta.5`; GitHub Latest is `v1.5.14`.
- Content (first-parent merges): **autobyteus-681** one agent response is one block (`585526d725`), **autobyteus-684** an Org started from its own view keeps a working composer (`d8df477ad6`), **autobyteus-685 Round A** test code plus `TESTING.md` +12 lines (`08dae358b0`, `9f39fa40e3`). Not in it: autobyteus-685 Round B and later and the open follow-ups (`follow-ups.md`).
- Release-relevant files outside `tickets/` since beta.5 (`pretag-tickets.txt`): `autobyteus-web` (services, stores, types, utils, tests, docs), one server type file (`run-projection-types.ts`), server tests, and `TESTING.md`. **No app-data migration, Prisma, workflow, script, Docker, extensions, iOS, Android or `RELEASE.md` file changed**, so no new migration is recorded and the release can be rolled back safely (nothing stored changes).

## Project Release Guide

- `RELEASE.md` at `e11a7373a2` (unchanged since beta.5), followed end to end: the desktop signing-readiness check, the Extensions catalog check, the Server Docker system-level check, licensing and hygiene checks, the Secret Gate over everything the release adds, the live release smoke, then `scripts/desktop-release.sh beta --branch finalize/release-v1.5.15-beta.6 --no-push`.
- Deviations: none. Proposed fixes to RELEASE.md: none.
- Every test process ran under `env -i` with an allowlist (PATH, HOME, USER, LOGNAME, TMPDIR, `AUTOBYTEUS_TEST_VAULT`); this shell holds the host server's environment, including `DATABASE_URL`, which a test server must never inherit. No process touched the founder's app, database or nodes.

## Checks Before Tagging

| Check | Result |
| --- | --- |
| `node scripts/desktop-package/check-release-trust.mjs` (process-only HTTPS rewrite of the `github.com-ryan` alias; the shared remote is unchanged), 2026-12-01 09:05Z | exit 0; witness `v1.5.14-beta.6`, run 44901757001, fingerprint `e26a2e74…`, attempt 1 (`preflight-signing-trust.txt`) |
| **Extensions catalog check** (`catalog-check.sh`), 2026-12-01 09:06Z | **PASS**: the built-in `EXTENSIONS_CATALOG_PUBLIC_KEY_PEM` equals the extensions repository's `catalog-public-key.pem`; the release `catalog` holds `extensions-catalog.json` (894 bytes, sha256 `3ec9b391…f96f`, identical to beta.5's) and its `.sig`; the catalog lists `voice-input` 1.0.0; the signature verifies with the built-in key; the source file is unchanged. Public data only; the private key was never opened (`preflight-extensions-catalog-check.txt`). Repeated before the cut, right before the tag push and after publication (`pretag-extensions-catalog-check-before-the-cut.txt`, `…-before-push.txt`, `postpublish-extensions-catalog-check.txt`): identical each time |
| Provider usability (`preflight-providers.txt`) | Claude signed in, one tiny turn on haiku answered; Codex signed in, one tiny turn on gpt-5.6-luna answered; Grok logged in on grok-4.7 (no probe turn) |
| Machine and GitHub | 338 GiB free on `/`; `gh` signed in with `repo`, `workflow`, `read:org`; 15 of 15 required release secrets present; the last runs of the four release workflows are beta.5's, all success; nothing queued or running. The host's own load was 38 to 45 before the checks |
| `pnpm install --frozen-lockfile`; `pnpm -C autobyteus-server-ts prebuild` | exit 0 / exit 0 |
| `node scripts/server-package/check-system-level.mjs` | exit 0: "System level 2: the system part is unchanged (61cd87f9…)" |
| `python3 scripts/check_licensing.py` / `check_repository_artifact_hygiene.py` | exit 0 ("Licensing is consistent") / exit 0 (108031 tracked files) |
| `scripts/check_secrets.sh v1.5.15-beta.5..HEAD` | **PASS** (the Secret Gate over everything the release adds, 32 commits) |
| The iOS job's gates, reproduced locally (`pretag-ios-gates.log`) | `ios-icon:check` exit 0 ("all 14 slots match the logo"); the bundled-demo build exit 0: "The demo answers all 266 compiled operations" (as in beta.5) |
| **Live release smoke**, run 1 (2026-12-01 09:08:33Z to 09:12:38Z, on `e11a7373a2`, no load imposed by this delivery, under `env -i`) | **exit 0, 13 of 13 PASS**: Claude 3/3, **Codex 3/3**, **Grok 3/3**, Antigravity 2/2, AutoByteus 2/2; models `claude haiku, codex gpt-5.6-luna, grok grok-4.7`; durations live 139 s, antigravity 71 s, autobyteus 33 s (longer than beta.5's 100/19/8 s because the host's own load rose from 65 to 220 during the run, from other work on this machine; Grok's 7 processes started in at most 581 ms). `pretag-release-smoke-run1.log`, `.load-samples.log`, `.grok-startups.jsonl` |

- **No waiver was asked for or needed:** Claude, Codex and Grok all ran for real and passed (Grok's standing usage-limit waiver was not used).
- Evidence: `evidence/delivery/`. A passing smoke deletes its own step logs, so the printed summary in `pretag-release-smoke-run1.log` is the record.

## Release Decision

- Decision: `Beta`. Decided by: the founder's standing word of 2026-12-01 (release immediately when the bug he saw is already fixed) and every-release-is-the-latest-`origin/personal`, through the Project Task Manager (autobyteus-689) and the Solution Designer.

## Release Notes

- `release-notes.md` (this folder), put above the generated notes of the pre-release with **one** `**Full Changelog**` line (the generated body had two identical lines; the duplicate removed). It starts with `## What you need to do`:
  - a normal update from beta.5: no data conversion (beta.5's one-time conversion already ran), nothing stored differently, so going back to beta.5 works with the same data; older than beta.5 is not supported because of beta.5's conversion;
  - **beta.5's stray tool-call blocks in a Team member's conversation (old tool calls drawn after the newest text) are fixed by this beta**, said plainly;
  - the desktop update restarts the app and interrupts running agents; Docker nodes as in beta.5 (system level 2 unchanged); phone apps (TestFlight 1.5.15 build 368); pointers to the beta.5 notes and older.
  - Then `## What's new since v1.5.15-beta.5` (one response is one block, live and after a load, on desktop and phone; an Org started from its own view keeps a working composer) and `## Good to know`: what is **not** in it (the open items of beta.5's notes, all still true, none fixed here) and a correction to beta.5's known-problems line about an Organization "showing nothing live", which the 684 investigation found to be a composer problem. No internal IDs.
- Tickets' sections used: the 681 and 684 `release-notes.md` (neither has an upgrade action); the Task's direction for the beta.5 statement.

## Version / Tag / Release Commit

- With the HTTPS rewrite: `bash scripts/desktop-release.sh beta --branch finalize/release-v1.5.15-beta.6 --no-push`; its trust check passed (witness `v1.5.14-beta.6`, run 44901757001). `pnpm -C autobyteus-server-ts migrations:record-released` **changed nothing** (the registry-order test passed, `Tests 1 passed`), so the release commit holds only the version bump. Release commit **`b0b34c8fe0`** (`chore(release): bump workspace release version to 1.5.15-beta.6`; one file, `autobyteus-web/package.json`), annotated tag **`v1.5.15-beta.6`** (tag object `07bb95ec3c`, pointing at `b0b34c8fe07bbec9aaf733ba2650d11a133cdfd3`).
- Branch: the ticket branch `codex/release-v1.5.15-beta.6` (one archive commit `0581e08406`) was merged `--no-ff` into `finalize/release-v1.5.15-beta.6` (`0312ca7037`) on `origin/personal` `e11a7373a2`. Secret Gate `origin/personal..HEAD` PASS (3 commits) before the push; hygiene and licensing passed on the merged state. `origin/personal` fast-forwarded `e11a7373a2 → b0b34c8fe0`, then the tag, at 2026-12-01T09:15:20Z. **The Project Task Manager was told in one line just before the tag push.** The tag has not been moved or deleted. `origin/personal` did not move from the start of delivery to the push (the PM had asked the other teams not to land).

## Release / Publication / Deployment

- Applicable: `Yes`. Method: `Release Script` (RELEASE.md, Cutting The Release).

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 46614636953 | success, attempt 1 (macOS Intel x64 and ARM64 passed the first time; no rerun) |
| Server Docker Release | 46614637585 | success, attempt 1 |
| Android APK Release | 46614636925 | success, attempt 1 |
| iOS App Store Connect Release | 46614637076 | success, attempt 1 |

- No job failed, so there is no failed-job table and no rerun. Android finished at 09:23Z, Docker at 09:24Z, Desktop at 09:50Z and iOS at 09:58Z: **43 minutes after the push**, longer than beta.5's 28 and beta.4's 25. The time went to the runners, not to a failure: the macOS ARM64 Electron build step ran 23 minutes before it passed (beta.5: 17; the Intel one in this run: 14), and the iOS UI suite took 358 s against 184 s in beta.5 (the demo-scan test passed in 38.7 s against 14.6 s, first attempt). Nothing was rerun.

### iOS

- **Build: 1.5.15 (368)** (`iOS build number: 368`; `MARKETING_VERSION: 1.5.15`, `CURRENT_PROJECT_VERSION: 368`).
- Xcode_27.2, iPhoneOS SDK 27.2; "all 14 slots match the logo (on #1E3A8A)"; "The demo answers all 266 compiled operations"; "Executed 91 tests, with 1 test skipped and 0 failures"; the UI smoke suite passed (8 tests, 0 failures).
- Upload: **"UPLOAD SUCCEEDED with no errors"**, Delivery UUID `5f4a0a11-716d-4c5d-ad57-361d1b570d43`; **no ITMS message** (0 lines). Nothing sent to App Store review (`evidence/delivery/rollout-ios-key-lines.txt`).

### Published artifacts checked (`evidence/delivery/published-state.txt`)

- **Pre-release, not a draft**; **GitHub Latest stays `v1.5.14`**; target `b0b34c8fe07bbec9aaf733ba2650d11a133cdfd3`.
- **27 of 27 assets** (2 Android, 6 server packages, 15 desktop files, 4 `latest*.yml`); the four `latest*.yml` (09:50:50Z) are newer than all six `autobyteus-server-*` files (last 09:24:02Z).
- Docker (registry API): **`:1.5.15-beta.6` = `:beta` = index `sha256:0fb4055c33…`**, linux/amd64 `sha256:bad8524845…` and linux/arm64 `sha256:b6a3014aa0…`, the package jobs' digests ("Moved `…-server:beta` to `…-server:1.5.15-beta.6`"). **`:latest` = `:1.5.14` = `sha256:70dee9a69e…`, unchanged**.
- **System level 2:** both image builds "System level 2: the system part is unchanged (61cd87f9…)" and "Wrote server-package.json: 1.5.15-beta.6 linux-<arch>, Node modules 127, system level 2, 67 migrations" (the same 67 as beta.5); the released server package descriptions (x64 and arm64) have `systemLevel: 2`.
- Notes: the body starts with `## What you need to do` and equals `release-notes.md` plus one `**Full Changelog**` line.
- The Extensions catalog check passed again after publication, against the **tagged** source.
- **Not done, and only the founder can:** the packaged beta was **not run** here (no test against his real data or nodes; no isolated install of the published beta). Unverified until he does it: updating the desktop app to beta.6 and seeing a Team member's conversation as one block (autobyteus-688 showed on `origin/personal` `e11a7373a2`, the code of this release, that his bug is fixed; this delivery did not repeat that); a real usage-limit switch with Model Routing on (no gate can cause one); the optional iPhone TestFlight update.
- Release/publication result: `Completed`. Release notes handoff result: `Used`.

### How each of the founder's nodes gets the update (nothing was done to any of them)

- **Mac desktop app:** it updates itself, if **Settings > Updates > Receive beta updates** is on, as soon as the release has its `latest*.yml` (09:50:50Z, after all six server packages). **The update restarts the app and interrupts running agents**, so let them finish first. No data conversion happens at its first start (this beta changes nothing stored). This delivery did not restart, update or touch his running app.
- **docker-8001 and docker-8003** (the local containers `autobyteus-server-0` on port 8001 and `-2` on port 8003, on the `:beta` image tag; a third local node, `autobyteus-server-1`, on port 50433): a desktop asks the Docker nodes whose registry entry has the automatic-update switch on for the same version 2 minutes after it starts (then every 60 minutes), and each node installs the signed server package in place, without a new image; the six server files were on the release 26 minutes before `latest*.yml`. For a node with the switch off: the node card's "Update to 1.5.15-beta.6", or `autobyteus-docker update --all` (in place), or `autobyteus-docker upgrade --all --tag beta` (a new image, system level 2 unchanged). I did not read his node registry, so I cannot say which nodes have the switch on. A node that is still on a version older than beta.5 would convert its stored runs once at its first start of this version (beta.5's conversion).
- **ryan-ai-linux:** a separate machine with its own installation; its install type is not visible from this Mac and it was not touched. If it is a Docker node registered with the automatic-update switch on, the Mac app updates it as above; if it is a Linux desktop with **Receive beta updates** on, its AppImage updates itself from `latest-linux.yml` (the signed `*.AppImage.release.json[.sig]` are on the release); if it runs the server package, `autobyteus-docker update` or the node's update card.

## Repository Finalization

- **`origin/personal` moved after the tag.** At the record commit, `origin/personal` was `90264d23f0`: another team's autobyteus-43 (the Codex app-server cleanup lock: `88ac6f7057`, record `90264d23f0`) was finalized at 09:35 to 09:42Z, 20 to 27 minutes after the tag push (09:15:20Z; the PM had asked the other teams to wait). **It is not in `v1.5.15-beta.6`** (the tag is on `b0b34c8fe0` and was not moved); it ships with the next release. This delivery fetched, rebased its one unpushed record commit onto the new tip (no file overlap: only this ticket folder), re-ran the Secret Gate and the hygiene check on the result, and only then pushed.
- Release commit `b0b34c8fe0` and the tag are on `origin` (above). The record commit (this folder with the published state, `delivery-revision-record.md`, the iOS build number in the notes, `follow-ups.md`) follows on `origin/personal` as a fast-forward after a fetch and a Secret Gate.
- The founder's checkout, the worktree cleanup and the record copy: recorded in `delivery-revision-record.md` and the terminal message.

## Rollback Criteria

- **This beta can be rolled back safely:** it carries no app-data migration and stores nothing differently from beta.5 (`autobyteus-server-ts/src/app-data-migrations`, Prisma, workflows, scripts, Docker and `RELEASE.md` are unchanged; `released-migration-order.json` is unchanged). Revert the release commit and the merges on `personal` and cut a new release. Desktop updates never downgrade: turning beta updates off waits for the next newer stable, and an installed beta.5 can be installed again by hand. `:beta` only moves forward; pin `:1.5.15-beta.5` or `:1.5.14` to go back on Docker.
- **Not rolled back by any release:** beta.5's one-time conversion of stored runs (`20261130_message_sender_marks`, irreversible), v1.5.14's conversion of saved organization runs, and beta.3's removal of the old built-in Voice Input. Do not install a version older than beta.5 on a node that has run beta.5.
- Changing the catalog key (or its built-in copy) would make every installed app refuse the other catalog; RELEASE.md says it is a coordinated change, never a fix for a failed run.

## Final Status

- Verification complete (RELEASE.md's checks, the Extensions catalog check ×4, the live smoke 13 of 13, the iOS icon and demo gates): `Yes`
- Repository finalization complete: recorded in `delivery-revision-record.md` after the record commit
- Release complete: `Yes` (four workflows green on attempt 1, 27 of 27 assets, pre-release, Docker `:beta` moved and `:latest` unchanged, TestFlight uploaded)
- Unresolved blocker: `None`. Unverified by design: the packaged beta on the founder's machine and nodes, and a real usage-limit switch (his checks above).
