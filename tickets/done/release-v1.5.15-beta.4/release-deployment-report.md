# Release Report — release-v1.5.15-beta.4 (autobyteus-671): beta v1.5.15-beta.4

Status: **released** — all four workflows succeeded on **attempt 1** (no failed job, no rerun), 27 of 27 assets, GitHub **pre-release** (GitHub Latest stays `v1.5.14`); **iOS 1.5.15 (366)** uploaded to TestFlight ("UPLOAD SUCCEEDED with no errors", no ITMS message); Docker `:beta` moved to the new beta, `:latest` stays on `v1.5.14`; images at **system level 2**; nothing sent to App Store review. **The live release smoke passed 13 of 13, Codex included** (no waiver was asked for or needed), and **the Extensions catalog check passed three times** (before the tag, right before the tag push, after publication).

## Release / Publication / Deployment Scope

- Release request (`handoff-release.md`): the Solution Designer, 2026-11-28; the Task (`/project_task_manager`, autobyteus-671), on the founder's word of 2026-11-28: "Go" (his answer to the PM asking for a new beta and whether the router gap is accepted for it).
- Base `origin/personal` @ `92d4d0dbdc` (re-checked before the smoke, before the cut and before the push: unchanged); `next-beta` → `1.5.15-beta.4`; no `v1.5.15-beta.4` tag existed locally or on origin before the push. The previous beta is `v1.5.15-beta.3`; GitHub Latest is `v1.5.14`.
- Content since `v1.5.15-beta.3` (94 commits; `evidence/delivery/pretag-tickets.txt`): **autobyteus-646** (a run whose runtime reaches its usage limit continues on another usable runtime), **autobyteus-669** (agent, team and org packages can carry a picture), **autobyteus-541** (a Team's live view recovers by itself; opening and refreshing a run show its real status; translated composer labels) and **autobyteus-670** (the Nodes page's sandbox label follows the Text size; the phone demo lists the new switch as unreachable), plus the finalization records.
- Checked from the diff `v1.5.15-beta.3..92d4d0dbdc` (`pretag-tickets.txt`): **no app-data or client-data migration, Prisma, Docker, workflow or script file changed (0 files), and RELEASE.md is unchanged.** The released migration order is unchanged (`migrations:record-released` changed nothing), so the release commit holds only the version bump. System level stays 2. The extensions catalog source did not change (0 files). Android and iOS source: 0 files changed, so the phone apps have no change since beta.3 (only the web demo's GraphQL lists under `autobyteus-web/demo/graphql` changed, 670's build-only fix). Codex-named source did change: `codex-error-kind.ts`, `codex-thread-lifecycle-event-converter.ts` and `codex-turn-event-converter.ts` (autobyteus-646's usage-limit error recognition) and two tests/fixtures, so the live Codex cases ran on changed Codex code.
- Settings facts for the notes, confirmed in the code (`autobyteus-server-ts/src/model-routing/model-routing-settings.ts`): `readUsageLimitSwitchEnabled` is on unless set to `false`; `readModelRoutingEnabled` is off unless set to `true`. The Task's known router gap (the built-in Model Router's instructions do not yet have the "Switch requests" section; autobyteus-667) is stated in one plain sentence in the notes' "What you need to do"; **the router template was not changed.**

## Project Release Guide

- `RELEASE.md` at `92d4d0dbdc` (unchanged since beta.3), followed end to end: the desktop signing-readiness check (with the process-only HTTPS rewrite of the `github.com-ryan` alias; the shared remote is unchanged), the Extensions catalog check (before every beta and stable tag), the Server Docker system-level check, licensing and hygiene checks, the Secret Gate over everything the release adds, the live release smoke, then `scripts/desktop-release.sh beta --branch finalize/release-v1.5.15-beta.4 --no-push`.
- **Deviation:** the finalize branch was fast-forwarded to the archived release ticket instead of merged `--no-ff` (it only adds record commits, as in earlier releases). Proposed fixes to RELEASE.md: none.
- The macOS in-job retry (`follow-ups.md` FU-001) is still unfixed and did not matter: macOS Intel x64 and ARM64 passed the first time.

