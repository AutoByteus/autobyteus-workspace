# Implementation Handoff: autobyteus-986

On the phone, the user sees and takes over a computer that an application's agent created.

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-986-phone-app-computers`
- Branch: `codex/autobyteus-986-phone-app-computers`, base `origin/personal` `5de16f128b`
- Code HEAD: `c31068982a`. 15 commits change files outside `tickets/` (97 files, +4917 / -726): 12 of IR-001, API/E2E's probe cases `d35971a1e2`, the IR-002 fix `299c3266da` and the IR-003 fix `c31068982a`. The ticket documents are committed on top.
- Ticket folder (all paths below are relative to it): `tickets/in-progress/autobyteus-986-phone-app-computers/`

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected and passed (round 2, ARCH-REV-002, on SR-004)
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `evidence/prototype/` (approved look; throwaway patch)
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `api-e2e-test-review-report.md` (CRR-004), with `code-review-report.md` for CR-004

## Current Implementation Summary

All six steps of the design's Change / Refactor Sequence are built.

- The phone's Computers viewer is now the **desktop viewer**: it takes a target and a title, zooms in Control as well as View only, gives two fingers to the picture (or scrolls the computer when the whole picture is shown), and makes room for the keyboard.
- Contract "4" has one additive message pair for a computer viewer. The SDK's `showComputerScreen` keeps the small picture in the page and, where the host has a viewer, asks it to open for Take over or for a tap on the picture. The picture steps aside while the page is hidden.
- The phone's application host opens that viewer as a route entry over the kept page.
- A paired phone may now use the two computer routes of an open application's page. Nothing else about what a phone may reach changes.

**IR-002 (Local Fix).** CR-003: while the viewer's keyboard field has the focus, a touch on the picture no longer takes it (noVNC's `focusOnClick` is off for that time), so the keyboard stays open and the tap lands where it is seen. A keyboard put away with the field still focused (Android's Back) gives the focus back to the picture at the next touch. CR-001 and CR-002 (outdated wording) are corrected.

**IR-003 (Local Fix).** CR-005: on the iPhone, after a drag that scrolls the application's page from over the computer's picture, the next tap anywhere on the page was taken for a hover and clicked nothing. While the SDK's tap layer is shown, the page's document now listens for touches, and the first tap works. CR-004: the viewer no longer blurs the keyboard field when the window gets the keyboard's room back; it lets noVNC take the focus again, so a floating keyboard goes on typing.

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `CRR-001` to `CRR-004`
- Related API/E2E revision IDs: `API-REV-001`, `API-REV-002`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-005` (High), `CR-004` (Low). Earlier: `CR-003`, `CR-001`, `CR-002` (resolved, CRR-003). AR-005 (Low) is built as the reviewer asked: `hosted-computer-screen.ts` contains no `window` or `document`, and gets the page's visibility as functions from `computer-screen.ts`.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed` (again for IR-003, which changes the SDK's tap layer and the web viewer)
- Evidence and rationale: the diff stays in the four packages, the sample application and documents the design named. It widens a phone's reach (node access model) and extends the published page contract and SDK.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. The page pass, ownership check, viewer limits and noVNC are untouched, and there is no message beyond the designed pair.

## Reviewed Behavior Implementation Trace

