# Implementation Handoff — autobyteus-749 (application header and links)

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749`, branch
`codex/autobyteus-749-application-header-and-links`, base `origin/personal` @ `032c69e8e1`. Commits: `1619dc6c7c`
(implementation), `e72c3b13b4` (ticket documents and evidence), `0fab85e3af` (three older server route tests pass the new
`linkSettings` dependency; found by IMP-08), then a last commit with this handoff's final state.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Medium / High → independent architecture review (ARCH-REV-004
  Pass; ARCH-REV-005 Pass for SR-009) → implementation → Code Reviewer.
- Requirements doc: `requirements-doc.md` (REQ-001…REQ-008, AC-001…AC-007).
- Investigation notes: `investigation-notes.md` (S-01…S-09, R1, P1, A-01…A-15).
- Solution revision record: `solution-revision-record.md` (SR-001…SR-009).
- Design spec: `design-spec.md` (through SR-009).
- Supplemental task artifacts: Product UI specs (normative):
  `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-header-and-links-749/ui-ux-spec.md`
  (VIS-001…020) and `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-link-confirmation-749/ui-ux-spec.md`
  (VIS-021…030); `evidence/repro/header-and-links-repro.mjs` (R1).
- Design review report: `design-review-report.md`.
- Architecture review revision record: `architecture-review-revision-record.md`.
- Triggering rework report: `code-review-report.md` CRR-005 (API/E2E W-03 failure-origin review: Design Impact CR-004)
  → `solution-revision-record.md` SR-010 → `design-review-report.md` ARCH-REV-006 (Pass, AR-008). Earlier: CRR-003
  (CR-003, Local Fix, passed in CRR-004), CRR-001 (CR-001, CR-002, passed in CRR-002).

## Current Implementation Summary

- Implementation cycle: `Design Impact` rework (round 4, SR-010)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-004` (on IR-003, IR-002, IR-001)
- Related solution revision IDs: SR-001…SR-010
- Related architecture-review revision IDs: ARCH-REV-004, ARCH-REV-005, ARCH-REV-006
- Related code-review / API/E2E / delivery revision IDs: CRR-001…CRR-005 / API/E2E rounds 1–2 (`6d53e6e6a0`, `52d713ada3`) / N/A
- Triggering finding IDs (IR-004): CR-004, AR-008 — SR-010 implemented in `56effce537`: `ApplicationCatalogTransitionService`
  forgets the link trust of every committed transition's gone applications, next to their secrets (logged, never thrown);
  `application-packages` no longer imports the trust service (AFB-003); an update that drops an application forgets too.
- Earlier finding ID (IR-003): CR-003 — fixed in `857cece85c`: the Links switch is `aria-disabled` while it saves
  (presses ignored) instead of `disabled`, so it keeps keyboard focus and Esc still closes the Configure panel.
- Earlier finding IDs (IR-002): CR-001, CR-002 — both fixed in `e6c941f45a`, passed in CRR-002:
  - CR-001: entering the shown app again now ends the link visit (host store `visit` counter; the links store ends the
    visit on it).
  - CR-002: the box ignores keys whose keydown it did not see first; their repeat keydowns and keyup are prevented, so a
    Space held from before never makes Open active or clicks it.

