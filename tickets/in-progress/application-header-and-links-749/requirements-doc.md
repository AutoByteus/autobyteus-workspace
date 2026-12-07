# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-006`
- Package identifier: `application-header-and-links-749`
- Request / ticket: autobyteus-749 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-07
- Approved by and reference:
  - DEC-002 (links): the founder, 2026-12-07 ("i dont mind the wait, we just need to do it right"; "okayyy. it will be done in this ticket").
  - DEC-001 (header): the founder approved the Product Team's design after round 6 on condition of the Solution Designer's consistency check ("lets keep it, send to solution designer to validate to check the consisttencies if all good then its approve automatically"). The check passed on 2026-12-07 ("consistent", design branch @ `8aaa7c7f`).
  - The Solution Designer approved the requirements reconciled to both within that direction (SR-002).
  - DEC-003 (what "a deliberate click" promises, REQ-004): the founder, 2026-12-07, option (a) (SR-005).
- Behavior-defining supplements: the Product-owned UI/UX package, `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/application-header-and-links-749/tickets/in-progress/application-header-and-links-749/ui-ux-spec.md`, VIS-001…VIS-020 (design repository `/Users/normy/autobyteus_org/autobyteus-web-design`, checked at branch `design/application-header-and-links-749` @ `8aaa7c7f`; integrated on `personal` @ `40ba3040`): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-header-and-links-749/ui-ux-spec.md`.
  - Part 2, the link box and the Links section (REQ-006, REQ-007): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-link-confirmation-749/ui-ux-spec.md`, VIS-021…VIS-030. The founder approved it on condition of the consistency check, which passed at `d09248d0` (2026-12-07); it is integrated at `ff58c087`. `mailto:` stays outside REQ-004 (the founder approved without asking for email links).

## Problem And Desired Outcome

- **Problem 1, the header.** In an entered application, AutoByteus's bar (the app's icon and name, Full screen, ⋯) sits right above the app's own header, which shows the same icon and name again. It looks duplicated (founder, S-01; reproduced R1).
- **Problem 2, the links.** A link inside an application does not open in the user's browser (Lead Radar's leads).
  - Desktop app: this never worked. The window refuses every new window.
  - Plain browser (remote access): it stopped working on 2026-12-01, when the page isolation sandbox started to block new windows.
  - A plain link (no new-tab target) is worse: it replaces the whole app with the linked site inside AutoByteus (R1).
- **Desired outcome:**
  - One header for an entered application, with the bar's controls still at hand.
  - A deliberate click on a web link in an application opens it in the user's own browser, in the desktop app and in a desktop browser through remote access. The page isolation stays as strong as it is.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Scenario | Current (evidence) | Desired | Preserved |
| --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001 | Bar with the app's icon and name above the app's own header (R1, S-01) | No AutoByteus row and nothing of AutoByteus over the app's page. The controls are in the shown app's navigation row (one ⋯) or its strip tile. Full screen is the screen's own full screen, left with Esc | The navigation as the way out; every control of the bar; leaving keeps the app running (732) |
| BEH-002 | User | SCN-002 | New-tab link: nothing opens (sandbox, R1; desktop window denies new windows, S-04) | Opens in the user's browser | The app page's sandbox (no new windows, no navigating AutoByteus, opaque origin) |
| BEH-003 | User | SCN-003 | Plain web link: the linked site replaces the app inside AutoByteus (R1) | A link to a web address outside the app opens in the user's browser; the app stays as it was | Links within the app (its own pages) keep working inside it |
| BEH-004 | System | SCN-004 | — (nothing opens today) | No link opens without a click; only `http`/`https`; never AutoByteus's own address; at most one link per click | — |

## Scope Guardrail

### In-Scope Use Cases

| ID | Use case | Scenarios |
| --- | --- | --- |
| UC-001 | Use an entered application with one header and the controls at hand | SCN-001 |
| UC-002 | Open an application's web link in the user's browser | SCN-002, SCN-003, SCN-004 |
| UC-003 | Only the owner starts, stops, reloads or configures applications (FU-749-02, added 2026-12-07) | SCN-005 |

### Out Of Scope

- Editing Lead Radar, Proofline or any other application (Applications Project).
- Releasing an application (Lead Radar, Proofline: the Applications Project, FU-749-01).

