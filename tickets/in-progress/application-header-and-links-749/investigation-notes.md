# Investigation Notes

## Investigation Meta

- Package identifier: `application-header-and-links-749`
- Request / ticket: autobyteus-749 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749`
- Repository mode: `Git`; branch `codex/autobyteus-749-application-header-and-links`
- Base: `origin/personal` @ `032c69e8e1` (fetched 2026-12-07); finalization target `origin/personal`
- Bootstrap: `pnpm install --frozen-lockfile --offline` passed. `autobyteus-application-sdk-contracts` and `autobyteus-application-frontend-sdk` were built for the probes. The frontend SDK build fails until the contracts are built (build order, not a defect).
- Current solution revision ID: `SR-001`
- Authorities read (2026-12-07): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`; `TESTING.md` (isolated instances, rules); `docs/isolated-app-instances.md` (start/stop).
- Investigation status: both problems reproduced in the desktop app; one premise measured.

## Initial Request

- The founder, 2026-12-07, with three screenshots (Task context files 20.png, 21.png, 22.png): "both applications top look like they are duplicated, i guess the reason is that we have a special top row to show one control row, but that control row, make it a bit look duplicated. also what i found is that the link inside the application page itself can not be clicked, it does not open my browser, thsi makes the application itself quite limited for example lead radar".
- Constraints (Task): reproduce on an isolated instance only. Show him one recommendation for each problem before building. Do not edit the Applications Project's apps (Lead Radar, Proofline). No release. Security-relevant: keep the page isolation.

## Source Log

| ID | Date | Source / Command | Finding | How established |
| --- | --- | --- | --- | --- |
| S-01 | 2026-12-07 | Task screenshots 20.png, 21.png, 22.png | Proofline and Lead Radar each show AutoByteus's bar (icon + name, Full screen, ⋯) right above the app's own header (the same icon + name). Lead Radar's leads are underlined links (X, Hacker News) | Read |
| S-02 | 2026-12-07 | `autobyteus-web/components/applications/ApplicationIframeHost.vue:5` | `sandbox="allow-scripts allow-forms allow-modals"`: no `allow-popups`, no `allow-top-navigation` | Read |
| S-03 | 2026-12-07 | `git log -S'allow-scripts'` on that file | The sandbox came with `cd18cbb897` (2026-12-01, autobyteus-39 Round A, page isolation). Before it the iframe had no `sandbox` attribute (`git show cd18cbb897^:…`) | Read |
| S-04 | 2026-12-07 | `autobyteus-web/electron/shell/workspace-shell-window.ts:52-59`; `git show b1c89884e6:autobyteus-web/electron/main.ts:287-295` | The desktop window denies every new window (`setWindowOpenHandler` → `deny`) and blocks its own navigation (`will-navigate` prevented). The same rule exists in the oldest flattened history (2026-02-26) | Read |
| S-05 | 2026-12-07 | Lead Radar's installed package, read-only: `~/.autobyteus/server-data/application-packages/listing/autobyteus/lead-radar/applications/lead-radar/ui/app.js:1672, 1713, 1716` | Lead Radar renders its lead, company and source links as ordinary new-tab links: `<a href=… target="_blank" rel="noopener noreferrer">`. It bundles the frontend SDK (the host bootstrap channel appears in its `app.js`) and declares `frontendSdkContractVersion` "6" | Read |
| S-06 | 2026-12-07 | `autobyteus-server-ts/src/application-bundles/utils/application-manifest.ts:450-454` | The host accepts only an app whose `frontendSdkContractVersion` equals its own. Raising the version would refuse Lead Radar and Proofline until they are rebuilt | Read |
| S-07 | 2026-12-07 | `autobyteus-web/electron/extensions/externalLinkIpc.ts` | Precedent: extension pages open a link through a bridge (`openUrl`, contract §5, autobyteus-661). The main process checks the URL (https only) and calls `shell.openExternal`; the renderer bridge keeps a per-extension rate limit | Read |
| S-08 | 2026-12-07 | `autobyteus-web/utils/mobileFeatureGates.ts:16, 55` | The phone runtime does not offer Applications (`/applications` → `applicationIframe`, unsupported). There is no phone variant of either problem | Read |
| S-09 | 2026-12-07 | `components/applications/fullMode/` (`ApplicationFullModeBar.vue`, `ApplicationFullScreenControl.vue`, `ApplicationFullModeHost.vue`), `RunningApplicationRows.vue` | The bar and the Full screen control come from autobyteus-732 (first in v1.5.15-beta.12). The left navigation's running row already marks the shown app in bold | Read |

## Reproduction And Measurements