In plain words: an entered application now shows only its own header. Its controls (Full screen, Agent activity,
Configure, Reload page, Stop) are in a ⋯ menu on its row under Applications, or on its tile in the strip. Full screen is the
screen's real full screen; Esc leaves it. An application built with the new SDK can open outside web links: AutoByteus
asks first in its own box ("Open link?"), unless the user chose "Don't ask again" for that app; Configure has a Links
switch to take that back. A paired phone can no longer start, stop, reload or configure applications.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md`, Task Size And Architectural Risk.
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the change crosses the untrusted page → host → desktop main → OS boundary (event L, L-IPC),
  grows the published SDK contract, and adds node-side state (T) and owner-only routes. About 30 source files, each inside
  an existing owner, plus tests and docs.
- Selected route: `Code Review`
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. One premise was re-measured (P6, below); it stands.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 (REQ-001, REQ-002; DS-001) | No AutoByteus row above the app; controls in the shown row's ⋯ and the strip tile; items per state | `RunningApplicationRows.vue` (rows = node's running apps + the shown app; dot, spinner, red dot, pulse; sr-only status words) → `ApplicationControlsMenu.vue` (`row`/`strip`, teleported, keyboard) → `useApplicationControls.ts` (`ITEMS_BY_STATUS`, `run`) → `applicationHostStore` (`openSidePanel`, `reloadPage`, `requestStop`, `enterFullScreen`, `controlsMenuOpen`); `LeftSidebarStrip.vue` tile under Applications; `ApplicationFullModeHost.vue` without the bar; couldn't-start card with Configure + Try again | Done. Bar and floating control removed (`git rm`) |
| BEH-001 (DS-002) | Full screen = the screen's own; Esc out; focus back to ⋯/tile; desktop Esc note | `applicationFullScreen.ts` (`documentElement` only) → `applicationHostStore.enterFullScreen`/`endFullScreen` and its `fullscreenchange` watcher → host watch sets `application_full_screen` and returns focus to the first visible `[data-full-screen-return]`; `ApplicationFullScreenEscNote.vue` (desktop, 3 s) | Done. Ends on Esc, shown-app change, Stop, Enter again |
| BEH-002, BEH-003 (REQ-003, REQ-005; DS-003) | Outside link click and `openExternalLink` → the user's browser | SDK `application-external-links.ts` (composedPath, `<a>`/SVG `xlink:href`, click + middle click, skips `download`, non-web, in-page, `defaultPrevented`) → event L (contracts) → `ApplicationIframeHost.vue` (own window, origin `null`, own app and launch; logs without the URL) → `ApplicationSurface.vue` (only once bootstrapped) → `applicationLinksStore.request` → opener → box (`ApplicationLinkConfirm.vue`) or open → desktop: `window.open('about:blank')` (consumed, denied by main) then `electronAPI.openApplicationLink` → `application-page:open-url` (`electron/links/externalLinkIpc.ts`, scheme re-check, log line without URL) → `shell.openExternal`; browser: `window.open(url,'_blank','noopener,noreferrer')` | Done |
| BEH-004 (REQ-004, REQ-006) | Refusals; box with 500 ms guard; quiet 3 s; two Cancels → visit | `applicationExternalLinkOpener.ts`: busy (box or a request being decided), not shown/running, something open (menu, side panel, Stop question, drawer), not http(s), AutoByteus/node origin, no activation, quiet; checks again after the trust lookup; `confirm` guard 500 ms; `cancel` counts; `endVisit` on each new visit (`applicationHostStore.visit`: every `enter`, also of the shown app, and every shown-app change; IR-002). Box: a key whose first keydown the box did not see (held from before) does nothing and its repeats and keyup are prevented (IR-002); Enter ignores `repeat`, Enter on Cancel is Cancel's; Esc cancels; Tab trapped; Esc that ends Full screen cancels the box (host) | Done |
| REQ-007 | "Don't ask again" on the node; Links section; forgotten when the app leaves the catalog (SR-010) | Server: table `__autobyteus_application_link_trust` (global platform state store), `ApplicationLinkTrustStore`, `ApplicationLinkTrustService`, `GET`/`PUT /rest/applications/:id/link-settings` (`application-availability.ts`; 404 unknown app, 400 unless exactly `{askBeforeOpening: boolean}`), `ApplicationCatalogTransitionService` calls `forgetApplications(goneApplicationIds)` after each committed package transition (every kind) and reload-and-reenter, next to the secrets; a failure is logged, never thrown (IR-004). Web: `ApplicationLinksSection.vue` last in `ApplicationLaunchSetupPanel.vue` (page card and panel) | Done |
| REQ-008 (SR-009) | Phone refused on application actions; reads open | `node-route-permissions.ts` `OWNER_APPLICATION_ACTIONS` (method-aware): POST ensure-ready, stop, reload; PUT configuration; PUT/DELETE execution-resource-configurations/:slotKey; GET/PUT link-settings → OWNER. `node_access_model.md` NA-7 wording and row NAS-63 | Done; tests per route and method |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. Not touched: the iframe sandbox, the desktop
  window's deny-all new-window rule, `open-external-link`, extension links, Lead Radar and Proofline, setApplicationsEnabled
  (autobyteus-441), GraphQL terminate of app runs (FU-749-03), the page token routes.

## Key Files Or Areas

- Contracts: `autobyteus-application-sdk-contracts/src/application-iframe-contract.ts` (+ test).
- Frontend SDK: `src/application-external-links.ts` (new); `application-startup/{application-bootstrap-provider, studio-iframe-bootstrap-provider, standalone-same-origin-bootstrap-provider, application-startup-coordinator, application-startup-types}.ts`; `package.json` test script; tests.
- Web: `components/applications/fullMode/{ApplicationControlsMenu, ApplicationFullScreenEscNote, ApplicationLinkConfirm}.vue` (new), `ApplicationFullModeHost.vue`; `components/applications/{RunningApplicationRows, ApplicationIframeHost, ApplicationSurface, ApplicationLaunchSetupPanel}.vue`; `components/applications/setup/ApplicationLinksSection.vue` (new); `components/layout/LeftSidebarStrip.vue`; `composables/useApplicationControls.ts` (new); `stores/{applicationHostStore, applicationLinksStore (new)}.ts`; `utils/application/{applicationExternalLinkOpener, applicationFullScreen}.ts` (new); `localization/messages/{en,zh-CN}/applications.ts`; removed `ApplicationFullModeBar.vue`, `ApplicationFullScreenControl.vue`.
- Electron: `electron/links/externalLinkIpc.ts` (moved from `electron/extensions/`, + channel), its spec, `preload.ts`, `types.d.ts`, `types/electron.d.ts`, `application/electronApplication.ts` (import path).
- Server: `application-storage/stores/application-global-platform-state-store.ts`; `application-orchestration/stores/application-link-trust-store.ts`, `services/application-link-trust-service.ts` (new); `services/application-catalog-transition-service.ts` (forgets trust, IR-004); `application-platform/runtime/{application-platform-runtime-contracts, build-application-platform-runtime}.ts`; `api/rest/{application-availability, index}.ts`; `api/security/node-route-permissions.ts`; `docs/design/node_access_model.md`.
- Docs: `docs/custom-application-development.md` (Links to outside sites), `autobyteus-web/docs/{applications, application-bundle-iframe-contract, electron_packaging}.md`, `GLOSSARY.md`.

## Important Assumptions

- Placement not named in the design's file map: the opener's window facts and the box state live in a Pinia store,
  `stores/applicationLinksStore.ts` (the opener util stays pure; the store gives it the window's facts and serves the
  box and the Links section). The SDK's `index.ts` needs no new export: `openExternalLink` is on the startup context.
- The design's dependency row "the host check follows the extension bridge's rate limit" (1 per second) is read as
  superseded by the Link Opening Rules (SR-007/SR-008): no separate per-second limit was added; the 3 s quiet period
  after a Cancel is the opener's own `APPLICATION_LINK_QUIET_MS` (same length as the extension bridge's
  `EXTENSION_PAGE_OPEN_URL_INTERVAL_MS`; the bridge is unchanged).
- A visit ends when the user leaves the shown application, another app is shown, or the user enters it again (the
  design's text; IR-001's reading that Enter again keeps the Cancel count was wrong and is withdrawn: CR-001).
- (IR-004) The packages composition, the command service and `build-studio-server.ts` are back to the base: no 749 change
  (the IR-001 `hostManagement` input went with SR-010).
- **732 application routes (ARCH-REV-004 note):** before this change none of `/rest/applications/...` was listed in
  `node-route-permissions.ts`, so all were open to owners and phones. Now the actions above are owner-only; the reads,
  `POST …/selection-preview`, and the page's own backend and asset routes (page tokens) are unchanged.
- **Phone search (ARCH-REV-005):** `grep -rlE "backend/(ensure-ready|stop|reload)|/configuration\b|execution-resource-configurations|link-settings"`
  over `autobyteus-android` and `autobyteus-ios` (`*.kt, *.java, *.swift, *.ts, *.js`): 0 files each. The phone runtime
  in `autobyteus-web` refuses `/applications` (`utils/mobileFeatureGates.ts:56`, feature `applicationIframe`). The web
  callers are desktop-only (`applicationHostStore`, `applicationLinksStore`, `ApplicationLaunchSetupPanel`). The devkit
  calls `/backend/reload` to a local node as its owner (`studio-application-client.ts`): unaffected. No phone flow breaks.

## Known Risks

- Trusted apps: the founder-accepted residual (DEC-003): a page may use a click elsewhere in AutoByteus's window.
- P6: Playwright's CDP mouse clicks re-activate the window about 5 ms after `window.open` consumed it; on the native input
  path (Electron `sendInputEvent`) the consumption holds (`evidence/premise6/`). Real browsers use the native path; a
  browser on remote access was not measured with real hardware input (A-12).
- `ApplicationLaunchSetupPanel.vue` is 465 non-empty lines (+2).
- Durable probe `autobyteus-web/tests/e2e/application-full-mode-probe.mjs` (732) still drives the removed bar
  (FM-02, FM-05, FM-06, FM-09, FM-10, FM-11 selectors `application-full-mode-bar`, `application-full-screen-*`,
  `application-full-mode-menu-button`). Not changed here: durable probes are API/E2E's.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Behavior Change (header) + Feature (links).
- Reviewed root-cause classification: Boundary Or Ownership Issue + missing capability.
- Reviewed refactor decision: `Refactor Needed Now`: side panel and Stop request in `applicationHostStore`; bar and floating control removed.
- Implementation matched the reviewed assessment: `Yes`.
- If challenged, routed as `Design Impact`: `N/A`.
- Evidence / notes: the host component now only draws; the store owns panel, menu-open, Full screen and Stop state; both menus use one composable.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`.
- Legacy old-behavior retained in scope: `No` (bar, floating control, `setFullScreen`, the four removed strings are gone).
- Dead code in the touched files and modules removed: `Yes`.
- Dead code found elsewhere, added to `follow-ups.md`: None.
- Shared structures remain tight: `Yes` (L payload exact keys; `ApplicationLinkSettings` one field).
- Canonical shared design guidance reapplied: `Yes`.
- Deviations from a design principle: `None`.
- Size guardrails: `Yes` (largest touched source file `ApplicationLaunchSetupPanel.vue` 463 → 465; `build-studio-server.ts` untouched since IR-004; `>220` changed lines: none in one source file).
- Notes: older SDK apps need no host branch; they never send L.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (T is new, created empty with `CREATE TABLE IF NOT EXISTS`; absent row = ask).
- Design-spec decision reference: Persisted Data / State Transition Decision.
- Implementation follows it without migration or fallback: `Yes`.
- Direct-use evidence: `application-link-trust-service.test.ts` on a real sqlite file in a temp dir.
- Deviation: `None`.

