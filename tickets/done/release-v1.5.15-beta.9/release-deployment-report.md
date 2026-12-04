# Release Report — release-v1.5.15-beta.9 (autobyteus-730): beta v1.5.15-beta.9 (partial) and its replacement v1.5.15-beta.10

Status: **v1.5.15-beta.10 released and verified**: tag `v1.5.15-beta.10` on `9ffd975a3b`; all four workflows succeeded on **attempt 1**; 27 of 27 assets; GitHub **pre-release** (GitHub Latest stays `v1.5.14`); **iOS 1.5.15 (372)** uploaded to TestFlight; Docker `:beta` = `:1.5.15-beta.10`, `:latest` unchanged. **v1.5.15-beta.9 is a partial pre-release** (tag `ad7263b654`, left in place): its Server Docker stage failed because of a build-file bug of ours, so it has no server packages, no Docker image and no desktop update files; its body starts with an INCOMPLETE notice.

## Release / Publication / Deployment Scope

- Request (`handoff.md`): the founder, 2026-12-04, in his own words: "can we release a new beta", through the Project Task Manager's Task autobyteus-730 and the Solution Designer. Not covered: a stable release, any waiver beyond the founder's own words, the `application-sdk-v*` tag or any applications-listing release, Docker against the real daemon, anything of the founder's (vault, data, app, nodes).
- After the beta.9 failure the PM ruled (and the founder's "you decide, you know best" covered) a replacement beta, **v1.5.15-beta.10**, with five conditions (build-only Docker run green on both architectures, fix merged, the whole `scripts/tests` family green, head re-checked and the fix's reach rerun, beta.9's INCOMPLETE notice on its body). All were met before the beta.10 tag push.
- Heads: start `1fd5d41883` (`origin/personal` at the freeze); smoke-fix merge `d9d3bf1d66`; beta.9 release commit `ad7263b654`; Docker-fix merge `c4552efb5b`; beta.10 release commit **`9ffd975a3b006569759a2ee49c2d60aca5cecbe4`**. `origin/personal` was re-fetched immediately before every push and tag push and had moved only by our own merges.
- Content of beta.9 and beta.10 (39 first-parent commits since `v1.5.15-beta.8` plus the two fixes): 688 Part B; 695; 718; 710; runtime-switch-delegated-restore; 19; 22; 45; 46; 54; 39 Round B; 706; 725 A, B, C (test-only) and D6; 721 round 1 (an ancestor). Beta.10 adds exactly one line to the Docker build file over beta.9.

## Project Release Guide

- `RELEASE.md` at the release head: signing readiness, licensing, hygiene, Secret Gate, release smoke, Extensions catalog check (three times), Applications listing check (a pre-tag check for every beta), the release script, beta notes with a user action, Watching The Rollout, Recovery (Triage; "The tag's content is at fault"), Build-only release run. `TESTING.md` for the typechecks and the fresh-start build.
- **New RELEASE.md Applications sections:** the **Applications listing check** applied and ran three times (key, release assets, Ed25519 signature with a one-byte-longer negative, 0 entries; plus a read-only probe of the built node). The "Application SDK packages (npm)" and "AutoByteus applications listing" release sections were **not run** (no `application-sdk-v*` tag, no listing release; the Applications PTM was not messaged). No rule file was edited.
- Test and build processes ran under `env -i` allowlists (the smoke's allowlist is `PATH HOME USER LOGNAME LANG TMPDIR`). No `docker` command was run; Docker tags were read through the registry HTTP API. The founder's vault, data, app and nodes were not touched by delivery.

## Checks Before Tagging

| Check | Result | Head | Evidence |
| --- | --- | --- | --- |
| Head freeze and record | `1fd5d41883` | | `pretag-head.txt` |
| Licensing, hygiene, Secret Gate `v1.5.15-beta.8..HEAD` | pass (471 commits, then 476) | `1fd5d41883`, rerun `c4552efb5b` | `pretag-gates.txt`, `postfix-gates.txt` |
| Desktop signing gate | OK; **code to tag `7ad305aeb0`; witness `v1.5.15-beta.8`, run 47051619179** (no refusal) | all three heads | `pretag-signing-readiness.txt`, `posttag-fix-signing-readiness.txt`, `pretag-beta10-signing-gate.txt` |
| Extensions catalog check | pass x3 per tag (before, right before the push, after publication against the tag) | | `pretag-extensions-catalog-check*.txt`, `pretag-beta10-*`, `postpublish-beta10-extensions-catalog-check.txt` |
| Applications listing check | pass (0 entries); built-node probe | | `pretag-applications-listing-*.txt`, `postpublish-beta10-applications-listing-check.txt` |
| Both typechecks | server 0 production errors, 925 test errors in 291 files = baseline; web 0 production errors, 85 in 35 = baseline | `1fd5d41883`, rerun `d9d3bf1d66` | `pretag-typechecks.txt`, `posttag-fix-typechecks.txt` |
| Fresh-start desktop build and iOS gates (clone `--no-local`) | pass | `1fd5d41883` | `pretag-fresh-start-build.txt` |
| Real app + node pair check (isolated instance of the packaged macOS app of the head build) | pass; the removed queries are refused, `agentRunHistoryPage` resolves, every operation the window issued validates | `1fd5d41883` | `pretag-app-node-pair-check.json`, `-notes.txt` |
| Windows launcher run (workflow_dispatch on the release branch) | success, run 47275632412 | `1fd5d41883` | `pretag-windows-launcher-run-47275632412.txt` |
| Release smoke | **13 of 13 pass** on run 3 (2 min 43 s; models claude `haiku`, codex `gpt-5.6-luna`, grok `grok-4.7`); runs 1 and 2 failed (below) | `d9d3bf1d66` | `pretag-release-smoke-run{1,2,3}-summary.txt` |
| Docker build-only run (the fix branch, before the merge) | success on both architectures, index dry-run check, both packages; published nothing; tree identical to the merged tree | `92b2079c62` (tree `31ec925b22`) | run 47293580155; `postfix-buildonly-run-47293580155.txt` |
| Whole `scripts/tests` Python family | **278 tests OK, 3 skipped** (224 s) | `c4552efb5b` | `postfix-scripts-tests-family.txt` |

**What the Docker fix reached and what stood** (beta.10 head vs beta.9 head: one line in `Dockerfile.monorepo` plus the fix ticket's folder): rerun = the Docker build (build-only run), the `scripts/tests` family, licensing, hygiene, Secret Gate, the signing gate, the catalog and listing checks. Stood (nothing they read changed): the 13-case smoke and both typechecks (no TypeScript or test file changed since `d9d3bf1d66`; the typechecks were rerun on that head anyway), the fresh-start desktop build, the app+node pair check, the Windows launcher run (launcher files and workflow unchanged since `1fd5d41883`).

## Release Decision

- Beta v1.5.15-beta.9, then v1.5.15-beta.10, both pre-releases; the founder's own words are the go. The PM's ruling after the beta.9 Docker failure and the founder's "you decide, you know best" made beta.10 the replacement.

## Deviations, incidents and how each was handled

1. **Smoke run 1 failed because of my own harness** (the `env -i` allowlist lacked `USER` and `LOGNAME`, which `release_smoke.py` passes to its live step: Claude "Not logged in", Grok's model list fell back). Proven with `claude auth status`. Fixed by adding the two variables; run 2 followed. Not a product result.
2. **Smoke run 2 failed on the Team and Org member cases, which our own test code made stale** (688 Part B moved a member's conversation frames from the root's stream to the member's own stream; the smoke's tests still waited on the root's stream). Proven by a throwaway diagnostic copy (deleted). Routed to API/E2E; the PM lifted the freeze for one test-only change: `bc375a61c7` (two server e2e test files, +41/-16), reviewed with no findings (CRR-002), merged `--no-ff` as `d9d3bf1d66` with the Secret Gate; hashes sent to the PM before and after the push. Run 3 then passed 13 of 13.
3. **Founder's Grok waiver** (his words in this chat, 2026-12-04T06:46:15Z, recorded verbatim in `evidence/delivery/grok-waiver.md`): "Waive for grok obviously". Applied narrowly: only Grok smoke scenarios failing solely with the usage-limit refusal (429 / free-usage-exhausted), this beta only. It covered one run-2 case ("new run + restore"). **It was not needed on run 3 (all three Grok scenarios passed)** and not for the release. The Grok scenarios ran in three full smokes (3 scenarios each; no Grok retry against the quota).
4. **beta.9's Server Docker Release failed (ours, deterministic).** Run 47290301859: both "Build Server Image" jobs failed at `pnpm --filter autobyteus-server-ts deploy ... --prod` with `ERR_PNPM_WORKSPACE_PKG_NOT_FOUND ... @autobyteus/application-frontend-sdk@workspace:*`. Cause: commit `822638dd26` (autobyteus-39 FU-014) declared that package as a web devDependency (only a web e2e probe imports it); `Dockerfile.monorepo` does not copy that package's manifest. The existing guard `scripts/tests/test_install_from_lockfile.py` already reported it; no pipeline or pre-tag step ran it. Triage per RELEASE.md: **ours**, "the tag's content is at fault": no rerun, no tag move. Beta.9 stayed a partial pre-release (Android APK and TestFlight build and the desktop installers landed; no server packages, no Docker image, no updater files); its body starts with the INCOMPLETE notice (put on 08:16:52Z, re-read after its jobs ended: intact).
5. **Fix and replacement:** the Solution Designer designed one manifest line; implementation pushed `92b2079c62`; API/E2E reproduced the failure without Docker (a replay of the builder stage in an empty folder) and showed the fix passes; the Docker build-only run 47293580155 was green on both architectures; merge `c4552efb5b` (tree equal to the tested commit's tree), hashes to the PM; the `scripts/tests` family green; beta.10 prepared, pushed `9ffd975a3b` and tagged at 08:17:45Z.
6. **beta.9's Desktop job was cancelled on the founder's word** (his message in this chat: "Exactly cancel the job I believe why let it be there right?"), run 47290301671 at 08:30:58Z; it had already uploaded the installers and set the body; it was waiting up to 60 minutes for server packages that could never come. The PM had ruled "no cancel" before the founder's word; the PM was told. The release was unchanged by it.
7. **The founder's own desktop app updated itself to v1.5.15-beta.10 at 08:55Z** (platform restart notice), not by delivery. His nodes are not updated; the 688 Part B same-version rule makes that a mismatch until they are (FU-730-05, told to the PM).
8. **My slip:** I moved the whole `tickets/` folder aside before the beta.9 release script (it holds tracked files); the status showed 102477 entries; I moved it back at once and moved only the untracked ticket folder. Nothing was committed from that state.

## Release Notes

- Beta.10's published body: `release-notes.md` (this folder) = `## What you need to do` (use this version, not beta.9; update the app and every node together, with Settings → Nodes and `autobyteus-docker update --all --version 1.5.15-beta.10`; the Docker launcher unchanged since beta.8, with the one-time recreate rule; the GitHub-link application install removed; `autobyteus-app config` needs this release), `## Fixed since v1.5.15-beta.9`, `## Known problems in this beta` (one line) and ONE `**Full Changelog**` line (`v1.5.15-beta.8...v1.5.15-beta.10`, because beta.9 was never usable). GitHub's generated body (two identical lines `v1.5.15-beta.9...v1.5.15-beta.10`) was replaced; no internal ticket numbers, no PR blocks. The original is `beta10-body-generated-original.md`, the published text `beta10-body-published.md`.
- Beta.9's body: `beta9-body-published-incomplete-notice.md` (INCOMPLETE notice, then the generated lines).

## Version / Tag / Release Commit

- Beta.9: `desktop-release.sh beta --branch finalize/release-v1.5.15-beta.9 --no-push` (process-only HTTPS rewrite); release commit `ad7263b654dfab7b4872a03366db4519f86f7d76` (only `autobyteus-web/package.json`, 1.5.15-beta.8 → .9); `origin/personal` fast-forwarded `d9d3bf1d66 → ad7263b654` and the tag pushed at 07:34:26Z. The tag was not moved or deleted.
- Beta.10: the same script on `finalize/release-v1.5.15-beta.10`; release commit `9ffd975a3b006569759a2ee49c2d60aca5cecbe4` (only `autobyteus-web/package.json`, .9 → .10); `origin/personal` fast-forwarded `c4552efb5b → 9ffd975a3b` and tag `v1.5.15-beta.10` (annotated object `883a46a493`) pushed at 08:17:45Z. `migrations:record-released` changed nothing.

## Release / Publication / Deployment

- Applicable: `Yes`. Method: `Release Script`.

| Workflow | beta.9 run | beta.9 result | beta.10 run | beta.10 result |
| --- | --- | --- | --- | --- |
| Android APK Release | 47290301728 | success | 47296286381 | success (08:24:58Z) |
| Server Docker Release | 47290301859 | **failure (ours)** | 47296286328 | success (08:26:27Z) |
| Desktop Release | 47290301671 | cancelled on the founder's word | 47296286387 | success (08:48:35Z) |
| iOS App Store Connect Release | 47290301683 | success, TestFlight 1.5.15 (371), Delivery UUID `8ff587d0-e2eb-4904-a123-25072bb91872` | 47296286442 | success, **1.5.15 (372)**, "UPLOAD SUCCEEDED with no errors", Delivery UUID `344ad8cb-7c06-4860-8383-0f4f42c81608` |

### Verified after publication (beta.10)

- **Pre-release, not a draft; GitHub Latest stays `v1.5.14`.**
- **27 of 27 assets**; the four `latest*.yml` (08:48:33Z) are newer than the six server package files (last 08:26:22Z). All four say `1.5.15-beta.10`; the sizes of the files they list equal the published assets (the Windows file carries no size, as before). Both AppImage release records **verify with the configured desktop public key** against the downloaded final AppImages; an altered copy is refused. The server package records say version `1.5.15-beta.10`, system level 2 (x64 and arm64). The APK `.sha256` file is present.
- Docker (registry API, no daemon): **`:1.5.15-beta.10` = `:beta` = `sha256:fbc0af39f5a5fcc9d6e51c0a8c0d88ca6f584edef8d1c58aa34ae40fede46415`** (`:beta` was beta.8's `sha256:12bd3d99…`); **`:latest` = `:1.5.14` = `sha256:70dee9a69e29e055e7608dc621ec6e4dffa8171fc0f260af81ae2ddb9060161f`, unchanged**; no `1.5.15-beta.9` tag exists.
- iOS: 91 unit tests (1 skipped, 0 failures) and the UI suites passed; nothing sent to App Store review.
- Extensions catalog check against the tag: pass. Applications listing: pass.
- Notes: the published body is the curated text plus one `**Full Changelog**` line (read back and compared).

### Not verified

- The published beta.10 was **not installed or run by delivery** on anything of the founder's. His own app updated itself (item 7) and his nodes were not touched.
- The published images and server packages were not run (no Docker command allowed). The Windows launcher check uses a fake Docker.
- No update from beta.8 to beta.10 was exercised by delivery.

## Repository Finalization

- Release commits and tags on `origin` (above). The founder's checkout was fast-forwarded to `9ffd975a3b` (`--ff-only`); its 47 uncommitted entries are identical before and after.
- The Docker fix ticket's folder (merged with `92b2079c62`) and API/E2E's record commit `6c9fdcca12` are moved to `tickets/done/`; this ticket is moved to `tickets/done/release-v1.5.15-beta.9`; one docs-only commit on `personal` after the tag; its push and the checkout's following fast-forward are reported in the terminal message.
- **Not merged, by instruction:** the RELEASE.md / TESTING.md wording proposal (`cb52613be8`, branch `codex/autobyteus-730-pretag-family-proposal`, worktree `autobyteus-730-pretag-family-proposal`); the PM shows it to the founder.

## Other stale Team/Org root-socket waits (for carrier 725, FU-730-02)

From API/E2E's scripted run on the release head (7 of 11 files failed, each in a Team or Org member case) and a read of the rest. Only the smoke's consumers were fixed (E04, E05, E06, E10 and the live "brand-new team member" case).

| File | Gate | How known | Failing cases |
| --- | --- | --- | --- |
| `runtime/agy-interrupt-resend-transport` | scripted AGY | **ran: fail** | "restarts a Team member interrupted on AGY…" (AC-006) |
| `runtime/agy-native-image-multi-artifact-preview` | scripted AGY | **ran: fail** | E-002/E-004 Team member |
| `runtime/agy-switch-back-built-server` | scripted AGY | **ran: fail** | SB-01 (Org member), SB-03 (Team member): "turn end" timeouts |
| `runtime/lost-session-renewal-built-server` | scripted AGY | **ran: fail** | LS-02, LS-05 (Team member): "worker era 1: outcome" |
| `llm-management/on-demand-stored-models-startup` | scripted AGY | **ran: fail** | ODM-1 ("ODM-first-lead: answered or refused", Team frames only) |
| `runtime/runtime-switch-members-extended-built-server` | scripted AGY | **ran: fail** | EX-01 (Org members), EX-04, EX-05 (Team members) |
| `runtime/agy-runtime-stop-recovery-live` | live AGY | read | Team socket L498-525 and L721-742: member `TURN_COMPLETED`/`SEGMENT_CONTENT` by `agent_run_id`; Org L171-173 |
| `runtime/agy-switch-back-live`, `runtime/runtime-switch-members-live` | live | read | `teamStream`/`orgStream` `turnEnded` on the root socket (L106-109 / L107-110) |
| `runtime/claude-team-inter-agent-roundtrip`, `runtime/codex-team-inter-agent-roundtrip` | live | read | `SEGMENT_CONTENT`/`ASSISTANT_COMPLETE`/`TURN_COMPLETED` of members on the Team socket (e.g. L850-864; L1304-1314) |
| `runtime/autobyteus-team-runtime-graphql`, `runtime/mixed-team-runtime-graphql`, `runtime/all-runtime-send-message-matrix` | live (LM Studio/Codex/Claude) | read | members' `ASSISTANT_COMPLETE`/`TURN_COMPLETED` on the Team socket (e.g. autobyteus L819; mixed L853, L981; matrix L856) |
| `runtime/team-busy-member-mid-turn-delivery` | live | read | the worker's `TURN_COMPLETED` on the Team socket (L177, L235) |
| `runtime/agent-semantic-memory-live` | live | read | the Team case: `ask` on the Team socket (L475) waits for the keeper's `TURN_COMPLETED` (L257) |
| `runtime/claude-team-member-background-task` | live | read (to confirm) | opens the Team socket (L108) and reads content there |
| Passing (no stale wait seen): `delegated-run-own-attachment-links-startup`, `stopped-run-edit-root-built-server`, `running-runs-built-server`, `read-file-large-built-server`, `background-task-status-count` (scripted part) | | ran: pass | |

Not counted as stale: `credential-proxy/github-credential-proxy-runtime-shells` opens the Team stream but waits for the probe's file (its two team cells fail since before 688: FU-219-05). The scripted failures are judged stale by their symptom (a member's turn end never seen on the root socket) and the smoke file's pre-688 control; each was not run on `464bda0e9b` separately.

## Rollback Criteria

- **No migration or Prisma file changed since beta.8:** `autobyteus-server-ts/src/app-data-migrations`, `prisma` and `released-migration-order.json` are unchanged (the startup runner `src/startup/migrations.ts` changed only where the Prisma CLI's output goes). Rolling back to beta.8 therefore needs no data step; this release did not test running beta.8 on data written by beta.10. Revert and cut a new release; never move or delete a published tag. The app and its node must be on the same version (688 Part B): a beta.8 app needs beta.8 nodes. Desktop updates never downgrade; `:beta` only moves forward (pin `:1.5.15-beta.8` to go back on Docker).

## Final Status

- Verification complete: `Yes` (beta.10). Release complete: `Yes` (beta.10); beta.9 is a partial release left in place and labelled.
- Unresolved blocker: `None`. Follow-ups: `follow-ups.md` (FU-730-01 to 05).
