# Design Spec — autobyteus-781 Applications on the phone

## Solution And Approval Basis

- Current solution revision ID: SR-014 (revises SR-013 after ARCH-REV-002; SR-012 after ARCH-REV-001)
- Approved requirements baseline: `requirements-doc.md` (UC-001..UC-012, REQ-001..REQ-009, AC-001..AC-011, DEC-001..DEC-018), Approved at SR-011: the founder for the product decisions and the design (2026-12-11, "if you find this is consistent than UI is accepted"); DEC-002 delegated to and decided by the Solution Designer ("You're the solution designer. You decide"). SR-013 revises AC-004's expected refusal (401 from the gate instead of 404 from the hook) under the Solution Designer's DEC-002 authority; no product behavior changes.
- Behavior-defining supplement: the approved UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-on-phone-781/ui-ux-spec.md` (UXJ-001..008, TR-001..016, VIS-001..029; runnable reference `autobyteus-web-design` @ personal 55340628), normative for every visible detail, its Implementation Fidelity Boundary and build notes.
- User approval of the design: Not required.
- Design status: Ready
- Investigation notes: `investigation-notes.md` (PROBE-01..04, base refresh, architecture reads). Review: `design-review-report.md` (ARCH-REV-001 Fail, 13 findings; ARCH-REV-002 Fail, AR-014, AR-015; all resolved, see "Review Resolution").
- Base: `origin/personal@0444abdec0`; branch `codex/autobyteus-781-applications-on-phone`; target `personal`.
- Authorities read (2026-12-11): `references/design-principles.md` (all), `DESIGN.md` (all), `templates/design-spec-template.md`; design-examples section list (Principle 8 intent method and DESIGN.md "second instance told apart by what it was not given" applied).
- Conflicts: none.

## Current-State Read

- Phone ↔ node: `mra_` credential as Bearer (`utils/remoteAccess/authorizedTransport.ts:39-47`) or WebSocket `access_token` (`api/security/node-access-gate.ts:11,22-26`); one credential form per request (`node-access/services/node-credential-resolver.ts:39-60`); route permissions (`api/security/node-route-permissions.ts:114-131`).
- Application pages: sandboxed iframe; every node URL under `/application-pages/<applicationId>/<pageToken>` (`utils/application/applicationHostTransport.ts:17-31`); token = `HMAC(processSecret, applicationId)`, not a credential (`application-platform/page-access/application-page-tokens.ts:3-21`); wrong token → 404 by the hook (`api/rest/application-pages.ts:28-34`). Desktop: Electron attaches the owner Bearer to the window's requests. Phone: nothing does (PROBE-02: asset 401, page WS 4403).
- Web page launch owner: `components/applications/ApplicationSurface.vue` owns the descriptor fetch (`:200-203`, authorized via `fetchApplicationJson`, `applicationRestClient.ts:14`), the launch descriptor (`:205-262`), 10 s ready timeout (`:182-197`), bootstrap (`:264-305`), failure/retry (`:167-180`, `:331-333`) and event L (`:325-330`), and a mobile "unavailable" branch (`:135`). `applicationHostStore` owns enter (ensure-ready, `:251-258`, raw `globalThis.fetch` `:146`), stop (`:326`), kept launches (`:53`), reload (`:278`), close (`:272`), shown app and controls-menu state.
- Links: `createApplicationExternalLinkOpener` (`utils/application/applicationExternalLinkOpener.ts:66-152`) via `stores/applicationLinksStore.ts:74-98`, trust read from owner-only `link-settings` (`:37,84`).
- Setup: the load/draft/save/readiness sequence lives in `components/applications/ApplicationLaunchSetupPanel.vue:186-330` with `composables/useApplicationConfiguration.ts`; gate state `utils/application/applicationSetupGate.ts:30-110`.
- Running feed: frame `{ applications, stoppedApplicationIds }` (`application-orchestration/services/running-applications-feed.ts:20-28`); web closes kept pages only for user stops (`stores/runningApplicationsStore.ts:36-38`); the feed client already authenticates on the phone (`services/runningApplications/runningApplicationsFeed.ts:22`). After a node restart recovery may start apps again before the phone reconnects (`application-platform-lifecycle.ts:85-110`, `application-execution-event-dispatch-service.ts:172`; MP-001).
- Phone shell mounts screens with `v-if` (`components/mobile/MobilePairedShell.vue:7,42-56`); the run list stays mounted with `v-show` (`:21`).
- Icons: `ApplicationIconTile.vue:7-12` `<img>` of a credentialed route; the phone's credentialed picture owner is `composables/useAvatarObjectUrl.ts:16-30` (autobyteus-669).
- `applicationIframe` gate readers: `utils/mobileFeatureGates.ts:16,55-57`, `MobileRemoteAccessShell.vue:50`, `ApplicationSurface.vue:135`, `fullMode/ApplicationFullModeHost.vue:177`, `composables/useShellPrimaryNavigation.ts:127`.
- Logs redact the page-token segment (`api/security/redact-sensitive-url.ts:15-19`); request logging off (`compositions/build-studio-server.ts:338`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`: the node's access boundary (~10 server files), the web's application owners extended for a second client kind (surface, host, links, setup extraction, running store, icon tile, gates), and a new phone UI of eight journeys (~7 new components).
- Architectural risk: `High`: a capability in a URL path (NA-8 exception), NA-7 partly reversed for phones, phone access to page WebSockets and the running feed, a new field in the running feed contract, revocation over the new form.
- Escalation trigger: a native shell change, the pass outside its application's page routes, or a phone reaching an owner-only route not listed in the requirements' "Access rule changes" → Design Impact to the Solution Designer.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision | Uncertainty |
| --- | --- | --- | --- | --- |
| PROBE-01 | `evidence/probes/probe01-results.jsonl` | WebKit and Chromium: sandboxed frame, handshake, fetch, WebSocket work with a path capability; Android sends no frame cookie | Pass in the path | Real phone app WebViews: validation runs |
| PROBE-02 | `evidence/probes/probe02-results.json` | Blockers B1–B4; apps fit 320–412 px | Server changes; no app change | First screens only |
| PROBE-04 | `evidence/probes/probe04-phone-page-pass-route.json` | Fastify 5.12.7: pass matches the page route, params set in `onRequest`, no encoding; owner tokens never contain `.` | Pass format; gate reads params | — |
| Review | `design-review-report.md` ARCH-REV-001 | Web owners and rules (AR-001..013), MP-001, MP-002 | This revision | — |
| Reads | as cited in Current-State Read | — | — | — |

