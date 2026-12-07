# API/E2E Execution Coverage Report — autobyteus-749

The run record and the result: what ran, what it proves, how confident I am, and the outcome. The coverage investigation is the plan; `api-e2e-revision-record.md` is the history across rounds.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md` (round 1; "Round 1 Changes To The Plan" at its end)
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1; `/code_reviewer` CRR-002 Pass ("ready for API/E2E, Medium / High")
- Prior round reviewed: none (first round)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - W-03, W-04, W-05 (whole server unit, integration, E2E) and W-06 (phone probe) move to round 2. HL-09 failed, and its fix is expected in web code (`ApplicationLinksSection.vue`). The server suites run against the fixed commit. A web-only fix does not touch what they exercise, so the fix does not wait about 2.5 h on them.
  - API-23 needed a running app. A temporary harness starts one (`API-23/run-workspace-responsive.mjs`).
  - API-40 input: clicks inside the app page go through Chromium's input routing, not `sendInputEvent` (investigation, Desktop plan, "Input").
  - FU-749-05 was moved into this ticket by the PM. I fixed it as baseline-fix commit `d9e09e49d8`.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749/tickets/in-progress/application-header-and-links-749/evidence/api-e2e/round-1/` (on branch `codex/autobyteus-749-api-e2e-r1`; the handoff message gives the commit)

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (on Pass; this round is a Fail and goes to failure-origin review)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `cc8e571e53` (product), with my durable test edits and `d9e09e49d8` (devkit) on top | macOS 26.5.2, arm64 (Apple silicon) | Node 22.23.1, pnpm 10.28.2; built server `dist`; SDK packages built; Nuxt dev server; headless Chromium 145.0.7632.6 (playwright-core, `chromium-1208`) | `envrun.sh`: `env -i`, scratch `HOME=/private/tmp/api749/home`, `CI=true`; each probe has its own node, data root, ports and link server; launch owner credential; test data only |
| ENV-2 | `cc8e571e53` | same Mac | packaged `AutoByteus.app` 1.5.15-beta.13 (Electron 42.11.16) from F-01's fresh clone (`/private/tmp/api749/fresh-desktop`) | packaged harness: its own data root, scratch HOME, embedded node; `shell.openExternal` replaced by a recorder in that app process only; the founder's running `/Applications/AutoByteus.app` and `~/.autobyteus` untouched |
| ENV-3 | `cc8e571e53` (fresh clones, no build output) | same Mac | `pnpm install --frozen-lockfile`, then the release workflows' steps | F-01: the desktop job's env; F-02: the SDK `verify` job; corepack from node's bin (setup-node provides it on the runner) |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | REQ-007, REQ-008, AC-007 | server units | Reused: IMP-01, IMP-08b | — | `Pass` | — | — | No server file changed after `0fab85e3af` |
| R-02 | REQ-003…005 | contracts, frontend SDK | Reused: IMP-02, IMP-03 | — | `Pass` | — | — | No SDK or contract file changed after `1619dc6c7c`; F-02 reran them from a fresh clone |
| R-03 | REQ-004 | Electron main channel | Reused: IMP-05 | — | `Pass` | — | — | No `electron/` file changed after `1619dc6c7c`; W-02 reran the layer |
| R-04 | — | typechecks, guards | Reused: IMP-07, IMP-08, IMP-13 | — | `Pass` | — | — | Code unchanged since; G-02 covers my test edits |
| R-05 | REQ-004, REQ-006 | box keys, visit, native activation | Reused: IMP-10, IMP-12, IMP-14 | — | `Pass` | — | — | Ran on `e6c941f45a` |
| G-01 | — | contract dist | `pnpm check:contract-dist` | ENV-1 | `Pass` | `G-01/check-contract-dist.log` | 3 tracked contract packages checked | The application SDK contracts have no tracked `dist` |
| G-02 | — | typechecks with my test edits | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | ENV-1 | `Pass` | `G-02/server-typecheck.log`, `G-02/web-typecheck.log` | server: 0 production errors, 924 test errors = baseline, none in the new E2E file; web: 85 = baseline | The new server E2E file predates the run (10:10 vs 10:16) |
| F-01 | build inputs (desktop) | fresh-start desktop release build | `F-01/run.sh`: fresh clone, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64` with the job's env, "Verify bundled Prisma", "Verify packaged terminal runtime" | ENV-3 | `Pass` | `F-01/F-01.log` | guards and typecheck PASS; Prisma engine and client checks; terminal runtime spawn probe | Its app is ENV-2 |
| F-02 | build inputs (SDK), REQ-005 | SDK `verify` job, fresh clone | `F-02/run.sh`, `run-rest.sh`, `run-rest2.sh` and the runner-npm dry run: the job's steps in order | ENV-3 | `Pass` (devkit step with `d9e09e49d8`) | `F-02/F-02.log`, `F-02/F-02-rest.log`, `F-02/F-02-rest2.log`, `F-02/F-02-dryrun.log`, `FU-749-05/devkit-test.log` | workflow unittests OK (11 + 11); contracts `# pass 12`; frontend SDK `# pass 19`; backend SDK pass; release test `# pass 13`; `Application SDK versions are consistent.`; `the packed packages at 0.1.1 install, create a starter, pack and validate` (pnpm 10.28.2, 11.29.0, 12.26.0); `dry-run PASS` (npm 10.9.8, four tarballs) | Devkit step on `cc8e571e53`: `# pass 97 # fail 2` (FU-749-05, pre-existing). With the fix: `# pass 102 # fail 0`. My first dry run used the publish job's npm 11, which refuses an already-published version; the verify job uses the runner's npm |
| FU-749-05 | (baseline fix; TESTING.md rule 9) | devkit installation lookup | commit `d9e09e49d8`; `pnpm -C autobyteus-application-devkit test` after building the three SDK packages | ENV-1 | `Pass` | `FU-749-05/devkit-test.log` | `# tests 102`, `# pass 102`, `# fail 0`, with `/Applications/AutoByteus.app` installed | Default lookup order unchanged and pinned ("standard install locations per operating system") |
| API-10 | AC-001, AC-002, AC-003 (browser), AC-006, REQ-001…007 | browser journey | `pnpm -C autobyteus-web test:e2e:application-header-and-links -- --output-dir=<new>` (HL-01…12) | ENV-1 | `Fail` (HL-09) | `API-10/run/result.json`, `API-10/run/HL-0*.png`; `API-10/continue/result.json` and screenshots; `API-10/focus-check/` | HL-09: `"focusAfterToggle": {"testId": "BODY", "inPanel": false}`; isolation check: `"focusWhileDisabled":"BODY","focusAfterSave":"BODY","escapesReachingPanel":0` | Run 1 stopped at HL-09: Esc did not close the Configure panel after the Links switch saved. Cause: the switch is `disabled` while it saves, and Chromium moves focus from a disabled focused button to BODY (shown in isolation in Chromium 145). HL-09 now asserts this directly. `API-10/continue` is a temporary copy that records HL-09 and closes the panel with ×: every other case passes there (HL-01…08, 10…15) |
| API-11 | AC-005, REQ-005 | browser, released SDK | same probe, HL-13 (`application-sdk-v0.1.1`, esbuild from `git archive`) | ENV-1 | `Pass` | `API-10/continue/result.json` | `"bundleHasOpenLink": false`, `"releasedClick": {"requests": 0, "tabs": 0, "box": false, ...}`, `"sandboxBlockedReleasedLink": 1` | It loads ("Released SDK app") and its link stays blocked by the sandbox, as before 749 |
| API-12 | AC-004, REQ-004, RS-02, RS-03 | browser, refusals | same probe, HL-14, HL-15 | ENV-1 | `Pass` | `API-10/continue/result.json` | HL-14: `c-js`, `c-file`, `c-data`, `c-window`, `c-node` each `requests: 1, tabs: 0, box: false`; `control.box: true`; HL-15: `"requests": 0, ... "frameShowsSecondPage": true` | The node's address read from the window's bound node |
| API-20 | AC-001, AC-002 | browser (732 journeys, updated) | `test:e2e:application-full-mode -- --output-dir=<new>` | ENV-1 | `Pass` | `API-20/run/result.json`, screenshots | FM-01…FM-11; FM-02 `"rowMenuButtons": 1`, `"workingInMenu": "1 working"`; FM-05 `"focus": "IFRAME"`, `"focusAfterFullScreen": "application-controls-menu-button-row"`; FM-10 `"stripMenuHead": "CP Configuration Probe"` | |
| API-21 | REQ-002 | browser (updated) | `test:e2e:application-configuration -- --output-dir=<new>` | ENV-1 | `Pass` | `API-21/run/result.json` | API-30a…f | Configure reached through the row ⋯ |
| API-22 | REQ-002; 55 AC-031 | browser (updated) | `test:e2e:application-setup-without-default-runtime -- --output-dir=<new>` | ENV-1 | `Pass` | `API-22/run/result.json`, screenshots; try 1 `API-22/run-try1/` | `"failures": []`; every `ac031.*.problems` `[]`, en and zh-CN | Try 1 failed AC-031 at scroll 0 only. That was a probe defect: rows at exactly the sticky limit (part top + border + padding + the row's margin: 813 and 542 observed). Fixed by measuring the limit from the DOM |
| API-23 | AC-002, REQ-001 | browser, 18 viewports + application route | `node run-workspace-responsive.mjs <wt> <out> <chromium>` (owned node with the configuration probe app, owned Nuxt dev, the probe with `--fail-on-console-error`) | ENV-1 | `Pass` | `API-23/run/probe/workspace-responsive-probe-results.json`, `-summary.json`, screenshots, `API-23/run/harness.json` | `"result": "Pass"`, 21 states, 0 failures; `/applications/:id` at 700×700 `"failures": []` | The harness's first try failed on its own GraphQL selection (fixed) |
| API-24 | preserved isolation | browser | `test:e2e:application-page-isolation -- --output-dir=<new>` | ENV-1 | `Pass` | `API-24/run/result.json` | cases a…f and the descriptor | |
| API-30 | AC-007, REQ-008, REQ-007 | built server, a real paired phone | `APPLICATION_OWNER_ACTIONS_EVIDENCE_DIR=<dir> pnpm exec vitest run tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts` (in `autobyteus-server-ts`) | ENV-1 | `Pass` | `API-30/run.log`, `API-30/receipt/owner-actions-and-link-trust-receipt.json` | `Tests  3 passed (3)` (OA-01, LT-01, LT-02) | LT-02 emulates "a global db from before T" with `DROP TABLE` (the plan's fallback) |
| API-40 | AC-001 (desktop header), AC-003, AC-004, AC-006 (desktop), REQ-004 | packaged desktop app | `test:e2e:application-links-desktop -- --output-dir=<new> --app-web-root=/private/tmp/api749/fresh-desktop/autobyteus-web` | ENV-2 | `Pass` | `API-40/run/result.json`, `DL-0*.png`; try 1 `API-40/run-try1*`, diagnostics `API-40/diag*`, try 2 `API-40/run-try2*` | `opened` = 4 exact URLs; 4 `Applications: opened a link for <id>` lines, 2 `refused ... only http and https links open`; `browserErrors: []`; `linkServerLog: []` | Try 1: `sendInputEvent` cannot reach the app's out-of-process frame (diagnostics: point = IFRAME, 0 clicks in the frame). In-frame clicks now go through Chromium's routing; the box buttons stay native. Try 2: the log check expected the full id; main logs it cut to 120 characters by design |
| API-41 | AC-001 (desktop Full screen, Esc, 3 s note) | packaged desktop app | not run | — | `Not Tested` | — | — | DEC-005: Accepted Unverified Risk; FU-749-04, the founder's check in the beta |
| W-01 | REQ-001…007 | whole web suite | `pnpm test:nuxt --run --maxWorkers=2` (in `autobyteus-web`) | ENV-1 | `Pass` | `W-01/test-nuxt.log` | `Test Files 860 passed \| 1 skipped (861)`, `Tests 6769 passed \| 3 skipped (6772)` | |
| W-02 | REQ-004 | whole Electron suite | `pnpm test:electron --run` | ENV-1 | `Pass` (on rerun of the one failed file) | `W-02/test-electron.log`, `W-02/rerun-port-owner-inspector.log` | whole: `1 failed \| 68 passed`; the file alone: `11 tests` passed | The failure is the PortOwnerInspectorFaults deadline test, `ENOENT … child-pid`, at load about 60. 749 does not touch that code. FU-749-06 (not urgent) |
| W-03 | REQ-007, REQ-008 | whole server unit | `pnpm -C autobyteus-server-ts test:unit` | — | `Next Round` | — | — | Waits for the HL-09 fix commit |
| W-04 | REQ-007 | whole server integration | `test:integration:prepare`, `test:integration` | — | `Next Round` | — | — | Same |
| W-05 | REQ-007, REQ-008 | whole server E2E | `pnpm test:e2e` under `env -i` | — | `Next Round` | — | — | Same |
| W-06 | — | phone probe | decide from `build:mobile-web`'s bundle, then `test:e2e:mobile-shell` | — | `Next Round` | — | — | Same |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-10 (HL-01, HL-03), API-20 (FM-02, FM-05, FM-07), API-40 (DL-01), W-01, R-05 | `Proven` (browser; desktop header and menu); desktop Full screen part `Accepted Unverified Risk (DEC-005)` | Real HTML full screen in the packaged window would take over the founder's display (A-01, A-12). Evidence: component tests (store, Esc note), bare-Electron premises A-01…A-03, the browser's document full screen. FU-749-04 |
| AC-002 | Yes | API-10 (HL-10, HL-11), API-20 (FM-10), API-23, W-01 | `Proven` | |
| AC-003 | Yes | API-10 (HL-04), API-40 (DL-02) | `Proven` | |
| AC-004 | Yes | API-10 (HL-05, HL-06, HL-07), API-12 (HL-14), API-40 (DL-03 twice, DL-04, DL-05), R-05, W-01 | `Proven` | |
| AC-005 | Yes | API-11 (HL-13), F-02 | `Proven` | |
| AC-006 | Yes | API-10 (HL-04, HL-05, HL-08, HL-09), API-40 (DL-02, DL-03) | `Not Proven` | HL-09 fails within AC-006's last step ("turn it back on in Configure"): after the switch saves, the focus is lost and Esc no longer closes the panel. The box returning after taking trust back was observed (`asksAgain.box: true`) |
| AC-007 | Yes | API-30 (OA-01), R-01 | `Proven` | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 85% | API-10…12, API-20…24, API-30, API-40, W-01, W-02 | AC-006 not proven (HL-09); desktop Full screen by DEC-005 | The HL-09 fix and its rerun |
| Changed-boundary execution directness | 85% | 95% | API-10 (real page → host → `window.open`), API-30 (real phone credential, built node), API-40 (preload → main → OS opener seam) | In-frame desktop clicks are routed by CDP, not by OS input | — |
| Cross-boundary integration realism and mock gap | 85% | 93% | API-30, API-40, API-11 (released SDK bundle) | The OS opener is a recorder (the AC's seam) | — |
| Environment, configuration, identity, and fixture fidelity | 85% | 92% | ENV-1…3; F-01, F-02 fresh clones | Server whole suites not yet run on this commit | W-03…W-05 in round 2 |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 92% | HL-05…07, HL-14, DL-04, DL-05, LT-01/02 (restart, removal) | — | — |
| User-surface, browser, and desktop-shell confidence | 75% | 85% | API-10, API-20…24, API-40 | HL-09 keyboard focus defect; desktop Full screen (DEC-005) | Fix and rerun HL-09 |
| Durable regression coverage quality and relevance | 85% | 92% | 3 durable probes/tests added, 4 updated, probe defects fixed | — | Proportional test-code review on Pass |

- Overall post-repository confidence: 82%
- Overall final confidence: 90%
- Calculation method: the unweighted mean of the final category scores, capped by the lowest critical-path category (user surface, 85%) because a critical AC is not proven.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No` (AC-006, HL-09)
- Any final applicable category below `90%`: `Yes`: requirement and acceptance-criteria proof (85%), user-surface, browser and desktop-shell confidence (85%)
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: HL-09 (product failure); the server whole suites (round 2).

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Browser` and `Project Desktop Validation`
- Confidence gap or residual risk it addresses, and the expected gain: the real activation, focus, full screen, iframe and OS-opener boundaries that happy-dom and unit tests bypass. This is where HL-09 was found.
- Browser validation needed, and why: yes. Link activation, the sandbox, the box's guard and focus behave only in a real browser.
- If `Not Required`: N/A
- If `Blocked`: N/A (API-41 is excluded by DEC-005, not blocked)

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: the packaged harness on the F-01 build (API-40), with the OS opener recorded in the app process. Deviation: clicks inside the app page go through Chromium's input routing (CDP), because `sendInputEvent` cannot reach the out-of-process app frame (`API-40/diag.log`).
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent: API-10…12 and API-20…24. Shell-specific: API-40 (DL-02 the main channel and the OS opener; DL-03 one open per click with the consumed activation; DL-05 main's scheme re-check; log lines).
- Effect on any already-running desktop application: `None`. The founder's `/Applications/AutoByteus.app` kept running throughout. Each harness run used its own data root and scratch HOME, and both process-group cleanups completed (`processTreeCompletion: complete`).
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

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/application-header-and-links-probe.mjs`, script `test:e2e:application-header-and-links` | Added | API-10, API-11, API-12 | — |
| `autobyteus-web/tests/e2e/application-links-desktop-probe.mjs`, script `test:e2e:application-links-desktop` | Added | API-40 | — |
| `autobyteus-server-ts/tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts` | Added | API-30 | — |
| `autobyteus-web/tests/e2e/application-full-mode-probe.mjs` | Updated | API-20 | FM-05's "Back to AutoByteus" and FM-10's one-line bar removed with the control and the bar (REQ-001; design Removal Plan). Replaced by the document full screen with focus back on ⋯, and the strip tile and drawer row ⋯ |
| `autobyteus-web/tests/e2e/application-configuration-probe.mjs` | Updated | API-21 | — |
| `autobyteus-web/tests/e2e/application-setup-without-default-runtime-probe.mjs` | Updated (Configure through ⋯; AC-031 geometry) | API-22 | — |
| `autobyteus-web/tests/e2e/workspace-responsive-probe.mjs` | Updated (application section) | API-23 | — |
| `autobyteus-web/package.json` | Updated (the two probe scripts; `test:*` only, not a build input) | API-10, API-40 | — |
| `autobyteus-application-devkit/tests/autobyteus-installation.test.mjs`, `tests/autobyteus-cli-engine.test.mjs`, `tests/helpers/cli-without-standard-locations.mjs` | Updated / Added (commit `d9e09e49d8`, with its `src` change) | FU-749-05, F-02 | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` this round (Fail); on Pass they are attached.
- Diff or repository evidence supplied for removed paths: FM-05 and FM-10 assertions, in the diff of `application-full-mode-probe.mjs`.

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
| Packaged app instances (API-40 tries, diagnostics) | Yes | harness process-group cleanup | `processTreeCompletion: complete`, ports available |
| `tmp-hl-continue-after-hl09.mjs`, `tmp-desktop-diag.mjs` (temporary copies next to the probes) | Yes | deleted after each run | not in the repository |
| API-23 harness (`run-workspace-responsive.mjs`) | Yes | kept as evidence; owned node, dev server and root stopped and removed | `harness.json` cleanup: terminated, removed |
| Fresh clones F-01, F-02; `/private/tmp/api749` (clone, scratch HOME, wrappers) | Yes | removed after the commit and fetch | see the handoff |

## Preliminary Classification (On `Fail`)

- `Local Fix`, owner: implementation engineer. In `autobyteus-web/components/applications/setup/ApplicationLinksSection.vue`, the switch binds `:disabled="saving"`. Disabling the focused switch moves focus to BODY (Chromium's focus fixup), and focus stays there after the save. So in the Configure panel, Esc no longer reaches the panel's `@keydown.esc`, and a keyboard user's focus is lost. A bounded fix keeps the switch focusable while it saves (for example `aria-disabled` plus ignoring clicks while saving, instead of `disabled`), and adds a component test that focus stays on the switch through a save. The same pattern in other controls is outside this ticket unless the reviewer finds it in 749's own code.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk:
  - AC-006 not proven (HL-09);
  - AC-001's desktop Full screen part is accepted as unverified risk under DEC-005 (FU-749-04).
- Evidence decisions requested: DEC-005 (API-41, decided)
- Preliminary classification and recommended owner: `Local Fix`, implementation engineer (`ApplicationLinksSection.vue` focus during save)
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes:
  - Round 2 reruns HL-09 and the whole header-and-links probe, W-01 for the changed component, and the server whole suites W-03…W-05 and W-06. Every other case carries over, unless the fix touches what it exercises.
  - Follow-ups this round:
    - FU-749-05: fixed here as `d9e09e49d8`, on the PM's decision;
    - FU-749-06: not urgent; a load-sensitive Electron test outside 749.
