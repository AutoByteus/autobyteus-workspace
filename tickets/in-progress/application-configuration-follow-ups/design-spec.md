# Design Spec — Round A: application pages isolated from the node (autobyteus-39 item 1)

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline: SR-001, REQ-001…REQ-007 with AC-001…AC-008 (item 1), refined in SR-002 (sandbox flags, see Data Contract). Approved by the Solution Designer within the direction, with the user informed (message to Ryan, 2026-12-01).
- Behavior-defining supplements: none
- User approval of the design: `Not required` (the Task does not ask for it; no contract decision needs Ryan)
- Design status: `Ready`
- Canonical investigation notes: `tickets/in-progress/application-configuration-follow-ups/investigation-notes.md`
- Authorities read (2026-12-01): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (repository root), `autobyteus-server-ts/docs/design/node_access_model.md` (DESIGN.md "Node access and security"; this change updates it), `GLOSSARY.md` (sections checked: Nodes, Application Configuration)
- Project design-principle conflicts or discrepancies: none

Rounds B (items 2, 3, 4) and C (item 5, if Ryan chooses any) get their own SR entries and design sections later. This spec covers Round A only.

## Current-State Read

The Studio host (`ApplicationSurface.vue` → `ApplicationIframeHost.vue`) loads the app's entry HTML from `<rest>/application-bundles/<appId>/assets/ui/<entry>` (`application-bundle-service.ts` l.73-81, `applicationLaunchDescriptor.ts` l.51-66). The iframe has no sandbox (`ApplicationIframeHost.vue` l.2-8), so the page is same-origin with the node. The desktop attaches the owner credential to every request to the node (`electron/nodeAccess/nodeCredentialAttacher.ts` l.17-43). The node's origin rule admits the node's own origin (`remote-access-request-origin.ts` l.25-51). So page script holds full owner authority over the node: NAS-18 in `node_access_model.md` records this as "Works, with owner authority (narrowed in slice 2)".

The page reaches its backend through URLs the host posts in the bootstrap (`applicationHostTransport.ts` l.16-36): REST `/rest/applications/<id>/backend/{queries,commands,graphql,routes/*}` (`api/rest/application-backends.ts` l.14-120) and WebSockets `/ws/applications/<id>/backend/notifications`, `/backend/routes/*` and `/agent-communication/*` (`api/websocket/application-backend-notifications.ts` l.20, `application-backends.ts` l.19, `application-agent-communication.ts` l.32). The product's only caller of these seven routes is that transport (`grep` in the investigation notes, F-03). The devkit uses `/graphql` and `/rest/applications/<id>/backend/reload`, which is an availability route (`api/rest/application-availability.ts` l.33).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 15 production files in two packages (server `api/security`, `api/rest`, `api/websocket`, a new `application-platform/page-access` owner, the composition root; web application host components and utils), plus the node access model, the glossary and app-author docs. No new subsystem or persistence.
- Architectural risk: `High`
- Risk rationale: it changes the node's security boundary (the origin rule, a new kind of URL secret, the route families of every application) and the host↔page contract every installed app depends on.
- Escalation trigger: return a `Design Impact` if any of these turn out false:
  - Electron's Chromium sends `Origin: null` from the sandboxed frame.
  - The desktop attaches the credential to the sandboxed frame's requests.
  - A maintained app needs a sandbox permission beyond `allow-scripts allow-forms allow-modals`.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Probe (Measured) | `probes/sandbox-origin-probe.mjs`, `evidence/SD-01-sandbox-origin-probe.log` | Sandboxed page: origin `null`; fetch and WebSocket send `Origin: null` with preflight; module script is CORS-fetched with `Origin: null`; `localStorage` throws | The node must admit `Origin: null` on the page's own routes, including its assets | Electron's Chromium: confirm in the desktop E2E |
| Probe (Measured) | `probes/sandbox-flags-probe.mjs`, `probes/sandbox-clipboard-probe.mjs`, `evidence/SD-02-sandbox-flags-probe.log` | Without `allow-forms` a form's `submit` event never fires. Without `allow-modals`, `prompt()` returns `null` silently. With both, they work. Clipboard (async and `execCommand`) works in the sandbox with a user gesture and `allow="clipboard-write"` | Sandbox flags `allow-scripts allow-forms allow-modals`; iframe `allow="clipboard-write"` | — |
| Read | `applications/brief-studio/frontend-src/*.js` (forms l.95, l.352; `prompt` runtime l.172), `socratic-math-teacher` (forms l.68, l.372; `prompt` l.328), Lead Radar worktree (form, clipboard, `_blank` links) | Maintained apps need forms and `prompt` | Same | — |
| Read | `electron/shell/workspace-shell-window.ts` l.52-59 | The app window denies every `window.open` and every navigation | `allow-popups` changes nothing for users; not granted | — |
| Read | `node-access-plugin.ts` l.38-66; `@fastify/cors` delegator | CORS grants follow the origin rule; preflights are answered by the CORS hook before routing to a specific route (route pattern `*`) | Opaque-origin admission reads the path for `OPTIONS` and the route pattern otherwise | — |
| Read | `request-refusal.ts` l.27-31, `redact-sensitive-url.ts` | Refusal lines log the redacted URL; only query keys are redacted | The page token is redacted in paths too | — |
| Read | `rendererConsoleDiagnostics.ts` l.6; `ApplicationIframeHost.vue` l.139-141; `ApplicationSurface.vue` l.176 | Host logs the full iframe src, and the desktop forwards these console lines to its log | Log app id and launch id only | — |
| Read | `api/rest/application-backend-route-handlers.ts` l.43-58 | App route requests drop the node credential header before the worker | Unchanged | — |

## Intended Change

The app page runs in an opaque origin: the iframe sandbox plus the same sandbox policy in a CSP header on everything the node serves for an app. It reaches only URLs under its own **application page path**, `/application-pages/<applicationId>/<pageToken>`. The page token is an unguessable value the node derives for each application. The node admits `Origin: null` only on application page paths, and every application page route checks the token. The backend gateway routes and the three app WebSockets move from `/applications/<id>/…` to the page path (clean cut). The host gets the page path from a new owner REST route and builds the iframe src and the bootstrap transport from it. The handshake accepts the opaque-origin page by its window. Already-built bundles need no change.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002. Areas changed:
  - the node's origin rule and CORS grant (admitting `Origin: null` on page paths);
  - a new application page token owner;
  - the application backend gateway REST routes, the three application WebSockets and the asset route (moved or added under the page path, with the sandbox policy);
  - a new page descriptor route;
  - URL redaction;
  - the Studio application host (descriptor, iframe, handshake, transport, logging);
  - removal of `entryHtmlAssetPath`;
  - `node_access_model.md`, `GLOSSARY.md` and the app-author docs.
- Derived consumers:
  - `ApplicationBundle.entryHtmlAssetPath` feeds GraphQL `Application.entryHtmlAssetPath`, the web store and `ApplicationSurface`. All are removed or replaced by the page descriptor.
  - The bootstrap `transport` feeds the frontend SDK. Its shape is unchanged and only the values move, so no SDK change.
  - Node access scenario tests (`tests/architecture/node-access-boundaries.test.ts` checks that every NAS ID is named by a test): the new and changed NAS IDs get tests.
- Deliberately left alone:
  - the standalone host's same-origin page (F-11; it serves only its own app);
  - extension pages and user-file previews (already isolated);
  - the frontend SDK and the iframe contract version (4; wire shape unchanged);
  - `/rest/applications/<id>/{configuration, execution-resource-configurations, availability, backend/reload}` (Studio and devkit owner routes, not page traffic);
  - `/rest/application-bundles/<id>/assets/*` for icons (kept, with the sandbox policy added);
  - the app worker and its bridge.
