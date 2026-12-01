# Code Review Report — application-configuration-follow-ups (autobyteus-39), Round A

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002; REQ-001…REQ-007 approved for Round A)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (where the design cites F-01…F-07)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001, SR-002)
- Design Spec Reviewed As Context: `design-spec.md` (SR-002, Round A, Ready)
- Supplemental Task Artifacts Reviewed As Context: `probes/sandbox-*.mjs`, `evidence/SD-01…`, `evidence/SD-02…` (premises of the sandbox flags and `Origin: null`)
- Relevant Solution Revision IDs: SR-001, SR-002
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-001 Pass; notes N-1, N-2, N-3, MP-001, the `srcdoc` suggestion)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-002; checks IMP-12…IMP-14)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): `git diff ec280a20fb 8bc8a19c1f` touches 9 files. In source: `autobyteus-web/electron/rendererConsoleDiagnostics.ts` and `electron/application/electronApplication.ts` (CR-001); `autobyteus-application-sdk-contracts/src/{application-page,index}.ts`, `server src/api/rest/application-pages.ts` and `ApplicationSurface.vue` (CR-002). The rest are specs. `7e01e2f749` adds documents, evidence and the NA-8 doc line. Nothing reaches the admission rule, the token hook, the routes, the handshake or any other data-flow spine; the descriptor's shape is unchanged (one type moved). Round-1 evidence for every other check carries forward.
- Trigger: Implementation Engineer, IR-002 Local Fix for CRR-001, code `8bc8a19c1f`, HEAD `7e01e2f749`, base `origin/personal` @ `a337db18e7`
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Coverage Investigation / Execution Coverage Report / API/E2E Revision Record: N/A (implementation review)
- Delivery Revision Record: N/A
- Failing Scenario IDs / Commands / Evidence: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. 28 changed source files in two packages (counted from `git diff --name-only`), no new subsystem or persistence; the node's origin rule, a new URL secret, every application's route family and the host↔page handshake change. Confirmed.

## Review Scope

