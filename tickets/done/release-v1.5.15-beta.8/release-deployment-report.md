# Release Report — release-v1.5.15-beta.8 (autobyteus-719): beta v1.5.15-beta.8

Status: **released** — tag `v1.5.15-beta.8` on `0aa999bdc2`; all four workflows succeeded on **attempt 1** (no failed job, no rerun); 27 of 27 assets; GitHub **pre-release** (GitHub Latest stays `v1.5.14`); **iOS 1.5.15 (370)** uploaded to TestFlight; Docker `:beta` moved to the new beta, `:latest` unchanged on `v1.5.14`; system level 2. **The live release smoke passed 13 of 13, Claude, Codex and Grok run for real; nothing was waived.** No migration changed since beta.7, so rolling back is safe.

## Release / Publication / Deployment Scope

- Release request (`handoff.md`): the Project Task Manager's Task autobyteus-719, through the Solution Designer, 2026-12-03, on the founder's go: "just release from the latest origin/personal; you plan step by step; I trust you". Not covered: a stable release, any waiver, the `application-sdk-v*` tag, any Docker command against the real daemon, the founder's vault and data.
- **Release head: `ca6f2adb64c0f942bb6cdf5cc330b6c5f708e637`**, the head of `origin/personal` at the start of the release (06:13Z) under the PM's merge freeze. It did not move before the tag push (fetched again before the smoke, before the cut and before the push).
- Content (15 first-parent merges since `v1.5.15-beta.7`): autobyteus-685 Rounds E, E2, E3; autobyteus-39 Round A; 623; 696; 704; 705; 45 (SDK publishing prepared; **nothing published to npm**); tests and docs 697, 701, 702, 707, 708 Round 1, 698.
- Not in it: autobyteus-688 Part B, 219, 695, 718, 708 Round 2, 713, 706 and every branch in flight. Nothing was merged for this release.
- No change since beta.7 in `autobyteus-server-ts/src/app-data-migrations` or `autobyteus-server-ts/prisma`, in the Android or iOS projects; `released-migration-order.json` unchanged.

## Project Release Guide

- `RELEASE.md` at `ca6f2adb64`: signing readiness, licensing, hygiene, Secret Gate, live release smoke, Extensions catalog check, `scripts/desktop-release.sh beta --branch finalize/release-v1.5.15-beta.8 --no-push`, beta notes with a user action, watching the rollout. `TESTING.md` for the typechecks and the fresh-start build.
- Whole server and web suites were not rerun (they ran per ticket; TESTING.md places them there).
- Test and build processes that could start a server (smoke, fresh-start build, iOS demo build) ran under `env -i` with an allowlist. No `docker` command was run; Docker tags were read through the registry HTTP API. The founder's vault, data, app and nodes were not touched.

## Checks Before Tagging

| Check | Result (evidence in `evidence/delivery/`) |
| --- | --- |
| `python3 scripts/check_licensing.py`, `check_repository_artifact_hygiene.py` | pass, on the head and on the release commit (`pretag-gates.txt`) |
| `scripts/check_secrets.sh v1.5.15-beta.7..HEAD` | **PASS**, 191 commits; and `origin/personal..HEAD` PASS before the push |
| Desktop signing readiness | exit 0; witness `v1.5.14-beta.6`, run 44901757001, fingerprint `e26a2e74…` (see FU-719-01) |
| Extensions catalog check, ×3 (before tagging, before the tag push, after publication against the tag) | **PASS** each time: built-in key equals the repository's, signature verifies, `voice-input` 1.0.0 and `private-network` 1.0.0 listed, same catalog bytes (`c9dcaf97…`); package asset digests equal the catalog entries |
| `pnpm install --frozen-lockfile`, server `prebuild` | exit 0 |
| Server and web typecheck | **PASS** at baseline; 0 production errors (test files: server 965 in 296, web 85 in 35, both equal to baseline) |
| `pnpm check:contract-dist`, server Docker system level | pass; system level 2 unchanged |
| Fresh-start build (fresh clone, desktop macOS ARM64, the job's build and both verify steps) | **PASS**, 06:24:59Z to 06:32:31Z (`pretag-fresh-start-build.txt`). Not tested here: signing, notarization, the other operating systems; the server image (no Docker allowed); Android unchanged |
| iOS job gates (icon check, bundled-demo build on the fresh clone) | pass; 273 compiled operations answered |
| Windows launcher workflow on the head | **success**, run 47049205626, push event on `ca6f2adb64`, 32 checks PASS (`pretag-windows-launcher-run-47049205626.txt`) |
| Application SDK `verify` on the head (started by the same branch push) | success, run 47049205598; **Publish to npm: skipped** |
| **Live release smoke**, 06:34:06Z to 06:36:24Z, on `ca6f2adb64` | **exit 0, 13 of 13 PASS**: Claude 3/3, **Codex 3/3**, **Grok 3/3**, Antigravity 2/2, AutoByteus 2/2; models `claude haiku, codex gpt-5.6-luna, grok grok-4.7`; live 108 s, antigravity 19 s, autobyteus 9 s; host load about 35 to 41 from other work |

- The Task's known risk (the test vault's expired OpenAI key) did not apply: the Codex smoke scenarios use the signed-in Codex CLI. **No waiver was asked for or needed.**
- The smoke ran on `ca6f2adb64`; the tagged commit adds only the version number in `autobyteus-web/package.json`.
- How the Windows run was started (the workflow has no manual dispatch): temporary branch `codex/autobyteus-661-release-v1.5.15-beta.8-windows-check`. First created at the head (no run: no new commits), deleted, created at `9a77fba5bc` and fast-forwarded to the head, which ran it. Branch deleted after both runs finished.

