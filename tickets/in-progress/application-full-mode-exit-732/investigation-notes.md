# Investigation Notes

## Investigation Meta

- Package identifier: `application-full-mode-exit-732`
- Request / ticket: autobyteus-732 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`): "Application full mode: the user must be able to leave it to use AutoByteus, leave the application RUNNING, and come back to it"
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732`
- Repository mode: `Git`
- Task worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732`, `codex/autobyteus-732-application-full-mode-exit`
- Resolved base remote / branch / revision: `origin/personal` at `0ce9abfd1cc66d21e7a6daf675b8eed66a8f373a` (fetched 2026-12-04)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created from the fetched base; `pnpm install --frozen-lockfile --offline` passed; `pnpm -C autobyteus-server-ts build` and `pnpm -C autobyteus-application-frontend-sdk build` passed (Node v22.23.1).
- Bootstrap blocker: None
- Current solution revision ID: `SR-003`
- Authorities read (requirements reading gate; file and date): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md` (2026-12-04); `TESTING.md` (Test layers, Choosing the path, Environments, Machine load; 2026-12-04)
- Investigation status: Current behavior reproduced; requirements Ready for Approval (three decisions need the founder).

## Initial Request And Clarifications

- Original request (founder, 2026-12-04, with screenshot `13.png`): "when I enter the custom app … I cannot come back to use my AutoByteus itself. What I actually assume I want is that the user can enter full application mode, but can also EXIT, and the user can also LEAVE THE APPLICATION RUNNING and ENTER AGAIN." On the PM's reading that an Exit exists: "but it seems it's not like that".
- Clarifications received:
  - Applications PTM via PM (2026-12-04, from Lead Radar v1.0.0 source, not tested live): Lead Radar keeps searches, leads and drafts in its backend database and runs its agent on the backend; leaving the page does not stop a search; on re-entry the page reloads the search list, opens the latest search and refreshes live; the only page-only state lost on leave is an unsaved draft edit or typed target text. A running search is marked failed "interrupted" only when AutoByteus or the Lead Radar backend restarts. Requirement given: "exit" = leave, backend and jobs keep running; "stop application" is a separate explicit action.
  - Founder, directly in this conversation (2026-12-04): "when you launch one application … you can keep the application running, but only when you actually stop the application then … the application is not running. But then you can just enter the application again in general. … you get out of this application doesn't necessarily mean that the application is stopped completely."
- User-supplied facts and constraints: his two Lead Radar searches are running on his node now; never touch them. No release. No rule-file change without his yes. Do not edit the Applications project's applications (Lead Radar, Proofline).
- Initial ambiguity: whether Exit stops the backend (it does not; reproduced), and why the founder could not find a way back (the only control is an unlabeled icon; reproduced).

## Product And Domain Understanding