| ID | Command | Observation | Established |
| --- | --- | --- | --- |
| R1 | `pnpm --silent isolated-app start` (installed AutoByteus 1.5.15-beta.12, the founder's version, in an isolated instance with its own temp data root, `env -i`), then `node evidence/repro/header-and-links-repro.mjs <repo> <controlEndpoint> <out>`; instance stopped afterwards (`isolated-app list`: none) | **Header:** the bar reads "CP Configuration Probe" and the app's own header reads "Configuration Probe" (`r1/01-entered-two-headers.png`): the same duplication as the founder's screenshots. **New-tab link** (`target=_blank`, as Lead Radar): a real click opens nothing (no new target), and the page logs "Blocked opening 'https://example.com/lead-1' in a new window because the request was made in a sandboxed frame whose 'allow-popups' permission is not set." **Plain link** (no target): the click replaces the whole app with the linked site inside AutoByteus's main area (`r1/03-after-plain-link-click.png`). The app comes back only through Reload page | Reproduced (desktop app, beta.12) |
| P1 | `evidence/premise/main.cjs` (a bare Electron 42.11.16 window from `autobyteus-web/node_modules`, a host page with a sandboxed iframe that has `allow-popups allow-popups-to-escape-sandbox`), driven by `evidence/premise/drive.mjs` (real clicks over CDP); log `evidence/premise/electron.log` | Electron's new-window handler receives only `url, frameName, features, disposition, referrer, postBody`: **no frame and no click information**. A `window.open` from a timer, without any click, reaches the handler exactly like a click (`disposition: foreground-tab`). Electron applies no popup blocker. The handler also receives `http:`, `data:` and `about:blank` (for a `javascript:` link) requests; `file:` is refused by Chromium itself. After a click inside the iframe, the **host page** reports `navigator.userActivation.isActive === true` (activation reaches the parent page) | Measured |

Conclusions:
- **Header.** It is a host-side layout duplication: AutoByteus's bar repeats the app's icon and name above the app's own header. Nothing in the apps causes it.
- **Links, history.**
  - Desktop app: an app's links have never opened. The window has refused every new window since at least February 2026 (S-04).
  - Plain browser (remote access): new-tab links opened as a normal browser tab until 2026-12-01, when the page isolation sandbox (S-02, S-03) started to block them.
- **Links, fix premise.** Only letting new windows through the sandbox would let a page open links by itself in the desktop app (P1). A deliberate click can be checked only in the AutoByteus page: user activation reaches the parent page (P1). So the check must happen in AutoByteus's page, not in Electron's handler.

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Status |
| --- | --- | --- | --- |
| `evidence/repro/header-and-links-repro.mjs`, `evidence/repro/r1/` | Solution Designer | R1 reproduction (desktop, beta.12) | Done; the implementation starts from it (red first) |
| `evidence/premise/` | Solution Designer | P1 measurement (Electron popup handler) | Evidence |
| `evidence/mockup/mock-header.png`, `mock.mjs` | Solution Designer | Rough picture of the header recommendation: the bar's controls moved into the app's row in the left navigation (DOM rearranged on the test instance; not product code) | Shown to the founder |

## Unknowns

- U-01: What Proofline's "How we measure" is (a link inside its header). It is not needed for the recommendation: the recommendation keeps the app's header whole.

## Architecture investigation (SR-003, 2026-12-07)

| ID | Source / Command | Observation | Established |
| --- | --- | --- | --- |
| A-01 | `evidence/premise2/main.cjs` + `drive.mjs` (bare Electron 42.11.16; host page with a sandboxed iframe) | `document.documentElement.requestFullscreen()` on a click makes the Electron window full screen (`enter-html-full-screen`, `enter-full-screen`, page `fullscreenchange` true). Esc sent through CDP (`page.keyboard.press`) does **not** leave it, and the app page receives that Esc | Measured |
| A-02 | `evidence/premise2/main-send.cjs` + `drive-send.mjs`: Esc sent through Electron's native input path (`webContents.sendInputEvent`), with focus inside the sandboxed iframe | Chromium itself leaves HTML full screen (`leave-html-full-screen`, `leave-full-screen`, page `fullscreenchange` false), and the app page does not receive the Esc (`escSeen` 0). So a real Esc leaves full screen with no AutoByteus code. CDP key events bypass this browser-side handling (A-01): a probe must send Esc through `sendInputEvent` (the packaged Electron harness has the main process), not through CDP | Measured |
| A-03 | `evidence/premise2/main-setfs.cjs`: main `win.setFullScreen(false)` while in HTML full screen | Also leaves HTML full screen (page `fullscreenchange` false) | Measured |
| A-04 | `autobyteus-application-sdk-contracts/src/application-iframe-contract.ts` | The iframe contract is version "4" (channel `autobyteus.application.host`): the page sends `…ui.ready`, the host sends `…host.bootstrap`. Envelope validators check exact keys | Read |
| A-05 | `autobyteus-web/components/applications/ApplicationIframeHost.vue:91-130` | The host takes a message only from its own iframe (`event.source`), from the opaque origin, on the channel. It returns on any event name other than ready, so an AutoByteus without this change ignores a new event | Read |
| A-06 | `autobyteus-application-frontend-sdk/src/application-startup/studio-iframe-bootstrap-provider.ts`; `application-startup-types.ts:6-15` | The SDK knows its studio-iframe launch hints (application ID, iframe launch ID, host origin, parent window). The app receives `ApplicationBootstrappedContext { runtimeBootstrap, applicationClient, rootElement }` in `onBootstrapped` | Read |
| A-07 | `autobyteus-web/electron/preload.ts:111`; `electron/extensions/externalLinkIpc.ts`; `electron/application/electronApplication.ts:340` | `open-external-link` opens any URL for AutoByteus's own pages. Extension pages have their own channel with a main-side check (https only) and a log line without the URL | Read |
| A-08 | `autobyteus-web/stores/applicationHostStore.ts:54, 248-279`; `components/applications/fullMode/ApplicationFullModeHost.vue:14-84, 210-226`; `layouts/default.vue:77-83`; `stores/appLayoutStore.ts` | 732's Full screen is a layout presentation (`application_full_screen`: the aside, strip and drawer hidden), owned by the host store's `fullScreen`. The bar's and the floating control's actions are wired in the host component, which also owns the side-panel and Stop-dialog state | Read |
| A-09 | Product package `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-header-and-links-749/` (integrated `40ba3040`) | Its reference changes `RunningApplicationRows.vue` and `LeftSidebarStrip.vue`, adds `fullMode/ApplicationControlsMenu.vue` and `composables/useApplicationControls.ts`, and removes the bar and the floating control | Read |
| A-10 | `evidence/premise3/main.cjs` + `drive.mjs` (bare Electron 42; host page, visible app frame A, hidden `inert` frame B; the host decides on "frame focused + host activation", then blurs the frame) (ARCH-REV-001 AR-001) | Results (`drive.log`):<br>(1) A click on the host, then A's timer: refused (focus on the host button).<br>(2) A click on A's link: accepted.<br>(3) A's timer right after an accepted open: refused (the blur worked).<br>(5) A click on a host control that keeps focus (`mousedown` `preventDefault`), then A's timer: **accepted**.<br>(6) A click on the host, then A calls `window.focus()` and posts: **accepted**.<br>(8) Hidden `inert` B calls `window.focus()` after a host click: **accepted**.<br>So "the frame has focus" is not proof of a click in it: a page can focus itself, even hidden and `inert` | Measured |
| A-11 | `evidence/premise3/main-input.cjs` (Electron `webContents.on('input-event')`) | The main process sees each native-path mouse-down with window coordinates: a click on the host, and a `sendInputEvent` click at the frame's link point (265,18). It also sees real key presses. A Playwright CDP click aimed inside the frame produced no `input-event`, so probes must use `sendInputEvent` | Measured |
| A-12 | Probe hygiene, 2026-12-07 | The premise windows appeared on the founder's screen, and the A-11 window received three real key presses from him (`input-event` rawKeyDown). The log was deleted; only the non-keyboard lines are kept (`electron-input2-events.log`). Later probes run only in the isolated instance or the packaged harness | Observed |
| A-13 | `evidence/premise4/` (hidden Electron 42 window; input only through CDP, i.e. the browser's input routing; the app frame is out-of-process: its process ID differs from the host's) | The host page never saw the pointer over the app frame (`pointerenter` on the iframe element did not fire for clicks inside the frame); it sees its own `pointerdown` only for clicks on its own elements. All seven cases were refused by the trial rule, legitimate clicks included. So a host-side "pointer over the frame" signal does not exist (ARCH-REV-002 AR-001) | Measured |
| A-14 | `evidence/premise5/` (hidden window; with and without `allow="focus-without-user-activation 'none'"` on the iframe) | The permissions policy does not stop the sandboxed frame from focusing itself without its own activation (focused in both). A host `window.open('about:blank')` that the main process denies **does consume** the host's activation (`before: true`, `after: false`). So one open per click can be enforced on desktop by consumption | Measured |
| A-15 | A-10, A-11, A-13, A-14 together, with the review's reading of A-11 (a CDP click inside the frame did not reach `input-event`, so real clicks there likely do not either) | No signal was found, in AutoByteus's page or in the Electron main process, that a page cannot fake and that ties an activation to a click inside that app's frame rather than anywhere in AutoByteus. What can be enforced: AutoByteus's own activation (any recent click or key press in its window), the request from the app on screen, no panel, menu or dialog open, an ordinary web address that is not AutoByteus's, and one open per click (consumption). This makes it a decision for the founder (Requirement Gap, REQ-004) | Concluded |