- Changed implementation and behavior reviewed: every source change in `a337db18e7..1abcb8da10` outside `tickets/`. Server: `api/security/{application-page-origin,node-access-plugin,redact-sensitive-url}.ts`, `api/rest/{application-pages,application-page-sandbox-policy,application-backends,application-bundles,index}.ts`, `api/websocket/{application-pages,application-backend-notifications,application-backends,application-agent-communication,index}.ts`, `application-platform/page-access/application-page-tokens.ts`, runtime contracts and builder, `compositions/build-studio-server.ts`, bundle model/service/provider, GraphQL type. Web: `ApplicationIframeHost.vue`, `ApplicationSurface.vue`, `applicationLaunchDescriptor.ts`, `applicationHostTransport.ts`, `applicationAssetUrl.ts`, store, query, `generated/graphql.ts`. Docs read for REQ-007 (iframe contract, custom-application-development, node access model, glossary, remote_access).
- Also read, because the production path reaches them: `node-access-gate.ts`, `node-route-permissions.ts`, `request-refusal.ts`, `logging/http-access-log-policy.ts`, `utils/application/applicationRestClient.ts`, the frontend SDK's `studio-iframe-bootstrap-provider.ts`, `stores/applicationHostStore.ts` (launch IDs), `electron/rendererConsoleDiagnostics.ts`, `electron/application/electronApplication.ts`, `electron/nodeAccess/nodeCredentialAttacher.ts`, Electron 42's `console-message` typings, `applications/brief-studio/frontend-src/brief-studio-runtime.js`.
- Tests read proportionately: `tests/unit/api/rest/application-pages.test.ts` (in full), `application-page-origin.test.ts`, the redaction case, web spec names, the page-path helpers of the integration and E2E suites.
- Run by the reviewer: `pnpm exec vitest run tests/architecture --testTimeout=180000` on HEAD → `Test Files 14 passed (14)`, `Tests 73 passed (73)`. This includes `web-generated-graphql-current.test.ts` (the hand-edited `generated/graphql.ts` equals the codegen output for the current schema; the handoff's "codegen:check not run" is now covered) and `node-access-boundaries.test.ts`.
- Round 2: read the whole code delta above and the three new spec cases. `git diff --name-only a337db18e7..HEAD | grep /dist/` is empty. I accepted IMP-12…IMP-14 (typechecks at baseline, contracts tests 11/11, redaction spec 6/6, `test:electron` 63 files / 535 tests; two real-Electron suites cannot start as root, unrelated) without rerunning; their code has not changed since.
- Explicit exclusions: the Electron desktop proof (AC-001…AC-007 with the maintained apps as built), the AC-006 devkit run and the whole `test:integration` suite. These are API/E2E's, as the handoff lists. I accepted the handoff's IMP-01…IMP-11 results without rerunning them; the code they exercise has not changed since.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: Yes. App pages run in an opaque origin wherever they are served. They reach only their own sanctioned endpoints, which the node enforces, never another app's. Other `null`-origin content gains nothing. Built bundles and devkit access are unchanged, and the isolation contract is documented.
- Design-spec behavior map verified against the implementation: Yes (table below; each row traced in code).
- Design review report and round confirmed: ARCH-REV-001 Pass. N-1: the security plugin does not receive `ApplicationPageTokens`; only the two page plugins do. N-2: `remote_access.md` and the gateway docs are synced. N-3: covered by `application-pages.test.ts` (status and `access-control-allow-origin` per case, WS no-upgrade, gated page WS in the architecture test). MP-001: the guarantee is kept by the "ready accepted only while waiting, for the launch's id, once" rule. The `srcdoc` suggestion is in the docs.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none. The design's escalation triggers (Electron's Chromium sends `Origin: null`; the desktop attaches the credential to sandboxed-frame requests) remain API/E2E's to confirm. `nodeCredentialAttacher.ts` attaches by request URL origin, not by the frame's origin, which supports trigger 2.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| BEH-001 | Confirmed | Origin hook and CORS delegator both call `isOriginAllowed` (`node-access-plugin.ts` l.44-56, l.60). `Origin: null` is admitted only when `routeOptions.url` starts with `/rest\|/ws` + `APPLICATION_PAGE_ROUTE_BASE` + `/`, or for `OPTIONS` by path (`application-page-origin.ts` l.22-32). Then the gate runs (owner credential; page WS not in `PHONE_WEBSOCKET_ROUTES` → owner only). Then the encapsulated token hook verifies the token (`application-pages.ts` l.31-37, `ApplicationPageTokens.verify`, constant time), then the existing handlers and gateway. The descriptor route is registered outside the hook (l.52). CSP is on assets (`sendApplicationUiAsset`) and set last on `routes/*` (`application-backends.ts` l.105-106). Unmatched paths under the prefix have no route pattern → 403. | — |
| BEH-002 | Confirmed | `ApplicationSurface.commitLaunchDescriptor` fetches `GET /rest/applications/:id/page` (latest request wins via `pageDescriptorRequest`), builds `entryHtmlUrl` from `entryAssetPath` and the transport from `pagePath`. `ApplicationIframeHost` accepts ready only from `contentWindow` with origin `"null"`, for its descriptor's app and launch id. The surface accepts only while `waiting_for_ready` with no pending envelope. Bootstrap is posted once per `app::launch` key to `*`. Re-entry or reload creates a new `iframeLaunchId` (`applicationHostStore.ts` l.186), so the descriptor is refetched, including after a node restart. The SDK still checks the host origin on the bootstrap (`studio-iframe-bootstrap-provider.ts` l.56). | — |
| BEH-003 | Confirmed | Previewed files and extension pages are refused 403 by the same rule off the page paths. On page paths they get 404 from the token hook (NAS-50 test). A WS upgrade that the gate already refused keeps the gate's code (`getWebSocketRefusal`), so token validity is not observable without the credential. | — |
| BEH-004 | Confirmed | `/graphql` and `/rest/applications/:id/backend/reload` are untouched. Devkit callers send no Origin, so `originPolicy.isAllowed` applies as before. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | BEH-001, BEH-002 | User | Studio user (desktop) | Use an installed app | Applications → open app → Enter | Normal | Surface → descriptor → sandboxed iframe → ready/bootstrap → SDK calls under the page path → gate → token hook → gateway | App works; its own logging continues as before | Requirements SCN-001; Brief Studio logs `[BriefStudio] …` on mount and on every notification (`brief-studio-runtime.js` l.8, l.113, l.205) | Supported Normal Scenario | Use |
| SCN-002 | BEH-001 | System | Page script | Call node APIs or another app | Script in the page | Explicit Edge | Origin rule → 403, or token hook → 404 | Refused | Requirements SCN-002 | Supported Explicit Edge Scenario | Use |
| SCN-004 | BEH-003 | System | Other `null`-origin content | Reach page paths | Previewed HTML, extension page | Explicit Edge | Origin rule / token hook | Refused | Requirements SCN-004 | Supported Explicit Edge Scenario | Use |
| CON-NA8 | NA-8 (as updated by this change), design off-spine concern "Host logging" | Contract | — | Page tokens stay out of logs | Node refusal and access logs; desktop log | — | `request-refusal.ts`, `http-access-log-policy.ts` → `redactSensitiveUrl`; Studio console lines → `rendererConsoleDiagnostics.ts` → desktop log file | No page token in any log | `node_access_model.md` NA-8 row; design-spec Off-Spine table, row "Host logging"; handoff "no token in the console or server log" | Governing contract | Use |
| CON-WIRE | Data Contract "Application page descriptor" | Contract | — | One wire shape between node and Studio | `GET /rest/applications/:id/page` | — | `application-pages.ts` writes it, `ApplicationSurface.vue` reads it | Both sides agree on the shape | Design Data Contract; the established owner of Studio↔node application REST shapes is `@autobyteus/application-sdk-contracts` (`ApplicationLaunchConfigurationView`, `ApplicationConfigurationView`, `ApplicationHostTransport`) | Governing contract | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | The desktop log persists the URL of the app frame's script, which now holds the page token | SCN-001, CON-NA8 | User opens Brief Studio in desktop Studio | Brief Studio's `console.info("[BriefStudio] …")` → Electron `console-message` for the subframe (`WebContentsConsoleMessageEventParams.frame` "Frame that logged the message"; `sourceId` "URL of the log source", `electron.d.ts` l.24095-24116) → `rendererConsoleDiagnostics.ts` l.37-45 persists it, because `[BriefStudio]` is in `DIAGNOSTIC_CONSOLE_PREFIXES` (l.7), as `… (entryId=…, source=${sourceId}, …)`. `sourceId` is now `…/rest/application-pages/<id>/<token>/assets/ui/<script>.js`. So the token is written to the desktop log on mount and on every notification. Second site, failure path: `electronApplication.ts` l.172-181 logs `validatedURL` on `did-fail-load`, which also fires for subframes (an aborted or failed iframe load of the entry URL). | Code above. Before this change the `source` was `/rest/application-bundles/<id>/assets/…`, which carries no secret. The spec shows the format: `rendererConsoleDiagnostics.spec.ts` l.66 `source=http://127.0.0.1:29695/application-bundles/app/assets/ui/index.html`. | Promote | This ticket | The change's own contract (NA-8 as updated, the design's "Token in desktop logs" risk) is broken in the normal flow of a maintained app. The design read this file (Investigation Evidence, `rendererConsoleDiagnostics.ts` l.6) but treated only Studio's own lines. Response: redact the page token from the persisted `source` and `validatedURL` with the same `/application-pages/<id>/[REDACTED]` rule (or log the origin only), plus a spec case. Bounded, local: **CR-001** |
| C-02 | The page descriptor wire type is defined twice: `ApplicationPageDescriptor` in `api/rest/application-pages.ts` (exported, used only by `satisfies` in that file) and a second local `ApplicationPageDescriptor` in `ApplicationSurface.vue` l.113-116 | CON-WIRE | Design Data Contract | A server-side change to the descriptor (rename, new field) is not caught by the web typecheck. The REST payload has no codegen check such as GraphQL has. | `grep` result above. Studio↔node application REST shapes are owned once in `@autobyteus/application-sdk-contracts` and imported by both sides (`useApplicationConfiguration.ts` l.11, `ApplicationLaunchSetupPanel.vue` l.198-205, server `application-configuration-service.ts` l.12) | Promote | This ticket | Principle 11 (one owned definition of one wire shape). The handoff records no deviation. Response: define `ApplicationPageDescriptor` once in `@autobyteus/application-sdk-contracts`; the route `satisfies` it and the surface imports it. **CR-002** |
| C-03 | `createApplicationPageTokenHook` lives in the REST page module and the WS page module imports it | Design Ownership Map | — | One hook for both transports | Precedent: `api/websocket/application-backends.ts` already imports `toApplicationHeaderRecord` from `../rest/application-backend-route-handlers.js` | Reject | — | Follows existing layout; one owner of the hook; no drift |
| C-04 | `APPLICATION_PAGE_ROUTE_BASE` is a constant in the security rule that the REST modules import, while the WS modules keep literal patterns | Handoff "Important Assumptions" | — | The rule and the REST routes cannot drift. WS drift would make NAS-47's WS cases fail (`application-pages.test.ts` l.185-190), and the architecture test reads the literals | Read | Reject (deviation recorded, reason holds) | — | A single-value "base path parameter" would only add structure |
| C-05 | `OPTIONS` to any path under the page prefix gets a CORS grant even with a wrong token | ARCH-REV-001 | — | No handler runs; the actual request then gets 404 | `routeAccessFor` exempts OPTIONS; the token hook is on page routes only | Reject | — | Reviewed and accepted upstream; nothing reachable beyond a CORS answer |
| C-06 | On Retry after a failure, the failure overlay stays until the descriptor fetch returns | SCN-001 | User clicks Retry | `launchState` stays `failed` until `startWaitingForReady` | `ApplicationSurface.vue` l.37-69, l.234-269 | Reject | — | A local fetch of milliseconds; the latest request wins; no wrong state results |
| C-07 | Five integration suites each copy a 2-line `pagePathOf` helper that rebuilds the page path from `tokenFor` | Test structure | — | Test-only repetition | `grep pagePathOf tests/integration` | Reject (suggestion) | — | Small, readable. A shared test helper would be nicer, but nothing fails because of the copies. Not a finding |
| C-08 | `build-studio-server.ts` stays at 503 raw lines because two property lines were joined | Size rule | — | Effective non-empty lines 497 → 497 (below 500) | Size audit below | Reject | — | Not over the limit; packed property lines already exist in the same call |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved by the implementation | Pass | Boundary or Ownership Issue, Refactor Needed Now: routes moved under the page path, `entryHtmlAssetPath` removed, one admission decision | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | Sandbox flags `allow-scripts allow-forms allow-modals` and `allow="clipboard-write"` match SD-02 and REQ-001 (SR-002) | — |
| Data-flow spine inventory clarity and preservation under shared principles | Pass | DS-001…DS-004 traced in code (Behavior table); DS-002 order: CORS → origin hook → gate → token hook → handler → gateway | — |
| Ownership boundary preservation and clarity | Pass | `ApplicationPageTokens` owns the secret and the derivation; tokens are built only in the descriptor route and checked only in the hook. The security rule never sees tokens (N-1) | — |
| Off-spine concern clarity | Pass | Round 2: server logs redact through `redact-sensitive-url.ts`. Desktop: `rendererConsoleDiagnostics.ts` redacts every persisted console line (message and `source=`) and the new `attachRendererLoadFailureDiagnostics` redacts `validatedURL` and `startUrl`, with the same `/application-pages/<id>/[REDACTED]` rule. Both desktop log sites now live in one file | — |
| Existing capability/subsystem reuse check | Pass | Existing handlers re-registered under the page base; one `sendApplicationUiAsset` for both asset routes; admission inside `node-access-plugin`; redaction extended | — |
| Reusable owned structures check | Pass | Round 2: `ApplicationPageDescriptor` is defined once in `autobyteus-application-sdk-contracts/src/application-page.ts`. The route `satisfies` it (`application-pages.ts` l.2, l.57) and `ApplicationSurface.vue` imports it (l.93); `grep` finds no other definition | — |
| Shared-structure/data-model tightness check | Pass | `ApplicationAssetRestContract` adds one method with a clear null meaning; the transport shape is unchanged; `entryHtmlAssetPath` removed everywhere | — |
| Repeated coordination ownership check | Pass | One `isOriginAllowed` for hook and CORS; one token hook factory for REST and WS | — |
| Empty indirection check | Pass | No new interface, port or wrapper. `ApplicationPageTokens` owns state. `sendApplicationUiAsset` replaces an inline handler body used twice | — |
| Scope-appropriate separation of concerns and file responsibility clarity | Pass | One concern per new file: tokens, origin rule, sandbox constant, REST page plugin, WS page plugin | — |
| Ownership-driven dependency check | Pass | routes → security constant (rule and routes share one prefix); WS → REST hook (existing precedent, C-03); security → nothing in application code | — |
| Visible dependencies check | Pass | `ApplicationPageTokens` is created in the composition root (`build-studio-server.ts` l.459) and passed to the REST and WS registrations; no lookup, nothing optional | — |
| Authoritative Boundary Rule check | Pass | Page routes call the same gateway contracts as before; nothing reaches the token secret or the HMAC directly | — |
| File placement check | Pass | `application-platform/page-access/` for the platform secret owner; plugins with their transports; rule in `api/security` | — |
| Flat-vs-over-split layout judgment | Pass | Five small new files, each a real owner | — |
| Interface/API/query/command/service-method boundary clarity | Pass | `tokenFor(applicationId)` / `verify(applicationId, token)`; `GET /rest/applications/:applicationId/page` → `{ pagePath, entryAssetPath }`; `admitsApplicationPageOrigin({ method, route, path })` with documented route-vs-path rule | — |
| Naming quality and naming-to-responsibility alignment (Principle 15) | Pass | "application page / page path / page token" added to `GLOSSARY.md` and used the same in code, docs and wire; the token is stated not to be a credential | — |
| No unjustified duplication of code / repeated structures in changed scope | Pass | Round 2: C-02 resolved; the desktop redaction rule copies the server's regex because the desktop main process cannot import server code (it adds `\s` because it scans free text) | — |
| Patch-on-patch complexity control | Pass | Clean move; no layered fixes | — |
| Dead code removed in the touched files and modules (Principle 7) | Pass | Removed: `iframeLoad` emit, `resolveApplicationAssetOrigin`, the `doesApplicationHostOriginMatch` re-export (the SDK still uses the contracts function, `studio-iframe-bootstrap-provider.ts` l.56), the null-app branch of the transport, `entryHtmlAssetPath` in model, provider, service, GraphQL, query, store | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | `application-pages.test.ts` names NAS-18, NAS-47…NAS-50; each `Origin: null` case asserts status, handler not run and the CORS header; WS no-upgrade and gate-code cases; token kept out of refusal logs | — |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | Pass | Real plugin, gate and page routes with stand-in gateways; the `pagePathOf` copies are minor (C-07) | — |
| No stale, duplicated, or compatibility-only tests are retained in changed scope | Pass | Old-path tests moved to page paths; `application-backends-prefix.test.ts` updated | — |
| API/E2E readiness for the next workflow stage | Pass | Round 2: the desktop-log check in the handoff's coverage hints can now pass; the Electron proof (escalation triggers, AC-001…AC-007) is ready to run | — |