- Follow-ups: none found in Round A.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Requirement / AC IDs | Trigger | Existing Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | REQ-001…REQ-004 / AC-001, AC-003, AC-005, AC-007 | User opens an app; page script calls URLs | Same-origin page, any node route | Opaque page; only page-path routes admit `Origin: null`; token checked | DS-001, DS-002, DS-003 |
| BEH-002 | Contract | REQ-005, REQ-007 / AC-002, AC-008 | Page load | Ready/bootstrap checked by node origin | Checked by window identity and `"null"` origin; transport values under the page path | DS-001, DS-004 |
| BEH-003 | System | REQ-004 / AC-004 | Previewed HTML or extension page requests | `Origin: null` refused | Refused everywhere except page paths, where the token is required | DS-003 |
| BEH-004 | Operational | REQ-006 / AC-006 | Devkit | `/graphql`, `/rest/applications/<id>/backend/reload` | Unchanged | — |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `probes/sandbox-origin-probe.mjs`, `evidence/SD-01-…log` | Origin behavior of sandboxed pages | REQ-001…REQ-004 | Premise of the admission rule | Current |
| `probes/sandbox-flags-probe.mjs`, `probes/sandbox-clipboard-probe.mjs`, `evidence/SD-02-…log` | Sandbox flags maintained apps need | REQ-005 | Premise of the sandbox policy | Current |

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change` (security)
- Current design issue found: `Yes`
- Structural triggers that fire:
  - **Data contract (17):** new wire paths, the page descriptor, the page token and the CSP policy. Designed first, below.
  - **Several kinds or forms (1):** three kinds of `Origin: null` content (app page, previewed file, extension page) and two request forms (fetch with preflight, WebSocket upgrade, plus no-cors subresources). Each is traced in the Data Contract Validation table.
  - **Legacy cleanup (8):** the old `/applications/<id>/backend/*` gateway routes and three WebSockets would stay beside the new ones. Response: move them, no dual path.
  - **Hidden dependency (16):** the page token owner is created in the composition root and passed to the page routes only (the security rule checks paths and never tokens, see Dependency Rules). No lookup. (Wording corrected after ARCH-REV-001 N-1.)
  - **Empty indirection (13):** `ApplicationPageTokens` is not a forwarder: it owns the secret and the derivation.
  - **Derived data (11):** see Change Scope.
  - Triggers checked that do not fire: authoritative boundary (routes call the same gateway contracts as today); repeated coordination.
- Deliberate deviations: none
- Root cause classification: `Boundary Or Ownership Issue`. App page content shares the node's origin, so the node cannot tell app traffic from Studio traffic.
- Refactor needed now: `Yes`. The gateway routes move under the page path, and `entryHtmlAssetPath` is removed.
- Evidence: F-01…F-07
- Design response: as Intended Change
- Intentional deferrals and residual risk:
  - The page can still trigger no-cors GET subresource loads or navigations to node URLs with the owner credential. It cannot read the responses. Previewed HTML files can already do the same (NAS-17).
  - A server restart rotates page tokens, so an open app's calls fail until the user re-enters the app or reloads it.

## Terminology

- **Application page**: an application's UI as the node serves it to the host. It runs in an opaque origin.
- **Application page path**: `/application-pages/<applicationId>/<pageToken>`. The page's assets and its only node endpoints live under it.
- **Application page token**: the unguessable path segment that makes requests from the app's own page distinguishable from other `Origin: null` content. It is not a credential: the owner credential is still required (NA-1).
- Added to `GLOSSARY.md` under a new "Applications" heading next to "Application Configuration".

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths in this scope:
  - `/rest/applications/:applicationId/backend/{queries/:q, commands/:c, graphql, routes/*}`;
  - `/ws/applications/:applicationId/backend/notifications`, `/backend/routes/*`, `/agent-communication/*`;
  - `ApplicationBundle.entryHtmlAssetPath` and GraphQL `Application.entryHtmlAssetPath`;
  - `ApplicationIframeLaunchDescriptor.expectedIframeOrigin`.
- Compatibility wrappers, dual paths or legacy fallbacks kept: `None`

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; `node_access_model.md` and `autobyteus-web/docs/application-bundle-iframe-contract.md` are updated to match.
- Shown to the user: summarised in the Round A message to Ryan; no decision needed from him.

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Application page descriptor | REST `GET /rest/applications/:applicationId/page` (Studio host ← node) | `pagePath` | REST/WS-base-relative page path `/application-pages/<urlencoded id>/<token>` | `api/rest/application-pages.ts` from `ApplicationPageTokens` | `buildApplicationHostTransport` (bootstrap transport) |
| | | `entryAssetPath` | `${pagePath}/assets/<entryHtmlRelativePath>` (for example `…/assets/ui/index.html`) | same, with `ApplicationBundle.entryHtmlRelativePath` | `buildApplicationIframeLaunchDescriptor` (iframe src) |
| Application page token | URL path segment | — | `base64url(HMAC-SHA256(processSecret, applicationId))`, 43 characters. `processSecret` is 32 random bytes made at process start and never stored or logged | `ApplicationPageTokens.tokenFor` | `ApplicationPageTokens.verify` (constant-time) in the page routes' hook |
| Page route families | HTTP/WS (page → node) | — | REST `<rest>/application-pages/:applicationId/:pageToken/assets/*`, `…/backend/queries/:queryName`, `…/backend/commands/:commandName`, `…/backend/graphql`, `…/backend/routes/*`. WS `<ws>/application-pages/:applicationId/:pageToken/backend/notifications`, `…/backend/routes/*`, `…/agent-communication/*` | route registration | page (SDK via bootstrap transport); origin rule; CORS grant |
| Bootstrap `transport` (unchanged shape) | postMessage host → page | 4 URLs | Now under the page path | `buildApplicationHostTransport` | frontend SDK |
| Application page sandbox policy | HTTP response header on page assets, icon assets, page backend route responses | `Content-Security-Policy` | `sandbox allow-scripts allow-forms allow-modals` (set last, overwriting any header an app route sets) | the asset routes and the backend route handler | browser |
| Iframe attributes | Studio DOM | `sandbox`, `allow` | `allow-scripts allow-forms allow-modals`; `clipboard-write` | `ApplicationIframeHost.vue` | browser |

- Identities and relationships: one page token per application id per server process. The page path embeds the application id, and the token binds it: a token verifies only for its own id. The descriptor is per application. The host keeps it with the launch descriptor.
- Invariants and lifecycle:
  - Tokens are not stored. They are valid while the process runs and the application is in the catalog: the page routes still go through the gateway, which refuses an unknown application as today.
  - A restart makes new tokens.
  - `Origin: null` is admitted only on page paths, and every page route verifies the token whatever the Origin.
- Examples:
  - Descriptor: `{"pagePath":"/application-pages/pkg%3Abrief-studio%3Abrief-studio/Xc1…43chars","entryAssetPath":"/application-pages/pkg%3Abrief-studio%3Abrief-studio/Xc1…/assets/ui/index.html"}`
  - Bootstrap transport: `{"backendBaseUrl":"http://127.0.0.1:29695/rest/application-pages/pkg%3A…/Xc1…/backend","backendNotificationsUrl":"ws://127.0.0.1:29695/ws/application-pages/pkg%3A…/Xc1…/backend/notifications","backendWebSocketBaseUrl":"ws://…/ws/application-pages/…/backend/routes","agentCommunicationWebSocketBaseUrl":"ws://…/ws/application-pages/…/agent-communication"}`
  - Wrong token: `POST …/application-pages/<id>/AAAA…/backend/graphql` → 404 `{"code":"APPLICATION_PAGE_NOT_FOUND"}`, and the handler does not run.

### Data Contract Validation

| Use Case / Scenario ID | Flow Step (Refusals Included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-001 | Host loads the setup page, then enters the app: `GET /rest/applications/<id>/page` (Studio origin, owner) | token owner, bundle entry path | — | Yes |
| SCN-001 | Iframe navigates to `entryAssetPath` (no Origin on the navigation) → assets with the sandbox CSP; `./app.js` module (Origin `null`) admitted on the page path, token verified | page path | — | Yes |
| SCN-003 | Page posts ready (`event.origin === "null"`, `event.source === iframe.contentWindow`) → host posts bootstrap with `targetOrigin "*"` | transport from `pagePath` | — | Yes (already-built SDK unchanged: it posts ready with `*` and checks the host's origin) |
| SCN-001 | SDK `fetch` to `backendBaseUrl/graphql` with JSON → preflight `OPTIONS` (route `*`): path is a page path → CORS grants `null`; actual `POST` admitted by route pattern, token verified, gateway called | — | app data | Yes |
| SCN-001 | Notifications / agent communication / backend WebSocket upgrades with `Origin: null` on the page path | — | — | Yes |
| SCN-002 | Page calls `/graphql`, `/rest/applications/<id>/configuration`, `/rest/node-access`, `/ws/terminal` with `Origin: null` | — | — | Refused 403 `REMOTE_ACCESS_ORIGIN_REFUSED` by the node |
| SCN-002 | App A's page calls `/rest/application-pages/<B>/<tokenA>/…` | — | — | 404: the token does not verify for B |
| SCN-004 | Previewed HTML or extension page calls a page path with a guessed token, or any other route | — | — | 404, or 403 by the origin rule |
| SCN-001 | User re-enters or reloads the app; Studio refetches the descriptor (same token) | — | — | Yes |
| SCN-001 | App removed: page routes → gateway refuses the unknown app as today; the descriptor route answers 404 | — | — | Yes |
| SCN-005 | Devkit `/graphql` and `/backend/reload` with no Origin | — | — | Unchanged |

- Checks run against real dependencies: SD-01 and SD-02 (real Chromium). Electron's Chromium and the desktop credential attacher are confirmed in the API/E2E desktop run (Verification Intent of AC-001 and AC-002).
- Contract changes the validation caused:
  - Sandbox flags gained `allow-forms` and `allow-modals` (SD-02). This refines REQ-001 ("no forms" is dropped; popups and top navigation stay forbidden). Recorded as SR-002.
  - `OPTIONS` admission reads the path, because preflights are routed to the CORS catch-all.

## Persisted Data / State Transition Decision

- Decision: `Not Affected`. Nothing is stored: tokens are derived per process, and descriptors are computed.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001, BEH-002 | User enters an app | Page bootstrapped | `ApplicationSurface` | Launch with the page path |
| DS-002 | Primary End-to-End | BEH-001 | Page SDK call | Backend result | Node gate + page routes | The only sanctioned page traffic |
| DS-003 | Primary End-to-End | BEH-001, BEH-003 | Any `Origin: null` request | Admitted or refused | Node origin rule | The isolation itself |
| DS-004 | Return-Event | BEH-002 | Page ready message | Bootstrap delivered | `ApplicationIframeHost` | Opaque-origin handshake |

## Primary Execution Spine(s)

- DS-001: `ApplicationSurface → GET /rest/applications/:id/page (application-pages route) → ApplicationPageTokens.tokenFor → descriptor → ApplicationIframeLaunchDescriptor → ApplicationIframeHost (sandboxed iframe src = entryAssetPath)`
- DS-002: `Page SDK → (preflight: CORS grant on page path) → Origin rule (admits null on page route) → NodeAccessGate (owner credential) → page-routes hook (ApplicationPageTokens.verify) → backend route handler → ApplicationBackendApiGateway → worker`
- DS-003: `Request with Origin: null → Origin rule: page path? → yes: continue to gate and token hook / no: 403 REMOTE_ACCESS_ORIGIN_REFUSED`
- DS-004: `Page postMessage(ready, "*") → ApplicationIframeHost (source === contentWindow, origin "null") → ApplicationSurface builds bootstrap → ApplicationIframeHost.postMessage(bootstrap, "*")`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | Studio asks the node where the app's page lives and loads it sandboxed | application, page descriptor, iframe | `ApplicationSurface` | logging without the token |
| DS-002 | The page's calls are admitted only under its own page path and reach the existing gateway | page path, page token, gateway | node gate + page routes | CORS, URL redaction |
| DS-003 | Opaque-origin requests have one admission rule | origin | origin rule | — |
| DS-004 | Handshake with a page that has no origin | ready, bootstrap | `ApplicationIframeHost` | — |

## Ownership Map

- `ApplicationPageTokens` (new, `src/application-platform/page-access/application-page-tokens.ts`): owns the process secret, `tokenFor(applicationId)` and `verify(applicationId, token)`.
- Application page routes (new, `src/api/rest/application-pages.ts` and `src/api/websocket/application-pages.ts`): register the page route families inside an encapsulated plugin whose `onRequest` hook verifies the token (404 `APPLICATION_PAGE_NOT_FOUND`), plus the descriptor route. The route handlers are the existing backend REST, WebSocket and asset handlers, registered with the page base.
- Application page origin rule (new, `src/api/security/application-page-origin.ts`): `isApplicationPagePath(path)` and `admitsApplicationPageOrigin({ method, route, path })`, used by `node-access-plugin.ts` for both the origin hook and the CORS delegator. The security layer owns the rule; it knows the page route prefix the way `node-route-permissions.ts` knows other route prefixes. It does not verify tokens (the page routes do).
- Sandbox policy constant: `APPLICATION_PAGE_SANDBOX_POLICY` in `src/api/rest/application-page-sandbox-policy.ts`, used by both asset routes and the backend route handler.
- `ApplicationSurface.vue`: fetches the descriptor and owns the launch.
- `ApplicationIframeHost.vue`: owns the iframe and the handshake.

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner | Why It Exists | Must Not Own |
| --- | --- | --- | --- |
| `GET /rest/applications/:id/page` | `ApplicationPageTokens` + bundle service | Transport for the descriptor | Token rules |

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `/rest/applications/:applicationId/backend/{queries,commands,graphql,routes/*}` registrations | Only caller was the host transport | Same handlers under `/rest/application-pages/:applicationId/:pageToken/backend/*` | `/backend/reload` (availability) stays |
| `/ws/applications/:applicationId/{backend/notifications, backend/routes/*, agent-communication/*}` | Same | `/ws/application-pages/:applicationId/:pageToken/…` | — |
| `ApplicationBundle.entryHtmlAssetPath`, `withAssetPaths` entry part, GraphQL `Application.entryHtmlAssetPath`, web query field, store field | Entry comes from the descriptor | `entryAssetPath` | `iconAssetPath` stays |
| `expectedIframeOrigin` (descriptor), origin compare in `ApplicationSurface.handleReady` and `ApplicationIframeHost` | Page origin is always `"null"` | Window-identity check | — |
| Tests that call the old paths (`autobyteus-web/tests/e2e/application-configuration-probe.mjs` l.257, l.283; server e2e/integration tests of backend routes) | Paths moved | Page paths from the descriptor | DESIGN rule 11 |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| CORS grant for `null` on page paths | DS-002 | origin rule | Delegator uses the same `admitsApplicationPageOrigin` | Preflight | Granting `null` elsewhere would open node APIs to other `null` content in the browser |
| URL redaction | DS-002, DS-003 | refusal log | `redactSensitiveUrl` replaces the token segment of `/application-pages/<id>/<token>` with `[REDACTED]` | NA-8 spirit | Token in logs |
| Host logging | DS-001 | Studio | Log app id and launch id, not the src | Desktop log forwarding | Token in desktop logs |
| Sandbox policy header | DS-001, DS-002 | asset routes, backend route handler | One constant | REQ-001 "wherever served" | A route that forgets it |

## Ownership Boundaries / Boundary Encapsulation Map

| Authoritative Boundary | Internal Mechanism | Callers | Forbidden Bypass | Fix If Too Thin |
| --- | --- | --- | --- | --- |
| `ApplicationPageTokens` | process secret, HMAC | page routes hook, descriptor route | Building or parsing tokens anywhere else | Add a method there |
| Origin rule (`node-access-plugin` + `application-page-origin.ts`) | path/route checks | — | A route admitting `Origin: null` by itself | — |

## Dependency Rules

- `api/rest/application-pages.ts` and `api/websocket/application-pages.ts` → `ApplicationPageTokens` (passed in), plus the existing gateway contracts.
- `api/security/application-page-origin.ts` depends on nothing in application code: it knows only the path prefixes `/rest/application-pages/` and `/ws/application-pages/` and the route pattern prefix.
- The composition root (`build-studio-server.ts`) creates `ApplicationPageTokens` once and passes it to `registerRestRoutes` and `registerWebsocketRoutes`.
- Forbidden: web code constructing page paths itself (it takes `pagePath` and `entryAssetPath` as given); any route outside the page families admitting `Origin: null`.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `ApplicationPageTokens.tokenFor(applicationId)` / `.verify(applicationId, token)` | application page | derive / check | application id + token | Real owner (secret) |
| `GET /rest/applications/:applicationId/page` → `{ pagePath, entryAssetPath }` | application page | descriptor | application id | 404 for an unknown app |
| `admitsApplicationPageOrigin({ method, route, path })` | request | `Origin: null` admission | route pattern; path for `OPTIONS` | — |
| `buildApplicationHostTransport(endpoints, pagePath)` | bootstrap transport | URL building | page path | Replaces `(endpoints, applicationId)` |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Action |
| --- | --- | --- | --- | --- |
| page, path, token | application page / application page path / application page token | Yes | Yes (new; glossary added) | — |
| route families | `/application-pages/...` | Yes | Yes | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Area | Decision | Why |
| --- | --- | --- | --- |
| Opaque-origin page with CSP | Extension pages, user files | Reuse pattern | Same approach, different reach |
| Backend REST/WS handlers | `api/rest/application-backends.ts`, `api/websocket/application-*.ts` | Extend (base path parameter) | No duplicated handlers |
| Admission | `node-access-plugin.ts` origin hook + CORS delegator | Extend | One place decides origin |
| Redaction | `redact-sensitive-url.ts` | Extend | — |

## Target Subsystem / Folder / File Mapping

Server (`autobyteus-server-ts/src`):

| File | Change | Responsibility |
| --- | --- | --- |
| `application-platform/page-access/application-page-tokens.ts` | Add | Secret, `tokenFor`, `verify` |
| `api/security/application-page-origin.ts` | Add | Page path recognition and `Origin: null` admission |
| `api/security/node-access-plugin.ts` | Modify | Origin hook and CORS delegator: `originPolicy.isAllowed(headers) \|\| (origin === "null" && admitsApplicationPageOrigin(...))` |
| `api/security/redact-sensitive-url.ts` | Modify | Redact the token path segment |
| `api/rest/application-page-sandbox-policy.ts` | Add | The CSP constant |
| `api/rest/application-pages.ts` | Add | Encapsulated page REST plugin: token hook, assets route (with policy), backend routes (registered by `registerApplicationBackendRoutes(pages, deps, base)`), and the descriptor route `/applications/:applicationId/page` (outside the token hook) |
| `api/rest/application-backends.ts` | Modify | Takes the base path; sets the policy header last on route responses |
| `api/rest/application-bundles.ts` | Modify | Sends the policy on icon/asset responses |
| `api/rest/index.ts` | Modify | Registers the page plugin instead of the backend routes; receives `pageTokens` |
| `api/websocket/application-pages.ts` | Add | Encapsulated WS plugin with the token hook, registering the three app WebSockets under the page base |
| `api/websocket/application-backend-notifications.ts`, `application-backends.ts`, `application-agent-communication.ts` | Modify | Path parameter (page base) |
| `api/websocket/index.ts` | Modify | Register via the page plugin |
| `compositions/build-studio-server.ts` | Modify | Create `ApplicationPageTokens`, pass it in |
| `application-bundles/domain/models.ts`, `services/application-bundle-service.ts`, `providers/file-application-bundle-provider.ts` | Modify | Remove `entryHtmlAssetPath` |
| `api/graphql/types/application.ts` | Modify | Remove `entryHtmlAssetPath` |

Web (`autobyteus-web`):

| File | Change | Responsibility |
| --- | --- | --- |
| `components/applications/ApplicationIframeHost.vue` | Modify | `sandbox`, `allow`; handshake by window; post `*`; log without src |
| `components/applications/ApplicationSurface.vue` | Modify | Fetch the descriptor before committing a launch; no origin compare; transport from `pagePath`; error state when the fetch fails (existing `failLaunch`) |
| `utils/application/applicationLaunchDescriptor.ts` | Modify | Inputs `entryAssetPath`; remove `expectedIframeOrigin` |
| `utils/application/applicationHostTransport.ts` | Modify | From `pagePath` |
| `utils/application/applicationAssetUrl.ts` | Modify if needed | Accepts the page entry path (REST-base-relative) |
| `graphql/queries/applicationQueries.ts`, `stores/applicationStore.ts`, generated types | Modify | Remove `entryHtmlAssetPath` |

Docs:

| File | Change |
| --- | --- |
| `autobyteus-server-ts/docs/design/node_access_model.md` | Origin rule: `Origin: null` admitted only on application page paths. NAS-18 rewritten. New scenarios: NAS-47 (page reaches its own routes), NAS-48 (page refused on node APIs and Studio WebSockets), NAS-49 (page refused on another app's page path), NAS-50 (previewed file or extension page refused on page paths without the token). NA-8 note on the page token. |
| `GLOSSARY.md` | Applications: the three terms |
| `autobyteus-web/docs/application-bundle-iframe-contract.md`, `docs/custom-application-development.md` | Isolation contract (REQ-007) |
| `autobyteus-server-ts/docs/modules/` application docs that list the backend routes | New paths |

## Change Sequence

1. Server: `ApplicationPageTokens`, the page plugins with handlers moved under the base, the descriptor route, the origin rule plus CORS, redaction, the policy headers, and removal of `entryHtmlAssetPath`.
2. Web host: descriptor fetch, sandboxed iframe, handshake, transport.
3. Tests: server unit and integration (origin admission table, token hook, CORS preflight, redaction); node-access scenario tests NAS-18 and NAS-47…50; web component specs; updated e2e probes. API/E2E runs the real-Chromium/Electron proof (AC-001…AC-007) with Brief Studio, Socratic Math Teacher and the configuration fixture as built.
4. Docs.

## Examples

Good (the only origin decision):

```ts
const origin = request.headers.origin;
const allowed = originPolicy.isAllowed(request.headers)
  || (origin === "null" && admitsApplicationPageOrigin({ method: request.method, route: request.routeOptions.url, path: pathOf(request.url) }));
```

Bad: a page route handler that checks `origin === "null"` itself, or a second CORS rule inside the page plugin. Either would split the admission decision across two owners.

## Risks

- Electron behavior differs from Chromium: checked by the desktop E2E (escalation trigger).
- Third-party apps that use browser storage or cookies break (DEC-003). Documented.
- Token rotation on server restart: open apps fail until the user re-enters or reloads them. The node restarts only with the desktop app or a node update.

---

# Design Spec — Round B: standalone configuration command, secrets of dropped applications, setup header (autobyteus-39 items 2, 3, 4)

## Solution And Approval Basis

- Current solution revision ID: `SR-005` (revised for ARCH-REV-002 AR-B01; first written in SR-004)
- Approved requirements: REQ-008…REQ-011 with AC-009…AC-014 (SR-004):
  - REQ-008 was approved within the direction (SR-001) and refined in SR-004.
  - REQ-009…REQ-011 were decided by the Solution Designer under Ryan's explicit delegation (2026-12-01).
- User approval of the design: `Not required`
- Design status: `Ready`
- Authorities read (2026-12-01; same session as Round A): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`, `GLOSSARY.md` (Application Configuration), `autobyteus-server-ts/docs/design/data_migration_guideline.md` (checked: no schema change)
- Conflicts: none
- Round A is delivered (SR-003). Its part above is history.

## Current-State Read

- **Item 2.**
  - The standalone host opens its data dir (`.env`, `db/production.db`, migrations, Prisma, the vault chosen by `selectSecretVaultSource`) in `initializeStandaloneProcessResources` (`start-standalone-application-host.ts` l.116-196).
  - It builds `ApplicationConfigurationService` inside `buildApplicationPlatformRuntime` (l.120-124 there).
  - Each app's rows live in `<data dir>/applications/<id>/…/platform.sqlite`, opened per call (`application-platform-state-store.ts` l.145-200).
  - The provisioning commands (`secrets:import`, `test-vault setup`) already open a data dir's vault from their own process (`secret-management/provisioning/writable-vault-target.ts`).
  - The devkit resolves the standalone target in two places with literal paths:
    - `commands/start.ts` l.14-48: `.autobyteus/standalone-data`, the package from `output.packageRoot`;
    - `development/standalone-development-session.ts` l.26-27: `.autobyteus/dev/package`, `.autobyteus/dev/data`.
- **Item 3.**
  - `ApplicationCatalogTransitionService.runPackageTransitionExclusive` removes secrets only for `kind === "remove"` (l.124-126), using `removedApplicationIds`, i.e. old *valid* ids missing from the candidate's *valid* apps (`application-catalog-transition-plan.ts`).
  - `reloadAndReenter` never removes.
  - Invalid apps live in `snapshot.diagnostics` / `candidate.diagnostics` with their `applicationId` and `packageId` (`application-catalog-snapshot.ts` l.3-11).
  - The live snapshot's diagnostics are not in `oldApplicationIds`, so a removal never reaches an invalid app.
- **Item 4.**
  - `ApplicationLaunchSetupPanel.vue` l.7-20 renders fixed `title`/`heading`/`description`.
  - Slot views load in `loadSetup` (l.300-340); configuration loads through `useApplicationConfiguration` (`hasFields`, `loading`).
  - The panel serves the setup page and the in-app Configure panel (`presentation`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`. About 12 production files across the devkit (a new command, shared standalone target resolution), the server (a standalone configuration access export, a data-dir opener shared with the host, a transition rule), the web panel and two localization files, plus docs.
- Architectural risk: `High`
  - Item 3 deletes persisted secrets (data-loss surface). The rule that keeps invalid apps' secrets is the guard.
  - Item 2 adds a second writer process to a data dir and a new path that handles secret values (input, output and logs must stay value-free).
- Escalation trigger:
  - Return a `Design Impact` if a second process cannot safely write a data dir a running host uses (SQLite busy failures in normal use, or vault bootstrap not idempotent for an existing vault).
  - Also return one if "invalid" and "gone" cannot be told apart for any supported package source (local folder, archive, built-in).

## Architecture Investigation Evidence

| Source | Path | Observation | Decision Supported | Uncertainty |
| --- | --- | --- | --- | --- |
| Read | `secret-management/provisioning/writable-vault-target.ts` | Provisioning commands migrate, bind Prisma and open the vault for an explicit database location, in their own process | The config command opens the data dir the same way (reusing the opener, not copying it) | — |
| Read | `application-platform-state-store.ts` l.145-200 | `platform.sqlite` is opened per call, transactions are short, and there is no busy timeout | Two processes writing occasionally is fine; no retry machinery (DESIGN.md: no speculative concurrency) | A collision surfaces as an SQLite error: verification runs the command against a running host (AC-009) |
| Read | `application-bundle-service.ts` l.170-216 | Package and single-app candidates carry the target package's (or app's) `diagnostics` | "Gone" = in old valid ∪ old invalid, and in neither the candidate's apps nor its diagnostics | — |
| Read | `application-configuration-service.ts` l.142-153 | `removeSecretsOfRemovedApplications` uses `withExisting…` and never throws | Reused unchanged under a new name (see Terminology) | — |
| Read | `ApplicationLaunchSetupPanel.vue`, `useApplicationConfiguration.ts` l.110-189 | Both loads expose `loading`; `hasFields` comes from the configuration view | Header variant computed after both loads | — |

## Change Scope (Mandatory)

- In scope: UC-003, UC-004, UC-005, and UC-006 (closed by decision, follow-up only).
  - **Item 2:** the devkit `config` command; one devkit owner of standalone target paths; one server owner of the standalone data-dir steps (two named parts shared by the host and the command, SR-005); a server export giving configuration access for one standalone app.
  - **Item 3:** the transition service's secret clean-up rule and the transition plan.
  - **Item 4:** the setup panel header and its localization.
  - Docs: devkit README, `docs/custom-application-development.md`, the app-configuration module doc.
- Derived consumers: `ApplicationCatalogTransitionPlan` gains `goneApplicationIds`. Its readers are the transition service and the plan's unit tests; `removedApplicationIds` keeps its meaning for the tool catalog and reentry.
- Deliberately left alone:
  - the Studio configuration REST API and the configuration service's validation;
  - the standalone host's HTTP surface (no setup page, DEC-004);
  - apps dropped while the server is stopped (FU-007);
  - non-secret settings of removed apps (they stay, as on package removal today).
- Follow-ups: FU-006 (item 5), FU-007.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior | Kind | Requirement / AC | Trigger | Existing Path | Target Path | Spines |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-005 | Operational | REQ-008 / AC-009 | Operator runs `autobyteus-app config …` | None | devkit command → standalone target → server configuration access (data dir opener → configuration service) → rows + vault | DS-B1 |
| BEH-006 | System | REQ-009 / AC-010…AC-012 | Package reload, single-app reload, package removal | Clean-up only on removal, valid apps only | Clean-up of gone apps after every committed transition | DS-B2 |
| BEH-007 | User | REQ-010 / AC-013 | Setup page or Configure panel | Fixed header | Header variant from slots and fields after load | DS-B3 |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature` (items 2, 4) and `Behavior Change` (item 3)
- Current design issue found: `Yes`
- Structural triggers:
  - **Repeated coordination / Derived data (13, 11):** the standalone target paths are literal in two devkit files, and the command would add a third copy. Response: one owner, `standalone-application-target.ts`.
  - The data-dir opening steps would otherwise be copied from the host into the command. Response: share them as two named parts (`loadStandaloneDataDirConfig`, `migrateStandaloneDatabase`) plus `closeStandaloneDataDir`, called by each root in its own order (SR-005).
  - **Behavior by absence (13):** "removed" currently means "missing from the valid list", which counts an invalid app as gone. Response: an explicit rule (gone = in neither list), owned by the plan.
  - **Vocabulary drift (15):** `removeSecretsOfRemovedApplications` would now also serve reload drops. Response: rename it to `removeSecretsOfGoneApplications`, and add "gone application" to the glossary.
  - **Data contract (17):** the command's arguments and output are an operator contract, recorded below. No stored shape changes.
  - **Persisted-data transition (5):** `Not Affected`; no schema change.
  - Triggers checked that do not fire: authoritative boundary (the command goes through `ApplicationConfigurationService` only, never the store or vault directly); hidden dependency (everything is passed in by the command's own composition).
- Deliberate deviations: none
- Revision note (SR-005, ARCH-REV-002 AR-B01): the first version extracted one opener and called the host's change "behavior unchanged" without listing the sequence step by step. The extraction is now two named parts with the host's order written out. Recorded as design case 37 in `docs/design-cases.md`.
- Root cause classification: item 3 `Missing Invariant` (the clean-up rule did not cover reloads and conflated invalid with gone); item 2 `No Design Issue Found` apart from the duplication above; item 4 `Local Implementation Defect`.
- Refactor needed now: `Yes`, two small ones: the data-dir opener and the devkit target resolution. Both are needed to avoid copying a sequence a third time.
- Residual risk: FU-007; SQLite contention is handled as a clear error, not retried.

## Terminology

- **Gone application**: an application of a package that the package, as just staged, has neither as a valid application nor as an invalid-manifest diagnostic. Added to `GLOSSARY.md` → Application Configuration.
- **Standalone data dir**: the data dir a standalone host uses (`.autobyteus/standalone-data` for `start`, `.autobyteus/dev/data` for `dev`). Existing docs already use the term; it is now also defined in the glossary.

## Legacy Removal Policy (Mandatory)

- Obsolete:
  - the literal standalone paths in `commands/start.ts` and `development/standalone-development-session.ts`;
  - the data-dir opening steps duplicated in a new command;
  - the `kind === "remove"` condition;
  - the name `removeSecretsOfRemovedApplications`.
- Compatibility paths kept: `None`

## Data Contract

No stored or wire shape changes. The operator contract of the command:

| Element | Shape | Meaning |
| --- | --- | --- |
| Command | `autobyteus-app config <list \| set <key> <value> \| set-secret <key> \| clear <key>> [--project-root <p>] [--package-root <p>] [--data-dir <p>] [--dev]` | `--dev` targets the `dev` session's package and data dir; it cannot be combined with `--package-root`/`--data-dir` |
| Value typing | text: as given; number: a finite decimal; boolean: `true`/`false`; choice: one option value; multiChoice: comma-separated option values (spaces trimmed, empty items dropped) | Converted to `ApplicationConfigurationValue` before the shared validator runs |
| Secret input | Terminal: hidden prompt (no echo). Piped stdin: the whole input with one trailing newline removed. Empty input is refused | Never from argv |
| `list` output | One line per field: `<key>  <kind>[, required]  <state>`. The state is `= <value>` (saved), `= <value> (default)`, `(none)`, `Set`, `Not set` or `Vault unavailable`, followed by the field's issue message if it has one. A last line reads `Ready` or `Not ready: <n> issue(s)` | No secret value can appear: the view has none |
| `set` / `set-secret` / `clear` output | The changed field's `list` line | — |
| Errors | One line naming the field and the declaration-based message (as Studio), exit code 1. A data dir busy with a running host's write (`SQLITE_BUSY`) is one value-free line: `The standalone data dir is busy; run the command again.`, exit code 1 (ARCH-REV-002 N-B2) | Built from declarations and codes only |
| Vault choice | The same as the host for the same data dir and environment: `AUTOBYTEUS_TEST_VAULT` from the process environment, else the data dir's `.env`. The README says that a shell and a host started with different `AUTOBYTEUS_TEST_VAULT` values use different vaults (ARCH-REV-002 note) | — |

Example (`--dev`; field keys and labels are illustrative):

```
$ autobyteus-app config list --dev
searchRegion       choice, required    = us (default)
keywords           multiChoice         = crm, saas
maxResults         number              (none)
serpApiKey         secret              Not set
Ready
$ printf '%s\n' "$KEY" | autobyteus-app config set-secret serpApiKey --dev
serpApiKey         secret              Set
$ autobyteus-app config set maxResults ten --dev
maxResults: Max results must be a number.   (exit 1; nothing changed)
```

### Data Contract Validation

| Scenario | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-006 | `list` before the host ever ran | package declarations; no rows (store returns empty for absent state) | data dir created and migrated by the opener (as the host would) | Yes |
| SCN-006 | `set` while the host runs | declarations, rows | one row in `platform.sqlite` (short transaction) | Yes; the host's next `readForBackend` reads it (no cache, autobyteus-37 DEC-004) |
| SCN-006 | `set-secret` with a test vault | — | — | Refused `VAULT_READ_ONLY` message |
| SCN-007 | Reload dropping A | old valid {A,B}, old invalid {}; candidate apps {B}, diagnostics {} | A's secrets removed | Yes (gone = {A}) |
| SCN-007 | Reload making A invalid | old valid {A,B}; candidate apps {B}, diagnostics {A} | nothing | Yes (gone = {}) |
| SCN-007 | Removal while A is invalid | old valid {B}, old invalid {A}; candidate empty | A's and B's secrets removed | Yes (gone = {A,B}) |
| SCN-007 | Single-app reload of A, A deleted | old {A} (valid or invalid); candidate apps {}, diagnostics {} | A's secrets removed | Yes |
| SCN-007 | Transition fails and rolls back | — | nothing (clean-up runs only after a successful commit, as today) | Yes |

- Checks run: none needed beyond reading. The clean-up reuses the existing removal method (proven by autobyteus-37 AC-008), and the command reuses the existing service and vault opener. Verification covers the two-process case (AC-009).

## Persisted Data / State Transition Decision

- Decision: `Not Affected`. No schema or stored-name change. Item 3 deletes data by an approved rule (DEC-005); that is behavior, not a migration.

## Data-Flow Spine Inventory

| Spine | Scope | Behavior | Start | End | Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-B1 | Primary | BEH-005 | Operator command | Rows/vault changed, line printed | devkit `config` command | The only standalone entry |
| DS-B2 | Primary | BEH-006 | Reload / removal | Gone apps' secrets removed | `ApplicationCatalogTransitionService` | Clean-up rule |
| DS-B3 | Primary | BEH-007 | Setup panel loads | Header shown | `ApplicationLaunchSetupPanel` | Wording |

## Primary Execution Spines

- DS-B1: `autobyteus-app config (parse) → resolveStandaloneApplicationTarget → openStandaloneApplicationConfiguration (server export) → [validateStandaloneApplicationPackage → resolveStandaloneApplicationHostConfig → loadStandaloneDataDirConfig → migrateStandaloneDatabase → initializePrisma → vault runtime initialize] → ApplicationConfigurationService.getView / saveChanges → ApplicationConfigurationValueStore + ApplicationConfigurationSecrets → print line → closeStandaloneDataDir`
- DS-B2: `package reload / removal / single-app reload → transition (stage, commit, recover) → buildApplicationCatalogTransitionPlan (goneApplicationIds from old valid + old invalid vs candidate apps + diagnostics) → [after successful commit] ApplicationConfigurationService.removeSecretsOfGoneApplications`
- DS-B3: `ApplicationLaunchSetupPanel loads slots + configuration → header variant (slots / settings / both) → localized pill, heading, description`

## Ownership Map

- `autobyteus-application-devkit/src/commands/config.ts` (new): argument parsing, value typing by the field's declared kind, secret input, output lines. It holds no validation rules (the shared validator inside the service decides) and no storage access.
- `autobyteus-application-devkit/src/standalone/standalone-application-target.ts` (new): `{ packageRoot, appDataDir, localApplicationId }` for `start` (with overrides) and `dev`. The only place these paths exist. Used by `start.ts`, `standalone-development-session.ts` and `config.ts`.
- `autobyteus-server-ts/src/standalone-application-host/standalone-data-dir.ts` (new; revised for AR-B01). It owns the steps that open a standalone data dir, as **named parts that each composition root calls in its own order**. There are no hooks and no single opener.
  - **Part 1, `loadStandaloneDataDirConfig(config: StandaloneApplicationHostConfig): AppConfig`.** Calls today's `materializeStandaloneHostConfig(config)` unchanged: it creates the data dir and `.env`, and sets `DATABASE_URL` and `AUTOBYTEUS_SERVER_HOST` from `config`. Then it calls `appConfigProvider.initialize({ appDataDir }).initialize()`. Source: host l.124-126.
  - **Part 2, `migrateStandaloneDatabase(appConfig): { databaseLocation, vaultSource }`.** Runs `runMigrations` on the operational database, then selects the vault with `selectSecretVaultSource` from the same inputs as today (`AUTOBYTEUS_TEST_VAULT` read through `appConfig.get`: process environment first, then the data dir's `.env`). Source: host l.133-142. Both roots therefore always open the same vault for the same data dir and environment.
  - **`closeStandaloneDataDir({ vaultInitializationStarted, prismaInitializationStarted })`.** Moved unchanged from the host's private `closeRepositoryResources` (l.100-114).
- **The server host value in the command process (AR-B01 a).** `openStandaloneApplicationConfiguration` builds its config with the host's own resolver, `resolveStandaloneApplicationHostConfig({ packageRoot, localApplicationId, appDataDir })`, with no host or port. So `AUTOBYTEUS_SERVER_HOST` is the URL a standalone host for that data dir has by default (`http://127.0.0.1:43124`). This is the host's real default, not a made-up value. Nothing the command runs reads it: it serves nothing and builds no URL. It is never written to `.env`; the materializer sets it in `process.env` only, as today.
- **The host's resulting order (AR-B01 b).** Identical to today (l.120-196):
  1. `disableEnvironmentProviderApiKeySource`
  2. **Part 1**
  3. logging bootstrap (`getLoggingConfigFromEnv`, `initializeRuntimeLoggerBootstrap`, `initializeServerAppLogger`)
  4. **Part 2**
  5. `configureFileToolDeniedPaths`
  6. `initializePrisma`
  7. token-usage schema check and `markCapabilitiesPending`
  8. `getSecretVaultRuntime().initialize(vaultSource)`
  9. app-data migrations
  10. capability readiness
  11. root run package readiness index

  No step moves.
- **The command's order:** Part 1 → Part 2 → `initializePrisma` → `getSecretVaultRuntime().initialize(vaultSource)` → work → `closeStandaloneDataDir`.
- **Steps the command does not run (AR-B01 c), each with its reason:**
  - `disableEnvironmentProviderApiKeySource`: it calls no model provider.
  - Logging bootstrap: it writes no server log files. Its own output is its lines on stdout. Server modules' informational console lines go to stderr while it runs, so stdout carries only the command's lines.
  - `configureFileToolDeniedPaths`: it runs no agent tools.
  - Token-usage schema check and capability readiness: it records no token usage and serves no capability.
  - App-data migrations: they belong to the host's startup and migrate run and memory data the command never reads. Configuration rows live in each app's `platform.sqlite`, which `ensurePlatformStatePrepared` prepares on write as in Studio.
  - Root run package readiness index: it reads no runs.
- `autobyteus-server-ts/src/standalone-application-host/standalone-application-configuration.ts` (new): `openStandaloneApplicationConfiguration({ packageRoot, localApplicationId, appDataDir }) → { applicationId, getView(), saveChanges(changes), close() }`. It validates the package as the host does (`validateStandaloneApplicationPackage`), opens the data dir, and composes `ApplicationConfigurationService` with the store and secrets. Exported from `src/index.ts`.
- `application-catalog-transition-plan.ts`: gains the input `oldInvalidApplicationIds` and the output `goneApplicationIds`.
- `ApplicationCatalogTransitionService`:
  - `runPackageTransitionExclusive` and `reloadAndReenter` read the live snapshot's diagnostics of the package (or the app) and pass them into `commitAndRecover` as `oldInvalidApplicationIds`, for the forward commit and the restoring commit alike (ARCH-REV-002 N-B1). The restoring commit's plan is never used for clean-up;
  - after a successful commit, both call `removeSecretsOfGoneApplications(plan.goneApplicationIds)`, for every kind;
  - `commitAndRecover` returns the plan (today it returns `removedApplicationIds`).
- `ApplicationLaunchSetupPanel.vue`: `headerVariant` computed from `configurationViews.length` and `configuration.hasFields` once neither is loading. The localization keys follow the existing `ApplicationLaunchSetupPanel.*` pattern (`titleSettings`, `headingSettings`, `descriptionSettings`, `titleBoth`, …), in `en` and `zh-CN`.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| Literal standalone paths in `start.ts`, `standalone-development-session.ts` | Three users | `standalone-application-target.ts` |
| Data-dir steps inline in `initializeStandaloneProcessResources`, and its private `closeRepositoryResources` | Two users | `loadStandaloneDataDirConfig`, `migrateStandaloneDatabase`, `closeStandaloneDataDir` (host order unchanged) |
| `if (mutation.kind === "remove")` around the clean-up | Rule now covers every transition | `goneApplicationIds` |
| `removeSecretsOfRemovedApplications` name | Meaning widened | `removeSecretsOfGoneApplications` |
| `commitAndRecover`'s `readonly string[]` return | Callers need the plan | Returns the plan |

## Dependency Rules

- The devkit command uses only `autobyteus-server-ts`'s exported `openStandaloneApplicationConfiguration` and `@autobyteus/application-sdk-contracts` types. Forbidden: importing server internals, opening SQLite or the vault itself.
- `standalone-application-configuration.ts` → `standalone-data-dir.ts`, `ApplicationConfigurationService` and its store/secrets, and the package validator. It does not build the platform runtime (no workers, no runs).
- The transition plan stays pure (no I/O).

## Interface Boundary Mapping

| Interface | Subject | Identity |
| --- | --- | --- |
| `openStandaloneApplicationConfiguration({ packageRoot, localApplicationId, appDataDir })` | one standalone app's configuration | package root + local id + data dir; the application id is derived as the host derives it |
| `loadStandaloneDataDirConfig(config)` / `migrateStandaloneDatabase(appConfig)` / `closeStandaloneDataDir(started)` | a standalone data dir | the host's resolved config; the loaded app config |
| `resolveStandaloneApplicationTarget({ projectRoot, mode: "start" \| "dev", packageRoot?, dataDir? })` | devkit target | explicit mode |
| `buildApplicationCatalogTransitionPlan({ oldApplicationIds, oldInvalidApplicationIds, candidate })` | transition | ids |
| `removeSecretsOfGoneApplications(ids)` | gone apps | ids |

None of these only forwards: the configuration access composes three owners for an out-of-process caller (a real process boundary), and the data-dir parts are steps shared by two composition roots, each of which calls them itself.

## Change Sequence

1. Server:
   - `standalone-data-dir.ts` Parts 1 and 2 and `closeStandaloneDataDir`. The host calls them at the same positions, with its order unchanged (step list in the Ownership Map). A host test asserts the step order through its existing startup test, or a spy on the parts and the host-only steps.
   - `openStandaloneApplicationConfiguration` and its export.
   - The plan's `goneApplicationIds` and the transition rule; the rename.
2. Devkit: `standalone-application-target.ts` (start and dev switched to it); the `config` command and its help line.
3. Web: the header variant and localization.
4. Tests:
   - plan unit tests for each Data Contract Validation row;
   - transition integration tests with a real vault for AC-010…AC-012, including both rollback shapes (ARCH-REV-002 N-B1): a failure before the commit (staging throws, the source is rolled back) and a readiness failure after the commit (clean-up skipped, secrets kept);
   - devkit CLI tests against a real data dir, with the built host running (AC-009), asserting no secret in output and argv;
   - panel specs in both locales (AC-013).
5. Docs:
   - devkit README: the `config` command, and the vault note above;
   - `docs/custom-application-development.md`: standalone configuration;
   - the app configuration module doc: the clean-up rule, with one line that a folder whose `application.json` is missing or unreadable as a whole counts as gone, while a present but invalid manifest counts as invalid (ARCH-REV-002 MP-B02; MP-B01: a deleted package root is gone; an unmounted drive is out of scope);
   - `GLOSSARY.md`.

## Risks

- **A second writer to a running host's data dir.** Short transactions make collisions unlikely. A collision fails with a clear error and no retry. Escalation trigger above.
- **Deleting secrets.** The guard is the invalid-versus-gone rule plus clean-up only after a successful commit. Tests cover both.
- **FU-007:** drops while the server is stopped.

## Round B revision SR-006: a bounded wait on application databases (CR-006), and the setup page wording (DEC-009)

Trigger: the code reviewer's failure-origin review CRR-006 (API-REV-002 F-2). The design's own escalation trigger fired: under agent write load, 5.5% of config commands answered busy (F-28). The earlier premise, "short transactions make collisions unlikely", was never measured, and the measurement contradicts it. Requirements are unchanged: REQ-008 already says the command works while the host runs. Classification stays Medium / High.

### Decision

- **A bounded wait, not an accepted rate.** About 1 busy answer in 18 while the app's agents work breaks REQ-008 in normal use. The cause is not the command: every `node:sqlite` open of application storage passes no busy timeout (F-31), so the host's own writes fail the same way when the command holds the lock. The probe measured 105 host-side refusals in 1,057 commits (F-29).
- **Where:** one owner of how application storage databases are opened, used by the host and the command alike, so the fix works both ways. New file `autobyteus-server-ts/src/application-storage/utils/open-application-database.ts`:

  ```ts
  /** How long an application storage database waits for another connection's lock: the same bound Prisma uses for the data dir's own database (SD-04). */
  export const APPLICATION_DATABASE_BUSY_TIMEOUT_MS = 5000;
  export const openApplicationDatabase = (filePath: string, options: { readOnly?: boolean } = {}): DatabaseSync =>
    new DatabaseSync(filePath, { readOnly: options.readOnly === true, timeout: APPLICATION_DATABASE_BUSY_TIMEOUT_MS });
  ```

  All 16 open sites listed in F-31 call it instead of `new DatabaseSync(...)`. It is not an empty layer: it owns an invariant (the wait), which today is missing at every site (Principle 13: one owner for a rule repeated across callers).
- **Bound: 5000 ms.** This is Prisma's built-in wait for the vault and the operational database in the same data dir (F-30), so every store a command or host touches waits the same. Measured waits under heavy synthetic load were 0.14–0.34 s (F-29). A lock held longer than 5 s means something is stuck, and the existing value-free busy line remains the answer then.
- **The host gets the same wait:** yes, by construction, since it is the same code.
- **WAL: not in scope.** The busy timeout alone removed every refusal on both sides (F-29). WAL would change the journal mode of every existing `platform.sqlite`, an app database and the global database. That is a persisted file-mode change: `-wal`/`-shm` files appear beside each one, and read-only opens then need the `-shm` file. It would need a Principle 5 transition, and the measured problem does not call for it. Persisted data decision for this revision: `Not Affected`.
- **Not changed:**
  - Prisma's stores: they already wait 5 s.
  - `memory-search` and `embeddings`: other subsystems, already WAL, not shared with the command.
  - The custom-provider app-data migrator (`app-data-migrations/…/custom-provider-readable-id-application-selector-migrator.ts` l.160): migration-owned code that runs once at host startup. It is outside this change.

### Residual risk

`node:sqlite` is synchronous, so a host call that meets a held lock blocks the host's event loop while it waits. The command holds locks only for single short transactions (`applyWrites`, the vault save through Prisma), so the waits are milliseconds. The worst case is bounded at 5 s. Today that same moment is a failed host write instead.

### Setup page wording (DEC-009, widened REQ-010)

- `buildApplicationSetupHeader` already decides the setup kind once (F-32). It gains an explicit `kind: "loading" | "slots" | "settings" | "both"` in its result.
- The panel emits it with a new event, `setup-kind-change`, beside the existing `setup-state-change`.
- `ApplicationShell.vue` keeps the kind and picks the card pill and the gate title and description from it, using a small function `applicationSetupGateTexts(kind)` in the same `applicationSetupHeader.ts` file. Texts are in the requirements doc, "Header texts". Every place that shows the gate description uses it: l.104 and the starting canvas at l.233.
- The shell does not recompute the kind (Principle 11: one fact, one owner). New localization keys `ApplicationShell.preEntryGateTitleSettings`, `…DescriptionSettings`, `…TitleBoth`, `…DescriptionBoth` go in en and zh-CN. The loading title reuses `…TitleBoth`.

### CR-005 (Local Fix, implementation's)

CR-005 was already routed to `/implementation_engineer` by the code reviewer: no control character may reach a secret typed at the hidden prompt. It is independent of this revision. Implementation should fold it into the same round, so that source review and API/E2E rerun once.

### Change Inventory (this revision)

| File | Change |
| --- | --- |
| `autobyteus-server-ts/src/application-storage/utils/open-application-database.ts` | Add |
| The 7 files of F-31 (16 sites) | Modify: call `openApplicationDatabase` |
| `autobyteus-web/utils/application/applicationSetupHeader.ts` | Modify: `kind`; `applicationSetupGateTexts` |
| `autobyteus-web/components/applications/ApplicationLaunchSetupPanel.vue` | Modify: emit `setup-kind-change` |
| `autobyteus-web/components/applications/ApplicationShell.vue` | Modify: card pill and gate texts from the kind |
| `autobyteus-web/localization/messages/{en,zh-CN}/applications.ts` | Modify: four gate keys |

### Verification (adds to the Change Sequence's step 4)

- A unit test that `openApplicationDatabase` waits on a locked file and gives up at the bound, using a short-held lock and a test-only bound injected through a parameter only if the implementation needs one; otherwise use real timing with a 1 s hold.
- API/E2E reruns the B-11 load probe unchanged. Expected: 0 busy answers under agent write load and 0 host busy lines. The safety properties hold as before.
- Panel and shell specs for every kind in both locales (AC-013).
- **Escalation trigger:** if B-11 still shows busy answers with the wait in place, return a Design Impact. The refusal would then come from somewhere this revision does not cover, such as the migration step.

## Round B revision SR-007: `config` through the devkit's engine boundary (DR-002)

Trigger: delivery DR-002 (Blocked, Design Impact). The base, `origin/personal` @ `76049d5fe1`, carries autobyteus-45: the devkit no longer imports `autobyteus-server-ts` and runs the installed AutoByteus's engine in a separate process (F-33, F-34). Round B's `config` command opened the data dir inside the devkit's own process, so the merged devkit does not build (F-35). Everything else in Round B integrates (delivery's probe: server, web, integration and E2E pass on the merged tree). Requirements: REQ-008/AC-009 and AC-010 refined (SR-007). Classification unchanged: Medium / High.

### Decision: one more engine operation, `configure`, and one more frozen export

`config` reaches the configuration code exactly as `validate`, `start` and `dev` reach theirs: the engine controller spawns the runner in the AutoByteus that `resolveAutoByteusInstallation` finds, and the runner calls an export of `<serverRoot>/dist/index.js`.

**The new frozen export** in `autobyteus-server-ts/src/index.ts`. It joins rule 9's third exception (F-34) and from then on grows only by optional fields:

```ts
export const configureStandaloneApplication: (input: {
  packageRoot: string;
  localApplicationId: string;
  appDataDir: string;
  /** The SDK's ApplicationConfigurationChange list; empty to only read. */
  changes: readonly ApplicationConfigurationChange[];
}) => Promise<ApplicationConfigurationView>;
```

- **What it does.** It runs one call of the existing work, in the order SR-005 fixed:
  1. validate the package;
  2. Part 1 and Part 2 of the data dir, then Prisma, then the vault;
  3. `ApplicationConfigurationService.saveChanges` (or `getView` when `changes` is empty);
  4. close the data dir;
  5. return the view.
- **Errors.** It throws only value-free errors, and it is their owner:
  - the declaration-based change messages (as in Studio);
  - the vault's read-only and unavailable messages;
  - the busy line;
  - for anything else, `The application configuration could not be read or saved (<error name>).`

  So the runner's `failed` message can never carry a value.
- **Replaces** Round B's unreleased export `openStandaloneApplicationConfiguration`. That export leaves `index.ts` and stays internal to `standalone-application-configuration.ts`, so there is no second export.
- **Why one function:** a cross-version contract should be the smallest one that serves every subcommand. `list` is `changes: []`; `set`, `set-secret` and `clear` are one change each. The input and output shapes are the SDK's own `ApplicationConfigurationChange` and `ApplicationConfigurationView`, which the devkit already formats, so there is no second representation.

**Text to add to `DESIGN.md` rule 9, third exception** (implementation applies it after merging the base, where the exception exists): after "…exports `validateStandaloneApplicationPackage` and `startStandaloneApplicationHost` with their inputs and the `{ url, close }` they return", add: ", and `configureStandaloneApplication` with its input (package root, local application ID, data folder, configuration changes) and the configuration view it returns (autobyteus-39)".

**Devkit** (all devkit code; nothing new is frozen on the devkit side):

| File | Change |
| --- | --- |
| `src/engine/engine-protocol.ts` | `EngineConfigureRequest { operation: 'configure'; serverRoot; packageRoot; localApplicationId; appDataDir; changes }`; event `{ event: 'configured'; view }` |
| `src/engine/autobyteus-engine-runner.ts` | `runConfigure`: load the entry. If `typeof entry.configureStandaloneApplication !== 'function'`, fail with `This AutoByteus cannot configure standalone applications. Update AutoByteus.`; otherwise call it and send `configured`. The runner never logs or echoes a request |
| `src/engine/autobyteus-engine-controller.ts` | `configureWithEngine(installation, request) → { view, autobyteusVersion }`: one engine process per call, like `validate`. For this operation the child's stdout goes to the devkit's stderr (`stdio: ['ignore', 2, 'inherit', 'ipc']`), so the command's stdout holds only its own lines. This is ARCH-REV-003 N-B3, now in the right place |
| `src/commands/config.ts` | No server import. It resolves the AutoByteus with `resolveAutoByteusInstallation({ explicitPath: --autobyteus })` and the paths with Round B's `resolveStandaloneApplicationTarget` (`start` and `dev` use it too, so `--dev` agrees with the dev session). It reads the secret in the devkit (hidden prompt or stdin) and sends it only inside the IPC `run` command |
| `README.md`, `docs/custom-application-development.md` | `config` listed with the commands that use an installation. The "Node ≥ 22.16" requirement is moved to where it applies: a server-folder engine running on the developer's Node. An installation brings its own runtime (Electron 42, Node 24). The author guide's "the devkit contains no AutoByteus server code" stays true |

### Version floor: a capability check, not a version

`MINIMUM_AUTOBYTEUS_VERSION` stays as it is. Raising it would force every developer to update for `start` and `dev` too. Instead, the runner checks that the export exists, which is exactly the capability `config` needs:

- the version of the first release that contains the export is not known until that release;
- a server-folder engine has no version at all.

The refusal is an explicit result with its own message, decided by the installation's actual contract (Principle 13 holds: the refusal is not a fallback).

### The secret's path

Hidden prompt or stdin in the devkit → the IPC `run` message (a private pipe to the child; not argv, environment or a file) → the export → the vault. It is never printed or logged on either side: the runner does not echo requests, and the export's errors are value-free by construction. The engine process's output goes to stderr and contains server log lines only.

### Merge items (implementation, with delivery's rerun plan)

- **Design case:** Round B's "Case 37" becomes **Case 39** (F-39). Update its citations: the comment in `start-standalone-application-host.ts` l.106, the test title in `standalone-application-host-lifecycle.test.ts` l.283, and this spec's SR-005 note (kept as history, with the new number added).
- **`standalone-data-dir.ts` Part 1:** it calls the base's materializer as it is. That materializer no longer sets `DATABASE_URL` (F-36), and Round B's code already takes the database location from AppConfig. Fix the stale l.19 comment.
- **The base's `update` kind (F-37):** it is a package content replacement, so REQ-009 covers it. The post-commit clean-up already runs for every kind. Add the AC-010 case for an update that drops an app.
- **The five mechanical conflicts** (`cli.ts`, `start.ts`, `standalone-development-session.ts`, devkit `package.json`, README) follow from this decision: Round B's `resolveStandaloneApplicationTarget` for the paths, plus the base's `resolveAutoByteusInstallation` and `startEngineHost`.

### Tests

- **Controller and runner, with the fake engine** (`tests/helpers/fake-autobyteus.mjs` gains a `configureStandaloneApplication` behavior):
  - the call succeeds, with the view coming back;
  - an engine without the export is refused with the update line, and nothing is called;
  - an error passes through unchanged;
  - the child's stdout reaches the devkit's stderr, never its stdout;
  - the secret appears in no output.
- **Against the real engine:** the config command tests, the pseudo-terminal cases and the lock-wait test run with `--autobyteus <worktree>/autobyteus-server-ts`, a built server folder (F-38), so they exercise the real export, the real data dir and the real lock.
  - These run in their own devkit script, `test:engine-config`, whose prepare step builds the server through the server's own build owner (DESIGN.md rule 12).
  - The devkit's plain `test` gate stays independent of the server, as on the base.
- **Escalation trigger:** if the real-engine run cannot hold REQ-008's guarantees (a value in any output, or a refusal that changed something), return a Design Impact.

### Change Inventory (this revision)

| File | Change |
| --- | --- |
| `autobyteus-server-ts/src/standalone-application-host/standalone-application-configuration.ts` | Add `configureStandaloneApplication`; `openStandaloneApplicationConfiguration` stays internal |
| `autobyteus-server-ts/src/index.ts` | Export `configureStandaloneApplication`; remove the `openStandaloneApplicationConfiguration` export |
| `autobyteus-application-devkit/src/engine/{engine-protocol,autobyteus-engine-runner,autobyteus-engine-controller}.ts` | Modify, as above |
| `autobyteus-application-devkit/src/commands/config.ts` | Modify: through the engine controller |
| `autobyteus-application-devkit/package.json` | `test:engine-config` with its prepare step |
| `DESIGN.md` | Rule 9 third exception: the export (text above) |
| `docs/design-cases.md` | Case 37 → 39 |
| Docs | Devkit README, author guide |

## Round B revision SR-008: a dedicated, minimal frozen shape for `configure` (ARCH-REV-005)

Trigger: ARCH-REV-005 Fail.
- AR-B03 (Medium): SR-007's rule 9 text froze "the configuration view", which is the SDK view with each field's full manifest declaration. That would give the declaration two owners: the clean-cut package format, and the frozen entry. Its closed unions also cannot grow by optional fields, and there was no reader rule (MP-B04).
- AR-B04 (Low): the controller's "Using AutoByteus …" line goes to stdout.

The one-function operation, the capability check and the secret's path were confirmed and stay as SR-007 has them. Classification unchanged: Medium / High.

### Decision: the entry owns its own small shapes (the reviewer's option b)

`configureStandaloneApplication` takes and returns shapes that belong to the frozen entry, not the SDK's types. They hold only what `config` reads. The export translates between them and the internal `ApplicationConfigurationChange` / `ApplicationConfigurationView`; this is a translation at a real boundary (a cross-version contract), not a second copy inside one owner. The manifest declarations, the SDK types and the Studio REST view stay a clean cut: nothing about them is frozen.

```ts
// Input: one item per change; an empty list only reads.
type StandaloneConfigurationChange =
  | { key: string; action: "SET_VALUE"; value: string | number | boolean | string[] }
  | { key: string; action: "SET_SECRET"; secret: string }
  | { key: string; action: "CLEAR" };

