# Implementation Handoff — application-configuration-vault (autobyteus-37)

Worktree `/home/autobyteus/workspace/.codex/worktrees/application-configuration-vault`, branch `codex/application-configuration-vault`, base `origin/personal` @ `445f5f2c9f`. Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-vault/tickets/in-progress/application-configuration-vault/`. Implementation commits: `dc8b8b1482` (steps 1-7), `c48c04d05b` (steps 8-9), `f96dd4a221` (error recognition across bundled copies), plus the commit that adds this handoff, the revision record, `follow-ups.md` FU-005 and `evidence/`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review was selected (Large / High) and passed: ARCH-REV-002 (SR-002), after ARCH-REV-001 (Fail, AR-001…AR-003) and its SR-002 revision. `get_handoff_rules` for this result: Large / High → `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (SR-001, Approved)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-001, SR-002)
- Design spec (required on every route): `design-spec.md` (SR-002, Ready)
- Supplemental task artifacts: `prototype/application-configuration-contract.prototype.test.ts` (evidence; its walks W1-W8 are lifted into `tests/integration/application-configuration/…`, W9/W10 into the redactor unit test and the real-worker test); `follow-ups.md`
- Design review report: `design-review-report.md` (ARCH-REV-002 Pass)
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial implementation)

## Current Implementation Summary

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002` (Local Fix for CRR-001 CR-001, CR-002; IR-001 is the baseline)
- Related solution revision IDs: SR-001, SR-002
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: CR-001, CR-002 (IR-002)

An application declares typed `configurationFields` (text, number, boolean, choice, multiChoice, secret) in `application.json`. One shared parser/validator in sdk-contracts serves the server import, the devkit validator and the web form. `ApplicationConfigurationService` (new, `autobyteus-server-ts/src/application-platform/configuration/`) owns the view and readiness, the save order (secrets to the vault, then rows in one transaction, then removal of replaced entries), the backend snapshot/resolve and the removal of removed applications' secrets; non-secret values live in a new per-application `platform.sqlite` table, secrets in the vault under the new consumer `applicationConfiguration` (`app-config.<uuid>`). The backend reads `context.configuration.read()` / `resolveSecret(key)` over the existing worker bridge with the host's application ID. The worker's `WorkerOutputRedactor` redacts every resolved value in everything the worker writes (frames at the value level with protocol members exempt, other output by text) and prints crashes through itself. Studio gets `GET`/`PUT /rest/applications/:id/configuration`, a settings section on the setup page and Configure panel, and a gate input.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk"; ARCH-REV-002 "Routing Classification Review"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: five packages changed (sdk-contracts, backend-sdk, devkit, server, web), about 97 files (before the evidence files), about 1,800 added production lines (source, web components, composables, utils, strings) plus tests, fixtures and docs; a new manifest contract and SDK context member, a new vault consumer, a change to how every byte the worker writes leaves the process, a new persisted table, a package-removal hook. Implementation found nothing that lowers it and nothing that raises it beyond what the design recorded.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review` (`/code_reviewer`)
- Lightweight implementation self-review completed for the direct route: `Not Applicable` (Large / High goes to independent review)
- New design impact or escalation trigger: `None`. The design's escalation triggers were checked: the only worker→host frame builders are `application-worker-entry.ts` (response, error, notification) and `ApplicationWorkerHostBridgeClient` (capability request, WebSocket action), all with their app-data members named in the DS-003 list; `commitAndRecover` knows `removedApplicationIds` (it now returns them); nothing in the worker writes protocol outside these two.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | Optional `configurationFields`, strict shared parser; invalid declaration quarantines / fails validate | DS-005: `sdk-contracts/src/application-configuration.ts` (`parseApplicationConfigurationFields`) → `application-bundles/utils/application-manifest.ts` (key allowed, parser called) → `ApplicationBundle.configurationFields` (`domain/models.ts`, `file-application-bundle-provider.ts`); devkit `validation/application-root-validator.ts` | Implemented. Server: valid fields kept in order; secret default, duplicate key, empty options, bad default, unknown kind each quarantine with the field named (`file-application-bundle-provider.test.ts`). Devkit: `validate`/`pack` fail with path `configurationFields`; valid declarations pass (`application-devkit.test.mjs`). IMP-01, IMP-03, IMP-06 |
| BEH-002 | Settings section on setup page and Configure panel; gate on required/invalid/unsaved | DS-001: `ApplicationLaunchSetupPanel.vue` → `useApplicationConfiguration.ts` → `GET/PUT /rest/applications/:id/configuration` (`api/rest/application-configuration.ts`) → `ApplicationConfigurationService.getView/saveChanges`; gate: `applicationSetupGate.ts` (`ApplicationConfigurationGateInput`) | Implemented. Section renders every kind in declared order; Enter blocked with the reason for a missing required value, unsaved edits, load/save error; open after a valid save; app without fields unchanged (specs `ApplicationLaunchSetupPanel.configuration.spec.ts`, `applicationSetupGate.spec.ts`, section spec; rendered check IMP-10). Panel 534 → 529 lines |
| BEH-003 | Write-only secret: Set / Not set / Unavailable, Replace/Remove, never returned | `ApplicationConfigurationFieldInput.vue` (password input, draft only), `useApplicationConfiguration.ts` (secret only in the `PUT` body, draft reset on save/cancel), service view carries `secretState` only | Implemented. Tests assert the typed value is absent from the view, DOM text, drafts after save, `platform.sqlite` and the app database bytes (integration + section spec + IMP-10) |
| BEH-004 | `context.configuration.read/resolveSecret`, host-derived application ID, typed errors | DS-002: `application-handler-context-factory.ts` → `ApplicationWorkerHostBridgeClient` (`invokeContextCapability`) → `ApplicationEngineContextCapabilityHandler` (`configuration` branch; `handle(applicationId, …)`) → `ApplicationConfigurationService.readForBackend/resolveSecretForBackend` → `ApplicationConfigurationSecrets`; result on stdin; `rememberSecret` → `createApplicationSecret`; errors: engine client `code` passthrough ↔ bridge client mapping to `ApplicationConfigurationError` | Implemented. Real worker (`application-configuration-worker.integration.test.ts`): read, save-then-read without reload, fake HTTP service receives the exact secret, `NOT_SET`/`NOT_DECLARED` typed and value-free, another application cannot resolve (`NOT_SET`) |
| BEH-005 | No resolved value in any worker output | DS-003: `application-worker-output-redactor.ts` created first by `application-worker-entry.ts`; `writeFrame(frame, appDataMembers)` (frames: value-level redaction of the named members only, then `JsonLineFrameWriter` with its raw-stdout `writeLine`), patched `process.stdout.write`/`stderr.write` (text pass, exact + JSON-escaped), crash handler; app-data members per the DS-003 list in the entry and the bridge client | Implemented. Unit: frames, keys, `toJSON`, protocol members untouched for secrets `1234` and `2`, Buffers, crash output, queue limits kept. Real worker: query result, notification, tool result, WebSocket frames, `console.log/error`, direct writes redacted; `worker.stdout.log`, `worker.stderr.log` and every file under the data folder and the vault db hold no occurrence; `1` and `1234` secrets keep the worker answering |
| BEH-006 | Package removal removes the application's secrets; non-secret values stay | DS-004: `ApplicationCatalogTransitionService` (`commitAndRecover` returns `removedApplicationIds`; for `kind: "remove"` the step runs after `commitAndRecover` returns, before `finalizeAfterCommit`) → `ApplicationConfigurationService.removeSecretsOfRemovedApplications` → `ApplicationConfigurationValueStore.listSecretReferencesOfExisting/deleteSecretRowsOfExisting` (`withExistingDatabase`/`withExistingTransaction`) → `ApplicationConfigurationSecrets.remove` | Implemented. Transition unit tests: runs only for `remove`, after readiness and recovery, not after a rolled-back removal. Service integration with a removed (not in the catalog) application: entries and secret rows gone, value rows kept, re-import reads `NOT_SET`; closed vault: removal completes, entry unreferenced, warning value-free |
| BEH-007 | No values or secret defaults in packages | A secret cannot declare `default` (parser); packages carry declarations only; pack output unchanged | Implemented; devkit and server tests refuse a secret default |
| BEH-008 | Standalone: defaults and `Not set`, no gate | Same service built in `build-application-platform-runtime.ts` for both hosts; no rows → defaults / `NOT_SET` with no vault call and no platform database created | Implemented. Covered at service level (W2 test asserts no platform database is created on a first read). The standalone host start is exercised by the existing `standalone-application-server.integration.test.ts` (passes). No standalone package with `configurationFields` is started by a test (API/E2E) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

