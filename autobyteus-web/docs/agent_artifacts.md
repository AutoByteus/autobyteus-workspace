# Agent Artifacts and Team Communication References

## Overview

The desktop and mobile Artifacts surfaces are intentionally run-file-change only.
They list files that the focused agent run produced or touched through explicit
mutation/generated-output runtime events.

Team-route `send_message_to.reference_files` are no longer owned by the
Artifacts tab. They are child rows of Team Communication messages in the Team
tab. The message body stays natural and self-contained; `reference_files` is the
structured attachment/reference list used to register previewable files under the
accepted `recipient_address` message that carried them. An exact-run
`send_message_to(target_agent_run_id=...)` to an AgentRun in the sender's own
root (for example a delegated child) is recorded the same way. An exact-run
message to an active run outside the sender's root carries its references only
in the target runtime input/event metadata and creates no Team Communication
reference rows.

`delegate_task` `reference_files` are listed only in the delegated child's first
message (the work packet). There is no task-owned reference storage, Tasks
section, or task reference route.

## Agent Artifacts

Agent Artifacts cover:

- `write_file`
- `edit_file`
- generated outputs from known output-producing tools (`generate_image`,
  `edit_image`, `generate_speech`, including Agent Tools MCP route-backed
  forms)

Canonical runtime shape:

```ts
interface RunFileChangeEntry {
  id: string; // runId:path
  runId: string;
  path: string; // canonical relative-in-workspace or absolute outside-workspace
  type: 'file' | 'image' | 'audio' | 'video' | 'pdf' | 'csv' | 'excel' | 'other';
  status: 'streaming' | 'pending' | 'available' | 'failed';
  sourceTool: 'write_file' | 'edit_file' | 'generated_output';
  sourceInvocationId: string | null;
  content?: string | null; // transient live write buffer only
  createdAt: string;
  updatedAt: string;
}
```

Rules:

- One row per `runId + canonical path`.
- Team-member produced artifacts remain scoped to the producing member run id.
- Current filesystem content is the source of truth for committed previews.
- `content` is transient and only used for live buffered `write_file` rendering.
- Generic `file_path`/`filePath` fields are not Agent Artifact evidence unless
  returned by a known generated-output tool or paired with explicit
  output/destination semantics.
- `FILE_CHANGE` is a state-update stream, not an exact-one occurrence guarantee.

## Team Communication References

Team Communication owns message references for accepted `recipient_address`
deliveries:

```ts
interface TeamCommunicationProjection {
  teamRunId: string;
  messages: TeamCommunicationMessage[];
}

interface TeamExecutionAddress {
  rootTeamRunId: string;
  taskTeamRunIds: readonly string[];
  memberAddress: string; // rooted AgentTeam address, for example /BuildSquad/review_lead
  taskAgentRunId: string | null;
}

interface TeamCommunicationMessage {
  messageId: string;
  senderAddress: TeamExecutionAddress;
  receiverAddress: TeamExecutionAddress;
  content: string;
  messageType: string;
  createdAt: string;
  referenceFiles: TeamCommunicationReferenceFile[];
}

interface TeamCommunicationReferenceFile {
  referenceId: string;
  path: string;
  type: 'file' | 'image' | 'audio' | 'video' | 'pdf' | 'csv' | 'excel' | 'other';
  createdAt: string;
  updatedAt: string;
}
```

Rules:

- Accepted team-route `INTER_AGENT_MESSAGE` payloads are processor input for Team
  Communication messages. The live/store authority is the derived
  `TEAM_COMMUNICATION_MESSAGE`; direct exact-run messages without team projection
  fields are ignored by this store.
- The durable projection stores `teamRunId` once at
  `agent_teams/<teamRunId>/team_communication_messages_*.jsonl`; each message uses
  `senderAddress` and `receiverAddress` instead of duplicating sender/receiver
  generated instance ids, legacy member paths/route keys, or compatibility
  wrappers.
- Focused Team Messages compare the focused member's normalized
  `TeamExecutionAddress` with each message's `senderAddress` and
  `receiverAddress`. Task-Agent and task-Team execution identity is carried by
  `taskAgentRunId` and the ordered `taskTeamRunIds`; logical topology remains
  the rooted `memberAddress`.
- Old flat Team Communication projection files are converted by the registered
  app-data migration before normal runtime reads. Runtime, GraphQL hydration,
  WebSocket payloads, and the frontend store do not keep a read-time legacy
  compatibility path for old flat sender/receiver fields.
- Reference rows come only from explicit `payload.reference_files` /
  `payload.reference_file_entries`; message prose is not scanned and raw paths
  are not linkified.
