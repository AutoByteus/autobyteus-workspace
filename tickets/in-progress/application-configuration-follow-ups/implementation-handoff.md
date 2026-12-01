# Implementation Handoff — application-configuration-follow-ups (autobyteus-39), Round A

Worktree `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups`, branch `codex/application-configuration-follow-ups`, base `origin/personal` @ `a337db18e7`. Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/tickets/in-progress/application-configuration-follow-ups/`. Code commits: `cd18cbb897` (Round A), `ec280a20fb` (an unused re-export removed), `8bc8a19c1f` (IR-002: desktop log redaction, descriptor type in sdk-contracts). The ticket commit that adds this handoff, the revision record, the probe and `evidence/` follows them. Scope: Round A only (item 1, REQ-001…REQ-007). Rounds B and C are not started.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (architectural risk High) and passed: ARCH-REV-001 on SR-002. `get_handoff_rules` for this result: Large or High → `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (SR-002; REQ-001…REQ-007 approved for Round A)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md` (SR-002, Round A)
- Supplemental task artifacts: `probes/sandbox-origin-probe.mjs`, `probes/sandbox-flags-probe.mjs`, `probes/sandbox-clipboard-probe.mjs`, `evidence/SD-01…`, `evidence/SD-02…`
- Design review report: `design-review-report.md` (ARCH-REV-001 Pass)
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial implementation)

## Current Implementation Summary

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002` (Local Fix for CRR-001 CR-001, CR-002; IR-001 is the baseline)
- Related solution revision IDs: SR-001, SR-002
- Related architecture-review revision IDs: ARCH-REV-001
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: CR-001, CR-002 (IR-002). IR-001 applied review notes N-1, N-2, N-3 and the handshake and `OPTIONS` notes

