# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report.

## Investigation Meta

- Requirements Doc: `tickets/in-progress/server-typecheck-frontend-sdk/requirements-doc.md` (Approved, SR-001)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md`
- Supplemental Task Artifacts: `solution-handoff.md`, `follow-ups.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-001, Pass 10/10)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-001, commit `f38743e5da`)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-001, Pass 9.5/10, CR-001 Low, runs in parallel on the direct route because of the standing DEC-004 rule)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A — not applicable`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation handoff IR-001 from `/implementation_engineer` (direct route, Small / Low)
- Prior Investigation Reviewed: `None` for this ticket (the implementer's `implementation-coverage-investigation.md` was read only after the Independent Group Pick below was written)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

The server type gate (`pnpm -C autobyteus-server-ts typecheck`, `scripts/typecheck.mjs`) fails on a fresh checkout. The server tests project (`tsconfig.tests.json`) reaches the Brief Studio client (`applications/brief-studio/frontend-src/generated/graphql-client.ts`) through the server integration test `brief-studio-imported-package.integration.test.ts`, and the client imports `@autobyteus/application-frontend-sdk`, whose `exports` point at `dist/`. The server does not build that package (`prepare:source` builds core, SDK contracts and the backend SDK), so the name does not resolve and the gate reports one production TS2307. The base fails the same way (FU-001 of autobyteus-98 Rounds 2 to 4).

Approved behavior (requirements-doc.md, design-spec.md):

- REQ-001 / UC-001: after a frozen install alone, `pnpm -C autobyteus-server-ts typecheck` passes: production errors 0, test-file errors equal to the baseline (848 in 275 files), `PASS`.
- REQ-002 / UC-002: the same result when the SDK `dist` exists (fresh or stale): the tests project reads the SDK from source (DEC-002, option B), so `dist` does not matter.
- REQ-003 / UC-003: a misuse of `ApplicationClient` in the Brief Studio client is still caught as a production error (the file stays a production file, nothing is excluded or suppressed).
- REQ-004: the change is small: only `autobyteus-server-ts/tsconfig.tests.json` (a `compilerOptions.paths` map with the three public entries, DEC-003) and one sentence in `TESTING.md` (row "Server typecheck"); nothing else (no build config, vitest, package scripts, `typecheck.mjs`, baseline, SDK, web, Docker, `.github`).
- Acceptance criteria: AC-001 (fresh clone, frozen install only, gate PASS, counts equal baseline, SDK `dist` absent before and after), AC-002 (after `pnpm --filter @autobyteus/application-frontend-sdk build`, same PASS and counts), AC-003 (temporary misuse reported as a production error at that file, gate fails, probe reverted and never committed), AC-004 (product diff is exactly the two files; `git grep tsconfig.tests` still shows only `typecheck.mjs`).
- Decisions in force: DEC-001 (own ticket), DEC-002 (read from source, not build), DEC-003 (map all three public entries), DEC-004 (arch review and code review "no matter how small"; code review ran in parallel on the direct route), DEC-005 (finalize without asking after reviews and validation pass; no release; delivery's work, not mine).
- Persisted data and legacy: the implementation handoff declares no persisted data and no compatibility shim; the change adds a type-gate mapping only. I read the two sections and found no mismatch with the diff.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001, UC-002, UC-003.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger and the `UC-*` it belongs to:
  - A developer or the next reviewer clones the commit and runs the gate with no other setup (real trigger: `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts typecheck` in a fresh clone), UC-001.
  - A developer who built the SDK earlier (`pnpm --filter @autobyteus/application-frontend-sdk build`) runs the gate; the gate must not depend on that `dist` (UC-002). Added: the same developer then changes an SDK type in `src` and does not rebuild; the gate must follow the source, not the stale `dist` (UC-002, stale case named in the requirements).
  - A test reaches the other two public entries, `/computer-screen` and `/agent-chat` (DEC-003 maps all three): each must resolve to source, never to `dist` (UC-002 / REQ-002). No server test reaches them today, so this is a probe only.
  - A developer misuses `ApplicationClient` in the Brief Studio client; the gate must report it as a production error and fail (UC-003).
  - The negative control the scenario needs to be meaningful: the same clean clone with the base `tsconfig.tests.json` fails with the TS2307 (proves that the change, not something else in the clone, makes the gate pass).
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None`
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): none recorded by the designer. I do not test building the SDK inside the server's `prepare:source` (the rejected option A).

