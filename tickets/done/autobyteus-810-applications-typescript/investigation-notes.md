# Investigation Notes — autobyteus-810 Applications in TypeScript

## Investigation Meta

- Package identifier: `autobyteus-810-applications-typescript`
- Request / ticket: Project Task `autobyteus-810` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), from `/project_task_manager`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript`
- Repository mode: `Git`
- Task worktree / branch: the path above, branch `codex/autobyteus-810-applications-typescript`
- Resolved base remote / branch / revision: `origin/personal` @ `a8d348cd22` (fetched 2026-12-12)
- Finalization target remote / branch: `origin/personal` (the founder decided to build, SR-002; push and merge by delivery, npm publication and AutoByteus release on the founder's word)
- Bootstrap result: worktree created; ticket folder `tickets/in-progress/autobyteus-810-applications-typescript/`
- Bootstrap blocker: None
- Current solution revision ID: `SR-007`
- Authorities read (2026-12-12): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`, `references/handoff.md`, `references/project-documents.md`; repository `AGENTS.md`, `TESTING.md` (rules 1, 2, 13; SDK and in-repository application rows), `DESIGN.md` (read in full again at the design reading gate, 2026-12-12); design gate: `references/design-principles.md` (in full), `references/design-examples.md` (headings)
- Investigation status: Complete (report SR-001; architecture investigation and prototypes P1–P7 for SR-004, section Architecture Investigation below).

## Initial Request And Clarifications

- Original request (founder, 2026-12-12, verbatim in the Task): "What do we need to do in order to support that the vertical AI application able to use a TypeScript? Currently, I feel like it's still using JS or something. What do we need to do? Because a lot of times, the user want to use TypeScript."
- Clarifications received: PM note (2026-12-12): autobyteus-789 (Lead Radar) changes the same SDK (a chat panel, UC-015); say how a recommendation touching SDK types or the devkit fits with it so the founder decides once.
- User-supplied constraints: investigate and report only; scratch folder with the published devkit; isolated instances, never the founder's nodes or data; no npm publication, release or shared-branch push without the founder's word; one ticket for all of TypeScript for applications.
- Initial ambiguity: what "still JS" means in practice. Resolved by reproduction (below).

## Product And Domain Understanding

- Product area: building custom (vertical AI) applications for AutoByteus with the published `@autobyteus/application-*` packages (devkit CLI `autobyteus-app`, frontend SDK, backend SDK, shared contracts), version 0.2.0 (npm `latest`, checked 2026-12-12).
- Actors: an application developer (outside the repository, with npm or pnpm and an editor); the AutoByteus host that runs the built package (JavaScript only: `ui/app.js`, `backend/dist/entry.mjs`).
- Terminology: *starter* = the project `autobyteus-app create` makes; *pack* = `autobyteus-app pack` (`build` script); *host* = the AutoByteus engine running the package (standalone `dev`/`start`, or Studio).

## Source Log

