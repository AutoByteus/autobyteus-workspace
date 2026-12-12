# Implementation Handoff — autobyteus-810 Applications in TypeScript

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript/tickets/in-progress/autobyteus-810-applications-typescript/`
Branch: `codex/autobyteus-810-applications-typescript`, base `origin/personal @ a8d348cd22`. Code commits
`7042a9ea91..df06fa4152` (IR-001, ten), `1fe7795f0f` (IR-002), `e0dd1a4823` (IR-003, test only) and `df3d9a19ff` (IR-004, licensing check); this handoff and the evidence are committed after
them (see the last commit on the branch).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (Large / High);
  [design-review-report.md](design-review-report.md) ARCH-REV-002 `Pass`. Review record:
  [architecture-review-revision-record.md](architecture-review-revision-record.md).
- Requirements doc: [requirements-doc.md](requirements-doc.md), SR-008 (UC-001..UC-011, REQ-001..REQ-015, AC-001..AC-013;
  REQ-015 / AC-013 test-only).
- Investigation notes: [investigation-notes.md](investigation-notes.md).
- Solution revision record: [solution-revision-record.md](solution-revision-record.md) (SR-006 current).
- Design spec: [design-spec.md](design-spec.md), SR-006 (SR-005 reviewed by ARCH-REV-002; SR-006 adds only delivery's
  step 9, Release; steps 0–8 unchanged, the Solution Designer's message of 2026-12-12).
- Supplemental task artifacts: [typescript-for-applications-report.md](typescript-for-applications-report.md);
  [follow-ups.md](follow-ups.md) (FU-004 and FU-005 added by this round).
- Design review report: [design-review-report.md](design-review-report.md).
- Architecture review revision record: [architecture-review-revision-record.md](architecture-review-revision-record.md).
- Triggering rework report: [code-review-report.md](code-review-report.md) CRR-001 (Fail: CR-001 Design Impact,
  CR-002 Local Fix); the design's answer SR-007, passed by ARCH-REV-003 (round 3).

## Current Implementation Summary

- Implementation cycle: `Rework`
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-004` (IR-001 initial, IR-002 the CRR-001 rework, IR-003 D-10)
- Related solution revision IDs: `SR-008` (requirements and design; SR-007 for IR-002)
- Related architecture-review revision IDs: `ARCH-REV-002`, `ARCH-REV-003`, `ARCH-REV-004`
- Related code-review revision IDs: `CRR-001`, `CRR-002` (Pass), `CRR-003`, `CRR-004` (Pass), `CRR-006` (failure-origin review: CR-003, Local Fix)
- API/E2E: `API-REV-001` (Pass), `API-REV-003` (Fail, API-10)
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: IR-004: `CR-003`; IR-003: FU-006 (design D-10, SR-008); IR-002: `CR-001`, `CR-002`

IR-004 (commit `df3d9a19ff`, CR-003): `scripts/check_licensing.py`, which every release workflow runs before it
builds, flagged the AC-008 fixture `autobyteus-application-devkit/tests/fixtures/starter-0.2.0/package.json` (no
`license`, inside an Apache-2.0 component). The fixture is a starter as devkit 0.2.0 created it, so it is exempted
exactly, by folder, under the existing developer-owned-manifests reason (`MANIFEST_EXCLUDES`); the fixture stays
unchanged (AC-008). Other devkit test fixtures are still checked. `scripts/tests/test_check_licensing.py` gains two
cases: the fixture's manifest is ignored; another fixture's manifest is flagged.

IR-003 (commit `e0dd1a4823`, test only, design D-10): the devkit's `tests/application-config-terminal.test.mjs` PTY
driver writes a step's bytes only when the step has `hex` or a non-empty `send`; an empty `send` only waits, and the
`runInTerminal` doc comment says so. No case's steps or expectations changed, and no write is wrapped in a blanket
`except OSError`: a typed write after the command exited still fails the run. This change on its own is Small / Low;
the package stays Large / High.

IR-002 (commit `1fe7795f0f`, details in the revision record):
- CR-001: every declared non-secret settings value is typed `<type> | null`, also with a `default`
  (`application-declared-types.ts`); the comment, the backend SDK README, the declared type test (new cases: a
  `number` and a `multiChoice` with a default may be `null`) and the guide (a `?? ` null check in the example, the
  read() note, the TypeScript section) follow. The host is unchanged.