## Independent Group Pick

Written before I read `implementation-coverage-investigation.md`, as TESTING.md ("Using the test catalog") requires. Basis: the diff paths (`autobyteus-server-ts/tsconfig.tests.json`, `TESTING.md`), `TEST-CATALOG.md` ("Changes that reach other features" and each group's Code/Folders), and my own searches:

- `git grep 'tsconfig\.tests'` outside tickets: the only reader is `autobyteus-server-ts/scripts/typecheck.mjs:23` (project `server tests`). The shared runner `scripts/typecheck-gate/` reads whatever config the script names; its own tests use a fake compiler (`autobyteus-web/scripts/__tests__/build-release/typecheckGate.spec.ts`).
- `autobyteus-server-ts/vitest.config.ts` uses `tsconfigPaths({ projects: ["./tsconfig.json"] })`; `tsconfig.json` has `paths` for `autobyteus-ts` only and is unchanged. No test runtime reads `tsconfig.tests.json`.
- No release workflow (`.github/**`) or build script runs the server typecheck (searched `server-ts typecheck`, `typecheck` in `.github`, `autobyteus-web/package.json`, `autobyteus-web/scripts`, `scripts`, `autobyteus-server-ts/docker`: no hit). `**/tsconfig*.json` is a TESTING.md build-input path, so the fresh-start proof is still required: the fresh clone with the frozen install alone, then the gate itself (AC-001).
- Tests that assert on what the change could touch: `autobyteus-server-ts/tests/architecture/build-release/server-package-contents.test.ts:55` (no `tsconfig*.json` in the packed server), `scripts/tests/test_docker_build_context_sources.py:90` (Dockerfile COPYs the build configs), `tests/architecture/others/application-framework-boundaries.test.ts` (loads server `tsconfig.json`, mentions the SDK), `application-agent-addressing-boundaries.test.ts:18` (lists `autobyteus-application-frontend-sdk/src`). No test reads `TESTING.md` content.
- The integration tests that actually import the SDK source at runtime: `tests/integration/application-backend/` (`application-agent-communication-ws`, `application-backend-custom-websocket`, `application-backend-mount-route-transport`, `brief-studio-imported-package.integration.test.ts`, which imports the Brief Studio client at line 131 and the SDK `src/index.ts` at line 137). They are the production users of what the gate now compiles from source.

Picked groups, with what I run from each:

| Group | Why picked | Files / checks I run |
| --- | --- | --- |
| `others` (always) | Every ticket; includes the boundary guards that read the SDK path or the server `tsconfig.json`, and the catalog and module-cycle checks | all `others` folders that exist, by layer key from `pnpm test-catalog:files others` (server architecture/others, integration/others, e2e-helpers, secret-management/others, setup, test-setup; core `others`; web `scripts/__tests__/others`; `scripts/module-cycles/`, `scripts/test-catalog/`, `test-support/`), plus `pnpm check:test-catalog` and `pnpm check:module-cycles --ticket` |
| `build-release` (subset) | A build-input config (`tsconfig*.json`) changed, and the group proves "release checks, module cycles, development scripts" | `autobyteus-server-ts/tests/architecture/build-release/` (includes `server-package-contents.test.ts`), `autobyteus-web/scripts/__tests__/build-release/` (includes `typecheckGate.spec.ts`), `scripts/tests/` (includes `test_docker_build_context_sources.py`). Not the desktop-package, linux-install (Go), electron-* and isolated-app folders: they never read the server tests config |
| `app-runtime` (one file) | The runtime path that imports the Brief Studio client and the SDK source; the claim "runtime behavior unchanged" (only `tsconfig.json` reaches vitest) deserves one direct run | `autobyteus-server-ts/tests/integration/application-backend/brief-studio-imported-package.integration.test.ts` with its documented prerequisites; not the rest of the group (no runtime source changed) |

Not picked, one line each:

| Group | Reason |
| --- | --- |
| `app-sdks` | The SDK packages, devkit, contracts and the sample applications are unchanged (REQ-004, AC-004). The gate compiling the SDK source is proven by AC-001/AC-002 (0 production errors); running the SDK's own tests would test nothing new |
| `app-catalog`, `app-config`, `app-pages` | No application package, config or page code changed |
| `server-lifecycle`, `migrations`, `projects`, `remote-collaboration` | Startup order, migrations and server composition are untouched (catalog rule 9 not met) |
| all `*-runtime`, `runtime-management`, `runtime-switch`, `agent-runs`, `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage` | No runtime, tool, status or streaming code or behavior changed; only a type-gate config and one docs line |
| `agent-tools`, `mcp-and-tool-lists`, `skills`, `memory`, `memory-sync`, `work-journal`, `agent-definitions`, `agent-packages`, `teams`, `orgs`, `collaboration`, `run-history`, `restart-resume` | No server source or shape of data changed (catalog rules 1 to 8 not met) |
| `context-files`, `user-files`, `file-explorer`, `workspaces`, `terminal`, `computers` | No file, workspace, terminal or computer code changed |
| `node-access`, `remote-access`, `llm-providers`, `extensions`, `settings`, `updates`, `message-gateway` | No access, provider, extension, settings or updater code changed; no secret handling changed |
| `phone`, `ios-app`, `android-app`, `desktop-shell`, `web-shell` | The web app, native wrappers and shell are untouched; the web typecheck is reused below only because `**/tsconfig*.json` is a build input |
| `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`, `stream-contracts` | Core and contract packages are untouched |

Search hits behind the pick are listed above (readers of `tsconfig.tests`, the vitest config, the SDK imports in tests, the architecture guards). Files to run are the "Files / checks" column; `pnpm test-catalog:files <group>` supplies the exact list per layer key.

### Union After Reading The Implementer's Plan

Recorded after the section above was written and saved. The implementer's `implementation-coverage-investigation.md` (65 lines) picks no catalog group by name; it names `build-release` (`server-package-contents.test.ts` run as IMP-11, `typecheckGate.spec.ts` kept and not run), `others` (architecture tests "left to API/E2E"), and `app-sdks`/`app-runtime` (the four SDK-importing integration tests "kept, not run": runtime resolution is vitest's). It plans IMP-01..13 (base failure, AC-001 to AC-004, three-entry resolution, web typecheck, licensing, hygiene, module-cycles, package contents, scope oracle, secrets) and notes two gaps: `/computer-screen` needs the SDK's ambient `novnc.d.ts` (no server test reaches it today), and a new public SDK entry needs a new mapping line (fails visibly on a tree without `dist`).