| Date | Type | Source / Command | Why | Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-12 | Command | `npm view @autobyteus/application-devkit versions dist-tags` | Which version is published | 0.1.2–0.1.4, 0.2.0; `latest` = 0.2.0 | — |
| 2026-12-12 | Command | `npx --package @autobyteus/application-devkit@0.2.0 autobyteus-app create ts-probe …` in `/tmp/ab810`, `pnpm install` (Node 22.23.1, pnpm 10.28.2) | Real starter from the published devkit | Created; files: `application.json`, `autobyteus-app.config.mjs`, `package.json`, `pnpm-workspace.yaml`, `src/frontend/{app.ts,index.html,styles.css,icon.svg}`, `src/backend/index.ts`. **No `tsconfig.json`, no `@types/node`, no `typecheck` script** | E-01 |
| 2026-12-12 | Code | `autobyteus-application-devkit/templates/basic/*` (repo) | Template = published starter | Identical content; scripts `build, validate, dev, dev:studio, start` | — |
| 2026-12-12 | Code | `autobyteus-application-devkit/src/package/{backend,frontend}-builder.ts` | How TS is built | esbuild `bundle`, `sourcemap: false`, `logLevel: 'silent'`, no type check; frontend copies non-TS files and bundles `entryPoint` to `ui/app.js` | E-02, E-07 |
| 2026-12-12 | Code | `autobyteus-application-devkit/src/config/load-application-devkit-config.ts:10` | Config file format | Name hard-coded to `autobyteus-app.config.mjs` | E-10 |
| 2026-12-12 | Contract | Published `.d.ts` of contracts/backend/frontend 0.2.0 (in the scratch `node_modules`) | Are calls typed end to end | See Relevant Technical Facts | E-04..E-06 |
| 2026-12-12 | Code | `applications/{brief-studio,socratic-math-teacher,computer-desk}` | What examples teach | Brief Studio and Socratic: backend TS (`typecheck:backend`, backend-only tsconfig), **frontend JavaScript** (4 and 5 `.js` files, a hand-written `generated/graphql-client.js`); Computer Desk: all TS, one tsconfig, `typecheck`; it reads input as `unknown` (`textOf(input: unknown, …)`) and casts results (`as DeskEvent[]`) | E-11 |
| 2026-12-12 | Doc | `docs/custom-application-development.md` (647 lines), the four package READMEs | What docs teach | Code samples are `ts` (3 in the guide, 3 backend README, 1 frontend README); the layout lists `app.ts`/`index.ts`. **No mention of tsconfig, type checking, `@types/node`, TSX or testing** | E-12 |
| 2026-12-12 | Code | `autobyteus-server-ts/src/application-engine/worker/application-worker-entry.ts:62-68`, `application-worker-output-redactor.ts:77-81`, `runtime/application-worker-supervisor.ts:60` | What a handler error shows | A handler error is answered as `{ error: { message } }`; the stack is not written anywhere; only uncaught errors print `error.stack` to stderr; the worker is spawned with `process.execPath` and no source-map flag | E-08 |
| 2026-12-12 | Doc | autobyteus-789 `requirements-doc.md` (UC-015, REQ-018..022) and `design-spec.md` (sections D, file table lines 715–719, 819, 864) | Overlap with the chat panel | 789 adds `@autobyteus/application-frontend-sdk/agent-chat`, changes `application-client.ts`, `application-client-transport.ts`, contracts `index.ts`, and cuts the frontend SDK contract 6 → 7 at a new SDK minor version, published with an AutoByteus release on the founder's word | Report §6 |
| 2026-12-12 | Other | `get_project_task autobyteus-787` | SDK cleanup overlap | `TASK_READ_OUT_OF_SCOPE` (only 810 is readable); overlap stated as unknown in the report | U-002 |

## Runtime, Probe, Or Reproduction Findings

All in `/tmp/ab810` (scratch), engine = a copy of the released AutoByteus 1.5.16-beta.5 (`ditto /Applications/AutoByteus.app /tmp/ab810/engine/…`, TESTING Rule 13), data in the scratch project's `.autobyteus/`. The founder's running AutoByteus and its data were not touched. Probe sources, logs and scripts are copied to `evidence/`.

