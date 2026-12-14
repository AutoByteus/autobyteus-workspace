# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report (`api-e2e-execution-coverage-report.md`).

## Investigation Meta

- Requirements Doc: `requirements-doc.md`
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `solution-handoff.md`, `evidence/SD-01-standalone-experiment-cycle-check.log`
- Design Review Report: `design-review-report.md` (ARCH-REV-001, Pass 10.0/10, no findings)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (+ `evidence/IMP-*`)
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md` (CRR-001, Pass 10/10 in all 11 categories, no findings; review commit `655c6c05bd`, which arrived while I was setting up; it adds documents only)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record / Relevant Delivery Revision IDs: `N/A — not applicable` (first validation round)
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `N/A` until the first result is recorded
- Current Investigation Round: Round 1 of ticket `module-dependency-r9-devkit-standalone-target` (Task autobyteus-103 / Task 98 Round 9)
- Trigger: implementation handoff, direct route (Small / Low), from `/implementation_engineer`
- Prior Investigation Reviewed: `None` for this ticket. The implementer's `implementation-coverage-investigation.md` was read only after the Independent Group Pick below was written and saved. (Round 8's investigation, ticket `module-dependency-r8-devkit-close-timeout`, is the model; its lessons are in my semantic memory.)
- Latest Authoritative Investigation: this file
- Project testing guideline read: `TESTING.md` (rows "Application SDK and devkit", "In-repository applications"; "Fresh-start build"; "Using the test catalog"; Rules 2, 5, 6, 9, 13, 15) and `TEST-CATALOG.md` (group `app-sdks`, "Changes that reach other features"); `AGENTS.md`; `DESIGN.md`; no closer `TESTING*.md` in `autobyteus-application-devkit/`.
- Commit validated: `655c6c05bd81de64a19e734174951feda9fd465d` (the worktree HEAD: `010573ab59` plus the code-review documents; both add only documents and evidence to the implementer's product commit `094187f893`). The product tree equals `094187f893`: `git diff --name-only 094187f893 HEAD -- . ':!tickets'` run from the repository root is empty (API-01 repeats it in the fresh clone). Base `2bd95c6998750fdf118f10490f58db23273f50f1` (the merge of Round 8 into `origin/personal`; the base has not moved).

## Independent Group Pick

Written before I read `implementation-coverage-investigation.md`, as TESTING.md ("Using the test catalog") requires. Basis: the two diff paths, `TEST-CATALOG.md` ("Changes that reach other features" and each group's folders), and my own searches:

- **The changed paths:** both under `autobyteus-application-devkit/`: `src/standalone/standalone-application-target.ts` (the type import of development's `ApplicationDevelopmentProjectState` is removed; `state` is now typed with a non-exported type `StandaloneTargetProjectState` listing `manifest: Readonly<{ id: string }>` and `outputPackageRoot: string`; the code below the type is the same) and `tests/application-devkit.test.mjs` (two imports and five `standalone target:` cases). No manifest, tsconfig, script, workflow, template, lockfile, `src/index.ts` or other source path changed. The change is type-only: the emitted JavaScript can differ only if the compiler output changes, which I check by building both sides and hashing every `dist/**/*.js`.
- **Users by name** (`git grep -n -E "standalone-application-target|resolveStandaloneApplicationTarget|StandaloneApplicationTarget|StandaloneTargetProjectState"` outside `tickets/`): the three callers `src/commands/start.ts:34`, `src/commands/config.ts:100`, `src/development/standalone-development-session.ts:61` (they pass the full project state they resolved and are not edited), the module itself, and the new test cases. `src/index.ts` and `package.json` `exports` (`.` only) expose neither the resolver nor the type: the published surface is unchanged; the packed tarball holds the built resolver `.d.ts`, whose content changes, but it is not reachable through `exports`.
- **What the resolver decides, and who sees it:** `start` and `config` (no `--dev`) get the package root (`--package-root` or the state's `outputPackageRoot`), the data dir (`--data-dir` or `<project>/.autobyteus/standalone-data`) and the manifest id; `dev` and `config --dev` get `<project>/.autobyteus/dev/package` and `/dev/data` and refuse `--package-root`/`--data-dir` with `--dev cannot be combined with --package-root or --data-dir.`. The existing tests that reach these through the CLI: `tests/application-config-command.test.mjs` (`startDataDir` at :144, the refusal at :188, the dev package copy at :258; real engine, `test:engine-config`), `tests/autobyteus-cli-engine.test.mjs` and `tests/autobyteus-engine.test.mjs` (`start`/`dev` with the fake engine). The docs that describe the paths (`GLOSSARY.md:545`, `autobyteus-application-devkit/README.md:72`, `docs/custom-application-development.md:257`) describe user-visible behavior that does not change.
- **Catalog group:** `app-sdks` ("Changes to an application SDK, the devkit or a sample application"). `node scripts/test-catalog/files.mjs app-sdks` lists 38 files in eight layer keys: `package:autobyteus-application-devkit` (10), `package-script:autobyteus-application-devkit#test:engine-config` (4), `devkit-template` (1, run by `pnpm application-sdk:verify-packed --installed-pnpm-only`), the three sample applications (6 files in three layer keys), the other three SDK packages (17 files, no devkit import).
- **The release workflow:** `.github/workflows/release-application-sdk.yml` has `autobyteus-application-devkit/**` in its `push.paths`. **TESTING.md "Fresh-start build" lists `autobyteus-application-*/**` as a build input**, so the fresh-start proof applies to this ticket as it did to Round 8 (the implementer again judged it not triggered). I run the `verify` job's commands in its order on a fresh clone.
- **Catalog rules of "Changes that reach other features":** none applies: no server, GraphQL, status, storage, runtime, test-infrastructure or startup-order change; nothing removed or renamed that another group reads.
- **Module graph:** `pnpm check:module-cycles --ticket` (AC-002); the devkit's `tsc` build, which is also the check that the three callers still type-check against the narrower input (AC-001); web and server typechecks as the baseline TESTING.md asks for whatever the change touches (neither reads the devkit).