## Source File Size And Structure Audit (If Applicable)

Effective non-empty lines, from `git show a337db18e7:<f> | grep -cv '^\s*$'` and the same on HEAD (raw `wc -l` in parentheses).

| Source File | Before | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `server src/api/rest/application-pages.ts` | 0 | 68 (round 2; 72 in round 1) | Pass | Pass | Pass | Pass | — | — |
| `server src/api/websocket/application-pages.ts` | 0 | 38 (39) | Pass | Pass | Pass | Pass | — | — |
| `server src/api/security/application-page-origin.ts` | 0 | 28 (32) | Pass | Pass | Pass | Pass | — | — |
| `server src/application-platform/page-access/application-page-tokens.ts` | 0 | 19 (22) | Pass | Pass | Pass | Pass | — | — |
| `server src/api/rest/application-page-sandbox-policy.ts` | 0 | 7 (8) | Pass | Pass | Pass | Pass | — | — |
| `server src/api/security/node-access-plugin.ts` | 83 | 92 (102) | Pass | Pass | Pass | Pass | — | — |
| `server src/api/security/redact-sensitive-url.ts` | 42 | 47 (54) | Pass | Pass | Pass | Pass | — | — |
| `server src/api/rest/application-backends.ts` | 100 | 108 (114) | Pass | Pass | Pass | Pass | — | — |
| `server src/api/rest/application-bundles.ts` | 33 | 45 (48) | Pass | Pass | Pass | Pass | — | — |
| `server src/api/rest/index.ts`, `api/websocket/index.ts` | 79 / 76 | 84 / 70 | Pass | Pass | Pass | Pass | — | — |
| `server src/api/websocket/application-{backend-notifications,backends,agent-communication}.ts` | 37 / 40 / 63 | 37 / 40 / 63 | Pass | Pass | Pass | Pass | — | — |
| `server src/application-platform/runtime/{contracts,build-application-platform-runtime}.ts` | 69 / 355 | 73 / 357 | Pass | Pass | Pass | Pass | — | — |
| `server src/compositions/build-studio-server.ts` | 497 | 497 (503 → 503) | Pass | Pass | Pass | Pass | — | — |
| `server src/application-bundles/{models,provider,service}.ts`, GraphQL `application.ts` | 77 / 455 / 341 / 108 | 76 / 454 / 340 / 104 | Pass | Pass | Pass | Pass | — | — |
| `web components/applications/ApplicationSurface.vue` | 295 | 322 | Pass | Pass | Pass | Pass | — | — |
| `web electron/rendererConsoleDiagnostics.ts` (round 2) | 42 | 70 | Pass | Pass | Pass | Pass | — | — |
| `web electron/application/electronApplication.ts` (round 2) | 466 | 455 | Pass | Pass | Pass | Pass | — | — |
| `sdk-contracts src/application-page.ts`, `index.ts` (round 2) | 0 / — | 10 / +1 | Pass | Pass | Pass | Pass | — | — |
| `web components/applications/ApplicationIframeHost.vue` | 160 | 157 (178) | Pass | Pass | Pass | Pass | — | — |
| `web utils/application/{applicationLaunchDescriptor,applicationHostTransport,applicationAssetUrl}.ts`, store, query | 74 / 35 / 62 / 284 / 52 | 72 / 30 / 60 / 282 / 51 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Old gateway REST routes and three WS routes removed, no alias; `grep` finds no product caller of `/rest/applications/<id>/backend/{queries,commands,graphql,routes}` or `/ws/applications/` (the frontend SDK test's stand-in URLs are arbitrary values passed to the SDK) |
| No legacy old-behavior retention in changed scope | Pass | `expectedIframeOrigin` and origin compares removed |
| Dead code removed in the touched files and modules | Pass | See structural row |
| Approved persisted-data transition decision is followed without unnecessary migration work | Pass | `Not Affected`; nothing stored |
| No version-specific dual reads/writes or request-time old-shape fallback exists | Pass | — |
| Approved transition mechanics match the reviewed design | Pass | N/A (no migration) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new isolation contract for app authors (REQ-007), the node access model's origin rule, the glossary, and the moved routes.
- Files or areas likely affected: already updated; in round 2 the NA-8 row names the desktop log too. For delivery: the "Application page isolation" section is copied word for word into `docs/custom-application-development.md` and `autobyteus-web/docs/application-bundle-iframe-contract.md`. One home with a link from the other would keep the two from drifting.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | Confirmed | The ready event is accepted only while `waiting_for_ready` with no pending envelope, for the descriptor's app and launch id, from `contentWindow` with origin `"null"`. The bootstrap is posted once per `app::launch` key (`ApplicationSurface.vue` l.275-289; `ApplicationIframeHost.vue` deliveredBootstrapKey) |

No new or reclassified premise: C-01 rests on the change's own contract (CON-NA8) and a normal user flow (SCN-001), not on an additional premise.

## Review Scorecard (Mandatory)

- Overall score: 9.50 / 10 (simple average; not the decision rule)
- Pass bar applied: every category ≥ 9.4.

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| `1` | `Data-Flow Spine Inventory and Clarity` | 9.5 | DS-001…DS-004 are visible in code in the designed order; one admission decision for hook and CORS | — | — |
| `2` | `Ownership Clarity and Boundary Encapsulation` | 9.5 | Token owner holds the secret; tokens built and checked in one place each; security rule token-free | — | — |
| `3` | `API / Interface / Query / Command Clarity` | 9.5 | Small, subject-explicit interfaces; descriptor route outside the hook; `getEntryHtmlRelativePath` with a clear null meaning; the descriptor type now has one documented owner | — | — |
| `4` | `Separation of Concerns and File Placement` | 9.4 | One concern per new file; placement follows existing patterns | The WS plugin imports its hook from the REST module (existing precedent, accepted) | — |
| `5` | `Shared-Structure / Data-Model Tightness and Reusable Owned Structures` | 9.5 | `entryHtmlAssetPath` removed everywhere; transport shape unchanged; the descriptor is defined once in sdk-contracts (CR-002 resolved) | The page-token regex exists on the server and in the desktop (separate processes; cannot share code) | — |
| `6` | `Naming Quality and Local Readability` | 9.5 | Glossary terms used consistently in code, wire and docs; clear comments at each rule | — | — |
| `7` | `API/E2E Readiness` | 9.5 | Strong unit, integration and probe coverage; architecture tests pass, including codegen currency; desktop log redaction specified and tested | The Electron proof itself is API/E2E's | — |
| `8` | `Runtime Correctness And Behavioral Fidelity` | 9.5 | Admission, token hook, gate ordering, CSP, handshake and redaction are correct; the desktop log no longer receives the token from the app frame's `source`, its messages or a failed frame load (CR-001 resolved) | — | — |
| `9` | `No Backward-Compatibility / No Legacy Retention` | 9.6 | Clean cut of the old routes and origin compares | — | — |
| `10` | `Cleanup Completeness` | 9.5 | Dead emit, util and re-export removed; old-path tests and docs moved | — | — |

## Findings

### CR-001 — The desktop log records the page token from the app frame (Local Fix, implementation) — Resolved in IR-002, verified in CRR-002

- Contract: NA-8 as this change updated it ("An application page token … is kept out of logs the same way … Studio logs an application page's application and launch IDs, never its URL"). Also the design's off-spine concern "Host logging", whose stated risk is "Token in desktop logs".
- Scenario: SCN-001, a Supported Normal Scenario. The user opens Brief Studio in desktop Studio.
- Path:
  1. `brief-studio-runtime.js` l.8 logs `[BriefStudio] …` on mount (l.113) and on every notification (l.205).
  2. Electron emits `console-message` for messages from subframes too (`WebContentsConsoleMessageEventParams.frame`, Electron 42 typings l.24095-24116).
  3. `rendererConsoleDiagnostics.ts` persists lines with the `[BriefStudio]` prefix (l.4-8) as `… (entryId=…, source=${sourceId}, line=…)` (l.42-44).
  4. `sourceId` is the logging script's URL, which is now `<rest>/application-pages/<id>/<pageToken>/assets/ui/<script>`.
- Second site, failure path: `electronApplication.ts` l.172-181 logs `validatedURL` on `did-fail-load`. This also fires for the app iframe, for example when the user leaves while it loads (aborted) or when the node is unreachable.
- Consequence: the page token is written to the desktop's log file in normal use. Only these fields carry the token. The message text is clean, which is what IMP-11 checked in a browser without Electron.
- Required action:
  - Before persisting, redact the token segment of an application page path in `sourceId` and in the `did-fail-load` `validatedURL`. Use the same rule as `redact-sensitive-url.ts` (`/application-pages/<id>/[REDACTED]`), or log only the origin.
  - Add a case to `rendererConsoleDiagnostics.spec.ts` with an application page `sourceId`, and one for the failure log.

### CR-002 — The page descriptor wire type is defined twice (Local Fix, implementation) — Resolved in IR-002, verified in CRR-002

- Contract: the design's Data Contract "Application page descriptor", and Principle 11 (one owned definition of a shared shape).
- Observation: the server exports `ApplicationPageDescriptor` in `api/rest/application-pages.ts` l.21-24. Its only use is `satisfies` in the same file. The web declares its own `ApplicationPageDescriptor` in `ApplicationSurface.vue` l.113-116.
- Established owner: the other Studio↔node application REST shapes are defined once in `@autobyteus/application-sdk-contracts` and imported by the server and by the web (`ApplicationConfigurationView`, `ApplicationLaunchConfigurationView`; the bootstrap `ApplicationHostTransport` too).
- Consequence: a change to the descriptor on one side is not caught by the other side's typecheck. This descriptor is the input from which Studio builds the iframe src and the whole bootstrap transport.
- Required action: define `ApplicationPageDescriptor` once in `@autobyteus/application-sdk-contracts`. The route then `satisfies` it and the surface imports it. Remove the two local definitions.

## Follow-ups

- Follow-ups this review added: None

## Classification

- Round 2: none (Pass). Round 1 was `Local Fix` (implementation) for CR-001 and CR-002; both are resolved.

## Recommended Recipient

- `/api_e2e_engineer` (rule: "implementation review passes and the cumulative package is ready for API, end-to-end, and executable coverage work"); `/implementation_engineer` gets the informational pass note.

## Residual Risks

- Electron escalation triggers (sandboxed frame sends `Origin: null`; the credential attacher adds the owner credential to its requests) and AC-001…AC-007 with the maintained apps as built stay with API/E2E. The attacher matches by request URL origin, which supports trigger 2.
- Accepted by the design: no-cors GETs and navigations from the page carry the owner credential (unreadable answers, as NAS-17); tokens rotate on node restart until re-entry; apps using browser storage break (documented).
- `OPTIONS` under the page prefix gets a CORS grant with any token (no handler; accepted upstream).

## Latest Authoritative Result

- Review Decision: `Pass` (CRR-002)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass` (MP-001 Confirmed)
- Score Summary: 9.50 average; every category ≥ 9.4 (lowest: Separation of Concerns 9.4)
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: Classification Medium / High confirmed. The isolation core is sound: one admission decision, the token hook with gate-first ordering, CSP on every page response, the opaque-origin handshake, the clean cut and server-log redaction. Round 2 verified both fixes (CR-001, CR-002) in code and specs.