// Result.
type StandaloneConfigurationResult = {
  fields: Array<{
    key: string;
    kind: string;              // open word; today text | number | boolean | choice | multiChoice | secret
    required: boolean;
    value: string | number | boolean | string[] | null;  // a non-secret field's effective value; null for none and for every secret field
    valueSource: string | null; // open word; today SAVED | DEFAULT | NONE; null for a secret field
    secretState: string | null; // open word; today SET | NOT_SET | UNAVAILABLE; null for a non-secret field
    issue: string | null;       // a value-free message built from the declaration
  }>;
  ready: boolean;
  issues: Array<{ fieldKey: string; message: string }>;
};
```

- **Why open words, not unions:** a frozen shape grows only by optional fields and new words. Each word field is a plain string whose current words are listed, so a newer engine can add a kind or a state without a break.
- **`state.kind` is not carried:** a field is a secret field when `secretState` is not null, so the information is still there.
- **Readiness is `ready` plus `issues`:** that is all the command prints.

**Reader rule (the devkit applies it; the engine produces the result).**
- A word the devkit does not know (`kind`, `valueSource`, `secretState`) is printed as given, never mapped to another state and never a failure.
- Unknown extra properties are ignored, and a missing optional property is shown as `(none)`.
- The devkit maps only the words it knows:
  - `SET`, `NOT_SET` and `UNAVAILABLE` become `Set`, `Not set` and `Vault unavailable`;
  - `SAVED` becomes `= <value>`, `DEFAULT` becomes `= <value> (default)` and `NONE` becomes `(none)`;
  - any other source word becomes `= <value> (<word>)`, or `(none)` when the value is null.

**Engine rule for changes.** Before writing anything, the export checks every change's `action`. An action it does not know refuses the whole call with `This AutoByteus does not support the configuration change '<action>'. Update AutoByteus.`, and nothing is written. The action is a protocol word, never a value, so the message stays value-free. Unknown extra properties of a change are ignored.

**Examples.** What crosses for `list`:

```json
{ "fields": [
    { "key": "searchRegion", "kind": "choice", "required": true, "value": "us", "valueSource": "DEFAULT", "secretState": null, "issue": null },
    { "key": "maxResults", "kind": "number", "required": false, "value": null, "valueSource": "NONE", "secretState": null, "issue": null },
    { "key": "serpApiKey", "kind": "secret", "required": false, "value": null, "valueSource": null, "secretState": "NOT_SET", "issue": null } ],
  "ready": true, "issues": [] }
