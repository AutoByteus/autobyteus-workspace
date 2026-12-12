# Design Spec — autobyteus-810 Applications in TypeScript

## Solution And Approval Basis

- Current solution revision ID: `SR-008` (test-only addition: FU-006, the engine-config terminal test driver, D-10, at the requester's request. SR-007 was the design revision after code review CRR-001: CR-001, settings values are `| null`; CR-002, declarations refreshed on every `dev` change. SR-006: releases in scope; SR-005 passed ARCH-REV-002; SR-004 was the first design)
- Approved requirements baseline: SR-006 (UC-001..UC-011, REQ-001..REQ-014, AC-001..AC-012; SR-006 by the founder: "this tickets were need to do releases"), approved by the founder in this conversation on 2026-12-12 ([requirements-doc.md](requirements-doc.md), Document Status). SR-004 adds DEC-008 and DEC-009, two solution details within that direction that the Solution Designer decided. Neither changes approved intent.
- Behavior-defining supplements: [typescript-for-applications-report.md](typescript-for-applications-report.md) (SR-001, the basis of DEC-001).
- User approval of the design: `Not required`. Neither the Task nor the founder asked to approve the design. The AutoByteus release and the npm publication are part of this ticket (founder, SR-006; DEC-010); the release kind (beta or stable) is the founder's choice at verification (RELEASE.md § Release Decision).
- Design status: `Ready` (SR-008; SR-007 revised for CRR-001)
- Canonical investigation notes: [investigation-notes.md](investigation-notes.md) (E-01..E-14 report evidence; A-01..A-20 architecture evidence; P1..P7 prototypes)
- Architecture review basis: [design-review-report.md](design-review-report.md) ARCH-REV-001 (Fail, Design Impact: AR-001 Medium; AR-002, AR-003, AR-004 Low). Each is resolved in this revision; see the Design Walk rows marked SR-005
- Latest architecture review: ARCH-REV-003 **Pass** on SR-007 (and SR-006's UC-011 and delivery step 9), 10/10, no open findings ([design-review-report.md](design-review-report.md)). ARCH-REV-002 passed SR-005. ARCH-REV-004 **Pass** on SR-008 (test-only D-10), 10/10, no open findings.
- Authorities read on 2026-12-12: `references/design-principles.md` (in full); repository `DESIGN.md` (in full; rules 9, 11, 12 and 13 apply here); `AGENTS.md`; `TESTING.md` (rules 1, 2 and 13, and the SDK and in-repository application rows); `references/design-examples.md` (section headings checked; no example is close to a developer-toolchain change, so none is used).
- Conflicts between the project's design principles and the general ones: none.

## Current-State Read

A developer makes a project with `autobyteus-app create` (the starter). The project holds `application.json`, `autobyteus-app.config.mjs`, `src/frontend/app.ts` and `src/backend/index.ts`. The devkit turns it into a package of compiled JavaScript with esbuild, which strips types and never checks them (`package/backend-builder.ts:53-65`, `frontend-builder.ts:71-82`). `pack` goes through `packApplicationProject` (`package-assembler.ts:61-102`). `dev` repacks atomically on every watched change (`atomic-application-pack.ts:6-38`, `standalone-development-session.ts:44-89`) and restarts the engine. The package runs in the AutoByteus host. A worker process loads `backend/dist/entry.mjs` and answers JSON-RPC (`application-worker-entry.ts:76-157`). The supervisor appends the worker's stdout and stderr to log files only (`application-worker-supervisor.ts:69-72`).

What the developer gets today:
- No type check anywhere: no tsconfig, no script, and `build`, `validate` and `dev` all pass with type errors (E-01, E-02, E-09).
- Handlers cannot declare their input under `strict` (E-04: TS2322). The page's backend calls are `query(name: string, input?: unknown): Promise<unknown>` (E-05, `application-client.ts:49-54`).
- Agent-tool inputs are `Readonly<Record<string, unknown>>` and settings values are untyped by key (E-13, contracts `index.ts:299-306`, `application-configuration.ts:136-150`).
- No test setup (E-14).
- A handler's error reaches the developer as its message only. The worker answers `{ error: { message } }` (`application-worker-entry.ts:63-69, 154-156`), and no stack is written anywhere (E-07, E-08).
- The config file must be `.mjs` (`load-application-devkit-config.ts:10`).
- Distributing an app means running `tar` and computing a checksum by hand (`application_listing.md:67-68`).
- Two of the three examples have JavaScript frontends. Five server unit tests import those JavaScript modules (A-09).

The ownership is healthy for the change. The devkit owns building, `dev` and the CLI. The SDK packages own the public types, the host owns the worker, and the examples own themselves. Nothing has to move between owners. The change adds one new devkit area (type checking and generated declarations) and one new devkit command area (release). It changes type shapes in the contracts and both SDKs, and adds one reporting step plus one output path to the host worker.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale and evidence: it spans five subsystems: the contracts package, the backend SDK, the frontend SDK, the devkit (two new areas and four new or changed commands) and the server's application engine (worker entry, supervisor and launcher wiring through two compositions). It also changes three example applications (about 2,100 JavaScript lines converted to TypeScript, A-09), the starter template, verify-packed, an architecture test, five moved server tests and the docs. About 75 files appear in the change inventory below.
- Architectural risk: `High`
- Risk rationale and evidence:
  - The change modifies public, npm-published type contracts (handler types, the client type, the context types, a new `./testing` export, a new augmentable interface).
  - It changes developer-visible CLI behavior: `pack` now fails on type errors, and there are new commands.
  - It changes host worker output (stacks through the redactor) and needs an AutoByteus release for that part.
  - It touches the server's type gate and the SDK release workflow's gates (DESIGN rule 12).
  - It overlaps with autobyteus-789's edits of the same SDK files (R-001).
- Escalation trigger: return a `Design Impact` to the Solution Designer when any of these happens:
  - the declared-types mapping cannot express a schema the hosts accept in a way that keeps P2/P6 green;
  - a typed client is not accepted where the SDK takes an `ApplicationClient` (computer screen, 789's agent chat);
  - the worker change requires a change to the devkit's engine entry (rule 9, third exception);
  - autobyteus-789's merged SDK changes the files below in a way this design does not cover.

## Architecture Investigation Evidence

The canonical log is in [investigation-notes.md](investigation-notes.md) under Architecture Investigation. Each row below links the evidence to the decision it supports.

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| P1 typed handlers and calls | `evidence/design-prototype/sdk/*`, `src/*`; `tsc -b` exit 0 | Bivariant handler types keep a declared input. An undeclared input stays `unknown`. Page calls are typed by name, input and JSON result, and the untyped default is today's behavior | Handler and client type shapes (D-2) | None |
| P1b layout | root `tsconfig.json` (references), `tsconfig.base.json`, `.backend.json`, `.frontend.json` | `tsc -b` checks both programs. `document` in backend code is an error. tsserver maps every file, tests included, to the right project | Starter tsconfig layout (D-1) | None |
| P2 declared types | `evidence/design-prototype/declared-types-sdk/index.d.ts`, `.autobyteus-types/*.d.ts` | Augmenting an empty interface with a literal copy of `agentTools` and `configurationFields` types tool inputs and settings. A handler for an undeclared tool is a type error, and without the file the code compiles untyped | Generated declarations plus mapping types (D-3) | None |
| P6 typed client over a declared backend | `evidence/design-prototype/p6-typed-client-with-declarations/`; `tsc` exit 0 | The page's typed client accepts a backend whose handlers use declared settings and tool types, through a structural `ApplicationBackendCalls` constraint. Removing the generated file brings back the untyped errors | Frontend constraint is structural (D-2) | None |
| P3 source maps in process | `evidence/design-prototype/p3-worker.mjs` | `process.setSourceMapsEnabled(true)` maps a bundle stack to `pricing.ts:6` | Worker enables maps itself, no spawn flag (D-5) | None |
| P4 / P4b TS config | `p4-load.mjs`, `p4b-load-runtime-import.mjs` | Importing the bundled config from a data URL fails on a runtime package import (`ERR_UNSUPPORTED_RESOLVE_REQUEST`). A temporary `.mjs` file in the project root resolves it | TS config loaded through a temporary file in the project root (D-6) | None |
| P5 test context | `src/backend/index.test.ts`, `testing/create-test-handler-context.ts`; vitest 3.2.7 | 2 tests pass. A missing context part fails with a named message | `./testing` export (D-7) | None |
| P7 release archive | `evidence/design-prototype/p7-release-archive.mjs`; `tar` 7.5.22 | The archive of the pack output in C-2 layout unpacks under the server's exact rule (`package-archive.ts:4-43`) with no entry refused. The sha256 equals `shasum -a 256` | `release` writes the file with the server's `tar` (D-8) | Installing it through a running AutoByteus is AC-011's validation |
| A-01 build options | `backend-builder.ts:53-65`, `frontend-builder.ts:71-82` | `sourcemap: false` in both builders | Builders take a `sourceMaps` flag (D-5) | — |
| A-02 pack and dev share the assembler | `package-assembler.ts:61-102`, `commands/pack.ts:4-12`, `atomic-application-pack.ts:17-21` | One assembler serves `pack` and `dev`, but only `pack` may fail on type errors | The type check sits in the commands, not the assembler (D-1) | — |
| A-03 dev session | `standalone-development-session.ts:44-89`, `application-project-watch.ts:35-48` | Watches application.json, the config path and the source dirs, and ignores `.autobyteus/` and `node_modules` | The type-check watch runs beside the session. Declarations regenerate on an application.json change. `.autobyteus/types/` does not retrigger a rebuild | — |
| A-04 config name | `load-application-devkit-config.ts:10-14, 31-33`; `standalone-development-session.ts:49`; `commands/start.ts:30` | One hard-coded `.mjs` name, also in messages | One config-file resolver, used everywhere (D-6) | — |
| A-05 engine output path | devkit `engine/autobyteus-engine-controller.ts:117` (`stdio: ['ignore','inherit','inherit','ipc']`); server `application-worker-supervisor.ts:69-72` | The engine's stderr is the developer's terminal. The worker's stderr goes only to its log file | The standalone host passes a stderr echo to the supervisor (D-5) | — |
| A-06 launcher wiring | `application-engine-launcher.ts:36-46, 128-133`; `create-application-orchestration-services.ts:239-248`; `build-application-platform-runtime.ts:62-90`; callers `start-standalone-application-host.ts:286`, `studio-application-services.ts:39` | The supervisor is created in the launcher, which both hosts build through one runtime builder | The echo is an explicit input from each host's composition (D-5) | — |
| A-07 redactor | `application-worker-output-redactor.ts:35-41, 84-94` | Every stderr write goes through the text pass | Stacks written with `process.stderr.write` are redacted (QR-002) | — |
| A-08 package-file contract | `application_listing.md:44-68` (C-2, entry fields); DESIGN rule 9 fourth exception | Frozen layout and entry fields. Today's instruction is a hand-written `tar` command | `release` produces C-2 exactly and prints an entry with only the frozen fields (D-8) | — |
| A-09 example apps and server tests | `applications/{brief-studio,socratic-math-teacher}/frontend-src/*.js` (18+383+222+139; 18+434+429+333+162 lines); 5 server unit tests import them; `typecheck-baseline.json:201-206` | Server `tsconfig.json` has `types: ["node"]` and no DOM lib. Converting the imported modules to `.ts` makes the server's type gate check them as production files | The five tests move into the apps (D-9, DEC-009) | — |
| A-10 architecture test | `autobyteus-server-ts/tests/architecture/application-framework-boundaries.test.ts:671-716, 776-778` | It reads `autobyteus-app.config.mjs` by name to find the apps' frontend roots and to discover template profiles, and governs `src/` of templates and app frontends (AFB-005: declared libraries only, no devkit import) | Derived consumer: it accepts either config name (D-6). Starter tests import only declared libraries | — |
| A-11 SDK release gates | `.github/workflows/release-application-sdk.yml:76-107`; package `test` scripts | The four packages are built in one workflow step, then each package's `test` runs. A branch push touching the SDK runs `verify` | Each changed `test` builds its own workspace dependencies (rule 12) | — |
| A-12 client consumers | `computer-screen.ts:2,18`; `application-startup-types.ts:2,8`; `application-startup-coordinator.ts:66,109` | `ApplicationClient` is taken as a parameter by the computer screen | A typed client must be accepted there (type test) | 789's agent-chat entry: same check after rebase |
| A-13 handler type users | contracts `index.ts:299-306, 329-338, 377-395`; backend SDK `index.ts:28-79`; Brief Studio `get-brief-context.ts:8` | The `<TInput,TResult>` generics of the handler types are used nowhere | Clean cut of the generics (D-2) | — |
| A-14 starter | `templates/basic/{package.json,application.json,autobyteus-app.config.mjs,gitignore}` | `.autobyteus/` is already gitignored. Scripts `build, validate, dev, dev:studio, start` | Generated types go to `.autobyteus/types/` (ignored, like Astro's `.astro/types`) | — |
| A-15 base | `git log origin/personal` @ `a8d348cd22` (2026-12-12) | autobyteus-789 is not merged yet | Implementation starts after 789's SDK merge (DEC-005) | Timing |
| A-17 example apps on a fresh clone | `TESTING.md:53` (in-repository applications); `autobyteus-server-ts/scripts/integration-test-prerequisites.mjs:36-53` | The `autobyteus-app` bin links only after the devkit is built and `pnpm install --frozen-lockfile --offline` runs again. The integration prerequisites pack Brief Studio with `node <devkit>/dist/cli.js pack`, after building the server (with contracts and backend SDK), the frontend SDK and the devkit | The examples keep the starter's `autobyteus-app` scripts; their gate's precondition is TESTING.md's order (AR-001). The integration prerequisites now type-check Brief Studio when they pack (AR-002) | — |
| A-18 server programs and builders | server tests `brief-agent-tool.test.ts:6`, `brief-artifact-startup-catchup.test.ts:11` compile `applications/brief-studio/backend-src/index.ts` → `agent-tools/get-brief-context.ts` as production code (`scripts/typecheck.mjs` `isTestFile`); launcher/runtime builder constructed in `tests/integration/application-backend/application-engine-test-runtime.ts:25`, `tests/unit/application-agent-tools/application-agent-tool-worker-invoker.test.ts:25`, `tests/unit/application-orchestration/application-run-control-service.test.ts:245`, `tests/unit/application-platform/application-platform-runtime-isolation.test.ts:105,254` | The server program has no `.autobyteus/types`; five test builders construct the wiring this change extends | Untyped-resolution invariant for example backend code (AR-002); required `workerStderrEcho` in every builder (AR-003) | — |
| A-19 what the backend reads for a setting (code review CRR-001, CR-001) | `autobyteus-server-ts/src/application-platform/configuration/application-configuration-service.ts:141-150` (`readForBackend`: `values[key] = state.issue ? null : state.value`), `:256-285` (`valueState`: a saved value is returned with its issue, and the default is used only when nothing is saved); `docs/custom-application-development.md:476`; contracts `application-configuration.ts:140-142` ("null = no valid value") | A field with a `default` is still `null` when its saved value no longer satisfies the declaration (an app update changed a `choice`'s options or a `number`'s limits). SR-004's "default → non-null" followed the declaration's shape, not this reader. P6's `const max: number = values.maxLeads` asserted the wrong type | Every declared non-secret value is typed `<its type> \| null` (D-3) | — |
| A-20 PTY write after exit (FU-006) | devkit `tests/application-config-terminal.test.mjs:71`, `:287-291`; probe `/tmp/ab810-fu006` | On macOS any write to the pseudo-terminal after its child exited raises EIO. The bare-Escape-before-Enter case's last step is a wait with `send: ''`, written after the command exited | An empty `send` writes nothing (D-10) | — |
| A-16 bundle manifest | `ts-probe/dist/.../backend/bundle.json` | `sdkCompatibility.backendDefinitionContractVersion` and `frontendSdkContractVersion` are written by the devkit | `requires` is read from the packed manifest and bundle, as the listing repository checks (A-08) | — |

## Intended Change

A developer's starter becomes a normal TypeScript project:
- `typecheck`, `build`, `test` and `release` scripts. The type check runs on `typecheck`, `build` and `release`, and alongside `dev` without blocking the reload.
- Handlers declare their inputs, and the page calls the backend through a client typed from the backend's own definition.
- Agent-tool inputs and settings are typed from `application.json`.
- Handlers can be unit-tested with a partial context.
- `dev` stacks point at `.ts` lines.
- The config can be `autobyteus-app.config.ts`.
- `release` writes the shareable package file and prints its listing entry.

The example apps become TypeScript end to end. Nothing changes in the package format, the manifests, the contract versions or the runtime of the SDKs.

The design decisions, with the report's gap numbers:

| ID | Decision | Gap | Requirements |
| --- | --- | --- | --- |
| D-1 | The starter's tsconfig layout (a solution-style root, plus base, backend and frontend configs) and the devkit's type-check area, which refreshes the declarations before every check. `typecheck` checks always; `build`/`pack` and `release` check when `tsconfig.json` exists; `dev` runs a watch that never blocks the reload | G1, G3 | REQ-001, REQ-002, REQ-005 |
| D-2 | Handler types that let an input be declared; a typed client `ApplicationClient<D>` from the backend's type, with JSON-shaped results; untyped defaults equal today | G2 | REQ-003, REQ-004 |
| D-3 | Generated application declarations augment the backend SDK; the contracts map schemas and fields to types; `defineApplication` refuses undeclared tool handlers | G6 | REQ-011 |
| D-4 | Examples on the same layout, TypeScript frontends, typed calls; guide and READMEs | G5 | REQ-007, REQ-008 |
| D-5 | Inline source maps in `dev` (and `pack --source-maps`); the worker enables source maps and writes request-error stacks to stderr; the standalone host echoes worker stderr | G4 | REQ-006 |
| D-6 | One config-file resolver: `.ts` or `.mjs`, both is an error; `.ts` bundled to a temporary file in the project root | G7 | REQ-009 |
| D-7 | `@autobyteus/application-backend-sdk/testing` with `createTestHandlerContext`; starter `test` script with an example test | G8 | REQ-012 |
| D-8 | `release`: `x.y.z` version from `package.json`, type check, pack without maps, C-2 package file, sha256, printed listing entry | G9 | REQ-013 |
| D-9 | The example apps' frontend tests move from the server into the apps | — | REQ-007 (DEC-009) |
| D-10 | Test-only (SR-008): the engine-config terminal test driver writes a step's input only when it has some (`hex`, or a non-empty `send`); an empty `send` is a wait. The driver's doc comment says so. A non-empty write after the command exited still fails the run, as today | FU-006 | REQ-015 (DEC-011) |

## Change Scope (Mandatory)

- In scope:
  - UC-001..UC-006 and UC-008..UC-011 (UC-007 is preserved). UC-011 is the release of this work (SR-006): an AutoByteus release, then the npm publication of the four packages, done by delivery under RELEASE.md.
  - Areas: the contracts' handler, context, configuration and new call and declared-type types; the backend SDK (declarations, `defineApplication`, `./testing`); the frontend SDK (typed client generics); the devkit (type-check area, config loading, source maps, `typecheck`, `pack`, `dev`, `release`, `create`); the server worker (source maps, stack reporting, stderr echo wiring); the starter template; the three example apps; verify-packed; the architecture test; docs.
- Derived consumers (Principle 14):
  - *Config file name*: the loader, the watcher, the messages in `standalone-development-session.ts:49` and `commands/start.ts:30`, and the architecture test (A-10). All of them read it through the one resolver, or accept both names in the test.
  - *`application.json` `agentTools` / `configurationFields`*: the generated declarations file is a derived view. It is regenerated at `create`, `typecheck`, `pack`, `release`, `dev` start and on every watched change during `dev`, whatever the changed path (the watcher keeps only the latest pending path, `application-project-watch.ts:81-82`, so an `application.json` save can reach the session as another path; the writer writes only when the content differs, so refreshing on every change costs one file read). Writing it is the only owner.
  - *`ApplicationClient`*: `computer-screen.ts` and 789's agent-chat entry must accept a typed client (type test).
  - *Handler types*: the server's backend host keeps the untyped defaults (no change).
  - *Server type baseline*: the five moved tests leave `typecheck-baseline.json`.
  - *Example backend code that server tests compile* (A-18: Brief Studio `backend-src/index.ts` → `get-brief-context.ts`). The server's tests program has no `.autobyteus/types`, so this code must compile with the untyped resolution. Invariant: with no application declarations, `ApplicationAgentToolHandler<N>` accepts any `N extends string` with the untyped input `Readonly<Record<string, unknown>>`, and settings fall back to today's types. Example code that reads settings typed by key or declared tool fields stays out of files that server tests import (residual risk R-006).
  - *`integration-test-prerequisites.mjs`* (A-17) packs Brief Studio through `node <devkit>/dist/cli.js pack`, so after this change that step also writes the declarations and runs `tsc -b` over Brief Studio. Decision: keep it. Its steps already build what the check reads (the server build builds contracts and the backend SDK, then the frontend SDK, then the devkit), and a type error in an example should fail that prerequisite.
  - *Public devkit export `packApplicationProject`* (`src/index.ts:20`) gains the input `sourceMaps?: boolean`, optional with default `false`. Existing callers (the devkit's own tests, the integration prerequisites through `pack`, programmatic users) keep today's behavior: no maps.
- Deliberately left alone:
  - GraphQL, route and notification-payload typing (Scope Guardrail).
  - The package format, the manifests and the contract versions (QR-001).
  - The devkit's engine entry (rule 9).
  - The Studio host's terminal: Studio-hosted `dev` reports stacks in the worker log (DEC-008).
  - The size of the frontend bundle (FU-001) and the whole-engine restart in `dev` (FU-002).
  - The remaining server tests that import example *backend* code (`socratic-lesson-target-address`, the brief agent-tool tests). They already import `.ts` and do not change.
- Test-only (SR-008, D-10): the devkit's `tests/application-config-terminal.test.mjs` PTY driver. No product file, no other test file.
- Follow-ups: FU-001 and FU-002 (already sent to the PM on 2026-12-12). Nothing new. Later rows are in [follow-ups.md](follow-ups.md); FU-006 was taken into this ticket (SR-008).

## Terminology

- **Type check**: running the project's own TypeScript compiler (`tsc -b`) over the project's tsconfig. It writes no files except its incremental state under `node_modules/.tmp/`.
- **Application declarations**: the generated file `.autobyteus/types/application-declarations.d.ts`. It copies `application.json`'s `agentTools` and `configurationFields` as a TypeScript literal type into the backend SDK's augmentable `ApplicationDeclarations` interface. It is derived data, never edited by hand.
- **Typed client**: `ApplicationClient<typeof backend>`, the same runtime object as today, whose `backend.query` and `backend.command` are typed from the backend definition through a type-only import.
- **Package file** (GLOSSARY: Application package file): the `.tar.gz` in the C-2 layout. **Listing entry** (GLOSSARY) is the JSON `release` prints.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path / Lifecycle (Evidence) | Target Production Path / Lifecycle | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | New | `autobyteus-app create` copies the template (no tsconfig). `pnpm build` → `runPackCommand` → `packApplicationProject` (no check; E-02). `npx tsc` prints help (E-01) | `create` → materialize (with the tsconfig layout) → declarations writer (DS-009). `pnpm typecheck` → `runTypecheckCommand` → `runProjectTypeCheck` (refreshes the declarations, then `tsc -b`). `pnpm build` → `runPackCommand` → `runProjectTypeCheck` when `tsconfig.json` exists → `packApplicationProject` | DS-009, DS-001, DS-002 |
| UC-002 | New | Handler typed `(input: unknown)` only (E-04). Page `backend.query(string, unknown): Promise<unknown>` (E-05) | Handler declares its input; `defineApplication` keeps it. Page: `startApplication<typeof backend>` → `ApplicationClient<D>` typed calls. Runtime unchanged | DS-003 (type level) |
| UC-003 | Changed | `dev` → watch → atomic pack → engine restart; no type errors (E-09) | Same reload path, plus a `tsc -b --watch` child started with the session that prints type errors, never blocks the reload, and stops with the session. every watched change → declarations refreshed (written only when different) → watch rechecks | DS-004 |
| UC-004 | Changed | Handler throws → worker catch → `respondError(message)`. No stack anywhere (E-07, E-08) | `dev` packs with inline source maps. The worker enables source maps at start; on a request error it writes the method and stack to stderr (redacted), still answering message-only. The supervisor appends to the worker log and, in the standalone host, echoes to the host's stderr, which is the `dev`/`start` terminal. Studio host (Studio `dev` and Studio-installed apps): worker log only (DEC-008). `start` runs the same standalone host, so it echoes too (its package has maps only when packed with `--source-maps`) | DS-004, DS-005 |
| UC-005 | Changed | Brief Studio and Socratic frontends are JS, backend-only tsconfig. Computer Desk casts. Guide has no TS section | Examples on the starter's tsconfig layout with `typecheck` and `test`. Frontends TS, typed calls in Computer Desk, the app's own frontend tests moved into the app. Guide gets TypeScript and Release sections | DS-001, DS-007 |
| UC-006 | New | Loader imports only `autobyteus-app.config.mjs` (E-10) | The config-file resolver finds `.ts` or `.mjs` (both: error naming both). A `.ts` file is bundled by esbuild to a temporary `.mjs` in the project root, imported, then removed | DS-006 |
| UC-008 | New | Tool input `Record<string, unknown>`; settings untyped (E-13) | Declarations writer → `.autobyteus/types/application-declarations.d.ts` augments `ApplicationDeclarations`. The backend SDK's context, configuration, tool-handler map and `defineApplication` resolve it through the contracts' mapping types | DS-002 (type level) |
| UC-009 | New | No test setup (E-14) | `pnpm test` → vitest runs `src/backend/*.test.ts`. Tests build a context with `createTestHandlerContext` from `@autobyteus/application-backend-sdk/testing` | DS-007 |
| UC-010 | New | Hand-written `tar` plus checksum (`application_listing.md:67-68`) | `pnpm release` → `runReleaseCommand` → version from `package.json` (`x.y.z`) → `runProjectTypeCheck` (declarations, then check) when `tsconfig.json` exists → `packApplicationProject` → package-file writer (C-2, ≤100 MiB, files and folders only) → sha256 → listing-entry builder → print | DS-008 |
| UC-011 | New | npm `latest` = 0.2.0; nothing of this ticket released | Delivery (step 9): AutoByteus `v*` release carrying the changes → `pnpm application-sdk:version X.Y.Z` (versions, starter ranges, `MINIMUM_AUTOBYTEUS_VERSION`) → compatibility-table row → merge → tag `application-sdk-vX.Y.Z` → workflow `verify` + `publish` → `verify-packed --registry`. Owned by the delivery engineer under RELEASE.md; no new code path | — (release process, RELEASE.md) |
| UC-007 | Passing through | 0.2.0 code: untyped handlers, `unknown` calls, no tsconfig | Same: the default type parameters equal today's types. No `tsconfig.json` → `pack` skips the type check. `.mjs` config still loads | DS-001 (skip branch) |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related Requirement / Acceptance-Criteria IDs | Relationship To This Design | Status / Approval Applicability |
| --- | --- | --- | --- | --- |
| `typescript-for-applications-report.md` | The founder's report (gaps G1–G9) | All | The scope basis. G-numbers map to D-1..D-9 below | SR-001, basis of DEC-001 |
| `evidence/design-prototype/` | P1–P7 prototypes | REQ-001..REQ-013 | Proves each type shape and mechanism the design rests on | Evidence, no approval needed |
| `evidence/probe-app/`, `evidence/*.log` | Report reproductions | AC-001..AC-004 | Reproductions implementation turns green | Evidence |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar/tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/design-spec.md` | 789's SDK changes | R-001 | Same files; this ticket rebases on it (DEC-005) | 789's own approval |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement` (feature work across the toolchain).
- Current design issue found: `Yes`, two local ones:
  1. The handler types carry generic parameters that nothing can use. `ApplicationBackendDefinition` fixes them to `unknown` (A-13, E-04), which is shared-structure looseness.
  2. The devkit config file name is a single constant that messages and an architecture test copy (A-04, A-10), which is derived data with no owner.
- Structural triggers that fire, each with its response:
  - *Data contract* (P3): the public type surface, the generated declarations file, the package file and listing entry, and the worker's stderr stack. Designed in the Data Contract section and proved by P1–P7.
  - *Several kinds or forms* (P1): the config can be `.ts` or `.mjs`. One resolver chooses and every consumer reads it. The `dev` session comes in two hosts (standalone and Studio): both start the same type-check watch through one owner, and stack echo is host-chosen (DEC-008).
  - *Derived data* (P14): the declarations file is derived from `application.json` with one writer; the config name has one resolver.
  - *Capability-area reuse* (P7): building reuses the existing builders and assembler; archive unpack rules are reused by using the server's `tar` and the C-2 rule; redaction reuses the worker's redactor.
  - *Hidden dependency* (P13): the stderr echo is passed explicitly from each host's composition through the runtime builder, the orchestration assembly and the launcher into the supervisor. No global flag, and no `computers.kind` inference.
  - *Empty indirection* (P8): no new wrapper. The typed client is a type over the same object; `ApplicationBackendCalls` is a structural constraint, not a port.
  - *Legacy cleanup* (P16): the unused `<TInput,TResult>` generics are removed (clean cut). `.mjs` config support is kept because it is approved preserved behavior (REQ-009, UC-007), not a compatibility path for removed behavior.
  - *Vocabulary drift* (P9): "declarations" is used only for the generated application declarations. "Package file" and "listing entry" follow GLOSSARY.
- Triggers that do not fire: *Persisted-data transition*: nothing stored changes. *Backward dependency*: the frontend imports the backend's type only (`import type`), and the frontend SDK's constraint is structural, so it imports no backend SDK. *Ambiguous boundary*: none.
- Deliberate deviations: none.
- Root cause classification: `Shared Structure Looseness` (handler types) plus missing capability (the rest is new toolchain behavior on healthy owners).
- Refactor needed now: `Yes`, small: the handler types' clean cut and the config-file resolver. Both are reflected in the removal plan and the file mapping.
- Evidence: A-13 (no generic use), A-04/A-10 (copied name).
- Design response: bivariant handler types with `input: unknown`, plus a declarations type parameter with untyped defaults; one `resolveApplicationDevkitConfigFile` used by the loader, the watcher and the messages; the architecture test accepts both names.
- Refactor rationale: without the first, typed inputs (REQ-003) cannot exist. Without the second, a `.ts` config would silently drop the template from the architecture test's governance.
- Intentional deferrals: FU-001 and FU-002 only.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. The package-file contract stays in `autobyteus-server-ts/docs/modules/application_listing.md` (C-2), unchanged.
- Shown to the user: in the SR-004 and SR-005 results to the founder (this ticket's handoff file). No answer is needed: nothing is stored or migrated, and the shapes stay within approved intent.

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Public SDK types | npm `.d.ts` of contracts and both SDKs → the developer's compiler | `ApplicationQueryHandler`, `ApplicationCommandHandler` | `(input: unknown, context) => unknown \| Promise<unknown>`, declared as a method (bivariant), so a handler may declare a narrower input | contracts | `defineApplication`, server backend host (untyped) |
| | | `ApplicationHandlerContext<M>`, `ApplicationConfiguration<M>`, `ApplicationAgentToolHandlerMap<M>`, `ApplicationBackendDefinition<M>` | `M` = declared manifest shape. The default `undefined` gives exactly today's types | contracts | backend SDK (resolves `M`), server (default) |
| | | `ApplicationDeclaredConfigurationValues<M>` | By declared key: `text` → `string`, `number` → `number`, `boolean` → `boolean`, `choice` → union of option values, `multiChoice` → array of them; **every value `\| null`**, with or without a `default`. `null` = no valid value: not set and no default, or a saved value that no longer satisfies the declaration (the host's `readForBackend`, A-19). Secrets are not in `values` | contracts | the developer's handlers |
| | | `ApplicationDeclarations` (interface) | Empty. Augmented by the generated file with `{ manifest: <literal> }` | backend SDK | backend SDK resolution |
| | | `ApplicationClient<D>`, `ApplicationBackendClient<D>`, `startApplication<D>`, `ApplicationBootstrappedContext<D>` | `D extends ApplicationBackendCalls` (`{ queries?, commands? }`). Names are `keyof`, input is the handler's first parameter (optional when it accepts `undefined`), result is `JsonSerialized<Awaited<R>>`. The default is today's `string` / `unknown` | frontend SDK (types), contracts (`JsonSerialized`, `ApplicationBackendCalls`) | the developer's page |
| | | `createTestHandlerContext(parts)` (`./testing`) | Returns a context with only `parts` plus `requestContext: { applicationId: 'test-application' }`. Any other member throws `context.<key> is not part of this test context: pass it to createTestHandlerContext({ <key>: … }).` | backend SDK | the developer's tests |
| Application declarations file | `<project>/.autobyteus/types/application-declarations.d.ts` (gitignored) → the developer's compiler | `manifest.agentTools` | Verbatim copy of `application.json` `agentTools` (name, description, inputSchema …) | devkit declarations writer | contracts mapping types via backend SDK |
| | | `manifest.configurationFields` | Verbatim copy of `configurationFields` (key, kind, options, default, …) | devkit declarations writer | same |
| Package file | `<project>/dist/<app-id>-<version>.tar.gz` → the user's AutoByteus (file install) or a listing | contents | Exactly the pack output root: `applications/<app-id>/…` plus the root README. Files and folders only. ≤ 100 MiB (C-2, unchanged) | devkit package-file writer | server `unpackPackageArchive` |
| Listing entry (printed) | `release` stdout → the publisher, who edits and submits it | `id` | `"<publisher>/<app-id>"`: the publisher part is a placeholder to replace | listing-entry builder | listing repository (C-1, unchanged) |
| | | `name`, `description` | From `application.json` | same | same |
| | | `publisher` | Placeholder `"<publisher>"` | same | same |
| | | `version` | `package.json` `version`, required `x.y.z` | same | same |
| | | `icon` | `data:<mime>;base64,` of the packed manifest's icon file (png, svg+xml, webp, jpeg). When it exceeds 65,536 characters or has another type, it is left out and `release` prints that the listing reader requires an icon (`application-listing-entry.ts:80-81`), so one must be added before the entry is submitted | same | same |
| | | `requires` | `manifestVersion` (packed `application.json`), `frontendSdkContractVersion` (packed `ui`), `backendDefinitionContractVersion` (packed `backend/bundle.json` `sdkCompatibility`) | same | same |
| | | `packageUrl` | Placeholder `"https://<where you upload <file name>>"` | same | same |
| | | `sha256` | Lowercase hex of the written file | package-file writer | same |
| Worker stack report | worker stderr → worker stderr log, plus host stderr in the standalone host | text | `Application backend request <method> failed:\n<error.stack>`, after the redactor's text pass. The JSON-RPC answer stays `{ error: { message } }` | worker entry | the developer (terminal, log file) |

- Identities and relationships: the package file is identified by `<app-id>-<version>`. App id from `application.json`, version from `package.json`. Its sha256 links the printed entry to the file. The declarations file has one per project, derived from that project's `application.json`.
- Invariants and lifecycle:
  - The declarations file is rewritten whenever its source changes, and only when its content differs (no churn for `tsc --watch`). Deleting it makes the code untyped, never broken at runtime.
  - The package file is written only after every check passes. A refused release leaves no file: it is written to a temporary name in `dist/` and renamed last.
  - The listing entry is printed, never stored.
- Examples:
  - Declarations file:
    ```ts
    // Generated by autobyteus-app from application.json. Do not edit.
    import "@autobyteus/application-backend-sdk";
    declare module "@autobyteus/application-backend-sdk" {
      interface ApplicationDeclarations {
        manifest: {"agentTools":[{"name":"save_note","inputSchema":{"type":"object","properties":{"title":{"type":"string"},"count":{"type":"integer"}},"required":["title"]}}],"configurationFields":[{"key":"region","kind":"choice","options":[{"value":"eu"},{"value":"us"}]}]};
      }
    }
    ```
  - Empty `agentTools`, no `configurationFields`: `manifest: {"agentTools":[]}`. Tool map `{}`, settings fall back to untyped.
  - A `choice` field `region` with options `eu`, `us` and `default: "eu"`: `values.region` is `"eu" | "us" | null`. After an app update removes `us`, a saved `us` is read as `null`, so `values.region.toUpperCase()` is a type error and `values.region?.toUpperCase() ?? "EU"` is the form the guide shows.
  - Printed entry for the starter at `0.1.0`:
    ```json
    { "id": "<publisher>/my-app", "name": "My App", "description": "…", "publisher": "<publisher>",
      "version": "0.1.0", "icon": "data:image/svg+xml;base64,…",
      "requires": { "manifestVersion": "5", "frontendSdkContractVersion": "6", "backendDefinitionContractVersion": "7" },
      "packageUrl": "https://<where you upload my-app-0.1.0.tar.gz>", "sha256": "1ab3…" }
    ```
  - Refusals: version `0.1` → `release needs package.json "version" as x.y.z; found "0.1".`, no file. A type error → tsc's file:line output, then `Type check failed.`, no file.

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-002 | Handler declares input; page calls typed; typo, wrong field or missing input refused | `typeof backend` | — | Yes (P1, P6) |
| UC-002 | Untyped handler or untyped client | defaults | — | Yes (P1 untyped default) |
| UC-008 | Tool input typed (required, optional, enum, array). Undeclared tool handler refused. Settings typed by key (choice → union, multiChoice → array of option values, secret keys); every non-secret value `\| null`, also with a `default` (A-19) | declarations file | — | Yes (P2, P6; SR-007 corrects the nullability) |
| UC-008 | Declarations missing | — | — | Yes: untyped (P6 negative run) |
| UC-009 | Test builds a partial context; missing part fails by name | `./testing` | — | Yes (P5) |
| UC-010 | Archive unpacks under the server rule; sha matches | pack output | package file | Yes (P7) |
| UC-010 | Too large or a link present | pack output | none | Yes: size and entry type are checked before the rename (C-2) |
| UC-004 | Stack printed and redacted; answer unchanged | error | stderr | Yes (P3; redactor A-07) |

- Checks run against real dependencies: P1–P7 with TypeScript 5.9.3, esbuild 0.27, vitest 3.2.7, `tar` 7.5.22 and Node 22.23.1, on the published 0.2.0 starter in `/tmp/ab810` (scratch). The P7 unpack used a verbatim copy of the server's filter. All passed.
- Contract changes the validation caused: P4b moved the `.ts` config import from a data URL to a temporary file. P6 made the frontend constraint structural (`ApplicationBackendCalls`) instead of `ApplicationBackendDefinition`, so a declared-typed backend is accepted.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Decision: `Not Affected`. No stored data, manifest, package format or registry record changes. The generated declarations file and the release file are rebuildable outputs in the developer's project.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-005, UC-007 | - | `autobyteus-app typecheck` / `pack` | type check result; package root | devkit commands | The type gate the founder asked for |
| DS-002 | Bounded Local | UC-001, UC-003, UC-008, UC-010 | DS-009 at `writeApplicationDeclarations`; DS-001 and DS-008 at `runProjectTypeCheck`; DS-004 at `startProjectTypeCheckWatch` and at every watched change | `application.json` | `.autobyteus/types/application-declarations.d.ts` | declarations writer | One writer for derived data |
| DS-003 | Primary End-to-End (type level) | UC-002 | - | page `backend.query(name, input)` | handler's typed input / JSON-typed result | frontend SDK types ← contracts | End-to-end typing without runtime change |
| DS-004 | Primary End-to-End | UC-003, UC-004 | - | `autobyteus-app dev` | reloaded app + type errors in terminal | dev session | The dev loop |
| DS-005 | Return-Event | UC-004 | The worker entry's request catch, in whichever host runs the worker: DS-004 at `engine host` (standalone `dev`), the `start` command's engine host (`runStartCommand -> startEngineHost`, standalone), and Studio's application engine (Studio `dev`, Studio-installed apps) | handler throws | stack in terminal and worker log | worker entry, supervisor | Errors point at `.ts` |
| DS-006 | Bounded Local | UC-006 | DS-001, DS-004, DS-008 at "load config" | project root | resolved config | config loader | Two config forms, one resolver |
| DS-007 | Primary End-to-End | UC-009, UC-005 | - | a test calls a handler | the handler's result or a named missing-part error | `createTestHandlerContext` (backend SDK `./testing`); the runner (vitest) is the developer's | Testing handlers |
| DS-008 | Primary End-to-End | UC-010 | - | `autobyteus-app release` | package file + printed entry | release command | Distribution |
| DS-009 | Primary End-to-End | UC-001, UC-008 | - | `autobyteus-app create` | a starter with its declarations file | create command | The editor shows declared types right after `pnpm install`, before any other command |

**Area:**
- contracts `src/index.ts`, `application-configuration.ts`, new `application-backend-calls.ts` and `application-declared-types.ts`;
- backend SDK `src/index.ts`, new `src/testing.ts`;
- frontend SDK `application-client.ts`, `application-startup/application-startup-types.ts`, `application-startup/application-startup-coordinator.ts`, `computer-screen.ts`, `index.ts`;
- devkit `cli.ts`, `commands/{create,pack,dev,start,typecheck,release}.ts`, `config/load-application-devkit-config.ts`, new `config/load-typescript-config-module.ts`, `development/{standalone,studio}-development-session.ts`, `development/application-project-watch.ts`, `development/atomic-application-pack.ts`, `package/{package-assembler,backend-builder,frontend-builder}.ts`, new `type-check/*`, new `release/*`, `template/template-materializer.ts`, `templates/basic/*`;
- server `application-engine/worker/application-worker-entry.ts`, `application-worker-output-redactor.ts` (Keep), `runtime/application-worker-supervisor.ts`, `services/application-engine-launcher.ts`, `application-platform/runtime/{build-application-platform-runtime,create-application-orchestration-services}.ts`, `standalone-application-host/start-standalone-application-host.ts`, `compositions/studio-application-services.ts`;
- the three apps;
- the architecture test; the five server tests;
- `scripts/application-sdk/verify-packed-packages.mjs`.

## Primary Execution Spine(s)

- DS-009 create: `CLI create -> runCreateCommand -> materializeApplicationTemplate -> writeApplicationDeclarations`
- DS-001 typecheck: `CLI typecheck -> runTypecheckCommand -> runProjectTypeCheck -> [writeApplicationDeclarations] -> project's tsc -b`
- DS-001 pack: `CLI pack -> runPackCommand -> runProjectTypeCheck (only when tsconfig.json exists; declarations, then tsc -b) -> packApplicationProject({ sourceMaps: --source-maps }) -> builders -> validate`
- DS-003: `page: startApplication<typeof backend>(…) -> ApplicationBootstrappedContext<D>.applicationClient.backend.query<K>(name, input) -> (runtime, unchanged) transport -> host -> worker -> handler(input: Declared)`
- DS-004: `CLI dev -> run{Standalone,Studio}DevelopmentSession -> startProjectTypeCheckWatch ([writeApplicationDeclarations], then tsc -b --watch) -> packApplicationProjectAtomically({ sourceMaps: true }) -> engine host -> watch: on any change -> writeApplicationDeclarations (writes only when different) -> repack -> restart`
- `start` (passing through, the host side of UC-004): `CLI start -> runStartCommand -> startEngineHost (standalone host, workerStderrEcho = process.stderr) -> worker`
- DS-007: `test (run by the developer's vitest) -> createTestHandlerContext({ storage }) -> handler(input, context) -> result | "context.<key> is not part of this test context"`
- DS-008: `CLI release -> runReleaseCommand -> readReleaseVersion(package.json) -> runProjectTypeCheck (when tsconfig.json; declarations, then tsc -b) -> packApplicationProject({ sourceMaps: false }) -> writePackageFile(packageRoot, dist/<id>-<version>.tar.gz) -> buildListingEntry(packageRoot, version, file) -> print`

## Return Or Event Spine(s) (If Applicable)

- DS-005, attached at the worker entry's request catch in every host (DS-004's `engine host`, the `start` command's engine host, Studio's application engine): `handler throws -> worker entry catch -> process.stderr.write(report) [redactor text pass] -> supervisor: stderr log file + stderrEcho (standalone host: host process.stderr = dev/start terminal; Studio: none) ; respondError(id, message) -> caller (unchanged)`

## Bounded Local / Internal Spines (If Applicable)

- DS-002, attached at DS-009 (`writeApplicationDeclarations` after materializing), at `runProjectTypeCheck` (DS-001, DS-008), at `startProjectTypeCheckWatch` and every watched change (DS-004) (parent: the declarations writer): `read application.json -> pick agentTools, configurationFields -> render .d.ts -> compare with existing -> write when different`. It matters because one writer keeps the derived view exact; writing only on a difference keeps `tsc --watch` quiet.
- DS-006, attached at the `loadApplicationDevkitConfig` call of DS-001 (`packApplicationProject`), DS-004 (session state, watcher) and DS-008 (parent: the config loader): `resolveApplicationDevkitConfigFile(root) -> none | .mjs | .ts | both→error -> .mjs: import | .ts: esbuild bundle (packages external) -> write .autobyteus-app.config.<uuid>.mjs in root -> import -> remove (finally)`. It matters because there are two forms and one resolver, and a temporary file is needed so bare imports resolve (P4b).
- Type-check watch lifecycle, attached at DS-004 `startProjectTypeCheckWatch` (parent: the dev session): `no tsconfig -> not started | no TypeScript -> print once, not started | writeApplicationDeclarations -> spawn tsc -b --watch --preserveWatchOutput -> prefix lines "[typecheck] " -> close(): kill`. Its owner keeps it off the reload path, so a type error never blocks a reload.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | `runProjectTypeCheck` first refreshes the declarations, then runs the project's own `tsc -b` over the root tsconfig. `tsc` prints file:line. A non-zero exit throws `Type check failed.` (exit 1). `pack` then assembles as before. Without `tsconfig.json`, `pack` skips the check silently (UC-007), and `typecheck` refuses: `No tsconfig.json in <root>: nothing to type-check.` | project, tsconfig, package root | devkit commands | resolving the project's TypeScript |
| DS-003 | The page imports the backend definition's type only. `startApplication<typeof backend>` types the context's client. Each call's name, input and result come from the handler maps. Nothing changes at runtime | backend definition type, client | frontend SDK types | `JsonSerialized` (contracts) |
| DS-004 | `dev` refreshes the declarations, starts a type-check watch beside the session, and packs with inline source maps. On a change it rewrites the declarations when `application.json` changed, then repacks and restarts as today. The watch reports independently | session, package, engine | dev session | type-check watch, declarations |
| DS-005 | A handler error is reported twice: as today to the caller (message), and as a stack on the worker's stderr. The stack is mapped by Node from the inline maps and redacted. The supervisor writes it to the log and, when its host gave an echo, to the host's stderr | error, stack | worker entry / supervisor | redaction |
| DS-008 | `release` reads the version and refuses a non-`x.y.z`. It type-checks (declarations first), packs without maps, archives the package root in C-2 layout to a temporary file, checks the size and entry types, renames it to `<id>-<version>.tar.gz`, hashes it, and prints the path, the sha256 and a listing entry with placeholders for publisher and URL | version, package file, entry | release command | archive writing, entry building |

## Spine Actors / Main-Line Nodes

`runTypecheckCommand`, `runPackCommand`, `runReleaseCommand`, `run{Standalone,Studio}DevelopmentSession`, `packApplicationProject`, `writeApplicationDeclarations`, `runProjectTypeCheck`, `startProjectTypeCheckWatch`, `writePackageFile`, `buildListingEntry`, the worker entry, `ApplicationWorkerSupervisor`. At type level: `defineApplication`, `startApplication`, `ApplicationClient<D>`.

## Ownership Map

```text
Project type check (autobyteus-application-devkit/src/type-check/project-type-check.ts; planned)
- Decides: whether a project is type-checked (tsconfig.json at the root); which compiler (the project's own `typescript`, resolved from <root>/package.json); that the declarations are refreshed before every check (so no caller can forget it); the one-shot result (throws on failure or missing TypeScript)
- Holds or writes: nothing itself (calls the declarations writer; tsc writes its own .tsbuildinfo under node_modules/.tmp)
- Creates: none
- Starts: one tsc process per call, awaited
- Publishes to: stdout/stderr (inherited)
- Used by: DS-001 (typecheck, pack), DS-008 (release)
- Does not own: when to check (the commands decide), the watch (watch owner)

Project type-check watch (devkit src/type-check/project-type-check-watch.ts; planned)
- Decides: start or not (same rule and resolution, imported from project-type-check.ts), the line prefix; refreshes the declarations before starting
- Holds or writes: the child process
- Starts: `tsc -b --watch --preserveWatchOutput`
- Publishes to: the dev terminal
- Used by: DS-004 both sessions
- Does not own: reload (the session), declarations (the writer)

Application declarations writer (devkit src/type-check/application-declarations-writer.ts; planned)
- Decides: the file content (the backend SDK module name, the interface, the literal)
- Holds or writes: <root>/.autobyteus/types/application-declarations.d.ts (only when the content differs)
- Used by: DS-002, called by `runCreateCommand` (DS-009), `runProjectTypeCheck` (typecheck, pack, release), `startProjectTypeCheckWatch` (dev start) and the dev sessions on every watched change
- Does not own: manifest validation (package validator), the mapping types (contracts)

Config loader (devkit src/config/load-application-devkit-config.ts; existing, modified)
- Now: one name `.mjs` (line 10), import, resolve
- After: `resolveApplicationDevkitConfigFile(root)` decides none/.mjs/.ts/both-error; `resolveApplicationDevkitConfigCandidatePaths(root)` gives both candidate paths (for the watcher); `.ts` through load-typescript-config-module.ts; returns `configPath` of the file in use; owns the file names
- Used by: every command; watcher; messages
- Does not own: the config shape (application-devkit-config.ts)

Package assembler (devkit src/package/package-assembler.ts; existing, modified)
- Now: builds without maps
- After: takes `sourceMaps?: boolean` (default `false`; public export), passes it to both builders
- Does not own: the type check (commands), archives (release)

Release (devkit src/release/package-file-writer.ts, listing-entry.ts; planned)
- Decides: version rule (x.y.z), file name, C-2 checks (≤100 MiB, files/folders only), the entry's fields and placeholders, icon inclusion rule
- Holds or writes: dist/<id>-<version>.tar.gz (temp then rename)
- Used by: DS-008
- Does not own: packing (assembler), type check, the frozen contract (application_listing.md)

Backend SDK declarations (autobyteus-application-backend-sdk/src/index.ts; existing, modified)
- After: owns `interface ApplicationDeclarations {}` and its resolution to the contracts' `M`; exports the resolved context/configuration/tool-map types and `defineApplication` (refuses undeclared tool handlers)
- Does not own: schema→type mapping (contracts)

Contracts types (autobyteus-application-sdk-contracts/src/…; existing, modified)
- After: owns handler shapes, `M`-parameterized context/configuration/tool map/definition with untyped defaults, mapping types (application-declared-types.ts), JSON result and call types (application-backend-calls.ts)

Frontend SDK client types (autobyteus-application-frontend-sdk/src/application-client.ts, application-startup/*; existing, modified)
- After: `ApplicationClient<D>` / `ApplicationBackendClient<D>`; `startApplication<D>`; runtime object unchanged
- Does not own: JSON mapping (contracts)

Worker entry (autobyteus-server-ts/src/application-engine/worker/application-worker-entry.ts; existing, modified)
- Now: catch → respondError(message) (154-156)
- After: enables source maps first thing; catch also writes the stack report to stderr
- Does not own: redaction (redactor), where stderr goes (supervisor)

Worker supervisor (…/runtime/application-worker-supervisor.ts; existing, modified)
- Now: pipes stderr to the log file (69-72)
- After: `start` takes the required `stderrEcho: Writable | null` and also writes each stderr chunk to it when it is not `null`
- Does not own: whether to echo (the host composition decides)

Host compositions (start-standalone-application-host.ts, studio-application-services.ts; existing, modified)
- After: the standalone host passes `workerStderrEcho: process.stderr`; Studio passes `null`. The input is required (no `?`) on `ApplicationPlatformBuildInput`, `ApplicationOrchestrationAssemblyInput`, the launcher's dependencies and `supervisor.start`, so no host gets the echo, or misses it, by leaving a field out
```

The CLI (`cli.ts`) and each `commands/*.ts` are thin entries. The commands decide the order of the steps (check, pack, archive) and own no mechanism.

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `cli.ts` switch | the commands | CLI dispatch | any step logic |
| `defineApplication` | backend SDK typing | Type capture (identity at runtime) | runtime checks |

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Resolving the project's TypeScript | DS-001, DS-004, DS-008 | type check, watch | `createRequire(<root>/package.json).resolve('typescript/bin/tsc')`; missing → error text | The project pins its own compiler | A devkit-bundled tsc would disagree with the editor |
| TS config bundling | DS-006 | config loader | esbuild bundle, temporary file, remove | `.ts` config with runtime imports (P4b) | Data URL breaks bare imports |
| Archive writing | DS-008 | release | `tar.create({ gzip, portable, cwd: packageRoot }, entries)`; checks | C-2 | A hand-rolled archive could pass links |
| Redaction | DS-005 | worker | existing text pass | secrets in stacks | — |
| `JsonSerialized` | DS-003 | frontend client types | Date→string, functions and undefined dropped, `toJSON` | wire is JSON | Results typed as `Date` would lie |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why Existing Holders Are Not Right |
| --- | --- | --- | --- | --- | --- |
| Building with maps | sourcemap, esbuild | devkit `package/` | `backend-builder.ts:53`, `frontend-builder.ts:71` | Extend | — |
| Pack for release | pack, assembler | devkit | `packApplicationProject` | Reuse | — |
| Archive format and unpack rule | tar, archive, unpack | server `src/distribution/`, devkit | `package-archive.ts` (unpack only, server-internal) | Reuse the library and the rule; new writer in devkit | The devkit cannot import the server; writing is a new operation |
| Manifest reading | application.json, readApplicationSourceManifest | devkit | `package-assembler.ts:28-42` | Reuse for id and name; the release reads the packed manifest and bundle for `requires` | — |
| Type check gate patterns | tsc, typecheck | `scripts/typecheck-gate/`, package scripts | repo gate (baseline machinery) | Not reused | That gate is for the monorepo's own packages (baselines). A developer project needs plain `tsc -b` |
| Config typing | defineApplicationDevkitConfig | devkit `index.ts:1-5` | `defineApplicationDevkitConfig`, `ApplicationDevkitConfig` | Reuse (`satisfies ApplicationDevkitConfig` in the starter) | — |
| Test context | fake context, test helper | SDK packages, server tests | none public | Create New (`./testing`) | — |
| Stderr to terminal | stdio inherit | devkit engine controller, supervisor | controller inherits engine stderr (A-05) | Reuse: echo into the engine's stderr | — |
| Watching | chokidar | devkit development | `application-project-watch.ts` | Reuse for application.json changes; tsc's own watch for types | Re-implementing incremental type watch would duplicate tsc |

## Main Domain Subject Naming Check

| Node / Subject | Current / Proposed Name | Natural? | Same Meaning Everywhere? | Naming Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| Generated types | application declarations / `ApplicationDeclarations` | Yes | Yes (new, GLOSSARY entry added) | "manifest types" | Use only "application declarations" |
| Command | `typecheck` | Yes | Yes (npm convention) | — | — |
| Command | `release` | Yes | Yes. It writes the package file and does not publish | Could be read as "publishes" | HELP and docs: "writes the package file to share; publishes nothing" |
| File | package file (GLOSSARY) | Yes | Yes | "zip", "bundle" | Docs use "package file" |
| Client type | `ApplicationClient<D>` | Yes | Yes | — | — |
| Constraint | `ApplicationBackendCalls` | Yes | Yes | — | — |
| Test helper | `createTestHandlerContext` | Yes | Yes | — | — |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners (`path:line`) | Verdict | Owner Chosen | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Config file name | `load-application-devkit-config.ts:10`; messages `standalone-development-session.ts:49`, `start.ts:30`; architecture test `:700-716,776` | One owner | the config loader's resolver; messages use `configPath`; the test accepts both names (test-side reader, not product) | Constant replaced by the resolver |
| 1 | "Type check when tsconfig exists" | typecheck, pack, release, dev watch | One owner | `project-type-check.ts` (`projectHasTypeCheck`, `resolveProjectTypeScript`), used by the watch | — |
| 1 | Declarations content | writer; editors; dev | One owner | writer | — |
| 1 | Source-map choice | pack command (flag), dev (on), release (off) | One owner per call site; the assembler only forwards the flag to the builders | commands decide, builders apply | — |
| 1 | C-2 layout rule | `application_listing.md` (contract); server unpack (reader); devkit writer (new) | Separate owners | Writer and reader sit in separate packages and processes. The contract doc is the one authority, and the devkit test proves the writer with the server's rule | — |
| 1 | Stack text | worker entry; redactor crash handler `:77-81` | Separate owners | The crash handler covers uncaught errors; the entry covers request errors. Both write through the same redacted stderr | — |
| 2 | (re-check of pass 1 verdicts) | — | — | Nothing new | — |

## Ownership Boundaries

- The devkit's commands are the only entry. The type check, the watch, the declarations writer and the release writers are internal modules that commands call. Nothing in `package/` calls the type check.
- The backend SDK is the only place apps see declared types. Contracts hold the parameterized shapes and mapping types, which apps cannot import under pnpm (summary of investigation: strict resolution).
- The worker entry is the only writer of request stacks. The supervisor decides nothing about content; the host composition decides the echo.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) It Encapsulates | Upstream Callers That Must Use The Boundary | Forbidden Bypass Shape | If Boundary API Is Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `runProjectTypeCheck` / `startProjectTypeCheckWatch` | TypeScript resolution, tsc spawn | commands, dev sessions | a command spawning `tsc` itself | extend the module |
| `loadApplicationDevkitConfig` | file resolution, TS bundling | everything reading config | reading `autobyteus-app.config.*` directly | add a function to the loader |
| `writeApplicationDeclarations` | rendering, compare-and-write | commands, sessions | another writer of `.autobyteus/types` | — |
| backend SDK exports | contracts' `M` parameters | apps | apps importing contracts | re-export from the SDK |
| `ApplicationWorkerSupervisor.start` | stderr piping | launcher | the launcher piping stderr itself | — |

## Dependency Rules

| From (Owner: Path Or Module) | To (Owner: Path Or Module) | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| devkit `commands/{typecheck,pack,release}.ts` | devkit `type-check/project-type-check.ts` | DS-001, DS-008 | Allowed |
| devkit `commands/create.ts` | devkit `type-check/application-declarations-writer.ts` | DS-009 | Allowed |
| devkit `type-check/project-type-check.ts` | devkit `type-check/application-declarations-writer.ts` | DS-001, DS-008 (DS-002) | Allowed |
| devkit `type-check/project-type-check-watch.ts` | devkit `type-check/project-type-check.ts` (rule, TypeScript resolution), `type-check/application-declarations-writer.ts` | DS-004 | Allowed |
| devkit `development/application-project-watch.ts` | devkit `config/load-application-devkit-config.ts` (`resolveApplicationDevkitConfigCandidatePaths`, `loadApplicationDevkitConfig`) | DS-004, DS-006 | Allowed (replaces today's `resolveApplicationDevkitConfigPath` import) |
| devkit `type-check/*` | devkit `commands/*`, `development/*`, `package/*` | — | Forbidden (keeps `type-check/` a leaf; FU-003's cycles are not extended) |
| devkit `development/*-development-session.ts` | `type-check/project-type-check-watch.ts`; `type-check/application-declarations-writer.ts` (every watched change) | DS-004 | Allowed |
| devkit `commands/release.ts` | `release/package-file-writer.ts`, `release/listing-entry.ts`, `package/package-assembler.ts` | DS-008 | Allowed |
| devkit `release/*` | `tar` (npm, same major as the server) | DS-008 | Allowed |
| devkit `package/*` | `type-check/*` | — | Forbidden (dev must not block on types) |
| devkit `config/load-application-devkit-config.ts` | `config/load-typescript-config-module.ts` → `esbuild` | DS-006 | Allowed |
| devkit anything | `autobyteus-server-ts` source | — | Forbidden (separate package; rule 9 engine entry only) |
| backend SDK `index.ts` | contracts | D-3 | Allowed (existing) |
| frontend SDK | contracts (`application-backend-calls.ts`) | DS-003 | Allowed (existing direction) |
| frontend SDK | backend SDK | — | Forbidden (structural constraint instead) |
| app `src/frontend/*` | app `src/backend/index.ts` | DS-003 | Allowed **type-only** (`import type`); a value import is forbidden (it would bundle the backend into the page) |
| app sources | `@autobyteus/application-devkit` | — | Forbidden (AFB-005); the root config file may `import type` from it |
| server `start-standalone-application-host.ts`, `studio-application-services.ts` → `build-application-platform-runtime.ts` → `create-application-orchestration-services.ts` → `application-engine-launcher.ts` → `application-worker-supervisor.ts` | (`workerStderrEcho: Writable \| null`, required at every step) | DS-005 | Allowed (constructor/call arguments; `Writable` is a type import) |

| Contract (Event, Message, Plugin Interface, Handler Key) | Owner: Path | Files That Import It | Spine And Step |
| --- | --- | --- | --- |
| Module augmentation `declare module "@autobyteus/application-backend-sdk" { interface ApplicationDeclarations }` | backend SDK `src/index.ts` | the generated file (devkit writer renders it) | DS-002 → D-3 |
| Package file layout C-2 | `application_listing.md` | devkit writer; server unpack | DS-008 |

- Collaborators: every new devkit module takes `projectRoot` (and, for release, the version and the paths) as call arguments. The stderr echo is a required constructor or call argument from each host's composition root (`process.stderr` or `null`), never an optional field. No process-wide binding, registry or singleton is added.

## Interface Boundary Mapping

| Interface / API / Query / Command / Method | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-app typecheck [--project-root]` | project | declarations + one type check | path | Exit 1 on errors, missing tsconfig, missing TypeScript |
| `autobyteus-app pack [--project-root] [--out] [--source-maps]` | project | declarations, type check when tsconfig, pack | path | `--source-maps`: inline maps (DEC-003 opt-in) |
| `autobyteus-app release [--project-root]` | project | version, declarations, type check, pack, file, entry | path | Publishes nothing |
| `autobyteus-app dev` (unchanged flags) | session | + watch, + maps | — | |
| `writeApplicationDeclarations(projectRoot)` | project | derived file | path | Returns whether it wrote |
| `packApplicationProject({ projectRoot, …, sourceMaps? })` | package | pack | path | Public export; `sourceMaps` optional, default `false` |
| `resolveApplicationDevkitConfigCandidatePaths(projectRoot)` | config files | both candidate paths | path | For the watcher |
| `runProjectTypeCheck(projectRoot)` | project | declarations, then one `tsc -b` | path | Returns `'checked'` or `'no-tsconfig'`; throws on failure |
| `startProjectTypeCheckWatch(projectRoot)` | project | declarations, then watch child | path | `{ close() }` or `null` |
| `writePackageFile({ packageRoot, filePath })` | package file | archive and checks | paths | Returns `{ filePath, bytes, sha256 }` |
| `buildListingEntry({ packageRoot, version, fileName, sha256 })` | entry | entry object and notes | — | |
| `ApplicationWorkerSupervisor.start({ …, stderrEcho })` | worker | echo | `Writable \| null` (required) | |
| `createTestHandlerContext(parts)` | test context | partial context | — | |

What each new interface adds beyond forwarding: `writePackageFile` holds the C-2 checks; `buildListingEntry` holds the entry rules; the type-check modules hold the run-or-skip rule and the TypeScript resolution; `ApplicationBackendCalls` is a structural constraint that removes a dependency on the backend SDK. None of them only forwards.

## Interface Boundary Check

| Interface | Responsibility Is Singular? | Identity Shape Is Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| All above | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Subsystem / Capability Area | Owns Which Concerns | Related Spine ID(s) | Governing Owner(s) Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| devkit `type-check/` | type check, watch, declarations | DS-001, DS-002, DS-004 | commands, sessions | Create New | one concern area |
| devkit `release/` | package file, listing entry | DS-008 | release command | Create New | |
| devkit `config/` | config files incl. `.ts` | DS-006 | all | Extend | |
| devkit `package/` | builders with maps | DS-001, DS-004 | assembler | Extend | |
| devkit `development/` | sessions | DS-004 | — | Extend | |
| contracts | type shapes, mapping types | DS-003, D-3 | SDKs | Extend | 2 new files |
| backend SDK | declarations, `./testing` | D-3, DS-007 | apps | Extend | |
| frontend SDK | typed client | DS-003 | apps | Extend | |
| server application-engine | stack report, echo | DS-005 | hosts | Extend | |

## Draft File Responsibility Mapping

See Final File Responsibility Mapping. The draft placed the type check inside `packApplicationProject`. A-02 moved it out, because `dev` uses the assembler and must not block.

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| tsconfig base options (starter, three apps) | `tsconfig.base.json` per project | each project | Each project is standalone (published starter) | Yes | Yes | a repo-wide shared tsconfig that the starter cannot have |
| "Project has a type check" rule | `type-check/project-type-check.ts` | devkit | 4 callers | Yes | Yes | a general process runner |
| Call input/result extraction | contracts `application-backend-calls.ts` | contracts | frontend client and type tests | Yes | Yes | a runtime helper |

## Shared Structure Tightness Check

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Parallel / Overlapping Representation Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `ApplicationDeclarations.manifest` | Yes (a verbatim subset of application.json) | Yes (only `agentTools`, `configurationFields`) | Low | — |
| `ApplicationBackendCalls` | Yes | Yes | Low | — |
| Listing entry | Yes (frozen fields only; no `translations` printed) | Yes | Low | — |

## Final File Responsibility Mapping

See the Target Subsystem / Folder / File Mapping (one table, to avoid a second copy).

## Applied Patterns (If Any)

- TypeScript module augmentation of an empty interface (as Vue's `ComponentCustomProperties`, Astro's generated `.astro/types.d.ts`) for the declarations.
- Type-only import of the server definition for client typing (as tRPC and Hono RPC).
- `tsc -b` with solution-style root tsconfig (as Vite's TS templates).

## Target Subsystem / Folder / File Mapping

Paths relative to the worktree root. Contracts = `autobyteus-application-sdk-contracts`, BSDK = `autobyteus-application-backend-sdk`, FSDK = `autobyteus-application-frontend-sdk`, DK = `autobyteus-application-devkit`, S = `autobyteus-server-ts`.

| Path | Kind | Change | Owner / Boundary | Responsibility | Why It Belongs Here | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Contracts `src/index.ts` | File | Modify | contracts | Handler types become method-bivariant with `input: unknown`, without `<TInput,TResult>`. `ApplicationHandlerContext<M>`, `ApplicationAgentToolContext<M>`, `ApplicationAgentToolHandler<M, N>`, `ApplicationAgentToolHandlerMap<M>`, `ApplicationBackendDefinition<M>` get `M` with the untyped default. Re-exports the 2 new files | The definition types live here | runtime code | old generics (removed) |
| Contracts `src/application-configuration.ts` | File | Modify | contracts | `ApplicationConfigurationSnapshot<M>`, `ApplicationConfiguration<M>` (values by declared key, secret keys) | Configuration types live here | — | — |
| Contracts `src/application-declared-types.ts` | File | Add | contracts | `ApplicationDeclaredManifest` (what `M` may be), schema→type (`ApplicationAgentToolInputOf`), `ApplicationDeclaredAgentToolInputs<M>`, `ApplicationDeclaredConfigurationValues<M>`, `ApplicationDeclaredSecretKey<M>` | Next to the schema and field types it maps | augmentation (backend SDK) | — |
| Contracts `src/application-backend-calls.ts` | File | Add | contracts | `JsonSerialized<T>`, `ApplicationBackendCalls`, call input/args/result types | Shared by the frontend SDK, independent of it | runtime | — |
| Contracts `README.md` | File | Modify | docs | Type list | — | — | — |
| Contracts `src/*` (other) | Files | Keep | | | | | |
| BSDK `src/index.ts` | File | Modify | backend SDK | `interface ApplicationDeclarations {}`, resolution of `M`, exported resolved types, `defineApplication<D>(d: D & NoUndeclaredAgentTools<D>): D` | The module apps augment | runtime change (identity stays) | — |
| BSDK `src/testing.ts` | File | Add | backend SDK | `createTestHandlerContext` | `./testing` entry, kept out of `.` so a bundle never includes it | — | — |
| BSDK `package.json` | File | Modify | | `exports["./testing"]`. `test` builds its workspace dependencies first (`pnpm --filter @autobyteus/application-backend-sdk... run build`), runs vitest, then two type-test programs | — | — | — |
| BSDK `tsconfig.type-tests.json`, `tsconfig.type-tests-declared.json`, `tests/untyped-definition.type-test.ts`, `tests/declared-definition.type-test.ts`, `tests/declared-fixture.d.ts`, `tests/create-test-handler-context.test.ts` | Files | Add | tests | Untyped default = today (UC-007). Declared: AC-009 cases. Test context | Augmentation is program-wide, hence two programs | — | — |
| BSDK `README.md` | File | Modify | docs | Typed inputs (not validated: DEC-004), declarations, testing | — | — | — |
| FSDK `src/application-client.ts` | File | Modify | frontend SDK | `ApplicationBackendClient<D>`, `ApplicationClient<D extends ApplicationBackendCalls = ApplicationBackendCalls>`. `query`/`command` declared as methods. The runtime body is unchanged | The client type lives here | runtime change | `ReturnType<…>`-only type |
| FSDK `src/application-startup/application-startup-types.ts` | File | Modify | | `ApplicationBootstrappedContext<D>`, `StartApplicationOptions<D>` | — | — | — |
| FSDK `src/application-startup/application-startup-coordinator.ts` | File | Modify | | `startApplication<D>` signature only | — | — | — |
| FSDK `src/computer-screen.ts` | File | Modify | | Accepts any `ApplicationClient<D>` | — | — | — |
| FSDK `src/index.ts` | File | Modify | | Export `ApplicationBackendClient`, `ApplicationBackendCalls`, `JsonSerialized` | — | — | — |
| FSDK `tests/typed-backend-calls.type-test.ts`, `tsconfig.type-tests.json` | Files | Add / Modify | tests | AC-002 cases. Untyped default. Typed client accepted by the computer screen (and the agent chat after 789) | — | — | — |
| FSDK `package.json` | File | Modify | | `test` builds its workspace dependencies first (rule 12) | — | — | — |
| FSDK `README.md` | File | Modify | docs | Typed client | — | — | — |
| DK `src/cli.ts` | File | Modify | CLI | `typecheck`, `release`, HELP, `pack --source-maps` | — | logic | — |
| DK `src/commands/typecheck.ts` | File | Add | command | calls `runProjectTypeCheck`; refuses without tsconfig | — | tsc spawning, declarations | — |
| DK `src/commands/release.ts` | File | Add | command | order of DS-008, printing | — | archive or entry logic | — |
| DK `src/commands/pack.ts` | File | Modify | command | `runProjectTypeCheck` when tsconfig, `--source-maps` | — | — | — |
| DK `src/commands/create.ts` | File | Modify | command | after materializing: write declarations; print next steps (`pnpm install`, `pnpm dev`) | — | — | — |
| DK `src/commands/start.ts` | File | Modify | | message names `configPath` (line 30) | — | — | — |
| DK `src/commands/dev.ts`, `config.ts`, `validate.ts`, `command-options.ts`, `config-format.ts`, `hidden-line-editor.ts` | Files | Keep | | | | | |
| DK `src/type-check/project-type-check.ts` | File | Add | type check | rule, TypeScript resolution, declarations refresh, one run | D-1 | watch | — |
| DK `src/type-check/project-type-check-watch.ts` | File | Add | watch | declarations refresh, child lifecycle, prefix (rule and resolution imported from `project-type-check.ts`) | D-1 | reload | — |
| DK `src/type-check/application-declarations-writer.ts` | File | Add | writer | DS-002 | D-3 | validation | — |
| DK `src/config/load-application-devkit-config.ts` | File | Modify | loader | `resolveApplicationDevkitConfigFile`, `resolveApplicationDevkitConfigCandidatePaths`, both names, `.ts` via the module below | D-6 | — | `APPLICATION_DEVKIT_CONFIG_FILE_NAME`, `resolveApplicationDevkitConfigPath` |
| DK `src/config/load-typescript-config-module.ts` | File | Add | loader | esbuild bundle to a temporary root file, import, remove | P4b | — | — |
| DK `src/config/application-devkit-config.ts` | File | Keep | | | | | |
| DK `src/development/application-project-watch.ts` | File | Modify | watch | Both candidate paths from `resolveApplicationDevkitConfigCandidatePaths` watched | DS-006 | — | — |
| DK `src/development/standalone-development-session.ts` | File | Modify | session | watch start (it refreshes the declarations) and close in `closeSession`; declarations refreshed on every watched change, not by comparing the changed path (CR-002); maps; message names `configPath` (line 49) | DS-004 | — | — |
| DK `src/development/studio-development-session.ts` | File | Modify | session | same (watch start and close, declarations refreshed on every watched change, maps) | DS-004 | — | — |
| DK `src/development/atomic-application-pack.ts` | File | Modify | | passes `sourceMaps: true` | — | — | — |
| DK `src/development/{application-development-project-state,development-browser-session,development-process-lifetime,studio-application-client}.ts` | Files | Keep | | | | | |
| DK `src/package/package-assembler.ts` | File | Modify | assembler | `sourceMaps?: boolean` input, default `false` (public export) | — | type check | — |
| DK `src/package/backend-builder.ts`, `frontend-builder.ts` | Files | Modify | builders | `sourcemap: sourceMaps ? 'inline' : false` | — | — | — |
| DK `src/package/{resource-copier,backend-bundle-manifest-writer}.ts` | Files | Keep | | | | | |
| DK `src/release/package-file-writer.ts` | File | Add | release | tar to temp, ≤100 MiB, files/folders only, rename, sha256 | D-8 | entry | — |
| DK `src/release/listing-entry.ts` | File | Add | release | entry fields, placeholders, icon rule | D-8 | archive | — |
| DK `src/engine/*`, `src/standalone/*`, `src/validation/*`, `src/paths/*` | Files | Keep | | | | | |
| DK `src/template/template-materializer.ts` | File | Keep | | `.ts` and `.json` already text templates (`:40-43`) | | | |
| DK `src/index.ts` | File | Keep | | | | | |
| DK `templates/basic/package.json` | File | Modify | starter | scripts `typecheck`, `build`, `test`, `release`, existing ones; devDeps `@types/node`, `vitest` | — | — | — |
| DK `templates/basic/autobyteus-app.config.mjs` | File | Remove | | | | | `autobyteus-app.config.ts` |
| DK `templates/basic/autobyteus-app.config.ts` | File | Add | starter | same settings, `satisfies ApplicationDevkitConfig` (type import) | — | runtime devkit import | — |
| DK `templates/basic/tsconfig.json`, `tsconfig.base.json`, `tsconfig.backend.json`, `tsconfig.frontend.json` | Files | Add | starter | D-1 layout | P1b | — | — |
| DK `templates/basic/src/backend/index.ts` | File | Modify | starter | a typed query and command example | — | — | — |
| DK `templates/basic/src/backend/index.test.ts` | File | Add | starter | example handler test with `createTestHandlerContext({ storage })` | AC-010 | — | — |
| DK `templates/basic/src/frontend/app.ts` | File | Modify | starter | `startApplication<typeof backend>` and a typed call | — | value import of backend | — |
| DK `templates/basic/README.md` | File | Modify | starter | commands, TS layout (the tsconfig keeps `noEmit`), release | — | — | — |
| DK `templates/basic/{application.json,gitignore,pnpm-workspace.yaml,src/frontend/{index.html,styles.css,icon.svg}}` | Files | Keep | | | | | |
| DK `package.json` | File | Modify | | dep `tar` (^7.5.22); `test` builds its workspace dependencies first (`pnpm --filter @autobyteus/application-devkit... run build`: contracts, frontend SDK, backend SDK, devkit; a library package's own `build` is `tsc`, so the `...` form is right here, unlike for an app) and runs the new test files | rule 12 | — | — |
| DK `tests/application-typecheck.test.mjs` | File | Add | tests | AC-001 (fixture starter: type errors in page, backend and shared code; `document` in backend), AC-003 (watch prints and clears), skip without tsconfig, missing TypeScript | — | — | — |
| DK `tests/application-release.test.mjs` | File | Add | tests | file name, sha256, entries (one `applications/<id>/`, files and folders only, no `..` or absolute path, read back with `tar.list`), refusals, entry fields. It does not copy the server's filter; AC-011's install through the server's real file-install path is API/E2E's proof | — | — | — |
| DK `tests/application-devkit.test.mjs` | File | Modify | tests | AC-007 (`.ts`/`.mjs`/both), AC-004 maps in dev and none in pack, `--source-maps`, AC-008 (0.2.0 source unchanged), declarations at create | — | — | — |
| DK `README.md` | File | Modify | docs | commands | — | — | — |
| S `src/application-engine/worker/application-worker-entry.ts` | File | Modify | worker | `process.setSourceMapsEnabled(true)` before anything loads. In the catch: `process.stderr.write("Application backend request <method> failed:\n" + stack + "\n")` | D-5 | content in the JSON answer | — |
| S `src/application-engine/worker/application-worker-output-redactor.ts` | File | Keep | | | | | |
| S `src/application-engine/runtime/application-worker-supervisor.ts` | File | Modify | supervisor | required `stderrEcho: Writable \| null` in `start` | D-5 | — | — |
| S `src/application-engine/services/application-engine-launcher.ts` | File | Modify | launcher | required dependency `workerStderrEcho: Writable \| null`, passed at `:128-133` | — | — | — |
| S `src/application-platform/runtime/create-application-orchestration-services.ts`, `build-application-platform-runtime.ts` | Files | Modify | runtime | required `workerStderrEcho: Writable \| null` on their inputs, passed through | — | — | — |
| S `tests/integration/application-backend/application-engine-test-runtime.ts` (`:25`), `tests/unit/application-agent-tools/application-agent-tool-worker-invoker.test.ts` (`:25`), `tests/unit/application-orchestration/application-run-control-service.test.ts` (`:245`), `tests/unit/application-platform/application-platform-runtime-isolation.test.ts` (`:105`, `:254`) | Files | Modify | tests | pass `workerStderrEcho: null` to the launcher or runtime builder they construct (A-18) | — | — | — |
| S `scripts/integration-test-prerequisites.mjs` | File | Keep | gate | Packs Brief Studio with `node <devkit>/dist/cli.js pack`; it now also writes the declarations and type-checks (Change Scope, derived consumers). Its steps already build what that check reads | — | — | — |
| S `applications/brief-studio/backend-src/index.ts`, `agent-tools/*` as compiled by server tests (`brief-agent-tool.test.ts`, `brief-artifact-startup-catchup.test.ts`) | Files | Keep (tests) | | Must compile under the untyped resolution (Change Scope) | | | |
| S `src/standalone-application-host/start-standalone-application-host.ts` | File | Modify | composition | `workerStderrEcho: process.stderr` | — | — | — |
| S `src/compositions/studio-application-services.ts` | File | Modify | composition | `workerStderrEcho: null` | — | — | — |
| S `tests/unit/application-engine/…supervisor….test.ts`, `…worker-entry….test.ts` | Files | Add/Modify | tests | echo; stack written and redacted; answer unchanged | — | — | — |
| S `tests/unit/application-backend/{brief-studio-renderer-semantic-artifacts,socratic-live-tutor-session,socratic-runtime-lifecycle,socratic-lesson-target-projection,socratic-live-tutor-renderer}.test.ts` | Files | Rename/Move | | | | | the apps' `frontend-src/*.test.ts` |
| S `typecheck-baseline.json` | File | Modify | gate | 5 entries removed (`pnpm typecheck:update-baseline`) | — | — | — |
| S `tests/architecture/application-framework-boundaries.test.ts` | File | Modify | test | reads `autobyteus-app.config.ts` or `.mjs` (`:700-716, 776`) | A-10 | — | — |
| S `docs/modules/application_listing.md` | File | Modify | docs | the "Produced from" sentence (`:67-68`) names `autobyteus-app release`. Contract text unchanged | — | contract change | — |
| S `docs/modules/applications.md` | File | Modify | docs | handler stacks: where they appear | — | — | — |
| `applications/brief-studio/frontend-src/{app,brief-studio-renderer,brief-studio-runtime}.js`, `generated/graphql-client.js` | Files | Rename/Move | app | → `.ts`, typed | REQ-007 | — | `.ts` files |
| `applications/brief-studio/frontend-src/brief-studio-renderer-semantic-artifacts.test.ts` | File | Add (moved) | app | moved test (jsdom by comment as today) | DEC-009 | — | — |
| `applications/brief-studio/{tsconfig.json,tsconfig.base.json,tsconfig.frontend.json}` | Files | Add | app | D-1 layout | — | — | — |
| `applications/brief-studio/tsconfig.backend.json` | File | Modify | app | extends base, includes `backend-src/**`, `.autobyteus/types` | the architecture test loads it (`:768`) | — | — |
| `applications/brief-studio/autobyteus-app.config.mjs` | File | Remove | | | | | `autobyteus-app.config.ts` (`entryPoint: "app.ts"`) |
| `applications/brief-studio/package.json` | File | Modify | app | Scripts written exactly like the starter's: `"typecheck": "autobyteus-app typecheck"`, `"test": "vitest run"`; `build`, `validate`, `dev`, `dev:studio`, `start` unchanged. No dependency build inside the scripts; their precondition is TESTING.md's order (AR-001, step 8). devDeps `vitest`, `jsdom`; `typecheck:backend` removed | The examples teach the starter's commands | `pnpm --filter <app>... run build` (it would run the app's own `build`) | `typecheck` |
| `applications/brief-studio/backend-src/agent-tools/get-brief-context.ts` | File | Modify | app | `ApplicationAgentToolHandler<'get_brief_context'>` (declared types) | — | — | — |
| `applications/socratic-math-teacher/frontend-src/{app,socratic-renderer,socratic-runtime,socratic-tutor-session}.js`, `generated/graphql-client.js` | Files | Rename/Move | app | → `.ts` | REQ-007 | — | `.ts` |
| `applications/socratic-math-teacher/frontend-src/*.test.ts` (4 moved) | Files | Add (moved) | app | moved tests | DEC-009 | — | — |
| `applications/socratic-math-teacher/{tsconfig*.json,autobyteus-app.config.*,package.json}` | Files | Add/Modify/Remove | app | as Brief Studio (same two scripts, same precondition) | — | — | — |
| `applications/computer-desk/src/backend/index.ts`, `src/frontend/app.ts` | Files | Modify | app | typed inputs, typed calls (no `textOf(unknown)`, no `as DeskEvent[]`) | REQ-007 | — | — |
| `applications/computer-desk/{tsconfig.json → layout, tsconfig.base/backend/frontend.json, autobyteus-app.config.ts, package.json}` | Files | Modify/Add/Remove | app | layout, `.ts` config, `"typecheck": "autobyteus-app typecheck"` (same precondition) | — | — | `.mjs` config |
| `applications/*/README.md` | Files | Modify | docs | commands | — | — | — |
| `scripts/application-sdk/verify-packed-packages.mjs` | File | Modify | gate | runs `typecheck`, `test`, `release` on the starter (npm, pnpm 10/11/latest); checks the release file name and that a type error fails `build` | AC-001, AC-010, AC-011 | — | — |
| `docs/custom-application-development.md` | File | Modify | docs | Compatibility-table row for the new SDK version (delivery, step 9); TypeScript section (layout, shared types, Node types, React/TSX `jsx: react-jsx`, inputs not validated, declarations, tests) and Release section | REQ-008 | — | hand `tar` instructions |
| `GLOSSARY.md` | File | Modify | docs | "Application declarations"; `release` (command) under Application package file | — | — | — |
| `pnpm-lock.yaml` | File | Modify | | tar, vitest, jsdom | — | — | — |
| DK `tests/application-config-terminal.test.mjs` | File | Modify | test | PTY driver (`PTY_DRIVER`, line 71): write a step's bytes only when it has `hex` or a non-empty `send`; doc comment of `runInTerminal` (lines 32-36): an empty `send` only waits (SR-008) | REQ-015, D-10 | changes to any case's steps or expectations; a blanket `except OSError` around step writes | — |

## Folder Boundary Check

| Path / Folder | Intended Structural Depth | Ownership Boundary Is Clear? | Mixed-Layer Or Over-Split Risk | Justification / Corrective Action |
| --- | --- | --- | --- | --- |
| DK `src/type-check/` | Off-Spine Concern | Yes | Low | 3 files, one concern |
| DK `src/release/` | Main-Line Domain-Control | Yes | Low | 2 files |
| DK `src/config/` | Off-Spine Concern | Yes | Low | + 1 file |
| BSDK `src/testing.ts` | Off-Spine Concern | Yes | Low | own export |

## Derived Layering (If Useful)

CLI → commands → (type-check | package | release | development) → esbuild / tar / project TypeScript. SDK types: contracts ← SDKs ← apps.

## Legacy Removal Policy (Mandatory)

- Obsolete paths in scope: the handler types' generics; the config-name constant; the examples' `.js` frontends, `.mjs` configs and `typecheck:backend` scripts; the five server-side copies of app tests; the hand-written `tar` instruction.
- Compatibility kept: `.mjs` config loading and the untyped type defaults. These are approved preserved behavior (UC-007, REQ-009, REQ-010), not a dual path for replaced behavior.

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `<TInput, TResult>` on `ApplicationQueryHandler` / `ApplicationCommandHandler` | Dead: no use in the repository (A-13); the definition fixes them to `unknown` | bivariant handler types | Public type clean cut, no runtime effect |
| `APPLICATION_DEVKIT_CONFIG_FILE_NAME` | one name no longer true | `resolveApplicationDevkitConfigFile` | Not exported from `index.ts` |
| Starter `autobyteus-app.config.mjs` | starter uses `.ts` | `autobyteus-app.config.ts` | |
| Examples' `.js` frontends, `.mjs` configs, `typecheck:backend` | TS end to end | `.ts` files, `typecheck` | |
| 5 server tests and baseline rows | tests follow the code (rule 11) | the apps' tests | |
| Guide's hand `tar` + checksum | | `release` | |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate Compatibility Mechanism | Why It Was Considered | Rejection Decision | Clean-Cut Replacement / Removal Plan |
| --- | --- | --- | --- |
| Keep `<TInput,TResult>` generics alongside | Published type names | Rejected | Removed; nothing uses them |
| A second typed client (`createTypedClient`) beside `ApplicationClient` | Avoid touching the client type | Rejected | One generic `ApplicationClient<D>` with today's default |
| Keep the five server tests importing `.js` copies | Avoid moving tests | Rejected | Tests move with the code |
| `pack --no-typecheck` escape flag | Speed | Rejected (not asked; `dev` is the fast loop) | — |
| Devkit-bundled TypeScript fallback | Projects without TypeScript | Rejected | The project's own TypeScript; a clear message |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why The Example Matters |
| --- | --- | --- | --- |
| Backend | `queries: { listLeads: async (input: { limit: number }, ctx) => … }` | `(input: unknown) => { const i = input as …}` | Typed input without casts (REQ-003) |
| Page | `import type backend from '../backend/index.js'; startApplication<typeof backend>({ … onBootstrapped: async ({ applicationClient }) => { const leads = await applicationClient.backend.query('listLeads', { limit: 5 }); } })` | `import backend from '../backend/index.js'` (value import) | A value import bundles the backend into the page |
| Tool handler | `agentToolHandlers: { save_note: async (input) => input.title.trim() … }` with `save_note` declared | a handler for an undeclared tool | Refused by `defineApplication` |
| Test | `await backend.queries.listLeads({ limit: 1 }, createTestHandlerContext({ storage }))` | a hand-built 8-member fake | AC-010 |
| tsconfig root | `{ "files": [], "references": [{ "path": "./tsconfig.backend.json" }, { "path": "./tsconfig.frontend.json" }] }` | one tsconfig with DOM and Node for everything | `document` in the backend must be an error |
| Release output | `Wrote dist/my-app-0.1.0.tar.gz (220 KB)` / `sha256 1ab3…` / entry JSON / "Replace <publisher> and packageUrl, then attach the file to a release" | printing the entry with an invented publisher | Publisher and URL are the developer's |

Starter `tsconfig.frontend.json` (backend is analogous with `lib: ["ES2022"]`, include `src/backend/**/*.ts`, `autobyteus-app.config.ts`, `.autobyteus/types/*.d.ts`):

```json
{ "extends": "./tsconfig.base.json",
  "compilerOptions": { "lib": ["ES2022", "DOM", "DOM.Iterable"], "types": ["node"],
    "tsBuildInfoFile": "node_modules/.tmp/tsconfig.frontend.tsbuildinfo" },
  "include": ["src/frontend/**/*.ts", ".autobyteus/types/*.d.ts"] }
```

`types: ["node"]` is in the frontend program because the type-only import of the backend pulls the backend's Node-typed files into it (P1). The cost: Node globals such as `process` are not flagged in page code. This is documented in the guide.

## Change / Refactor Sequence

0. Rebase on `personal` after autobyteus-789's SDK merge (DEC-005). Re-read 789's `application-client.ts`, contracts `index.ts` and the agent-chat entry. Every function that takes `ApplicationClient` must accept a typed client (extend the FSDK type test to cover it).
1. Contracts: new files, handler types, `M` parameters. Run the contracts build and test.
2. Backend SDK: declarations interface and resolution, `defineApplication`, `./testing`. Two type-test programs and the vitest test.
3. Frontend SDK: client generics, startup types, computer screen, type tests.
4. Devkit: config resolver and `.ts` loading (and the architecture test reader in the same commit); `type-check/`; `pack` / `typecheck`; builders and maps; sessions (watch, declarations); `release/` and command; `create`; template; tests.
5. Server: worker entry, supervisor echo, wiring through the launcher, the runtime builder and both compositions; tests.
6. Examples: layout, configs, TS conversion, typed calls, tests moved from the server, baseline updated.
7. verify-packed, docs, GLOSSARY.
8. Clean-clone proof (rule 12), in this order on a fresh clone:
   1. `pnpm install --frozen-lockfile`.
   2. Each changed package's `test` (contracts, frontend SDK, backend SDK, devkit). Each builds its own workspace dependencies first.
   3. The server's `typecheck` (its `pretypecheck` builds the shared packages), and `integration-test-prerequisites.mjs`.
   4. The example apps, with TESTING.md's in-repository applications precondition (A-17): build the devkit together with its workspace dependencies (`pnpm --filter "@autobyteus/application-devkit..." run build`), then `pnpm install --frozen-lockfile --offline` again, which links the `autobyteus-app` bin. Then `pnpm -C applications/<app> typecheck` and `pnpm -C applications/<app> test` for each of the three apps. The apps' scripts never build their own dependencies and never use the `<app>...` selector, which would run the app's own `build`.
   5. The SDK workflow's verify run on the ticket branch (it runs on a branch push that touches the SDK, A-11). Pushing that branch is delivery's step.

   No release workflow runs the example apps (A-11, A-17), so their precondition is a developer and validation step, which TESTING.md's row already describes. The API/E2E owner updates that row with `typecheck` and `test`.
9. Release (delivery, REQ-014, AC-012, DEC-010; RELEASE.md is the procedure, this list is only the order):
   1. After the merge into `personal`: an AutoByteus `v*` release that carries this ticket's host and SDK changes. The founder chooses beta or stable at verification; a beta is recommended and is enough for the SDK minimum.
   2. On a finalize branch: `pnpm application-sdk:version X.Y.Z` at the next SDK minor (0.3.0 if no SDK release comes before; when autobyteus-789's SDK changes are merged and unpublished, this one publication carries both). It sets the four versions, the starter's ranges and `MINIMUM_AUTOBYTEUS_VERSION` = the release from step 1. Add the compatibility-table row in `docs/custom-application-development.md` (§ Versions and compatibility).
   3. Merge, tag `application-sdk-vX.Y.Z`, push the tag, watch `verify` and `publish`.
   4. From the tagged commit, `pnpm application-sdk:verify-packed --registry` (it now also runs the starter's `typecheck`, `test` and `release`). Then AC-004 once on the released AutoByteus build: a handler error in `dev` shows its `.ts` line.
   The guide's handler-error section names the release from step 1 as the version that prints stacks.

SR-008 (test-only, D-10) is made with step 4 when that step is still open, or as its own commit before delivery; it does not depend on step 0.

## Key Tradeoffs

- **Type check in the commands, not the assembler.** `dev` must not block on types (REQ-005). The cost is that each command that should check calls `runProjectTypeCheck` (three do). That function refreshes the declarations itself, so a caller cannot check against stale declarations.
- **The project's own `tsc -b`.** It is the same compiler the editor uses, and incremental. The project must have `typescript` (the starter has it).
- **Generated declarations rather than schema inference from a JSON import.** A JSON import widens literals (`"string"` becomes `string`) and would need `resolveJsonModule` plus `const` assertions TypeScript cannot apply to JSON. A generated literal is exact (P2). The cost is a generated file, kept fresh by every command and by `dev`, and gitignored like Astro's.
- **Structural client constraint.** The frontend SDK stays independent of the backend SDK (P6).
- **Stack echo only in the standalone host.** That host's stderr is the developer's terminal. Studio's is the desktop's server log, where the worker log is the right place (DEC-008).
- **`release` prints, never publishes.** No credentials and no network; the listing and marketplace work is the separate ticket.

## Risks

- R-001: overlap with autobyteus-789 in `application-client.ts` and contracts `index.ts`. Mitigated by DEC-005 and step 0.
- R-002: typed inputs read as validated. Mitigated by the docs (DEC-004) and the backend SDK README.
- R-003 (new): `tsc -b --watch` costs CPU during `dev`. It is a separate process and does not delay reloads. Measure in AC-003. Accepted.
- R-004 (new): the declarations literal can be large for big schemas. TypeScript handles literal types of this size (P2 used nested arrays and enums). A schema feature the mapping does not know becomes `unknown` for that property, never an error.
- R-005 (new): `vitest` and `@types/node` make the starter's install larger. That is mainstream for TS projects and accepted.
- R-006 (new, AR-002): example backend code that server tests compile cannot use declared types, because the server program has no `.autobyteus/types`. Today only `get-brief-context.ts` is reached, and it ignores its input. Keep typed settings and tool-field reads out of the files those tests import, or move those tests into the app as DEC-009 does.
- R-007 (review residual): P3 measured `process.setSourceMapsEnabled` in plain Node 22. The desktop engine runs the worker under Electron in Node mode. AC-004's isolated engine run (a copy of a built AutoByteus) is the proof.
- R-008 (review residual, MP-001): a developer's own `tsconfig.json` without `noEmit` makes `tsc -b` write `.js` next to the sources. The starter sets `noEmit`, and the guide's TypeScript section says the project's tsconfig must keep it.

## Design Walk (Mandatory)

| Walk (UC ID, or check) | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 typecheck/build, errors in page, backend, shared; `document` in backend | Pass | — |
| UC-001 no tsconfig: `pack` skips; `typecheck` refuses; missing TypeScript: refusal | Pass | — |
| UC-002 typed input; typo, wrong field, missing input; Date → string | Pass | — |
| UC-003 type error in dev: shown, reload continues; fixed: cleared | Pass | — |
| UC-003 application.json edited in dev: declarations rewritten, watch rechecks; `.autobyteus/` ignored by the rebuild watcher (no loop) | Pass | — |
| UC-004 standalone dev: stack in terminal and log, `.ts` lines, redacted, answer unchanged | Pass | — |
| UC-004 Studio dev: worker log | Fixed | The first walk assumed the terminal for both hosts. Studio's engine is not the devkit's child. Recorded as DEC-008 |
| UC-004 `pack` without `--source-maps`: no maps | Pass | — |
| UC-005 examples typecheck and test; server type gate after converting to TS | Fixed | The walk found that the server gate would compile app TS as production code (A-09). The tests move (DEC-009) |
| UC-005 architecture test after `.ts` configs | Fixed | A-10: the test reads the `.mjs` name and would silently stop governing the template. It now accepts both |
| UC-006 `.ts`, `.mjs`, both, a `.ts` with a runtime import | Fixed | Runtime import through a data URL fails (P4b). The loader uses a temporary file |
| UC-008 declared tool and settings; undeclared key; schema edit followed | Pass | — |
| UC-009 example test passes; broken assertion fails; missing part named | Pass | — |
| UC-010 release; version `0.1`; type error; too large; link | Pass | — |
| UC-007 0.2.0 starter built by the new devkit | Pass | — |
| Overlap check settled | Pass | — |
| Every dependency used by a spine step | Pass | — |
| Change inventory covers the area; every removal has a replacement | Pass | — |
| SR-007, CR-001: UC-008, a declared setting with a `default` whose saved value no longer satisfies the declaration (app update changed options or limits) | Fixed | The first design typed it non-null from the declaration's shape. The host's reader answers `null` (A-19). Every declared non-secret value is now `\| null`; contracts comment, backend SDK README and the declared type test follow. Host unchanged (Scope Guardrail) |
| SR-007, CR-002: UC-003 with UC-008, `application.json` saved during a rebuild, then another file saved before it ends | Fixed | The session saw only the later path and skipped the declarations. They are now refreshed on every watched change |
| SR-008, FU-006: engine-config terminal cases on macOS; a case whose last step only waits for the final output | Fixed | The driver wrote `''` after the command exited and died on EIO (A-20). An empty `send` now writes nothing; cases that type keep writing, and a command that exits before reading typed input still fails |
| SR-006, UC-011: release after merge; refusal paths (no AutoByteus release yet → `application-sdk:version` refuses; failed workflow → RELEASE.md § Recovery) | Pass | Delivery step 9 added; no new owner, file structure or contract |
| SR-005, AR-001: UC-005 examples' `typecheck`/`test` from a fresh clone | Fixed | The scripts stay `autobyteus-app typecheck` and `vitest run`, like the starter's. Step 8 follows TESTING.md's order: build the devkit with its dependencies, re-install offline (links the bin), then run the apps. No `<app>...` selector |
| SR-005, AR-002: server tests compile Brief Studio's backend without declarations; integration prerequisites pack with a type check; `packApplicationProject` gains an input | Fixed | Untyped-resolution invariant stated; prerequisites kept with reason; `sourceMaps?` optional, default `false` |
| SR-005, AR-003: edges and required echo | Fixed | `create → writer` (DS-009), `type-check-watch → type-check`, `type-check → writer`, `project watch → resolveApplicationDevkitConfigCandidatePaths` listed; `workerStderrEcho: Writable \| null` required at every step; five test builders listed as Modify |
| SR-005, AR-004: DS-005 attachment, `start`, Studio-installed apps; UC-009 spine | Fixed | DS-005 attaches at the worker entry's catch in every host; `start` path drawn; DS-007 owned by `createTestHandlerContext` |
| SR-005, review suggestion: declarations refreshed in three commands and two sessions | Fixed | `runProjectTypeCheck` and `startProjectTypeCheckWatch` refresh the declarations themselves; the only other callers are `create` and the dev sessions' `application.json` change |

## Guidance For Implementation

- Reproduction to start from: `evidence/probe-app/` (E-02, E-04, E-05, E-07) and `evidence/dev-rebuild-after-type-error.log` (E-09). Each must turn green: type errors fail `build` and show in `dev`; typed inputs compile; the stack names `pricing.ts:6`. The prototypes in `evidence/design-prototype/` (P1–P7) hold working type shapes to start from.
- Run probes and engines only in scratch folders and isolated engine copies (TESTING rules 2 and 13). Never use the founder's AutoByteus or `~/.autobyteus`.
- Keep the SDK runtime byte-identical apart from `./testing`. The contracts' constants must not change (QR-001: diff them).
- Use `import type` for every SDK type import in the starter and the examples (`verbatimModuleSyntax`).
- The declarations writer renders `JSON.stringify` of the picked members. Write the file only when the content differs.
- The `.ts` config temporary file is `<root>/.autobyteus-app.config.<uuid>.mjs`, removed in `finally`. It is not under a watched path.
- In the worker catch, write the stack for errors thrown by `runtime.*` calls, then answer. Do not change `respondError`.
- `release`: refuse before packing when the version is not `x.y.z`. Write the archive to `dist/.<file>.partial`, check its size and entry types, then rename.
- Settings: the declared value types are `<type> | null` for every non-secret field. The guide's settings section shows the null check (`values.region ?? "eu"`) and says why: a saved value that no longer fits the declaration is read as `null` (A-19). Fix the contracts comment at `application-declared-types.ts:68`, the backend SDK README line on defaults and `tests/declared-definition.type-test.ts:48`, and add a type test case: a field with a `default` is `| null`.
- GLOSSARY: add "Application declarations". Name `release` under "Application package file".
- Docs: the guide's handler-error section names the AutoByteus version from which `dev` and `start` print stacks (the release that carries the worker change). The devkit and AutoByteus ship separately (DESIGN rule 9, third exception); older AutoByteus versions show the message only, as today.
- The devkit release test reads the archive back with `tar.list` and checks the C-2 rules. It does not copy the server's filter. AC-011's proof installs the produced file through a running isolated AutoByteus.
- TESTING.md's SDK row and in-repository application row belong to API/E2E; tell them the new commands.
- npm publication and the AutoByteus release: only on the founder's word (Task).
