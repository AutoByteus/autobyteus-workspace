# Implementation Handoff — application-configuration-follow-ups (autobyteus-39), Round B

Worktree `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups`, branch `codex/application-configuration-follow-ups`, Round B base `9cd1281f13` (ARCH-REV-003 recorded; Round A delivered on `origin/personal` @ `fb5ee68322`). Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/`. Code commits: `c675225437` (Round B), `c68b3b2a75` (IR-004: CR-003, CR-004). Ticket docs and evidence `IMP-15…IMP-22` follow them. Scope: Round B only (items 2, 3, 4: REQ-008…REQ-010, AC-009…AC-013). REQ-011/AC-014 is closed by decision (FU-006): nothing built. Round A's handoff content (IR-001, IR-002) is superseded here; its evidence IMP-01…IMP-14 stays in `evidence/`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (architectural risk High) and passed: ARCH-REV-003 on SR-005 (after ARCH-REV-002 Fail, AR-B01). `get_handoff_rules` for this result: Large or High → `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (SR-004; REQ-008…REQ-011, AC-009…AC-014)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-004, SR-005)
- Design spec (required on every route): `design-spec.md`, part "Design Spec — Round B" (Ownership Map host order and command order, Data Contract, Change Sequence, escalation triggers); design case 37 in `docs/design-cases.md`
- Design review report: `design-review-report.md` (ARCH-REV-003 Pass)
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: N/A (initial Round B implementation)

## Current Implementation Summary

- Implementation cycle: `Local Fix` (Round B)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-004` (Local Fix for CRR-004 CR-003, CR-004; IR-003 is the Round B baseline)
- Related solution revision IDs: SR-004, SR-005
- Related architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003
- Related code-review revision IDs: CRR-004
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Review notes applied: N-B1 (both rollback shapes, real vault), N-B2 (fixed busy line), N-B3 (stdout carries only the command's lines; tested), host order at every position (asserted), clean-up positions as noted, QR-003 (no secret in argv, output or logs; tested)

**Item 2 — `autobyteus-app config`.** `list`, `set <key> <value>`, `set-secret <key>` (hidden prompt on a terminal, else piped stdin less one trailing newline; never argv), `clear <key>`, on the `start` data dir (`--project-root`, `--package-root`, `--data-dir` as `start` takes them) or `--dev` (the dev session's package and data dir; refused with `--package-root`/`--data-dir`). The devkit types the value by the field's kind and prints lines; validation, storage and the vault are the server's, through `openStandaloneApplicationConfiguration` (new, exported). It validates the package and derives the application ID as the host does, opens the data dir with the host's own parts (`standalone-data-dir.ts`: Part 1 `loadStandaloneDataDirConfig`, Part 2 `migrateStandaloneDatabase`, then Prisma and the same vault, `closeStandaloneDataDir`), composes `ApplicationConfigurationService`, and builds no platform runtime. Refusals: one `<key>: <message>` line per issue on stderr, exit 1, nothing on stdout, nothing changed. `SQLITE_BUSY` → `The standalone data dir is busy; run the command again.` (`StandaloneDataDirBusyError`, fixed text). A read-only test vault refuses `set-secret` with the existing value-free vault message. The host calls the parts at their old positions (Part 1, logging, Part 2, file-tool paths, Prisma, token usage, vault, app data). `start`, each dev rebuild and `config` take their paths from one resolver, `standalone-application-target.ts`, which reads nothing: each action resolves the project state (config and manifest) once and passes it in (CR-004). The server package exports only what the devkit imports (CR-003).

**Item 3 — secrets of gone applications.** `buildApplicationCatalogTransitionPlan` takes `oldInvalidApplicationIds` and returns `goneApplicationIds`: old (valid or invalid) applications that the candidate has neither as valid applications nor as diagnostics. `ApplicationCatalogTransitionService` reads the old invalid IDs from the live snapshot's diagnostics and calls `removeSecretsOfGoneApplications` (renamed from `removeSecretsOfRemovedApplications`) after the `try` in `runPackageTransitionExclusive` (every kind; before `finalizeAfterCommit`) and directly after `commitAndRecover` in `reloadAndReenter`. The restoring commit's plan is never used.

**Item 4 — setup header.** `buildApplicationSetupHeader({ loaded, slotCount, hasSettings })` picks the pill, heading and description keys. Settings only, resources and settings, or resources only (the existing texts). While loading, only the pill (`App setup`). New keys in en and zh-CN with the DEC-006 texts.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md` Round B "Task Size And Architectural Risk"; ARCH-REV-003 confirmed
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 3 packages (server, devkit, web), 6 new source files, about 15 changed; a second process now writes a running host's data dir, and committed transitions now delete vault entries. Implementation found nothing that changes either value.
- Selected route: `Code Review` (`/code_reviewer`)
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. The design's trigger (a second writer unsafe: busy failures in normal use, or vault bootstrap not idempotent for an existing vault) did not fire: the command ran against a running built host on the same data dir (IMP-18 test 2) and repeatedly against one data dir and vault with no failure; busy appears only under a held exclusive lock (IMP-18 test 1).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-005 | Operator configures a standalone app with the host stopped or running | DS-B1: devkit `src/cli.ts` → `src/commands/config.ts` (`runConfigCommand`, `typeConfigValue`, `formatConfigList`, `readSecret`) → `src/standalone/standalone-application-target.ts` → server `openStandaloneApplicationConfiguration` (`standalone-application-configuration.ts`) → `standalone-data-dir.ts` parts → `ApplicationConfigurationService` → `platform.sqlite` rows + vault | Implemented. IMP-18 (4 CLI tests: stopped, running host, `--dev`, read-only test vault); host order IMP-16 §5 |
| BEH-006 | Gone apps lose their secrets after every committed transition; invalid apps keep them; rollback removes nothing | DS-B2: `application-catalog-transition-plan.ts` (`goneApplicationIds`) → `application-catalog-transition-service.ts` (both clean-up positions) → `ApplicationConfigurationService.removeSecretsOfGoneApplications` | Implemented. Plan unit (6 rows), transition unit (IMP-16 §5), real-vault integration incl. both rollback shapes (IMP-17), built-server E2E API-29 with the real catalog (IMP-20) |
| BEH-007 | Header names what the page asks for, after load | DS-B3: `utils/application/applicationSetupHeader.ts` → `ApplicationLaunchSetupPanel.vue`; en/zh-CN `applications.ts` | Implemented. IMP-19 (header spec with exact catalog texts in both locales; panel specs: settings only on page and panel, both, slots only, loading) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