### Release (the founder, 2026-12-07)

- "lets include release also in this ticket please". In scope after finalization (RELEASE.md, Release Decision):
  - **an AutoByteus beta** (`vX.Y.Z-beta.N`): the founder runs beta builds (1.5.15-beta.12/13);
  - **an Application SDK release** (npm, RELEASE.md "Application SDK packages (npm)"), so the applications can be rebuilt with the new link support.
- The Solution Designer read "release" as these two; a stable release would be his separate word.
- The phone runtime: it does not offer Applications (S-08).
- Links on other AutoByteus pages (extension pages have their own bridge; HTML previews).

### Preserved Behavior

- Page isolation (autobyteus-39): the app page runs sandboxed with an opaque origin, without new windows, top navigation or the node's credentials.
- Every control the bar has today stays reachable (in the ⋯ menu). Full screen stays per visit, as in autobyteus-732.
- Changed from autobyteus-732, by the founder through this design: its bar (732 REQ-001), its Full screen floating button, and its "Back to AutoByteus" (732 REQ-003) are removed. Leaving is by navigation. Stop from inside still returns to the screen used before entering.
- Applications built with the current SDK keep loading unchanged: contract version 6 stays (S-06).

### Prerequisites

None.

## Requirements

| ID | Requirement | Behavior | Priority | Decision |
| --- | --- | --- | --- | --- |
| REQ-001 | An entered application's page fills the main area, and nothing of AutoByteus is drawn above or over it, beside the navigation or in Full screen. The only exception is the desktop app's 3-second "Press Esc to exit full screen" note (spec VIS-020). The side panels and dialogs the user opens stay as in 732 | BEH-001 | Must | DEC-001 |
| REQ-002 | The controls are in the shown application's running row under Applications: one ⋯ button whose menu offers, per state (spec "Menu Items By State"), Full screen │ Agent activity (with "N working") · Configure · Reload page │ Stop application. Other parts of the spec: the row appears from Enter on, with its dot states (still, pulsing while agents work, spinner while starting or stopping, red when it couldn't start); with the panel collapsed or in a narrow window, the shown application's strip tile opens the same menu headed by its name; in the narrow drawer, the row has ⋯ and an action closes the drawer. Full screen is the screen's (window's) own full screen, left with Esc, with focus back on ⋯ or the tile. The couldn't-start card reads "Nothing was changed. Check its setup, then try again." with Configure and Try again | BEH-001 | Must | DEC-001 |
| REQ-003 | A deliberate click on a link to an `http`/`https` address outside the application opens that address in the user's own browser. This covers a new-tab link and a plain link, in the desktop app and in a desktop browser through remote access. The app stays as it was | BEH-002, BEH-003 | Must | DEC-002 |
| REQ-004 | Nothing else leaves the page: every open needs a recent click or key press in AutoByteus's window, comes from the application on screen with no panel, menu or dialog of its own open, is `http`/`https`, is never AutoByteus's own address (which would carry the node's credentials in a browser), and is at most one per click. After the user cancels an app's box, that app's requests are refused for 3 s, and after two Cancels in a row for the rest of the visit, so a page cannot keep the box up (SR-008, Solution Designer within DEC-003). The app page's sandbox is not loosened (no new windows, no top navigation) | BEH-004 | Must | DEC-002, DEC-003 |
| REQ-006 | Before opening an application's link, AutoByteus asks in a small box of its own: the full address (site emphasized), **Open** (the default: Enter), **Cancel** (Esc), and "Don't ask again for <app>". Nothing opens unless the user chooses Open. The box is AutoByteus's, not the page's, so the page cannot press it; Open ignores input for its first 500 ms and a key pressed before it appeared (SR-008) | BEH-002, BEH-004 | Must | DEC-003 |
| REQ-007 | "Don't ask again for <app>" is remembered on the node for that application. Later links from it open directly, under REQ-004's rules. The user can take it back in that application's Configure ("Ask before opening links"). Removing the application, or an update that drops it, forgets it (SR-010) | BEH-002 | Must | DEC-003 |
| REQ-008 | A paired phone's credential cannot start, stop, reload or configure an application on the node. These routes answer `NODE_ROUTE_NOT_PERMITTED` to a phone: `POST /rest/applications/:id/backend/ensure-ready`, `…/backend/stop`, `…/backend/reload`, `PUT /rest/applications/:id/configuration`, `PUT` and `DELETE /rest/applications/:id/execution-resource-configurations/:slotKey`, and `/rest/applications/:id/link-settings`. Reads (status, page, configuration and resource reads, the selection preview) stay as they are. The node access model's NA-7 wording names these application actions as owner actions. Nothing a phone does today changes: the phone runtime offers no Applications and no desktop settings | — | Must | DEC-004 |
| REQ-005 | Links work for an application as soon as it is built with the Application SDK version that carries the change, without code changes in the app. The SDK also lets an app open a link from its own code on a click, through the same checks. Apps built with an older SDK load and work as today (their links stay blocked) | BEH-002 | Must | DEC-002 |

## Acceptance Criteria

| AC | REQ | Trigger | Expected | Verification |
| --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | Enter an app (1440 px), browser and desktop app; open ⋯; Full screen; Esc | No AutoByteus element above or over the page in either mode; the shown row's ⋯ menu matches the state table and each item works; Full screen is the window's full screen; Esc returns beside the navigation with focus on ⋯; in the desktop app the Esc note shows for 3 s; the dot pulses while agents work | Web component tests; packaged desktop probe with screenshots; browser probe |
| AC-002 | REQ-002 | Panel collapsed; narrow window (390 px); keyboard; starting, couldn't start, stopping | The strip tile opens the named menu; the drawer row has ⋯ and closes on an action; the menu works by keyboard (arrows, Esc closes and returns focus); the items per state match the spec | Web tests; probe screenshots |
| AC-003 | REQ-003 | Click a new-tab link and a plain web link in a test app built with the new SDK | Desktop: the system browser is asked to open each address once (observed through a test seam in the isolated instance, not the founder's browser). Browser: one new tab each. The app page is unchanged | Packaged desktop probe; browser probe |
| AC-004 | REQ-004 | The page opens a link from a timer; a `javascript:`/`data:`/`file:` link; a link to AutoByteus's own address; two opens for one click | Nothing opens, except the first open for one click | Unit tests of the host check; probe |
| AC-006 | REQ-006, REQ-007 | Click a link in an app not yet trusted; Open; then tick "Don't ask again" and click another; then turn it back on in Configure | The box shows the address; Cancel/Esc opens nothing; Open opens once; after trusting, links open directly; after taking it back, the box returns; a request without the user's Open never opens | Web tests; packaged desktop probe; browser probe |
| AC-005 | REQ-005 | A test app built with the current SDK (contract 6) | It loads and works; its links stay blocked as today | Probe |
| AC-007 | REQ-008 | A phone credential calls each listed route; an owner credential calls them | Phone: 403 `NODE_ROUTE_NOT_PERMITTED`, nothing changes; owner: works as today | Server route-permission tests; node-access scenario row |

## Relevant Scenarios

| ID | Actor | Goal | Steps | Outcome | Validity |
| --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Use an app beside AutoByteus, or in Full screen | Enter; use its header and content; use the controls from its navigation row; Full screen and Esc | One header; nothing over the page; the controls in the row | Supported Normal Scenario |
| SCN-002 | User | Open a lead's source | Click a lead title (new-tab link) | The source opens in the user's browser | Supported Normal Scenario |
| SCN-003 | User | Follow a plain web link in an app | Click it | It opens in the browser; the app stays | Supported Normal Scenario |
| SCN-005 | Phone (paired) | Start, stop, reload or configure an app | Call the route | Refused | Supported Explicit Edge Scenario (node access model) |
| SCN-004 | App page (untrusted content) | Open something without the user's click, another scheme, or AutoByteus itself | — | Refused | Supported Explicit Edge Scenario (security: the page is untrusted content, autobyteus-39) |

## Decisions

| ID | Question | Options and evidence | Recommendation and reasoning | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | How does the entered app get one header? | Options in rounds: the corner ⋯ (rejected by the founder: it could hide an app's menu), the navigation row, a top-edge strip in Full screen (rejected in design rounds), and others (spec, Alternatives Rejected) | The Product Team's design, approved by the founder after round 6 and found consistent by the Solution Designer (2026-12-07): the controls in the navigation row and the strip tile, nothing over the page, Full screen left by Esc | Founder | Decided |
| DEC-002 | How do an app's links open in the browser without loosening the isolation? | (a) **the SDK passes link clicks to AutoByteus**, which checks them and opens them (desktop: system browser; browser: a new tab); sandbox unchanged; apps get it by a rebuild with the next SDK, no code change; (b) host-only: `allow-popups` with a click-within-seconds check in the desktop app; works without a rebuild but checks a recent click rather than the click itself, and cannot catch plain links in a browser | Founder, 2026-12-07, after both were explained: "i dont mind the wait, we just need to do it right". **(a).** The Solution Designer adds, within that direction: the SDK also offers apps a call to open a link from their own code on a click (for buttons), through the same checks, as extension pages have `openUrl` (S-07) | Founder | Decided |
| DEC-003 | What may "a deliberate click" (REQ-004) promise? | Measured (A-10, A-13…A-15): AutoByteus cannot tell a click on the app from a click elsewhere in AutoByteus. (a) open on a recent click in AutoByteus, with a small theoretical residual; (b) AutoByteus asks each time; (b') AutoByteus asks, with "Don't ask again for <app>" | The founder first accepted (a), then asked about a small confirmation; on hearing that Slack and Discord confirm before opening outside links: "If many apps already do it like this … then let's do it. … it's like already industry practices." **(b') decided:** a small AutoByteus box shows the address with Open; "Don't ask again for <app>" lets later links from that app open directly (revocable in its Configure); the (a) rules still apply to every open | Founder | Decided |
| DEC-004 | Close FU-749-02 (a phone can start, stop and configure applications) inside this ticket? | The PM's reading: the route permissions open every unlisted endpoint to owners and phones; NA-7 as written names only packages and the listing, so owner-only for these is a new rule | The founder, 2026-12-07: "i think this ticket will solve all? why do it in a second ticket"; the PM, who had recommended yes, takes this as his yes and asked the Solution Designer to add it. Scope as REQ-008; the Applications on/off setting (`setApplicationsEnabled`) is not part of it (a node setting, autobyteus-441's phone limits) | Founder | Decided |
| DEC-005 | Evidence for AC-001's desktop Full screen (the window's full screen, Esc back with focus on ⋯, the 3 s note), which cannot run safely: the packaged window takes the founder's display, and his key presses can reach it (A-01, A-12) | (a) the founder lends his screen about 10 s; (b) accept the other evidence as Accepted Unverified Risk; (c) the founder checks it in the beta | **(b), with (c) as a non-blocking follow-up check (FU-749-04).** Evidence: component tests of `fullscreenchange`, focus return and the desktop-only note (IMP-04, IMP-12); A-01…A-03 (Electron 42, same Chromium: `requestFullscreen` takes the window full screen; a native-path Esc leaves it); the browser probe (API-10, API-20: document full screen, Esc, focus); the packaged probe for everything else (API-40). **Left unproven:** the packaged window's own wiring of these in a real window. **Risk:** visible and recoverable (Esc, the menu), no data or security impact, so low. Not asking the founder: low risk, and the check would take over his screen | Solution Designer | Decided |

## Traceability

| REQ | UC | BEH | AC | SCN |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001 | SCN-001 |
| REQ-002 | UC-001 | BEH-001 | AC-001, AC-002 | SCN-001 |
| REQ-003 | UC-002 | BEH-002, BEH-003 | AC-003 | SCN-002, SCN-003 |
| REQ-004 | UC-002 | BEH-004 | AC-004 | SCN-004 |
| REQ-005 | UC-002 | BEH-002 | AC-003, AC-005 | SCN-002 |

## Readiness Check

- Current behavior evidence-backed: `Yes` (R1 reproduced; P1 measured)
- Desired and preserved behavior explicit: `Yes`
- Scope and non-goals clear: `Yes`
- Requirements and ACs testable and traced: `Yes`
- Open decisions: none
- Approved basis ready for design: `Yes` (SR-002)
- Electron's window full screen and its Esc: measured in the architecture investigation (A-01…A-03)
