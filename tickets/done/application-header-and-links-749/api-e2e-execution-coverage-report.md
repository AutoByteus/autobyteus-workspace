# API/E2E Execution Coverage Report — autobyteus-749

The run record and the result: what ran, what it proves, how confident I am, and the outcome. The coverage investigation is the plan; `api-e2e-revision-record.md` is the history across rounds.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md` ("Round 1 Changes To The Plan" and "Round 2 Changes To The Plan" at its end)
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 2. Two `/code_reviewer` passes:
  - CRR-004: CR-003 fixed by `857cece85c` (the Links switch stays focusable while it saves);
  - CRR-006 and ARCH-REV-006: CR-004 fixed by SR-010 / IR-004, `56effce537` (the catalog transition forgets link trust).
- Prior round reviewed: round 1 (`API-REV-001`, Fail, HL-09; its commit `6d53e6e6a0`)
- Base merged since the prior round: `No`. I merged the implementation branch twice: `ad01c6a3dd` gave `5a4fb357b7`, and `35f8b1e96a` gave `48f3c1124e`. These merges bring the two fixes; neither merges the target branch. The cases those fixes touch were rerun. Every other case carries over, with the reason in its Notes (investigation, "Round 2 Changes To The Plan").
- Deviations from the investigation's plan, and why:
  - W-03 failed on `5a4fb357b7`/`52d713ada3` (AFB-003, routed as CR-004) and was rerun on the fix.
  - The first W-05 start was stopped after 3 min, because CR-004's fix changed the server source it exercises.
  - LT-03 was added for SR-010's widened REQ-007.
- Evidence folder: `tickets/in-progress/application-header-and-links-749/evidence/api-e2e/round-2/` (round 1's stays in `round-1/`)

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `cc8e571e53` (product), with my durable test edits and `d9e09e49d8` (devkit) on top (round 1) | macOS 26.5.2, arm64 (Apple silicon) | Node 22.23.1, pnpm 10.28.2; built server `dist`; SDK packages built; Nuxt dev server; headless Chromium 145.0.7632.6 (playwright-core, `chromium-1208`) | `envrun.sh`: `env -i`, scratch `HOME=/private/tmp/api749/home`, `CI=true`; each probe has its own node, data root, ports and link server; launch owner credential; test data only |
| ENV-2 | `cc8e571e53` (round 1) | same Mac | packaged `AutoByteus.app` 1.5.15-beta.13 (Electron 42.11.16) from F-01's fresh clone | packaged harness: its own data root, scratch HOME, embedded node; `shell.openExternal` replaced by a recorder in that app process only; the founder's running `/Applications/AutoByteus.app` and `~/.autobyteus` untouched |
| ENV-3 | `cc8e571e53` (fresh clones, no build output; round 1) | same Mac | `pnpm install --frozen-lockfile`, then the release workflows' steps | F-01: the desktop job's env; F-02: the SDK `verify` job |
| ENV-4 | `5a4fb357b7` (API-10, W-01a), then `48f3c1124e` (the rest of round 2) | same Mac | fresh clone `/private/tmp/api749r2/wt`, frozen install, server `dist` rebuilt after each merge (`setup/build.log`, `setup/build-2.log`); the phone bundle built by `build:mobile-web`; the same Chromium | `envrun.sh` with scratch `HOME=/private/tmp/api749r2/home`; otherwise as ENV-1 |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | REQ-007, REQ-008, AC-007 | server units | Reused: IMP-01, IMP-08b | — | `Pass` | — | — | Superseded in round 2 by W-03 on `48f3c1124e` |
| R-02 | REQ-003…005 | contracts, frontend SDK | Reused: IMP-02, IMP-03 | — | `Pass` | — | — | Carried over: no SDK or contract file changed in round 2 |
| R-03 | REQ-004 | Electron main channel | Reused: IMP-05 | — | `Pass` | — | — | Carried over: no `electron/` file changed in round 2 |
| R-04 | — | typechecks, guards | Reused: IMP-07, IMP-08, IMP-13 | — | `Pass` | — | — | G-02 reran the server typecheck on `48f3c1124e` |
| R-05 | REQ-004, REQ-006 | box keys, visit, native activation | Reused: IMP-10, IMP-12, IMP-14 | — | `Pass` | — | — | Carried over: the box code is unchanged |
| G-01 | — | contract dist | `pnpm check:contract-dist` | ENV-1 | `Pass` | `round-1/G-01/check-contract-dist.log` | 3 tracked contract packages checked | Carried over: no contract file changed |
| G-02 | — | typechecks with my test edits | round 1: server and web typecheck; round 2: `pnpm -C autobyteus-server-ts typecheck` for LT-03 | ENV-1, ENV-4 | `Pass` | `round-1/G-02/*`, `round-2/G-02/server-typecheck.log` | `production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)`, `PASS` | Web typecheck carried over: no web edit of mine in round 2 |
| F-01 | build inputs (desktop) | fresh-start desktop release build | `round-1/F-01/run.sh` | ENV-3 | `Pass` | `round-1/F-01/F-01.log` | guards and typecheck PASS; Prisma and terminal runtime checks | Carried over: round 2 changes no build input (`package.json`, lockfile, configs, workflows untouched) |
| F-02 | build inputs (SDK), REQ-005 | SDK `verify` job, fresh clone | `round-1/F-02/*` | ENV-3 | `Pass` (devkit step with `d9e09e49d8`) | `round-1/F-02/*`, `round-1/FU-749-05/devkit-test.log` | `# pass 102 # fail 0` devkit; dry run PASS | Carried over: no SDK file changed |
| FU-749-05 | (baseline fix; TESTING.md rule 9) | devkit installation lookup | commit `d9e09e49d8`; `pnpm -C autobyteus-application-devkit test` | ENV-1 | `Pass` | `round-1/FU-749-05/devkit-test.log` | `# tests 102`, `# pass 102`, `# fail 0`, with `/Applications/AutoByteus.app` installed | Default lookup order unchanged and pinned |
| API-10 | AC-001, AC-002, AC-003 (browser), AC-006, REQ-001…007 | browser journey | `pnpm -C autobyteus-web test:e2e:application-header-and-links -- --output-dir=<new>` (HL-01…15) | ENV-4 (`5a4fb357b7`) | `Pass` | `round-2/API-10/run/result.json`, `HL-*.png`, `round-2/API-10/run.log` | HL-09 `"focusAfterToggle": {"testId": "application-links-ask-switch", "inPanel": true}`, the panel closed by Esc; every case HL-01…15 passed | Round 1 failed at HL-09. CR-004's later server change reaches this probe only at import, where nothing is gone, so it was not rerun on `48f3c1124e` (W-05 and API-30 cover the transition) |
| API-11 | AC-005, REQ-005 | browser, released SDK | same probe, HL-13 | ENV-4 | `Pass` | `round-2/API-10/run/result.json` | `"bundleHasOpenLink": false`, `"releasedClick": {"requests": 0, "tabs": 0, "box": false, ...}` | Ran in API-10's whole run |
| API-12 | AC-004, REQ-004, RS-02, RS-03 | browser, refusals | same probe, HL-14, HL-15 | ENV-4 | `Pass` | `round-2/API-10/run/result.json` | HL-14 each refusal `requests: 1, tabs: 0, box: false`; HL-15 `frameShowsSecondPage: true` | Ran in API-10's whole run |
| W-01a | REQ-006, AC-006 | the Links switch component | `pnpm exec vitest run` on the two specs that render `ApplicationLinksSection` | ENV-4 (`5a4fb357b7`) | `Pass` | `round-2/W-01a/specs.log` | `Test Files 2 passed`, `Tests 16 passed` | The one web component CR-003 changed |
| API-20 | AC-001, AC-002 | browser (732 journeys, updated) | `test:e2e:application-full-mode -- --output-dir=<new>` | ENV-1 | `Pass` | `round-1/API-20/run/result.json` | FM-01…FM-11 | Carried over: it does not touch the Links switch, and no other web code changed |
| API-21 | REQ-002 | browser (updated) | `test:e2e:application-configuration -- --output-dir=<new>` | ENV-1 | `Pass` | `round-1/API-21/run/result.json` | API-30a…f | Carried over (as API-20) |
| API-22 | REQ-002; 55 AC-031 | browser (updated) | `test:e2e:application-setup-without-default-runtime -- --output-dir=<new>` | ENV-1 | `Pass` | `round-1/API-22/run/result.json` | `"failures": []` | Carried over (as API-20) |
| API-23 | AC-002, REQ-001 | browser, 18 viewports + application route | `round-1/API-23/run-workspace-responsive.mjs` | ENV-1 | `Pass` | `round-1/API-23/run/probe/*` | `"result": "Pass"`, 21 states | Carried over (as API-20) |
| API-24 | preserved isolation | browser | `test:e2e:application-page-isolation -- --output-dir=<new>` | ENV-1 | `Pass` | `round-1/API-24/run/result.json` | cases a…f | Carried over (as API-20) |
| API-30 | AC-007, REQ-008, REQ-007 (with SR-010) | built server, a real paired phone | `APPLICATION_OWNER_ACTIONS_EVIDENCE_DIR=<dir> pnpm exec vitest run tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts` (in `autobyteus-server-ts`) | ENV-4 (`48f3c1124e`) | `Pass` | `round-2/API-30/run.log` (OA-01, LT-01, LT-02 before LT-03 existed), `round-2/API-30-r2/run.log`, `round-2/API-30-r2/receipt/owner-actions-and-link-trust-receipt.json`, `round-2/API-30-r2/mutation-check/run.log` | `Tests  4 passed (4)`; receipt `"LT-03"`: `rows` hold `…6c696e6b732d6b657074` ("links-kept") and not links-dropped, `dropped.status: 404`, `kept: {"askBeforeOpening": false}` | LT-01 now goes through the catalog transition. Mutation check: with `linkTrust.forgetApplications` disabled in the built transition service, LT-01 and LT-03 fail (`to not include` the dropped id); LT-02 fails too, from LT-01's leftover row. `dist` was then restored from its backup |
| API-40 | AC-001 (desktop header), AC-003, AC-004, AC-006 (desktop), REQ-004 | packaged desktop app | `test:e2e:application-links-desktop -- --output-dir=<new> --app-web-root=<F-01 web>` | ENV-2 | `Pass` | `round-1/API-40/run/result.json`, `DL-0*.png` | `opened` = 4 exact URLs; 4 "opened" lines, 2 "refused"; `browserErrors: []` | Carried over: no `electron/` or preload file changed. DL-0x do not use the Links switch. The server's trust read and write is unchanged (only comments in `application-link-trust-service.ts`) |
| API-41 | AC-001 (desktop Full screen, Esc, 3 s note) | packaged desktop app | not run | — | `Not Tested` | — | — | DEC-005: Accepted Unverified Risk; FU-749-04, the founder's check in the beta |
| W-01 | REQ-001…007 | whole web suite | `pnpm test:nuxt --run --maxWorkers=2` (in `autobyteus-web`) | ENV-1 | `Pass` | `round-1/W-01/test-nuxt.log` | `Test Files 860 passed \| 1 skipped (861)` | Carried over: round 2 changes one web component, covered by W-01a |
| W-02 | REQ-004 | whole Electron suite | `pnpm test:electron --run` | ENV-1 | `Pass` (on rerun of the one failed file) | `round-1/W-02/*` | the file alone: `11 tests` passed | Carried over: no `electron/` file changed. FU-749-06 |
| W-03 | REQ-007, REQ-008 | whole server unit | `pnpm -C autobyteus-server-ts test:unit` | ENV-4 (`48f3c1124e`) | `Pass` | `round-2/W-03/test-unit.log`; the failure on `52d713ada3`: `round-2/W-03/test-unit-on-52d713ada3.log`, `afb-003-failure-excerpt.log` | `Test Files  1191 passed \| 5 skipped`, `Tests  10052 passed \| 9 skipped` | On `52d713ada3`: 1 failed, AFB-003 `OUTWARD_OWNER_IMPORT` (the command service imported the trust service). Routed as Design Impact; fixed by SR-010 (CR-004) |
| W-04 | REQ-007 | whole server integration | `test:integration:prepare`, `test:integration` (in `autobyteus-server-ts`) | ENV-4 (`48f3c1124e`) | `Pass` | `round-2/W-04/test-integration.log`; on `5a4fb357b7`: `round-2/W-04-on-5a4fb357b7/*` | `Test Files  99 passed \| 21 skipped`, `Tests  570 passed \| 72 skipped` | On `5a4fb357b7` the file-system watcher test was INCONCLUSIVE once (the OS dropped events under load, FU-500-06) and passed alone (14/14). It passed in the whole run on `48f3c1124e` |
| W-05 | REQ-007, REQ-008 | whole server E2E | `pnpm test:e2e` under `envrun.sh` (`env -i`) | ENV-4 (`48f3c1124e`) | `Pass` | `round-2/W-05/test-e2e.log`; the stopped start: `round-2/W-05/stopped-on-5a4fb357b7.log` | `Test Files  147 passed \| 191 skipped (338)`, `Tests  674 passed \| 907 skipped (1581)`, `Duration  1534.74s` | The skipped files are the live-gated suites (`runIf`/`describe.skip` on their `RUN_*` gate, TESTING.md line 47). Every application E2E file ran, apart from the gated `native-application-tool-search`. This is the suite's one run for this ticket, not a rerun after CR-004 |
| W-06 | REQ-001…007 (the phone bundle carries 749's renderer code) | phone probe | `pnpm -C autobyteus-web build:mobile-web`; `pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=<new> --browser-executable=<Chromium>` | ENV-4 (`48f3c1124e`) | `Pass` (bundle builds and loads with 749's code); remaining cases stopped by the founder's decision as not needed; 9 failures from the test environment, outside 749 | `round-2/W-06/build-mobile-web.log`, `probe.log`, `probe-excerpt.log`, `run/`; `rerun-failed.log`, `rerun-failed/`; `ws-header-check.mjs`, `ws-header-check.log` | build: `Mobile web assets written to …/dist-mobile/public`; 68 `Pass` lines in `probe-excerpt.log`; `ws-header-check.log` `"ws-upgrade" … "auth": null` | Stopped at MSP-24 (77 cases had run) on the founder's decision. The phone shell does not reach 749's code: `pages/mobile.vue` has `layout: false`, so no `LeftSidebarStrip`, and `MobileRemoteAccessShell.vue:47` says application surfaces are not part of the phone. The only shared piece is the localization messages, and the loaded bundle proves them. 9 cases failed, the same 9 again alone: MSP-02, 20, 102, 103, 121, 684-1, 685-1, 685-2 and 688-2. All are desktop-window cases waiting for live updates. Cause: Chrome for Testing 145 does not send the fixture's `authorization` header on WebSocket upgrades, so alpha refuses them (`NODE_CREDENTIAL_REQUIRED /ws/…` in `rerun-failed/server-alpha.log`). Proven directly by `ws-header-check`. 749 changes no WebSocket, credential or fixture code, and its strip tile only appears while an application is on screen. FU-749-07; TESTING.md's rule FU-749-08 |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-10 (HL-01, HL-03), API-20 (FM-02, FM-05, FM-07), API-40 (DL-01), W-01, R-05 | `Proven` (browser; desktop header and menu); desktop Full screen part `Accepted Unverified Risk (DEC-005)` | Real HTML full screen in the packaged window would take over the founder's display (A-01, A-12). Evidence: component tests (store, Esc note), bare-Electron premises A-01…A-03, the browser's document full screen. FU-749-04 |
| AC-002 | Yes | API-10 (HL-10, HL-11), API-20 (FM-10), API-23, W-01 | `Proven` | |
| AC-003 | Yes | API-10 (HL-04), API-40 (DL-02) | `Proven` | |
| AC-004 | Yes | API-10 (HL-05, HL-06, HL-07), API-12 (HL-14), API-40 (DL-03 twice, DL-04, DL-05), R-05, W-01 | `Proven` | |
| AC-005 | Yes | API-11 (HL-13), F-02 | `Proven` | |
| AC-006 | Yes | API-10 (HL-04, HL-05, HL-08, HL-09), W-01a, API-40 (DL-02, DL-03) | `Proven` | HL-09 on the fix: the switch keeps focus through its save, Esc closes Configure, and the box asks again |
| AC-007 | Yes | API-30 (OA-01), W-03, W-05 | `Proven` | |

REQ-007's widened scope (SR-010: an update or reload that drops an application forgets its trust) is proven by API-30 LT-03 (reload) and LT-01 (removal), with W-03's transition-service units. Update shares LT-03's committed-transition path (`forgetGoneApplications`, every kind).

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 92% | 96% | API-10…12, API-20…24, API-30 (LT-03), API-40, W-01…W-05 | Desktop Full screen by DEC-005 | The founder's beta check (FU-749-04) |
| Changed-boundary execution directness | 92% | 96% | API-10 (real page → host → `window.open`), API-30 (real phone credential, built node, real reload), API-40 (preload → main → OS opener seam) | In-frame desktop clicks are routed by CDP, not by OS input | — |
| Cross-boundary integration realism and mock gap | 90% | 95% | API-30, API-40, API-11 (released SDK bundle), W-05 | The OS opener is a recorder (the AC's seam) | — |
| Environment, configuration, identity, and fixture fidelity | 93% | 96% | ENV-1…4; F-01, F-02 fresh clones; W-03…W-05 whole suites under `env -i` | — | — |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 96% | HL-05…07, HL-14, DL-04, DL-05, LT-01…03 (restart, removal, reload), the LT-03 mutation check | Update dropping an app is proven through the shared path, not its own journey | — |
| User-surface, browser, and desktop-shell confidence | 90% | 94% | API-10 (HL-09 fixed), API-20…24, API-40, W-06 | Desktop Full screen (DEC-005) | FU-749-04 |
| Durable regression coverage quality and relevance | 92% | 95% | 3 durable probes/tests added (LT-03 added in round 2, shown to catch the defect), 4 updated, the devkit fix | — | Proportional test-code review |

- Overall post-repository confidence: 92%
- Overall final confidence: 95%
- Calculation method: the unweighted mean of the final category scores (95.4%), rounded down; no category below 90%, so no cap.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: AC-001's desktop Full screen (DEC-005, FU-749-04).

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Browser` and `Project Desktop Validation`
- Confidence gap or residual risk it addresses, and the expected gain: the real activation, focus, full screen, iframe and OS-opener boundaries that happy-dom and unit tests bypass. Round 1 found HL-09 here, and round 2 proves its fix here.
- Browser validation needed, and why: yes. Link activation, the sandbox, the box's guard and focus behave only in a real browser.
- If `Not Required`: N/A
- If `Blocked`: N/A (API-41 is excluded by DEC-005, not blocked)

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: the packaged harness on the F-01 build (API-40, round 1), with the OS opener recorded in the app process. Clicks inside the app page go through Chromium's input routing (CDP), because `sendInputEvent` cannot reach the out-of-process app frame (`round-1/API-40/diag.log`). Round 2 carries it over: no shell, preload or Electron file changed.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent: API-10…12, API-20…24. Shell-specific: API-40 (DL-02 the main channel and the OS opener; DL-03 one open per click with the consumed activation; DL-05 main's scheme re-check; log lines).
- Effect on any already-running desktop application: `None`. The founder's `/Applications/AutoByteus.app` kept running throughout both rounds.
- Behavior not directly proven and its confidence consequence: desktop Full screen, Esc and the 3 s note (DEC-005).

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected` (new table T, `CREATE TABLE IF NOT EXISTS`; a missing row means ask)
- Representative existing data used: a global database without T (LT-02: `DROP TABLE` with the node stopped, then restart)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: API-30 LT-02 (ask after the restart, then trust stores again)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none material

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No` (AC-005 keeps older-SDK apps working as they already do; no compatibility code)
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No` (HL-13 proves the preserved behavior AC-005 requires)
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed in this ticket: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/application-header-and-links-probe.mjs`, script `test:e2e:application-header-and-links` | Added (round 1; HL-09 asserts focus in the panel) | API-10, API-11, API-12 | — |
| `autobyteus-web/tests/e2e/application-links-desktop-probe.mjs`, script `test:e2e:application-links-desktop` | Added (round 1) | API-40 | — |
| `autobyteus-server-ts/tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts` | Added (round 1); LT-03 added in round 2 | API-30 | — |
| `autobyteus-web/tests/e2e/application-full-mode-probe.mjs` | Updated (round 1) | API-20 | FM-05's "Back to AutoByteus" and FM-10's one-line bar were removed together with the control and the bar (REQ-001; design Removal Plan). They are replaced by the document full screen with focus back on ⋯, and by the strip tile and the drawer row ⋯ |
| `autobyteus-web/tests/e2e/application-configuration-probe.mjs` | Updated (round 1) | API-21 | — |
| `autobyteus-web/tests/e2e/application-setup-without-default-runtime-probe.mjs` | Updated (round 1: Configure through ⋯; AC-031 geometry) | API-22 | — |
| `autobyteus-web/tests/e2e/workspace-responsive-probe.mjs` | Updated (round 1, application section) | API-23 | — |
| `autobyteus-web/package.json` | Updated (the two probe scripts; `test:*` only, not a build input) | API-10, API-40 | — |
| `autobyteus-application-devkit/tests/autobyteus-installation.test.mjs`, `tests/autobyteus-cli-engine.test.mjs`, `tests/helpers/cli-without-standard-locations.mjs` | Updated / Added (commit `d9e09e49d8`, with its `src` change) | FU-749-05, F-02 | — |

- Added or updated paths attached for proportional test-code review: `Yes` (the table above; round 2's only test change is LT-03)
- Diff or repository evidence supplied for removed paths: the FM-05 and FM-10 assertions, in the diff of `application-full-mode-probe.mjs`.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The OS default browser (desktop) | `shell.openExternal` replaced by a recorder in the test-owned app process | AC-003: a test seam, never the founder's browser | Electron's own hand-off to the OS is not exercised (one line in main) |
| An agent runtime | scripted AGY CLI fixture (`agy-failure-cli.mjs`) | No provider is needed; the apps' agents only need to start | None for this ticket |
| A global db from before T | `DROP TABLE` on a stopped node (LT-02) | A base-built server would double the build under the load | The table's creation path is the same `CREATE TABLE IF NOT EXISTS` |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probe stacks (node, Nuxt dev, Chromium, link server, temp roots) | Yes | each probe's cleanup | every `result.json` `cleanup`: terminated, closed, removed |
| Packaged app instances (API-40 tries, diagnostics; round 1) | Yes | harness process-group cleanup | `processTreeCompletion: complete`, ports available |
| Temporary probe copies (round 1) | Yes | deleted after each run | not in the repository |
| The LT-03 mutation check's edit to the built `application-catalog-transition-service.js` | Yes | restored from its byte copy right after the run | `grep -c mutation-check` = 0; build output only, never committed |
| `/private/tmp/api749` (round 1) and `/private/tmp/api749r2` (round 2: clone, scratch HOME, wrappers) | Yes | removed after the commit and fetch | see the handoff |

## Preliminary Classification (On `Fail`)

N/A (round 2 passes). Round 1's HL-09 `Local Fix` was fixed by `857cece85c`. Round 2's W-03 AFB-003 Design Impact was fixed by SR-010 (`56effce537`).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-001's desktop Full screen part, accepted as unverified risk under DEC-005 (FU-749-04).
- Evidence decisions requested: DEC-005 (API-41, decided in round 1)
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes:
  - Follow-ups:
    - FU-749-04: the founder's desktop Full screen check in the beta;
    - FU-749-05: fixed in this ticket as `d9e09e49d8`;
    - FU-749-06: not urgent; a load-sensitive Electron test outside 749.
    - FU-749-07: not urgent; the phone probe's desktop WebSockets lose the credential in Chrome for Testing.
    - FU-749-08: not urgent; narrow TESTING.md's phone-probe rule to code the phone shell reaches.
    - The watcher's INCONCLUSIVE in W-04 is the known FU-500-06.