## Intended Change

A paired phone gets its own pass into one application's page path; the page's three WebSockets and the running feed open to phones; phones may start and configure (secrets excepted); the running feed states its node instance; and the phone's Applications screens run on the desktop's existing application owners.

## Change Scope (Mandatory)

- In scope: UC-001..UC-006, UC-010..UC-012 (UC-007..UC-009 passing through). Server: node access (resolver, gate, permissions, credential contracts, phone verifier, paired devices), page access (tokens, descriptor, asset header), configuration (route, service, runtime binding), running feed frame, composition, docs. Web: `ApplicationSurface`, `applicationHostStore`, `applicationLinksStore`, setup sequence extraction, `runningApplicationsStore`, `ApplicationIconTile`, gates, phone shell and new phone Applications components.
- Derived consumers: running feed frame + `nodeInstanceId` → read by `runningApplicationsStore` only (desktop ignores it; FU-781-02). Page path string → `applicationHostTransport.ts` (opaque, unchanged), log redaction (unchanged). `PHONE_WEBSOCKET_ROUTES` → gate only. Extracted setup sequence → `ApplicationLaunchSetupPanel.vue` (behavior unchanged) and the phone.
- Deliberately left alone: native shells; stop, backend reload, link settings, page computers (owner-only); install/update/remove; the desktop's reaction to a node restart (FU-781-02); FU-749-03; autobyteus-782; the SDK and apps.
- Follow-ups: FU-781-02 (desktop kept page after node restart), FU-781-03 and FU-781-04 (kept cycles named by ARCH-REV-001).

## Terminology

- **Phone page pass**: `pp.<deviceId>.<mac>`, the page-path segment that identifies a paired phone on one application's page routes (added to `GLOSSARY.md`).
- **Node instance ID**: a random ID the node makes at process start and states in the running feed; a new value means the node restarted.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Spine |
| --- | --- | --- |
| UC-001 list | New | DS-001 |
| UC-002 open (+ kept page) | New | DS-002, DS-008 |
| UC-003 start on tap | New | DS-002 |
| UC-004 outside link | New | DS-006 |
| UC-005 revoke | New for the pass | DS-007 (primary), DS-003 |
| UC-006 node restart / stopped from computer | New | DS-005 |
| UC-007 owner-only inside app | Passing through | page computers route: phone → 403 |
| UC-008 desktop | Passing through | owner token is not a pass → Electron Bearer |
| UC-009 runs | Passing through | unchanged |
| UC-010 reload page | New | `applicationHostStore.reloadPage` (client) |
| UC-011 not set up | New | DS-001 (row), DS-009 |
| UC-012 configure | New | DS-004 |

## Task Design Health Assessment (Mandatory)

- Change posture: feature.
- Server: `No Design Issue Found`; one `Missing Invariant` added: phones never write secrets, enforced by the configuration owner.
- Web: `Ownership Overlap` risk avoided by reuse: the setup sequence is locked inside a component (`ApplicationLaunchSetupPanel.vue:186-330`), so the phone could only copy it. Refactor needed now: yes, extract it into `useApplicationLaunchSetup` used by the desktop panel and the phone (behavior-preserving for the desktop).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

