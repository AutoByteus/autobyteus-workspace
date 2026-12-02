# Code Review Report — application-configuration-follow-ups (autobyteus-39)

This report holds the latest complete source-review result. Round A (application pages isolated from the node) passed in CRR-002 and is delivered (DR-001). Its findings CR-001 and CR-002 are resolved; their history is in `code-review-revision-record.md` (CRR-001, CRR-002) and in git (`578523e59c:…/code-review-report.md`). The result below is Round B's.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004; REQ-008…REQ-011, AC-009…AC-014)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (where the design cites F-12…F-16)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-004, SR-005)
- Design Spec Reviewed As Context: `design-spec.md`, part "Design Spec — Round B" (SR-005, Ready); design case 37 in `docs/design-cases.md`
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-006, FU-007)
- Relevant Solution Revision IDs: SR-004, SR-005
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-003 Pass; notes N-B1, N-B2, N-B3; MP-B01, MP-B02). The working-tree copy has uncommitted edits by another role; I read it as context only.
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002, ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-003, IR-004; checks IMP-15…IMP-22)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-003, IR-004
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Current Review Round: 4 (second round of Round B)
- Review Scope: round 3 `Full Review` of the Round B code (`git diff 9cd1281f13..c675225437`); round 4 `Targeted Delta Review` of `git diff 55d78eb765..c68b3b2a75`
- Review Scope Evidence (round 4): the delta touches only the two findings' files. CR-003: `src/index.ts`, 2 export lines removed. CR-004: devkit `standalone-application-target.ts`, `start.ts`, `standalone-development-session.ts`, `config.ts`, plus the devkit test's read-count assertions. No spine, rule, server behavior or shared interface outside the devkit resolver changes. Round-3 evidence for every other check carries forward.
- Trigger: round 3: Implementation Engineer, IR-003, code `c675225437`. Round 4: IR-004 Local Fix, code `c68b3b2a75`, HEAD `3d37407b2e`. Round B base `9cd1281f13`
- Prior Review Round Reviewed: 3 (CRR-004, Fail)
- Latest Authoritative Round: 4
- Failure-origin fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. 17 changed source files in three packages (server, devkit, web). Committed transitions now delete vault entries, and a second process writes a running host's data dir and handles secret input. Confirmed.

## Review Scope

- Changed implementation and behavior reviewed, in full:
  - Server: `standalone-data-dir.ts`, `standalone-application-configuration.ts`, `start-standalone-application-host.ts`, `startup/migrations.ts`, `application-catalog-transition-plan.ts`, `application-catalog-transition-service.ts`, `application-configuration-service.ts`, `src/index.ts`.
  - Devkit: `commands/config.ts`, `standalone/standalone-application-target.ts`, `commands/start.ts`, `development/standalone-development-session.ts`, `cli.ts`, `package.json`.
  - Web: `applicationSetupHeader.ts`, `ApplicationLaunchSetupPanel.vue`, both localization catalogs.
  - Docs: GLOSSARY, `docs/modules/applications.md`, devkit README, `docs/custom-application-development.md`.
- Also read, because the paths reach them: `application-development-project-state.ts`, `load-application-devkit-config.ts` (the config import with `?mtime=`), the devkit's `cli.ts` error path, the server `package.json` (`"private": true`), the base `src/index.ts`.
- Tests read proportionately:
  - `tests/application-config-command.test.mjs` (in full);
  - the names and key assertions of the plan unit test, the transition unit test, the real-vault transition integration test, the host order test and the panel and header specs.
- Run by the reviewer:
  - `git diff --name-only 9cd1281f13..c675225437 | grep /dist/`: empty.
  - `pnpm exec vitest run tests/architecture --testTimeout=180000` on HEAD: `Test Files 14 passed (14)`, `Tests 73 passed (73)`. The implementation's whole-suite run (IMP-16) had architecture timeouts under load.