```

A newer engine with an unknown member and an unknown word:

```json
{ "fields": [ { "key": "crmToken", "kind": "oauthToken", "required": true, "value": null, "valueSource": null, "secretState": "EXPIRED", "issue": "CRM token must be connected again.", "connectedAt": "2027-02-01" } ],
  "ready": false, "issues": [ { "fieldKey": "crmToken", "message": "CRM token must be connected again." } ] }
```

The devkit prints `crmToken  oauthToken, required  EXPIRED  CRM token must be connected again.` and then `Not ready: 1 issue(s)`. It ignores `connectedAt` and exits 0 for `list`.

**Where the contract is written:** a new subsection, "`configureStandaloneApplication`", under "The devkit runs this server as its engine" in `autobyteus-server-ts/docs/modules/applications.md`, with the two types, the reader rule, the engine rule for changes and the two examples. That subsection is the normative text. The server and the devkit each declare their own types for it (the devkit does not depend on the server, F-33), and the real-engine `test:engine-config` run proves they agree.

**Rule 9 text, replacing SR-007's:** after "…with their inputs and the `{ url, close }` they return", add: ", and `configureStandaloneApplication` with the change list it takes and the result it returns, as `autobyteus-server-ts/docs/modules/applications.md` writes them (autobyteus-39); only those fields are frozen, and the manifest declarations behind them stay part of the package format's clean cut".

### Capability known before the secret prompt (the reviewer's suggestion, taken)

- The runner loads the entry before it sends its `engine` event, and adds the optional `canConfigure: boolean` (whether `configureStandaloneApplication` is a function) to that event. The protocol is devkit-internal, so this changes nothing frozen. A failure to load the entry is reported as `failed`, as today, only earlier.
- The controller offers `openConfigureEngine(installation) → { autobyteusVersion, canConfigure, run(changes) → result, stop() }`.
- `config` refuses at once when `canConfigure` is false, so `set-secret` never asks for a secret an engine cannot take. It prompts or reads stdin only after that, then calls `run`. The runner's own check at `run` stays as the second guard.

### Output (AR-B04)

The controller's announcement line ("Using AutoByteus <version> at <location>", base l.190-195) goes to stderr for `configure`, as the engine process's stdout already does (SR-007). The command's stdout then holds only its own lines, so the SR-007 statement holds.

### Change Inventory (this revision, on top of SR-007's)

| File | Change |
| --- | --- |
| `autobyteus-server-ts/src/standalone-application-host/standalone-application-configuration.ts` | The two shapes, the action check, the translation from the internal view |
| `autobyteus-server-ts/docs/modules/applications.md` | The normative subsection |
| `autobyteus-application-devkit/src/engine/engine-protocol.ts` | The devkit's own copy of the two shapes; `canConfigure` in the `engine` event |
| `autobyteus-application-devkit/src/engine/autobyteus-engine-runner.ts` | Load the entry before `engine`; report `canConfigure` |
| `autobyteus-application-devkit/src/engine/autobyteus-engine-controller.ts` | `openConfigureEngine`; the announcement to stderr for configure |
| `autobyteus-application-devkit/src/commands/config.ts` | The reader rule; refusal before the prompt |
| `DESIGN.md` | Rule 9 text as above |

### Tests (added to SR-007's)

- Formatter unit cases for the reader rule: each known word, an unknown `kind`, an unknown `secretState`, an unknown `valueSource`, an extra property, and a missing optional property. None of them throws, and none prints another state.
- Export cases: an unknown action is refused and nothing is written (rows and vault unchanged); the translation is checked for every field kind.
- Engine and controller cases with the fake engine: `canConfigure` false means no prompt and the refusal line; the announcement goes to stderr.