`web/` = `autobyteus-web/`, `server/` = `autobyteus-server-ts/`, `sdk/` = `autobyteus-application-frontend-sdk/`, `contracts/` = `autobyteus-application-sdk-contracts/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | The page on the phone lists and shows its computer | `server/src/api/security/phone-permissions.ts` (two entries); the existing page routes and ownership service | Built |
| UC-002 | Take over opens the phone's viewer in Control | `sdk/src/hosted-computer-screen.ts` → `application-computer-viewer.ts` → `ApplicationIframeHost` → `ApplicationSurface` → `ApplicationKeptPage` → `MobileApplicationHost` → `useMobileApplicationComputer` → `useMobileNavigation` → `MobileDesktopViewer` | Built |
| UC-003 | Back returns the picture to the page in View | The route entry ends, the host sends `closed`, the SDK reopens the picture and calls `onModeChanged` | Built |
| UC-004 | Two fingers zoom or scroll, never click | `useControlTouchGestures.ts`, `usePictureZoom.ts`, `useVncSession.ts` (`cancelTouch`, `scrollAt`) | Built. IR-002: also with the keyboard open, which now stays open |
| UC-005 | The keyboard does not cover the field, and typing goes on while the user touches the picture | `useKeyboardHeight.ts` → `usePictureZoom` (the DS-005 table); `MobileDesktopViewer` → `useVncSession.setScreenTakesFocus` from the field's focus and blur; `useKeyboardHeight`'s room-given-back report → noVNC takes the focus again | Built (CR-003, CR-004 fixed) |
| UC-006 | A tap on the page's picture opens the viewer in View only | The tap layer over the SDK's box (`computer-screen.ts` → `computer-tap-layer.ts`) | Built; CR-005 fixed |
| UC-007 | The viewer goes with its page or access | `useMobileApplicationComputer`, the host's step back, the server's existing access gate | Built, with one addition for the removed phone (below) |
| UC-008 | Hidden viewer comes back in View only | `useDesktopConnection` (first mode used once) | Preserved |
| UC-009 | A page with the present SDK works on the phone | Only the server routes; such a page sends no `watch` and gets no message | Built; API/E2E's `MSP-986-9` runs an SDK 0.7.1 page (IMP-15) |
| UC-010 | Desktop or older host: inline as before | No answer to `watch`: no tap layer, no hidden-page closing; `setMode` reconnects inline | Built; see the wrapper box under Known Risks |
| UC-011 | Computers view works as before, plus UC-004 and UC-005 | The same `MobileDesktopViewer`, node target | Built; API/E2E's `MSP-986-10` renders it in Chrome (IMP-15), not in an app |
| UC-012 | Every other computer stays refused | No change to ownership; new node-access and phone-pass tests | Preserved |
| UC-013 | The page's picture comes back after the phone was locked | `hosted-computer-screen.ts` (`away` state) | Built |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Where The Build Adds To Or Differs From The Design

Please look at these first.

**IR-003, CR-005: the cause, as far as it can be seen from the app** (IMP-19, iPhone simulator, iOS 26.1).

- On the lost tap the page gets `mouseover` and `mousemove` on the tapped button and no `mousedown`, `mouseup` or `click`: the web view took the tap for a hover.
- It needs noVNC's listeners on the canvas and a drag that scrolls the page: with every canvas listener dropped, no tap was lost; a drag that starts on the title loses none. Dropping or making passive only the `touch*` listeners did not stop it.
- A passive `touchstart` listener stops it only when it is on the tapped element's path (the button or the document). On the layer, the box or another element it does not. So the document carries it: the SDK cannot know where the next tap lands. It is there only while the tap layer is.
- Why the web view does this is not known: it is inside WebKit. The fix stands on these measurements.
- The review's second lead (no layer, the picture takes no touches, the box hears the click) lost every tap, and so did letting the finger land on the canvas.
- The application's own **Applications** button, outside the application's page, took one tap after the same drag on the old page, so nothing is needed in the phone shell.
- The layer moved from `computer-screen.ts` into `computer-tap-layer.ts`, so a node test can pin the listener: it does nothing visible and reads like dead code.

**IR-002, one thing beyond the review's direction** (its blur is replaced in IR-003, CR-004). `useKeyboardHeight` reports a keyboard that gives its room back while the field keeps the focus, and the viewer then lets noVNC take the focus again. With `focusOnClick` off and nothing else, a closed keyboard comes back: on the Android app, after Back, the next tap on the picture opened it again (IMP-16, first block). The page gets no event for that, so it is read from the window: at the same width it grew back by 100 px or more from the least seen, and less than 100 px is still taken. A floating keyboard grows the window too; since IR-003 it keeps the field's focus and goes on typing until the picture is touched. A rotation is not taken for it (unit test and IMP-16).

1. **A removed phone needed wiring.** The design expects the paired shell, and the viewer with it, to go when the phone is removed. The shell shows the pairing screen only at the phone's next read or check, so the viewer stayed, saying "not allowed", against AC-007. Now `MobileDesktopViewer` emits `refused` when its stream ends not-allowed, `MobileApplicationHost` emits `check-session`, and `MobilePairedShell` runs `checkStatus()`. With Phone Access off the check changes nothing and the viewer stays with its message, as AC-007 says. Only the application viewer is wired; Computers keeps today's behaviour.
2. **The SDK's box clips (`overflow:hidden`).** Without it the box grew to the canvas's 1920×1080 and pushed the application's layout out. That would have hit every AutoByteus host, desktop included.
3. **The sample application has one column at 640 px and below.** With two, the screen column was 0 px wide on a 390 px phone. Only `applications/computer-desk`.
4. **Three viewer types live in `contracts/src/application-computers.ts`,** not in the iframe contract file: with them that file passed 500 non-empty lines (501; now 485). Public exports are the same.
5. **`NodeDesktopTarget`** is a named narrower type beside `DesktopTarget`, for code that only ever shows a node's desktop.
6. **Module edge** `components/mobile/applications -> components/mobile/views`, listed for review by `check:module-cycles`: accepted by the design (the application host shows the phone's viewer); no new reciprocal pair.
7. **Not fixed, needs a decision if it matters:** the keyboard field's accessibility label still reads "Type on the node desktop", also for an application's computer. The design keeps all texts, and new wording needs the user's approval.

## Key Files Or Areas

- New: `web/composables/mobile/{useControlTouchGestures,useKeyboardHeight,useMobileApplicationComputer}.ts`; `sdk/src/{application-computer-viewer,hosted-computer-screen,computer-tap-layer}.ts`
- IR-002: `web/composables/useVncSession.ts`, `web/composables/mobile/useKeyboardHeight.ts`, `web/components/mobile/views/MobileDesktopViewer.vue`, `web/types/novnc.d.ts`
- IR-003: `sdk/src/{computer-screen,computer-tap-layer}.ts`, `sdk/tests/computer-tap-layer.test.mjs`, `web/components/mobile/views/MobileDesktopViewer.vue`, `web/composables/mobile/useKeyboardHeight.ts`, web `remote_access.md`, `MSP-986-11`
- Renamed: `MobileNodeDesktop*` → `MobileDesktopViewer*` (component, clipboard sheet, spec, locale modules, test IDs)
- Changed: `web/composables/{usePictureZoom,useVncSession,useDesktopConnection}.ts`, `web/utils/desktopStreamClient.ts`, the application host chain, `contracts/src/application-iframe-contract.ts`, `sdk/src/computer-screen.ts`, `server/src/api/security/phone-permissions.ts`
- Documents: `node_access_model.md`, server `remote_access.md` and `computers.md`, web `application-bundle-iframe-contract.md`, `applications.md`, `remote_access.md`, `docs/custom-application-development.md`, the SDK and sample READMEs, `GLOSSARY.md`

## Important Assumptions

- A scripted screen (an RFB server, 1920×1080) and stand-in computers show what a real computer would. The stand-ins come from a test-only hook (`server/tests/fixtures/application-computers/`) that rewrites the built service in the probe's own node.
- Android's web view handles two fingers like Chrome (ASM-001). Untried.

## Known Risks

- **One more element on the desktop too.** Inside any AutoByteus iframe host the picture now sits in a box of the SDK's. An application that styles its screen element's direct child would see one more level.
- **The host's answer is read when a picture opens,** as designed. A picture opened before it arrives would have no tap layer until the next `setMode`. An application normally learns a computer's id over the network, and the answer (a message inside the phone) should arrive first. Not observed.
- The two-finger workaround depends on how noVNC's gesture handler reacts to made-up touches. `novnc-gesture-cancel.integration.test.ts` runs against the real handler and MSP-986-4 runs the whole path.
- A hand-over can briefly hold two streams and meet the node's limit of four (accepted in the design).
- The CR-003 fix stands on noVNC's `focusOnClick`; `novnc-package-contract.integration.test.ts` pins it.
- CR-005: seen and fixed on the iPhone simulator only; no real finger on a real iPhone has tried it. The reason inside WebKit is unknown, so another iOS version could behave differently.
- CR-005: the listener goes with the tap layer. If the page removes or switches the picture between a drag from it and the next tap, that one tap may still be lost. Not tried.
- CR-004: on a floating keyboard, a touch on the picture moves the focus there and so closes it. No floating keyboard was tried.
- A tap on the dark area around the picture still closes the keyboard, as tapping outside a field does on a phone (IMP-16, `outside`). CR-003's required result is about the picture.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: no design issue for the missing feature; boundary or ownership issue for two-finger gestures
- Reviewed refactor decision: `Refactor Needed Now` (the rename with target and title as props; the zoom's fixed area)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence: the rename is its own commit (`10bf537daf`); two fingers have their own owner.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (old names, old locale keys and test IDs, the stream-URL log)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Shared design guidance reapplied during implementation: `Yes`
- Deviations from a design principle: `None`
- Changed source files within size guardrails: `Yes` (largest 485 non-empty lines; largest changed-line delta 165, `usePictureZoom.ts` after CR-002)

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Follows the approved decision: `Yes`. Nothing is stored; the route says only `computer=1`.

## Environment Or Dependency Notes

- `pnpm install --frozen-lockfile --offline`; the lockfile is unchanged. No new dependency.
- The phone probe needs the server build, `pnpm -C autobyteus-web build:mobile-web` and the built contracts and frontend SDK.
- Headless Chrome at device scale 2 lays the sandboxed application frame out at half size, so the MSP-986 cases use scale 1.
- The probe and test runs used their own node, data folder and `HOME`; the user's node, app and data were not touched.

## Test Impact Plan

Written 2026-12-28 from `TEST-CATALOG.md` at `5de16f128b`, before any code change; rows marked *added later* came out of the work.

### Picked groups

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `node-access` | A paired phone may now call two more routes (phone list) | 3: a refusal is removed |
| `remote-access` | Its e2e walks every phone WebSocket route and counts the page routes | 3 |
| `app-pages` | The page routes, the page pass tests, `ApplicationIframeHost` / `Surface` / `KeptPage`, `applicationHostTransport` | 3 |
| `computers` | Page computer routes; stream client, VNC session, desktop connection, picture zoom in the viewer; live suite CFA-10 pins the refusal | 3 |
| `app-sdks` | Contract messages, frontend SDK, sample `computer-desk` | — |
| `phone` | The viewer, its rename, gestures, keyboard, navigation, application host, phone probe | — |
| `user-files` | `usePictureZoom` is also `ImageViewer`'s; it must not change there | — |
| `web-shell` | A localization module is renamed | — |
| `desktop-shell` | `rendererConsoleDiagnostics.spec.ts` names `ApplicationSurface` and `ApplicationIframeHost` | — |
| `android-app` | One comment in `DesktopFullScreenController.kt` names the viewer | — |
| `others` | Every ticket | — |

### Unaffected areas

- No runtime, agent-run, team, org, collaboration, stream or run-history code changes: `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `runtime-management`, `runtime-switch`, `agent-runs`, `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `agent-tools`, `mcp-and-tool-lists`, `skills`, `memory`, `memory-sync`, `work-journal`, `agent-definitions`, `agent-packages`, `teams`, `orgs`, `collaboration`, `run-history`, `restart-resume`, `context-files`.
- No server owner, storage, migration, startup, settings or provider change: `file-explorer`, `workspaces`, `file-shares`, `terminal`, `projects`, `app-catalog`, `app-runtime`, `app-config`, `remote-collaboration`, `extensions`, `llm-providers`, `settings`, `updates`, `migrations`, `server-lifecycle`, `message-gateway`, `stream-contracts`, `build-release`, `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`.
- `ios-app`: its UI tests drive no computer or desktop screen (searched `desktop|computers` in `autobyteus-ios` tests: no hit).

### Search

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `MobileNodeDesktop`, `mobile-node-desktop`, `mobile.nodeDesktop`, `mobileNodeDesktop` (renamed) | `git grep -l -P` over tracked files outside `tickets/` | `MobileNodeDesktop.spec.ts`, `tests/e2e/phone/mobile-run-settings-cases.mjs` (other hits: the component, its clipboard, `MobilePairedShell.vue`, locale files, `remote_access.md`, the Android comment) |
| `usePictureZoom`, `useVncSession`, `useDesktopConnection`, `desktopStreamClient`, `DesktopTarget` | same, test files only | `usePictureZoom.spec.ts`, `useVncSession.spec.ts`, `useDesktopConnection.spec.ts`, `desktopStreamClient.spec.ts`, `DesktopTile.spec.ts`, `ComputersPanel.spec.ts`, `useNodeDesktopAvailability.spec.ts`, `novnc-package-contract.integration.test.ts`, `MobileNodeDesktop.spec.ts` |
| `applicationHostTransport`, `useMobileNavigation`, `ApplicationIframeHost`, `ApplicationSurface`, `ApplicationKeptPage`, `MobileApplicationHost`, `applicationHostStore` | same | their specs; `rendererConsoleDiagnostics.spec.ts`; `useMobileNavigation` users (`useMobileSubjectRestore`, `useMobileRouteRunSync`, `useMobileAttachmentOpening`, three component specs) |
| `PHONE_REST_ROUTES`, `PHONE_WEBSOCKET_ROUTES`, `phone-permissions`, page computer routes, `NAS-70`/`71`/`73` | same, plus `git grep -P 'NAS-(68\|69\|70\|71\|73)'` | `node-route-permissions.test.ts`, `application-page-computers.test.ts`, `application-page-computer-desktop.test.ts`, `application-page-phone-pass.test.ts`, `phone-list-surface.e2e`, `request-origin-and-phone-routes.e2e`, `application-computers-live.e2e` (CFA-10), `node-access-boundaries`, `phone-permissions-match-phone-page` |
| `computer-screen`, `showComputerScreen`, startup coordinator, providers, iframe contract, `computer-desk` | same | SDK `computer-screen-session`, `application-computers`, `application-startup` tests and type tests; contracts `application-iframe-contract.test.mjs`; `computer-desk` backend test |

### Coverage decisions

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `server/tests/unit/node-access/node-route-permissions.test.ts` (NAS-68 to 71) | node-access | Needs Update | AC-001, AC-006 | Pinned the refusal |
| `server/tests/unit/api/rest/app-pages/application-page-computers.test.ts` (NAS-71) | app-pages | Needs Update | AC-001 | Pinned the refusal |
| `server/tests/unit/api/websocket/app-pages/application-page-computer-desktop.test.ts` (first case) | app-pages | Needs Update | AC-007 | Used the phone route refusal, which no longer happens here |
| `server/tests/unit/api/rest/app-pages/application-page-phone-pass.test.ts` (NAS-73 last case) | app-pages | Replace | AC-001, AC-006, AC-007 | New cases with the real ownership service and gate: own computer listed and streamed; another application's, a kept one and a plain run's refused; removing the phone closes the stream |
| `server/tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts` (NAS-05) | remote-access | Needs Update | AC-001 | Counts 3 phone page sockets and lists their refusal lines |
| `server/tests/e2e/node-access/phone-list-surface.e2e.test.ts` | node-access | Still Valid | AC-006 | Reads the lists; run |
| `server/tests/e2e/applications/computers/application-computers-live.e2e.test.ts` (CFA-10) | computers | Needs Update | AC-001, AC-006 | Pinned the refusal on real computers; gated `RUN_COMPUTER_LIVE_E2E=1` |
| `server/tests/e2e/applications/app-pages/application-owner-actions-and-link-trust.e2e.test.ts`, `application-page-isolation.e2e.test.ts` | app-pages | Still Valid | AC-007 | Phone page pass; run |
| `server/tests/unit/application-computers/studio-application-computer-service.test.ts` | computers | Still Valid | AC-006 | Ownership is unchanged |
| `server/tests/architecture/others/*` | others | Still Valid | — | Run |
| `server/tests/fixtures/application-computers/probe-screens{,-hook,-loader}.mjs` *added later* | computers | Add | AC-001 to 008 | Stand-in computers for the probe's node |
| `web/components/mobile/views/__tests__/MobileNodeDesktop.spec.ts` → `MobileDesktopViewer.spec.ts` | phone | Replace | AC-002, 003, 007, 012 | Target, title, first mode, **Fit** in Control, zoom kept on a mode switch, landscape, keyboard height; *added later:* says `refused` |
| `web/composables/__tests__/computers/usePictureZoomArea.spec.ts` | computers | Add | AC-012, UC-005 | DS-005's four rows with the landscape numbers, and the rounding tolerance |
| `web/composables/__tests__/user-files/usePictureZoom.spec.ts` | user-files | Still Valid | — | Without the option nothing changes for `ImageViewer` |
| `web/composables/__tests__/computers/useVncSession.spec.ts` | computers | Needs Update | AC-010 | Log of kind and mode, error name only; `cancelTouch`, `scrollAt` |
| `web/composables/__tests__/computers/useDesktopConnection.spec.ts` | computers | Needs Update | UC-002, UC-008 | First mode once, View only afterwards |
| `web/utils/__tests__/computers/desktopStreamClient.spec.ts` | computers | Needs Update | AC-010 | A target that carries its address |
| `web/utils/application/__tests__/applicationHostTransport.spec.ts` | app-pages | Needs Update | UC-002 | Computer stream address |
| `web/tests/integration/computers/novnc-package-contract.integration.test.ts` | computers | Still Valid | — | Version pin |
| `web/tests/integration/computers/novnc-gesture-cancel.integration.test.ts` | computers | Add | AC-005 | Cancelling a finger against noVNC's real gesture handler: no click, the next tap counts |
| `web/components/workspace/tools/__tests__/computers/DesktopTile.spec.ts` | computers | Needs Update *(changed later)* | — | The narrower node target type |
| `ComputersPanel.spec.ts`, `useNodeDesktopAvailability.spec.ts` | computers | Still Valid | — | Run |
| `web/composables/mobile/__tests__/useControlTouchGestures.spec.ts` | phone | Add | AC-002, AC-005 | New owner of two fingers; *added later:* the made-up fingers of a cancel reach noVNC's canvas |
| `web/composables/mobile/__tests__/useKeyboardHeight.spec.ts` | phone | Add | UC-005 | New |
| `web/composables/mobile/__tests__/useMobileApplicationComputer.spec.ts` | phone | Add | AC-003, AC-007 | New owner of the open view |
| `web/composables/mobile/__tests__/useMobileNavigation.spec.ts` | phone | Needs Update | AC-003 | `computer=1`, full screen over it, one way out |
| `web/components/mobile/applications/__tests__/MobileApplicationHost.spec.ts` | phone | Needs Update | AC-003, AC-004, AC-007 | Viewer over the page, one step back when the page goes; *added later:* `check-session` |
| `web/components/mobile/__tests__/MobileRemoteAccessShell.spec.ts` *added later* | phone | Needs Update | AC-007 | A refused application viewer makes the shell check the credential |
| `web/components/applications/__tests__/ApplicationIframeHost.spec.ts`, `ApplicationSurface.spec.ts`, `fullMode/__tests__/ApplicationKeptPage.spec.ts` | app-pages | Needs Update | UC-002, UC-007 | The request goes up with its reply |
| Other `useMobileNavigation`, `applicationHostStore`, dictation and full-mode specs | phone, app-pages | Still Valid | — | Run |
| `web/electron/__tests__/rendererConsoleDiagnostics.spec.ts` | desktop-shell | Still Valid | — | Matches fixed log strings |
| `web/tests/e2e/phone/mobile-run-settings-cases.mjs` | phone | Needs Update | — | Renamed test ID |
| `web/tests/e2e/phone/mobile-applications-986-cases.mjs` (`MSP-986-1` to `8`), registered in `mobile-shell-probe.mjs` | phone | Add | AC-001 to 005, 007, 008, 010, 012, 013 | Durable phone probe with `computer-desk` against a scripted screen; MSP-986-8 (landscape) *added later* |
| `contracts/tests/application-iframe-contract.test.mjs` | app-sdks | Needs Update | UC-002 | New message pair |
| `sdk/tests/hosted-computer-screen.test.mjs`, `application-computer-viewer.test.mjs` | app-sdks | Add | AC-008, 009, 013 | New modules; in the SDK's `test` script |
| `sdk/tests/computer-screen-session.test.mjs` | app-sdks | Needs Update | UC-003 | `onModeChanged` |
| `sdk/tests/application-startup.test.mjs` | app-sdks | Needs Update | UC-002 | Viewer offered before `onBootstrapped`, disposed with the page |
| `sdk/tests/application-computers.test.mjs`, type tests, `computer-desk` backend test | app-sdks | Still Valid | — | Run |
| `autobyteus-android` tests | android-app | Still Valid | — | A comment only; not run |

- Selected to run: IMP-01 to IMP-12

### IR-002 (Local Fix: CR-003, CR-001, CR-002)

Written before the first source edit of this round. Groups: `computers` (the VNC session and noVNC), `phone` (the viewer, the probe), `user-files` (a test name), `others`. No other group: the change is in `useVncSession`, the viewer, one comment and two documents.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `web/composables/__tests__/computers/useVncSession.spec.ts` | computers | Needs Update | AC-002 | The new focus switch holds for the current and every later stream; noVNC's default otherwise |
| `web/components/mobile/views/__tests__/MobileDesktopViewer.spec.ts` | phone | Needs Update | AC-002, AC-012 | Field focus turns noVNC's focusing off; blur and a field that goes turn it on |
| `web/tests/integration/computers/novnc-package-contract.integration.test.ts` | computers | Needs Update | AC-002 | The fix depends on noVNC's `focusOnClick`: pin it |
| `web/components/workspace/tools/__tests__/computers/DesktopTile.spec.ts`, `ComputersPanel.spec.ts` | computers | Still Valid | — | The tiles never use the switch; run |
| `novnc-gesture-cancel.integration.test.ts`, `useControlTouchGestures.spec.ts`, `useKeyboardHeight.spec.ts`, `usePictureZoomArea.spec.ts` | computers, phone | Still Valid | AC-005 | Gesture and zoom code unchanged; run |
| `web/composables/__tests__/user-files/usePictureZoom.spec.ts` | user-files | Needs Update | — | CR-002: a test name |
| `web/tests/e2e/phone/mobile-applications-986-cases.mjs`: new `MSP-986-11` | phone | Add | AC-002, DS-005 | Touch the picture after typing, one finger and two; a keyboard put away takes the focus off the field; noVNC's focusing without it |
| the other `MSP-986-*` cases | phone | Still Valid | — | Run all |
| `web/tests/e2e/phone/fixtures/application-sdk-0.7.1/` (API/E2E's, `d35971a1e2`) *added later* | phone | Still Valid | AC-009 | The old-SDK page of `MSP-986-9`; run in IMP-15 |
| `web/composables/mobile/__tests__/useKeyboardHeight.spec.ts` *(changed later: listed Still Valid above)* | phone | Needs Update | AC-002 | The put-away report |
| `web/tests/e2e/phone/mobile-shell-probe.mjs` *added later* | phone | Needs Update | — | Its list of cases read `MSP-986-1…8` |

- The plan grew during the round: the Android run showed a closed keyboard coming back, which added `useKeyboardHeight` and its spec.
- Selected to run: IMP-13 to IMP-17

### IR-003 (Local Fix: CR-005, CR-004)

Written before the first source edit of this round. Groups: `app-sdks` (the SDK's picture and its tap), `phone` (the viewer, the probe), `others`.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `sdk/tests/hosted-computer-screen.test.mjs` | app-sdks | Still Valid | AC-004, AC-013 | It drives the tap through a function; the DOM of the tap is not in this module |
| `sdk/tests/computer-tap-layer.test.mjs` *added later* | app-sdks | Add | AC-004 | CR-005: the document hears touches while the layer is shown; red without the listener; in the SDK's `test` script |
| other `sdk/tests/*`, contracts and `computer-desk` tests | app-sdks | Still Valid | — | Run |
| `web/components/mobile/views/__tests__/MobileDesktopViewer.spec.ts` | phone | Needs Update | AC-002 | CR-004: a keyboard put away no longer blurs; **Keyboard** again turns noVNC's focusing off though the field kept the focus |
| `web/composables/mobile/__tests__/useKeyboardHeight.spec.ts` *(changed later: was Still Valid)* | phone | Needs Update | AC-002 | The callback is renamed (`onRoomGivenBack`); what it reports is unchanged |
| `web/tests/e2e/phone/mobile-applications-986-cases.mjs`: `MSP-986-11` | phone | Needs Update | AC-002 | CR-004: after a put-away the field keeps the focus and a touch moves it to the picture |
| same: `MSP-986-3` *(changed later: was Needs Update)* | phone | Still Valid | AC-004, UC-006 | The fix keeps the layer; headless Chrome does not show the fault. The new SDK test pins the listener |
| the other `MSP-986-*` cases | phone | Still Valid | — | Run all |
| iPhone app, `testPWhatEatsTheNextTap` (API/E2E's harness), a tap and a drag on the picture, the app's own Back after a drag (temporary copy, not committed) | phone | Add (evidence only) | UC-002, AC-004 | Counts the taps after a drag, before and after the fix |
| the Android app's keyboard steps *added later* | phone | Add (evidence only) | AC-002 | CR-004 replaces the blur that was proven on Android |


## Checks Run

Environment for all: macOS (Darwin 25.6.0), Node v22.23.1, pnpm 10.28.2. Commands are in each evidence file's header.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Server unit: node access, page routes, page sockets, application computers, security | `d533436050` | `server/src` | AC-001, 006, 007 | Pass | `evidence/IMP-01-server-unit.log` | `Tests  88 passed (88)`, 13 files |
| IMP-02 | Server typecheck and build | `d533436050` | `server/src` | — | Pass | `evidence/IMP-02-server-typecheck-build.log` | `production errors: 0`; test-file errors 712, the baseline |
| IMP-03 | Server e2e: phone routes, phone list, owner actions, page isolation | `d533436050` | `server/src` | AC-001, 006, 007 | Pass | `evidence/IMP-03-server-e2e.log` | `Tests  29 passed (29)`, 4 files |
| IMP-04 | Web specs that reach changed files (40 files) | `a249b63ada` | `web/` application host, phone, computers composables | AC-002 to 005, 007, 010, 012 | Pass | `evidence/IMP-04-web-specs.log` | `Tests  460 passed (460)` |
| IMP-05 | Web typecheck | `a249b63ada` | `web/`, cross-package | — | Pass | `evidence/IMP-05-web-typecheck.log` | `production errors: 0`; test-file errors 84, the baseline |
| IMP-06 | Contracts, frontend SDK with type tests, sample typecheck and test | `a249b63ada` | `contracts/`, `sdk/`, `computer-desk` | AC-008, 009, 013 | Pass | `evidence/IMP-06-sdk-contracts-sample.log` | 27, 101 and 3 passed |
| IMP-07 | Devkit tests; Electron console diagnostics | `380f4c5fea` | devkit with the changed SDK; log strings | — | Pass | `evidence/IMP-07-devkit-electron.log` | 127 and 6 passed |
| IMP-08 | Phone probe, MSP-986-1,2,3,4,5,8,6,7 | `0f588502d2` | the whole flow on the built phone bundle and node | AC-001 to 005, 007, 008, 010, 012, 013 | Pass | `evidence/IMP-08-phone-probe-986.log`, `evidence/IMP-08-MSP-986-*.png` | 8 × `Pass`, `unknownBrowserErrors: 0` |
| IMP-09 | Catalog group `others` | `a249b63ada` | repository guards, script tests | — | Pass except red on the base (below) | `evidence/IMP-09-catalog-others.log` | 116 script tests; server `1 failed \| 185 passed` (FU-004) |
| IMP-10 | Catalog, boundary, localization, icons, licensing, hygiene, secrets, module cycles | `a249b63ada` | repository | — | Pass | `evidence/IMP-10-guards.log` | `PASS (no secrets found)`; `new reciprocal folder pairs: 0` |
| IMP-11 | Phone probe, neighbouring cases MSP-74, 781-1 to 8, 39-1, 789-1 and 2 | `a249b63ada` | the phone shell and applications | preserved behaviour | Pass | `evidence/IMP-11-phone-probe-neighbours.log` | 12 × `Pass` |
| IMP-12 | The application page in its two-column layout (900 px frame), picture measured; observed, temporary step | `0f588502d2` | SDK box and sample layout | AC-009 | Pass | `evidence/IMP-12-wide-page-picture.log`, `.png` | canvas 506×285 inside room 506×655; `pageWidth` 900 = `window` |
| IMP-13 | `MSP-986-11` before the fix, and its put-away step before that change | `07f7c2aa6c` plus the case | the built phone bundle | AC-002 | Fail, as expected | `evidence/IMP-13-cr003-red-before-fix.log` | one finger lands at y=1075, not 540; `a keyboard put away takes the focus off the field` |
| IMP-14 | `MSP-986-11` after the fix | `299c3266da` (source, run before the commit) | viewer, VNC session, keyboard height | AC-002, DS-005 | Pass | `evidence/IMP-14-cr003-green.log` | focus stays in the field at each touch; `atPlace` true |
| IMP-15 | Phone probe, all `MSP-986-1` to `11` | `299c3266da` (same) | the whole flow on the built phone bundle and node | AC-001 to 005, 007 to 010, 012, 013 | Pass | `evidence/IMP-15-msp986-all-cases.log` | 11 × `Pass`, unexplained browser errors 0 |
| IMP-16 | The Android app with Gboard on my own emulator, stand-in computer with a scripted screen: tap, long press, two fingers, typing, Back, turning, full screen | `299c3266da` (same; debug APK of the worktree) | the app, the viewer | AC-002, AC-005, DS-005 | Pass | `evidence/IMP-16-android-keyboard.log`, `.png` | `onTheButton` true with `keyboardShown` true; after Back, `keyboardShown` false after the tap |
| IMP-17 | Web specs that import a changed file (50 files); computers and phone groups; `others` (web folders); web typecheck; guards, secrets, module cycles | `299c3266da` | `web/`, repository | — | Pass | `evidence/IMP-17-web-checks.log` | `521 passed`, `422 passed`, `18 passed`; `production errors: 0`, test-file errors 84 (the baseline); `new reciprocal folder pairs: 0` |
| IMP-18 | iPhone app (simulator, iOS 26.1), API/E2E's `testPWhatEatsTheNextTap`, before the fix | `662a10f5da` (code of `299c3266da`) | the app, the SDK's page picture | UC-002 | Fail, as expected | `evidence/IMP-18-cr005-ios-before.log` | 2 taps after each drag on the picture; 1 after a drag on the title and with no drag |
| IMP-19 | The same app, the page changed one way at a time; the events of a lost tap; the app's own Back | `662a10f5da` plus the diagnostic change | the SDK's page picture, noVNC | UC-002 | Observation | `evidence/IMP-19-cr005-ios-cause.log` | only a touch listener on the tapped button or the document gives 1 tap with the canvas listeners in place |
| IMP-20 | iPhone app, the final build: `testPWhatEatsTheNextTap`, three taps on the picture, drags from the picture | change of `c31068982a` | the app, the SDK's page picture | UC-002, AC-004 | Pass | `evidence/IMP-20-cr005-ios-after.log` | 1 tap in all six rounds; the computer got `presses=0 keys=0`; the page scrolls up and down |
| IMP-21 | Android app with Gboard on my own emulator, stand-in computer: keyboard open, taps, Back, tap, Keyboard again | change of `c31068982a` | the viewer's keyboard handling | AC-002 | Pass | `evidence/IMP-21-cr004-android-keyboard.log` | after Back the tap lands, `keyboardShown` false, focus `canvas`; Keyboard again types `more` |
| IMP-22 | Frontend SDK tests with type tests; the new test without the listener; `computer-desk` and devkit tests | change of `c31068982a` | `sdk/`, `computer-desk`, devkit | AC-004 | Pass | `evidence/IMP-22-sdk-sample-devkit.log` | 103, 3 and 127 passed; the new test fails without the listener |
| IMP-23 | Phone probe, all `MSP-986-1` to `11` | change of `c31068982a` | the whole flow on the built phone bundle and node | AC-001 to 005, 007 to 010, 012, 013 | Pass | `evidence/IMP-23-msp986-all-cases.log` | 11 × `Pass` |
| IMP-24 | Web specs of computers and phone (53 files); web typecheck; guards, secrets, module cycles | change of `c31068982a` | `web/`, repository | AC-002 | Pass | `evidence/IMP-24-web-checks-ir003.log` | `630 passed`; `production errors: 0`, test-file errors 84 (the baseline); `new reciprocal folder pairs: 0` |

Results older than `0f588502d2` stand: since `a249b63ada` only the MSP-986 case module and a probe comment changed; since `380f4c5fea` a type-only move in contracts, one web template line, one web spec and those probe files; since `d533436050` no server source or server test has changed (documents and the probe fixtures only).

After IR-002: IMP-04, 05, 08 and 10 were reached and are replaced by IMP-17 and IMP-15. These stand: IMP-01 to 03 (no server source or test changed, one server document), 06 and 07 (SDK, contracts, sample, devkit and Electron unchanged), 09's server part (no server file it reads changed), 11 (those applications and shell cases use nothing changed here; `useKeyboardHeight` serves the viewer only, and the desktop tile never turns noVNC's focusing off) and 12 (SDK box and sample layout unchanged).

After IR-003: the SDK, the viewer and `MSP-986-11` changed, so IMP-06 (frontend SDK), 07 (devkit), 15, 16 (put-away steps) and 17 are replaced by IMP-22, 23, 21 and 24. These stand: IMP-01 to 03 (no server change), 06's contracts part (unchanged), 07's console diagnostics, 09's server part, 11 (those cases open no computer and no desktop viewer), 12 (the box and the sample's layout are unchanged) and IMP-16's two-finger steps. IMP-16's Android **Back** in full screen and after turning were not repeated with this change.

- Base merged this round: `No`. `origin/personal` moved by two commits since the base, ticket documents of autobyteus-98 only.

Red on the base, none from this ticket:

- `team-stream-clients-wait-for-connected.test.ts`: an autobyteus-979 live test (FU-004, sent).
- `pnpm test:conversation-order`: 8 of 85 fail; recorded by autobyteus-953 and 959.
- `pnpm test:native-input-history`: fails to load (a missing import); recorded by autobyteus-823.

Not run:

- The **iPhone app** beyond IMP-20 (page picture: taps and drags): its keyboard and viewer journeys, which API/E2E ran before IR-003. Nothing on a **real iPhone** or with a real finger.
- With the IR-003 change on Android: **Back** in full screen and after turning the phone.
- The **Android app** beyond IMP-16's and IMP-21's keyboard steps (API/E2E's journeys), and the `android-app` tests (one comment changed).
- A **real computer** or Computer Engine, and a computer created by an agent.
- Switching to a **floating keyboard** while typing.
- A connection from **outside the home network** (AC-011).
- The `application-computers-live` suite (CFA-10, rewritten here): it needs the test engine VM, the extensions repository and a multi-GB desktop image. It type-checks.
- The **desktop Studio app** showing an application's computer (IMP-12 is the same page in the phone shell at a wide window, not Studio).
- The phone's **Computers view** in an app (rendered in Chrome by `MSP-986-10`).
- The page's and the viewer's look when the **computer itself ends** (the SDK test covers the reason reaching the page).

## Frontend Rendered-Result Check

- Affected surfaces: the application page on the phone, the phone's desktop viewer, the sample application's layout.
- References: `requirements-doc.md` UI requirements; `evidence/prototype/` pictures (the approved look).
- Existing components reviewed: the phone's Computers viewer (reused), the application host and Configure's route entry, the dictation message path.
- Rendered surface: the production phone bundle served by a test node, headless Chrome at 390×844 and 844×390 with touch, through `test:e2e:mobile-shell`.
- Inspected (screenshots read): the picture in the page; the viewer in Control; the keyboard (window shortened to 360 px); View only zoomed, with **Fit**; after ten two-finger gestures; landscape, fitted and zoomed; "This viewer is not allowed on this node"; the pairing screen after removal; the two-column page.
- Found and corrected: the screen column 0 px wide on a phone; the canvas's full size pushing the layout out; page errors on every cancelled two-finger gesture (the gesture layer read the made-up touches sent to noVNC); a removed phone left on a "not allowed" viewer. The last two are each pinned by a unit test that failed first.
- Unverified in IR-001: the apps' web views, a real soft keyboard (stood in for by a shorter window), Android's full screen in the app, the Computers view, desktop Studio.
- IR-002: Chrome (`MSP-986-11` and the other MSP-986 cases) and the Android app with Gboard on an emulator: taps and two fingers with the keyboard open, Back and Keyboard again, a tap outside the picture, turning, full screen (screenshots read). Found and corrected there: a closed keyboard came back on the next tap. Still unverified: the iPhone, a phone in the hand, desktop Studio.
- IR-003: no visual change. The page's picture on the iPhone simulator (IMP-20) and the Android viewer's keyboard (IMP-21), judged by what the elements and the screen reported, not by screenshots.
- Seen there and not part of this fix: with auto-rotate off, leaving full screen left the emulator sideways, with or without a keyboard (FU-007 in `follow-ups.md`).

## Downstream Coverage Hints / Suggested Scenarios

In order of what a user meets first:

1. Take over on a real computer in the iPhone and Android apps: pinch, tap a field, keyboard, type, press a button with the keyboard open (AC-001, 002, 005). API-08 failed here; IMP-16 covers the keyboard part on Android against a scripted screen. Scripts: design spec, "For the whole flow later".
   - iPhone with the fix: the keyboard stays open while the picture is touched and closes with the tick on its bar; a tap then must not bring it back. O-3 is CR-005 and is fixed (IR-003): drag from the picture with a real finger, then tap **Take over** once.
   - `adb emu event send` for two fingers made Gboard switch to its hardware-keyboard toolbar and Android show a stylus sheet on my emulator (IMP-16's header). Keyboard-open two-finger steps need another way of giving the touches.
2. Tap on the page's picture inside both apps (AC-004), then lock the phone for a minute and come back (AC-013). Everyday use.
3. The same over the node's Tailscale or HTTPS way (AC-011).
4. An application with the old SDK on the phone, picture and taps (AC-009): Marketing and Job Search are in this state until rebuilt.
5. Desktop Studio with `computer-desk`: the picture and View / Control as before (AC-009), because of the new box.
6. The phone's Computers view on a node with a desktop: zoom in Control, keyboard, landscape (AC-012).
7. The computer is removed, or the node restarts, while the viewer is open (AC-001, 007).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- All of "Not run" above that applies to validation.
- AC-008 (streams at a hand-over) and AC-010 (the node's log at DEBUG) are measured by API/E2E's `MSP-986-7`, run again in IMP-15.
- Release notes for delivery: after the merge this ticket releases a beta (DEC-007); the SDK's publishing follows DEC-008 as the requirements doc now records it.