| ID | Method / Command | Scenario | Observation | Established | Implication |
| --- | --- | --- | --- | --- | --- |
| E-01 | `npx tsc --noEmit` in the fresh starter | A developer types the usual command | Prints tsc's help, exit 0: there is no project to check | Reproduced | Nothing checks types from the command line |
| E-02 | Appended `const x: number = "not a number"` to `src/backend/index.ts` and `const y: string = 42` to `app.ts`; `pnpm build`; `pnpm validate --target package` | Type errors in both halves | `build` exit 0, "Generated importable package"; `validate`: "Package is valid" | Reproduced | Type errors ship |
| E-03 | Added a strict tsconfig (`evidence/probe-app/tsconfig.strict-probe.json`: ES2022, Bundler resolution, `strict`, DOM libs, `skipLibCheck: false`); `npx tsc -p .` on the unmodified starter | Does the SDK survive strict checking | exit 0, no errors, also inside the SDK `.d.ts` | Reproduced | The SDK types are sound; only setup is missing |
| E-04 | Backend `getNote: async (input: GetNoteInput) => …`, `addNote: async (input: AddNoteInput, context) => …` (`evidence/probe-app/backend-typed-inputs.ts`) | A developer declares the input type of a query/command | **TS2322**: `Type '(input: GetNoteInput) => Promise<Note \| null>' is not assignable to type 'ApplicationQueryHandler<unknown, unknown>'` (same for the command) | Reproduced | Under `strict` a handler cannot declare its input; the developer must take `unknown` and cast (as Computer Desk does) |
| E-05 | Frontend `await applicationClient.backend.query('listNotez')`, `backend.command('addNote', { titel: 'oops' })`, `const notes = await backend.query('listNotes')` | Calling the own backend from the page | No error for the misspelled name or wrong input; `notes` is `unknown`; a cast `as Note[]` is needed | Reproduced | The page↔backend call is not typed (`query(queryName: string, input?: unknown): Promise<unknown>`) |
| E-06 | `evidence/probe-app/src/probe/{typed-client.ts,backend-def.ts,frontend-use.ts}`: a type-only layer over the 0.2.0 client keyed by `typeof backend`, results mapped through a JSON type | Is end-to-end typing feasible without runtime change | `tsc` exit 0 with three `@ts-expect-error` lines satisfied: misspelled query name, wrong input field, missing input are caught; a `Date` field arrives typed as `string` | Reproduced (type level) | Feasible as a type-only SDK change; needs handler inputs to be declarable (E-04) |
| E-07 | Backend throws in `src/backend/pricing.ts:6`; `autobyteus-app start --port 47910`; `POST /_autobyteus/backend/queries/price` | A runtime error in a TS handler | Caller gets `{"detail":"unknown sku: zzz"}`; worker log has only `{"error":{"message":"unknown sku: zzz"}}`; the host log nothing. Calling the bundle directly: stack `entry.mjs:8:11`; the same bundle built with `--sourcemap=inline` and run with `node --enable-source-maps`: `pricing.ts:6:11`, `index.ts:9:14` | Reproduced + Measured | No stack reaches the developer; if it did, it would point into generated JS. Fix needs devkit (source maps) and host (enable maps, print stack) |
| E-08 | Read worker entry/redactor (Source Log) | Why no stack | `respondError(id, message)` sends the message only | Read | Host change required for E-07 |
| E-09 | `autobyteus-app dev --no-open --port 47911`, then inserted `const wrong: number = "type error in dev"` into the backend | The dev loop with a type error | "Application source changed: src/backend/index.ts", the whole engine restarts (≈200 log lines), the app serves `{"result":{"sku":"a","price":1}}`; no type error shown; `tsc -p .` reports TS2322 | Reproduced | `dev` never shows type errors (`evidence/dev-rebuild-after-type-error.log`) |
| E-10 | Read loader | Config in TS | Only `autobyteus-app.config.mjs` is loaded; it carries a JSDoc `@type` so editors complete it | Read | Small gap; Node ≥ 22.18 can import a `.ts` config natively (type stripping) |
| E-11 | React 19 TSX: `src/frontend/app.tsx`, `entryPoint: 'app.tsx'` | A developer uses React + TSX | With `"jsx": "react-jsx"` in tsconfig: tsc exit 0, build OK, `ui/app.js` uses `jsx-runtime`. **Without a tsconfig `jsx` setting: build succeeds but emits `React.createElement(App …)` with no `React` import** (would fail in the browser with `React is not defined`; inferred, not run in a browser); tsc says TS17004. The bundle is React's development build, 1.26 MB, unminified | Reproduced (build output inspected) | TSX works once a tsconfig sets `jsx`; a starter tsconfig and a docs section prevent the silent failure. Bundle size: FU-001 |
| E-12 | `node tsserver-probe.mjs …` (TypeScript language server, as VS Code uses) on the starter without tsconfig plus a type error | What the editor shows | Project `inferredProject1*` (non-strict defaults); reports `TS2322` at the error line | Reproduced | The editor shows plain errors with loose settings; the command line, build, validate and dev show none: editor and command disagree |
| E-13 | Read `application-agent-tools.d.ts`, `application-configuration.d.ts` | Agent tools and settings | Tool handler input `Readonly<Record<string, unknown>>`; the tool's input schema lives in `application.json`, the handler in TS, with no link; `context.configuration.read()` values are not typed by the declared `configurationFields` | Read | Gap G6 |
| E-14 | Read SDK packages and docs | Testing an application | No test script, runner, example test or fake `ApplicationHandlerContext` helper (the context has 8 members; `agentExecution` alone 10 functions) | Read | Gap G8 |

