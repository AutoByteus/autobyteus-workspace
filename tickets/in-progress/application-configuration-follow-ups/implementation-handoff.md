# Implementation Handoff — application-configuration-follow-ups (autobyteus-39), Round B

Worktree `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups`, branch `codex/application-configuration-follow-ups`, Round B base `9cd1281f13` (ARCH-REV-003 recorded; Round A delivered on `origin/personal` @ `fb5ee68322`). Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/`. Code commits: `c675225437` (Round B), `c68b3b2a75` (IR-004: CR-003, CR-004), `171048d178` (IR-005: SR-006 CR-006 + DEC-009, CR-005; on `342ab60d39`), `421cc837a6` (IR-006: CR-007; on `5186cf903c`). Ticket docs and evidence `IMP-15…IMP-28` follow them. Scope: Round B only (items 2, 3, 4: REQ-008…REQ-010, AC-009…AC-013). REQ-011/AC-014 is closed by decision (FU-006): nothing built. Round A's handoff content (IR-001, IR-002) is superseded here; its evidence IMP-01…IMP-14 stays in `evidence/`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (architectural risk High) and passed: ARCH-REV-003 on SR-005 (after ARCH-REV-002 Fail, AR-B01), then ARCH-REV-004 on SR-006 (AR-B02 Low, applied here). `get_handoff_rules` for this result: Large or High → `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (SR-004; REQ-008…REQ-011, AC-009…AC-014)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-004, SR-005, SR-006)
- Design spec (required on every route): `design-spec.md`, part "Design Spec — Round B" (Ownership Map host order and command order, Data Contract, Change Sequence, escalation triggers) and its section "Round B revision SR-006"; design case 37 in `docs/design-cases.md`
- Design review report: `design-review-report.md` (ARCH-REV-003 Pass; ARCH-REV-004 Pass on SR-006)
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `code-review-report.md` CRR-008 (failure-origin review of API-REV-003: CR-007, API/E2E's F-3, FU-012 taken into this ticket); earlier CRR-006 (CR-005; CR-006 → SR-006) and API/E2E `evidence/B-11-config-under-write-load.log` (F-28)

## Current Implementation Summary

- Implementation cycle: `Local Fix` (CR-007), Round B; IR-005 was the SR-006 `Design Revision` + CR-005
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-006` (CR-007: a bare Escape at the hidden prompt has no effect). IR-005: SR-006 CR-006 + DEC-009, CR-005, AR-B02, N-B4; IR-003 is the Round B baseline, IR-004 the CRR-004 fix
- Related solution revision IDs: SR-004, SR-005, SR-006
- Related architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003, ARCH-REV-004
- Related code-review revision IDs: CRR-004, CRR-006, CRR-007 (Pass on IR-005), CRR-008
- Related API/E2E revision IDs: API-REV-002 (F-2, B-11), API-REV-003 (F-1, F-2 verified fixed; F-3 → CR-007)
- Related delivery revision IDs: N/A
- Review notes applied: N-B1 (both rollback shapes, real vault), N-B2 (fixed busy line), N-B3 (stdout carries only the command's lines; tested), host order at every position (asserted), clean-up positions as noted, QR-003 (no secret in argv, output or logs; tested), N-B4 (no bare `new DatabaseSync(` in application storage; tested), AR-B02 (Node ≥ 22.16 documented)

**Item 2 — `autobyteus-app config`.** `list`, `set <key> <value>`, `set-secret <key>` (hidden prompt on a terminal, else piped stdin less one trailing newline; never argv), `clear <key>`, on the `start` data dir (`--project-root`, `--package-root`, `--data-dir` as `start` takes them) or `--dev` (the dev session's package and data dir; refused with `--package-root`/`--data-dir`). The devkit types the value by the field's kind and prints lines; validation, storage and the vault are the server's, through `openStandaloneApplicationConfiguration` (new, exported). It validates the package and derives the application ID as the host does, opens the data dir with the host's own parts (`standalone-data-dir.ts`: Part 1 `loadStandaloneDataDirConfig`, Part 2 `migrateStandaloneDatabase`, then Prisma and the same vault, `closeStandaloneDataDir`), composes `ApplicationConfigurationService`, and builds no platform runtime. Refusals: one `<key>: <message>` line per issue on stderr, exit 1, nothing on stdout, nothing changed. Every application storage database (host and command alike) is opened through `openApplicationDatabase`, which waits up to 5 s for another connection's lock (CR-006); an `SQLITE_BUSY` that outlasts it → `The standalone data dir is busy; run the command again.` (`StandaloneDataDirBusyError`, fixed text). The hidden prompt keeps only printable characters (`HiddenLineEditor`, CR-005): escape sequences and other control characters never reach the secret; a bare Escape key (an ESC that ends its write) is dropped at the end of that write and has no effect on the text or the Enter after it, while CSI/SS3 sequences split across writes are still dropped whole (CR-007); the piped path is unchanged. A read-only test vault refuses `set-secret` with the existing value-free vault message. The host calls the parts at their old positions (Part 1, logging, Part 2, file-tool paths, Prisma, token usage, vault, app data). `start`, each dev rebuild and `config` take their paths from one resolver, `standalone-application-target.ts`, which reads nothing: each action resolves the project state (config and manifest) once and passes it in (CR-004). The server package exports only what the devkit imports (CR-003).

**Item 3 — secrets of gone applications.** `buildApplicationCatalogTransitionPlan` takes `oldInvalidApplicationIds` and returns `goneApplicationIds`: old (valid or invalid) applications that the candidate has neither as valid applications nor as diagnostics. `ApplicationCatalogTransitionService` reads the old invalid IDs from the live snapshot's diagnostics and calls `removeSecretsOfGoneApplications` (renamed from `removeSecretsOfRemovedApplications`) after the `try` in `runPackageTransitionExclusive` (every kind; before `finalizeAfterCommit`) and directly after `commitAndRecover` in `reloadAndReenter`. The restoring commit's plan is never used.

**Item 4 — setup header.** `buildApplicationSetupHeader({ loaded, slotCount, hasSettings })` picks the pill, heading and description keys. Settings only, resources and settings, or resources only (the existing texts). While loading, only the pill (`App setup`). New keys in en and zh-CN with the DEC-006 texts. DEC-009: the header carries the `kind`; the panel emits it (`setup-kind-change`); the shell's card pill, gate title, gate description and starting canvas take their keys from `applicationSetupGateTexts(kind)` (four new keys per locale) and never compute the kind.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md` Round B "Task Size And Architectural Risk"; ARCH-REV-003 confirmed
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 3 packages (server, devkit, web), 8 new source files, about 25 changed (IR-005 adds 2 new and about 11 changed); a second process now writes a running host's data dir, and committed transitions now delete vault entries. Implementation found nothing that changes either value.
- Selected route: `Code Review` (`/code_reviewer`)
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` from implementation. SR-006's trigger (B-11 still shows busy answers with the wait in place) belongs to API/E2E's B-11 rerun; locally the wait is measured in IMP-24 (a 1 s lock waited out, a stuck lock refused at the 5 s bound) and the devkit's busy case still gives the fixed line after the wait (IMP-25). Earlier note: the design's trigger (a second writer unsafe: busy failures in normal use, or vault bootstrap not idempotent for an existing vault) did not fire: the command ran against a running built host on the same data dir (IMP-18 test 2) and repeatedly against one data dir and vault with no failure; busy appears only under a held exclusive lock (IMP-18 test 1).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-005 | Operator configures a standalone app with the host stopped or running | DS-B1 (with SR-006: every application storage open through `application-storage/utils/open-application-database.ts`; hidden prompt through `hidden-line-editor.ts`): devkit `src/cli.ts` → `src/commands/config.ts` (`runConfigCommand`, `typeConfigValue`, `formatConfigList`, `readSecret`) → `src/standalone/standalone-application-target.ts` → server `openStandaloneApplicationConfiguration` (`standalone-application-configuration.ts`) → `standalone-data-dir.ts` parts → `ApplicationConfigurationService` → `platform.sqlite` rows + vault | Implemented. IMP-18 (4 CLI tests: stopped, running host, `--dev`, read-only test vault); host order IMP-16 §5. IR-005: wait unit + guard (IMP-24), terminal tests 1-8 + editor tests (IMP-25) |
| BEH-006 | Gone apps lose their secrets after every committed transition; invalid apps keep them; rollback removes nothing | DS-B2: `application-catalog-transition-plan.ts` (`goneApplicationIds`) → `application-catalog-transition-service.ts` (both clean-up positions) → `ApplicationConfigurationService.removeSecretsOfGoneApplications` | Implemented. Plan unit (6 rows), transition unit (IMP-16 §5), real-vault integration incl. both rollback shapes (IMP-17), built-server E2E API-29 with the real catalog (IMP-20) |
| BEH-007 | Header, card pill and entry gate name what the page asks for, after load | DS-B3: `utils/application/applicationSetupHeader.ts` (`kind`, `applicationSetupGateTexts`) → `ApplicationLaunchSetupPanel.vue` (`setup-kind-change`) → `ApplicationShell.vue`; en/zh-CN `applications.ts` | Implemented. IMP-19 (header spec with exact catalog texts in both locales; panel specs: settings only on page and panel, both, slots only, loading). IR-005: IMP-26 (gate texts for every kind in both locales; panel emits each kind on page and panel; shell pill, gate title, description, waiting reason and starting canvas per kind and locale) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

New (server): `src/standalone-application-host/standalone-data-dir.ts`, `src/standalone-application-host/standalone-application-configuration.ts`.
Changed (server): `src/application-orchestration/domain/application-catalog-transition-plan.ts`, `src/application-orchestration/services/application-catalog-transition-service.ts`, `src/application-platform/configuration/application-configuration-service.ts` (rename, doc comment), `src/standalone-application-host/start-standalone-application-host.ts` (uses the parts; order unchanged; unused imports removed), `src/startup/migrations.ts` (`output` option), `src/index.ts` (exports).
New (devkit): `src/commands/config.ts`, `src/standalone/standalone-application-target.ts`, `tests/application-config-command.test.mjs`. Changed: `src/cli.ts`, `src/commands/start.ts`, `src/development/standalone-development-session.ts`, `package.json` (test script).
New (web): `utils/application/applicationSetupHeader.ts` and its spec. Changed: `components/applications/ApplicationLaunchSetupPanel.vue` (529 → 527 lines), its configuration spec, `localization/messages/{en,zh-CN}/applications.ts`.
Server tests: new `tests/unit/application-orchestration/application-catalog-transition-plan.test.ts`, `tests/integration/application-configuration/application-catalog-transition-secrets.integration.test.ts`; changed transition unit test, host lifecycle test (order case), journal-recovery and configuration-service tests (rename), E2E `application-configuration.e2e.test.ts` (API-29), fixture builder comment.
IR-005 (SR-006, CR-005): new server `src/application-storage/utils/open-application-database.ts`, `tests/unit/application-storage/open-application-database.test.ts`, `tests/architecture/application-database-opens.test.ts`; the 15 open sites in `application-storage/stores/application-platform-state-store.ts` (4), `application-storage/stores/application-global-platform-state-store.ts` (2), `application-storage/services/application-migration-service.ts` (2), `application-storage/services/application-storage-lifecycle-service.ts` (4), `application-orchestration/stores/application-execution-event-journal-store.ts` (1), `application-orchestration/stores/application-run-binding-store.ts` (1), `application-engine/services/application-engine-storage-health.ts` (1). New devkit `src/commands/hidden-line-editor.ts`, `tests/hidden-line-editor.test.mjs`; changed `src/commands/config.ts`, `package.json` (test script adds the terminal and editor tests). Web: `utils/application/applicationSetupHeader.ts` (+ spec), `ApplicationLaunchSetupPanel.vue` (527 → 524 lines) and its configuration spec, `ApplicationShell.vue` (528 lines, unchanged count) and its spec, the two catalogs.
Docs: devkit `README.md` (config command, vault note; IR-005: Requirements Node ≥ 22.16, busy bullet), `docs/custom-application-development.md` (clean-up rule, standalone configuration), server `docs/modules/applications.md` (clean-up rule incl. MP-B01/MP-B02, standalone access; IR-005: `openApplicationDatabase`, the 5 s bound, the guard), `GLOSSARY.md` (Gone application, Standalone data dir).

## Important Assumptions

- **Prisma CLI lines (N-B3).** Part 2 runs `prisma migrate deploy` with inherited stdio, so its migration report went to the command's stdout. `runMigrations` now takes `output: "inherit" | "stderr"` (default `inherit`, every existing caller unchanged); `migrateStandaloneDatabase(appConfig, { migrationOutput })` passes it through, and only `openStandaloneApplicationConfiguration` asks for `stderr`. The host test asserts the host still calls it with `output: undefined`. The design's signature table lists `migrateStandaloneDatabase(appConfig)`; the option is additive.
- **Server module loaded inside the redirect (N-B3).** `autobyteus-ts` prints `AgentFactory (Singleton) initialized.` with `console.info` when it loads, and the target resolver loads the server through the project state. So the command imports the resolver and `autobyteus-server-ts` dynamically, inside the window where `console.log`/`console.info` go to stderr. Only the command's own `io.stdout.write` reaches stdout.
- **Order of steps in the command.** Parse arguments → resolve the target (a missing project fails before any prompt) → read the secret → open the data dir → one save → close in `finally`. The secret is read before the data dir opens, so a slow typist never holds it open.
- **Typing values.** A `number` value that is not numeric text stays text, `boolean` takes only `true`/`false`, `multiChoice` splits on commas. The shared validator then refuses with the field's own message, as Studio does (`Maximum leads must be a number.`).
- **Busy detection** lives in the server module (`isSqliteBusy`: `errcode` 5, `code` `SQLITE_BUSY`, or the message), wrapping the migration step, the vault initialization and each read/save. No retry (DESIGN.md: no speculative concurrency).
- **One pill key.** `titleAppSetup` serves both new variants and the loading state; the slots-only variant keeps the existing keys.
- **Single-application reload failure.** `reloadAndReenter` already catches a failure and quarantines instead of throwing; its clean-up is inside the `try` directly after `commitAndRecover`, so a failure removes nothing. The integration test asserts that shape (quarantine, entries unchanged).
- **Site count (CR-006).** The design says 16 sites; F-31 lists 15 and a scan of the three roots finds 15. All of them call the helper, and the guard test proves no bare open remains there.
- **Bound test without a test-only parameter.** The design allowed an injected bound only if needed; real timing is enough (a child process holds `BEGIN EXCLUSIVE` 1 s; a never-released lock is refused at ≈ 5 s), so the helper has exactly the design's signature.
- **Kind reset (DEC-009).** The shell resets its kind to `loading` with the gate state on an application change; the panel's header passes through `loading` on every load and emits again, so the two cannot disagree for long.
- **Hidden prompt editing (CR-005).** The fix ignores (rather than refuses) control input, the first option CRR-006 allowed; Backspace, Ctrl-U, Ctrl-C and Ctrl-D keep their meaning; Enter ends at the first CR or LF.
- **F-29 edited by implementation.** ARCH-REV-004 asked implementation to correct F-29's runtime sentence; the line in `investigation-notes.md` now names the operator's Node and says the builder image does not run a node.
- **The E2E's invalid manifest** is a secret field with a default (a known diagnostic, AC-001). Gone is tested by removing `application.json` with the folder kept (MP-B02) in the E2E, and by a deleted application in the integration test.

## Known Risks

- A second writer to a running host's data dir: each open now waits up to 5 s (host and command); only a lock held longer gives the fixed busy line (SR-006). `node:sqlite` is synchronous, so a host call that meets the command's lock blocks the host's event loop for that wait (milliseconds in practice; at most 5 s), as the design accepts.
- On Node 22.5…22.15 the wait option is ignored and busy answers would return; the devkit README states Node ≥ 22.16 (AR-B02; no runtime check, as the review said).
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
- Changed source files within size guardrails: `Yes` (largest new: `config.ts` 210 lines; `ApplicationLaunchSetupPanel.vue` 524; `ApplicationShell.vue` stays at 528; the host file shrank)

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
| IMP-23 | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | 171048d178 content (working tree before commit) | all TS | all | Pass | `evidence/IMP-23-typechecks-ir-005.log` | `production errors: 0`, baseline 969 / 85 |
| IMP-24 | server `vitest run tests/unit/application-storage tests/unit/application-orchestration tests/unit/application-engine tests/unit/standalone-application-host tests/architecture`; `tests/integration/application-configuration tests/integration/application-backend` | 171048d178 content (working tree before commit) | the 15 opens through `openApplicationDatabase` (stores, journal, bindings, lifecycle, migrations, health); the wait and its bound; the N-B4 guard | BEH-005, AC-009, CR-006, N-B4 | Pass (the one failure is `tracked-imports`: the new files were not yet tracked; passes in IMP-27) | `evidence/IMP-24-server-unit-architecture-integration-ir-005.log` | `open-application-database.test.ts (4 tests)` (1 s lock waited out; stuck lock refused at ≈ 5 s; read-only waits), `application-database-opens.test.ts (2 tests)`; integration `17 passed`, `55 passed` |
| IMP-25 | `pnpm -C autobyteus-application-devkit test` (build + devkit, config command, terminal, editor tests) | 171048d178 content (working tree before commit) | config command incl. the busy lock after the 5 s wait, running host, `--dev`, test vault; the hidden prompt at a pseudo-terminal (API/E2E's tests); `HiddenLineEditor` | AC-009, CR-005, N-B3, QR-003 | Pass | `evidence/IMP-25-devkit-tests-ir-005.log` | `# pass 41`, `# fail 0`, `# skipped 0`; `ok 29`…`ok 33` editor tests |
| IMP-26 | web `vitest run components/applications utils/application localization`; `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`; line counts | 171048d178 content | header kind, gate texts, panel emit, shell pill/title/description/starting canvas, catalogs | BEH-007, AC-013, DEC-009 | Pass | `evidence/IMP-26-web-specs-and-guards-ir-005.log` | `Test Files  33 passed (33)`, `Tests  129 passed (129)`; guards Passed; `528 ApplicationShell.vue`, `524 ApplicationLaunchSetupPanel.vue` |
| IMP-27 | server `vitest run tests/architecture`; `pnpm -C autobyteus-web typecheck` | 171048d178 | tracked imports with the new files committed; web types after the spec change | N-B4, all web | Pass | `evidence/IMP-27-after-commit-architecture-and-web-typecheck.log` | `Test Files  15 passed (15)`, `Tests  75 passed (75)`; baseline 85 |
| IMP-28 | `pnpm -C autobyteus-application-devkit test` (tsc build + devkit, config command, terminal cases 1-28, lock-wait, editor tests), `env -i`, temp HOME | 421cc837a6 content (5186cf903c + the fix) | `HiddenLineEditor` at a pseudo-terminal and directly; the rest of the devkit | AC-009, CR-007 (with CR-005, N-B3, QR-003) | Pass | `evidence/IMP-28-devkit-tests-cr-007.log` | `# pass 68`, `# fail 0`, `# skipped 0`; `ok 28`…`ok 32` (terminal cases 22-26, "a bare Escape key …"), `ok 27` (case 21, split sequence); `ok 55`…`ok 58` editor rules |

IR-006 reuse (reusing-test-results): `git diff --name-only 171048d178 421cc837a6` outside `tickets/` touches only the devkit (`hidden-line-editor.ts` and its test; API/E2E's terminal and lock-wait tests, the test script and a web e2e probe). IMP-23 server typecheck, IMP-24 and IMP-26/IMP-27 exercise no devkit code and stand; the devkit typecheck is its `tsc` build in IMP-28, which supersedes IMP-25.

- Not run, and why:
  - The whole `test:integration` and `test:e2e` suites: the changed paths are covered by the two integration folders and the two E2E files that exercise configuration, transitions and the standalone host. Round A's IMP-09 explains the container-only E2E failures.
  - A rendered browser check of the header: the change is three text variants of an existing header; specs assert the exact texts in both locales. Left to API/E2E if wanted.
  - A real terminal for the hidden prompt (raw mode): covered since IR-005 by API/E2E's `tests/application-config-terminal.test.mjs` (a pseudo-terminal; cases 1-28 pass, IMP-28) and the editor unit tests.
  - The B-11 load probe (config under agent write load): API/E2E's, to be rerun on this commit (expected 0 busy answers).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces: the setup page (panel header; since IR-005 also the shell's card pill, entry gate title and description, and the starting canvas) and the in-app Configure panel header.
- References: requirements AC-013, DEC-006 texts; design DS-B3.
- Rendered surface used: none (component specs only); see Not run.
- States covered by specs: loading (pill only), settings only, resources and settings, resources only; en and zh-CN.

## Downstream Coverage Hints / Suggested Scenarios

- `autobyteus-app config set-secret` at a real terminal (hidden prompt, backspace, Ctrl-C → `Cancelled; nothing changed.`).
- B-11 rerun unchanged on this commit: config under agent write load; expected 0 busy answers and 0 host busy lines (SR-006's escalation trigger: any busy answer is a Design Impact to the Solution Designer).
- Hidden prompt: arrows, Delete, Home, function keys, a bracketed paste, Ctrl-U, then `config list` shows the secret Set and the backend resolves only the printable text.
- Setup page in both locales for a settings-only app, a slots app and a both app: card pill, gate title, gate description and the starting canvas text (DEC-009).
- In Studio: delete an application folder from a local package and reload; make a manifest invalid, reload, fix, reload (Settings shows the secret Set again); remove a package with an invalid app.
- Setup header in both locales in the real UI for a settings-only app (the configuration fixture), a Brief Studio-like app with slots, and one with both.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Required (architectural risk High, owned by `api_e2e_engineer`): the scenarios above, AC-009 from a packaged devkit outside this repository if wanted, and AC-013 rendered. This handoff's checks are implementation-scoped.
