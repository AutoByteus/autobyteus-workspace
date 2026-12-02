# Design Review Report — application-configuration-follow-ups (autobyteus-39), Round A

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/application-configuration-follow-ups/requirements-doc.md` (SR-002; REQ-001…REQ-007 approved for Round A)
- Upstream Investigation Notes: `tickets/in-progress/application-configuration-follow-ups/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/application-configuration-follow-ups/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/application-configuration-follow-ups/design-spec.md` (Round A, SR-002, commit `74ab97db13`)
- Supplemental Task Artifacts Reviewed: `probes/sandbox-origin-probe.mjs`, `probes/sandbox-flags-probe.mjs`, `probes/sandbox-clipboard-probe.mjs`, `evidence/SD-01-sandbox-origin-probe.log`, `evidence/SD-02-sandbox-flags-probe.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/application-configuration-follow-ups/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1 (Round A)
- Trigger: Architecture Design Complete, Round A (item 1), Medium / High
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: code read in the worktree at `74ab97db13` (base `origin/personal` @ `a337db18e7`): server security plugin, origin rule, CORS delegator, route permissions, redaction and access log, backend REST and WebSocket registration; web iframe host, surface and transport; Electron credential attacher and window navigation rules; maintained apps' frontend sources; probe logs.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: the change spans two packages and about 15 production files, with no new subsystem or persistence. It changes the node's security boundary (origin rule, a URL secret, every app's route families) and the host↔page contract.
- Independent Architecture Review required by the classification: `Yes` (High)
- Classification evidence or correction required: none. Calling this `Large` would also be defensible: it touches server security, REST, WebSocket and the web host. The route is the same either way.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes. An app page runs in an opaque origin and reaches only its own sanctioned endpoints. The node enforces this (QR-001). Other apps and other `Origin: null` content gain nothing. Built bundles and devkit access are unchanged.
- Scope guardrail confirmed: Yes. Round A covers REQ-001…REQ-007 only. App backends, extension and preview isolation, and the standalone host's page are out of scope. Preserved: built bundles, the iframe contract v4 wire shape, devkit owner access, and the refusal of `Origin: null` elsewhere.
- Every prospective blocking `Design Impact` finding traceable: `Yes` (none raised).
- Remaining material ambiguity: none.
- Statements about existing code the design relies on, opened at their cited lines:
  - Origin rule: no Origin, `file://`, the node's own host, or a configured origin are admitted. `null` fails `parseWebOrigin` (`remote-access-request-origin.ts` l.25-51). The CORS delegator uses the same `isAllowed` (`node-access-plugin.ts` l.44-48). The origin hook runs before the gate (l.50-67). Confirmed.
  - Credential attacher: by request URL origin, for every request of the default session, iframes and subresources included (`nodeCredentialAttacher.ts` l.29-43). The mechanism is origin-agnostic. Today's `file://` renderer already makes cross-origin CORS requests through it, which supports the escalation-trigger premise.
  - Electron denies `window.open` and main-frame navigations (`workspace-shell-window.ts`: `will-navigate`, `setWindowOpenHandler`). Subframe self-navigation is not intercepted. This matters for MP-001.
  - Host handshake: the ready event is accepted only while `launchState === 'waiting_for_ready'` and for the descriptor's `applicationId` and `iframeLaunchId` (`ApplicationSurface.vue` l.237-252). The bootstrap is posted once per launch key (`ApplicationIframeHost.vue` `deliveredBootstrapKey`). This matters for MP-001.
  - Gateway routes: `/applications/:applicationId/backend/{queries,commands,graphql,routes/*}` are registered only in `api/rest/index.ts` through `registerApplicationBackendRoutes`. The three WebSockets are registered in `api/websocket/index.ts`. The standalone host has its own routes (`standalone-application-host/api/*`). No product caller exists outside the web transport (`applicationHostTransport.ts`). The devkit uses `/graphql` and `/backend/reload`. Confirmed.
  - URL logging: refusal lines (`request-refusal.ts` l.30) and the HTTP access log (`logging/http-access-log-policy.ts` l.74) both use `redactSensitiveUrl`. Extending it covers both. Fastify request logging is disabled (`build-studio-server.ts` l.430). Confirmed.
  - `routeAccessFor`: unlisted REST → owner and phone; unlisted WebSocket → owner (`node-route-permissions.ts` l.81-100). Page routes keep today's permissions. Confirmed.
  - Minor: the descriptor example uses `pkg%3A…` ids. Real ids are `bundle-app__<hex>__<hex>` (`application-bundle-identity.ts`). This is illustrative only.

| Behavior ID | Kind | Design Alignment | Trigger / Evidence | Target Path / Spine | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | Pass | Pass (F-01…F-04; SD-01) | Pass (DS-001, DS-002, DS-003) | Confirmed | — |
| BEH-002 | Contract | Pass | Pass (F-05; SDK provider read) | Pass (DS-004) | Confirmed | — |
| BEH-003 | System | Pass | Pass (F-06, F-07) | Pass (DS-003: token required; see the REQ-004 analysis) | Confirmed | — |
| BEH-004 | Operational | Pass | Pass (F-09) | Pass (unchanged routes) | Confirmed | — |

### REQ-004 analysis (review focus)

`Origin: null` is admitted only when the request matches a page-route pattern, or, for `OPTIONS`, has a page path. Every page route then checks `HMAC(processSecret, applicationId)` in a hook. So a non-app `null` page must know the app's token. Each kind of content and how it could learn one:

- **Previewed user or agent HTML** (CSP `sandbox allow-scripts`, no `connect-src` limit):
  - It cannot read Studio's DOM or the app iframe's location (cross-origin), or navigate sibling frames (sandboxed navigation flag).
  - It cannot read the descriptor route. A CORS read with `Origin: null` is refused on non-page routes. A no-cors GET sends no Origin and runs, but the response is opaque: the JSON is unreadable, and ORB blocks it as a script.
  - Tokens are kept out of server logs (refusal and access logs are redacted) and out of desktop logs (the host stops logging `src`).
  - The process secret is never stored.
- **Extension pages:** `connect-src 'none'`, so they can make no network calls at all.
- **Other apps' pages:** they know only their own token, and a token verifies only for its own id (SCN-002, AC-003).
- **Other sites:** they run under their own origin unless loaded inside the app frame (MP-001). A default `strict-origin-when-cross-origin` referrer carries only the node origin, not the token path.

The admission rule plus the token keeps other `null` content out. Admission by route pattern, not by path, also means a catch-all route (for example a static `/*`) never admits `null`.

### Path-based preflight (review focus)

A path check decides only whether a CORS preflight is granted. No app handler runs on a preflight: the gate exempts `OPTIONS`, and the CORS hook or `*` route answers it. The actual request is admitted by its route pattern and then token-checked. A path that is odd or not normalized can at most get a preflight answer that its actual request will not match. Browsers normalize dot segments before sending.

Note that `…/backend/routes/*` is registered for `OPTIONS` as well (`application_backend_api_gateway.md` l.44). So a preflight there may match the page route pattern instead of `*`. The design's rule (path for `OPTIONS`) covers both cases. Sound.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| SD-01 probe + log | Pass | Pass | Pass. Upgrades carry `Origin: null`, and the module script and fonts are CORS-fetched; the probe's own WS endpoint errored in every mode, so only the Origin is evidenced. | Pass | Pass (evidence) | — |
| SD-02 flags/clipboard probes + log | Pass | Pass | Pass | Pass. Maintained apps use no downloads, fullscreen or popups (checked in `applications/`). | Pass (evidence) | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the posture | Pass | Behavior change (security) | — |
| Root-cause classification evidence-backed | Pass | Boundary/ownership: page shares the node origin (F-01, F-02) | — |
| Refactor decision explicit | Pass | Yes: route move, `entryHtmlAssetPath` removal | — |
| Reflected in design sections | Pass | Removal plan, file mapping | — |

## Data Contract Verdict

| Record / Message | Field / Writer / Reader | Identities / Lifecycle | Walked With Examples | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Page descriptor `{pagePath, entryAssetPath}` | Pass | Pass | Pass | Pass | Pass | Pass |
| Page token (HMAC, per process, not stored) | Pass | Pass (rotates on restart; app removal refused by the gateway) | Pass (wrong-token 404) | N/A | Pass | Pass |
| Page route families (REST + WS) | Pass | Pass | Pass (validation table) | Pass (SD-01) | Pass | Pass |
| Bootstrap transport (shape unchanged) | Pass | Pass | Pass | Pass (SDK provider read) | Pass | Pass |
| Sandbox policy (CSP header + iframe attributes) | Pass | N/A | Pass | Pass (SD-02) | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner / Call Order | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass. The owner is written as "gate + page routes", but the Fastify hook chain fixes the order (origin → gate → token hook → handler), so this is only wording. | Pass | Pass |
| DS-003 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-004 | Return/Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ApplicationPageTokens` | Pass | Pass | Pass | Pass | The only place that builds or parses tokens |
| Origin rule (`node-access-plugin` + `application-page-origin.ts`) | Pass | Pass | Pass | Pass | One function used by both the origin hook and the CORS delegator. Routes never admit `null` themselves (bad-shape example given). |
| Page route plugins (token hook) | Pass | Pass | Pass | Pass | The descriptor route sits outside the hook's encapsulation scope, as stated |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Clear | Forbidden Explicit | Direction Coherent | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Page routes → `ApplicationPageTokens`, gateway contracts | Pass | Pass | Pass | Pass | — |
| `application-page-origin.ts` → nothing | Pass | Pass | Pass | Pass | Knows only the path prefixes |
| Web → descriptor values only | Pass | Pass (web never builds page paths) | Pass | Pass | — |

Composition root (Principle 16): `Pass`. `build-studio-server.ts` creates the token owner once and passes it to REST and WebSocket registration. One inconsistency: Task Design Health says the owner is also passed to "the security plugin", but the Dependency Rules say the plugin needs nothing. Follow the Dependency Rules (note N-1).

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `tokenFor` / `verify` | Pass | Pass | Pass | Low | Pass |
| `GET /rest/applications/:applicationId/page` | Pass | Pass | Pass | Low | Pass |
| `admitsApplicationPageOrigin({method, route, path})` | Pass | Pass | Pass | Low | Pass |
| `buildApplicationHostTransport(endpoints, pagePath)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. The token owner holds a secret and a derivation.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Opaque-origin page | Pass | Pass | N/A | Pass | Same pattern as extension pages and user files |
| Backend REST/WS handlers | Pass | Pass (base path parameter) | N/A | Pass | — |
| Admission / CORS | Pass | Pass | N/A | Pass | — |
| Redaction | Pass | Pass | N/A | Pass | Also covers the access log |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports Spine | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| server `api/security` | Pass | Pass | Pass | Pass | — |
| server `api/rest`, `api/websocket` page plugins | Pass | Pass | Pass | Pass | — |
| server `application-platform/page-access` | Pass | Pass | Pass | Pass | — |
| web application host | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures / Shared Structure Tightness

`APPLICATION_PAGE_SANDBOX_POLICY` is one constant shared by the asset routes and the backend route handler. Its tightness: `Pass`.

Derived consumers listed with a decision (Principle 11): `Pass`. `entryHtmlAssetPath` is removed from the bundle model, GraphQL, the query, the store and the surface. The bootstrap transport keeps its shape. NAS tests are covered.

Vocabulary (Principle 15): `Pass`. "Application page", "application page path" and "application page token" are added to the glossary, and the page token is stated not to be a credential.

## File Responsibility Mapping Verdict

`Pass`. Each new file owns one concern: tokens, origin admission, the sandbox constant, and the REST or WS page plugin. Modified files keep their concern. `build-studio-server.ts` is already over 500 lines and gains a few wiring lines. Acceptable, but keep it to the construction call.

## Subsystem / Folder / File Placement Verdict

`Pass`. `page-access/` under `application-platform` holds a platform-level secret owner. The route plugins sit with their transports.

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Old gateway REST routes and three WebSockets | Pass | Pass | Pass | Pass | `/backend/reload` stays (availability) |
| `entryHtmlAssetPath` (model, GraphQL, web) | Pass | Pass | Pass | Pass | — |
| `expectedIframeOrigin` and origin compares | Pass | Pass | Pass | Pass | — |
| Tests and docs naming old paths | Pass | Pass | Pass | Pass | Also update `autobyteus-server-ts/docs/features/remote_access.md` l.78, whose phone-refusal example names `/ws/applications/...` (note N-2) |

## Legacy / Backward-Compatibility Verdict

| Area | Compat Retained | Clean Cut Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Gateway route move | No | Pass | Pass | DESIGN.md rule 9. Built bundles are unaffected because URLs come from the bootstrap. |

## Persisted-Data Transition Verdict

`Not Affected`: tokens are derived per process and descriptors are computed. `Pass`.

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Server → web host → tests → docs | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Descriptor, transport, wrong-token refusal | Yes | Pass | N/A | Pass | Example id format is illustrative |
| The single origin decision | Yes | Pass | Pass | Pass | — |

## Material Premise Validation

### MP-001 — A non-app document inside the app iframe receives the bootstrap (and so the token)

- Related contract: REQ-004 ("other sites"); BEH-002 handshake.
- Relevant behavior IDs: BEH-002, BEH-003.
- Initiating basis kind: `User`.
- Initiating trigger: the user clicks a plain link (no target) in an app page. Electron does not intercept subframe navigation, so the iframe navigates to an external site. That document is also sandboxed, so its origin is `null`, and it is in the same frame window. The new host check (window identity + `"null"`) cannot tell it from the app's page.
- Forward path:
  - The host accepts a ready event only while `launchState === 'waiting_for_ready'`. It requires the descriptor's `iframeLaunchId`, which is known only from the app page's URL query hints.
  - It posts the bootstrap once per launch key (`ApplicationSurface.vue` l.243-252; `ApplicationIframeHost.vue` `deliveredBootstrapKey`).
  - The first document in the frame is always Studio's `entryAssetPath`, which bootstraps first. By the time the user can click a link, the launch is already bootstrapped and later ready events are ignored.
  - Re-entry creates a new launch with Studio's src again.
- Reachability: `Not Reachable` without the app page itself handing over control before its own ready, which is the app's own trust decision. That is equivalent to the app leaking its own token, which it can always do.
- Review consequence: no finding. The once-per-launch, launch-id-bound acceptance now carries this guarantee, since the origin compare is gone. Keep it, and test it: a second ready after bootstrap is ignored.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. The basis is confirmed. The admission rule plus the page token keeps every other kind of `null`-origin content out (REQ-004). The path-based preflight is harmless because it never runs a handler. The clean-cut move has no other product caller. The design is ready for implementation.

## Findings

None.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`). The Solution Designer gets an informational notification.

## Residual Risks

- N-1 (note): follow the Dependency Rules. The security plugin does not receive `ApplicationPageTokens`. The Task Design Health line saying it does is a leftover.
- N-2 (note): sync `docs/features/remote_access.md` l.78 (phone-refusal example `/ws/applications/...`) and `docs/modules/application_backend_api_gateway.md` l.41-44, 77, 83 to the page paths.
- N-3 (test focus): server tests for the admission table. Each case should be checked through the origin hook and the CORS delegator:
  - `null` on a page pattern with a good token;
  - `null` on a page pattern with a bad token: 404, and the handler does not run;
  - `null` on `/graphql`, a Studio REST route, an owner action and a Studio WebSocket: 403;
  - `null` `OPTIONS` on a page path and on a non-page path;
  - an unmatched path under `/rest/application-pages/`: 403.
  
  Also test that a WebSocket upgrade with a bad token gets no upgrade, and that the page WebSocket routes are registered as gated routes (the `node-access-boundaries` architecture test).
- Accepted (requirements, design Risks): no-cors GETs and form GET navigations from the page carry the owner credential with no Origin and are admitted. The page cannot read the responses, as with NAS-17 previews. Tokens rotate on restart until re-entry.
- Suggestion: HTML that an app itself renders with scripts acts as that app's page. That covers HTML served under its page path, and `srcdoc` frames, which inherit the page's base URL (and so its token). Worth one sentence in the REQ-007 isolation docs. This is still strictly narrower than today's full owner authority.
- Suggestion: page-path responses could send `Cache-Control: no-store` so token URLs stay out of the desktop's disk cache. Only same-user processes could read that cache, and those are outside the platform's assurance (LOCAL_HARDENED). Not required.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 Not Reachable)
- Notes: Round A only (REQ-001…REQ-007). Rounds B and C come to review separately. Classification Medium / High confirmed.