New: `autobyteus-application-sdk-contracts/src/application-configuration.ts`; `autobyteus-server-ts/src/application-platform/configuration/{application-configuration-service,application-configuration-value-store,application-configuration-secrets}.ts`; `…/application-engine/worker/{application-worker-output-redactor,application-worker-secret}.ts`; `…/api/rest/application-configuration.ts`; `autobyteus-web/{utils/application/applicationRestClient.ts,composables/useApplicationConfiguration.ts,components/applications/setup/ApplicationConfigurationSection.vue,components/applications/setup/ApplicationConfigurationFieldInput.vue}`; fixture `autobyteus-server-ts/tests/fixtures/application-configuration/{application.json,configuration-probe-backend.mjs}`.

Changed: sdk-contracts `index.ts`, `manifests.ts`; backend-sdk `index.ts`; devkit `application-root-validator.ts`; server `application-manifest.ts`, `domain/models.ts`, `file-application-bundle-provider.ts`, `secret-management/{domain/secret-id,catalog/provider-credential-catalog}.ts`, `application-engine/runtime/{protocol,application-engine-client,json-line-frame-writer}.ts`, `application-engine/services/{application-engine-context-capability-handler,application-engine-launcher}.ts`, `application-engine/worker/{application-worker-entry,application-backend-host,application-handler-context-factory,application-worker-host-bridge-client}.ts`, `application-orchestration/services/application-catalog-transition-service.ts`, `application-platform/runtime/{build-application-platform-runtime,create-application-orchestration-services,application-platform-runtime-contracts}.ts`, `api/rest/{index,application-route-error}.ts`; web `ApplicationLaunchSetupPanel.vue`, `applicationSetupGate.ts`, `localization/messages/{en,zh-CN}/applications.ts`; docs and `GLOSSARY.md`.

