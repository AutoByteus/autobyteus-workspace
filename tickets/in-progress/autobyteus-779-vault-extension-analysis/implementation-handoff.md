# Implementation Handoff — autobyteus-779

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (Medium + High) and passed
  (ARCH-REV-002, 9.9/10). This round ends with **Design Impact DI-001**: rule "implementation identifies a Design
  Impact … before implementation continues" → `/solution_designer`.
- Requirements doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-008)
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md)
- Design spec: [design-spec.md](design-spec.md) (SR-008, Ready; AR-005/AR-006 fixed by the Solution Designer)
- Supplemental task artifacts: [analysis-report.md](analysis-report.md), [prototype/](prototype/) (P-1)
- Design review report: [design-review-report.md](design-review-report.md)
- Architecture review revision record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Triggering rework report: N/A (initial round)

## Current Implementation Summary

Everything in the design's file mapping is built and passes its implementation-scoped checks. One design premise
does not hold in the code (DI-001 below); it decides how the server must read the edit setting, so the package goes
back to the Solution Designer before code review.

- Implementation cycle: `Initial`
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-008
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review / API/E2E / delivery revision IDs: N/A
- Triggering finding IDs: N/A

## Design Impact DI-001 — the data folder's `.env` can turn editing on

- **Design premise** (design-spec S-29; Data Contract invariant "`AUTOBYTEUS_EDIT_TEST_VAULT=true` came from the
  process environment"; Backward-Compatibility Rejection Log row 3): reading the setting from `process.env` only,
  never `AppConfig.get`, means "a data-folder `.env` (generic Settings writes it) cannot turn editing on".
- **What the code does:** `app.ts` runs `AppConfig.initialize()` before it imports `server-runtime.ts`.
  `AppConfig.loadEnvironmentInternal` (`autobyteus-server-ts/src/config/app-config.ts` L220–223) calls
  `dotenv.config({ path: <data dir>/.env })`, which copies every `.env` name not already set into `process.env`.
  So `process.env[AUTOBYTEUS_EDIT_TEST_VAULT]` holds a `.env` value by the time `selectSecretVaultSource` reads it.
- **Who can write it:** generic Settings. `ServerSettingsService.updateSetting`
  (`src/services/server-settings-service.ts` L411–440, GraphQL `updateServerSetting`) accepts any name that is not
  sensitive or system-managed as a custom setting and writes it into that `.env`.
- **Proof:** [evidence/implementation/DI-001-probe.log](evidence/implementation/DI-001-probe.log) (probe source kept
  as `DI-001-probe.test.ts` beside it; it is not in `tests/`):
  - `PROBE-1 process.env.AUTOBYTEUS_EDIT_TEST_VAULT after AppConfig.initialize = true`
  - `PROBE-2 updateSetting ok=true message=Server setting 'AUTOBYTEUS_EDIT_TEST_VAULT' has been updated successfully.; .env has the line: true`
- **Consequences, as built now:**
  - An isolated instance started with only the selector becomes editable at its next start once someone adds the
    custom setting `AUTOBYTEUS_EDIT_TEST_VAULT=true` in its Settings. Nothing says so except the startup log line.
  - A node whose data folder is not `~/.autobyteus/server-data` (Docker node, standalone server) and that has no
    selector fails at its next start with `TEST_VAULT_EDIT_WITHOUT_SELECTOR` after the same Settings write. Its
    Settings cannot undo it, because the server no longer starts; the owner has to edit the `.env` by hand.
  - The desktop on real app data is unaffected: real data is checked first and ignores the setting.
  - Test harnesses are unaffected: their data roots are fresh, and the setting is dropped from their environment.
- **Options (the Solution Designer decides; I have not chosen):**
  - **A. Launch intake.** A first-import module captures the value from the launch environment before `AppConfig`
    loads the `.env`, and deletes it from `process.env`. Precedent: `src/node-access/launch-credential-intake.ts`,
    the first import of `app.ts`. `server-runtime.ts` then reads the held value. This makes the stated invariant
    true. It also keeps the setting out of every program the editable instance starts (agent shells; it closes
    MP-4's "agent shell inherits the setting"). Cost: one small module, one import line in `app.ts`, its unit test.
  - **B. Forbid the name in generic Settings.** Add it to the generic-setting refusals
    (`assertGenericSettingAllowed` / `isSensitiveSettingName`), so Settings cannot write it. A hand-edited `.env`
    still turns editing on, which becomes an explicit act like exporting the variable by hand.
  - **C. Accept and document** that the data folder's `.env` can carry the setting.
  - My recommendation is **A**: it is the only option that makes the design's invariant true, and it follows an
    existing pattern.
- **Scope:** within REQ-003/UC-003. It changes how a data-contract invariant is enforced, not intended behavior.
  Code touched by A or B: `app.ts` or `server-settings-service.ts`/`app-config.ts`, plus `server-runtime.ts`.
  No other part of IR-001 depends on the choice.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: design-spec.md §Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 10 production source files plus 1 new file across three packages, as sized; the risk
  drivers (a write path into the shared vault, a launch setting crossing three processes, a TESTING.md rule) are all
  present. DI-001 adds no new risk class; it concerns how one of those risks is contained.
- Selected route: `Solution Designer` (DI-001). After the decision and its implementation round: `Code Review`.
- Lightweight self-review for the direct route: `Not Applicable` (High).
- New design impact or escalation trigger: DI-001 (above). None of the design's escalation triggers fired: writes
  stay within `isKnownSecretId`; the schema and encryption are unchanged; no new writer exists other than the
  isolated-launcher path (except as DI-001 describes).

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-005 | Editable test instance saves provider keys into the test vault | `cli.mjs` `--edit-test-vault` (start only) → `instanceLifecycle.mjs` start: selector check (`USAGE_ERROR --edit-test-vault needs AUTOBYTEUS_TEST_VAULT`), contract ≥ 2 (`assertTestVaultEditSupported`, `APP_TEST_VAULT_EDIT_UNSUPPORTED`), record `editTestVault` → `launchEnvironment.mjs` sets `AUTOBYTEUS_EDIT_TEST_VAULT=true` only from `launch.editTestVault` → `serverRuntimeEnv.ts` `pickBaselineEnv` forwards it → `server-runtime.ts` reads `process.env` (see DI-001), wrapped in place with `SECRET_VAULT_INITIALIZATION_FAILED` → `selectSecretVaultSource` `access: "editable"` → `SecretVaultRuntime` → `openEditableTestVault` → `SecretManagementService` → `EditableTestVaultStore.saveEntry` upsert | Built; unit-proven (IMP-01, IMP-03). End-to-end journey (AC-003) left to API/E2E |
| UC-005 restart | Restart replays the record | `instanceLifecycle.mjs` restart: `record.editTestVault === true` (an older record without the field restarts read-only); selector and contract-2 checks run before the instance is stopped | Built; IMP-03 |
| UC-005 refused writes | MCP, app-config and integration secrets, and batch writes, stay `SECRET_VAULT_READ_ONLY` | `EditableTestVaultStore`: `isKnownSecretId` guard on save and remove; `saveBatch` throws | Built; IMP-01, IMP-06 |
| UC-005 remove | Custom-provider delete and save rollbacks remove the shared entry | `removeEntry` deletes by `secret_id` for known IDs | Built; IMP-01 |
| UC-001, UC-002 | One key at a time through UC-005; no-Settings secrets stay on the file import | Unchanged file import; docs say so | Docs only |
| UC-003 | Every test server stays read-only | `live-server-vault.ts` and `standalone-data-dir.ts` pass `testVaultEditSetting: undefined`; server test setup drops the name (not an `AUTOBYTEUS_TEST_` knob, test added); built test servers get explicit env only (unchanged) | Built; IMP-01. DI-001 affects only servers whose data folder `.env` holds the name |
| UC-004 | Refusal names the key and the replace steps | `live-provider-test.ts` `liveUnavailableReason`: for `invalid_or_missing_credentials` and `quota_or_billing_blocked`, adds `; replace test-vault key <id>[ or <id>] (Settings of an isolated instance started with --edit-test-vault, or pnpm test-vault setup --source <file> --replace)`. IDs come from `providerSecretId` over every slot (Gemini gives both), and an unmapped provider gets `its test-vault key` | Built; IMP-01 |
| UC-006 | Desktop on real data unchanged | Real-data check first: selector and edit setting both ignored, even an invalid edit value | Built; IMP-01, IMP-06 |
| UC-007 | Normal nodes unchanged | Application source path unchanged | Unchanged, except DI-001's Settings-write case |

- Changes stayed within the Scope Guardrail: `Yes`.

## Key Files Or Areas

- Server:
  - `src/secret-management/secret-vault-source.ts`: `access`, `testVaultEditSetting`, `TEST_VAULT_EDIT_SETTING_NAME`
    and the two refusals, checked in the design's order.
  - `secret-vault-runtime.ts`: branches on `access` and announces the access.
  - `test-vault/editable-test-vault.ts` (**new**): the opener plus the store; the store is not exported.
  - `server-runtime.ts`: the in-place try.
  - `standalone-application-host/standalone-data-dir.ts`.
  - `test-vault/test-vault-commands.ts` (comment only).
- autobyteus-ts: `secrets/vault/secret-vault-types.ts` (two codes), `secret-vault-store.ts` (comment only).
- test-support: `test-vault/live-provider-test.ts`, `test-vault/live-server-vault.ts`.
- Web:
  - `electron/server/isolatedBaselineEnv.json` (`testVaultEditSetting`) and `electron/server/serverRuntimeEnv.ts`.
  - `scripts/electron-launch/launchEnvironment.mjs` and `appExecutable.mjs`.
  - `build/scripts/isolatedLaunchMarker.ts` and `build/isolated-launch/isolated-launch.json` (contract 2).
  - `scripts/isolated-app/cli.mjs` and `instanceLifecycle.mjs`.
- Docs:
  - `TESTING.md` §Test vault: the new exception bullet, including the custom-provider delete effect the Solution
    Designer asked for; the refusal line; the command.
  - `autobyteus-server-ts/docs/modules/secret_management.md` §Test Vault (with R-1's CORRUPT-until-restart wording).
  - `docs/isolated-app-instances.md`: option, provider keys, troubleshooting row.
  - `autobyteus-web/docs/electron_packaging.md`: not in the design's list. Its "the one forwarded AutoByteus variable"
    and "contract 1" statements became false, so I updated them.
- Tests:
  - New: `tests/unit/secret-management/editable-test-vault.test.ts`.
  - Changed: `test-vault-read-path.test.ts`, `test-vault-policy.test.ts`, `test-vault-module-graph.test.ts`, both
    `test-environment-isolation` tests, the e2e source shape in `test-vault-selection.e2e.test.ts` L192,
    `serverRuntimeEnv.spec.ts`, `isolated-launch-marker.integration.test.ts`, and the four web node tests.

## Important Assumptions

- The module-graph guard on the live-test policy (`test-vault-module-graph.test.ts`) forbade every
  `/secrets/vault/` module. The design allows `live-provider-test.ts` → `provider-secret-id.ts` (Dependency Rules),
  so I narrowed the guard to exactly the three import-free naming leaves (`provider-secret-id.ts`, `secret-id.ts`,
  `secret-vault-types.ts`) and added "no `node:sqlite`". Code review should confirm that this narrowing is the
  intended reading.
- `TESTING.md` is changed per the design (Change Scope names it). TESTING.md asks for its own `docs(testing)` commit,
  so it has one.

## Known Risks

- DI-001 (above).
- R-1 (design): a Docker test node reading during a write is not tested, and is accepted.
- A save waits up to the readers' `busy_timeout` (1 s) or the writer's (5 s); a failure surfaces as the existing
  save error.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Behavior Change
- Reviewed root-cause classification: No Design Issue Found
- Reviewed refactor decision: No Refactor Needed
- Implementation matched the reviewed assessment: `Yes`, except the S-29 premise (DI-001)
- If challenged, routed as `Design Impact`: `Yes` (DI-001)
- Evidence / notes: DI-001 probe.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (contract-1 apps are refused for editing, not adapted to).
- Legacy old-behavior retained in scope: `No`.
- Dead code in touched files removed: `Yes`. Stale comments were updated ("only writer(s) of the test vault" in
  `test-vault-commands.ts`, `secret_management.md` and `secret-vault-store.ts`; marker doc comment).
- Dead code found elsewhere: None.
- Shared structures tight: `Yes` (`access` only on the `test` variant).
- Design guidance reapplied: `Yes`.
- Deviations from a design principle: None.
- Size guardrails: `Yes`. Largest changed source: `instanceLifecycle.mjs` 420 effective lines (390 before); new
  `editable-test-vault.ts` 123.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Directly Usable — No Migration`
- Design-spec reference: §Persisted Data / State Transition Decision
- Implementation follows it: `Yes`. Vault rows use the same 4 columns and the service's encryption. An instance
  record without `editTestVault` restarts read-only (test: "restart of a record written before --edit-test-vault
  existed replays it read-only").
- Deviation: None.

## Environment Or Dependency Notes

- Fresh worktree: `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts run prepare:source`,
  `pnpm -C autobyteus-web exec nuxi prepare`.
- The 1-minute load was 50–88 throughout (other sessions); checks ran with workers capped at 2.
- No real vault was opened. Every vault in the tests is synthetic, in a temp folder, with `synthetic-…` values.

## Checks Run

Commit tested: base `f527ea0a18` plus the IR-001 working tree, committed afterwards as the IR-001 commits named in
the handoff message (no code changed after the runs).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `(cd autobyteus-server-ts) vitest run` editable-test-vault, test-vault-read-path, test-vault-module-graph, test-vault-policy, both test-environment-isolation tests `--maxWorkers=2` | IR-001 tree | macOS, Node 22.23.1, `env -i` | source selection, runtime, editable store, refusal hint, module graph, harness stripping | UC-005, UC-003, UC-004, UC-006, AC-004 | Pass | `evidence/implementation/IMP-01-server-focused.log` | `Tests  59 passed (59)` |
| IMP-02 | `(cd autobyteus-web) vitest run --config electron/vitest.config.ts electron/server/__tests__/serverRuntimeEnv.spec.ts`; `NUXT_TEST=true vitest run tests/integration/isolated-launch-marker.integration.test.ts` | IR-001 tree | same | `pickBaselineEnv`, marker contract | UC-005 | Pass | `IMP-02-web-electron-env-and-marker.log` | `Tests  20 passed (20)`; `Tests  3 passed \| 1 skipped (4)` (packaged-output case skips without a build) |
| IMP-03 | `(cd autobyteus-web) node --test scripts/electron-launch/__tests__/*.node-test.mjs scripts/electron-e2e/__tests__/*.node-test.mjs scripts/isolated-app/__tests__/*.node-test.mjs` | IR-001 tree | same | CLI, lifecycle start/restart/list, launch env, contract gate | UC-005 | Pass | `IMP-03-web-node-tests.log` | `# pass 78`, `# fail 0` |
| IMP-04 | `pnpm -C autobyteus-server-ts typecheck` | IR-001 tree | same | server `src` + tests, autobyteus-ts, test-support | all | Pass | `IMP-04-server-typecheck.log` | `production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)`, `PASS` |
| IMP-05 | `pnpm -C autobyteus-web typecheck` | IR-001 tree | same | Nuxt, Electron main, build scripts, cross-package tests | all | Pass | `IMP-05-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `PASS` |
| IMP-06 | Negative controls: 13 guards broken one at a time, focused test run, file restored (`IMP-06-negative-controls.sh`) | IR-001 tree | same | known-ID save/remove, real-data-first, edit-without-selector, runtime branch, refusal hint, launch-env drop, `pickBaselineEnv`, restart replay, restart/start contract, start selector, harness stripping | UC-005, UC-003, UC-004, UC-006 | Pass (13/13 caught) | `IMP-06-negative-controls.log` | 13 lines `caught`, each with an assertion failure |
| DI-001 | Probe: `.env` value in `process.env` after `AppConfig.initialize`; `updateSetting` writes the name | IR-001 tree | same | `AppConfig`, `ServerSettingsService` | UC-003 invariant | Premise disproved | `DI-001-probe.log`, `DI-001-probe.test.ts` | `PROBE-1 … = true`, `PROBE-2 updateSetting ok=true` |

- Base merged this round: `No`.
- Not run, and why:
  - Whole suites (server `test:unit`, `test:integration`, `pnpm -C autobyteus-ts test`, web `test:nuxt`,
    `test:electron`, web guards): held until DI-001 is decided. The fix changes server startup, and TESTING.md runs
    each whole suite once per ticket on its final change. The runner is ready (`/tmp/ie779/whole-suites.sh`, it
    will be copied to evidence when it runs).
  - Server E2E (`test-vault-selection.e2e.test.ts`, whose L192 expectation I updated) and the AC-003
    isolated-instance journey on a throwaway vault: API/E2E.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: no renderer change. Settings → API keys is used as it is; only the server's store behind it
changes. The desktop-shell change (env forwarding, launcher) is covered by IMP-02/IMP-03, and the AC-003
isolated-instance journey belongs to API/E2E.

## Downstream Coverage Hints / Suggested Scenarios

- AC-003 on a throwaway vault (`pnpm test-vault setup --source <scratch fake-keys file>` into a scratch
  `AUTOBYTEUS_TEST_VAULT`, never `~/.autobyteus-test/vault`):
  - `isolated-app start --edit-test-vault --build`, save a fake provider key, and check that `pnpm test-vault status`
    shows it `CONFIGURED`;
  - an instance without the option, or a built test server, refuses the save with `SECRET_VAULT_READ_ONLY`;
  - the fake value appears in no log.
- Refusals:
  - the option without the selector gives `USAGE_ERROR`;
  - a contract-1 app gives `APP_TEST_VAULT_EDIT_UNSUPPORTED`;
  - a server with `AUTOBYTEUS_EDIT_TEST_VAULT=yes` fails startup with `SECRET_VAULT_INITIALIZATION_FAILED` and
    `TEST_VAULT_EDIT_SETTING_INVALID`;
  - with the setting and no selector, startup fails with `TEST_VAULT_EDIT_WITHOUT_SELECTOR`.
- MCP or GitHub-integration secret save in an editable instance: refused.
- Custom provider create then delete in an editable instance: the entry leaves the vault.
- `restart` of an editable instance stays editable.
- After DI-001 is decided: its scenario (a data-folder `.env` value, or the Settings write) per the chosen option.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of the above, after code review of the post-DI-001 round.
