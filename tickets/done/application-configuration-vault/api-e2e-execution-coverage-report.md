# API/E2E Execution Coverage Report — application-configuration-vault (autobyteus-37)

The run record and the result: what ran, what it proves, how confident we are, and the outcome. The coverage investigation (`api-e2e-coverage-investigation.md`) is the plan; `api-e2e-revision-record.md` is the history across rounds.

## Round

- Coverage investigation: `tickets/in-progress/application-configuration-vault/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/application-configuration-vault/api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `tickets/in-progress/application-configuration-vault/api-e2e-test-progress.md`
- Round and trigger: Round 1, triggered by code review CRR-002 Pass (`/code_reviewer`, run `code_reviewer_e480c0ba8e6c490d9a3acd03f5e17d31`)
- Prior round reviewed: None (initial API/E2E validation)
- Deviations from the investigation's plan, and why:
  - `API-27` was implemented as `autobyteus-server-ts/tests/e2e/applications/standalone-application-configuration.e2e.test.ts` (spawning the built `startStandaloneApplicationHost` child process) instead of `tests/integration/application-backend/standalone-application-configuration.integration.test.ts`, providing stronger built-host boundary proof.
  - `API-28` was added to `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` to test the locked-vault alternate outcome end-to-end (`UNAVAILABLE` state, `SECRET_UNAVAILABLE` readiness, 409 value-free save refusal, backend `VAULT_UNAVAILABLE`, and package removal completing with a value-free warning).
  - `API-22m` was run as a temporary mutation negative control (short-circuiting `WorkerOutputRedactor.remember()` in `dist/`, running `API-20a..API-24`, then restoring `dist/` verbatim) to prove the byte-search assertions fail when redaction is disabled.
- Evidence folder: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-vault/tickets/in-progress/application-configuration-vault/evidence`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed` (design review ARCH-REV-002 Pass; code review CRR-002 Pass)
- Successful-output route: `Code Review` (`/code_reviewer` per `get_handoff_rules`: `Large` or `High` → proportional test-code review)
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `844e43f8fa` (product code `abefd291fd`) | Linux aarch64 (container, root) | Node `v22.23.5`, built `autobyteus-server-ts/dist/app.js` and `dist/index.js`, Nuxt dev + Chromium `/usr/bin/chromium` | `pnpm` via `/tmp/sm-bin/pnpm`; clean env (`env -i PATH="$PATH" HOME=<resolved temp> TMPDIR`) for E2E; per-run unique dummy secrets; test-owned ports/roots/vaults; scripted AGY CLI (`agy-failure-cli.mjs`) |
| ENV-2 | `107f98e8b2` (product code `abefd291fd`) | Linux aarch64 (container, root) | Node `v22.23.5` | Same host before adding `API-20..30` durable test files |
| ENV-3 | `134e23127a` (product code `abefd291fd`) | Linux aarch64 (container, root) | Node `v22.23.5`, server build present (`test:integration:prepare`) | `API-04` under host load (~3.6–5.0); `API-04r` quiet host with `--testTimeout=120000` |
| ENV-4 | `fc59a877a3` (product code `abefd291fd`) | Linux aarch64 (container, root) | Node `v22.23.5`, built `autobyteus-server-ts/dist/app.js` | Clean env (`env -i PATH="$PATH" HOME=<resolved temp> TMPDIR`); `pnpm test:e2e` whole folder |
| ENV-5 | `844e43f8fa` (fresh `git clone --no-local`) | Linux aarch64 (container, root, Go `go1.22.2`, no `bsdtar`/Docker) | Node `v22.23.5`, fresh install + Electron Linux ARM64 build | `GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace`, `AUTOBYTEUS_BUILD_FLAVOR=personal`, `prepare-build-trust.mjs build-only` |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, BEH-007 / REQ-001, REQ-002 | `sdk-contracts`, `backend-sdk`, `devkit` unit/pack tests | `pnpm -C autobyteus-application-sdk-contracts test`, `pnpm -C autobyteus-application-backend-sdk test`, `pnpm -C autobyteus-application-devkit test` | ENV-2 | Pass | `evidence/API-01a-contracts-tests.log`, `evidence/API-01b-backend-sdk-tests.log`, `evidence/API-01c-devkit-tests.log` | `# pass 11` / `# fail 0`; `Tests  10 passed (10)`; `# pass 24` / `# fail 0` | Still valid on `844e43f8fa` (only test files changed after `107f98e8b2`) |
| API-02 | All server | Server source + tests typecheck | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 | Pass | `evidence/API-02-server-typecheck.log` | `production errors: 0; test-file errors: 972 in 299 files (baseline 972 in 299 files)`, `[typecheck] PASS` | Proves new E2E test files add 0 typecheck errors |
| API-03 | All web | Web app, Electron main, build scripts, cross-package tests typecheck | `pnpm -C autobyteus-web typecheck` (also re-run inside `API-40` on `844e43f8fa`) | ENV-2 / ENV-5 | Pass | `evidence/API-03-web-typecheck.log`, `evidence/API-40-fresh-start-build.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `[typecheck] PASS` | Identical baseline pass on `107f98e8b2` and fresh clone of `844e43f8fa` |
| API-04 | AC-011, required inputs | Whole server unit + architecture + migration suite | `pnpm -C autobyteus-server-ts test:unit` | ENV-3 | Fail (load + 5 env/pre-existing; isolated in `API-04r`) | `evidence/API-04-server-unit-suite.log` | `Test Files  17 failed \| 1106 passed \| 5 skipped (1128)`, `Tests  26 failed \| 9302 passed \| 15 skipped (9343)` | All 17 failing files rerun in `API-04r` |
| API-04r | AC-011 | Cause isolation of all 17 failing files from `API-04` | `pnpm -C autobyteus-server-ts exec vitest run <17 files> --testTimeout=120000 --no-watch` | ENV-3 | Pass on 12 load-timed-out files; 5 env/pre-existing | `evidence/API-04r-failing-files-long-timeout.log` | `Test Files  5 failed \| 12 passed (17)`, `Tests  9 failed \| 161 passed \| 1 skipped (171)` | 12 files (architecture, migrations, recovery, memory-sync, projection, antigravity) passed; 5 pre-existing env failures: Socratic x2 (`No such built-in module: node:`, same at base `IMP-11`), `agent-package-folder-watcher` (fs.watch timing, same at base `IMP-11`), `unreadable-package-root` & `app-config` read-only (root ignores `chmod`). Recorded as out of scope (`autobyteus-server-ts` `src/` unchanged since `abefd291fd`) |
| API-05 | AC-005…AC-008, AC-011, required inputs | Whole server integration suite | `pnpm -C autobyteus-server-ts test:integration:prepare && pnpm -C autobyteus-server-ts test:integration` | ENV-3 | Pass | `evidence/API-05-server-integration-suite.log` | `Test Files  95 passed \| 21 skipped (116)`, `Tests  545 passed \| 72 skipped (617)` | Covers service + real vault + real SQLite + real worker + Brief Studio/application integration suites; 21 skipped are gated live/external suites |
| API-06 | AC-011, required inputs | Whole server E2E suite (`pnpm test:e2e`) | `env -i PATH=$PATH HOME=<resolved temp> TMPDIR pnpm -C autobyteus-server-ts exec vitest run tests/e2e --no-watch` | ENV-4 | Fail on 5 pre-existing/container files; all 127 other files pass | `evidence/API-06-server-e2e-summary.log`, `evidence/API-06-server-e2e-suite.log` | `Test Files  5 failed \| 127 passed \| 178 skipped (310)`, `Tests  6 failed \| 581 passed \| 851 skipped (1438)` | Both `application-configuration.e2e.test.ts` (12/12) and `standalone-application-configuration.e2e.test.ts` (1/1) passed. The 5 failed files are pre-existing/container-env causes verified in source: `node-vocabulary-stored-names-startup` (`spawnSync sqlite3 ENOENT`), `remove-built-in-project-task-manager-startup` (`chmod 0o555` ignored by root), `remove-retired-built-in-agents-startup` & `remove-skill-improvement-data-startup` (`ENXIO` reading `node-access/local-control.sock`), `node-access-model` (`NetworkAdmission.matches` returns `snapshot.runsInContainer = true`, admitting `CAFE_CLIENT`) |
| API-07 | AC-002, AC-004 | Web component/composable/gate/localization specs + web guards | `NUXT_TEST=true pnpm exec vitest run components/applications composables/__tests__/useApplicationConfiguration.spec.ts utils/application localization`; `pnpm guard:web-boundary && pnpm guard:localization-boundary && pnpm audit:localization-literals` (in `autobyteus-web`) | ENV-1 | Pass | `evidence/API-07a-web-application-specs.log`, `evidence/API-07b-web-guards.log` | `Test Files  33 passed (33)`, `Tests  112 passed (112)`; `[guard:web-boundary] Passed.`, `[guard:localization-boundary] Passed.`, `[audit:localization-literals] Passed with zero unresolved findings.` | Re-verified on `844e43f8fa` after IR-002 composable edit |
| API-20a..e | AC-001, AC-002, AC-003, AC-004, QR-001 | Built Studio GraphQL import, REST `GET/PUT /rest/applications/:id/configuration`, byte-search control | `env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" APP_CONFIG_E2E_EVIDENCE_DIR=/tmp/api-ev-final pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications --no-watch` | ENV-1 | Pass | `evidence/API-20-28-application-configuration-e2e.log` | `✓ API-20a`, `✓ API-20b`, `✓ API-20c`, `✓ API-20e`, `✓ API-20d` | Quarantine diagnostics name the invalid field; `GET/PUT` fields in declared order with defaults and readiness; invalid values 400 with `issues[]`; secret Not set → Set → Set (replaced) → Not set; 0 secret bytes in responses and data root; search control finds plain + JSON-escaped planted secret |
| API-21 | AC-005, QR-002 / REQ-006, REQ-007 | Built Studio + real worker + fake HTTP service + server restart | Same vitest run (`tests/e2e/applications`) | ENV-1 | Pass | `evidence/API-20-28-application-configuration-e2e.log` | `✓ API-21 lets the backend read values, resolve the secret for a fake service, see a later save and a restart, and refuses undeclared and foreign keys` | Fake HTTP service receives `Bearer <SECRET>`; live save visible without reload; restart on same data root preserves resolution; `NOT_DECLARED`, `NOT_SET`, foreign-app refusal |
| API-22 | AC-006, QR-001 / REQ-008 | Query result, notification WS, `/probe` WS route, `console.log/error`, direct stdout/stderr buffer/string writes, worker logs, server output | Same vitest run (`tests/e2e/applications`) | ENV-1 | Pass | `evidence/API-20-28-application-configuration-e2e.log`, `evidence/API-20-28-application-configuration-receipt.log` | `"capturedPieces": 51`, `"piecesHoldingSecret": 0`, `"workerLogFilesHoldingSecret": 0`, `"serverOutputOccurrences": 0`, `leakResult.leaked: "<redacted-secret>"`, `count: 51234` | Value-level redaction in query result, notification, WS frames, stdout/stderr logs; numbers (`51234`) and protocol fields untouched |
| API-22m | AC-006 (negative control) | Mutation check: `WorkerOutputRedactor.remember()` short-circuited in `dist/`, then restored & `diff -q` verified | Temporary edit to `dist/application-engine/worker/application-worker-output-redactor.js`, ran `-t "API-22\|API-20c\|API-20d\|API-21\|API-20a\|API-24"` | ENV-2 | Pass (control caught expected leaks) | `evidence/API-22m-mutation-redaction-disabled.log` | `Tests  2 failed \| 4 passed \| 5 skipped (11)` (`API-22` and `API-24` failed with `AssertionError`) | Proves byte search and payload assertions detect real leaks when redaction is off |
| API-23 | AC-006, RU-1 | Short (`"1"`) and numeric (`"1234"`) secrets through built Studio + worker | Same vitest run (`tests/e2e/applications`) | ENV-1 | Pass | `evidence/API-20-28-application-configuration-e2e.log` | `✓ API-23 keeps the application answering with a one-character and a digits-only secret` | Application keeps answering; `count: 51234` stays numeric `51234` |
| API-24 | AC-006, AC-007, RU-5, RU-6 | Built Studio agent-team run calling `search_with_key` via scripted AGY CLI (`CALL_TOOL:`) + MCP | Same vitest run (`tests/e2e/applications`) | ENV-1 | Pass | `evidence/API-20-28-application-configuration-e2e.log`, `evidence/API-20-28-application-configuration-receipt.log` | `"dataFilesSearched": 118`, `searched with key=<redacted-secret>` in `raw_traces_active.jsonl` and `work_journal_active.md`, 0 secret occurrences across data root, DB folder, package root, server output | Directly verifies model-facing tool result, run memory, and full data-folder byte search |
| API-25 | AC-004, AC-008, RU-3 | Package reload changing declarations + package removal & re-import | Same vitest run (`tests/e2e/applications`) | ENV-1 | Pass | `evidence/API-20-28-application-configuration-e2e.log` | `✓ API-25 blocks entry for a saved choice that stopped being an option, refuses a dropped secret field, and a removal then re-import reads Not set with the values kept` | Reload removing option blocks with `INVALID_VALUE`; dropped secret field returns `NOT_DECLARED`; removal deletes `app-config.*` entry; re-import reads `NOT_SET` with saved values preserved |
| API-26 | AC-003, AC-008, RU-2, RU-4 | Built Studio on test-owned read-only test vault (`AUTOBYTEUS_TEST_VAULT`) | Same vitest run (`tests/e2e/applications`) | ENV-1 | Pass | `evidence/API-20-28-application-configuration-e2e.log`, `evidence/API-20-28-application-configuration-receipt.log` | `"refusedStatus": 409`, `"code": "VAULT_READ_ONLY"`, `Could not remove application configuration secret app-config.<uuid> from the vault (READ_ONLY); it is left unreferenced.` | Save returns 409 value-free; removal completes with value-free warning |
| API-27 | AC-009 / REQ-011 | Built standalone host (`startStandaloneApplicationHost` child process) with package declaring all field kinds | Same vitest run (`tests/e2e/applications`) | ENV-1 | Pass | `evidence/API-20-28-application-configuration-e2e.log` | `✓ tests/e2e/applications/standalone-application-configuration.e2e.test.ts (1 test)` | Backend reads defaults and `NOT_SET`; `resolveOutcome` returns `NOT_SET`/`NOT_DECLARED`; `GET /rest/applications/x/configuration` returns 404; no `__autobyteus_application_configuration_values` table created |
| API-28 | AC-003, AC-008 | Built Studio with locked vault (`chmod 0o644` on root key file) | Same vitest run (`tests/e2e/applications`) | ENV-1 | Pass | `evidence/API-20-28-application-configuration-e2e.log`, `evidence/API-20-28-application-configuration-receipt.log` | `"health": "LOCKED"`, `"secretState": "UNAVAILABLE"`, `"code": "SECRET_UNAVAILABLE"`, `"refusedStatus": 409`, `"code": "VAULT_UNAVAILABLE"`, `from the vault (VAULT_LOCKED); it is left unreferenced.` | Covers locked-vault UI state, readiness issue, 409 save refusal, backend `VAULT_UNAVAILABLE`, and removal leaving unreachable vault entry |
| API-30 | AC-002, AC-003, AC-004 | Browser probe: Chromium + Nuxt dev + built Studio node + fake HTTP service | `pnpm -C autobyteus-web test:e2e:application-configuration -- --output-dir=/tmp/api-probe-final` | ENV-1 | Pass | `evidence/API-30-browser-probe-result.log`, `evidence/API-30-01-first-visit-section.png`, `evidence/API-30-02-invalid-number-section.png`, `evidence/API-30-03-secret-entry-masked-section.png`, `evidence/API-30-04-saved-set-section.png`, `evidence/API-30-05-configure-panel-section.png`, `evidence/API-30-06-removed-section.png` | `"result": "Pass"`, `"responsesSeen": 1868`, `"responsesHoldingSecret": []`, `"domHoldsSecret": 0`, `"storageHoldsSecret": 0`, `"consoleHoldsSecret": 0`, `"dataFilesSearched": 105`, `"dataFilesHoldingSecret": []`, `"logFilesSearched": 75`, `"logFilesHoldingSecret": 0`, `"browserErrors": []` | Exercises first visit gate, range validation (`maxLeads=500`), all field kinds (`operator`, `greeting`, `draftTone`, `platforms`, `maxLeads`, `verbose`, `apiKey`), `type="password"` masking, save + Enter, reload persistence, Configure panel replace + remove, fake service `Bearer <SECRET>` + `Bearer <SECRET_2>`, and byte search across traffic/DOM/storage/files/logs |
| API-40 | Build inputs (`sdk-contracts`, `package.json`) | Fresh `git clone --no-local` of `844e43f8fa`, release build commands in order | `git clone --no-local` → `git checkout 844e43f8fa` → `pnpm install --frozen-lockfile` → `prepare-build-trust.mjs build-only` → `AUTOBYTEUS_BUILD_FLAVOR=personal GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm -C autobyteus-web build:electron:linux:arm64` → Prisma ARM64 engines check → `verify-packaged-server-startup.mjs` | ENV-5 | Pass (build + Prisma + packaged server startup; native Go `1.27.4` / AppImage / signing / other OS `Not Tested` on this host) | `evidence/API-40-fresh-start-build.log` | `[typecheck] PASS`, `production errors: 0; test-file errors: 85 in 35 files`, `packaging       platform=linux arch=arm64 electron=42.11.16 appOutDir=electron-dist/linux-arm64-unpacked`, `Packaged server startup validation passed for /tmp/acv-fresh-clone/autobyteus-web/electron-dist/linux-arm64-unpacked/resources/server` | `afterPack` native Go wrapper step stopped at `Error: Pinned Go 1.27.4 required` (host has `go1.22.2`); `bsdtar`, Docker clean-image AppImage test, signing/notarization, macOS and Windows builds require the GitHub release runners |
| API-41 | AC-010 | Docs sync | Not owned by API/E2E (checked by Delivery Engineer) | — | Not Tested (Not Owned) | — | — | Handled by Delivery Engineer docs sync review |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | No | API-01, API-20a | Proven | — |
| AC-002 | No | API-07, API-20b, API-20c, API-30 (`API-30a`, `API-30b`, `API-30c`, `API-30c-kinds`) | Proven | — |
| AC-003 | Yes | API-20d, API-26, API-28, API-30 (`API-30c`, `API-30e`, `API-30f`) | Proven | — |
| AC-004 | No | API-07, API-20c, API-25, API-30 (`API-30a`, `API-30c`) | Proven | — |
| AC-005 | Yes | API-05, API-21, API-30 (`API-30d`, `API-30e`) | Proven | — |
| AC-006 | Yes | API-05, API-22, API-22m, API-23, API-24, API-30 (`API-30f`) | Proven | Note: a live paid LLM model reading the tool result was not run (`QR-003` forbids real keys in tests, and `API-24` exercises the real host-side MCP tool execution and run-memory trace via `agy-failure-cli.mjs`, where the tool-result frame is host-constructed identically for all runtimes). |
| AC-007 | Yes | API-05, API-20d, API-24, API-28, API-30 (`API-30f`) | Proven | — |
| AC-008 | Yes | API-05, API-25, API-26, API-28 | Proven | — |
| AC-009 | No | API-27 | Proven | — |
| AC-010 | No | — | Not Proven (Not Owned — Delivery Engineer) | AC-010 is docs sync (`API-41`), owned by `delivery_engineer`. |
| AC-011 | No | API-04r, API-05, API-06, API-07 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 95% | API-01, API-05, API-07, API-20a..e, API-21..28, API-30, API-40 | AC-010 docs sync belongs to delivery; live paid-model inference reading the redacted tool result is substituted by scripted AGY CLI `CALL_TOOL:` (`API-24`) | Delivery docs sync review; optional manual run with a user key when Lead Radar (`autobyteus-36`) adopts it |
| Changed-boundary execution directness | 95% | 95% | API-20..28 (built `dist/app.js` + `startStandaloneApplicationHost`), API-30 (Nuxt dev + Chromium + built node), API-40 (fresh clone Electron build + packaged server startup) | `API-40` AppImage/native Go wrapper packaging stops at host Go `1.22.2` vs pinned `1.27.4` | GitHub release runners (`build-linux-arm64`, `build-linux-x64`, `build-macos-*`, `build-windows`) |
| Cross-boundary integration realism and mock gap | 90% | 95% | API-05, API-21..28, API-30 | Model inference emulated via `agy-failure-cli.mjs`; external search API emulated via loopback HTTP service | Live provider run (excluded by `QR-003`) |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | API-20..28 (clean `env -i`, unique dummy secrets, real vault, read-only vault, locked vault), API-30, API-40 | Container runs as `root` (unrelated host `chmod` tests fail for non-product reasons; locked-vault `API-28` verifies vault key-safety directly via `0o644` mode check) | Non-root CI runner |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | API-20a, API-20c, API-21 (restart), API-22m (mutation), API-23 (`"1"`, `"1234"`), API-25 (reload/remove/re-import), API-26 (read-only vault), API-28 (locked vault) | Uncaught crash-handler redaction path covered by unit/real-worker integration (`IMP-07`/`API-05`), not forced in Studio E2E | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | API-07 (web specs + guards), API-30 (Chromium journey across setup page, all field kinds, gate, Configure panel, network/DOM/storage search) | Desktop Electron shell behavior is `N/A` (unchanged); packaged server startup verified in `API-40` | Full interactive Electron window run if shell behavior ever changes |
| Durable regression coverage quality and relevance | 95% | 95% | `application-configuration.e2e.test.ts`, `standalone-application-configuration.e2e.test.ts`, `build-package.mjs`, `application-configuration-probe.mjs` | None | — |

