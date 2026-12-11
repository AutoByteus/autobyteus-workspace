# Implementation Handoff — autobyteus-779

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (Medium + High) and passed
  (ARCH-REV-003, 9.9/10, SR-009). This round is ready for code review; see the routing classification below.
- Requirements doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-008; SR-009 changes no requirement)
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md) (SR-009 = DI-001 decision A)
- Design spec: [design-spec.md](design-spec.md) (SR-009, Ready; AR-007/AR-008/AR-009 fixed by the Solution Designer)
- Supplemental task artifacts: [analysis-report.md](analysis-report.md), [prototype/](prototype/) (P-1)
- Design review report: [design-review-report.md](design-review-report.md) (ARCH-REV-003)
- Architecture review revision record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Triggering rework report: IR-001's Design Impact DI-001 → SR-009 → ARCH-REV-003 Pass

## Current Implementation Summary

Everything in the design's file mapping is built, including SR-009's launch intake, which closes DI-001. The
implementation-scoped checks, both typechecks and the whole suites pass (Checks Run). The whole server unit
suite found one miss from IR-001: an architecture guard's list of bare SQLite opens lacked the editable writer.
It is fixed in `985c2c1340`. The one other red, the LM Studio tool-call test, also fails on the base commit:
FU-001, filed under autobyteus-725.

- Implementation cycle: `Design Impact rework` (round 2)
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: SR-008, SR-009
- Related architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003
- Related code-review / API/E2E / delivery revision IDs: N/A
- Triggering finding IDs: DI-001 (resolved by SR-009); AR-007 (code part), AR-008 (tests)

## DI-001 — resolved (SR-009, option A: launch intake)

- **The problem (IR-001):** `app.ts` runs `AppConfig.initialize()`, whose `dotenv.config` copies the data folder's
  `.env` into `process.env`, before `server-runtime.ts` reads the setting. Generic Settings (`updateServerSetting`)
  writes custom names into that `.env`. So a Settings write could make a selector-only instance editable, or stop a
  node without a selector from starting. Proof: [evidence/implementation/DI-001-probe.log](evidence/implementation/DI-001-probe.log).