New (server): `src/standalone-application-host/standalone-data-dir.ts`, `src/standalone-application-host/standalone-application-configuration.ts`.
Changed (server): `src/application-orchestration/domain/application-catalog-transition-plan.ts`, `src/application-orchestration/services/application-catalog-transition-service.ts`, `src/application-platform/configuration/application-configuration-service.ts` (rename, doc comment), `src/standalone-application-host/start-standalone-application-host.ts` (uses the parts; order unchanged; unused imports removed), `src/startup/migrations.ts` (`output` option), `src/index.ts` (exports).
New (devkit): `src/commands/config.ts`, `src/standalone/standalone-application-target.ts`, `tests/application-config-command.test.mjs`. Changed: `src/cli.ts`, `src/commands/start.ts`, `src/development/standalone-development-session.ts`, `package.json` (test script).
New (web): `utils/application/applicationSetupHeader.ts` and its spec. Changed: `components/applications/ApplicationLaunchSetupPanel.vue` (529 → 527 lines), its configuration spec, `localization/messages/{en,zh-CN}/applications.ts`.
Server tests: new `tests/unit/application-orchestration/application-catalog-transition-plan.test.ts`, `tests/integration/application-configuration/application-catalog-transition-secrets.integration.test.ts`; changed transition unit test, host lifecycle test (order case), journal-recovery and configuration-service tests (rename), E2E `application-configuration.e2e.test.ts` (API-29), fixture builder comment.
Docs: devkit `README.md` (config command, vault note), `docs/custom-application-development.md` (clean-up rule, standalone configuration), server `docs/modules/applications.md` (clean-up rule incl. MP-B01/MP-B02, standalone access), `GLOSSARY.md` (Gone application, Standalone data dir).

## Important Assumptions

