# Delivery / Release / Deployment Report — autobyteus-623 (no test, probe or isolated launch reaches the founder's live data)

## Release / Publication / Deployment Scope

- Ticket `autobyteus-623-test-data-isolation`, `task_size: Large`, `architectural_risk: High`, reviewed route, urgent data safety. One delivery round, `DR-001`.
- Repository finalization into `origin/personal`. **No release**: the ticket asks for none and the founder has not asked for one here (the Solution Designer: "No release in this ticket"). The change reaches users with the next release; `release-notes.md` is written for it.
- One effect of the finalization itself, because the public launcher is served from `personal`: merging publishes this ticket's launcher at once (state ownership; no `-e DB_TYPE=sqlite`). Checked and told to the Solution Designer before the merge (below).

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root as on `origin/personal` `b624aea78f` (after autobyteus-698's edit of the "Finalization Target" rerun line); this ticket does not change it.
- Deviations from the guide and why:
  - The ticket branch was **pushed and a draft pull request opened before delivery's verification was complete**, on the Solution Designer's instruction: the Windows launcher workflow runs only on a pull request or a push to certain branches, and DEC-010 requires its passing run on the ticket branch before the merge. Nothing was merged. The verification then completed (one stale test expectation fixed in between).
- Proposed guide fixes, and whether the user agreed: `None`.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: `docs-sync-report.md`, `release-notes.md`, `follow-ups.md` (FU-623-01…07) are in the same folder.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `fb5ee68322`.
- Latest tracked remote base reference checked: `b624aea78f` (fetched at the start, after the first merge, before the push of the ticket branch, after the fix, and before the finalize merge: 0 commits behind at the last fetch).
- Base advanced since bootstrap or previous refresh: `Yes` (39 commits, then 8).
- New base commits integrated into the ticket branch: `Yes`.
- Local checkpoint commit result: `Completed` (`f5d55dcc97` the code reviewer's uncommitted rounds; `0628e046ee` the Solution Designer's revision-record update; `910db955e3` the code reviewer's CRR-008).
- Integration method: `Merge`, by delivery, both clean (`git merge-tree` exit 0; the code reviewer's `git show --remerge-diff` shows nothing resolved by hand): `08b4e5c6c4` (39 commits to `45d6be03be`: autobyteus-685 Rounds E, E2, E3) and `b09ef071e7` (8 commits to `b624aea78f`: autobyteus-698, TESTING.md and RELEASE.md).
- Integration result: `Completed`
- Rerun plan for the integrated base commits (TESTING.md "Rerun by impact", after a base refresh): the merged commit `b09ef071e7` (head `0628e046ee` when the plan ran; the fix `2874c86f79` came after), the commit validated before the first merge `f5d55dcc97`; machine load 40 to 140 throughout, so one heavy run at a time, `--maxWorkers=2`, every run under `env -i` with a scratch `HOME` (no wait loops).
  - **Sets.** Own: 208 non-ticket files (`git diff fb5ee68322 f5d55dcc97`). Incoming: 53 non-ticket files in the first merge, then `RELEASE.md` and `TESTING.md` in the second. Both: `autobyteus-server-ts/tests/setup/test-environment-isolation.ts`, `autobyteus-web/electron/server/__tests__/platformServerEnvironment.spec.ts`, `autobyteus-web/electron/server/baseServerManager.ts`, `autobyteus-web/tests/e2e/stop-generation-probe.mjs`. Resolved by hand: none. Neither side changed `released-migration-order.json` or `mobile-shell-case-ids.mjs`.
  - **1. Cheap gates (pass).** `pnpm -C autobyteus-server-ts typecheck`: production 0, test files 969 in 298 (baseline 969 in 298), again after the fix. `pnpm -C autobyteus-web typecheck`: production 0, 85 in 35 (baseline). `pnpm -C autobyteus-web codegen:check`: `generated/graphql.ts` is current (the incoming side changed it). `pnpm check:contract-dist`: pass. (`evidence/delivery/`)
  - **2. Tests of both (one failure, fixed).**
    - `tests/unit/setup` (the ticket's isolation tests) and `tests/unit/test-setup` (685's allowlist tests): **failed once**: `tests/unit/setup/test-environment-isolation.test.ts` "a unit file keeps only its allowlist, as before" received `AUTOBYTEUS_LIVE_STRICT`, which autobyteus-685 E2-6 added to the allowlist on purpose and the ticket's `TEST_KNOBS` already keeps; only the ticket's expectation was stale (it does not exist on the base, so it is this ticket's). Local Fix to the implementation engineer; fix `2874c86f79` (IR-006, red on `0628e046ee`, green after: 8/8), code reviewer CRR-008 Pass; delivery reran both files and the server typecheck on `b3f40a1447`: 8/8, baseline.
    - `electron/server` and `electron/launch-profile` specs (`platformServerEnvironment`, `AppDataService`, `serverRuntimeEnv` among them): 20 files, 127 tests pass (with `electron/nodeAccess` and `ElectronNodeRemovalRevocation`: 20 files, 136).
    - The probe file both sides changed, `stop-generation-probe.mjs` (ticket: no location variables for its node; 685: the lost-Stop sequence): the whole probe, SGD-01 to SGD-08, **all Pass** (headless Chrome, a built node, `nuxt dev`, scripted Antigravity).
  - **3. The ticket's own tests that exercise an incoming file (pass).** Every own unit spec: server `tests/unit/config`, `e2e-helpers`, `secret-management`, `setup`, `test-setup` (35 files, 304 passed, 1 skipped, after the fix); the three node test files (`electronE2ELaunchPreparation`, `launchEnvironment`, `run-dev`): 12/12; the Python launcher tests (`test_public_docker_launcher_*.py`): 71 tests, OK, 3 skipped by their own conditions in the sources (`pwsh` is not installed on this Mac for two cases; one case needs port 8001 free), run with `DOCKER_HOST` unreachable as a safety net; the `pwsh` cases are covered by the Windows run and by API/E2E's portable `pwsh` 7.7. `tests/architecture`: 14 files, 73 tests.
  - **4. Incoming tests that exercise the ticket's files (pass).** `message-sender-built-server.e2e.test.ts` (autobyteus-677/688, imports the ticket's `built-server-launch-credential` and `pair-nodes` helpers): 5/5 after a server rebuild, under `env -i` with `RUN_AGY_FAILURE_E2E=1`. The incoming `registry-order`, `node-update`, `process-liveness` and `test-setup` unit files: pass (in the 20 files / 151 tests run). The ticket's own AC-002 test `tests/e2e/startup/data-folder-state-locations.e2e.test.ts` with a made-up `DATABASE_URL` in the environment: 1/1, the made-up folder never created, `autobyteus-server-ts/db` absent afterwards (AC-010).
  - **5. Layer rerun.** The incoming side changed the server test layer's setup (`tests/setup/test-environment-isolation.ts`: one allowlist name for the isolated folders) and added a helper (`tests/e2e/helpers/process-liveness.ts`, imported only by the remote-delegation test). Judgment: for the isolated folders (unit, integration) this changes what a file sees only when `AUTOBYTEUS_LIVE_STRICT` is set, so all of the ticket's own unit specs were rerun (step 3), and that found the one stale expectation. The e2e folders do not consult the allowlist (the ticket's `TEST_KNOBS` already held the name), no test of the ticket imports the new helper, and the ticket changed about 90 e2e files mechanically (no location passed): those are not rerun, their API/E2E results stand (API-REV-001 and the polluted-shell set); the ones that exercise the merged setup directly (AC-001's probe files, AC-002's test) are in the plan above or in API/E2E's records.
  - **6. Lists both sides add to.** None changed on both sides (`released-migration-order.json`, `mobile-shell-case-ids.mjs`); 685's registry-order test passes with the ticket's tree.
  - **What stands.** Everything else of the earlier stages' results (API-REV-001 and API-REV-002, 95%), including the web probes (FU-623-04's three pre-existing failures, the order dependency FU-623-05), the Docker image check, the Linux container check and the packaged-desktop probes.
  - Logs: `evidence/delivery/`.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`
- Blocker (if applicable): none (the one failure above was resolved by IR-006).

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (rounds 1 and 2; final confidence 95%, no category below 94%) and the files it names under `evidence/api-e2e/` and `evidence/implementation/`; the code reviews CRR-001…008; the Windows run below; the integrated-state plan above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (REQ-001: no live-data variable reaches an e2e or real-release file) | API-623-01 `evidence/api-e2e/logs/ac001-green.log`, `ac001-red-base-setup.log`; IMP-11 unit cases; delivery's rerun of `tests/unit/setup` and `test-setup` (8/8) | A temporary file in `tests/e2e` and one in `tests/real-release`, started from a shell with made-up `DATABASE_URL`, `DB_TYPE`, `APP_ENV`, `ENABLE_X`, `AUTOBYTEUS_DATA_DIR`, `_MEMORY_DIR`, `_LOG_DIR`, `_AGENT_PACKAGE_ROOTS`, `_SERVER_HOST`, `OPENAI_API_KEY`: green, `DB_TYPE`, `APP_ENV`, `ENABLE_X`, `AUTOBYTEUS_DATA_DIR` absent, `databaseUrlFromParent: false` (the `DATABASE_URL` seen is the test database `…/server-data/db/test.db` that the setup itself sets); red with `fb5ee68322`'s setup: all visible | Proven |
| AC-002 (REQ-002: a built server places everything from `--data-dir`) | IMP-16, API-623-02a `polluted-set-1.log` (13/13), API-623-07 `server-image-check.log`; delivery's rerun of `data-folder-state-locations.e2e.test.ts` | Built server under `env -i` with `DATABASE_URL`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` pointing elsewhere: `<data dir>/db/production.db`, nothing at the made-up place (delivery's own run: 1/1, folder not created) | Proven |
| AC-003 (REQ-002, REQ-010: retired `.env` lines removed; desktop passes no location) | API-623-07; IMP-13/14 unit tests of AppConfig, `buildServerProcessEnv`, `AppDataService` | `server-image-check.log`: the released image writes `production.db` (inode 629401, 270336 bytes, marker table) with `DB_TYPE=sqlite`; this branch's image on the same volume without `DB_TYPE`: healthy in 6 s, same inode and size, marker present; `.env` keys `APP_ENV AUTOBYTEUS_SERVER_HOST LOG_LEVEL AUTOBYTEUS_MEMORY_DIR`: `DB_TYPE`, `DATABASE_URL`, `AUTOBYTEUS_LOG_DIR` retired (`AUTOBYTEUS_MEMORY_DIR` stays by design: an output). Delivery's rerun of the Electron server specs: 20/127 pass | Proven |
| AC-004 (REQ-003: the built-server helper refuses a root inside the account folder) | IMP-01/11 (red on old); delivery's rerun of `tests/unit/e2e-helpers` | Refused before any spawn with a stable code; the message names the setting and path, never a secret (QR-001) | Proven |
| AC-005 (REQ-004: the isolated Electron main gets only the baseline) | API-623-05 `electron-isolation.log` and `electron-isolation-mutation.log`; IMP-02/03/08 | The packaged app: prepared environment and running main hold none of 10 caller values; with `fb5ee68322`'s `launchEnvironment.mjs` the probe fails naming the 10 leaked keys; delivery's rerun of `launchEnvironment` node tests 12/12 | Proven |
| AC-006 (REQ-005: no OS secret-store item in an isolated app) | macOS IMP-09 (no SecurityAgent); Linux API-623-08 `linux-variants.out` | Isolated variant: window visible 1200×800, backend `basic_text`, keyring before and after `[]`; direct production variant without the switch: backend `gnome_libsecret` and keyring after holds "Chromium Safe Storage": what the switch prevents | Proven (Windows needs no switch, DEC-003) |
| AC-007 and AC-008 (REQ-006, 007, 008: `CLAUDE_CONFIG_DIR`; protected paths from the OS account record) | IMP-02/03 unit; delivery's rerun of `electron/launch-profile` (127 tests incl.) | `e2eDataRootSafety` refuses a root under the synthesized account home with a scratch `HOME`; accepts a fresh temp folder | Proven |
| AC-009 (REQ-009: each guard's test fails on the old code) | IMP-04/18 red logs (`red-*`, `ir-003-red-*`, `ir-005-red-on-base-launcher.log`, `ir-006-red-on-0628e046ee.log`); API-623-01 and -05 mutations | Each red log shows the failing case on `fb5ee68322` (or the previous commit) and green on the change | Proven |
| AC-010 (REQ-011, 012: suites pass; no test run creates `<server>/db/*.db`) | IMP-13/14 full clean run; API-623-02a; delivery's runs | `autobyteus-server-ts/db` absent after the polluted set and after delivery's server suites | Proven (the web probes: three pre-existing failures on the base, FU-623-04 urgent, already sent; one order dependency FU-623-05) |
| AC-011 (REQ-013: launcher tests cannot reach the real Docker daemon) | API-623-10 (static trace); the helper's durable test (real `docker` under the helper's environment fails `docker version` and `docker ps -a`); Python launcher tests (delivery 71 OK) | Every launcher call enters through `fake_docker_environment`; the module-level tests override `docker` with a shell function with no docker on `PATH`; delivery ran them with `DOCKER_HOST` unreachable on top | Proven |
| AC-012 (REQ-014: a state directory manages only its own nodes) and REQ-012's Windows half | API-623-09 and IMP-24 (bash and Python on the fake docker); IMP-26 (`pwsh` 7.7 on this Mac); **the Windows run `46870077934`** | The Windows run (below): "temporary state: `upgrade --all`, `destroy --all`, `stop --all`, `reset`, `destroy --name`, `workspace apply`, `access-code`, `new-container` leave the default state's three nodes and volumes alone", "new-container in a temporary state creates autobyteus-server-s6151a8c3f7-0 and its volumes", "the new container carries the state label", "upgrade keeps the existing node's name and volumes and gives it this state's label", "destroy removes that node": all PASS; the red on the base launcher: `FAILED (failures=4, errors=28)` (`ir-005-red-on-base-launcher.log`) | Proven |
| REQ-012 (no launcher passes a location or `DB_TYPE`) | `grep` on the launcher sources (no `DB_TYPE` or `DATABASE_URL` in any `scripts/public/docker` file); API-623-07; the Windows run | The launchers run on a published-shape node without `DB_TYPE`; no test asserts the absence itself (FU-623-07) | Proven (absence by source, behavior by the runs) |

- **The Windows run (DEC-010, TESTING.md rule 11):** workflow *Docker launcher access code (Windows)* (`docker-launcher-windows.yml`), run **`46870077934`**, event `pull_request` on draft PR #3, ticket head **`0628e046ee`**, checked out as `refs/remotes/pull/3/merge` (the PR head merged into `personal` `b624aea78f`), runner Windows Server 2025 (`windows-2025-vs2026`), `pwsh` 7.6.10, Python 3.12.10: conclusion **success**. Steps: the PowerShell sources parse, the launcher's access code against a fake Docker (every PASS line of REQ-012/AC-012 above, ending "All launcher access-code checks passed."). The fix commit `2874c86f79` and later commits change nothing under `scripts/`, `.github/` or the launcher: `git diff 0628e046ee b3f40a1447 -- scripts .github` is empty, so the run stands for the merged launcher.
- Evidence decisions accepted as unverified risk: none (DEC-007 chose a Linux container check, which ran; DEC-010 chose the Windows run, which ran).
- More evidence requested (from whom, what, result): `None`.
- User check needed: `No`.
- Re-verification after later re-integration: `Not needed` (0 commits behind at the finalize merge).

## Release Decision

- Decision: `No release`
- Decided by: the Solution Designer's advance note of 2026-12-02 ("No release in this ticket"); the guide's default when none is asked.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/ARCHITECTURE.md`, `autobyteus-server-ts/docs/modules/secret_management.md`, `autobyteus-server-ts/docker/README.md`.

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-623-test-data-isolation`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-623-test-data-isolation/`

## Version / Tag / Release Commit

None (no release).

## Repository Finalization

- Bootstrap context source: the Solution Designer's bootstrap and `RELEASE.md` (`origin/personal`, ticket branch `codex/<ticket>`).
- Ticket branch: `codex/autobyteus-623-test-data-isolation`
- Ticket branch commit result: `Completed` (`2f17cd0ee1`: docs sync, release notes, handoff summary, archive move, delivery's evidence).
- Ticket branch push result: `Completed` (first push `0628e046ee` for the Windows run, then `b3f40a1447`, then `2f17cd0ee1`, all fast-forwards; Secret Gate on `origin/personal..HEAD`: 15, 17 and 21 commits, pass).
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No` (`b624aea78f` at the merge and at the push).
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `Completed` (`finalize/autobyteus-623-test-data-isolation` created from `origin/personal` `b624aea78f` in its own worktree).
- Merge into target result: `Completed` (`--no-ff`, merge commit `5548599dd4`; `git diff HEAD codex/autobyteus-623-test-data-isolation --quiet`: the tree equals the ticket branch; Secret Gate on the merged state: 22 commits, pass).
- Push target branch result: `Completed` (`b624aea78f..5548599dd4` at 11:29:54Z). The record commit is below. After the push, *Docker launcher access code (Windows)* ran again on `personal` at `5548599dd4`: run `46871788030`, success.
- User's checkout of the target branch (path): `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`: `Updated to 5548599dd4` right after the push (fast-forward; 47 dirty lines before and after, so nothing of the founder's was touched); updated again to the record commit that holds this report (its hash is in the terminal message).
- Repository finalization status: `Completed`
- Blocker (if applicable): None

## Release / Publication / Deployment

- Applicable: `No` (no release). The launcher on `personal` goes live with the merge; its effect was checked first:
  - The published server images (`v1.5.14` and `v1.5.15-beta.7`) default `DB_TYPE` to `sqlite` in `docker/entrypoint.sh:23` and in `app-config.ts` (`get("DB_TYPE", "sqlite")`), so a node started without `-e DB_TYPE=sqlite` behaves as before (API-623-07 also started this branch's image on a volume the released image wrote).
  - The launcher now gives each node a state label: a node is recreated once, keeping its name and volumes, the first time the new launcher starts it (`release-notes.md`).
  - The installers' module lists name the new modules (`state-ownership.sh`, `StateOwnership.ps1`), so `autobyteus-docker install` fetches them.
  - The Solution Designer was told before the merge.
- Pipelines triggered and their results: the pull request's *Docker launcher access code (Windows)* run `46870077934`: success; the same workflow on `personal` after the merge, run `46871788030`: success. No failed run.

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| None | | | | |

- Published artifacts checked against what the release should produce: `Not required` (no release).
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (kept for the next release's "What you need to do")
- Blocker (if applicable): None

## Post-Finalization Cleanup

- **The founder's Docker daemon (the Solution Designer's instruction, DEC-012's third use, 2026-12-02):** only buildx cache records of 623's own builds were removed, by exact ID: 71 records of the `api623-server` image build (`multi-platform-builder`: 18.55 GB to 5.952 GB) and 20 of 28 records of the two Linux probe builds (`desktop-linux`: 11.28 GB to 399.7 MB), 23.5 GB in all. No `--all`, no image or container command. Each filter was proven with `docker buildx du --filter` first; `du` before and after, the ID lists and the exact filters are in `evidence/delivery/buildx/` (with a README). **Left:** 8 records (399.7 MB, the pulled `node:22-bookworm` layers) that are `Shared: true` with an image in the daemon's image store, which a cache prune cannot remove and image commands are not allowed here; and the `docker/dockerfile:1` frontend record (not 623's). Nothing of unclear origin was removed.
- Performed after this report was committed and pushed (the results are in the terminal message and the record copy's README): the ticket worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation` (only untracked `*/dist/` install output and `autobyteus-web/test-results/` from delivery's probe run are removed with `--force`), the finalize worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/finalize-autobyteus-623`, the local branches `codex/autobyteus-623-test-data-isolation` and `finalize/autobyteus-623-test-data-isolation`, delivery's `/tmp/dlv623`, and draft PR #3 (GitHub marked it merged by itself once the ticket branch's commits were on `personal`; no merge was made through it, and it holds nothing else). The remote ticket branch stays (merged; the founder may delete it). Not delivery's to delete: API/E2E's `/tmp/623-api` (kept for autobyteus-697) and other roles' `/tmp` folders.

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

Not used. The one finding of the round (a stale expectation) was routed to implementation as a Local Fix and resolved.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `tickets/done/autobyteus-623-test-data-isolation/release-notes.md` (written in `tickets/in-progress/`).
- Archived release notes artifact used for release/publication: `Not applicable` (no release); the next beta or stable collects its "What you need to do" section.
- Release notes status: `Updated`

## Deployment Steps

None (no release; the repository deploys no hosted service).

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: the requirements' Data Continuity says `No` persisted data affected; DEC-008 (the founder's) retires the location lines of a data folder's `.env`.
- Delivery action required: `None`
- Result and evidence: the database files are unchanged (API-623-07: same inode, size and marker table across the released and this image); the retired `.env` lines are removed at the first start.
- Migration completion, validation, recovery, and rollout evidence, only when `Migration Required`: not `Migration Required`.

## Verification Checks

The checks of this delivery are in the rerun plan above (`evidence/delivery/`): both typechecks, `codegen:check`, `check:contract-dist`, the own and incoming test groups, the stop-generation probe, the built-server E2E, the AC-002 test, the licensing and artifact-hygiene checks, the Secret Gate on every range pushed, and the Windows run.

## Rollback Criteria

The merge is one `--no-ff` commit on `personal`; reverting it restores the old launcher and server code. A data folder whose `.env` lost its retired lines needs nothing back: an older server derives the same default database (`production.db`). A Docker node recreated for its label keeps its name and volumes.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `Yes`, the Docker cache part done before this report; the worktree and branch part after this report was committed (see the terminal message)
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: `Yes`, after the record commit and the cleanup (this report is written before sending)
- Terminal message/reference: the `send_message_to` to `/solution_designer` that carries this report, the record commit and the record copy's path