- Round 4: read the whole delta and the new test assertions. `git grep` finds no use of the two removed exports. Each action resolves the project state once: `start.ts` l.20, `config.ts` l.177 and the dev session l.44. The resolver is now synchronous and only takes `state`; its import in `config.ts` is type-only for the project state, so it loads no server module. I accepted IMP-21 (typechecks at baseline) and IMP-22 (devkit 28/28 including the read counts; server architecture plus standalone-host units 17/93); their code has not changed since.
- Explicit exclusions: a real terminal for the hidden prompt, the rendered header, the whole integration and E2E suites, and a host under write load. These are API/E2E's, as the handoff says. I accepted IMP-15…IMP-20 without rerunning them; the code they exercise has not changed since.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: Yes.
  - REQ-008: an operator command for one standalone app's data dir, working with the host running or stopped. Secrets come from a hidden prompt or stdin, never argv or output. Validation follows Studio's rules, and a running host sees the change on its next read.
  - REQ-009: after every committed transition, really-gone apps lose their secrets. Invalid apps keep theirs, removal includes invalid apps, and a rollback removes nothing.
  - REQ-010: the DEC-006 header texts.
  - REQ-011: closed by decision (FU-006).
- Design-spec behavior map verified against the implementation: Yes (table below).
- Design review confirmed: ARCH-REV-003 Pass.
  - N-B1: the old invalid ids are passed to both commits; the restoring commit's plan is not used; both rollback shapes are tested.
  - N-B2: fixed busy line.
  - N-B3: stdout carries only the command's lines, and a test asserts it.
  - MP-B01 and MP-B02: the doc line is present.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| BEH-005 | Confirmed | The CLI parses arguments and resolves the target (`resolveStandaloneApplicationTarget`; `--dev` refused with overrides). It reads the secret before the data dir opens: piped stdin less one trailing newline, or a raw-mode hidden prompt on a TTY. Then `openStandaloneApplicationConfiguration`: validate the package, resolve the host config with the host's defaults, Part 1, Part 2 (Prisma CLI output to stderr), `initializePrisma`, vault, then compose `ApplicationConfigurationService` with the store and secrets. One `getView`, then one `saveChanges`, each mapped to `StandaloneDataDirBusyError` on `SQLITE_BUSY`. The changed field's line goes to stdout, and `close()` runs in `finally`. The whole command runs with `console.log`/`console.info` on stderr. Refusals become `<key>: <message>` lines, and `cli.ts` prints the message to stderr with exit 1. The host calls Parts 1 and 2 at their old positions (host order test, design case 37). Running host: IMP-18 test 2 reads the new value and resolves the new secret without a restart | — |