- One durable team-level projection is stored at
  `agent_teams/<teamRunId>/team_communication_messages_*.jsonl`.
- Reference content opens by message-owned identity through the one route
  `/rest/collaboration-messages/:rootKind/:rootRunId/messages/:messageId/references/:referenceId/content`
  (autobyteus-615). The link is built in one place, `messageReferenceContentPath`
  (`services/collaborationMessages/participantMessageRows.ts`), from the key the message list was loaded with, so
  the node reads the same view the list came from; no context writes its own link.
- The focused member sees sent/received message perspectives in the Team tab.
  The left list hierarchy is `Sent` / `Received` -> counterpart address label ->
  message -> reference file, without repeated `To` / `From` group prefixes.
- Reference rows are bounded. Every message with references shows a paperclip
  file count (`reference_count_label`, formatted with the app locale), but only
  the selected message lists its reference rows: the first 20
  (`REFERENCE_PREVIEW_LIMIT` in `CollaborationMessagesPanel.vue`), then a
  `Show all N files` control (`show_all_references`). The expanded state resets
  when the selected message, focused member, or root changes, and survives
  live updates to the same selected message. Agents can re-attach cumulative
  file lists (thousands of references per message), so rendering every
  reference for every message made member switches take seconds.
- The Messages section computes the message rows once per view
  (`CollaborationMessagesSection` passes the required `rows` prop to
  `CollaborationMessagesPanel`); the panel does not call `listMessages()`
  itself.
- Team Communication rows are compact, email-like rows. The row shell is a
  non-interactive container; message summaries and reference-file rows are
  sibling buttons so reference controls are never nested inside a message
  summary button.
- Selecting a message shows its content in the detail pane through the shared
  Markdown renderer while keeping raw absolute paths as plain text. Selecting a
  reference switches that same pane to the message-owned reference viewer.
- The phone's Messages screen (⋮ → Messages, for a member of a Team or Org)
  renders the same structured `referenceFiles` as tappable rows instead of
  collapsing them to an inert count. It uses the same message-owned identity
  (`teamRunId`, `messageId`, `referenceId`) in a full-screen wrapper that is a
  history entry, so ← or Back closes it and returns to the same message list.
  Mobile does not scan message prose for paths.

## Data Flow

```mermaid
flowchart LR
  A[Runtime events] --> B[AgentRunEventPipeline]
  B --> C[FileChangeEventProcessor]
  C --> D[FILE_CHANGE]
  D --> E[RunFileChangeService]
  E --> F[<run-memory-dir>/file_changes.json]
  D --> G[runFileChangesStore]
  G --> H[Desktop ArtifactsTab: Agent Artifacts]
  G --> U[Phone MobileArtifacts: the open agent's Agent Artifacts]

  I[send_message_to between a Team's runs] --> L[RootCommunicationEngine: Team root port]
  L --> N[agent_teams/<teamRunId>/team_communication_messages_*.jsonl]
  L --> J[RunMessagesFeed, at the message's commit]
  J --> K[TEAM_COMMUNICATION_MESSAGE]
  K --> M[team websocket]
  M --> P[CollaborationParticipantMessages]
  N --> O[GraphQL: collaborationParticipantMessages, per participant when the Team tab is shown]
  P --> R[Team tab: Team Communication]
  R --> S[CollaborationMessageReferenceViewer]
  S --> T[REST: message reference content route]
  P --> V[Phone MobileMessages]
  V --> W[MobileTeamReferenceViewer]
  W --> S
```

## Frontend Owners

