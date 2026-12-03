# Investigation Notes — application-configuration-follow-ups (autobyteus-39)

## Investigation Meta

- Package identifier: `application-configuration-follow-ups`
- Request / ticket: Project Task `autobyteus-39` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`): the five follow-ups of autobyteus-37 (FU-001…FU-005) in one Task
- Workspace root: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups`
- Repository mode: `Git`
- Task worktree / branch: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups` / `codex/application-configuration-follow-ups`
- Resolved base remote / branch / revision: `origin/personal` @ `a337db18e7` (fetched 2026-12-01)
- Finalization target remote / branch: `origin` / `personal`
- Bootstrap result: worktree created 2026-12-01. A first attempt was interrupted by the user and left a half-created folder and branch; both were removed and the worktree was created again cleanly.
- Bootstrap blocker: none
- Current solution revision ID: `SR-008`
- Authorities read (design reading gate): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`, `autobyteus-server-ts/docs/design/node_access_model.md`, `GLOSSARY.md` (2026-12-01)
- Authorities read (requirements reading gate): `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, `references/handoff.md` (2026-12-01)
- Investigation status: Item 1 investigated to requirements and premises measured. Items 2–5 investigated enough to state options and decisions.

## Sources

| Date | Kind | Source | Topic | Observation | Used for |
| --- | --- | --- | --- | --- | --- |
| 2026-12-01 | Code (Read) | `autobyteus-web/components/applications/ApplicationIframeHost.vue` l.1-9, l.89-140 | Item 1 | The app iframe has no `sandbox` attribute. The host posts bootstrap with `targetOrigin = descriptor.expectedIframeOrigin` and accepts the ready event only when `event.origin === expectedIframeOrigin` (the node's origin). | F-01, F-05 |
| 2026-12-01 | Code (Read) | `autobyteus-web/utils/application/applicationLaunchDescriptor.ts`, `applicationAssetUrl.ts` | Item 1 | The iframe src is `<node rest base>/rest/application-bundles/<appId>/assets/<entry>`, so the page's origin is the node's origin. | F-01 |
| 2026-12-01 | Code (Read) | `autobyteus-web/utils/application/applicationHostTransport.ts` | Item 1 | Bootstrap transport URLs: `/rest/applications/<id>/backend`, `/ws/applications/<id>/backend/notifications`, `/ws/applications/<id>/backend/routes`, `/ws/applications/<id>/agent-communication`. The app id is the only scope; there is no launch credential. | F-03 |
| 2026-12-01 | Code (Read) | `autobyteus-web/electron/nodeAccess/nodeCredentialAttacher.ts` | Item 1 | The desktop adds the owner credential (`Authorization: Bearer`) to every request the app window session sends to a node origin, including iframes and their subresources, decided by URL only. | F-02 |
| 2026-12-01 | Code (Read) | `autobyteus-server-ts/src/api/security/node-access-plugin.ts`, `remote-access-request-origin.ts`, `web-origin.ts`, `node-route-permissions.ts`, `node-access-gate.ts` | Item 1 | Origin rule: no Origin, `file://`, the node's own host or a configured origin pass; `Origin: null` fails (`new URL("null")` throws → refused 403 `REMOTE_ACCESS_ORIGIN_REFUSED`). Then the gate: owner/phone credential for every non-exempt route. | F-02, F-04 |
| 2026-12-01 | Code (Read) | `autobyteus-web/components/settings/extensions/ExtensionPageFrame.vue`; `autobyteus-server-ts/src/api/rest/extensions.ts` l.24-37, l.85-95 | Item 1 precedent | Extension pages: iframe `sandbox="allow-scripts"`, plus the server sends CSP `sandbox allow-scripts; default-src 'none'; … connect-src 'none'`. Comment: "the desktop attaches the owner credential to every request to a node". They talk only through a postMessage bridge. | F-06 |
| 2026-12-01 | Code (Read) | `autobyteus-server-ts/src/api/rest/user-file-reply.ts` l.9, l.75; `HtmlPreviewer.vue` l.8 | Item 1 | User files (HTML previews) are served with CSP `sandbox allow-scripts` and no `connect-src` limit, so they run with `Origin: null` and are refused by the node today. | F-07 |
| 2026-12-01 | Code (Read) | `autobyteus-server-ts/src/api/rest/application-bundles.ts` | Item 1 | App UI assets are served with no CSP and no sandbox. | F-01 |
| 2026-12-01 | Code (Read) | `autobyteus-application-frontend-sdk/src/application-startup/studio-iframe-bootstrap-provider.ts` | Item 1 | The page (bundled SDK) posts ready with targetOrigin `*` and accepts bootstrap when `event.source === parent` and the host origin hint matches `event.origin`. Nothing here depends on the page's own origin. | F-05 |
| 2026-12-01 | Code (Read) | `applications/brief-studio/frontend-src/index.html`; `git grep localStorage|sessionStorage|indexedDB|document.cookie|window.parent|window.top` in `applications/` and the frontend SDK; Lead Radar worktree `applications/lead-radar` | Item 1 | Maintained apps load `<script type="module">`; none uses browser storage, cookies or parent/top access. | F-08 |
| 2026-12-01 | Code (Read) | `autobyteus-application-devkit/src/development/studio-application-client.ts` l.20, l.99 | Item 1 | `autobyteus-app dev --host studio` calls `<node>/graphql` and `POST /rest/applications/<id>/backend/reload` from Node.js (no `Origin`, owner credential). | F-09 |
| 2026-12-01 | Code (Read) | `autobyteus-web/components/applications/ApplicationSurface.vue` messages (`mobileUnavailable`); `ApplicationIframeHost` users | Item 1 | App iframes are a desktop Studio surface only; the phone shows "Application unavailable on phone". | F-10 |
| 2026-12-01 | Code (Read) | `autobyteus-server-ts/src/standalone-application-host/api/*` | Items 1, 2 | The standalone host serves one app and only that app's routes (`/_autobyteus/*`, backend routes). It has no node GraphQL and no owner authentication on REST; WebSockets have an origin check only. | F-11, F-12 |
| 2026-12-01 | Probe (Measured) | `probes/sandbox-origin-probe.mjs` → `evidence/SD-01-sandbox-origin-probe.log` (Chromium 1248 headless via playwright-core) | Item 1 premises | See F-04. | F-04 |
| 2026-12-01 | Code (Read) | `autobyteus-server-ts/src/standalone-application-host/start-standalone-application-host.ts` l.116-180; `autobyteus-application-devkit/src/commands/start.ts` | Item 2 | The standalone host has its own data dir (`.autobyteus/standalone-data` by default, `--data-dir`), its own SQLite database and its own vault (`selectSecretVaultSource` with the data dir's root key). | F-12 |
| 2026-12-01 | Code (Read) | `application-orchestration/services/application-catalog-transition-service.ts` l.84-128; `domain/application-catalog-transition-plan.ts`; `application-bundles/domain/application-catalog-snapshot.ts`; `application-platform/configuration/application-configuration-service.ts` l.142-153 | Item 3 | See F-13, F-14. | F-13, F-14 |
| 2026-12-01 | Code (Read) | `ApplicationLaunchSetupPanel.vue` l.1-60; `localization/messages/en/applications.ts` l.129-140, l.207-208; zh-CN l.129-131 | Item 4 | See F-15. | F-15 |
| 2026-12-01 | Code (Read) | `git grep -i "webSearch|oauth"` in `autobyteus-server-ts/src`; `src/integrations`, `src/credential-proxy` | Item 5 | See F-16. | F-16 |
| 2026-11-30 | Archived ticket | `tickets/done/application-configuration-vault/{follow-ups.md, requirements-doc.md (DEC-008, REQ-011), design-review-report.md}` | All | Origin of FU-001…FU-005. | All |

## Findings

### Item 1 — app page isolation (FU-001)

- **F-01 (Read).** The app page is same-origin with the node. Its iframe has no sandbox and is loaded from `<node>/rest/application-bundles/<id>/assets/…`, which is served without a CSP.
- **F-02 (Read).** Same origin is the whole exposure. The desktop attaches the owner credential to every request to the node by URL (`NodeCredentialAttacher`), and the node's origin rule accepts the node's own origin. So any script in an app page can call every owner/phone route, including GraphQL (provider keys, runs), `/rest/applications/<id>/configuration`, and other apps' backends. Owner-only actions (`/rest/node-access`, `/rest/mcp-gateway`, `/rest/extensions`) are reachable too, because the attached credential is the owner's.
- **F-03 (Read).** Today a page's only legitimate node traffic is: its UI assets; its backend under `/rest/applications/<id>/backend/{queries,commands,graphql,routes}`; WebSockets `/ws/applications/<id>/backend/notifications`, `/ws/applications/<id>/backend/routes/*` and `/ws/applications/<id>/agent-communication/*`. The page gets these URLs from the bootstrap the host posts. The bundled SDK derives every endpoint from them and has no fixed node path (`application-client-transport.ts`, `application-websocket-url.ts`).
- **F-04 (Measured, `evidence/SD-01-sandbox-origin-probe.log`).** Real Chromium, with the page loaded from a "node" server into a host page:
  - Without a sandbox, the page's origin is the node's, and `POST /graphql` succeeds.
  - With `sandbox="allow-scripts"` (attribute only, header only, or both), the page's origin is `null`. Its module script (`app.js`) is requested with `Origin: null`. Every `fetch` sends `Origin: null` with a CORS preflight, and a WebSocket upgrade carries `Origin: null`. `localStorage` throws `SecurityError`. The host sees `event.origin === "null"` on the ready message.
  - A server-sent CSP `connect-src` with path-limited sources blocked `fetch("<node>/graphql")` in the browser before any request left. The allowed gateway path and WebSocket still went out.
  - Consequence: sandboxing alone **breaks every app on the real node**. Its origin rule refuses `Origin: null` (F-02), so even the app's own module script would get a 403. The node has to accept `Origin: null` for the page's own sanctioned endpoints, and only those.
- **F-05 (Read).** The handshake needs changes on the host side only. The host must accept the ready message by `event.source === iframe.contentWindow` (origin `"null"`) and post the bootstrap with targetOrigin `*`. The bootstrap carries no secret (URLs, IDs, name). The page side (bundled SDK) already posts with `*` and checks the host's origin, so already-built bundles need no change.
- **F-06 (Read).** The project already isolates untrusted pages with the same means: extension pages (sandboxed iframe plus a server CSP with `sandbox` and `connect-src 'none'`) and user files (CSP `sandbox allow-scripts`). An app page differs because it must still reach its own backend over the network.
- **F-07 (Read).** Other `Origin: null` content already exists: previewed user or agent HTML files, extension pages, and any sandboxed page elsewhere. The desktop attaches the owner credential to their requests too. Today the node refuses them all because of `Origin: null`. If the node simply accepted `Origin: null` on the app gateway, a previewed HTML file (for example one an agent wrote from web content) could drive any app's backend. So accepting `Origin: null` by route alone would open a new hole. The page's sanctioned endpoints need a scope that other `null`-origin content cannot know.
- **F-08 (Read).** Maintained apps (Brief Studio, Socratic Math Teacher, Lead Radar in progress) use no browser storage, cookies or parent/top access. In an opaque origin, `localStorage`/`sessionStorage`/IndexedDB/cookies are unavailable, which matters only for third-party apps that use them.
- **F-09 (Read).** The devkit's Studio development path calls the node from Node.js with the owner credential and no `Origin`. It does not go through the page, so isolating the page does not touch it.
- **F-10 (Read).** App iframes exist only in desktop Studio (Electron). The phone does not render them.
- **F-11 (Read).** The standalone host is one app's own server with no node API, so it is out of item 1's exposure.

### Item 2 — standalone configuration entry (FU-002)

- **F-12 (Read).** The standalone host (`autobyteus-app start` / `dev`) keeps its own data dir, database and vault. It has no owner authentication on REST, and `--host`/`--public-base-url` let it listen beyond loopback. A setup web page on it would let anyone who reaches the host write the app's settings and secrets. An operator command runs on the machine that owns the data dir, which already implies the trust the vault needs.

### Item 3 — secrets of applications dropped on package reload (FU-004)

- **F-13 (Read).** `runPackageTransitionExclusive` removes the removed apps' secrets only when `mutation.kind === "remove"`. A `reload` computes the same `removedApplicationIds` and ignores them. `reloadAndReenter(applicationId)` ignores them too.
- **F-14 (Read, important for the options).** `buildApplicationCatalogTransitionPlan` counts as "removed" every old id missing from `candidate.applications`. That includes an app that is still in the package but whose manifest became **invalid**: an invalid app goes to `candidate.diagnostics` (which carries its `applicationId`), not to `applications`. Deleting the secrets of every "removed" id on reload would therefore wipe an app's secrets after a temporary manifest mistake, such as a typo during `autobyteus-app dev`. An app that is really gone (its folder or manifest deleted) has neither an application entry nor a diagnostic. Any reload clean-up must tell these apart. Apps dropped while the server is stopped (a package edited on disk) are seen at startup, not in a transition. Recorded as a residual case.

### Item 4 — setup panel header for settings-only applications (FU-005)

- **F-15 (Read).** The header text is fixed for every app: pill "Launch setup", heading "Saved resource and launch defaults", and a description about execution resources (en l.129-131; zh-CN l.129-131). The "Application settings" section below it has its own heading and description (l.207-208). An app with settings and no slots therefore shows resource wording above a settings-only form (evidence `IMP-10-rendered-01-first-visit.png`, autobyteus-37).

### Item 5 — later extensions (FU-003)

- **F-16 (Read).** Sizes, from what exists:
  - (a) A `validateConfiguration` hook. The pieces it needs exist: the worker bridge, the configuration service, redaction, and the setup page section. It needs a backend SDK hook, a worker method, a server route and a "Test" button with result states. Estimate: **Medium**, one round.
  - (b) Required runtime capabilities. The platform has no model of which runtime or model offers web search. Codex web search exists only as an event projection, so a capability catalog per runtime/model has to be designed first. Estimate: **Large**, with an open feasibility question.
  - (c) OAuth Connect. There is no OAuth client infrastructure for integrations: no redirect handling in the desktop, no token refresh, no provider registration. The credential proxy relays provider tokens only. Estimate: **Large**.
  - No application needs any of them today. Lead Radar uses a user-entered API key, which (a) would make more friendly but does not require.

## Supplement Inventory

| Supplement | Purpose | Owner | Scope / related IDs | Status | Approval applicability |
| --- | --- | --- | --- | --- | --- |
| `probes/sandbox-origin-probe.mjs` | Reproduces F-04 in real Chromium: `node probes/sandbox-origin-probe.mjs <none|attrOnly|cspOnly|both>` (needs `/usr/bin/chromium` and `playwright-core` from `autobyteus-web`) | Solution Designer | REQ-001…REQ-004 | Current | Evidence only |
| `evidence/SD-01-sandbox-origin-probe.log` | Output of the four probe modes | Solution Designer | F-04 | Current | Evidence only |
| `probes/sandbox-flags-probe.mjs`, `probes/sandbox-clipboard-probe.mjs` → `evidence/SD-02-sandbox-flags-probe.log` | Which sandbox flags maintained apps need (`node probes/sandbox-flags-probe.mjs "<flags>"`, `node probes/sandbox-clipboard-probe.mjs <none|"<flags>">`) | Solution Designer | F-17 | Current | Evidence only |

## Architecture Investigation Findings (Round A)

- **F-17 (Measured, `evidence/SD-02-sandbox-flags-probe.log`).** In a sandbox without `allow-forms`, a form's `submit` event never fires. Without `allow-modals`, `prompt()` silently returns `null`. With `allow-scripts allow-forms allow-modals`, both work. The async clipboard and `execCommand('copy')` work in the sandbox after a user gesture with `allow="clipboard-write"`. Brief Studio and Socratic Math Teacher use forms and `prompt()`; Lead Radar uses a form and the clipboard.
- **F-18 (Read).** `electron/shell/workspace-shell-window.ts` l.52-59 denies every `window.open` and navigation of the app window, so `allow-popups` would change nothing for users. It is not granted.
- **F-19 (Read).** `@fastify/cors` answers preflights in its `onRequest` hook, routed to its `*` catch-all, so a preflight's route pattern is `*`. Admission for `OPTIONS` must read the path. `node-access-plugin.ts` l.38-66.
- **F-20 (Read).** The seven gateway routes (`/rest/applications/:id/backend/{queries,commands,graphql,routes/*}` and three `/ws/applications/:id/...` sockets) have no product caller other than the host transport. The devkit uses `/backend/reload` (availability) and `/graphql`. Tests also call the backend query route (`autobyteus-web/tests/e2e/application-configuration-probe.mjs` l.257, l.283).
- **F-21 (Read).** Refusal log lines redact only query keys (`redact-sensitive-url.ts`). The host logs the iframe src, and the desktop forwards `[ApplicationIframeHost]` console lines (`rendererConsoleDiagnostics.ts` l.6).
- **F-22 (Read).** `node_access_model.md` NAS-18 states the current owner authority of apps. Slice 2 (autobyteus-441) planned "application-scoped credentials". This change narrows app pages without a new credential kind and updates NAS-18.

## Architecture Investigation Findings (Round B)

- **F-23 (Read).** The provisioning commands (`secrets:import`, `test-vault setup`) open a data dir's vault from their own process through `secret-management/provisioning/writable-vault-target.ts` (migrations, Prisma, `SecretVaultRuntime`). This is a precedent for a second process writing a data dir's vault.
- **F-24 (Read).**
  - `platform.sqlite` is opened per call with short transactions and no busy timeout (`application-platform-state-store.ts` l.145-200).
  - The standalone host's data-dir steps are inline in `initializeStandaloneProcessResources` (`start-standalone-application-host.ts` l.116-196).
  - The devkit's standalone paths are literal in `commands/start.ts` l.37-48 (`.autobyteus/standalone-data`, `output.packageRoot`) and `development/standalone-development-session.ts` l.26-27 (`.autobyteus/dev/package`, `.autobyteus/dev/data`).
- **F-25 (Read).**
  - `stagePackageCatalog` and `stageApplicationCatalog` return the package's (or app's) `diagnostics` with `applicationId` (`application-bundle-service.ts` l.170-216).
  - The live snapshot's diagnostics are not part of `oldApplicationIds` (`application-catalog-transition-service.ts` l.84-87), so a package removal never reaches an app that is invalid at that time.