- CR-002: both `dev` sessions call `writeApplicationDeclarations` on every watched change while the type-check watch
  runs; no tsconfig, no declarations, as before. The AC-003 test now removes the declarations, saves a page file and
  waits for them to come back.

Steps 0–8 of the design's Change Sequence are implemented:

- **Contracts.** Handler and context types take the declared manifest `M` (default `undefined` = the untyped types of
  0.2.0). Query and command handlers keep a declared input (method-bivariant). The unused `<TInput,TResult>` generics
  are removed. New `application-declared-types.ts` (manifest → tool inputs, settings values, secret keys) and
  `application-backend-calls.ts` (`ApplicationBackendCalls`, call args and results, `JsonSerialized`).
- **Backend SDK.** `ApplicationDeclarations` (augmented by the generated `.autobyteus/types/application-declarations.d.ts`),
  all context-carrying types resolved from it, `defineApplication` refuses undeclared agent tools and returns
  `DefinedApplication<D>`, new `./testing` entry with `createTestHandlerContext`. Two type-test programs (untyped,
  declared) and a vitest test.
- **Frontend SDK.** `ApplicationClient<D>` / `ApplicationBackendClient<D>` written out (no `ReturnType`),
  `startApplication<D>`, `ApplicationBootstrappedContext<D>`, `StartApplicationOptions<D>`, `showComputerScreen` takes
  any `ApplicationClient<D>`; a typed client is also assignable to the untyped `ApplicationClient`. The runtime object
  is unchanged. AC-002 type test.
- **Devkit.** `typecheck` and `release` commands; `pack` type-checks first and has `--source-maps`; `.ts` config
  (bundled by esbuild to a temporary file) with one resolver; `tsc -b --watch` beside `dev` (`[typecheck]` lines);
  the declarations writer; the package file writer with the C-2 rules; the starter on the four-tsconfig layout with
  `typecheck`, `test`, `release`, a typed command, a typed page call and a handler test.
- **Server.** The worker reports a handler error's stack (source-mapped, redacted) to its log and, in standalone
  `dev`/`start`, to the terminal (`workerStderrEcho`, wired from each composition); `process.setSourceMapsEnabled(true)`
  in the worker entry. The caller's answer stays message-only.
- **Examples.** Brief Studio, Socratic Math Teacher and Computer Desk on the starter's layout, frontends in TypeScript,
  their frontend tests moved from the server into the apps, Computer Desk with typed calls and backend tests,
  Brief Studio's agent tool typed by its declaration.
- **verify-packed, docs, GLOSSARY.** verify-packed runs the starter's `typecheck`, `test`, a type-error `build`
  refusal and `release` with npm and pnpm 10, 11 and 12. The guide's TypeScript section, release step, handler errors;
  the package READMEs; GLOSSARY "Application declarations".

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: [design-spec.md](design-spec.md) § Task Size And Architectural Risk.
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the change spans the contracts, both SDKs, the devkit and the server worker as designed
  (139 files, about +3,360/−580 lines); public npm type contracts, new CLI commands, worker output and the SDK release
  gate (verify-packed) change, as the design's risk rationale states.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. The design's triggers were checked: the declared-types mapping
  expresses the hosts' schemas with P2/P6 green (IMP-04); a typed client is accepted by the computer screen and as an
  untyped `ApplicationClient` (IMP-01, frontend SDK type test); the worker change needed no devkit engine-entry change;
  autobyteus-789 has not merged (see Step 0 below).

## Step 0: autobyteus-789 and the rebase

The design's step 0 is "rebase on `personal` after autobyteus-789's SDK merge". When implementation started, 789 was at
its IR-001 handoff and `origin/personal` was `a8d348cd22`; it still is at this handoff (`git fetch`, 2026-12-12). The
founder asked why the work waited for 789 and then said "What happened why don't you continue"; the work went ahead on
`a8d348cd22` by that decision. The design's sequencing rule DEC-005 is a coordination order, not a prerequisite.

The rebase is still owed, and it follows the merge of 789 into `personal`. Shared files: frontend SDK
`application-client.ts` (both tickets change it) and contracts `src/index.ts`; 789 also adds the agent-chat entry.
Rerun plan after the rebase (the team's reusing-test-results rule, after a merge or rebase of the base):
1. Re-read 789's `application-client.ts`, contracts `index.ts` and the agent-chat entry. Resolve `application-client.ts`
   by keeping this ticket's written-out `ApplicationClient<D>` and adding 789's members to it.
2. If 789's agent chat takes `ApplicationClient`, the typed client is accepted already (assignable to the untyped type,
   frontend SDK type test). If it takes a narrower type, add `<D extends ApplicationBackendCalls>`, as on
   `showComputerScreen`. Extend `tests/typed-backend-calls.type-test.ts` with the agent-chat call either way.