- Temporary diagnostics: None in the repository. Scratch only (`/tmp/ab810`); the 1.2 GB engine copy was deleted after the probes; the hosts were stopped (no `ab810` process remains).
- Reproduction for implementation to start from: `evidence/probe-app/` (E-02, E-04, E-05, E-06, E-07) with `evidence/call-price.mjs` and `evidence/tsserver-probe.mjs`.

## Architecture Investigation (SR-004)

After approval (SR-003). Prototypes ran in `/tmp/ab810` (scratch: a starter from the published devkit 0.2.0, TypeScript 5.9.3, esbuild 0.27, vitest 3.2.7, `tar` 7.5.22, Node 22.23.1); copies are in `evidence/design-prototype/` (README lists P1–P5). No engine was started for the design; the founder's AutoByteus and data were not touched.

| ID | Method / Source | Observation | Design use |
| --- | --- | --- | --- |
| P1 | `tsc -b` on `design-prototype/sdk/*`, `src/*` | Method-bivariant handler types keep a declared input, undeclared stays `unknown`; page calls typed by name, input, JSON result; untyped default = today; all `@ts-expect-error` satisfied | D-2 |
| P1b | tsserver on the 4-file tsconfig layout | Backend, frontend and test files map to the right project; `document` in backend is an error | D-1 |
| P2 | `declared-types-sdk/index.d.ts` + generated `.autobyteus-types/*.d.ts` | Augmentation types tool inputs (required, optional, enum, array) and settings (default → non-null, choice → union, multiChoice, secret keys); undeclared tool handler refused; without the file untyped | D-3 |
| P3 | `p3-worker.mjs` | `process.setSourceMapsEnabled(true)` maps a bundle stack to `pricing.ts:6` | D-5 |
| P4 | `p4-load.mjs` | `.ts` config with a type import loads via esbuild + data URL | D-6 |
| P4b | `p4b-load-runtime-import.mjs` | With a runtime import (`defineApplicationDevkitConfig`) the data URL fails `ERR_UNSUPPORTED_RESOLVE_REQUEST`; a temporary `.mjs` in the project root loads `{"dev":{"port":47920}}` | D-6: temporary file |
| P5 | vitest on `src/backend/index.test.ts` | 2 passed; missing context part fails by name | D-7 |
| P6 | `p6-typed-client-with-declarations/` | A typed client over a backend using declared settings and tool types compiles (exit 0) through a structural `ApplicationBackendCalls` constraint; without the declarations file: 3 expected untyped errors | D-2/D-3 together |
| P7 | `p7-release-archive.mjs` | `tar.create({gzip, portable})` of the pack output: unpacked by a verbatim copy of the server's filter (`package-archive.ts:4-43`) with nothing refused; `applications/ts-probe` only; sha256 equals `shasum -a 256` | D-8 |
| A-01 | `backend-builder.ts:53-65`, `frontend-builder.ts:71-82` | `sourcemap: false` | Builders take a flag |
| A-02 | `package-assembler.ts:61-102`, `commands/pack.ts`, `atomic-application-pack.ts:17-21` | `pack` and `dev` share the assembler | Type check in commands, not assembler |
| A-03 | `standalone-development-session.ts:44-89`, `application-project-watch.ts:14-48` | Watches application.json, config, source dirs; ignores `.autobyteus/`, `node_modules`, `dist` | Watch + declarations on change; no rebuild loop |
| A-04 | `load-application-devkit-config.ts:10-33`; messages `standalone-development-session.ts:49`, `commands/start.ts:30` | One hard-coded `.mjs` name | One resolver |
| A-05 | devkit `engine/autobyteus-engine-controller.ts:117`; server `application-worker-supervisor.ts:58-72` | Engine stderr is inherited by the devkit (the terminal); worker stderr goes to a log file only | Echo worker stderr in the standalone host |
| A-06 | `application-engine-launcher.ts:36-46,128-133`; `create-application-orchestration-services.ts:239-248`; `build-application-platform-runtime.ts:62-90`; callers `start-standalone-application-host.ts:286`, `studio-application-services.ts:39` | One supervisor creation point; both hosts build through one runtime builder | Explicit `workerStderrEcho` input |
| A-07 | `application-worker-output-redactor.ts:35-41,77-94` | stderr writes pass the text redaction; crash handler prints uncaught stacks | Stack writes are redacted |
| A-08 | `autobyteus-server-ts/docs/modules/application_listing.md:26-68`; DESIGN rule 9 (fourth exception) | Entry fields and C-2 frozen; "Produced from pack output: `tar -C dist/importable-package -czf <id>-<version>.tar.gz .`" | `release` follows C-2 and frozen fields only |
| A-09 | `applications/{brief-studio,socratic-math-teacher}/frontend-src/*.js`; server tests `brief-studio-renderer-semantic-artifacts`, `socratic-live-tutor-session`, `socratic-runtime-lifecycle`, `socratic-lesson-target-projection`, `socratic-live-tutor-renderer` import them (3 with `@vitest-environment jsdom`); `typecheck-baseline.json:201-206`; server `tsconfig.json` `types: ["node"]`, no DOM; `scripts/typecheck.mjs` treats non-`tests/` files as production | Converting to `.ts` puts app files into the server gate as production code | DEC-009: tests move into the apps |
| A-10 | `tests/architecture/application-framework-boundaries.test.ts:671-716, 776-778, 1157-1176` | Reads `autobyteus-app.config.mjs` by name to find frontend roots and template profiles; AFB-005 allows declared libraries, forbids `@autobyteus/application-devkit` in app `src` | Test accepts both config names; starter tests import declared libraries only |
| A-11 | `.github/workflows/release-application-sdk.yml:11-23, 76-107` | Builds the four packages, runs their `test`, verify, verify-packed; runs on any branch push touching SDK paths | Each changed `test` builds its workspace dependencies (rule 12); branch run as build-only proof |
| A-12 | `computer-screen.ts:2,18`; `application-startup-types.ts:2,8`; `application-startup-coordinator.ts:66,109`; `application-client.ts:30-77` | Client type = `ReturnType<typeof createApplicationClient>`; taken as a parameter by the computer screen | `ApplicationClient<D>`; typed client accepted there |
| A-13 | grep `ApplicationQueryHandler<` etc. (repo) | Generics unused; Brief Studio uses `ApplicationAgentToolHandler` standalone (`get-brief-context.ts:8`) | Clean cut; tool handler gets a name parameter |
| A-14 | `templates/basic/{package.json,application.json,gitignore,autobyteus-app.config.mjs}` | `.autobyteus/` gitignored; standalone data under `.autobyteus/{dev,standalone-data}` | Generated types in `.autobyteus/types/` |
| A-15 | `git log origin/personal` (fetched 2026-12-12) | Head `a8d348cd22`; autobyteus-789 not merged | Implementation after 789's merge (DEC-005) |
| A-16 | `ts-probe/dist/.../backend/bundle.json` | `sdkCompatibility.{backendDefinitionContractVersion: "7", frontendSdkContractVersion: "6"}` written by the devkit | `requires` from packed manifest + bundle |
| A-17 | `TESTING.md:53`; `autobyteus-server-ts/scripts/integration-test-prerequisites.mjs:36-53` (read for ARCH-REV-001 AR-001) | The `autobyteus-app` bin links only after the devkit is built and `pnpm install --frozen-lockfile --offline` runs again; the integration prerequisites pack Brief Studio with `node <devkit>/dist/cli.js pack` after building the server (contracts, backend SDK), the frontend SDK and the devkit | Examples keep `autobyteus-app` scripts; precondition = TESTING.md's order; the prerequisites now also type-check Brief Studio |
| A-18 | server tests `brief-agent-tool.test.ts:6`, `brief-artifact-startup-catchup.test.ts:11` → Brief Studio `backend-src/index.ts` → `agent-tools/get-brief-context.ts`; `scripts/typecheck.mjs` `isTestFile`; launcher / runtime-builder constructions in `tests/integration/application-backend/application-engine-test-runtime.ts:25`, `tests/unit/application-agent-tools/application-agent-tool-worker-invoker.test.ts:25`, `tests/unit/application-orchestration/application-run-control-service.test.ts:245`, `tests/unit/application-platform/application-platform-runtime-isolation.test.ts:105,254` (grep, 2026-12-12) | The server program compiles that backend code as production code without `.autobyteus/types`; four test files build the wiring the echo goes through | Untyped-resolution invariant; required `workerStderrEcho` in every builder |
| A-19 | `application-configuration-service.ts:141-150, 256-285`; `docs/custom-application-development.md:476`; contracts `application-configuration.ts:140-142` (read for code review CRR-001 CR-001) | `readForBackend` gives `null` for any field whose saved value has an issue, even when the field has a `default`; the default is used only when nothing is saved | Every declared non-secret value typed `| null` (SR-007) |
| A-20 | `autobyteus-application-devkit/tests/application-config-terminal.test.mjs:71` (the PTY driver writes every step's `send`, also `''`), `:287-291` (the bare-Escape-before-Enter case's last step: wait for the saved line, `send: ''`); scratch probe in `/tmp/ab810-fu006` (python3 `pty.fork`, child exits, then `os.write(fd, b'')` and `os.write(fd, b'x')`) on macOS 26.5.2 arm64 (FU-006, SR-008) | Both writes raise `OSError` errno 5 once the child has exited. The case's saved line is printed just before the command exits, so after the 0.15 s pause the empty write hits a closed terminal; the driver dies without its JSON line and the test fails (API-03: 3/3 alone, same on base `a8d348cd22`) | An empty `send` (no `hex`) writes nothing (D-10, DEC-011) |

