# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-010` (link trust forgotten by the catalog transition owner, CRR-005 CR-004); earlier `SR-009` (adds FU-749-02 to this ticket, REQ-008; earlier: SR-008 answered ARCH-REV-003). Before it, SR-007. SR-004 answered ARCH-REV-001. SR-007 answers ARCH-REV-002 through the founder's decisions DEC-003 (SR-005, SR-006) and the Product Team's link box. The link part below is rewritten as SR-007; the SR-004 click gate is withdrawn.
- Approved requirements baseline: `requirements-doc.md` at SR-002 (Approved).
  - The founder decided DEC-001 through the Product Team's design and DEC-002 directly.
  - The Solution Designer approved the reconciled requirements within that direction.
- Behavior-defining supplements, both Product-owned and founder-approved:
  - part 1, the header: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-header-and-links-749/ui-ux-spec.md`, VIS-001…VIS-020 (integrated `40ba3040`; consistency passed at `8aaa7c7f`);
  - part 2, the link box and the Links section: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-link-confirmation-749/ui-ux-spec.md`, VIS-021…VIS-030 (consistency passed at `d09248d0`; integrated on `personal` @ `ff58c087`). The reference's message name and its localStorage trust are mocks (its spec); the contract below is authoritative.
- User approval of the design: `Obtained` for both visible designs (the Task's condition). The technical design realizes them with no further product decision.
- Design status: `Ready`
- Canonical investigation-notes path: `investigation-notes.md` (S-01…S-09, R1, P1, A-01…A-12)
- Authorities read: `references/architecture-design.md` and `references/design-principles.md` (this conversation); `DESIGN.md` (repository root); `autobyteus-server-ts/docs/design/node_access_model.md` (NA-7, application pages).
- Project design-principle conflicts: none.

## Current-State Read

- **Header.**
  - The entered application is shown by `ApplicationFullModeHost.vue` in the default layout's `<main>`, under `ApplicationFullModeBar.vue`.
  - Full screen is a layout presentation (`appLayoutStore` `application_full_screen` hides the aside, strip and drawer) with `ApplicationFullScreenControl.vue` floating top-right (A-08).
  - The bar's and the control's actions (Agent activity, Configure, Reload page, Stop, Full screen, Back) are wired in the host component, which also holds the side-panel and Stop-dialog state.
  - The running rows (`RunningApplicationRows.vue`) and the strip (`LeftSidebarStrip.vue`) only enter an app.
- **Links.**
  - The app page runs in a sandboxed iframe without `allow-popups` (S-02), so a new-tab link is refused in the page (R1).
  - A plain link navigates the iframe itself to the outside site (R1).
  - The desktop window denies every new window (S-04).
  - The host and the page talk through the iframe contract "4": ready, then bootstrap (A-04…A-06).
  - Extension pages open links through a bridge with a main-side check (A-07).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`.
  - About 20 files across the web shell (navigation rows, strip, host, store, a menu, a composable, Full screen), the SDK contracts, the frontend SDK, the web iframe host, and the Electron preload and main.
  - Each change sits inside an existing owner. SR-007 adds a small server part: link trust T, its REST routes, and forgetting on package removal, about 6 more files.
- Architectural risk: `High`.
  - A new message from untrusted application content crosses into AutoByteus and the desktop main process, and ends in the operating system opening a URL: a security boundary.
  - The Application SDK contract grows. It is published separately, and Lead Radar and Proofline depend on it.
  - The removal of 732's bar and floating control changes approved surfaces.
- Escalation trigger:
  - a real Esc that does not leave the desktop full screen (A-02 measured the native path);
  - an app whose own link handling conflicts with the SDK's routing;
  - a need for a host reply to the page.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| R1 | `evidence/repro/` | Both problems; plain link takes over the app frame | Route new-tab and plain outside links |
| P1 | `evidence/premise/` | Electron's new-window handler has no click or frame information; activation reaches the parent page | No `allow-popups`; the host checks activation |
| A-01…A-03 | `evidence/premise2/` | Full screen is the window's full screen; a real (native-path) Esc leaves it without AutoByteus code; CDP keys bypass this | Full screen via `requestFullscreen`; no Esc code in main; probes use `sendInputEvent` |
| A-04…A-06 | contracts, host, SDK | Additive event within contract "4" is ignored by older hosts | No contract version change |
| A-07 | `externalLinkIpc.ts` | Main-side link channel with a check and a URL-free log line | Same shape for applications |
| A-08, A-09 | shell code; Product reference | Where the controls and Full screen live today and in the reference | File mapping |

## Intended Change

- **Header:** remove AutoByteus's bar and floating control; put the controls in the shown application's navigation row and strip tile; make Full screen the window's own full screen, left with Esc.
- **Links:** the SDK hands a click on an outside web link (and an app's own `openExternalLink` call) to AutoByteus. AutoByteus checks it and opens it in the user's default browser, or in a new browser tab through remote access. The sandbox stays unchanged.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002 (with REQ-006, REQ-007: the link box, the Links section, and link trust on the node).
  - Web: navigation rows, strip, the entered-app host, the host store, the controls menu and composable, Full screen and its desktop Esc note, the iframe host's new event, the link opener, labels en/zh-CN.
  - Electron: preload and one main-side link channel.
  - SDK: one contract event (`autobyteus-application-sdk-contracts`), link routing and `openExternalLink` (`autobyteus-application-frontend-sdk`).
  - Docs: `docs/custom-application-development.md`, `autobyteus-web/docs/application-bundle-iframe-contract.md`, `autobyteus-web/docs/applications.md`.
- Derived consumers: the iframe contract's validators (host, SDK, both in this change); the devkit's standalone host (no change: standalone pages open links natively); the SDK packed check (`application-sdk:verify-packed`) covers the new exports.
- Deliberately left alone:
  - the iframe sandbox attribute;
  - the desktop window's deny-all new-window rule;
  - AutoByteus's own `open-external-link` channel;
  - extension links;
  - the applications themselves (FU-749-01);
  - the rest of the server (only link trust T is added, SR-007).
- Follow-ups: FU-749-01 (rebuild Lead Radar and Proofline with the new SDK).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior | Requirement / AC | Trigger | Existing (evidence) | Change | Target path / spine |
| --- | --- | --- | --- | --- | --- |
| BEH-001 | REQ-001, REQ-002; AC-001, AC-002 | Enter, ⋯, Full screen, Esc | Bar and floating control (A-08) | Controls in the row and the strip tile; window full screen | DS-001, DS-002 |
| BEH-002, BEH-003 | REQ-003, REQ-005; AC-003, AC-005 | Click on an outside link; `openExternalLink` | Blocked or takeover (R1) | Routed to the browser | DS-003 |
| BEH-004 | REQ-004; AC-004 | Page opens without a click, other scheme, AutoByteus's address, repeat | Nothing opens | Refused by the host, and the main process re-checks the scheme | DS-003 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| Product package (`tickets/done/application-header-and-links-749/`, `40ba3040`) | Normative UI | REQ-001, REQ-002 | Every visible detail, the Menu Items By State table, the Esc note | Approved |
| `evidence/repro/header-and-links-repro.mjs` | Reproduction | R1 | Red start for the probe | Evidence |
| `evidence/premise/`, `evidence/premise2/` | Measurements | P1, A-01…A-03 | Design premises | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change` (header) plus `Feature` (links).
- Current design issue found: `Yes`.
  - The controls' actions and the side-panel and Stop-dialog state live inside the host component, so a menu outside it (the navigation) cannot reach them. The design moves that state to the host store, which already owns the shown app, Full screen and Stop.
  - Links had no owner at all: a capability gap, not a defect.
- Structural triggers:
  - **Data contract:** one new iframe event (Data Contract below).
  - **Several kinds or forms:**
    - Links come as a new-tab link, a plain link, a middle or modifier click, or `openExternalLink` from code; all four use one SDK router and one host check.
    - Opening goes to the desktop or to a browser; one opener chooses.
    - The controls appear in the row and in the strip; one composable gives both the same items per state.
  - **Repeated coordination:** "which items does the menu show in this state" is needed by two menus; one owner (`useApplicationControls`).
  - **Capability-area reuse:** the main-side channel follows `externalLinkIpc.ts`; the host check follows the extension bridge's rate limit.
  - **Behavior by absence:** refusals are explicit checks with their own result (scheme, origin, activation, rate). Nothing is refused merely because a lookup finds nothing.
  - **Hidden dependency:** none added. The opener receives the bound node origins from `windowNodeContextStore` through the store it is called from.
- Deliberate deviations: none.
- Root cause classification: `Boundary Or Ownership Issue` (action state owned by one component), plus a missing capability.
- Refactor needed now: `Yes`. The side-panel and Stop-dialog state move into `applicationHostStore`, and the bar and floating control are removed.

## Terminology

- **Outside link:** an `http:`/`https:` URL that does not lie under the application page's own path (`/application-pages/<id>/<token>/`). Links under that path are the app's own pages and stay inside it.
- **Controls menu:** the ⋯ menu of the shown application's row, or of its strip tile.
- No project glossary entry is needed beyond "Full screen" (already in `GLOSSARY.md` from 732; its meaning becomes the window's full screen).

## Legacy Removal Policy (Mandatory)

- Obsolete: `ApplicationFullModeBar.vue`, `ApplicationFullScreenControl.vue`, the `application_full_screen` layout presentation's floating control wiring, the "Back to AutoByteus", "Exit full screen", "More" and "More for {{name}}" strings.
- Compatibility paths kept: `None`. Older SDK apps keep working without any host branch: they simply never send the new event.

## Link Opening Rules (SR-007; replaces SR-004's click gate)

**Why the gate is withdrawn.** No signal was found, in AutoByteus's page or in the desktop's main process, that a page cannot fake and that ties a click to that app's frame (A-10, A-13…A-15; ARCH-REV-002 AR-001). The founder decided instead (DEC-003, b'): AutoByteus asks in a box of its own, and the user may trust an app with "Don't ask again".

**Every request** (L from the shown app) is refused, with no box and nothing opening, when any of these holds:
- a ⋯ or strip menu, a side panel, the Stop question, the narrow drawer or another link box is open;
- the request is not from the shown application's frame, or that application is not running;
- the address is not `http:`/`https:`, or its origin is the window's or the bound node's;
- AutoByteus's page has no transient activation (no recent click or key press in the window).

These are the Product spec's refusals.

**Then, for an application that asks** (the default):
- AutoByteus shows the box (Product spec).
- **Open** is a click or Enter on AutoByteus's own element, so the page cannot press it. That click is the proof the founder wanted.
- Opening: desktop through `application-page:open-url`; browser through `window.open(url, "_blank", "noopener,noreferrer")` from the Open click.
- "Don't ask again" is stored only with Open.

**For an application the user trusted:**
- The request opens at once under the rules above. This is the bounded residual the founder accepted for trusted apps (DEC-003): a page written to misbehave can use a click elsewhere in AutoByteus.
- One open per click: AutoByteus consumes its activation on each open. In a browser, `window.open` does that; in the desktop app, a `window.open("about:blank")` that the main process denies consumes it (measured, A-14). The second request for the same click is therefore refused.

**Esc:**
- With the box open, Esc cancels.
- In Full screen, Esc is the screen's (A-02): it leaves Full screen, and the host cancels an open box when full screen ends (Product spec).

**A page cannot keep the box up (SR-008, ARCH-REV-003 AR-007).**
- After a Cancel or Esc in the box for application X, X's requests are refused silently for 3 s (the extension bridge's interval).
- After two Cancels in a row for X in one visit, X's requests are refused silently for the rest of that visit. The visit ends when the user leaves the app or enters it again; an Open in between resets the count.
- So a page that posts L in a loop gets at most two boxes per visit, and the navigation and Stop stay reachable.
- There is no visible element. It is one more refusal beside the Product spec's Refused table, which it does not contradict.

