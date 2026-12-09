# Design Spec: Computers for applications (autobyteus-752)

## Solution And Approval Basis

- Current solution revision ID: SR-005 (SR-004 failed ARCH-REV-003 on AR-006: a `create` not yet recorded escaped
  Stop and run deletion; SR-005 adds the record-write check. SR-004 added run deletion after the base refresh to
  `origin/personal` 098398976e brought autobyteus-80's `agentExecution.delete`: IMP-13, DEC-010, AC-012)
- Approved requirements baseline: `requirements-doc.md` SR-001, approved by the founder on 2026-12-08 ("Anyway please do the design and
  send creates data flow spine for each use case afterwards validate that validates the ownership as well … after it
  passes you can send for review"); DEC-001–005, DEC-007, DEC-008 decided; DEC-006 (npm publication) asked at delivery.
- Behavior-defining supplements: None.
- User approval of the design: `Approved`. The architecture review passed (ARCH-REV-002, 9.9, 2026-12-08), and the
  founder ruled on 2026-12-08: "if architecture reviewer approves, then it's approval."
- Design status: `Ready` (for implementation; SR-005 passed ARCH-REV-004, 10/10, 2026-12-09)
- Canonical investigation notes: `tickets/in-progress/computers-for-applications-752/investigation-notes.md`
- Authorities read (2026-12-08): `.claude/skills/solution-designer/references/architecture-design.md`,
  `references/design-principles.md`, `DESIGN.md` (rules 1–13, "Project-specific design documents", "Before accepting a
  design"), `autobyteus-server-ts/docs/design/node_access_model.md` (Application pages, NAS-18, NAS-56–59),
  `autobyteus-server-ts/docs/modules/computers.md`, `autobyteus-server-ts/docs/modules/application_listing.md` (`requires`),
  `GLOSSARY.md`.
- Conflicts or discrepancies: DESIGN rule 9 says the application package format and SDK contract versions are a clean
  cut, while the third exception publishes the SDKs to npm separately and the fourth freezes the listing whose packages
  carry their SDK inside the page bundle. The approved QR-002 (pages built with SDK ≤ 0.1.2 keep working) is the stricter
  rule here and the design follows it without any version branch (see Data Contract §C3). No conflict needs the founder.

## Current-State Read

- **Computers (739).** `ComputerManager` (`src/computers/computer-manager.ts:100`) is the only reader and writer of
  `computers/computers.json` (`computer-records-store.ts`). A record holds `createdByRunId` (`computer-records-store.ts:25-26`),
  the only run allowed to use or remove it (`requireOwned`, `computer-manager.ts:413-425`). Removal happens on
  `destroy_computer` (`:210`), in the idle sweep (`:266-286`) and in the start sweep (`:288-311`), always through
  `removeRecord` (`:393`). The manager announces nothing; nobody outside it learns that a computer became ready or went
  away. The start sweep is started inside `composeComputers` (`compositions/computer-composition.ts:47`), before the
  application platform exists (`build-studio-server.ts:354` vs `:368-384`).
- **Studio's screen.** `GET /rest/computers?runId=` (`api/rest/computers.ts`) and `/ws/computer-desktop`
  (`api/websocket/computer-desktop.ts:37-81`): owner-only, `desktopTarget` → `DesktopStream` → shared `DesktopViewers`
  (4 streams per node). Its close codes are route-local constants (`computer-desktop.ts:11-17`).
- **Application page boundary.** Every page route sits in one Fastify plugin behind the page token hook
  (`api/rest/application-pages.ts:60-71`, `api/websocket/application-pages.ts:23-37`). `Origin: null` is admitted only on
  registered page route patterns (`api/security/application-page-origin.ts:22-31`). The desktop attaches the owner
  credential (node access model, Application pages). The bootstrap's `transport` has exactly four keys and the SDK
  refuses any other (`application-sdk-contracts/src/application-iframe-contract.ts:209,230`; standalone `:74-80`).
- **Application ownership of runs.** The run lookup (`application-run-lookup-store.ts`) maps every run of a binding
  (the agent run, the team run and each member run: `collectBindingRunIds`, `application-run-observer-service.ts:248`)
  to `{applicationId, bindingId}`. It keeps an ended binding's rows (SR-008) and is not cleared when a package is removed
  (only `replaceBindingLookups` and `rebuildApplication` delete, `:68-87`).
- **Backend events.** `ApplicationExecutionEventIngressService` journals per application and enqueues dispatch
  (`application-execution-event-ingress-service.ts:27-57`); the journal's `family` is `TEXT` (`…-journal-store.ts:21`). The
  worker maps family → handler key (`application-backend-host.ts:43-51`); a missing handler answers `missing_handler`
  (`:169`); the loader drops unknown handler keys (`application-backend-definition-loader.ts:172-175`).
- **Backend capabilities.** Worker context → IPC `ApplicationWorkerContextCapabilityInput` (`application-engine/runtime/protocol.ts:91-138`)
  → `ApplicationEngineContextCapabilityHandler.handle(applicationId, …)` (`application-engine/services/application-engine-context-capability-handler.ts:20-92`),
  the application ID bound by the host, never by the application.
- **Stop and removal.** `ApplicationRunControlService.stop` (`application-run-control-service.ts:49-89`): mark, hold
  events, drain tools, end each open binding, stop the worker. Package removal: `ApplicationCatalogTransitionService`
  commits, then `forgetGoneApplications` (`application-catalog-transition-service.ts:150-170`).
- **Standalone host.** Builds the same application platform runtime (`build-standalone-application-server.ts`), composes
  no computer manager; computer tools fail "Computers are not available on this server." (`computer-process-binding.ts`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: four packages change (shared contracts, frontend SDK, server, web docs) plus a new demo application;
  server changes span the computer manager, a new application-computers area, page REST and WebSocket routes, the
  engine capability path and worker handler map, run control, catalog transition, both compositions and standalone
  routes.
- Architectural risk: `High`
- Risk rationale: new public SDK contracts (page client, screen view, backend context, two event families), a new
  security boundary (a page reaching a computer's screen; an application backend removing computers), a lifecycle
  change (Stop and package removal remove computers; start-sweep ordering moves), and a node-access route change.
- Escalation trigger: anything that needs a new bootstrap key, a persisted field on computer records, or a change of
  the 739 agent tool contract beyond the two additive refusal codes `COMPUTER_REMOVED_WHILE_STARTING` and
  `COMPUTER_RUN_ENDED` returns to design.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | `computer-manager.ts:100-311,393-425` | One owner of records, run authorization and every removal | The manager stays the only owner of computer lifecycle; it gains announcements and an application-side removal | — |
| Code | `application-run-lookup-store.ts:40-87`; `application-run-observer-service.ts:248` | Lookup covers member runs; survives binding end and package removal | Application ownership of a computer is derived from `createdByRunId` through the lookup; nothing new is stored | — |
| Code | `application-iframe-contract.ts:209,230`; `standalone-application-bootstrap.ts:74-80` | Strict bootstrap keys | No new bootstrap key (C3) | — |
| Code | `autobyteus-web/utils/application/applicationHostTransport.ts:27-30`; `standalone-application-bootstrap-service.ts:27-34` | Every transport URL is `<page base>/<name>` on both hosts | The SDK derives its computer URLs from two transport URLs (C3) | — |
| Code | `application-backend-definition-loader.ts:115-120,172-175`; `application-backend-host.ts:43-51,165-171` | Fixed key↔family maps; unknown keys dropped; missing handler is a normal result | Two families and handler keys are added to both maps; no contract version bump | — |
| Code | `application-engine-context-capability-handler.ts:20-92`; `protocol.ts:91-138` | Host binds `applicationId` | Backend `computers.list/remove` follow the same path | — |
| Code | `application-run-control-service.ts:49-89` | Stop's steps in one serialized owner | Stop gains one step: remove the application's computers | — |
| Code | `application-catalog-transition-service.ts:150-170` | Gone applications are cleaned after commit | Package removal gains one clean-up: remove their computers | — |
| Code | `computer-composition.ts:47`; `build-studio-server.ts:354-384` | Start sweep runs before the application runtime exists | The composition root starts the computers after the application side subscribes (DS-009) | — |
| Code | `autobyteus-application-devkit/src/package/frontend-builder.ts:71-81` | esbuild bundles the page into one `app.js` (no splitting) | The screen view is a separate SDK entry, so only pages that import it carry noVNC | — |
| Probe (prototype, 2026-12-08) | `tickets/in-progress/computers-for-applications-752/prototype/` (`server.mjs`, `page.js`, `host.html`, `run.mjs`, `run.log`, `server.log`) | Real `autobyteus/chrome-vnc:1.5.0` container; page served with the sandbox CSP inside a `sandbox` iframe: `origin "null"`, `localStorage` throws, list fetched with CORS `null`, WebSocket upgrade with `Origin: null` under the page path, noVNC `connect`, canvas 1920×1080 painted (2,073,499 non-black pixels), a key sent in Control arrived as a QEMU extended key event (type 255, the 739 filter forwards it, `rfb-viewer-input-filter.ts:18,37`). Container `proto752-cmp` removed by exact name. | The data contract (list, screen route, URL derivation) and noVNC in an opaque-origin page work with the real dependencies | Relay in the probe was a plain pass-through; production uses `DesktopStream` (unchanged, already proven by 739) |
| Probe | esbuild minify of the probe page | noVNC page code 187 KB minified, 58 KB gzipped | Separate SDK entry for the screen view (only users pay) | — |
| Code | `agent-tools/mcp/agent-tools-mcp-host.ts:55-80`; `providers/default-agent-tool-mcp-adapter-providers.ts:34` | One catalog from the default providers (computer tools included) serves every Agent Tools MCP session, application sessions included; native runs use the static registry | ASM-001 confirmed: an application agent that lists the tools can create computers; no tool change | E2E with the demo |
| Doc | `node_access_model.md` Application pages, NAS-56/57; `node-route-permissions.ts:66-90` | Page routes need the owner credential; `/rest/computers` is an owner action, phones are refused | Page computer routes are owner-only too; the model's NAS table gains rows | — |

## Intended Change

Make the 739 computer a platform service of the application platform in Studio: an application's page lists its
agents' computers and shows their screens; its backend receives ready/removed events and can list and remove them; Stop
and package removal remove them; one application never reaches another's computers or the user's own; a standalone
host answers "computers need AutoByteus Studio"; a very small demo application proves and teaches it.

## Change Scope (Mandatory)

- In scope: UC-001–UC-009. Areas: shared contracts (types, families, handler keys, context), frontend SDK (computers
  client, screen view entry), server (computer manager announcements and application-side removal; new
  `application-computers` area; page REST and WebSocket routes; engine capability; worker handler map; run control;
  catalog transition; Studio and standalone compositions; standalone REST route; route permissions), docs, glossary,
  demo application `applications/computer-desk/`.
- Derived consumers of changed structures:
  - `ApplicationExecutionEventFamily` (contracts) → loader map (`application-backend-definition-loader.ts:115`), worker map
    (`application-backend-host.ts:43`), journal decode (`…-journal-store.ts:68`, a cast: unchanged), exposure summary
    (unchanged code, new values), Studio views of exposures (none list families by name: unchanged).
  - `ApplicationExecutionEventPayload` (server models) → ingress, journal (JSON): extended union.
  - `ApplicationHandlerContext` (contracts) → worker context factory, `ApplicationAgentToolContext` (inherits): gains
    `computers`.
  - `ComputerManager.listForRun` → Studio REST route: unchanged result, now projected through the one `listComputers`.
- Project rule files: `DESIGN.md`, `TESTING.md` and `RELEASE.md` are **not changed** by this ticket. A lesson for them
  goes to the founder through the Solution Designer.
- Deliberately left alone: the 739 agent tools and their contract, with two additive exceptions: the refusal codes
  `COMPUTER_REMOVED_WHILE_STARTING` (AR-005) and `COMPUTER_RUN_ENDED` (AR-006, SR-005), listed wherever the 739
  refusal codes are listed (`computers.md`); the second applies to every caller, a user's own run too; Studio's Computers tab and `/ws/computer-desktop`;
  computer limits and idle rule; the records file shape; the bootstrap payloads; phone access (FU-739-05).
- Follow-ups: FU-752-01 (standalone computers), FU-752-02 (kept sign-ins), FU-752-03 (pre-existing start-sweep race found during the spine walk).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Requirement / AC | Trigger Or Contract | Existing Behavior Evidence | Change Or Preserved Outcome | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Preserved | Agent tools, Studio tab | `computer-manager.ts`, `computer-desktop.ts` | Unchanged | — |
| BEH-002 | Contract | REQ-001–004, REQ-011, REQ-012; AC-001–004, AC-008 | Application page via SDK | Page routes, token hook | Page list and screen | DS-001, DS-002 |
| BEH-003 | Contract | REQ-005–008; AC-005–007 | Backend `eventHandlers`, context | Run events, capability IPC | Two new event families; backend list/remove | DS-003, DS-004, DS-005 |
| BEH-004 | Operational | REQ-006, REQ-009, REQ-012; AC-006 | Destroy, idle, start sweep, application removal | `removeRecord` | Every removal announced with its reason | DS-004, DS-009 |
| BEH-005 | User | REQ-010; AC-006 | Stop, package removal | `run-control`, `catalog-transition` | Computers removed | DS-006, DS-007 |
| BEH-006 | Operational | REQ-013; AC-009 | Standalone host | No computer manager | "Computers need AutoByteus Studio" | DS-008 |
| — | Contract | QR-002; AC-010 | Old pages and backends | Strict bootstrap | No new key; additive families | C3, DS-001 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `prototype/` | Proof of the page contract with the real computer image and noVNC | REQ-002, REQ-003, QR-002 | Validates C1–C3 | Kept as evidence; not shipped |
| `follow-ups.md` | FU-752-01, FU-752-02 | — | Out of scope | — |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `No` for the computer and application areas; one small duplication (the screen close
  codes) is addressed because the change adds a second route that needs them.
- Structural triggers that fire:
  - *Data contract*: fires (new page REST/WS shapes, events, context) → designed and validated first (C1–C5).
  - *Several kinds or forms*: fires (a computer is removed by five triggers; two routes stream a screen; two hosts) →
    each traced (DS-002, DS-004, DS-008) and the gates of the two screen routes compared (Ownership Validation O-5).
  - *Capability-area reuse*: fires (events, streaming, ownership) → reuse the event journal, `DesktopStream`,
    `DesktopViewers`, run lookup, capability IPC; create only the application-computers area.
  - *Backward dependency*: fires (computer removal must reach applications, which depend on computers) → a notification
    listener on the manager (Principle 9: a reaction to the other's change), wired in the composition root.
  - *Empty indirection*: considered for the `ApplicationComputerService` interface → it has two real implementations
    (Studio, standalone) selected by host; not empty.
  - *Behavior by absence*: considered for "a computer whose run is in no application's lookup is the user's own" → the
    lookup is the authority of the fact "this run belongs to application X"; its answer "no row" is that fact's explicit
    negative, not a missing collaborator (Principle 13 is about a lookup standing in for a rule). The rule is written as
    `ownerOf(computer): ApplicationComputerOwner | null`, `null` = "created by a run no application owns".
  - *Derived data*: considered for "which application owns a computer" → derived in one place (`ownerOf`), never stored.
  - *Shared-structure tightness*: `ApplicationComputer` is one type for page list, backend list and (by its fields)
    events; no redundant field (Data Contract).
  - *Hidden dependency*: the 739 process binding `getProcessComputerManager` is only used by the tools and is not used
    by this design.
- Deliberate deviations: (1) Principle 15 two words: "screen" is the developer- and user-facing word (SDK
  `showComputerScreen`, docs) and "desktop stream" the transport (routes `…/desktop`, `COMPUTER_DESKTOP_*`, `DesktopStream`),
  as 739 already uses them (`computers.md` "The screen in Studio" vs `/ws/computer-desktop`). Renaming 739's internals
  would touch Studio for no behavior; the two aspects are recorded in the glossary. (2) The SDK derives two URLs from
  the bootstrap instead of receiving them (C3), because a new bootstrap key would break every published application
  (QR-002).
- Root cause classification: `No Design Issue Found`.
- Refactor needed now: `No` (only the close-code constants move to a shared file because a second route needs them).
- Evidence: owners and boundaries above absorb the feature by extension.
- Design response: extend `ComputerManager` with announcements and an application-side removal; add one owner of the
  application ↔ computer relation; reuse every pipe.
- Intentional deferrals: none beyond FU-752-01/02.

## Terminology

- **Computer**: an agent's desktop container (autobyteus-739). Not "this computer" (the machine a node runs on).
- **An application's computers**: the computers created by runs the application owns (its binding runs and every team
  member run), as long as they exist.
- **Screen**: what a person sees and operates of a computer (UI, SDK, docs). **Desktop stream**: the RFB-over-WebSocket
  transport that carries it (server classes, route paths, close reasons).
- **Removal reason**: why a computer was removed: `destroyed_by_agent`, `idle`, `removed_by_application`,
  `application_stopped`, `node_restarted` (reported to the application when the computer was ready),
  `application_removed` (never reported: the application is gone), `run_deleted` (never reported: the backend deleted
  the run that created it, SR-004) and `start_failed` (never reported: the computer was never ready).
- Glossary: `GLOSSARY.md` gains *Computer*, *An application's computers*, *Screen / desktop stream* (implementation).

## Legacy Removal Policy (Mandatory)

- Obsolete paths in scope: route-local close-code constants in `computer-desktop.ts:11-17` (moved to the shared file);
  the start sweep call inside `composeComputers` (moved to the composition root's start step).
- Compatibility wrappers, dual paths or fallbacks kept: `None`. (Old pages keep working because nothing they validate
  changes, not because of a second path.)

## Data Contract (Mandatory)

- Contract location: this section; the public parts are written into `docs/custom-application-development.md`
  (new "Computers" section), `autobyteus-web/docs/application-bundle-iframe-contract.md` and
  `autobyteus-server-ts/docs/modules/computers.md` during implementation.
- Shown to the founder: the shape of the page API and the screen route in the conversation of 2026-12-08 ("What the
  developer writes in the page" and the address `…/application-pages/<application>/<page token>/computers/<computer>/…`).
  Changes since: the screen view moves to a separate SDK entry (`showComputerScreen`), and the route ends `…/desktop`.

### C1. `ApplicationComputer` (contracts; page list, backend list)

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `computerId` | The computer (`cmp_…`) | Server `StudioApplicationComputerService.list` from the manager's projection | Page (`showComputerScreen`), backend (`computers.remove`), demo |
| `state` | `starting` \| `ready` (a `removing` computer is not listed) | same | Page (show only `ready`), demo |
| `kind` | `plain` \| `autobyteus` (a computer with AutoByteus) | same, from `record.node !== null` | Demo; developers choosing what to show |
| `agentRunId` | The run that created it (a member run for a team) | same, from `createdByRunId` | Page and backend correlate with `binding.runtime.members` |
| `bindingId` | The application's binding that owns that run | same, from the run lookup | Backend correlates with its own launches; page groups |

Wire: `GET <page base>/computers` → `200 { "computers": ApplicationComputer[] }` (oldest first); backend
`context.computers.list()` → `ApplicationComputer[]`.

### C2. Computer events (contracts; journal; backend `eventHandlers`)

Families `COMPUTER_READY`, `COMPUTER_REMOVED`; handler keys `computerReady`, `computerRemoved`. The envelope is the
existing `ApplicationExecutionEvent`:

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `binding` | The owning binding's current public record | Relay via ingress | Backend |
| `producer` | `{ agentRunId: createdByRunId, displayName }` (`displayName`: the member's for a team, else `null`) | Relay | Backend (which agent) |
| `payload.computerId` | The computer | Relay | Backend |
| `payload.kind` | `plain` \| `autobyteus` | Relay | Backend (ready: what it can do) |
| `payload.reason` | `COMPUTER_REMOVED` only: one of the five reported removal reasons | Relay | Backend |

### C3. Page endpoints (no bootstrap change)

The SDK derives the page's two computer URLs from the bootstrap it already receives. Both hosts build every transport
URL as `<page base>/<name>` (`applicationHostTransport.ts:27-30`; standalone `/_autobyteus/<name>`):

- HTTP page base = `backendBaseUrl` without its last path segment; list URL = `<HTTP page base>/computers`.
- WebSocket page base = `agentCommunicationWebSocketBaseUrl` without its last path segment; desktop stream URL =
  `<WS page base>/computers/<computerId>/desktop?mode=view|control`. A `null` agent-communication base ends the screen
  view with `connection-failed` (C4).
- The derivation is one SDK function (`application-page-base-urls.ts`), written into the iframe contract doc as part of
  the contract: the host keeps every transport URL under one page base.

Server routes (Studio): `GET /rest/application-pages/:applicationId/:pageToken/computers`,
`WS /ws/application-pages/:applicationId/:pageToken/computers/:computerId/desktop?mode=view|control`. Both behind the page
token hook and the node access gate; both owner-only (a phone is refused `NODE_ROUTE_NOT_PERMITTED`, as `/rest/computers`).
Desktop stream closes (shared with `/ws/computer-desktop`): 4400 `COMPUTER_DESKTOP_INVALID_REQUEST` /
`COMPUTER_DESKTOP_VIEWER_PROTOCOL`, 4404 `COMPUTER_DESKTOP_UNAVAILABLE` (unknown, not ready, removed, or **not this
application's**), 4429 `COMPUTER_DESKTOP_TOO_MANY_VIEWERS`, 4502 `COMPUTER_DESKTOP_DISCONNECTED`. Standalone:
`GET /_autobyteus/computers` → `409 { code: "COMPUTERS_NEED_STUDIO", message: "Computers need AutoByteus Studio." }`.

### C4. Frontend SDK surface

```ts
// @autobyteus/application-frontend-sdk
applicationClient.computers.list(): Promise<ApplicationComputer[]>      // throws ApplicationComputersError
// @autobyteus/application-frontend-sdk/computer-screen   (the only module that imports noVNC)
showComputerScreen(applicationClient, element, computerId, { mode: "view" | "control" }): ComputerScreen
ComputerScreen = { setMode(mode): void; close(): void; onEnded(listener: (reason) => void): () => void }
reason = "removed" (4502) | "not-available" (4404) | "too-many-screens" (4429) | "connection-failed" (any other end)
ApplicationComputersError.code = "COMPUTERS_NEED_STUDIO" | "COMPUTERS_UNAVAILABLE"
```

What `list()` throws (SR-003, AR-002):
- `409` with body code `COMPUTERS_NEED_STUDIO` → `ApplicationComputersError("COMPUTERS_NEED_STUDIO")` (standalone host).
- Anything else that is not `200` with a `{ computers: [...] }` body → `ApplicationComputersError("COMPUTERS_UNAVAILABLE",
  "This AutoByteus has no computer service, or it could not be reached.")`. That covers a network failure (an older
  AutoByteus has no such page route, so the `Origin: null` request gets no CORS grant and the page sees only a
  `TypeError`, `node-access-plugin.ts:44-55`), a refusal (a phone: 403) and a body that is not the contract.
- An application that needs computers states the minimum AutoByteus version (developer docs), as for links (749).

`showComputerScreen` with a `null` agent-communication base ends at once with `connection-failed`; a stream that cannot
connect (older AutoByteus) also ends with `connection-failed`.

`setMode` reconnects in the new mode (the node enforces the mode per stream). `close()` ends the stream; `onEnded` is
not called for the page's own `close()`.

### C5. Backend context and capability IPC

```ts
context.computers.list(): Promise<ApplicationComputer[]>
context.computers.remove(computerId: string): Promise<void>   // COMPUTER_NOT_FOUND for unknown or another's
// IPC: { capability: "computers"; operation: "list"; input: null }
//      { capability: "computers"; operation: "remove"; input: { computerId: string } }
```

Standalone answers both with `COMPUTERS_NEED_STUDIO`.

### Identities, relationships, invariants

- A computer is identified by `computerId`; it refers to its creating run by `createdByRunId` (stored on the computer
  record, 739). A run refers to its application and binding through the run lookup row (stored by the application
  platform). The application of a computer is **derived**: `record.createdByRunId → lookup → {applicationId, bindingId}`;
  0 or 1 application per computer.
- The derivation lives as long as the lookup row (SR-004). Rows survive a binding's end and package removal; one path
  deletes them: autobyteus-80's `ApplicationOrchestrationHostService.deleteRunBinding`. **A binding's lookup rows are
  deleted only after its computers are removed**: the delete removes them (`run_deleted`) after the run's removal
  succeeded and before `deleteBindingLookups`; a computer that cannot be removed fails the delete with the binding and
  its rows kept, and a repeated delete finishes (80's own partial-delete rule; a run with no history row answers
  success). So no computer outlives its owner unowned (REQ-001, DEC-010).
- Lifecycle and its one owner, `ComputerManager` (SR-003, AR-001). Every state change happens inside the manager's
  serialized tail as a compare-and-set on the persisted record:
  - **Record write (`create`), SR-005 (AR-006)**: in the same serialized step that checks the limit and writes the new
    `starting` record, the manager asks whether the calling run is still active (`isRunActive(caller.runId)`, injected
    by the composition root, so `computers/` imports no agent execution). A run that has ended is refused with
    `COMPUTER_RUN_ENDED` ("The run that asked for this computer has ended.") and nothing is written; the preparation
    before the step (platform check, package and folder lookups, ports) leaves nothing behind. Ending a run does not
    stop a tool call already running, so this closes the window for every remover: Stop, run deletion and package
    removal all end the runs first and list the computers afterwards.
  - **Listing sees every write**: `listComputers` reads through the serialized tail. A `create` whose check passed
    before its run ended has written its record by the time any remover that waited for the run's end lists, so it is
    found and removed by the claim (the next bullets). No third case exists: checked-and-written, or refused.
  - **`isRunActive`**: true while the run that called the tool can still act. For an agent run, `AgentRunManager`
    holds it (`hasActiveRun`); for a team member run, it is true only while its team run is active. Implementation
    verifies where member runs are registered and covers a member's refused `create` after its team ended.
  - **Ready**: `starting → ready` only. In the same serialized step the record is written and `ready` is announced.
    If the record is no longer `starting` (another owner claimed its removal) or is gone, the transition does not
    happen, nothing is announced, and `create` fails with `COMPUTER_REMOVED_WHILE_STARTING` ("The computer was removed
    while it started: its application was stopped or removed it.").
  - **Removal claim**: `starting | ready → removing`, returning the state it replaced. The caller that wins the claim
    owns the removal (container, peer, record, folders); a caller that finds the record already `removing` or gone does
    nothing (no second removal, no second announcement).
  - **Removed**: after the record is deleted, `removed(reason)` is announced **iff the claimed state was `ready`**. So the
    fact "ready was announced" lives in one place: the persisted `state` (`ready` ⇔ announced), at runtime and at the
    start sweep alike. No in-memory set.
  - **Removing a `starting` computer** (Stop, package removal, backend `remove`): removed at once, not waited for; no
    event (it never was ready); its folders are kept like every removal by another owner (REQ-010; they hold nothing yet).
    The in-flight `create` then ends with `COMPUTER_REMOVED_WHILE_STARTING` at its next step (the ready compare-and-set,
    or any `update` that finds the record `removing` or gone) and runs **no** clean-up, because the claimer owns it.
  - **Failed start clean-up** (the start itself failed): a removal claim with reason `start_failed`; the claimed state
    is `starting`, so by the rule above it is never announced. If the claim finds the record already `removing` or gone,
    the failure is reported as `COMPUTER_REMOVED_WHILE_STARTING` and nothing more is done.
  - **Crash between the ready write and the relay's journal append**: the record says `ready`, the backend never got
    `COMPUTER_READY`; at the next start it gets `COMPUTER_REMOVED` (`node_restarted`) for a computer it never saw
    ready. The order (write, then announce) is chosen so that the opposite, a `ready` with no `removed`, cannot happen;
    the developer docs say a `removed` event may name a computer the backend did not see ready.
  - A computer with AutoByteus removed while it pairs: the remover removes the peer it finds; a pairing that completes
    after that leaves a `computer`-marked peer whose container is gone, which the next start sweep removes (739,
    `sweepAtStart`). Accepted: no new behavior, no event involved.

### Examples

```json
GET …/computers → { "computers": [
  { "computerId": "cmp_3f9a1c2b7d", "state": "ready", "kind": "plain",
    "agentRunId": "run_7c1", "bindingId": "bnd_42" } ] }
```

```json
{ "family": "COMPUTER_REMOVED", "applicationId": "app_jobs", "binding": { "bindingId": "bnd_42", "…": "…" },
  "producer": { "agentRunId": "run_7c1", "displayName": "Applicant" },
  "payload": { "computerId": "cmp_3f9a1c2b7d", "kind": "plain", "reason": "idle" } }
```

Edge examples: a user's own run's computer → absent from every application's list, no event; a team member's computer →
`agentRunId` is the member run, `producer.displayName` the member's name; after Stop → `reason: "application_stopped"`,
delivered at the next Enter; after a node crash → at the next start `reason: "node_restarted"`.

### Data Contract Validation

| Use Case | Flow Step (Refusals Included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Page lists | manager projection, lookup rows | — | Yes |
| UC-001 | Team member created it | lookup row of member run | — | Yes (lookup covers members) |
| UC-002/003 | Page opens desktop stream for a listed ready computer | ownership, `desktopTarget` | — | Yes |
| UC-002/003 | Starting / removed / another application's / unknown computer | same | — | Yes: 4404 for all four |
| UC-003 | Control input | — | `lastUsedAt` (739) | Yes |
| UC-004 | Agent's computer becomes ready | announcement, lookup, binding | journal event | Yes |
| UC-004 | Backend down | journal | delivery later | Yes (existing) |
| UC-005 | Each of five reasons | announcement with reason, lookup, binding | journal event | Yes |
| UC-005 | Start never finished, or removed while starting | claimed state `starting` | — | Yes: no event (lifecycle rule) |
| UC-005 | After the binding ended | lookup keeps ended bindings | journal | Yes |
| UC-006 | Backend lists / removes own | projection, lookup | removal | Yes |
| UC-006 | Removes another's / unknown | lookup | — | Yes: `COMPUTER_NOT_FOUND` |
| UC-007 | Stop | lookup | removals, events held | Yes |
| UC-007 | Package removal | lookup (rows survive removal) | removals; no events | Yes |
| UC-008 | Standalone page list / backend call | — | — | Yes: `COMPUTERS_NEED_STUDIO` |
| UC-009 | Application B asks for A's computer, page or backend | lookup | — | Yes: same answers as unknown |
| QR-002 | Page with SDK 0.1.2 | bootstrap unchanged | — | Yes |

- Checks run: the prototype (Architecture Investigation Evidence) against the real image and noVNC, with C1 and C3;
  representative computer records are 739's (`createdByRunId` present on every record, `computer-records-store.ts:44-81`
  rejects a record without it). Run lookup coverage of member runs is code-verified (`collectBindingRunIds`).
- Contract changes caused by validation: the screen view moved to a separate SDK entry (bundle size, devkit has no code
  splitting); the WebSocket base comes from the agent-communication URL, because Studio's REST and WebSocket page bases
  differ (`/rest…` vs `/ws…`).

## Persisted Data / State Transition Decision (Mandatory)

- Stored subjects: `computers/computers.json` (unchanged shape); the application event journal (new `family` values in a
  `TEXT` column, new JSON payload shapes).
- Decision: `Not Affected` for computer records; `Directly Usable — No Migration` for the journal (old rows keep their
  families; new rows add values the current code reads).
- Rationale: no field added, renamed or re-meant; ownership is derived, not stored.

## Data-Flow Spine Inventory

| Spine ID | Scope | Behavior | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-002 | Page `computers.list()` | Page receives its computers | `StudioApplicationComputerService` | UC-001, UC-009 |
| DS-002 | Primary | BEH-002 | Page `showComputerScreen` | Screen shown/operated in the page | Page desktop route (sequence), service (authority) | UC-002, UC-003, UC-009 |
| DS-003 | Return/Event | BEH-003 | Agent's computer becomes ready | Backend `computerReady` runs | `ApplicationComputerEventRelay` | UC-004 |
| DS-004 | Return/Event | BEH-003/004 | Any removal | Backend `computerRemoved` runs | `ComputerManager` (removal), relay (event) | UC-005 |
| DS-005 | Primary | BEH-003 | Backend `context.computers.list/remove` | Result to the handler | `StudioApplicationComputerService` | UC-006, UC-009 |
| DS-006 | Primary | BEH-005 | Studio Stop | Computers removed, events held | `ApplicationRunControlService` | UC-007 |
| DS-007 | Primary | BEH-005 | Package removal | Computers removed, no events | `ApplicationCatalogTransitionService` | UC-007 |
| DS-008 | Primary | BEH-006 | Standalone page/backend call | "Computers need AutoByteus Studio" | `StandaloneApplicationComputerService` | UC-008 |
| DS-009 | Bounded Local | BEH-004 | Studio composition | Start sweep announced after the relay subscribed | Studio composition root | Node-restart events |
| DS-010 | Bounded Local | BEH-004 | Announcement received | Event journaled after startup recovery | Relay | Ordering and failures |
| DS-011 | Primary | BEH-005 | Backend `agentExecution.delete(bindingId)` (autobyteus-80) | The binding's computers removed before its ownership rows go; no event | 80's `deleteRunBinding` (sequence), service (which computers) | UC-007 (SR-004) |

## Primary Execution Spine(s)

- DS-001: `Page (SDK computers.list) → Node access gate + page token hook → Page computers REST route → StudioApplicationComputerService.list(applicationId) → ComputerManager.listComputers() + run lookup → { computers }`
- DS-002: `Page (showComputerScreen → noVNC) → Node access gate + page token hook → Page desktop WebSocket route → StudioApplicationComputerService.desktopOf(applicationId, computerId) → ApplicationComputerDesktop { target, noteControlInput } → DesktopViewers.admit → DesktopStream ⇄ computer's screen port`; Control input: `DesktopStream.onInput → ApplicationComputerDesktop.noteControlInput → ComputerManager.noteControlInput`
- DS-005: `Backend handler (context.computers) → worker capability IPC → ApplicationEngineContextCapabilityHandler (binds applicationId) → StudioApplicationComputerService.list / remove → ComputerManager.remove(computerId, "removed_by_application")` → DS-004
- DS-006: `Studio Stop → ApplicationBackendGatewayService.stopApplication → ApplicationRunControlService.stop: mark → hold events → drain tools → end bindings → ApplicationComputerService.removeAll(applicationId, "application_stopped") → stop worker` (each removal → DS-004; the event waits in the held journal until Enter)
- DS-007: `Package remove → ApplicationCatalogTransitionService (commit) → forgetGoneApplications → ApplicationComputerService.removeAll(applicationId, "application_removed") → ComputerManager.remove` (DS-004 without an event)
- DS-008: `Page (SDK computers.list) → standalone REST /_autobyteus/computers → StandaloneApplicationComputerService.list → COMPUTERS_NEED_STUDIO → SDK ApplicationComputersError`; backend: `context.computers → IPC → capability handler → StandaloneApplicationComputerService → COMPUTERS_NEED_STUDIO`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The page asks the node under its own page path; the gate checks the owner and the hook checks the page token; the service takes every computer the manager lists and keeps those whose creating run the lookup assigns to this application | page, page route, service, manager, lookup | Service | Projection to `ApplicationComputer` |
| DS-002 | The page's screen view opens the desktop stream; the route parses the query, asks the service for this application's ready computer's screen, admits the stream in the node's one viewer count and starts it; Control input marks use | page, route, service, viewers, stream | Route sequences; service decides access | Close codes, input filter |
| DS-003 | The manager announces "ready"; the relay waits for startup recovery, finds the owning application and binding, builds the producer and journals `COMPUTER_READY`; dispatch delivers it at least once | manager, relay, service.ownerOf, ingress, dispatch, worker | Relay | Startup gate |
| DS-004 | Whichever trigger removes a computer, the manager's one removal path deletes it and announces "removed" with the reason; the relay journals `COMPUTER_REMOVED` unless the reason is `application_removed` | trigger, manager, relay, ingress | Manager (removal), relay (event) | Reason vocabulary |
| DS-005 | The backend asks through the context; the host binds the application; the service lists, or checks ownership and removes | handler, IPC, capability handler, service, manager | Service | Error mapping |
| DS-006 | Stop, after ending the bindings, removes the application's computers, then stops the worker; events are already held | run control, service, manager | Run control | — |
| DS-007 | After a committed removal, the gone application's computers are removed with an internal reason; no event (nobody receives it) | catalog transition, service, manager | Catalog transition | — |
| DS-008 | A standalone host has no computers; its service answers every request with one refusal | standalone route/IPC, standalone service | Standalone service | — |
| DS-011 | The backend deletes one of its bindings: 80's delete ends it and removes its runs; then (SR-004) it asks the service to remove the binding's computers with `run_deleted`, which the relay does not report; only when none failed does it delete the binding's lookup rows and the binding | delete (host service), service, manager | `deleteRunBinding` sequences; service decides which; manager removes | Failure keeps rows for a repeated delete |

## Spine Validation Per Use Case (the founder's request)

Each use case walked through every spine that acts on its subject, including the timer spines no caller starts (the
idle sweep, the start sweep) and the Stop/removal sequences:

| Use Case | Spines Walked | Walk | Result |
| --- | --- | --- | --- |
| UC-001 list | DS-001; idle (DS-004); start (DS-009) | List shows `starting` then `ready`; after idle removal or a restart the computer is no longer listed | Works |
| UC-002 view | DS-002; idle | Watching is not use (REQ-012): a watched but unused computer is removed after 30 min; the stream ends 4502 → `removed` | Works as approved |
| UC-003 control | DS-002; idle | Control input → `noteControlInput` (throttled write) keeps it | Works |
| UC-004 ready | DS-003, DS-010; Stop | Ready → journaled → delivered; backend not running → delivered when dispatched (existing); a stopped application's agents cannot create one (Stop ended its runs) | Works |
| UC-005 removed | DS-004 × five reasons; DS-009 | Agent destroy, idle sweep, backend removal, Stop, node start: each goes through `removeRecord(reason)` and is announced once; a start that never reached ready announces nothing | Works after one fix: the start sweep used to run before any listener existed → moved behind the relay subscription (DS-009) |
| UC-005 after binding ended | DS-004 | The lookup keeps ended bindings' rows (SR-008), so `ownerOf` still answers | Works |
| UC-006 list/remove | DS-005 → DS-004 | Remove of its own → event `removed_by_application`; another's or unknown → `COMPUTER_NOT_FOUND` before any removal | Works |
| UC-007 / UC-006 with a `starting` computer | DS-006, DS-007, DS-005 → lifecycle rule | Stop, package removal or backend remove while the agent's `create` runs. Recorded already: the remover claims `starting → removing` and removes it; no event; the `create` ends `COMPUTER_REMOVED_WHILE_STARTING` with no second removal; the ready compare-and-set cannot revive it. Not yet recorded (still preparing) when Stop ended the run: the record-write check refuses it with `COMPUTER_RUN_ENDED`; nothing is written. (Backend `remove` names a listed computer, so only the first case applies to it.) | Works after SR-003 (AR-001) and SR-005 (AR-006) |
| UC-007 run deleted (SR-004) | DS-011 → DS-004 → lifecycle rule | Backend deletes a binding whose agent has a ready and a starting computer: binding ended, run removed, both computers claimed and removed with `run_deleted` (the starting one's `create` ends `COMPUTER_REMOVED_WHILE_STARTING`), no event; a `create` still preparing when the run ended is refused at its record write with `COMPUTER_RUN_ENDED` (SR-005), so none appears after the lookup rows go; then lookup rows and binding deleted; one removal fails → the delete rejects, rows and binding kept, a repeated delete finishes; an ended (not deleted) binding keeps its computers and owner | Works after SR-004; before it, the base refresh made the computers ownerless (IMP-13) |
| UC-007 Stop | DS-006 → DS-004 | Bindings end first (agents stop using them), then computers go; events held by the stop and delivered at Enter; a failed removal joins `lastFailure`, Try again repeats | Works |
| UC-007 package removal | DS-007 → DS-004 | Runs after the committed transition; the lookup rows survive removal, so the gone application's computers are found; no event (`application_removed`) | Works |
| UC-007 reload/update keeping the app | — | No removal (only gone applications) | Works |
| UC-008 standalone | DS-008 | Page list and backend calls refused; agent tool keeps 739's refusal | Works |
| UC-009 isolation | DS-001, DS-002, DS-005, DS-003/004 | Every entry derives the application from the page path or host binding, never from input; `ownerOf` compares; events go only to the owner's journal | Works |

Found and fixed during the walk: the start-sweep ordering (DS-009), the duplicated close codes (O-12), the duplicated
record projection (O-13). Found and left (pre-existing in 739, not changed by this design): the start sweep's
label-based clean-up removes every container of this node, so a computer created while that sweep still runs would be
removed too → FU-752-03.

## Spine Actors / Main-Line Nodes

Page (SDK), node access gate and page token hook (existing), page computers REST route, page desktop WebSocket route,
`StudioApplicationComputerService`, `ComputerManager`, run lookup store (existing), `DesktopViewers`/`DesktopStream`
(existing), `ApplicationComputerEventRelay`, `ApplicationExecutionEventIngressService` (existing), dispatch and worker
(existing), `ApplicationEngineContextCapabilityHandler` (existing), `ApplicationRunControlService` (existing),
`ApplicationCatalogTransitionService` (existing), `StandaloneApplicationComputerService`.

## Ownership Map

| Node | Owns |
| --- | --- |
| `ComputerManager` | Computer lifecycle, records, the creating run, run-caller authorization, every removal and its reason, use/idle, the `ready`/`removed` announcements and their rule (removed only after ready) |
| `StudioApplicationComputerService` | The application ↔ computer relation (`ownerOf`, the only place it is derived) and every application-scoped operation: list, desktop stream access, remove, removeAll |
| `ApplicationComputerEventRelay` | Translating announcements into application events: waiting for startup recovery, owner and binding lookup through the service, producer, family/payload, the "no event for `application_removed`" rule |
| `StandaloneApplicationComputerService` | The standalone refusal |
| Page computers REST route | Thin entry (parse, call, serialize) |
| Page desktop WebSocket route | Stream sequence: parse query → access → admit → start; close codes |
| Run lookup store | Which application and binding a run belongs to (existing) |
| Ingress, journal, dispatch | Durable at-least-once delivery (existing) |
| Run control | Stop's sequence, now with the removal step |
| Catalog transition | Gone-application clean-up, now with computers |
| SDK `application-page-base-urls.ts` | The page base derivation (C3) |
| SDK computers client / screen view | Page-side list and noVNC session, mode switch, end reasons |

## Ownership Validation (the founder's request)

Each fact or decision, its one owner, and the check that nobody else owns it:

| # | Fact / Decision | Single Owner | Other Places That Could Overlap | Result |
| --- | --- | --- | --- | --- |
| O-1 | A computer's state, record and creating run | `ComputerManager` | Service reads them only through `listComputers`/`desktopTarget`; no copy stored | No overlap |
| O-2 | Which run may act on a computer (agents) | `ComputerManager.requireOwned` | The application side never authorizes runs | No overlap |
| O-3 | Which application and binding a run belongs to | Run lookup store (written by binding launch/observer) | Service reads it; nobody else derives it | No overlap |
| O-4 | Which application a computer belongs to | `StudioApplicationComputerService.ownerOf` (derived O-1 × O-3) | Relay, routes, capability handler, run control and catalog transition all call the service; none reads the lookup for computers | No overlap; not stored, so no second copy |
| O-5 | Who may stream a computer's screen | Studio route: node owner gate (739). Page route: owner gate + page token hook (which page) + `ownerOf` (which application). | Two routes, one capability: compared — both need the owner credential and a `ready` computer; the page route adds the page and application checks; both use the same `desktopTarget`, `DesktopViewers` count, `DesktopStream`, input filter and close codes | Deliberate: two entry forms, gates compared, no rule duplicated |
| O-6 | The node's stream limit | `DesktopViewers` (one instance for node desktop, Studio and pages) | — | No overlap |
| O-7 | Use and idle removal | `ComputerManager` (`noteControlInput`, idle sweep) | Page Control input reaches it through the screen object; the service does not keep use | No overlap |
| O-8 | Removal, its reason, and the fact "ready was announced" | `ComputerManager`: one removal claim (`starting \| ready → removing`) decides who removes; the persisted `state` is the only record of "ready announced" (AR-001) | Service, run control, catalog transition, sweeps and the failed-start path only ask for removal; the in-flight `create` never removes a record another owner claimed | No overlap (two removers of one computer: the claim makes one owner) |
| O-9 | Event shape, producer, family | Relay | Run observer owns run events only | No overlap |
| O-10 | Durable delivery | Ingress/journal/dispatch (existing) | Relay only appends | No overlap |
| O-11 | When an application's computers go on Stop / removal | Run control / catalog transition (their sequences) | Service performs, does not decide when | No overlap |
| O-12 | Close codes of a computer's desktop stream | Shared `api/websocket/computer-desktop-closes.ts` (beside its two routes; `desktop-streams/` stays free of computers, as in 739) | Today route-local in `computer-desktop.ts` → **deduplicated**: both routes import it | Fixed |
| O-13 | Record → summary projection | `ComputerManager.listComputers` | `listForRun` today projects records itself → **deduplicated**: `listForRun` filters `listComputers` | Fixed |
| O-14 | Page URLs | SDK `application-page-base-urls.ts` | Host builders (web, standalone) own the base; the SDK owns only the derivation | No overlap |
| O-15 | Standalone answer | `StandaloneApplicationComputerService` | Standalone REST route and capability handler only forward | No overlap |
| O-16 | Host selection (Studio vs standalone computers) | Each composition root passes its service to the runtime | Runtime does not branch on host | No overlap |
| O-17 | When a deleted binding's computers go, and when its ownership rows may go (SR-004) | 80's `deleteRunBinding` (its sequence: end, remove runs, **remove computers**, delete lookup rows, delete binding) | Service performs (which computers, via `ownerOf`), manager removes; the lookup store keeps no knowledge of computers | No overlap: the delete stays the one owner of its order, as Stop is for O-11; the rule "rows go only after the computers" is written in the delete's doc comment and the `ownerOf` comment |

Two overlaps were found and removed (O-12, O-13). No fact is stored twice.

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| Page computers REST route | Service | Transport | Filtering, ownership |
| Standalone `/_autobyteus/computers` route | Standalone service | Transport | The refusal text |
| Capability handler `computers` branch | Service | IPC boundary binding `applicationId` | Ownership |
| SDK `computers.list` | Server | Typed client | Filtering |

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `COMPUTER_DESKTOP_CLOSES`, `INVALID_REQUEST`, `UNAVAILABLE`, `TOO_MANY_VIEWERS` constants in `api/websocket/computer-desktop.ts:11-17` | A second route needs the same set | `src/api/websocket/computer-desktop-closes.ts` | Values unchanged |
| `void manager.sweepAtStart().then(() => manager.startIdleSweep())` in `computer-composition.ts:47` | The start must follow the application side's subscription (DS-009) | `computers.start()` called by `build-studio-server.ts` after the application runtime is built | — |
| Record projection inside `listForRun` (`computer-manager.ts:217-223`) | One projection | `listComputers()` | Result unchanged |

## Return Or Event Spine(s)

- DS-003: `ComputerManager.start → state ready → announce ready(computer) → ApplicationComputerEventRelay → await startup recovery → StudioApplicationComputerService.ownerOf → binding store → ingress.appendComputerEvent(COMPUTER_READY) → journal → dispatch → engine worker → backend computerReady`
- DS-004: `destroy_computer | idle sweep | start sweep | service.remove | service.removeAll → ComputerManager.removeRecord(record, reason) → record deleted → announce removed(computer, reason) → relay → (reason ≠ application_removed) → ownerOf → binding → ingress.appendComputerEvent(COMPUTER_REMOVED) → journal → dispatch → worker → backend computerRemoved`

## Bounded Local / Internal Spines

- DS-009 (parent: Studio composition root): `composeComputers (no start) → … → build application runtime (relay subscribes to manager announcements) → computers.start(): sweepAtStart → announce removed(node_restarted) for records that were ready → startIdleSweep`. Why: before this change the sweep ran before any listener existed; the order is visible in one place.
- DS-010 (parent: relay): `announcement → await orchestration startup gate (recovery done; app storage readable) → ownerOf → null: stop (user's computer) → reason application_removed: stop → binding record → producer → append → enqueue`. A failure logs one warning with the computer and reason and never reaches the manager (the manager's removal never waits on applications).

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| Record → `ApplicationComputer` projection | DS-001, DS-005 | Service | Fields of C1 | One shape | Duplicated in routes |
| Producer from binding | DS-003, DS-004 | Relay | `{agentRunId, displayName}` from members | Event shape | — |
| Close codes | DS-002 | Both desktop routes | Codes and reasons | One set | Drift between routes |
| Page base derivation | DS-001, DS-002 | SDK clients | C3 | One rule | Copies in each client |
| noVNC session | DS-002 | Screen view | RFB lifecycle, scaling, view-only | Page side | — |

## Ownership Boundaries

- `ComputerManager` is the authoritative boundary for computers. The application side uses `listComputers`,
  `desktopTarget`, `noteControlInput`, `remove(computerId, reason)` and `onLifecycle(listener)`; it never reads the records
  store, Docker or the 739 process binding.
- `ApplicationComputerService` (interface; Studio and standalone implementations) is the authoritative boundary for
  applications. Routes, capability handler, run control and catalog transition depend only on it, never on the manager.
- The relay depends on the service (`ownerOf`) and the ingress; not on the lookup store directly.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `ComputerManager` | Records store, Docker, pairing, idle | Tools (739), Studio routes (739), `StudioApplicationComputerService`, composition root | Application code reading `computers.json` or Docker | Add a manager method |
| `ApplicationComputerService` | Manager, run lookup, binding store | Page routes, capability handler, run control, catalog transition, relay (`ownerOf` only) | A page route or the capability handler calling the manager or the lookup | Add a service method |

## Dependency Rules

- Allowed: `application-computers → computers` (manager), `application-computers → application-orchestration` (lookup,
  binding store, ingress, startup gate), routes/engine/run-control/catalog → `application-computers`.
- Forbidden: `computers → application-*` (the manager only announces to listeners); routes → manager for application
  pages; relay → lookup store directly.
- How owners get collaborators: `StudioApplicationComputerService` and the relay are built inside
  `buildApplicationPlatformRuntime` from a new input `computers: ApplicationComputersHost` — a discriminated value the
  composition root passes: `{ kind: "studio", manager }` (Studio) or `{ kind: "standalone" }` (standalone host). The
  runtime builds the matching service; run control, catalog transition, the capability handler and the page routes
  receive the service through their constructors/registration inputs. The relay subscribes with
  `manager.onLifecycle(relay)` in the same build (a notification listener, Principle 16 "where it bends").
- Process-wide bindings added or used: `None`.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `ApplicationComputerService.list(applicationId)` | An application's computers | List | `applicationId` from the page path or host binding | |
| `.desktopOf(applicationId, computerId)` → `ApplicationComputerDesktop \| null` (`{ target: DesktopTarget; noteControlInput(): void }`) | One application's ready computer | Stream access | compound | `null` = not available to this application (4404) |
| `.remove(applicationId, computerId)` | One application's computer | Removal | compound | `COMPUTER_NOT_FOUND` |
| `.removeAll(applicationId, reason)` | All of an application's computers | Stop/removal | `applicationId` + reason | Never throws for one computer; returns failures |
| `.removeBindingComputers(applicationId, bindingId)` (SR-004) | One binding's computers (its run and, for a team, member runs) | Run deletion, reason `run_deleted` | `applicationId` + `bindingId` | Same failure shape as `removeAll`; standalone returns `[]` |
| `.ownerOf(computer)` (Studio only) | A computer | Ownership | `{computerId, createdByRunId}` | `{applicationId, bindingId} \| null` |
| `ComputerManager.listComputers()` | All computers | Projection | — | `starting`/`ready` only |
| `ComputerManager.remove(computerId, reason)` | One computer | Removal with reason, through the removal claim | `computerId` | Already `removing` or gone: no-op (the claimer owns it) |
| `ComputerManager.onLifecycle(listener)` | Announcements | Notification | — | One listener in Studio |
| `ComputerManager.start()` | Sweeps | Start sweep then idle sweep | — | Replaces the call in `composeComputers` |

The `ApplicationComputerService` interface has two implementations chosen by host (a real boundary), so it is not an
empty indirection.

## Interface Boundary Check

| Interface | Singular | Explicit Identity | Ambiguous Selector | Action |
| --- | --- | --- | --- | --- |
| Service methods | Yes | Yes (compound) | Low | — |
| Manager additions | Yes | Yes | Low | — |
| Page routes | Yes | Yes (path) | Low | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same Everywhere | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Application's computer list item | `ApplicationComputer` | Yes | Yes | Low | Glossary |
| Studio/standalone owners | `StudioApplicationComputerService`, `StandaloneApplicationComputerService` | Yes | Yes | Low | — |
| Event relay | `ApplicationComputerEventRelay` | Yes | Yes | Low | — |
| Screen vs desktop stream | see Terminology | Yes | Yes (two aspects) | Medium | Glossary entry |
| Removal reason | `reason` (as run events' `payload.reason`) | Yes | Yes | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Area | Decision | Why |
| --- | --- | --- | --- |
| Screen relay | `desktop-streams/` | Reuse | Same stream |
| Stream limit | `DesktopViewers` | Reuse | One count |
| Durable events | ingress/journal/dispatch | Extend | New families |
| Backend capability | engine capability IPC | Extend | Same path as others |
| Ownership of runs | run lookup | Reuse | Covers members |
| Page routes | page plugins | Extend | Token hook |
| Application ↔ computer | — | Create New `application-computers/` | No area owns it; `computers/` must not depend on applications, `application-orchestration/` owns runs and bindings, not computers |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `autobyteus-server-ts/src/computers/` | Lifecycle, announcements, reason | DS-003, DS-004, DS-009 | Extend |
| `autobyteus-server-ts/src/application-computers/` | Relation, application operations, relay, standalone answer | DS-001–008, DS-010 | Create New |
| `autobyteus-server-ts/src/desktop-streams/` | Close codes (shared) | DS-002 | Extend |
| `autobyteus-server-ts/src/api/` | Page routes, standalone route, permissions | DS-001, DS-002, DS-008 | Extend |
| `application-engine/`, `application-orchestration/` | Capability, handler map, ingress method, Stop step, removal step | DS-003–007 | Extend |
| `autobyteus-application-sdk-contracts/` | C1, C2, C5 types; families; keys | all | Extend |
| `autobyteus-application-frontend-sdk/` | C3, C4 | DS-001, DS-002 | Extend |
| `applications/computer-desk/` | Demo | all | Create New |

## Final File Responsibility Mapping

| File | Owner | Concern |
| --- | --- | --- |
| `autobyteus-server-ts/src/computers/computer-manager.ts` (modify) | `ComputerManager` | `listComputers`, `remove(id, reason)`, `onLifecycle`, `start()`; the lifecycle rule (AR-001): ready compare-and-set from `starting` with the `ready` announcement in the same serialized step, removal claim (`starting \| ready → removing`, returns the claimed state; loser does nothing), `removed` announced iff the claimed state was `ready`, `create`'s failure path claims with `start_failed` and ends with `COMPUTER_REMOVED_WHILE_STARTING` when another owner claimed first; `listForRun` via `listComputers` ; SR-005: the record-write step checks `deps.isRunActive(caller.runId)` (refusal `COMPUTER_RUN_ENDED`), and `listComputers` reads through the serialized tail |
| `autobyteus-server-ts/src/computers/computer-refusal.ts` (modify) | `ComputerManager` | New code `COMPUTER_REMOVED_WHILE_STARTING` (tool result `error.code`; data-contract §1.4 of 739 gains it in `computers.md`) |
| `autobyteus-server-ts/src/computers/computer-refusal.ts` (modify, SR-005) | `ComputerManager` | New code `COMPUTER_RUN_ENDED` (tool result `error.code`; listed in `computers.md` with the 739 codes) |
| `autobyteus-server-ts/src/computers/computer-lifecycle.ts` (new) | `ComputerManager` | `ComputerSummary`, `ComputerRemovalReason` (+ `run_deleted`, internal, SR-004), `ComputerLifecycleListener` types |
| `autobyteus-server-ts/src/compositions/computer-composition.ts` (modify) | composition | No start sweep; returns manager; injects `isRunActive(runId)` (SR-005: agent runs through `AgentRunManager.hasActiveRun`; team member runs as the lifecycle rule says) |
| `autobyteus-server-ts/src/compositions/build-studio-server.ts` (modify) | composition root | Pass `{kind:"studio", manager}` to the runtime; `computers.start()` after the runtime is built; page routes get the service |
| `autobyteus-server-ts/src/standalone-application-host/start-standalone-application-host.ts` (modify) | composition root | Pass `{kind:"standalone"}` |
| `autobyteus-server-ts/src/application-computers/application-computer-service.ts` (new) | interface | `ApplicationComputerService`, `ApplicationComputersHost` |
| `autobyteus-server-ts/src/application-computers/studio-application-computer-service.ts` (new) | Studio service | O-4, list, desktopOf, remove, removeAll, removeBindingComputers (SR-004; the `ownerOf` comment states the lookup rows go only after the binding's computers) |
| `autobyteus-server-ts/src/application-computers/standalone-application-computer-service.ts` (new) | Standalone service | Refusal; `removeAll` and `removeBindingComputers` return `[]` (a standalone delete is not refused) |
| `autobyteus-server-ts/src/application-computers/application-computer-event-relay.ts` (new) | Relay | DS-003/004/010 |
| `autobyteus-server-ts/src/application-computers/application-computer-refusal.ts` (new) | Service | `COMPUTERS_NEED_STUDIO`, `COMPUTER_NOT_FOUND` error type |
| `autobyteus-server-ts/src/application-platform/runtime/build-application-platform-runtime.ts`, `create-application-orchestration-services.ts`, `application-platform-runtime-contracts.ts` (modify) | runtime build | Input, service and relay construction; pass service to run control, catalog transition, engine launcher; expose it for routes |
| `autobyteus-server-ts/src/application-orchestration/services/application-execution-event-ingress-service.ts` (modify) | ingress | `appendComputerEvent` |
| `autobyteus-server-ts/src/application-orchestration/domain/models.ts` (modify) | models | Payload union |
| `autobyteus-server-ts/src/application-orchestration/services/application-run-control-service.ts` (modify) | run control | Removal step |
| `autobyteus-server-ts/src/application-orchestration/services/application-orchestration-host-service.ts` (modify, SR-004) | 80's binding deletion | `deleteRunBinding` gains one step after the run removal succeeded and before `deleteBindingLookups`: `computers.removeBindingComputers(applicationId, bindingId)`; failures throw ("The run's computers could not be removed: …"), leaving the lookup rows and binding; new dependency `computers: Pick<ApplicationComputerService, "removeBindingComputers">`, passed in `create-application-orchestration-services.ts` from the runtime's service (built before it, as for run control); its doc comment names the step |
| `autobyteus-server-ts/src/application-orchestration/services/application-catalog-transition-service.ts` (modify) | catalog | Removal for gone apps |
| `autobyteus-server-ts/src/application-engine/runtime/protocol.ts`, `services/application-engine-context-capability-handler.ts`, `services/application-engine-launcher.ts`, `worker/application-handler-context-factory.ts`, `worker/application-backend-host.ts`, `worker/application-backend-definition-loader.ts` (modify) | engine | IPC, handler, context, handler maps |
| `autobyteus-server-ts/src/api/websocket/computer-desktop-closes.ts` (new) | both computer desktop routes | Close codes and reasons |
| `autobyteus-server-ts/src/api/websocket/computer-desktop.ts` (modify) | Studio route | Import closes |
| `autobyteus-server-ts/src/api/rest/application-pages.ts`, `api/rest/application-page-computers.ts` (new) | page REST | List route |
| `autobyteus-server-ts/src/api/websocket/application-pages.ts`, `api/websocket/application-page-computer-desktop.ts` (new), `api/websocket/index.ts` (modify) | page WS | Desktop stream route. `registerApplicationPageWebsocketRoutes` gains `viewers: DesktopViewers` (the same instance `index.ts` gives `/ws/node-desktop` and `/ws/computer-desktop`, O-6) and `computers: ApplicationComputerService`; log label `application-computer-desktop`, log fields `{ applicationId, computerId }` (no page token) |
| `autobyteus-server-ts/src/api/security/node-route-permissions.ts` (modify) | gate | Page computer routes owner-only |
| `autobyteus-server-ts/src/standalone-application-host/api/register-standalone-application-rest.ts` (modify) | standalone | `/_autobyteus/computers` |
| `autobyteus-application-sdk-contracts/src/application-computers.ts` (new), `index.ts` (modify) | contracts | C1, C2, C5 |
| `autobyteus-application-frontend-sdk/src/application-page-base-urls.ts` (new) | SDK | C3 |
| `autobyteus-application-frontend-sdk/src/application-computers-client.ts` (new), `application-client.ts`, `application-client-transport.ts`, `create-application-backend-mount-transport.ts` (modify) | SDK | `computers.list` |
| `autobyteus-application-frontend-sdk/src/computer-screen.ts` (new; `package.json` `exports["./computer-screen"]`, dependency `@novnc/novnc` `1.7.0-g7c36fab`) | SDK | Screen view |
| `applications/computer-desk/` (new) | demo | One agent with the computer tools; page: prompt, list, screen with View/Control; backend: records ready/removed events, a query for them, a notification to the page |
| Docs: `docs/custom-application-development.md`, `autobyteus-web/docs/application-bundle-iframe-contract.md`, `autobyteus-server-ts/docs/modules/computers.md`, `…/applications.md` (event families), `node_access_model.md` (NAS rows), SDK READMEs, `GLOSSARY.md` | docs | REQ-014 |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Ownership check | Route → `service.desktopOf(appId, id)` → manager | Route → manager + lookup | One owner of O-4 |
| Removal → event | manager announces; relay journals | manager calls ingress | `computers` must not depend on applications |
| URLs | SDK derives from `backendBaseUrl` | New `transport.computersBaseUrl` | Breaks every published page |
| noVNC | `@…/frontend-sdk/computer-screen` | Import in the main entry | Every page would carry 58 KB |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| New bootstrap transport key plus version negotiation | Cleanest URL delivery | Rejected | C3 derivation (no second path) |
| Bumping `backendDefinitionContractVersion` for the new handler keys | "New capability, new version" | Rejected: every installed application would need a rebuild | Additive keys; the loader already drops unknown keys |

## Change / Refactor Sequence

1. Contracts: `application-computers.ts`, families, handler keys, context type, IPC types.
2. Computers: lifecycle types; manager announcements, `remove(id, reason)`, `listComputers`, `start()`; composition change.
3. Application computers: interface, Studio and standalone services, relay; runtime input and wiring; ingress method;
   handler maps; capability handler; run control and catalog steps.
4. Routes: shared close codes; page REST and WS routes; permissions; standalone route; Studio composition passes the
   manager and calls `computers.start()` after the runtime.
5. Frontend SDK: base URLs, computers client, screen view entry.
6. Demo application; docs and glossary.
7. Tests (TESTING.md): unit per owner (ownership, reasons, announcements, relay ordering, refusals, route gates,
   derivation), API/E2E with the demo and a real computer for AC-001–AC-010. Required lifecycle unit tests (AR-001):
   Stop during start (the `create` ends `COMPUTER_REMOVED_WHILE_STARTING`, no `ready`, no `removed`, one `docker rm`,
   folders kept); backend `remove` during start (same); a ready transition attempted on a `removing` record does not
   write `ready`; two concurrent removals of one computer claim once and announce once; a failed start's clean-up is not
   announced; the start sweep announces `removed(node_restarted)` only for records persisted `ready`. SDK test (AR-002):
   `list()` against an unrouted page path (network failure) throws `COMPUTERS_UNAVAILABLE`; a `409
   COMPUTERS_NEED_STUDIO` throws that code.
   Required record-write tests (SR-005, AR-006): hold a `create` just before its record write (a gated `freePort`),
   end its run by deleting the binding, release it: the `create` is refused `COMPUTER_RUN_ENDED`, no record, no
   container, the deleted binding's lookup rows are gone and no computer is left; the same with Stop; a team member's
   `create` after its team run ended is refused; an active run's `create` is unaffected; a `create` whose record was
   written before the run ended is found by the remover's list (list waits on the serialized tail).
   Required run-deletion tests (SR-004, AC-012): promote the IMP-13 probe into the suite as the regression test (real
   host service, binding, lookup and journal stores, observer, terminal transition, service and relay): delete with a
   ready computer → removed with `run_deleted`, no `COMPUTER_REMOVED` journaled, then lookup rows and binding gone;
   delete with a starting computer → removed, `create` ends `COMPUTER_REMOVED_WHILE_STARTING`; a removal failure → the
   delete rejects, lookup rows and binding kept, a repeated delete finishes; an ended, not deleted binding keeps its
   computer and its events (the probe's control); standalone delete unaffected. API/E2E: AC-012 with the demo and a
   real computer (the backend deletes its run; the page list empties; the node's count drops).
   Docs (SR-004): `agentExecution.delete` in `docs/custom-application-development.md` says it also removes the computers
   the run's agents created, with no `computerRemoved`; `computers.md` lists `run_deleted` among the internal reasons.

## Key Tradeoffs

- Derived ownership vs a stored `applicationId` on computer records: derived keeps one fact owner and needs no record
  change; the lookup already survives binding end and package removal.
- URL derivation vs a bootstrap key: derivation keeps every published application working (QR-002).
- Separate screen-view entry: one more import line for developers; pages without screens stay small.

## Risks

- Relay events for a node restart wait for startup recovery; a failing journal append loses that event (logged). Accepted
  (no speculative retry machinery; DESIGN rule 1).
- One application can use all 4 computers and 4 streams (DEC-007, documented).
- Removal while starting: defined by the lifecycle rule (Data Contract, Identities, relationships, invariants; AR-001).
- Run activity (SR-005) is read at the record write only. A run that ends after that write is covered by the removers'
  claim, not by a second check. Rejected: a check at every later `update`, which would add a second rule for the same fact.
- A later change that deletes lookup rows (a new path beside 80's delete) would again leave computers ownerless. The rule
  is written at both ends (`deleteRunBinding`, `ownerOf`), and the IMP-13 regression test guards the one path today.

## Guidance For Implementation

- Reproduction to start from: `prototype/` (page contract and noVNC in an opaque-origin page). It is evidence, not code
  to ship.
- Experiments: one container at a time, named, removed by exact name; never touch the founder's running nodes
  (`autobyteus-server-0..2`) or the Docker launcher's state.