## Relevant Codebase And Technical Facts

| Path / Contract | Current Behavior | Implication |
| --- | --- | --- |
| contracts `ApplicationQueryHandler<TInput = unknown, TResult = unknown>`, `ApplicationCommandHandler`, `ApplicationBackendDefinition.queries?: Record<string, ApplicationQueryHandler>` | Generic parameters exist but the definition fixes them to `unknown`; function-type properties are checked contravariantly under `strictFunctionTypes` | E-04. A type-only change can let `defineApplication` infer declared inputs |
| backend SDK `defineApplication<TDefinition extends ApplicationBackendDefinition>(d) => TDefinition` | Already returns the literal type, so `typeof` the default export carries handler names and result types | E-06 builds on it |
| frontend SDK `ApplicationClient = ReturnType<typeof createApplicationClient>`; `backend.query/command(name: string, input?: unknown): Promise<unknown>`; `notifications.subscribe` payload `unknown` | Untyped | E-05 |
| `ApplicationHandlerContext` (storage, notifications, agentExecution, agentResources, publishedArtifacts, configuration, computers) | Fully typed | Context is typed end to end already |
| `ApplicationRouteHandler`, `ApplicationGraphqlExecutor` | Body/variables `unknown` | Lower value; GraphQL has its own schema-first story (Brief Studio) |
| devkit esbuild options | `sourcemap: false`; reads `tsconfig.json` automatically (`jsx`, `paths`) | E-07, E-11 |
| `scripts` `verify-packed-packages.mjs` (TESTING Rule 13) | Creates, packs, validates the starter with npm and pnpm 10/11/latest | A starter change is proven there; it would also run the type check |