1. **Phone page pass** (path segment): `pp.<deviceId>.<mac>`; `deviceId` = paired device ID (`device_<32 hex>`); `mac = base64url(HMAC-SHA256(processSecret, "phone-page-pass\0" + applicationId + "\0" + deviceId))`, same per-process secret as page tokens. Writer: `ApplicationPageTokens.phonePassFor`, called only by the page descriptor route for a phone identity. Readers: `ApplicationPageTokens.readPhonePass(applicationId, pageToken) → deviceId | null` (resolver), `ApplicationPageTokens.isPagePathOf(applicationId, pageToken)` (hook), log redaction. Valid only for its application and device; dead after restart, revocation or Phone Access off. Example: `/rest/application-pages/lead-radar/pp.device_3f9c…e1.Vt8w…Qk/assets/index.html`.
2. **Page descriptor** `GET /rest/applications/:id/page`: unchanged shape `{ pagePath, entryAssetPath }`; a phone's `pagePath` carries its pass.
3. **Running feed frame** (`RunningApplicationsMessage.payload`): + `nodeInstanceId: string`, written by the running-applications feed service from one random ID made when the service is constructed (process start); read by `runningApplicationsStore` (phone restart fact). Example: `{ "applications": [...], "stoppedApplicationIds": [], "nodeInstanceId": "4b1f…" }`.
4. **Configuration refusal**: phone `PUT …/configuration` with `SET_SECRET`, or `CLEAR` of a secret field → 403 `{ code: "APPLICATION_SECRET_OWNER_ONLY", message }`, nothing saved.
- No stored record changes.

### Data Contract Validation

- UC-002: descriptor (phone) → pass path → asset/backend REST/3 page WS each carry the pass → gate → resolver form → `verifyDevice` → hook `isPagePathOf` → handler. PROBE-04 (real Fastify) and PROBE-01 (real engines).
- AC-004 (revised): A's pass on B's path → `readPhonePass(B, …)` null → no credential form → gate 401 `NODE_CREDENTIAL_REQUIRED`; no hook, no handler. Preview content without a pass → same.
- UC-005: revoked device → `verifyDevice` → `DEVICE_REVOKED`; sockets closed (DS-007).
- UC-006 / MP-001: restart → new `nodeInstanceId` in the first frame after reconnect, whether or not recovery restarted the app → restart fact, independent of the app list. A plain network gap → same ID → no restart fact; a crash → the desktop's rule (page kept, failure shown by the surface).

## Persisted Data / State Transition Decision

`Not Affected` (pass and instance ID are process-scoped; configuration rows unchanged).

## Data-Flow Spine Inventory

| ID | Scope | UCs | Attached at | Governing owner |
| --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-011 | — | `MobileApplicationsScreen` |
| DS-002 | Primary | UC-002, UC-003, UC-010 | — | `MobileApplicationHost` (sequence), `applicationHostStore` (launch state), `ApplicationSurface` (page launch) |
| DS-003 | Bounded local | UC-002, UC-005 | DS-002 at `NodeAccessGate.decide`; DS-007 second outcome | `NodeCredentialResolver` |
| DS-004 | Primary | UC-012, UC-011 | — | `MobileApplicationConfigure` over `useApplicationLaunchSetup` |
| DS-005 | Return/event | UC-006 | DS-002 at `runningApplicationsStore` | `runningApplicationsStore` (fact), `MobileApplicationHost` (reaction) |
| DS-006 | Primary | UC-004 | — | `applicationLinksStore` opener |
| DS-007 | Primary | UC-005 | — | `PairedDeviceService` → `NodeAccessGate` |
| DS-008 | Bounded local | UC-002 | DS-002 at `MobileApplicationHost.open` | `MobileApplicationHost` |
| DS-009 | Bounded local | UC-011 | DS-001 at row tap; DS-002 at failed start | `MobileApplicationHost` |

## Primary Execution Spines