## Release Decision

- Decision: `Beta`. Decided by: the founder (2026-12-03), through the Project Task Manager (autobyteus-719) and the Solution Designer.

## Release Notes

- Published body = `release-notes.md` (this folder) plus one `**Full Changelog**` line (`evidence/delivery/release-body-published.md`): `## What you need to do` (Docker nodes; database, log and memory locations; application pages in a sandbox; the `.env` note) and `## Known problems in this beta`.
- Tickets' sections used: autobyteus-623 (Docker; database location), autobyteus-39 (application sandbox), and a note from autobyteus-705 (`.env`). The two known problems are the PM's.
- **Docker is worded as optional** (PM correction). Two details were made more exact against the launcher source than the suggested wording: the command is `upgrade --all`, and the new launcher's `access-code` also applies its configuration, so it recreates an older node once too.
- **Known problems:** RELEASE.md neither provides for nor forbids such a section; it is user-facing and functional, so it was included, without internal numbers.
- **Edited out of the generated body:** GitHub's `## What's Changed` block (present twice) listed only PR #3, a check-only draft with an internal ticket number and "do not merge" in its title, and the second `Full Changelog` line. RELEASE.md says release notes leave internal IDs out. Original: `release-body-generated-original.md`.
- No "What's new" summary was added: the request asked for generated notes plus the hand-written section.

## Version / Tag / Release Commit

- With the process-only HTTPS rewrite: `bash scripts/desktop-release.sh beta --branch finalize/release-v1.5.15-beta.8 --no-push`. `migrations:record-released` changed nothing (registry-order test passed). Release commit **`0aa999bdc22d67a4b39fc4aad6f9db816091ebda`** (`chore(release): bump workspace release version to 1.5.15-beta.8`; one file; parent `ca6f2adb64`), annotated tag **`v1.5.15-beta.8`** (tag object `5ca5b2eacb`).
- `origin/personal` fast-forwarded `ca6f2adb64 → 0aa999bdc2` at 06:38:42Z, tag pushed at 06:38:44Z. The tag was not moved or deleted.

## Release / Publication / Deployment

- Applicable: `Yes`. Method: `Release Script`.

| Workflow | Run | Result | Finished |
| --- | --- | --- | --- |
| Android APK Release | 47051619145 | success, attempt 1 | 06:56:58Z |
| Server Docker Release | 47051619131 | success, attempt 1 | 07:04:56Z |
| Desktop Release | 47051619179 | success, attempt 1 | 07:12:31Z |
| iOS App Store Connect Release | 47051619210 | success, attempt 1 | 07:44:12Z |

### Verified after publication

- **Pre-release, not a draft; GitHub Latest stays `v1.5.14`**; target `0aa999bdc2`.
- **27 of 27 assets**; the four `latest*.yml` (07:12:28Z) are newer than all six server package files (last 07:04:50Z).
- Updater metadata: all four say `1.5.15-beta.8` and name published assets with matching sizes (the Windows file carries no size, as in beta.7). Both AppImage release records match their files' size and sha256 and **verify with the configured desktop public key**; an altered copy is refused.
- Android: the `.sha256` file equals the APK's digest. Server packages: version `1.5.15-beta.8`, system level 2, 68 migrations (x64 and arm64).
- Docker (registry API): **`:1.5.15-beta.8` = `:beta` = `sha256:12bd3d995daa1d539416eb61d9ef7a2829010e43e3ebcc394248f2a7b1f726b4`** (amd64 `sha256:4379acb7…`, arm64 `sha256:92eb9418…`); **`:latest` = `:1.5.14` = `sha256:70dee9a69e…`, unchanged**.
- iOS: **1.5.15 (370)**, Xcode 27.2; 91 unit tests (1 skipped, 0 failures) and the UI suites passed; **"UPLOAD SUCCEEDED with no errors"**, Delivery UUID `647bce89-dedd-42f6-8f4d-d551c9467755`; no ITMS message. Nothing sent to App Store review.
- Notes: the published body starts with `## What you need to do`.

### Not verified

- The published beta was **not installed or run** on the founder's machine or nodes, and no update from beta.7 was exercised.
- The published server images were not run (no Docker command allowed). The Windows launcher check uses a fake Docker.
- A desktop app with **Settings > Updates > Receive beta updates** on updates itself to this beta; the restart interrupts running agents.

## Repository Finalization

- Release commit and tag on `origin` (above).
- The founder's checkout was fast-forwarded to the release commit `0aa999bdc2` (`--ff-only`); its 47 uncommitted entries are identical before and after.
- This record is a docs-only commit on `personal` after the tag. Its push, the checkout's following fast-forward, the record copy and the cleanup are reported in the terminal message and the record copy.

## Rollback Criteria

- **Rolling back to beta.7 is safe:** no migration or Prisma change, nothing stored in a new form. An older server derives the same default database file. Revert and cut a new release; never move or delete the published tag. Desktop updates never downgrade; `:beta` only moves forward (pin `:1.5.15-beta.7` to go back on Docker).

## Final Status

- Verification complete: `Yes`
- Release complete: `Yes`
- Unresolved blocker: `None`. Follow-ups: `follow-ups.md` (FU-719-01 to 04).
