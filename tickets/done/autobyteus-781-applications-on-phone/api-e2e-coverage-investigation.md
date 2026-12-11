# API/E2E Coverage Investigation — autobyteus-781 Applications on the phone

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-013; UC-001..UC-012, REQ-001..REQ-009, AC-001..AC-011, DEC-001..DEC-018)
- Investigation Notes: `investigation-notes.md` (PROBE-01..04)
- Solution Revision Record: `solution-revision-record.md` (SR-014)
- Design Spec: `design-spec.md` (SR-014)
- Supplemental Task Artifacts: approved UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-on-phone-781/ui-ux-spec.md`; `follow-ups.md`; `founder-answer.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-003 Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-002)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-002 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with this round's result)
- Current API/E2E Revision ID: API-REV-001
- Current Investigation Round: 1
- Trigger: code reviewer's pass (CRR-002) of IR-002, commit `46f2736aba` (code) / `7100a85c0d` (review documents only)
- Prior Investigation Reviewed: none (first round)
- Latest Authoritative Investigation: this file

Commit under test: `7100a85c0d` (code identical to `46f2736aba`; `git diff --name-only 46f2736aba 7100a85c0d` lists only the two code-review documents). Validated in my own worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-api-e2e` (branch `codex/autobyteus-781-api-e2e`, created at `7100a85c0d`), with my own install and builds. The ticket worktree is not used for runs.

## Current Requirement And Design Basis

A paired phone lists the node's installed applications (UC-001), opens one full screen and uses it (UC-002): the page runs under a phone page pass `pp.<deviceId>.<mac>` in its page path, the node's fourth credential form, read only on that application's page routes, so the sandboxed frame needs no header. Phones may open the three page WebSockets and `/ws/applications/running`, start an application (ensure-ready, UC-003, DEC-003) and configure runtime/model/folder/non-secret settings (UC-012, DEC-016); a phone write of a secret is refused 403 `APPLICATION_SECRET_OWNER_ONLY` (DEC-017). Revoking the phone closes the page's sockets and the pass gets `DEVICE_REVOKED` (UC-005). The running feed carries `nodeInstanceId`; a new value is a node restart and the phone shows "{node} restarted" (UC-006); a stop from the computer shows "{app} was stopped". One kept page (DS-008), Reload page (UC-010, client only), not-set-up handling with the fix on the phone (model) or on the computer (key) (UC-011), outside links always asked (UC-004, DEC-006). Desktop pages unchanged (UC-008); owner-only routes stay refused (UC-007, AC-005).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001..UC-012 (UC-007..UC-009 passing through).
- Real-use scenarios added from the implementation:
  - UC-002: the phone's ← then a reopen in the same session shows the kept page as left (same page load); opening another app drops the first (DS-008). Real trigger: the phone's own ← and row taps.
  - UC-002: the app's page uses its backend over REST and a WebSocket, and receives a notification, all under the pass with no Authorization header (what a real app such as Lead Radar does). Real trigger: the page's own SDK calls.
  - UC-006: the node restarts while the app is kept and the phone is on the run list (the feed retained by the host, AR-014): the restart fact must still reach the phone.
  - UC-004: the link request in the real WKWebView/Android WebView, where user activation must cross from the frame (Known Risk in the handoff).
  - UC-002 on iPad: the split layout (list pane + app pane), named by the reviewer.
- Scenarios that fit no listed use case: None.
- Rejected scenarios not tested: installing/updating/removing from the phone; entering keys on the phone (refusal is tested as a node rule, not as a UI flow); computers on the phone.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 list | New | handoff trace; VIS-002..005 | Phone bundle case (MSP-781-1) + real apps (API-10/11) |
| UC-002 open + kept page | New | DS-002, DS-008 | MSP-781-2 (pass, page REST/WS/notification, no header, ←/reopen, other app) + real apps with Lead Radar/Proofline |
| UC-003 start on tap | New | DEC-003 | MSP-781-2 (stopped app starts), real apps |
| UC-004 outside link | New | DEC-006; Known Risk | MSP-781-6 (Chrome) + real apps (API-10/11) |
| UC-005 revoke | New for the pass | DS-007 | OA-02 (reused) + MSP-781-7 (phone page closes, pairing screen) |
| UC-006 restart / stop | New | DS-005, AR-014 | MSP-781-4 (stop from computer), MSP-781-5 (node restart) |
| UC-007 owner-only inside app | Passing through | NAS-63/70/71 | whole server E2E + OA-01 |
| UC-008 desktop pages | Passing through | NAS-18, NAS-56..59 | whole server E2E; existing desktop app probes' boundary reached only via the shared web owners → covered by the reused web suite; `standalone-agent-error-stop-probe` (its frame changed) |
| UC-009 runs | Passing through | unchanged | whole phone probe |
| UC-010 reload page | New | DEC-013 | MSP-781-2 (new load, node running state unchanged, no owner route) |
| UC-011 not set up | New | DS-009 | MSP-781-3 (model missing → Configure → starts; key missing → computer sentence, nothing starts; key set by owner → opens) |
| UC-012 configure | New | DS-004, DEC-017 | MSP-781-3 (save runtime/model/setting from the phone, owner view shows it, secret rows state only) + OA-01 (secret write refused, reused) |
| Running feed contract (`nodeInstanceId`) | Changed | AR-005 | whole server E2E (running feed suites), MSP-781-5 |
| Gate / credential resolver / route permissions | Changed | DS-003 | whole server E2E (TESTING.md: the node's request gate and node credentials) |
| Shared test harness `test-support/node-access/owner-credential-attachment.mjs` | Changed | IR-002 | whole server E2E (TESTING.md: shared server test harness) |
| Phone feature gate removed (`applicationIframe`) | Removed | Removal plan | MSP-781-1 (`/applications` in the phone runtime opens the phone screen, no notice) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | configuration service `saveNonSecretChanges`; feed instance ID | unit + integration (IMP-03/04) | none material | — |
| API / transport / contract | Yes | page routes under the pass, descriptor, `no-referrer`, phone WS routes, feed frame | IMP-09/10 e2e on built server | other e2e suites' ways of reaching nodes with the changed gate | whole server E2E |
| Frontend component / state | Yes | phone Applications screens, host store, links store, running store, setup extraction | web suite (IMP-05, IMP-12), rendered preview with faked REST (IMP-08) | production bundle (auto-import crash class), real node routes, real iframe | phone bundle probe (MSP-781-*) |
| Browser integration / user journey | Yes | sandboxed iframe with the pass, page WS, link sheet, feed | none on a real page | everything end to end | phone bundle probe + real phone apps |
| Authentication / session / permissions | Yes | pass form, revocation, phone writes | OA-01/02, unit | real phone page's sockets on revocation | MSP-781-7, whole E2E |
| Desktop renderer / web-equivalent UI | Yes (shared owners) | `ApplicationSurface`, host store, setup panel | web suite | desktop page with changed surface | `standalone-agent-error-stop-probe` only where its frame changed; desktop app probes are not in TESTING.md's once-per-ticket list; reused web suite proves the owners |
| Desktop shell / Electron | No | — | — | — | — |
| Native phone shells (iOS, Android) | No code change; behavior reached | WKWebView / Android WebView running the app frame, link activation, `window.open` | none | the real WebViews (handoff Known Risk) | iOS Simulator + Android emulator with the real apps |
| Process / lifecycle | Yes | node restart → new instance ID; app stop | unit | real restart with a kept page | MSP-781-4/5 |
| Persisted-data transition | No (`Not Affected`) | — | — | — | — |
| Worker / queue / distributed | No | — | — | — | — |
| External integration | Yes | the public signed list's real apps (Lead Radar, Proofline) | none | real apps' WebSockets on a phone | real apps on an isolated node |

## Project Execution Discovery

- Assigned worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-api-e2e` (mine, at `7100a85c0d`).
- Stack: pnpm monorepo; Fastify server (`autobyteus-server-ts`), Nuxt web (`autobyteus-web`, phone bundle `/mobile`), iOS (`autobyteus-ios`, WKWebView shell), Android (`autobyteus-android`, WebView shell).
- Testing guideline: `TESTING.md` (root; no closer `TESTING*.md` on the changed paths).
- Conflicts: none. Note: TESTING.md's once-per-ticket table puts the whole phone probe on API/E2E and the whole server E2E on API/E2E; "Choosing the path" also requires the whole server E2E for the node's request gate, node credentials and the shared harness under `test-support/`.
- Changed build-input paths: None (`git diff --name-only 0444abdec0...HEAD` has no lockfile, manifest, tsconfig, `scripts/`, workflow, generated, contract or SDK package path; `test-support/` and `assets/icons/phone-icon-bundle.json` are not on the list). No fresh-start build case.
- Required secrets: none for the durable cases (scripted AGY CLI). Real-app runs may use the test vault (`AUTOBYTEUS_TEST_VAULT`) only if a real model is needed; never into a test database.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | global testing rules | whole server E2E under `env -i`; whole phone probe when the phone bundle's renderer changed; new phone cases `MSP-<ticket>-<n>`; machine load (one heavy run, `--maxWorkers=2`); Android emulators: own AVD, own port, headless; browser probes fail on browser errors |
| `AGENTS.md` (root) | repository instructions | test vault only through `AUTOBYTEUS_TEST_VAULT` |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` (header) | phone probe | prerequisites `pnpm -C autobyteus-server-ts build`, `pnpm -C autobyteus-web build:mobile-web`; `--output-dir`, `--cases`; case modules get `runCase`, `serverAt`, … |
| `autobyteus-web/tests/e2e/native-video-node.mjs` (574) | real phone apps against a worktree node | Android `--origin-host=10.0.2.2`; iOS needs a LAN host; pairing via share intent / `autobyteus://open?input=` |
| `autobyteus-ios/README.md`, `autobyteus-android/README.md`, `docs/android_mobile_access.md` | native builds | simulator / debug APK build commands |
| `evidence/probes/node-phone-app-probe.mjs` (PROBE-02) | installing the public signed list on an isolated node | `applicationListing(refresh:true)`, `installListedApplication` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| install + builds | my worktree | `CI=true pnpm install --frozen-lockfile`; `pnpm -C autobyteus-server-ts prepare:source`; `build`; `test:integration:prepare`; `pnpm -C autobyteus-web exec nuxt prepare`; `build:mobile-web` | logs in `/private/tmp/api781/logs` | exit 0 | remove worktree after delivery |
| whole server E2E | repo root | `env -i PATH HOME=<fresh real path> TMPDIR pnpm test:e2e` | heavy; alone | vitest summary | process exits |
| phone probe | `autobyteus-web` | `env -i … pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=<fresh>` | Chrome; probe-owned nodes | cleanup receipt | probe removes its stack |
| isolated node for real apps | my worktree | `node autobyteus-server-ts/dist/app.js --host <LAN or 0.0.0.0> --port <free> --data-dir /private/tmp/api781/…` with launch owner credential, own HOME | test data only | `/rest/health` | SIGTERM, remove data root |
| iOS Simulator | — | my own device (`simctl create api781-iphone …`, `api781-ipad`), app built from my worktree | shared simulators untouched | app launched | `simctl delete` my devices |
| Android emulator | — | my own AVD `api781_api35`, own port, `-no-window` | others' emulators untouched | `adb -s emulator-<port>` boot completed | kill, `avdmanager delete avd` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| test applications for the phone bundle cases | `buildConfigurationProbePackage` + a real-SDK page bundled with esbuild (as `application-full-mode-probe`) | probe-owned node and data root | probe removes |
| Lead Radar, Proofline | the public signed list, installed by the owner through GraphQL on my isolated node | network read of the public list; no founder data | data root removed |
| a paired phone | Phone Access on + pairing session + the app's own pairing (link) | test node only; credentials never printed | node removed; simulator/AVD deleted |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected` (pass and instance ID are process-scoped; no stored record changes). Nothing to prove beyond "the old pass dies at restart" (MSP-781-5 / OA-02).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts` | NAS-05/09: phone WS route rules incl. page WebSockets now admitted | AC-004, AC-005 | Still Valid (rewritten in IR-002) | IMP-09 11/11 | run in whole E2E |
| `autobyteus-server-ts/tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts` | OA-01 owner-only stop/reload/link settings; phone secret write refused; OA-02 pass, revocation | AC-003, AC-004, AC-005, AC-011 | Still Valid | IMP-10 5/5 | run in whole E2E |
| other `tests/e2e/applications/*`, `tests/e2e/remote-access/*` | desktop/owner application journeys, phone routes | UC-007, UC-008 | Unclear until run (gate and harness changed) | — | whole E2E |
| `autobyteus-web/tests/e2e/standalone-agent-error-stop-probe.mjs` | its feed frame stub now carries `nodeInstanceId` (IR-002) | feed contract | Needs a run (only syntax-checked) | IMP-11 | API-02 |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` and its case modules | phone shell journeys | UC-009 | Still Valid unless a case touches `/applications` or the run list's header buttons (four-squares added to `MobileRunList.vue`) | — | whole probe (API-03) |
| other web probes that stub `/ws/applications/running` frames (`grep RUNNING_APPLICATIONS`) | desktop pages | feed contract | Needs check: the web parser now requires `nodeInstanceId` (AR-017) | — | search; run those whose stubs lack it |
| `MSP-10` (phone "Not on the phone" items, `?unsupported=…`) | the phone lists unsupported features | removed `applicationIframe` gate | Needs check: if it asserted Applications as unsupported it is stale | — | read; fix in the probe if stale |

## Planned Cases

| Case ID | UC / AC / REQ | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| R-01 | AC-003, AC-004, AC-005, AC-011 | server units | Reused | IMP-03 | server `src` unchanged since IR-001 (`git diff --name-only fd8707c8c4 7100a85c0d -- autobyteus-server-ts/src` empty); evidence `server-test-unit.log` |
| R-02 | AC-011 | server integration | Reused | IMP-04 | same reason |
| R-03 | AC-001, AC-006, AC-008..AC-011 (unit) | web suite | Reused | IMP-05 + IMP-12 | IMP-12 reran every folder IR-002 touched; rest unchanged |
| R-04 | all | typechecks, icons, guards | Reused | IMP-06, IMP-07, IMP-13, IMP-14 | IR-002 tree = code under test |
| API-01 | UC-007, UC-008, AC-003..AC-005, AC-011, feed | whole server E2E | Existing Test | `env -i PATH HOME=<fresh> TMPDIR pnpm test:e2e` | TESTING.md: gate, credentials, `test-support/` harness changed; also re-proves IMP-09/IMP-10 on my build |
| API-02 | feed contract (desktop) | web probe | Existing Test | `pnpm -C autobyteus-web exec node tests/e2e/standalone-agent-error-stop-probe.mjs --output-dir=<fresh>` (per its header) | IR-002 changed its frame; only syntax-checked |
| API-03 | UC-009 + all MSP-781 | whole phone probe | Existing Test + Durable | `env -i … pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=<fresh>` | TESTING.md: phone bundle renderer changed |
| MSP-781-1 | UC-001, AC-001, AC-010 (row), REQ-001 | phone bundle | Durable | run list four-squares → Applications: installed apps, Running chip on the running one, "Not set up" on the not-ready ones, no install/update control; `/applications` in the phone runtime opens the same screen | real routes, production bundle |
| MSP-781-2 | UC-002, UC-003, UC-010, AC-002, AC-006, AC-008, DS-008 | phone bundle + node | Durable | tap a stopped app: Starting → page; frame URL holds `pp.<device>.`; the page's backend query, WebSocket and a notification work; no frame request carries `Authorization`; node shows it running; ← → list Running; reopen = same page load; ⋮ Reload page → new load, no owner route, still running; open a second app → first page dropped | — |
| MSP-781-3 | UC-011, UC-012, AC-010, AC-011, DEC-016/017 | phone bundle + node | Durable | (i) app with a model the runtime lacks: row "Not set up", tap → state screen with Configure; Configure shows runtime/model rows, settings, the key row state only; pick a model, change a setting, Save → app starts and opens; the owner's configuration and execution-resource reads show the phone's choice. (ii) app with a required key unset: computer sentence + Try again; Try again → still not started (node not running); owner sets the key; Try again → opens | — |
| MSP-781-4 | UC-006, AC-009, DEC-014 | phone bundle + node | Durable | app open on the phone; owner stops it (desktop route): phone shows "{app} was stopped", list not running; Try again starts a fresh page | — |
| MSP-781-5 | UC-006, MP-001, AR-014 | phone bundle + node restart | Durable | app kept, phone on the run list; node restarts; back on Applications → app screen shows "{node} restarted"; the old pass is refused; Try again opens with a new pass | — |
| MSP-781-6 | UC-004, AC-007, DEC-006 | phone bundle | Durable | page asks to open an outside link on a click: sheet "Open <host> in your browser?" with Cancel first; Cancel → nothing opens; again → Open → a new window to the URL; no `link-settings` request | — |
| MSP-781-7 | UC-005, AC-003, TR-014 | phone bundle + node | Durable | app open with its notifications and route sockets; owner revokes the phone: every socket in use closes at once (the page's route socket sees 4403 `REMOTE_ACCESS_DEVICE_REVOKED`), a request with the old pass → 403; the phone's existing removed-phone path (by itself, or ← and the node sheet's Check, as MSP-13) ends on pairing with the session gone; the steps between recorded | updated after r4–r6: the phone keeps its session until its credential check (existing behavior, FU-781-06) |
| MSP-781-8 | UC-002 on iPad (UXJ-008) | phone bundle at 1180×820 | Durable | Applications in the right pane beside the runs with no ← on the list; an application's page inside the right pane | added: the reviewer named the iPad split as a gap; the bundle's split is the renderer half, API-12 the real app |
| API-10 | AC-001, AC-002, AC-006, AC-007, AC-008, QR-002 | real iOS app (Simulator, iPhone) | Journey | my isolated node on the LAN address with Lead Radar, Proofline (public list) and the link fixture app; pair the app; list; open Lead Radar (starts, page renders, its notifications socket open per node log); open Proofline (page; its `/dossier` WebSocket where reachable without a provider); link sheet → Safari opens the URL; Reload page | real WKWebView; driven by the gated UI test `ApplicationsRealNodeUITests` (pattern of 574's `NativeVideoRealNodeUITests`) against `evidence/api-e2e/native-apps-node.mjs` |
| API-11 | same | real Android app (own AVD) | Journey | same against `10.0.2.2`; real taps (`uiautomator dump` + `input tap`, so the user activation is real), WebView DevTools (raw CDP) for DOM/state, inside the frame via an isolated world (`evidence/api-e2e/android-step.mjs`); link → the system browser | real WebView |
| API-12 | UC-002 on iPad | real iOS app on iPad Simulator | Journey | the split: list pane + open app pane, switching apps, ← hidden in the pane | reviewer-named gap |

- Test progress log needed: Yes.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| MSP-781-1..8 | `autobyteus-web/tests/e2e/mobile-applications-781-cases.mjs`, wired into `mobile-shell-probe.mjs` (header lists them) | TESTING.md: phone behavior is proven on the phone bundle by a case in `test:e2e:mobile-shell`; none exists for Applications |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| — | MSP-10 (unsupported desktop routes) | None: it asserts the workspace route and the run list's items, not Applications | Still Valid |
| — | web probes stubbing `RUNNING_APPLICATIONS` | None: the only stub (`standalone-agent-error-stop-probe.mjs:295`) already sends `nodeInstanceId` (IR-002) | Still Valid; run as API-02 |

## Durable Coverage To Remove

None planned.

## Live Environment And Fixture Plan

- Startup order: worktree builds → whole server E2E (background, alone) → phone probe cases (MSP-781 first with `--cases`, then the whole probe) → native builds (iOS simulator app, Android debug APK) → isolated node + Simulator/emulator journeys.
- Environment: nodes under `env -i` with explicit env, own HOME and data root under `/private/tmp/api781/`; launch owner credential generated per run, never printed.
- Identities: owner = launch credential; phone = Phone Access pairing on the test node.
- Evidence: DOM/state assertions in probe results JSON, node log excerpts (pass redacted), screenshots, simulator recordings where useful.
- Cleanup: probes remove their stacks; my nodes, simulator devices, AVD and temp roots removed by exact name.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real tailnet (Tailscale Serve https/wss) (QR-002) | no test tailnet; same-origin by construction | Low | No | covered by reasoning + LAN runs; recorded |
| Real devices (not Simulator/emulator) | the founder's devices are out of bounds | Low | Yes | delivery decides |

## Ambiguities Or Reroute Triggers

- UI spec TR-014 says the removed phone shows its pairing screen ("the phone's existing path"). The existing path ends the session only at the phone's credential check (node sheet Check, or the next start; MSP-13); until then the open phone shows refusals as load errors ("Couldn't load applications. Retry", "Couldn't load your runs. Retry" under "Connected"). This ticket did not change that path, so MSP-781-7 asserts the existing path and records the steps between; the immediate pairing screen is FU-781-06 (for the Solution Designer when the ticket leaves the team).

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: Yes (added: MSP-781-1..8; the native real-node UI test `autobyteus-ios/AutoByteusMobileUITests/ApplicationsRealNodeUITests.swift`, gated like 574's)
- Reroute Required Before Validation Execution: No
- Notes: plan sized to the change: Large/High security boundary plus a new phone surface; whole suites only where TESTING.md places them.