| BEH-006 | Confirmed | The plan computes `goneApplicationIds` = (old valid ∪ old invalid) − (candidate valid ∪ candidate diagnostics). `runPackageTransitionExclusive` reads the package's live diagnostics and passes them to both commits; clean-up runs after the `try`, for every kind, before `finalizeAfterCommit`. `reloadAndReenter` reads the app's live diagnostic and cleans up directly after `commitAndRecover` inside the `try`, so a failure goes to quarantine and removes nothing. `removeSecretsOfGoneApplications` never throws and uses the `withExisting…` methods | — |
| BEH-007 | Confirmed | `buildApplicationSetupHeader({ loaded, slotCount, hasSettings })`, where `loaded` = neither load is pending or failed. Pill only while loading; settings only; both; otherwise today's texts. DEC-006 en and zh-CN texts match the requirements | — |
| BEH-008 | Confirmed | Nothing built; FU-006 records it | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-006 | BEH-005 | Operational | Standalone operator / app developer | Configure a standalone app | `autobyteus-app config …`, and `start`/`dev` resolving the same target | Normal | as BEH-005; `start` and the `dev` session resolve their package and data dir through the same resolver on every run or rebuild | Values and secrets stored; host reads them | Requirements SCN-006, AC-009 | Supported Normal Scenario | Use |
| SCN-007 | BEH-006 | System | Package reload, single-app reload, removal | Clean up secrets of gone apps only | Studio reload/remove, devkit reload | Normal | as BEH-006 | Gone apps lose secrets; invalid keep them; rollback removes nothing | Requirements SCN-007, AC-010…AC-012 | Supported Normal Scenario | Use |
| SCN-008 | BEH-007 | User | Studio user | Understand the setup page | Setup page, Configure panel | Normal | as BEH-007 | DEC-006 texts | Requirements SCN-008, AC-013 | Supported Normal Scenario | Use |
| CON-P7 | Principle 7 | Contract | — | No dead code in touched files | `autobyteus-server-ts/src/index.ts` (a private workspace package) | — | Its exports are consumed only inside the repository | Every export has a consumer | `"private": true` in `autobyteus-server-ts/package.json` | Governing contract | Use |
| CON-P11 | Principle 11; design Ownership Map ("the only place these paths exist") | Contract | — | One owner derives each fact | devkit `start`, `dev`, `config` | — | Project state (config + manifest) → target | Derived once per action | Design spec Round B, Ownership Map and Interface table | Governing contract | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-B1 | `src/index.ts` exports `StandaloneDataDirBusyError` and `ApplicationConfigurationVaultError`, which nothing outside the server imports | CON-P7 | This change added them | The devkit relies on the messages, not the classes (`config.ts` uses only `ApplicationConfigurationChangeError` from the server module). No test imports them through the package. The server package is private, so there is no consumer outside the repository | `grep -rn "ApplicationConfigurationVaultError\|StandaloneDataDirBusyError"` over devkit `src`/`tests` and server `src`/`tests`: only their own definitions, internal uses and `index.ts` | Promote | This ticket | Dead exports added by the change: remove both from `index.ts`. The classes stay where they are used. **CR-003** |
| C-B2 | `start.ts` and `standalone-development-session.ts` resolve the project state, and then `resolveStandaloneApplicationTarget` resolves it again | CON-P11; SCN-006 | Every `autobyteus-app start` and every `dev` rebuild (each saved source file) | `start.ts` l.19 `loadApplicationDevkitConfig(projectRoot)`, then the resolver's `resolveApplicationDevelopmentProjectState` loads the config and reads the manifest again. `buildAndStart` l.42 `resolveApplicationDevelopmentProjectState`, then the resolver (l.53) repeats it. `loadApplicationDevkitConfig` imports the user's `autobyteus-app.config.mjs` with `?mtime=${Date.now()}`, so each load evaluates it as a new module, which stays in the module cache for the life of the process. The command evaluates the user's config twice per action and keeps one more module instance per `dev` rebuild. Within one rebuild the caller's `state` (port, `standalone.enabled`) and the target's manifest id come from two separate reads | Code above; `load-application-devkit-config.ts` l.27 | Promote | This ticket | Principle 11 ("each fact is derived by one owner; others read the returned result"); the design names the resolver the one owner of these facts. Response: the resolver takes the already resolved project state (or returns it with the target), so each action reads the config and manifest once. **CR-004** |
| C-B3 | `runMigrations` gains `output: "inherit" \| "stderr"`, used only by the command | N-B3 | — | Default unchanged for every existing caller; the host test asserts the host passes none | Diff; handoff "Important Assumptions" | Reject (deviation recorded, reason holds) | — | The smallest change that keeps Prisma's report off the command's stdout |
| C-B4 | The server module is imported dynamically inside the console-redirect window | N-B3 | — | `autobyteus-ts` prints on load; the redirect must surround the load | `config.ts` l.169-172 | Reject (deviation recorded, reason holds) | — | Needed for the stdout contract; the CLI already loads commands dynamically |
| C-B5 | A failed single-app reload quarantines and removes nothing | REQ-009 | — | Existing behavior; clean-up sits after the commit inside the `try` | Integration test "single-application reload … whose readiness fails is quarantined and removes no secret" | Reject | — | As designed (N-B1) |
| C-B6 | The busy mapping does not see a busy error from the Prisma CLI step (its output goes to stderr, not into the error) | N-B2 | Host running | The command runs `migrate deploy` on `db/production.db`. The collisions the design names are short `BEGIN IMMEDIATE` transactions on each app's `platform.sqlite` (ARCH-REV-003), which `getView`/`saveChanges` map. IMP-18 test 2 ran the command against a running host without a busy failure | Code; IMP-18 | Reject | — | No supported scenario shows the migration step meeting a lock; a failure there is still value-free |
| C-B7 | The hidden prompt adds control characters other than Enter, Backspace and Ctrl-C (for example Ctrl-D, arrow keys) to the value | SCN-006 | — | A pasted or typed key with stray control bytes would be saved as typed | `config.ts` l.98-105 | Reject (suggestion) | — | The supported action is typing or pasting a key and pressing Enter. API/E2E's real-terminal check (handoff hint) covers it |
| C-B8 | Two processes initialize a fresh data dir's vault at the same moment | — | — | Requires a first `start` and a first `config` at the same instant | — | Reject | — | Contrived timing |
| C-B9 | `ApplicationLaunchSetupPanel.vue` stays above 500 raw lines | Size rule | — | Effective lines 492 → 490; raw lines 529 → 527 | Size audit | Reject | — | Not over the limit and not grown |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved | Pass | Missing invariant (gone vs invalid) fixed by an explicit rule in the plan; duplicated data-dir steps shared as named parts; literal paths moved to one resolver | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | DEC-006 texts match en and zh-CN catalogs character for character | — |
| Data-flow spine inventory clarity and preservation | Pass | DS-B1, DS-B2 and DS-B3 traced in code in the designed order. Host order unchanged, asserted step by step | — |
| Ownership boundary preservation and clarity | Pass | The command owns typing, input and output only; validation, storage and vault belong to the configuration service. The plan owns the gone rule, the service owns removal | — |
| Off-spine concern clarity | Pass | Busy mapping at the configuration access boundary; console redirect in the command; Prisma output choice in the migration owner | — |
| Existing capability/subsystem reuse check | Pass | Reuses the host's resolver, validator and data-dir parts, the configuration service, the shared validator and `removeSecretsOfGoneApplications` | — |
| Reusable owned structures check | Pass | Round 4: the resolver owns the target paths and reads nothing; each action resolves the project state once and passes it in (C-B2 resolved). The devkit test counts one evaluation of the project config per `config` run and per `start` | — |
| Shared-structure/data-model tightness check | Pass | `goneApplicationIds` is added to the plan, with a doc comment that clarifies `removedApplicationIds`; no overlap | — |
| Repeated coordination ownership check | Pass | One clean-up rule for every kind, in two call positions that differ for a stated reason | — |
| Empty indirection check | Pass | `openStandaloneApplicationConfiguration` composes several owners across a process boundary; the data-dir parts are steps called by two roots; `buildApplicationSetupHeader` owns the variant rule | — |
| Scope-appropriate separation of concerns and file responsibility | Pass | One concern per new file | — |
| Ownership-driven dependency check | Pass | Devkit → server only through `src/index.ts`; transition plan pure | — |
| Visible dependencies check | Pass | Everything is passed in by the command's composition. It reuses the existing `getSecretVaultRuntime()`/`appConfigProvider` lookups exactly as the host does: initialized before use, and `requireService()` fails loudly | — |
| Authoritative Boundary Rule check | Pass | The command never touches the store or the vault directly | — |
| File placement check | Pass | `standalone-application-host/` for the data dir and the access; `devkit/src/standalone/` for the target | — |
| Flat-vs-over-split layout judgment | Pass | — | — |
| Interface/API boundary clarity | Pass | Explicit identity shapes (package root + local id + data dir; mode `start`/`dev`) | — |
| Naming quality (Principle 15) | Pass | "Gone application" and "standalone data dir" are in the glossary; the rename has no alias | — |
| No unjustified duplication in changed scope | Pass | Round 4: C-B2 resolved | — |
| Patch-on-patch complexity control | Pass | — | — |
| Dead code removed in the touched files (Principle 7) | Pass | Round 4: both exports removed (C-B1 resolved). Also removed correctly: `closeRepositoryResources` (moved), the unused host imports and `readApplicationSourceManifest` in `start.ts` | CR-003 |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | Plan unit tests one per Data Contract row. Real-vault integration tests cover AC-010…AC-012 and both rollback shapes. CLI tests use real data dirs (stopped, running host, `--dev`, read-only vault, busy lock), with no secret in argv, stdout or stderr and exact stdout lines. Header specs cover both locales | — |
| Test fixtures/helpers reusable, structure coherent | Pass | Reuses `buildConfigurationProbePackage` and the project's `test-vault setup` | — |
| No stale, duplicated, or compatibility-only tests | Pass | Rename followed in journal-recovery and configuration-service tests | — |
| API/E2E readiness for the next workflow stage | Pass | Handoff lists the real-terminal, load, Studio and rendered checks | — |