- **The fix:**
  - New `autobyteus-server-ts/src/secret-management/test-vault/test-vault-edit-intake.ts` (16 lines, imports
    nothing). At module evaluation it takes `process.env.AUTOBYTEUS_EDIT_TEST_VAULT`, trims it (blank → `undefined`)
    and deletes it from `process.env`. It owns `TEST_VAULT_EDIT_SETTING_NAME` and exports
    `launchTestVaultEditSetting()`. Its precedent is `src/node-access/launch-credential-intake.ts`.
  - `src/app.ts` imports it second, right after `launch-credential-intake.js`, before anything that loads `AppConfig`.
  - `src/server-runtime.ts` passes `testVaultEditSetting: launchTestVaultEditSetting()`. It never reads
    `process.env` or `AppConfig.get` for the setting.
  - `secret-vault-source.ts` imports the name from the intake for its error details; it no longer exports it (the
    reviewer's suggestion). Its `testVaultEditSetting` doc now says that the intake reads the value and
    server-runtime passes `launchTestVaultEditSetting()` (AR-007, code part).
- **Side effect, as the design says:** deleting the value also keeps it out of every program the editable instance
  starts (agent shells, runtimes), which closes MP-4.
- **Regression tests (AR-008):** `tests/unit/secret-management/test-vault-edit-intake.test.ts`.
  - Intake unit test, modeled on `launch-credential-intake.test.ts`:
    - it captures, trims and deletes the value;
    - an absent or blank value gives `undefined`;
    - `app.ts`'s first two imports are the two intakes;
    - server-runtime passes `launchTestVaultEditSetting()`, and no other `src` file reads the setting from
      `process.env`, an `env[...]` or a `.get(...)`.
  - DI-001 regression, from the probe: a temp data folder whose `.env` holds the line. The intake is loaded first,
    then `AppConfig.initialize()` runs, then `selectSecretVaultSource` is called as server-runtime calls it.
    - With no launch value, the intake holds `undefined`, although `process.env` now has `true` from the `.env`.
    - A selector-only start stays `access: "read-only"`.
    - A node without a selector still starts on the application vault, whether the `.env` value is `true` or `yes`.
    - A launch `true` with a selector is still editable.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: design-spec.md §Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale:
  - Sizing: 11 production source files plus 2 new ones across three packages, as sized.
  - The risk drivers are all present: a write path into the shared vault, a launch setting crossing three processes,
    and a TESTING.md rule.
  - SR-009 adds one 16-line module and one import line; it contains a risk rather than adding one.
- Selected route: `Code Review`.
- Lightweight self-review for the direct route: `Not Applicable` (High).
- New design impact or escalation trigger: None. Writes stay within `isKnownSecretId`, and the schema and encryption
  are unchanged. The isolated launcher's launch environment is now the only way to turn editing on.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-005 | Editable test instance saves provider keys into the test vault | `cli.mjs` `--edit-test-vault` (start only) → `instanceLifecycle.mjs` start: selector check (`USAGE_ERROR --edit-test-vault needs AUTOBYTEUS_TEST_VAULT`), contract ≥ 2 (`assertTestVaultEditSupported`, `APP_TEST_VAULT_EDIT_UNSUPPORTED`), record `editTestVault` → `launchEnvironment.mjs` sets `AUTOBYTEUS_EDIT_TEST_VAULT=true` only from `launch.editTestVault` → `serverRuntimeEnv.ts` `pickBaselineEnv` forwards it → **`test-vault-edit-intake.ts` captures and deletes it (second import of `app.ts`)** → `server-runtime.ts` passes `launchTestVaultEditSetting()`, wrapped in place with `SECRET_VAULT_INITIALIZATION_FAILED` → `selectSecretVaultSource` `access: "editable"` → `SecretVaultRuntime` → `openEditableTestVault` → `SecretManagementService` → `EditableTestVaultStore.saveEntry` upsert | Built; unit-proven (IMP-01, IMP-03). The end-to-end journey (AC-003) is left to API/E2E |
| UC-005 restart | Restart replays the record | `instanceLifecycle.mjs` restart: `record.editTestVault === true` (an older record without the field restarts read-only); the selector and contract-2 checks run before the instance is stopped | Built; IMP-03 |
| UC-005 refused writes | MCP, app-config and integration secrets, and batch writes, stay `SECRET_VAULT_READ_ONLY` | `EditableTestVaultStore`: `isKnownSecretId` guard on save and remove; `saveBatch` throws | Built; IMP-01, IMP-06 |
| UC-005 remove | Custom-provider delete and save rollbacks remove the shared entry | `removeEntry` deletes by `secret_id` for known IDs | Built; IMP-01 |
| UC-001, UC-002 | One key at a time through UC-005; secrets without a Settings field stay on the file import | Unchanged file import; docs say so | Docs only |
| UC-003 | Every test server stays read-only | `live-server-vault.ts` and `standalone-data-dir.ts` pass `testVaultEditSetting: undefined`; server test setup drops the name (not an `AUTOBYTEUS_TEST_` knob; test added); built test servers get explicit env only (unchanged). **A data-folder `.env` line no longer counts (SR-009)** | Built; IMP-01, IMP-13 |
| UC-004 | Refusal names the key and the replace steps | `live-provider-test.ts` `liveUnavailableReason`: for `invalid_or_missing_credentials` and `quota_or_billing_blocked`, adds `; replace test-vault key <id>[ or <id>] (Settings of an isolated instance started with --edit-test-vault, or pnpm test-vault setup --source <file> --replace)`. The IDs come from `providerSecretId` over every slot (Gemini gives both); an unmapped provider gets `its test-vault key` | Built; IMP-01 |
| UC-006 | Desktop on real data unchanged | Real data is checked first: the selector and the edit setting are both ignored, even an invalid edit value | Built; IMP-01, IMP-06 |
| UC-007 | Normal nodes unchanged | Application source path unchanged; a `.env` line with the name no longer stops startup (SR-009) | Built; IMP-01, IMP-13 |

- Changes stayed within the Scope Guardrail: `Yes`.

## Key Files Or Areas

- Server:
  - `src/secret-management/secret-vault-source.ts`: `access`, `testVaultEditSetting`, and the two refusals, checked
    in the design's order. It imports the setting's name from the intake.
  - `test-vault/test-vault-edit-intake.ts` (**new, IR-002**), and `src/app.ts` (its import, IR-002).
  - `secret-vault-runtime.ts`: branches on `access` and announces the access.
  - `test-vault/editable-test-vault.ts` (**new**): the opener plus the store; the store is not exported.
  - `server-runtime.ts`: `launchTestVaultEditSetting()` (IR-002) and the in-place try.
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
  - `docs/isolated-app-instances.md`: the option, provider keys, a troubleshooting row.
  - `autobyteus-web/docs/electron_packaging.md`: not on the design's list. Its "the one forwarded AutoByteus
    variable" and "contract 1" statements had become false, so I updated them.
  - None of these docs says how the server reads the setting, so SR-009 changed none of them.
- Tests:
  - New: `tests/unit/secret-management/editable-test-vault.test.ts`; `test-vault-edit-intake.test.ts` (IR-002).
  - Changed:
    - server: `test-vault-read-path.test.ts` (imports the name from the intake in IR-002),
      `test-vault-policy.test.ts`, `test-vault-module-graph.test.ts`, both `test-environment-isolation` tests,
      the e2e source shape in `test-vault-selection.e2e.test.ts` L192, and `tests/architecture/application-database-opens.test.ts`
      (IR-002: the editable writer is listed as an excluded bare SQLite open, with its reason);
    - web: `serverRuntimeEnv.spec.ts`, `isolated-launch-marker.integration.test.ts`, and the four web node tests.

## Important Assumptions

- The module-graph guard on the live-test policy (`test-vault-module-graph.test.ts`) is narrowed to the three
  import-free naming leaves, plus a "no `node:sqlite`" check. The Solution Designer and the architecture reviewer
  confirmed this; it is in the design.
- `TESTING.md` is changed per the design (Change Scope names it). TESTING.md asks for its own `docs(testing)` commit,
  so it has one.
- The "only reader" test is a source scan. It catches `process.env…`, `env[…]` and `.get(…)` reads of the literal
  name or of the constant (IMP-13 controls `runtime-reads-env` and `source-reads-env`). It does not catch a read
  through an alias variable; code review is the check for that.

## Known Risks

- FU-001 (urgent, not this ticket, filed under autobyteus-725): the LM Studio tool-call integration test fails on the
  base commit. The Solution Designer says to treat it as a known base failure in 779.

- R-1 (design): a Docker test node reading during a write is not tested, and is accepted.
- A save waits up to the readers' `busy_timeout` (1 s) or the writer's (5 s); a failure surfaces as the existing
  save error.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Behavior Change
- Reviewed root-cause classification: No Design Issue Found
- Reviewed refactor decision: No Refactor Needed
- Implementation matched the reviewed assessment: `Yes`. IR-001's S-29 mismatch went upstream as DI-001; SR-009
  resolved it and is built here.
- If challenged, routed as `Design Impact`: `Yes` (DI-001, in IR-001)
- Evidence / notes: DI-001 probe; IMP-13.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (contract-1 apps are refused for editing, not adapted to).
- Legacy old-behavior retained in scope: `No`. IR-002 removes `secret-vault-source.ts`'s export of the name
  outright (no re-export).
- Dead code in touched files removed: `Yes`. Stale comments were updated:
  - "only writer(s) of the test vault" in `test-vault-commands.ts`, `secret_management.md` and
    `secret-vault-store.ts`;
  - the marker doc comment;
  - the `testVaultEditSetting` field doc (IR-002).
- Dead code found elsewhere: None.
- Shared structures tight: `Yes` (`access` only on the `test` variant).
- Design guidance reapplied: `Yes`.
- Deviations from a design principle: None.
- Size guardrails: `Yes`. The largest changed source is `instanceLifecycle.mjs`, 420 effective lines (390 before).
  New: `editable-test-vault.ts` 123 lines and `test-vault-edit-intake.ts` 16 lines.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Directly Usable — No Migration`
- Design-spec reference: §Persisted Data / State Transition Decision
- Implementation follows it: `Yes`.
  - Vault rows use the same 4 columns and the service's encryption.
  - An instance record without `editTestVault` restarts read-only (test: "restart of a record written before
    --edit-test-vault existed replays it read-only").
  - A data-folder `.env` that already holds the name (written by Settings in an IR-001 build) is ignored, with no
    clean-up step.
- Deviation: None.

## Environment Or Dependency Notes

- Fresh worktree: `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts run prepare:source`,
  `pnpm -C autobyteus-web exec nuxi prepare`.
- The 1-minute load was 30–88 throughout, from other sessions; checks ran with workers capped at 2.
- No real vault was opened. Every vault in the tests is synthetic, in a temp folder, with `synthetic-…` values.

## Checks Run

Commits:

- IR-001 rows: base `f527ea0a18` plus the IR-001 tree, committed as `db13ef5bdf` (code) and `34faf39327`
  (TESTING.md), with no code change after the runs.
- IMP-01/02/03/13: `2816a4f7e2` plus the IR-002 tree, committed as `2f9cafffb8` with no code change after the runs
  (only the ticket docs changed).
- IMP-04, IMP-07, IMP-08 and IMP-09 ran on `2f9cafffb8`; IMP-10, IMP-11 and IMP-12 ran on `985c2c1340`. That commit
  is IMP-08's one fix, and it touches only `tests/architecture/application-database-opens.test.ts`, a file no other
  suite runs. So IMP-08b reruns just that file, and every whole-suite row stands for `985c2c1340`.
- Each whole-suite log has a short `.excerpt.txt` beside it, with the header, the failures and the summary.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `(cd autobyteus-server-ts) vitest run` on test-vault-edit-intake, editable-test-vault, test-vault-read-path, test-vault-module-graph, test-vault-policy, and both test-environment-isolation tests, `--maxWorkers=2` | IR-002 tree | macOS, Node 22.23.1, `env -i` | intake, DI-001 regression, source selection, runtime, editable store, refusal hint, module graph, harness stripping | UC-005, UC-003, UC-004, UC-006, UC-007, AC-004 | Pass | `evidence/implementation/IMP-01-server-focused.log` | `Test Files  7 passed (7)`, `Tests  67 passed (67)` |
| IMP-02 | `(cd autobyteus-web) vitest run --config electron/vitest.config.ts electron/server/__tests__/serverRuntimeEnv.spec.ts`; `NUXT_TEST=true vitest run tests/integration/isolated-launch-marker.integration.test.ts` | IR-002 tree (web unchanged since IR-001) | same | `pickBaselineEnv`, marker contract | UC-005 | Pass | `IMP-02-web-electron-env-and-marker.log` | `Tests  20 passed (20)`; `Tests  3 passed \| 1 skipped (4)` (the packaged-output case skips without a build) |
| IMP-03 | `(cd autobyteus-web) node --test scripts/electron-launch/__tests__/*.node-test.mjs scripts/electron-e2e/__tests__/*.node-test.mjs scripts/isolated-app/__tests__/*.node-test.mjs` | IR-002 tree (web unchanged) | same | CLI, lifecycle start/restart/list, launch env, contract gate | UC-005 | Pass | `IMP-03-web-node-tests.log` | `# pass 78`, `# fail 0` |
| IMP-04 | `pnpm -C autobyteus-server-ts typecheck` | `2f9cafffb8` | same | server `src` + tests, autobyteus-ts, test-support | all | Pass | `IMP-04-server-typecheck.log` | `production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)`, `PASS` |
| IMP-05 | `pnpm -C autobyteus-web typecheck` | IR-001 tree (web unchanged in IR-002; reused) | same | Nuxt, Electron main, build scripts, cross-package tests | all | Pass | `IMP-05-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `PASS` |
| IMP-06 | Negative controls: 13 guards broken one at a time, focused test run, file restored (`IMP-06-negative-controls.sh`) | IR-001 tree (the guarded lines are unchanged in IR-002) | same | known-ID save/remove, real-data-first, edit-without-selector, runtime branch, refusal hint, launch-env drop, `pickBaselineEnv`, restart replay, restart/start contract, start selector, harness stripping | UC-005, UC-003, UC-004, UC-006 | Pass (13/13 caught) | `IMP-06-negative-controls.log` | 13 lines `caught`, each with an assertion failure |
| IMP-13 | Negative controls for the intake: 6 breaks, `test-vault-edit-intake.test.ts` run each time, file restored (`IMP-13-intake-negative-controls.sh`). The breaks: no delete, no trim, a lazy `process.env` read, the `app.ts` import removed, server-runtime reading `process.env`, the source decider reading `process.env` | IR-002 tree | same | intake, `app.ts` order, the only-reader rule | UC-003, UC-007 (DI-001) | Pass (6/6 caught) | `IMP-13-intake-negative-controls.log` | 6 lines `caught (exit 1)` |
| IMP-07 | `(cd autobyteus-web) pnpm guard:web-boundary && pnpm guard:localization-boundary && pnpm audit:localization-literals` | `2f9cafffb8` | same | web boundaries | — | Pass | `IMP-07-web-guards.log` | `[guard:web-boundary] Passed.`, `[guard:localization-boundary] Passed.`, `[audit:localization-literals] Passed with zero unresolved findings.` |
| IMP-08 | `(cd autobyteus-server-ts) pnpm test:unit --maxWorkers=2` | `2f9cafffb8` | same | whole server unit suite | all | Fail → fixed: 1 failure, `tests/architecture/application-database-opens.test.ts` "every other bare open … is an explicitly excluded one". The new bare `new DatabaseSync(` in IR-001's `editable-test-vault.ts` was not in the guard's list. Fixed in `985c2c1340` by adding it with its reason; rerun IMP-08b | `IMP-08-server-test-unit.log` | `Test Files  1 failed \| 1212 passed \| 5 skipped (1218)`, `Tests  1 failed \| 10273 passed \| 9 skipped (10283)` |
| IMP-08b | `(cd autobyteus-server-ts) vitest run tests/architecture/application-database-opens.test.ts` (rerun of IMP-08's one failure; the fix touches only that test's list) | `2f9cafffb8` + the fix (= `985c2c1340`) | same | the bare-SQLite-open guard | — | Pass | `IMP-08b-database-opens-rerun.log` | `Tests  2 passed (2)` |
| IMP-09 | `(cd autobyteus-server-ts) pnpm test:integration:prepare && pnpm test:integration --maxWorkers=2` | `2f9cafffb8` | same | whole server integration suite | all | Pass | `IMP-09-server-test-integration.log` | `Test Files  102 passed \| 21 skipped (123)`, `Tests  599 passed \| 72 skipped (671)` (the skipped files are live-runtime-gated: Codex, Claude, LM Studio) |
| IMP-10 | `(cd autobyteus-ts) vitest run --maxWorkers=2` | `985c2c1340` | same | whole autobyteus-ts suite | all | Pass for this ticket; 2 failures, neither from it (IMP-10b) | `IMP-10-autobyteus-ts-test.log` | `Test Files  2 failed \| 409 passed \| 28 skipped (439)`, `Tests  2 failed \| 2684 passed \| 112 skipped (2798)`. The failures: `run-bash-wrapper.test.ts` "timeout and Stop …" (`Command did not start within 1 s`, a timing failure while the suite ran its files in parallel) and `lmstudio-llm.test.ts` "should emit tool calls for LM Studio" |
| IMP-10b | The two IMP-10 failures rerun alone; then `lmstudio-llm.test.ts` with autobyteus-ts's 2 changed files checked out at base `f527ea0a18` (restored after) | `985c2c1340`; autobyteus-ts at `f527ea0a18` | same; LM Studio `qwen/qwen4-35b-a3b` (loaded just-in-time by the run, unloaded after) | run_bash wrapper, LM Studio streaming | — | `run_bash`: Pass (a load-timing flake). LM Studio tool calls: fails on base too → urgent follow-up **FU-001** ([follow-ups.md](follow-ups.md)), filed under autobyteus-725; a known base failure for this ticket | `IMP-10b-failure-reruns.log` | `timeout and Stop … ✓`; B: `× … should emit tool calls for LM Studio`, `Tests  1 failed \| 6 passed (7)` |
| IMP-11 | `(cd autobyteus-web) vitest run --config ./electron/vitest.config.ts --maxWorkers=2` | `985c2c1340` | same | whole Electron suite | UC-005 | Pass | `IMP-11-web-test-electron.log` | `Test Files  69 passed (69)`, `Tests  583 passed (583)` |
| IMP-12 | `(cd autobyteus-web) NUXT_TEST=true vitest run --maxWorkers=2` | `985c2c1340` | same | whole Nuxt suite | — | Pass | `IMP-12-web-test-nuxt.log` | `Test Files  867 passed \| 1 skipped (868)`, `Tests  6868 passed \| 3 skipped (6871)` |
| DI-001 | Probe: the `.env` value is in `process.env` after `AppConfig.initialize`; `updateSetting` writes the name | IR-001 tree | same | `AppConfig`, `ServerSettingsService` | UC-003 invariant | Premise disproved (IR-001); now covered by the IMP-01 regression tests | `DI-001-probe.log`, `DI-001-probe.test.ts` | `PROBE-1 … = true`, `PROBE-2 updateSetting ok=true` |

- Base merged this round: `No`.
- Not run, and why:
  - Server E2E (`test-vault-selection.e2e.test.ts`, whose L192 expectation I updated) and the AC-003
    isolated-instance journey on a throwaway vault: API/E2E.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: there is no renderer change. Settings → API keys is used as it is; only the server's store behind
it changes. The desktop-shell change (env forwarding, launcher) is covered by IMP-02/IMP-03. The AC-003
isolated-instance journey belongs to API/E2E.

## Downstream Coverage Hints / Suggested Scenarios

- AC-003 on a throwaway vault. Create it with `pnpm test-vault setup --source <scratch fake-keys file>` into a
  scratch `AUTOBYTEUS_TEST_VAULT`, never `~/.autobyteus-test/vault`.
  - Run `isolated-app start --edit-test-vault --build`, save a fake provider key, and check that
    `pnpm test-vault status` shows it `CONFIGURED`.
  - An instance without the option, or a built test server, refuses the save with `SECRET_VAULT_READ_ONLY`.
  - The fake value appears in no log.
- Refusals:
  - the option without the selector gives `USAGE_ERROR`;
  - a contract-1 app gives `APP_TEST_VAULT_EDIT_UNSUPPORTED`;
  - a server launched with `AUTOBYTEUS_EDIT_TEST_VAULT=yes` fails startup with `SECRET_VAULT_INITIALIZATION_FAILED`
    and `TEST_VAULT_EDIT_SETTING_INVALID`;
  - with the setting and no selector, startup fails with `TEST_VAULT_EDIT_WITHOUT_SELECTOR`.
- MCP or GitHub-integration secret save in an editable instance: refused.
- Custom provider create then delete in an editable instance: the entry leaves the vault.
- `restart` of an editable instance stays editable.
- DI-001 end to end:
  - In a selector-only instance, add the custom setting `AUTOBYTEUS_EDIT_TEST_VAULT=true` in Settings and restart.
    The instance stays read-only, and the startup line says `(read-only)`.
  - In an editable instance, an agent shell's environment has no `AUTOBYTEUS_EDIT_TEST_VAULT`.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of the above, after code review.