| Source | Groups / checks |
| --- | --- |
| Mine | `others` (all), `build-release` subset (3 folders), `app-runtime` (one file) |
| Implementer's | `build-release` (one file run, one kept), `others` (left to me), `app-runtime`/`app-sdks` integration tests (kept, not run) |
| Union I work from | `others` (all, plus `check:test-catalog`, module-cycles `--ticket`), `build-release` (the three folders incl. `typecheckGate.spec.ts`, `server-package-contents.test.ts`, `test_docker_build_context_sources.py`), `app-runtime` (the one file `brief-studio-imported-package.integration.test.ts`) |

Differences and decisions:

- The implementer does not run `typecheckGate.spec.ts` or the `others` architecture tests and leaves the `others` group to me: I run both (API-10, API-11).
- The implementer keeps the SDK-importing integration tests unrun because vitest does not read `tsconfig.tests.json`. I agree that the runtime does not change by construction, and still run the one file that imports both the client and the SDK source (API-12), because it is the only direct runtime evidence that the client the gate now compiles from source still works with the SDK source; the other three sibling files are not run (same mechanism, no new evidence).
- I add the negative control in my own clone (API-04), the stale-`dist` probe (API-06), and a probe that reaches the `/computer-screen` and `/agent-chat` entries (API-07), to see the `novnc.d.ts` cost they recorded with my own eyes. IMP-06 already measured it; I Reuse nothing for it, because the probe is cheap in a clone I already have.
- API-09 (web typecheck) is a `Reused` case (IMP-07), after the `git diff --name-only` check below.
- Reuse check of the implementer's evidence: see the execution report (headers, sha, `# exit` lines). I do not Reuse IMP-02/03/04/05 for acceptance: AC-001..AC-003 are run again by me in my own fresh clone on the final commit, as the implementer asked.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 gate passes on a fresh clone | Changed | requirements-doc UC-001, AC-001; design-spec | Prove the new behavior in my own fresh clone (API-02) and the negative control (API-04) |
| UC-002 gate independent of SDK `dist` (absent, fresh, stale) | Changed | requirements-doc UC-002, AC-002; DEC-002/003 | Prove with `dist` built (API-05), stale `dist` (API-06) and resolution to source for all three entries (API-07) |
| UC-003 misuse in the Brief Studio client still a production error | Passing through | requirements-doc UC-003, AC-003 | Prove the behavior is unchanged: misuse caught as production error, gate fails (API-03) |
| Scope boundary (product diff = two files; one reader of the config) | Changed | REQ-004, AC-004 | Prove with the scope oracle (API-08) |
| Server runtime / vitest (reads `tsconfig.json` only) | Passing through | design-spec "vitest unchanged" | One integration test that imports the client and SDK source at runtime (API-12) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | none | n/a | none | none |
| API / transport / contract | No | none | n/a | none | none |
| Frontend component / state | No | none (the client is compiled, not run) | n/a | none | none |
| Browser integration / user journey | No | none | n/a | none | none |
| Authentication / session / permissions | No | none | n/a | none | none |
| Desktop renderer / web-equivalent UI | No | none | n/a | none | none |
| Desktop shell / Electron-specific integration | No | none | n/a | none | none |
| Process / lifecycle | No | none | n/a | none | none |
| Persisted-data transition | No | none | n/a | none | none |
| Worker / queue / distributed coordination | No | none | n/a | none | none |
| External integration | No | none | n/a | none | none |
| Build / type-gate configuration (the changed boundary) | Yes | `tsconfig.tests.json` `compilerOptions.paths`; `TESTING.md` sentence | the server gate itself, run in a fresh clone | the claim "fresh start" only holds with no `node_modules`, no SDK `dist`, no earlier build output in the clone | fresh clone of the commit with the frozen install alone (TESTING.md "Fresh-start build"); the gate is the realistic surface here |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk` (branch `codex/server-typecheck-frontend-sdk`); validation clone: a fresh `git clone --no-local` of `f38743e5da` under `/tmp/api98fu1`.
- Project type and runtime stack: pnpm monorepo, TypeScript, Node v22.23.5, pnpm 10.28.2, vitest, Prisma 5.22 (Linux aarch64).
- Project testing guideline path(s): `/home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk/TESTING.md` (root; no closer `TESTING*.md` in `autobyteus-server-ts` or `autobyteus-application-frontend-sdk`), `TEST-CATALOG.md`, `autobyteus-server-ts/AGENTS.md` (use `vitest run … --no-watch`), `DESIGN.md`, `RELEASE.md`.
- Conflicting, missing, or unclear project instructions: none. One wording note: the TESTING.md sentence says "the gate needs no frontend SDK build"; the integration prerequisites (`scripts/integration-test-prerequisites.mjs`) do build the SDK for the integration runtime, which is a different surface from the type gate (this is the code reviewer's CR-001, about the config comment, not about the TESTING.md sentence).
- Changed build-input paths (`git diff --name-only b8485fcf1b..HEAD -- ':!tickets'`): `autobyteus-server-ts/tsconfig.tests.json` (matches `**/tsconfig*.json`). `TESTING.md` is not a build input. Fresh-start build case: API-01/API-02 (fresh clone, frozen install alone, then the gate). No release workflow runs the server typecheck, so there is no further job command for this path.
- Required environment variables or secrets available: `N/A` (no real provider, no secrets; `AUTOBYTEUS_TEST_VAULT` deliberately unset; the sandbox uses an empty HOME and no network).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` (Test layers, Using the test catalog, Cheap gates, Fresh-start build, Environments) | Project testing rules | clean `env -i` environment, temporary HOME, one heavy run at a time with `uptime` first, fresh clone + frozen install for build-input changes, cheap gates (typechecks, licensing, hygiene, catalog, module-cycles `--ticket`, secrets) |
| `autobyteus-server-ts/package.json`, `scripts/typecheck.mjs`, `scripts/typecheck-gate/` | The gate under test | `pretypecheck` runs `prepare:source`; the runner prints production/test error counts and `PASS`/`FAIL`; baseline `typecheck-baseline.json` (848 errors in 275 files) |
| `autobyteus-server-ts/scripts/integration-test-prerequisites.mjs` | Integration runtime setup | builds the SDK `dist` for integration tests (a different surface from the gate) |
| `TEST-CATALOG.md` | Group picks | see Independent Group Pick |
| `.github/workflows/*` | Release jobs | none runs the server typecheck |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Isolated sandbox (loopback-only network namespace, unprivileged uid 65534, `env -i`, disposable HOME) | `/tmp/api98fu1` | `bin/fresh` wrapper (setpriv + unshare) | clone ~11 GB, ~2 min; offline install from the local pnpm store | `bin/prepare` checks Prisma engine hashes; clone assertions (no `node_modules`, no SDK `dist`) | `rm -rf /tmp/api98fu1` at the end |
| Server gate | clone root | `pnpm install --frozen-lockfile`; `pnpm -C autobyteus-server-ts typecheck` | heap 4096 MB for tests project; one heavy run at a time | the runner prints `PASS`/`FAIL` | none |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Temporary misuse of `ApplicationClient` for AC-003 | one-line edit in the clone's `graphql-client.ts`, reverted by `git checkout` | clone only; never in the worktree; never committed | revert verified by `git status --porcelain` empty |
| Temporary probe test file importing the three SDK entries (API-07) | a file under the clone's `autobyteus-server-ts/tests/` | clone only | removed with the clone; probe text kept in evidence |
| Base `tsconfig.tests.json` for the negative control (API-04) | `git show b8485fcf1b:autobyteus-server-ts/tsconfig.tests.json` | clone only | restored by `git checkout`, verified clean |