## Source File Size And Structure Audit (If Applicable)

Effective non-empty lines (`grep -cv '^\s*$'`) on `9cd1281f13` and on HEAD (raw in parentheses).

| Source File | Before | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| devkit `src/commands/config.ts` | 0 | 185 (204) | Pass | Pass | Pass | Pass | — | — |
| devkit `src/standalone/standalone-application-target.ts` | 0 | 37 (39) | Pass | Pass | Pass | Pass | — | CR-004 |
| devkit `src/commands/start.ts`, `development/standalone-development-session.ts`, `cli.ts` | 49 / 85 / 51 | 47 / 85 / 56 | Pass | Pass | Pass | Pass | — | CR-004 |
| server `standalone-application-configuration.ts` | 0 | 106 (112) | Pass | Pass | Pass | Pass | — | — |
| server `standalone-data-dir.ts` | 0 | 68 (72) | Pass | Pass | Pass | Pass | — | — |
| server `start-standalone-application-host.ts` | 428 | 401 (408) | Pass | Pass | Pass | Pass | — | — |
| server `startup/migrations.ts` | 243 | 255 (287) | Pass | Pass | Pass | Pass | — | — |
| server `application-catalog-transition-service.ts` | 187 | 209 (223) | Pass | Pass | Pass | Pass | — | — |
| server `application-catalog-transition-plan.ts` | 26 | 40 (42) | Pass | Pass | Pass | Pass | — | — |
| server `application-configuration-service.ts` | 237 | 238 (256) | Pass | Pass | Pass | Pass | — | — |
| server `src/index.ts` | 17 | 24 (24) | Pass | Pass | Pass | Pass | — | CR-003 |
| web `ApplicationLaunchSetupPanel.vue` | 492 | 490 (527) | Pass | Pass | Pass | Pass | — | — |
| web `applicationSetupHeader.ts`; en / zh-CN catalogs | 0; 226 / 225 | 26; 231 / 230 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Rename without alias; no dual clean-up path |
| No legacy old-behavior retention in changed scope | Pass | `kind === "remove"` removed; literal standalone paths gone from `start.ts` and the dev session |
| Dead code removed in the touched files and modules | Pass | Round 4: CR-003 resolved |
| Approved persisted-data transition decision followed | Pass | `Not Affected`; no schema change |
| No version-specific dual reads/writes or old-shape fallback | Pass | — |
| Approved transition mechanics match the reviewed design | Pass | N/A (no migration) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