## Structural And Payload Surface Inventory

- Payload surfaces: `application.json` (manifest v5, `agentTools`, `configurationFields`), `backend/bundle.json`, generated `ui/` and `backend/dist/entry.mjs`. Nothing here needs a format change for TypeScript support.
- Structural surfaces: the four npm packages (types, devkit CLI), the starter template, the host worker (error reporting, source maps), docs, in-repository applications.
- API or external-contract change: TypeScript type declarations of the SDK (no runtime or contract-version change needed for E-04/E-06); devkit CLI behavior (type check in `build`/`dev`). Host: worker error reporting.
- Persistence: none. Security: printing a handler stack must go through the worker's existing output redactor (it redacts secret values in output). Shipping source maps in a package would expose the source (the package already contains readable, unminified JS).

## Stakeholder And User Evidence

| Source | Need | Strength | Implication |
| --- | --- | --- | --- |
| Founder (Task, verbatim) | "a lot of times, the user want to use TypeScript"; "I feel like it's still using JS" | Direct | The perceived JS comes from: no checking anywhere (E-01, E-02, E-09), `unknown` at every boundary (E-04, E-05), JS frontends in two of three examples, `.mjs` config and generated `.js`/`.mjs` names, errors pointing into `entry.mjs` (E-07) |
| autobyteus-789 founder decisions C-1, C-2 | "framework for any app", "any user in the future … easily build" | Direct | Same audience; a typed chat-panel API benefits from the same typing work |

## External Contracts, Standards, And Dependencies

