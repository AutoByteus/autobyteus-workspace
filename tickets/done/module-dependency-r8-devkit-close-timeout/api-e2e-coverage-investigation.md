# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report (`api-e2e-execution-coverage-report.md`).

## Investigation Meta

- Requirements Doc: `requirements-doc.md`
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `solution-handoff.md`, `evidence/SD-01-split-experiment-cycle-check.log`
- Design Review Report: `design-review-report.md` (ARCH-REV-001, Pass 10.0/10, no findings)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (+ `evidence/IMP-*`)
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md` (CRR-001, Pass 10/10, no findings, review commit `62483d16e6`)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record / Relevant Delivery Revision IDs: `N/A — not applicable` (first validation round)
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `N/A` until the first result is recorded
- Current Investigation Round: Round 1 of ticket `module-dependency-r8-devkit-close-timeout` (Task autobyteus-101 / Task 98 Round 8)
- Trigger: implementation handoff, direct route (Small / Low), from `/implementation_engineer`; the code reviewer's CRR-001 pass (no findings) arrived while I was setting up
- Prior Investigation Reviewed: `None` for this ticket. The implementer's `implementation-coverage-investigation.md` was read only after the Independent Group Pick below was written and saved.
- Latest Authoritative Investigation: this file
- Project testing guideline read: `TESTING.md` (repository root: "Choosing the path", "Using the test catalog", "Fresh-start build", the rows "Application SDK and devkit" and "In-repository applications", Rules 2, 5, 6, 9, 12, 13, 14, 15) and `TEST-CATALOG.md` (group `app-sdks`, "Changes that reach other features"); `AGENTS.md`; `DESIGN.md` (line 504 names `development-process-lifetime.ts`); no closer `TESTING*.md` in `autobyteus-application-devkit/`.
- Commit validated: `62483d16e6d972849215e1e9ce6f0de3f208a626` (adds only `code-review-report.md` and `code-review-revision-record.md` to the implementer's `49c939b813`). The product tree equals the product commit `36959d699f`: `git diff --name-only 36959d699f HEAD -- . ':!tickets'` run from the repository root is empty (I ran it on the worktree at the start). Base `0de9c32a7c04ade59cd30a387ae02a91406ffc99` (`origin/personal` has not moved).

## Independent Group Pick

Written before I read `implementation-coverage-investigation.md`, as TESTING.md ("Using the test catalog") requires. Basis: the four diff paths, `TEST-CATALOG.md` ("Changes that reach other features" and each group's folders), and my own searches:

- **The changed paths:** all four under `autobyteus-application-devkit/`: `src/development/development-process-lifetime.ts` (the two names are no longer defined there; one import line added), `src/engine/autobyteus-engine-controller.ts` (import specifier only), `src/engine/close-within-timeout.ts` (new, the moved text), `tests/autobyteus-engine.test.mjs` (four new cases). No manifest, tsconfig, script, workflow, lockfile or template path changed.
- **Users by name:** `git grep -n -E "closeWithinTimeout|ProcessShutdownTimeoutError|development-process-lifetime|close-within-timeout"` over every tracked file outside `tickets/`: two production users of the moved names (`AutoByteusEngineController.stopNow` in `src/engine/autobyteus-engine-controller.ts:257,263`; `waitForDevelopmentShutdown` in `src/development/development-process-lifetime.ts:29,30`), one new module, four new test cases, and `DESIGN.md:504`, which names the file `development-process-lifetime.ts` (still true: the file remains). No other package, script, workflow, template, application or document names them. The built `dist/` is the test import surface (`../dist/engine/close-within-timeout.js`).
- **Users of the two callers:** `waitForDevelopmentShutdown` ← `src/commands/start.ts`, `src/development/standalone-development-session.ts`, `src/development/studio-development-session.ts`, `tests/helpers/engine-host-parent.mjs` (the parent process of the force-stop test). `AutoByteusEngineController` / `startEngineHost` / `validateWithEngine` ← `src/commands/config.ts`, `start.ts`, `validate.ts`, `src/development/standalone-development-session.ts`, `tests/autobyteus-engine.test.mjs`, `tests/application-config-engine.test.mjs`, `tests/minimum-autobyteus-version.test.mjs`, `tests/helpers/engine-host-parent.mjs`. So the behavior is reached by: the engine stop of every engine command (`validate`, `dev`, `start`, `config`), and the Ctrl-C / SIGTERM / terminal-close wait of `dev` and `start`.
- **The devkit's test files that reach those callers** (counted by `dist/(engine|development|commands|cli)` and `bin/` references; the whole package is the unit of the `test` script): `autobyteus-engine.test.mjs` (the engine controller, the force-stop case and the new cases), `autobyteus-cli-engine.test.mjs` (the CLI with a fake engine, including the 15000 ms default), `application-devkit.test.mjs` (CLI), `application-config-engine.test.mjs`, `minimum-autobyteus-version.test.mjs`, `autobyteus-installation.test.mjs`, `application-config-format.test.mjs`, `hidden-line-editor.test.mjs`. The `test:engine-config` layer (`application-config-command|export|lock-wait|terminal`) reaches the controller through `commands/config.ts` against the real engine.
- **Catalog group:** `app-sdks` ("Changes to an application SDK, the devkit or a sample application"), whose folders include `autobyteus-application-devkit/`. `node scripts/test-catalog/files.mjs app-sdks` lists 38 files in eight layer keys: `package:autobyteus-application-devkit` (10), `package-script:autobyteus-application-devkit#test:engine-config` (4), `devkit-template` (1, run by `pnpm application-sdk:verify-packed --installed-pnpm-only`), the three sample applications (`package:applications/brief-studio` 1, `computer-desk` 1, `socratic-math-teacher` 4), and the other three SDK packages (`backend-sdk` 5, `frontend-sdk` 9, `sdk-contracts` 3), which do not import the devkit (dependency direction: the devkit depends on them).
- **Sample applications use the devkit's engine commands:** `applications/brief-studio`, `socratic-math-teacher` and `computer-desk` depend on `@autobyteus/application-devkit` (`workspace:*`); their `validate`, `dev` and `start` scripts run `autobyteus-app … --autobyteus ../../autobyteus-server-ts` (TESTING.md row "In-repository applications"), i.e. the moved primitive's `stopNow` path against a real engine. Their `test` scripts are `vitest run` over their own sources and do not load the devkit.
- **The release workflow:** `.github/workflows/release-application-sdk.yml` has `autobyteus-application-devkit/**` in its `push.paths`; its `verify` job runs after `pnpm install --frozen-lockfile`: build the four packages (contracts, frontend-sdk, backend-sdk, devkit), `pnpm test` of each, `node --test scripts/application-sdk/application-sdk-release.test.mjs`, `pnpm application-sdk:verify`, `pnpm application-sdk:verify-packed --keep …` and `npm publish --dry-run` for each tarball. A push of this branch would run it. **TESTING.md "Fresh-start build" lists `autobyteus-application-*/**` as a build input**, so the fresh-start proof applies to this ticket (the implementer's handoff says it is "not triggered"; I run it, and note the discrepancy under Ambiguities).
- **Catalog rules of "Changes that reach other features":** none applies. No server, GraphQL, status, storage, runtime, test-infrastructure or startup-order change; the removed thing is not a name that other groups read (the two names have no user outside the devkit). Rule 3 ("a behavior removed or replaced") does not apply: the behavior is moved, not removed.
- **Module graph:** `pnpm check:module-cycles --ticket` (AC-002), the devkit's `build` and `typecheck`, and, as baseline, the web and server typechecks (neither compiles the devkit; they are in the `others` rows of the catalog's typecheck gate).

