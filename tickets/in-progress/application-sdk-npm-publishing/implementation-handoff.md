# Implementation Handoff — application-sdk-npm-publishing (autobyteus-45)

- Worktree: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing`
- Branch: `codex/application-sdk-npm-publishing` (base `origin/personal` `5dd41fbd33`)
- Code commit tested: `70ff73b05e176dde9f626a83ee386b514194fd97` (the ticket documents and evidence are in the commit after it)
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/`

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review applied (`Large` / `High`). `/architecture_reviewer` passed it as `ARCH-REV-003` on `SR-005` and asked for implementation.
- Requirements doc: `requirements-doc.md` (at SR-004; REQ-001..REQ-013, AC-001..AC-011)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (current `SR-005`)
- Design spec (required on every route): `design-spec.md`
- Supplemental task artifacts: `follow-ups.md` (FU-001, FU-002, unchanged), `handoff.md` (Solution Designer's)
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: none (initial implementation)

## Current Implementation Summary

The devkit (`@autobyteus/application-devkit`) no longer imports `autobyteus-server-ts`. It finds an AutoByteus installation on the developer's machine, starts a **runner** (a devkit script) in that installation's own executable in Node mode (`ELECTRON_RUN_AS_NODE=1`), or in the developer's Node for a built server folder, and talks to it over IPC to validate a package or host it. `pack` and `validate --target package` are engine-free. The four packages carry public publish metadata and a new workflow, `release-application-sdk.yml`, verifies and publishes them on a `application-sdk-v*` tag. Docs, starter README, `RELEASE.md` and `GLOSSARY.md` describe the outside-repository path.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-005`
- Related architecture-review revision IDs: `ARCH-REV-003` (pass), `ARCH-REV-001` / `ARCH-REV-002` (earlier findings AR-001..AR-006, resolved in the design)
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

What was built, in the design's terms:

- **`src/engine/` (new, devkit):** `autobyteus-installation.ts` (R1: locate and describe an installation; order `--autobyteus`, `AUTOBYTEUS_INSTALLATION`, standard location; a wrong explicit location never falls through; a packed `.AppImage` is refused with the `--appimage-extract` instruction), `engine-protocol.ts` (R3/R4 types only), `autobyteus-engine-runner.ts` (runs in the engine process; Node built-ins only; the single idempotent `closeOnce()` with a 10 s budget on IPC `stop`, SIGINT, SIGTERM or a lost channel), `autobyteus-engine-controller.ts` (the one owner that spawns, talks to and stops engine processes, and checks the minimum), `minimum-autobyteus-version.ts` (`1.5.15-beta.7`).
- **Commands:** `validate` (engine check unless `--target package`), `start`, `dev` (`standalone-development-session.ts`) use the controller; `pack` lost its server import and the standalone check.
- **Stop rule as hardened by the reviewer:** the controller's graceful stop is always the IPC `stop` command; it waits 15 s, then SIGKILLs; it never sends a signal as the graceful stop. An exit before `ready` is a failure (exit 1). After `ready`, `start` exits 1 on an unexpected engine exit; `dev` reports it and keeps watching (the next change starts a new engine).
- **Minimum AutoByteus version:** checked in the controller on every engine command against the version the runner reads from `<resources>/app.asar/package.json`; a server folder has no version and prints "Using the AutoByteus server at …". The constant is written by `application-sdk:version` and checked by `application-sdk:verify --tag` only (branch and dispatch runs check versions and the starter's ranges only).
- **Release tooling:** `scripts/application-sdk/application-sdk-release.mjs` (`version <X.Y.Z>`, `verify [--tag application-sdk-vX.Y.Z]`, minimum = earliest `v*` tag containing the last change to the three SDK `src` folders), `verify-packed-packages.mjs` (packs the four, inspects tarballs, installs them with npm and pnpm in empty folders, creates a starter, builds, `validate --target package`), `.github/workflows/release-application-sdk.yml`.
- **In-repo samples:** `applications/brief-studio` and `applications/socratic-math-teacher` scripts `dev`, `validate`, `start` append `--autobyteus ../../autobyteus-server-ts`.
- **Server:** no behavior change. One comment in `autobyteus-server-ts/scripts/integration-test-prerequisites.mjs` was corrected (it said the devkit depends on the server); see Known Risks.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the implementation has a new process boundary with a stop rule that has to hold on three operating systems (lifecycle, orphan prevention), a new cross-version contract (R2, DESIGN.md rule 9 third exception), and a publishing workflow that handles a registry credential and publishes irreversibly. The change is about 25 files across devkit runtime and release process, as designed. Nothing found during implementation lowers or raises either value.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review` (Large / High; the team's handoff rule decides, the recipient is taken from `get_handoff_rules`)
- Lightweight implementation self-review completed for the direct route: `Not Applicable` (not the direct route)
- New design impact or escalation trigger: `None`. No escalation trigger of the design fired: the engine entry needed no server change (R2 used as the design froze it), the stop rule closed the host through IPC on Linux, the runner ran under the installation's Node mode in the fake installation, and the credential is only in the protected environment's publish step. The macOS and Windows parts are by unit test only (DEC-006).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001, BEH-002 | The four packages are publishable: one shared version, no `workspace:` or server dependency in the tarballs, public access, starter installable from an empty folder | `autobyteus-application-*/package.json` (repository, homepage, `publishConfig.access: public`, `engines.node >=22`); devkit `package.json` (server dependency dropped, `semver` added); `scripts/application-sdk/verify-packed-packages.mjs` | Pass. Four tarballs packed with `pnpm pack`, inspected, installed with npm and with pnpm in empty folders, `create` + install + `build` (pack) + `validate --target package` pass (IMP-05). The registry run (AC-011) is after publishing and is not done |
| BEH-003 | `pack` needs no engine | `src/package/package-assembler.ts` (server import and standalone check removed) | Pass. Test "pack needs no AutoByteus installation, with standalone enabled" (IMP-01). The old test that expected `pack` to reject a Team-scope default was rewritten: the engine's Team-scope default check now runs in `validate` |
| BEH-004 | `validate` runs the same checks; the engine check runs in the installation's engine | `src/commands/validate.ts`, `src/engine/*` | Pass. `--target package` passes without an installation; with none found, `validate` exits 1 with the fix and no stack trace; against a fake installation it names the installation and version; real server folder: validate through the controller in 5.1 s (IMP-01, IMP-07, IMP-08) |
| BEH-005, BEH-007 | `dev` and `start` host the app in the engine process; `dev` restarts per rebuild; clean stop | `src/commands/start.ts`, `src/commands/dev.ts`, `src/development/standalone-development-session.ts`, `src/engine/autobyteus-engine-controller.ts`, `src/engine/autobyteus-engine-runner.ts` | Pass on the real server folder: `start` serves HTTP 200, Ctrl-C (SIGINT to the process group) leaves no process and the port is refused; `dev` is ready, a source edit rebuilds and restarts, serves 200, Ctrl-C leaves nothing (IMP-07). IPC stop took 28 ms; second `stop()` is idempotent (IMP-08). Engine tests cover IPC stop, Ctrl-C, SIGTERM, `kill -9` of the devkit, crash before and after ready, a host that will not close (10 s budget) and a process that will not stop (force-kill) (IMP-01, IMP-12) |
| BEH-006 | `dev --host studio` unchanged | `src/development/*` (untouched Studio client) | Pass. The existing Studio client test passes unchanged (IMP-01) |
| BEH-008 | In-repo samples work as before | `applications/*/package.json` scripts with `--autobyteus ../../autobyteus-server-ts` | Pass. Both samples `pnpm build` and `pnpm validate`; Brief Studio `start` and `dev` run end to end against the built workspace server (IMP-07). Contract version constants unchanged (no contracts source file changed) |
| BEH-009, BEH-010 | A tag publishes verified tarballs; a branch push or dispatch only verifies | `.github/workflows/release-application-sdk.yml`, `scripts/application-sdk/application-sdk-release.mjs`, root `package.json` scripts, `RELEASE.md` section "Application SDK packages (npm)" | Pass for what can run here: workflow structure tests (credential in one step of the publish job only, publish gated on an `application-sdk-v*` tag push, verify job only dry-runs, dependency order, and a publish step run against a fake `npm`) and release-script tests with throwaway git repositories (IMP-03). On this real repository `verify` passes; `verify --tag` and `version` refuse because no `v*` tag carries the SDK sources yet (IMP-04). The real GitHub run is not done (see Checks Run, "Not run") |
| BEH-011 | Engine commands print which AutoByteus runs them and refuse an installation older than the minimum | `src/engine/autobyteus-engine-controller.ts` (`checkMinimumAutobyteusVersion`, messages), `src/engine/minimum-autobyteus-version.ts` | Pass. Fake installation older than the minimum is refused before any engine work with "This devkit needs AutoByteus X or later; <location> is Y. Update AutoByteus."; newer one prints "Using AutoByteus <v> at <location>" (IMP-01) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Devkit runtime: `autobyteus-application-devkit/src/engine/` (five files), `src/commands/{validate,start,dev}.ts`, `src/development/standalone-development-session.ts`, `src/package/package-assembler.ts`, `src/cli.ts` (help text).
- Devkit tests: `tests/autobyteus-installation.test.mjs`, `tests/autobyteus-engine.test.mjs`, `tests/autobyteus-cli-engine.test.mjs`, `tests/helpers/fake-autobyteus.mjs` (a fake server folder and a fake `.app` installation whose executable is an ESM wrapper that honors `ELECTRON_RUN_AS_NODE`), `tests/helpers/engine-host-parent.mjs`, and the changed `tests/application-devkit.test.mjs`. The devkit `test` script now runs all four files.
- Release process: `.github/workflows/release-application-sdk.yml`, `scripts/application-sdk/*` (release script, its tests, packed-packages check), `scripts/tests/test_application_sdk_release_workflow.py`, root `package.json` scripts `application-sdk:version|verify|verify-packed`.
- Package metadata: the four `autobyteus-application-*/package.json`, `pnpm-lock.yaml` (devkit importer only).
- Docs: `docs/custom-application-development.md`, `autobyteus-application-devkit/README.md`, `autobyteus-application-devkit/templates/basic/README.md`, `RELEASE.md`, `GLOSSARY.md`.
- Not touched on purpose: the server's code (R2 is frozen), `DESIGN.md` (the third exception was already written by the Solution Designer), `TESTING.md` (left to API/E2E; see Downstream Coverage Hints).

## Important Assumptions

- The runner relies on `process.resourcesPath` and `<resources>/app.asar/package.json` for the installed version; this is how the probe on the released v1.5.14 AppImage read `1.5.14`. The installation-kind path is covered here by a fake installation, not a real desktop app.
- The standard-location rules for macOS (`/Applications/AutoByteus.app`, `~/Applications/AutoByteus.app`) and Windows (`%LOCALAPPDATA%\Programs\AutoByteus`) are as the design lists them; they are tested as path rules only (DEC-006).
- Linux has no standard location (FU-002 stays open); a Linux developer gives the extracted AppImage folder with `--autobyteus` or `AUTOBYTEUS_INSTALLATION`.
- `1.5.15-beta.7` is a development value for the minimum, as the design states; `application-sdk:version` replaces it when AutoByteus releases the SDK sources.

## Known Risks

- **DEC-006 (accepted by the design):** macOS and Windows install discovery, the Windows executable path and the run-as-node mechanism there are verified by unit tests only. An explicit `--autobyteus` path always works.
- **RSK-002 (design):** autobyteus-39's `config` command must run through the engine controller when both tickets land; whichever lands second routes it there.
- **Deviation from the design (workflow trigger):** the design listed a `workflow_dispatch` `dry_run` input. I left `workflow_dispatch` without inputs: the workflow never publishes on a dispatch, so an input accepting only `true` would be a dead option. `RELEASE.md` says to run `gh workflow run release-application-sdk.yml --ref personal` for the dry run after merge. Reviewers may prefer the input; adding it is a three-line change, but it would have no effect.
- **Server comment edit:** `autobyteus-server-ts/scripts/integration-test-prerequisites.mjs` had a comment that the devkit depends on the server. It is false now, so I corrected the comment. No code or behavior changed. Reviewers who consider any server-folder edit out of bounds can revert that one hunk; nothing else depends on it.
- **First compatibility-table row:** the 0.1.0 row in `docs/custom-application-development.md` does not carry a number for the minimum AutoByteus version; it says the publishing step records it. `application-sdk:version` does not rewrite the doc. Delivery fills the cell in the release commit once an AutoByteus release carries the SDK sources.
- **`verify` job install:** it runs a full workspace `pnpm install --frozen-lockfile`; it could be narrowed to the four packages. Left as is for lockfile correctness.
- **Old test rewritten:** the devkit test that asserted `pack` rejects a Team-scope default now asserts `pack` succeeds without the engine and that `validate` is where that check runs.
- **Real-installation run not done here:** nothing has run against an extracted released AppImage (AC-003, AC-005, AC-007). The newest local release tag is `v1.5.15-beta.7`; the last commit changing the SDK sources (`8bc8a19c1f`) is in no `v*` tag, so a released AppImage may not carry every contract the current starter uses. That is a question for API/E2E and for the release order.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Larger Requirement` (feature plus a boundary refactor in the devkit)
- Reviewed root-cause classification: `Boundary Or Ownership Issue`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: one owner (`autobyteus-engine-controller.ts`) holds every engine-process lifecycle and the minimum check; `validate`, `start` and the dev session only call it. The runner has one close path. Process-lifetime helpers (`closeWithinTimeout`, `waitForDevelopmentShutdown`) are reused from `development-process-lifetime.ts`, as the design required. No interface or port was added for the controller (one implementation; tests use a fake installation at the real process boundary).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. No in-process mode remains; the repository case goes through the same process path with a server folder.
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (the server imports in `package-assembler.ts`, `validate.ts`, `start.ts`, the dev session, and the now-unused `closeWithinTimeout` import in the dev session; `grep` finds no `validateStandaloneApplicationPackage` or `startStandaloneApplicationHost` outside `src/engine/`)
- Dead code found elsewhere, added to `follow-ups.md`: `None`
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes` (`engine-protocol.ts` holds only the R3/R4 message types; `AutoByteusInstallation` is the R1 shape)
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails (no file taken over `>500` or grown while already over it by this change; files already over it and not grown added to `follow-ups.md`; `>220` assessed/acted on): `Yes`
- Notes: all new or changed source files are under 500 lines. Above 220: `autobyteus-engine-controller.ts` (274; one class and three exports with one reason to change: the engine-process lifecycle; splitting the process class from the two entry functions would only add a file boundary inside one owner) and the release tooling `.mjs` files (`verify-packed-packages.mjs` 263, `application-sdk-release.mjs` 248; each is one script with one job). `autobyteus-engine-runner.ts` is 220.

## Persisted Data Transition Check (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`): `Not Affected`
- Design-spec decision reference: `design-spec.md`, "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: the standalone data folders (`.autobyteus/dev/data`, `.autobyteus/standalone-data`) keep their location; the same server code writes them, now inside the engine process (IMP-07 shows `App data directory: …/.autobyteus/dev/data`).
- Migration implementation and focused checks, only when `Migration Required`: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Linux aarch64, Ubuntu 24.04 container, root, Node 22.23.5. The shell sets `NODE_ENV=production`, which makes npm omit devDependencies; `verify-packed-packages.mjs` removes `NODE_ENV` from its child processes. Anyone running `npm install` by hand here must unset it.
- pnpm is reachable only through the corepack shim; I used a shim at `/tmp/sm-bin/pnpm` (`PATH=/tmp/sm-bin:$PATH`).
- `node --test <folder>` does not work on Node 22; the devkit test script lists the files.
- The devkit no longer needs the server built for `pack`, for its own tests or for `verify-packed`. The in-repo sample `validate`, `dev` and `start` still need `pnpm -C autobyteus-server-ts build` first (they run the server folder).
- Brief Studio needs Codex authentication to start; under an empty HOME I ran with `HOME=/root CODEX_HOME=/root/.codex`. No credential was read or printed.
- `gitleaks` is at `/root/.local/bin/gitleaks`, not on this shell's default PATH.
- Evidence scripts `IMP-07-…script.sh`, `IMP-08-…script.*` and `IMP-12-…script.sh` are copies of the scripts that ran from `/tmp/ab45`.
- Untracked build outputs (`dist/` in the four packages) are not committed. The two tracked symlinks that always show as modified (`autobyteus-web/docker-compose.yml`, one done-ticket build log) were left alone.

## Checks Run

All run on code commit `70ff73b05e`, Linux aarch64 (Ubuntu 24.04 container, root), Node v22.23.5, `NODE_ENV=production`, 2026-12-02. Evidence files are in `evidence/` of the ticket folder.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-application-devkit test` (builds the devkit, runs `application-devkit`, `autobyteus-installation`, `autobyteus-engine`, `autobyteus-cli-engine` test files) | `70ff73b05e` | Linux aarch64, Node 22.23.5 | `autobyteus-application-devkit/src/**` | BEH-003, BEH-004, BEH-005, BEH-006, BEH-007, BEH-011 / AC-002, AC-004, AC-007 (fake installation) | Pass | `evidence/IMP-01-devkit-build-and-tests.log` | `# tests 65`, `# pass 65`, `# fail 0` (24 + 13 + 17 + 11) |
| IMP-02 | `pnpm -C autobyteus-application-{sdk-contracts,frontend-sdk,backend-sdk} test` | `70ff73b05e` | same | the three SDK packages (metadata changed only) | BEH-008 / AC-008 (contract versions unchanged) | Pass | `evidence/IMP-02-sdk-package-tests.log` | `# pass 11`, `# pass 12`, `Tests  10 passed (10)` |
| IMP-03 | `node --test scripts/application-sdk/application-sdk-release.test.mjs` and `python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v` | `70ff73b05e` | same | `scripts/application-sdk/application-sdk-release.mjs`, `.github/workflows/release-application-sdk.yml` | BEH-009, BEH-010 / AC-009 | Pass | `evidence/IMP-03-release-script-and-workflow-tests.log` | `# pass 13`, `Ran 7 tests`, `OK` |
| IMP-04 | `pnpm application-sdk:verify`; `pnpm application-sdk:verify --tag application-sdk-v0.1.0`; `pnpm application-sdk:version 0.1.0` on this repository | `70ff73b05e` | same | the release script against the real history | BEH-009 / AC-009 | Pass (the refusals are the expected result) | `evidence/IMP-04-release-script-on-real-repo.log` | `Application SDK versions are consistent.` then `No AutoByteus release (a v* tag) carries the application SDK sources yet: they last changed in 8bc8a19c1f. Release AutoByteus first, then run this again.` twice; no tracked file changed |
| IMP-05 | `node scripts/application-sdk/verify-packed-packages.mjs --keep /tmp/ab45-tarballs3` | `70ff73b05e` | same | the four packed packages, npm and pnpm installs, starter | BEH-001, BEH-002, BEH-003 / AC-001, AC-002 | Pass | `evidence/IMP-05-packed-packages-install-from-empty-folder.log` | `the packed packages at 0.1.0 install, create a starter, pack and validate`; tarballs: devkit 61392 bytes, contracts 38395, frontend 36480, backend 11186 |
| IMP-06 | `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `scripts/check_secrets.sh origin/personal..HEAD` | `70ff73b05e` | same | repository checks over the new files | AC-009 / QR-001, QR-002 | Pass | `evidence/IMP-06-repository-checks.log` | `Licensing is consistent.`, `Repository artifact hygiene check passed.`, `secret gate: PASS (no secrets found)` (4 commits) |
| IMP-07 | `bash` script: in `applications/brief-studio` and `applications/socratic-math-teacher`: `pnpm build`, `pnpm validate`; in Brief Studio `pnpm start --port 18801` (GET, Ctrl-C to the process group, process list, port), `pnpm dev --no-open --port 18803` (GET, edit `frontend-src/app.js`, restart, GET, revert, Ctrl-C) | `70ff73b05e` | same, built workspace server folder, `HOME=/root CODEX_HOME=/root/.codex` | `--autobyteus ../../autobyteus-server-ts` path of every engine command | BEH-005, BEH-007, BEH-008, BEH-011 / AC-005 (server folder), AC-008, QR-003 | Pass | `evidence/IMP-07-in-repo-sample-apps-against-workspace-server.log`, script `evidence/IMP-07-in-repo-sample-apps.script.sh` | `Package is valid` (both apps), `Standalone application ready: http://127.0.0.1:18801`, `GET / -> 200`, `processes in the session after Ctrl-C: 0`, `port 18801 after stop: 000`, `ready lines: 2`, `GET / after restart -> 200`, `no shutdown error lines` |
| IMP-08 | node probe through the controller on the real server folder: validate, host, GET, IPC stop, second stop, process list | `70ff73b05e` | same | `src/engine/*` with the real engine | BEH-004, BEH-005, BEH-007 / AC-005 (server folder) | Pass | `evidence/IMP-08-real-engine-validate-host-and-ipc-stop.log`, scripts `IMP-08-*.script.*` | `validate: ok in 5101 ms`, `host ready at http://127.0.0.1:18805 in 9848 ms`, `IPC stop: engine process gone in 28 ms`, `connection refused after stop: true`, `engine runner processes left: 0` |
| IMP-09 | `pnpm -C autobyteus-server-ts typecheck` (TESTING.md: after any TypeScript change in a workspace package) | `70ff73b05e` | same | server production and test sources | AC-008 | Pass | `evidence/IMP-09-server-typecheck.log` | `production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)` and `PASS` |
| IMP-10 | `pnpm -C autobyteus-web typecheck` | `70ff73b05e` | same | web production and test sources | AC-008 | Pass | `evidence/IMP-10-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` and `PASS` |
| IMP-11 | `pnpm -C autobyteus-server-ts exec vitest run tests/architecture/application-framework-boundaries.test.ts --no-watch --testTimeout=60000` | `70ff73b05e` | same | architecture boundary test for the application framework | AC-008 | Pass | `evidence/IMP-11-architecture-boundary-test.log` | `Tests  20 passed (20)` |
| IMP-12 | mutation checks: remove the runner's `disconnect` trigger, remove its SIGINT trigger, give the verify job the publish credential; each restored afterwards | `70ff73b05e` (mutated copies, restored; `files still changed after restore: 0`) | same | the tests' ability to fail | BEH-005, BEH-007, BEH-009 / QR-001, QR-003 | Pass (each mutation made its test fail) | `evidence/IMP-12-mutation-checks-prove-the-tests-can-fail.log`, script `IMP-12-mutations.script.sh` | `not ok 16 - a devkit killed outright still closes the host…`, `not ok 14 - Ctrl-C: SIGINT to the process group closes the host once…`, `FAIL: test_the_credential_is_in_one_step_of_the_publish_job_only` |

- Not run, and why (left to API/E2E, gated, needs a live system):
  - The workflow's `verify` job on GitHub (AC-009): needs the branch pushed. The Secret Gate (IMP-06) passed over the commits, so a first push is allowed by `RELEASE.md`. This run is for API/E2E or delivery to trigger.
  - AC-003, AC-005 and AC-007 against an extracted released AppImage (including the v1.5.14 refusal), AC-004 in the empty-folder starter with no installation discoverable on a real machine, AC-006 (`dev --host studio` against a running AutoByteus), AC-010 (docs walkthrough): need a released AppImage or a running AutoByteus; left to API/E2E. Unit and process tests with a fake installation cover the same code paths here.
  - AC-011 (registry run): after publishing, Ryan's owner actions.
  - macOS and Windows: DEC-006, unit tests only.
  - The production AutoByteus on this machine (port 8000) was not touched.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`. No rendered frontend changed. The starter's and samples' pages are served unchanged; IMP-07 only checks that the pages still load (HTTP 200).

## Downstream Coverage Hints / Suggested Scenarios

For code review, read first: `src/engine/autobyteus-engine-controller.ts` and `autobyteus-engine-runner.ts` (the stop rule and the exit-before-ready/after-ready distinction), `scripts/application-sdk/application-sdk-release.mjs` (`computeMinimumAutobyteusVersion`, `setVersion` writing nothing when it refuses), `.github/workflows/release-application-sdk.yml` (credential scope), and the one-hunk server comment edit.

For API/E2E (the criteria this implementation could not run):

- AC-001/AC-002 from tarballs: `node scripts/application-sdk/verify-packed-packages.mjs` repeats IMP-05; after publishing, `--registry` mode repeats it against the registry (AC-011).
- AC-003, AC-005 with an **extracted released AppImage** (`<file>.AppImage --appimage-extract`, pass `squashfs-root` with `--autobyteus`): `validate` passes and names the installation and version; a package with an engine-only defect fails with the engine's message and exit 1; `dev` serves HTTP 200, a source edit is served after the restart, Ctrl-C and IPC stop leave no process. The build must be at or above the devkit's minimum (`1.5.15-beta.7`); the newest local release tag is `v1.5.15-beta.7`.
- AC-007: the released `v1.5.14` extracted AppImage is below the minimum; `validate`, `dev` and `start` must refuse with the version and the minimum named, exit 1, before engine work.
- AC-004: in the empty-folder starter with no installation discoverable (environment variable unset): `validate` (standalone), `dev` and `start` exit 1 with the fix and no stack trace; `pack` and `validate --target package` still pass.
- AC-006: `dev --host studio` against a running AutoByteus (the code path is the unchanged Studio client).
- AC-009: push the ticket branch (path-filtered branch push) and read the `verify` run; it publishes nothing. Later, `gh workflow run release-application-sdk.yml --ref personal` is the dry run after merge.
- AC-010: follow `docs/custom-application-development.md` literally from an empty folder.
- `TESTING.md` (API/E2E owns it per the design): the devkit no longer needs the server built first; add the packed-packages check as a validation command (`pnpm application-sdk:verify-packed`) and the sample apps' need for a built server folder.
- Windows `.cmd`/path handling and macOS/Windows default discovery cannot be run on this team's machines; unit tests cover the path rules.
- Exercise after a stop: no `autobyteus-engine-runner` process in `ps`, and the port refuses connections.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Required after code review: the criteria listed under "Not run" above, in particular AC-003, AC-004, AC-005, AC-006, AC-007, AC-009 (the GitHub `verify` run), AC-010, and AC-011 after publishing. `FU-001` and `FU-002` stay open as in `follow-ups.md`.