**A page cannot press Open (SR-008, AR-006).** As browsers do for their own permission prompts, the box's Open (and Enter) ignores input for 500 ms after the box appears, and ignores a key whose keydown began before the box was shown. A page therefore cannot time the user's Enter, or lure a double-click at the box's position. There is no visual change; an inactive look in those 500 ms would be the Product Team's call, and none is asked.

**Order (SR-008):** for a trusted app, the activation is consumed before the L-IPC call.

**New decisions of this design:**
- the box is the click proof;
- one open per click by consumption;
- the 3 s quiet period and the two-Cancels rule;
- the 500 ms input guard;
- the request carries no timing.

## Owner-Only Application Actions (SR-009, FU-749-02, REQ-008)

- **Owner:** `autobyteus-server-ts/src/api/security/node-route-permissions.ts`, the one place that decides route access (NA-7).
- **Change:** a method-aware owner rule for the application actions. The rule matches the registered route pattern, as the file's `RouteRequest.route` already does:
  - `POST` `/rest/applications/:applicationId/backend/ensure-ready`, `…/backend/stop`, `…/backend/reload`;
  - `PUT` `/rest/applications/:applicationId/configuration`;
  - `PUT` and `DELETE` `/rest/applications/:applicationId/execution-resource-configurations/:slotKey`;
  - `/rest/applications/:applicationId/link-settings` (already owner-only, SR-007).