Picked groups, with what I run from each:

| Group / layer | Why picked | Files / checks I run |
| --- | --- | --- |
| `app-sdks` → `package:autobyteus-application-devkit` | The package's own gate; the changed files, the new cases and every test that reaches the engine stop and the shutdown wait are in it | the whole `test` script (10 files), at HEAD and at the base, run after the module-cycle check |
| `app-sdks` → `package-script:…#test:engine-config` | `config` runs against the real engine through the controller's `stopNow` | the 4 files, with the server built (`test:engine-config:prepare`), as TESTING.md's row says |
| `app-sdks` → sample applications (`brief-studio`, `socratic-math-teacher`, `computer-desk`) | They use the devkit's engine commands with the repository's server as the engine | their `typecheck`, `test`, `build`, `validate` after the devkit and the server are built; `validate` is the real-engine proof of the engine's stop path |
| `app-sdks` → `devkit-template` | Layer of the starter template; only reached through the packed install (`verify-packed`) | `pnpm application-sdk:verify-packed --installed-pnpm-only`, which needs the npm registry: tried in the loopback-only namespace; `Not Tested` with an alternative if it cannot run |
| `app-sdks` → the other three SDK packages | They are dependencies of the devkit, not users | only built, as the devkit's `test` script does (`--filter "@autobyteus/application-devkit..."`) and as the release job's "Test the four packages" step does; their tests are re-run once from the job's order (fresh-start proof) |
| `others` (always) | Every ticket | all `others` rows by layer key; `pnpm check:test-catalog`; `pnpm check:module-cycles --ticket`; licensing; hygiene; `pnpm application-sdk:verify` |
| Fresh-start proof (TESTING.md "Fresh-start build", the SDK release workflow's `verify` job) | `autobyteus-application-*/**` is a listed build input | a fresh clone, `pnpm install --frozen-lockfile` alone, then the job's commands in the job's order; the pack/install/publish dry-run steps that need the registry are tried and recorded |
| Engine commands against a real engine (TESTING.md Rule 13) | The primitive's two callers are the engine stop and the Ctrl-C/SIGTERM wait of `dev`/`start` | `validate`, `dev --no-open`, `start` of a sample application against an engine started by the test with its own data folder and port; Ctrl-C (SIGINT), SIGTERM, SIGHUP; a hung engine (the devkit's own fake engine `hangOnClose` / `blockOnClose`) at HEAD and at the base |

Not picked, one line each:

