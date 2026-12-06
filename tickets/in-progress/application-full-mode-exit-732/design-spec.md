# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-011` (SR-004/SR-005 answered architecture reviews; SR-006…SR-008 the implementation engineer's Design Impacts; SR-009 code review CRR-001; SR-010 and SR-011 the failure-origin reviews CRR-003 and CRR-005 of API/E2E AF-001 and AF-002; changes are marked **(SR-004)** to **(SR-011)**)
- Approved requirements baseline: `requirements-doc.md` at SR-002 (with the round-4 addendum). The founder settled his decisions by approving the Product Team's design (rounds 3 and 4). The Solution Designer approved the requirements within that direction on 2026-12-04 and told the founder.
- Behavior-defining supplements: the Product-owned UI/UX package, founder-approved (spec and VIS-001…VIS-025), design repository `personal` @ `b8408807`, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-full-mode-exit-732/ui-ux-spec.md`.
- User approval of the design:
  - **`Obtained` (delegated).**
    - The founder approved the visible behavior through the design rounds.
    - Asked to approve the stored-data plan and the one-time folder move, he answered on 2026-12-05: "you decide, i think you understand the projects very well, you i think you can reasonable about the reasonable solutions".
    - The Solution Designer decided as recommended, with the corrections from the later investigation (SR-003 below). The founder is told the corrections with this result.
  - The Task's "design approved by the founder" is met by his design approvals plus this delegation.
- Design status: `Ready` (revised; round 2 of architecture review next)
- Canonical investigation-notes path: `investigation-notes.md` (same folder), section "Architecture investigation (SR-003)", rows A-01…A-20.
- Authorities read (design reading gate, 2026-12-05, again after the context reset):
  - `references/architecture-design.md` and `references/design-principles.md`;
  - `DESIGN.md` (repository root);
  - `autobyteus-server-ts/docs/design/data_migration_guideline.md` (read 2026-12-04);
  - `autobyteus-server-ts/docs/design/node_access_model.md` (rules NA-7 and the application page rows);
  - `templates/design-spec-template.md`;
  - the approved `ui-ux-spec.md`.
- Project design-principle conflicts: none.
- Project rule files (`DESIGN.md`, `TESTING.md`, `RELEASE.md`): not changed (the Task: no rule-file change without the founder's yes).

## Current-State Read

- **Shell (web).**
  - `ApplicationShell.vue` holds a route-local phase, `setup` or `immersive`. Leaving the route clears its launch state, so the page is lost (BEH-005, R1).
  - Full mode hides the AutoByteus navigation through `appLayoutStore.hostShellPresentation = 'application_immersive'` (`layouts/default.vue:71`, `stores/appLayoutStore.ts`).
  - The only way out is `ApplicationImmersiveControlPanel.vue` (BEH-001, BEH-002).
  - `applicationHostStore.ts` already keeps, per window, one launch state per application (`iframeLaunchId`, engine state). It calls `POST …/backend/ensure-ready` (`applicationHostStore.ts:116`).
- **Engine (server).**
  - `ApplicationEngineLauncher.ensureReady` (`application-engine-launcher.ts:48-69`) is the one place that starts an app's backend (worker).
  - Its callers (A-04): the Enter route; page traffic and the page WebSocket; event dispatch; agent tools; artifact delivery.
  - `stop` (`:71-75`) is used only by reentry and shutdown. There is no stop route (`api/rest/application-availability.ts`).
- **Holding an app out of service.** `ApplicationReentryService.prepareParticipants` (`application-reentry-service.ts:44-74`) already does this in order:
  1. suspend event dispatch;
  2. quiesce and drain the app's tool lane;
  3. stop the worker.

  Event dispatch already holds an app's events without counting failures while its availability is not `ACTIVE` (`application-execution-event-dispatch-service.ts:85-95, 117-119, 139-142`).
- **App runs.**
  - An app's runs are bindings (`__autobyteus_run_bindings`). Ending one is `ApplicationOrchestrationHostService.terminateRunBinding` (`application-orchestration-host-service.ts:323-352`).
  - The run observer receives `ObservedRunLifecycleEvent` (`ATTACHED`, `TERMINATED`, `FAILED`; `runtime-management/domain/observed-run-lifecycle-event.ts`). The run services produce it from their own run's events (`agent-run-service.ts:209-260`, `team-run-service.ts:322-330`).
  - The global run lookup maps run → application and binding (A-05).
- **Storage.** The app folder name is computed from the application ID by `buildApplicationStorageKey` (`application-storage-paths.ts:33-44`). It is read in two places:
  - `ApplicationStorageLifecycleService.getStorageLayout` (`application-storage-lifecycle-service.ts:58`);
  - the default agent folder `runtimeDir` (`create-application-orchestration-services.ts:162-163`).

  The set of known apps is found by scanning `applications/*/db/platform.sqlite` and, when that fails, by decoding the folder name (`application-platform-state-store.ts:23-33, 97-139`). Its readers are listed in A-12.
- **SDK.** The app backend receives `storage.runtimePath = runtime/` (`application-sdk-contracts/src/index.ts:90-97`, `application-engine-launcher.ts:170-177`). So `runtime/` is also the app backend's own folder, not only the engine's (A-11).
- **Run history.**
  - `AgentRunHistoryService.listRunHistory` filters rows by the internal-agents rule and groups them by folder (`agent-run-history-service.ts:101-157`).
  - `WorkspaceManager.listVisibleWorkspaces` hides internal folders (`workspace-manager.ts:186-197`) with the `InternalWorkspaces` owner (`internal-workspaces.ts`) and the setting `AUTOBYTEUS_SHOW_INTERNAL_AGENTS` (`config/show-internal-agents-setting.ts`).
  - Deletion is `deleteStoredRun` (`agent-run-history-service.ts:250-255`).
- **Live channels.** `/ws/projects` is a server-to-client change feed (`api/websocket/projects.ts`). `/ws/run-status` is a per-run subscription (`api/websocket/run-status.ts`), not an app feed.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale and evidence:
  - Server:
    - a new run-control owner (Enter and Stop), with a stop mark;
    - the running-applications feed (a new WebSocket) and an Agent activity query;
    - the run-owner and app-folder visibility rule in run history and Workspaces, with a delete refusal;
    - storage resolution through a new folder table;
    - one app-data migration with follow-up definitions;
    - one binding column and one setting.
  - Web:
    - a layout-level host that keeps app pages alive, with the bar and the Full screen control;
    - running marks in navigation, strip, card and page;
    - the simplified application page and Configure (REQ-009);
    - the read-only run view, the run-history changes, the settings switch;
    - en and zh-CN texts.
  - About 60 files across `autobyteus-server-ts` and `autobyteus-web`.
- Architectural risk: `High`
- Risk rationale and evidence:
  - New and changed contracts: a REST route, a WebSocket feed, a GraphQL query, new GraphQL fields, a setting.
  - Persistence: a migration that renames user data folders and rewrites run references; two new tables; one new column.
  - Concurrency: Stop against on-demand starts (events, tools, page traffic) and Enter.
  - Ownership: storage resolution moves from a computed name to a stored record.
  - An unproven runtime premise: a hidden iframe keeps its state in Electron (ASM-001).
- Escalation trigger:
  - the hidden-iframe premise fails in Electron;
  - a released migration writes `workspaceRootPath` in a way the follow-up definition cannot re-run;
  - a run-history or Workspaces path lists runs without going through the visibility owner.

  Any of these returns as Design Impact.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Read-only inventory of the founder's data | `evidence/data-contract/app-folder-inventory.mjs`, result `inventory-founder-data.json` (A-01) | 3 app folders in 2 name shapes; short names `lead-radar`, `proofline`, `brief-studio` with no clash; `runtime/` holds only `engine-status.json`; 5 references: 2 run metadata, 2 index rows, 1 `workspaces.json` | Record A; migration scope | Team references and files in `runtime/` exist only in released shapes: synthesized fixtures |
| Search for app paths in databases | A-02 | No app or platform database stores a folder path. The memory search index rebuilds from run metadata | Databases are not rewritten | — |
| SDK storage contract | `application-sdk-contracts/src/index.ts:90-97`; `application-engine-launcher.ts:170-177` (A-11) | An app backend gets `runtimePath` = `runtime/` and may keep its own files there | **Contract change:** `runtime/` keeps everything. The migration moves no files. Past runs keep their files in `runtime/`. Only new runs use `workspace/` | — |
| Known-app scan | `application-platform-state-store.ts:23-139`; callers A-12 | The app set is found by scanning folders, decoding a folder name as the application ID when the database has none | Record A becomes the one list of an app's storage. The decode rule moves into the migration's frozen copy | — |
| Engine start and stop | `application-engine-launcher.ts:48-75` (A-04) | One start gate (`ensureReady`); `stop` waits for a running startup | The stop mark is enforced in `ensureReady` | — |
| Reentry precedent | `application-reentry-service.ts:44-74, 154-161` (A-13) | Suspend dispatch → drain tools → stop worker; return: resume events, open tools | Stop and Enter follow the same order | — |
| Event dispatch gate | `application-execution-event-dispatch-service.ts:85-95, 117-142` (A-14) | Events wait without counting failures while the app is not active | The stop mark joins the same gate | — |
| Tool lane | `application-agent-tool-call-lifecycle.ts`; `application-agent-tool-worker-invoker.ts:21-37` (A-15) | A closed lane refuses with "Application tool execution is unavailable." The invoker starts a stopped worker | A stopped app refuses with its own message, through the launcher's refusal | — |
| Run lifecycle observation | `observed-run-lifecycle-event.ts`; `agent-run-service.ts:209-260`; `team-run-service.ts:322-330`; `application-run-observer-service.ts:242-290` (A-16) | The observer sees only ATTACHED, TERMINATED and FAILED; the run services already subscribe to every event of their run | The working state comes from the same observation (phases `WORKING` and `WAITING`) | Team "working": any leaf member running, from member status events (A-17) |
| Live status projections | `agent-run-status-projection-service.ts`; `team-run-live-projection-service.ts` (A-17) | Run status `running` / `idle`; team leaf member statuses | Initial working state when an observation starts | — |
| Run history and Workspaces | `agent-run-history-service.ts:101-157, 250-255`; `workspace-manager.ts:186-197`; `internal-workspaces.ts`; `show-internal-agents-setting.ts` (A-18) | The internal-agents precedent: one owner of "internal folder", one setting read on each use | The same shape for app runs and app folders | — |
| Run ownership | `application-run-ownership-service.ts`; `application-run-lookup-store.ts` (A-05, A-19) | The lookup maps every app-started run (agent, team) to its app | Record G reads the lookup (one source for agents and teams) | — |
| Live channels | `api/websocket/projects.ts`, `run-status.ts` (A-20) | `/ws/projects` is the feed precedent; `/ws/run-status` is per run | **Contract change:** F is a new feed `/ws/applications/running`, not the run-status stream | — |
| Earlier migrations | `app-data-migrations/` (A-07) | 11 earlier migrations read or write `workspaceRootPath`. The last released one is `20261201_peers_to_node_keys` | Classification and follow-ups (Migration Plan) | Each classification is checked against code in implementation |
| Reproduction | `evidence/repro/` R1, R2 | BEH-001…BEH-009 | Shell design | — |

## Intended Change

Leave an application without stopping it, see that it runs, enter it again as it was left, and stop it on purpose. App runs leave the user's run list and show under the app. The application page shows only what users need. An application's folder is short, and its new agent runs work in their own `workspace` subfolder. Existing folders are renamed once, at startup.

## Change Scope (Mandatory)

- In scope: UC-001…UC-008. Areas:
  - Server:
    - `application-storage` (folder record, layout);
    - `application-engine` (the stop gate in the launcher);
    - `application-orchestration` (run control, stop mark, Agent activity, running feed, observer working state, binding column);
    - `application-agent-tools` (stopped refusal);
    - `runtime-management`, `agent-execution` and `agent-team-execution` (working phases on the run lifecycle observation);
    - `run-history` and `workspaces` (application run visibility, owner fields, delete refusal);
    - `config` and the server settings service (one setting);
    - `api/rest`, `api/websocket` and `api/graphql`;
    - `app-data-migrations` (one migration and follow-ups).
  - Web:
    - `layouts/default.vue`;
    - `stores` (application host, running applications, layout);
    - `components/applications` (host, bar, Full screen control, rows, chip, activity, notice, stop dialog, card, page, setup editors);
    - `components/layout/LeftSidebarStrip.vue` and `AppLeftPanel`;
    - run view and run history components;
    - the settings card;
    - localization en/zh.
  - Docs: `autobyteus-server-ts/docs/modules/applications.md`, `autobyteus-web/docs/applications.md`.
  - **(SR-007)** `docs/design-cases.md`: Case 2 gains the autobyteus-732 entry (one service name standing for two instances). The Solution Designer has already written it in the worktree.
- Derived consumers of changed structures (Principle 11):
  - Record A: storage layout (every app path), app-folder rule (H), and the list of apps with platform state (below). All read A through `ApplicationFolderStore`; none recompute a folder name.
  - **Two lists, two meanings (SR-011, API/E2E AF-002).**
    - "An app has a folder" = an A row. Install allocates it before the app has any `db/platform.sqlite`, and package removal keeps it.
    - "An app has persisted platform state" = an A row whose `db/platform.sqlite` exists. This is the released meaning of the folder scan, carried over to record A.
    - The consumers that recover or reconcile persisted state read only the second list, named for what it is: `ApplicationPlatformStateStore.listApplicationIdsWithPlatformState()`. They are lifecycle recovery (`application-platform-lifecycle.ts:104`), orchestration recovery (`application-orchestration-recovery-service.ts:74-81`), catalog reconciliation (`application-catalog-reconciliation-service.ts:15-18`), and event dispatch resume (`application-execution-event-dispatch-service.ts:79`). The binding and journal stores' own cross-app scans are removed: nothing calls them (ARCH-REV-009).
    - The name `listKnownApplicationIds` is removed, because "known" had two meanings (Principle 15).
    - So a never-opened app whose package was removed is in neither recovery nor reconciliation: the node starts, and no quarantined "persisted only" app appears. Today's behavior is kept.
  - Binding column D: Agent activity projection only. The SDK binding contract (`toPublicApplicationAgentBinding`) does not expose it (no SDK change).
  - Run history rows and workspace groups gain G/H: the web run list, the workspace section, run header actions, the run view. Project run lists (`project-run-history-service.ts`) and Org lists: app runs are not in Projects or Orgs (an app's runs are bound runs in the app's own folder), so no change. Implementation confirms the absence with a search and records it.
  - Memory search index: rebuilds from run metadata (A-02); no change.
  - Work journal and episodic catalog: they key on run IDs, not folder paths; no change.
- Deliberately left alone:
  - the Application SDK contracts (`storage.runtimePath` keeps its meaning) and the apps;
  - the page sandbox and handshake;
  - per-window node binding;
  - the internal-agents rule;
  - availability, quarantine and reentry (autobyteus-296);
  - the phone runtime (no Applications);
  - Electron main-process code (same renderer; ASM-001 is proven by a probe, not by code);
  - auto-start after restart (FU-732-01);
  - project rule files.
- Follow-ups: FU-732-01 (unchanged). No new one found in design.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Requirement / AC | Trigger | Existing Behavior (evidence) | Approved Change / Preserved | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-001, AC-001 | Enter | Full mode hides AutoByteus (R1) | Beside the navigation under the bar; Full screen per visit with one floating control | DS-001, DS-002 |
| BEH-002 | User | REQ-002, REQ-003, AC-002 | Navigation, Back, "Back to AutoByteus" | Exit behind an icon (R1) | Ordinary navigation leaves; Back to AutoByteus returns to the earlier screen | DS-002 |
| BEH-003 | System | REQ-002 | Leave | Backend keeps running (R1) | Preserved, with tests | DS-002 (nothing sent to the node) |
| BEH-004 | User | REQ-005, AC-003 | Any screen | No running sign (R1) | Running rows, strip dot, chips from the node | DS-005 |
| BEH-005 | User | REQ-004, REQ-006, AC-004 | Running row / Enter | New page, setup again (R1) | Same page, at once | DS-001, DS-002 |
| BEH-006 | User | REQ-008, AC-006 | Reload page | Reloads only the page (R1) | Label "Reload page" | DS-002 (new page launch ID) |
| BEH-007 | User | REQ-007, AC-005 | Stop | None | Stop ends runs and backend, held stopped | DS-003 |
| BEH-008 | System | REQ-007, AC-005 | App event / tool call / page traffic after Stop | Starts the worker (A-04) | Refused until Enter | DS-004 |
| BEH-009 | User | REQ-009, REQ-010, AC-007 | Application page, Configure | Developer page (R2) | Simplified page; live reads unchanged (DEC-015) | DS-008 |
| BEH-011 | User | REQ-011, AC-011 | Run list, Agent activity, run view | App runs mixed in | Hidden by default; Agent activity; read-only; no delete | DS-006, DS-007 |
| BEH-012 | System | REQ-012, REQ-013, AC-009, AC-010 | App storage; first start | Long folder; runs work in `runtime/` (A-03) | Short folder (record A); new runs in `workspace/`; one-time rename | DS-009, DS-010 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `…/autobyteus-web-design/tickets/done/application-full-mode-exit-732/ui-ux-spec.md`, `visual-references/` | Approved UI/UX | REQ-001…REQ-011 | Normative for every screen; its component table names the web files this design maps | Approved (founder) |
| `evidence/data-contract/` | Inventory of the founder's data (read-only) | REQ-012, REQ-013 | Migration scope and fixtures list | Evidence |
| `evidence/repro/` | Reproduction R1, R2 | BEH-001…BEH-009 | Starting point; the new probe is written red first | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement` (behavior change plus feature plus a storage change).
- Current design issue found: `Yes`.
- Structural triggers that fire, with evidence and response:
  - **Data contract and Persisted-data transition** (records A–I, K): see Data Contract and Migration Plan.
  - **Boundary or ownership: the page lives in a route.** `ApplicationShell.vue` owns the page in the route and clears it on leave. Response: the per-window page owner is `applicationHostStore`; the layout-level host renders the pages; the route only chooses which page is shown.
  - **Several kinds or forms: on-demand starts.** Five callers start the worker (A-04).
    - Response: one gate, in `ApplicationEngineLauncher.ensureReady`.
    - Dispatch gets its own check, so that waiting is not a failure; that check reads the same stop mark.
  - **Several kinds or forms: run kinds and list paths.**
    - Agent and team runs are traced separately: rows G, the working state for teams, and team history delete.
    - Every list path (agent list, team list, Workspaces) uses one visibility owner.
  - **Derived data.**
    - "Working now" has one owner: the run observer, fed by the run's own lifecycle observation. Agent activity, the count and D read it.
    - The folder name has one owner: record A. Current code no longer computes it.
  - **Behavior by absence:**
    - A stopped app is an explicit record (C), not "no running worker".
    - A new app's folder is an explicit A row, not "no folder found, so compute one".
    - STOPPED versus DONE is an explicit D, not "missing error means done".
  - **Capability-area reuse:**
    - the stop sequence reuses the reentry order;
    - the feed reuses the `/ws/projects` shape;
    - the visibility rule reuses the internal-agents shape;
    - the setting reuses the server settings service.
  - **Vocabulary drift:** "immersive" becomes "full screen" (the product word now) in code: `HostShellPresentation 'application_full_screen'`. "Exit application" is removed. "Runtime folder" means the engine and app backend folder only; agents' folder is "workspace".
  - **Hidden dependency:** `ApplicationStorageLifecycleService` and `ApplicationPlatformStateStore` reach collaborators through process getters (`appConfigProvider`, `getGeneralProcessApplicationBundleService`). The change adds `ApplicationFolderStore` as a constructor argument from the composition root, `create-application-orchestration-services.ts`. The existing getters it only uses stay (Principle 16: older lookups the change only uses stay).
- Deliberate deviations: none.
- Root cause classification: `Boundary Or Ownership Issue` (page state owned by a route; on-demand starts without an owner of "stopped") plus `Missing Invariant` (no stop holding) plus `Shared Structure Looseness` (folder name computed in two places and decoded back into an ID).
- Refactor needed now: `Yes`.
  - Page ownership moves to the layout host.
  - Folder resolution moves to record A.
  - The immersive panel and phase are removed.
  - The known-app scan is replaced.
- Intentional deferrals: auto-start after restart (FU-732-01).

## Terminology

No project glossary entry exists for these words; `GLOSSARY.md` gains them in this change: entered application, Full screen, running application, stopped by the user, Agent activity, application folder, application workspace folder.
- **Entered application:** an app whose page this window shows, or keeps alive while the user is elsewhere (per window).
- **Running application:** an app whose backend is starting, ready or stopping on the node (node-wide).
- **Stopped by the user:** record C; until Enter, nothing starts the app.
- **Application folder:** `applications/<folder name>/` (record A).
- **Application workspace folder:** its `workspace/` subfolder, the default folder of the app's new runs.
- **Runtime folder:** `runtime/`, the engine's files and the app backend's own files (SDK `storage.runtimePath`).
- **Working:** a bound run doing work now. A team is working when any of its members is.

## Legacy Removal Policy (Mandatory)

- Obsolete paths: the immersive phase and the control panel; the route-local launch cleanup; the computed folder name in current code; the folder decode rule; the "loaded workspaces" folder mode; developer sections of the setup page.
- Compatibility wrappers, dual paths or fallbacks kept: `None`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. `autobyteus-server-ts/docs/modules/applications.md` is updated with records A–F, K when built.
- Shown to the user:
  - The contract and the folder move were shown in the Solution Designer's message to the founder (2026-12-05: "The stored-data plan now has 5 items…"). His answer: "you decide…" (delegated).
  - Changes made after that message, from the later investigation (A-11, A-20), are marked **(SR-003)** and are reported to the founder with this result:
    - B: `runtime/` keeps everything; no files move.
    - F: a feed of its own.
    - D: written from the observer's working state.

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| **A. Application folder** | table `__autobyteus_application_folders` in `applications/_global/db/orchestration.sqlite` | `application_id` (PK) | The application this folder belongs to | `ApplicationFolderStore.allocate` (storage preparation of an installed app: install, catalog transitions, startup preparation); the migration. **(SR-004)** Every read and write of A first calls `requireApplicationStorageReady()`: nothing reads or allocates a folder before the folder migration is terminal | `ApplicationFolderStore.find` → storage layout (`null` when there is no row); the list of apps with platform state (A rows whose `platform.sqlite` exists, SR-011); app-folder rule (H) |
| | | `folder_name` (NOT NULL, UNIQUE) | The folder's name under `applications/`: the app's local ID (`lead-radar`); `-2`, `-3` on a clash; `app` when the local ID is not a safe folder name; the old long name for an app whose move failed | Same | Same |
| **B. Folder layout** | filesystem `applications/<folder_name>/` | `db/app.sqlite`, `db/platform.sqlite`, `logs/` | Unchanged | Unchanged | Unchanged |
| | | `runtime/` | Unchanged in meaning: the engine's `engine.lock` and `engine-status.json`, the app backend's own files (SDK `storage.runtimePath`), and files that past agent runs wrote there **(SR-003)** | Engine; app backend; past runs | Same |
| | | `workspace/` (new) | The default folder of every agent and team run the app starts from now on | Storage preparation creates it | Launch configuration (default `workspaceRootPath` for agents, teams, members) |
| **C. Stopped by the user** | table `__autobyteus_user_stopped_applications(application_id TEXT PRIMARY KEY)` in the global database | `application_id` | The user stopped this app; only Enter starts it | `ApplicationRunControlService.stop` inserts; `.enter` deletes | `ApplicationStopMarks.isStopped`: launcher `ensureReady` (refuses); event dispatch (holds); startup and reentry return-to-service (keep the tool lane closed as stopped and events held); **(SR-004)** the running feed (`stoppedApplicationIds`) |
| **D. How the binding ended (SR-009, replaces `ended_while_working`)** | column `ended_as TEXT NOT NULL DEFAULT 'DONE' CHECK (ended_as IN ('DONE','STOPPED','FAILED'))` on each app's `__autobyteus_run_bindings`; read only for terminal bindings | `ended_as` | What Agent activity says about an ended binding: `FAILED` when the binding was `FAILED` when it ended (an error, then any end: Stop, the run's own stop, or the run ending by itself); else `STOPPED` when its run was working when a stop ended it; else `DONE` | `ApplicationRunBindingTerminalTransitionService.transition`, from the binding's status at the end and the working state the caller read. Every stop of an app run goes through the host's `terminateRunBinding`, which reads the observer's working state before it detaches and terminates, so before any interrupt (SR-007). A run that ends without a stop gets its working state at TERMINATED | Agent activity projection (E) |
| **E. Agent activity row** | GraphQL `applicationAgentActivity(applicationId: String!): [ApplicationAgentActivityRow!]!` | `runId`, `runKind` (`AGENT` \| `AGENT_TEAM`) | Which run, to open it | Binding (`agentRunId` / `teamRunId`) | Activity list (opens the run view) |
| | | `name` | Agent or team name | Run history row (agent name / team name) | Row |
| | | `request` | What it was asked | Run history row `summary`. **(SR-010, AF-001)** For an app run it is written by the application execution scope: its `postAgentInput` / `postTeamInput` (`application-execution-scope.ts:148-165`), the one path of all app input including a launch's `initialInput`, call their own run service's `recordRunTitle` with the message text after the input is accepted. The catalog keeps the first non-empty value, as for Studio runs | Row; the app run's history row when "Show application runs" is on |
| | | `status` (`WORKING` \| `DONE` \| `STOPPED` \| `FAILED`) | One rule: an open binding: `FAILED` → FAILED; `ATTACHED`/`TERMINATING` → WORKING when the observer says working, else DONE. An ended binding (`TERMINATED`/`ORPHANED`): its `ended_as` (SR-009) | `ApplicationAgentActivityService` | Row; count; Stop dialog |
| | | `lastActivityAt` | Newest first; time shown | Run history row `lastActivityAt` | Row |
| **F. Running applications feed (SR-003)** | WebSocket `/ws/applications/running`, server → client: `{"type":"RUNNING_APPLICATIONS","payload":{"applications":[…]}}`, sent on connect and on every change | `applicationId` | Which app | Engine status | Running rows, strip dot, card and page chip, bar (name and icon from the catalog the web already holds) |
| | | `state` (`STARTING` \| `RUNNING` \| `STOPPING`) | `preparing_storage`/`starting_worker` → STARTING; `ready` → RUNNING; `stopping` → STOPPING; `stopped`/`failed` → not listed | `RunningApplicationsFeed` from the engine controller | Starting screen, "Stopping…", running marks |
| | | `workingAgentCount` | Number of the app's bindings that are working | `RunningApplicationsFeed` from the observer (the same fact as E's WORKING) | Chip, bar count, Full screen dot, Stop dialog |
| | (message level) | `stoppedApplicationIds` **(SR-004)** | The apps the user stopped (record C) | `RunningApplicationsFeed` from `ApplicationStopMarks` | Web: close a kept page only for an app in this list (AR-002); the route rule (AR-003) |
| **G. Run owner** | field `application: RunOwnerApplication` (`{ applicationId, name }`, null when no installed app owns the run) on agent and team run history items and on the run view payload | `applicationId`, `name` | The installed app that started the run | `ApplicationRunOwners` from the run lookup and the installed catalog | Run view (notice, no composer, no "+", read-only ⚙); run row (no delete) |
| **H. Workspace owner** | field `application: RunOwnerApplication` on run-history workspace groups (agent and team) | `applicationId`, `name` | This folder is inside an installed app's folder | `ApplicationRunOwners.folderOwner(rootPath)` from record A and the catalog | Workspace section (tile and name; no ×, no "+") |
| **L. Default folder path (SR-009, CR-003)** | field `defaultWorkspaceRootPath: String!` on the application's launch configuration view (server → web) | `defaultWorkspaceRootPath` | The app's `workspace/` folder, the default folder of its agents and teams | Launch configuration view, from `requireStorageLayout(applicationId).workspaceDir` (record A) | The "Default folder" row of the agent and team editors, whether or not a custom folder is saved |
| **I. Show application runs** | server setting `AUTOBYTEUS_SHOW_APPLICATION_RUNS` (`true` \| `false`; absent = `false`) | value | Lists app runs and app folders | Settings → Applications card | `ApplicationRunVisibility`; the card |
| **K. Stop** | `POST /rest/applications/:applicationId/backend/stop` → the app's `ApplicationEngineStatus` | — | REQ-007 | Web Stop confirm | `ApplicationRunControlService.stop` |
| **K'. Enter** | existing `POST …/backend/ensure-ready` (shape unchanged) | — | Enter: clears C, opens tools, starts, resumes events | Web Enter | `ApplicationRunControlService.enter` |

- Identities and relationships:
  - A has one row per app with storage, keyed by application ID; `folder_name` is unique.
  - C refers to an application ID (0 or 1 row). D belongs to one binding.
  - E has one row per binding; a team binding is one row.
  - G refers to an installed app through the run lookup (agent and team runs alike). H refers to it through the folder prefix `<appData>/applications/<folder_name>/`.
  - Runs refer to their folder only through their stored `workspaceRootPath` value, which is why the migration rewrites it.
- Invariants and lifecycle:
  - A row is created once. Current code never renames it; only the migration sets the short name. Uninstalling keeps it (storage is kept today), so a reinstall finds its data.
  - C exists from Stop to Enter and survives a restart.
  - D is set once, at the binding's terminal transition.
  - E, F, G and H are projections without storage.
  - An ORPHANED binding (its run could not be restored after a restart) shows by the same rule: Done, unless it was FAILED. A restart is not a user's stop, so it is not Stopped (DEC-011; Solution Designer, SR-009 note from ARCH-REV-007).
  - **The run lookup's lifetime (SR-008).** `__autobyteus_application_run_lookup` (global database, existing) is G's source. It now keeps an app's run IDs for as long as the binding record exists, not only while the binding is open:
    - The terminal transition no longer calls `removeBindingLookups` (`application-run-binding-terminal-transition-service.ts:89`).
    - `ApplicationOrchestrationRecoveryService.resumeApplication` rebuilds the app's lookups from all of its bindings (`listBindings`), not only the open ones (`:90-94`). The observer still attaches only to open bindings.
    - Readers that mean "a live binding" check the binding's status themselves: `ApplicationRunOwnershipService` already does (`application-run-ownership-service.ts:59-63`). `applicationRunOf` (SR-007, `application-owned-run-lookup.ts`) gets the same check: an ended binding answers `null`, and the studio stop answers "not found" as today.
    - `ownerOfRun` reads the lookup plus the installed catalog, so a removed app's entries answer no owner and its runs are ordinary history.
  - Why (evidence A-25): with lookups only for open bindings, an app run would be hidden while it works and come back into the user's run list, deletable and writable, once it ended. Most app runs are ended runs.
- Examples:
  - A: `('bundle-app__6170…__6c6561642d7261646172', 'lead-radar')`. On a clash: `('bundle-app__7a7a…__6c65…', 'lead-radar-2')`. A failed move: `('bundle-app__…', 'bundle-app__6170…__6c65…')`.
  - B:
    - new runs: `~/.autobyteus/server-data/applications/lead-radar/workspace`;
    - a past run after the move: `~/.autobyteus/server-data/applications/lead-radar/runtime`.
  - C: `('bundle-app__6170…__6c6561642d7261646172')`.
  - D: binding `b1` `TERMINATED`, `ended_as='STOPPED'` → E `STOPPED`; `b2` `TERMINATED`, `ended_as='DONE'` → E `DONE`; `b3` `FAILED`, then ended by Stop → `TERMINATED`, `ended_as='FAILED'` → E `FAILED` (SR-009).
  - E: `{"runId":"lead_radar_d82b…","runKind":"AGENT","name":"Lead Radar","request":"Find leads for this target: autobyteus…","status":"WORKING","lastActivityAt":"2026-12-04T11:40:02Z"}`.
  - F: `{"type":"RUNNING_APPLICATIONS","payload":{"applications":[{"applicationId":"bundle-app__…","state":"RUNNING","workingAgentCount":2}],"stoppedApplicationIds":[]}}`; after Stop: `{"applications":[],"stoppedApplicationIds":["bundle-app__…"]}`; after a failed start: `{"applications":[],"stoppedApplicationIds":[]}` (the page stays and shows "couldn't start").
  - G: `{"application":{"applicationId":"bundle-app__…","name":"Lead Radar"}}`, or `{"application":null}`.
  - H: the same on the `…/applications/lead-radar/workspace` group, and on `…/applications/lead-radar/runtime` (a past run's group).
  - I: `AUTOBYTEUS_SHOW_APPLICATION_RUNS=true`.

### Data Contract Validation

| Use Case / Scenario ID | Flow Step (Refusals Included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-008 new install | First storage of an app with local ID `notes` | A | A `(id,'notes')`; B incl. `workspace/` | Yes |
| SCN-008 clash | Second package, same local ID | A | A `(id2,'notes-2')` (UNIQUE makes it atomic) | Yes |
| SCN-008 agent run | App starts an agent or team | A → `workspace/` | run metadata `…/notes/workspace` | Yes |
| SCN-008 app backend files | App backend writes in `storage.runtimePath` | A → `runtime/` | app's own files | Yes (unchanged SDK meaning) |
| SCN-001 Enter | Enter on a stopped app | C | C deleted; engine starts; F STARTING → RUNNING | Yes |
| SCN-002 leave | Navigation | — | — | Yes (nothing sent) |
| SCN-003 running marks | Any window; after a reload; second window | F (on connect) | — | Yes |
| SCN-005 Stop | Confirm with 1 working + 1 done run | F (count 1) | C; F STOPPING; bindings end: ended_as STOPPED / DONE; engine stops; F list without the app | Yes |
| SCN-005 refusals | After Stop: app event; user's agent calls the app's tool; stale page traffic | C | Event stays pending (no attempt counted); tool refuses "Lead Radar is stopped. Open it in AutoByteus to use its tools."; page route 409 `APPLICATION_STOPPED` | Yes |
| SCN-005 restart | Restart with C set | C | Tools stay closed, events held | Yes |
| SCN-009 activity | Open the panel | bindings, D, observer, run history rows | — | Yes |
| SCN-009 request **(SR-010)** | An app starts an agent run and a team run with input (initial input, or a later post) | run history `summary` | the scope records the first accepted input text as the run's title → E `request` | Yes (the SR-009 design read a value nothing wrote for app runs: AF-001) |
| SCN-009 single-run stop **(SR-007)** | The user stops a working app run from its run view or its run row (GraphQL `terminateAgentRun` / `terminateTeamRun`, the studio's services) | run lookup → the app's binding; observer `working` = true | the studio service routes the stop to the host's `terminateRunBinding(applicationId, bindingId)` → ended_as STOPPED → binding TERMINATED → E STOPPED | Yes |
| SCN-001 couldn't start **(SR-004)** | Enter; the backend fails | F (STARTING, then not listed; not in `stoppedApplicationIds`) | ensure-ready answers failed; the window shows "couldn't start" with Try again; the page is not closed | Yes |
| SCN-005 Back after Stop **(SR-004)** | Stop while in the app, then browser Back, or a reload on `?view=app` | F: not running, in `stoppedApplicationIds` | — (no Enter: the route shows the application page) | Yes |
| SCN-004 reload while running **(SR-004)** | Window reload on `?view=app`, app RUNNING | F: RUNNING | a new page (new launch ID); no ensure-ready | Yes |
| SCN-009 run list, switch off / on | List runs and Workspaces | I, G, H | — | Yes |
| SCN-009 open a run | Activity, history or a link | G | — | Yes |
| SCN-009 delete refused | Delete an app's run while installed | G | — (refusal `RUN_OWNED_BY_APPLICATION`) | Yes |
| SCN-009 app removed | List runs | G null | — | Yes (ordinary history) |
| SCN-008 never-opened app removed **(SR-011, AF-002)** | Import a package, never open the app, remove it; live reconciliation, then a restart | A row without `platform.sqlite` | — not in the platform-state list: no quarantine entry, recovery has nothing to do, the node starts | Yes (the SR-003 design read every A row as persisted state) |
| SCN-005 Stop with a failed run **(SR-009, CR-004)** | Stop while one binding is FAILED | binding status FAILED | binding TERMINATED, `ended_as='FAILED'` → E FAILED (also when a failed run ends by itself) | Yes |
| SCN-009 ended app run **(SR-008)** | An app run's binding ends; the user lists runs (switch off), opens it, tries to delete it | lookup (kept after the end), catalog | — hidden; opened read-only with the notice; delete refused | Yes |
| SCN-009 upgrade **(SR-008)** | First start of this build; app runs that ended before it have no lookup row | bindings (all) | lookup rebuilt by `resumeApplication` | Yes |
| SCN-007 Configure | Save while running | existing launch configuration | existing | Yes (live reads, DEC-015) |
| SCN-001 Full screen | Per visit | — | — | Yes (nothing stored) |
| SCN-008 upgrade | First start of this build | old folders and their identity, run references, saved launch overrides | A rows; renamed folders; `workspace/`; rewritten references | Yes (Migration Plan) |
| SCN-008 migration not terminal **(SR-004)** | The migration attempt FAILED; the server keeps starting | capability `application_storage` not ready | — Applications are held: no storage preparation, no allocation, no app start; the Applications page says "Applications are being prepared. Restart AutoByteus if this stays."; retried next start | Yes |
| SCN-008 devkit `config`, older data dir **(SR-005, SR-006)** | `config` on a data dir made by an older devkit that holds a long-named app folder | capability readiness (read only); unrecorded folders (one) | — refused: "Start the application host once to prepare this data folder."; after the host has started once, `config` writes in the short folder | Yes |
| SCN-008 devkit `config`, fresh data dir **(SR-006)** | `config list` / `set` on a data dir no host has started (README; `application-config-export.test.mjs`) | capability readiness (not ready); unrecorded folders (none) | A `(id, '<local id>')`, the short folder, the settings | Yes |
| SCN-008 held, run list **(SR-005)** | Applications held; the user opens the run list, team list or Workspaces | run lookup, catalog (A not read) | — lists work; app runs hidden; app folders unlabeled | Yes |
| SCN-008 held, startup **(SR-005)** | Applications held at startup | capability | — `prepareBeforeListen` returns; `recoverAfterListen` resolves at once; the server starts | Yes |

- Checks run:
  - The read-only inventory on the founder's data (A-01, A-02).
  - The SDK storage contract read (A-11), which caused the B correction.
- Contract changes the validation caused:
  - A gained the "old long name for a failed move" case.
  - The memory index and `file_changes.json` were removed from the rewrite list.
  - **(SR-003)** B: no files leave `runtime/` (the SDK gives the app backend that folder). The reference rewrite becomes a folder-prefix rewrite. Past runs keep `…/<short>/runtime`.
  - **(SR-003)** F moved from "GraphQL plus the run-status stream" to its own feed. `/ws/run-status` is per run (A-20), and one small list pushed on change needs no query.
  - **(SR-003)** C dropped `stopped_at` (no reader).

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Stored subject and volume: each installed app's folder `applications/<long name>/` (the founder: 3, 2 MB in total) and the run references into it (the founder: 5).
- Change: the folder name (REQ-012); where new runs work (`workspace/`).
- Readers and writers: after this change, current code finds an app's folder only through record A. Runs read their stored `workspaceRootPath` as it is.
- Direct use: without a migration, an installed app would have no A row. It would get a new empty folder, and its data would be unseen.
- Decision:
  - `Migration Required` for existing folders and the run references into them.
  - Records C and I, the new tables and `workspace/` are new: `Not Affected`.
  - The run lookup (SR-008): `Discard or Rebuild`. It is an index of the app's binding records. `resumeApplication` clears and rebuilds it at every startup for every app with platform state, so lookups for bindings that ended before the upgrade (deleted by the released code) come back on the first start of this build. No migration. While application storage is held, recovery does not run and the lookup stays as it was.
  - Run-history `summary` of app runs (SR-010, ARCH-REV-008 AR-015): `Directly Usable — No Migration`. An app run from before this build has no recorded request; its Agent activity row and its run-history row show none (no placeholder, no gap in the row's layout). Recovering the text from run memory would be the second derivation that SR-010 rejected.
  - D (new column `ended_as`, default `'DONE'`): `Directly Usable — No Migration`. Bindings that ended before this build read `DONE`, which is what they show today. The column was never released under its SR-003 name `ended_while_working`, so replacing it needs no migration (SR-009). The binding store's schema preparation adds the column, as `bootstrapPlatformTables` already does for `application_id` (`application-storage-lifecycle-service.ts:263-268`).
- Rationale: the founder's requirement is a change of stored location. A tolerant reader cannot absorb it without a permanent mapping from old names (rejected below). The cost is one rename per app plus rewrites of a few small JSON files.

### Migration Plan (Only When Decision Is `Migration Required`)

- Current canonical schema: record A and layout B.
- Older shapes:
  - Folders named by the released `buildApplicationStorageKey`: the encoded application ID, or `bundle-app__<hint>__<sha256>` above 200 characters.
  - The app's identity is found by the released rule: `__autobyteus_storage_meta.application_id`, then the recovery queries, then the decoded folder name (`application-platform-state-store.ts:23-91`).
- Why not direct use or rebuild: app data cannot be rebuilt, and direct use keeps the long names.
- Trigger: `Startup`. A registered app-data migration `20261204_application_short_folders`, appended last, `requiredOnStartup: true`, `executionPolicy: STARTUP_ONLY`.
- Owner and location:
  - `autobyteus-server-ts/src/app-data-migrations/migrations/application-short-folders/`.
  - Frozen copies go in its `frozen/` folder:
    - `released-application-storage-key.ts`;
    - `released-application-identity-of-folder.ts`, the identity rule above;
    - `released-filesystem-workspace-id.ts`.
  - The current `buildApplicationStorageKey` and the decode rule are removed from current code.
- Current runtime stays current-only: it reads record A only, never computes a long name, never looks for an old folder.
- Held-back capability: `application_storage` (new in `APP_DATA_CAPABILITIES`). **(SR-004, AR-004)**
  - Holder: `application-storage/application-storage-capability.ts`, the same shape as `memory-sync-capability.ts`. `configureApplicationStorageCapability(ready)` is set by `startup/app-data-capability-readiness.ts`. `requireApplicationStorageReady()` throws `ApplicationStorageNotMigratedError` (code `APPLICATION_STORAGE_NOT_MIGRATED`, text "Applications are being prepared. Restart AutoByteus if this stays.").
  - **The guard is at the allocation owner.** `ApplicationFolderStore` calls `requireApplicationStorageReady()` before every read or write of A. No path, whether startup preparation, a catalog transition, `withDatabase` or the devkit, can allocate a short name or create a folder before the move is terminal.
  - **The platform holds instead of failing.** `ApplicationPlatformLifecycle.prepareBeforeListen` checks `isApplicationStorageReady()` first. When it is false, the platform enters `held`: no storage preparation, no recovery, no app start. `awaitReady` rejects with that error; REST and WebSocket application routes answer 503 with the code; catalog transitions refuse with it; the Applications page shows the text.
  - **Each consumer while held (SR-005, AR-013).** Nothing outside Applications fails:
    - `prepareBeforeListen` returns normally in `held`, and `recoverAfterListen` resolves at once (a no-op) from `held`. The server's startup (`server-runtime.ts:244-249`) therefore continues: no lockout.
    - `ApplicationRunOwners.folderOwner` checks `isApplicationStorageReady()` and returns `null` (owner unknown) without reading A while held. App folders are then listed as ordinary folders, without the H label. App runs stay hidden, because `ownerOfRun` reads the run lookup and the catalog, which are not held. The user's own run list, team list and Workspaces work.
    - Agent activity (`applicationAgentActivity`) answers with the capability error and its text. The running feed sends an empty list and the stop marks (table C is not held). The application page shows the text.
    - Startup and reentry return-to-service do not run while held.
  - Everything else in AutoByteus works (guideline §1).
  - Processes that run the migration runner: the server (`server-runtime.ts:172-184`) and the standalone host (`start-standalone-application-host.ts:139-148`). These are the only migration writers (guideline §5).
  - **The devkit's `config` composition (SR-005, AR-012)** runs no app-data migration, because it may run beside a live host on the same data dir (`docs/modules/applications.md:259-264`). It reads `runner.capabilityReadiness()` without executing anything.
  - **What `config` may do (SR-006).** `config` treats application storage as ready when either:
    - the runner reports `application_storage` ready; or
    - **nothing waits for the move:** no folder under `applications/` other than `_global` lacks an A row. This covers a brand-new data dir, and an old one where no app folder was ever created.

    The second check is a current-schema fact: every storage folder has an A row. It needs no knowledge of old names. It is `ApplicationFolderStore.listUnrecordedFolderNames()`, the one read of A without the capability guard, used only by this readiness decision. When either condition holds, `config` sets `configureApplicationStorageCapability(true)` in its own process and goes on; allocation then writes the A row before it creates the folder. Otherwise (an older devkit's data dir that still holds a long-named folder), it refuses before opening storage: "Start the application host once to prepare this data folder."
  - This keeps the devkit README's promise ("whether or not the host is running") for fresh data dirs and the export tests' fresh data dirs (`application-config-export.test.mjs` `data-kinds`, `data-rule`). Only an older devkit's data dir with an app folder still to move is refused once.
  - Race with a host starting at the same moment: the host's migration renames only folders without an A row. `config` writes the A row before the folder exists, so the migration either does not see the new folder or sees it with its row and skips it (step 2). Two A inserts for one ID cannot both succeed (primary key).
- Reads without an A row **(SR-004, AR-004):**
  - `ApplicationStorageLifecycleService.findStorageLayout(appId)` returns `null`.
  - `getExistingStatePresence` → `ABSENT`; `withExistingDatabase` / `withExistingTransaction` → `null`.
  - `requireStorageLayout(appId)` throws for the callers that need storage that exists: the launcher's repair check (`:227`, reached only for an attached, ready engine) and `resolveWorkspaceRootPath` (reached only when a running app starts a run).
  - Invariant the setup page relies on: once the capability is ready, every installed app has an A row. Install, catalog transitions and startup preparation allocate it, so the setup page's default folder path always exists.
- Steps, for each folder under `applications/` except `_global`:
  0. **(SR-006, ARCH-REV-004 AR-014)** A folder whose name is already a `folder_name` in A belongs to that row's application. It is done (go to step 5), and the released identity rule is never applied to it. Steps 1–4 apply only to unrecorded folders. This covers a folder that a fresh-data-dir `config` allocated but left without `storage_meta` (killed before it wrote it).
  1. Read its application ID by the frozen released rule. If there is none, skip the folder, leave it untouched, and warn.
  2. If an A row exists for that ID with this folder's name, the folder is done; go to step 5 (an interrupted earlier attempt). **(SR-004)** If an A row exists for that ID under another name, warn, leave this folder untouched, and never insert a second row.
  3. Choose the short name:
     - the local ID, when it is a safe folder name (`^[a-z0-9][a-z0-9._-]{0,63}$` after lower-casing), else `app`;
     - then `-2`, `-3` until free, in application-ID order;
     - a name on disk or in A counts as taken.
  4. Rename the folder (same volume, one `rename`), then insert the A row.
     - After a crash between the two, the next start finds the renamed folder by its identity (step 1). It has no A row, and its current name is a valid short name that no other A row holds, so it is recorded under that name without another rename.
  5. Create `workspace/`.
  6. Rewrite the references with the mapping of every app renamed in this attempt (a reference into any app's folder is rewritten, wherever it is stored). Old prefix `<appData>/applications/<old name>`; new prefix `<appData>/applications/<new name>`. A value matches when it equals the old prefix or continues with a path separator.
     - The rewrite covers:
       - **(SR-004, AR-010)** every `workspaceRootPath` value in each app's `__autobyteus_resource_configurations.launch_profile_json` (agent, team default and member overrides) in that app's `db/platform.sqlite`, at its new path, in one transaction per app;
       - agent `run_metadata.json` `workspaceRootPath`;
       - every `workspaceRootPath` key in each `team_run_execution_tree.json`, nested sub-teams included;
       - `run_history_index.json` and `team_run_history_index.json` rows;
       - `workspaces.json`: the old entry is replaced by the entry for the new path, under the frozen ID rule.
     - Each file is written atomically: a temporary file, then a rename.
- Restart safety and idempotence (no journal):
  - The old name is always derivable from the identity (frozen key rule), so a retry after the rename still rewrites what remains.
  - A rewritten value no longer matches an old prefix.
- Validation before current runtime proceeds:
  - each moved app's `db/platform.sqlite` opens at its new path and names the same ID;
  - no rewritten file holds an old prefix;
  - result `SUCCEEDED`, or `SUCCEEDED_WITH_WARNINGS` with one item per skipped or failed app.
- Failure per app:
  - Cases: the name is unavailable, the rename fails, or there is no identity.
  - The A row records the folder's existing long name. That app works where it is, its runs keep their values, and a warning names the app and the reason (REQ-013).
  - Other apps are unaffected.
  - Whole-attempt failure: `FAILED`; `application_storage` stays held; retried at the next start.
- Backup or rollback: none. Renames keep every byte, and nothing is deleted. Rollback to an older build is not supported (an older build would look for the long names); the release notes must say so (guideline §4).
- Concurrency: startup-only, before any engine starts; engines start only after the capability is ready.
- Earlier migrations (guideline §4, hard rule):
  - Implementation classifies every registered migration as writer, reader, rebuilder or none, against the code.
  - The candidates are the 11 in A-07. **(SR-004, AR-010)** `custom-provider-readable-id` also writes `launch_profile_json`. It is classified as writing only the model selector fields, not `workspaceRootPath` (implementation confirms this against its migrator files). If it rewrites a whole profile from a released shape, it is a writer and gets a follow-up.
  - Each writer of `workspaceRootPath` values gets a follow-up from one parameterized definition. Its prerequisites are that predecessor and this migration. It re-runs step 6, which is idempotent.
  - The registry test fails on an unclassified earlier migration.
- Historical retention: kept until a release declares a minimum upgrade-from version.

| Migration Step | Source Shape | Target Shape | Owner | Validation | Failure / Recovery |
| --- | --- | --- | --- | --- | --- |
| 1–4 folder | `applications/<encoded or hashed id>/` | `applications/<local id>[-n]/` + A row | migration | platform.sqlite at the new path names the same ID | A keeps the old name; warning; app works there |
| 5 workspace | — | `workspace/` | migration | exists | created by storage preparation later anyway |
| 6 references | `<appData>/applications/<old>[/…]` in run metadata, team trees, indexes, `workspaces.json`, saved launch overrides | `<appData>/applications/<new>[/…]` | migration | no old prefix left | file unchanged (atomic); retried next start |

- Fixtures (small, synthesized, never real data):
  - an encoded-ID folder;
  - a hashed long-ID folder;
  - a folder whose identity comes only from a recovery query or the decoded name;
  - app files in `runtime/` (they must stay in place);
  - an agent run metadata reference and an agent index row;
  - a team tree with default, member and nested sub-team references, plus a team index row;
  - a `workspaces.json` entry;
  - **(SR-004)** a saved launch override (agent, team default, member) whose folder is inside the app's `runtime/`, plus one pointing into another app's folder;
  - **(SR-004)** an attempt that FAILED as a whole: the next platform start is held and allocates nothing;
  - **(SR-004)** an A row for the ID under another name;
  - two packages with the same local ID;
  - a folder without identity;
  - a target name already on disk;
  - attempts interrupted after the rename and after the A insert.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-001, BEH-005 | Enter (card, page, running row) | App page shown, backend ready | `ApplicationRunControlService` (node); `applicationHostStore` (window) | Enter clears the stop mark and starts the app once |
| DS-002 | Primary (window) | BEH-001…BEH-003, BEH-005, BEH-006 | Route change / Full screen / Reload page | The same page shown or hidden, never moved | `ApplicationFullModeHost` with `applicationHostStore` | The kept page |
| DS-003 | Primary | BEH-007 | Stop confirm | App stopped and held, marks gone | `ApplicationRunControlService.stop` | The only stop |
| DS-004 | Primary (refusals) | BEH-008 | Event, tool call, page traffic, artifact | Refused or held | `ApplicationEngineLauncher.ensureReady` (gate) | Nothing restarts a stopped app |
| DS-005 | Return/Event | BEH-004 | Engine status change or working change | Every window's marks | `RunningApplicationsFeed` | Running marks from the node |
| DS-006 | Primary | BEH-011 | Agent activity open | Rows with status | `ApplicationAgentActivityService` | One status rule |
| DS-007 | Primary | BEH-011 | Run list, Workspaces, run open, delete | Filtered list, owner fields, refusal | `ApplicationRunVisibility` | App runs out of the user's list |
| DS-008 | Primary | BEH-009 | Application page, Configure | Saved launch configuration and settings | existing setup owners | Simplified UI on unchanged data |
| DS-009 | Primary | BEH-012 | Any storage need | Layout with the short folder | `ApplicationStorageLifecycleService` with `ApplicationFolderStore` | One folder owner |
| DS-010 | Primary (startup) | BEH-012 | First start of this build | Folders renamed, references rewritten | migration `20261204_application_short_folders` | One-time move |
| DS-011 | Bounded local | BEH-007, BEH-011 | A bound run's own events | `working` on its observer registration | `ApplicationRunObserverService` | Working state for E, F, D |

## Primary Execution Spine(s)

- **Enter actions (SR-004, AR-003).** Only these are Enter: the Enter button on the card, the Enter button on the application page, the running row, and Try again. Each calls `applicationHostStore.enter(appId)`.
- **What the route does by itself.** A window that lands on `/applications/:id?view=app` (browser Back or Forward, a reload, a link) never calls Enter. **(SR-005, AR-011)** It decides only after `runningApplicationsStore` has received the feed's first message for this window's node; until then the host shows the starting state. Then:
  - with a kept page: show it;
  - without one, when the feed lists the app as `RUNNING`: attach a new page (a new launch ID and `GET /rest/applications/:id/page`; no ensure-ready);
  - otherwise (starting, stopping, stopped, not running): replace the route with `/applications/:id`, the application page, which shows Enter.
- DS-001 Enter:
  `Card Enter / page Enter / running row / Try again → applicationHostStore.enter(appId) → POST …/backend/ensure-ready → ApplicationBackendGatewayService.enterApplication → ApplicationRunControlService.enter → (StopMarks.clear → ToolCallLifecycle.open → EngineLauncher.ensureReady → EventDispatch.resumePendingEventsForApplication) → status → applicationHostStore keeps the launch (iframeLaunchId) → router to /applications/:id?view=app → ApplicationFullModeHost shows the page`
- **Where kept pages live (SR-009, CR-001).** The host lives in the default layout's `<main>`, so the pages live exactly as long as that layout. Settings used its own layout (`pages/settings.vue:308` `layout: 'settings'`; `layouts/settings.vue` renders only `<slot/>`; `app.vue` has `<NuxtLayout>` without keep-alive). Going to Settings therefore unmounted the default layout, the host and every kept iframe.
  - Decision: **every desktop page that can be visited while a page is kept renders in the default layout.**
    - Settings moves to the default layout. It declares `definePageMeta({ hostNavigation: false })`; the default layout hides its left panel, drawer and strip for a route with that meta, as it does for Full screen. `layouts/settings.vue` is removed.
    - Settings looks as it does today (full window, its own navigation). Implementation checks this with a before/after screenshot of Settings at 1440 and 390 px.
    - The two pages with `layout: false` are not reachable while a page is kept: `/` only redirects on first load (`pages/index.vue`, no link to it) and `/mobile` is the phone runtime. A web test lists every page's layout meta and fails on a new page that leaves the default layout without being on that list.
  - Rejected: mounting the host above `<NuxtLayout>` and positioning it over the main area. It would have to sit above or below the whole layout's stacking context (`isolate`), so it would either cover the narrow-window drawer and the layout's menus (AC-001's 390 px state) or be covered by the layout. It would also need geometry tracking.
  - Required test (code review): enter an app, type text, go to Settings from the left panel and from the strip, come back: the same frame (same page launch ID, no reload), with the text and scroll kept.
- DS-002 Leave and return (window only):
  `Router (any route) → ApplicationFullModeHost: shown app = route is /applications/:id?view=app with a kept launch → each kept ApplicationSurface stays mounted in <main>, invisible and inert unless shown; Full screen: appLayoutStore.presentation = 'application_full_screen' (aside, strip and bar hidden; the host fills main; the floating control shows)`
- DS-003 Stop:
  `Bar ⋯ / Full screen menu / card / page Stop → ApplicationStopDialog (count from the feed) → applicationHostStore.stop(appId) → POST …/backend/stop → ApplicationRunControlService.stop → StopMarks.mark → EventDispatch.suspendApplication → ToolCallLifecycle.quiesceAndDrain → EngineController status 'stopping' (feed STOPPING) → for each open binding: OrchestrationHost.endRunBindingForStop (working read from the observer → terminate run → transition TERMINATED with D) → EngineLauncher.stop → feed: the app not listed and in `stoppedApplicationIds` → web: applicationHostStore.closePage(appId); if shown, router to the screen before entering`
- DS-004 Refusals:
  `App event → EventDispatch.drain: canDispatch(app) = availability ACTIVE and not StopMarks.isStopped → hold (no attempt)`;
  `Tool call → ToolCallLifecycle.runAdmitted: the lane is closed as stopped (set by Stop, startup and reentry for an app in C) → ApplicationAgentToolError APPLICATION_STOPPED with ApplicationStoppedError's message "<name> is stopped. Open it in AutoByteus to use its tools."` **(SR-004, AR-006).** Only between the mark and the drain is the lane still open; then the invoker reaches `ensureReady`, which refuses with the same error, mapped to the same code and message;
  `Page traffic → gateway → ensureReady → ApplicationStoppedError → 409 APPLICATION_STOPPED`;
  `Artifact delivery → ensureReady → ApplicationStoppedError → lease.fail (unchanged failure path; the app catches up from stored revisions when started)`
- DS-006 Agent activity:
  `Bar count / ⋯ / page section → GraphQL applicationAgentActivity(appId) → ApplicationAgentActivityService → (BindingStore.listBindings → RunObserver.isWorking(binding) → run history rows for name, summary, lastActivityAt) → rows newest first`
- DS-007 Visibility:
  `Run list / Workspaces → AgentRunHistoryService.listRunHistory, TeamRunHistoryService list, WorkspaceManager.listVisibleWorkspaces → ApplicationRunVisibility (setting I; ApplicationRunOwners: run lookup + catalog; folder owner: record A + catalog) → rows without app runs, or with G/H when the switch is on`;
  `Delete → deleteStoredRun (agent, team) → ApplicationRunOwners.ownerOf(runId) installed → refuse RUN_OWNED_BY_APPLICATION`
- DS-009 Storage:
  `Any storage need → ApplicationStorageLifecycleService.getStorageLayout(appId) → ApplicationFolderStore.find(appId) → layout | (prepare) ApplicationFolderStore.allocate(appId, localId) → layout`
- DS-010 Migration:
  `Startup → AppDataMigrationRunner → 20261204_application_short_folders (identity → name → rename → A row → workspace/ → references) → capability application_storage ready → application platform startup recovery`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | Enter is the only thing that clears "stopped by the user". It opens the tool lane, starts the backend (or finds it ready) and resumes held events. The window keeps one page per entered app and shows it. A running app enters at once: the window already has its page, so no request is needed. A route alone never enters (SR-004): without a kept page it attaches a new page only when the feed lists the app as RUNNING, and otherwise shows the application page | Enter, stop mark, engine, page | `ApplicationRunControlService`; `applicationHostStore` | Stop marks store; feed |
| DS-002 | Pages never move in the DOM. The host renders every kept page in `<main>` and only toggles which one is visible. Full screen changes the layout around the host, not the host | Kept page, shown page, presentation | `ApplicationFullModeHost` | Return route memory (screen before entering) |
| DS-003 | Stop marks first, so nothing can start the app while it stops. Then it follows the reentry order: events, tools, runs, worker. Each run's end records whether it was working. The page closes in every window through the feed | Stop mark, bindings, engine | `ApplicationRunControlService` | Observer working state; feed |
| DS-004 | Every start goes through `ensureReady`, which refuses a stopped app. Dispatch checks first, so waiting is not a failure | Gate | `ApplicationEngineLauncher` | Stop marks |
| DS-005 | The feed recomputes the small list on any engine status change or working change and pushes it to every connection | Running list | `RunningApplicationsFeed` | Engine controller listener; observer listener |
| DS-006 | One rule turns a binding and its working state into a status word. The count everywhere is the number of WORKING rows | Binding, status | `ApplicationAgentActivityService` | Run history reader |
| DS-007 | One owner answers "who owns this run or folder". One rule decides what is listed: hidden while the switch is off, labelled while it is on, ordinary when the app is removed | Run, folder, owner | `ApplicationRunVisibility` | Setting reader |
| DS-009 | The folder name is a stored fact. New apps get one when their storage is first prepared | Folder record | `ApplicationStorageLifecycleService` | `ApplicationFolderStore` |
| DS-011 | The observer tracks `working` per binding from the run lifecycle observation's `WORKING` and `WAITING` phases, and seeds it from the live status projection when the observation starts | Working state | `ApplicationRunObserverService` | Run services (producers) |

## Spine Actors / Main-Line Nodes

Web:
- `applicationHostStore`: the window's pages;
- `runningApplicationsStore`: the feed client;
- `ApplicationFullModeHost`: renders the pages.

Server:
- `ApplicationRunControlService`: Enter and Stop;
- `ApplicationEngineLauncher`: the start gate;
- `ApplicationExecutionEventDispatchService`: event hold;
- `ApplicationRunObserverService`: working state;
- `ApplicationAgentActivityService`: E;
- `RunningApplicationsFeed`: F;
- `ApplicationRunVisibility` with `ApplicationRunOwners`: G, H, I, delete refusal;
- `ApplicationStorageLifecycleService` with `ApplicationFolderStore`: A, B;
- the migration.

## Ownership Map

Server:
- `ApplicationRunControlService` (new, `application-orchestration/services/application-run-control-service.ts`) owns the Enter and Stop sequences. It is the only writer of C.
- `ApplicationStopMarks` (new store, `application-orchestration/stores/application-stop-marks-store.ts`) owns table C: `mark`, `clear`, `isStopped`.
- `ApplicationEngineLauncher` owns the start invariant "a stopped app does not start" (it reads C). It never writes C.
- `ApplicationRunObserverService` owns per-binding `working` and calls the terminal transition with D. It exposes `isWorking(applicationId, bindingId)` and `onWorkingChanged(listener)`.
- `ApplicationRunBindingTerminalTransitionService` owns writing terminal status and D.
- `ApplicationAgentActivityService` (new) owns the status rule.
- `RunningApplicationsFeed` (new, `application-orchestration/services/running-applications-feed.ts`) owns the list and its connections.
- `ApplicationRunOwners` (new, `application-orchestration/services/application-run-owners.ts`) owns "which installed app owns this run or folder".
- `ApplicationRunVisibility` (new, `run-history/services/application-run-visibility.ts`) owns "is it listed, and with which label" (setting I plus owners). It is used by run history, Workspaces and delete.
- `ApplicationFolderStore` (new, `application-storage/stores/application-folder-store.ts`) owns table A and the folder-name choice for a new app. It enforces `requireApplicationStorageReady()` (SR-004).
- `application-storage/application-storage-capability.ts` (new) holds the `application_storage` readiness, set once at startup (SR-004).
- `ApplicationEngineStateRegistry` gains `onStatusChanged(listener)`, called by `updateStatus` and cleared by `clearListeners` (SR-004, AR-007). The feed is its listener.
- `ApplicationAgentToolCallLifecycle` gains `closeAsStopped(applicationId, error: ApplicationStoppedError)`: the lane refuses with `APPLICATION_STOPPED` and the error's message (SR-004, AR-006).
- `ApplicationStorageLifecycleService` owns layouts (reads A; allocates on preparation).

Web:
- `applicationHostStore` owns, per window:
  - kept pages (launch states);
  - the shown app;
  - the return route;
  - Full screen per visit;
  - `enter`, `stop`, `closePage`, `reloadPage`.
- `runningApplicationsStore` (new) owns the node's running list from the feed.
- `ApplicationFullModeHost` (new) renders the kept pages, the bar, the Full screen control, the side panels and the Stop dialog. It owns no state beyond what is open in its panels.

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| REST `…/backend/ensure-ready`, `…/backend/stop` (`api/rest/application-availability.ts`) | `ApplicationRunControlService` through `ApplicationBackendGatewayService.enterApplication` / `stopApplication` | Transport | The sequence |
| WebSocket `/ws/applications/running` (`api/websocket/running-applications.ts`) | `RunningApplicationsFeed` | Transport | List computation |
| GraphQL `applicationAgentActivity` (`api/graphql/types/application-agent-activity.ts`) | `ApplicationAgentActivityService` | Transport | Status rule |

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `components/applications/ApplicationImmersiveControlPanel.vue` (and its tests, strings) | The icon panel is replaced | `ApplicationFullModeBar.vue`, `ApplicationFullScreenControl.vue` | REQ-001 |
| `ApplicationShell.vue` immersive phase, `exitApplication`, `cleanupRouteVisit`, launch clearing in `onBeforeUnmount` | The page no longer lives in the route | `applicationHostStore`, `ApplicationFullModeHost` | The shell becomes the application page |
| `HostShellPresentation 'application_immersive'` | Renamed to the product word | `'application_full_screen'` | Code only, nothing stored |
| `buildApplicationStorageKey` and its hint helpers (`application-storage-paths.ts:11-44`) | Current code no longer computes a folder name | Record A; a frozen copy in the migration | — |
| `decodeReadableStorageKey`, `readApplicationIdFromDatabase` recovery queries, `listExistingPlatformDatabasePaths`, `resolveApplicationIdForPlatformDatabasePath`, folder scanning in `listKnownApplicationIds` (`application-platform-state-store.ts`); the same scans in `application-run-binding-store.ts:80-…` and `application-execution-event-journal-store.ts:98-…` | The apps with platform state are the A rows whose `db/platform.sqlite` exists (SR-011) | `ApplicationPlatformStateStore.listApplicationIdsWithPlatformState()` over `ApplicationFolderStore.listApplicationIds()` | The identity rule moves into the migration's frozen copy |
| `resolveWorkspaceRootPath → runtimeDir` (`create-application-orchestration-services.ts:162-163`) | Runs get their own folder | `layout.workspaceDir` | — |
| `ApplicationStorageLifecycleService.getInstance`, `resetInstance`, `getApplicationStorageLifecycleService`; the `??` process defaults in the platform state store, binding, journal, launch override and run lookup stores (SR-004) | Every construction passes its collaborators (AR-005) | The three composition sites | Dead once the defaults go (A-21) |
| Setup page developer parts: technical details, notices, authority grid, current-selection card, entry gate box, "Refresh setup", "Reset to package defaults" visible as a developer action, the "loaded workspaces" mode of `ApplicationWorkspaceRootSelector.vue`, slot descriptions, the agent chooser (except cases a–d) | REQ-009 | Simplified sections | Each removal keeps the settable values |
| Unused strings in `localization/messages/{en,zh-CN}/applications.ts` (`launchAgain`, `stopSession`, `boundSession`, `tabExecution`, …) | Dead: no reference (investigation source log) | — | Implementation runs the unused-key check over the touched catalog |
| `autobyteus-web/docs/applications.md` "Immersive Control Panel" | Outdated | New sections | Docs sync |

## Return Or Event Spine(s) (If Applicable)

- DS-005:
  `EngineController.updateStatus (any state) ─┐`
  `RunObserver.onWorkingChanged ──────────────┴→ RunningApplicationsFeed.recompute → each /ws/applications/running connection → runningApplicationsStore → nav rows, strip dot, chips, bar, floating dot, Stop dialog count`
- Stop in another window:
  `feed: appId in stoppedApplicationIds → runningApplicationsStore → applicationHostStore.closePage(appId) in that window; if shown → router to that window's return route`
- **(SR-004, AR-002)** Pages are closed **only** for an app in `stoppedApplicationIds`. In every other case the kept page stays as it is:
  - A failed start: the window that pressed Enter shows "{{name}} couldn't start" with Try again (TR-011, VIS-014), from its ensure-ready answer.
  - A backend that stops or fails for another reason (a package update's reentry, a crash): the page stays and handles its backend's absence itself, as today. The running marks go, and the next Enter starts the backend again.
- Working changes also refresh an open Agent activity panel: on a feed change for that app, the panel refetches E. There is no second push channel.

## Bounded Local / Internal Spines (If Applicable)

- **DS-011, inside `ApplicationRunObserverService`.**
  - Flow: `observation starts (ATTACHED + initial working from the live status projection) → WORKING / WAITING phases → registration.working = … → emit working changed → TERMINATED { transition(D = working) } / FAILED`; or an explicit end through the host: `terminateRunBinding reads registration.working → detach → terminate → transition(D = that value)`.
  - **One stop path for app runs (SR-007, replaces SR-004's `STOPPING`).**
    - App runs live in the application scope's own `AgentRunService` / `TeamRunService`, with their own manager (`application-execution-scope-kernel-builder.ts:154-167, 301-317`).
    - The run view's and run row's stop call the studio's services (`api/graphql/types/agent-run.ts:144-153`, `agent-team-run.ts:194`), which do not hold app runs (A-24). So a `STOPPING` emitted there never reached the app's observer.
    - Every stop of an app run now goes through the host's `terminateRunBinding`, which reads `registration.working` before it detaches and terminates, so before any interrupt:
      - Stop of the whole app (`endRunBindingForStop` is `terminateRunBinding` with the stop reason);
      - the app's own end of a run (SDK);
      - **the user's single-run stop.** The studio's `AgentRunService.terminateAgentRun` and `TeamRunService.terminateTeamRun` first ask `applicationRunOf(runId)`, the same shape as the existing `peerRunOf` check in the same methods (`team-run-service.ts:305-307`). A run the run lookup maps to an app's binding is stopped as `host.terminateRunBinding(applicationId, bindingId)`.
    - `applicationRunOf` is a narrow function the studio composition passes in, built from the run lookup and the host. The application scope's own services get none: their runs are the app's, and only the host ends them.
    - A member run inside an app's team binding is stopped through its team. A terminate naming such a member run is refused with `RUN_OWNED_BY_APPLICATION`, and the web shows no member-level stop on an app team (implementation confirms whether one exists).
    - The `STOPPING` phase and its emitters are removed: no path reaches them any more (Principle 7). A run that ends without a stop gets its working state at TERMINATED.
  - Producers:
    - `AgentRunService.observeAgentRunLifecycle` maps its run's `AGENT_STATUS` events: `running` → WORKING; any other status → WAITING.
    - `TeamRunService.observeTeamRunLifecycle` keeps the latest status of each leaf member from its existing event subscription. It emits WORKING when any is `running`, WAITING when none is, only on change.
  - For the app's Stop, `endRunBindingForStop` reads `registration.working` before it detaches the registration and terminates. This is the same fact at the same moment (before any interrupt), read by its one owner.
- **Stop sequence inside `ApplicationRunControlService.stop`:**
  1. mark;
  2. suspend events;
  3. drain tools, then `closeAsStopped` (SR-004);
  4. status `stopping`;
  5. end the open bindings, one at a time;
  6. stop the worker;
  7. status `stopped`.

  A failure in step 5 or 6 still leaves C set. The response is the status with `lastFailure` (the web shows "Couldn't stop {{name}}" with Try again). Stop is idempotent.
- **Enter inside `ApplicationRunControlService.enter`:**
  1. clear;
  2. open tools (this replaces the stopped lane);
  3. `ensureReady`;
  4. resume events.

  A concurrent Stop and Enter on one app are serialized by a per-application promise chain in the service. This is a supported scenario: two windows of one node, or a double click.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| `ApplicationStopMarks` store | DS-001, DS-003, DS-004 | Run control, launcher, dispatch | Table C | Survives restart | A per-caller flag would drift |
| `ApplicationFolderStore` | DS-009, DS-007 | Storage lifecycle; run owners | Table A; name choice | One folder fact | Recomputed names |
| Return-route memory | DS-002 | `applicationHostStore` | The route before entering | "Back to AutoByteus" | In the bar it would be lost on Full screen |
| Settings reader `readShowApplicationRuns` (`config/show-application-runs-setting.ts`) | DS-007 | Visibility | Setting I | Same shape as internal agents | — |
| `ApplicationStoppedError` (`application-engine/domain/application-stopped-error.ts`) | DS-004 | Launcher | Refusal kind and message (app name) | Callers map one error | String checks |
| Route error mapping (`api/rest/application-route-error.ts`) | DS-004 | REST | 409 `APPLICATION_STOPPED` | Page traffic | — |

## Ownership Boundaries

- The node owns running, stopped and working; the window owns pages and Full screen. The web never infers "running" from its own pages (DEC-008).
- `ApplicationRunControlService` is the only entry that writes C or stops an app on user request. Reentry and shutdown keep calling `launcher.stop` directly (they do not touch C).
- The launcher enforces C but never writes it.
- Run history and Workspaces ask `ApplicationRunVisibility`; they do not read the run lookup, record A or the setting themselves.
- Storage callers use `ApplicationStorageLifecycleService`; only it and the migration touch record A.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers That Must Use It | Forbidden Bypass | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `ApplicationRunControlService` | Stop marks writes, tool lane, dispatch suspend/resume, binding ends, launcher stop | Gateway (REST) | REST calling the launcher or the marks directly | Add a method to the service |
| `ApplicationStorageLifecycleService` | `ApplicationFolderStore` | Launcher, platform state store, orchestration composition | Reading A from elsewhere for layouts | `getStorageLayout`, `listApplicationIds` |
| `ApplicationRunVisibility` | `ApplicationRunOwners`, setting reader | Agent and team run history services, workspace manager, delete | A list path that reads the run lookup itself | Add a query to the visibility |
| `applicationHostStore` | Launch states, return route | Host, card, page, rows, strip | Components calling REST `ensure-ready` / `stop` themselves | Store actions |

## Dependency Rules

- Web:
  - components → stores → REST/GraphQL/WebSocket services. The host reads both stores.
  - `runningApplicationsStore` tells `applicationHostStore` to close the pages of apps in `stoppedApplicationIds` (SR-004: an explicit fact, never absence from the list). It is a notification: the host store does not depend on the feed.
- Server:
  - REST/WS/GraphQL → services → stores.
  - `ApplicationRunControlService` → `ApplicationStopMarks`, `ApplicationAgentToolCallLifecycle`, `ApplicationExecutionEventDispatchService` (suspend, resume), `ApplicationOrchestrationHostService` (`endRunBindingForStop`), `ApplicationEngineLauncher`, `ApplicationEngineController` (status `stopping`).
  - `ApplicationEngineLauncher` → `ApplicationStopMarks` (read only).
  - `ApplicationExecutionEventDispatchService` → `ApplicationStopMarks` (read only).
  - `RunningApplicationsFeed` listens to the engine controller's status listener and the observer's `onWorkingChanged`. These are notifications wired in the composition root.
  - Run history (`run-history`) → `ApplicationRunVisibility` → `ApplicationRunOwners` (`application-orchestration`) → run lookup store, `ApplicationFolderStore`, bundle catalog.
- Forbidden:
  - the launcher or dispatch writing C;
  - web code computing "working" from run statuses;
  - any current-code path computing a folder name from an ID;
  - run history reading the setting directly.
- Collaborators **(SR-004, AR-005)**:
  - The storage owners are built in exactly three places, and each passes the folder store in:
    - `application-platform/runtime/build-application-platform-runtime.ts:100-110` builds `ApplicationGlobalPlatformStateStore`, then `ApplicationFolderStore` and `ApplicationStopMarks` over it, then `ApplicationStorageLifecycleService({ appConfig, applicationBundleService, folderStore })` and `ApplicationPlatformStateStore`. They are passed on to `create-application-orchestration-services.ts`.
    - `standalone-application-host/standalone-application-configuration.ts:124-131` does the same for the devkit's `config`.
    - The standalone host builds through `buildApplicationPlatformRuntime`.
  - Process defaults are removed:
    - `?? new ApplicationPlatformStateStore()` in `application-run-binding-store.ts:77`, `application-execution-event-journal-store.ts:95` and `application-launch-override-store.ts:78`;
    - `?? new ApplicationGlobalPlatformStateStore()` in `application-run-lookup-store.ts:12`;
    - `?? getApplicationStorageLifecycleService()` in `application-platform-state-store.ts:94`;
    - `ApplicationStorageLifecycleService.getInstance` / `resetInstance` / `getApplicationStorageLifecycleService`, which have no other caller (search, A-21).

    Their collaborators become required constructor arguments, and tests construct them explicitly.
  - Other new owners receive their collaborators in their constructors from `create-application-orchestration-services.ts`, or from the server composition for the run-history side (`ApplicationRunVisibility` is passed to `AgentRunHistoryService`, the team history service and `WorkspaceManager` where they are created).
  - `ApplicationRunOwners` reads the catalog through the existing `ApplicationBundleService` passed in.
  - Process-wide lookups added: one, the `application_storage` capability flag (`requireApplicationStorageReady`). Principle 16's conditions hold, as for `memory_sync`:
    - it is set by the startup owner before the application platform is built;
    - it is false until then, and a read before it is set throws loudly;
    - it hides no cycle.
  - The setting is read on each use, like `readShowInternalAgents` (a read-only configuration value).

## Interface Boundary Mapping

| Interface | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `POST /rest/applications/:applicationId/backend/stop` | Application | Stop | application ID | Returns `ApplicationEngineStatus` |
| `POST …/backend/ensure-ready` | Application | Enter | application ID | Shape unchanged |
| `/ws/applications/running` | Node's running apps | Push list | none (node-wide) | Owner credential; not a phone route (NA-7) |
| GraphQL `applicationAgentActivity(applicationId)` | One app's bindings | Rows | application ID | — |
| `RunHistoryItem.application`, team item `application`, workspace group `application`, run view payload `application` | Run / folder | Owner | run ID / root path | Null when no installed owner |
| Server setting `AUTOBYTEUS_SHOW_APPLICATION_RUNS` | Setting | Listing | key | Editable in the settings service list |
| `ApplicationRunOwners.ownerOfRun(runId)`, `.ownersOfRuns(runIds)`, `.folderOwner(rootPath)` | Run, folder | Owner lookup | run ID; root path | Two subjects, two methods |
| `ApplicationFolderStore.find(applicationId)`, `.allocate(applicationId, localId)`, `.listApplicationIds()` | Folder record | A | application ID | — |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| Stop / Enter routes | Yes | Yes | Low | — |
| Running feed | Yes | Yes | Low | — |
| Agent activity | Yes | Yes | Low | — |
| Run owners | Yes (run vs folder split) | Yes | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Full screen presentation | `application_full_screen` | Yes | Yes (UI says Full screen) | Was "immersive" | Rename |
| Stop mark | `ApplicationStopMarks`, table `__autobyteus_user_stopped_applications` | Yes | Yes | — | — |
| Folder record | `ApplicationFolderStore`, `__autobyteus_application_folders` | Yes | Yes | — | — |
| Agents' folder | `workspaceDir`, `workspace/` | Yes | Yes | — | — |
| Engine and app backend folder | `runtimeDir`, `runtime/` (SDK `runtimePath`) | Yes | Yes (no longer the agents' folder) | Was also the agents' folder | Default switched to `workspaceDir` |
| Working | `working`, `WORKING` | Yes | Yes | — | GLOSSARY |
| Running | `RunningApplicationsFeed` | Yes | Yes (backend starting/ready/stopping) | — | GLOSSARY |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Area | Decision | Why |
| --- | --- | --- | --- |
| Stop order | Reentry | Reuse the order | Same participants |
| Event hold | Dispatch active gate | Extend | No counted failures |
| Tool refusal | Tool invoker and lifecycle | Extend | Message per app |
| Working state | Run lifecycle observation, observer | Extend | Already per binding |
| Live feed | `/ws/projects` pattern | Reuse | Small list push |
| Visibility | Internal-agents rule and setting | Reuse shape | Same product rule |
| Settings switch | Server settings service; `ApplicationsFeatureToggleCard.vue` | Extend | — |
| Pages per window | `applicationHostStore` | Extend | Already per app per window |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `application-storage` | A, B, layout | DS-009 | Extend |
| `application-engine` | Start gate | DS-004 | Extend |
| `application-orchestration` | Run control, stop marks, activity, feed, owners, observer working, D | DS-001, DS-003, DS-005, DS-006, DS-011 | Extend |
| `application-agent-tools` | Stopped refusal | DS-004 | Extend |
| `agent-execution`, `agent-team-execution`, `runtime-management` | Working phases | DS-011 | Extend |
| `run-history`, `workspaces`, `config` | Visibility, owner fields, delete refusal, setting | DS-007 | Extend |
| `app-data-migrations` | Folder move | DS-010 | Extend |
| Web `stores`, `components/applications`, layout, run view, history, settings | DS-001, DS-002, DS-005…DS-008 | Extend |

## Final File Responsibility Mapping

Reusable structures: the draft mapping needed only two shared types.
- `RunOwnerApplication { applicationId, name }`: one GraphQL type, used by agent rows, team rows, workspace groups and the run view.
- `RunningApplication`: the feed message type. It is defined once per side as a plain type: server `api/websocket/running-applications.ts`, web `types/runningApplications.ts`. No shared package is added, because server and web are one release (DESIGN rule 9).

Both are tight: every field has a reader (Data Contract).

| File | Kind | Concern |
| --- | --- | --- |
| `autobyteus-server-ts/src/application-storage/stores/application-folder-store.ts` | Add | Table A; `find`, `allocate`, `listApplicationIds`; `listUnrecordedFolderNames` (unguarded, for the devkit `config` readiness only; SR-006) |
| `…/application-storage/utils/application-storage-paths.ts` | Modify | `buildApplicationStorageLayout(appConfig, applicationId, folderName)`; `workspaceDir`; `ensure…` creates `workspace/`; key rule removed |
| `…/application-storage/domain/models.ts` | Modify | `workspaceDir` on the layout |
| `…/application-storage/services/application-storage-lifecycle-service.ts` | Modify | Layout through A; allocation on preparation; `listApplicationIds` |
| `…/application-storage/stores/application-platform-state-store.ts` | Modify | `listApplicationIdsWithPlatformState()` (A rows with `platform.sqlite`; SR-011); scans and decode removed |
| `…/application-storage/stores/application-global-platform-state-store.ts` | Modify | Creates tables A and C |
| `…/application-storage/application-storage-capability.ts` | Add | Capability `application_storage` (SR-004) |
| `…/startup/app-data-capability-readiness.ts` | Modify | Applies `application_storage` |
| `…/application-platform/runtime/build-application-platform-runtime.ts` | Modify | Builds the folder store and stop marks; passes them on (SR-004) |
| `…/standalone-application-host/standalone-application-configuration.ts` | Modify | Reads capability readiness (no migration run); ready also when no folder lacks an A row (SR-006); otherwise refuses; builds the folder store (SR-004, SR-005, SR-006) |
| `…/application-engine/services/application-engine-state-registry.ts` | Modify | `onStatusChanged` listener (SR-004) |
| `…/application-agent-tools/services/application-agent-tool-call-lifecycle.ts` | Modify | `closeAsStopped` and its refusal (SR-004) |
| `…/application-orchestration/stores/application-launch-override-store.ts`, `application-run-lookup-store.ts` | Modify | Required collaborators; defaults removed (SR-004) |
| `…/application-engine/services/application-engine-launcher.ts` | Modify | Refuses a stopped app in `ensureReady` |
| `…/application-engine/domain/application-stopped-error.ts` | Add | The refusal |
| `…/application-engine/services/application-engine-controller.ts` | Modify | Status `stopping` set by the run control; status listener used by the feed (existing listener mechanism) |
| `…/application-orchestration/stores/application-stop-marks-store.ts` | Add | Table C |
| `…/application-orchestration/services/application-run-control-service.ts` | Add | Enter and Stop |
| `…/application-orchestration/services/application-agent-activity-service.ts` | Add | E |
| `…/application-orchestration/services/running-applications-feed.ts` | Add | F |
| `…/application-orchestration/services/application-run-owners.ts` | Add | G and H lookups |
| `…/application-orchestration/services/application-run-observer-service.ts` | Modify | `working`, `isWorking`, `onWorkingChanged`, D at TERMINATED |
| `…/application-orchestration/services/application-orchestration-host-service.ts` | Modify | `terminateRunBinding` reads working for D; `endRunBindingForStop` (stop reason) |
| `…/application-orchestration/services/application-run-binding-terminal-transition-service.ts` | Modify | Writes D |
| `…/application-orchestration/stores/application-run-binding-store.ts` | Modify | Column D; its cross-app scan removed (no caller; ARCH-REV-009) |
| `…/application-orchestration/stores/application-execution-event-journal-store.ts` | Modify | Its cross-app scan removed (no caller; ARCH-REV-009) |
| `…/application-orchestration/services/application-execution-event-dispatch-service.ts` | Modify | `canDispatch` reads C |
| `…/application-platform/runtime/create-application-orchestration-services.ts` | Modify | Composition; default folder `workspaceDir` |
| `…/application-platform/runtime/application-platform-lifecycle.ts` | Modify | `held` state while `application_storage` is not ready (no preparation, recovery or start; `recoverAfterListen` resolves from `held`); startup: a stopped app's lane `closeAsStopped`, events held |
| `…/application-orchestration/services/application-reentry-service.ts` | Modify | Return to service: an app in C gets `closeAsStopped` instead of `open`, and its events stay held |
| `…/application-agent-tools/services/application-agent-tool-worker-invoker.ts` | Modify | Maps `ApplicationStoppedError` to `APPLICATION_STOPPED` with the same message (the window between mark and drain) |
| `…/runtime-management/domain/observed-run-lifecycle-event.ts` | Modify | Phases `WORKING`, `WAITING` (SR-007: `STOPPING` removed) |
| `…/agent-execution/services/agent-run-service.ts` | Modify | Emits working phases; `terminateAgentRun` routes an app-owned run through `applicationRunOf` (SR-007) |
| `…/application-platform/execution/application-execution-scope.ts` | Modify | Records the first accepted app input as the run's title (agent and team) (SR-010) |
| `…/agent-team-execution/services/team-run-service.ts` | Modify | Emits working phases; `terminateTeamRun` routes an app-owned run through `applicationRunOf` (SR-007) |
| studio service composition (where `peerRunOf` is wired for the studio `AgentRunService` / `TeamRunService`) | Modify | Passes `applicationRunOf` (run lookup + host `terminateRunBinding`) (SR-007) |
| `…/application-backend-api-gateway/services/application-backend-api-gateway-service.ts` | Modify | `enterApplication`, `stopApplication` |
| `…/api/rest/application-availability.ts`, `application-route-error.ts` | Modify | Stop route; 409 mapping |
| `…/api/websocket/running-applications.ts` (+ registration in `index.ts`) | Add | Feed route |
| `…/api/graphql/types/application-agent-activity.ts` (+ schema registration) | Add | E |
| `…/api/graphql/types/run-history.ts` and the team and run-view types | Modify | G, H fields |
| `…/run-history/services/application-run-visibility.ts` | Add | Visibility rule |
| `…/run-history/services/agent-run-history-service.ts`, `team-run-history-service.ts`, `workspace-run-history-service.ts`, run view projection | Modify | Use visibility; owner fields; delete refusal |
| `…/workspaces/workspace-manager.ts` | Modify | Hides app folders through visibility |
| `…/config/show-application-runs-setting.ts`; `services/server-settings-service.ts` | Add / Modify | Setting I |
| `…/app-data-migrations/migrations/application-short-folders/**`, registry, `released-migration-order.json` (at release), `APP_DATA_CAPABILITIES` | Add / Modify | Migration, follow-ups, capability |
| `autobyteus-web/layouts/default.vue` | Modify | Mounts the host in `<main>`; Full screen, and a route with `hostNavigation: false` (Settings, SR-009), hide aside, drawer and strip |
| `autobyteus-web/pages/settings.vue`; `autobyteus-web/layouts/settings.vue` | Modify; Remove | Settings renders in the default layout (SR-009, CR-001) |
| `autobyteus-web/stores/appLayoutStore.ts` | Modify | `application_full_screen` |
| `autobyteus-web/stores/applicationHostStore.ts` | Modify | Kept pages, enter, stop, closePage (only for user-stopped apps), reloadPage, attach (route without a kept page, app RUNNING), return route, Full screen per visit |
| `autobyteus-web/stores/runningApplicationsStore.ts`; `services/runningApplications/runningApplicationsFeed.ts`; `types/runningApplications.ts` | Add | Feed client |
| `autobyteus-web/components/applications/fullMode/ApplicationFullModeHost.vue`, `ApplicationFullModeBar.vue`, `ApplicationFullScreenControl.vue`, `ApplicationStopDialog.vue` | Add | Entered-app host |
| `autobyteus-web/components/applications/RunningApplicationRows.vue`, `ApplicationRunningChip.vue`, `ApplicationAgentActivityList.vue`, `ApplicationOwnedRunNotice.vue` | Add | As the spec |
| `autobyteus-web/components/applications/ApplicationShell.vue`, `ApplicationSurface.vue`, `ApplicationCard.vue`, `ApplicationLaunchSetupPanel.vue`, `setup/*` (slot editor, workspace root selector, team and agent editors, configuration section, field input) | Modify | Page, card, REQ-009 |
| `autobyteus-web/pages/applications/[id].vue` | Modify | `?view=app` shows the host, otherwise the page |
| the application launch configuration view (server `getApplicationLaunchConfigurationView`, `application-orchestration-host-service.ts:151`, its GraphQL type, and the web query) | Modify | New field `defaultWorkspaceRootPath: String!` (SR-009, CR-003) |
| `autobyteus-web/components/AppLeftPanel.vue`, `components/layout/LeftSidebarStrip.vue` | Modify | Running rows, dot |
| `autobyteus-web/components/workspace/history/WorkspaceHistoryWorkspaceSection.vue`, run rows, `workspace/common/WorkspaceHeaderActions.vue`, `agent/AgentWorkspaceSurface.vue` (and team surface) | Modify | H, G, notice, no "+", no delete |
| `autobyteus-web/components/settings/ApplicationsFeatureToggleCard.vue` | Modify | Switch |
| `autobyteus-web/localization/messages/{en,zh-CN}/applications.ts` (and settings, workspace) | Modify | Texts |
| `autobyteus-web/components/applications/ApplicationImmersiveControlPanel.vue` | Remove | — |
| `GLOSSARY.md` | Modify | New words |
| `autobyteus-server-ts/docs/modules/applications.md`, `autobyteus-web/docs/applications.md` | Modify | Docs |


## Applied Patterns (If Any)

- Feed (server push of a small full list), as `/ws/projects`.
- Per-application promise chain in `ApplicationRunControlService` (serializes Stop and Enter of one app).
- Kept-alive iframes: render once, toggle visibility (`invisible` + `inert` + `aria-hidden`), never move. `display: none` is avoided, so layout and scroll stay. ASM-001 is proven by the Electron probe.

## Target Subsystem / Folder / File Mapping

As the Final File Responsibility Mapping. New web components go under `components/applications/fullMode/` (the spec's layout). New server services stay in the existing `application-orchestration/services` and `stores` folders, beside their peers.

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Note |
| --- | --- | --- | --- | --- |
| `components/applications/fullMode/` | Main-line UI | Yes | Low | Spec's grouping |
| `application-orchestration/services/` | Main-line domain | Yes | Low | Existing |
| `app-data-migrations/migrations/application-short-folders/` | Migration | Yes | Low | Convention |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| Kept page | Host renders `<ApplicationSurface v-for="launch in keptLaunches" :class="{ invisible: !shown }" :inert="!shown">` in `<main>`; the route only sets `shownApplicationId` | `<ApplicationSurface>` inside the routed page, or `v-if` toggling | Moving or unmounting an iframe reloads it |
| Stop gate | `ensureReady(id) { if (stopMarks.isStopped(id)) throw new ApplicationStoppedError(name) … }` | Each caller checks a flag | Five callers (A-04) |
| Dispatch hold | `canDispatch(id) = availability ACTIVE && !stopMarks.isStopped(id)` before `recordDispatchAttempt` | Letting `ensureReady` fail and back off | Failed attempts would pile up |
| Folder | `layout = storage.getStorageLayout(id)` → `find(id)` → `applications/lead-radar/` | `buildApplicationStorageKey(id)` anywhere in current code | One fact, one owner |
| Visibility | `listRunHistory` asks `visibility.isListed(row)` and `visibility.ownerLabel(row)` | Run history reading the run lookup and the setting | One rule for three lists |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Fall back to the long folder name when A has no row | Avoids a migration | Rejected | The migration records every folder in A |
| Symlink from the old path | Avoids rewriting references | Rejected (permanent alias) | One-time rewrite |
| Keep the immersive panel beside the bar | Familiar | Rejected | Bar and Full screen control |
| Keep the folder decode rule in current code | Finds folders without meta | Rejected | Frozen copy in the migration only |

## Change / Refactor Sequence

1. **Red first.**
   - Server tests for: Stop and hold (events, tools, page traffic, restart); Enter clears; status rule; feed; visibility, owner fields and delete refusal; folder allocation and clash; the migration fixtures.
   - Web tests for: host kept page; bar and Full screen; return route; running rows and chips; Stop dialog; read-only run view; settings switch.
   - The product probe "enter → leave → use AutoByteus → enter again with a job → Stop", built from `evidence/repro/application-full-mode-repro.mjs`.
2. Storage: A store; layout through A; `workspace/`; known apps from A; remove the key and decode rules.
3. Migration with fixtures; capability `application_storage`; follow-ups for earlier writers; registry classification test.
4. Stop marks; launcher gate; dispatch gate; tool refusal; run control Enter and Stop; REST route; startup and reentry keep a stopped app held.
5. Working phases (agent, team); observer working and D; activity service and GraphQL; running feed and route.
6. Run owners, visibility, owner fields, delete refusal, setting.
7. Web stores and host; layout; bar and Full screen control; rows, strip, card, page, chips; Stop dialog; activity list; read-only run view; history; settings card; texts. Remove the immersive panel and phase.
8. Docs and GLOSSARY.
9. Probes: browser built-server probe, then the isolated Electron instance (AC-008, ASM-001). One heavy run at a time.

## Key Tradeoffs

- Kept pages cost memory, one hidden page per entered running app per window. Stop and a window reload free them. No limit (non-goal).
- `runtime/` keeps past runs' files and the app's own files; only new runs go to `workspace/`. Nothing is moved that may belong to the app backend.
- Working phases add two event kinds to the lifecycle observation. In return, there is one owner of "working" for E, F and D.

## Risks

- Running marks follow the backend. After a package update (out of scope), runs can still work while the backend is stopped. Accepted; reported if a probe meets it (review residual).
- ASM-001: a hidden iframe in Electron. If timers are throttled, the job (backend) still runs; only page-side timers slow down. The probe measures it.
- Released migrations writing `workspaceRootPath` after this one: covered by the follow-up definitions; classification is required by the registry test.
- An app backend that stored absolute paths of `runtime/` files in its own database would point to the old folder name after the rename. The founder's databases store none (A-02); the in-repo apps (Brief Studio, Socratic Math Teacher) are checked by implementation with a search, and any finding is reported as Design Impact.
- Resumed old app runs whose transcripts name the old long path: an agent may write there again. Transcript text is history and is not rewritten; agents' tools resolve paths against the current workspace.

## Guidance For Implementation

- Reproduction to start from: `evidence/repro/application-full-mode-repro.mjs` (R1). The new probe asserts the new behavior and is red first.
- Use a detached worktree or a test data root for every built-server or Electron probe. Never use the founder's data or nodes.
- Never run the migration on real data or a copy of it. Use the synthesized fixtures listed above.
- The texts come from the approved spec (en and zh-CN).
- **(SR-004, AR-009)** The spec's UXJ-002 has a stale second step 3 ("The next app entered opens in the mode last chosen"). REQ-001 governs: Full screen lasts one visit, and every Enter opens beside the navigation.
- **(SR-004, AR-008) Server-side read-only decision.**
  - The server refuses one thing for an app's run: delete, while the app is installed (`RUN_OWNED_BY_APPLICATION`). That is a data-integrity need: the app's bindings and Agent activity point at the run.
  - Input to the run and its model settings are read-only in the web only, as REQ-011 states. Every client of one release (desktop, remote browser, phone) uses the same web code, so the rule holds for all of them. A server refusal would guard a client that does not exist (DESIGN rule 1).
- Run-list filtering lives inside `AgentRunHistoryService.listRunHistory` and `TeamRunHistoryService.listTeamRunHistory`, so `CollaborationRootHistoryService.list()` and project lists inherit it. The Memory explorer and the agents' `list_available_agents` are not run history and stay as they are (review residual note).