## Environment Or Dependency Notes

- macOS 25.5 (arm64), Node per repo, pnpm 10. Load on the machine was 15–130 from other processes; heavy runs were
  started one at a time when the 1-minute load allowed (TESTING.md).
- A fresh worktree needs `nuxt prepare` before web specs (`.nuxt/tsconfig.json`).
- The SDK `dist/` folders are build outputs (not committed); the probe uses them.

## Checks Run

Evidence files are in `tickets/in-progress/application-header-and-links-749/evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `env -i … pnpm exec vitest run --maxWorkers=2 --reporter=verbose` the 9 server files (link trust service, link-settings route, owner actions route, node-route-permissions, package command service + archive, catalog transition, packages composition, `tests/architecture/node-access-boundaries.test.ts`) | `1619dc6c7c` | macOS arm64, Node | T store/service, REST, removal finalizer, route permissions, NAS-63 coverage | REQ-007, REQ-008, AC-007 | Pass | `checks/IMP-01-server-unit.log` | `Test Files  9 passed (9)`, `Tests  63 passed (63)` |
| IMP-02 | `pnpm -C autobyteus-application-sdk-contracts test` | `1619dc6c7c` | same | event L validators | REQ-003…005 | Pass | `checks/IMP-02-contracts.log` | `# pass 12`, `# fail 0` |
| IMP-03 | `pnpm -C autobyteus-application-frontend-sdk test` (tsc build + node tests, incl. type test) | `1619dc6c7c` | same | router, `openExternalLink`, providers, coordinator | REQ-003, REQ-005, AC-003, AC-005 | Pass | `checks/IMP-03-frontend-sdk.log` | `# pass 19`, `# fail 0` |
| IMP-04 | `env -i … NUXT_TEST=true vitest run --maxWorkers=2` 16 web spec files (opener, fullMode/*, iframe host, surface, rows, setup panel ×3, shell, strip, drawer layout, host store, running store) | `1619dc6c7c` | happy-dom | all web code of BEH-001…004, REQ-006/007 | AC-001, AC-002, AC-004, AC-006 | Pass | `checks/IMP-04-web-unit.log` | `Test Files  16 passed (16)`, `Tests  144 passed (144)` |
| IMP-05 | `vitest run --config ./electron/vitest.config.ts electron/links electron/application` | `1619dc6c7c` | node env | `application-page:open-url`: scheme check, log line, ID cut | REQ-004 | Pass | `checks/IMP-05-electron.log` | `Tests  56 passed (56)` |
| IMP-06 | `pnpm -C autobyteus-web typecheck` | working tree = `1619dc6c7c` for `autobyteus-web` (no web file changed after it) | same | web + Electron main types | — | Pass | `checks/IMP-06-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `PASS` |
| IMP-07 | `pnpm guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | `1619dc6c7c` | same | web imports, en/zh-CN keys | — | Pass | `checks/IMP-07-web-guards.log` | three `Passed` lines |
| IMP-08a | `tsc --noEmit -p tsconfig.build.json` (server src only), run at load 83 | `1619dc6c7c` | same | server production types | — | Pass | `checks/IMP-08a-server-src-typecheck.log` | `# exit=0`, no `error TS` |
| IMP-08 | `node ./scripts/typecheck.mjs` (server gate, src + tests), run at load 63 then 136 (single process) | run 1 `1619dc6c7c`; run 2 `0fab85e3af` | same | server + test types | — | Run 1 Fail (two older route tests lacked `linkSettings`) → fixed in `0fab85e3af` → run 2 Pass | `checks/IMP-08-server-typecheck-run1-fail.log`, `checks/IMP-08-server-typecheck.log` | run 2: `production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)`, `PASS` |
| IMP-08b | `vitest run --maxWorkers=2` prefix, link-settings and owner-actions route tests | `0fab85e3af` | same | availability routes registration | REQ-007, REQ-008 | Pass | `checks/IMP-08b-server-rest-route-tests.log` | `Tests  9 passed (9)` |
| IMP-09 | Browser probe run 3, HL-01…HL-12 | — | — | — | — | **Not run**: the 1-minute load stayed 63–162 (limit 20) for the whole window; TESTING.md's rule | — | — |
| IMP-10 | Hidden Electron 42 window, native input (`sendInputEvent`): does consumption hold after `window.open`? `electron evidence/premise6/main.cjs` | n/a (harness only) | Electron 42.11.16 / Chromium 148 | Chromium activation (design premise A-14) | REQ-004 | Pass (holds) | `premise6/drive.log`, `premise6/README.md` | `after-open active=false` and every `+Nms active=false` |
| IMP-11 | Run 2 of the browser probe (before the P6 fix of the probe) | `1619dc6c7c`'s code (pre-commit tree) | headless Chromium | HL-01…HL-04 | AC-001, AC-006 | HL-01…03 Pass; HL-04 failed on a CDP artifact (P6) | `probe-browser-run2/result.json`, `HL-0*.png` | `"activationAfterOpen": true` |

| IMP-12 | `vitest run --maxWorkers=2` box (`ApplicationLinkConfirm.spec.ts`, incl. new CR-001 and CR-002 cases), `applicationHostStore.spec.ts`, `applicationExternalLinkOpener.spec.ts`; and the box spec against the old two source files | `e6c941f45a` | happy-dom, load 116–175 | IR-002 fixes | BEH-004, REQ-006 | Pass; the new cases fail on the old code | `checks/IMP-12-crr001-web-specs.log`, `checks/IMP-12-before-fix.log` | `Tests  42 passed (42)`; before fix `2 failed` (CR-001, CR-002) |
| IMP-13 | `pnpm -C autobyteus-web typecheck` | `e6c941f45a` | same | web types | — | Pass | `checks/IMP-13-crr001-web-typecheck.log` | `85 in 35 files (baseline 85 in 35 files)`, `PASS` |
| IMP-14 | The reviewer's held-Space probe with the fixed key handling copied in, plus a Space pressed in the box | `e6c941f45a`'s handler (copied) | headless Chromium (playwright-core 1.58.2) | Chromium's native Space activation of the focused button | REQ-006, CR-002 | Pass | `crr-001/held-space-fixed-probe.mjs`, `.out` | `heldFromBefore.clicks 0`, `pressedInBox.clicks 1`, `"pass":true` |
| IMP-15 | `vitest run --maxWorkers=2` `ApplicationLinkConfirm.spec.ts` (incl. the new CR-003 case for `ApplicationLinksSection`) and `ApplicationLaunchSetupPanel.spec.ts`; and the box spec against the old section component | `857cece85c` | happy-dom, load 73 | Links switch while saving | REQ-007, AC-006, CR-003 | Pass; the CR-003 case fails on the old component | `checks/IMP-15-cr003-web-specs.log`, `checks/IMP-15-before-fix.log` | `Tests  16 passed (16)`; before fix `1 failed` |
| IMP-16 | `pnpm -C autobyteus-web typecheck` | `857cece85c` | same | web types | — | Pass | `checks/IMP-16-cr003-web-typecheck.log` | `85 in 35 files (baseline 85 in 35 files)`, `PASS` |
| IMP-17 | Chromium page check: a focused switch in an aside closing on Esc, 300 ms save, `disabled` vs `aria-disabled` | the fix's binding (copied) | headless Chromium (playwright-core 1.58.2) | Chromium's focus on a control made disabled | CR-003 | Pass | `crr-003/switch-focus-probe.mjs`, `.out` | `disabled`: `focusAfterSave BODY`, `escapesReachingPanel 0`; `fixed`: `BUTTON#sw`, `1`, `saves 1` |
| IMP-18 | `vitest run --maxWorkers=2` 36 server files: transition service (new link-trust block), journal recovery, link trust service, all of `tests/architecture`, `tests/unit/application-packages`, `tests/unit/compositions`, link-settings and owner-actions routes, the secrets integration test | `56effce537` (working tree identical) | node, load 62 then 97 | SR-010: forgetting in the transition; AFB-003 | REQ-007, CR-004 | Pass (run 1 failed only on the AFB Vue count, fixed) | `checks/IMP-18-sr010-server-narrow.log`, `checks/IMP-18-sr010-server-narrow-run1-fail.log` | `Test Files  36 passed (36)`, `Tests  203 passed (203)` |
| IMP-19 | `node ./scripts/typecheck.mjs` (server gate) | `56effce537` (working tree identical) | same | server + test types | — | Pass | `checks/IMP-19-sr010-server-typecheck.log` | `924 in 291 files (baseline 924 in 291 files)`, `PASS` |

- Base merged this round: `No`.
- IR-004 rerun scope: server only (the transition, runtime wiring and the three files back at base, plus
  `tests/architecture/application-framework-boundaries.test.ts`); IMP-18 and IMP-19 cover them; the web is unchanged except
  one docs line. The whole server unit suite (W-03) did not start: load 97–161; it is API/E2E's rerun, with API-30 LT-01.
  The API/E2E branch needs `56effce537` and this ticket commit merged.
- IR-003 rerun scope: only `ApplicationLinksSection.vue` and its spec changed; IMP-15…IMP-17 cover them. The fix is on
  `codex/autobyteus-749-application-header-and-links`; the API/E2E branch `codex/autobyteus-749-api-e2e-r1` contains this
  branch up to `cc8e571e53` and needs `857cece85c` (and this ticket commit) merged for the HL-09 rerun.
- IR-002 rerun scope: only the web files of the fix changed; IMP-12…IMP-14 cover them. IMP-01…IMP-11 are unchanged
  (no server, SDK, contract or Electron file changed; the other web specs do not reach the visit or the box's keys).
- Not run, and why:
  - **Packaged desktop probe** (design step 6, AC-001/AC-003 desktop): not run. No test seam exists for
    `shell.openExternal` in the isolated instance, so a link would open in the founder's real default browser (AC-003 says
    a test seam, not the founder's browser), and Full screen in a visible isolated window would take over his screen
    (A-12). Covered instead by IMP-05 (main channel), IMP-04 (desktop branch of the opener: consume before L-IPC; Esc note)
    and IMP-10 (native input). Left to API/E2E, who may need an evidence decision from the Solution Designer (a test seam
    for `shell.openExternal`, or a hidden packaged harness).
  - **Browser probe run 3 (IMP-09)**: not run; load 63–162 against a limit of 20. The probe script
    (`evidence/probe/header-and-links-browser-probe.mjs`) is ready, with the P6 fix (consumption read inside the
    `window.open` wrapper). Run: `env -i PATH="$PATH" HOME="$(mktemp -d)" TMPDIR="${TMPDIR:-/tmp}"
    PLAYWRIGHT_BROWSERS_PATH="$HOME/Library/Caches/ms-playwright" node evidence/probe/header-and-links-browser-probe.mjs
    --output-dir=evidence/probe-browser-run3` (expand the real `$HOME` for the browsers path before `env -i`; needs the
    SDK `dist/` builds and the server's `dist/app.js`).
  - The two integration files changed in `0fab85e3af` (`application-backend-rest-ws`, `brief-studio-imported-package`):
    not run; the added `linkSettings: {}` is only read by the link-settings handlers, which they do not call.
  - Server full `test:unit`, web full suite: not run (heavy; the changed areas are covered above).
  - The 732 durable probe `application-full-mode-probe.mjs`: not run; it targets the removed bar (Known Risks).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces: the entered application, the running rows, the strip tile, the controls menu, Full screen, the link
  box, Configure's Links section (panel and page), the couldn't-start card.
- References: VIS-001…VIS-030 (both Product specs); Menu Items By State; the product's ConfirmationModal and switch.
- Reviewed: 732's bar menu style (kept for the controls menu), `ConfirmationModal` (box style), the Team switch in Configure.
- Surface: TESTING.md "Browser probes": a probe-owned Nuxt dev server and built node in hidden headless Chromium
  (run 2, IMP-11; same product code as `1619dc6c7c`).
- Inspected in run 2 (screenshots `probe-browser-run2/HL-01…HL-04.png`): 1440×900 entered app with nothing above the
  page, the row ⋯ menu (right-aligned, dividers, red Stop: VIS-001/002), Configure with the Links section last and its
  switch (blue, as VIS-026 asks; the Team switch stays green), Full screen showing only the app, the link box (title, app
  name, full address with the site in bold, unchecked "Don't ask again", focus on Open: VIS-022).
- Issues found and corrected: none visual.
- Limitations: HL-05…HL-12 (Cancel/quiet and trusted open as seen on screen, Links off/on, collapsed strip tile and its
  named menu, 390 px strip and drawer row ⋯, Stop dialog) were **not rendered**: run 3 did not start (load). They are
  covered by component tests only (IMP-04). The desktop Esc note and desktop Full screen: component tests only (no
  packaged run). zh-CN not screenshotted (keys checked by the localization guards).

## Downstream Coverage Hints / Suggested Scenarios

- Update `application-full-mode-probe.mjs` to the row menu (`application-controls-menu-button-row`,
  `application-controls-*`, `strip-shown-application`) and the document full screen.
- Desktop: Esc out of Full screen through `sendInputEvent` (A-02); a link through `application-page:open-url` with a seam
  for `shell.openExternal`; one open per click on the native input path (IMP-10 harness shows how).
- A page asking for a second link 10–50 ms after a trusted open, with native input: refused.
- An app built with the previous SDK (contract 4, no L): loads, links stay blocked (AC-005).
- A phone credential on each REQ-008 route against a built node (NAS-63).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The browser probe HL-01…HL-12 (IMP-09 not run; the script is ready) when the load allows.
- AC-001 and AC-003 on the packaged desktop app (see Not run).
- AC-005 with an older-SDK app.
- AC-007 end to end with a paired phone credential on a built node.
- Remote access in a real browser with real input (activation consumption, P6).