| Group | Reason |
| --- | --- |
| every server group (`agent-runs`, `teams`, `orgs`, `collaboration`, `app-runtime`, `run-history`, `streaming`, `runtime-*`, `memory`, `skills`, `migrations`, `server-lifecycle`, …) | No server file changed; catalog rules 1–10 do not apply; the devkit is a separate package that the server does not import |
| every web group (`composer`, `run-settings`, `workspaces`, `conversation-view`, `phone`, `app-pages`, `web-shell`, …) | No web file changed; the web's mentions of the devkit are a document and probe files that only borrow the devkit's installed `esbuild` (`createRequire(…/autobyteus-application-devkit/package.json)('esbuild')` in `tests/e2e/app-pages/*probe.mjs`, `tests/e2e/phone/mobile-applications-781-cases.mjs`), not code that imports it; no web or server tsconfig, manifest or source references the devkit |
| `build-release` (desktop) | No desktop workflow, script or package changed; the SDK workflow is covered by the fresh-start proof above |
| `ts-*`, `message-gateway`, `desktop-shell`, `*-app`, … | Not on the path of the changed files |

Files to run are the "Files / checks" column; `pnpm test-catalog:files <group>…` supplies the exact list per layer key.

### Union After Reading The Implementer's Plan

I read `implementation-coverage-investigation.md` and the handoff's Checks Run after saving the pick above.

- **The implementer's plan:** the devkit's own `test` script (`package:autobyteus-application-devkit`, 10 files) before and after the move, four new direct cases of the primitive (tests first against the module at its old path, then after the move), six mutations of the moved text, the module-cycle check (IMP-02 baseline, IMP-07 after), the devkit build, the web and server typechecks, `application-sdk:verify`, the catalog, licensing and hygiene gates, and a scope oracle. Not run by them: `test:engine-config`, the sample applications, `application-sdk:verify-packed`, the engine commands against an extracted AutoByteus (Rule 13), and a fresh-clone start ("Rule 12 not triggered").
- **Union I run:** everything in my pick plus their rows as reused or repeated. My pick adds: (1) the **fresh-start build proof**, which the implementer judged not triggered; TESTING.md "Fresh-start build" lists `autobyteus-application-*/**` and the SDK workflow's `verify` job as the runner, and the ticket changes four paths there (see Ambiguities); (2) `test:engine-config`; (3) the three sample applications' `validate` (and `typecheck`, `test`, `build`) with the repository's server as the engine, the real-engine proof of the stop path; (4) a real-engine `start` stopped with SIGINT and SIGTERM, and a hung engine through the real CLI, each at HEAD and at the base; (5) the base-vs-HEAD devkit `test` runs in the same environment, with the test-name lists compared (expected +4 names, nothing lost); (6) my own parity run of the four new cases against the **base** module with only the import line changed (the implementer's parity commit was written and run by the author of the change); (7) my own mutation set (different from IMP-08) and wiring mutations (class identity split, stale importer path, inverted `instanceof`); (8) a probe of the `Application process did not close within Nms.` + exit 1 branch of `waitForDevelopmentShutdown`, which no durable test asserts (`tests/autobyteus-cli-engine.test.mjs:307` only asserts it does **not** appear); (9) `pack --dry-run` content (their hint) and an offline packed-install attempt; (10) the `others` group by layer key.
- **Nothing in their plan is dropped:** every implementer check is either repeated by me on the fresh clone (inventory, verbatim, cycles, devkit `test`, build, scope, catalog, licensing, hygiene, `application-sdk:verify`) or reused with its evidence read (IMP-09b/c typechecks, IMP-04 and IMP-06b parity at `bf1eb1a396`/`36959d699f`, IMP-08 mutations), as the planned cases below say.

## Current Requirement And Design Basis

A pure structural move (Small / Low, direct route; the user's standing rule DEC-004 asks architecture review and code review, both passed with no findings: ARCH-REV-001 10.0/10, CRR-001 10/10). `ProcessShutdownTimeoutError` and `closeWithinTimeout` (lines 1–27 of `autobyteus-application-devkit/src/development/development-process-lifetime.ts`) move, verbatim and import-free, to `autobyteus-application-devkit/src/engine/close-within-timeout.ts` (DEC-002: the engine's lower side). `engine/autobyteus-engine-controller.ts` imports them from `./close-within-timeout.js` (specifier change only); `development/development-process-lifetime.ts` imports them from `../engine/close-within-timeout.js` and no longer defines them; neither file re-exports them. The reciprocal pair `development ↔ engine` disappears at module-cycle depths 1–3 (devkit 12/29/2 → 12/28/1; totals 94/229/263 → 93/228/262), with none added (REQ-001, REQ-002).

Behavior must not change (REQ-003):

- **UC-002 engine stop:** `AutoByteusEngineController.stopNow` asks the engine to stop, waits up to `stopTimeoutMs ?? 15000` ms through `closeWithinTimeout`; on a `ProcessShutdownTimeoutError` it logs `<label> did not close within <ms>ms. It was force-stopped.` (label `The AutoByteus engine`) and SIGKILLs the child; any other close error is rethrown as it is.
- **UC-003 shutdown wait:** Ctrl-C / SIGTERM / SIGHUP → `waitForDevelopmentShutdown` runs `close` through `closeWithinTimeout(close, 'Application process', timeoutMs)`; on the timeout it prints the error message to stderr and `process.exit(1)`; another error rejects the wait.
- The primitive itself: default budget 15000 ms; the timer is cleared when the close ends (in time or with another error); error `name` `ProcessShutdownTimeoutError`; message `<label> did not close within <ms>ms.`.