- **DS-001**: `MobileRunList four-squares → useMobileNavigation (screen "applications") → MobileApplicationsScreen → applicationStore.fetchCatalog (GraphQL, phone Bearer) + runningApplicationsStore (feed retained by `MobileApplicationHost`, DS-005) → for each non-running app: `readApplicationLaunchReadiness(appId)` → row: Running / Starting / Not set up / plain`. Read policy: on every opening of the list screen, in parallel, non-running apps only; results held by `MobileApplicationsScreen` for that visit (not stored).
- **DS-002**: `row tap → MobileApplicationHost.open(appId)` → (not set up: DS-009, nothing starts) → `DS-008` (single kept page) → `applicationHostStore.enter(appId)` (kept page: shown as left; else `authorizedFetch POST …/backend/ensure-ready`) → `ApplicationSurface` (presentation `phone`) fetches the descriptor (`fetchApplicationJson`, phone Bearer) → node mints the phone pass → iframe loads under the pass → `NodeAccessGate` (DS-003) → hook → asset/backend/WS → `ApplicationSurface` emits launch state (`waiting_for_ready` / `bootstrapped` / `failed` + reason) → `MobileApplicationHost` shows "Opening/Starting…", the page, or "Couldn't open/start" (+ Configure per DS-009) with Try again calling `ApplicationSurface`'s exposed `retry()` or `enter` again.
- **DS-004**: `⋮ Configure (or Configure on a state screen) → MobileApplicationConfigure → useApplicationLaunchSetup(appId).load (configuration view, execution resources) → phone rows edit its drafts → Save → useApplicationLaunchSetup.saveAll() (per-part saves in the desktop's order; each part's result kept) → node: execution-resource PUT per changed slot; configuration PUT → route → identity phone → ApplicationConfigurationService.saveNonSecretChanges`. After Save from a state screen: DS-009.
- **DS-006**: `ApplicationSurface event L → applicationLinksStore.request (opener rules: http(s) only, not AutoByteus's origins, user activation, shown and running, nothing open, 500 ms guard, quiet after Cancels) → isTrusted: false on the phone, without reading link-settings → MobileApplicationLinkConfirm (renders the opener's pending request) → confirm(false) / cancel() → openInBrowser (window.open)`. The phone host keeps `host.setShownApplication(appId)` while shown and `host.setControlsMenuOpen(open)` for its ⋮ and Configure, so the opener's "shown and running" and "nothing open" rules hold.
- **DS-007**: `owner revokes the phone (desktop Settings → Phone access) → PairedDeviceService.revokeDevice (paired-device-service.ts:99-112) → onClientRevoked → PhoneCredentialVerifier re-publishes (:25) → NodeAccessGate listener (node-access-gate.ts:41) → OpenSocketRegistry.close(phone:<deviceId>)` → page WebSockets opened with the pass and the phone's Bearer sockets close with the revocation code → the phone shell's existing revoked handling → pairing screen (TR-014). Second outcome: the page's next HTTP request with the pass → DS-003 → `DEVICE_REVOKED`.

## Return / Event And Bounded Local Spines