- **Left open to phones:** the reads (`GET` status, page, configuration, execution resources) and the `POST …/selection-preview`, a preview that writes nothing. A read gives a phone nothing to start or change.
- **No phone flow breaks:** the phone runtime refuses `/applications` and desktop settings (`mobileFeatureGates.ts:55, 64`), and the phone apps do not call these routes (search).
- **Not in scope:** the Applications on/off setting (`setApplicationsEnabled`, GraphQL), a node setting for autobyteus-441.
- **Docs:** `autobyteus-server-ts/docs/design/node_access_model.md`: NA-7's owner actions add "starting, stopping, reloading and configuring applications, and their link trust". A scenario row next to NAS-60/61 covers a phone refused with `NODE_ROUTE_NOT_PERMITTED` on these routes.
- **Tests:** route-permission unit tests for each route and method, phone refused, owner allowed, plus the reads still open to phones.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: `autobyteus-application-sdk-contracts/src/application-iframe-contract.ts`; documented in `autobyteus-web/docs/application-bundle-iframe-contract.md`.

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| **L. Open link** `autobyteus.application.ui.open-link` (contract "4", channel `autobyteus.application.host`) | page → host (`postMessage` to the parent, target the launch's host origin) | `applicationId` | The app the page belongs to | SDK (from its launch hints) | Host: must equal its descriptor's |
| | | `iframeLaunchId` | The page launch | SDK | Host: must equal its descriptor's (a stale page is ignored) |
| | | `url` | The absolute URL to open | SDK (the clicked link resolved against the page, or `openExternalLink`'s argument) | Host check, then the opener |
| **L-IPC** `application-page:open-url` (SR-007) | host renderer → Electron main | `{ applicationId, url }` | Open in the default browser | `applicationExternalLinkOpener` (desktop) | Main: the `http:`/`https:` check, `shell.openExternal`; the log line "Applications: opened/refused a link for <applicationId>" never carries the URL |
| **T. Link trust** (SR-007) | table `__autobyteus_application_link_trust(application_id TEXT PRIMARY KEY)` in `applications/_global/db/orchestration.sqlite` | `application_id` | The user chose "Don't ask again" for this application; its links open without the box | `ApplicationLinkTrustService.trust` (Open with the box ticked); `.ask` (the Links switch on) removes the row; package removal removes the rows of its applications | `applicationExternalLinkOpener` (box or direct); the Links section's switch |
| **T-API** (SR-007) | `GET /rest/applications/:applicationId/link-settings` → `{ askBeforeOpening: boolean }`; `PUT` same path with `{ askBeforeOpening }` | `askBeforeOpening` | false = trusted (a row in T) | Web: the box (when ticked) and the Links switch | Web: the opener, the Links section |
| **Startup context** | SDK → app | `openExternalLink(url: string): void` | Open a link from the app's own code on a click | SDK | The app |

- Identities: the event is accepted only from the host's own iframe (`event.source`), with the opaque origin and the matching application and launch IDs, as the ready event is (A-05).
- T has no application-storage dependency (the global database), so it is not held while application storage is held (732, AR-013).
- No reply message: the host's decision is not returned to the page. Nothing in an app would read it, and a reply would tell an untrusted page what the host allows.
- Examples:
  - `{"channel":"autobyteus.application.host","contractVersion":"4","eventName":"autobyteus.application.ui.open-link","payload":{"applicationId":"bundle-app__…","iframeLaunchId":"l-7f…","url":"https://x.com/mattshumer_/status/…"}}`
  - L-IPC: `{"applicationId":"bundle-app__…","url":"https://news.ycombinator.com/item?id=…"}`

### Data Contract Validation

| Scenario | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-002 new-tab link, desktop, app asks | Click → SDK router → L → host refusal checks pass → box → Open → L-IPC → main scheme check → `shell.openExternal` | L, T | default browser tab | Yes |
| SCN-002 browser, app asks | … box → Open → `window.open(url, "_blank", "noopener,noreferrer")` from the Open click | L, T | new tab | Yes |
| SCN-002 trusted app (SR-007) | … host refusal checks pass, app in T → consume activation → open (desktop L-IPC; browser `window.open`) | L, T | browser | Yes |
| SCN-003 plain link | As SCN-002; the page does not navigate (`preventDefault`) | L | — | Yes |
| AC-006 Don't ask again | Box: tick, Open → `PUT link-settings {askBeforeOpening:false}` → T row; next link opens directly; Links switch on → `PUT {true}` → row removed → box again | T | T | Yes |
| In-app link | A link under the page's own path | — | — (the page navigates within itself) | Yes |
| SCN-004 timer | A request with no recent click or key press in the window | L | — refused, no box | Yes |
| SCN-004 panel or menu open | A request while a menu, panel, the Stop question, the drawer or a box is open | L | — refused | Yes |
| SCN-004 hidden page | A kept page posts L | L | — refused (not the shown frame) | Yes |
| SCN-004 scheme / AutoByteus address | `mailto:`, `file:`, `javascript:`, `data:`; the window's or node's origin | L | — refused (and main re-checks the scheme) | Yes |
| SCN-004 repeat, trusted app | A second request for the same click | L | — refused: the activation was consumed (A-14) | Yes |
| SCN-004 untrusted app, click elsewhere | The page uses a click on AutoByteus's navigation | L | A box appears; nothing opens without Open | Yes |
| Package removed | Remove the package of a trusted app | T | rows of its applications deleted | Yes |
| AC-005 old SDK | The page never sends L | — | — (links blocked as today) | Yes |
| Older AutoByteus + new SDK | The host ignores the unknown event (A-05) | — | — (as today) | Yes |

- Checks run: P1 (activation reaches the parent page; Electron cannot gate popups) and A-05 (older host ignores unknown events). Implementation proves the rest in tests.
- Contract changes the validation caused: no reply message; no `allow-popups`.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

`Not Affected` for existing data. Full screen is per visit, and the controls read existing state. SR-007 adds one new table, T (link trust), created empty with `CREATE TABLE IF NOT EXISTS` in the global database: no existing data, so no migration; an absent row means "ask", the default the founder chose.

## Data-Flow Spine Inventory

| Spine | Scope | Behavior | Start | End | Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-001 | ⋯ on the row or the strip tile | Action done (panel, reload, stop dialog, Full screen) | `useApplicationControls` → `applicationHostStore` | One menu, two places |
| DS-002 | Primary | BEH-001 | Menu → Full screen | Window full screen; Esc back | `applicationHostStore` with `applicationFullScreen` | The screen's own full screen |
| DS-003 | Primary | BEH-002…004 | Click in the page | Default browser / new tab, or refusal | SDK router → host iframe → `applicationExternalLinkOpener` → (desktop) main | Untrusted content to the OS |

## Primary Execution Spine(s)

- DS-001: `RunningApplicationRows ⋯ / LeftSidebarStrip tile → ApplicationControlsMenu (items from useApplicationControls(appId)) → useApplicationControls.run(action) → applicationHostStore (openPanel / reloadPage / requestStop / enterFullScreen) → ApplicationFullModeHost renders the panel or the Stop dialog`
- DS-002: `menu Full screen → applicationHostStore.enterFullScreen() → applicationFullScreen.request() (document.documentElement.requestFullscreen) → fullscreenchange(true) → store fullScreen=true → appLayoutStore 'application_full_screen' (aside, strip, drawer hidden) → [desktop] ApplicationFullScreenEscNote 3 s` / `Esc (the browser or Chromium in Electron, A-02) → fullscreenchange(false) → store fullScreen=false → presentation 'standard' → focus to the row's ⋯ or the strip tile`. The store also ends full screen when the shown application changes or is stopped (732 per-visit rule), through `applicationFullScreen.exit()`.
- DS-003: `click / auxclick on <a> in the page (SDK listener on window, bubble phase, skipped when defaultPrevented, or a download link) → outside http(s) URL? → preventDefault → postMessage L to the parent → ApplicationIframeHost (source, origin, channel, version "4", IDs) → emit openLink(url) → ApplicationSurface → applicationExternalLinkOpener.request({ applicationId, url }) → refusal checks (Link Opening Rules) → T (GET link-settings) → [asks] ApplicationLinkConfirm → Open (and "Don't ask again" → PUT link-settings) | [trusted] consume activation → open: [desktop] electronAPI.openApplicationLink → main 'application-page:open-url' → scheme check → shell.openExternal | [browser] window.open(url, '_blank', 'noopener,noreferrer')` (SR-007)

## Spine Narratives (Mandatory)

| Spine | Narrative | Owner | Off-spine |
| --- | --- | --- | --- |
| DS-001 | Both menus show the same items for the app's state (spec "Menu Items By State"). Choosing one runs the store's action; the host component renders the result, as before | `useApplicationControls` | Labels |
| DS-002 | Full screen asks the screen for full screen on the menu click (a user gesture). The store follows the document's `fullscreenchange`, so Esc, the browser's own controls, or leaving the app all end it the same way. In the desktop app, a note says how to leave, for 3 s | `applicationHostStore` | `applicationFullScreen` (DOM wrapper), Esc note |
| DS-003 | The page never opens anything itself (SR-007). The SDK turns a click into a request, and AutoByteus first refuses what may never open (Link Opening Rules). For an app that asks, AutoByteus's own box decides: nothing opens without its Open. For a trusted app, it opens at once, one per click. The desktop main process checks the scheme again before the OS opens the URL | `applicationExternalLinkOpener` | SDK router; `ApplicationLinkConfirm`; link trust (T); main channel |

## Ownership Map

- **SDK link router** (`autobyteus-application-frontend-sdk/src/application-external-links.ts`, new):
  - in studio-iframe mode only, after bootstrap, it routes outside-link clicks and provides `openExternalLink` to the startup context;
  - in standalone mode, `openExternalLink` is `window.open(url, "_blank", "noopener,noreferrer")` and clicks are untouched.
- **`ApplicationIframeHost.vue`:** accepts L with the ready event's checks and emits `openLink`.
- **`applicationExternalLinkOpener`** (`autobyteus-web/utils/application/applicationExternalLinkOpener.ts`, new; SR-007) owns the Link Opening Rules: the refusals, then box or direct, then the desktop/browser choice and the activation consumption. It holds the one pending box request at a time.
- **`ApplicationLinkConfirm.vue`** (`components/applications/fullMode/`, new) renders the Product box. It owns nothing but its form; Open and Cancel resolve the opener's pending request. The host cancels it when Full screen ends, as the Product spec says.
- **`ApplicationLinksSection.vue`** (`components/applications/setup/`, new) is the Links section with "Ask before opening", in Configure and on the application page. It is shown for every application and saves at once through T-API.
- **Link trust, server** (SR-007): `ApplicationLinkTrustStore` (`application-orchestration/stores/application-link-trust-store.ts`, new) owns table T in the global database; `ApplicationLinkTrustService` (`application-orchestration/services/application-link-trust-service.ts`, new) offers `isTrusted`, `trust`, `ask` and `forgetApplications(ids)`. The REST routes `link-settings` (in `api/rest/application-availability.ts`, beside the 732 Enter/Stop routes) call it. **(SR-010, CRR-005 CR-004)** Forgetting belongs to `ApplicationCatalogTransitionService`, the owner of what happens to applications that leave the catalog. It receives a narrow `Pick<ApplicationLinkTrustService, "forgetApplications">` and calls it with `committedPlan.goneApplicationIds` after each committed catalog mutation, next to `configuration.removeSecretsOfGoneApplications` (`application-catalog-transition-service.ts:92, 149`), the same precedent. A failure there is logged and never thrown after the commit, as with the secrets. `application-packages` does not import `application-orchestration` beyond its one allowed seam: the repository's architecture test AFB-003 (`tests/architecture/application-framework-boundaries.test.ts`). The command service's `linkTrust` and the packages composition's input for it go away. An update that drops an application forgets its trust too, as removal does (REQ-007). These are owner routes (Node Access NA-7); the phone has no Applications. (SR-008) Implementation lists `link-settings` in `api/security/node-route-permissions.ts` as owner-only, so a phone credential cannot change trust, and checks how the 732 application routes are listed there.
- **Electron main** (`electron/extensions/externalLinkIpc.ts`, renamed `electron/links/externalLinkIpc.ts`: it now owns three link channels, so "extensions" no longer names it): the `application-page:open-url` handler re-checks the scheme, opens, and logs without the URL.
- **`applicationHostStore`** additionally owns the open side panel (`activity` | `configure` | null) and the Stop request (moved from `ApplicationFullModeHost`), and Full screen through `applicationFullScreen`.
- **`useApplicationControls(applicationId)`** (`composables/useApplicationControls.ts`, new) owns the items per state and runs them. It is used by the row and the strip, two consumers with one rule (Principle 13).
- **`applicationFullScreen`** (`utils/application/applicationFullScreen.ts`, new) wraps `requestFullscreen`, `exitFullscreen` and `fullscreenchange`, so the store stays testable without the DOM.

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade | Behind | Why | Must not own |
| --- | --- | --- | --- |
| preload `openApplicationLink(applicationId, url)` | main channel | Electron bridge | Checks beyond the bridge |
| SDK `openExternalLink` on the startup context | SDK router | The app's API | Host decisions |

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced by | Notes |
| --- | --- | --- | --- |
| `ApplicationFullModeBar.vue` and its tests | No row (REQ-001) | Row ⋯ and strip tile | — |
| `ApplicationFullScreenControl.vue` and its tests | Nothing over the page | Window full screen; Esc | — |
| Host component's `onFullScreenAction`, bar wiring, local side-panel and Stop-dialog state | Moved | `applicationHostStore`, `useApplicationControls` | — |
| Strings "Back to AutoByteus", "Exit full screen", "More", "More for {{name}}" (en, zh-CN) | No control uses them (spec) | — | Unused-key check over the touched catalogs |
| Couldn't-start copy "…Try again, or go back to AutoByteus." | Spec copy change | "Nothing was changed. Check its setup, then try again." + Configure | — |

## Return Or Event Spine(s) (If Applicable)

`document fullscreenchange → applicationFullScreen listener → applicationHostStore.fullScreen → appLayoutStore presentation → focus restore`. The window's own full screen is the source of truth, so the store never assumes a state the screen does not have.

## Bounded Local / Internal Spines (If Applicable)

**SDK router decision:**
1. Find the closest `a[href]` of a primary click, or a middle click (`auxclick`, button 1).
2. Skip it when the event is `defaultPrevented` or the link has a `download` attribute.
3. Resolve the URL against `document.baseURI`. Skip it when it is not `http:`/`https:`, or when it lies under the page's own path.
4. Otherwise call `preventDefault` and post L.

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| Desktop Esc note (`ApplicationFullScreenEscNote.vue`) | DS-002 | Host | Spec VIS-020: 3 s, `role="status"`, no pointer events, desktop only |
| Labels en/zh-CN | DS-001, DS-002 | Menus | Spec copy |
| Main log line | DS-003 | Main | "Applications: opened/refused a link for <applicationId>", never the URL (as extensions) |

## Ownership Boundaries

- Untrusted content (the page) can only ask. AutoByteus's renderer decides, and the main process opens only what passes its own scheme check.
- The navigation components never call host-component internals: they use the composable over the store.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden bypass |
| --- | --- | --- | --- |
| `applicationExternalLinkOpener` | checks, desktop/browser choice | `ApplicationSurface` (from the iframe host) | Calling `electronAPI.openApplicationLink` or `window.open` for app links elsewhere |
| `useApplicationControls` | items per state, actions | Row, strip | Menus reading launch states themselves |
| `applicationHostStore` | Full screen, panels, Stop request | Composable, host component | Components calling `requestFullscreen` directly |

## Dependency Rules

- `components → composables → stores → utils`.
- `ApplicationIframeHost` emits; the surface calls the opener, which uses `windowNodeContextStore` (bound endpoints) and `electronAPI`.
- The SDK depends only on the contracts package.
- Main depends on `shell`.
- Forbidden:
  - the sandbox gaining `allow-popups` or `allow-top-navigation`;
  - main opening a URL without the scheme check;
  - the page's request reaching main without the renderer check.
- Collaborators come through constructors or function arguments: the opener takes `{ isDesktop, openInDesktop, openInBrowser, nodeOrigins, now }`, created in the surface from the stores. Process-wide lookups added: none.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| iframe event L | one page launch | ask to open a URL | applicationId + iframeLaunchId (+ source window) |
| `application-page:open-url` | one application | open in the default browser | applicationId |
| SDK `openExternalLink(url)` | the running app | ask to open | implicit (the page) |
| `useApplicationControls(applicationId)` | one application | items and actions | applicationId |

## Interface Boundary Check

Each interface has one subject and an explicit identity; ambiguous selector risk is low. The preload wrapper only bridges the Electron process boundary, which is a real boundary (not an empty layer).

## Main Domain Subject Naming Check

| Name | Note |
| --- | --- |
| `open-link` (event), `openExternalLink` (SDK), `application-page:open-url` (IPC) | Each follows its neighbors' naming in its own contract: `ui.ready` events; `openUrl` for extensions over `extension-page:open-url` |
| `applicationExternalLinkOpener` | Says what it does |
| "Full screen" | Now the window's full screen, the product meaning |

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision |
| --- | --- | --- |
| Main-side link opening | `externalLinkIpc.ts` | Extend (third channel); file moved to `electron/links/` |
| Rate limit | Extension bridge pattern | Reuse the rule (1 per second) |
| Menu style | 732 bar menu | Reuse (spec) |
| Activity, Configure panels, Stop dialog | 732 | Reuse, now opened through the store |

## Subsystem / Capability-Area Allocation

| Area | Owns | Decision |
| --- | --- | --- |
| `autobyteus-application-sdk-contracts` | Event L, validators, factory | Extend |
| `autobyteus-application-frontend-sdk` | Link router, `openExternalLink` | Extend |
| `autobyteus-web` components, stores, composables, utils | Controls, Full screen, opener | Extend |
| `autobyteus-web/electron` | Main channel, preload | Extend |

## Final File Responsibility Mapping

| File | Kind | Concern |
| --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/application-iframe-contract.ts` | Modify | `APPLICATION_IFRAME_OPEN_LINK_EVENT`, payload type, `createApplicationOpenLinkEnvelope`, `isApplicationOpenLinkEnvelope` |
| `autobyteus-application-frontend-sdk/src/application-external-links.ts` | Add | Router and `openExternalLink` |
| `autobyteus-application-frontend-sdk/src/application-startup/application-startup-types.ts`, `application-startup-coordinator.ts` (or the studio provider) | Modify | Context `openExternalLink`; install the router in studio mode after bootstrap |
| `autobyteus-application-frontend-sdk/src/index.ts` | Modify | Exports |
| `autobyteus-web/components/applications/ApplicationIframeHost.vue` | Modify | Accept L, emit `openLink` |
| `autobyteus-web/components/applications/ApplicationSurface.vue` | Modify | Call the opener |
| `autobyteus-web/utils/application/applicationExternalLinkOpener.ts` | Add | Checks and opening |
| `autobyteus-web/electron/links/externalLinkIpc.ts` (moved from `electron/extensions/`) | Move, Modify | Third channel |
| `autobyteus-web/components/applications/fullMode/ApplicationLinkConfirm.vue` | Add | The link box (SR-007) |
| `autobyteus-web/components/applications/setup/ApplicationLinksSection.vue`; `ApplicationLaunchSetupPanel.vue` | Add; Modify | Links section after Settings (SR-007) |
| `autobyteus-server-ts/src/application-orchestration/stores/application-link-trust-store.ts`, `services/application-link-trust-service.ts` | Add | Table T and its owner (SR-007) |
| `autobyteus-server-ts/src/application-storage/stores/application-global-platform-state-store.ts` | Modify | Creates table T |
| `autobyteus-server-ts/src/api/rest/application-availability.ts` | Modify | `link-settings` GET/PUT |
| `autobyteus-server-ts/src/application-orchestration/services/application-catalog-transition-service.ts` | Modify | Forget trust of gone applications after each commit (SR-010) |
| `autobyteus-server-ts/src/application-platform/runtime/build-application-platform-runtime.ts` (where the catalog transition service is built) | Modify | Wires the trust service into the transition owner (SR-010) |
| `autobyteus-server-ts/src/application-packages/services/application-package-command-service.ts`, the packages composition, `build-studio-server.ts`, the runtime's `hostManagement` input | Modify (removal, SR-010, ARCH-REV-006 AR-008) | Remove the SR-007 `linkTrust` dependency, its import and its wiring (the command service no longer forgets trust) |
| `autobyteus-web/electron/preload.ts`, `electron/types.d.ts`, `electron/application/electronApplication.ts` | Modify | Bridge, types, registration import path |
| `autobyteus-web/stores/applicationHostStore.ts` | Modify | Panels, Stop request, Full screen via the util |
| `autobyteus-web/utils/application/applicationFullScreen.ts` | Add | DOM full screen wrapper |
| `autobyteus-web/composables/useApplicationControls.ts` | Add | Items per state, actions |
| `autobyteus-web/components/applications/fullMode/ApplicationControlsMenu.vue` | Add | The menu (row and strip variants) |
| `autobyteus-web/components/applications/fullMode/ApplicationFullScreenEscNote.vue` | Add | Desktop note |
| `autobyteus-web/components/applications/RunningApplicationRows.vue` | Modify | ⋯ on the shown row, dot states, status text |
| `autobyteus-web/components/layout/LeftSidebarStrip.vue` | Modify | Shown app's tile |
| `autobyteus-web/components/applications/fullMode/ApplicationFullModeHost.vue` | Modify | No bar; panels and dialog from the store; couldn't-start card copy and Configure |
| `autobyteus-web/components/applications/fullMode/ApplicationFullModeBar.vue`, `ApplicationFullScreenControl.vue` | Remove | — |
| `autobyteus-web/localization/messages/{en,zh-CN}/applications.ts` | Modify | Spec labels |
| Docs (three files above), `GLOSSARY.md` ("Full screen", "outside link") | Modify | — |

## Applied Patterns (If Any)

A thin bridge (preload) over a checked main channel, as for extensions.

## Target Subsystem / Folder / File Mapping

As the file map above. `electron/links/` is created for the link openers, because the file no longer belongs to extensions alone.

## Folder Boundary Check

Every file lives with its owner (web utils, composables, Electron, SDK packages); the over-split risk is low.

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good | Avoided |
| --- | --- | --- |
| Links | SDK posts L; host checks; main checks again | `sandbox="… allow-popups"` plus a main-side `setWindowOpenHandler` that opens URLs (P1: no click information) |
| Full screen | `document.documentElement.requestFullscreen()` on the menu click; follow `fullscreenchange` | A store flag that hides the layout without the screen's full screen, or an AutoByteus Esc key handler (A-02: Chromium handles it) |
| Menus | `useApplicationControls(appId).items` used by both menus | Two menus each deciding items |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why | Decision |
| --- | --- | --- |
| Bump the iframe contract version | Mark the new event | Rejected: the host refuses other versions, so Lead Radar and Proofline would stop loading (S-06, REQ-005). The event is additive; older hosts ignore it (A-05) |
| Keep the bar for older layouts | Familiar | Rejected (founder) |

## Change / Refactor Sequence

1. **Red first.** (SR-007)
   - Opener tests:
     - each refusal of the Link Opening Rules;
     - box versus trusted;
     - consumption (a second request for one click refused);
     - the box cancelled by the end of full screen;
     - (SR-008) a looping page: Cancel, then no box for 3 s; two Cancels, then none for the visit; the navigation reachable;
     - the Open guard: input within 500 ms, and a key pressed before the box appeared.
   - Server tests: T and its REST routes; forgetting on package removal.
   - Web tests: the box (copy, keyboard, "Don't ask again" only with Open) and the Links section.
   - Contracts: unit tests of L.
   - SDK: router tests, covering a new-tab link, a plain link, an in-app link, a `download` link, a non-web scheme, `defaultPrevented`, a middle click, standalone mode, and `openExternalLink`.
   - Web:
     - opener tests (each refusal; desktop and browser);
     - iframe host tests (a valid L; a wrong source, origin or launch ID);
     - menu items per state;
     - the row and strip menus;
     - Full screen entering, leaving on `fullscreenchange`, focus restore, the desktop note;
     - the couldn't-start card.
   - Electron: the channel's scheme check and log line.
   - Probe: extend `evidence/repro/header-and-links-repro.mjs` into the packaged desktop probe for AC-001 and AC-003.
2. Contracts and SDK.
3. The iframe host, opener, preload and main channel.
4. The store, composable, menus, row, strip, host and Full screen; remove the bar and the floating control; labels.
5. Docs and GLOSSARY.
6. Probes:
   - a browser probe (built server plus Nuxt), covering the header and links in a new tab;
   - a packaged desktop probe (isolated instance), covering the header, the Full screen entry and links.
     - Esc: the packaged Electron harness sends Esc with `webContents.sendInputEvent` (A-02); CDP keys do not show it.
     - Links (SR-007):
       - A real (CDP) click on the link shows the box; Open opens once.
       - With the app trusted, the link opens at once; a second request for the same click is refused.
       - A timer request and a hidden page are refused.
       - The browser probe checks the same in a new tab.
     - A real click on a link opens the machine's default browser once, at a local test server's URL. The server's request log plus the main log line prove it.

## Key Tradeoffs

- Lead Radar and Proofline get links only after a rebuild with the new SDK (the founder chose this: DEC-002).
- (SR-007) Every link from an app that asks costs one click on Open; trusted apps open at once, with the founder-accepted residual for those apps (DEC-003).

## Risks

- An app that handles its own link clicks with `preventDefault` keeps its behavior; the router skips `defaultPrevented` events.
- (Review notes carried in)
  - The Full screen store reacts only to its own `documentElement` being full screen (`document.fullscreenElement === document.documentElement`).
  - The SDK router finds the link through `event.composedPath()`, which covers shadow DOM and SVG `<a>`.
  - With the new SDK on an older AutoByteus, a plain outside link now does nothing instead of taking over the frame. The SDK docs say so.
  - A form posting to an outside address still navigates the frame, as today (out of scope).
  - The browser probe confirms activation propagation and consumption.
- Probes never open a visible window on the user's screen outside the isolated instance or the packaged harness (A-12).
- The desktop probe opens one tab in the machine's default browser, at a local test URL. That is the proof the Task asks for.
- Esc in the desktop app is measured on the native input path (A-02), not with a physical key.

## Guidance For Implementation

- Start from `evidence/repro/header-and-links-repro.mjs` (R1, red today).
- The normative UI is the Product package (`40ba3040`), including Menu Items By State, the couldn't-start card and the Esc note.
- Use isolated instances only. Never use the founder's apps, data or nodes; Lead Radar and Proofline are not used.