Acceptance criteria to prove: AC-001 (`git grep "from '../development/" -- autobyteus-application-devkit/src/engine` finds nothing; the new module has no imports and equals the old lines 1–27; the development file imports both names from the engine module and no longer defines them; one definition of each), AC-002 (`pnpm check:module-cycles --ticket`: pair gone at D1–D3, 0 new, compare SD-01; strict on the integrated merge), AC-003 (the devkit's `test` script passes unchanged, including the engine force-stop case and the CLI 15000 ms case, plus the four new direct cases a–d in a script-listed file, each also passing against the base module), AC-004 (devkit build and typecheck pass; the server and web typechecks unchanged; `DESIGN.md:504` still true with no edit; no `package.json` version, publish or tag change). Persisted data: `Not Affected`. No release, publish, version or tag (DEC-001, DEC-005).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 (structure: the engine imports nothing from `development`), UC-002 (an engine stop that does not finish in time is force-stopped), UC-003 (Ctrl-C, SIGTERM or terminal close of `dev`/`start` closes the host within the budget).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger and the `UC-*` it belongs to:
  - UC-002: `autobyteus-app start` and `dev` (and `validate`, `config`) end their engine with `host.stop()`; with a real engine (the repository's built server) it ends within the budget and nothing is force-stopped; with an engine whose close never returns (the devkit's fake engine with `hangOnClose`/`blockOnClose`) the budget fires, the message is printed and the child is SIGKILLed (the existing durable cases, rerun at HEAD and at the base).
  - UC-003: a developer presses Ctrl-C (SIGINT) in the terminal that runs `start` or `dev`; a supervisor sends SIGTERM; the terminal window is closed (SIGHUP, every later write fails). Each ends the command with the engine gone and the host closed once (existing durable cases with real signals and a real pseudo-terminal).
  - UC-003 timeout branch (not asserted by any durable test today): the close of the command itself does not finish within its own budget → stderr `Application process did not close within <ms>ms.` and exit code 1. Entered through the real trigger (a real SIGINT to a process running `waitForDevelopmentShutdown` with a close that never returns), at HEAD and at the base.
  - UC-001: the development shutdown stays in `development/`, the primitive in `engine/`; a developer's `pnpm -C autobyteus-application-devkit build` and the release job's build emit `dist/engine/close-within-timeout.js`.
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None` (the unasserted timeout branch of UC-003 is a coverage gap of an existing use case, not a use case missing upstream).
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): none recorded.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 structure (engine imports nothing from `development`) | Changed | requirements REQ-001/002, AC-001/002; design DS-001; SD-01 | prove with my own inventory, the verbatim comparison and the cycle check on the fresh clone |
| UC-002 engine stop and force-stop (`stopNow` → primitive) | Refactored | AC-003; design DS-002 | prove the behavior is unchanged: durable force-stop case at HEAD and base, real-engine stop with no force-stop message, hung-engine CLI cases |
| UC-003 Ctrl-C / SIGTERM / terminal close (`waitForDevelopmentShutdown` → primitive) | Refactored | AC-003; design DS-003 | prove unchanged: durable signal and pseudo-terminal cases at HEAD and base; real-engine SIGINT/SIGTERM; the unasserted timeout branch by a probe at HEAD and base |
| The primitive's own contract (default 15000, error class/name/message, pass-through, timer cleared) | New direct proof of old behavior | AC-003 a–d | run the four new cases at HEAD, against the base module, and against my mutations |
| Published surface (`src/index.ts`, `package.json` `exports`/`files`) | Passing through | design E6; scope | verify unchanged by diff; `pack --dry-run` lists the new `dist` file |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | none | n/a | none | none |
| API / transport / contract | No | no export, command, option, message or exit-code change | CLI cases with a fake engine | none | none |
| Frontend component / state | No | none | n/a | none | none |
| Browser integration / user journey | No | none (`dev` opens a browser; the move does not touch it; `--no-open` is used) | n/a | none | none |
| Authentication / session / permissions | No | none | n/a | none | none |
| Desktop renderer / web-equivalent UI | No | none | n/a | none | none |
| Desktop shell / Electron-specific integration | No | none | n/a | none | none |
| Process / lifecycle | **Yes** | the stop of the engine child and the signal wait of the devkit commands go through the moved primitive; build output (`dist/engine/close-within-timeout.js`) is new | durable fake-engine cases with real signals and a real pseudo-terminal; the four new direct cases; module-cycle check | the engine is a fake in the durable cases; a real engine's stop and its signal behavior; the unasserted `Application process` timeout branch; the tarball content | real-engine `start`/`validate`/`config` with the repository's server (Rule 13 substitute), SIGINT/SIGTERM, a hung engine at HEAD and base, a probe of the timeout branch, `pack --dry-run`, fresh-start build |
| Persisted-data transition | No | none (`Not Affected`) | n/a | none | none |
| Worker / queue / distributed coordination | No | none | n/a | none | none |
| External integration | No | none | n/a | none | none |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout` (branch `codex/module-dependency-r8-devkit-close-timeout`); my runs are in a fresh clone `/tmp/api101r8/gate/clone` of `62483d16e6` (sandbox removed at the end).
- Project type and runtime stack: pnpm workspace monorepo; the devkit is a TypeScript CLI package compiled with `tsc -p tsconfig.build.json`, tested with `node --test` on the built `dist/` (Node v22.23.5, pnpm 10.28.2, Linux aarch64).
- Project testing guideline path(s): `TESTING.md` (root), `TEST-CATALOG.md` (root); no closer `TESTING*.md`.
- Conflicting, missing, or unclear project instructions: (1) the implementer's handoff says the fresh-clone start is "not triggered (rule 12)", while TESTING.md "Fresh-start build" lists `autobyteus-application-*/**` as a build input: I follow TESTING.md and run it; (2) TESTING.md Rule 13 asks for an extracted **released** AutoByteus for the devkit's engine commands; none is on this machine (the only `squashfs-root` folders under `/tmp` are 0-byte fixtures of the devkit's own installation tests, and the machine's running AutoByteus is the user's, which I never touch); the in-repository applications' scripts use the repository's server as `--autobyteus` (TESTING.md row "In-repository applications"), so that is the real engine I use and I record the difference; (3) `pnpm check:module-cycles --ticket` exits 2 when `autobyteus-application-devkit/.tmp-tests/` exists (the implementer's FU-001, already recorded): I run the cycle check before the devkit tests.
- Changed build-input paths (TESTING.md list compared with `git diff --name-only 0de9c32a7c..62483d16e6 -- . ':!tickets'`): all four changed paths match `autobyteus-application-*/**` (`src/` and `tests/` of the devkit; no manifest, tsconfig, script, template or lockfile path). **Fresh-start build case: yes** (API-05 series), in the SDK `verify` job's order.
- Required environment variables or secrets available: `N/A` (no provider key, no secret; the test vault is deliberately not set; the sandbox is a loopback-only network namespace with an `env -i` environment and a disposable HOME).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` rows "Application SDK and devkit", "In-repository applications"; "Fresh-start build"; Rules 2, 5, 6, 9, 13, 14, 15 | project testing guideline | devkit `test` builds first and needs no built server; `test:engine-config` has its own gate (prepare builds the server); pseudo-terminal tests need `python3` and `bash`; the sample applications need the server built, the devkit built, `pnpm install --frozen-lockfile --offline` again, never the `<app>...` selector; Rule 15: the devkit `test` runs with `tests/helpers/raised-minimum.mjs` (already in the script) |
| `autobyteus-application-devkit/package.json` | scripts | `build` = `tsc -p tsconfig.build.json`; `test` = filtered build then `node --import ./tests/helpers/raised-minimum.mjs --test` on 10 files; `test:engine-config:prepare` = `pnpm -C ../autobyteus-server-ts build && pnpm build`; `test:engine-config` = prepare + `node --test` on 4 files |
| `.github/workflows/release-application-sdk.yml` (`verify` job) | the runner of the SDK packages | after frozen install: build contracts, frontend-sdk, backend-sdk, devkit; test the four and `node --test scripts/application-sdk/application-sdk-release.test.mjs`; `pnpm application-sdk:verify`; `pnpm application-sdk:verify-packed --keep …`; `npm publish --dry-run` per tarball; a python unittest of the publish step with two npm versions |
| `scripts/application-sdk/verify-packed-packages.mjs` | packed-install check | installs the four tarballs with npm and pnpm into empty folders (registry), creates a starter, runs its typecheck/test/build/validate/release; `--installed-pnpm-only` skips the newer pnpm lines but still needs the registry for third-party dependencies |
| `scripts/check_*`, `pnpm check:module-cycles`, `pnpm check:test-catalog` | repository gates | module cycles compare with `origin/personal` (set to the base in the clone); refuse to run with uncommitted changes in files they read |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| fresh clone + frozen install | `/tmp/api101r8/gate/clone` | `bin/clone`, `bin/run API-02a pnpm install --frozen-lockfile` | unprivileged uid 65534, loopback-only namespace, disposable HOME (offline caches) | `API-01`/`API-02a` logs | `rm -rf /tmp/api101r8` at the end; no process left (checked by `/proc/<pid>/cwd`) |
| the devkit fake engine and fake installation | per test, under the devkit's `.tmp-tests/` | started by the tests (`tests/helpers/fake-autobyteus.mjs`) | real folders and real processes; own temp dirs | the tests' own readiness lines | the tests; the folder is removed before any later cycle check |
| the repository's built server as the engine | `autobyteus-server-ts/dist` in the clone | `pnpm -C autobyteus-server-ts build` (needs the Prisma engines staged in the HOME) | started by the sample application's `validate`/`start` or by my probe with its own data folder and a port in the loopback namespace; never port 8000/8001, never `/home/autobyteus/server-packages` | the devkit's `Standalone application ready: http://127.0.0.1:<port>` line | SIGINT/SIGTERM of the command; process check by cwd under the sandbox |
| real pseudo-terminal | per test | `tests/helpers/pty-terminal.py` (python3, bash) | POSIX only | the tests | the tests |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| a created starter application, fake installations | the devkit tests' own `createStarter` / `createFakeInstallation` | disposable HOME and `.tmp-tests/` of the clone | removed with the sandbox |
| the engine's data folder for a real-engine run | `--app-data-dir`-style option of the command or an empty folder in the sandbox HOME | never the user's data folder | removed with the sandbox |
| provider keys / accounts / sessions | none needed | no provider is called; the vault is not set | n/a |

## Persisted Data Transition Coverage Basis (When Applicable)

Not applicable: the approved decision is `Not Affected` (design-spec "Persisted Data / State Transition Decision": none; the implementation handoff agrees). Nothing stored or exchanged changes; the probe of a real engine run uses an empty data folder only to start the engine.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/autobyteus-engine.test.mjs` → "an engine that never finishes closing is force-killed after the stop timeout" (`hangOnClose`, `stopTimeoutMs: 400`) | engine process is dead and the output matches `did not close within 400ms. It was force-stopped.` | UC-002, AC-003, REQ-003 | Still Valid | the case drives `stopNow` → moved primitive → SIGKILL end to end | run at HEAD and base (API-05c, API-06a) |
| same file → "the runner gives up on a host that never closes after its own 10 s budget…" | the runner's own budget (the runner does not use the moved module) | passing through | Still Valid | not touched | run in the script |
| same file → Ctrl-C, terminal close (two cases), SIGTERM, killed devkit, write error does not end the close | `waitForDevelopmentShutdown` through `tests/helpers/engine-host-parent.mjs` with real signals / a pseudo-terminal | UC-003, AC-003 | Still Valid | each loads `dist/development/development-process-lifetime.js`, which imports the moved module | run at HEAD and base |
| same file → four new `closeWithinTimeout:` cases (in-time resolves, no timer; never-finishing rejects typed error with name and message; other error passes through as the same object, timer cleared; omitted budget = 15000 shown with mock timers) | direct contract of the primitive | AC-003 a–d | Still Valid (new) | read the cases; the first three use a 60 s or 20 ms budget and count `Timeout` resources, the default case uses `node:test` mock timers (an `ExperimentalWarning` on Node 22 is harmless) | run at HEAD, against the base module, against my mutations |
| `tests/autobyteus-cli-engine.test.mjs` → hung engine through the CLI `dev` and `start` (15000 ms default, message, exit 0, engine gone) | the real CLI, a fake engine that blocks on close | UC-002/003, AC-003 | Still Valid | the case asserts the engine force-stop message and `doesNotMatch(/Application process did not close/)` | run at HEAD and base |
| rest of the `test` script (`application-devkit`, `application-release`, `application-typecheck`, `autobyteus-installation`, `application-config-engine`, `application-config-format`, `hidden-line-editor`, `minimum-autobyteus-version`) | package behavior | AC-003 | Still Valid | not touched | run as part of the script |
| `application-config-command|export|lock-wait|terminal.test.mjs` (`test:engine-config`) | `config` against the real engine | UC-002 (stop of a real engine) | Still Valid | not touched | run (API-09) |
| `DESIGN.md:504` | prose naming `development-process-lifetime.ts` for the terminal-write rule | AC-004 | Still Valid | the file remains and still holds the rule | no edit |
| any durable assertion of `Application process did not close within Nms.` + exit 1 | none exists | UC-003 timeout branch | **Gap (existing, not caused by the move)** | `git grep` over `tests` finds the phrase once, in a `doesNotMatch` | probe at HEAD/base (API-08c); `Add Durable Coverage` only if a wiring mutation of this branch survives every durable test (decision recorded below) |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001..004 (setup) | fresh clone | Existing Test | `bash probes/state.sh` on the clone of `62483d16e6`: nothing built, product diff 4 paths | start state |
| API-02a | AC-004 | install | Existing Test | `pnpm install --frozen-lockfile` | release job's install |
| API-03 | UC-001, AC-001, REQ-001, scope | source | Existing Test | my inventory script: engine → development imports (none), definitions once each, new module has 0 imports and 27 lines, `cmp` of the base's lines 1–27 with the new file, importers, `src/index.ts`/`package.json` diff empty, product diff exactly 4 paths, docs grep | own proof of the structure |
| API-04 | AC-002, AC-004 | module graph, repo gates | Existing Test | **before any devkit test**: `pnpm check:module-cycles --ticket` (compare with SD-01), then `pnpm check:test-catalog`, `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` | gates; cycles first (FU-001) |
| API-05a | AC-004 | build (fresh start) | Existing Test | the job's "Build the four packages", in order: `pnpm -C autobyteus-application-sdk-contracts build`, `-frontend-sdk build`, `-backend-sdk build`, `-devkit build` | fresh-start proof |
| API-05b | AC-003, AC-004 | tests (fresh start) | Existing Test | the job's "Test the four packages": `pnpm -C <contracts|frontend-sdk|backend-sdk> test` | the job's order; the three are unchanged |
| API-05c | UC-001..003, AC-003, REQ-003 | the devkit `test` script | Existing Test | `pnpm -C autobyteus-application-devkit test` (expect 121 tests, 0 fail, 0 skipped; the skip count is read from the log) | primary gate at HEAD |
| API-05d | AC-004 | release tooling | Existing Test | `node --test scripts/application-sdk/application-sdk-release.test.mjs`; `pnpm application-sdk:verify` | the job's steps; no version change |
| API-05e | AC-004 | publish-step unittest | Existing Test | `python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v` with the runner-side npm; the `npm@^11.5.1` install needs the registry: `Not Tested` leg | the job's step |
| API-05f | UC-001, published surface | tarball content | Existing Test | `pnpm -C autobyteus-application-devkit pack --dry-run` (or `npm pack --dry-run`): `dist/engine/close-within-timeout.js` and `.d.ts` listed, `dist/development/development-process-lifetime.js` listed, `package.json` fields unchanged | the packed layout |
| API-05g | AC-004 | packed install | Existing Test | `pnpm application-sdk:verify-packed --installed-pnpm-only` in the loopback namespace; expected to stop at the registry | tried; `Not Tested` with an alternative if it cannot run |
| API-05h | AC-004 | packed install, offline alternative | Temporary Probe | `pnpm pack` the contracts and devkit tarballs, install them into an empty folder with `pnpm add --offline` from the store, run `autobyteus-app --help`, create a starter, run its `typecheck` | the registry-free part of the packed proof |
| API-06a | AC-003 (baseline) | the devkit `test` script at the base | Existing Test | detach the clone to `0de9c32a7c`, `pnpm -C autobyteus-application-devkit test`, record the number of tests (117 expected); return to HEAD | comparison, same environment |
| API-06b | AC-003 | test-name lists | Existing Test | compare the TAP names of API-06a and API-05c: only the four new names are added | nothing lost |
| API-06c | AC-003 a–d | new cases against the base module | Temporary Probe | at the base, patch the new test file's import to `../dist/development/development-process-lifetime.js` and run the four cases | each passes against the base's own code, by my own run |
| API-07 | AC-003 a–d | mutation of the moved text | Temporary Probe | six mutations of `close-within-timeout.ts` (reject → resolve on timeout; default 15000 → 1500; message wording `did not close within` swapped; no timeout at all (`await close()`); other errors swallowed; `finally` drops the clear) each built and run against the four new cases and the force-stop case, then reverted | the cases can fail; which case kills which |
| API-08a | UC-002/003 | wiring mutations | Temporary Probe | W1 class identity split (`ProcessShutdownTimeoutError` copy in `development-process-lifetime.ts`), W2 controller imports the old path (build must fail), W3 `instanceof` inverted in the controller, W4 `waitForDevelopmentShutdown` ignores the timeout error (`reject` only) | which durable case catches a wrong wiring |
| API-08b | UC-002 | hung engine through the real CLI | Existing Test | the cli-engine hung-engine cases at HEAD (inside API-05c) and at the base (API-06a) | equal output, exit 0, engine gone |
| API-08c | UC-003 timeout branch | probe | Temporary Probe | a small script that runs `waitForDevelopmentShutdown(() => new Promise(() => {}), 300)` from the built `dist` in its own process; SIGINT it; expect stderr `Application process did not close within 300ms.` and exit code 1; run at HEAD and at the base (the base probe imports the base path) | the branch no durable test asserts |
| API-09a | UC-002, real engine | server build | Existing Test | `pnpm -C autobyteus-server-ts build` (Prisma engines staged in the HOME) | prerequisite of the real engine |
| API-09b | UC-002, real engine | `test:engine-config` | Existing Test | `pnpm -C autobyteus-application-devkit test:engine-config` (prepare builds server and devkit) | `config` against the real engine through `stopNow` |
| API-09c | UC-002/003, real engine | the sample applications | Journey | `pnpm install --frozen-lockfile --offline`, then for `brief-studio`, `socratic-math-teacher`, `computer-desk`: `typecheck`, `test`, `build`, `validate` (the last starts the real engine with `--autobyteus ../../autobyteus-server-ts` and stops it) | the devkit's engine commands against a real engine |
| API-09d | UC-002/003, real engine | Ctrl-C / SIGTERM of a real `start` | Journey | a sample application's `start --autobyteus <repo server> --port <loopback port> --app-data-dir <empty>`; wait for the ready line; SIGINT, then again with SIGTERM; assert exit code, no `force-stopped` line, no leftover process under the sandbox; at HEAD and at the base | UC-003 against a real engine, base vs HEAD |
| API-10 | `others` | other repository checks | Existing Test | `others` group files by layer key (server-unit, scripts-node, package:autobyteus-ts, server-integration, web-nuxt, harness:*, web-probe), with the offline-pnpm control for the tests that spawn `pnpm`; known base red: `pnpm test:native-input-history` (Task 827) | the catalog's always-run group |
| API-11a | AC-004 | web typecheck | Reused | IMP-09b (`36959d699f`, product tree equal to HEAD): production errors 0, test-file errors 85 in 35 files, equal to the base | neither typecheck compiles the devkit |
| API-11b | AC-004 | server typecheck | Reused | IMP-09c (same commit): 0 / 848 in 275 | same |

- Cases added during execution (IDs for newly found cases; results in the report):

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | What | Why |
| --- | --- | --- | --- | --- | --- |
| API-05h2 | UC-001, AC-004 | packed tarball content | Temporary Probe | the packed devkit extracted next to the workspace's `node_modules`; load the three modules and the CLI | the registry-free part of the packed proof, after API-05h (offline `pnpm add`) failed for a store gap |
| API-08a2 | UC-002 | wiring mutation W3b | Temporary Probe | the controller gets its own copy of the error class | W3 (inverted `instanceof`) did not type-check |
| API-08d | UC-003 | the probe against W1/W4 | Temporary Probe | run the API-08c probe on the two mutants the durable files miss | shows the probe can fail where the durable files cannot |
| API-09d0/09d1 | UC-002/003 | real-engine `start` | Temporary Probe | a diagnostic of the first failure (`brief-studio` is refused by the real engine for a missing runtime login) and the starter application used instead | the first attempt proved nothing |
| API-09e | UC-003 | survivor check after SIGTERM | Temporary Probe | poll the engine's descendants after exit | one pid answered `kill -0` right after exit |
| API-09f | UC-002/003 | a real engine that cannot stop | Journey | SIGSTOP the engine runner, then SIGINT (group) / SIGTERM; expect the 15000 ms force-stop; HEAD and base | closes the "hung engine is a fake" mock gap |
| API-10e | `others` | web-probe layer | Existing Test | `native-video-node.mjs` | `Not Tested` (needs `ffmpeg` and a phone) |
| API-12 | AC-001..003 | the implementer's checks | Reused | IMP-04, IMP-06b, IMP-08 | the implementer's parity and mutation evidence, read and judged |

- Test progress log needed: `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

**Decided after API-08a/API-08c/API-08d: not added by this round.** The wiring mutations W1 and W4 survive every existing durable case (37/37 pass), so the gap is real; but the branch's behavior is unchanged (API-08c: nine outcomes identical at HEAD and base), the ticket works without the assertion (`ticket-scope.md`: a pre-existing gap in surrounding code is a follow-up), and a new case would be unreviewed test code after CRR-001 on a direct Small/Low route. It is recorded as `follow-ups.md` FU-002 with the suggested case. The planned case, for that follow-up:

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-08c (follow-up FU-002, not added here) | `autobyteus-application-devkit/tests/autobyteus-engine.test.mjs` (script-listed; one case, using a tiny helper under `tests/helpers/` that runs `waitForDevelopmentShutdown` with a close that never returns) | UC-003's timeout branch is asserted nowhere; this ticket moves the class that branch tests with `instanceof` |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None (no test is stale: the ticket removes no behavior; the four new cases are additive).

## Desktop Application Validation Plan (When Applicable)

Not applicable: a Node CLI package; no desktop shell, renderer or browser behavior is involved (`dev` is run with `--no-open`).

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: server build → devkit build → `pnpm install --frozen-lockfile --offline` (links the `autobyteus-app` bin) → sample application commands (API-09c/d) in the loopback namespace.
- Environment choices that materially affect the run: unprivileged uid, loopback-only namespace, `env -i`, disposable HOME with offline caches, free loopback ports, empty data folder; no provider key.
- Health / readiness checks: the devkit's `Standalone application ready: http://127.0.0.1:<port>` line (and a loopback `GET` of that URL, if the engine serves one).
- Seed data / fixtures: the sample applications as they are in the repository; an empty data folder.
- Test identities, authentication, permissions, or session state: none.
- Requirement-linked journeys or scenarios: UC-002/UC-003 against a real engine.
- Evidence to capture: command output with exit codes, the engine process ids and their end, `ps` by cwd under the sandbox.
- Owned processes and temporary state to clean up: every process my runs start (checked with `/proc/<pid>/cwd` under `/tmp/api101r8` at the end), the clone, the HOME; the user's own processes (the machine's AutoByteus on port 8000, Chromium) are never touched.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| an extracted **released** AutoByteus (TESTING.md Rule 13 word for word) | none is on the machine and the network is closed; the one running AutoByteus is the user's and must not be touched | low: the moved code is engine-version independent (it only waits on the child's end); the repository's server is a real engine for the same API | No | recorded; evidence decision to the Solution Designer only if the confidence gate needs it |
| `pnpm application-sdk:verify-packed` and the `npm@^11.5.1` leg of the publish-step test | need the npm registry (third-party packages, pnpm 11/latest, `npm@^11.5.1`) | low: no manifest or `files` field changed; the one new file is inside `dist` | No | tried (API-05g/e); alternative API-05f/05h; decision request only if the alternative cannot show the tarball content |
| `web-probe` file `autobyteus-web/tests/e2e/others/native-video-node.mjs` (`others` group) | needs `ffmpeg` and a phone or simulator; no code of this ticket is on its path | none | No | none (same decision in rounds 6 and 7) |
| any publish, version bump, tag | out of scope (DEC-001) | none | No | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| The handoff and the implementer's plan say the fresh-clone start is "not triggered" while TESTING.md "Fresh-start build" lists `autobyteus-application-*/**` as a build input | Local Fix (plan error; I run the proof) | TESTING.md "Fresh-start build" "When" list; `.github/workflows/release-application-sdk.yml` `push.paths` | API/E2E (done here); noted for the implementer's next ticket, no ticket change |
| No durable test asserts the `Application process did not close within Nms.` + exit 1 branch of `waitForDevelopmentShutdown` | Local Fix (durable coverage gap of an existing use case, at the boundary of the move) | `git grep` in `tests`: one `doesNotMatch` only | API/E2E (decided after API-08a/c) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No` (the conditional add became follow-up FU-002; see "Durable Coverage To Add")
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the four new cases are the implementer's durable coverage of the primitive; my additions are executions, differential probes and mutations unless API-08 shows a wiring gap worth a durable case.
