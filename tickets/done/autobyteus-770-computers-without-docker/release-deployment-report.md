# Delivery / Release / Deployment Report — autobyteus-770 T-1 (Computers without Docker, macOS Apple silicon)

Paths are relative to the ticket worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-computers-without-docker` unless absolute. `S/` = `autobyteus-server-ts/`. Delivery logs are in `tickets/done/autobyteus-770-computers-without-docker/evidence/delivery/`.

## Release / Publication / Deployment Scope

Delivery round `DR-001` of a multi-round ticket: slice T-1 (macOS, Apple silicon). Finalization of three repositories: this one (`personal`), `AutoByteus/autobyteus-extensions` (`main`) and `AutoByteus/autobyteus-skills` (`main`, by pull request). **No release, tag, publication or deployment** (see Release Decision). T-2 (Linux, REQ-011 / AC-010) is still planned in this ticket and waits for P-2.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, read as merged on `origin/personal` `7a2d6fab58` (the ticket branch's copy is the same: this ticket did not change it).
- Deviations from the guide and why: `None` for finalization. The guide's finalization order is followed in the ticket worktree (`finalize/<ticket>` branch from `origin/personal`, `--no-ff`). The two other repositories are not covered by the guide: they follow the precedents in delivery's notes (the extensions repository's `main` is linear and a push there runs no workflow; the skills repository takes a pull request, as autobyteus-752's did).
- Proposed guide fixes, and whether the user agreed: **none applied; the rule files are the founder's.** For the founder's yes, through the Solution Designer:
  1. **TESTING.md › Environments › Computers** (l.493-501). Replace the paragraph with: "**Computers.** A test that creates computers does it from a test-owned host node with the test Computer Engine (`autobyteus-server-ts/tests/e2e/computers/helpers/test-engine-host.mjs` installs the real Computer Engine package outside any node and prints its settings), never Docker Desktop or the user's AutoByteus; every Docker check goes through that engine's own CLI; afterwards the engine's `docker ps -a` shows none of the test's containers. A computer with AutoByteus needs `AUTOBYTEUS_COMPUTER_NODE_IMAGE`, an image that runs this worktree's server package (the base release's image with the worktree's `dist` folders replaced, committed with the engine's Docker). A plain computer starts from the base image pinned in `autobyteus-server-ts/docker/system-level.json`." (API/E2E's wording, `api-e2e-execution-coverage-report.md` › Lessons For The Project Documents.) Reason: the paragraph still says `docker ps -a --filter label=autobyteus.computer` on the host, which no longer applies under DEC-009.
  2. **TESTING.md › Fresh-Start Build:** name `GITHUB_REPOSITORY` (or `AUTOBYTEUS_UPDATER_REPOSITORY`) and `CSC_IDENTITY_AUTO_DISCOVERY=false` for a local clone, whose `origin` is a folder (AE-11 attempt 1: `Unable to resolve GitHub updater repository`).
  3. **RELEASE.md › AutoByteus Extensions:** "Its README holds the order" is right but silent on the one extension whose app side refuses computers without it. Add one sentence: for the Computer Engine the order is the app that reads contract version 3, then the package `computer-engine-v1.0.0`, then its catalog entry; until the last step an app with this change refuses computers ("the list of extensions does not offer the Computer Engine"), so the three follow each other closely, each on the founder's word.

## Handoff Summary

- Handoff summary artifact: `tickets/done/autobyteus-770-computers-without-docker/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `tickets/done/autobyteus-770-computers-without-docker/delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: round 1 of the ticket's delivery (T-1). Round 2 (`DR-002`, 2026-12-12) archived the ticket after the founder's DEC-013 moved the Linux part out of this ticket (see Archive Round below).

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `526161cb80` (`investigation-notes.md`).
- Latest tracked remote base reference checked: `origin/personal` `7a2d6fab58` (`chore(release): bump workspace release version to 1.5.16-beta.5`), fetched 2026-12-12 00:11 CET. Nothing was pushed to it by this delivery.
- Base advanced since bootstrap or previous refresh: `Yes` (137 commits: autobyteus-774, -781, -779, -790, -90, Application SDK 0.2.0, the 1.5.16-beta.4 and -beta.5 version bumps).
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the worktree was clean apart from untracked `*/dist/` build output; the API/E2E branch was a fast-forward of the ticket tip).
- Integration method: `Merge`: first `git merge --ff-only codex/autobyteus-770-api-e2e` (ticket tip `188e13049a` → `bdfb34a56d`; it had already merged the ticket branch at `03e696a866`), then `git merge --no-ff origin/personal` → `c9837276d2` (tree `d3396f6ee2`), no conflicts.
- Integration result: `Completed`
- Rerun plan for the integrated base commits (TESTING.md "Rerun by impact"; commit validated before the merge: `bdfb34a56d`; merged commit `c9837276d2`; machine load at start 12 and above, 50 to 96 during the runs: capped workers, one run at a time, no waiting):
  - **Sets.** Own (merge-base `526161cb80` to `bdfb34a56d`, outside `tickets/`): 69 files (`evidence/delivery/own.txt`). Incoming (merge-base to `7a2d6fab58`): 482 files (`incoming.txt`). Both: 3 files (`both.txt`): `GLOSSARY.md`, `S/src/compositions/build-studio-server.ts`, `docs/custom-application-development.md`. Conflicts resolved by hand: none. Meaning of the three, read on both sides: GLOSSARY and the developer doc are separate paragraphs (the base's phone and Applications-page terms; this ticket's Computer Engine and `computer_engine_stopped`); in `build-studio-server.ts` the base moved `ApplicationPageTokens` before `startNodeAccess` and dropped `ApplicationCapabilityService`, while this ticket moved `composeNodeExtensions` before `composeComputers`; both only reorder declarations that are used later.
  - **Group 1, the cheap whole-tree gates (both sides changed server and web TypeScript, contracts and generated GraphQL):**

    | Gate | Command | Result |
    | --- | --- | --- |
    | G1 | `pnpm -C autobyteus-server-ts typecheck` | `production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)`, PASS |
    | G2 | `pnpm -C autobyteus-web typecheck` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, PASS |
    | G3 | `pnpm check:contract-dist` | PASS: the tracked `dist/` of 3 contract packages matches their source |
    | G4 | `pnpm -C autobyteus-server-ts exec vitest run tests/architecture/web-generated-graphql-current.test.ts` (the routine `codegen:check`) | 1 passed |
    | G5-G7 | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | Passed; zero unresolved findings |

  - **Group 2, files resolved by hand:** none.
  - **Group 3, this ticket's own tests whose code, fixtures or data the base changed:**

    | Run | Command | Result |
    | --- | --- | --- |
    | H1 | `vitest run --maxWorkers=2` over `S/tests/unit/{computers,extensions,application-computers,node-access,api/rest,application-orchestration,compositions,shutdown,application-platform}`, `S/tests/app-data-migrations`, `S/tests/architecture` | `Test Files 190 passed`, `Tests 1498 passed` (includes the migration registry order tests, NAS-70/71 `application-page-computers.test.ts` and `node-route-permissions.test.ts`, which the base's phone change reaches) |
    | H2 | `vitest run S/tests/integration/application-computers` | 7 passed |
    | H3 | `pnpm -C autobyteus-application-sdk-contracts test` (both sides changed that package) | `# pass 15`, `# fail 0` |
    | H4 | `vitest run` the web's `components/settings/extensions`, `ExtensionsManager.spec.ts`, `localization` | `Test Files 22 passed`, `Tests 79 passed` |
    | CFA | the live computers-for-applications suite (`application-computers-live.e2e.test.ts`) on a real Computer Engine VM, merged build at `c9837276d2` in a short-path worktree: **11 passed (11), exit 0**, 386 s (`evidence/delivery/CFA/run.log`, `CFA-01…11.json`, `cleanup.json`: `computersSeen 10`, `containersLeftAndRemoved []`, `hostDockerCalls []`). The first run of the suite on the freshly created test engine was `6 passed | 5 failed` (`CFA-run1-image-pull/run.log`) and is kept: CFA-01 waited its 180 s (`181562 ms`) for the agent's computer to be listed `ready` and it was still `state: "starting"`; CFA-02, -03 and -04 then had no computer (`CFA-01 created the computer: expected '' not to be ''`; `RFB: closed 4404 COMPUTER_DESKTOP_UNAVAILABLE`) and CFA-05 found CFA-01's computer `ready` late in the first app's list. Cause, found before the rerun: the fresh engine's first computer start pulls the 4.73 GB computer image (a plain `docker run` pull; `PROBE-VM60` in API/E2E's report measured about 2 minutes on a quiet machine), and the machine's load was 50 and above, so the pull outlasted the 180 s wait; the engine held no container afterwards and the image was then in its store (checked with the engine's own `docker images`). Rerun on the same engine with the image cached, load 356 at its start: all 11 passed, CFA-01 in 7 s. It is not a defect of the ticket or of the base's fixture change: the same test code passed 11/11 in API/E2E's round 2 on an engine whose image was already pulled, and the failing wait is the test's own bound for the first pull. | |

    The CFA suite is the one live suite the base reached: its only fixture, `S/tests/fixtures/application-computers/build-package.mjs`, was changed by autobyteus-774 (the retired application-entry keys) and nothing else runs it.
  - **Group 4, incoming tests that exercise this ticket's files:** the merged composition through the built server: `pnpm -C autobyteus-server-ts build`, `test:integration:prepare`, then `S/tests/e2e/{extensions,computers,applications,shutdown,app-data-migrations}` under `env -i` with a fresh `HOME`. **Exit 0, `Test Files 25 passed | 15 skipped (40)`, `Tests 104 passed | 64 skipped (168)`** (`evidence/delivery/K3-server-e2e-meeting.log`; K1 build exit 0, K2 prepare exit 0). The 15 skipped files are the gated live suites (`RUN_*_LIVE_E2E` unset on purpose): CFA above is the one of them the base reached, and the Computer Engine's own live suites ran in API/E2E's rounds and do not depend on a base change.
  - **What stands:** the whole server unit, integration and E2E suites, the whole web suite, the desktop and SDK fresh-start builds (AE-06, AE-08, AE-09, AE-10, AE-11) and CEL, PLC, RDC, CMP, DSK, MIG and UI-01 of API/E2E: none of the 69 own files is reached by an incoming file except through the cheap gates and the groups above, and the base's commits passed their own tickets' checks. No shared foundation changed (no lockfile or dependency change: the only `package.json` edits are the version bumps; no Prisma schema or migration in the base; no test harness, setup or `tests/e2e/helpers` change reaches this ticket's suites).
- Post-integration verification result: `Passed` (see Group results above)
- Delivery edits started only after integrated state was current: `Yes` (the docs, the summary and the reports were written after `c9837276d2`)
- Handoff state current with latest tracked remote base: `Yes` at `7a2d6fab58` (fetched again after the hold was lifted; `origin/personal` had not moved, so no second integration was needed).
- Blocker (if applicable): none for integration. **Merge hold** (the Solution Designer's message of 2026-12-12, from the PM 2026-12-11): do not merge or push into `personal` until the PM says beta `v1.5.16-beta.5` is published. **Lifted** by the Solution Designer on 2026-12-12 (the beta is tagged at `7a2d6fab58`; its iOS workflow failed on autobyteus-781's test wiring, which `origin/personal` carries and which does not block this merge because this delivery cuts no release): rebase onto the current `origin/personal`, rerun where the two sides meet, merge as planned.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (round 2, `API-REV-003`, final confidence 95%, every category 95%: Acceptance-Criteria Proof, Cases, mocks, residual risks), the implementation handoff's Checks Run (IMP-18…IMP-21) for the unit, integration and extensions layers on the code under test, the source review CRR-004, the test-code review CRR-006, and the integrated-state rerun plan above. What was mocked: the Computer Engine's provider in the 739/752 suites (a stand-in over a real test engine; the real provider's lifecycle is CEL's), the pinned downloads (a local folder, still SHA-256-checked), Docker Desktop (a recording `docker` on `PATH`: never touched, DEC-012), the model in CFA and PLC (scripted).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (critical) | CEL-02 (`CEL-r2/CEL-02.json`), CEL-09, UI-01 (`UI-01/UI-01-card.json`, `-install.json`, `-remove.json`, `-card.png`) | Install of the real package on a built node: `installMs 144216`, progress `Downloading … (2 of 4)`, `Creating the virtual machine`, `Installing Docker in the virtual machine`, state `installed`, `ready`, `Stopped: starts when an agent creates a computer`; the packaged app's card reads "Downloads about 1 GB when installed, then uses about 4 GB of disk … No administrator password", Install → On in `158626 ms`, Remove → `Not installed` with `extensions/computer-engine` and `vm/c8ce75` gone, no `~/.lima` | `Proven` on a test node and the packaged app; the clean-account part is a `User Check`, see below |
| AC-002 (critical) | CEL-03, PLC-01…04, CMP-01…08 (`CMP-r2`), DSK-01…07 (round 1, reused) | Plain and node-kind computers ready; `Chrome/156`, `RFB 003.008`; commands with the time limit (`timedOut: true`); `ownedByMacUser: true`; pairing and relay (`CMP-01 readyMs 8290`, host peer `paired`, `computer: true`); suite lines `Tests 4 passed (4)`, `8 passed (8)` | `Proven` |
| AC-003 (critical) | CEL-03 (`vmMounts`, `containerMounts`, `shared`) | The VM mounts `/Users`, `/Volumes`, `/private` read-only plus the computers folder writable; the container mounts only `shared/inputs` (ro) and its `workspace` (rw); `ls: cannot access '/Users'` (and `/Volumes`, `/private`) inside the container | `Proven` |
| AC-004 (critical) | CEL-04, CEL-05, PLC-03/04, CMP-07, CFA-08 | `stopMs 3259`, `limaStatus: Stopped`, `forcedStopOfStopped.code 0` (Lima: "The host agent process seems already stopped"), `nextReadyMs 10687`; node SIGTERM `exitCode 0`, `oldContainerLeft: false`; process listings empty after each case | `Proven` |
| AC-005 (critical) | CEL-01, CEL-03…08, CMP-08, CFA-09 | `hostDockerCalls: []` in every file; with the engine Off: `COMPUTER_ENGINE_UNAVAILABLE` "The Computer Engine is turned off: turn it on in Settings → Extensions."; On: the computer is in the engine | `Proven` (the recording `docker` is the proof; no Docker Desktop listing, DEC-012) |
| AC-006 (critical) | CEL-01, AE-12 | Seven states with their codes and texts (`list cannot be read` → `COMPUTER_ENGINE_UNAVAILABLE`; `does not offer the engine`, `darwin-x64 only`, `needs a newer AutoByteus` → `COMPUTER_PLATFORM_NOT_SUPPORTED`; not installed, failed, off → `COMPUTER_ENGINE_UNAVAILABLE`); the skill's table diff (`6145f6a`) | `Proven` |
| AC-007 (critical) | CEL-06, -07, -08, -10, -11, -12, -13, -04 (`CEL-r2/*.json`, `process-samples.log`) | CEL-10: Remove at `limactl start` answered in `removeMs 784`, `processesAfterRemove.emptyAfterMs 48`, `left: {extension: false, machine: false}`, `COMPUTER_REMOVED_WHILE_STARTING`, `recordsAfterRefusal: []`; CEL-11: Off while the image pulls, `offMs 2154`, `recordsWhenOffAnswered: []`, `cleanupFailures: []`; CEL-12: Update right after the last computer `installed 1.0.2`, `failureMessage: null`; CEL-13: Update during the boot, `processesAfterUpdate.emptyAfterMs 49`, `nextReadyMs 9491`; `CEL-cleanup.json` `machineProcesses: []` | `Proven` (round 1's two failures F-1, F-2 are resolved by SR-008/SR-009 and the round-2 files show it) |
| AC-008 | CEL-01, AE-05, AE-08 | The card's states and texts; web suite `Test Files 867 passed`, `Tests 6869 passed` | `Proven` |
| AC-009 | AE-12 (`AE-12-static.txt`) | The package is `extension.json`, `server/index.mjs`, `ui/index.html`, no binaries; licence notices for Lima, Ubuntu, Moby and Docker CLI; `HOME` and `LIMA_HOME` confined to the extension's folders | `Proven` |
| AC-010 | — | Linux | T-2, not in this round |
| AC-011 (critical) | RDC-01…03 (`RDC-r2/*.json`), AE-04 | RDC-01 `SUCCEEDED`: `containersLeft` plain, node kind, unrecorded all `false`, Docker node, unlabelled and another host's `true`; records `[]`; the `lan-peer` kept; result folders kept; its Docker calls are `ps` by label and three `rm -f -v`. RDC-02: a second start calls no `docker`. RDC-03 `SUCCEEDED_WITH_WARNINGS` "Remove these containers in Docker Desktop: autobyteus-cmp_…", records `[]` | `Proven` |

- More evidence requested (from whom, what, result): `None`.
- User check needed: `Yes, one, and it is not a gate for this merge`: AC-001's **first Install on a clean macOS account** (quarantine of the downloaded program, the virtualization entitlement on a first run). API/E2E tried the packaged app with its own data root and the real package from a test-signed catalog on the founder's Mac (UI-01), and every Install, start, stop, Update and Remove of CEL; a new macOS account needs an administrator, so only the user can add this. I take it as the founder's check before the package is released: the merge ships nothing (no release, and the package is not in the catalog). The Solution Designer confirmed on 2026-12-12 that this reading stands: merge on the evidence, record it as an open user check, and the founder is told.
- User check reference, when needed: `handoff-summary.md` › Accepted Risks And Not Tested.
- Re-verification after later re-integration: `Not needed` so far; recorded in Repository Finalization if the base moves again before the push.

## Release Decision

- Decision: `No release`
- Decided by: the requirements' stakeholder table ("Founder … no release in this ticket", `requirements-doc.md`), and RELEASE.md's default ("No release … is the default when the user does not ask for one"). A release (the app, then the package, then the catalog entry, then the SDK release that carries `computer_engine_stopped`) is available and is the founder's word.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-web/docs/settings.md` (the Computer Engine card)
- No-impact rationale (if applicable): not applicable; the implementation stage had written the engine, extension, glossary and developer docs, and delivery read each against the final code.

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`, in round `DR-002` (2026-12-12). Round 1 (`DR-001`) left it in `tickets/in-progress/` on purpose, because T-2 (Linux) was planned in this ticket (DEC-002); the founder's DEC-013 (2026-12-12) moved the Linux part to its own Task on the Linux node and closed this ticket with T-1.
- Archived ticket path: `tickets/done/autobyteus-770-computers-without-docker/` (a `git mv` of the folder; the records written in round 1 name `tickets/in-progress/…` paths and the evidence scripts name absolute paths from their time of writing: true as written).

## Version / Tag / Release Commit

None. No version bump, tag or release commit (no release).

## Repository Finalization

Finalization target: `origin/personal` (RELEASE.md; the project's recorded target). Every ref was fetched again immediately before its push.

| Repository | Step | Result |
| --- | --- | --- |
| `AutoByteus/autobyteus-workspace` | Ticket commit | `15b2c0212e` on `codex/autobyteus-770-computers-without-docker` (47 files: the delivery documents, `settings.md`, the evidence). Gates on it: `check_repository_artifact_hygiene.py` exit 0, `check_licensing.py` exit 0, Secret Gate over 46 commits PASS (`evidence/delivery/gate-*-ticket-commit.log`); names are Windows-safe by the hygiene check |
| | Ticket branch pushed | New remote branch, explicit refspec. It started *Application SDK Release* (run `48901200975`): job *Verify the four packages* `success`, *Publish to npm* `skipped`: verify-only, nothing published |
| | Finalization merge | Worktree `/tmp/del770/finalize`, branch `finalize/autobyteus-770` from `origin/personal` `7a2d6fab58` (unchanged at the second fetch and at `git ls-remote` before the push); `git merge --no-ff 15b2c0212e` -> `fb93de87c9`. Its tree `136c9fc210` equals the ticket commit's tree. Hygiene exit 0, licensing exit 0, Secret Gate over 47 commits PASS (`gate-*-merged.log`) |
| | Pushed | `git push origin HEAD:personal`: `7a2d6fab58..fb93de87c9`. It started *Application SDK Release* again (run `48901791139`, push to `personal`, verify-only: its `publish` job is skipped without a tag): *Verify the four packages* `success`, *Publish to npm* `skipped`. No desktop, iOS, Android or server release workflow ran (they need a tag) |
| `AutoByteus/autobyteus-extensions` | Branch | `codex/autobyteus-770-computer-engine` (`ac4ed3d`, five commits) pushed |
| | `main` | `origin/main` `627cf13` unchanged at the re-fetch; fast-forward `627cf13..ac4ed3d` (linear history). `check-signing-key` and `release-catalog` are `workflow_dispatch`; `release-extension` runs only on a `*-vX.Y.Z` tag: no workflow ran (`gh run list` shows the last run from 2026-12-08). `catalog.json` is untouched and does not list `computer-engine` |
| `AutoByteus/autobyteus-skills` | Pull request | #16 `autobyteus-computers: computers run in the Computer Engine (autobyteus-770)`, `CLEAN`, no checks configured; merged with `gh pr merge --merge --match-head-commit 6145f6a` -> merge commit `9473526f61` on `main` (2026-12-11T23:55Z), as autobyteus-752's PR #15 was. The unrelated open PR #5 is untouched |
| The user's own checkouts | `autobyteus-workspace-superrepo` | On `personal`, 0 local commits, 6 modified + 42 untracked entries that are the user's own (none of them among the 485 files the merge changed); `git merge --ff-only origin/personal`: `7a2d6fab58` -> `fb93de87c9`; the 48 uncommitted entries are the same set before and after; no stash, reset or commit |
| | `autobyteus-skills` | On `main`, clean of commits, 4 untracked entries that are the user's: fast-forwarded `a3599a3` -> `9473526` |
| | `autobyteus-extensions` | On `main`, clean: fast-forwarded `627cf13` -> `ac4ed3d` |

- Timing window to know: the skill now names `COMPUTER_ENGINE_UNAVAILABLE` and `COMPUTER_PLATFORM_NOT_SUPPORTED`, while every released app (up to 1.5.16-beta.5) still runs computers on Docker Desktop and returns `COMPUTER_DOCKER_UNAVAILABLE`; the window closes with the next app release. The harm is limited to an agent reading a refusal it will not see yet.
- Re-integration after the hold: not needed (`origin/personal` was `7a2d6fab58` at the lift of the hold, at the second fetch and at the push), so no second rerun. After the merge `personal` advanced once, by autobyteus-781's finalization record `89fd40aa70` (27 files, all under `tickets/done/autobyteus-781-applications-on-phone/`, none shared with this ticket): the record commit is rebased onto it, and nothing reruns for a documents-only change in another ticket's folder.
- Record commit: this document's last edit is a docs-only commit on `personal` (the Final Status names it); the user's checkout is fast-forwarded to it as well.

## Release / Publication / Deployment

- Applicable: `No`
- Method: not applicable (no release).
- Method reference / command: not applicable.
- Pipelines triggered and their results: no release pipeline. The pushes of the ticket branch (run `48901200975`) and of `personal` (run `48901791139`) started the path-filtered *Application SDK Release* as verify-only (its `publish` job is skipped); results under Repository Finalization.

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| none | — | — | — | — |

- Published artifacts checked against what the release should produce: not applicable.
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (the notes are written, and carry the `## What you need to do` section RELEASE.md asks the release step to collect: the Computer Engine's Install for everyone who used computers on Docker Desktop, and the one-time cleanup).
- Release order the founder will need (from `autobyteus-extensions/README.md`, commit `3c198f0`): the app that reads contract version 3 first, then the package `computer-engine-v1.0.0` (the repository's `release-extension.yml`, tag `computer-engine-v1.0.0`), then the catalog entry (`catalog.json` gets the package's `extension.json` fields plus `packageUrl` and `sha256` from that release, then *Release the catalog*). Between the app's release and the catalog entry an app with this change refuses computers ("the list of extensions does not offer the Computer Engine"): the three steps should follow each other closely. The SDK release that carries the new removal reason (`computer_engine_stopped` in `autobyteus-application-sdk-contracts`) is the SDK step's, on the founder's word. The Extensions catalog check before the beta tag (RELEASE.md) is unchanged: it checks `voice-input`.

## Post-Finalization Cleanup

- Removed by delivery, by exact name: the CFA test engine (stopped with SIGTERM; `--remove` deleted its machine and folders), `/private/tmp/d770e`, `/private/tmp/d770d` (symlinks to the Solution Designer's pinned downloads, which stay), `/private/tmp/d770t`, the short-path worktree `/private/tmp/d770w` (`git worktree remove`, prune). `limactl` and host-agent processes: none; `~/.lima` and `~/Library/Caches/lima`: absent. No Docker Desktop container, image or setting was touched by any run (`hostDockerCalls: []` in the CFA evidence).
- After this record commit is pushed: the finalization worktree `/tmp/del770/finalize` and its local branch `finalize/autobyteus-770`, and the scratch folder `/tmp/del770` (delivery's own logs, scripts and notes; the evidence worth keeping is in `evidence/delivery/`). No background task is left running.
- **Kept on purpose, for T-2** (the Solution Designer's ruling, 2026-12-12): the ticket worktree and branch `codex/autobyteus-770-computers-without-docker` (local and remote), the API/E2E worktree and branch `codex/autobyteus-770-api-e2e` (API/E2E's; local only), the extensions worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-extensions` and branch `codex/autobyteus-770-computer-engine` (local and remote), the skills worktree `autobyteus-770-skills` and its branch (local and remote). The ticket folder stays in `tickets/in-progress/`.
- Ignored build output (`*/dist/` folders, `node_modules`) in the ticket worktree is left in place for T-2.

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

Not used.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `tickets/done/autobyteus-770-computers-without-docker/release-notes.md`
- Archived release notes artifact used for release/publication: not applicable (no release; the ticket is not archived)
- Release notes status: `Updated`

## Deployment Steps

None (this repository deploys no hosted service; RELEASE.md › Deployment).

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `computers.json` and the `computer` peers are removed by the start sweep (no migration for them); a sealed one-time migration, `20261211_remove_docker_desktop_computers`, removes the containers the released app left in Docker Desktop (design C-4, REQ-012). The extension's state lives in the node's extension folders and `<app data>/vm/<6 hex>` (`ctx.shortDir`), both deleted by Remove.
- Delivery action required: `None` (the migration runs at the first start after the update; nothing for delivery to run).
- Result and evidence: RDC-01…03 (above) on released-shape data and a test-owned Docker; MIG-01 (the earlier migration `20261207_sandboxes_to_computers` still runs with this one appended). The registry-order tests pass on the merged tree (H1: `S/tests/app-data-migrations`).
- Migration completion, validation, recovery, and rollout evidence, only when `Migration Required`: not applicable.

## Verification Checks

See the Initial Delivery Integration Refresh (the plan and its results) and Verification (the criteria).

## Rollback Criteria

- Revert the ticket's merge on `personal` and fix forward in a newer release (RELEASE.md › Rollback). Nothing was released, so no installed app carries the change.
- Once an app with this change has run, the cleanup migration has removed the Docker Desktop computers (disposable by design); an older app needs Docker Desktop for computers and cannot use the engine. The team did not run an older build against the cleaned data, so the release notes say that going back is not supported and tell users to contact support.
- The extension: a bad `computer-engine` package is fixed with the next version (a catalog entry names one package); Off and Remove clean the user's machine completely (CEL-08, CEL-10).

## Final Status

- Repository finalization: `Completed` in three repositories (see the table above). `personal` at `fb93de87c9` plus this docs-only record commit; the extensions `main` at `ac4ed3d`; the skills `main` at `9473526`.
- Release / publication / deployment: `Not required` (no release; nothing tagged, published or deployed).
- Verification: evidence `Sufficient` (verified from evidence, no user check as a gate). One open user check, not a gate: AC-001's first Install on a clean macOS account, for the founder before the Computer Engine package is published.
- User's checkouts: all three updated (above); updated again to the record commit after its push.
- Cleanup: `Completed` as described above, once the record commit is pushed.
- Blockers: none. Open: FU-770-01, -03, -04, -06 (CI check shows it is local to this Mac's corepack), -07 in `follow-ups.md`; the three rule-file fixes held for the founder (top of this report); T-2.
- This report, with `handoff-summary.md`, `docs-sync-report.md`, `delivery-revision-record.md` and `release-notes.md`, is the authoritative terminal completion package for round `DR-001`.

## Archive Round (DR-002)

- Trigger: the Solution Designer's request of 2026-12-12 after the founder's DEC-013: the Linux part (UC-011, REQ-011, AC-010) is no longer part of this ticket (FU-770-08, `linux-slice-handoff.md`), and 770 closes with T-1. The ticket branch took the Solution Designer's two docs-only commits (`58ee357f47` DEC-013, `355d209f1d` the follow-ups recorded as the PM's Tasks autobyteus-800, -802, -803, -804), fast-forwarded from `origin/personal` `aa3689f274`.
- Scope: documents only. No code, no release, no tag, no publication. The founder's open checks (AC-001's clean-account Install, the TESTING.md and RELEASE.md wording) now live in the PM's Task autobyteus-801.
- Steps and results: see Archive Finalization below.

### Archive Finalization

Finalization target: `origin/personal` (RELEASE.md). The archive is documents only; no release, tag, publication or deployment.

| Step | Result |
| --- | --- |
| Ticket branch | The Solution Designer's `58ee357f47` and `355d209f1d` (as asked: `355d209f1d` instead of `58ee357f47`) on `codex/autobyteus-770-computers-without-docker`, a fast-forward of `origin/personal` `aa3689f274`; then the archive commit `c45835130c` (`git mv tickets/in-progress/autobyteus-770-computers-without-docker tickets/done/…`: 422 renames; the edited records: `delivery-revision-record.md` DR-002, `release-deployment-report.md`, `handoff-summary.md`). Gates on it: `check_repository_artifact_hygiene.py` exit 0 (it checks names Windows cannot check out), `check_licensing.py` exit 0, Secret Gate over 3 commits PASS. Pushed to the ticket branch (it started no workflow: the documents are outside every path filter) |
| Finalization merge | Worktree `/tmp/del770b/finalize`, branch `finalize/autobyteus-770-archive` from `origin/personal` `aa3689f274` (unchanged at every fetch); `git merge --no-ff c45835130c` -> `b9ce77d6bb`, tree `64dfc4b64d` equal to the archive commit's tree. Hygiene exit 0, licensing exit 0, Secret Gate PASS on the merged state |
| Pushed | `git push origin HEAD:personal`: `aa3689f274..b9ce77d6bb`; no workflow started (`gh run list`). `tickets/done/autobyteus-770-computers-without-docker/` is on `origin/personal`; `tickets/in-progress/` holds no 770 folder |
| The user's checkout | `autobyteus-workspace-superrepo` on `personal`, 0 local commits, 48 uncommitted entries that are the user's own, none among the files the update changed: `git merge --ff-only origin/personal` `c1c29f4283` -> `b9ce77d6bb`, the dirty set identical before and after; no stash, reset or commit. Updated again after the record commit (below) |

- **Released worktrees and branches** (the Solution Designer's request; by exact name; the contents are on `personal`, the extensions `main` and the skills `main`):
  - `autobyteus-770-computers-without-docker` worktree; branch `codex/autobyteus-770-computers-without-docker` deleted locally and on the remote (it was `c45835130c`, an ancestor of `origin/personal`);
  - `autobyteus-770-extensions` worktree (extensions repo); branch `codex/autobyteus-770-computer-engine` (`ac4ed3d`, on `main`) deleted locally and on the remote;
  - `autobyteus-770-skills` worktree (skills repo); branch `codex/autobyteus-770-computer-engine` (`6145f6a`, merged by PR #16) deleted locally and on the remote;
  - API/E2E's `autobyteus-770-api-e2e` worktree and branch `codex/autobyteus-770-api-e2e` (`bdfb34a56d`, on `personal`, no remote copy), and its two clone folders `autobyteus-770-api-e2e-extensions` and `autobyteus-770-api-e2e-skills` (detached at `ac4ed3d` and `6145f6a`, nothing uncommitted): asked twice through `send_message_to` whether it still held anything; no reply, so nothing held; removed.
  - `git worktree list` shows no 770 worktree; no `*770*` branch exists locally in the three repositories or on their remotes.
- Delivery's own scratch (`/tmp/del770b`, the finalize worktree and branch `finalize/autobyteus-770-archive`) is removed after this record commit is pushed; no background task is running.
- Not touched: `/private/tmp/ab770e` and other scratch of the API/E2E and Solution Designer runs (theirs).
- This round's record commit: a docs-only commit after `b9ce77d6bb`; `personal`'s tip and the user's checkout after it are named in the terminal message.
