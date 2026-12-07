# Design Spec: autobyteus-738 (ios-1515-demo-fixes-738)

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (SR-002: verification conditions only. SR-003: the scan test fix, one test file; size and risk unchanged)
- Approved requirements baseline: `requirements-doc.md` at SR-002, approved by the Solution Designer within the direction (user informed 2026-12-05); DEC-004 approved by the PM on 2026-12-05 with conditions (AC-011, AC-015)
- Behavior-defining supplements: `probe-rerun-guide.md` (SR-001)
- User approval of the design: `Not required` (the Task does not ask for it)
- Design status: `Ready`
- Canonical investigation-notes path: `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-1515-demo-fixes-738/tickets/in-progress/ios-1515-demo-fixes-738/investigation-notes.md`
- Authorities read (2026-12-05): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (repository root, the only one), `TESTING.md` (Test layers, Choosing the path, Cheap gates and whole suites), `autobyteus-ios/README.md`
- Project design-principle conflicts or discrepancies: none

## Current-State Read

- **Demo node (D-4, D-3).** The demo is an in-page stand-in for a node (`autobyteus-web/demo/`), bundled into the iOS app. Its WebSocket routes are in `demo/streams/index.ts`; its GraphQL handlers in `demo/graphql/*`. Since 688 C-6 the client opens a Team's or Org's member on `/ws/agent/:agentRunId?root_kind=…&root_run_id=…` and the open succeeds at the first applied snapshot (`memberAgentStreams.ts` `showMemberStream`, lines 60–85). The demo route (`index.ts`, the `/ws/agent/` route) answers only `agent.run.kind === 'agent'`, so every member open fails. `openAgentStream` (`demo/streams/agentStream.ts`) already serves any `DemoAgent`: `CONNECTED`, `AGENT_STATUS`, `AGENT_STREAM_SNAPSHOT`, its `agent_frame` changes, and a new snapshot on `run_lifecycle` of `agent.run` (which is the root run for a member). The demo's Messages (`demo/world/participantMessages.ts:26–41`, `demo/graphql/collaboration.ts:58–60`) answers `{messages (oldest first), pastParticipants}` and ignores `before`; its own `schema.parse` throws against the strict contract (`collaboration-participant-messages-dtos.ts:49–53`).
- **Run screen under the keyboard (D-1).** Measured (investigation-notes D-1): WebKit zooms the 15 px composer (`AgentUserInputTextArea.vue:404–416` `.composer-text`, `font-size: 0.9375rem`) to 16/15 and keeps it; it also keeps a document scroll after the keyboard closes. The document can scroll because the shell's root is `min-h-screen` (`MobileRemoteAccessShell.vue:2`), 100vh, taller than the visible area with the safe-area insets (`scrollHeight` 874 vs `clientHeight` 778). The run screen is `fixed inset-0 h-[100dvh]` (`MobileRunTargetView.vue:2`). The composer's mention mirror keeps the same metrics (`ComposerMentionMirror.vue:51–56`); the desktop's `ChatMessageInput.vue` uses that mirror too. No native code configures the web view's scroll view.
- **Idle run and a lost node (D-2).** Each shown run (a standalone run, or a member since C-6) has one `AgentRunStream`: an `AgentStreamingService` and its `AgentRunStreamReconnection` (`agentRunStreamReconnection.ts:20–112`), created by `agentRunStore` (standalone, `stores/agentRunStore.ts:288`) or `showMemberStream` (member, `memberAgentStreams.ts:84`). The reconnection listens to `onConnectionChange` (`opened`, `bound`, `lost {retryable}`); an intentional `disconnect()` (a re-synchronisation's `dropConnection`) emits no `lost` (`transport/types.ts:16`, `WebSocketClient.ts:89`); a snapshot gap `reopen()` emits one (`AgentStreamingService.ts:368–374`). The scheduler retries after 1, 2, 4… s (`liveStreamReconnectScheduler.ts:14`). Nothing reactive says "this view's stream is lost". The run header builds its dot and line with `mobileRunSubjectLine` (`utils/mobile/mobileRunSubjectLine.ts`), which has an `unreachable` form already used for a remote run (`MobileRunTargetView.vue:67–76`). A member's stream is keyed by the member's agent run id, the same id as its view's `context.state.runId` (`teamMemberStreams.ts:15–19`; Org: `agentOrgContextsStore.ts:163–166` `getAgentContext(identity.agentRunId)`); a standalone run's by its run id (`agentRunStore.ts:288`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 12 source files and their tests in four existing areas (demo streams, demo Messages, `/mobile` composer and shell, the agent stream reconnection and run header) plus one iOS UI test; no new subsystem.
- Architectural risk: `Low`
- Risk rationale: no change to a real contract, the server, persistence, security or the native app. The demo follows contracts the node already implements. The one shared-code addition (a reactive "stream not reachable" fact written by `AgentRunStreamReconnection`) is additive, its only reader is the phone's run header, and the desktop's behavior does not change. The composer's 16 px applies only under the `/mobile` root through a CSS custom property with the current value as the default.
- Escalation trigger: return a `Design Impact` if (a) the iOS measurement shows the page still shifted after 16 px + scroll restore (ASM-001), (b) a member's stream id differs from its view's `state.runId` anywhere, or (c) the demo member stream needs a change in the client to open.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Node member route | `autobyteus-server-ts/src/api/websocket/agent.ts:90–103` | Root parsed from query; partly/wrongly named → `ERROR AGENT_NOT_FOUND` + close 4004 | Demo refusals (DS-001) | — |
| Node member session | `services/agent-streaming/agent-stream-handler.ts:104–197` | CONNECTED, status, snapshot, follow; any command → `ERROR COMMAND_NOT_ON_MEMBER_STREAM` | Demo answers | — |
| Node error message | `services/agent-streaming/models.ts:92–101` `createErrorMessage` | `{type:'ERROR', payload:{code, message, error_scope:null, error_effect:null, turn_id:null, occurred_at}}` | Demo error shape | — |
| Demo routes, stream | `demo/streams/index.ts`, `agentStream.ts`, `teamStream.ts`, `orgStream.ts` | Member refused; `openAgentStream` already serves any agent; Team/Org streams carry only status/tokens and take the member's commands | DS-001 reuse | — |
| D-1 measurement | investigation-notes D-1 table, `evidence/d1/*` | Zoom 16/15 persists; leftover `scrollY`; page `scrollTo(0,0)` restores | DS-003 | ASM-001 |
| Shell root height | `components/mobile/MobileRemoteAccessShell.vue:2` (`min-h-screen`) | Document taller than its visible area (96 px) | Why a scroll can remain; restore instead of changing the root's height (Key Tradeoffs) | — |
| Stream connection events | `AgentStreamingService.ts:79–84, 164–168, 368–385`; `transport/types.ts:16` | `dropConnection` emits no `lost`; `reopen` emits one | DEC-005 rule holds without flicker | — |
| Reconnection owner | `agentRunStreamReconnection.ts:20–112` | One per shown stream, created/disposed with it, already listens to connection changes | Owner of the new fact (DS-004) | — |
| Reactive stream-state precedent | `stores/teamStreamRecoveryStore.ts` (541) | A Pinia store published by the stream side, read by the views | Reuse the pattern | — |
| Header builder | `utils/mobile/mobileRunSubjectLine.ts`; `MobileRunTargetView.vue:67–82` | `unreachable` form exists | Header reads one more input | — |

## Intended Change

Make the demo serve members' own streams and the current Messages contract, as the node does; add the missing tests (demo source and an iOS demo UI test). On `/mobile`, give text fields 16 px and put the document's scroll back when the keyboard closes. Publish "this run's stream cannot reach its node" from the stream reconnection and show it in the phone's run header.

## Change Scope (Mandatory)

- In scope: UC-001..005.
  - Demo node: `/ws/agent/` member route; Messages answer.
  - `/mobile` web: composer font size on `/mobile`, pairing paste field font, keyboard scroll restore, run header "Not reachable".
  - Shared web streaming: the reconnection publishes the not-reachable fact; a small store holds it.
  - iOS: one demo UI test (no app code).
  - Tests: demo specs, component/unit specs, mobile-shell probe cases.
- Derived consumers: the participant-messages answer is read by the client's `participantMessagesQuery.ts` (unchanged, strict parse) and by the demo's own `participantMessageOf` (reference content, `demo/rest/content.ts:51`): it keeps reading the whole list, not a page (File mapping).
- Deliberately left alone:
  - server, contracts packages, native iOS/Android code: D-1 is a page cause;
  - the shell root's `min-h-screen`: the run list and other screens depend on it; the restore covers every screen;
  - the desktop composer (stays 15 px), desktop run views (no header change);
  - the run list's check-based "Can't reach": a live signal there is a different scope;
  - DESIGN.md, TESTING.md, RELEASE.md: not changed (founder's word needed).
- Follow-ups: `follow-ups.md` FU-738-001 (used one-time pairing links in committed evidence of earlier tickets), FU-738-002 (no iOS 27 simulator runtime on this Mac for the stable build's pre-submission check).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC IDs | Approved Trigger Or Governing Contract | Relevant Existing Behavior And Evidence Reference | Approved Change Or Preserved Outcome | Target Production Path / Spine ID(s) |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001/002 | User, Contract | REQ-001/002/004; AC-001..004 | Tap a Team/Org/member row in the demo; node member-stream contract | Refused by demo route | Member stream served; refusals as the node | DS-001 |
| BEH-003 | User, Contract | REQ-003/004; AC-005 | More → Messages; contract `collaborationParticipantMessagesDtoSchema` | Wrong shape | Contract page | DS-002 |
| BEH-004 | User | REQ-005/006/008; AC-006/007/011 | Focus composer, Send, keyboard closes | Zoom + leftover scroll | No zoom; scroll back | DS-003 |
| BEH-005 | User | REQ-007/008; AC-008..011 | Node goes away while the run is shown | No sign | Header "Not reachable", cleared on rebind | DS-004, DS-005 |
| BEH-006 | Operational | REQ-010; AC-014 | Later pre-submission check | — | Guide | N/A (document) |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `probe-rerun-guide.md` | Re-run the 734 probes | REQ-010, AC-014 | The re-check uses and corrects it | Approved SR-001 |
| `evidence/d1/Ticket738KeyboardDiag.swift.probe-copy`, `Ticket738KeyboardProbe.swift.probe-copy` | Measure zoom/scroll on iOS | AC-006/007 | Implementation's reproduction (Guidance) | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (D-4, D-3, D-1) and a small `Behavior Change` (D-2)
- Current design issue found: `Yes`, local
- Structural triggers:
  - *Several kinds or forms* (Principle 1): the member route serves a Team's and an Org's member; both kinds have their own AC rows (AC-001) and the UI test opens both.
  - *Data contract* (Principle 17): no contract changes; the demo conforms to two existing contracts. Recorded under Data Contract.
  - *Capability-area reuse* (Principle 4): the not-reachable fact reuses the stream reconnection (writer) and the store pattern of 541 (holder); the header reuses `mobileRunSubjectLine`'s form.
  - *Derived data* (Principle 11): the not-reachable fact is derived once, by the reconnection; the header only reads it.
  - *Hidden dependency* (Principle 16): the reconnection reaches the new store through `useAgentRunStreamReachabilityStore()` the way it already reaches `useAgentContextsStore()` (`agentRunStreamReconnection.ts:31`). Pinia is installed before any stream exists (the app's plugin setup), a missing Pinia throws loudly, and the store holds no owner, so no cycle. Kept as the established local form.
  - *Behavior by absence* (Principle 13): ruled out: "Not reachable" is an explicit state set by an explicit rule (DEC-005), not "no event arrived".
  - *Empty indirection*: none added.
- Deliberate deviations: none
- Root cause classification: D-4 `Local Implementation Defect` (the demo route kept the pre-C-6 refusal); D-3 `Local Implementation Defect` (demo not moved to the 565 contract); D-1 `Local Implementation Defect` (composer under WebKit's 16 px threshold, no scroll restore); D-2 `Missing Invariant`-like gap: the stream knew the loss but no view state carried it.
- Refactor needed now: `No`
- Evidence: the owners are correct (demo routes, the demo's Messages builder, composer component, reconnection); each change lands in its owner.
- Design response: local changes in each owner plus one small store.
- Refactor rationale: none needed.
- Intentional deferrals and residual risk: ASM-001 (measured by the implementation), ASM-002 (re-check).

## Terminology

- **Not reachable**: the UI word already used for a run whose node does not answer (`mobileRunSubjectLine`, run list rows). Here: the stream that shows the run lost its connection and its next attempt failed too.
- **Member stream**: a Team's or Org's member's own `/ws/agent/` stream named with its root (688 C-6).
- No new domain word; `GLOSSARY.md` unchanged.

## Legacy Removal Policy (Mandatory)

- Obsolete paths in scope: the demo's `pastParticipants` (content and answer); the member refusal branch of the demo route.
- Compatibility wrappers kept: `None`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

`Not Affected` as a contract: no shape changes. The demo now answers two existing contracts it did not follow:

- **Member stream** (node, `agent.ts:90–103`, `agent-stream-handler.ts:104–197`): request `/ws/agent/<agentRunId>?root_kind=agent_team|agent_org&root_run_id=<rootRunId>`; server messages `CONNECTED {agent_id, session_id}`, `AGENT_STATUS`, `AGENT_STREAM_SNAPSHOT`, then the member's frames; on any client command `ERROR {code:'COMMAND_NOT_ON_MEMBER_STREAM', …}`; refusals `ERROR {code:'AGENT_NOT_FOUND'}` + close 4004 for a partly named root, close 4004 for a root that is not the member's.
- **Participant messages** (`collaborationParticipantMessagesDtoSchema`): example for a Team member with two messages:
  ```json
  {"messages":[
     {"messageId":"m-2","senderAgentRunId":"member","receiverAgentRunId":"lead","content":"My part is done; …","messageType":"direct_message","referenceFiles":[],"createdAt":"2026-03-10T09:03:00.000Z"},
     {"messageId":"m-1","senderAgentRunId":"lead","receiverAgentRunId":"member","content":"… Please take your part.","messageType":"direct_message","referenceFiles":["/…/README.md"],"createdAt":"2026-03-10T09:01:30.000Z"}],
   "counterparts":[],"hasMore":false}
  ```
  With `before = {createdAt: m-2.createdAt, messageId:'m-2'}`: `{"messages":[m-1],"counterparts":[],"hasMore":false}`.

The new reactive fact is in-page state, not a contract: `notReachable: Record<agentRunId, true>`, written only by `AgentRunStreamReconnection`, read only by `MobileRunTargetView`.

### Data Contract Validation

| Use Case / Scenario ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-001 | Client opens member stream, first snapshot commits the open | route, query | CONNECTED, status, snapshot | Yes (demo change) |
| SCN-001 | Send to a member | Team/Org stream (unchanged) | runtime send → member `agent_frame` → member stream | Yes (existing path) |
| SCN-002 | Open Messages, then an earlier page (none in demo) | rootKind, rootRunId, agentRunId, before | page | Yes (demo change) |

- Checks run: none needed; the contracts are the node's, already in use against real nodes (734 real-node walk passed Team and member, and Messages on a real node).
- Contract changes the validation caused: none.

## Persisted Data / State Transition Decision

`Not Affected`: the demo world is in memory; the not-reachable fact is page state.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001/002 | Tap a Team/Org/member row (demo) | Member's conversation shown | `memberAgentStreams` (client) / demo `/ws/agent/` route (node stand-in) | D-4 |
| DS-002 | Primary End-to-End | BEH-003 | More → Messages (demo) | List shown | demo `participantMessages` | D-3 |
| DS-003 | Bounded Local | BEH-004 | Text field focus | Page back in place after keyboard | `/mobile` shell (keyboard scroll restore) | D-1 |
| DS-004 | Return-Event | BEH-005 | Socket lost | Header "Not reachable" | `AgentRunStreamReconnection` | D-2 |
| DS-005 | Return-Event | BEH-005 | Stream bound again | Header shows status | `AgentRunStreamReconnection` | D-2 |

## Primary Execution Spine(s)

- DS-001: `Run list row tap -> useMobileRunOpening -> Team/Org store select -> showMemberStream -> AgentStreamingService.connect(/ws/agent/<member>?root_kind&root_run_id) -> demo transport -> demo /ws/agent/ route (member branch) -> openAgentStream -> AGENT_STREAM_SNAPSHOT -> snapshot applied -> open commits -> MobileRunTargetView`
- DS-002: `Run screen More → Messages -> participantMessagesQuery (GraphQL) -> demo graphql CollaborationParticipantMessages -> participantMessagesOf (page) -> contract parse -> Messages view`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The route reads the optional root. No root: a standalone agent as today. A full root naming a Team (`agent_team`) or Org (`agent_org`) run that holds this agent: the same `openAgentStream`, with commands refused. Anything else: not found | route, member, root run | demo `/ws/agent/` route | node error message builder |
| DS-002 | Builds the participant's whole message list newest first, cuts the page after `before`, sets `hasMore`, `counterparts: []` (every agent of a demo message is in the root's tree) | participant, root | `participantMessages.ts` | contract schema parse |
| DS-003 | At a text field's focus (from no focused text field), note the document's scroll; when the keyboard has closed and no text field is focused, scroll the document back there if it moved | document scroll | keyboard scroll restore composable | `visualViewport` events |
| DS-004 | On a retryable `lost`, count losses since the last `bound`; at the second, mark the run not reachable | stream, run id | `AgentRunStreamReconnection` | reachability store |
| DS-005 | On `bound`, on a non-retryable `lost` (the node answered), and at dispose: clear the mark and the count | stream, run id | `AgentRunStreamReconnection` | reachability store |

## Spine Actors / Main-Line Nodes

DS-001: run list, member stream opener, streaming service, demo route, demo agent stream. DS-002: Messages query, demo handler, demo Messages builder. DS-003: the composable. DS-004/005: the reconnection, the store, the run header.

## Ownership Map

- demo `/ws/agent/` route: which agent and root a request names; refusals. `openAgentStream`: the stream's answers; gains the member flag that refuses commands.
- `participantMessages.ts`: the participant's messages, their order and paging.
- `AgentUserInputTextArea` / `ComposerMentionMirror`: composer metrics (font size from one custom property, default 15 px).
- `MobileRemoteAccessShell`: the `/mobile` root: sets the custom property to 16 px and mounts the keyboard scroll restore once.
- `useMobileKeyboardScrollRestore` (new composable): DS-003.
- `AgentRunStreamReconnection`: the loss count since bound and the not-reachable rule (DEC-005).
- `agentRunStreamReachabilityStore` (new): holds which run ids are not reachable; no logic.
- `MobileRunTargetView`: reads it for its target's `state.runId`.

## Thin Entry Facades / Public Wrappers (If Applicable)

N/A.

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `pastParticipants` in `demo/world/content/messages.ts` (return type and values) and `participantMessages.ts` | Dead after the contract answer: nothing reads it | `counterparts: []` in the answer | Clean cut |
| `if (!agent \|\| agent.run.kind !== 'agent')` member refusal in the demo route | Replaced by the root rule | Member branch | — |

## Return Or Event Spine(s)

- DS-004: `WebSocket close -> AgentStreamingService.handleDisconnect -> notifyConnection(lost, retryable) -> AgentRunStreamReconnection listener -> (count ≥ 2) store.markNotReachable(runId) -> MobileRunTargetView computed -> mobileRunSubjectLine(unreachable) -> header`
- DS-005: `CONNECTED -> markBound -> notifyConnection(bound) -> reconnection listener -> store.clear(runId) -> header status`

## Bounded Local / Internal Spines

- DS-003, parent `useMobileKeyboardScrollRestore`: `focusin on a text field (none focused before) -> remember {scrollX, scrollY} -> … keyboard closes (visualViewport resize back, or focusout to a non-text element) -> no text field focused -> if scroll ≠ remembered: window.scrollTo(remembered) -> forget`. Text field = `input` (text-like types), `textarea`, `[contenteditable]`. Moving focus from one field to another keeps the first remembered position.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Node-shaped error message in the demo | DS-001 | demo route / agent stream | `ERROR` payload as `createErrorMessage` | Same answers as the node | — |
| Reachability store | DS-004/005 | reconnection (writer), header (reader) | Hold the fact reactively | Views need reactivity; the reconnection is a plain class | Logic in the store would split the rule |

## Ownership Boundaries

The demo stays behind the transport: the client is not changed for D-4/D-3. The reconnection is the only writer of the not-reachable fact; views never write it. The composable owns the document scroll only (it does not touch the conversation's own scroll containers or the run screen's layout).

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers That Must Use The Boundary | Forbidden Bypass Shape | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `AgentRunStreamReconnection` | scheduler, loss count | — (it reacts to its service) | A view or store deciding reachability from scheduler state | Extend the reconnection |
| `participantMessagesOf` | ordering/paging | demo GraphQL handler | Handler sorting or paging | Extend the builder |

## Dependency Rules

- Demo code depends on contracts packages and the demo world; never on the web app's stores.
- `agentRunStreamReconnection.ts` may import the new store (as it imports `useAgentContextsStore`). The store imports nothing from streaming.
- `MobileRunTargetView` reads the store; it does not import streaming internals.
- The composable is mounted once by `MobileRemoteAccessShell`; no other component mounts it.
- Process-wide lookups added: the Pinia store hook `useAgentRunStreamReachabilityStore()`, used where the reconnection already uses `useAgentContextsStore()`. Principle 16 conditions: Pinia exists before any stream is created; without it the hook throws; the store holds data only, no owner, so no cycle.

## Interface Boundary Mapping

| Interface / Method | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| demo `/ws/agent/:agentRunId[?root_kind&root_run_id]` | an agent run, standalone or a root's member | Stream it | path id + both or neither query params | As the node |
| `participantMessagesOf(world, rootKind, rootRunId, agentRunId, before)` | a participant of a root | One page | root kind + root id + agent run id + optional cursor | Returns the contract DTO |
| `useAgentRunStreamReachabilityStore`: `markNotReachable(agentRunId)`, `clear(agentRunId)`, `isNotReachable(agentRunId)` | an agent run's shown stream | Hold the fact | agent run id | The id a stream follows (standalone run id or member agent run id) |
| `useMobileKeyboardScrollRestore()` | the `/mobile` document | DS-003 | — | Mounted once |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| demo `/ws/agent/` | Yes | Yes (root named) | Low | — |
| `participantMessagesOf` | Yes | Yes | Low | — |
| reachability store | Yes | Yes (agent run id; standalone and member ids never coincide) | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Proposed Name | Natural? | Same Meaning Everywhere? | Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| Not-reachable fact | `agentRunStreamReachabilityStore`, `isNotReachable` | Yes | Yes ("Not reachable" in UI) | Low | — |
| Keyboard restore | `useMobileKeyboardScrollRestore` | Yes | Yes | Low | — |
| Composer font property | `--composer-font-size` | Yes | Yes | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need / Concern | Existing Capability Area | Decision | Why | If New, Why |
| --- | --- | --- | --- | --- |
| Serve a member stream | demo `openAgentStream` | Extend (member flag) | Same answers | — |
| Loss signal | `AgentRunStreamReconnection` | Extend | Already listens | — |
| Reactive stream state | Pinia store (541 pattern) | Create New (small) | No existing store holds a run stream's reachability | `teamStreamRecoveryStore` is about Team recovery progress, a different subject |
| Header form | `mobileRunSubjectLine` | Reuse | Has `unreachable` | — |
| Keyboard handling | `MobileNodeDesktopClipboard.vue` uses `visualViewport` locally | Create New composable | That one keeps its own row in view; the document restore is shell-wide | — |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spine | Decision |
| --- | --- | --- | --- |
| `autobyteus-web/demo/streams` | member route | DS-001 | Extend |
| `autobyteus-web/demo/world` | Messages page | DS-002 | Extend |
| `autobyteus-web/components/agentInput` | composer metrics | DS-003 | Extend |
| `autobyteus-web/components/mobile`, `composables/mobile` | `/mobile` root, keyboard restore, header | DS-003..005 | Extend / one new composable |
| `autobyteus-web/services/agentStreaming`, `stores` | not-reachable rule and holder | DS-004/005 | Extend / one new store |
| `autobyteus-ios/AutoByteusMobileUITests` | demo UI test | DS-001 | Extend |

## Draft File Responsibility Mapping

See Final File Responsibility Mapping (no extraction changed it).

## Reusable Owned Structures Check

| Repeated Structure | Candidate Shared File | Decision |
| --- | --- | --- |
| Node `ERROR` message shape in the demo | inline in `agentStream.ts` (one use) and the route's refusal (one use) | A small `demoStreamError(code, message)` in `demo/streams/agentStream.ts` exported for the route, only if both use it; no new shared file |

## Shared Structure Tightness Check

N/A: no shared structure added.

## Final File Responsibility Mapping

| File | Owner | Concrete Concern |
| --- | --- | --- |
| `autobyteus-web/demo/streams/index.ts` | demo routes | `/ws/agent/`: read `root_kind`/`root_run_id`; neither → standalone agent (`run.kind === 'agent'`); exactly one, or a kind other than `agent_team`/`agent_org` → `ERROR AGENT_NOT_FOUND` then close 4004; both → the agent must exist and `agent.run.runId === root_run_id` and `agent.run.kind` matches (`agent_team`↔`team`, `agent_org`↔`org`), else close 4004; then `openAgentStream(context, agent, { member: true })` |
| `autobyteus-web/demo/streams/agentStream.ts` | demo agent stream | Option `member`: any client command → `ERROR COMMAND_NOT_ON_MEMBER_STREAM` (node payload shape), nothing sent or stopped. Everything else unchanged |
| `autobyteus-web/demo/world/participantMessages.ts` | demo Messages | Whole list newest first (`createdAt` desc, then `messageId` desc); `participantMessagesOf(…, before)` returns the page after `before` (strictly older in that order), at most `COLLABORATION_PARTICIPANT_MESSAGES_PAGE_SIZE`, `hasMore`, `counterparts: []`; parsed by the schema. `participantMessageOf` searches the whole list |
| `autobyteus-web/demo/world/content/messages.ts` | demo content | Returns `{ messages }` only (no `pastParticipants`) |
| `autobyteus-web/demo/graphql/collaboration.ts` | demo GraphQL | Pass `before` (null when absent) |
| `autobyteus-web/components/agentInput/AgentUserInputTextArea.vue` | composer | `.composer-text { font-size: var(--composer-font-size, 0.9375rem) }` |
| `autobyteus-web/components/agentInput/ComposerMentionMirror.vue` | mention mirror | `.mention-mirror` the same property; comment updated |
| `autobyteus-web/components/mobile/MobileRemoteAccessShell.vue` | `/mobile` root | `--composer-font-size: 1rem` on its root; mounts `useMobileKeyboardScrollRestore()` |
| `autobyteus-web/components/mobile/MobilePairingBootstrap.vue` | pairing | paste field `text-sm` → `text-base` |
| `autobyteus-web/composables/mobile/useMobileKeyboardScrollRestore.ts` (new) | `/mobile` shell | DS-003; listeners removed on unmount |
| `autobyteus-web/stores/agentRunStreamReachabilityStore.ts` (new) | holder | `notReachable` record; `markNotReachable`, `clear`, getter `isNotReachable` |
| `autobyteus-web/services/agentStreaming/agentRunStreamReconnection.ts` | reconnection | Loss count since `bound`; mark at 2 retryable losses; clear on `bound`, non-retryable `lost`, `dispose` |
| `autobyteus-web/components/mobile/runScreen/MobileRunTargetView.vue` | run header | `unreachable: remoteView.unreachable.value \|\| reachability.isNotReachable(props.target.context.state.runId)` for the subject line only; the body's `RemoteRunNotice` stays tied to the remote run |
| `autobyteus-ios/AutoByteusMobileUITests/DemoUITests.swift` | iOS demo tests | `testTheDemoOpensATeamAMemberAndAnOrg` in `DemoUITests` (smoke set, iPhone). SR-003 (REQ-011, DEC-007): `testScanningTheDemoCodeOpensTheDemo` drops the wait and assert for "Demo code found" (lines 46–49 at `b441ecbb5c`) and its `demo-code-found` screenshot; it taps Scan and passes on `waitForDemo`. Doc comment updated. `QRCodeScannerViewController.swift` unchanged |
| Tests | — | `demo/__tests__/demoStreams.spec.ts` (AC-001, AC-004), a Messages spec in `demo/__tests__` (AC-005), `agentRunStreamReconnection.spec.ts` (AC-008/009, QR-001), `MobileRunScreen.spec.ts` or the target view's spec (header), a composer spec for the property default (AC-011), the composable's spec, mobile-shell probe cases `MSP-738-<n>` (AC-006 font on the phone bundle; AC-008/010 header when the probe's node stops, if the probe stack can stop its node) |

## Applied Patterns (If Any)

Store-as-holder (541 pattern); CSS custom property with a default for a context-specific metric.

## Target Subsystem / Folder / File Mapping

As the Final File Responsibility Mapping; new files only `composables/mobile/useMobileKeyboardScrollRestore.ts` and `stores/agentRunStreamReachabilityStore.ts`, next to their peers.

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `composables/mobile/` | Off-Spine Concern | Yes | Low | Existing home of `/mobile` composables |
| `stores/` | Off-Spine Concern | Yes | Low | Existing home of Pinia stores |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| Not-reachable rule | `lost(retryable)` → `lossesSinceBound += 1; if (lossesSinceBound >= 2) store.markNotReachable(runId)`; `bound` → `lossesSinceBound = 0; store.clear(runId)` | A timer that shows it "if no event for N s"; reading `scheduler.state` from the view | One explicit rule in one owner; no behavior by absence |
| Composer font | `.composer-text { font-size: var(--composer-font-size, 0.9375rem) }` and the root sets `--composer-font-size: 1rem` | A global `textarea { font-size: 16px !important }` on `/mobile` | The global rule would break the mirror's alignment |
| Member route | `?root_kind=agent_team&root_run_id=team-1` for member of team-1 → stream; `?root_kind=agent_team` alone → ERROR AGENT_NOT_FOUND + 4004 | Ignoring the root and serving any agent | The demo must refuse what the node refuses |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep `pastParticipants` beside `counterparts` | Older demo shape | Rejected | `counterparts` only |
| Client fallback to the Team stream when a member stream fails | Would hide D-4 | Rejected | Demo serves the member stream |

## Derived Layering (If Useful)

N/A.

## Change / Refactor Sequence

1. D-4: demo route + agent stream member flag; demo stream tests; then the iOS demo UI test (fails on the old route, passes on the new).
2. D-3: demo Messages; demo test.
3. D-1: composer property; shell root property and composable; pairing field; specs; measure on iOS with the D-1 probe copies (Guidance).
4. D-2: store; reconnection rule; header; specs.
5. Mobile-shell probe cases; whole suites per TESTING.md.

## Key Tradeoffs

- Restore the document scroll vs make the document unscrollable (`min-h-screen` → `100dvh` on the shell root): the latter may remove the cause of the leftover scroll but changes every `/mobile` screen's layout and was not measured; the restore is measured and local. Recorded for the implementation to note if its measurement shows the restore alone is not enough.
- Show "Not reachable" at the second loss vs a time grace: the second loss is an explicit event, has no timer, and does not flicker on a re-synchronisation (no `lost` at all) or a snapshot-gap reopen (one `lost`).

## Risks

- ASM-001: zoom and scroll interplay on iOS; mitigated by the implementation's measurement.
- ASM-002: a node that disappears without closing the socket (network silently gone) shows nothing until the socket notices; accepted (Non-Goals).
- Android WebView and a phone browser/PWA: same `/mobile`; the restore is a no-op when the scroll did not move; 16 px is expected to be harmless. Proven or named as untested with its risk by AC-015 (PM condition, SR-002).
- Desktop: the composer's default stays 15 px, and the property is set only on the `/mobile` root; AC-011 adds a desktop-width screenshot check (SR-002).

## Guidance For Implementation

- Reproduction to start from:
  - D-4: the 734 demo probe result (`CHECK opens …` false for the Team, Org, member) and a new demo stream test that opens a member with its root: it must fail before the change.
  - D-3: a demo test that parses Messages with the contract: it fails before.
  - D-1: `evidence/d1/Ticket738KeyboardDiag.swift.probe-copy` + `Ticket738KeyboardProbe.swift.probe-copy` (investigation-notes D-1 says how they were installed and run). On the implementation's build, `test1None` should show zoom 1.0 and `scrollY` 0 after the keyboard hides and "Back to runs" at y ≥ 62. Install them in a detached probe worktree or remove them before committing; never commit them. Load: check `uptime`, one heavy run at a time.
  - D-2: a reconnection spec: two retryable losses → not reachable; one loss + bound → never.
- Run the cheap gates and the whole suites TESTING.md names for web source (`test:nuxt`, `pnpm test:conversation-order` because streaming code changed; the mobile-shell probe belongs to API/E2E), the demo coverage (`NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/mobileBuildChecks.spec.ts`, then `autobyteus-ios/scripts/prepare-demo-web.sh --build`), and the iOS smoke (`autobyteus-ios/scripts/ios-simulator-smoke.sh`) with the new demo test.
- The iOS README's test list: add the new demo test where the README lists `DemoUITests`.
- Never tag, dispatch `release-ios.yml` or touch App Store Connect; nothing on the founder's nodes; throwaway nodes only, under `env -i`.