| Dependency | Version | Behavior | Evidence |
| --- | --- | --- | --- |
| esbuild | 0.27.7 (devkit dependency) | Strips types, never checks; reads tsconfig `jsx`/`paths`; can emit source maps | E-02, E-07, E-11 |
| TypeScript | 5.9.3 in the starter (7.0.2 available) | `tsc` without a tsconfig prints help | E-01 |
| Node.js | 22.23.1 here; host bundles its own | `--enable-source-maps` maps stacks; ≥ 22.18 imports `.ts` with type stripping | E-07, E-10 |
| Industry practice | Vite templates: `"build": "tsc -b && vite build"`; Next.js fails `next build` on type errors; tRPC / Hono RPC: client types inferred from the server definition by a type-only import | Common knowledge (not fetched) | Shapes the recommendation |

## Persisted Data And State Facts

- None affected. The built package format, manifests and stored application data do not change.

## Product Design Request Context

- Product Design request in the current input: `Not stated`. No UI is involved.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| `typescript-for-applications-report.md` | Solution Designer | The report the Task asks for: evidence summary, gaps ordered by value with sizes, recommendation | Whole ticket | G1–G9, DEC-001..DEC-006 | Ready for the founder | The founder decides build or not (DEC-001) |
| `evidence/` | Solution Designer | Probe app, logs, probe scripts | E-01..E-14 | — | Final for SR-001 | N/A |
| `evidence/design-prototype/` | Solution Designer | Design prototypes P1–P7 (type shapes, layout, declared types, source maps, TS config loading, test context, typed client with declarations, release archive) | D-1..D-8 | REQ-001..REQ-013 | Final for SR-004 | N/A |
| `design-spec.md` | Solution Designer | Architecture design | All | UC-001..UC-010 | Ready (SR-004) | Not required (no design approval asked) |
| `follow-ups.md` | Solution Designer | Findings outside TypeScript scope | FU-001, FU-002 | — | Recorded | N/A |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| U-001 | Unknown | E-11's runtime failure without `jsx` is inferred from the built output, not run in a browser | Low: standard esbuild behavior | Implementation runs it if TSX docs are built | Open, low |
| U-002 | Unknown | Content of autobyteus-787 (SDK cleanup) could not be read (scope rule) | It may touch the same SDK files | PM knows it; the report asks | Open |
| R-001 | Risk | Changing `ApplicationClient` / handler types collides with autobyteus-789's edits of the same files | Merge conflicts, two publications | Sequence after 789's SDK merge; one SDK publication if timing allows (DEC-005) | Open |
| R-002 | Risk | Typed handler inputs may be read as "validated" | Untrusted input over HTTP | Docs state inputs are not validated; DEC-004 | Open |
| R-003 | Risk | `tsc --watch` during `dev` costs CPU | Developer machine load | Separate process, never blocks reload; measured in AC-003 | Accepted |
| R-004 | Risk | Large schemas give large literal types; unknown schema features | Editor speed, typing gaps | Unknown features map to `unknown`, never an error | Accepted |
| R-006 | Risk | Example backend code that server tests compile cannot use declared types (no `.autobyteus/types` in the server program) | A server type-gate failure | Invariant in the design's Change Scope; keep typed reads out of those files | Accepted (design SR-005) |
| R-007 | Risk | `process.setSourceMapsEnabled` measured in plain Node 22, not under Electron's Node mode | Stacks unmapped in the desktop engine | AC-004's isolated engine run | Open (validation) |

## Requirement Implications

The intended outcome "a developer who wants TypeScript is happy" decomposes into: types are checked by a command, by `build` and during `dev` (E-01, E-02, E-09); a handler can declare its input and the page's calls are typed from the backend definition (E-04..E-06); errors point at TS source (E-07); examples and docs show TS end to end (E-11, E-12, Source Log). All are achievable without changing the package format or the host's runtime contract except error reporting (E-08).

## Notes For Architecture Design

Only if the founder decides to build. Verify then: the exact type shape that lets `defineApplication` infer declared inputs without loosening `unknown` for undeclared ones; whether the client generic belongs on `startApplication`'s context or a helper; how `dev` runs `tsc --watch` beside the rebuild without slowing it; where the host prints handler stacks (dev terminal vs. worker log) through the redactor; how 789's `application-client.ts` changes land first.