- Product area: Applications (apps built with the Application SDK) hosted inside AutoByteus: an Applications list, a per-application setup page, and the "immersive" full mode that shows the app's page in an iframe.
- Affected actors: the AutoByteus user (desktop app, also the same web shell in a desktop browser through remote access). Applications are not offered in the phone runtime.
- Relevant terminology: *application backend* (the app's worker process on the node, "engine"); *page* (the app's UI in a sandboxed iframe); *run binding* (an agent or team run the app started through `context.agentExecution`); *full mode* (the immersive phase of `ApplicationShell.vue`).

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-04 | User | Task autobyteus-732 + screenshot `ctx_02f1790786ed__13.png` | Request | Lead Radar fills a window titled "autobyteus"; the only host control is a 48 px round icon at top right, sitting on the app's own header row | Reproduce |
| 2026-12-04 | Code | `autobyteus-web/components/applications/ApplicationShell.vue` | Shell phases | `phase` `setup`/`immersive`; `exitApplication` = `cleanupRouteVisit` (clears launch state, resets host shell) + `navigateTo('/applications')`; `onBeforeUnmount` clears launch state; a route visit always starts in `setup` | Design |
| 2026-12-04 | Code | `autobyteus-web/components/applications/ApplicationImmersiveControlPanel.vue` | Host controls | Trigger is an icon-only button (`aria-label` "Open host controls"), absolutely positioned top-right over the app; panel holds Details, Configure, Reload application, Exit application | Design |
| 2026-12-04 | Code | `autobyteus-web/layouts/default.vue`, `stores/appLayoutStore.ts` | Host navigation | `hostShellPresentation === 'application_immersive'` hides left panel, drawer and strip | Design |
| 2026-12-04 | Code | `autobyteus-web/stores/applicationHostStore.ts` | Launch | `startLaunch` = `POST /rest/applications/:id/backend/ensure-ready` + a new iframe launch id (new page) | Design |
| 2026-12-04 | Code | `autobyteus-server-ts/src/api/rest/application-availability.ts` | Backend routes | `GET …/backend/status`, `POST …/backend/ensure-ready`, `POST …/backend/reload` (reload-and-reenter of the package). No stop route | Design |
| 2026-12-04 | Code | `autobyteus-server-ts/src/application-engine/services/application-engine-launcher.ts` | Backend lifecycle | `ensureReady` returns the attached ready worker unchanged; `stop` is called only by catalog re-entry (`application-reentry-service.ts`) and server shutdown (`stopAll`) | Design |
| 2026-12-04 | Code | `application-execution-event-dispatch-service.ts:166`, `application-agent-tool-worker-invoker.ts:37`, `application-published-artifact-delivery-service.ts:42` | On-demand starts | An app event, an app tool call or an artifact delivery calls `ensureReady`, i.e. starts a stopped worker by itself | Stop design |
| 2026-12-04 | Code | `application-orchestration-host-service.ts` `listRunBindings`, `terminateRunBinding` | App-started runs | Runs an app started are bindings; they run independently of the worker; `terminateRunBinding` ends one (agent or team run) | Stop design |
| 2026-12-04 | Code | `autobyteus-web/utils/mobileFeatureGates.ts` | Phone | `applicationIframe` is not a supported mobile feature: the phone runtime has no Applications nav and refuses `/applications` | Scope |
| 2026-12-04 | Code | `autobyteus-web/electron/application/electronApplication.ts` `openNodeWindow` | Windows | Each node gets its own window (same renderer app); the founder's Lead Radar window is most likely a node window on top of his main window (Read, not verified) | Scope |
| 2026-12-04 | User | Founder: "the applicaiton provided workspace path is too long ~/.autobyteus/server-data/applications/bundle-app__6170…__6c65…/runtime … makes LLM easy to make mistake … its just one application … more than 10 would be really really rare"; then "just i this ticket" | Folder names | In scope (REQ-012, REQ-013) | Design |
| 2026-12-04 | Code | `autobyteus-server-ts/src/application-storage/utils/application-storage-paths.ts` (`buildApplicationStorageKey`, `buildApplicationStorageLayout`); `application-bundles/utils/application-bundle-identity.ts` (`bundle-app__` + hex package id + `__` + hex local id); `application-platform/runtime/create-application-orchestration-services.ts:162` (`resolveWorkspaceRootPath` = `runtimeDir`); `application-storage/stores/application-platform-state-store.ts` (lists `applications/*/db/platform.sqlite`; reads the application ID from the app's own platform database, falls back to decoding the folder name) | Folder layout | The folder name is the URL-encoded application ID (hashed only above 200 chars); the agents' default workspace is `runtime`, which also holds `engine.lock` and `engine-status.json`; the ID is already stored inside each app's platform database | Migration design |
| 2026-12-04 | Doc | `autobyteus-web/docs/applications.md` "Immersive Control Panel" | Documented intent | Matches the code | Docs sync later |
| 2026-12-04 | Command | Reproduction probe (below) | Reproduce | See Runtime findings | — |
| 2026-12-04 | User | Founder, in this conversation, with a picture of the "Show technical details" box | Setup page | "the application configuration page should be simplified quite a lot … technical details … Do we really need that? … the UI should only contain the stuff … meaningful for the users" | REQ-009, REQ-010 |
| 2026-12-04 | Code | `ApplicationLaunchSetupPanel.vue`, `setup/ApplicationExecutionResourceSlotEditor.vue`, `setup/ApplicationTeamLaunchProfileEditor.vue`, `setup/ApplicationAgentLaunchProfileEditor.vue`, `localization/messages/en/applications.ts` | Setup page inventory | Visible today: "App setup" pills (2), developer notice ("The generic host now boots only the application backend and iframe…"), technical details (package id, local id, bundle resources with encoded ids, writable source, engine state), "Refresh setup", "Current selection" card, the authority grid (Package baseline / Selected resource baseline / Saved host override / Effective configuration with provenance codes such as `PACKAGE_TEAM_DEFAULT:<encoded id>`, `llmConfig`, `APPLICATION_RUNTIME`), "Execution resource" with "Use manifest default · …", Default runtime/model/workspace root with long help, Team member overrides, Save setup / Cancel draft changes / Reset to package defaults, Application settings with a long vault sentence, a separate entry box "Check the setup before opening the app … This gate never starts a run by itself." Many strings in the catalog are unused (e.g. `launchAgain`, `stopSession`, `boundSession`, `tabExecution`) | REQ-009, REQ-010 |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Applications → card "Open app →" → setup page → "Enter application" | The backend starts (if not running) and the page opens in full mode; AutoByteus navigation is hidden | Only host control: an unlabeled round icon (48×48) at the top right, over the app's own header | R1 steps `entered`, screenshot 03 | Reproduced |
| BEH-002 | User | Icon → panel → "Exit application" | Two clicks; label "Exit application" next to "Reload application" | Normal AutoByteus returns at once (left navigation visible, `/applications`); the iframe is removed | R1 `afterExit`, screenshots 04, 05 | Reproduced |
| BEH-003 | System | Leaving full mode (Exit, browser Back, any navigation) | Nothing is sent to the node | Backend stays `ready` with the same `startedAt`; the app's job keeps running (6 → 30 ticks, same worker pid) | R1 `afterExit`, `usingAutoByteus`, `reentered`, `browserBack` | Reproduced |
| BEH-004 | User | While away from the app | Applications card still reads "Open app →"; left navigation shows nothing | No sign anywhere that the app is running | R1 screenshot 05, 06 | Reproduced |
| BEH-005 | User | Enter again | Applications → card → the setup page again (long technical page) → "Enter application" again | Same backend and job (continued); a NEW page (new page id): unsaved typed text lost | R1 `reentrySetupPage`, `reentered` (`draft: ""`), screenshot 07, 08 | Reproduced |
| BEH-006 | User | Panel → "Reload application" | New page only | Same worker pid: the backend is not restarted | R1 `reload` | Reproduced |
| BEH-007 | User | Stop an application | No current supported behavior | No stop control exists in the web UI; a backend stops only on AutoByteus restart, package update/reload or crash | Code (launcher, reentry, availability routes) | Read |
| BEH-008 | System | App event / app tool call / artifact delivery for an app whose backend is stopped | The node starts the backend on demand | A "stopped" app restarts by itself | Code (`ensureReady` callers) | Read |
| BEH-009 | User | Applications → app (setup page); full mode → Configure | Setup page and the Configure panel show the inventory above | Users meet developer terms and technical data | R2 `evidence/repro/r2-setup/` (S1, S2, S3, `result.json` text) | Reproduced |
| BEH-010 | User | Phone runtime | Applications not offered | — | `mobileFeatureGates.ts` | Read |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question |
| --- | --- | --- | --- |
| `ApplicationShell.vue` | Route-local phase and launch state; cleared when the route is left | A page that should survive leaving cannot live in the route component | Where does a page live while the user is elsewhere (layout-level host)? |
| `ApplicationSurface.vue` / `ApplicationIframeHost.vue` | Iframe launch, ready/bootstrap handshake | Moving an iframe in the DOM reloads it; it must stay in the document and only be hidden | Keep the surface mounted outside the routed page |
| `applicationHostStore.ts` | Per-window launch states; reset on node rebinding | Can hold "open pages" per window | Ownership of open pages |
| `layouts/default.vue` + `appLayoutStore` | Hides host navigation in immersive mode | Full mode must keep a visible way back | Top bar in the shell vs left strip |
| `GET /rest/applications/:id/backend/status` | One app's engine status | Running indicator needs status of all apps, from the node | A list read (and refresh) for running apps |
| `ApplicationEngineLauncher.stop`, `terminateRunBinding`, `ensureReady` callers | Stop worker; end one binding; start on demand | Stop needs: end the app's active bindings, stop the worker, and hold it stopped against on-demand starts until the user enters | New explicit stop path on the node |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- No stored files or records change today; a Stop that must hold across an AutoByteus restart (REQ-007) needs a remembered "stopped by the user" mark per application (design decides where).
- Evidence paths: as Source Log.

### Structural Surfaces

- Web: `ApplicationShell.vue`, `ApplicationImmersiveControlPanel.vue`, `ApplicationSurface.vue`, `applicationHostStore.ts`, `layouts/default.vue`, `AppLeftPanel.vue`/`LeftSidebarStrip.vue` (navigation), `pages/applications/index.vue`, `ApplicationCard.vue`, localization `applications.ts` (en, zh).
- Server: `application-availability.ts` (REST), `ApplicationEngineLauncher`, orchestration host service, event dispatch, tool invoker.

### Potential Structural Impacts To Investigate

- API: a node route to stop an application and a read of running applications (new).
- Persistence: possibly a "stopped by the user" mark (Unknown until design).
- Concurrency/lifecycle: Stop racing on-demand starts (events, tool calls) and Enter.
- Confirmed absent: any stop route or running list today.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact |
| --- | --- | --- | --- | --- | --- |
| R1: `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" node tickets/in-progress/application-full-mode-exit-732/evidence/repro/application-full-mode-repro.mjs --output-dir=<dir>` (built node on its own temp data root and port, Nuxt dev server, headless Chrome 1440×900, test app "Job Probe" whose backend counts a job every 250 ms) | Enter → start job → icon → Exit → Agents page 3 s → Applications → card → Enter → Reload → browser Back | See BEH-001…006. Backend `startedAt` unchanged through every step; job 6 ticks at entry, 30 at re-entry, 38 after reload; same worker pid; page id changed on re-entry and on reload; typed text lost | Reproduced | REQ-001…006 | `evidence/repro/r1/result.json`, screenshots `01`–`08` |
| R2: same command with `--setup-only` | Setup page, technical details opened, Configure panel in full mode | Inventory of visible items (BEH-009) | Reproduced | REQ-009, REQ-010 | `evidence/repro/r2-setup/` |

- Temporary diagnostics: None (no product code changed).
- Reproduction for implementation to start from: `evidence/repro/application-full-mode-repro.mjs` (current behavior; the product probe asserting the new behavior is written red first in implementation).
- Not reproduced: the founder's Electron window itself (same renderer and routes; the Electron proof is part of validation, AC-012).

## Stakeholder And User Evidence

| Source / Actor | Need | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Founder | Enter, leave to use AutoByteus, app keeps running, only an explicit Stop stops it, enter again | Direct words, twice | REQ-001…007 | DEC-002…004 |
| Applications PTM (Lead Radar) | Backend must keep running; re-entry only re-opens the page; unsaved draft and typed target text are page-only | Read from source | REQ-002, REQ-004 | — |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Application SDK page handshake (frontend SDK contract v6) | `autobyteus-application-frontend-sdk` | A page bootstraps once per iframe; an iframe moved in the DOM reloads | Browser behavior; `ApplicationSurface.vue` | Hidden iframes keep running timers (wanted) |
| Lead Radar v1.0.0 | Applications project | Marks running searches "interrupted" on backend restart | PTM, Read | Stop's effect on its searches follows this |

## Persisted Data And State Facts

- Affected stored subject: none today; possibly a per-application "stopped by the user" mark (REQ-007).
- Must be preserved: the app's own data (its database, storage) through Enter, leave, Stop and Enter.
- Acceptable loss: page-only state when the page is closed (Stop, window reload, AutoByteus restart).

## Product Design Request Context

- Product Design request in the current input: `Not stated`.

## Product Design Findings

- N/A — no Product Design requested.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/repro/application-full-mode-repro.mjs` | Solution Designer | Reproduction of current behavior | BEH-001…006 | AC-002…006 | Done (R1) | Evidence only |
| `evidence/repro/r1/` | Solution Designer | R1 result and screenshots | same | same | Done | Evidence only |
| `evidence/mockup/` | Solution Designer | Picture of the recommended behavior for the founder | DEC-002…004 | REQ-001, REQ-003 | Shown for approval | Part of approval basis once approved |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| RSK-001 | Risk | Pages kept alive in the background use memory (one iframe per entered, running app per window) | Many apps open at once | Stop closes the page; design measures one hidden page | Open |
| UNK-001 | Unknown | Whether the founder's window is a node window | Explains the screenshot only | Not needed for the fix | Accepted |

## Architecture Investigation Findings

(Added after requirements approval.)

## Requirement Implications

- Exit already restores AutoByteus and keeps the backend and its job running; the founder could not find it (icon only, two clicks, ambiguous label). The fix is mostly the host shell: an obvious way back, a running indicator, direct re-entry, and keeping the page.
- A real Stop does not exist and must be built on the node, including ending the app's agent runs and holding the backend stopped against on-demand starts.

## Notes For Architecture Design

- Scenarios SCN-001…006 in the requirements doc.
- The page must stay in the document while hidden (moving an iframe reloads it).
- Running state must come from the node (backend status), not the window.

## Architecture investigation (SR-003, 2026-12-04 and 2026-12-05)

All reads are read-only; the founder's data was only read. Base drift checked 2026-12-05: `origin/personal` is 1 commit ahead of the base, touching none of the design's areas.

| ID | Source / Command | Observation |
| --- | --- | --- |
| A-01 | `node evidence/data-contract/app-folder-inventory.mjs --data-dir=$HOME/.autobyteus/server-data` (env -i), result `evidence/data-contract/inventory-founder-data.json` | 3 app folders: 2 named by the encoded application ID (116, 112 chars), 1 by the hashed long ID (90). Short names `lead-radar`, `proofline`, `brief-studio`, no clash. `runtime/` holds only `engine-status.json`. 599 agent run metadata files, 865 team trees and 24 Org trees scanned. 5 references to app folders: 2 `run_metadata.json` `workspaceRootPath`, 2 `run_history_index.json` rows, 1 `workspaces.json` entry. 0 absolute `file_changes.json` paths |
| A-02 | `grep -c "applications/bundle-app__"` on each app's `app.sqlite`/`platform.sqlite`, `db/production.db`, `memory-search.sqlite` | No database stores an app folder path, except the memory search index (`runs.record`, `files.card_text`: 2 each), which rebuilds from run metadata on each sync (`memory-index-pipeline.ts:270-272`) |
| A-03 | Code: `application-storage-paths.ts:33-44, 50-73`; `create-application-orchestration-services.ts:162-163`; `application-launch-override-overlay.ts:75, 147, 191` | Folder named after the application ID; the agents' default folder is `runtime/`, which also holds the engine files; teams and members use the same default |
| A-04 | Code: `application-engine-launcher.ts:48-80`; ensureReady callers (grep) | Enter `application-backend-api-gateway-service.ts:113`; page traffic `:123/:138/:152/:165`; page WebSocket `application-backend-websocket-session-service.ts:97`; events `application-execution-event-dispatch-service.ts:166` (failure → journaled, retried with backoff, 175-186); tools `application-agent-tool-worker-invoker.ts:37`; artifacts `application-published-artifact-delivery-service.ts:42` |
| A-05 | Code: `application-global-platform-state-store.ts:20-27`; `application-run-binding-store.ts:15-34`; `agent-run-history-index-types.ts:4` | Global run lookup run → application, binding; per-app bindings with status, `terminated_at`, `last_error_message`; live status ACTIVE/IDLE/ERROR/TERMINATED |
| A-06 | Code: `workspace-registry-store.ts:17`, `filesystem-workspace.ts:52-57` | Workspace ID derived from the root path (`buildFilesystemWorkspaceId`) |
| A-07 | `grep -rl workspaceRootPath src/app-data-migrations/migrations` | 11 earlier migrations write or read `workspaceRootPath` (listed in design-spec evidence) |
| A-08 | Code: `run-history/services/run-history-service-helpers.ts:28-40`, `api/graphql/types/run-history.ts:19-71` | Run history rows: runId, displayName, summary, createdAt, lastActivityAt, status, isActive…; no owner field today |
| A-09 | Code: `autobyteus-web/layouts/default.vue:1-70`, `stores/appLayoutStore.ts`, `stores/applicationHostStore.ts:1-120` | `<main>` holds the routed page; `hostShellPresentation 'application_immersive'` hides aside and strip; the host store keeps one launch state per app per window (`iframeLaunchId`) and calls `ensure-ready` (`:116`) |
| A-10 | Code: `api/rest/application-availability.ts`; `application-backend-api-gateway-service.ts:106-114` | Routes `status`, `ensure-ready`, `reload`; `ensure-ready` is called only by the web host store (grep over server, web, devkit) |
| A-11 | Code: `autobyteus-application-sdk-contracts/src/index.ts:90-97`; `application-engine-launcher.ts:170-177` | The SDK gives the app backend `storage.runtimePath` = `runtime/`: the folder also belongs to the app backend. Design correction: no files leave `runtime/` |
| A-12 | Code: `application-platform-state-store.ts:23-139`; callers: recovery service `:75, :127`, dispatch `:75`, binding store `:80`, journal store `:98`, platform lifecycle `:90`, catalog reconciliation `:16` | Known apps found by scanning `applications/*/db/platform.sqlite`, with a decode of the folder name when the database names no ID |
| A-13 | Code: `application-reentry-service.ts:44-74, 154-161` | Precedent order: suspend dispatch → quiesce/drain tools → stop worker; return: resume bindings, activate, resume events, open tools |
| A-14 | Code: `application-execution-event-dispatch-service.ts:85-95, 117-142, 160-186` | Drain runs only while the app is active; inactive means held without a counted attempt; a failed `ensureReady` inside a drain counts an attempt and backs off |
| A-15 | Code: `application-agent-tool-call-lifecycle.ts`; `application-agent-tool-worker-invoker.ts:21-37` | A closed lane refuses with a generic message; the invoker starts a stopped worker through `ensureReady` |
| A-16 | Code: `runtime-management/domain/observed-run-lifecycle-event.ts`; `agent-run-service.ts:209-260`; `team-run-service.ts:322-330`; `application-run-observer-service.ts:242-290`; `application-orchestration-host-service.ts:323-352` | Lifecycle phases ATTACHED/TERMINATED/FAILED only; both run services already subscribe to every event of their run; explicit terminate detaches the observer before terminating |
| A-17 | Code: `agent-run-status-projection-service.ts:1-80`; `team-run-live-projection-service.ts`; `agent-run-event.ts` (`AGENT_STATUS`); `agent-status-payload.ts` (`running`/`idle`/…) | Live status per agent run and per team leaf member; the agent run emits `AGENT_STATUS` events |
| A-18 | Code: `agent-run-history-service.ts:95-157, 250-255`; `workspace-manager.ts:186-197`; `internal-workspaces.ts`; `config/show-internal-agents-setting.ts`; `services/server-settings-service.ts:54, 261` | Internal-agents precedent: one folder owner, one setting read on each use, filtered in the history list and the Workspaces list |
| A-19 | Code: `application-run-ownership-service.ts`; `run-history/store/agent-run-metadata-types.ts:20` | The run lookup maps every app run (agent and team) to app and binding; agent metadata also carries `applicationExecutionContext` (used by the model-config payload) |
| A-20 | Code: `api/websocket/projects.ts`, `api/websocket/run-status.ts`; `node_access_model.md` NA-7 | `/ws/projects` is a server-to-client feed; `/ws/run-status` is a per-run subscription; a new owner WebSocket outside the phone list is refused to phones by NA-7 |
| A-21 | `grep` for `getApplicationStorageLifecycleService`, `getInstance`, `new ApplicationStorageLifecycleService`, `new ApplicationPlatformStateStore`, `new ApplicationGlobalPlatformStateStore` (2026-12-05, SR-004) | Real constructions: `build-application-platform-runtime.ts:100-110`, `standalone-application-configuration.ts:124-131`. Process defaults: binding `:77`, journal `:95`, launch override `:78`, run lookup `:12`, platform state store `:94` (→ `getApplicationStorageLifecycleService` → `getInstance`, no other caller) |
| A-22 | Code: `agent-run-manager.ts:287-296`; `agent-run-termination.ts` (`fenceForRootShutdown`) (SR-004) | Termination first interrupts the active turn, so idle is published before the run becomes inactive (the review's MP-001). The input-state event carries no shutdown marker, so `STOPPING` comes from the terminate entry of the run services |
| A-23 | Code: `server-runtime.ts:172-184`; `start-standalone-application-host.ts:139-148`; `startup/app-data-capability-readiness.ts`; `memory-sync/shared/memory-sync-capability.ts` (SR-004) | Both hosts run the migration runner and apply capability readiness. A FAILED migration does not stop startup. The capability-flag precedent holds the feature with a loud store error. The devkit `config` composition runs only the Prisma migration |
| A-24 | Implementation engineer, 2026-12-05 (SR-007): `application-platform/execution/application-execution-scope-kernel-builder.ts:154-167, 301-317`; `api/graphql/types/agent-run.ts:144-153` (`getStudioAgentRunService()`); `agent-team-run.ts:194`; `team-run-service.ts:302-310` (`peerRunOf` precedent) | App runs live in the application scope's own run services and managers. The GraphQL terminate mutations use the studio's services, which do not hold app runs: today a run-view stop of an app run answers "not found", or may restore a second copy |
| A-25 | Implementation engineer, 2026-12-05 (SR-008); checked: `application-run-binding-terminal-transition-service.ts:89` (`removeBindingLookups` on every end); `application-orchestration-recovery-service.ts:90-94` (`clearApplication`, rebuild from non-terminal bindings); readers of the lookup: `application-run-ownership-service.ts:85` (checks status), `application-owned-run-lookup.ts:17` (SR-007), `application-run-observer-service.ts:248` (writer) | The run lookup holds only open bindings' runs. App runs are stored in the server's memory dir (`build-application-platform-runtime.ts:136`), so they are in the studio's run history |
| A-26 | Code review CRR-003 (failure origin of API/E2E AF-001, 2026-12-06), checked: `application-execution-scope.ts:148-165`; `application-orchestration-host-service.ts:230-242` (`initialInput` → `postRunInputInternal`); `agent-run-service.ts:359-374` (`recordRunTitle` → `recordRunSummary`) | A run's history `summary` is written only by Studio input paths. App input (`postAgentInput`, `postTeamInput`, initial input) never writes it, so Agent activity's `request` was empty for every app run (also on base `b441ecbb5c`) |
| A-27 | Code review CRR-005 (failure origin of API/E2E AF-002, 2026-12-06), checked: `application-platform-state-store.ts:21-23` (every A row); `application-availability-service.ts:169` (`PERSISTED_ONLY` cannot produce `NO_PERSISTED_STATE`); the four consumers named `persistedKnownApplicationIds` | Install allocates A before any `platform.sqlite` exists and removal keeps A, so a never-opened, removed app was taken as persisted state and startup failed. On base `b441ecbb5c` the same steps start |
