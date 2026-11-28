# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `tickets/in-progress/release-hold-fixes-670/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/release-hold-fixes-670/api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `tickets/in-progress/release-hold-fixes-670/api-e2e-test-progress.md`
- Round and trigger: round 1; IR-001 (code `e4b7fba56b`, handoff `ecb92cbbc2`), direct from implementation.
- Prior round reviewed: none.
- Deviations from the plan: API-003's first run waited for the backend's `/rest/health`, which a `nuxt dev` without a node
  never answers; the readiness wait was dropped and it ran.
- Evidence folder: `tickets/in-progress/release-hold-fixes-670/evidence/api-e2e/`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not required` (no test code changed by API/E2E)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `ecb92cbbc2`, fresh clone `/tmp/api670/fresh` | macOS arm64, Node v22.23.1, pnpm 10.28.2 | `pnpm install --frozen-lockfile`, `prepare-demo-web.sh --build`; the built `dist-mobile-demo/public` served by `python3 -m http.server`, headless Chrome | phone 390×844 |
| ENV-2 | `ecb92cbbc2`, the worktree | macOS arm64, headless Chrome | `nuxt dev` of the worktree, no node | desktop 1440×900 at deviceScaleFactor 2; Text size Default, Large, Extra large |
| ENV-3 | `ecb92cbbc2`, the worktree | macOS arm64, Node 22 | web and Electron suites, gates | `env -i PATH HOME=<fresh> TMPDIR`; load average 3.5 at the start, 113–126 during the Electron suite |

## Cases

| Case ID | Criteria | Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-001 | the phone demo build from a fresh clone | `git clone --no-local <worktree>`, checkout `ecb92cbbc2`, `pnpm install --frozen-lockfile`, `autobyteus-ios/scripts/prepare-demo-web.sh --build` | ENV-1 | Pass | `API-001-fresh-demo/fresh-demo-steps.txt`, `prepare-demo-web.log` | `install 0`, `prepare-demo-web 0`; `The demo answers all 265 compiled operations (handled or listed as unreachable).`; `Demo web content copied to …/autobyteus-ios/DemoWeb ( 12M).` | the mutation's document is compiled into the bundle (with `SetModelRoutingEnabled`, also `settings`), because the build compiles every page; API-002 shows the phone cannot reach it |
| API-002 | REQ-001 (the reason is true) | the demo phone app | `demo-phone-gate.mjs`: load the demo; `$router.push('/settings?section=model-routing')`; then the address itself | ENV-1 | Pass | `API-002-phone-gate/demo-phone-gate.json`, `demo-phone-390x844-*.png` | start: run tree, 14 rows; both attempts end at `/?unsupported=desktopSettings` with "Unsupported on phone · Desktop settings are managed from the desktop app"; `settings-model-routing-panel` 0, `model-routing-switch` 0; `sentUsageLimitSwitch: false` | `ModelRoutingManager.vue` is the mutation's only sender; `/settings` maps to the `desktopSettings` gate (`utils/mobileFeatureGates.ts`) |
| API-003 | AC-002 | the desktop Nodes page, a sandbox peer's row | `noderow-rendered.mjs`: `nuxt dev`, `/nodes`, a peer with `role: 'sandbox'` put into `remoteCollaborationStore.peers` (the page lists a peer outside the desktop's list as its own row, DEC-706), the Text size from `autobyteus.display.app-font-size` | ENV-2 | Pass | `API-003-noderow-rendered/noderow-rendered.json`, `nodes-1440x900-{default,large,extra-large}.png` | Default: root `16px`, label `11px` (box 57.2×20), name `14px`; Large: root `18px`, label `12.375px`, name `15.75px`; Extra large: root `20px`, label `13.75px`, name `17.5px`; classes `text-[0.6875rem]` | the look at the default size is the old 11 px; the label now scales with the Text size in the name's proportion, where `text-[11px]` stayed 11 px. "Checking…" and "Saving…" on the screenshots: no node behind `nuxt dev` |
| API-004 | AC-001, AC-002, AC-003 | suites and gates | targeted (`mobileBuildChecks.spec.ts`, the font audit, `NodeRow.spec.ts`); `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `check:contract-dist`, `typecheck`; `test:nuxt --run`; `test:electron --run` | ENV-3 | Pass | `API-004-suites/chain-steps.txt`, `targeted-summary.txt`, `test-nuxt-summary.txt`, `test-electron-summary.txt`, `gates.txt` | targeted `29 passed`; web `821 passed`, `6399 passed`; Electron `65 passed`, `543 passed`, `PortOwnerInspectorFaults.spec.ts (11 tests)` ✓; `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; guards and audit Passed; contract dist PASS | the Electron suite started at load 125.9 and passed, FU-001's case included; the base's two web failures (autobyteus-669 API-002) are gone |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-001, API-002, API-004 | Proven | the coverage spec passes; the fresh-clone demo build runs to the end with its check; the phone cannot reach the operation |
| AC-002 | Yes | API-003, API-004 | Proven | 11 px at the default Text size, rendered; scales with Large and Extra large |
| AC-003 | Yes | API-004 | Proven | both suites green; guards, literal audit, typecheck and `check:contract-dist` unchanged |

## Confidence

- Result: **Pass**. Confidence: **97%**.
- Every criterion is proven by its own rendered or built surface, not only by specs.
- What lowers confidence: API-003 renders the row with a peer put into the store, not a sandbox the node created (no
  sandbox runtime in this check); the row's markup and classes are the real component's.