Picked groups, with what I run from each:

| Group / layer | Why picked | Files / checks I run |
| --- | --- | --- |
| `app-sdks` → `package:autobyteus-application-devkit` | The changed files; the new cases; every test that reaches the resolver through `start`/`dev`/`config` | the whole `test` script (10 files), at HEAD and at the base, run after the module-cycle check |
| `app-sdks` → `package-script:…#test:engine-config` | `config` and `config --dev` resolve their target through the resolver against the real engine; `application-config-command.test.mjs` asserts the default data dir, the dev package location and the refusal | the 4 files, with the server built (`test:engine-config:prepare`) |
| `app-sdks` → sample applications | They start with the devkit and the repository's server; `validate` uses an explicit `--package-root` (not the resolver); a real `start` and `dev` of an application use the resolver's two modes | their `typecheck`, `test`, `build`, `validate`; real `start` and `dev --no-open` of a starter application against the repository's server (the sample applications themselves cannot start without a runtime login: round 8, API-09d0), at HEAD and at the base |
| `app-sdks` → `devkit-template` | Only reached through the packed install (`verify-packed`) | `pnpm application-sdk:verify-packed --installed-pnpm-only`; needs the npm registry: tried once, `Not Tested` with the pack-content alternative if it cannot run |
| `app-sdks` → the other three SDK packages | Dependencies of the devkit, not users | built and tested as the release job does (fresh-start proof) |
| `others` (always) | Every ticket | all `others` rows by layer key; `pnpm check:test-catalog`; `pnpm check:module-cycles --ticket`; licensing; hygiene; `pnpm application-sdk:verify` |
| Fresh-start proof (TESTING.md "Fresh-start build"; the SDK workflow's `verify` job) | `autobyteus-application-*/**` is a build input | a fresh clone, frozen install alone, then the job's commands in the job's order; the pack/install/publish steps that need the registry are tried and recorded |

Not picked, one line each:

| Group | Reason |
| --- | --- |
| every server group and every web group | No server or web file changed; catalog rules 1–10 do not apply; neither package imports the devkit (no tsconfig, manifest or source of web or server references it; the web probes only borrow the devkit's installed `esbuild`) |
| `build-release` (desktop), `ts-*`, `message-gateway`, `desktop-shell`, `*-app`, … | Not on the path of the changed files |

Files to run are the "Files / checks" column; `pnpm test-catalog:files <group>…` supplies the exact list per layer key.

### Union After Reading The Implementer's Plan

Read after the pick above was saved: `implementation-coverage-investigation.md` (and §8), `implementation-handoff.md` Checks Run, `evidence/IMP-*` headers.

- **Same groups.** The implementer picked `app-sdks` (the devkit `test` script and `test:engine-config`) and `others`; so did I.
- **I add, beyond the implementer's plan:** (1) the fresh-start proof, because TESTING.md "Fresh-start build" (line 331) lists `autobyteus-application-*/**` as a build input, where the implementer judged DESIGN.md rule 12 "not triggered" (see Ambiguities); (2) the sample applications' `typecheck`/`test`/`build`/`validate` (the same catalog group, run with the devkit they use); (3) real-engine journeys through the CLI against the repository's built server at HEAD and at the base (the implementer's handoff lists them as left to me); (4) my own mutants of the resolver and of its three call sites (the implementer's IMP-08 mutates the resolver and the type; call-site wiring was not mutated), with the real-engine `dev` journey as the check for the one call-site gap I found; (5) the rest of the `others` group by layer key; (6) the packed-tarball load check as the replacement for the `verify-packed` step that needs the registry.
- **I rerun first hand, I reuse nothing.** The implementer's results (IMP-03b 121/121, IMP-06b 126/126, IMP-06c 33/33, IMP-07 cycles, IMP-05d emit comparison, IMP-08) were all read, and each is repeated by my own case on the fresh clone, so no case is of kind `Reused`; where my result differs in detail from the implementer's, the report says so.
- **Implementer's claims I check against evidence I produce myself:** emitted JavaScript unchanged (API-06d); cycle result equals SD-01 (API-04b); new cases pass against the base module (API-06c); the callers still compile and a drift breaks all three (API-08).

## Current Requirement And Design Basis

Task 98 Round 9 (autobyteus-103), a refactor with no behavior change: `resolveStandaloneApplicationTarget` (devkit `src/standalone/standalone-application-target.ts`) typed its `state` input with development's `ApplicationDevelopmentProjectState` while reading only `state.manifest.id` and `state.outputPackageRoot`; the type import made `standalone/` depend on `development/` while `development/standalone-development-session.ts` imports `standalone/` (the reciprocal folder pair `development <-> standalone`). The approved change (design SR-002, ARCH-REV-001 Pass 10.0/10, CRR-001 Pass 10/10): the resolver states the input it needs as its own non-exported type, `StandaloneTargetProjectState = Readonly<{ manifest: Readonly<{ id: string }>; outputPackageRoot: string }>`; the three callers are not edited and pass the full project state structurally. Small / Low, direct API/E2E route plus an independent code review under the user's standing rule DEC-004; persisted data: Not Affected; no publish, version or tag.

What must be proven (requirements doc): REQ-001 / AC-001 standalone imports nothing from development (type imports included), the `src` diff touches only the resolver, the three callers are unchanged and still compile; REQ-002 / AC-002 the module-cycle check shows the pair gone at depths 1–3 and nothing added; REQ-003 / AC-003 the resolver's behavior is the same, pinned by direct tests that also pass against the base module and the devkit `test` script (plus `test:engine-config`); AC-004 the devkit build passes, no manifest/version/tag change, no document names the module, `GLOSSARY.md:545` and `README.md:72` stay true. UC-001 (structure), UC-002 (`start`/`config` standalone data dir), UC-003 (`dev`/`config --dev` paths and refusal).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001, UC-002, UC-003 (all `Refactored` or `Changed (structure)`; see the next table).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger and the `UC-*` it belongs to:
  - **UC-002 · a person runs `autobyteus-app start` in an application project** (no overrides) against an engine: the app serves, its mutable state lands in `<project>/.autobyteus/standalone-data`, nothing is written under `.autobyteus/dev`. Trigger: the CLI command, real engine (the repository's built server, TESTING.md Rule 13 deviation).
  - **UC-002 · the same with a built package that is missing**: refused before any engine starts, naming the default package root `dist/importable-package`.
  - **UC-002 · `start --package-root ../alt-package --data-dir rel-data`** run from the project (relative paths resolved against the working directory), with the default package removed so only the override can make it start.
  - **UC-003 · a person runs `autobyteus-app dev`**: the package is built into `<project>/.autobyteus/dev/package`, the data goes to `<project>/.autobyteus/dev/data`, `dist/importable-package` and `standalone-data` are not touched; then a source edit restarts the host (the session resolves its target again on every rebuild); Ctrl-C ends it with exit 0.
  - **UC-003 · `autobyteus-app config list --dev` with `--package-root`, `--data-dir`, or both**: refused with the exact message, nothing created.
  - **UC-002/003 · `autobyteus-app config` (with and without `--dev`)** against the real built engine: `test:engine-config` (data dir resolution, the dev data dir, the refusal).
  - **UC-001 · a maintainer runs the module-cycle check on a branch** (`pnpm check:module-cycles --ticket`, strict at delivery) and the devkit build.
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None`.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): none recorded; I do not test calling the resolver with a state object of the full `ApplicationDevelopmentProjectState` shape beyond what the real commands do (the callers pass it).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed (structure) | requirements doc UC-001, AC-001/002; design E1–E5; SD-01 | Prove: no `development/` mention in `src/standalone`, the pair gone at D1–D3 and none added (cycle check, compared with SD-01), the three callers still compile (build), a drift of the input type breaks them (type-drift mutants) |
| UC-002 | Refactored | requirements doc UC-002, REQ-003, AC-003 | Prove unchanged: direct resolver cases (`standalone target:` 1–2, 5) incl. against the base module; emitted JS identical to the base's; `start` journeys at HEAD and base identical; `test:engine-config` |
| UC-003 | Refactored | requirements doc UC-003, REQ-003, AC-003 | Prove unchanged: direct resolver cases 3–5 incl. the refusal; `dev` journey at HEAD and base identical (paths, id, rebuild); `config --dev` refusal journey; the dev session's call site (gap found, see below) |
| The resolver's input type (a module boundary, no UC) | Changed | design Change Scope; REQ-001 | Prove: exactly the fields the resolver reads, not exported, nothing else in the file changed (function body identical by `cmp`), `.d.ts` shows the whole difference |
| Published package surface (`exports` `.` only) | Passing through | AC-004 | Prove: `src/index.ts`, `package.json`, version and exports unchanged; the packed tarball has the same 223 files and identical emitted `.js` |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes (type level only) | the resolver's input type in the devkit CLI layer | five new direct cases; build; cycle check | none by the type change itself (emitted JS identical); the call-site wiring is partly unpinned (the dev session's `mode`) | mutants of the call sites; real `dev` journey |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | No | — | — | — | — |
| Browser integration / user journey | No | — (`dev --no-open` is used; the browser session is not part of the target) | — | — | — |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | Yes (consumers) | `start` and `dev` spawn the engine with the resolved package root, data dir and id; `dev` repacks and restarts per source change | `autobyteus-cli-engine.test.mjs` (fake engine), `test:engine-config` (real built engine, `config`) | the real engine's `start`/`dev` with the default and override paths (not in any script) | real-engine journeys at HEAD and base (the starter application, the repository's built server) |
| Persisted-data transition | No (`Not Affected`) | the data dir locations are unchanged | journeys show the same dirs at HEAD and base | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes (outside process) | the AutoByteus engine (the repository's built server stands in for an extracted release) | `test:engine-config`; fake engine in the CLI tests | a released AutoByteus is not available here (Rule 13) | the repository server as engine, recorded as a deviation |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r9-devkit-standalone-target` (branch `codex/module-dependency-r9-devkit-standalone-target`); validation ran in a fresh no-hardlink clone of `655c6c05bd` at `/tmp/api103r9/gate/clone` (deleted after the run), not in the worktree.
- Project type and runtime stack: pnpm workspace monorepo (Node v22.23.5, pnpm 10.28.2, TypeScript, vitest 4.1.12 (server) / 3.2.7 (web), `node --test` for the devkit and the release tooling), Linux aarch64.
- Project testing guideline path(s): `TESTING.md` (rows "Application SDK and devkit", "In-repository applications", "Fresh-start build", "Using the test catalog", Rules 2, 5, 6, 9, 13, 15), `TEST-CATALOG.md` (group `app-sdks`, "Changes that reach other features"), `DESIGN.md`, `RELEASE.md` (not needed: no release); `AGENTS.md`; no closer `TESTING*.md`.
- Conflicting, missing, or unclear project instructions: (1) TESTING.md "Fresh-start build" lists `autobyteus-application-*/**` as a build input but the implementer read DESIGN.md rule 12 ("not triggered: no script, tsconfig, codegen or cross-package import change"); I ran the proof (no cost, same outcome). (2) Rule 13 asks for an extracted released AutoByteus; none exists on the machine, so the in-repository server is the engine, as the sample applications' own `--autobyteus ../../autobyteus-server-ts` does (the same deviation as round 8). (3) The known quirk `.tmp-tests/` (autobyteus-49): devkit tests leave an untracked folder that makes `check:module-cycles --ticket` refuse (exit 2); my order (cycles first, folder removed after every devkit run) avoided it.
- Changed build-input paths (`git diff --name-only 2bd95c6998...HEAD`, outside `tickets/`): `autobyteus-application-devkit/src/standalone/standalone-application-target.ts` and `autobyteus-application-devkit/tests/application-devkit.test.mjs`, both under `autobyteus-application-*/**`: the fresh-start proof applies (cases API-01, 02a, 05a–05h2).
- Required environment variables or secrets available: `N/A` — no provider key, no network; `AUTOBYTEUS_TEST_VAULT` deliberately unset; no secret recorded.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Application SDK and devkit" / "In-repository applications" | which commands prove the devkit and the sample applications | devkit `pnpm -C autobyteus-application-devkit test` (Rule 15: with `tests/helpers/raised-minimum.mjs`), `test:engine-config`; sample applications `typecheck`/`test`/`build`/`validate` |
| `TESTING.md` "Fresh-start build" | release-runner order | a fresh clone, frozen install, then the job's commands in the job's order |
| `.github/workflows/release-application-sdk.yml` job `verify` | the order and the commands | build contracts, frontend-sdk, backend-sdk, devkit; `pnpm -C <pkg> test` for the four; `node --test scripts/application-sdk/application-sdk-release.test.mjs`; `pnpm application-sdk:verify`; `pnpm application-sdk:verify-packed` (registry); `npm publish --dry-run`; python unittest of the workflow |
| `TEST-CATALOG.md` + `node scripts/test-catalog/files.mjs <group>` | the files per group and layer key | `app-sdks` 38 files in 8 layer keys, `others` 56 files in 8 layer keys |
| `autobyteus-application-devkit/package.json` scripts | the devkit's own gates | `build` = `tsc -p tsconfig.build.json`; `test` = filtered workspace build then `node --test` on 10 files; `test:engine-config` = server build + devkit build + 4 files |
| `scripts/check_module_cycles` (via `pnpm check:module-cycles --ticket`) | AC-002 | needs `refs/remotes/origin/personal` set to the base in the clone, refuses with uncommitted changes in files it reads |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| fresh clone, unprivileged user, loopback-only network namespace, disposable HOME (3.5 GB offline caches incl. Prisma engines copied from root's caches) | `/tmp/api103r9/gate/clone` | `bin/prepare`, `bin/clone`, `bin/run` (R8 scripts, adapted) | `setpriv --reuid=65534 … env -i … unshare --user --map-current-user --net`; the user's AutoByteus (port 8001, `/home/autobyteus/server-packages`) is unreachable | `Private net: lo` only | `rm -rf /tmp/api103r9` after copying the scripts into `evidence/API-scripts` |
| the repository's built server as the engine | `autobyteus-server-ts` in the clone | `pnpm -C autobyteus-application-devkit test:engine-config` (builds it) | started by the CLI as an outside process on loopback ports 47401–47461 | `Standalone application ready: http://127.0.0.1:<port>` + HTTP 200 | SIGINT to the CLI's process group; a `/proc/<pid>/cwd` scan under the project and work folders (0 left) |
| starter application | `$TMPDIR/starter-real/sample-app` | `materializeApplicationTemplate` from the built devkit + symlinks of the four SDK packages + `packApplicationProject` | one pristine copy; each journey works in its own copy | `dist/importable-package` present | removed with the sandbox |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| an application project | the devkit's own starter (`create`) | no real data, no credentials | deleted with the sandbox |
| engine data dir | created by the engine in the project's `.autobyteus/…` or `rel-data` | empty at the start of each journey; the user's data dirs are never named | deleted with the sandbox |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (design-spec "Persisted Data / State Transition Decision": no stored or exchanged data; the data dir locations the resolver returns are unchanged).
- Design-spec and implementation-handoff references: `design-spec.md` "Persisted Data / State Transition Decision"; `implementation-handoff.md` "Persisted Data Transition Check" (`Not Affected`, followed without a migration).
- Representative existing-data setup and required behavior: not applicable; the journeys at HEAD and at the base show the same data dir locations for the same commands.
- Evidence planned: none beyond the journeys' comparison (API-09f).
- Upstream ambiguity or reroute required: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-application-devkit/tests/application-devkit.test.mjs` → five `standalone target:` cases (new, `6d6ad36c94`) | the resolver with a plain-object state: start defaults and id; start overrides on their own and made absolute against the working directory; dev paths and id; dev refuses a package root / a data dir / both with the exact message; both results frozen | REQ-003, AC-003 a–e, UC-002, UC-003 | `Still Valid` (new; assertions match the approved behavior) | API-05c (ok 39–43), API-06c (against the base module 5/5), API-07 (14 of 14 mutants killed, 2 informational survivors that are equivalent at the boundary) | keep as is; no change by me |
| same file, the other 121 cases | starter, pack, validate, config load, watcher, etc. | passing through | `Still Valid` | API-05c 126/126; API-03: 0 deleted lines in the test file | none |
| `tests/application-config-command.test.mjs` (4 cases, `test:engine-config`) | real built engine: `config` on the start data dir (default, `--package-root`, `--data-dir`), `config --dev` on the dev session data dir, the `--dev` refusal | UC-002, UC-003 | `Still Valid` | API-09b 33/33 (ok 1–4); API-08b W3 killed by 3 of 4 cases | none |
| `tests/application-config-export|terminal|lock-wait.test.mjs` | export shape, hidden prompt, lock wait | passing through | `Still Valid` / `Out Of Scope` | API-09b | none |
| `tests/autobyteus-cli-engine.test.mjs` | `start` and `dev --no-open` through the CLI with a fake engine: Ctrl-C, terminal close, engine crash, rebuild restart | UC-002, UC-003 (consumers) | `Still Valid`; does **not** assert where `dev` puts its package or data | API-08b: W1 (start mode) killed by 6 cases; W2 (dev session mode) survives 126/126 | none; the gap is recorded as FU-001 |
| `tests/autobyteus-engine.test.mjs`, `autobyteus-installation.test.mjs`, `application-typecheck`, `application-release`, `application-config-engine`, `application-config-format`, `hidden-line-editor`, `minimum-autobyteus-version` | engine host, installation lookup, type check, release, config engine/format, prompt editor, minimum version | passing through | `Still Valid` | API-05c | none |
| `applications/{brief-studio,socratic-math-teacher,computer-desk}` scripts | typecheck, test, build, validate of the three sample applications with this devkit | `app-sdks` group | `Still Valid` | API-09c (12 commands) | none |
| `scripts/application-sdk/application-sdk-release.test.mjs`, `scripts/tests/test_application_sdk_release_workflow.py` | release tooling and the publish workflow | the SDK `verify` job | `Still Valid` | API-05d, API-05e | none |
| `autobyteus-application-devkit/tests/…` for `verify-packed` (`devkit-template` layer) | the packed starter installed from a registry | `app-sdks` / `devkit-template` | `Unclear` (cannot run here) | API-05g stops at the registry | `Not Tested`; replaced by API-05f/05h2 |

## Planned Cases

Narrowest first. Cases added after the first plan are marked "added during execution" with the reason.

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | all | candidate commit | Existing Test | fresh clone of `655c6c05bd`; state probe | the product tree is `094187f893`, scope = 2 paths |
| API-02a | fresh start | release runner start | Existing Test | `pnpm install --frozen-lockfile` alone | TESTING.md "Fresh-start build" |
| API-03 | AC-001, REQ-001, AC-004 | source / scope | Temporary Probe | `inventory.sh`: no `development` mention in `src/standalone`, the resolver diff, function-body `cmp`, callers untouched, scope = 2 paths, docs | my own oracle (not the implementer's script) |
| API-04, 04b | AC-002, REQ-002 | module graph | Existing Test | `pnpm check:module-cycles --ticket` first (no `.tmp-tests`), catalog check, licensing, hygiene; compare with SD-01 | strict gate at delivery |
| API-05a–h2 | AC-001, AC-003, AC-004 | SDK `verify` job in its order | Existing Test | build four packages; test three SDK packages; devkit `test` (expect 126); release tooling test + `application-sdk:verify`; publish unittest (runner npm; `npm@^11.5.1` leg tried); pack listing; `verify-packed` attempt; packed tarball extracted and loaded | fresh-start proof; a changed build input |
| API-06a–e | REQ-003, AC-003 | base vs HEAD | Temporary Probe | devkit `test` at the base (expect 121); HEAD's five cases at the base module; TAP names and pack list diff; build both and hash every emitted `.js`/`.d.ts`/map; the resolver `.d.ts` diff | the "type-only, no behavior change" claim, directly |
| API-07 | REQ-003, AC-003 | the five cases | Temporary Probe | 16 mutants of the resolver, each built, run against the five cases, reverted | the new cases can fail |
| API-08 | AC-001, REQ-001 | the three callers | Temporary Probe | type drift: producer rename, narrow-type rename / id type / extra field; read the build errors per file | the callers' structural coupling |
| API-08b | UC-002, UC-003 | call sites | Temporary Probe | mutants of `start.ts`, the dev session, `config.ts` against the devkit `test` script / config-command test | the callers' wiring is outside the five cases |
| API-09b | UC-002, UC-003 | real built engine | Existing Test | `pnpm -C autobyteus-application-devkit test:engine-config` | AC-003 second part |
| API-09c | `app-sdks` | sample applications | Existing Test | `pnpm install --frozen-lockfile --offline`, then `typecheck`, `test`, `build`, `validate` of the three | catalog group |
| API-09d1, 09d–f | UC-002, UC-003 | real engine through the CLI | Journey | starter via `create`+`pack`; journeys: `start` default, `start` default without a build, `start` with relative overrides (default package removed), `dev` + a source edit + Ctrl-C, `config list --dev` with overrides; at HEAD, at the base, compare | the two modes through the real CLI and engine |
| API-09g | UC-003 | the dev session's call site | Temporary Probe | the same `dev` journey with mutant W2 applied (added during execution: W2 survived API-08b) | shows the real-engine probe covers what no test case does |
| API-10a, 10a2, 10b, 10c, 10d | `others` | other groups | Existing Test | server-unit (34 files), scripts-node (8), autobyteus-ts (2), server-integration (1), web-nuxt (6, after `nuxt prepare`), harnesses `conversation-order` and `native-input-history`; 10a2 = `web-generated-graphql-current` with the cached pnpm (added during execution: it fails offline because corepack downloads pnpm) | catalog `others` is always picked |
| API-10e | `others` | native-input-history | Temporary Probe | git queries for the cause of the known red (added during execution) | Rule 9: no failure closed without its cause |
| API-11a, 11b | AC-004 | web and server typechecks | Existing Test | `pnpm -C autobyteus-web typecheck`, `pnpm -C autobyteus-server-ts typecheck` | TESTING.md "Both typechecks, whatever the change touches" |
| API-14 | cleanup | clone state | Temporary Probe | tracked changes 0, untracked = build output, no process left | |
| API-15 | safety | secret gate | Existing Test | `scripts/check_secrets.sh 2bd95c6998..HEAD` + `gitleaks dir` on the ticket folder (host) | evidence contains no secret |

- Test progress log needed (more than one case, or a long case): `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

None. The implementer's five `standalone target:` cases cover the resolver directly and are sufficient (14 of 14 mutants killed). The one gap found (the dev session's `mode`, FU-001) is in unchanged code outside this ticket's scope guardrail; decision `Use Temporary Executable Probe Only` (the real-engine `dev` journey, API-09d/09g) and a follow-up row.

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| None | — | — |

## Durable Coverage To Update

None.

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| None | — | — | — |

## Durable Coverage To Remove

None. No test asserts obsolete behavior: nothing was removed or renamed, no test names the resolver's module path or the old type (API-03).

| Existing Path / Test | Obsolete Assertion And Why | Requirement / Acceptance Criteria / Design Evidence | Replacement Coverage Or No-Replacement Rationale |
| --- | --- | --- | --- |
| None | — | — | — |

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: devkit built in the fresh clone; `pnpm -C autobyteus-application-devkit test:engine-config` builds the server; the journeys start the CLI (`node autobyteus-application-devkit/dist/cli.js start|dev|config … --autobyteus autobyteus-server-ts --port <p>`) with the starter project as the working directory.
- Environment choices that materially affect the run: loopback-only namespace (cannot reach port 8001 or the user's AutoByteus); ports 47401–47461; `--no-open` for `dev` (no browser); the repository's built server as the engine; `HOME` and `TMPDIR` disposable.
- Health / readiness checks: `Standalone application ready: <url>` then an HTTP GET (200).
- Seed data / fixtures: the starter application; each journey in its own copy; no data besides what the engine creates.
- Test identities, authentication, permissions, or session state: none.
- Requirement-linked journeys or scenarios: Supported Scenarios above.
- Evidence to capture: one JSON line per journey (paths present, entries, HTTP status, exit code, refusal text), the raw logs, the HEAD/base comparison, the mutant run.
- Owned processes and temporary state to clean up: the CLI's process group (SIGINT), engine children (counted through `/proc/<pid>/cwd` under the project and work folders: 0 left), the sandbox folder.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| The devkit's `start`/`dev`/`validate` against an extracted released AutoByteus (TESTING.md Rule 13) | none on the machine; the user's installation must not be touched (Rule 2) | low: the resolver's output is plain paths and an id handed to an engine; the emitted JS is identical to the base and the journeys at HEAD and the base are identical | No | none; the repository's server stands in (recorded deviation, as in round 8) |
| `pnpm application-sdk:verify-packed` and the `npm@^11.5.1` leg of the publish unittest | need the npm registry (`ENOTCACHED` in the loopback-only namespace) | low: the packed tarball has the same 223 files; the packed resolver `.js` equals the built one and loads (API-05h2) | No | the SDK release workflow's own `verify` job runs them on a push that touches `autobyteus-application-devkit/**` |
| `web-probe` `native-video-node.mjs` | needs ffmpeg and a phone; not on this path | none | No | none |
| Other operating systems (Windows/macOS) for the devkit's path handling | not available | low: the change is type-only; the cases build their expectations with `node:path` | No | none |
| Server, core and web full suites, desktop shell | nothing in them changed or imports the devkit | none | No | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| TESTING.md "Fresh-start build" lists `autobyteus-application-*/**` as a build input; the implementer's handoff says fresh-clone start is "not triggered (rule 12)" | `Unclear` (no effect on the result: I ran the proof) | TESTING.md line 331 vs `implementation-handoff.md` "Environment Or Dependency Notes" | none (note for the Solution Designer / TESTING.md owner if the two should agree) |
| No test pins which package and data dir the standalone dev session passes to the engine (the call `resolveStandaloneApplicationTarget({ projectRoot, state, mode: 'dev' })` can become `mode: 'start'` with 126/126 devkit tests still green) | `Local Fix` candidate, outside this ticket's scope (unchanged code): a follow-up (FU-001) rather than a reroute | API-08b W2; API-09g shows the real `dev` journey does notice | none now; `follow-ups.md` FU-001 |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: The plan stays as written; the four cases marked "added during execution" were added because the run showed a need (W2 survived; the offline graphql codegen test needs the cached pnpm; the native-input-history red needs its cause recorded; the resolver's `.d.ts` base text was not kept by the first emit run).
