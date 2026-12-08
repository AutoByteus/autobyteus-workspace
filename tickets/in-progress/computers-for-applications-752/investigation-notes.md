# Investigation Notes: Computers for applications (autobyteus-752)

## Investigation Meta

- Package identifier: computers-for-applications-752
- Request / ticket: Project Task autobyteus-752 "Computers for applications" (project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-for-applications-752`
- Repository mode: Git
- Task worktree / branch: the workspace root above, branch `codex/computers-for-applications-752`
- Resolved base remote / branch / revision: `origin/personal` at `7d7e6b621d` (739 merged at `c1e41c79a4`)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree and empty ticket folder created
- Bootstrap blocker: None
- Current solution revision ID: SR-001 (requirements draft)
- Authorities read (requirements reading gate): `.claude/skills/solution-designer/references/requirements-engineering.md`, 2026-12-08
- Investigation status: requirements investigation complete; architecture investigation follows approval

## Initial Request And Clarifications

- Original request (Task description, the founder's GO through the PM): offer the computer (autobyteus-739) to custom
  applications as a platform service: the computer's screen shown and operated inside an application page; events to
  the application's backend when its agents' computers are ready or removed; computers in standalone application hosts.
- The founder's framing: start from the platform ↔ application boundary (the bridge); expose the computer as a platform
  service, possibly including screen streaming; "The application logic decides what to do with the computer; the
  computer service must give it enough capability."
- Not in this ticket (Task): FU-739-02 (remote computers from a paired node), FU-739-03 (applications creating computers
  without an agent; a hosted service).
- Constraints (Task comments): requirements and design go to the founder for approval before building; a release or an
  image publication needs his word; never touch his running nodes' data. A finished pull request is merged by the team
  ("merge please dont ask me to merge").
- Material: FU-739-01 draft ideas 1–6 (Task context file `ctx_3f8df0dc57d5__follow-ups.md`), not decided.

## Product And Domain Understanding

- Product area: the custom application platform (packages imported into a node, run in Studio or in a standalone host)
  and the 739 computers (Docker desktops created by agents with `create_computer`).
- Actors: the application developer (writes page + backend + agent definitions); the node owner (uses the application in
  Studio); the application's agents (create and use computers through their tools); the application backend (trusted
  code in the application worker); the application page (opaque-origin iframe).
- Terms: *binding* (one agent or team run an application started, `ApplicationAgentBinding`); *producer* (the member
  agent run that caused an event); *page path* `/application-pages/<applicationId>/<pageToken>`; *standalone host*
  (`autobyteus-app start/dev`, one application, no Studio).

## Source Log

| Date | Source Type | Exact Source | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-08 | Doc | `docs/custom-application-development.md` (app-owned tools, leaving/stopping, page isolation, links, trust) | The developer contract | Page is sandboxed (`allow-scripts allow-forms allow-modals`), origin `null`, only the bootstrap `transport` URLs reach the node; Stop ends the app's runs; backends are trusted code as the same OS user | — |
| 2026-12-08 | Doc | `autobyteus-web/docs/application-bundle-iframe-contract.md` | Page ↔ host contract v4 | Bootstrap `transport` has exactly four keys; new optional messages were added before without a version bump (749 open-link) | Compatibility of a new transport key |
| 2026-12-08 | Code | `autobyteus-application-sdk-contracts/src/application-iframe-contract.ts:209,230` | Bootstrap validation | `hasOnlyKeys` on `transport` and on the payload: a page built with SDK ≤ 0.1.2 **rejects** a bootstrap with an extra key | A new endpoint cannot be a new bootstrap key without breaking existing pages |
| 2026-12-08 | Code | `autobyteus-application-sdk-contracts/src/standalone-application-bootstrap.ts:74-80` | Standalone bootstrap | Same strict `hasOnlyKeys` on `transportPaths` | Same constraint in standalone |
| 2026-12-08 | Code | `autobyteus-web/utils/application/applicationHostTransport.ts:27-30` | How page URLs are built | `backendBaseUrl = <http>/rest<pagePath>/backend`, `agentCommunicationWebSocketBaseUrl = <ws>/ws<pagePath>/agent-communication` | The SDK can derive further page-path endpoints |
| 2026-12-08 | Code | `autobyteus-server-ts/src/api/rest/application-pages.ts`, `api/websocket/application-pages.ts` | Page routes | All page routes sit in one plugin behind `createApplicationPageTokenHook` (wrong token → 404, no upgrade); they still pass the node access gate (owner credential) | New page routes join this plugin |
| 2026-12-08 | Code | `autobyteus-server-ts/src/api/security/application-page-origin.ts`, `node-access-plugin.ts:44-48` | `Origin: null` admission | Admitted only on registered `/rest|/ws/application-pages/:applicationId/:pageToken/` routes | — |
| 2026-12-08 | Code | `autobyteus-server-ts/src/api/websocket/application-agent-communication.ts` | A page WebSocket bound to the app | `applicationId` comes from the verified path; the service checks the target belongs to that application | The model for a page screen stream |
| 2026-12-08 | Code | `autobyteus-server-ts/src/application-orchestration/services/application-run-owners.ts`, `application-owned-run-lookup.ts`, `application-run-ownership-service.ts` | Which application owns a run | `ApplicationRunOwners.ownerOfRun(runId)` answers the installed application for a binding run **or a team member run** (run lookup store, kept while the binding record exists) | Ownership of a computer = owner of its `createdByRunId` |
| 2026-12-08 | Code | `autobyteus-server-ts/src/computers/computer-manager.ts`, `computer-records-store.ts` | 739 computer service | Records carry `createdByRunId`, `state` (`starting/ready/removing`), `screenPort`, `node`; removal by `destroy`, idle sweep (30 min without use), start sweep; no removal when the owner run ends; limit 4 per node; no change listener today | Events need a ready/removed signal from the manager |
| 2026-12-08 | Code | `autobyteus-server-ts/src/api/websocket/computer-desktop.ts`, `src/desktop-streams/*` | Studio's screen route | `/ws/computer-desktop?computerId&mode=view|control`, owner-only, shared viewer registry (max 4 streams per node, 2 per phone), Control input counts as use | A page screen route reuses DesktopStream and the registry |
| 2026-12-08 | Code | `autobyteus-server-ts/src/api/rest/computers.ts` | Studio's list | `GET /rest/computers?runId=` lists one run's computers | — |
| 2026-12-08 | Code | `autobyteus-application-sdk-contracts/src/index.ts:200-420` | Backend events | Families `RUN_STARTED/TERMINATED/FAILED/ORPHANED`, handler keys `runStarted…`; envelope with `binding`, `producer`, `payload`; AT_LEAST_ONCE delivery through a journal | Computer events fit as new families |
| 2026-12-08 | Code | `autobyteus-server-ts/src/application-orchestration/services/application-execution-event-ingress-service.ts` | Event ingress | `appendBindingLifecycleEvent({family, binding, producer, payload})` journals and enqueues | — |
| 2026-12-08 | Code | `autobyteus-server-ts/src/application-engine/worker/application-backend-definition-loader.ts:114-119` | Handler key validation | Fixed map handler key → family | Adding keys is an engine change; an older engine and a newer backend need a version note |
| 2026-12-08 | Code | `autobyteus-server-ts/src/compositions/build-standalone-application-server.ts`, `standalone-application-host/*` | Standalone host | One application; REST/WS under `/_autobyteus/…`; WebSocket origin = host check only; no node access gate; no remote collaboration (no peers); default bind `127.0.0.1`, non-loopback allowed with `--public-base-url`; no computer manager composed, so computer tools fail "Computers are not available on this server." | Standalone needs its own computer composition; a computer with AutoByteus cannot pair there |
| 2026-12-08 | Code | `autobyteus-server-ts/src/agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts`, `default-agent-tool-mcp-adapter-providers.ts` | Can application agents use the tools | The computer tools are default MCP providers offered to agents whose definition lists them | Architecture to confirm for application run-sessions (ASM-001) |
| 2026-12-08 | Code | `autobyteus-application-frontend-sdk/package.json` | SDK shape | v0.1.2, published to npm, no runtime dependency besides contracts; noVNC exists only in `autobyteus-web` (`@novnc/novnc 1.7.0-g7c36fab`, MPL-2.0) | A screen view in the SDK adds a dependency; publishing SDK versions needs the founder's word |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | An agent with `create_computer` in its `toolNames` | Agent creates a computer → ready → owner sees it in Studio's Computers tab of that run (View / Control) | Only the creating run uses or removes it; owner-only screen | `computer-manager.ts`, `computer-desktop.ts` | High |
| BEH-002 | User | Application page | Page reaches the node only through its bootstrap transport under its page path | No computer endpoint for pages | `application-pages.ts`, isolation doc | High |
| BEH-003 | System | Application backend `eventHandlers` | Run started/terminated/failed/orphaned events, at least once | No computer events | sdk-contracts index.ts | High |
| BEH-004 | Operational | Idle sweep, start sweep, `destroy_computer` | Computer removed after 30 min without use, at node start, or by its agent | Watching is not use; Control input and commands are | `computer-manager.ts` | High |
| BEH-005 | User | Application Stop | Ends the app's runs and backend; its computers stay until idle removal | — | `docs/custom-application-development.md` "When the user leaves or stops"; no run-end hook in `computers/` | High |
| BEH-006 | Operational | Standalone host | No computers: the tools refuse | — | `computer-process-binding.ts`, standalone composition | High |

## Relevant Codebase And Technical Facts

See the Source Log; the key facts for design: strict bootstrap keys (compatibility), page token plugin, run ownership
reader including team members, DesktopStream + shared registry, journal-based events, standalone without gate/peers.

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- `computers/computers.json` records (739), unchanged in shape unless design needs an owner field (ownership can be
  derived from `createdByRunId`).
- Application event journal (per application) gains new families.

### Structural Surfaces

- Shared contracts package (new event families, handler keys, page and backend computer types), frontend SDK (computer client
  and screen view), backend SDK/context (computer access), server page routes, engine worker handler map, computer
  manager (change signal, application-scoped queries), standalone host composition and routes, docs, a teaching sample.

### Potential Structural Impacts To Investigate

- API or external-contract change: Yes (SDK contracts, page routes, backend handler keys).
- Persistence schema or invariant change: Possibly none (derive ownership).
- Security or privacy boundary change: Yes (page → computer screen; application backend → computer).
- Concurrency or lifecycle change: Yes (events on removal causes, application stop).
- Deployment/ownership: SDK package versions (publication needs the founder).

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| ASM-001 | Assumption | Application agent runs (native, Codex, Claude) receive the computer tools when their definition lists them | Without it the app's agents cannot create computers | Confirmed by code: `agent-tools-mcp-host.ts:55-80` (one catalog for every session) | Confirmed (code) |
| RISK-001 | Risk | A new bootstrap key breaks pages built with SDK ≤ 0.1.2 | Every installed application would fail to start | Requirement QR-002; design derives endpoints or negotiates | Open |
| RISK-002 | Risk | A standalone host bound to a public address has no access gate | Anyone reaching it could watch/operate the computer | DEC-001 | Open |
| RISK-003 | Risk | One application can take all 4 computers and all 4 screen streams of the node | Studio and other apps get refusals | Preserved limits, documented (DEC-007) | Open |

## Requirement Implications

- Ownership already exists at run level; the computer's application is the owner of the run that created it.
- The page boundary can carry a screen stream like agent communication, behind the page token.
- Backward compatibility of the bootstrap forbids the obvious "new transport key" path.
- Standalone needs explicit product decisions (exposure, computer with AutoByteus).

## Notes For Architecture Design

- Verify ASM-001; decide endpoint derivation vs. contract negotiation for RISK-001.
- A change signal from `ComputerManager` (ready, removed with cause) that the application platform subscribes to; the
  start sweep runs before or while the application platform starts — event ordering at start needs care.
- The run lookup keeps ended bindings' runs; ownership for events must work after the binding ended (removal after Stop).

## Architecture Investigation Findings (2026-12-08, after requirements approval)

| Source | Observation | Design use |
| --- | --- | --- |
| `autobyteus-server-ts/src/compositions/computer-composition.ts:47`, `build-studio-server.ts:354-384` | The start sweep starts inside `composeComputers`, before the application runtime is built | DS-009: start after the application side subscribes |
| `application-run-lookup-store.ts:68-87` | Rows are deleted only by `replaceBindingLookups` and `rebuildApplication`; package removal does not delete them | Removal of a gone application's computers can still find them |
| `application-run-observer-service.ts:248` (`collectBindingRunIds`) | Member runs are in the lookup | Team members' computers belong to the application |
| `application-run-control-service.ts:49-89` | Stop's ordered steps, serialized per application | Removal step after ending bindings |
| `application-catalog-transition-service.ts:150-170` | `forgetGoneApplications` after a committed transition, never throws | Removal of gone applications' computers |
| `application-engine-context-capability-handler.ts:20-92`, `runtime/protocol.ts:91-138` | Host-bound `applicationId` capability IPC | Backend `computers.list/remove` |
| `application-backend-definition-loader.ts:115-120,172-175`; `application-backend-host.ts:43-51,165-171` | Fixed key↔family maps; unknown keys dropped; missing handler is a result | Additive families, no version bump |
| `application-execution-event-journal-store.ts:16-21` | `family TEXT` | No migration |
| `api/security/node-route-permissions.ts:31-41,66-90,127` | Phone WebSockets are a whitelist (no page routes); `/rest/computers` owner-only | Page computer routes owner-only |
| `autobyteus-application-devkit/src/package/frontend-builder.ts:71-81` | One esbuild bundle, no code splitting | Screen view as a separate SDK entry |
| `autobyteus-web/node_modules/@novnc/novnc` 1.7.0-g7c36fab (`core/`) | No `localStorage`/`sessionStorage`/IndexedDB in `core/`; no top-level await; npm has the version (MPL-2.0) | Usable in an opaque-origin page and as an SDK dependency |

### Prototype (2026-12-08)

- What: `prototype/server.mjs` (page assets with the sandbox CSP, `GET …/computers`, WebSocket `…/computers/cmp_proto/screen`
  relayed to the computer's VNC port), `prototype/page.js` (derives the page bases from a bootstrap-shaped transport, lists,
  opens noVNC, sends one key), `prototype/host.html` (the sandboxed iframe), `prototype/run.mjs` (headless Chrome).
- Real dependencies: `autobyteus/chrome-vnc:1.5.0` (pulled), container `proto752-cmp` (`-p 127.0.0.1:59906:5900`,
  `CHROMIUM_NO_SANDBOX=1`), removed by exact name afterwards (`docker ps -a --filter name=proto752` → 0). No other
  container touched.
- Result (`prototype/run.log`, `prototype/server.log`): `origin: "null"`, `localStorage` throws, list fetched (server saw
  `Origin: null`), upgrade with `Origin: null`, noVNC connected, canvas 1920×1080 with 2,073,499 non-black pixels,
  1,784,814 bytes to the viewer, key sent in Control arrived as QEMU extended key events (first byte 255).
- Bundle: the page code with noVNC is 187 KB minified, 57,699 bytes gzipped.
- The route name in the prototype ends `/screen`; the design names it `/desktop` (Terminology: screen vs desktop stream).