## Important Assumptions

- N-2 (review): `JsonLineFrameWriter` keeps its queue, 512-frame / 4 MiB limits and drain handling for frames. The writer gained one optional constructor argument, `writeLine`, defaulting to `stream.write`; the worker passes the stream's unpatched write, so a frame is not text-redacted twice. The redactor test asserts the limits still reject.
- The removal step runs after `commitAndRecover` returns and before `finalizeAfterCommit`, so a readiness failure rolls the removal back with no secret touched. It never throws, so it sits before the finalizer, which may.
- The JSON-escaped form of a value is also replaced inside app-data string values (not only in the text pass). It only differs from the exact form for secrets containing `"`, `\` or control characters, never breaks a frame, and covers an application that returns a serialized JSON string.
- `ApplicationConfigurationError`'s `instanceof` matches by name and code (static `Symbol.hasInstance`), because an application's self-contained backend bundle carries its own copy of the class and the bridge throws the host's.
- Required text/multi-choice with an empty saved value counts as `REQUIRED_MISSING`; a text, number or choice field the user empties is sent as `CLEAR` (a declared default then reappears).
- A not-found application on REST maps to 404 (message contains "was not found"), a refused change to 400 with `issues[]`, a vault that cannot take a secret to 409 (`VAULT_READ_ONLY`, `VAULT_UNAVAILABLE`). These status codes are implementation choices; the design fixed 404 and 400 only.

## Known Risks

- Over-redaction of short or numeric secrets inside application data, keys and other output (accepted and documented; protocol members and numbers are never changed). Transformed copies are not redacted (non-goal).
- FU-001 (app pages are same-origin with the node API, pre-existing) stays out of scope; FU-004 (a reload that drops a whole application keeps its secrets) stays as designed.
- FU-005 (new): the panel header still speaks of execution resources for an application with settings only (IMP-10-rendered-01).
- `ApplicationHandlerContext.configuration` is a required member: any third-party code that builds a context object by hand must add it (clean cut, DESIGN.md rule 9). Three existing test doubles were updated.
- Studio E2E with a unique dummy secret and a byte search of payloads, logs, run memory and data folder (design step 8, AC-002…AC-009) is API/E2E's; here the same proof runs through a real worker and the real vault (IMP-07), not through Studio, a model run or a standalone host with fields.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `No Refactor Needed` (the fetch-helper move keeps the panel from growing)
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the extension points the design named were enough (the existing bridge protocol, `ApplicationPlatformStateStore`, the vault consumer pattern, the shared parser location). The one dependency lookup (`() => getSecretVaultRuntime().requireService()`) is supplied once in `build-application-platform-runtime.ts` to `ApplicationConfigurationSecrets`, which has no default.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (the panel's local `readErrorMessage`/`fetchJson` moved to `applicationRestClient.ts`; no other dead code found in the touched files; one stale line in a touched doc, `application_engine.md` "definition contract version must be 6", corrected to 7)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes` (declaration, field state and change types are discriminated unions by `kind`/`action`)
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`. Largest new source file 405 lines (`application-configuration.ts`); `application-manifest.ts` 489 (was 485); `build-application-platform-runtime.ts` 358; `ApplicationLaunchSetupPanel.vue` 529 (was 534, over 500 before and not grown). No existing file changed by more than 220 lines (largest: `applicationSetupGate.ts` +37/-5).
- Notes: none

## Persisted Data Transition Check (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`): `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: the table `__autobyteus_application_configuration_values` is created on the first write (like `__autobyteus_resource_configurations`); an application without it reads as "nothing saved" and a read never creates the database or the table (service integration test W2)
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- `pnpm` is not on PATH here: a shim `/tmp/sm-bin/pnpm` runs `corepack pnpm`.
- The real-worker tests run from the server build (`pnpm -C autobyteus-server-ts test:integration:prepare`, already run). The web specs need `nuxt prepare` once (`pnpm -C autobyteus-web typecheck` does it).
- The host runs as root and was under load (load average about 5) during the full-suite runs: see "Not run, and why".
- Untracked build outputs in the worktree (`*/dist/`, `applications/brief-studio/dist/`) are not part of the commits.

## Checks Run

Evidence files are in `evidence/` of the ticket folder. Every row below ran on commit `f96dd4a221` (code identical to the handoff commit, which adds only ticket documents), on Linux aarch64, Node v22.23.5, as root; IMP-10 ran on `c48c04d05b` (the web code it renders did not change afterwards).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-application-sdk-contracts test` | f96dd4a221 | Linux aarch64, Node 22 | sdk-contracts parser, validator, error class | BEH-001, AC-001 | Pass | `evidence/IMP-01-contracts-tests.log` | `# pass 11`, `# fail 0` |
| IMP-02 | `pnpm -C autobyteus-application-backend-sdk test` | f96dd4a221 | same | backend SDK exports | BEH-004 | Pass | `evidence/IMP-02-backend-sdk-tests.log` | `Tests  10 passed (10)` |
| IMP-03 | `pnpm -C autobyteus-application-devkit test` | f96dd4a221 | same (needs the server build) | devkit validator and pack | BEH-001, BEH-007, AC-001 | Pass | `evidence/IMP-03-devkit-tests.log` | `# pass 24`, `ok 3 - secret-configuration-field-with-default` |
| IMP-04 | `pnpm -C autobyteus-server-ts typecheck` | f96dd4a221 | same | server `src` and tests | all server | Pass | `evidence/IMP-04-server-typecheck.log` | `production errors: 0; test-file errors: 972 in 299 files (baseline 972 in 299 files)`, `[typecheck] PASS` |
| IMP-05 | `pnpm -C autobyteus-web typecheck` | f96dd4a221 | same | web app, cross-package tests (compiles the server) | all web | Pass | `evidence/IMP-05-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `[typecheck] PASS` |
| IMP-06 | `pnpm -C autobyteus-server-ts test:unit` (whole suite) | f96dd4a221 | same, host load average ~5 | all server unit tests incl. new engine, orchestration, bundles, REST, catalog specs | all server | Fail (16 tests / 8 files, none caused by this change; see Not run) | `evidence/IMP-06-server-unit-suite.log` | `Test Files  8 failed \| 1115 passed`, `Tests  16 failed \| 9312 passed`; the failing files are named in the next two rows |
| IMP-11 | the six failing non-architecture files run on a detached worktree of base `445f5f2c9f` | 445f5f2c9f | same | folder watcher, app-config read-only, AGY discovery, Socratic lifecycle, unreadable root | comparison | Pass (same failures without this change; `unreadable-package-root` could not load in that worktree) | `evidence/IMP-11-base-failures-same-without-this-change.log` | `Test Files  6 failed (6)`, `Tests  7 failed`; `Error: No such built-in module: node:` |
| IMP-12 | architecture tests with `--testTimeout=60000` | f96dd4a221 | same | `application-framework-boundaries` (13 Vue files incl. the two new ones), provider composition, node access | AFB-001…AFB-005 | Pass | `evidence/IMP-12-architecture-tests-60s-timeout.log` | `Test Files  3 passed (3)`, `Tests  37 passed (37)` |
| IMP-07 | `pnpm -C autobyteus-server-ts exec vitest run tests/integration/application-backend tests/integration/application-configuration --no-watch` | f96dd4a221 | same (server build present) | service + real vault + real platform.sqlite; real child worker with the fixture backend; existing application-backend integration suites | BEH-003…BEH-008, AC-003, AC-005, AC-006, AC-007, AC-008, AC-011 | Pass | `evidence/IMP-07-server-integration-configuration.log` | `Test Files  16 passed (16)`, `Tests  48 passed (48)` |
| IMP-08 | `NUXT_TEST=true pnpm exec vitest run components/applications composables/__tests__/useApplicationConfiguration.spec.ts utils/application localization` (in `autobyteus-web`) | f96dd4a221 | same | section, field input, composable, gate, panel (with and without fields), localization catalogs | BEH-002, BEH-003, AC-002, AC-004 | Pass | `evidence/IMP-08-web-application-specs.log` | `Test Files  33 passed (33)`, `Tests  112 passed (112)` |
| IMP-09 | `pnpm guard:web-boundary && pnpm guard:localization-boundary && pnpm audit:localization-literals` | f96dd4a221 | same | web boundary and localization rules | — | Pass | `evidence/IMP-09-web-guards.log` | `[audit:localization-literals] Passed with zero unresolved findings.` |
| IMP-10 | Temporary Nuxt page (not committed, removed) mounting the real `ApplicationLaunchSetupPanel` with a stubbed REST double; headless Chromium via `playwright-core` | c48c04d05b | same, Nuxt dev on a free port | rendered setup page and Configure panel variant | BEH-002, BEH-003, AC-002, AC-003, AC-004 | Pass | `evidence/IMP-10-rendered-01-first-visit.png` … `-06-panel-narrow.png`, `evidence/IMP-10-rendered-probe-script.cjs.txt` | first visit: gate `{"isLaunchReady":false,"blockingReason":"Your name is required."}`; number 500 → "Maximum leads must be at most 50." with Save disabled; typed secret shows dots only; after save `Set` badge, gate `isLaunchReady: true`, the secret absent from the DOM; Remove → "The secret will be removed when you save."; narrow panel variant stacks the buttons |

- Not run, and why (left to API/E2E, gated, needs a live system):
  - Whole `test:integration` and whole server E2E suites (TESTING.md asks for them when a required input of a directly constructed owner changed: `ApplicationEngineLauncher`, `ApplicationCatalogTransitionService`, `ApplicationBackendHost`, `ApplicationHandlerContextFactory`, `ApplicationHandlerContext`). Done instead: a search of `tests/`, `test-support/` and `src/` for every construction of these owners (found and updated: 2 launcher, 2 transition-service, 2 context-factory, 3 hand-built context objects), the server typecheck, the whole unit suite, and the whole `tests/integration/application-backend` folder. API/E2E should run the rest.
  - Studio E2E in a built Studio, the browser flow against a real server and vault, a standalone host started with a package that declares fields (AC-002…AC-004, AC-009), and the data-folder byte search through a real model run (AC-006/AC-007 at Studio level). Left to API/E2E.
  - IMP-06 failures: (a) `application-framework-boundaries` ×2 and `agent-provider-composition-boundaries` ×2 time out at the default 5 s under host load and pass with 60 s (IMP-12; the former counts Vue files and was updated 11 → 13 for the two new components); (b) `agent-package-folder-watcher` ×5, `app-config` read-only ×1, `antigravity-cli-capability` ×4 (3 at base), two Socratic suites (`No such built-in module: node:`) fail the same way at base (IMP-11); (c) `unreadable-package-root` ×2 are permission tests that cannot hold as root and could not load in the comparison worktree; they do not touch configuration code.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the application setup page (pre-entry, `presentation: 'page'`) and the in-app Configure panel variant (`presentation: 'panel'`): the new settings section, per kind, and the entry gate.
- Approved UI/UX, interaction, requirement, or design references: requirements "UI, Interaction, And Experience Requirements" (no Product Design); design spec DS-001 and the web rows of the file mapping.
- Existing design system, shared components, and adjacent product surfaces reviewed: the existing panel's classes (slate/blue, rounded cards, the same primary/secondary button classes), `ApplicationExecutionResourceSlotEditor` and the workspace root selector for input styling, `useApplicationLaunchSetupPresentation` variants.
- Testing guideline or development / preview instructions and rendered surface used: TESTING.md web layers; a Nuxt dev server on a free port with a REST double (no port 8000 / 3000 use), headless Chromium; the Electron shell and a real node were not used.
- States, layouts, viewports, and interactions inspected: first visit (required missing, defaults, Not set), invalid number (field error, Save disabled, gate says unsaved), valid edit + secret entry, save (Set badge, gate open, value not in DOM), Remove pending with Keep it, narrow 420 px panel variant. Not rendered: `UNAVAILABLE` secret badge and the save-error line (covered by specs), zh-CN, keyboard-only walk beyond tab order after Remove.
- Visual or interaction issues found and corrected: none needing code changes; one screenshot showed a faded Save button right after clicking Remove, a Tailwind colour transition caught mid-way (re-read with the attribute and a settled screenshot: enabled).
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-10. Open item FU-005 (panel header copy for a settings-only application).

## Downstream Coverage Hints / Suggested Scenarios

- Studio E2E (AC-002…AC-009) with the fixture application (`tests/fixtures/application-configuration/application.json` declares every kind; its backend, `configuration-probe-backend.mjs`, exposes `leakEverywhere` and `useWithFakeService` queries, the `search_with_key` tool and a `/probe` WebSocket route) packed into an importable package: fill and save on the setup page, secret Set → Replace → Remove, backend reads, tool resolves and calls a local fake service, a run whose tool result reaches the model, then a byte search of the app page's network traffic, the model-facing tool result and run memory, the worker logs, the server log and the data folder (vault table excepted).
- Package update that removes an option of a saved choice (entry blocked, backend sees `null`), that drops a secret field (cannot be resolved), and package removal then re-import (secret `Not set`, values kept); removal while the vault is locked.
- Short and numeric secrets (`1`, `1234`): the app keeps answering, and the over-redaction is visible only in app data.
- Standalone host started with a package that declares fields: backend sees defaults and `NOT_SET`; no gate.
- A read-only test vault (`AUTOBYTEUS_TEST_VAULT`): saving a secret fails with the value-free 409 message; the state shows as set only for entries that exist.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Required (Large / High, owned by `api_e2e_engineer`): the Studio and standalone journeys above, the whole `test:integration` and server E2E suites for the changed constructions, and the data-folder byte search through a real run. This handoff's checks are implementation-scoped.