- Overall post-repository confidence: `91%` (before `API-30` browser journey and `API-40` fresh-start build; `User-surface` stood at `75%`, requiring broader validation)
- Overall final confidence: `95%`
- Calculation method: simple average of the 7 applicable final category scores (`7 × 95% / 7 = 95%`)
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` (`AC-003`, `AC-005`, `AC-006`, `AC-007`, `AC-008` all proven)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  - `QR-003` / scripted runtime: `API-24` proves the host-side MCP tool execution and run-memory trace via `agy-failure-cli.mjs` rather than a paid LLM API call (the tool-result frame is built identically on the host for all runtimes).
  - Runner-only packaging steps in `API-40` (`build-native.mjs` pinned Go `1.27.4`, `bsdtar`, AppImage clean-image test, signing, macOS/Windows targets) require CI runners; source/build-input/Prisma/packaged-server-startup steps passed on the fresh clone.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed and passed via `API-30` and `API-40`)
- Execution mode: `Browser` (`API-30` Chromium + Nuxt dev + built Studio node) and `Other` (`API-40` fresh-start clone Electron build + packaged server startup)
- Confidence gap or residual risk it addresses, and the expected gain: Repository specs (`IMP-08`/`API-07`) and `IMP-10` used a stubbed REST double; `autobyteus-application-sdk-contracts/package.json` and `src/*` changed build inputs. `API-30` raised `User-surface` from `75%` to `95%` against a real node and vault, and `API-40` proved a clean-checkout build.
- Browser validation needed, and why or why not: Yes — Studio configuration UI (`ApplicationConfigurationSection`, `ApplicationConfigurationFieldInput`, `useApplicationConfiguration`, gate, Configure panel) needed end-to-end verification in a real browser against a real Studio node (`API-30`).
- If `Not Required`: N/A
- If `Blocked`: N/A

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: Shell-specific Electron code did not change (`N/A` for shell behavior). Web-equivalent UI behavior was proven in Chromium against a built node (`API-30`), and fresh-clone Electron packaging (`linux-arm64-unpacked`) + `verify-packaged-server-startup.mjs` passed in `API-40`.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: `API-30` (web-equivalent setup/Configure/gate), `API-40` (packaged server startup in `linux-arm64-unpacked`).
- Effect on any already-running desktop application: `None` (all processes ran on isolated temp roots, free ports, and test-owned databases).
- Behavior not directly proven and its confidence consequence: None for this ticket's scope (no Electron main/preload/IPC/window code changed).

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected` (new per-application table `__autobyteus_application_configuration_values` created lazily on first write; no migration).
- Representative existing data used: Existing applications in whole `test:unit` / `test:integration` / `test:e2e` suites (`API-04r`, `API-05`, `API-06`) and an application without saved rows (`API-20b`, `API-27`).
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: `API-27` (verifies `platform.sqlite` contains no `__autobyteus_application_configuration_values` on read-only paths), `API-25` (removal then re-import keeps non-secret values while reading secret `NOT_SET`), `API-05`/`API-06`.
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: None.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` | Added | API-20a..e, API-21..26, API-28 | — |
| `autobyteus-server-ts/tests/e2e/applications/standalone-application-configuration.e2e.test.ts` | Added | API-27 | — |
| `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` | Added | API-20..28, API-30 | — |
| `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.d.mts` | Added | API-20..28 | — |
| `autobyteus-web/tests/e2e/application-configuration-probe.mjs` | Added | API-30 | — |
| `autobyteus-web/package.json` (`test:e2e:application-configuration`) | Added | API-30 | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: N/A

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| LLM runtime (`agy`) | Scripted `autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs` (`CALL_TOOL:`) | `QR-003` forbids real provider keys in tests; deterministic tool-call trigger | Real paid model reasoning is not tested; host-side MCP tool execution, redaction, and run-memory persistence are real (`API-24`) |
| External HTTP service | Loopback `http.createServer` in test process | Proves exact outbound `Authorization: Bearer <secret>` header without external network dependency | Network TLS/DNS outside loopback not exercised; `fetch` outbound call from worker is real (`API-21`, `API-30d`, `API-30e`) |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| `API-22m` mutation edit to `autobyteus-server-ts/dist/application-engine/worker/application-worker-output-redactor.js` | Yes | Restored from `/tmp/redactor.js.orig` and verified identical via `diff -q` | Cleaned |
| `/tmp/acv-fresh-clone`, `/tmp/acv-fresh-trust`, `/tmp/api-probe-final`, `/tmp/api-ev-final` | Yes | Removed via `rm -rf` | Cleaned |
| Probe-owned Nuxt dev servers, built Studio/standalone child servers, Chromium instances, temp runtime/DB roots | Yes | Stopped/removed in test `afterAll` / `finally` blocks (`result.json` `cleanup.tempRoot: "removed"`) | Cleaned |
| User's running AutoByteus instance and `~/.autobyteus` / `~/.autobyteus-test/vault` | No | Never touched | Preserved |

## Preliminary Classification (On `Fail`)

N/A — result is `Pass`.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `AC-010` (`API-41`, docs sync owned by `delivery_engineer`); `API-40` runner-only steps (pinned Go `1.27.4` native installer, `bsdtar`/AppImage clean-image runtime, signing, macOS/Windows builds)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner (on `Fail`): N/A
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review for `Large` / `High` route)
- Notes: All product code stayed at `abefd291fd` (reviewed in CRR-002). Commits `134e23127a`, `fc59a877a3`, `844e43f8fa` add the durable tests/probe, and the next commit adds this report, revision record, updated investigation/progress logs, and `evidence/`.
