# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/followups-685/tickets/in-progress/followups-685/requirements-doc.md` (Round D2: REQ-D2, AC-D2; SR-009, approved within the direction)
- Upstream Investigation Notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/followups-685/tickets/in-progress/followups-685/investigation-notes.md`
- Upstream Solution Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/followups-685/tickets/in-progress/followups-685/solution-revision-record.md` (SR-009)
- Reviewed Design Spec: `/Users/normy/autobyteus_org/autobyteus-worktrees/followups-685/tickets/in-progress/followups-685/design-spec.md`, section "Round D2" (SR-009)
- Supplemental Task Artifacts Reviewed: `evidence/investigation/D2-prototype.patch`, `D2-prototype-result.json`, `D2-prototype-run.txt`
- Relevant Solution Revision IDs: SR-009
- Architecture Review Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/followups-685/tickets/in-progress/followups-685/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1 (Round D2; the first architecture review in this ticket)
- Trigger: the Solution Designer's `Architecture Design Complete` for Round D2, 2026-12-01
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: branch `codex/followups-685` at `95fa3c5a49`. Opened:
  - `remote-collaboration/inbound/remote-run-view-provider.ts` (all 172 lines: `summaries`, `projection`, `command`, `observe`, `agentStreamSnapshot`, `observeAgentStream`, `check`);
  - `agent-collaboration/execution/remote/remote-run-links.ts:40-64,150-163` (the owner query and `admitsOwner`);
  - `remote-collaboration/inbound/peer-agent-stream.ts` (the peer snapshot and the peer agent stream);
  - `services/agent-streaming/agent-stream-snapshot.ts`, `agent-stream-sequence.ts:1-60`, `agent-run-event-message-mapper.ts:93-127`;
  - `services/agent-streaming/peer-run-stream-session.ts:40-100` (node A's `/ws/peer-run` relay);
  - web `services/peerRuns/peerRunStreams.ts` and `handlers/userMessageProjection.ts:16-48,108-120`;
  - `remote-collaboration/channel/peer-run-view-answers.ts:66-88` (A's strict reads);
  - contracts `agent-input-state-dto.ts:18-28` and `agent-presentation-message-dtos.ts:129`;
  - `agent-collaboration/execution/remote/remote-child-commands.ts:31-53`;
  - `api/graphql/types/agent-org-run.ts:67`; `agent-stream-handler.ts:92`;
  - the producers of `remoteOwnerUserMessage` (`team-run-agent-access.ts:109`, `standalone-run-agent-access.ts:88`);
  - `data_migration_guideline.md` §3;
  - the prototype patch's `forViewer`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a stored field and a field between nodes, and the decision of who a message shows as.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. If AR-001's option (a) is chosen, the stored field and the autobyteus-ts changes go, and the size may fall. The risk stays High: a wrong "You".

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Contradicted`.
  - The third-node case and the reason for a stored, per-message ID rest on a premise the code rules out (MP-001, AR-001).
  - The live path the peer run view actually uses is missing (AR-002).
- Approved requirements / intended behavior understood: Yes. On a run another node holds, "You" only for this node's own owner's messages; other owners show as "Owner of node <name>"; live and after a reload; no node ID between nodes.
- Relevant existing behavior and evidence confirmed: Yes. A's `UserMessage.vue` ignores the mark on a peer run, so every person message reads "You".
- Scope guardrail confirmed: Yes.
- Every prospective blocking finding is traceable: `Yes` (AR-001 → REQ-D2 and AC-D2's third-node clause and its "older marks" clause; AR-002 → REQ-D2 "live"; AR-003 → REQ-D2 "live" and AC-D2).
- Statements about existing code the design relies on:
  - **"a third node's owner's messages show 'Owner of node <name>'" (REQ-D2) and "a read from that third node marks only its own" (Tests):**
    - Every peer read and every owner command is admitted only from the node whose delegation started the run: `check` → `storedLinkCheck({ kind: "owner", fromNodeId })` → `admitsOwner`, where `back.delegatedFrom.nodeId !== fromNodeId` refuses. The back-link "never changes for a run" (`remote-run-links.ts:62`, `:153`).
    - The mark's only producer is `remoteOwnerUserMessage`, called only from `executeOwnerCommand` (`team-run-agent-access.ts:109`, `standalone-run-agent-access.ts:88`), which `command` reaches only after that check.
    - So every `peer_owner` mark a peer outlet ever serves was posted by the requesting node, and a third node can neither post nor read. See MP-001 and AR-001.
  - **Item 4, "the live observation's input frames (`observe`: the `MEMBER_INPUT_MESSAGE` it sends to the sink…)":** A's peer run view does not get its conversation from `observe`.
    - It gets it from `/ws/peer-run`, which relays B's own agent stream: `agentStreamSnapshot`, then `observeAgentStream` frames (`peerRunStreams.ts:13-17`, `peer-run-stream-session.ts:44-78`). `observe` "stays for statuses and summaries" (`remote-run-view-provider.ts:155-158`).
    - Those frames are B's `/ws/agent` frames (`frame.message.toJSON()`), including `AGENT_INPUT_STATE`, whose pending entries carry `sender_peer_node` (677 S-7; admission state `:372`), plus the active snapshot's `turn_frames`.
    - See AR-002.
  - **"Any other peer-served read … such as earlier trace pages":** none exists. "Earlier trace pages stay on its node, so the projection never offers them" (`remote-child-commands.ts:37`; `hasEarlierActiveTraceEvents: false`). Confirmed.
  - **The prototype:** `forViewer` wraps `views.agentProjection` for `projection` and for the snapshot's stored part. Both are correct for the stored read. The 62/62 run and the JSON show it.

| Behavior / REQ | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-D2: the viewer's own owner's message is "You" on a peer run, after a reload | User | Pass | Pass | Pass (prototype: `postedByViewer: true`, no ID) | Confirmed | — |
| REQ-D2: the same, live | User | Pass | Pass | Fail: the per-agent peer stream is not covered; a pending entry shows "Owner of node <B's label for A>" (AR-002) | Needs Correction | AR-002, AR-003 |
| REQ-D2: the holding node's owner's message is "Owner of node <that node>" | User | Pass | Pass | Pass (unmarked → the run's node label) | Confirmed | — |
| REQ-D2: a third node's owner's message is "Owner of node <name>"; a third node's read marks only its own | User | Unclear | Fail: unreachable (MP-001) | N/A | Blocked | AR-001 |
| REQ-D2: older marks without an ID are never "You" | User | Pass | Pass as written; it follows from the ID choice that AR-001 reopens | Pass | Depends on AR-001 | AR-001 |
| REQ-D2: no node ID between nodes; runs of this node unchanged | Preserved | Pass | Pass | Pass for the stored read; see N-1 for local outlets | Confirmed | N-1 |

## Supplemental Artifact Coherence Verdict

| Artifact | Coherent With The Design? | Notes |
| --- | --- | --- |
| `D2-prototype.patch`, result, run | Pass | They prove items 1–4 on the stored read (`projection`, the snapshot's stored part). The live path (`observeAgentStream`) and a third node were not prototyped. The first is AR-002. The second cannot be built (MP-001) |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present and evidence-backed | Pass for the problem (A ignores the mark on a peer run) | `UserMessage.vue:123`; the prototype | — |
| Refactor decision explicit | Fail: the stored per-message ID is justified by an unreachable case | MP-001 | AR-001 |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Input metadata `peer_owner.node_id`; stored trace `peer_owner_node_id` | Pass | Fail: the run's back-link already holds the pinned node ID of the only node that can post a `peer_owner` input. The per-message ID is a second copy of that fact for this purpose | Fail: the third-node example cannot occur | Fail (MP-001) | Fail (second copy) | Fail (AR-001) |
| Projection entry `peerOwnerNodeId` (server-internal) | Pass | Pass | Partial | Pass | Fail: the conversation is served raw (GraphQLJSON, `agent-org-run.ts:67`; the `/ws/agent` stored snapshot, `agent-stream-handler.ts:92`). Every local outlet must strip it, and a forgotten one leaks it | Conditional (N-1, only if the ID stays) |
| Peer entry `postedByViewer` (projection, snapshot stored part) | Pass | Pass | Pass | Pass (prototype) | Pass | Pass |
| Live `posted_by_viewer` on `MEMBER_INPUT_MESSAGE` (`observe`) | Pass | Pass | Fail: not the peer run view's live path (AR-002) | Fail: A's `remoteObservationFrameOf` parses with the strict contract and would drop the frame (AR-003) | — | Fail (AR-002, AR-003) |
| Live mark on the per-agent stream (`AGENT_INPUT_STATE` entries, `turn_frames`) | Missing | — | — | — | — | Fail (AR-002) |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner? | Naming? | One Owner Per Node, In Order? | Off-Spine Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A posts (`/ws/peer-run` SEND_MESSAGE → `command`) → B `remoteOwnerUserMessage` → recorded `user` trace with the mark → A reads (`projection` / snapshot stored part) → `postedByViewer` → "You" | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| The same input live: B admission → `AGENT_INPUT_STATE` entry (`sender_peer_node`) → B's agent sequence → `observeAgentStream` → A's relay → A's web | Primary | Fail: not in the design | — | — | — | — | — | Fail (AR-002) |
| B's owner posts locally → unmarked → A shows "Owner of node <B>" | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `RemoteRunViewProvider` (the one inbound owner of what a peer reads) | Pass | Pass for the stored read | Fail: `observeAgentStream` and the snapshot's `turn_frames` bypass the viewer marking | Fail | AR-002 |
| The run projection (shared by every local and peer reader) | Pass | Fail if the ID stays on the shared entry | Fail: stripping is spread over every outlet | Conditional | N-1 |

## Dependency Direction / Forbidden Shortcut Verdict

`Pass`. Principle 16: `Pass` for the stored read. On the live path the viewer marking is absent, not hidden (AR-002).

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `forViewer(read, from)` | Pass | Pass | Pass | Low | Pass for the projection and the snapshot's stored part |
| `peerOwnerMetadata({ nodeName, nodeId })` | Pass | Pass | Pass, but redundant with the back-link (AR-001) | Low | Depends on AR-001 |

Empty indirection check: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Identify the requesting peer by pinned ID | Pass (`from.nodeId`) | Pass | N/A | Pass | — |
| Identify who posted a peer-owner message | Fail: the run's back-link (`back.delegatedFrom.nodeId`) is the existing record of the only possible poster | — | Not shown | Fail | AR-001 |

## Subsystem / Capability-Area Allocation Verdict

`Pass` (autobyteus-ts metadata and trace; server writers, replay, projection, peer outlets; web labels). The scope changes with AR-001.

## Reusable Owned Structures Verdict

`Pass` (one comparison helper in the view provider).

## Shared Structure Tightness Verdict

`Fail` (conditional, N-1): `peerOwnerNodeId` on the shared projection entry is a server-internal fact on a structure that every outlet serves raw.

## File Responsibility Mapping Verdict

`Fail`. Missing:
- `peer-agent-stream.ts` (the per-agent stream and the active snapshot's `turn_frames`);
- the contracts package (`agent-presentation-message-dtos.ts`, `agent-input-state-dto.ts`, tracked `dist`).

See AR-002 and AR-003.

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

N/A.

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Older marks without an ID | No branch: `peerOwnerNodeId === from.nodeId` is simply false | N/A | Pass | It is an optional field whose absence has a truthful meaning (guideline §3, "Compatible changes need no migration") |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `user` trace `peer_owner_node_id` (additive, optional) | No migration; tolerant reader | Pass (guideline §3; `DESIGN.md` rule 10: the stored name follows the code, as `peer_owner_node` does) | Fail: a stored field for an unreachable case (AR-001) | N/A | Depends on AR-001 | If kept: Pass |

## Change / Refactor Safety Verdict

`Pass` for the order of work, subject to AR-001…AR-003.

## Example Adequacy Verdict

`Fail`:
- the third-node example cannot be built (MP-001);
- there is no live example on the per-agent stream, such as an `AGENT_INPUT_STATE` entry before and after B marks it for A (AR-002).

## Material Premise Validation (Only When Needed)

### `MP-001` — A node other than the viewer posts a person message into a run the viewer can read

- Related approved requirement: REQ-D2 ("a third node's owner's messages show 'Owner of node <name>'"; "Older messages stored without an ID are never shown as 'You'"); the design's Tests ("a third node's owner's message … on alpha, and a read from that third node marks only its own").
- Initiating basis kind: `User`.
- Trigger: a node C, other than the run's delegating node A, posts an owner command into B's run, or reads it.
- Forward path:
  - `RemoteRunViewProvider.command`, `projection`, `agentStreamSnapshot`, `observe` and `observeAgentStream` all call `check(run, from, …)` → `storedLinkCheck({ kind: "owner", fromNodeId: from.nodeId })` → `admitsOwner`: `if (!back || back.delegatedFrom.nodeId !== fromNodeId) return false` (`remote-run-links.ts:153`). The back-link "never changes for a run" (`:62`).
  - C is refused `not_linked`.
  - The `peer_owner` mark's only producer is `remoteOwnerUserMessage`, reached only through `command`.
- Reachability: `Not reachable`. Every peer-owner mark that any peer outlet serves was posted by the requester, the node the back-link names.
- Review consequence: AR-001.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| REQ-D2's third-node clause and the reason for a stored per-message ID | The case cannot occur; the stored field, the internal projection field and the "older marks never 'You'" result all follow from it | AR-001 | Open |

## Review Decision

`Fail`

## Findings

### AR-001 — The third-node case is unreachable, so the stored per-message node ID duplicates the run's back-link

- Type: Requirement Gap (REQ-D2's third-node clause and its older-marks clause) with Design Impact (Data Contract items 1–3)
- Severity: High (blocking)
- Protects: REQ-D2; `DESIGN.md` rules 1 (start with supported behavior), 5 (remove unnecessary work before adding complexity) and 13 (contract first).
- Concrete problem: only the node whose delegation started a run can post an owner command into it or read it (MP-001).
  - So every `peer_owner` mark a peer outlet serves was written by the requester. The run's back-link, `back.delegatedFrom.nodeId`, is already the pinned node ID of that only possible poster, checked on every peer request.
  - The design adds a second stored copy of that ID on every marked trace, a server-internal projection field that every local outlet must strip (N-1), and an accepted degradation ("older marks … never 'You'"). All of it serves a case that cannot occur.
  - The planned E2E step for a third node cannot be built.
- Evidence: `remote-run-links.ts:40-64,150-163`; `remote-run-view-provider.ts:91-170`; `team-run-agent-access.ts:109`; `standalone-run-agent-access.ts:88`.
- Required update: the Solution Designer re-decides.
  - (a) The peer outlet marks a person message `postedByViewer` when it carries a `peer_owner` mark, because the requester passed the owner check against the back-link. That is recognition by the pinned node ID, made once per request by its one owner.
    - State the invariant in the view provider, with a spec that a non-linked node is refused.
    - No new stored field and no internal projection field.
    - Older marks show "You" too.
  - (b) Name a supported path that lets a node other than the back-link's post into, or read, a run. Then keep the ID, and resolve N-1.
  - REQ-D2 and AC-D2 then drop or restate the third-node and older-marks clauses. They stay approved within the direction.
- Recommended recipient: Solution Designer.

### AR-002 — The live path of a peer run view (the per-agent stream) is not in the outlet inventory

- Type: Design Impact
- Severity: High (blocking)
- Protects: REQ-D2 ("live").
- Scope status: Within Approved Scope. Changes approved behavior: No.
- Concrete problem: A's peer run view reads `/ws/peer-run`. That relays B's own agent stream: the `agentStreamSnapshot` (its stored part, its `turn_frames`) and then `observeAgentStream`'s numbered frames, which are B's `/ws/agent` frames.
  - An input A's owner posts is first an `AGENT_INPUT_STATE` pending entry with `sender_peer_node: "<B's label for A>"` (677 S-7). A's web reads it into `peerOwnerNode` (`userMessageProjection.ts:16-18,120`).
  - Under item 6, alpha's own message shows "Owner of node alpha-node" live, then "You" after a reload.
  - Item 4 marks only the run-level `observe`, which serves statuses and summaries (`remote-run-view-provider.ts:155-158`).
  - The sequence's frames are mapped once for every subscriber, the node's own window included, through the strict input-state schema (`agent-run-event-message-mapper.ts:127`). Per-requester marking therefore needs a stated point on the peer side.
- Evidence: `peerRunStreams.ts:13-17`; `peer-run-stream-session.ts:44-78`; `peer-agent-stream.ts` (`peerAgentStreamSnapshot`, `observePeerAgentStream`: `frame.message.toJSON()`); `agent-stream-snapshot.ts` (`turn_frames`); contracts `agent-input-state-dto.ts:24`.
- Required update:
  - Add `observeAgentStream` frames and the active snapshot's `turn_frames` to the peer outlet inventory.
  - Name every frame type that can carry a person message there: at least `AGENT_INPUT_STATE` entries, and `MEMBER_INPUT_MESSAGE` where a Team member's agent stream has it.
  - Say where the peer side marks them, one owner beside `forViewer`. Under AR-001 (a) the mark needs no ID.
  - Say whether `observe`'s `MEMBER_INPUT_MESSAGE` reaches any web surface. If it does not, leave it unmarked or say why it is marked.
  - Walk alpha's own message live: queued, forwarded, then the confirmed turn, on a standalone run and on a Team member.
- Recommended recipient: Solution Designer.

### AR-003 — The new live field is not in the strict contracts, so A would drop the frame

- Type: Design Impact
- Severity: Medium (blocking)
- Protects: REQ-D2 (live), AC-D2.
- Scope status: Within Approved Scope. Changes approved behavior: No.
- Concrete problem:
  - A reads `observe` frames with `agentPresentationMessageSchema.safeParse` (`peer-run-view-answers.ts:83-88`). The `MEMBER_INPUT_MESSAGE` payload is `.strict()` (`agent-presentation-message-dtos.ts:129`), so a frame with `posted_by_viewer` fails and is dropped.
  - A mark on a pending entry must likewise be in `agentPendingInputSchema` (strict, `agent-input-state-dto.ts:18-28`).
  - Item 6 names only web types. The change scope omits the contracts package and its tracked `dist`.
- Required update: name each contract schema that gains the field, with its tracked `dist` and a contract spec, for every frame AR-002 settles on.
- Recommended recipient: Solution Designer.

## Classification

`Requirement Gap` (AR-001: REQ-D2's third-node and older-marks clauses); `Design Impact` (AR-001's contract items, AR-002, AR-003).

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- **N-1 (only if the stored ID stays, AR-001 (b)):** don't put a server-internal ID on the shared `RunProjection` entry and strip it at each local outlet.
  - The conversation is served raw: GraphQLJSON (`agent-org-run.ts:67`), the `/ws/agent` stored snapshot (`agent-stream-handler.ts:92`), Team and Org member reads. A forgotten outlet leaks it.
  - Give it one owner instead: the projection read takes the viewer and resolves `postedByViewer` itself, and local reads never see the ID.
- **N-2:** confirmed for the record:
  - no peer read of earlier trace pages exists (`remote-child-commands.ts:37`);
  - `DESIGN.md` rules 10 and 11 and the guideline's §3 hold for the field as designed;
  - rule 9 needs no compatibility with an older peer.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Fail` (MP-001 is unreachable; it drives AR-001)
- Notes: these pass:
  - the problem statement;
  - recognizing the viewer by the requester's pinned `from.nodeId` and never sending the ID;
  - the stored-read marking (`forViewer` on the projection and the snapshot's stored part, proven 62/62);
  - the web's three labels;
  - the absence of a peer trace-page read.

  Three items need rework:
  - the stored per-message ID serves an unreachable third-node case that the back-link already rules out (AR-001);
  - the peer run view's live path is the per-agent stream, not `observe` (AR-002);
  - the live field must be added to the strict contracts (AR-003).
