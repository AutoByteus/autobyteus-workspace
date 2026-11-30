# API/E2E Coverage Investigation — application-configuration-vault (autobyteus-37)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-001, Approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001, SR-002)
- Design Spec (required on every route): `design-spec.md` (SR-002, Ready)
- Supplemental Task Artifacts: `prototype/application-configuration-contract.prototype.test.ts`; `follow-ups.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-002 Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-002)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-002 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: code review CRR-002 Pass (`/code_reviewer`, run `code_reviewer_e480c0ba8e6c490d9a3acd03f5e17d31`), Large / High, route Code Review → API/E2E
- Prior Investigation Reviewed: None (first round)
- Latest Authoritative Investigation: this file
- Commit under test: `844e43f8fa` (product code `abefd291fd`; `134e23127a`, `fc59a877a3`, `844e43f8fa` add durable API/E2E coverage only)

## Current Requirement And Design Basis

An application declares `configurationFields` (text, number, boolean, choice, multiChoice, secret) in `application.json`. One shared parser (sdk-contracts) serves server import, devkit and web. The server's `ApplicationConfigurationService` keeps non-secret values in a per-application `platform.sqlite` table and secrets in the platform vault under consumer `applicationConfiguration` (`app-config.<uuid>`). Studio REST `GET/PUT /rest/applications/:id/configuration` gives a value-free view and readiness; the setup page and Configure panel render a settings section and the entry gate takes a configuration input. The backend reads `context.configuration.read()` and `resolveSecret(key)` over the worker bridge with the host's application ID; the worker's `WorkerOutputRedactor` replaces every resolved value in every frame app-data member, in stdout/stderr text and in crash output. Removing a package removes its applications' vault entries after the transition commits. Standalone: defaults and `NOT_SET`.

What must be proven (critical = AC-003, AC-005, AC-006, AC-007, AC-008): the secret never leaves the vault except to the backend at the moment of use, and never reaches page payloads, the model-facing tool result, notifications, WebSocket frames, worker/server logs, run memory or the data folder; removal deletes the entries; standalone starts; existing applications are unchanged.

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 … SCN-009 (SCN-006 includes the buggy-handler edge, supported by the user's constraint).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - RU-1 short and numeric secrets (`1`, `1234`) in an application that keeps answering — trigger: a user saves a short key in the setup page (REST PUT), the backend resolves it.
  - RU-2 the user saves while the vault is read-only (a test vault): trigger REST PUT; value-free 409.
  - RU-3 a package update changes declarations (option removed from a saved choice; secret field dropped): trigger package reload through GraphQL `reloadApplicationPackage`/file edit of a LOCAL_PATH package.
  - RU-4 removal while the vault cannot take the delete: trigger GraphQL `removeApplicationPackage` on a server whose vault is read-only.
  - RU-5 server restart between save and use: the saved secret is still resolvable (built server stop/start on the same data).
  - RU-6 the model-facing run: an agent run of the application calls the app tool `search_with_key` (scripted AGY CLI `CALL_TOOL`, real agent-tools MCP path, real worker).
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): FU-001 same-origin app page calling the Studio configuration API; transformed copies of a secret (encoded, split) — design non-goal.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 manifest declarations | Added | IMP-01, IMP-03, bundle-provider unit | Reuse/rerun package tests; server import of valid and invalid packages through the real import path (API-20) |
| BEH-002 setup page, gate | Added | IMP-08, IMP-10 (stubbed REST double) | Real server + real Nuxt + Chromium (API-30) |
| BEH-003 write-only secret | Added | integration W-tests, IMP-10 | Byte search of REST responses and DOM (API-20, API-30) |
| BEH-004 backend read/resolve | Added | IMP-07 (real worker, hand-built service) | Same through built server and import path (API-21) |
| BEH-005 output redaction | Added | redactor unit, IMP-07 | Studio level: queries, tool run, notification, WS, logs (API-22, API-24) |
| BEH-006 removal | Added | transition unit, service integration | Real GraphQL removal + vault inspection (API-25, API-26) |
| BEH-007 no values in packages | Added | devkit | Pack/validate rerun (API-01) + package byte search (API-24) |
| BEH-008 standalone | Added | service-level W2 only | Standalone host with fields (API-27) |
| Required inputs of `ApplicationEngineLauncher`, `ApplicationCatalogTransitionService`, `ApplicationBackendHost`, `ApplicationHandlerContextFactory`, `ApplicationHandlerContext` | Changed | TESTING.md "A required input of a server owner" | Whole `test:unit`, `test:integration`, `test:e2e` (API-04, 05, 06) |
| Existing applications without fields | Preserved | AC-011 | Brief Studio / Socratic suites inside API-04…06 |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | service, value store, secrets owner, redactor | unit + integration (real vault, real worker) | built-server composition, import path | built-server E2E |
| API / transport / contract | Yes | REST GET/PUT, worker bridge frames, manifest | integration | real HTTP, status codes, restart | built-server E2E |
| Frontend component / state | Yes | section, field input, composable, gate | web specs | real REST, Nuxt build | browser probe |
| Browser integration / user journey | Yes | setup page, Configure panel | IMP-10 with stub | real node | browser probe (API-30) |
| Authentication / session / permissions | Yes (vault consumer, host-derived app id) | `applicationConfiguration` consumer | integration | cross-app refusal through built server | API-21 |
| Desktop renderer / web-equivalent UI | Yes | same web | — | — | covered by API-30 (web-equivalent only) |
| Desktop shell / Electron-specific | No | none changed | — | — | N/A |
| Process / lifecycle | Yes | worker stdout/stderr patching, crash path, restart | real-worker integration | restart, reload | API-22, API-23, API-25 |
| Persisted-data transition | No (new data only, `Not Affected`) | new table created on first write | W2 | — | covered by API-25 (removal then re-import keeps values) |
| Worker / queue / distributed coordination | Yes | worker frames, queue/limits | integration | real run + MCP path | API-24 |
| External integration | Yes | fake HTTP service receives the key | integration | through built server | API-21 |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-vault`
- Project type and runtime stack: pnpm monorepo, TypeScript, Node 22 (v22.23.5), Nuxt 3 web, Fastify/GraphQL server, vitest, headless Chromium
- Project testing guideline path(s): `TESTING.md` (root); `autobyteus-server-ts/docs/modules/secret_management.md#test-vault`; no closer `TESTING*.md`
- Conflicting, missing, or unclear project instructions: none blocking. Host is root/aarch64 (known chmod-based failures); `pnpm` only through a corepack shim (`/tmp/sm-bin/pnpm`).
- Changed build-input paths: `autobyteus-application-sdk-contracts/package.json`, `autobyteus-application-sdk-contracts/src/*` (contract package) → Fresh-Start Build Proof required (API-40)
- Required environment variables or secrets available: no real key needed (QR-003: fake values only). `AUTOBYTEUS_TEST_VAULT` is used only for the read-only-vault cases, with a test-owned vault.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | global testing strategy | layers/commands; one heavy run at a time; clean env for E2E; built-server suites need `pnpm -C autobyteus-server-ts build`; whole unit+integration+E2E for a changed required input |
| `AGENTS.md` | repository instructions | read DESIGN/TESTING/RELEASE |
| `autobyteus-server-ts/package.json` | scripts | `test:unit`, `test:integration:prepare`, `test:integration` |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` | built server harness | `startBuiltTestServer` returns server log via `output()`, restartable on the same runtime root |
| `autobyteus-web/tests/e2e/provider-api-key-save-probe.mjs` | browser probe template | probe-owned backend + `pnpm dev` + Chromium + `probe-node-access.mjs` |
| `tests/fixtures/agy-failure-cli.mjs` | scripted AGY CLI | `CALL_TOOL:{…}` makes a real MCP tool call |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server | `autobyteus-server-ts` | `startBuiltTestServer` (`dist/app.js --data-dir <test root>`) | own data root, own vault, own port | "Server listening" in output | harness `stop()`, `removeOwnedTestRuntime` |
| Nuxt dev web | `autobyteus-web` | `pnpm dev --host 127.0.0.1 --port <free>` with `BACKEND_NODE_BASE_URL` | free port, owned | HTTP 200 on a page | kill process group |
| Chromium | `/usr/bin/chromium` | `playwright-core` | headless, `--no-sandbox` (root) | page loads | `browser.close()` |
| Fake HTTP service | test process | `http.createServer` on 127.0.0.1:0 | records `authorization` | listening | close |
| Scripted AGY CLI | `autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs` | `ANTIGRAVITY_CLI_COMMAND`, `RUN_AGY_FAILURE_E2E=1`, `AGY_FAKE_CASE=linked_skills` | throwaway HOME | run starts | server stop |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Importable package of the fixture application | new test helper builds a package folder (application.json from the fixture + ui + backend bundle that wraps the fixture backend + one agent) under a temp dir | tests/fixtures; no package bytes in repo beyond the helper | temp dir removed |
| Unique dummy secret | per-run generated `dummy-<random>` and the fixed fake values | never a real key | evidence scanned before commit |
| Read-only test vault | `test-vault` CLI on a test-owned file with a fake key | temp location, never `~/.autobyteus-test/vault` | removed |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected` (new table created on first write; no migration)
- Design-spec and implementation-handoff references: design-spec "Persisted Data / State Transition Decision"; handoff "Persisted Data Transition Check"
- Representative existing-data setup and required behavior: an application whose `platform.sqlite` exists without the new table (any existing app) reads as "nothing saved" and a read does not create the table — existing apps in the whole suites; removal-then-re-import keeps values (API-25).
- Evidence planned: API-25, API-04/05/06 (existing apps).
- Migration-specific scenarios: N/A
- Upstream ambiguity or reroute required: none

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-application-sdk-contracts/tests/application-configuration.test.mjs` | parser/validator/error class | AC-001 | Still Valid | IMP-01 | rerun (API-01) |
| `autobyteus-application-devkit/tests/application-devkit.test.mjs` (config cases) | validate/pack fail on invalid declarations | AC-001, BEH-007 | Still Valid | IMP-03 | rerun (API-01) |
| `autobyteus-server-ts/tests/integration/application-configuration/application-configuration-service.integration.test.ts` | service with real vault + SQLite, W1–W8 | AC-003, AC-005, AC-008 | Still Valid | IMP-07 | in API-05 |
| `autobyteus-server-ts/tests/integration/application-backend/application-configuration-worker.integration.test.ts` | real worker, fixture backend, every outbound path | AC-005, AC-006, AC-007 | Still Valid | IMP-07 | in API-05 |
| unit: `application-worker-output-redactor`, transition service, bundle provider, REST route, context factory | see implementation handoff | BEH-001, 005, 006 | Still Valid | IMP-06 | in API-04 |
| web specs `components/applications/**`, `useApplicationConfiguration.spec.ts`, `applicationSetupGate.spec.ts` | section, gate, composable | AC-002, AC-004 | Still Valid | IMP-08 | rerun (API-07) |
| `tests/integration/application-backend/standalone-application-server.integration.test.ts` | standalone host with Brief Studio | AC-009 (preserved) | Still Valid | IMP-07 | in API-05; add fields case (API-27) |
| `tests/e2e/runtime/application-import-codex-launch.e2e.test.ts`, `application-reload-repair.e2e.test.ts` | import/reload/launch of Brief Studio | AC-011 | Still Valid | — | in API-06 |
| `tests/architecture/application-framework-boundaries*` | Vue file counts, boundaries | design | Still Valid | IMP-12 | in API-04 (needs `--testTimeout`, host load) |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, BEH-007 | contracts, backend-sdk, devkit | Existing Test | `pnpm -C autobyteus-application-sdk-contracts test`; `-backend-sdk test`; `-devkit test` | rerun on HEAD (cheap) |
| API-02 | all | server typecheck | Existing Test | `pnpm -C autobyteus-server-ts typecheck` | IR-002 changed server src |
| API-03 | all | web typecheck | Existing Test | `pnpm -C autobyteus-web typecheck` | IR-002 changed the composable; TESTING "both typechecks" |
| API-04 | AC-011, required inputs | whole server unit | Existing Test | `pnpm -C autobyteus-server-ts test:unit` | required input changed; IMP-06 was on `f96dd4a221` and had env failures |
| API-05 | AC-005…AC-008, AC-011 | whole server integration | Existing Test | `test:integration:prepare`, then `test:integration` | required input changed |
| API-06 | AC-011, required inputs | whole server E2E | Existing Test | `pnpm test:e2e` (clean env) | required input changed; TESTING |
| API-07 | AC-002, AC-004 | web specs + guards | Existing Test | `NUXT_TEST=true pnpm exec vitest run components/applications composables/__tests__/useApplicationConfiguration.spec.ts utils/application localization`; `guard:*`, `audit:localization-literals` | IR-002 changed the composable |
| API-20 | AC-001, AC-002, AC-003, AC-004 | built server REST + GraphQL import | Durable | new `tests/e2e/applications/application-configuration.e2e.test.ts`: import valid and invalid packages; GET/PUT; secret lifecycle; invalid value 400 with issues; byte search of every response | Studio-level proof through the real import path |
| API-21 | AC-005, QR-002 | built server + real worker + fake HTTP service | Durable | same file: `readConfiguration`, `useWithFakeService`, later save seen without reload, `NOT_SET`, `NOT_DECLARED`, second application refused | |
| API-22 | AC-006, QR-001 | worker frames and logs through the server | Durable | same file: `leakEverywhere` through the REST query route and the `/probe` WebSocket; notification observed; byte search of every captured payload, `worker.stdout.log`, `worker.stderr.log`, server output | |
| API-23 | AC-006, RU-1 | short/numeric secrets | Durable | same file: secrets `1` and `1234`; app keeps answering | |
| API-24 | AC-006, AC-007, RU-6, RU-5 | agent run, run memory, data folder | Durable | same file: scripted AGY run calls `search_with_key`; byte search of run memory/trace, the data root (vault table excepted), the package root; restart then resolve again | |
| API-25 | AC-004, AC-008, RU-3 | package update, removal, re-import | Durable | same file: reload with a changed declaration (option removed → entry blocked, backend sees `null`; secret field dropped → cannot be resolved); remove package → vault entry gone, re-import → `NOT_SET`, values kept | |
| API-26 | AC-003, AC-008, RU-2, RU-4 | read-only vault | Durable | same file: second server on a test-owned read-only test vault: PUT secret → 409 value-free; state; removal with a vault that cannot delete completes with a value-free warning | |
| API-27 | AC-009 | standalone host with a package declaring fields | Durable | new `tests/e2e/applications/standalone-application-configuration.e2e.test.ts` spawning the built `startStandaloneApplicationHost` child process with the generated package | |
| API-28 | AC-003, AC-008 | built server with locked vault (`chmod 0o644` root key) | Durable | same `application-configuration.e2e.test.ts`: secret `UNAVAILABLE`, `SECRET_UNAVAILABLE` readiness, 409 value-free save refusal, backend `VAULT_UNAVAILABLE`, removal completes with value-free warning | added during execution to exercise the locked-vault alternate outcome end-to-end |
| API-30 | AC-002, AC-003, AC-004 | browser, real Nuxt + built server | Journey (probe) | new `autobyteus-web/tests/e2e/application-configuration-probe.mjs` (+ script `test:e2e:application-configuration`): first visit gate, fill all field kinds, save, secret Set/Replace/Remove, Configure panel, byte search of page traffic/DOM/storage | probe pattern is how the project proves renderer + node journeys |
| API-40 | build inputs | fresh clone, job commands | Journey | fresh `git clone --no-local`, `pnpm install --frozen-lockfile`, Linux ARM64 release build commands (`prepare-build-trust.mjs build-only`, `build:electron:linux:arm64`, Prisma engines, `verify-packaged-server-startup.mjs`) | contract package + package.json changed |
| API-41 | AC-010 | docs | Not owned | delivery's docs sync review | — |

- Test progress log needed: `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-20…API-26, API-28 | `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` (+ package builder `tests/fixtures/application-configuration/build-package.mjs` and `.d.mts`) | the project had no Studio-level proof of the configuration feature through the built server |
| API-27 | `autobyteus-server-ts/tests/e2e/applications/standalone-application-configuration.e2e.test.ts` | AC-009 had no test with a package that declares fields (built-host E2E process is stronger than in-process integration) |
| API-30 | `autobyteus-web/tests/e2e/application-configuration-probe.mjs` (+ `autobyteus-web/package.json` script `test:e2e:application-configuration`) | browser journey against a real node |

## Durable Coverage To Update

None planned.

## Durable Coverage To Remove

None planned.

## Desktop Application Validation Plan

- Shell-specific behavior is not changed (no Electron main, preload, IPC, updater, windows, packaging). The web-equivalent renderer journey is proven in a browser against a built node (API-30). Desktop-shell behavior: `N/A — not changed`. The user's running AutoByteus is not touched: everything runs on test-owned ports, roots and vaults.

## Live Environment And Fixture Plan

- Startup order and commands: build the server (`pnpm -C autobyteus-server-ts build`), then the vitest E2E file starts built servers itself; the probe starts the backend, then `pnpm dev` for the web on a free port, then Chromium.
- Environment choices that materially affect the run: clean environment (`env -i PATH HOME=<resolved temp> TMPDIR`), Node 22, own vault (no `AUTOBYTEUS_TEST_VAULT`) except API-26 which uses a test-owned read-only vault.
- Health / readiness checks: server "Server listening", `GET /rest/health`.
- Seed data / fixtures: generated package from `tests/fixtures/application-configuration/`; unique dummy secret per run.
- Test identities: launch owner credential handled by the harness helpers.
- Journeys: the scenarios above.
- Evidence to capture: REST bodies, WebSocket frames, notification payloads, worker log files, server output, run memory, data-folder byte search report (counts per file, never the value), screenshots, DOM snapshot, network log with the PUT request body excluded from the search (it carries the value by necessity; proven as the only occurrence in the traffic).
- Owned processes and temporary state to clean up: servers, Nuxt, Chromium, temp roots, fake services.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real provider model reading the tool result | a writable vault and the read-only test vault are exclusive on one server; the scripted runtime exercises the same host-side tool path | the model-facing frame is the host's tool result, identical for every runtime | No | none; recorded in the report |
| Electron shell | not changed | none | No | none |
| Docs (AC-010) | delivery's review | — | No | delivery |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| none at planning time | — | — | — |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (added)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: `TESTING.md` exists and is not changed unless a general rule emerges (checked at the end).