3. Rerun: contracts, backend SDK and frontend SDK `test`; devkit `test`; server `typecheck`; web `typecheck`;
   `application-framework-boundaries.test.ts`; `application-configuration-worker.integration.test.ts`; the three apps'
   `typecheck` and `test`; verify-packed. Check the contract versions in the apps' and the template's
   `application.json` and in the stack-report fixture (`frontendSdkContractVersion`) against 789's.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | `typecheck` and `build` check page, backend and shared code with the right environment; a type error fails both | devkit `commands/typecheck.ts`, `commands/pack.ts`, `type-check/*`; starter `tsconfig*.json` | Pass: devkit tests (IMP-01), verify-packed type-error probe with npm and pnpm 10/11/12 (IMP-02) |
| UC-002 | Declared handler input; page calls typed by name, input, JSON result | contracts `application-backend-calls.ts`, `index.ts` handler types; backend SDK `defineApplication`/`DefinedApplication`; frontend SDK `application-client.ts`, startup types | Pass: frontend SDK type test (typo, wrong field, missing input, `Date`→`string`, untyped default); starter and Computer Desk use it (IMP-01) |
| UC-003 | `dev` reloads as before and shows type errors in the terminal | devkit `type-check/project-type-check-watch.ts`, sessions | Pass: devkit AC-003 test (IMP-01; extended in IR-002, IMP-14) |
| UC-004 | Handler stack with `.ts` lines in the `dev` terminal and worker log, redacted; caller answer message-only | server `application-worker-entry.ts`, supervisor, launcher wiring; devkit `--source-maps` / dev pack maps | Pass: stack-report integration test and the source-maps guard proof (IMP-07, IMP-12) |
| UC-005 | Examples in TypeScript front and back, type-checked; guide TypeScript section | `applications/*`, `docs/custom-application-development.md` | Pass: three apps `typecheck` and `test` (IMP-01); docs examples compile (IMP-05) |
| UC-006 | `autobyteus-app.config.ts` loaded; `.mjs` still works; both present is an error | devkit `config/load-typescript-config-module.ts`, resolver | Pass: devkit tests (IMP-01) |
| UC-007 | 0.2.0-style app builds and runs unchanged | untyped defaults; no tsconfig → no type check | Pass: backend SDK untyped type test, devkit `starter-0.2.0` fixture test (IMP-01) |
| UC-008 | Tool input and settings typed from `application.json`; every settings value `\| null` (SR-007) | devkit declarations writer (refreshed on every `dev` change, IR-002); contracts `application-declared-types.ts`; backend SDK resolution | Pass: declared type test and its guards (IMP-04, IMP-13, IMP-15); Brief Studio undeclared-tool probe (IMP-06); AC-003 refresh on a page save (IMP-14) |
| UC-009 | `test` runs a handler test; context from only the needed parts | backend SDK `src/testing.ts`; starter `src/backend/index.test.ts` | Pass: backend SDK vitest; starter `test` in verify-packed (IMP-02) |
| UC-010 | `release` writes the package file, after type check and package checks | devkit `release/*`, `commands/release.ts` | Pass: devkit release tests (IMP-01); verify-packed `release` (IMP-02) |
| — (REQ-015, AC-013) | The engine-config terminal test's "before Enter" case passes on macOS (test-only) | devkit `tests/application-config-terminal.test.mjs` `PTY_DRIVER` | Pass: alone 3 of 3 (IMP-17), whole `test:engine-config` 33/33 (IMP-16), guard (IMP-18) |
| UC-011 | Release of this work | delivery, step 9 | Not this round. verify-packed, which AC-012 reuses with `--registry`, is ready (IMP-02) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`.

## Key Files Or Areas

- Contracts: `src/index.ts`, `src/application-declared-types.ts` (new), `src/application-backend-calls.ts` (new),
  `src/application-configuration.ts`, `src/application-websockets.ts`.
- Backend SDK: `src/index.ts`, `src/testing.ts` (new), `tests/*.type-test.ts`, `tests/declared-fixture.d.ts`,
  `tests/create-test-handler-context.test.ts`, `tsconfig.type-tests*.json`, `package.json` (`./testing` export).
- Frontend SDK: `src/application-client.ts`, `src/application-startup/{application-startup-types,application-startup-coordinator}.ts`,
  `src/computer-screen.ts`, `src/index.ts`, `tests/typed-backend-calls.type-test.ts`.
- Devkit: `src/commands/{typecheck,release,pack,create,start}.ts`, `src/type-check/*`, `src/release/*`,
  `src/config/*`, `src/package/*` (source maps), `src/development/*` (type-check watch, declarations),
  `templates/basic/*`, `tests/*` (typecheck, release, devkit, cli-engine AC-003, `starter-0.2.0` fixture).
- Server: `src/application-engine/worker/application-worker-entry.ts`, the supervisor, launcher and runtime builder
  wiring, the two compositions; `tests/integration/application-backend/application-worker-stack-report.integration.test.ts`;
  `typecheck-baseline.json` (5 rows fewer: the moved tests).
- Examples: `applications/{brief-studio,socratic-math-teacher,computer-desk}/**`.
- `scripts/application-sdk/verify-packed-packages.mjs`; `docs/custom-application-development.md`; package READMEs;
  `GLOSSARY.md`; `pnpm-lock.yaml` (importer entries only).

## Important Assumptions

Three implementation decisions the design did not spell out:

1. **`defineApplication` returns `DefinedApplication<D>`**, not `D`. Each query and command is typed
   `(input, context) => result`, with the declared input and result. With `: D`, a handler that names only its input
   (`echo: async (input: { message: string }) => …`) could not be called with a context in a test: "Expected 1
   arguments, but got 2" (the starter's own test hit it). The runtime value is the definition unchanged. The page's
   typed client reads the same input and result (commit dc245166b0).
2. **The starter pins `vitest ~4.0.18`**, not `^4.1.12` as the repository uses. npm 10, which Node 22 ships, crashes
   on any vitest 4.1.x (10.9.8 and the newest 10.9.11: `Cannot read properties of null (reading 'edgesOut')`), and the
   starter requires Node ≥ 22. npm 11 and pnpm install either. Evidence IMP-09; follow-up FU-005 to lift the pin.
   `@types/node ^22.19.11` matches the starter's Node 22 floor.
3. **verify-packed installs the newer pnpm lines (11, latest) with npm** into its scratch folder and runs them from
   there. corepack 0.34–0.37 cannot start pnpm 12 (no `bin/pnpm.cjs`), so the `latest` run failed before it started.
   The release workflow's `verify` job runs this script, so the SDK release (step 9) needed it. The binary is run
   directly, not through `npm exec`, whose `npm_config_*` variables pnpm would read as settings. Evidence IMP-10, IMP-02.
   TESTING.md (row "Application SDK and devkit", the SDK workflow paragraph, Rule 13) and RELEASE.md ("Checks before
   publishing") still say "through corepack": their owners (API/E2E, delivery) update that text in this ticket.

Other facts:
- Brief Studio's packed `ui/generated/graphql-client.js` no longer exists (the TypeScript is bundled into `ui/app.js`).
  `brief-studio-imported-package.integration.test.ts` reads the client from `frontend-src/generated/graphql-client.ts`.
  The new types caught a `launchDraftRun` field (`llmModelIdentifier`) that the schema does not have and the backend
  ignored; it was removed.
- Socratic's lifecycle test passed `bootstrap:` instead of `runtimeBootstrap:` (the page never received it); fixed.
- `jsdom` is added only to Socratic (its moved tests use it).
- The design's supervisor and worker-entry unit-test rows: no such unit tests exist (both spawn real processes). The
  behavior is covered by `application-worker-stack-report.integration.test.ts` (stack, log, echo, no echo) and the
  QR-002 case in `application-configuration-worker.integration.test.ts` (redacted).
- The docs' "the release after SDK 0.2.0" (guide, Handler errors) is a placeholder delivery makes exact in step 9.

## Known Risks

- **Rebase on autobyteus-789** (R-001): owed; plan above.
- **R-006** (design): example backend code that server tests compile cannot use declared types. Brief Studio's
  `get-brief-context.ts` uses `ApplicationAgentToolHandler<"get_brief_context">`, which compiles in both programs, and
  does not read its input. Server typecheck passes (IMP-01).
- The frontend program has Node types, so `process` in page code is not flagged (design P1, documented in the guide).
- The worktree's `node_modules` had hoisted a different `vite` than a fresh install does (the `@types/node@25` build),
  after the incremental installs of this round, and the web typecheck there reported 4 errors in
  `modules/electron/index.ts` (two vite copies). Fresh `--frozen-lockfile` installs of base and of this branch both hoist
  the `@types/node@22` build. Repaired in the worktree (the hoisted link removed, `pnpm install --frozen-lockfile
  --offline`); the worktree's web typecheck then passed: `production errors: 0; test-file errors: 85 in 35 files
  (baseline 85 in 35 files)`. If it recurs after another incremental install, do the same.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Larger Requirement`.
- Reviewed root-cause classification: `Shared Structure Looseness` (handler types) plus missing capability.
- Reviewed refactor decision: `Refactor Needed Now` (small): the handler types' clean cut and the config-file resolver.
- Implementation matched the reviewed assessment: `Yes`. The `<TInput,TResult>` generics are gone; one resolver
  chooses the config file and every consumer reads it.
- If challenged, routed as `Design Impact`: `N/A`.
- Evidence / notes: `DefinedApplication<D>` (Important Assumptions 1) refines `defineApplication`'s return type only;
  it adds no owner or boundary.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. `.mjs` config and the untyped defaults are approved preserved
  behavior (REQ-009, REQ-010, UC-007), not compatibility paths.
- Legacy old-behavior retained in scope: `No`.
- Dead code in the touched files and modules removed: `Yes` (`textOf(unknown)` and the page's local `DeskEvent` in
  Computer Desk; the `typecheck:backend` script in Brief Studio; the moved server tests).
- Dead code found elsewhere, added to `follow-ups.md`: None. FU-004 (a test folder not gitignored) and FU-005 (the
  starter's vitest pin) are recorded there.
- Shared structures remain tight: `Yes`. `ApplicationBackendCalls` is a structural constraint; no new base type.
- Canonical shared design guidance was reapplied: `Yes`.
- Deviations from a design principle: `None`.
- Changed source implementation files stayed within size guardrails: `Yes`. No changed source file is over 500
  effective lines or has a delta over 220 lines; the largest renamed file is `socratic-renderer.ts` at 472.
- Notes: `autobyteus-application-devkit/.tmp-tests/` (created by the devkit's tests, kept on failure) is not
  gitignored; staged files were listed explicitly so none was committed.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`.
- Design-spec decision reference: [design-spec.md](design-spec.md) § Persisted Data / State Transition Decision.
- Implementation follows the approved decision: `Yes`. Nothing stored changes; the declarations file and the package
  file are rebuildable outputs.
- Direct-use evidence or discard/rebuild result: N/A.
- Migration implementation: N/A.
- Deviation: `None`.

## Environment Or Dependency Notes

- New dev dependencies: `vitest ^4.1.12` (devkit, Brief Studio, Socratic, Computer Desk), `jsdom ^25.0.1` (Socratic);
  starter: `vitest ~4.0.18`, `@types/node ^22.19.11`. `tar` (devkit dependency, release). `pnpm-lock.yaml` gains only
  importer entries; every resolved version was already in the lockfile.
- Processes were started with the `AUTOBYTEUS_*` variables removed; scratch work stayed in `/tmp/ab810-impl-*` and the
  scripts' own temporary folders, removed afterwards.

## Checks Run

All evidence is in [evidence/](evidence/). Environment for every row: macOS (Darwin 25.5.0, Apple silicon), Node
22.23.1, pnpm 10.28.2, npm 10.9.8, processes started with the `AUTOBYTEUS_*` variables removed. "Fresh clone" is
`git clone --no-local` of the worktree at `/tmp/ab810-impl-fresh`, checked out at the commit.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Fresh-clone proof, design step 8.1–8.4 (script in the log): `pnpm install --frozen-lockfile`; `test` of contracts, backend SDK (vitest + both type programs), frontend SDK (node tests + type tests), devkit; server `typecheck`; web `typecheck`; `pnpm install --frozen-lockfile --offline`; each app's `typecheck` and `test` | df06fa4152 | fresh clone | all four packages, starter, devkit commands, server and web type gates, the three apps | AC-001, AC-002, AC-003, AC-005, AC-007, AC-008, AC-009, AC-010, AC-011 (the package file written; its install is API/E2E's), UC-007 | Pass | `IMP-01-fresh-clone-proof.log`, `IMP-01-fresh-clone-proof-excerpt.txt` | `== ALL PASSED`; contracts `# pass 15`; backend SDK `Tests  14 passed (14)`; frontend SDK `# pass 34`; devkit `# tests 116` / `# pass 116`; server `production errors: 0; test-file errors: 860 in 278 files (baseline 860 in 278 files)`; web `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; apps `Tests  1 passed (1)`, `Tests  27 passed (27)`, `Tests  3 passed (3)` |
| IMP-02 | `node scripts/application-sdk/verify-packed-packages.mjs` after building the four packages | tree = df06fa4152 | worktree; pnpm 11.29.1 and 12.29.0 installed by the script | packed tarballs; starter install, `typecheck`, `test`, type-error `build` refusal, `pack`, `validate --target package`, `release` | AC-001, AC-010, AC-011 (package file written), AC-012's verify-packed | Pass | `IMP-02-verify-packed.log` | `[verify-packed] the packed packages at 0.2.0 install, create a starter, typecheck, test, pack, validate and release`; one block each for `npm`, `pnpm 10.28.2`, `pnpm 11.29.1`, `pnpm 12.29.0` |
| IMP-03 | `python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py`; `pnpm application-sdk:verify` | tree = df06fa4152 | worktree | release workflow steps; versions and starter ranges | REQ-014 prerequisites | Pass | `IMP-03-release-workflow-and-sdk-verify.log` | `Ran 11 tests` / `OK`; `Application SDK versions are consistent.` |
| IMP-04 | Backend SDK type programs, plus the declared program without its fixture (guard) | tree = 9a0c50d1d4 for these files | worktree | contracts `application-declared-types.ts`, backend SDK resolution, `defineApplication` | AC-009, UC-007 | Pass (guard fails as intended) | `IMP-04-declared-types-guard.txt` | without the fixture: `Type 'unknown' is not assignable to type 'string'` and three `Unused '@ts-expect-error' directive` |
| IMP-05 | The guide's and READMEs' typed examples compiled as scratch files in Computer Desk | tree = 4ca6d0c8f1 | worktree | docs examples against the final API | AC-006 (examples match) | Pass | `IMP-05-docs-examples-compile.txt` | `Type check passed.` with two `@ts-expect-error` lines satisfied |
| IMP-06 | Brief Studio: a handler typed for an undeclared tool name | tree = 4ca6d0c8f1 | worktree | generated declarations in an app; `ApplicationAgentToolHandler<N>` | AC-009 | Pass (refused) | `IMP-06-brief-studio-undeclared-tool.txt` | `Type '"get_brief_contex"' does not satisfy the constraint '"get_brief_context"'` |
| IMP-07 | `test:integration:prepare`, then vitest on the server's 13 `tests/unit/application-*`/standalone folders, `tests/architecture`, `tests/integration/application-backend` (`--maxWorkers=4`) | df06fa4152 | fresh clone | worker entry, supervisor echo, launcher and runtime wiring, application engine and platform, architecture rules, Brief Studio package | AC-004, AC-005 (Brief Studio package), design step 8.3 | Pass | `IMP-07-server-application-tests.log` | `Integration test prerequisites are present.`; `Test Files  115 passed (115)`; `Tests  697 passed (697)` |
| IMP-08 | `pnpm -C autobyteus-application-devkit test:engine-config` | df06fa4152 | fresh clone | `config` command against the real engine | — | Blocked (environment) | `IMP-08-devkit-engine-config-blocked.txt` | `# pass 7`, `# fail 26`; the host exits with `Not signed in on this node. Run \`agy\` to sign in.` |
| IMP-09 | npm installs of vitest versions in empty folders | — (registry) | scratch, npm 10.9.8 / 10.9.11 / 11 | the starter's `vitest` range | AC-001, AC-010 with npm | Observed | `IMP-09-npm10-vitest41-install.txt` | `Cannot read properties of null (reading 'edgesOut')` for 4.1.x; `4.0.18=0` |
| IMP-10 | verify-packed's corepack run before the fix; `corepack pnpm@latest --version` with corepack 0.34.0 and 0.37.0 | 4ca6d0c8f1 | worktree, scratch | verify-packed's newer pnpm runs | AC-012's verify-packed | Observed (the failure fixed in df06fa4152) | `IMP-10-corepack-pnpm12.txt` | `Cannot find module '.../pnpm/12.29.0/bin/pnpm.cjs'` |
| IMP-11 | `pnpm -C autobyteus-server-ts typecheck:update-baseline` after the moved tests | 2e976973bd | worktree | `typecheck-baseline.json` | AC-005 | Pass | `IMP-11-server-baseline-update.log` | 869 → 860 errors, 283 → 278 files (5 rows removed) |
| IMP-12 | The stack-report, configuration-worker and Brief Studio integration files (verbose); then the stack-report file with `process.setSourceMapsEnabled(true)` deleted from the built worker entry, restored afterwards | df06fa4152 | fresh clone | `application-worker-entry.ts` source maps, stack report, echo, redaction (QR-002) | AC-004 | Pass (guard fails as intended) | `IMP-12-stack-report-and-source-maps-guard.log` | (a) `Tests  10 passed (10)`; (b) `expected 'Application backend request invokeApp…' to match /src[/\\]pricing\.…/\\]pricing\.ts:4:\d+` |

IR-002 rows (commit `1fe7795f0f`, worktree; it changes `application-declared-types.ts`, the backend SDK's README and
declared type test, the guide, the two `dev` sessions and the AC-003 test only, so IMP-01's other results stand for
the code they ran on):

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-13 | contracts `test`; backend SDK `test` (vitest + both type programs); the three apps' `typecheck`; server `typecheck` | 1fe7795f0f | worktree | contracts declared types, backend SDK, apps, server type gate | AC-009 (CR-001) | Pass | `IMP-13-ir002-sdk-and-apps.txt` | `# pass 15`; `Tests  14 passed (14)`; three `Type check passed.`; `production errors: 0; test-file errors: 860 in 278 files (baseline 860 in 278 files)` |
| IMP-14 | The nine test files of the devkit's `test` script, after building it with its dependencies | 1fe7795f0f | worktree | both `dev` sessions, the extended AC-003 test, all devkit commands | AC-003, UC-008 (CR-002) | Pass | `IMP-14-ir002-devkit-tests.txt` | `# tests 116`, `# pass 116`; `ok … as any watched save does (CR-002)` |
| IMP-15 | Guards: (a) the old `application.json`-only condition in the built standalone session, AC-003 run; (b) the old `default → never` branch in contracts, the declared type program run; both restored | 1fe7795f0f | worktree | the two fixes | CR-001, CR-002 | Pass (both fail on the old code) | `IMP-15-ir002-guards.txt` | (a) `Timed out waiting for the declarations rewritten on a page save`; (b) two `Unused '@ts-expect-error' directive`, then `restored: declared program rc=0` |

IR-003 rows (commit `e0dd1a4823`, worktree, with the scripted `agy` of FU-007: `/tmp/ab810-impl-agy/fakebin/agy` runs
`autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs` as `agy`, `agy-account = signedIn`; `env -i` with
PATH, HOME, TMPDIR, USER, LANG). IMP-16 replaces IMP-08's blocked result.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-16 | `pnpm -C autobyteus-application-devkit test:engine-config` (its prepare builds the server and the devkit) | e0dd1a4823 | worktree, macOS arm64, scripted `agy` | `config` against the real engine; the PTY driver | AC-013 | Pass | `IMP-16-ir003-engine-config.log` | `# tests 33`, `# pass 33`, `# fail 0` |
| IMP-17 | `node --test --test-name-pattern="before Enter: the line still ends there" tests/application-config-terminal.test.mjs`, 3 runs in a row | e0dd1a4823 | as IMP-16 | the case's last (wait-only) step | AC-013 | Pass | `IMP-17-ir003-before-enter-x3.txt` | three `ok 1 - a bare Escape key before Enter: the line still ends there …` |
| IMP-18 | Guard: the old unconditional write put back, the case run once, the file restored (`git checkout`) | e0dd1a4823 | as IMP-16 | `PTY_DRIVER` step write | AC-013 | Pass (fails on the old code) | `IMP-18-ir003-guard.txt` | `OSError: [Errno 5] Input/output error`; `restored: 0 changed lines` |

IR-004 rows (commit `df3d9a19ff`, worktree):

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-19 | `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `python3 -m unittest scripts/tests/test_check_licensing.py -v` | df3d9a19ff | worktree, Python 3.9.6 | the release workflows' pre-build checks; `MANIFEST_EXCLUDES` | REQ-014 (release not blocked), CR-003 | Pass | `IMP-19-ir004-licensing-checks.txt` | `Licensing is consistent.` / `== rc=0`; `Repository artifact hygiene check passed.` / `== rc=0`; `Ran 14 tests` / `OK` with `test_devkit_starter_0_2_0_fixture_manifest_is_ignored ... ok`, `test_other_devkit_fixture_manifest_is_checked ... ok` |
| IMP-20 | Guard: the fixture entry removed from `MANIFEST_EXCLUDES`, the script and the new case run, the file restored; then `pnpm -C autobyteus-application-devkit test` | df3d9a19ff | worktree | the exemption; AC-008 with the fixture unchanged | AC-008, CR-003 | Pass (the guard fails as intended) | `IMP-20-ir004-guard-and-devkit-test.txt` | `starter-0.2.0/package.json (license missing; expected Apache-2.0)`, `FAILED (failures=1)`, then `Licensing is consistent.`; devkit `# tests 116`, `# pass 116`, `ok 38 - AC-008: …` |

Earlier, narrower runs that these rows supersede (same or later code): the devkit's nine test files 116/116 on
d14dccaa02 and on 4ca6d0c8f1, the architecture test 26/26 and `application-computers-dependency-rules` 3/3 on
4ca6d0c8f1, the server typecheck on 9a0c50d1d4 and 4ca6d0c8f1, `verify-packed --installed-pnpm-only` (npm and pnpm 10).

- Base merged this round: `No` (IR-001 and IR-002). The 789 rebase plan is under "Step 0" above.
- IR-002 not rerun: verify-packed (the starter's code and the packed packages' runtime are unchanged; only a type and
  a `dev` condition changed; the starter declares no settings), the server application tests (no server change), the
  web typecheck (the web reads no declared types). The fresh-clone proof (IMP-01) is on df06fa4152.
- Not run, and why:
  - `test:engine-config` (IMP-08) was blocked by this machine's runtime sign-in; IR-003 ran it with the scripted `agy`
    (IMP-16, 33/33).
  - IR-004 changes `scripts/check_licensing.py` and its tests only; API-10 on a fresh clone is API/E2E's rerun.
  - IR-003 changes one test file only: nothing else was rerun for it. Linux (AC-013, "where available"): not available
    here.
  - The whole server `test:unit` and `test:integration`: the application folders, the architecture tests and the
    application-backend integration tests ran (IMP-07); the rest of the server is untouched by this ticket.
  - The web unit suite (`test:nuxt`) and guards: the web is unchanged; the web typecheck, which compiles the
    contracts the web reads, passed (IMP-01).
  - The worktree's stale `vite` hoist (Known Risks) is repaired; its web typecheck passes as on the fresh clone.
  - AC-011's install through AutoByteus, AC-004 on a real `dev` session, and rendering the examples: API/E2E.
  - Design step 8.5 (the SDK workflow's `verify` on the pushed branch): delivery.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable` as a visual change. The example pages' TypeScript conversion keeps their markup and behavior (their
moved tests pass: Brief Studio 1, Socratic 27, IMP-01), and the starter page adds one line of text. No page was
rendered in a browser in this round; API/E2E's in-app check of the examples covers the rendered result.

## Downstream Coverage Hints / Suggested Scenarios

- AC-010's "a broken assertion fails it": break the starter's `expect` in a fresh starter and run `test` (not
  automated here; vitest's exit code).
- AC-011: install the `release` output through AutoByteus's file install path and compare the printed sha256.
- AC-004 on a real `dev` session: a handler throwing in a non-entry `.ts` file shows `file.ts:line` in the terminal and
  the worker log, a secret in the message redacted; `build` output has no maps.
- AC-005: open the three examples in AutoByteus and use them (the TypeScript conversion of about 2,100 lines).
- The starter with npm 10 (Node 22's default npm): `npm install` must succeed (the vitest pin).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- API/E2E validation of AC-001..AC-011 on the real hosts (standalone `dev`/`start`, Studio), and the TESTING.md
  updates its owner makes (the "Application SDK and devkit" row's corepack text; the example apps' `typecheck` and
  `test` precondition, design step 8).
- After the 789 rebase: the rerun plan above.
- Step 8.5 (the SDK workflow's `verify` run on the pushed branch) and step 9 are delivery's.
