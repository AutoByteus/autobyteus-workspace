# Investigation Notes — autobyteus-781

## Investigation Meta

- Package identifier: autobyteus-781
- Request / ticket: Project Task autobyteus-781 (project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`): "Applications on the phone … investigate first, no build"
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-applications-on-phone`
- Repository mode: `Git`
- Task worktree / branch: the root above, branch `codex/autobyteus-781-applications-on-phone`
- Resolved base remote / branch / revision: `origin/personal` @ `a5fd91882bfed6dbcf0f3933be02f03f69f1ab6b` (fetched 2026-12-11)
- Finalization target remote / branch: `origin/personal` (only the ticket documents, if the founder wants them kept; no product change)
- Bootstrap result: worktree created from the fetched base; no install or build (none needed: the probes use the installed release's server package and stand-alone scripts)
- Bootstrap blocker: None
- Current solution revision ID: SR-001
- Authorities read (2026-12-11): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`, `references/handoff.md`, `references/project-documents.md`; `TESTING.md` (Environments, Android emulators, Browser probes, Rules); `autobyteus-server-ts/docs/design/node_access_model.md`; 774's `requirements-doc.md` and `design-spec.md` §"Applications List Model". Design phase not entered (the founder decides first), so `design-principles.md` and `DESIGN.md` were not used for a design.
- Investigation status: Complete for the questions asked; the open items are the founder's decisions (requirements-doc.md, Decisions)

## Initial Request And Clarifications

- Original request (founder, 2026-12-11): "does it make sense to also show the applications on the mobile phone … currently I mostly use my phone to work, when I go out I can just show people: this platform actually is able to run vertical applications as well." Then: investigate first whether it is possible.
- Questions 1–6 of the Task: can the phone open an application's screen (blockers); do the apps work at phone width; what the phone would show; security; store rules; the smallest first version, its size and its order relative to 774.
- Constraints: investigation only; isolated instances only (not his nodes or data); iOS Simulator and Android emulator; no release; no secret printed, logged or sent.

## Product And Domain Understanding

- Phone app: the iOS app (WKWebView) and the Android app (WebView) load the paired node's `/mobile` page (`autobyteus-web/pages/mobile.vue` → `MobileRemoteAccessShell.vue`). The page keeps the phone credential (`mra_…`) in its own storage and sends it as `Authorization: Bearer` (NA-8; `utils/remoteAccess/authorizedTransport.ts`).
- Application page: an installed application's frontend, served by the node under its page path `/rest/application-pages/<applicationId>/<pageToken>/…`, shown in a sandboxed iframe (`sandbox="allow-scripts allow-forms allow-modals"`, opaque origin `null`), bootstrapped over postMessage (iframe contract "4"), talking to its backend over REST and up to three WebSockets under the same page path (node access model, §"Application pages").

## Source Log

| Date | Type | Exact source / command | Why | Finding | Follow-up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-11 | Code | `autobyteus-web/components/mobile/MobileRemoteAccessShell.vue:50`, `utils/mobileFeatureGates.ts` | PM's "today" | Phone shell gates `applicationIframe` off; `/applications` routes map to the "not part of the mobile shell yet" notice; `ApplicationSurface.vue` shows `mobileUnavailable` in the mobile runtime | — |
| 2026-12-11 | Code | `autobyteus-web/electron/nodeAccess/nodeCredentialAttacher.ts` | How a desktop app page gets authority | Electron `session.webRequest.onBeforeSendHeaders` adds `Authorization: Bearer <owner credential>` to every request of the app window, iframes and WebSockets included. The page itself never sees it | The phone has no equivalent (B1) |
| 2026-12-11 | Code/Doc | `autobyteus-server-ts/src/application-platform/page-access/application-page-tokens.ts`, `node_access_model.md` §Application pages, NAS-18, NAS-56..59 | Page token role | Page token = HMAC(process secret, applicationId), "not a credential": page routes still need a credential (NA-1) | Basis of option O1 |
| 2026-12-11 | Code | `src/api/security/node-route-permissions.ts` | What a phone may reach | Page REST routes: owner and phone (default row). Page WebSockets are not in `PHONE_WEBSOCKET_ROUTES` → owner only. `/ws/applications/running` not listed → owner only. `ensure-ready`/`stop`/`reload`/`configuration PUT`/`link-settings` owner only (749 REQ-008, NAS-63). Page computers owner only (NAS-70/71) | B2, B3, B4 |
| 2026-12-11 | Code | `src/node-access/services/node-credential-resolver.ts`, `src/api/security/node-access-gate.ts` | Credential forms | Exactly one of: Bearer header, WebSocket `access_token` query, peer signature. No cookie form | O2 would need a new form |
| 2026-12-11 | Code | `src/api/graphql/types/application.ts`, `application-listing.ts`, `application-packages.ts` | List model on a phone | `listApplications` (catalog) has no `requireOwner`: a phone can read it. Listing and packages are `requireOwner` | 774's "Applications List Model": a phone needs the catalog and running state only |
| 2026-12-11 | Code | `src/application-platform/configuration/application-configuration-service.ts:120,222` | Do secrets reach a phone through the app's configuration read? | A secret field is answered as `{kind: "SECRET", secretState}`, never its value | Measured in PROBE-02 |
| 2026-12-11 | Code | `autobyteus-android/…/web/TrustedNavigationPolicy.kt`, `ShellBridge.kt`; `autobyteus-ios/AutoByteusMobileCore/TrustedNavigationPolicy.swift`, `Shell/ShellBridgeHandler.swift`, `Info.plist` | Do the native shells let an app page load and stay isolated? | Same-origin `/rest/…` loads in a subframe on both (Android blocks node routes only as the main frame). The shell bridge answers only the node origin's main frame (Android `addWebMessageListener` with an origin rule + `isMainFrame`; iOS `frameInfo.isMainFrame` + origin), so an opaque-origin app frame never reaches it. iOS ATS allows web content over http (`NSAllowsArbitraryLoadsInWebContent`); Android `MIXED_CONTENT_NEVER_ALLOW` is irrelevant because the frame is same-origin | No native change expected for v1 (verify in the build on the real apps) |
| 2026-12-11 | Code | `autobyteus-application-frontend-sdk/src/application-startup/studio-iframe-bootstrap-provider.ts:61,88` | Host contract on a phone | The page accepts a bootstrap only from `hostOrigin` (the launch hint) = the `/mobile` page's origin = the node origin on a phone. Unchanged contract works | No SDK change |
| 2026-12-11 | Code | `autobyteus-web/stores/applicationHostStore.ts:145-160,260`; `src/application-backend-api-gateway/services/application-backend-api-gateway-service.ts:114-140` | Who starts an app | Desktop Enter calls `POST …/backend/ensure-ready` (owner only). Backend queries call `engineLauncher.ensureReady` lazily; whether that honours "stopped by the user" was not checked | DEC-003 |
| 2026-12-11 | Code | `autobyteus-web/services/runningApplications/runningApplicationsFeed.ts:29` | Running state | `/ws/applications/running` (732) is not a phone WebSocket route | B4 |
| 2026-12-11 | Code | `components/settings/ApplicationsFeatureToggleCard.vue:57`; server setting `AUTOBYTEUS_SHOW_APPLICATION_RUNS` | Application runs on the phone | The setting filters the node's run lists server-side, so the phone's run list already shows application runs when it is on (Read, not run) | DEC-006 |
| 2026-12-11 | Code/Data | 774 `design-spec.md` §"Applications List Model" (worktree `autobyteus-774-applications-page` @ a820c2451d) | Reuse | Catalog fields `id, packageId, name, description, iconAssetPath`; running state from the host store; "a phone client that only lists and opens installed applications needs the catalog (and the running state) alone" | v1 list model |
| 2026-12-11 | Code | Lead Radar and Proofline sources (`task-results/2026-12-07-applications-article/source/…`) | Do they need WebSockets? Phone CSS? | Lead Radar subscribes to backend notifications (`app.ts:168`); Proofline runs a dossier over the backend WebSocket route `/dossier` (`live-run.js:41`). Both declare `width=device-width` and have phone breakpoints (560 px, 680 px) | B2 blocks both apps' main flow |
| 2026-12-11 | Contract/Web | Apple App Review Guidelines (2.5.2, 2.5.6, 4.2, 4.2.7, 4.7–4.7.5) https://developer.apple.com/app-store/review/guidelines/ | Store rules | See External Contracts | — |
| 2026-12-11 | Contract/Web | Apple Developer Program License Agreement §3.3.1(B) https://developer.apple.com/support/terms/apple-developer-program-license-agreement/ | Downloaded/interpreted code | See External Contracts | — |
| 2026-12-11 | Contract/Web | Google Play "Device and Network Abuse" https://support.google.com/googleplay/android-developer/answer/9888379 | Downloaded code | See External Contracts | — |
| 2026-12-11 | Code/Doc | `src/node-files/node-file-reader.ts`; `docs/modules/secret_management.md:44-49`; `node_access_model.md` row "Phone limits … (slice 2, autobyteus-441)" | Q4: must the vault never reach a phone? | No folder limit for phones; the vault root key sits beside the DB in the data folder | FU-781-01 (urgent), measured in PROBE-03 |

## Existing Use Cases And Supported Product Paths

| UC ID | Kind | Trigger | Current path | Outcome | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| (phone) Open Applications | User | Phone shell | No entry; `/applications` → notice "Application iframe surfaces are not part of the mobile shell yet." | No current supported behavior | `mobileFeatureGates.ts`, `MobileRemoteAccessShell.vue:50` | Read |
| (desktop) Open an application | User | Applications page → Enter | Host store → `ensure-ready` → `GET /applications/:id/page` → iframe at the page path; Electron attaches the owner credential | Works (NAS-18, NAS-56) | Code above | Read |
| (phone) Application runs in the run list | User | Phone run list | Same lists as the desktop; filtered by `AUTOBYTEUS_SHOW_APPLICATION_RUNS` | Shown when the setting is on | Setting description text | Read |

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| PROBE-01 `node evidence/probes/webview-app-frame-probe.mjs 4781 <results>`; iOS Simulator iPhone 17 (iOS 26.1 Safari/WebKit) via `xcrun simctl openurl … http://192.168.2.158:4781/mobile` (a LAN address, not localhost) | A stand-in node: a phone page at `/mobile` puts a sandboxed iframe (`allow-scripts allow-forms allow-modals`, CSP sandbox header) at `/rest/application-pages/demo/<token>/…`; handshake; the frame fetches and opens a WebSocket under its page path | Frame origin `null`; its `localStorage` and `document.cookie` throw `SecurityError` (it can never read the phone's credential); handshake ok (messages from `null`, bootstrap from the page origin); fetch 200 and WebSocket ok with the path capability; wrong token 404; no Authorization header on any frame request. Cookies set by the phone page: `SameSite=Lax` and no-SameSite **are** sent (fetch with `credentials: include`, WebSocket); `SameSite=None; Secure` not stored over http | Reproduced | Engine runs app pages as the desktop does. B1 confirmed: nothing carries the phone's authority. On iOS a path capability or a Lax cookie would work | `probe01-results.jsonl` (line 1), `probe01-ios-safari-lan.png` |
| PROBE-01, Android emulator (own AVD `probe781_api35`, API 35 Play image, port 5640, headless), Chrome 124 via `am start … http://10.0.2.2:4781/mobile` | Same | Same as iOS for origin, storage, handshake, fetch, WebSocket, wrong token 404 — **but no cookie at all** reaches the node from the sandboxed frame (Lax, none, default; fetch with `include` and WebSocket) | Reproduced | Cookies (O2) do not work on Android over http; the path capability (O1) works on both engines | `probe01-results.jsonl` (line 2), `probe01-android-chrome.png` (a Chrome dialog overlays the top; the results are in the page and the file) |
| PROBE-02 `node evidence/probes/node-phone-app-probe.mjs <dir>`: isolated node (installed AutoByteus 1.5.16-beta.3 server package, `ELECTRON_RUN_AS_NODE`, explicit environment, own HOME, data root, port, launch owner credential); installs the public signed list as owner; pairs a test phone through the node's own exchange | What a phone credential reaches on a real application page path today | Both apps install (Proofline 0.2.2, Lead Radar 1.1.0). Page descriptor: phone 200. Entry asset: no credential 401 (also with `Origin: null`), phone Bearer 200, owner 200. Notifications WebSocket: phone `access_token` → closed 4403 `PHONE_ACCESS_ROUTE_REFUSED`; none → 4401 `NODE_CREDENTIAL_REQUIRED`. `POST …/backend/ensure-ready` as phone → 403 `NODE_ROUTE_NOT_PERMITTED`. Configuration read as phone → 200 with secret fields as `secretState` only (no value) | Measured | B1 (the frame sends no credential → 401), B2 (page WebSockets closed to phones), B3 (phone cannot start an app) confirmed on a real node. Q4: configuration secrets do not reach a phone through the app's configuration read | `probe02-results.json`, `probe02-node-log-excerpt.txt` |
| PROBE-02 (width): stand-in host page speaking iframe contract "4" (ready → bootstrap with the real transport), owner credential attached by the browser context as Electron does; WebKit (iPhone 15 393×852, iPhone SE 320×568 CSS) and Chromium (Pixel 7 412×915, 360×780); 9 s per page; one browser at a time | Do the real applications work at phone width? | Both apps: handshake ok on all four sizes; `scrollWidth == clientWidth` (no horizontal overflow) and no element past the right edge at 320, 360, 393 and 412 px; no console errors. Screens read as phone layouts (screenshots) | Measured (first screen only) | Lead Radar and Proofline open and fit; their result screens with data were not exercised (no provider keys on a test node) | `probe02-*.png`, `probe02-results.json` `pages[]` |
| PROBE-03 `node evidence/probes/phone-vault-file-probe.mjs <dir>`: isolated node as above, paired test phone | Q4: can a phone read the vault? | `GET /rest/node-files/content?path=<data>/db/test.db` → 200, 274432/274432 bytes; `…/test.db.secret.key` → 200, 32/32 bytes | Measured | Every vault secret can leave the node with a phone credential (existing risk) | `probe03-results.json`; FU-781-01 |

- Temporary diagnostics: None in product code. The probes are stand-alone scripts in `evidence/probes/`.
- Cleanup: the probe nodes' data roots were removed (`dataRootRemoved: true`); the simulator was shut down; the Android AVD `probe781_api35` was deleted; no probe process is left (`ps` check: 0).
- Reproduction for implementation: PROBE-01 is the engine check the build repeats in the real phone apps; PROBE-02's phone-credential rows (`entryAsset.noCredential` 401, notifications 4403) are the failing state a v1 turns into 200/open.
- Isolation deviation recorded: PROBE-02/03 ran the installed release's server package (1.5.16-beta.3) rather than a worktree build. This investigates current behavior, not an unreleased change (TESTING.md Rule 1 is about proving changes); the rules read are unchanged on `origin/personal` `a5fd91882b` (`node-route-permissions.ts`, `node-files`). Load at the time was 80–340 (other agents), which ruled out a fresh build.

## External Contracts, Standards, And Dependencies

| Contract | Authority | What it says (verified text) | Effect here | Unknown / risk |
| --- | --- | --- | --- | --- |
| Apple DPLA §3.3.1(B) Executable Code | developer.apple.com/support/terms (read 2026-12-11) | "Interpreted code may be downloaded to an Application but only so long as such code: (a) does not change the primary purpose of the Application by providing features or functionality that are inconsistent with the intended and advertised purpose of the Application (b) does not bypass signing, sandbox, or other security features of the OS; and (c) for Applications distributed on the App Store, does not create a store or storefront for other Applications." | Application pages are JavaScript run by WKWebView inside the OS sandbox ((b) holds). (a): the store description should say the app opens the applications installed on your own node. (c): the phone must not offer browsing or installing applications (the signed list's "Available") | How App Review reads "store" for a list of the user's own installed apps is a reviewer judgement; not verifiable in advance |
| App Review 2.5.2 | Guidelines (read 2026-12-11) | Apps "may not download, install, or execute code which introduces or changes features or functionality of the app" | Read together with 3.3.1(B) and 4.7, JavaScript in WebKit is the allowed form; the app already runs the node's `/mobile` JavaScript this way and was approved | — |
| App Review 2.5.6 | same | Apps that browse the web must use WebKit | Holds (WKWebView) | — |
| App Review 4.2 / 4.2.2 | same | Beyond a repackaged website; not primarily web clippings | Unchanged by this feature (native shell features exist) | — |
| App Review 4.7 (4.7.1–4.7.5) | same | Apps may offer HTML5/JS mini apps not embedded in the binary; the developer is responsible for them; 4.7.2 no native APIs exposed without permission; 4.7.4 an index of the software offered; 4.7.5 age restriction for software above the app's rating | If App Review treats node applications as "mini apps offered in the app", 4.7.4/4.7.5 obligations could be asked for. Mitigations that hold anyway: the shell bridge is closed to app frames (4.7.2, Read in code); applications are installed by the owner on his own computer, not offered by the app | Not verifiable before a review |
| App Review 4.2.7 Remote desktop clients | same | Thin clients for cloud apps not appropriate; no store-like UI | Not a remote desktop; supports the "no store on the phone" decision | — |
| Google Play Device and Network Abuse | support.google.com/googleplay/android-developer/answer/9888379 (read 2026-12-11) | "an app may not download executable code (such as dex, JAR, .so files) from a source other than Google Play … This restriction does not apply to code that runs in a virtual machine or an interpreter where either provides indirect access to Android APIs (such as JavaScript in a webview or browser)." Example of abuse: "a webview with added JavaScript Interface that loads untrusted web content" | Application pages are JavaScript in a WebView: allowed. The Android shell uses `addWebMessageListener` with an origin rule plus a main-frame check, not `addJavascriptInterface`, so app frames get no interface (Read) | — |
| Phone engines | iOS 26.1 WebKit (Simulator Safari), Android Chrome 124 (emulator) | PROBE-01 | Path capability works on both; cookies only on WebKit | The apps' own WKWebView/WebView configuration was not run (Read: navigation policy allows same-origin `/rest/` subframes; WebView cookie defaults are stricter than Chrome's, so O2 would only get worse) |
| Remote access away from home | NA-3, NAS-05/06/64 | The app pages are served from the same origin as `/mobile`, so they travel the same way (Tailscale address over http, Tailscale Serve https → `wss`, allowed home Wi-Fi, Your VPN) and meet the same network admission | No extra rule | Not run over a real tailnet (same-origin reasoning; PROBE-01 used a LAN address, not localhost) |

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- |
| `evidence/probes/webview-app-frame-probe.mjs`, `probe01-*` | Solution Designer | Engine check (PROBE-01) | REQ-002, DEC-002 | Final | Evidence only |
| `evidence/probes/node-phone-app-probe.mjs`, `probe02-*` | Solution Designer | Phone access today + width (PROBE-02) | REQ-002..REQ-005, Q2 | Final | Evidence only |
| `evidence/probes/phone-vault-file-probe.mjs`, `probe03-results.json` | Solution Designer | Vault exposure (PROBE-03) | FU-781-01 | Final | Evidence only |
| `founder-answer.md` | Solution Designer | The plain-words answer and the decisions asked | All | Final for this round | Waits for the founder |
| `follow-ups.md` | Solution Designer | FU-781-01 | — | FU-781-01 sent | — |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why it matters | Resolution / owner | Status |
| --- | --- | --- | --- | --- | --- |
| U-01 | Unknown | Whether a backend query of a stopped app starts it lazily or is refused ("stopped by the user") | Decides what the phone shows for an app that is not running if DEC-003 is "no" | Design of the build | Open |
| U-02 | Unknown | The apps' result screens (lists of leads, dossiers) at 320–360 px | Only the first screens were measured | Build validation with test-vault keys, or Product review | Open |
| U-03 | Unknown | App Review's reading of 4.7 for node-served applications | Possible extra obligations (index, age gate) | The first store submission with the feature; reviewer notes prepared in the build | Open (not verifiable now) |
| R-01 | Risk | A phone-bound page path (O1) is a capability in a URL: anyone who learns it and can reach the node's network acts as that phone on that one application's page routes until the node restarts or the phone is revoked | NA-8 today forbids credentials in URLs (except the WebSocket `access_token`) | Founder decision DEC-002; mitigations in requirements | Open |
| R-02 | Risk | FU-781-01 (phone reads the vault) | Every secret | Its own Task | Sent (urgent) |

## Question 4: what a paired phone reaches today about applications and secrets

Asked again by the PM on 2026-12-11 ("beyond this route"). `R` = Read in code, `M` = Measured (PROBE-02/03).

| Surface | A paired phone today | How established |
| --- | --- | --- |
| Installed applications (GraphQL `listApplications`, `application`) | Reads them: names, descriptions, icons, packages | R (`types/application.ts`: no `requireOwner`) |
| An app's page descriptor `GET /rest/applications/:id/page` | 200: gets the page path with the page token | M |
| An app's page files and backend over REST (`…/assets/*`, `…/backend/{queries,commands,graphql,routes/*}`) | 200 with its Bearer header. So a phone can already *use* an app's backend outside the iframe today; only the iframe cannot carry the header | M (assets), R (backend: `node-route-permissions.test.ts:108` asserts owner and phone) |
| An app's page WebSockets (notifications, backend routes, agent communication) | Refused 4403 `PHONE_ACCESS_ROUTE_REFUSED` | M (notifications), R (others: same rule) |
| Running applications feed `/ws/applications/running` | Refused (not a phone WebSocket route) | R |
| Status, configuration read, execution-resource read, selection preview (NAS-63) | Allowed; secret fields come back as `secretState` (`SET`/`NOT_SET`/…), never the value | M (configuration), R (rest) |
| Start, stop, reload, configure, link trust (749 REQ-008) | Refused 403 `NODE_ROUTE_NOT_PERMITTED` | M (`ensure-ready`), R (rest) |
| Signed list, installing, updating, removing, file upload (NAS-61) | Refused | R |
| An app's computers (list and screen, NAS-70/71) | Refused | R |
| An app's agent activity (GraphQL `application-agent-activity.ts`) and its runs | Readable; app runs show in the phone's run list when "Show application runs" is on, with their conversations | R |
| Vault values through GraphQL | Not readable: `getSecretVaultStatus` gives health only; provider settings give `apiKeyConfigured: boolean` | R |
| Vault files, app data folders, any node file (`/rest/node-files/content`) | **Readable**, including the vault database and its root key → every secret | M (PROBE-03) → FU-781-01, now autobyteus-782 |
| Writes outside the owner-action list (server settings, provider keys and other GraphQL mutations without `requireOwner`) | Allowed by the API, though the phone shell shows no Settings. Known: the node access model defers "phone limits inside reachable endpoints (folders, `createWorkspace`, settings, terminal)" to slice 2, autobyteus-441 | R (`node_access_model.md` "Later" row) — no new follow-up; already tracked by 441 |

**What must never reach the phone** (the rule a v1 keeps): an application's secret values (configuration secrets live in the vault and are given only to the app's backend on the node), the vault and its root key, the owner credential, the signed list and install actions, and owner application controls (stop, reload, configure, link trust). A v1 adds none of these; it only lets the phone's own authority reach the app page's routes it already reaches over REST, plus the page WebSockets. The vault-file exposure is the one existing hole (autobyteus-782).

## Requirement Implications

- Possible: yes, with server and phone-shell work. Platforms and store rules do not block; four AutoByteus rules do (B1–B4).
- B1 decides the design: the only way that worked on both engines is a capability in the page path (PROBE-01).
- The two real applications need no change for phone width (PROBE-02).

## Notes For Architecture Design (for the build ticket, after the founder decides)

- The page path is already the single place every page URL is built from (`buildApplicationHostTransport`, `resolveApplicationAssetUrl`, the SDK's transport); a phone-bound page path needs no SDK or app change.
- The gate change belongs in the node access gate (a new client-identity source on page routes only), not in each page route; revocation must close the page's sockets (open-socket registry keyed by identity, NA-11).
- `PHONE_WEBSOCKET_ROUTES` gains the three page WebSockets (not the computer screen) and `/ws/applications/running`.
- 774 owns the application list stores now being rewritten; the phone list reuses its catalog model after 774 merges.

## Base refresh after 774 (2026-12-11)

- 774 merged into origin/personal (`89cb279a5a`, released 1.5.16-beta.4). Ticket branch fast-forwarded to `0444abdec0`; base for the build is now `origin/personal@0444abdec0`.
- Premises rechecked on the new base: the phone still blocks applications (`mobileFeatureGates.ts:16,56`, `MobileRemoteAccessShell.vue:50`); the owner-only application actions are unchanged (`node-route-permissions.ts:95-108`); `PHONE_WEBSOCKET_ROUTES` still has no application route; `ApplicationRunningChip.vue` and `ApplicationIconTile.vue` exist under the names the UI/UX spec uses. `ENABLE_APPLICATIONS` remains only in the setting policy (retired by 774 REQ-006).
- Architecture investigation continues on this base; design waits for the requirements approval (DEC-002).

## PROBE-04 — phone page pass in a real Fastify route (2026-12-11)

- Script: `evidence/probes/phone-page-pass-route-probe.mjs`; result `evidence/probes/probe04-phone-page-pass-route.json`. Run in a throwaway `/tmp` folder linked to the main checkout's installed server dependencies (Fastify 5.12.7, the version `autobyteus-server-ts/package.json` pins); no node, no data, no credentials.
- Result: `pp.<deviceId>.<mac>` (86 characters) matches `/rest/application-pages/:applicationId/:pageToken/assets/*`, 200; the route params are set in `onRequest`, where the node access gate runs; the pass needs no URL encoding; owner page tokens (base64url) never contain `.`, so the two forms are told apart by shape.
- Architecture reads for the design (base 0444abdec0): `node-access-gate.ts`, `node-credential-resolver.ts`, `credential-verification.ts`, `phone-credential-verifier.ts`, `node-access-composition.ts:94-114`, `application-pages.ts`, `application-page-origin.ts`, `redact-sensitive-url.ts:15-19` (page token segment redacted in logs), `application-configuration.ts` (route) and the SDK change shape, `applicationHostStore.ts:146,326`, `runningApplicationsFeed.ts:22` (already authenticated), `runningApplicationsStore.ts:38`, `authorizedTransport.ts`, `mobileFeatureGates.ts`.