| Owner | Path | Responsibility |
| --- | --- | --- |
| Agent Artifact store | `autobyteus-web/stores/runFileChangesStore.ts` | Owns hydrated/live rows for touched files and generated outputs. |
| Agent Artifact stream ingestion | `autobyteus-web/services/agentStreaming/handlers/fileChangeHandler.ts` | Applies `FILE_CHANGE` payloads into the Agent Artifact store. |
| Agent Artifact fetch/commit | `autobyteus-web/services/runHydration/runFileChangeHydrationService.ts` | `fetchRunFileChanges(subject)` takes the run's owner subject (`AgentRunReadSubject` in `types/agent/agentRunReadSubject.ts`) and sends that owner's list query: `getRunFileChanges(runId)` for a standalone run, `getTeamMemberFileChanges` for a team member, `getAgentOrgMemberFileChanges` for an org member. A delegated run is read as its own run (`run`, or `teamMember` for a delegated team's member); a peer's run (`peerRun`) is read on its node. It writes rows into the store, by replacing them (`hydrateRunFileChanges`) or by merging them so live entries with a newer `updatedAt` are kept (`mergeHydratedRunFileChanges`). |
| Standalone Agent Artifact hydration | `autobyteus-web/services/runHydration/runContextHydrationService.ts` | Loads a standalone run's artifacts with its run context. |
| Member file-change read on open | `autobyteus-web/services/agentStreaming/agentStreamSnapshotApplication.ts` with `autobyteus-web/services/runHydration/runFileChangeHydrationService.ts` | A Team member, an Org member and a delegated run each show from their own stream (autobyteus-688 C-6). `applyAgentStreamSnapshot` reads the run's recorded Agent Artifacts by its read subject (`fetchRunFileChanges`: `getRunFileChanges` for a run of its own, `getTeamMemberFileChanges` or `getAgentOrgMemberFileChanges` for a member, read inside its own Team or Org run only; none for a peer node's run) and replaces the run's list (`hydrateRunFileChanges`). A failed read is logged, not an open failure; the next snapshot reads again. |
| Desktop Artifacts tab | `autobyteus-web/components/workspace/agent/ArtifactsTab.vue` | Displays only run-scoped Agent Artifacts in the desktop right-side panel, and passes the active workspace target's owner subject (`activeWorkspaceTarget.browse`) to the viewer. |
| Mobile Artifacts screen | `autobyteus-web/components/mobile/views/MobileArtifacts.vue` | The phone's ⋮ → Artifacts screen. Displays only the run-scoped Agent Artifacts of the open agent: the run screen's `ActiveAgentWorkspaceTarget`, the same target the desktop uses, so a phone screen cannot show another run's artifacts. It uses the same run artifact store and `ArtifactContentViewer`. One artifact is shown directly, several are one-line rows, and a run on another node says its files are on that node. |
| Participant messages | `autobyteus-web/services/collaborationMessages/collaborationParticipantMessages.ts` | Loads one participant's messages of a hub, Team or Org run through `collaborationParticipantMessages` when the Team (or Messages) tab is shown, 50 at a time, newest first, with "Load more" (autobyteus-565); merges live messages by ID; reloads on a rebuild of the root only when a message could have been missed (another live sequence, or a message past what the lists hold; autobyteus-358). |
| Member streams | `autobyteus-web/services/agentStreaming/memberAgentStreams.ts` | Shows a Team's or Org's member from its own stream (`/ws/agent/:agentRunId?root_kind=…&root_run_id=…`, autobyteus-688 C-6): its snapshot gives its conversation, activities and the file-change read for its kind (`teamMember`, `agentOrgMember`; a peer's run reads none); one shown member per root view. A member's open succeeds at its stream's first applied snapshot, where the caller focuses it (DEC-016): until then the shown member and its stream stay, and a refusal, a lost stream or a snapshot not applied fails the open (the Team's member row shows its error with Retry; an Org reports it on its row). After it, a lost connection is the stream's own reconnection. A stream the node closed for the page's credential (4401) stays closed, whoever shows the member again; the session's end (`closeAllLiveStreams`) closes every member stream, and none opens until the phone pairs again (F-API-9). An Org's rebuild keeps a retained agent's context and state (its conversation, input projection, history pages): it adopts only the agent's configuration and status (F-API-8). |
| Collaboration Messages section | `autobyteus-web/components/workspace/collaboration/CollaborationMessagesSection.vue` | Computes the focused member's message rows once per view and passes them to the panel. Shared by Team, AgentOrg, and standalone Messages. |
| Collaboration Messages panel | `autobyteus-web/components/workspace/collaboration/CollaborationMessagesPanel.vue` | Renders compact sent/received message rows with a reference count, the bounded reference list (first 20 + Show all) under the selected message only, and Markdown message detail. |
| Message reference viewer | `autobyteus-web/components/workspace/collaboration/CollaborationMessageReferenceViewer.vue` | Shows one reference file of the selected message (Team, AgentOrg and standalone Messages). Reads it through the message-owned content path it is given, on the bound node with the active credential: text as content, other types as an object URL; a 404 shows "Reference file unavailable", with "This file's message could not be found in this conversation." when the node's code is `REFERENCE_NOT_FOUND` and "The file may have been deleted, moved, or become unreadable." otherwise. Owns Raw/Preview (Markdown, and HTML unless rich preview is disabled) and the local inline/maximized state; the phone hides its header. |
| Mobile Messages screen | `autobyteus-web/components/mobile/views/MobileMessages.vue` | The phone's ⋮ → Messages screen, offered only for a member of a Team or Org. Renders the messages between the open member and the other members, loaded when the screen shows them, and exposes each structured reference file as a tappable phone row. |
| Mobile reference wrapper | `autobyteus-web/components/mobile/views/MobileTeamReferenceViewer.vue` | Wraps `CollaborationMessageReferenceViewer` in a full-screen phone surface (a 48 px bar with ← and the name), passes message-owned identity through, and disables rich HTML preview for mobile. |
| Team reference presentation helper | `autobyteus-web/utils/teamCommunication/referenceFilePresentation.ts` | Centralizes reference display-name and icon selection so desktop and mobile Team Communication rows do not duplicate file-type presentation policy. |