An application's page now runs in an opaque origin. Studio loads it in an iframe with `sandbox="allow-scripts allow-forms allow-modals"` and `allow="clipboard-write"`. The node sends `Content-Security-Policy: sandbox allow-scripts allow-forms allow-modals` on page assets, icon assets and the application's `routes/*` responses (set last). The page's only node endpoints live under its application page path `/application-pages/<applicationId>/<pageToken>`: assets, `backend/{queries,commands,graphql,routes/*}`, and the notifications, backend-route and agent-communication WebSockets. Every one checks the page token (HMAC of the application ID with a per-process secret) in an encapsulated `onRequest` hook; a wrong token gets 404 `APPLICATION_PAGE_NOT_FOUND`. The node admits `Origin: null` only on those route patterns, or for `OPTIONS` by the page path. One `isOriginAllowed` function in `node-access-plugin.ts` makes the decision for both the origin hook and the CORS delegator. Studio gets `{ pagePath, entryAssetPath }` (`ApplicationPageDescriptor`, sdk-contracts) from `GET /rest/applications/:id/page`, builds the iframe src and the bootstrap transport from it, and handshakes by window. The old `/rest/applications/:id/backend/{queries,commands,graphql,routes/*}` routes, the old `/ws/applications/...` WebSockets and `entryHtmlAssetPath` are gone (clean cut). `/backend/{status,ensure-ready,reload}` (availability) are unchanged.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk"; ARCH-REV-001 classification confirmed
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: about 20 production files in two packages (server `api/security`, `api/rest`, `api/websocket`, the new `application-platform/page-access` owner, runtime contract, composition; web host components and utils), no new subsystem or persistence. Risk stays High: the node's origin rule, a new URL secret, every application's route family and the host↔page handshake changed. Implementation found nothing that changes either value.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review` (`/code_reviewer`)
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` found in this environment. Real Chromium (IMP-11) confirms `Origin: null` and the sandbox behaviour. Electron's Chromium and the desktop credential attacher (escalation triggers 1 and 2) are not exercised here; they are the API/E2E desktop run's.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | Opaque page; only its own page-path routes admit `Origin: null`; token checked | DS-002/DS-003: `api/security/application-page-origin.ts` (`admitsApplicationPageOrigin`, `APPLICATION_PAGE_ROUTE_BASE`) → `api/security/node-access-plugin.ts` (`isOriginAllowed` for the origin hook and the CORS delegator) → gate → `api/rest/application-pages.ts` / `api/websocket/application-pages.ts` (`createApplicationPageTokenHook`, `ApplicationPageTokens.verify`) → existing handlers (`application-backends.ts`, the three WS modules, `sendApplicationUiAsset`) → gateway. Sandbox policy: `api/rest/application-page-sandbox-policy.ts`, used by `sendApplicationUiAsset` and the `routes/*` handler | Implemented. IMP-05 (NAS-47, NAS-48, NAS-49, NAS-50; every `Origin: null` case through status and `access-control-allow-origin`), IMP-11 (real Chromium: origin `null`, own query and notifications work; `/graphql`, Studio REST, owner action, Studio WS, another page refused; no `localStorage`, no parent DOM; the node itself answers 403 to `Origin: null` + owner credential on `/graphql`) |
| BEH-002 | Handshake by window and `"null"` origin; transport values under the page path; built bundles unchanged | DS-001/DS-004: `ApplicationSurface.vue` (`fetchPageDescriptor` → `buildLaunchInputs` → `buildApplicationIframeLaunchDescriptor`, transport from `descriptor.pagePath`, ready accepted only while waiting and for the launch's `iframeLaunchId`) → `ApplicationIframeHost.vue` (sandbox, `event.source === contentWindow && event.origin === "null"`, `postMessage(envelope, "*")`, once per launch) | Implemented. Web specs: ready from the node origin ignored, a second ready after bootstrap ignored, transport under the page path, descriptor failure shows Retry and refetches. IMP-11: the real frontend SDK bootstraps in the sandbox. IMP-07: the Brief Studio package built from source passes the integration suite through the page routes |
| BEH-003 | Other `Origin: null` content refused everywhere; on page paths the token is required | Same rule; the token hook refuses a guessed or another app's token (404) and gives no upgrade | Implemented. IMP-05 NAS-49, NAS-50; IMP-08 NAS-15/NAS-17 (previewed-file shape on every WS family) still 403 |
| BEH-004 | Devkit `/graphql` and `/backend/reload` unchanged | Not touched: no Origin on those calls, availability routes unchanged | Preserved. IMP-08 `application-reload-repair` (repair through `/backend/reload`) passes |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

New (server): `src/application-platform/page-access/application-page-tokens.ts`, `src/api/security/application-page-origin.ts`, `src/api/rest/application-pages.ts`, `src/api/rest/application-page-sandbox-policy.ts`, `src/api/websocket/application-pages.ts`.

Changed (server): `src/api/security/node-access-plugin.ts`, `src/api/security/redact-sensitive-url.ts`, `src/api/rest/{application-backends,application-bundles,index}.ts`, `src/api/websocket/{application-backend-notifications,application-backends,application-agent-communication,index}.ts`, `src/compositions/build-studio-server.ts`, `src/application-platform/runtime/{application-platform-runtime-contracts,build-application-platform-runtime}.ts`, `src/application-bundles/{domain/models,services/application-bundle-service,providers/file-application-bundle-provider}.ts`, `src/api/graphql/types/application.ts`.

Changed (web): `components/applications/{ApplicationSurface,ApplicationIframeHost}.vue`, `utils/application/{applicationLaunchDescriptor,applicationHostTransport,applicationAssetUrl}.ts`, `graphql/queries/applicationQueries.ts`, `stores/applicationStore.ts`, `generated/graphql.ts` (the field removed by hand; see Not run).

Tests: new `tests/unit/api/rest/application-pages.test.ts`, `tests/unit/api/security/application-page-origin.test.ts`, a redaction case; moved to page paths: 6 integration suites, 6 E2E suites, the web specs and `autobyteus-web/tests/e2e/application-configuration-probe.mjs`.

Docs: `node_access_model.md` (gate row, Application pages section, NAS-18, NAS-47…NAS-50, NA-8 status, state table), `remote_access.md` (l.78 per N-2), `application_backend_api_gateway.md` (per N-2), server `applications.md`, web `applications.md`, `application-bundle-iframe-contract.md`, `docs/custom-application-development.md` (REQ-007, plus the reviewer's `srcdoc`/rendered-HTML suggestion), `GLOSSARY.md` (Applications).

## Important Assumptions

- Route base as one constant. `APPLICATION_PAGE_ROUTE_BASE` lives in `application-page-origin.ts`, and the REST route modules import it. The rule and the routes cannot drift. The design named a "base path parameter" for the handler registrations. With a single value a constant is simpler, and the route modules are registered only by the page plugins. The three WebSocket modules keep their literal patterns, because the `node-access-boundaries` architecture test reads `registerGatedWebSocketRoute(app, "<literal>")`. That test covers the page WebSockets: owner only.
- Gate before token. For a gated WebSocket the gate records its refusal and lets the upgrade through so the wrapper closes it with 4401/4403. The token hook does not overwrite that refusal with a 404 (`getWebSocketRefusal`, one of the gate imports the architecture test allows). The handler never runs either way. HTTP gate refusals answer before the hook runs. So a client without a credential learns nothing about token validity.
- Descriptor contract. The design table lists `assets` as `Pick<…, "resolveUiAsset">`. The descriptor route needs the entry file, so `ApplicationAssetRestContract` adds `getEntryHtmlRelativePath(applicationId)` (null for an unknown app → 404). It is built in `build-application-platform-runtime.ts` from the bundle service.
- `build-studio-server.ts` was 503 lines before this change and still is. Two short property lines were joined to make room for the token owner.
- The unused `iframeLoad` emit (only a spec listened), `resolveApplicationAssetOrigin` and the `doesApplicationHostOriginMatch` re-export were removed as dead code in touched files (Principle 7, DESIGN rule 11).
- While the descriptor loads, the surface shows its existing "Initializing application" overlay. A failed fetch uses `failLaunch`; Retry fetches again.

## Known Risks

- Accepted by the design: no-cors GETs and navigations from the page to node URLs still carry the owner credential (unreadable responses, as NAS-17). Tokens rotate on node restart, so an open app fails until re-entered. Third-party apps that use browser storage or cookies break (documented).
- An `OPTIONS` preflight to any path under `/rest/application-pages/` gets a CORS grant even with a wrong token. No handler runs, and the actual request then gets 404 (reviewed, harmless). IMP-11 shows it: the page's request to another app's page path reads the 404.
- Unverified here: Electron's Chromium and the desktop's credential attacher with the sandboxed frame (escalation triggers 1 and 2), and the maintained apps in a real browser (AC-002, AC-005, AC-007). Left to API/E2E.
- The `generated/graphql.ts` edit is by hand (one field removed in 6 places). `codegen:check` was not run (see below).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change` (security)
- Reviewed root-cause classification: `Boundary Or Ownership Issue`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now` (routes moved under the page path, `entryHtmlAssetPath` removed)
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: one origin decision for both hooks; the token owner is passed only to the REST and WebSocket page plugins (N-1); no token parsing anywhere else.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (the old gateway routes and WebSockets are removed, no dual path)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (`iframeLoad` emit, `resolveApplicationAssetOrigin`, a test-only re-export, the null-application branch of `buildApplicationHostTransport`)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (largest change: `ApplicationSurface.vue` +47/−13, now 360 lines; `build-studio-server.ts` stays 503)
- Notes: none

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes` (tokens derived per process; nothing stored)
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- This shell runs inside a Docker container (`/.dockerenv`) that is itself an AutoByteus node (its environment carries `AUTOBYTEUS_*` settings). The node treats any container as one in which every network is admitted (`network-admission.ts`). That explains two E2E failures (IMP-09).
- `pnpm` via `corepack`; the server build for integration tests came from `pnpm -C autobyteus-server-ts test:integration:prepare` on this commit.

## Checks Run

Evidence is in `evidence/` of the ticket folder. Code commit `cd18cbb897` unless noted (`ec280a20fb` only removed a re-export in a web util and its spec; IMP-02 and IMP-03 ran after it). Environment: Linux aarch64 container, Node v22.23.5, root.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | cd18cbb897 | as above | server `src` and tests | all server | Pass | `evidence/IMP-01-server-typecheck.log` | `production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)` |
| IMP-02 | `pnpm -C autobyteus-web typecheck` | ec280a20fb | as above | web app, Electron, cross-package tests | all web | Pass | `evidence/IMP-02-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-03 | `NUXT_TEST=true pnpm exec vitest run components/applications utils/application stores/__tests__/applicationStore.spec.ts pages scripts/__tests__/mobileBuildChecks.spec.ts` (in `autobyteus-web`) | ec280a20fb | as above | iframe host, surface, descriptor, transport, store, pages, demo GraphQL coverage | BEH-002, AC-002 | Pass | `evidence/IMP-03-web-specs.log` | `Test Files  25 passed (25)`, `Tests  137 passed (137)` |
| IMP-04 | web guards (`guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`) | cd18cbb897 | as above | web boundary and strings | — | Pass | `evidence/IMP-04-web-guards.log` | `Passed with zero unresolved findings.` |
| IMP-05 | `vitest run tests/unit/api/rest/application-pages.test.ts tests/unit/api/security tests/unit/remote-access/redact-sensitive-url.test.ts tests/unit/api/rest/application-backends-prefix.test.ts tests/architecture/node-access-boundaries.test.ts --testTimeout=60000` | cd18cbb897 | as above | origin rule, CORS grant, token hook (HTTP and WS), descriptor, redaction, gated page WS | BEH-001, BEH-003, NAS-18, NAS-47…NAS-50, AC-001, AC-003, AC-004 | Pass | `evidence/IMP-05-server-page-access-tests.log` | `Test Files  5 passed (5)`, `Tests  23 passed (23)`; test names `NAS-47`…`NAS-50` |
| IMP-06 | `pnpm -C autobyteus-server-ts test:unit` (whole suite) | cd18cbb897 | as above | all server unit and architecture tests | all | Fail (8 tests / 6 files; all six files also fail on base, IMP-10) | `evidence/IMP-06-server-unit-suite.log` | `Test Files  6 failed \| 1123 passed`, `Tests  8 failed \| 9387 passed` |
| IMP-10 | the six failing files of IMP-06, on a detached worktree of base `a337db18e7` | a337db18e7 | as above | folder watcher, unreadable root (root user), app-config read-only (root), Socratic suites, user-file ETag timing | comparison | Pass (same six files fail without this change) | `evidence/IMP-10-base-unit-failures.log` | `Test Files  6 failed (6)` |
| IMP-07 | `vitest run tests/integration/application-backend tests/integration/application-configuration` after `test:integration:prepare` | cd18cbb897 | as above, server build of this commit | real worker through the page routes: REST, notifications, custom WS, agent communication, mount transport, Brief Studio built package | BEH-001, BEH-002, AC-002 (server side) | Pass | `evidence/IMP-07-server-integration-application-backend.log` | `Test Files  16 passed (16)`, `Tests  48 passed (48)` |
| IMP-08 | `vitest run` of the five changed E2E suites (request-origin-and-phone-routes, application-configuration, application-reload-repair, agent-runtimes-running-agents, application-import-codex-launch) | cd18cbb897 | as above | real Studio composition: page descriptor, page routes, phone refusal on page WS (NAS-09), null-origin refusal on every WS family (NAS-15/17), reload repair | BEH-001, BEH-003, BEH-004, AC-006, AC-007 (repair) | Pass | `evidence/IMP-08-server-e2e-changed-suites.log` | `Test Files  5 passed (5)`, `Tests  35 passed (35)` |
| IMP-09 | `pnpm test:e2e` (whole server E2E suite), then the six failing files under `env -i` | cd18cbb897 | as above | everything the request gate touches | regression | Fail (7 tests / 6 files; none from this change, explained in the file) | `evidence/IMP-09-server-e2e-whole-suite.log` | `Test Files  6 failed \| 128 passed \| 182 skipped`; clean rerun `4 failed \| 40 passed`; the "Why" section |
| IMP-12 | `pnpm -C autobyteus-web test:electron --run` | 8bc8a19c1f | as above | Electron main incl. the window wiring that attaches the diagnostics | CR-001 | Pass for every suite that can start (63 files, 535 tests); 2 real-Electron suites cannot launch Electron as root | `evidence/IMP-12-electron-tests.log` | `Test Files  2 failed \| 63 passed`, `Running as root without --no-sandbox is not supported` |
| IMP-13 | both typechecks and `pnpm -C autobyteus-application-sdk-contracts test` after IR-002 | 8bc8a19c1f | as above | the shared descriptor type on both sides | CR-002 | Pass | `evidence/IMP-13-typechecks-after-ir-002.log` | both `production errors: 0` at baseline (969 / 85) |
| IMP-14 | `vitest run --config electron/vitest.config.ts electron/__tests__/rendererConsoleDiagnostics.spec.ts` | 8bc8a19c1f | as above | desktop log redaction of console lines and load failures | CR-001, NA-8 | Pass | `evidence/IMP-14-desktop-log-redaction.log` | `keeps the page token of an application page source out of the desktop log`, `logs a failed load of an application page frame without its page token`, `Tests  6 passed (6)` |
| IMP-11 | `node tickets/…/probes/IMP-11-isolated-page-probe.mjs --output-dir=/tmp/imp11`: built node + Nuxt dev + headless Chromium, configuration fixture package with a page built on the real frontend SDK | cd18cbb897 | as above, `/usr/bin/chromium` | the whole Studio launch: descriptor, sandboxed iframe, handshake, transport, admission, logging | BEH-001…BEH-003, AC-001, AC-003 (another page path), REQ-001, REQ-005 | Pass | `evidence/IMP-11-isolated-page-result.json`, `IMP-11-01-setup.png`, `IMP-11-02-entered.png`, `IMP-11-node-refusal-lines.log` | `"result": "Pass"`; `"sandbox": "allow-scripts allow-forms allow-modals"`, `"origin": "null"`, `"notifications": "opened"`, `graphql`/`studioRest`/`ownerAction` `"Failed to fetch"`, `"directGraphqlStatus": 403`, `"consoleLinesWithToken": 0`; refusal line `APPLICATION_PAGE_NOT_FOUND /rest/application-pages/other-app/[REDACTED]/backend/graphql` |

- Not run, and why:
  - `pnpm -C autobyteus-web codegen:check` (regenerates `generated/graphql.ts` from a server build and compares). Not run: the hand edit removes only `entryHtmlAssetPath`, the web typecheck passes against it, and the demo GraphQL coverage spec passes. Code review or API/E2E may run it.
  - The whole `test:integration` suite. I ran the application-backend and application-configuration folders, which hold every integration test that registers the changed routes (search: `registerApplicationBackendRoutes`, the three WS registrations, `entryHtmlAssetPath`).
  - The desktop proof: Electron's Chromium, the desktop credential attacher with the sandboxed frame, the maintained apps (Brief Studio, Socratic Math Teacher) opened in Studio, a top-level open of the entry URL (AC-005), and re-entry or removal in the UI (AC-007). These are left to API/E2E as the design and the requirements' Verification Intent say.
  - The gated live suite `deepseek-harness-live.e2e.test.ts` (edited to the descriptor route), and the frontend SDK's own tests (their stand-in URLs were not changed; the SDK is unchanged).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: entering an application (`/applications/:id`, Enter → the app surface) and the in-app reload path.
- Approved UI/UX, interaction, requirement, or design references: requirements "Item 1 has no visible change for working apps"; design DS-001, DS-004.
- Existing design system, shared components, and adjacent product surfaces reviewed: `ApplicationSurface`'s existing loading and failure overlays (reused for the descriptor fetch and its failure).
- Testing guideline or development / preview instructions and rendered surface used: a probe-owned built node and Nuxt dev server with headless Chromium, as the repository's browser probes do (IMP-11). The Electron shell was not used.
- States, layouts, viewports, and interactions inspected: setup page → Enter → initializing overlay → bootstrapped canvas (1280×900). The failure-with-Retry state for a missing descriptor is covered by the spec, not rendered.
- Visual or interaction issues found and corrected: none; the app renders as before inside the sandbox (IMP-11-02).
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-11, IMP-03. Not rendered: the maintained apps (their slots need agent runtimes) and the Electron window.

## Downstream Coverage Hints / Suggested Scenarios

- Desktop (Electron) run of AC-001…AC-007. Brief Studio, Socratic Math Teacher and the configuration fixture, packaged as built from the base branch. Check: start, backend calls, notifications, backend WebSockets, agent communication. From a script in the page: `/graphql`, `/rest/applications/<id>/configuration`, an owner action (`/rest/node-access`) and a Studio WebSocket all refused. App A calling app B's page path gets 404. A previewed HTML file and an extension page calling an app's page path and node APIs are refused. The entry URL opened top-level still runs as origin `null`. Reload, re-entry and removal behave as AC-007 says. Also confirm the two Electron escalation triggers: `Origin: null` is sent, and the credential is attached to sandboxed-frame requests.
- Node restart while an app is open: calls fail until re-entry; re-entry works with the new token.
- Logs: desktop log and server log hold no page token (Studio logs app and launch IDs only; server lines redact the segment).
- IMP-11's probe can be reused for the browser-level checks; it needs only `dist/` and `/usr/bin/chromium`.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Required (architectural risk High, owned by `api_e2e_engineer`): the Electron desktop proof above (AC-001…AC-007 with the maintained apps as built), the AC-006 devkit run, the whole `test:integration` suite, and a clean-environment E2E run outside a container for NAS-07/NAS-29 if wanted. This handoff's checks are implementation-scoped.