- **Prisma CLI lines (N-B3).** Part 2 runs `prisma migrate deploy` with inherited stdio, so its migration report went to the command's stdout. `runMigrations` now takes `output: "inherit" | "stderr"` (default `inherit`, every existing caller unchanged); `migrateStandaloneDatabase(appConfig, { migrationOutput })` passes it through, and only `openStandaloneApplicationConfiguration` asks for `stderr`. The host test asserts the host still calls it with `output: undefined`. The design's signature table lists `migrateStandaloneDatabase(appConfig)`; the option is additive.
- **Server module loaded inside the redirect (N-B3).** `autobyteus-ts` prints `AgentFactory (Singleton) initialized.` with `console.info` when it loads, and the target resolver loads the server through the project state. So the command imports the resolver and `autobyteus-server-ts` dynamically, inside the window where `console.log`/`console.info` go to stderr. Only the command's own `io.stdout.write` reaches stdout.
- **Order of steps in the command.** Parse arguments → resolve the target (a missing project fails before any prompt) → read the secret → open the data dir → one save → close in `finally`. The secret is read before the data dir opens, so a slow typist never holds it open.
- **Typing values.** A `number` value that is not numeric text stays text, `boolean` takes only `true`/`false`, `multiChoice` splits on commas. The shared validator then refuses with the field's own message, as Studio does (`Maximum leads must be a number.`).
- **Busy detection** lives in the server module (`isSqliteBusy`: `errcode` 5, `code` `SQLITE_BUSY`, or the message), wrapping the migration step, the vault initialization and each read/save. No retry (DESIGN.md: no speculative concurrency).
- **One pill key.** `titleAppSetup` serves both new variants and the loading state; the slots-only variant keeps the existing keys.
- **Single-application reload failure.** `reloadAndReenter` already catches a failure and quarantines instead of throwing; its clean-up is inside the `try` directly after `commitAndRecover`, so a failure removes nothing. The integration test asserts that shape (quarantine, entries unchanged).
- **The E2E's invalid manifest** is a secret field with a default (a known diagnostic, AC-001). Gone is tested by removing `application.json` with the folder kept (MP-B02) in the E2E, and by a deleted application in the integration test.

## Known Risks