## Persisted Data Transition Coverage Basis (When Applicable)

Omitted: `Not Affected` (no data, no storage, no migration; the design spec and implementation handoff agree).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/scripts/typecheck.mjs` + `scripts/typecheck-gate/*` (the gate; its baseline `typecheck-baseline.json`) | the gate's own check: production 0, tests ≤ baseline | REQ-001, AC-001/002 | Still Valid (it is the durable check that proves the change) | read | run (API-02/05) |
| `autobyteus-web/scripts/__tests__/build-release/typecheckGate.spec.ts` | the shared runner's rules with a fake compiler | REQ-004 (runner unchanged) | Still Valid | read | run (API-11) |
| `autobyteus-server-ts/tests/architecture/build-release/server-package-contents.test.ts` | no `tsconfig*.json` in the packed server | REQ-004 | Still Valid | read | run (API-11) |
| `scripts/tests/test_docker_build_context_sources.py` | Dockerfile COPY of build configs | REQ-004 | Still Valid | read | run (API-11) |
| `autobyteus-server-ts/tests/architecture/others/application-framework-boundaries.test.ts`, `application-agent-addressing-boundaries.test.ts` | boundary guards that read server `tsconfig.json` and the SDK path | boundary stays | Still Valid | read | run (API-10) |
| `autobyteus-server-ts/tests/integration/application-backend/brief-studio-imported-package.integration.test.ts` | imports the Brief Studio client and SDK source at runtime | runtime unchanged | Still Valid | read | run one file (API-12) |
| Other `others` files | architecture and helper checks | none | Out Of Scope for behavior, run because the group is always run | catalog | run (API-10) |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-001 / AC-001 precondition | fresh clone | Existing Test | `bin/clone` of `f38743e5da`, assert no `node_modules`, `dist` of core/server/SDK, `.nuxt`; `git status --porcelain --ignored` empty | proves the start state the criterion names |
| API-02 | UC-001 / AC-001 / REQ-001 | server type gate | Existing Test | in the clone: `pnpm install --frozen-lockfile` alone, SDK `dist` absent, `pnpm -C autobyteus-server-ts typecheck`; SDK `dist` absent after | the main criterion |
| API-03 | UC-003 / AC-003 / REQ-003 | server type gate, Brief Studio client | Temporary Probe | on the clean tree (dist absent) insert a misuse of `ApplicationClient` into `graphql-client.ts`, run the gate, `git checkout` the file | proves the file stays a checked production file; durable coverage is the gate itself |
| API-04 | UC-001 / AC-001 (control) | server type gate | Temporary Probe | same clone, restore the base `tsconfig.tests.json`, run the gate (dist absent): expect production TS2307 and `FAIL`; then restore | proves the change makes the gate pass |
| API-05 | UC-002 / AC-002 / REQ-002 | server type gate with SDK `dist` | Existing Test | `pnpm --filter @autobyteus/application-frontend-sdk build`, then the gate | same PASS and counts with `dist` present |
| API-06 | UC-002 (stale) | server type gate | Temporary Probe | with the built `dist`, change a type in SDK `src` without rebuilding and use it from the client or a probe: the gate follows source; revert | proves a stale `dist` cannot affect the gate |
| API-07 | UC-002 / REQ-002 / DEC-003 | module resolution | Temporary Probe | `tsc -p autobyteus-server-ts/tsconfig.tests.json --listFilesOnly` (and `--traceResolution` for a probe file importing the three entries): every entry resolves to `../autobyteus-application-frontend-sdk/src/...`, 0 `dist` files in the program | proves all three entries map to source |
| API-08 | AC-004 / REQ-004 | scope | Existing Test | `git diff --name-status b8485fcf1b..HEAD -- ':!tickets'`; `git grep -n tsconfig.tests -- ':!tickets'`; `git diff` content of the two files | scope oracle |
| API-09 | build-input fresh-start (web gate) | web typecheck | Reused | IMP-07 (web typecheck PASS 85/35) after checking `git diff --name-only` shows no web path changed | web is untouched; the check is the "both typechecks" cheap gate |
| API-10 | `others` group | repository guards | Existing Test | files listed by `pnpm test-catalog:files others` per layer key; `pnpm check:test-catalog`; `pnpm check:module-cycles --ticket`; licensing and hygiene scripts | group always run |
| API-11 | `build-release` subset | release checks | Existing Test | `server-package-contents.test.ts`, `typecheckGate.spec.ts` (and their folders), `python3 -m pytest`/unittest for `scripts/tests` | group picked |
| API-12 | runtime unchanged | server integration | Existing Test | `vitest run tests/integration/application-backend/brief-studio-imported-package.integration.test.ts --no-watch` under its prerequisites | `app-runtime` one file |
| API-13 | secrets | commit range | Existing Test | `scripts/check_secrets.sh b8485fcf1b..HEAD` (gitleaks 8.30.1) | cheap gate |
| API-14 | cleanliness (added during execution) | clone state | Existing Test | `git status`/`git diff` in the clone after all cases: 0 tracked changes, no probe leftover | proves every probe was reverted; added after API-07's cleanup trap left its probe file (removed by hand) |

- Test progress log needed (more than one case, or a long case): `Yes`
- Sub-case IDs used in execution (same case, rerun or split for environment reasons, not new coverage): API-02a/b, API-05a/b, API-10a/a2/b/c/c1/c2/d, API-11a/b, API-12a/b.

## Durable Coverage To Add

None. The durable check is the gate itself (`pnpm -C autobyteus-server-ts typecheck`); the three probes (API-03, API-04, API-06, API-07) are temporary because the gate cannot be run against deliberately broken input as a repository test without adding a fixture that the design (REQ-004) excludes.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| `pnpm release:test` (desktop build-only release run) | design says not applicable: no release job reads `tsconfig.tests.json`; the arch reviewer accepted this | none identified | No | none |
| Server unit/integration/e2e whole suites, live-provider suites, Docker, desktop packaging | nothing in their runtime changed; they do not read the tests config | none | No | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| `pnpm test:native-input-history` (group `others`) fails at load on the base: its test imports a module deleted by `c17a11f2ef` | Local Fix (outside this ticket; already a follow-up) | `evidence/API-10c2-others-web-harness.log`; autobyteus-823 FU-001, Task autobyteus-827 | the owner of Task autobyteus-827 (not this ticket) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the union with the implementer's plan is recorded under "Union After Reading The Implementer's Plan" above. Execution found no reroute trigger. One out-of-scope, pre-existing failure was found in the `others` group (native-input-history, FU-002 in `follow-ups.md`).