## Checks Before Tagging

| Check | Result |
| --- | --- |
| **Extensions catalog check** (RELEASE.md), three times: 2026-11-28 20:00:10Z (before the tag), 20:03:46Z (right before the tag push), and after publication against the tagged source (`git show v1.5.15-beta.4:…`) | **PASS ×3**: the built-in `EXTENSIONS_CATALOG_PUBLIC_KEY_PEM` is not empty and equals the extensions repository's `catalog-public-key.pem`; the fixed release `catalog` holds `extensions-catalog.json` (894 bytes) and its `.sig`; the catalog lists `voice-input` 1.0.0; the app's own rule (Ed25519 over the raw catalog bytes, `node:crypto` verify) **verifies the signature with the built-in key**; the package release `voice-input-v1.0.0`'s asset digest `sha256:57e0a541…caf8d` equals the catalog entry; the catalog files were byte-identical across the three checks (894 bytes, the size beta.3's check recorded). Only public data was read; **the private signing key was never opened** (`pretag-extensions-catalog-check.txt`, `pretag-extensions-catalog-check-before-push.txt`, `postpublish-extensions-catalog-check.txt`) |
| `pnpm install --frozen-lockfile`; `pnpm -C autobyteus-server-ts prebuild` | exit 0 / exit 0 |
| `node scripts/desktop-package/check-release-trust.mjs` (HTTPS rewrite) | exit 0; witness `v1.5.14-beta.6`, run 44901757001, fingerprint `e26a2e74…`; run again by the release script, exit 0 (witness unchanged) |
| `node scripts/server-package/check-system-level.mjs` | exit 0: "System level 2: the system part is unchanged (61cd87f9a8cca3c3df207db0d7b36807f3dace192b9288b00102ff9c809725b7)" |
| `python3 scripts/check_licensing.py` / `check_repository_artifact_hygiene.py` | exit 0 ("Licensing is consistent", 8983 files) / exit 0 (106761 files; 106778 after the ticket was archived, run again, passed) |
| `scripts/check_secrets.sh v1.5.15-beta.3..HEAD` | **PASS** (94 commits, no secrets) |
| `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault python3 scripts/release_smoke.py`, run 1 (2026-11-28 20:00:16Z to 20:02:20Z, on `92d4d0dbdc`, no load imposed) | **exit 0, 13 of 13 PASS**: Claude 3/3, **Codex 3/3**, **Grok 3/3**, Antigravity 2/2, AutoByteus 2/2; models `claude haiku, codex gpt-5.6-luna, grok grok-4.7`; durations live 97 s, antigravity 18 s, autobyteus 8 s |

