# Design Review Report — autobyteus-810 Applications in TypeScript

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved, SR-008: REQ-015, AC-013, DEC-011 test-only; SR-006: UC-011, REQ-014, AC-012, DEC-010 added to SR-003; DEC-008, DEC-009 added in SR-004)
- Upstream Investigation Notes: `investigation-notes.md` (E-01..E-14, A-01..A-20, P1..P7)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001..SR-008)
- Reviewed Design Spec: `design-spec.md` (SR-008, status Ready; test-only D-10 for FU-006, on top of SR-007)
- Supplemental Task Artifacts Reviewed: `typescript-for-applications-report.md` (headings and gap list), `evidence/design-prototype/` (README, `declared-types-sdk/index.d.ts`, `.autobyteus-types/application-declarations.d.ts`), `follow-ups.md`, `handoff-architecture-design.md` (section SR-007), `code-review-report.md` (CRR-001: CR-001, CR-002), `docs/design-cases.md` Case 24
- Relevant Solution Revision IDs: SR-008 (test-only D-10, FU-006), SR-007 (design revision for CRR-001), SR-006 (requirements: releases; design step 9), SR-005 (passed ARCH-REV-002), SR-004 (first design)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger (round 4): Architecture Design Complete, SR-008 (FU-006 taken into the ticket at the requester's request; delta Small / Low, test-only), from the Solution Designer, 2026-12-12
- Prior Review Round Reviewed (round 4): ARCH-REV-003 (Pass, 10/10)
- Round 3 trigger, kept for reference: - Trigger: Architecture Design Complete (revised, SR-007) for code review CRR-001 (CR-001 Design Impact, CR-002 Local Fix), from the Solution Designer, 2026-12-12
- Round 3 prior: ARCH-REV-002 (Pass, 10/10)
- Latest Authoritative Round: ARCH-REV-004
- Current-State Evidence Basis: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript`, `origin/personal` = `a8d348cd22` (fetched again for round 3: no drift; autobyteus-789 still unmerged). Since round 2 the branch carries IR-001's 12 commits on that base; round 3 opened the SR-007 citations in that implementation (contracts `application-declared-types.ts:62-75`, `application-configuration.ts:140-163`; server `application-configuration-service.ts:141-150, 256-285`; devkit `application-project-watch.ts:60-105`, both sessions' `onChange`, `application-declarations-writer.ts`).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: five subsystems (contracts, both SDKs, devkit, server engine wiring), three example apps, public npm type contracts, CLI behavior (`pack` fails on type errors), host worker output, DESIGN rule 12 gates, overlap with autobyteus-789.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. Round 4: the SR-008 delta alone is Small / Low (one test file); the route holds because the cumulative package stays Large / High. Design approval is `Not required`, so the route is consistent.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes. UC-001..UC-011, REQ-001..REQ-014, AC-001..AC-012 (founder, SR-003 and SR-006). UC-011 is the release, done by delivery under RELEASE.md (design step 9; no code path). DEC-008 and DEC-009 are solution details: where a stack shows in the default-off Studio mode, and where five existing tests live.
- Relevant existing behavior and evidence confirmed: builders `sourcemap: false` (`frontend-builder.ts:78`); one assembler for `pack` and `dev` (`package-assembler.ts:61-102`, `atomic-application-pack.ts:17-21`); one `.mjs` name (`load-application-devkit-config.ts:10`, messages `standalone-development-session.ts:49`, `start.ts:30`); worker answers message-only (`application-worker-entry.ts:63-69,154-156`); stderr only to a log file (`application-worker-supervisor.ts:69-72`); engine stderr inherited by the devkit (`autobyteus-engine-controller.ts:117`); one supervisor creation point (`application-engine-launcher.ts:128-133`) behind one runtime builder used by both hosts (`start-standalone-application-host.ts:286`, `studio-application-services.ts:39`); the redactor patches `stderr.write` (`application-worker-output-redactor.ts:84-94`); handler generics unused (`git grep` finds only the declarations at contracts `index.ts:329,334`).
- Scope guardrail confirmed: In Scope UC-001..UC-006, UC-008..UC-010; Out Of Scope FU-001/FU-002, marketplace, G10, GraphQL/route typing, package format; Preserved UC-007; Review Authority as written.
- Approved change, preserved behavior, and outside scope understood: yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes` (AR-001 → UC-005, REQ-007, AC-005; DESIGN rule 12).
- Remaining material ambiguity: none.
- Use cases missing from the design: none. Side paths checked: no tsconfig (UC-007), missing TypeScript, both config files, Studio-hosted `dev` (DEC-008), `start` for stacks, refusals of `release`.
- Statements about existing code opened at their lines: all A-01..A-20 citations hold. Round 4: A-20 confirmed — the driver writes `step['send'].encode()` unconditionally (`application-config-terminal.test.mjs:71`); the only empty-`send` step without `hex` is the last step of "before Enter" (`:290`), written after the command exits; the two `hex` steps (`:306-307`) keep writing. Reproduced independently on Darwin arm64: `os.write` of `b''` and `b'x'` to a pty whose child has exited both raise errno 5. Round 3: A-19 confirmed — `readForBackend` answers `state.issue ? null : state.value` (`:147`), and `valueState` uses the default only when nothing is saved (`:262-276`), so a field with a `default` is `null` when its saved value no longer validates. `ApplicationConfigurationSnapshot<M>.values` (read through `ApplicationConfiguration<M>.read`, `application-configuration.ts:146-162`) is the only typed reader of these values, so the `| null` change has no other consumer.

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines / Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass (E-01, E-02, A-02) | Pass (DS-001) | Confirmed | — |
| UC-002 | New | Pass | Pass (E-04..E-06, A-12, A-13) | Pass (DS-003, type level) | Confirmed | — |
| UC-003 | Changed | Pass | Pass (E-09, A-03; round 3: the watcher keeps one pending path, `application-project-watch.ts:80-90`) | Pass (DS-004 refreshes the declarations on every watched change, SR-007) | Confirmed | — |
| UC-004 | Changed | Pass | Pass (E-07, E-08, A-05..A-07) | Pass (DS-005 attached at the worker catch in every host; `start` drawn) | Confirmed | — |
| UC-005 | Changed | Pass | Pass (A-09, A-10, A-17) | Pass (step 8.4 follows TESTING.md's order; scripts as the starter's) | Confirmed | — |
| UC-006 | New | Pass | Pass (E-10, A-04, P4b) | Pass (DS-006) | Confirmed | — |
| UC-008 | New | Pass | Pass (E-13, P2, P6, A-18, A-19) | Pass (DS-002, DS-009; settings values `\| null`, SR-007) | Confirmed | — |
| UC-009 | New | Pass | Pass (E-14, P5) | Pass (DS-007, owned by `createTestHandlerContext`) | Confirmed | — |
| UC-010 | New | Pass | Pass (A-08, A-16, P7) | Pass (DS-008) | Confirmed | — |
| UC-011 | New | Pass | Pass (RELEASE.md; npm `latest` 0.2.0) | N/A (delivery step 9; no code path) | Confirmed | — |
| UC-007 | Passing through | Pass | Pass | Pass (DS-001 skip branch; untyped defaults) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear | Linked | Internally Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `typescript-for-applications-report.md` | Pass | Pass | Pass | Pass (G1–G9 ↔ D-1..D-9) | Pass | — |
| `evidence/design-prototype/` | Pass | Pass | Pass | Pass (README lists P1–P5; P6/P7 in notes) | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | FU-003 added by this review |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | design-spec § Task Design Health Assessment | — |
| Root-cause classification explicit and evidence-backed | Pass | A-13 (unused generics), A-04/A-10 (copied config name) | — |
| Refactor decision explicit | Pass | handler types clean cut; one config resolver | — |
| Refactor decision supported by the design sections | Pass | removal plan, file mapping | — |

## Data Contract Verdict

| Record / Message | Field Meaning, Writer, Reader | Identities, Lifecycle | Flows Walked With Examples | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Public SDK types (handlers, `M`, `ApplicationDeclarations`, `ApplicationClient<D>`, `createTestHandlerContext`) | Pass | Pass | Pass (P1, P2, P5, P6) | Pass (TS 5.9.3, vitest) | Pass | Pass |
| Declared settings values (`ApplicationDeclaredConfigurationValues<M>`, SR-007) | Pass (writer: the host's `readForBackend`; every non-secret value `<type> \| null`, default or not) | Pass (null = not set and no default, or saved value no longer valid) | Pass (`region` example after an update removes `us`) | Pass (now derived from the reader, A-19; it was derived from the declaration's shape before) | Pass (contracts comment `:68`, README `:89`, type test `:48` plus a new case, guide's null check) | Pass |
| Application declarations file | Pass | Pass (write on difference; deletion = untyped) | Pass | Pass (P2, P6) | Pass | Pass |
| Package file (C-2) | Pass | Pass (temp + rename; no file on refusal) | Pass | Pass (P7 with the server's filter, `tar` 7.5.22) | Pass | Pass |
| Listing entry (printed) | Pass (frozen fields only; `requires` from the packed manifest and bundle, A-16) | Pass (printed, never stored) | Pass | Pass (C-1 table, `application-listing-entry.ts:80-83`) | Pass | Pass |
| Worker stack report | Pass | Pass | Pass | Pass (P3, redactor A-07) | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Whole change | Not Affected | Pass | Pass | N/A | Pass | Generated declarations and release files are rebuildable outputs in the developer's project |

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine Off Main Line | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Pass | Pass | Pass | Pass | Pass | Pass | Pass (DS-009, DS-001/DS-008 at `runProjectTypeCheck`, DS-004 at the watch and at every watched change, SR-007) | Pass |
| DS-003 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Pass | Pass | Pass | Pass | Pass | Pass | Pass (the worker entry's request catch in every host: DS-004 `engine host`, the `start` path, Studio's engine) | Pass |
| DS-006 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-007 | Pass | Pass | Pass (`createTestHandlerContext` owns the node; vitest is the developer's runner) | Pass | Pass | Pass | N/A | Pass |
| DS-009 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-008 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| Type-check watch (bounded local) | Pass | Pass | Pass | Pass | Pass | Pass | Pass (DS-004 at `startProjectTypeCheckWatch`) | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `runProjectTypeCheck` / `startProjectTypeCheckWatch` | Pass | Pass | Pass | Pass | `package/` → `type-check/` forbidden, so `dev` never blocks |
| `loadApplicationDevkitConfig` (+ resolver) | Pass | Pass | Pass | Pass | watcher, messages and every command read through it |
| `writeApplicationDeclarations` | Pass | Pass | Pass | Pass | sole writer of `.autobyteus/types` |
| Backend SDK exports over contracts' `M` | Pass | Pass | Pass | Pass | apps never import contracts |
| `ApplicationWorkerSupervisor.start` | Pass | Pass | Pass | Pass | launcher does not pipe stderr itself |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Builders / maps | Pass | Pass (extend) | N/A | Pass | |
| Pack for release | Pass | Pass (reuse `packApplicationProject`) | N/A | Pass | |
| Archive rule | Pass | Pass | Pass (writer is new; server unpack is server-internal) | Pass | |
| `requires` values | Pass | Pass (read from the packed files, not recomputed) | N/A | Pass | |
| Redaction | Pass | Pass (reuse patched `stderr.write`) | N/A | Pass | |
| Stderr to terminal | Pass | Pass (engine stderr already inherited) | N/A | Pass | |
| Type-check gate machinery | Pass | Pass (repo baseline gate not suitable for a user project) | Pass | Pass | |
| Test context | Pass | Pass | Pass | Pass | none public |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Config file name | `load-application-devkit-config.ts:10`; `standalone-development-session.ts:49`; `start.ts:30`; arch test `:701,713,777` | One owner (resolver) | Pass | — |
| "Check when tsconfig exists" | new `project-type-check.ts` | One owner | Pass | — |
| Declarations content | new writer | One owner | Pass | — |
| Source-map choice | commands; `atomic-application-pack.ts` (dev only, both callers are sessions) | Commands decide, builders apply | Pass | — |
| C-2 layout | `application_listing.md` C-2; server unpack; devkit writer | Separate (writer/reader in separate processes, one contract doc) | Pass | Residual: the proof should not be a second copy of the filter (Residual Risks) |
| Stack text | worker catch; redactor crash handler `:77-81` | Separate (request errors vs uncaught) | Pass | — |
| `requires` facts | packed manifest/bundle (written by `backend-bundle-manifest-writer.ts`) | Read, not recomputed | Pass | — |
| Stderr echo decision | host compositions | One owner per host | Pass | — |

## Dependency Graph Verdict

Module graph of the current code: TypeScript `ts.preProcessFile` over `autobyteus-application-devkit/src` at `a8d348cd22` (type-only imports included), folded to top folders. Mutual pairs: `development <-> engine` (`engine/autobyteus-engine-controller.ts:7` → `development/development-process-lifetime.ts`), `development <-> standalone` (`standalone/standalone-application-target.ts:2` type import). SDK packages: no import between the two SDKs; contracts import neither (`git grep`). Server: the change adds only `Writable` type imports and constructor/call inputs inside existing modules.

New edges checked (round 2 adds `commands/create.ts → writer`, `project-type-check.ts → writer`, `project-type-check-watch.ts → project-type-check.ts / writer`, `development/*-session.ts → writer`, `application-project-watch.ts → resolveApplicationDevkitConfigCandidatePaths`; `type-check/*` is forbidden to import `commands/`, `development/`, `package/`): `commands → type-check`, `commands → release`, `development → type-check`, `release → tar`, `config → esbuild` (existing dependency), FSDK → contracts (existing direction). `type-check/` and `release/` import nothing from `commands/` or `development/`, so no edge closes a cycle. The two existing pairs are only kept → follow-up FU-003.

The planned graph is explicit: `Pass` (round 2: every edge the mapping implies is in Dependency Rules with its spine; `workerStderrEcho: Writable | null` required at every step; the five test constructions listed as Modify).

| Common Dependency Break | Adds Or Extends | Evidence | Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No (kept: FU-003) | pairs above | — | Pass |
| Edge against a spine | No | FSDK ↛ BSDK (structural constraint); page → backend type-only | — | Pass |
| Lower module on a higher one | No | `package/` ↛ `type-check/` forbidden | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | echo required at every step, `process.stderr` or `null` from each composition | — | Pass |
| Edge no spine uses / missing edge | No | `create → writer` used by DS-009; the other added edges by DS-001/DS-004/DS-006/DS-008 | — | Pass |

Import claims ("frontend SDK imports no backend SDK", "nothing in `package/` calls the type check"): `Pass` (`git grep`, parser).

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Shape | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `typecheck`, `pack --source-maps`, `release`, `dev` | project / session | Pass | Pass | Low | Pass |
| `writeApplicationDeclarations`, `runProjectTypeCheck`, `startProjectTypeCheckWatch` | project | Pass | Pass | Low | Pass |
| `writePackageFile`, `buildListingEntry` | package file / entry | Pass | Pass | Low | Pass |
| `ApplicationClient<D>`, `startApplication<D>` | client | Pass | Pass | Low | Pass |
| `defineApplication`, `createTestHandlerContext` | definition / test context | Pass | Pass | Low | Pass |
| `ApplicationWorkerSupervisor.start({ stderrEcho })` | worker | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `ApplicationBackendCalls` is a structural constraint that removes an SDK→SDK dependency; no port or wrapper is added.

## Subsystem / Capability-Area Allocation Verdict

| Area | Clear | Decision Sound | Serves Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| devkit `type-check/` | Pass | Pass | Pass | Pass | |
| devkit `release/` | Pass | Pass | Pass | Pass | |
| devkit `config/`, `package/`, `development/` | Pass | Pass | Pass | Pass | |
| contracts, BSDK, FSDK | Pass | Pass | Pass | Pass | |
| server application-engine + compositions | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| tsconfig base per project | Pass | Pass | Pass | Pass | each project standalone |
| "has type check" rule | Pass | Pass | Pass | Pass | |
| Call input/result extraction | Pass | Pass | Pass | Pass | contracts |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ApplicationDeclarations.manifest` | Pass | Pass | Pass | N/A | Pass | |
| `ApplicationBackendCalls` | Pass | Pass | Pass | N/A | Pass | |
| Listing entry | Pass | Pass | Pass | N/A | Pass | |

Derived consumers listed with a decision for each: `Pass` (round 2: the untyped-resolution invariant for example backend code that server tests compile, R-006; the integration prerequisites kept with reason; `packApplicationProject` gains `sourceMaps?: boolean`, default `false`).

Vocabulary: `Pass` ("application declarations", "package file", "listing entry" per GLOSSARY).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| all Add/Modify rows of the mapping | Pass | Pass | N/A | Pass | commands own order only; mechanisms in `type-check/`, `release/`, `config/` |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Matches Boundary | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| DK `src/type-check/`, `src/release/`, `src/config/load-typescript-config-module.ts`, BSDK `src/testing.ts` | Pass | Pass | Low | Pass | |
| moved tests → `applications/*/frontend-src/*.test.ts` | Pass | Pass (AFB-005 allows: in-project sources, declared `vitest`/`jsdom`) | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `<TInput,TResult>` generics | Pass | Pass | Pass | Pass | no user in repo |
| `APPLICATION_DEVKIT_CONFIG_FILE_NAME`, `resolveApplicationDevkitConfigPath` | Pass | Pass | Pass | Pass | not exported from `index.ts` |
| starter/examples `.mjs` configs, `.js` frontends, `typecheck:backend` | Pass | Pass | Pass | Pass | `typecheck:backend` referenced nowhere else |
| five server tests and baseline rows | Pass | Pass | Pass | Pass | |
| hand `tar` instruction | Pass | Pass | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict

| Area | Retention Exists | Clean-Cut Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| `.mjs` config, untyped defaults | Yes (approved preserved behavior, REQ-009/REQ-010) | Pass | Pass | not a dual path for replaced behavior |
| DESIGN rule 9 third exception | No change to the engine entry's frozen fields | Pass | Pass | echo is internal to the server's host composition |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| Step 0 rebase on 789 | Pass | Pass | Pass | Pass |
| Steps 1–7 | Pass | Pass | Pass | Pass |
| Step 8 clean-clone proof | Pass (8.4: devkit with dependencies via `--filter "@autobyteus/application-devkit..."`, which includes workspace devDependencies, so both SDKs are built; then `pnpm install --frozen-lockfile --offline` links the bin per TESTING.md:53; then each app's `typecheck` and `test`) | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| handler, page, tool, test, tsconfig, release output, declarations file, entry | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass`. Round 4 walked SR-008's D-10: with the change, "before Enter" waits for `SAVED_LINE` and writes nothing, so the driver reaches its exit drain and reports exit 0; every step that types (`send` non-empty or `hex`) still writes, so a command that exits before reading typed input still raises EIO and fails the run, which is why the rejected blanket EIO catch would have been wrong. No product code, no case's steps or expectations change; the `runInTerminal` doc comment states the wait-only meaning (Principle 19: the rule is written, not left to implementation).

Round 3 walked the two paths SR-007 changes, against the IR-001 code:
- UC-008, CR-001: an app update narrows a `choice`'s options; the saved value fails `validateApplicationConfigurationValue`, `valueState` returns it with an issue, and `readForBackend` gives `null` although the field has a `default`. With SR-007's type, `values.region.toUpperCase()` is a compile error and `values.region ?? "eu"` compiles; the old type let the first compile and fail at run time. A host fallback to the default would change host behavior and the guide (`custom-application-development.md:476`); SR-007 rightly leaves it out (Scope Guardrail).
- UC-003, CR-002: `application.json` is saved while a rebuild runs, then a `.ts` file is saved; `schedule` overwrites `pendingPath`, so `onChange` sees only the `.ts` path. SR-007 refreshes the declarations on every change, so the save is not lost. Cost: one read and compare (the writer writes only on a difference, so `tsc --watch` stays quiet). No loop: the watcher ignores `.autobyteus` (round 1). Error path unchanged in effect: a malformed `application.json` makes the writer throw before the repack, which the watcher reports as "Application rebuild failed" — the same outcome the repack's own manifest read gives today. The refresh stays under the sessions' existing `typeCheckWatch` condition (no tsconfig → no declarations), as the watch lifecycle spine says. No new dependency edge: sessions → writer was already allowed.
- UC-011 (SR-006): delivery step 9 follows RELEASE.md's order; no owner, file or contract added.

Round 2's walks below still hold. In round 2 I repeated my walks of UC-001..UC-010 through DS-001..DS-009 against the SR-005 text and the code at `a8d348cd22`:
- UC-005: on a fresh clone, step 8.4 builds the devkit with its dependencies (contracts, and both SDKs as workspace devDependencies), runs `pnpm install --frozen-lockfile --offline` again so the `autobyteus-app` bin is linked (TESTING.md:53), then runs each app's `typecheck` (which writes the declarations, then `tsc -b`) and `test`. No app script builds its own dependencies, so nothing runs the app's own `build`.
- UC-001, UC-008, UC-010: `runProjectTypeCheck` now refreshes the declarations itself, so `typecheck`, `pack` and `release` cannot check against stale ones. `create` writes them through DS-009. The dev watch refreshes them before it starts, and the sessions refresh them on an `application.json` change. No caller can skip the refresh.
- UC-004: the stack is written in the worker entry's catch in every host. The echo is required at each step, so a host that passes no value fails to compile instead of silently printing no stack. Studio passes `null` explicitly; `start` passes through the standalone host with `process.stderr`.
- UC-003/UC-004, from round 1 and still valid: the `dev` close paths close the watch; SIGHUP and failed writes are handled by `development-process-lifetime.ts:29-65`; the redactor covers `process.stderr.write` (`:84-94`).
- UC-005, from round 1 and still valid: the devkit's Brief Studio pack test calls `packApplicationProject` directly, so it does not depend on TypeScript.
- UC-008 under the server program: the invariant is stated (no declarations → any tool name, untyped input). `get-brief-context.ts` ignores its input, so it compiles there.

## Material Premise Validation (Only When Needed)

### MP-001 — A developer project whose own `tsconfig.json` does not set `noEmit`

- Related: DEC-002 (check when a tsconfig exists); design Terminology ("writes no files except its incremental state").
- Relevant use cases: UC-001, UC-007.
- Initiating basis kind: `User`.
- Trigger: a 0.2.0-era project to which the developer added a `tsconfig.json` (for example from `tsc --init`), then ran `build` with the new devkit.
- Support evidence: the 0.2.0 starter and guide have no tsconfig (E-01, E-12). Computer Desk, the repo's pattern, sets `noEmit` (`applications/computer-desk/tsconfig.json`). There is no evidence of such projects.
- Path: `pack` → `runProjectTypeCheck` → `tsc -b` emits `.js` next to sources when `noEmit` is absent.
- Reachability: `Unclear` (no evidence of the population).
- Review consequence: no finding. It is a residual risk and doc suggestion (below), not new machinery.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. Every category is at 10. The behavior basis is confirmed, and no in-scope machinery rests on an unsupported premise.

## Findings

None open. Round 4 (SR-008, D-10) has no finding. Round 3 has no finding of its own: CRR-001's CR-001 and CR-002 are code-review findings, and SR-007 resolves both in the design (verified above). AR-001..AR-004 from ARCH-REV-001 stay resolved.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — (AR-004 resolved) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — (AR-003 resolved) |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — (AR-002 resolved) |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (AR-001 resolved) |

Overall: 10 / 10.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation engineer (`/implementation_engineer`), for SR-008's D-10 (only `autobyteus-application-devkit/tests/application-config-terminal.test.mjs`; AC-013). Round 3's handoff, kept for reference — IR-001's rework: CR-001 per SR-007 (the `| null` type, contracts comment, README, type test plus the new case, guide), and CR-002 per SR-007 (refresh on every watched change in both sessions).

## Residual Risks

- R-007 (recorded by the design): P3 was measured in plain Node 22, while the desktop engine runs the worker under Electron in Node mode. AC-004's isolated engine run is the proof.
- R-006 (recorded): example backend code that server tests compile must stay free of declared-type reads.
- R-008 / MP-001 (recorded): "the type check writes no files" holds for a tsconfig with `noEmit`. The guide says so.
- The printed entry's icon note, the `tar.list` release test plus AC-011 through the real install path, and the AutoByteus version that prints stacks are all recorded in SR-005.
- FU-003 (kept devkit module cycles) is in `follow-ups.md`. The Solution Designer sends it when the ticket leaves the team.
- Suggestion (not a finding): the design spec's "Architecture review basis" line still names ARCH-REV-001 and SR-005; it could name ARCH-REV-003. It misleads no one about what to build.
- Case 24 (`docs/design-cases.md`) records the lesson: a type that promises a value is derived from the code that produces it.
- Change Scope still says the declarations are regenerated at `pack` and at `dev` start. Since SR-005 this happens only when the project has a `tsconfig.json`, because the type check does it. The statement is true for every typed project and changes nothing that is built, so it is not a finding.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 `Unclear`, drives no finding)
- Score: overall 10/10; no category below 10.
- Notes: ARCH-REV-004 (SR-008): test-only D-10, root cause reproduced, no structure, dependency or product change. ARCH-REV-003 (SR-007). CR-001: settings values are now typed from what the host's reader returns. CR-002: the dev refresh no longer depends on which path the watcher kept. Neither adds structure or a dependency. Earlier: SR-005 resolved AR-001..AR-004.