- **F-26 (Read).**
  - The setup panel header is fixed (`ApplicationLaunchSetupPanel.vue` l.7-20).
  - Slot views and configuration load separately, and both expose a loading state (`useApplicationConfiguration.ts` l.110-189).
- **F-27 (Read).** The shared validator's messages are built from the field label (`application-sdk-contracts/src/application-configuration.ts` l.231: "`<label>` must be a number."). The command prints them unchanged.

## Architecture Investigation Findings (Round B, CR-006)

- **F-28 (Measured, API/E2E `evidence/B-11-config-under-write-load.log`).** Under a host whose agents write back to back, 8 of 146 config commands answered busy (5.5%), reads included. An idle host gave 0 of 17. Safety held: nothing changed on a refusal, and no secret appeared in any output.
- **F-29 (Measured, `evidence/SD-03-sqlite-busy-timeout-probe.log`, `probes/sd03/run.sh`).** Two processes on one per-call `node:sqlite` file, a host-like writer committing short `BEGIN IMMEDIATE` transactions back to back and a command alternating reads and writes:
  - With timeout 0 (today): the command got 92 of 200 busy, and the writer 105 of 1,057.
  - With `timeout: 5000` on both: 0 busy on either side, with the command's longest wait 141 ms (344 ms in an earlier run).
  - Node 22.23.5. The option exists from Node 22.16 / 23.10; earlier 22.x releases ignore it. The runtime that matters is the one that opens the database. After autobyteus-45 (F-33) that is the engine process: an installation's own runtime (Electron 42, Node 24), or the developer's Node only for a server-folder engine. So the devkit README states Node ≥ 22.16 for a server-folder engine (SR-008, ARCH-REV-005 residual note; an earlier text named the operator's Node running the devkit commands) (AR-B02, corrected in implementation IR-005; this line earlier named the `node:22-bookworm` builder image, which does not run a node). Electron 42 bundles Node 24, which supports it.
- **F-30 (Measured, `evidence/SD-04-prisma-busy-probe.log`).** Prisma 5.22 on SQLite already waits about 5 s on a locked file: a 2 s lock succeeded after about 2.1 s, and an 8 s lock failed at about 5.1 s with `database is locked`. So the vault and the operational database (`db/production.db`) already have a 5 s bound, and the busy answers come from the `node:sqlite` stores.
- **F-31 (Read).** Every `node:sqlite` open of an application's storage databases passes no timeout:
  - `application-storage/stores/application-platform-state-store.ts` l.37, l.150, l.168, l.196;
  - `application-storage/stores/application-global-platform-state-store.ts` l.16, l.40;
  - `application-storage/services/application-storage-lifecycle-service.ts` l.108, l.128, l.148, l.149;
  - `application-storage/services/application-migration-service.ts` l.73, l.74;
  - `application-orchestration/stores/application-execution-event-journal-store.ts` l.100;
  - `application-orchestration/stores/application-run-binding-store.ts` l.82;
  - `application-engine/services/application-engine-storage-health.ts` l.13.

  None sets WAL. Only `memory-search/store/memory-search-store.ts` and `embeddings/store/embedding-vector-store.ts` use WAL, and the command touches neither.
- **F-32 (Read).** The setup kind is decided once, by `buildApplicationSetupHeader` (`autobyteus-web/utils/application/applicationSetupHeader.ts` l.15-28). The page card pill (`ApplicationShell.vue` l.46) and the entry gate (l.101-104, l.233, l.345-348) use fixed keys.

## Architecture Investigation Findings (Round B, base integration, DR-002)

Read on `origin/personal` @ `76049d5fe1`, the base delivery tried to merge.

- **F-33.** autobyteus-45 (`70ff73b05e`) made the devkit stop importing `autobyteus-server-ts`. The devkit resolves an AutoByteus with `resolveAutoByteusInstallation` (`--autobyteus`, `AUTOBYTEUS_INSTALLATION`, the standard install location). It accepts an installation, or a built server folder (`kind: 'serverFolder'`, run on the developer's Node) (`autobyteus-application-devkit/src/engine/autobyteus-installation.ts` l.10-19, l.79-86, l.168-190). It then spawns `autobyteus-engine-runner.js` in that AutoByteus's executable (`ELECTRON_RUN_AS_NODE=1` for an installation) with an IPC channel.
  - The runner imports `<serverRoot>/dist/index.js` and calls one of two exports (`autobyteus-engine-runner.ts`; protocol in `engine-protocol.ts`: operations `validate` and `host`, events `engine`, `valid`, `ready`, `failed`, `closed`).
  - The controller owns one engine process per operation and the version check (`autobyteus-engine-controller.ts`; `MINIMUM_AUTOBYTEUS_VERSION` 1.5.15-beta.8).
- **F-34.** `DESIGN.md` rule 9, "the third exception: the devkit's engine entry" (Ryan's DEC-007, l.118-133), freezes what the runner relies on: `dist/index.js` exporting `validateStandaloneApplicationPackage` and `startStandaloneApplicationHost`, the server's place in an installation, Node mode and the version file. It "grows only by optional fields; nothing is renamed or removed", and a deliberate break needs a new devkit major version with a raised minimum.
- **F-35.** Round B's `config.ts` imports the server in the devkit's own process (l.3, l.128, l.176). On the merged tree the devkit build fails with TS2307 (delivery evidence `evidence/delivery/DR-002-devkit-build-after-merge.log`).
- **F-36.** On the base, the standalone host config materializer no longer sets `DATABASE_URL`: "the database is the data folder's own; AppConfig derives it (autobyteus-623)". It still sets `AUTOBYTEUS_SERVER_HOST`.
- **F-37.** The base's transition service has the mutation kinds `import | update | reload | remove` (`application-catalog-transition-service.ts` l.24). `update` (autobyteus-46, an application listing update) replaces a package's content like a reload, and goes through the same post-commit path.
- **F-38.** The devkit's tests reach the engine through real processes: `tests/helpers/fake-autobyteus.mjs` writes a fake `dist/index.js` that the real runner imports, and `--autobyteus <folder>` selects it (`tests/autobyteus-cli-engine.test.mjs`). A built `autobyteus-server-ts` folder is a valid `serverFolder` engine, so a test can run the real export.
- **F-39.** `docs/design-cases.md` on the base already has Case 37 (autobyteus-623) and Case 38 (autobyteus-721). Round B's case must become Case 39.

## Requirement Implications

- Item 1 cannot be a sandbox attribute alone (F-04). The node must admit the page's own endpoints from an opaque origin, and only for that page (F-07). This is why REQ-003 and REQ-004 exist.
- Already-built bundles keep working if the host keeps delivering the transport URLs through the bootstrap (F-03, F-05). REQ-005 asks for no rebuild.
- Browser storage becomes unavailable to app pages (F-04, F-08). This is accepted and documented (DEC-003).
- Item 3 needs the "really gone" versus "invalid" distinction (F-14), whichever option Ryan picks.

## Notes For Architecture Design

- Scenarios to realize first (Round A): SCN-001, SCN-002, SCN-003, SCN-004, SCN-005.
- Questions for design: how the page's endpoints are scoped to one launch (for example, an unguessable launch capability in the transport URLs the host already passes, which needs no SDK change); where the CSP for app assets is built; how the origin rule admits `Origin: null` only on that scope; WebSocket upgrades with `Origin: null`; preflight (OPTIONS is exempt from the gate but not from the origin rule); keeping `/rest/applications/<id>/backend/*` for programmatic owner callers (F-09) while refusing `Origin: null` there; and the lifetime and revocation of a launch scope (iframe reload, app removal, server restart).