- Evidence: `evidence/delivery/pretag-*.log|txt`, `pretag-release-smoke-run1.{log,load-samples.log,grok-startups.jsonl}`, `smoke-run.sh`, `grok-log-extract.py` (timing and catalog fields only), `release-script.log`, `rollout-ios-key-lines.txt`, `published-state.txt`, `postpublish-extensions-catalog-check.txt`. A passing smoke deletes its own step logs, so the printed summary in `pretag-release-smoke-run1.log` is the record.
- **Codex ran for real and passed on the merged state**, including autobyteus-646's changed usage-limit error recognition. No waiver was involved; none of the standing Grok usage-limit waiver was needed either: **Grok passed 3/3**, with its 7 processes starting in 153 to 172 ms. The smoke's load (the host's own, nothing imposed): 1-minute average 31.77 before, then 32.96, 35.72, 38.36, 38.73, and 41.63 at the end.

## Release Decision

- Decision: `Beta`. Decided by: the Task and the founder's word "Go", through the Solution Designer, for this beta only.

## Release Notes

- `release-notes.md` (this folder), put above the generated notes of the pre-release with **one** `**Full Changelog**` line (the generated body had two identical lines; the duplicate removed). It starts with `## What you need to do`:
  - a normal update from `v1.5.15-beta.3` (no data conversion, no stored-data change, no Docker system change; a desktop app on beta updates itself);
  - the usage-limit switch is **on by default** and can be turned off in Settings → Model Routing (it works whether or not Model Routing is on);
  - the router gap in one sentence: Model Routing is off by default, and the built-in Model Router's instructions do not yet have the section for switch requests, so with Model Routing on every usage-limit switch waits up to 40 seconds for the router before the node's history picks the runtime;
  - agent pictures: nothing to do; phone apps: no change since beta.3, only your node's pages change (TestFlight 1.5.15 (366) only matches the version); Docker nodes as in beta.3 (`:latest` stays on v1.5.14); pointers to the beta.3, beta.2, beta.1 and v1.5.14 notes for older versions.
  - Then `## What's new since v1.5.15-beta.3` (usage-limit fallback, agent pictures, the Team's live-view recovery, opening or refreshing a run showing its real status, translated composer labels, the sandbox label) and `## Good to know`. No internal ids.
- Tickets' "What you need to do" sections used: none (autobyteus-541, 646, 669 and 670 each state that no user action is needed); the action items come from the Task's direction and this delivery's checks.

## Version / Tag / Release Commit

- With the HTTPS rewrite: `bash scripts/desktop-release.sh beta --branch finalize/release-v1.5.15-beta.4 --no-push`; its trust check passed (witness `v1.5.14-beta.6`, run 44901757001); `migrations:record-released` changed nothing (the registry-order test passed, `Tests 1 passed`). Release commit **`4a9115cda3`** (`chore(release): bump workspace release version to 1.5.15-beta.4`; one file, `autobyteus-web/package.json`), annotated tag **`v1.5.15-beta.4`** (tag object `428b0d0a84`, pointing at `4a9115cda3afce10e34fc2948d795f735474f276`).
- Secret Gate `origin/personal..HEAD` PASS (2 commits) before the push; `origin/personal` fast-forwarded `92d4d0dbdc → 4a9115cda3`, then the tag, at 20:04:01Z on 2026-11-28. **The Project Task Manager was told in one line just before the tag push, as the Task asked** (no reply was needed). The tag has not been moved or deleted.

## Release / Publication / Deployment

- Applicable: `Yes`. Method: `Release Script` (RELEASE.md, Cutting The Release).

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 46184408513 | success, attempt 1 (macOS Intel x64 and ARM64 passed the first time; no rerun) |
| Server Docker Release | 46184408523 | success, attempt 1 |
| Android APK Release | 46184408535 | success, attempt 1 |
| iOS App Store Connect Release | 46184408522 | success, attempt 1 |

- No job failed, so there is no failed-job table and no rerun. Android and Docker were seen finished at 20:10Z and 20:13Z, Desktop at 20:29Z, iOS at 20:33Z.

### iOS

- **Build: 1.5.15 (366)** (`iOS build number: 366`; `MARKETING_VERSION: 1.5.15`, `CURRENT_PROJECT_VERSION: 366`).
- Xcode_27.2, iPhoneOS SDK 27.2; "all 18 slots match the logo (on #1E3A8A)"; "The demo answers all 265 compiled operations" (261 in beta.3: the node added operations, and 670 lists the new switch as unreachable on the demo); "Executed 91 tests, with 1 test skipped and 0 failures"; the UI smoke suite `Selected tests` passed (8 tests, 0 failures; the demo-scan test passed in 19.4 s).
- Upload: **"UPLOAD SUCCEEDED with no errors"**, Delivery UUID `743ba34e-5132-4ba8-a95e-fc602d34814c`; **no ITMS message** (0 lines). Nothing sent to App Store review; no reply to Apple (`evidence/delivery/rollout-ios-key-lines.txt`).

### Published artifacts checked (`evidence/delivery/published-state.txt`)

- **Pre-release, not a draft**; **GitHub Latest stays `v1.5.14`**; target `4a9115cda3afce10e34fc2948d795f735474f276`.
- **27 of 27 assets** (2 Android, 6 server packages, 15 desktop files, 4 `latest*.yml`); the four `latest*.yml` (20:28:50Z) are newer than all six `autobyteus-server-*` files (last 20:12:23Z).
- Docker (registry API): **`:1.5.15-beta.4` = `:beta` = index `sha256:949f43b9f0…`**, linux/amd64 `sha256:94107bf880…` and linux/arm64 `sha256:6925b8ebd8…`, the package jobs' digests ("The pushed … index lists linux/amd64 sha256:94107bf8… and linux/arm64 sha256:6925b8eb…"; "Moved `…-server:beta` to `…-server:1.5.15-beta.4`"). **`:latest` = `:1.5.14` = `sha256:70dee9a69e…`, unchanged**; `:1.5.15-beta.3` is still `sha256:3563156dab…`.
- **System level 2:** both image builds "System level 2: the system part is unchanged (61cd87f9…)" and "Wrote server-package.json: 1.5.15-beta.4 linux-<arch>, Node modules 127, system level 2, 66 migrations" (the same 66 as beta.3); the released server package descriptions (x64 and arm64) have `systemLevel: 2`.
- Notes: the body starts with `## What you need to do` and equals `release-notes.md` plus one `**Full Changelog**` line.
- The Extensions catalog check passed again after publication, against the **tagged** source: see Checks Before Tagging.
- **Not done, and only the founder can:** the packaged beta was **not run** here (the Task allows no test against his real data, and this delivery made no isolated install of the published beta). Unverified until he does them: updating the desktop app to beta.4; seeing a usage-limit switch happen (the switch is on by default; it needs a runtime that actually hits its limit, which no gate here could cause: the Codex cases ran with Codex under its limit); an agent picture from a package that ships one; the iPhone TestFlight update (optional: no phone-app change).
- Release/publication result: `Completed`. Release notes handoff result: `Used`.

## Repository Finalization

- Release commit `4a9115cda3` and the tag are on `origin` (above). The record commit (this folder, with the iOS build number, the published state, `delivery-revision-record.md` and `follow-ups.md`) follows on `origin/personal` as a fast-forward after a fetch and a Secret Gate.
- The founder's checkout, the worktree cleanup and the record copy: recorded in the terminal message and `delivery-revision-record.md`.

## Rollback Criteria

- Revert the release commit and the merges on `personal` and cut a new release. Desktop updates never downgrade; turning beta updates off waits for the next newer stable. `:beta` only moves forward; pin `:1.5.15-beta.3` or `:1.5.14` (the stable, which `:latest` still is) to go back on Docker.
- This beta adds no app-data or client-data migration and no data conversion. The node keeps a record of each usage-limit switch for 90 days and remembers used-up models until their reset; both are data this version writes and an older version ignores. A user who already started `v1.5.14` has had saved organization runs converted (autobyteus-29), and one who started beta.3 has had the old built-in Voice Input removed: neither can be undone by a release (RELEASE.md, Rollback).
- Changing the catalog key (or its built-in copy) would make every installed app refuse the other catalog; RELEASE.md says it is a coordinated change, never a fix for a failed run.

## Final Status

- Verification complete (RELEASE.md's checks, the Extensions catalog check ×3, the live smoke 13 of 13): `Yes`
- Repository finalization complete: recorded in `delivery-revision-record.md` after the record commit
- Release complete: `Yes` (four workflows green on attempt 1, 27 of 27 assets, pre-release, Docker `:beta` moved and `:latest` unchanged, TestFlight uploaded)
- Unresolved blocker: `None`. Unverified by design: the packaged beta on the founder's machine (his checks above).
