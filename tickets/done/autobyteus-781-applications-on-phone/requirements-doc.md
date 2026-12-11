# Requirements Document — autobyteus-781 (proposal for the first phone version)

## Document Status

- Status: `Approved` — the build of the phone Applications feature, after 774 (merged).
- Current solution revision ID: SR-013
- Package identifier: autobyteus-781
- Request / ticket: Project Task autobyteus-781 (project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's word
- Requirements owner: Solution Designer
- Date: 2026-12-11
- Approved by and reference: the founder for DEC-001, DEC-003, DEC-004, DEC-015, DEC-016, DEC-017 and the design ("if you find this is consistent than UI is accepted", 2026-12-11); DEC-002 delegated by him to the Solution Designer ("You're the solution designer. You decide", 2026-12-11), who approved the baseline within that direction
- Exact approved requirements baseline: this document at SR-011 (UC-001..UC-012, REQ-001..REQ-009, AC-001..AC-011, DEC-001..DEC-018) with the approved UI/UX spec linked below
- Behavior-defining supplements: approved UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-on-phone-781/ui-ux-spec.md` (Status Approved; UXJ-001..008, TR-001..016), normative screenshots `…/visual-references/` VIS-001..029, runnable reference `/Users/normy/autobyteus_org/autobyteus-web-design` @ personal 55340628 (`/mobile` → four-squares), approved by the founder 2026-12-11 ("if you find this is consistent than UI is accepted"); Product-owned, linked not copied

## Problem And Desired Outcome

- Problem: the phone app shows runs, not applications. On the phone, `/applications` shows "Application iframe surfaces are not part of the mobile shell yet." The founder works mostly from his phone and wants to show people, away from home, that AutoByteus runs vertical applications.
- Desired outcome: from the paired phone, the founder sees his node's installed applications, opens one full screen and uses it as on the desktop (Lead Radar, Proofline), wherever his phone reaches the node.
- Observable success: on a phone reached over Tailscale or home Wi-Fi, opening Lead Radar shows its page, a search runs, and its live updates arrive. Installing and configuring stay on the desktop.

## Use Cases

| UC ID | Kind | Actor and trigger | Steps → expected outcome | Error and refusal outcomes | Status | Current behavior (evidence) | Desired behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Founder on the paired phone opens Applications | Sees the node's installed applications (name, icon, short description, Running mark) | None installed: says so and that installing is done from the desktop. Node unreachable: the phone's usual connection notice | New | No entry (`mobileFeatureGates.ts`) | As stated | Supported Normal (founder's request) |
| UC-002 | User | Founder taps an installed application | The application opens full screen on the phone and works: its own requests and live updates (WebSockets) reach its backend; Back returns to the list | Page cannot start (handshake times out, node refuses): the reason and Try again | New | Refused: the frame carries no credential (401), page WebSockets closed to phones (4403) — PROBE-02 | As stated | Supported Normal |
| UC-003 | User | Founder opens an application that is not running on the node | Depends on DEC-003: (a) it starts, as Enter does on the desktop; or (b) "Start it from the desktop" | Start fails: the node's reason | New | Phone `ensure-ready` 403 (PROBE-02) | Per DEC-003 | Supported Normal |
| UC-004 | User | The open application asks to open an outside link (iframe event L) | The phone asks "Open <host> in your browser?" and opens the system browser on Yes | — | New | Desktop applies the owner's link trust (owner-only read) | Always ask on the phone (DEC-006) | Supported Normal (749 event L) |
| UC-005 | System | The owner revokes the phone while an application is open | The page's requests are refused and its WebSockets close at once | — | New (applies NA-11 to the new path) | NA-11 holds for phone credentials | As stated | Supported (node access model NA-11) |
| UC-006 | System | The node restarts, or the owner stops the application on the desktop, while it is open on the phone | The page stops working and the phone says so ("<node> restarted" or "<app> was stopped"); its kept page is dropped (as the desktop drops it on Stop); Try again opens it again per DEC-003; the list's Running mark follows the running feed | — | New | Desktop: same (page tokens change on restart; Stop closes the kept page, `closePage`) | As stated (DEC-014) | Supported (page token contract, 732 kept page) |
| UC-007 | User | Inside an application, something owner-only is asked (a computer screen, Configure) | Refused as today; the app shows its own message | — | Passing through | NAS-70/71, NAS-63 | Same as current | Supported |
| UC-008 | User | Owner opens an application on the desktop | Unchanged (owner credential attached by the app window) | — | Passing through | NAS-18, NAS-56..59 | Same as current | Supported |
| UC-009 | User | Founder opens an application's runs on the phone | Unchanged: shown in the run list when "Show application runs" is on | — | Passing through | Server-side setting | Same as current | Supported |
| UC-010 | User | A page open on the phone is stuck or wrong; the founder chooses Reload page | A new page for the same running application (new launch ID); nothing on the node changes, the app keeps running | Not running any more: as UC-006 | New | Desktop ⋯ "Reload page" = `reloadPage` → `newPage`, client only, no node call (`applicationHostStore.ts:278`) | As the desktop (DEC-013) | Supported Normal (consistency with the desktop) |
| UC-011 | User | Founder taps an application whose setup is not finished (required settings or keys missing; the desktop's Enter is off with a plain reason) | The phone says "<app> isn't set up yet" / "Finish setting it up in AutoByteus on your computer." / Try again; the list row shows the same "Not set up" note instead of a Running mark | Setup state not loadable: as UC-002's failure | New | Desktop: `ApplicationShell.vue` `canEnter` = running or `isLaunchReady` (`applicationSetupGate.ts`), else `entryReason`; phone reads configuration states (200, no secret values, PROBE-02) | As stated (DEC-016): when only phone-settable parts are missing, the screen offers Configure instead of the computer sentence | Supported Normal (consistency with the desktop) |
| UC-012 | User | Founder opens Configure for an application on the phone (⋮ → Configure), to show that it runs on his own runtime and subscription | Sees each of the app's agents/teams with its runtime and model, and its non-secret settings; changes a runtime, a model or a setting and saves; the change applies as the desktop's Configure applies it | Keys: shown "Set" / "Not set", changed on the computer (DEC-017). Save refused or fails: the node's reason. Workspace folder: shown, changed on the computer | New | Phone reads configuration (200, secret states only, PROBE-02) and execution resources (read routes not owner-only); writes are owner-only today: `configuration` PUT, `execution-resource-configurations/:slotKey` PUT/DELETE (`node-route-permissions.ts:99-106`); the phone already has Runtime and Model pickers for new runs (`MobileRuntimeModelRows.vue`) | As stated (DEC-016) | Supported Normal (founder, 2026-12-11) |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why not a use case | Evidence |
| --- | --- | --- | --- |
| Browse the signed list and install, update or remove from the phone | Technically Possible but Unsupported | Owner action (NA-7, NAS-61); Apple DPLA 3.3.1(B)(c) forbids a store for other applications; the Task keeps it on the desktop | Task, NA-7, DPLA text in investigation notes |
| Enter or replace an application's secret keys from the phone | Unsupported in v1 (DEC-017, founder asked) | A phone that could replace a key could point the app's provider traffic to another account; keys are set once on the computer | NAS-63 |
| An application's computer screen on the phone (Computer Desk) | Unsupported in v1 | Owner-only routes (NAS-70/71); no phone screen shows computers yet (FU-739-05) | node access model |

## Scope Guardrail (Mandatory)

### In Scope

A full AutoByteus release of this work (DEC-019) is part of this ticket. UC-001..UC-006, UC-010..UC-012. The phone's own authority reaches an application page's routes (DEC-002); the three page WebSockets and the running-applications feed open to phones; a phone Applications list and full-screen host.

Access rule changes this ticket makes (to be written into `docs/design/node_access_model.md` by the build):
- NA-8 (no credentials in URLs): one exception, the phone-bound page path (DEC-002).
- NA-7 / autobyteus-749 REQ-008 (owner application actions, closed to phones in beta.14): partly reversed for phones: `backend/ensure-ready` POST (DEC-003) and `configuration` PUT, `execution-resource-configurations/:slotKey` PUT/DELETE (DEC-016). Still owner-only: `backend/stop`, `backend/reload`, `link-settings` GET/PUT. Reload page (DEC-013) is client-only and needs no route. Secret values stay unreadable and unwritable from a phone (DEC-017): the build must refuse a phone's `configuration` PUT that sets or removes a secret field, not only hide it in the UI.
- Not changed: FU-749-03 (a paired phone can end runs, application runs included, through `terminateAgentRun`/`terminateTeamRun`) is the phone's existing run control (UC-009) and stays outside this ticket; "no Stop on the phone" (DEC-015) means the application's Stop only.
- Order: autobyteus-782 (phone reads the vault files) is urgent on its own and should land before this build; this build does not depend on it, and phone configure rights do not widen it (no secret is read or written).

### Out Of Scope

Installing, updating, removing, secret keys and the workspace folder (DEC-017), stopping (DEC-015), restarting an application's backend, Agent activity and Full screen items, link trust and computers from the phone; any change to the desktop's application pages; FU-781-01 (autobyteus-782); phone limits of autobyteus-441; native shell features beyond what the page needs.

### Non-Goals

Changing the applications themselves (they fit at phone width, PROBE-02); a phone-only application format; offline use.

### Preserved Behavior Boundary

UC-007..UC-009; NAS-18, NAS-56..59 (desktop pages, page token rule), NAS-61, NAS-63, NAS-70/71; NA-11 revocation.

### Prerequisites

None. autobyteus-782 (FU-781-01) is urgent on its own but does not block this ticket.

### Review Authority

As the template: findings cite UC/REQ/AC IDs; new behavior is a Requirement Gap.

## Requirements

| ID | Requirement | UCs | Priority | Rationale | Feasibility evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The phone shows the node's installed applications with their Running state; nothing to install | UC-001 | Must | Founder's request; 774's list model (catalog + running state) | Catalog readable by phones (Read) | Task Q3 |
| REQ-002 | An installed application opens full screen in both phone apps and works as on the desktop: page, backend requests, and its live WebSockets | UC-002 | Must | The demo | PROBE-01 (iOS WebKit, Android Chrome): sandboxed frame, handshake, fetch and WebSocket work with a capability in the page path | Task Q1 |
| REQ-003 | The phone's authority reaches only that application's page routes, is bound to that phone, ends when the phone is revoked (open sockets close) and when the node restarts, and is never readable by another application's page or by other content in the phone page | UC-002, UC-005, UC-006 | Must | NA-1, NA-8, NA-11 | PROBE-01: path capability works; cookies fail on Android; PROBE-04: the pass in a real route | DEC-002 |
| REQ-004 | What a phone must never get stays as it is: secret values, the vault, the owner credential, owner application actions, the signed list | UC-007 | Must | Q4 | PROBE-02 (configuration read gives states only; ensure-ready 403) | Task Q4 |
| REQ-005 | Opening an application that is not running follows DEC-003 | UC-003 | Must | The founder is away from the desktop | PROBE-02 (phone `ensure-ready` 403 today) | DEC-003 |
| REQ-006 | An application's outside link opens in the system browser after the phone asks | UC-004 | Should | Event L; the phone cannot read link trust | Read | DEC-006 |
| REQ-007 | The App Store and Play listings say the app opens the applications installed on your own AutoByteus | UC-001 | Should | DPLA 3.3.1(B)(a) "intended and advertised purpose" | Rule text | DEC-007 |
| REQ-009 | The phone can configure an application's runtime, model and non-secret settings, with the desktop's rules and results; nothing on the phone reads a secret value | UC-012, UC-011 | Must | Founder's demo: "your own runtime and subscription" | Reads already open; writes owner-only today | DEC-016, DEC-017 |
| REQ-008 | The phone behaves as the desktop where both offer the same thing: a tap on an application = Enter; leaving (← or Back) never stops it; one kept page; the same Running/Starting marks; Reload page gives a new page of the running app; Stop on the desktop ends the page open on the phone | UC-002, UC-006, UC-010, UC-011 | Must | Founder: "check the consistencies" (2026-12-11) | Read: `ApplicationCard.vue`, `RunningApplicationRows.vue`, `useApplicationControls.ts`, `applicationHostStore.ts` | DEC-012, DEC-013, DEC-014 |

## Acceptance Criteria

| ID | REQ | UC | Trigger | Expected | Alternate | Verification intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Phone opens Applications on a node with Lead Radar and Proofline, Lead Radar running | Both listed, Lead Radar marked Running; no install or update control | None installed: the empty sentence | iOS Simulator + Android emulator with the real phone apps on an isolated node |
| AC-002 | REQ-002 | UC-002 | Tap Proofline, build a dossier from a saved example | The page renders and the live run arrives over its WebSocket | Handshake failure: reason + Try again | Same, real apps |
| AC-003 | REQ-003 | UC-005 | Revoke the phone while Lead Radar is open | Next request refused; notifications socket closed with the revocation code | — | Server e2e + phone run |
| AC-004 | REQ-003 | UC-002 | Application A's page asks for B's page path with A's phone pass; preview HTML in the phone page asks for A's page path without a pass | 401 `NODE_CREDENTIAL_REQUIRED` from the node access gate: the request carries no valid credential form, so no page handler and no page token hook runs (revised SR-013, ARCH-REV-001 AR-006; was 404) | — | Server unit/e2e (as NAS-58/59) |
| AC-005 | REQ-004 | UC-007 | Phone credential on owner routes and on the signed list | Unchanged refusals | — | Existing tests stay green |
| AC-006 | REQ-005 | UC-003 | Open a stopped application from the phone | Per DEC-003 | — | Phone run |
| AC-007 | REQ-006 | UC-004 | Proofline source link tapped | Confirmation, then the system browser | No: stays | Phone run |
| AC-008 | REQ-008 | UC-010 | Reload page on an open Lead Radar | A fresh page of the same running app; the node's running state unchanged; no owner route called | — | Phone run + web unit |
| AC-009 | REQ-008 | UC-006 | Stop Lead Radar on the desktop while it is open on the phone | The phone says it was stopped and the list shows it not running; reopening starts a fresh page (DEC-003) | — | Phone + desktop run on an isolated node |
| AC-010 | REQ-008 | UC-011 | Phone opens an installed application that is not set up: (i) only a model missing; (ii) a key missing | "Not set up" in the list. (i): the screen names what is missing and offers Configure; after Save it starts and opens. (ii): the finish-on-your-computer message and Try again; nothing starts | After setting the key on the desktop, Try again opens it | Phone run on an isolated node |
| AC-011 | REQ-009 | UC-012 | On the phone, change Proofline's agent from one runtime/model to another and save; run a dossier | The desktop's Configure shows the new choice; the next run uses it; keys show only "Saved" / "Not set" / "Can't be saved right now"; a phone PUT that sets or removes a secret is refused by the node | Save refused: the node's reason | Phone + desktop run on an isolated node; server e2e for the phone's writes |

## UI, Interaction, And Experience Requirements

- Applicable: Yes, in the build. The approved UI/UX spec (linked in Document Status) is normative for every visible detail, including its Implementation Fidelity Boundary and build notes (reuse ApplicationRunningChip, ApplicationIconTile `row` 44 px, MobileScreenBar, MobileChoiceSheet, MobileRuntimeModelRows, New run's folder footer and `workspacePathRefusalText`; readiness notice text with "on {node}" and no sign-in fix; recheck chip/tile names after 774).

## Quality And Non-Functional Requirements

| ID | Related | Area | Constraint | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-003 | Security | The page path is never logged (existing redaction covers `/application-pages/<id>/<token>`); page responses send `Referrer-Policy: no-referrer` | Server unit + log check |
| QR-002 | REQ-002 | Compatibility | Works over every way the phone reaches the node today (Tailscale address over http, Tailscale Serve https/wss, allowed Wi-Fi, Your VPN) | Same-origin by construction; one real tailnet check in validation |

## Data Continuity And Acceptable Loss

- Persisted data affected: No (the phone page pass is derived per process, not stored, like the page token).

## External Contracts And Dependencies

Apple DPLA 3.3.1(B), App Review 2.5.2/4.7/4.2.7; Google Play Device and Network Abuse — see investigation notes, External Contracts.

## Decisions

| ID | Question | Why it matters | Options / evidence | Reasoning and recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Build it, and when? | Scope and order | 774 is in implementation and rewrites the application list stores and cards the phone list would reuse | Yes, build it as one ticket after 774 merges (774 reshapes the same stores; building in parallel would mean two rewrites). It is not blocked by anything else. | Founder: "if it's possible then we definitely need to do it" (2026-12-11) | Decided: build, after 774 merges |
| DEC-002 | How does the phone's authority reach an application page? | Security boundary (node access model NA-8) | O1 phone-bound page path: the token in the page path also names the phone (HMAC of process secret, application ID and phone device ID), checked by the gate on page routes only. O2 HttpOnly cookie for the page path: **fails on Android** (no cookie from the sandboxed frame, PROBE-01). O3 a request bridge through postMessage in the SDK: every application must change, WebSockets need tunnelling | **O1.** It is the only option that worked on both engines, needs no change in the SDK or the apps, and reuses the page path every URL is already built from. Cost: a capability in a URL, which NA-8 forbids today except the WebSocket `access_token`. Bounds: one phone × one application's page routes; changes at every node restart; ends at revocation (sockets closed); admitted networks only; never logged; `no-referrer`. Whoever could read it is the application's own page code, which already runs its backend on the node with the node's file rights, so it gains nothing new. | Solution Designer, delegated by the founder 2026-12-11: "You're the solution designer. You decide" | Decided: O1 phone-bound page path |
| DEC-003 | May the phone start (Enter) an application that is not running? | Away from home the app may be stopped (a node restart, a Stop); 749 REQ-008 made start an owner action | (a) phone may Enter; Stop and Configure stay desktop (DEC-015, DEC-005); Reload page is on the phone (DEC-013). (b) phone opens running apps only | **(a).** Enter runs code the owner already installed and starts no install; the phone can already start agent runs that spend the same credits. Without it the demo fails whenever the app is not running. | Founder, 2026-12-11, accepting the design that draws it: "if you find this is consistent than UI is accepted" | Decided: (a) the phone's tap starts it |
| DEC-004 | Who designs the phone screens? | Visible product | Product Team brief vs. reuse desktop pieces | **Product Team** designs the entry point, list and full-screen host (my lesson from 774: "delegate to UI team"); my proposal (a "Applications" item in the phone menu → list → full screen with Back) goes along as a non-normative start | Founder: "ask a project product team … you will communicate with the product team for the design" (2026-12-11) | Decided: Product Team, briefed by the Solution Designer |
| DEC-005 | Install, update, remove, configure on the phone? | Store rule, NA-7 | — | No (Rejected Scenarios). Configure superseded by DEC-016 | Solution Designer | Decided; configure part superseded |
| DEC-006 | Outside links from an app on the phone | Event L | Follow the desktop's link trust (owner-only) vs. always ask | Always ask; the phone cannot read the owner's trusted list and a question is safe | Solution Designer | Decided |
| DEC-007 | Store listing text | DPLA 3.3.1(B)(a) | — | Mention "open the applications installed on your own AutoByteus" in both store descriptions with the build's release; App Review notes say the applications are installed by the user on his own computer and the app offers no store | Solution Designer | Decided |
| DEC-008 | Where a minimum-width rule for application authors belongs | Q2 | SDK docs, devkit, publishing check | Both shipped apps already fit at 320 px, so no rule blocks v1. Put the rule ("a page works from 360 px wide without sideways scrolling") in the application SDK's author guide, and enforce it where AutoByteus controls it: the signed list's publishing check renders each app at 360 px and fails on horizontal overflow. The devkit's dev preview may offer a phone size; not required. A later ticket | Solution Designer | Decided (recommendation for a later ticket) |
| DEC-009 | Application agent runs and activity on the phone | Q3 | New phone surface vs. existing run list | No new surface in v1: the app's own page shows its activity; its runs are in the phone's run list when "Show application runs" is on | Solution Designer | Decided |
| DEC-010 | Applications in the iOS demo (Product round 1, Q1) | The demo has no node; App Review uses it | Hide vs. sample apps | Hide: sample apps would be fake and read as mini apps offered by the app (4.7, DPLA 3.3.1(B)(c)) | Solution Designer | Decided |
| DEC-011 | Hide Applications when the node has it turned off (Q2) | — | 774 REQ-006 retires the setting before this build | No capability check: the button shows on every paired node; none installed → empty state | Solution Designer | Decided |
| DEC-012 | Back from an open application (Q3) | Demo flow | Leave at once vs. step through the app's pages | Back and ← leave at once; reopening the same app in the session shows it as left (one kept page, as the desktop's 732 kept page); another app replaces it | Solution Designer | Decided |
| DEC-013 | Reload page on the phone (consistency check) | The desktop's ⋯ offers Reload page; with one kept page (DEC-012) the phone otherwise has no way to get a fresh page of a stuck app | Offer it vs. leave it out | Offer it: one ⋯ at the right of the "← Applications" row with "Reload page". It is client only (a new launch ID for the same running backend), so it needs no node access change; the server's backend reload stays desktop | Solution Designer | Decided |
| DEC-014 | The app is stopped on the desktop while open on the phone | Not drawn in round 1 | — | Same handling as a node restart: "<app> was stopped." + Try again (starts it under DEC-003 (a)); the kept page is dropped, as the desktop's Stop closes it; the list's mark follows the running feed | Solution Designer | Decided |
| DEC-015 | Stop on the phone? (founder's consistency question) | Desktop: a running app shows Stop beside Enter, and Stop in its ⋯; Stop is an owner-only route (749 REQ-008, NAS-63), and it ends the app's backend and any agent work it is doing | (a) desktop only in v1; (b) the phone's ⋯ also offers "Stop application", with the desktop's confirmation, and the node opens the stop route to phones | **(a)** for v1. On the phone, leaving never stops (as on the desktop), so Stop is only needed to end an app on purpose, which is rare away from home; in a demo a mis-tap would end the app's running work. An app started from the phone keeps running as one started on the desktop, and Stop is one click there. (b) is small to add later (one route permission + one menu item) | Founder, 2026-12-11: "no stop on the phone … keep the phone version simpler … normally I would start the application at home use my computer and then I can use it" | Decided: (a) desktop only |
| DEC-016 | Configuring on the phone | DEC-005 left it on the desktop. The founder, 2026-12-11: "when I'm outside I want to show people … you can run this vertical application and you can use your own runtime and subscription"; "set up happens once but I can still have the configure right" | (a) computer only; (b) the phone's ⋮ also has Configure: runtime, model and non-secret settings | **(b)**, the founder's direction. The node opens the two configuration writes to phones (an access rule change he made); the phone reuses its Runtime/Model pickers. Keys per DEC-017 | Founder | Decided (b): briefly reopened for a simpler phone (recommended view-only), then confirmed by the founder, 2026-12-11: "for a one application didn't configure so we also need to enable configure on the phone right" — an app found not set up away from home can only be fixed with Configure on the phone |
| DEC-017 | Secret keys and the workspace folder on the phone | Inside Configure | Show only vs. also enter/replace | Keys: show only in v1, with the desktop's words "Saved" / "Not set" (and "Can't be saved right now" when the vault is unavailable), changed on the computer; a key typed on the phone could be swapped by whoever holds the phone. Folder: corrected by the round 3 consistency check: the phone's New run already chooses folders (`MobileRunSetup.vue`: Folder list and "Open a folder by path"), so an editable Configure uses that same Folder row; view-only shows it | Founder, 2026-12-11, accepting the design that draws it: "if you find this is consistent than UI is accepted"; folder: Solution Designer, consistency | Decided: keys show only; folder editable |
| DEC-018 | Round 3 consistency with the desktop setup and the phone's run settings | Founder: "check the consistency … you understand the logic" (2026-12-11) | — | (1) Configure's top shows the desktop's readiness notice text (why the app can't run: a runtime not signed in on the node, a model gone), without the sign-in fix, which runs on the computer. (2) Where the desktop's ⋯ offers Configure, the phone does too: also on "Couldn't start <app>" (desktop: `starting`/`failed` offer Configure, `useApplicationControls.ts:17-19`). (3) One Save, as the phone's run Settings (`MobileRunSettings.vue`), saving each agent/team and the settings; a refused part shows the node's reason at that part and the saved parts stay saved (the desktop saves per part). (4) No Reset to defaults and no team member rows on the phone (the phone's own run setup has neither). (5) ← leaves without asking, as the phone's run Settings | Solution Designer | Decided |
| DEC-019 | Release after delivery | Founder, 2026-12-11: "for this ticket, make sure we do releases" | — | The delivery includes a release of AutoByteus with this work, following RELEASE.md: **beta** (`vX.Y.Z-beta.N`, the project's current line, 1.5.16-beta.4) unless the founder asks for stable at verification. Release notes say the phone shows applications once the node is updated. The release is part of this ticket (the founder, 2026-12-11: "releases are included in this ticket … proper releases"): the ticket is not done until the full release has run and been watched to completion per RELEASE.md: desktop apps, Android APK, iOS TestFlight upload, server Docker image and signed server packages. Delivery follows `release-instructions.md` (the PM's release conditions: next unused 1.5.16-beta.N, Windows installer check after the tag, notes rules, the PM's go before the tag, no node update). Phone apps need no new release unless validation finds a native change (design escalation trigger) | Founder | Decided |

## Traceability

| REQ | UCs | ACs |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001 |
| REQ-002 | UC-002 | AC-002 |
| REQ-003 | UC-002, UC-005, UC-006 | AC-003, AC-004 |
| REQ-004 | UC-007 | AC-005 |
| REQ-005 | UC-003 | AC-006 |
| REQ-006 | UC-004 | AC-007 |
| REQ-007 | UC-001 | (store listing review in delivery) |
| REQ-009 | UC-011, UC-012 | AC-011 |
| REQ-008 | UC-002, UC-006, UC-010, UC-011 | AC-008, AC-009, AC-010 |

## Architecture Phase Input

- Size estimate of the first version (to be classified after design): server — page-route identity from a phone-bound page path in the node access gate, a phone page-path read, three page WebSockets and `/ws/applications/running` added for phones, Enter for phones (DEC-003), node access model rows; web — a phone Applications list and full-screen host reusing `ApplicationSurface`/`ApplicationIframeHost` with the mobile gate lifted, link confirmation; native shells — none expected (Read). Likely **Medium size, High architectural risk** (a security-boundary change) → independent architecture review, then the normal build route.
- Verify in design: U-01 (lazy start of a stopped app), the real phone apps' WebViews (PROBE-01 used Safari and Chrome).

## Readiness Check

- Use cases with status, current and desired behavior: Yes
- Scope and non-goals: Yes
- Testable and traceable: Yes
- Scenario basis recorded, rejected scenarios recorded: Yes
- Decisions visible with reasoning: Yes
- Content ready for approval: Yes
- Remaining blocker: none (the phone screens are approved and integrated)
- Approved basis ready for design: Yes (SR-011; 774 merged)