Round 4: none remain. The two items below were removed in IR-004 (`c68b3b2a75`).

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/index.ts`: `StandaloneDataDirBusyError` export | DeadCode | No importer through the package (devkit `src`/`tests` grep empty); the server package is private | An export added by this change that nothing uses | Remove the export (the class stays, used in `standalone-application-configuration.ts`) |
| `autobyteus-server-ts/src/index.ts`: `ApplicationConfigurationVaultError` export | DeadCode | Same | Same | Remove the export (the class stays, used by the secrets owner and `application-route-error.ts`) |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new operator command, a changed clean-up rule, new glossary terms, new header texts.
- Files or areas likely affected: already updated (devkit README, `docs/custom-application-development.md`, `docs/modules/applications.md`, GLOSSARY). If CR-003 removes the exports, the module doc's mention of `StandaloneDataDirBusyError` still holds, because it names the class, not an export.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-B01 | Confirmed | The implementation reads a deleted package root as gone, as approved; the doc line is present |
| MP-B02 | Confirmed | A missing `application.json` with the folder kept reads as gone (E2E API-29); a present invalid manifest reads as invalid (AC-011 tests) |

No new or reclassified premise.

## Review Scorecard (Mandatory)

- Overall score: 9.50 / 10 (simple average; not the decision rule)
- Pass bar applied: every category ≥ 9.4.

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| `1` | `Data-Flow Spine Inventory and Clarity` | 9.5 | DS-B1…B3 in the designed order; host order unchanged and asserted | — | — |
| `2` | `Ownership Clarity and Boundary Encapsulation` | 9.5 | Command, configuration service, plan and data-dir parts each own their part; no boundary bypass | — | — |
| `3` | `API / Interface / Query / Command Clarity` | 9.5 | Explicit identity shapes; the command's operator contract matches the design; the server package exports only what the devkit uses; the resolver's interface takes the resolved state | — | — |
| `4` | `Separation of Concerns and File Placement` | 9.5 | One concern per new file, in the owning folders | — | — |
| `5` | `Shared-Structure / Data-Model Tightness and Reusable Owned Structures` | 9.5 | `goneApplicationIds` is clean; one resolver owns the target paths, and each action derives the project state once (CR-004 resolved, read count tested) | — | — |
| `6` | `Naming Quality and Local Readability` | 9.5 | "Gone application" defined and used consistently; the rename covers the log line and doc comments | — | — |
| `7` | `API/E2E Readiness` | 9.5 | Real-data-dir CLI tests, real-vault transitions, both rollback shapes, built-server API-29; architecture tests pass on HEAD | — | — |
| `8` | `Runtime Correctness And Behavioral Fidelity` | 9.5 | The gone rule, clean-up positions, secret input order (read before open; Prisma cannot read stdin first), busy mapping and the stdout contract are correct | — | — |
| `9` | `No Backward-Compatibility / No Legacy Retention` | 9.6 | Rename without alias; old condition removed | — | — |
| `10` | `Cleanup Completeness` | 9.5 | Host helper moved, imports removed, literal paths replaced, unused exports removed (CR-003 resolved) | — | — |

## Findings

### CR-003 — Two exports of the server package that nothing uses (Local Fix, implementation) — Resolved in IR-004, verified in CRR-005

- Contract: Principle 7 (no dead code in touched files). `autobyteus-server-ts` is a private workspace package, so only in-repository consumers count.
- Evidence: `src/index.ts` l.18-24 adds `StandaloneDataDirBusyError` and `ApplicationConfigurationVaultError`. No file in the devkit (`src`, `tests`) or anywhere else imports either through the package. The command relies on the errors' messages, which `cli.ts` prints.
- Required action: remove both exports. The classes stay where they are used.

### CR-004 — The project state is derived twice per `start` and per `dev` rebuild (Local Fix, implementation) — Resolved in IR-004, verified in CRR-005

- Contract: Principle 11 ("each fact is derived by one owner; other parts read the returned result"). The design names `standalone-application-target.ts` the one owner of these facts.
- Scenario: SCN-006, any `autobyteus-app start` and every `dev` rebuild.
- Evidence:
  - `start.ts` calls `loadApplicationDevkitConfig(projectRoot)` and then `resolveStandaloneApplicationTarget`, which calls `resolveApplicationDevelopmentProjectState` (config + manifest) again.
  - `standalone-development-session.ts` `buildAndStart` calls `resolveApplicationDevelopmentProjectState` and then the resolver, which repeats it.
  - `loadApplicationDevkitConfig` imports the user's `autobyteus-app.config.mjs` with `?mtime=${Date.now()}`, so each call evaluates the config again as a new module, retained by the module cache.
- Consequence:
  - The user's config is evaluated twice per action, and one more module instance is kept per `dev` rebuild.
  - Within one rebuild, the port and `standalone.enabled` come from one read and the application id from another.
- Required action: let the resolver take the already resolved `ApplicationDevelopmentProjectState`, or return it together with the target, so each action reads the config and the manifest once. `config.ts` resolves once either way.

## Follow-ups

- Follow-ups this review added: None.
- FU-006 and FU-007 (design) checked. FU-007 (apps dropped while the server is stopped) leaves the delivered rule as good as specified: REQ-009 is about committed transitions. FU-006 is closed by decision.

## Classification

- Round 4: none (Pass). Round 3 was `Local Fix` (implementation) for CR-003 and CR-004; both are resolved.
- Non-blocking note: the comments in `standalone-development-session.ts` and the resolver say the config is read once per `dev` rebuild. That holds for the project state. `packApplicationProjectAtomically` → `package-assembler.ts` l.68 reads the config again for packing, as it already did on the base branch, so the comments could say "the project state" rather than "the config". No behavior impact.

## Recommended Recipient

- `/api_e2e_engineer` (implementation review passed); `/implementation_engineer` gets the informational pass note.

## Residual Risks

- A host under write load could meet the command's write more often than the tests show; the fixed busy line answers it, as the design accepts. The handoff asks API/E2E to watch for it.
- The hidden prompt at a real terminal (raw mode, Backspace, Ctrl-C) is untested here.
- MP-B01: an unreadable package root at reload removes the package's secrets (approved; unmounted drives are out of scope).

## Latest Authoritative Result

- Review Decision: `Pass` (CRR-005)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass` (MP-B01, MP-B02 Confirmed)
- Score Summary: 9.50 average; every category ≥ 9.4
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: Classification Medium / High confirmed. The behavior is correct and well tested: the gone-versus-invalid rule, the clean-up positions with both rollback shapes, the host's unchanged order, the secret input path, the busy line and the stdout contract. Round 4 verified both cleanup fixes (CR-003, CR-004).