## Viewer Resolution

`ArtifactContentViewer` resolves only Agent Artifact rows. Desktop and mobile
Artifacts surfaces both delegate preview/content loading to this viewer; mobile
remote access therefore keeps using the authorized run content route instead of
opening workspace files directly.

1. Live `write_file` row with `streaming` or `pending` status -> buffered inline
   `content`.
2. Failed row -> explicit failure state.
3. Non-`available` row -> pending state.
4. Available row -> the content route of the row's owner, built by
   `services/runFileChanges/runFileChangeContentPath.ts` from the viewer's
   `readSubject`:
   - standalone run: `/runs/:runId/file-change-content?path=...`
   - team member: `/team-runs/:teamRunId/agent-runs/:agentRunId/file-change-content?path=...`
   - org member: `/agent-org-runs/:orgRunId/agent-runs/:agentRunId/file-change-content?memberAddress=...&path=...`

   The server reads only that owner's tree. A member's run id sent to the
   run-id route gets 404, so the viewer never uses it for members.

Collaboration message reference previews use `CollaborationMessageReferenceViewer` and
never use the run-file-change route. The message viewer owns its local
maximize/restore state independently of Agent Artifact display-mode controls:
users can open the preview inline, maximize it to a viewport shell, restore with
the control or `Escape`, and keep switching between Raw and Preview while
maximized. The mobile wrapper uses the same viewer/content route in a
phone-sized full-screen surface, but disables rich HTML preview so mobile
reference files stay on authorized raw/Markdown/media/PDF/CSV/Excel loading
paths rather than an unauthenticated static HTML preview path.

A video or audio reference is not downloaded by the reference viewer
(autobyteus-642 SR-003): it asks one byte of the reference route
(`Range: bytes=0-0`, so a reference that is gone still shows the unavailable
state) and gives `FileViewer` the route's own URL. The route answers by range
with the file's version (`no-store`), so the desktop's `<video>`/`<audio>`
element streams and seeks it, the phone apps play it in their own player
(`playMedia`, named by the reference's path), and a phone browser downloads it
itself, as for a Files video. Text, PDF and image references are read whole, as
before.

A zero-byte video or audio reference is an empty file, not a failed fetch
(autobyteus-647 SR-003). An empty file has no byte 0, so the node answers the
probe `416`, and only an empty file can make that probe unsatisfiable: the viewer
decides on that status alone (`streams && response.status === 416`) and goes on
to the media viewer, which reports "This video could not be played." (or "This
audio …") with Retry, and the apps' own player shows its "could not be played"
screen. It does not read `Content-Range`: the desktop dev window (an `http://`
origin) calls the node across origins, and the node's CORS exposes no response
headers to it, so the header reads `null` there (the packaged `file://` window
does read it, as autobyteus-647 measured, but one rule serves every surface). Any other error, and a
`416` to a request without a range, stays a fetch error, and a deleted reference
still shows its "unavailable" message.

There are no task-owned reference previews; the former task reference route
and `TeamTaskReferenceViewer` are removed.


## Uploaded Context Files Versus Collaboration References

Uploaded user context files retain their recorded URI/type/name through raw
trace, initial/cold/earlier-page projection and shared UserMessage hydration.
They are not a new task artifact family. Org uploads are owned by root plus
exact AgentRun; message reference URLs remain separately root-owned. Open
uses saved ownership, not the current viewer or configured source at the same
address. Separate text/JSON links remain accepted existing presentation.

The local submission handle and conversation now share the same canonical Vue
reactive UserMessage. Finalization replaces that message's attachment descriptors
through the existing presentation effect, so its mounted chip uses the finalized
locator without a remount, duplicate message, reload or resend. Current
AutoByteus/DeepSeek standalone first text Send includes an actual immediate
sent-chip Open returning final200 with original bytes, as well as narrow and
ordinary same-input reopen. Retained-file checks alone are not that live-chip
proof. Storage and separate-link opening are unchanged; the archived API-FIND-040
failure remains historical evidence, not evidence of durable loss. No additional
media/provider or native Electron-shell coverage is implied.
