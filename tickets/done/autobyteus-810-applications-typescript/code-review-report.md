# Code Review Report — autobyteus-810 Applications in TypeScript

## Review Round Meta

- Review Entry Point: `Implementation Review` (rounds 1–4); `API/E2E Failure-Origin Review` (CRR-006, see its section)
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (SR-006: UC-001..UC-011, REQ-001..REQ-014, AC-001..AC-012)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md) (as cited by the design)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) (SR-007; steps 0–8). Round 2 read the SR-007
  revision as it stands uncommitted in the worktree (Solution Designer's document): A-19, the Data Contract row for
  `ApplicationDeclaredConfigurationValues`, the derived-consumer, UC-003, DS-002 and UC-008 validation rows
- Supplemental Task Artifacts Reviewed As Context: [typescript-for-applications-report.md](typescript-for-applications-report.md), [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: `SR-006` (round 1), `SR-007` (round 2), `SR-008` (round 3: D-10, REQ-015, AC-013)
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: `ARCH-REV-002` (Pass, round 1), `ARCH-REV-003` (Pass on SR-007, round 2),
  `ARCH-REV-004` (Pass on SR-008, round 3)
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: `IR-001` (round 1), `IR-002` (round 2), `IR-003` (round 3)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-007` (implementation review round 4, IR-004, the CR-003 fix; before it `CRR-006`, failure-origin review of API-REV-003)
- Current Review Round: `4` (implementation review, `Targeted Delta Review`)
- Review Scope: `Targeted Delta Review` (rounds 2 and 3)
- Review scope evidence: round 2, the rework commit `1fe7795f0f` changes 7 files (+38/−14), all within CR-001's and
  CR-002's files and behavior: the one type alias and its comment, the README line, the declared type test, the
  guide's three passages, the one condition in each `dev` session, and the AC-003 test. No spine, owner, module edge or
  shared data shape other than CR-001's own type changes; no fix layered on another fix. Round 3, commit `e0dd1a4823`
  changes one test file (+7/−3, `application-config-terminal.test.mjs`), as D-10's Change Scope row allows; no
  product file. Earlier rounds' evidence for every other check is carried forward.
- Trigger: implementation handoff IR-002 (rework for CRR-001); round 3, IR-003 (D-10, test-only, after FU-006)
- Prior Review Round Reviewed: `2` (`CRR-002`, Pass); `CRR-003` (test review, Not Applicable) between them
- Latest Authoritative Round: `4` (`CRR-007`)
- Reviewed tree: round 1, code commits `7042a9ea91..df06fa4152` against base `a8d348cd22` (origin/personal); round 2,
  `git show 1fe7795f0f` (rework) on top of them, read at `1fe7795f0f`; round 3, `git show e0dd1a4823`. The worktree's
  uncommitted tracked changes are the Solution Designer's and architecture reviewer's documents only (no source).

## Round 3 (CRR-004): D-10, the engine-config terminal test driver

- Basis: SR-008 D-10 (`design-spec.md:110`), Change Scope row `:663` (modify `PTY_DRIVER` and the `runInTerminal`
  comment; not allowed: changing a case's steps or expectations, a blanket `except OSError`), A-20 (`:81`), REQ-015 /
  AC-013; ARCH-REV-004 Pass. The change is test code: the test-code standard applies to it, not source-size limits.
- Change (`e0dd1a4823`): the step write in `PTY_DRIVER` is guarded by `if 'hex' in step or step['send']:`
  (`application-config-terminal.test.mjs:74-75`), with a comment giving the EIO reason (`:73`); the doc comment
  (`:34-36`) says an empty `send` only waits and that any other write after the exit still fails the run.
- Runtime correctness: writing an empty `send` wrote zero bytes, so for every step that is still running the guard
  changes nothing; it only removes the zero-byte write that raises EIO on macOS after the child exited. Steps that
  carry `hex` with `send: ''` (`:310-311`) still write their bytes (the `'hex' in step` branch is checked first). The
  only wait-only step is the bare-Escape case's last one (`:294`, `send: ''`), the case FU-006 named. No assertion is
  weakened: the case still waits for `SAVED_LINE` and checks its exit code and screen as before. A non-empty write after
  the exit still raises and fails the run (no `except` added).
- Scope: one file, matching the Change Scope row; no case's steps or expectations changed (`git show e0dd1a4823`).
- Evidence reused: IMP-16 (`test:engine-config` 33/33, replacing IMP-08's blocked result), IMP-17 (the case alone, 3
  of 3), IMP-18 (with the old write put back: `OSError: [Errno 5] Input/output error`, `# fail 1`; restored). Linux was
  not run (none available); the guard is platform-neutral and a zero-byte write was a no-op there.
- Candidates: none promoted. C-10 (a step with neither `hex` nor `send` would raise `KeyError`): Reject, as before the
  change every step has `send` and the driver already read `step['send']`; no behavior change.
- Findings: none. Scores unchanged (10 in every category).

## Failure-Origin Review (CRR-006): API-10, the release licensing check

- Failure context: API-REV-003 (Fail), triggered by delivery DR-001; case API-10. From fresh clones under `env -i`,
  `python3 scripts/check_repository_artifact_hygiene.py` then `python3 scripts/check_licensing.py`, as
  `release-desktop.yml:91,94` runs them in "Resolve Release Metadata" (`release-server-docker.yml:205`,
  `release-android.yml:190`, `release-ios.yml:84` run the licensing check too). Tip `0f47bbb266`: licensing exit 1,
  one file, `autobyteus-application-devkit/tests/fixtures/starter-0.2.0/package.json (license missing; expected
  Apache-2.0)`; base `a8d348cd22`: `Licensing is consistent.`, exit 0. Hygiene exit 0 on both
  (`evidence/api-e2e/API-10-release-prebuild-checks.log:13-32`).
- Reproduced by this review: `python3 -I scripts/check_licensing.py` in the worktree (HEAD `346be21c54`, the fixture
  unchanged since `d14dccaa02`): the same single violation, exit 1. Nothing else run.
- Scenario basis: REQ-014 / UC-011 (`requirements-doc.md:100`): delivery releases the work through the release
  workflows; a tag from this tree runs these checks before any build. Supported normal scenario; the failing check is
  the repository's own release gate, not a synthetic test.
- Origin: **implementation defect, this ticket.** `d14dccaa02` added a tracked `package.json` (the AC-008 fixture, the
  0.2.0 starter source) under `autobyteus-application-devkit/`, an Apache-2.0 component (`check_licensing.py:35-45`).
  `check_manifests` (`:138`) requires every tracked `package.json` there to carry `"license": "Apache-2.0"`, except
  under `MANIFEST_EXCLUDES` (`:47`, only `autobyteus-application-devkit/templates/`, "developer-owned manifests"). The
  fixture is the same kind of developer-owned manifest, outside the exemption. Not pre-existing: the base has no such
  file.
- Earlier review gap: **yes, a minor one.** Round 1 (CRR-001) passed "Test fixtures/helpers" with the fixture named,
  and did not check new tracked manifests against the repository's licensing gate. The invariant lives in
  `scripts/check_licensing.py`, not in DESIGN.md or the design; running the repository's cheap gates on the changed
  tree would have caught it. No earlier score changes for it now: it is recorded as CR-003 below.
- Test validity: the failing check represents approved behavior (the release gate); the test is valid. API/E2E's own
  gap (its fresh-start proof followed only the build job) is corrected in TESTING.md `32a63439ac` ("Cheap gates" and
  "Fresh-start build"); that is API/E2E's record.

### CR-003 — High (blocks REQ-014's release), small — the AC-008 fixture's `package.json` fails the release licensing check

- Protects: REQ-014 / UC-011 / AC-012 (a tag from this tree passes the release workflows); the repository licensing
  contract (`scripts/check_licensing.py`, LICENSING.md).
- Problem: `autobyteus-application-devkit/tests/fixtures/starter-0.2.0/package.json` has no `license` and is not
  exempt, so `check_licensing.py` exits 1 and every release workflow stops before building.
- Required action (implementation chooses, both satisfy the gate):
  - Recommended, (b): add `autobyteus-application-devkit/tests/fixtures/starter-0.2.0/` to `MANIFEST_EXCLUDES`, under
    the existing "developer-owned manifests" reason, and add a case to `scripts/tests/test_check_licensing.py` (as
    `test_devkit_template_manifest_is_ignored`, `:131-135`, does for `templates/`). It keeps the fixture what AC-008's test says it is, "the 0.2.0 starter source,
    unchanged" (`application-devkit.test.mjs:738`), and does not mark a stand-in developer app as Apache-2.0. Keep
    the entry to that one folder, not all of `tests/fixtures/`.
  - Acceptable, (a): add `"license": "Apache-2.0"` to the fixture. AC-008's test does not read the field
    (`application-devkit.test.mjs:738-750`), so it still passes; the fixture is then no longer the starter's manifest
    as shipped.
- Done when: `python3 scripts/check_licensing.py` and `python3 scripts/check_repository_artifact_hygiene.py` exit 0;
  the devkit `test` passes including AC-008; for (b), the licensing script's tests (`scripts/tests/test_check_licensing.py`) pass.
- Classification: `Local Fix` → implementation. Then code review (targeted) and API/E2E (API-10 on a fresh clone,
  the devkit test, the licensing script test if changed).
- **Resolved in round 4 (CRR-007, IR-004, `df3d9a19ff`)**, option (b): `MANIFEST_EXCLUDES` in
  `scripts/check_licensing.py:46-51` adds exactly `autobyteus-application-devkit/tests/fixtures/starter-0.2.0/` under
  the existing "developer-owned manifests" comment (one added line of reason, citing the ticket as the file's other
  comments do); `tests/fixtures/` as a whole stays checked. `scripts/tests/test_check_licensing.py` adds
  `test_devkit_starter_0_2_0_fixture_manifest_is_ignored` and `test_other_devkit_fixture_manifest_is_checked` (another
  fixture's manifest is still flagged, with the exact violation line). The fixture is unchanged. Rerun by this review
  in the worktree at `a7d68f4bb0`: `check_licensing.py` "Licensing is consistent." exit 0; hygiene exit 0. Reused:
  IMP-19 (licensing tests 14 OK), IMP-20 (guard: the entry removed, the fixture is flagged and the new case fails;
  devkit `test` 116/116 with AC-008).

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
- Round 2: the full `1fe7795f0f` diff, plus the code it relies on: the writer's compare-before-write
  (`application-declarations-writer.ts:54`), the watcher's ignore of `.autobyteus/` (`application-project-watch.ts:23`,
  so deleting the declarations in the AC-003 test triggers no rebuild), and every reader of the declared values
  (`git grep`: only `application-configuration.ts:148` in source; no example app or the starter reads
  `configuration.read()` values, so widening the type breaks no in-repository code).

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes (SR-006). UC-011 (release) is delivery's step 9, not this round.
- Design spec's use cases and production paths verified against the implementation: Yes, every DS-* spine and Data
  Contract row traced to code (table below). Round 1 found one Data Contract row contradicted by the host (CR-001);
  SR-007 corrected the row (A-19) and the code now follows it.
- Design review report and round confirmed: ARCH-REV-002 Pass (round 1); ARCH-REV-003 Pass on SR-007 (round 2).
- Behavior-basis status: `Confirmed`.
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `typecheck.ts:8-11` → `runProjectTypeCheck` (`project-type-check.ts:34-45`: tsconfig rule, project `tsc`, declarations, `tsc -b`, `Type check failed.`); `pack.ts:10` checks before `packApplicationProject`; starter's four tsconfigs. Devkit test: errors in page, backend (`document`), shared, both commands, no `dist` | — |
| UC-002 | Confirmed | contracts `ApplicationQueryHandler`/`CommandHandler` as methods; backend SDK `defineApplication` → `DefinedApplication<D>` (`index.ts:46-60`); frontend `ApplicationBackendClient<D>` with `ApplicationBackendCallArgs`/`Result` (`application-client.ts`); type test (typo, wrong field, missing input, `Date`→`string`) | — |
| UC-003 | Confirmed | `startProjectTypeCheckWatch` at `standalone-development-session.ts:88`, `studio-development-session.ts:30`; closed at `:40` / `:47,50`; `[typecheck]` prefix; reload path untouched. Round 2: every watched change refreshes the declarations while the watch runs (`if (typeCheckWatch)`, `1fe7795f0f` standalone `:96`, Studio `:40`), before the rebuild; the writer writes only on a difference (`application-declarations-writer.ts:54`). AC-003 test, extended with a page save that restores deleted declarations | — (CR-002 resolved) |
| UC-004 | Confirmed | `application-worker-entry.ts:36` (source maps), `:161-162` (stack to redacted stderr, then message-only answer); supervisor `:76-77` echo; launcher `:136`; standalone `:311` `process.stderr`; Studio `:59` `null`; atomic pack `sourceMaps: true`; `pack` default `false` | — |
| UC-005 | Confirmed | three apps on the starter layout, `typecheck`/`test` scripts, TS frontends, Computer Desk typed calls, five tests moved, baseline −5 | — |
| UC-006 | Confirmed | `load-application-devkit-config.ts:37` (both → error), `:49` `.ts` via `importTypeScriptConfigModule` (temp `.mjs` in root, removed in `finally`); watcher watches both candidates | — |
| UC-007 | Confirmed | untyped defaults (`M = undefined`); no tsconfig → `pack` skips the check; `starter-0.2.0` fixture test | — |
| UC-008 | Confirmed | writer (`application-declarations-writer.ts`), `ApplicationDeclarations` (`backend-sdk index.ts:9`), contracts mapping types, `NoUndeclaredAgentTools` (`:38`). Round 2: every declared non-secret value is `DeclaredFieldValue<F> \| null` (`application-declared-types.ts:74` at `1fe7795f0f`, comment `:66-71`), as the host's `readForBackend` gives and SR-007's Data Contract row states | — (CR-001 resolved) |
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
| C-08 (round 2) | Declarations refresh now runs on every `dev` change: extra work, or a write that re-triggers `tsc --watch` or the watcher | UC-003, DS-002 | every save under `dev` | one read of `application.json` and of the current file; a write only when the content differs (`application-declarations-writer.ts:54`); `.autobyteus/` is ignored by the watcher (`application-project-watch.ts:23`), so no rebuild loop | code | Reject | — | No consequence |
| C-09 (round 2) | The AC-003 test and guard IMP-15(a) exercise only the standalone session; the Studio session has the same change | UC-003 | Studio `dev` | the Studio condition is the same one line (`studio-development-session.ts:40`), before `buildAndReload` | code | Reject | — | The shared behavior is proven once; a second end-to-end run adds nothing the code does not show |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | All spines traced (table above). Round 2: CR-002 resolved, dev refreshes the declarations on every watched change (both sessions); IMP-14 (devkit 116/116 with the extended AC-003) and IMP-15(a) (the old condition times out on the page-save step) | — |
| Implementation matches behavior-defining supplements | 1 | Pass | G1–G9 map to D-1..D-9, all present | — |
| Data contract followed | 2 | Pass | Listing entry, package file, declarations file, stack report, `createTestHandlerContext` message match the contract. Round 2: CR-001 resolved; settings values `\| null` for every field, matching SR-007's row and the host; README, guide (null check in the example, the `read()` note, the TypeScript section) and comment agree; IMP-13 (contracts 15/15, backend SDK 14 + both type programs, three apps' typecheck, server 0 production errors) and IMP-15(b) (the old branch leaves two `@ts-expect-error` unused) | — |
| Persisted-data transition | 2 | Pass | `Not Affected`; nothing stored changes | — |
| Reusable owned structures | 2 | Pass | `ApplicationBackendCalls`, `JsonSerialized`, mapping types in contracts; one tsconfig layout per project (by design) | — |
| Shared-structure tightness | 2 | Pass | `ApplicationDeclarations.manifest` = `agentTools` + `configurationFields` only; listing entry frozen fields only | — |
| Data-flow spine preserved | 3 | Pass | DS-001/008 check in commands, never in `package/`; DS-002 attached at create, `runProjectTypeCheck`, watch start, every watched `dev` change (SR-007); DS-005 at the worker catch; DS-006 at config load | — |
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
| Test scenarios and assertions | 11 | Pass | AC-001/003/007/008/009/010/011 tests assert the requirement; the stack-report test asserts `pricing.ts:4` and no `entry.mjs` line; QR-002 case. Round 2: the declared type test asserts a `number` and a `multiChoice` with a default may be `null` (`@ts-expect-error` on a non-null assignment), and AC-003 deletes the declarations, saves a page file and waits for them to come back; both fail on the old code (IMP-15) | — |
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
| Round 2 (`1fe7795f0f`): `application-declared-types.ts`, both `dev` sessions | — | net −1, +2, +2 lines (comments) | Pass | Pass | Pass | Pass | — | — |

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
  - `autobyteus-application-backend-sdk/README.md:88-90`, the contracts comment and the guide
    (`docs/custom-application-development.md:132`, `:468`, `:478-480`): updated in round 2 with CR-001's fix; they agree
    with the code and the host.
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
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — (CR-002 resolved in round 2) |
| 2 | Data Contract And Data-Model Tightness | 10 | — (CR-001 resolved in round 2) |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10 / 10 (summary only). Pass bar 9.2 in every category: met. Round 1 was 9.5 (category 1 = 7, category 2 = 8);
both scores rise only because CR-001 and CR-002 are resolved, verified in `1fe7795f0f`.

## Findings

No open findings. Round 1's findings, kept for their IDs:

### Prior finding resolution (round 2)

| Finding | Round 1 | Round 2 status | Evidence |
| --- | --- | --- | --- |
| CR-001 | Medium, Design Impact | Resolved | SR-007 (A-19, Data Contract row, UC-008 validation row; ARCH-REV-003 Pass). Code at `1fe7795f0f`: `application-declared-types.ts:74` `DeclaredFieldValue<F> \| null`, the `default → never` branch removed; comment `:68-70` gives the host's reason; README `:88-90`; type test asserts nullability for a `number` and a `multiChoice` with a default and keeps `?? []` usage compiling; guide example `values.draftTone ?? "friendly"` (`:468`) and the `read()` note (`:478-480`). Host unchanged, as the Scope Guardrail requires. IMP-13 Pass; IMP-15(b): the old branch fails the type program |
| CR-002 | High, Local Fix | Resolved | `standalone-development-session.ts:96`, `studio-development-session.ts:40`: `if (typeCheckWatch)` before the rebuild, with a comment naming the watcher's coalescing; no tsconfig → no watch → no write, as before. `writeApplicationDeclarations` stays the one writer. AC-003 extended (delete, page save, declarations back); IMP-14 116/116; IMP-15(a): the old condition times out |

### CR-001 — Medium, category 2 — declared settings with a `default` are typed never `null`; the host gives `null` (Resolved, round 2)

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

### CR-002 — High, category 1 — `dev` can skip the declarations refresh after an `application.json` edit (Resolved, round 2)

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

- Follow-ups this review added: None (rounds 1–3 and CRR-006). FU-004 and FU-005 (implementation) read correctly as outside
  this ticket.

## Classification

- Round 4 (CRR-007): `Pass`, CR-003 resolved. CRR-006 (failure-origin): `Local Fix`, implementation (CR-003). Rounds 2–3: `Pass`. Round 1 was `Design Impact` (CR-001) with an implementation `Local Fix` (CR-002).

## Recommended Recipient

- CRR-007: API/E2E (API-10 on a fresh clone, the devkit test, the licensing script's tests); implementation informed.
  CRR-006 went to `/implementation_engineer` (CR-003).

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
- Round 2: verify-packed (IMP-02) was not rerun on `1fe7795f0f`. The rework changes a contracts type alias that ships
  in the packed `.d.ts`, but the starter declares no settings, so the packed run exercises no changed path; the
  reason recorded in the handoff holds. API/E2E reruns it with its suite on the final tree.
- The SR-007 and ARCH-REV-003 documents and `docs/design-cases.md` are still uncommitted in the worktree (their
  owners'); delivery needs them committed.

## Latest Authoritative Result

- Review Decision: `Pass` (round 4, `CRR-007`: CR-003 resolved). Score 10/10, every category 10; no open findings,
  no `Low` findings. CRR-006 (failure-origin, `Local Fix`) is superseded by this result.
- Review Entry Point: `Implementation Review`, round 4, `Targeted Delta Review` (IR-004: `df3d9a19ff`, two files,
  `scripts/check_licensing.py` and its test, within CR-003)
- Recommended Recipient: API/E2E (API-10 on a fresh clone of the fixed commit; the devkit test; the licensing tests)
- Earlier implementation-review result (CRR-004), kept below for reference:
- Review Scope: `Targeted Delta Review` (round 3, `CRR-004`: IR-003, D-10, test-only; see "Round 3" above)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10. No open findings; no `Low` findings.
- Recommended Recipient (CRR-004): API/E2E
- Notes: CR-001 and CR-002 are resolved as round 1 required, within their own files; the rest of round 1's evidence
  (spines, owners, dependency graph with no new cycle and every new edge planned, sizes) is unaffected and carried
  forward. Checks reused: IMP-13, IMP-14, IMP-15 on `1fe7795f0f`; IMP-01/02/04/07/12 on `df06fa4152`, which the rework
  does not touch beyond the reasons above. Round 3: D-10 matches its Change Scope row; IMP-16 (33/33), IMP-17 (3 of 3)
  and IMP-18 (fails on the old write) reused. For API/E2E: AC-013 on macOS arm64 is proven by IMP-16/17; Linux is not
  run. API-REV-001's other results are on product code that `e0dd1a4823` does not touch.
