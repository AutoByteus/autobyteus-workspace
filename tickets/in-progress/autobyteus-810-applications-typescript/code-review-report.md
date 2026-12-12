# Code Review Report — autobyteus-810 Applications in TypeScript

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (SR-006: UC-001..UC-011, REQ-001..REQ-014, AC-001..AC-012)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md) (as cited by the design)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) (SR-006; steps 0–8)
- Supplemental Task Artifacts Reviewed As Context: [typescript-for-applications-report.md](typescript-for-applications-report.md), [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: `SR-006`
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: `ARCH-REV-002` (Pass)
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`
- Review Scope: `Full Review`
- Trigger: implementation handoff IR-001 (initial round)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: `1` (`CRR-001`)
- Reviewed tree: code commits `7042a9ea91..df06fa4152` against base `a8d348cd22` (origin/personal). Read with
  `git show df06fa4152:<path>` / `git diff a8d348cd22 df06fa4152`; the worktree had no uncommitted tracked changes
  (only untracked `dist/` build outputs).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. Five subsystems (contracts, both SDKs, devkit, server
  worker wiring), public npm type contracts, new CLI commands, worker output, the SDK release gate.

## Review Scope

- Changed implementation and behavior reviewed: all 139 files of the code commits. Source in full: contracts
  (`index.ts`, `application-configuration.ts`, `application-websockets.ts`, new `application-backend-calls.ts`,
  `application-declared-types.ts`); backend SDK (`index.ts`, new `testing.ts`, `package.json`); frontend SDK
  (`application-client.ts`, startup types and coordinator, `computer-screen.ts`, `index.ts`); devkit (`cli.ts`,
  `commands/{create,pack,release,start,typecheck}.ts`, `config/*`, `development/{application-project-watch,atomic-application-pack,standalone-development-session,studio-development-session}.ts`,
  `package/{backend-builder,frontend-builder,package-assembler}.ts`, `release/*`, `type-check/*`, starter template);
  server (worker entry, supervisor, launcher, runtime builder, orchestration assembly, both compositions);
  `scripts/application-sdk/verify-packed-packages.mjs`. Example apps: configs, tsconfigs, scripts, typed calls,
  Computer Desk's backend and page, Brief Studio's tool handler; the ~2,100-line JS→TS conversions by diff for shape
  and size (their behavior is covered by the moved tests). Tests: all new and changed test files. Docs: the guide,
  package READMEs, GLOSSARY, server module docs, against the code.
- Explicit exclusions: `pnpm-lock.yaml` beyond the importer entries; the conversions' line-by-line DOM logic (unchanged
  behavior, covered by the moved app tests: Brief Studio 1, Socratic 27, IMP-01).

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes (SR-006). UC-011 (release) is delivery's step 9, not this round.
- Design spec's use cases and production paths verified against the implementation: Yes, every DS-* spine and Data
  Contract row traced to code (table below); one Data Contract row is contradicted by the host (CR-001).
- Design review report and round confirmed: ARCH-REV-002 Pass.
- Behavior-basis status: `Confirmed` (the requirements basis); one design data-contract premise is wrong (CR-001).
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `typecheck.ts:8-11` → `runProjectTypeCheck` (`project-type-check.ts:34-45`: tsconfig rule, project `tsc`, declarations, `tsc -b`, `Type check failed.`); `pack.ts:10` checks before `packApplicationProject`; starter's four tsconfigs. Devkit test: errors in page, backend (`document`), shared, both commands, no `dist` | — |
| UC-002 | Confirmed | contracts `ApplicationQueryHandler`/`CommandHandler` as methods; backend SDK `defineApplication` → `DefinedApplication<D>` (`index.ts:46-60`); frontend `ApplicationBackendClient<D>` with `ApplicationBackendCallArgs`/`Result` (`application-client.ts`); type test (typo, wrong field, missing input, `Date`→`string`) | — |
| UC-003 | Confirmed, with CR-002 | `startProjectTypeCheckWatch` at `standalone-development-session.ts:88`, `studio-development-session.ts:30`; closed at `:40` / `:47,50`; `[typecheck]` prefix; reload path untouched. AC-003 test | CR-002: the dev declarations refresh can be skipped |
| UC-004 | Confirmed | `application-worker-entry.ts:36` (source maps), `:161-162` (stack to redacted stderr, then message-only answer); supervisor `:76-77` echo; launcher `:136`; standalone `:311` `process.stderr`; Studio `:59` `null`; atomic pack `sourceMaps: true`; `pack` default `false` | — |
| UC-005 | Confirmed | three apps on the starter layout, `typecheck`/`test` scripts, TS frontends, Computer Desk typed calls, five tests moved, baseline −5 | — |
| UC-006 | Confirmed | `load-application-devkit-config.ts:37` (both → error), `:49` `.ts` via `importTypeScriptConfigModule` (temp `.mjs` in root, removed in `finally`); watcher watches both candidates | — |
| UC-007 | Confirmed | untyped defaults (`M = undefined`); no tsconfig → `pack` skips the check; `starter-0.2.0` fixture test | — |
| UC-008 | Confirmed, with CR-001 | writer (`application-declarations-writer.ts`), `ApplicationDeclarations` (`backend-sdk index.ts:9`), contracts mapping types, `NoUndeclaredAgentTools` (`:38`) | CR-001: values of fields with a `default` typed non-null; the host gives `null` |
| UC-009 | Confirmed | backend SDK `testing.ts` (named missing-part error, `then`/symbols ignored); starter `index.test.ts` with only `storage` | — |
| UC-010 | Confirmed | `release.ts:15-23`: version → type check → pack without maps → `writePackageFile` (`.partial`, ≤100 MiB, files/folders only, rename, sha256) → `buildListingEntry` | — |
| UC-011 | Not this round | delivery step 9 | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-001 | UC-008, REQ-011, AC-009 | User + Contract | App developer, then the app's user | Declare settings with defaults, ship a new app version that changes a field's options or limits | App update (listing update, file install with replace, `dev` reload) over kept saved configuration | Explicit Edge | saved value kept → `valueState` validates it against the new declaration (`application-configuration-service.ts:262-272`) → `readForBackend` maps an issue to `null` (`:147`) → `context.configuration.read()` in the handler | Handler typed non-null reads `null` → runtime error in typed code | The host's own contract: `INVALID_VALUE` for saved values, "null = no valid value" (contracts `application-configuration.ts:142`); guide `docs/custom-application-development.md:476` | Supported Explicit Edge Scenario | Use |
| SC-002 | UC-003, UC-008, REQ-005, DS-004 | User | App developer (or a coding agent) | Add an agent tool: edit `application.json` and the handler files while `dev` runs | File saves under `dev` | Normal | save `application.json` while a rebuild runs, then another watched file before it ends → `schedule` keeps one pending path (`application-project-watch.ts:81-82`) → `onChange(<other file>)` → no declarations write (`standalone-development-session.ts:94`, `studio-development-session.ts:38`) | dev's `[typecheck]` checks against stale declarations (e.g. a false "undeclared tool" error for the new handler) until the next `application.json` save or a `dev` restart | Rebuild = pack + engine restart, seconds (FU-002); multi-file writes are ordinary | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Declared values of fields with a `default` are typed non-null | SC-001 | App update with a changed declaration | see SC-001 | `application-declared-types.ts:68,74`; host `:147,265,272`; guide `:476`; README `:89`; type test `:48`; design-spec `:244` | Promote → CR-001 | This ticket (Design Impact) | Type every declared value `\| null`, as the host and the guide say |
| C-02 | Dev declarations refresh keyed on the coalesced changed path | SC-002 | Saves during a rebuild | see SC-002 | `application-project-watch.ts:81-82`; sessions `:94`, `:38` | Promote → CR-002 | This ticket (Local Fix) | Refresh on every change; the writer writes only on a difference |
| C-03 | `resolveApplicationDevkitConfigFile` exported, used only in its file | Design interface table | — | none: the function is used; the export names the loader's boundary | `git grep -w` | Reject | — | No problem it causes |
| C-04 | Type-check watch child has no `'error'` listener | — | Spawning `process.execPath` failing | none reachable | `project-type-check-watch.ts` | Reject | — | Technically possible, unsupported |
| C-05 | Stderr echo `pipe` adds listeners on `process.stderr` per worker | UC-004 | Worker restarts in a long `start` | `pipe` removes its listeners on unpipe at the worker's end | Node `Readable.pipe` cleanup | Reject | — | No accumulation |
| C-06 | Studio `dev`: inline-map source paths are relative to the bundle's location | UC-004, DEC-008 | Studio dev | Studio's worker log shows the `.ts` basename and line; standalone loads the package in place (`start-standalone-application-host.ts:175`), staging is a sibling of the package root, so paths resolve there | code | Reject | — | AC-004 holds; DEC-008 is log-only |
| C-07 | `.ts` config temp file in the project root during `dev` | UC-006 | every rebuild | not a watched path (watcher watches named paths and source dirs; tsc includes name the config explicitly) | `application-project-watch.ts:35-48` | Reject | — | No loop |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | All spines traced (table above). CR-002: dev's declarations refresh can be skipped | CR-002 |
| Implementation matches behavior-defining supplements | 1 | Pass | G1–G9 map to D-1..D-9, all present | — |
| Data contract followed | 2 | Fail | Listing entry, package file, declarations file, stack report, `createTestHandlerContext` message match the contract. The design's settings row "default → non-null" contradicts the host's `readForBackend` (CR-001) | CR-001 |
| Persisted-data transition | 2 | Pass | `Not Affected`; nothing stored changes | — |
| Reusable owned structures | 2 | Pass | `ApplicationBackendCalls`, `JsonSerialized`, mapping types in contracts; one tsconfig layout per project (by design) | — |
| Shared-structure tightness | 2 | Pass | `ApplicationDeclarations.manifest` = `agentTools` + `configurationFields` only; listing entry frozen fields only | — |
| Data-flow spine preserved | 3 | Pass | DS-001/008 check in commands, never in `package/`; DS-002 attached at create, `runProjectTypeCheck`, watch start, application.json change; DS-005 at the worker catch; DS-006 at config load | — |
| Off-spine concern clarity | 3 | Pass | TypeScript resolution, TS config bundling, archive writing, redaction, `JsonSerialized` each serve one owner | — |
| Task design health preserved | 4 | Pass | generics removed (A-13), one config resolver (A-04) | — |
| Ownership boundary preservation | 4 | Pass | One writer of `.autobyteus/types` (writer); one "type check when tsconfig" rule (`projectHasTypeCheck`, imported by the watch); the worker entry is the only stack writer; the host compositions decide the echo | — |
| Existing capability reuse | 4 | Pass | builders, assembler, validator, redactor, watcher reused; `tar` as the server | — |
| Repeated coordination ownership | 4 | Pass | three commands call `runProjectTypeCheck`, which owns the refresh-then-check order | — |
| No unjustified duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | no new port or wrapper; `DefinedApplication<D>` is a type over the same value (Important Assumption 1, reason holds: a handler test calls `(input, context)`) | — |
| Authoritative Boundary Rule | 4 | Pass | apps import only the backend SDK (re-exports resolved types); commands never spawn `tsc` themselves; config read only through the loader | — |
| Dependency graph | 5 | Pass | `ts.preProcessFile` module graphs, base `a8d348cd22` vs `df06fa4152`, type-only imports included. Devkit new module edges: `commands → release`, `commands → type-check`, `development → type-check` (all planned); none removed; module SCCs unchanged (`development,engine,standalone`, FU-003, kept). `type-check/` and `release/` import no devkit module. Frontend SDK, backend SDK, contracts: no new module edges, SCCs unchanged. Server: only `import type { Writable } from "node:stream"` added | — |
| Visible dependencies | 5 | Pass | `workerStderrEcho: Writable \| null` required at every step, passed from both compositions and all five test builders | — |
| Interface boundary clarity | 6 | Pass | as the design's interface table | — |
| Separation of concerns / file responsibility | 7 | Pass | one concern per new file | — |
| File placement | 7 | Pass | `type-check/`, `release/`, `config/` as designed | — |
| Flat-vs-over-split | 7 | Pass | — | — |
| Naming | 8 | Pass | "application declarations", "package file", "listing entry" one meaning each; GLOSSARY updated | — |
| Patch-on-patch complexity | 9 | Pass | — | — |
| Test scenarios and assertions | 11 | Pass | AC-001/003/007/008/009/010/011 tests assert the requirement; the stack-report test asserts `pricing.ts:4` and no `entry.mjs` line; QR-002 case. The declared type test's "a default: never null" (`declared-definition.type-test.ts:48`) asserts CR-001's wrong rule and changes with it | (with CR-001) |
| Test fixtures/helpers | 11 | Pass | `starter-toolchain.mjs`, `starter-0.2.0` fixture, stack-report fixture with its build script | — |
| No stale or duplicated tests | 11 | Pass | five server copies moved, baseline −5 | — |
| API/E2E readiness | 11 | Pass | see Residual Risks for what API/E2E must run | — |

## Source File Size And Structure Audit

Counting method: lines that are not blank and do not start with `//`, `*` or `/*`, at each commit (`git show <rev>:<path>`).

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `applications/socratic-math-teacher/frontend-src/socratic-renderer.ts` (from `.js`) | 404 | 472 | Pass | Pass (+68) | Pass | Pass | — | — |
| `applications/socratic-math-teacher/frontend-src/socratic-runtime.ts` | 395 | 423 | Pass | Pass | Pass | Pass | — | — |
| `applications/brief-studio/frontend-src/brief-studio-renderer.ts` | 357 | 396 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-application-sdk-contracts/src/index.ts` | 371 | 377 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/standalone-application-host/start-standalone-application-host.ts` | 368 | 369 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/application-platform/runtime/build-application-platform-runtime.ts` | 366 | 369 | Pass | Pass | Pass | Pass | — | — |
| `applications/socratic-math-teacher/frontend-src/socratic-tutor-session.ts` | 302 | 361 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-application-sdk-contracts/src/application-configuration.ts` | 336 | 343 | Pass | Pass | Pass | Pass | — | — |
| `scripts/application-sdk/verify-packed-packages.mjs` | 282 | 319 | Pass | Pass | Pass | Pass | — | — |
| every other changed source file | — | ≤ 325 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `.mjs` config and untyped defaults are approved preserved behavior (REQ-009, REQ-010) |
| No legacy old-behavior retention | Pass | — |
| Dead code removed in touched files | Pass | `textOf`, local `DeskEvent`, `typecheck:backend`, unused builder return values, `uiRoot` parameter, `APPLICATION_DEVKIT_CONFIG_FILE_NAME`, `resolveApplicationDevkitConfigPath` removed; grep for each old name: 0 hits outside tickets |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`.
- Why: verify-packed no longer uses corepack and now runs `typecheck`, `test`, a type-error `build` and `release`;
  CR-001 changes a documented typing rule.
- Files or areas likely affected:
  - `autobyteus-application-backend-sdk/README.md:89` ("a field with a `default` is never `null`") and the comment at
    `autobyteus-application-sdk-contracts/src/application-declared-types.ts:68`: part of CR-001's fix.
  - `TESTING.md:52` (SDK row: "through corepack; `--installed-pnpm-only` skips them when corepack … is missing"),
    `TESTING.md:254` ("the latest pnpm through corepack"), `TESTING.md:767` (Rule 13: "give corepack an empty
    `COREPACK_HOME`"), `TESTING.md:53` (in-repository applications: add the apps' `typecheck` and `test`): owner API/E2E.
  - `RELEASE.md:649-651` ("the last two through corepack"; the starter step lists only `pack` and `validate --target
    package`): owner delivery.
  - The guide's "the release after SDK 0.2.0" placeholder: delivery, step 9.

## Additional Material Premise Validation

None new beyond SC-001 and SC-002. Upstream premises R-006 (example backend code compiled by server tests stays
untyped: `get-brief-context.ts` compiles in both programs, server typecheck passes, IMP-01) and R-007 (Electron
source maps: API/E2E's isolated engine run) are `Confirmed` as recorded.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 7 | CR-002 (High) |
| 2 | Data Contract And Data-Model Tightness | 8 | CR-001 (Medium) |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 9.5 / 10 (summary only). Pass bar 9.2 in every category: not met (categories 1 and 2).

## Findings

### CR-001 — Medium, category 2 — declared settings with a `default` are typed never `null`; the host gives `null`

- Protects: UC-008, REQ-011, AC-009 (values typed from the declarations); the host's configuration contract. Gate: C-01 / SC-001.
- Problem: `ApplicationDeclaredConfigurationValues` types a field with a `default` as never `null`
  (`autobyteus-application-sdk-contracts/src/application-declared-types.ts:74`, comment `:68`: "A field with a `default`
  always has a value; any other may be `null` (… saved value no longer valid)"). The host does not fall back to the
  default when a saved value no longer satisfies the declaration: `valueState` returns the saved value with its issue
  (`autobyteus-server-ts/src/application-platform/configuration/application-configuration-service.ts:262-272`), and
  `readForBackend` maps any issue to `null` (`:147`). The repository's guide already says so
  (`docs/custom-application-development.md:476`: "`null` when the saved value no longer satisfies the declaration"),
  and so does the contract (`application-configuration.ts:142`, "null = no valid value"). After an app update that
  changes a `choice`'s options or a `number`'s limits, typed code such as `values.region.toUpperCase()` or
  `values.maxLeads * 2` compiles and fails at run time. The same rule is stated in the backend SDK README (`:89`) and
  asserted by the declared type test (`tests/declared-definition.type-test.ts:48`). It is a public npm type: making it
  nullable after the publication would itself be a breaking type change.
- Origin: the design's Data Contract Validation (`design-spec.md:244`, "default → non-null"); the code follows it.
- Required action: type every declared non-secret value as `<value> | null` (drop the `default` exclusion), update the
  comment, the README line and the type test (assert a field with a default may be `null`). The host stays as it is
  (Scope Guardrail: host runtime contract unchanged). If the Solution Designer prefers the host to fall back to the
  default instead, that changes host behavior and the guide and needs its own decision.
- Classification: `Design Impact` (the reviewed data-contract row is wrong) → Solution Designer.

### CR-002 — High, category 1 — `dev` can skip the declarations refresh after an `application.json` edit

- Protects: UC-003 / REQ-005 and UC-008 in `dev` (design walk "application.json edited in dev: declarations rewritten,
  watch rechecks"; DS-002 attached at the watcher's `application.json` change). Gate: C-02 / SC-002.
- Problem: both sessions refresh the declarations only when the changed path they are handed is `application.json`
  (`standalone-development-session.ts:94`, `studio-development-session.ts:38`). The watcher keeps one pending path and
  overwrites it (`application-project-watch.ts:81-82`). While a rebuild runs (pack and an engine restart, seconds),
  an `application.json` save followed by any other watched save hands the session only the later path: the rebuild
  uses the new manifest, but the declarations are not rewritten, so the `tsc --watch` beside `dev` keeps checking
  against the old declarations (for example a false "undeclared tool" error for a newly added handler, from
  `NoUndeclaredAgentTools`) until the next `application.json` save or a `dev` restart. Adding a tool means editing
  the manifest and handler files together, often by a coding agent writing them in quick succession.
  `typecheck`, `build` and `release` are unaffected (they refresh first).
- Severity: High by the scorecard's rule (approved behavior broken on a supported path); the fix is small.
- Required action: in both sessions, refresh the declarations on every change while the watch runs (the writer
  writes only when the content differs, so `tsc --watch` stays quiet); keep `writeApplicationDeclarations` as the one
  writer.
- Classification: `Local Fix` → implementation (in the same rework round as CR-001).

## Follow-ups

- Follow-ups this review added: None. FU-004 and FU-005 (implementation) read correctly as outside this ticket.

## Classification

- `Design Impact` (CR-001), with an implementation `Local Fix` (CR-002) for the same rework round.

## Recommended Recipient

- `/solution_designer` (Design Impact). The revised package then goes to implementation, which also fixes CR-002, and
  returns through code review and API/E2E.

## Residual Risks

- autobyteus-789 rebase (R-001) is still owed; the handoff's rerun plan covers the shared files and the agent-chat entry.
- `test:engine-config` (IMP-08) is blocked on this machine's runtime sign-in. It includes this ticket's `.ts`-config
  change (`application-config-command.test.mjs:128`): API/E2E must run it where the probe team's runtime is signed in.
- The server's `tests/e2e/applications/application-configuration.e2e.test.ts` reads `worker.stderr.log` (`:483-486`),
  which now also carries stack reports; its assertions are tolerant (`toContain(MARK)`), but no recorded run covers it
  on this tree: API/E2E should run `tests/e2e/applications`.
- R-007: `process.setSourceMapsEnabled` under the desktop's Electron Node mode is proven only by AC-004 on a built
  AutoByteus (API/E2E).
- AC-011's install of the `release` output through a running AutoByteus, and the examples rendered in AutoByteus:
  API/E2E.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.5/10; category 1 = 7 (CR-002), category 2 = 8 (CR-001); all others 10.
- Recommended Recipient: `/solution_designer`
- Notes: the rest of the change is sound: spines, owners and the dependency graph match the design (no new cycle,
  every new edge planned), checks reuse recorded evidence IMP-01/02/04/07/12 on `df06fa4152`, which no later commit
  changed.