- A second writer to a running host's data dir: a collision fails with the fixed busy line and no retry (accepted by the design).
- The command needs the server package built (`dist`), as `start` does; it migrates the data dir like the host (first run takes seconds).
- Secret deletion depends on the catalog's gone-versus-invalid split; an unmounted drive is out of scope (MP-B01). FU-007: drops while the server is stopped are not cleaned.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature` (items 2, 4) and `Behavior Change` (item 3)
- Reviewed root-cause classification: as in the design (the host's data-dir steps had one composition root)
- Reviewed refactor decision: `Refactor Needed Now` (the data-dir parts extracted; one target resolver)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the host's order is asserted step by step (design case 37); no literal standalone paths remain outside the resolver.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (the rename has no alias)
- Legacy old-behavior retained in scope: `No` (clean-up on removal only is replaced by clean-up after every committed transition)
- Dead code in the touched files removed: `Yes` (the host's `closeRepositoryResources` moved to `closeStandaloneDataDir`; unused imports removed)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Deviations from a design principle decided during implementation: `None` (the `output` option above is additive)
- Changed source files within size guardrails: `Yes` (largest new: `config.ts` 205 lines; `ApplicationLaunchSetupPanel.vue` shrank to 527; the host file shrank)

## Persisted Data Transition Check (When Applicable)

- Approved decision: no schema change; existing rows and entries are read as they are
- Implementation follows the approved decision: `Yes`
- Deviation: `None`

## Environment Or Dependency Notes

- Container (`/.dockerenv`), root user, Node v22.23.5, `pnpm` via a corepack shim dir on `PATH` (`corepack enable --install-directory`). Server `dist` from `pnpm -C autobyteus-server-ts test:integration:prepare` and a `tsc -p tsconfig.build.json` re-emit of the same tree.
- Tests use dummy values only; the read-only vault case creates a throwaway test vault with the project's own `test-vault setup` from a 0600 source file holding a synthetic key, in a temp `HOME`.

## Checks Run

Evidence is in `evidence/` of the ticket folder. Environment: Linux aarch64 container, Node v22.23.5, root.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-15 | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck`; devkit `tsc` build | c675225437 content | all TS | all | Pass | `evidence/IMP-15-typechecks.log` | `production errors: 0` at baseline (969 / 85); `devkit build (tsc) exit 0` |
| IMP-16 | `pnpm -C autobyteus-server-ts test:unit` (whole), failing files alone on the commit and on base `9cd1281f13`, user-file-routes ×3 on each | c675225437 | all server unit and architecture tests; plan, transition and host-order tests | BEH-005 (host order), BEH-006, AC-010…AC-012 (units) | Pass for this change (no failure from it; see the file) | `evidence/IMP-16-server-unit-suite.log` | §2 and §3 list the same files except the flaky user-file-routes (§4); §5 the three Round B files pass |
| IMP-17 | `vitest run tests/integration/application-configuration tests/integration/application-backend` | c675225437 | real transition service + real configuration service + real vault; worker integration | BEH-006, AC-010…AC-012, N-B1 | Pass | `evidence/IMP-17-server-integration.log` | `Test Files  17 passed (17)`, `Tests  55 passed (55)`; `AC-012 a removal whose staging throws…`, `AC-012 a reload whose readiness fails after the commit…` |
| IMP-18 | `pnpm -C autobyteus-application-devkit test` | c675225437 content | `autobyteus-app config` against real data dirs, `start` host running, `--dev`, read-only test vault, busy lock | BEH-005, AC-009, N-B2, N-B3, QR-003 | Pass | `evidence/IMP-18-devkit-tests.log` | `# pass 28`, `# fail 0`; tests 1-4 |
| IMP-19 | web guards + `vitest run components/applications utils/application localization` | c675225437 content | header variants, panel, catalogs | BEH-007, AC-013 | Pass | `evidence/IMP-19-web-specs-and-guards.log` | `Test Files  33 passed (33)`, `Tests  115 passed (115)` |
| IMP-20 | `vitest run tests/e2e/applications/application-configuration.e2e.test.ts tests/e2e/applications/standalone-application-configuration.e2e.test.ts` | c675225437 | built Studio server (real catalog, vault, workers), built standalone host | BEH-006, AC-010…AC-012 (API-29); autobyteus-37 regressions (API-20…API-28) | Pass | `evidence/IMP-20-server-e2e.log` | `Test Files  2 passed (2)`, `Tests  14 passed (14)`; `API-29 an invalid application keeps its secret…` |

| IMP-21 | both typechecks, devkit build, `git grep` for the removed exports and the state reads | c68b3b2a75 content | CR-003, CR-004 | BEH-005 | Pass | `evidence/IMP-21-typechecks-after-ir-004.log` | baseline 969 / 85; `none`; one `resolveApplicationDevelopmentProjectState(` per action |
| IMP-22 | `pnpm -C autobyteus-application-devkit test`; server `tests/architecture` + `tests/unit/standalone-application-host` | c68b3b2a75 content | config command, start host, read counts; package exports and boundaries | AC-009, CR-003, CR-004 | Pass | `evidence/IMP-22-devkit-and-architecture-after-ir-004.log` | `# pass 28`, `# fail 0`; `Test Files  17 passed (17)`, `Tests  93 passed (93)` |

- Not run, and why:
  - The whole `test:integration` and `test:e2e` suites: the changed paths are covered by the two integration folders and the two E2E files that exercise configuration, transitions and the standalone host. Round A's IMP-09 explains the container-only E2E failures.
  - A rendered browser check of the header: the change is three text variants of an existing header; specs assert the exact texts in both locales. Left to API/E2E if wanted.
  - A real terminal for the hidden prompt (raw mode): the tests pipe stdin; the TTY path is not exercised here.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces: the setup page and the in-app Configure panel header.
- References: requirements AC-013, DEC-006 texts; design DS-B3.
- Rendered surface used: none (component specs only); see Not run.
- States covered by specs: loading (pill only), settings only, resources and settings, resources only; en and zh-CN.

## Downstream Coverage Hints / Suggested Scenarios

- `autobyteus-app config set-secret` at a real terminal (hidden prompt, backspace, Ctrl-C → `Cancelled; nothing changed.`).
- `config` against a host under load (agent runs writing) to watch for busy lines in normal use (the design's escalation trigger).
- In Studio: delete an application folder from a local package and reload; make a manifest invalid, reload, fix, reload (Settings shows the secret Set again); remove a package with an invalid app.
- Setup header in both locales in the real UI for a settings-only app (the configuration fixture), a Brief Studio-like app with slots, and one with both.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Required (architectural risk High, owned by `api_e2e_engineer`): the scenarios above, AC-009 from a packaged devkit outside this repository if wanted, and AC-013 rendered. This handoff's checks are implementation-scoped.