- **DS-003** (resolver): `count forms (Authorization, access_token, peer signature, page pass) → exactly one → its verifier`. The gate passes `applicationPage: { applicationId, pageToken }` only when the matched route is an application page route (`isApplicationPageRoute`); the pass is a form only when `readPhonePass` returns a device ID; then `phoneDevices.verifyDevice(deviceId)`.
- **DS-005** (restart / stop): feed retention: `MobileApplicationHost` (mounted at shell level for the whole paired session, `MobilePairedShell` stays mounted while paired) retains `getRunningApplicationsFeed()` while the Applications screen or an application screen is shown, or a page is kept, and releases it when none holds; `runningApplicationsStore` keeps its last `nodeInstanceId` across a release, so the first frame after a later retain still compares with it. `feed frame → runningApplicationsStore`: (a) `nodeInstanceId` differs from the last frame's → records `nodeRestartedAt`/increments `nodeRestarts` (the fact); (b) app in `stoppedApplicationIds` → existing `closePage` (stop fact). `MobileApplicationHost` watches both for its kept app: restart → `applicationHostStore.closePage(appId)` and the "<node> restarted / <app> stopped." screen; stop → the existing close already ran → "Stopped from your computer." screen. Crash/failure: neither fact → the surface's own failure.
- **DS-008** (single kept page): `MobileApplicationHost.open(next)` → if a different app is kept → `applicationHostStore.closePage(previous)` → enter `next`. The host component is mounted once at `MobilePairedShell` level (outside the screens' `v-if` chain), shown with `v-show` while the screen is the application, and keeps its `ApplicationSurface` mounted while a page is kept; it survives the list, run screens, Configure (overlay z-30) and the iPad split switch. The page is dropped only by DS-008, DS-005, or Phone pairing ending.
- **DS-009** (not set up / fix): `MobileApplicationHost.open` calls `readApplicationLaunchReadiness(appId)` for a non-running app → not ready → state screen; `applicationSetupFixPlace(readiness)` → `computer` when `readiness.requiredSecretMissing` (a required secret field `NOT_SET` or `UNAVAILABLE` in the configuration view), shows the computer sentence + Try again (re-reads readiness; never starts); otherwise `phone` (only runtime, model, folder or a plain setting blocks), shows Configure. After a successful Save from a state screen (not set up or "Couldn't start") → `MobileApplicationHost` calls `applicationHostStore.enter(appId)` ("Starting <app>…"). A tap on a not-set-up row never calls `enter`.

## Spine Narratives (Mandatory)

The phone asks for an application's page descriptor with its own credential and receives a page path carrying its own pass; everything the page then requests sits under that path, so the gate can identify the phone without any header, and the phone area confirms the device is still allowed. The phone's application host is a thin phone presentation over the same owners the desktop uses: the host store for entering and kept pages, the surface for loading the page, the link opener for outside links and the extracted setup sequence for Configure. The phone adds only what is its own: one kept page at a time, the state screens, and the reaction to the node's restart fact, which the node now states explicitly.

## Ownership Map

| Owner | Decides | Holds/Writes | Creates | Publishes | Does not own |
| --- | --- | --- | --- | --- | --- |
| `ApplicationPageTokens` | page segment format and its application/device | process secret | owner tokens, phone passes | — | device validity |
| `NodeCredentialResolver` | the request's one credential form | — | — | — | pass format; device validity |
| `NodeAccessGate` | admission, permission; passes page params | open sockets | — | socket closes | forms |
| `PhoneCredentialVerifier` | device paired, unrevoked, Phone Access on (one private check for `verify` and `verifyDevice`) | last seen (Bearer only) | — | phone revocations | device records |
| `PairedDeviceService` | device records; + `findDeviceById` (in-memory) | records | device IDs | revocations | — |
| page descriptor route | which segment a caller gets | — | — | descriptor | format |
| `ApplicationConfigurationService` | change validity; phones never write secrets (`saveNonSecretChanges`) | rows, vault | — | view | caller kind (route) |
| running-applications feed service | the frame; the node instance ID | — | node instance ID | frames | — |
| `ApplicationSurface` (web) | page launch lifecycle; presentation `window`/`phone` | launch state | — | launch-state events; event L to the links store | kept pages |
| `applicationHostStore` (web) | enter/start, kept launches, reload, close, shown app, controls menu open | launches | launch IDs | — | phone single-page rule |
| `applicationLinksStore` + opener (web) | Link Opening Rules; trust read (phone: never trusted, no read) | pending request | — | — | sheet rendering |
| `useApplicationLaunchSetup` (web, new by extraction) | setup load, drafts, per-part saves, readiness notice, gate inputs | drafts, results | — | — | presentation |
| `readApplicationLaunchReadiness` (web, new plain function) | an app's launch readiness from its configuration view and execution resources: `{ isLaunchReady, blockingReason, notice, requiredSecretMissing }` | — | — | — | presentation |
| `applicationSetupFixPlace` (web, new pure) | phone vs computer fix place, from `readiness.requiredSecretMissing` | — | — | — | — |
| `runningApplicationsStore` (web) | running list; stop closes pages; node restart fact | rows, last instance ID, restart count | — | — | reaction to restart |
| `MobileApplicationHost` (web, new) | phone sequence: open/DS-008/DS-009, state screens, restart reaction; when the running feed is retained on the phone | shown app for the phone; the feed retention handle | — | — | launch, links, setup rules |
| `MobileApplicationsScreen`, `MobileApplicationConfigure`, `MobileApplicationLinkConfirm`, `MobileApplicationState` (web, new) | presentation per UI/UX spec | screen state | — | — | rules above |

## Off-Spine Concerns

Log redaction (existing); `Referrer-Policy: no-referrer` on page asset responses (also keeps the pass out of the `Referer` the backend route gateway forwards, `application-backend-route-handlers.ts:106`, so NA-8's "an application backend never receives the node credential" holds); readiness notice wording with the node name (`applicationLaunchReadinessNotice.ts`); folder refusal text (`workspacePathRefusal.ts`); credentialed pictures (`useAvatarObjectUrl`) for application icons.

## Existing Capability Reuse Check

Searched: page token, pageToken, access_token, authorizedFetch, fetchApplicationJson, ApplicationSurface, external link opener, link-settings, closePage, setShownApplication, setControlsMenuOpen, readiness notice, applicationSetupGate, useApplicationConfiguration, useAvatarObjectUrl, MobileRuntimeModelRows, MobileChoiceSheet, workspacePathRefusal, runningApplicationsFeed. All reused; new owners only for the phone's own sequence and screens, the pure fix-place rule, and the extracted setup composable (moved, not new).

## Ownership Overlap Check (Mandatory)

Pass 1 (round 2): (a) page launch: `ApplicationSurface` only (AR-001; the phone host does not fetch or handshake). (b) link rules: opener only (AR-002). (c) setup sequence: `useApplicationLaunchSetup` only (AR-003); desktop panel and phone both call it. (d) fix place: `applicationSetupFixPlace` only. (e) kept page close: `applicationHostStore.closePage`, called for stop (running store), restart and single-page (phone host): three triggers, one owner. (f) restart fact: `runningApplicationsStore` from the node's `nodeInstanceId` (AR-005), not inferred from the list. (g) device validity: `PhoneCredentialVerifier`. (h) secret-write rule: service. (i) icons: `useAvatarObjectUrl`. Pass 2: nothing new. Settled.

## Dependency Rules

Allowed new edges:
- `application-platform/page-access/application-page-tokens.ts` → `node-access/domain/credential-verification.ts` (`import type { PhonePagePassReader }`; `class ApplicationPageTokens implements PhonePagePassReader`).
- `remote-access/services/phone-credential-verifier.ts` → `node-access/domain/credential-verification.ts` (`implements PhoneDeviceVerifier`).
- `node-access/services/node-credential-resolver.ts` → `node-access/domain/credential-verification.ts` (both contracts).
- `api/security/node-access-gate.ts` → `api/security/application-page-origin.ts` (`isApplicationPageRoute`).
- `compositions/node-access-composition.ts` ← `pageTokens` input from `compositions/build-studio-server.ts`.
- `api/rest/application-pages.ts`, `api/rest/application-configuration.ts` → `api/security/node-access-gate.ts` (`getClientIdentity`).
- Web: `stores/applicationHostStore.ts` → `utils/remoteAccess/authorizedTransport.ts`; `stores/applicationLinksStore.ts` → `utils/remoteAccess/mobileRuntime.ts` (`isMobileRemoteAccessRuntime`); `components/applications/ApplicationLaunchSetupPanel.vue` → `composables/useApplicationLaunchSetup.ts`; `components/applications/ApplicationIconTile.vue` → `composables/useAvatarObjectUrl.ts`; `components/mobile/applications/*` → `stores/(applicationStore|runningApplicationsStore|applicationHostStore|applicationLinksStore)`, `services/runningApplications/runningApplicationsFeed.ts` (retain), `components/applications/(fullMode/ApplicationKeptPage|ApplicationRunningChip|ApplicationIconTile).vue`, `composables/useApplicationLaunchSetup.ts`, `utils/application/(applicationLaunchReadiness|applicationLaunchReadinessNotice).ts`, `utils/workspace/workspacePathRefusal.ts`, `components/mobile/(MobileScreenBar|MobileBottomSheet).vue`, `components/mobile/newRun/(MobileChoiceSheet|MobileRuntimeModelRows).vue`, `composables/mobile/useMobileNavigation.ts`.
Forbidden: any `pp.` parser outside `ApplicationPageTokens`; node-access importing remote-access or application-platform; phone components fetching application routes or reading link settings themselves; a second page launch, link, or setup sequence in phone code.

## Interface Boundary Mapping

- `ApplicationPageTokens`: `tokenFor`, `phonePassFor(appId, deviceId)`, `readPhonePass(appId, pageToken): string | null`, `isPagePathOf(appId, pageToken): boolean` (replaces `verify`).
- `PhoneDeviceVerifier.verifyDevice(deviceId): Promise<CredentialVerification>`; `PairedDeviceService.findDeviceById(deviceId)`.
- `CredentialRequest.applicationPage: { applicationId; pageToken } | null`.
- `ApplicationConfigurationService.saveNonSecretChanges`; `ApplicationConfigurationRestContract.saveNonSecretChanges` (bound in `build-application-platform-runtime.ts:320` beside `saveChanges`).
- `RunningApplicationsMessage.payload.nodeInstanceId`.
- `ApplicationSurface`: prop `presentation: 'window' | 'phone'` (phone: no desktop overlays); emit `launch-state` `{ state, reason }`; expose `retry()`.
- `readApplicationLaunchReadiness(applicationId): Promise<ApplicationLaunchReadiness>` with `ApplicationLaunchReadiness = { isLaunchReady; blockingReason; notice; requiredSecretMissing }` (`utils/application/applicationLaunchReadiness.ts`; reads the configuration view and execution resources through `fetchApplicationJson`); used by the list rows, DS-009, and `useApplicationLaunchSetup` (its `readiness` after load and Check again).
- `useApplicationLaunchSetup(applicationId)`: `load()`, slot drafts, settings drafts, `savePart(part)`, `saveAll()` (per-part results), `readiness`, `checkAgain()`.
- `applicationSetupFixPlace(readiness: ApplicationLaunchReadiness): 'phone' | 'computer'`.
- `runningApplicationsStore.nodeRestarts` (count since load).

## Target File Mapping

Server (`autobyteus-server-ts/src`):
| File | Change |
| --- | --- |
| `application-platform/page-access/application-page-tokens.ts` | Modify: pass mint/read, `isPagePathOf`; `implements PhonePagePassReader` |
| `node-access/domain/credential-verification.ts` | Modify: `PhonePagePassReader`, `PhoneDeviceVerifier` |
| `node-access/services/node-credential-resolver.ts` | Modify: fourth form |
| `api/security/node-access-gate.ts` | Modify: page params |
| `api/security/application-page-origin.ts` | Modify: `isApplicationPageRoute` |
| `api/security/node-route-permissions.ts` | Modify: phone WS + 3 page routes + running feed; owner actions − ensure-ready, configuration PUT, execution-resource PUT/DELETE |
| `remote-access/services/phone-credential-verifier.ts` | Modify: `verifyDevice` |
| `remote-access/services/paired-device-service.ts` | Modify: `findDeviceById` |
| `api/rest/application-pages.ts` | Modify: descriptor by identity; hook `isPagePathOf` |
| `api/rest/application-bundles.ts` | Modify: `no-referrer` |
| `api/rest/application-configuration.ts` | Modify: route by identity |
| `application-platform/configuration/application-configuration-service.ts` | Modify: `saveNonSecretChanges` |
| `application-platform/runtime/application-platform-runtime-contracts.ts`, `application-platform/runtime/build-application-platform-runtime.ts` | Modify: contract + binding |
| `application-orchestration/services/running-applications-feed.ts` | Modify: `nodeInstanceId` |
| `compositions/node-access-composition.ts`, `compositions/build-studio-server.ts` | Modify: `pageTokens` built first, passed in |
| `docs/design/node_access_model.md`, `docs/modules/applications.md`, `GLOSSARY.md` | Modify |

Web (`autobyteus-web`):
| File | Change |
| --- | --- |
| `components/applications/ApplicationSurface.vue` | Modify: `presentation`, `launch-state`, `retry()`; remove mobile unavailable branch |
| `stores/applicationHostStore.ts` | Modify: `authorizedFetch` (ensure-ready, stop) |
| `stores/applicationLinksStore.ts` | Modify: phone trust = false, no read |
| `composables/useApplicationLaunchSetup.ts` | Add (extracted from the panel) |
| `components/applications/ApplicationLaunchSetupPanel.vue` | Modify: uses the composable |
| `utils/application/applicationLaunchReadiness.ts` | Add: `readApplicationLaunchReadiness`, `applicationSetupFixPlace` |
| `components/applications/fullMode/ApplicationKeptPage.vue` | Modify: passes `presentation` through, re-emits `launch-state`, exposes `retry()` (the phone host wraps it, ARCH-REV-002 suggestion) |
| `utils/application/applicationLaunchReadinessNotice.ts` | Modify: node-name wording |
| `stores/runningApplicationsStore.ts`, `types/runningApplications.ts` | Modify: `nodeInstanceId`, `nodeRestarts` |
| `components/applications/ApplicationIconTile.vue` | Modify: `useAvatarObjectUrl`; 44 px `row` size |
| `components/applications/fullMode/ApplicationFullModeHost.vue` | Modify: retain the feed unconditionally |
| `composables/useShellPrimaryNavigation.ts` | Modify: Applications item not gated |
| `utils/mobileFeatureGates.ts`, `components/mobile/MobileRemoteAccessShell.vue` | Modify: remove `applicationIframe`; `/applications` in the mobile runtime opens the phone Applications screen |
| `composables/mobile/useMobileNavigation.ts`, `components/mobile/MobilePairedShell.vue`, `components/mobile/runList/MobileRunList.vue` | Modify: screen, host mount, four-squares |
| `components/mobile/applications/MobileApplicationsScreen.vue`, `MobileApplicationRow.vue`, `MobileApplicationHost.vue`, `MobileApplicationState.vue`, `MobileApplicationConfigure.vue`, `MobileApplicationLinkConfirm.vue` | Add |
| tests beside each | Add/Modify |

## Removal / Decommission Plan (Mandatory)

| Removed | Replacement |
| --- | --- |
| `ApplicationPageTokens.verify` | `isPagePathOf` |
| `applicationIframe` feature id, route mapping, notice (`mobileFeatureGates.ts:16,55-57`, `MobileRemoteAccessShell.vue:50`) | phone Applications screen |
| `ApplicationSurface.vue:135` mobile unavailable branch | phone presentation of the same surface |
| `ApplicationFullModeHost.vue:177` owner-only feed condition | unconditional retain (the feed is open to phones; retention is refcounted) |
| `useShellPrimaryNavigation.ts:127` Applications gate | none (Applications available in every runtime) |
| Owner-only entries ensure-ready, configuration PUT, execution-resource PUT/DELETE | phone-permitted; secret refusal in the service |
| Setup sequence inside `ApplicationLaunchSetupPanel.vue:186-330` | `useApplicationLaunchSetup` |
Dead code in touched files: checked during implementation (Principle 17).

## Backward-Compatibility Rejection Log (Mandatory)

One release (DESIGN.md rule 9): no old page paths, no optional `nodeInstanceId` handling, no dual setup paths.

## Concrete Examples

- Good: `resolver.identify({ …, applicationPage: { applicationId: "lead-radar", pageToken: "pp.device_…" } })` → phone identity. Bad: the hook or a route parsing `pp.`.
- Good: `MobileApplicationHost` renders `<ApplicationKeptPage presentation="phone" @launch-state="onLaunchState" />` (which renders `ApplicationSurface` with the record it keeps) and its own state panel. Bad: the phone fetching the descriptor or running its own ready timeout.
- Good: restart = `frame.nodeInstanceId !== lastNodeInstanceId`. Bad: "the reconnect's list lacks the app".

## Change Sequence

1. Server boundary (tokens, contracts, resolver, gate, composition, paired devices, verifier) with unit tests.
2. Permissions, descriptor, asset header, configuration route/service/binding, feed `nodeInstanceId`; node access model + NAS scenarios.
3. Web owners: surface presentation, host store fetch, links store, setup extraction (desktop panel unchanged in behavior; its tests stay green), fix place, running store, icon tile, gates and the other readers.
4. Phone UI per UI/UX spec.
5. Validation per TESTING.md (server e2e; phone runs on an isolated node with the iOS Simulator and Android emulator, real phone apps).

## Key Tradeoffs

Path capability (NA-8 exception) over cookies (fail on Android) and an SDK bridge (every app changes). An explicit node instance ID (one feed field) over inferring a restart.

## Risks

Real phone WebViews; Android `window.open` with `setSupportMultipleWindows(false)` (`AutoByteusWebView.kt:54`) is the existing external-link path; confirm both in the phone runs.

## Design Walk (Mandatory)

- UC-001: catalog + feed; readiness per non-running app on each list opening → rows. Icons via credentialed object URLs. OK.
- UC-002: row → host.open → DS-008 → enter → surface (phone) → descriptor (pass) → gate/resolver/`verifyDevice` → hook → page; WS under pass → phone WS routes → open, registered `phone:<deviceId>`. Back keeps it (v-show); reopen shows as left; another app drops the previous. OK.
- UC-003: enter → ensure-ready (phone permitted) → "Starting…" → page; failure → "Couldn't start" + Configure (phone fix place) + Try again. OK.
- UC-004: event L → opener (rules) → not trusted → sheet → confirm(false) → browser; node-origin URL refused by the opener (MP-002). OK.
- UC-005: DS-007 primary; DS-003 second outcome. OK.
- UC-006: the feed stays retained by the host while the app is kept (the list unmounted); restart → new instance ID → restart fact → closePage + restarted screen (even when recovery restarted the app); stop → existing close + "Stopped from your computer."; crash → surface failure. OK.
- UC-007/008/009: passing through as listed. OK.
- AC-004 (revised): 401 from the gate, no handler. OK.
- UC-010: reload (client). OK.
- UC-011: (i) model missing → `phone` → Configure → saveAll → enter → Starting → page. (ii) key missing → `computer` → sentence + Try again (re-read; nothing starts). OK.
- UC-012: Configure → saveAll → per-part results; secret change impossible in UI and refused by the node. OK.
- Dependencies: every edge serves a spine or off-spine concern; no new cycle (new server edge points to a node-access domain leaf).

## Review Resolution

| Finding | Resolution |
| --- | --- |
| AR-014 (ARCH-REV-002) | DS-005: `MobileApplicationHost` retains the feed while Applications or an app is shown or a page is kept; the store keeps its last `nodeInstanceId` across a release |
| AR-015 (ARCH-REV-002) | one plain `readApplicationLaunchReadiness` with `requiredSecretMissing`; `applicationSetupFixPlace(readiness)`; the composable uses the same function |
| AR-001 | `ApplicationSurface` is the phone's page host (`presentation`, `launch-state`, `retry`); DS-002 corrected |
| AR-002 | DS-006 through the opener; phone trust false without reading link-settings; host sets shown app and controls-open |
| AR-003 | `useApplicationLaunchSetup` extracted; phone and desktop use it; phone "one Save" = `saveAll` over per-part saves |
| AR-004 | `applicationSetupFixPlace`; row readiness read policy in DS-001; DS-009 caller sequence; tap on not-set-up never enters |
| AR-005 | `nodeInstanceId` in the feed; restart fact in `runningApplicationsStore`; desktop reaction → FU-781-02 |
| AR-006 | AC-004 revised to 401 `NODE_CREDENTIAL_REQUIRED` (requirements SR-013) |
| AR-007 | `ApplicationIconTile` uses `useAvatarObjectUrl` |
| AR-008 | DS-008: host mounted at shell level with `v-show`; single kept page by `closePage(previous)` |
| AR-009 | `paired-device-service.ts`, `build-application-platform-runtime.ts` added |
| AR-010 | `implements PhonePagePassReader` with `import type` |
| AR-011 | requirements text fixed (DEC-002/003 rows, Readiness Check, Data Continuity) |
| AR-012 | DS-007 is UC-005's primary spine |
| AR-013 | every `applicationIframe` reader decided (Removal plan) |

## Guidance For Implementation

Follow the UI/UX spec's fidelity boundary and build notes. Keep the pass parser in `ApplicationPageTokens` only. Extract `useApplicationLaunchSetup` first and keep the desktop panel's tests green before the phone uses it. Update `node_access_model.md` in the same change with NAS rows for: pass on its page routes; pass on another app or route (401); pass after revocation; phone page WebSockets and running feed; phone ensure-ready and configuration writes; phone secret write refused; and the `no-referrer` note for NA-8.
