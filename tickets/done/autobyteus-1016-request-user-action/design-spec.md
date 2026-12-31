# Design spec: one `request_user_action` tool for every agent

## Solution And Approval Basis

- Current solution revision ID: `SR-016`
- Approved requirements baseline: `requirements-doc.md` SR-016, approved (its Document Status).
- Behavior-defining supplements: the Product Team's UI specification, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/request-user-action-1016/ui-ux-spec.md`.
- User approval of the design: `Not required` for the technical design; the tool's input was settled with him (2026-12-30)
- Design status: `Ready for review`
- Canonical investigation notes: `investigation-notes.md`
- Authorities read (2026-12-29/30): `references/design-principles.md`; the repository's `DESIGN.md`; `docs/design-cases.md` Cases 62, 96, 97 and Case 64 of the source commit
- Conflicts between project and general principles: none

## Current-State Read

- An agent's tools come from one MCP server for Claude, Codex, Antigravity and the ACP runtimes, and from a tool registry for the native
  runtime. `runtime-agent-tool-exposure.ts` decides the names, `AgentToolMcpCatalog` the routes.
- A tool with a card exists: `delegate_task` on another node (`PendingRemoteStarts`, its binding, `DelegationLaunchCard.vue`, found through
  the result's `pending_start_id`). This design follows it.
- A person's message has one way to an agent per kind of run (four senders in the web), and gives a `USER_MESSAGE` event when the agent reads it.
- Every sender takes the message from the message box and gives it back there on failure (`services/runSubmission/localUserSubmission.ts`).
  A card can't use that as it is: it would clear what he typed in the box.
- The lists of runs already lead to delegated runs; rows know their run IDs. No row knows that an agent waits.
- autobyteus-54 (commit `3569cbb876`, never merged) solved storage, feed and marks for one free-form request. It is the source for those parts,
  not a branch to merge (about 19 conflicts). Its parts for applications belong to autobyteus-1017.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: about 40 server files, 45 web files, one shared package, the documents; every runtime, computer and phone
- Architectural risk: `High`
- Risk rationale: a new stored record; a new WebSocket route that phones may read; the tool set of every agent on every runtime; the rule
  between platform and application tools; the one way a user's message is sent
- Escalation trigger: a runtime where the measured use (REQ-013) is not reached with the shipped texts; a sender that can't take a message
  without a draft; any need to change a system prompt (the user decides that)

## Architecture Investigation Evidence

Paths are under `autobyteus-server-ts/src`, or under `autobyteus-web` when marked `web:`.

| Source | Observation | Decision |
| --- | --- | --- |
| `agent-tools/mcp/agent-tool-mcp-catalog.ts` `resolveRuntimeSessionToolExposure` | An application's tool with the name of any registered static adapter throws, even when that adapter is not available to it | The adapter says which side wins (D-2) |
| `application-platform/runtime/application-definition-runtime-readiness.ts:65` | The same names make an application "not ready". Two real applications have a tool of this name | Same policy, one source (D-2) |
| `agent-execution/shared/runtime-agent-tool-exposure.ts` and its callers | Each caller has the run's config and passes only `memberExecutionContext`; an application's run also has one | Pass the config (D-1) |
| `agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.ts:~491` | The native runtime lists four base tools; others must be searched | Also list this one (D-3) |
| Codex 0.180.0 source; probe | Only the MCP server's `instructions`, cut at 250 characters, reach the model up front | `initialize` sends them (D-4) |
| Antigravity docs; probe | `tools.<name>.eager`; the call then arrives as `mcp_autobyteus_agent_tools_<tool>` with an extra `toolSummary` | D-5 |
| `agent-execution/backends/antigravity/stream/agy-stream-event-converter.ts:79,93,226-263`, `agy-transcript-step.ts:32` | "Is an MCP call" is decided by comparing the name with `call_mcp_tool` in six places | One predicate (D-5) |
| `agent-execution/input/agent-run-input-rows.ts:70`; contract check on three runtimes | `USER_MESSAGE` comes when the agent reads the message; a message sent before the request can be read after it | A request ignores messages that were waiting when it was asked (D-7) |
| Contract check `c2`: Codex, Claude, Gemini | Ask, store, feed, restart, answer in the text form, answers used by the agent, request closed: passed on all three | The contract below |
| `computers/computer-manager.ts:230` `listUsable({ runId })` | An agent's own temporary computers and the kept ones | `computer_id` is checked there |
| web: `services/runSubmission/localUserSubmission.ts` | `beginLocalUserSubmission` always clears the box; `failLocalSubmission` never tells the sender's caller | A message without a draft (D-9) |
| web: `utils/collaborators/collaboratorMentionText.ts`, `utils/runTreeSummary.ts` | Two places take wrapper text off a sent message | One owner (D-10) |
| web: `services/nodeChangeFeed/nodeChangeFeed.ts` | Socket, backoff and node change for a feed | Reuse |
| `docs/design-cases.md` Case 64 of the source commit | A mark needs a row: a waiting run must stay listed | D-8 |

Remaining uncertainty: the native runtime with a real model (ASM-001).

## Intended Change

Every agent the user can write to gets one tool. A call stores one open request, shows a card in place of the call's own line, and puts a hand
on the rows that lead to it. His answer is an ordinary message; when the agent reads it, the request is closed.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-010, UC-013 to UC-016. Areas: the tool and its exposure on every runtime; the owner of open requests with file and feed;
  the run lists' "listed while it waits"; the card, the marks, the send path and the phone in the web; the documents
- Derived consumers of the new record: the feed (marks, and whether a card is open); `get_agent_status`; the run history's limit; the web's older-runs fold. Of the new tool call: the work journal's line; the web's tool-call line. Of the answer text: the chat's message,
  the run's title in the lists
- Deliberately left alone: how a message from the box is delivered, its failure notice in the box and the tray; `/ws/run-status` (per live run; a
  waiting agent may not be live); the application SDK and its hosts; system prompts; Approve/Deny; the runtimes' own question tools;
  `list_running_agents` (its entries cross nodes through a reader that refuses unknown fields; DEC-018)
- Follow-ups: FU-001 to FU-005

## Terminology

- **User action request**: what an agent asks of the user with `request_user_action`. **Open** until the agent reads a message from the user, a new
  request replaces it, or its run is put away.
- **Put away**: he archives or deletes a run. An archive puts away the runs below it too: they stay under it and have no row of their own. After a delete
  each of them has its own row, so it is not put away.
- **Card**: the open request in the chat. **Mark**: the hand on a row.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001, 002, 013 | New | The question is text in a reply | DS-001 ask, DS-002 show, DS-003 answer | 001-003 |
| UC-003 | New | A message | DS-003, entered from the message box | 003 |
| UC-004 | New | None | DS-001: the owner replaces the agent's request | 001, 002 |
| UC-005 | New | Only the status | DS-002 at the lists | 002, 004 |
| UC-006 | New | None | The owner loads its file at start (DS-005); each window gets the whole list on connect | 002, 005 |
| UC-007 | New | None | DS-001 ends at the check with a reason | 001 |
| UC-008, 009 | New | Text, or nothing | D-3 to D-5: the texts reach the model | 006 |
| UC-010 | New | None | Archive, delete: DS-008 ends the request. Task closed, member removed: DS-002, the feed leaves it out. Stop: nothing changes | 002, 008 |
| UC-014 | New | Text over the peer's stream | The card decides from the chat; DS-003 over the peer's sender | 003 |
| UC-015 | New | `get_agent_status` -> `DelegatedAgentStatus` -> live activity | Same, and it asks `UserActionRequests.openRequestOf` | 007 |
| UC-016 | Changed | `archiveStoredAgentRunGroup` -> catalog, past the guard | -> `archiveStoredRun` -> guard; its reasons -> GraphQL -> `runGroupArchiveSummary` | 008 |
| UC-011 | Passing through | The catalog's application route | Same, with D-2 | 006 |
| UC-012 | Passing through | `claude-sdk-client.ts`, `grok-build-launch-profile.ts` | Unchanged | - |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/request-user-action-1016/ui-ux-spec.md` | Look, words, keys and states of card, answer and hands | REQ-002 to REQ-011, REQ-015, REQ-016 | Behavior-defining; its file names are not prescribed | Approved |
| `evidence/tool-use-measurement.md` | Do models use it; the exact texts | REQ-013, AC-012 | The shipped texts are copied from it | Complete |
| `handoffs/product-design-revision-3.md`, `-4.md` | How the design was reached | REQ-003, REQ-010 | The UI specification replaces them | History only |
| Design branch `design/request-user-action-1016` | Running UI reference | same | How the rows carry the mark | Product Team's |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`, four, each where this change has to pass
- Structural triggers:
  - Repeated policy: "is an MCP call" in six places of the Antigravity converter. Response: one predicate (D-5)
  - Repeated policy: wrapper text of a sent message is taken off in two places, and a third wrapper comes. Response: one owner (D-10)
  - A shared step that assumes its caller: sending assumes that the message box is the source. Response: the message carries its draft or none (D-9)
  - One rule in two places: names an application may not use (catalog, readiness). Response: one policy on the adapter (D-2)
- Deliberate deviations: the tool reaches its owner through a process binding (Principle 13). Tools are built by registries without a
  composition; the existing case is `pending-remote-starts-binding.ts`. It is set once, throws when missing, and hides no cycle
- Root cause classification: `Duplicated Policy Or Coordination`, `Boundary Or Ownership Issue`
- Refactor needed now: `Yes`, those four, each limited to the named files
- Rationale: without them the new case would be a third copy, a seventh comparison, or a second way to send
- Intentional deferrals: FU-001. Residual risk: none for the behavior in scope

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Shown to the user: the tool's input, settled with him on 2026-12-30, and what `get_agent_status` says of an agent that waits (F; his wish of the same day).

| Record / Message | Boundary | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| **A. The call** `request_user_action` | Agent to server; kept in the agent's history; to the web with the call | `action` | `answer_questions`, `review_files` or `other` | Agent | Check, card |
| | | `questions[]` | 1 to 10, with `answer_questions` only: `text`; `choices?` two or more, all different; `multiple?` only with `choices`; `optional?` | Agent | Check, card |
| | | `reference_files[]` | With `review_files` only: absolute paths of existing files | Agent | Check, card |
| | | `action_name` | With `other` only: 1 to 60 characters | Agent | Check, card |
| | | `computer_id?` | With `other` only: a computer this agent may use | Agent | Check, card (Show) |
| **B. The result** | Server to agent; history; web | `request_id` | The request | Tool | Card: open or closed |
| | | `message` | What happens next | Tool | Agent |
| **B2. A refusal** | Same | `error.code` = `USER_ACTION_REQUEST_REFUSED`, `error.message` | Why, so that the agent can call again | Tool | Agent; the ordinary failed-call line |
| **C. Open request** | `<appDataDir>/user-action-requests/open-requests.json`: `{ requests: [...] }` | `requestId` | `ua_` and 10 hex characters | Owner | Owner, feed |
| | | `agentRunId` | Who asked | Owner | Owner (closing), feed |
| | | `run` | `{ rootSubjectKind, rootRunId }`: the run the agent is in | Owner | Feed (rows above), delete |
| | | `request` | What it asked: A as the parser gives it, with the call's own field names | Owner | F |
| **D. The feed** `/ws/user-action-requests`, server to client: `type` = `USER_ACTION_REQUESTS`, `payload.requests[]` | | `requestId` | The request | Feed | Card |
| | | `agentRunId` | The agent whose row has the hand | Feed | Marks |
| | | `runIds[]` | Every run whose folded row hides it, the agent's included | Feed | Marks, run history |
| **E. His answer** | The text of an ordinary user message | Text form below | Questions and answers | Web | Agent; the chat |
| **F. What a delegating agent reads** | `get_agent_status` to an agent | `waiting_for_user` | C's `request`, unchanged; left out when nothing is open | `DelegatedAgentStatus` | Agent |

- Identities: one agent has at most one open request; `requestId` joins B, C and D. The card reads the request from the call (A). C keeps
  a copy for F only: it is written once with the request, never changed, and goes with it, so the two can't differ.
- Lifecycle of C: written by a successful call, in the place of the agent's earlier one; removed when the agent reads a message of the user (except one that was
  waiting when it asked), or when its run is put away: archived or deleted, or archived above it (D-15). A closed Task, also one that another node closed, and a removed member
  leave the record and take it out of D, since a Task can be opened again and a member put back. A stop changes neither.
- The whole list is sent on connect and on every change. It is a handful of entries.

```jsonc
// A. Models sometimes write a list as JSON text; both forms are valid.
{ "action": "answer_questions", "questions": [
  { "text": "Which offer should I accept?", "choices": ["The local one", "The cheaper one"] },
  { "text": "From which day?", "optional": true } ] }
{ "action": "review_files", "reference_files": ["/Users/x/report.md"] }
{ "action": "other", "action_name": "Sign in to the shop", "computer_id": "cmp_1a2b" }
// B, B2
{ "request_id": "ua_1f2e3d4c5b", "message": "The user is asked. ..." }
{ "error": { "code": "USER_ACTION_REQUEST_REFUSED", "message": "questions[0] needs at least two choices, or none." } }
// C
{ "requests": [ { "requestId": "ua_1f2e3d4c5b", "agentRunId": "researcher_9",
  "run": { "rootSubjectKind": "agent_team", "rootRunId": "team_7" },
  "request": { "action": "answer_questions", "questions": [
    { "text": "Which offer should I accept?", "choices": ["The local one", "The cheaper one"] }, { "text": "From which day?", "optional": true } ] } } ] }
// D: researcher_9 is in team_7, which planner_3 delegated to
{ "type": "USER_ACTION_REQUESTS", "payload": { "requests": [
  { "requestId": "ua_1f2e3d4c5b", "agentRunId": "researcher_9", "runIds": ["researcher_9", "team_7", "planner_3"] } ] } }
// F: an agent; a Team has the field on the member that waits
{ "target_agent_run_id": "writer_4", "name": "writer", "status": "idle",
  "waiting_for_user": { "action": "review_files", "reference_files": ["/Users/x/report.md"] } }
```

```text
E. Before the first day, please call them.

[Answers to your request_user_action]
> Which offer should I accept?
The local one

> From which day?
Monday
```

Rules of E: his own words first, if any; then the marker line; then one block per answered question, `> ` before each line of the question, the answer
under it; unanswered questions are left out. Several picked choices are joined in the agent's order. A line of an answer that begins with `>` (or with
spaces and `>`) gets one more space in front, taken off when it is read. For the other actions the question is the request's name:
`> Review 1 file` with `Looks good`, `> Sign in to the shop` with `Done`. No answer at all: `> Answer 2 questions` with `No answer`. It is read back only when the
marker starts the text or follows an empty line, and everything after it has this form; else it is ordinary text.

The order is meant: in the text his own words come first, so that a block needs no end mark; in the chat the message shows the answers and then his words, as the
UI specification has it (UXJ-004, TR-010, VIS-018). `UserMessage.vue` arranges it from what D-10 reads.

### Data Contract Validation

| UC | Step | Reads | Writes | Served |
| --- | --- | --- | --- | --- |
| 001, 002, 013 | Ask | A | C, B | Yes, live on three runtimes |
| 001 | Show, answer | A, B, D | E, then C removed | Yes, live |
| 003 | Message with filled-in answers | A | E | Yes |
| 004 | Ask again | C | C replaced | Yes |
| 005 | Find the row | D | - | Changed: `runIds` got the delegating agent of each step up (the source branch's open finding CR-001) |
| 006 | Restart | C | D | Yes, live |
| 007 | A wrong call | A | B2 only | Yes |
| 010 | Archive, delete | C, the run tree | C, then D | Changed: archive left C and D as they were, so an open chat on a second device kept the form (SR-015, CR-005) |
| 010 | Close the Task, here or on the delegating node; remove the member | C, the run tree, the runs other nodes closed | D | Changed: a Task closed by another node was not looked at (SR-015) |
| 001 | A message sent before the request, read after it | - | - | Changed: remembered in memory at ask time. No field: a waiting message does not outlive a restart |
| 014 | Another node | A, B in the chat | E | Yes, without C and D |
| 015 | `get_agent_status` | C | - | Changed: C had no content, so the reader could only say "waits"; now `request` (SR-013) |
| 011 | An application's tool of the same name | Its own arguments | - | Yes: its call has no `action` of ours, so the web shows the ordinary line |

- Checks run: the prototype's runs `c1` and `c2` (2026-12-30), described in the investigation notes
- Changes the validation caused: the two marked above; earlier, `action` with a flat list of arguments instead of alternative shapes, which not every provider takes

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Subject: a new file, C. No existing file is read or changed. autobyteus-54 was never released, so no older form exists.
- Reader: no file means no request. A file that can't be read is taken as empty, and an entry with a wrong field is left out, each with a warning; the file is
  not touched until the next change. The app starts in every case (DESIGN.md rule 7).
- Decision: `Not Affected` (new data only). No version field, no migration.

## Data-Flow Spine Inventory

| Spine | Scope | Use cases | Attached at | Start | End | Governing owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 Ask | Primary | 001, 002, 004, 007, 013 | - | The agent's call | Stored request and result, or refusal | `UserActionRequests` |
| DS-002 Show | Return-Event | 001-006, 010, 013 | DS-001 and DS-003 at `UserActionRequests`, after each change | A changed set | Card and hands in every window | `UserActionRequestsFeed` |
| DS-003 Answer | Primary | 001-003, 013, 014 | - | Send, Done, Looks good, or the message box | The agent reads it; the request is closed | The run's sender (web); `UserActionRequests` (closing) |
| DS-004 Keep listed | Return-Event | 005 | DS-002 at the feed | A waiting run is older than the list's limit | Its row is there | `AgentRunHistoryService`; web `runListStore` |
| DS-005 Load | Bounded Local | 006 | Server start, at `UserActionRequests` | File | Set in memory, first list | `UserActionRequests` |
| DS-006 Offer | Primary | 008, 009, 011 | - | A run starts | The model sees the tool, or the application's own | Exposure, catalog |
| DS-008 Put away | Primary | 010 | - | He archives or deletes a run, or a group of them | Its request is gone, and DS-002 follows | `DelegatedWorkGuard` (which runs); `UserActionRequests` (the set) |
| DS-007 Read the status | Primary | 015 | - | A delegating agent's `get_agent_status` | Status, and `waiting_for_user` | `DelegatedAgentStatus` |

**Area:** the files of Target Mapping.

## Primary Execution Spine(s)

```text
DS-001  Agent -> tool (MCP adapter | native tool) -> requestUserAction -> parse -> files / computer check -> UserActionRequests.ask -> file -> result
DS-003  Card | message box -> activeContextStore -> AgentInteractionPort.send(message) -> the run's sender -> server input queue
        -> the agent reads it -> USER_MESSAGE -> UserActionRequests (closes)
        accepted:      sender -> 'delivered' -> activeContextStore -> userActionRequestsStore.markAnswered -> card and hands go
        not delivered: node's refusal, or a lost connection -> stream service rejects the send -> sender -> failLocalSubmission
                       box:  shown at the box or in the chat, as today -> 'not_delivered' -> nothing is marked
                       card: the message leaves the chat, the error goes on -> activeContextStore -> card (its notice; answers kept)
DS-008  Archive | delete (Agent, group of Agent runs, Team, Org and each of its units) -> DelegatedWorkGuard.guard -> perform
        success: archive -> [the run, every run below it] | delete -> [the run] -> UserActionRequests.runsPutAway -> file, onChange -> DS-002
        refused or failed: nothing is told
DS-006  Run config -> exposure (names) -> catalog (routes) -> session -> initialize.instructions + tools/list -> model
```

## Return Or Event Spine(s) (If Applicable)

```text
DS-002  UserActionRequests.onChange | tree change | a run closed or opened again by the node that delegated it -> UserActionRequestsFeed.recompute -> /ws/user-action-requests
        -> web feed client -> userActionRequestsStore -> card (open?) and useWaitingMarks -> rows, strip, phone's way back
DS-004  feed.has(runId) -> AgentRunHistoryService (limit); store.isWaiting(runId) -> runListStore (fold)
```

## Bounded Local / Internal Spines (If Applicable)

- **The feed's recompute** (DS-002 at the feed): change, mark stale, one computation at a time, a change during it computes once more, send only
  when the list differs. It exists since the tree answers asynchronously.
- **Following runs** (DS-003 at the owner): run published, subscribe, `USER_MESSAGE`, close; run released, unsubscribe. The requests stay.

## Spine Narratives (Mandatory)

- **DS-001.** The shared parser checks the call; a wrong one ends with a reason. Then the server checks what only it can: each file exists, the computer is among
  those this agent may use. The owner finds the live run, takes the run's root from its config, notes the user's messages that are already waiting,
  replaces the agent's request, writes the file, tells its listeners, and answers the ID. If the file can't be written, the old set stays and the call is refused.
- **DS-002.** For each open request the feed walks up: the agent, its run, the agent that delegated it, that agent's run, and so on, and the Orgs that hold them.
  A closed Task or a removed member on the way leaves the request out, and so does a run whose delegating node closed its Task. The web holds the last list. A request he has just answered on this device is
  hidden there at once (AC-017).
- **DS-003.** The card, or the message box, makes one outgoing message. The run's one sender delivers it. From the card there is no draft, so the box is left alone
  and every failure, the node's refusal too, comes back to the card, where his answers still are (D-9 has the step for each of the four senders). When the agent reads the message, the owner closes the request.
- **DS-008.** Every archive and delete passes the guard. After it succeeded, the guard names the runs that he can no longer find, and the owner drops their requests. The feed
  sends the shorter list, and every window closes the card and takes the hands away, also in a chat that is open on another device.
- **DS-006.** Names come from the run's config: a member context and no application context. The catalog gives the application's route where it has one.

## Spine Actors / Main-Line Nodes

Tool adapter, `requestUserAction`, `UserActionRequests`, `UserActionRequestsFeed`, the web's requests store, card, outgoing message, the run's sender.

## Ownership Map

```text
parseUserActionRequest (autobyteus-agent-presentation-contracts/src/user-action-request.ts; planned)
- Decides: which arguments go with which action, their limits, the reason of a refusal; that a list may be written as JSON text
- Holds, creates, starts, publishes: none (pure)
- Used by: DS-001 (server), DS-002 (the card reads the call with it)
- Does not own: whether a file or computer exists (requestUserAction), names on screen (web)

requestUserAction (server: agent-tools/user-action/request-user-action.ts; planned)
- Decides: the checks only the server can make; the form of result and refusal
- Used by: DS-001, from the MCP adapter and the native tool
- Does not own: requests (UserActionRequests), computers (ComputerManager)

UserActionRequests (server: user-action-requests/user-action-requests.ts; planned, from the source commit)
- Decides: when a request opens, is replaced, closes; that an application's run can't ask here. It is told which runs were put away and does not work that out
- Holds or writes: the open requests with what each asks, and their file; in memory, the messages that were waiting at ask time
- Creates: request IDs. Publishes to: its listeners (the feed)
- Used by: DS-001, DS-003, DS-005
- Does not own: the rules of a request (the parser), which rows it concerns (the feed)

UserActionRequestsFeed (server: user-action-requests/user-action-requests-feed.ts; planned, from the source commit)
- Decides: which runs a request concerns; when it is left out
- Holds: the last list. Publishes to: the WebSocket's connections
- Used by: DS-002, DS-004 (has)
- Does not own: which runs are listed (AgentRunHistoryService), relationships between runs (DelegationIndex, OrgContainerPort)

Exposure (server: agent-execution/shared/runtime-agent-tool-exposure.ts; existing, modified)
- Now: names from the definition, the member context and the platform
- After: also this tool, for a run with a member context and without an application context, and the one fact
  requestUserActionEnabled, "this run has the platform's tool", which every other place asks
- Does not own: whose tool of one name wins (catalog)

AgentToolMcpCatalog (server; existing, modified)
- Now: refuses an application's tool with the name of a static adapter
- After: only where the adapter reserves its name; answers the reserved names

DelegatedWorkGuard (server: run-history/services/delegated-work-guard.ts; existing, modified)
- Now: refuses an archive or delete while a run one step below with an open Task works; tells the tree of a delete
- After: also decides which runs an archive or delete puts away, and tells them once it succeeded (D-15)
- Does not own: what follows from it (UserActionRequests)

userActionRequestsStore (web: stores/userActionRequestsStore.ts; planned, from the source commit)
- Decides: whether a request is open for this window (listed by the node, and not just answered here)
- Holds: the node's last list; the IDs answered here, until the request is gone (D-13)
- Tells: userActionAnswersStore which requests are gone
- Used by: card, marks, run lists

userActionAnswersStore (web: stores/userActionAnswersStore.ts; planned)
- Holds: what he filled in, by request ID, until the request is gone (D-13)
- Used by: DS-003 from the card and from the message box
- Does not own: the message's text form (answerMessage), sending

answerMessage (web: utils/userActionRequests/answerMessage.ts; planned)
- Decides: the text form E, in both directions
- Used by: DS-003, the chat's message, titles

AgentInteractionPort (web: types/workspace/activeAgentWorkspaceTarget.ts; existing, modified)
- Now: send(content, paths); the standalone sender ignores both and reads the box
- After: send(message) answers 'delivered' or 'not_delivered'; the message says what it holds and which draft it came from, if any
- Does not own: delivery (the senders)

localUserSubmission (web: services/runSubmission/localUserSubmission.ts; existing, modified)
- Now: clears the box, gives the draft back
- After: does so only for a message with a draft; without one it takes the shown message back and throws the error on

AgentStreamingService with AgentStreamSendAdmissions (web: services/agentStreaming/; existing, modified)
- Now: a refused send resolves, or rejects for a send with mentions; the projector shows the refusal in the chat in both cases
- After: a refused send answers 'refused' instead of nothing; one marked refusalFor 'sender' rejects with the node's reason and
  is not shown in the chat

AgentConversationFeed (web: components/workspace/agent/; existing, modified)
- Now: the only one that moves the chat, and that asks for earlier pages
- After: opens at an open request's card instead of the end, and reads the pages up to it (D-14)
- Does not own: which request is open (useShownOpenRequest)
```

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade | Owner behind it | Why | Must not own |
| --- | --- | --- | --- |
| `RequestUserActionMcpAdapterProvider`, `RequestUserActionTool` | `requestUserAction` | Two runtimes' tool forms | Checks; texts (the tool's contract file) |
| `/ws/user-action-requests` | `UserActionRequestsFeed` | Transport, gated | Which requests |
| `useUserActionRequests` (web) | The web's feed client | The shell's lifetime | State |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Risk if on the main line |
| --- | --- | --- | --- | --- |
| Tool texts, schema, server instructions (D-3, D-4) | 006 | Exposure | What the models read; measured texts | Texts drift between runtimes |
| Antigravity's other name (D-5) | 001 | Its converter | Give the call its own name back | Every reader learns a second name |
| Work journal line | 001 | Journal | "Ask the user: ..." | - |
| Marks (`useWaitingMarks`) | 002 | Rows | Hand or none for a row | Twelve rows decide it, each its own way |
| Reading the list while it is off screen (`useRunHistoryPolling`) | 004 | Strip, phone's way back | The list is fresh while anything waits | A mark without a row (Case 64) |
| The shown agent's open request, and whether the chat holds its call (`useShownOpenRequest`) | 002 | Feed | One answer for the feed | The feed learns stores and tool calls |
| The field he types in stays above the phone's keyboard (`useFieldAboveKeyboard`) | 002 | Card | When the keyboard takes its room | - |

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Found | Decision |
| --- | --- | --- | --- |
| A tool whose result becomes a card | tool result cards, `pending_` | `pending-remote-starts*.ts`; web `DelegationLaunchCard.vue`, `utils/delegationToolResult.ts` | Same pattern, new owner: another record and lifecycle |
| Follow every run's events | `AgentRunPlatformNoticeSource` | `runEvents.detector`, `AgentRunActivity` in the notice slot | Reuse the slot |
| Relationships between runs | delegation, container | `DelegationIndex.chainOf/parentOf/currentTaskOf/standingOf`, `OrgContainerPort` | Reuse |
| JSON file, atomic | `atomicWriteJsonFile` | `run-history/store/atomic-json-file-writer.ts` | Reuse |
| A node feed in the web | `NodeChangeFeed` | `services/nodeChangeFeed/nodeChangeFeed.ts` | Reuse |
| Earlier rows of a chat | `load-earlier` | `useEarlierHistory`, asked by the feed | Reuse; nothing new is read |
| A person's draft by an ID | `chatDraftStore`, `AgentContext.requirement` | Both are the message box's | New store: another key and lifecycle |
| Open a file or computer from the chat | `file-path-action`, `useComputerFocus`, `useMobileNavigation` | All present, computer and phone | Reuse |
| Lists as JSON text | `autobyteus-ts/tools/tool-argument-json-text.ts` | Native tools and server parsers | The same rule in the shared parser: the web can't import that package, and the parser is the only reader of these arguments |
| Waiting state in `/ws/run-status` | `RunStatusService` | Statuses of the runs a window asks for, by live run | Not extended: a request outlives its live run, and must be known for rows not asked for |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same everywhere | Action |
| --- | --- | --- | --- | --- |
| What the agent asks | User action request, `UserActionRequest`, `user-action-requests` | Yes | Yes | GLOSSARY entry |
| The sign on a row | "Needs you" (tooltip, screen reader); "waiting" in code | Yes | Yes | GLOSSARY entry names both |
| What he fills in | answers | Yes | Yes | - |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason or change |
| --- | --- | --- | --- | --- |
| 1 | Is a request open? | Node's owner; web store; the chat of a peer's run | One owner | The node decides. The web hides an answered one until the node agrees (display only). For another node's run this node has no list; `requestOpenInChat` applies the same rule to the chat, in one file, only for that case (DEC-016) |
| 1 | "This run has the platform's `request_user_action`" | D-3's listed names; the catalog's adapter; D-4; D-5 | One owner | `requestUserActionEnabled` of the exposure. The name alone doesn't say it: an application's agent lists its own tool under it |
| 1 | When is a request gone for this window? | Requests store; answers store | One owner | `userActionRequestsStore` decides and tells the other (D-13) |
| 1 | Who shows that a send failed | Projector; box; card | One owner per send | The message's origin decides: with a draft as today, without one the card alone (D-9) |
| 1 | What is asked | The call; C's `request` | Separate owners | An unchanging copy with the request's lifetime. The card reads the call, `get_agent_status` the copy, since a stopped agent's history would have to be searched for it |
| 1 | Who moves the chat | Feed; the card | One owner | The feed (D-14) |
| 1 | Argument rules | JSON schema; parser | Separate owners | The schema tells models the form and can't say which arguments go together; the parser decides. A test feeds the schema's examples through the parser |
| 1 | Names applications can't use | Catalog; readiness | One owner | `catalog.listToolNamesReservedFromApplications()` |
| 1 | "Is an MCP call" on Antigravity | Six comparisons | One owner | `isAgyMcpToolCall` |
| 1 | Wrapper text of a sent message | `collaboratorMentionText`, `runTreeSummary` | One owner | `utils/conversation/sentUserMessage.ts` |
| 1 | Which runs were put away | The guard; the three run services, which told deletes themselves | One owner for the requests | The guard tells `runsPutAway`. The services go on telling deletes to the episodic catalogs and the closed runs, which hear no archive (D-15) |
| 1 | A run that waits is listed | Server limit; web fold | Separate owners | Each decides over its own list; all ask the one set |
| 2 | What the message box gets back on failure | `localUserSubmission.returnDraft`; the Team and Org senders put it back themselves on other failures | One owner | The draft is on the message, and `failLocalSubmission` gives it back in every case; the two copies go |
| 2 | His filled-in answers after Send | Answers store; shown message | Separate owners | The store keeps them until the request leaves the list, for a failed send |
| 3 | Nothing new | | | Settled |

## Ownership Boundaries

- Only `UserActionRequests` changes the set. The tool asks it; nobody else calls `ask`.
- The web never writes a request and never tells the node "answered": the message itself does it.
- Components ask `useWaitingMarks` and `useUserActionCard`; they don't read the feed or the senders.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden | Fix if too thin |
| --- | --- | --- | --- | --- |
| `UserActionRequests` | File, run subscriptions, waiting messages | Tool, feed, composition, and through it the guard | Reading the JSON file elsewhere | Add a query |
| `UserActionRequestsFeed` | Tree walk | WebSocket, run history (`has`) | A row computing "above" itself | Add to D |
| `AgentInteractionPort.send` | The run's sender | `activeContextStore` | A card calling a run store | Extend `OutgoingUserMessage` |
| `answerMessage` | The marker and block form | Stores, `sentUserMessage` | Matching the marker elsewhere | - |

## Dependency Rules

| From | To | Used by | |
| --- | --- | --- | --- |
| server `agent-tools/user-action` | `user-action-requests`, `computers` (types), contracts package | DS-001 | Allowed |
| server `agent-execution/shared/runtime-agent-tool-exposure` | `agent-tools/user-action/request-user-action-tool-contract.ts` only | DS-006 | Allowed, like the other tool contracts |
| server `user-action-requests` | contracts package (the request and its parser, also for its file), `agent-execution/domain`, `agent-collaboration` (identity, tree), the `run-history/store` writer | DS-001, DS-002 | Allowed |
| server `run-history` | `user-action-requests` | - | Forbidden: it takes `WaitingRuns` (`has`), and the guard `runsPutAway`, from the composition |
| server `user-action-requests` | `agent-tools`, `application-*`, `run-history/services`, `remote-collaboration` | - | Forbidden: the feed takes `{ has(run), onChange(listener) }` of the runs other nodes closed from the composition |
| server `agent-collaboration` | `user-action-requests` | - | Forbidden: `DelegatedAgentStatus` takes `{ openRequestOf(agentRunId) }` from the composition; the request's type comes from the contracts package |
| web `components/conversation/userAction` | composables, `utils/userActionRequests` | DS-002, DS-003 | Allowed |
| web card and marks | `stores/agent*RunStore`, `services/userActionRequests` | - | Forbidden |
| web `utils/userActionRequests` | stores | - | Forbidden (pure) |
| web `types/workspace/outgoingUserMessage.ts` | types only | DS-003 | Allowed. `services/runSubmission` and the port take their message type from it, never from each other: that closed a cycle `services/runSubmission` <-> `types/workspace` |
| web `AgentConversationFeed.vue` | stores | - | Forbidden, as today: it gets the open request as a property |

| Contract | Owner | Files that import it | Step |
| --- | --- | --- | --- |
| Tool name, texts, schema | `request-user-action-tool-contract.ts` | Exposure, both tool forms, instructions, journal | 001, 006 |
| `UserActionRequest` (A) | Contracts package | Tool, card, `UserActionRequests`, `DelegatedAgentStatus` | 001, 002, 007 |
| `OutgoingUserMessage`, `ReturnableDraft`, `SendOutcome` | `types/workspace/outgoingUserMessage.ts` | The port, the four senders, `localUserSubmission`, `activeContextStore`, `chatLaunchService` | 003 |
| Feed message (D) | `user-action-requests-feed.ts`; web `types/userActionRequests.ts` | WebSocket route; web feed client | 002 |

Collaborators: `UserActionRequests` and the feed are built in `build-studio-server.ts` and passed on. One process binding,
`configureRequestUserAction({ requests, computers })`, is set there after the computers are composed and before any run starts; a missing one throws
"not available on this server". The standalone application host does not set it: it has application runs only, which never get the tool.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `parseUserActionRequest(args)`: the request, or the reason of a refusal | A | Check and normalise | - |
| `requestUserAction(args, agentRunId)` | A to B | Server checks, ask, result | Agent run ID |
| `UserActionRequests.ask(agentRunId, request)`, `openRequestOf(agentRunId)`, `open()`, `onChange()`, `runsPutAway(runs)` | C | The set; `runsPutAway`: the requests of the agents in these runs go; `openRequestOf`: what this agent itself has open, or null | Agent run ID; root identity |
| `UserActionRequestsFeed.subscribe`, `has(runId)` | D | The list | Any run ID (unique over kinds) |
| `archiveStoredAgentRunGroup({ workspaceRootPath, agentDefinitionId })` | A group of Agent runs | `archivedRunIds`, `activeRunIds`, `failedRunIds`, and now `failureReasons` | Folder and agent definition |
| `AgentInteractionPort.send(message)` | A message | `'delivered'`: the node has it. `'not_delivered'`: it has not, or may not, and he has been shown that. Rejects: it is not delivered and nobody has shown it yet; always so without a draft | The port's run |
| `userActionRequestsStore.markAnswered(id)`, `forgetPeerRequest(id)` | D and this window | D-13 | Request ID |
| `useWaitingMarks()`: `handOn(row)`, `anotherWaits(agentRunId)` | Marks | The one rule | `{ agentRunId?, runIds, folded }` |
| `useUserActionCard(segment, runId)` | Card | State, fields, send | Request ID |

```ts
type OutgoingUserMessage = Readonly<{
  text: string                              // as the agent reads it, without the skill line
  attachments: readonly ContextFilePath[]
  /** What the message box gets back when it is not delivered. null: it did not come from the box, which stays as it is. */
  draft: ReturnableDraft | null             // requirement, skill names, mentions
}>
type SendOutcome = 'delivered' | 'not_delivered'
```

What they add beyond forwarding: `OutgoingUserMessage` carries the one fact the senders guessed, where it came from; `useWaitingMarks` holds the folded rule.

## Interface Boundary Check

| Interface | Singular | Identity explicit | Ambiguity | Action |
| --- | --- | --- | --- | --- |
| `ask` | Yes | Yes | Low | - |
| `send`'s answer | Yes | - | Low: one meaning for every sender | - |
| `feed.has` | Yes | Yes | Low: run IDs are unique over kinds | - |
| `send(message)` | Yes | Yes | Low | - |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| Contracts package | The request's type and check | 001, 002 | Extend |
| server `user-action-requests/` | Open requests, feed | 001-003, 005 | Create New: own record and lifecycle, used by tools, WebSocket and run history |
| server `agent-tools/user-action/` | The tool | 001, 006 | Create New |
| server runtime backends | How each runtime offers it | 006 | Extend |
| web `utils`, `composables`, `stores` for user action requests | Card logic, marks | 002, 003 | Create New |
| web `services/runSubmission`, run stores | Sending | 003 | Extend |

## Draft File Responsibility Mapping

The draft had the request's check in the server and a second reading of the arguments in the web, as the source branch did. With three actions that would be the
same rules twice, so it moved to the contracts package. Nothing else changed between draft and final.

## Reusable Owned Structures Check

| Structure | File | Why shared | Redundancy removed | Must not become |
| --- | --- | --- | --- | --- |
| `UserActionRequest` and its parser | contracts `user-action-request.ts` | Server and web read the same call | Yes: a union by `action`, each with its own fields | A place for display texts |
| `sentUserMessage` | web `utils/conversation/sentUserMessage.ts` | Chat and titles | Yes | A formatter of agent messages |
| Section run IDs | web `utils/sectionRunIds.ts` | Folder and Project rows | Yes | - |

## Shared Structure Tightness Check

| Structure | One meaning per field | Redundant removed | Overlap risk | Action |
| --- | --- | --- | --- | --- |
| `UserActionRequest` | Yes | Yes | Low | - |
| D entry | Yes: `agentRunId` is the hand's row, `runIds` the rows that can hide it | `agentRunId` is in `runIds` too, so "listed because it waits" asks one set | Low | - |
| `OutgoingUserMessage` | Yes | Yes: `BeginLocalUserSubmissionOptions.draft` becomes this one | Low | - |
| C's `request` | Yes | The same type as A's, no second form | Low: it never changes | - |

## Final File Responsibility Mapping

One file, one owner from the Ownership Map; the files are listed once, in Target Mapping.

## Applied Patterns (If Any)

Observer: the run-lifecycle slot and the owner's listeners. Adapter: the two tool forms. Union by `action`.

## The Design Decisions In Detail

**D-1 Who gets it.** `resolveRuntimeAgentToolExposure` and `buildRuntimeAgentToolExposure` take the run's
`Pick<AgentRunConfig, "memberExecutionContext" | "applicationExecutionContext">` instead of the member context. The name is added when there is a member context and no
application context. A system run has no member context, an application's run has an application context (AC-013). The exposure says this as one fact,
`requestUserActionEnabled`: "this run has the platform's tool". It is not derived from the names, since an application's agent lists its own tool of this name. The adapter's
`isAvailable`, D-3, D-4 and D-5 ask this and nothing else.

**D-2 The same name in an application.** `AgentToolMcpToolAdapter` gets `applicationCollisionPolicy?: "reserve_name" | "application_tool_wins"`, default `reserve_name`; only
this adapter uses the second. The catalog throws only for a reserved name. `listToolNamesReservedFromApplications()` replaces `listStaticAdapterToolNames()`, and the property it
feeds is renamed `reservedToolNames` on its way to the readiness check. `isAvailable` is `runtimeExposure.requestUserActionEnabled`. Another MCP server's tool of this name loses
(`protect_static_adapter`), and so does an extension's, as today. On the native runtime the application's routes already win (`application-agent-tool-composer.ts`); if an
application's agent lists the name without having the tool, the owner refuses, since the run is an application's.

**D-3 Native runtime.** The listed names given to `AgentConfig` are the four base tools, and this one with `requestUserActionEnabled`.

**D-4 Server instructions.** `initialize` answers `instructions` when the session's `runtimeExposure.requestUserActionEnabled` is true. The text is the measured one; a test holds it under 250 bytes.

**D-5 Antigravity.** `agy-agent-run-backend-factory`, which has the exposure at start and at restore, gives the capsule `eagerTools`: this name with `requestUserActionEnabled`, else none.
The capsule passes it on, and `agy-mcp-config-materializer` writes `tools: { <name>: { eager: true } }` for each. `agy-mcp-tool-call.ts` owns
`isAgyMcpToolCall(name)` (the wrapper, or the prefix `mcp_autobyteus_agent_tools_`) and the projection of both forms: the tool's own name, arguments without `toolSummary`.
The other files ask the predicate.

**D-6 The check.** Pure rules in the contracts parser; then files (each exists and is a file) and the computer (`listUsable`). The first wrong thing is named with its place. An empty
list or text counts as not given. A refusal leaves the open request as it is.

**D-7 Closing.** `USER_MESSAGE` of the asking run closes, unless its `message_id` was among the user's queued messages at ask time (`getInputStateSnapshot()`, `state` `queued`,
`sender_type` `user`). That set lives in memory with the request. Messages between agents, notices and Continue are not a `USER_MESSAGE` and don't close.

**D-8 A mark has a row.** Server: an agent's listed runs are the newest ones and each older one that `waitingRuns.has`. Web: `runListStore` never folds a waiting run;
`runHistoryRetiredRuns` counts the window from the newest only, and has no other rule for waiting runs (D-15); `projectRunsStore` reads again when another set waits; `useRunHistoryPolling` keeps the list fresh while something
waits and the list is not on screen. Strip and the phone's way back are lit only for a request that has a listed run and whose agent is not the one on screen.

The mark's one rule: a row has a hand when its own agent asked, or when it is folded and one of its runs is in a request's `runIds`. Rows without an agent (folder, group, Team,
Org, Project) have only the second half. A Task's page shows top runs only, so its line counts as folded.

**D-9 One way to send.** `activeContextStore` builds the message:

- `send()` from the box: his own words, and after them the filled-in answers of the shown agent's open request, if any (AC-005); `draft` is the box's.
- `sendAnswer(agentRunId, text)` from the card: only when that agent is on screen and can be written to; no attachments, no mentions, `draft: null`.

Both note the shown agent's open request before they send. `'delivered'` marks that one as answered; `'not_delivered'` and an error mark nothing. A request that
the agent makes while the message is on its way is another one and stays open.

All senders take the message; mentions are looked for in the draft's own words. A launch (`chatLaunchService`) passes a message made from its draft. `beginLocalUserSubmission`
clears the box only for a message with a draft. `failLocalSubmission`: with a draft as today, with the Team's and Org's own putting-back moved into it; without one, the shown message
goes back unless the outcome is unknown, no notice is put over the box, the run's status stays, and it throws the error on; no sender catches it. The card then says which of three it was: not sent,
unknown, or refused with the node's reason, all three with the look of the UI specification's delivery notice. It keeps the answers. While it is sent his message
already stands under the card, as each message of his does today, and goes again when it did not arrive. While `submissionPending`, the card's Send waits like the box's. After a delivered answer card and hands go at once (D-13).

How each sender comes to its answer. The first two columns are a message with a draft, as he sees it today:

| Sender | The node takes it | The node refuses it | The same from the card |
| --- | --- | --- | --- |
| One agent, `agentRunStore` | `sendMessage` answers `'accepted'`: `'delivered'` | `sendMessage` answers `'refused'` (new; today it answers nothing); the projector shows the failed row: `'not_delivered'` | `sendMessageAwaitingAdmission` with `refusalFor: 'sender'`: it rejects with the node's reason |
| Team, `agentTeamRunStore` | The root's `MEMBER_INPUT_MESSAGE`: `'delivered'` | The send rejects; `failLocalSubmission` shows it and gives the draft back: `'not_delivered'` | It rejects already; `failLocalSubmission` throws on |
| Org, `agentOrgContextsStore` | The command's acknowledgement: `'delivered'` | As the Team's. It no longer throws what it has shown: that only reached the console | As the Team's |
| Another node, `delegatedRunsStore` | `'delivered'`, and the box is cleared | The send rejects and the projector adds the error to the chat, as today; the sender answers `'not_delivered'` instead of throwing | With `refusalFor: 'sender'`: it rejects, nothing in the chat; the box is not touched |

`refusalFor: 'sender'` is kept with the waiting send in `AgentStreamSendAdmissions`. When the refusal comes, `AgentStreamingService` rejects the send with the node's `message`, folds only
the status the refusal carries, as an `AGENT_STATUS`, and does not give the refusal to the projector; so the projector stays as it is and nobody shows it twice. A message with
mentions keeps today's way. A connection lost while sending settles as today (`not_sent`, `unknown`), for the card through `failLocalSubmission`.

**D-10 How a sent message reads.** `presentSentUserMessage` moves to `utils/conversation/sentUserMessage.ts` and takes off, in this order: skill line, mention note, answers. It also
returns `answers: { question, answer }[]`. The message component shows them as the UI specification says: the answers, then his words. `runTreeSummary` uses it: an answers-only message gives no title.

**D-11 The card.** `askedUserActionOf(segment)`: the tool's name, a successful call, `request_id` in the result, and arguments the parser takes; else null and the ordinary line stays, also
for an application's tool of this name. `ToolCallSegment.vue` then shows the card or the closed line. Open: the store says so; for a run of another node, `requestOpenInChat` answers the
request that no user message and no later request follows, a message still waiting (`state.pendingMessages`) included. Show: only with `computer_id` and for a run of this node. Files open through the chat's `file-path-action`, which
`ToolCallSegment` passes on like the other segments.

**D-12 What a delegating agent reads.** `DelegatedAgentStatus.read` adds `waiting_for_user` to the agent, and to each member of a Team, that has an open request: what it asked, in the form of its
call (F), whatever its status is, also when it is stopped; otherwise the field is left out, as `reason` is. The Team itself gets none, its members say it. It asks the owner's `openRequestOf`
and not the feed's `has`, which is also true for the runs above a waiting agent. The tool's description gets these sentences: "waiting_for_user says that it has asked the user for something, and
what, and waits for the answer: its work is not finished. Only the user can answer it, in that agent's chat; you may remind the user."

**D-13 When a request is gone for this window.** `userActionRequestsStore` decides it, for the ID answered here and for what he filled in:

- A request of this node: it was in the node's last list and the new one is without it. A list that never had an ID says nothing about it.
- A request of an agent on another node: this node's lists never have it and don't touch it. The chat is the authority: when `requestOpenInChat` says that it is not open
  any more, its card calls `forgetPeerRequest(id)`. That happens where he answers it, and when he opens that chat again after answering elsewhere.
- The window is bound to another node: everything goes.

On another node's run a message that was already waiting when the agent asked closes the card too; only that node can tell the two apart (D-7). He can still answer in the message box.

**D-14 The chat opens at the card.** `useShownOpenRequest` gives the monitor, for the agent on screen, its open request and `row`: `shown`, or `missing` when the loaded rows hold neither its call nor a
call of this tool still without a result. `AgentEventMonitor.vue` passes it to the feed as `openRequest`. The feed is the only one that moves the chat:

1. The chat opens, at its end as today.
2. While `row` is `missing`, an earlier page can be read and none is being read or has failed, the feed asks for one through its own `load-earlier`, which keeps the place he sees. Its dots show; after a
   failure its button to try again does, as today.
3. When `row` is `shown`, and since opening he has neither scrolled nor sent, the feed puts the card's top at its own top, once. It finds the card by `data-user-action-request`. When everything from
   the card on fits, this is the end of the chat, and it goes on following.
4. While the request is open, the arrow to the latest keeps the earlier pages; dropping them would take the card away. An open chat whose agent works on until the window drops the
   card's row gets it back by step 2, without moving.

A request that comes while he is in the chat is a new row like any other. When the beginning is reached without the call, the chat stays at its end. A run of another node has no earlier pages
today: there only a card in the loaded part is shown. In both cases a message answers the request.

**D-15 A run that is put away takes its request with it.** Archive ends a request as delete does. Nothing in the app brings an archived run back, and a form that he can still
send would start a run that he has put away.

- **One place.** `DelegatedWorkGuard.guard` is passed by every archive and delete, and has the tree. After `perform` succeeded it calls its new, required input
  `runsPutAway(runs)`: for `deleted` the run; for `archived` the run and `tree.subtreeOf(run)`. An Org's guard already runs once for the Org and once for each unit, so units and the
  runs below them need nothing of their own. `UserActionRequests.runDeleted` becomes `runsPutAway(runs)` and leaves the composition's `deletedRuns`: two notices for one event would
  have to be kept alike.
- **Why the runs below.** The guard refuses an archive while a run one step below, with an open Task, works (`openChildrenOf`). A stopped one may wait, and one further down is not looked at. After an archive it still has no row (`createTopLevelRunRule`: its
  delegating run is stored), and its Task's page opens only a run whose top run is listed. After a delete it gets its own row, so its request stays and has one.
- **The group archive** (`archiveStoredAgentRunGroup`) went past the guard, to the catalog. It now archives each run by `archiveStoredRun`. So a run whose delegated agent works is not archived,
  as in the single archive and in a Team's or Org's group. Without that, this agent could go on under a run without a row and then ask where nobody sees it. For an agent further down that stays
  possible with every archive; the guard's rule is autobyteus-461's and stays as it is (FU-005).
- **He reads why** (UC-016). `ArchiveStoredAgentRunGroupResult` gets a required `failureReasons: string[]`: the `message` of each run in `failedRunIds`, in that order; empty when none failed or
  nothing was archived because of running runs. The GraphQL type and the web's mutation carry it. The web needs no more: its outcome type has the field and `runGroupArchiveSummary` shows
  the reasons, each once, as for a Team's group.
- **Not on Stop, and not from the stored state.** The notice follows the act. `RootHistory.stateOf` says "terminated" before "archived" and is not used.
- **Task closed by another node.** `ClosedDelegations` says which runs here were closed by the node that delegated them; the run list already leaves them out. The feed asks the same
  record for each run on the way up, and hears its changes through a new `onChange`. The request is left out and not ended, as for a Task closed here: that node can open it again.
- **The web's list.** The rule in `runHistoryRetiredRuns` for "lacked, but waits" (`lackedRunIds`) goes. It worked because an archived run went on waiting, which is no longer so; for a deleted
  run it never did. The Runs view and the phone read every run, so the next read takes the row off. What is left is as for every older run today: in the Workspaces view, the only one whose history read
  is limited to the newest six, a window that has the chat of an older run open keeps that row, without a hand. The web can't tell there between "archived" and "answered, and older than six",
  and hiding a run that he has just answered would be worse.
- **An agent on another node** below the archived run keeps its request: it is that node's, where the run has its own row.

## Target Subsystem / Folder / File Mapping

`S` = `autobyteus-server-ts/src`, `W` = `autobyteus-web`, `P` = `autobyteus-agent-presentation-contracts`. "From 54": start from commit `3569cbb876`, fit to this design.

| Path | Change | Responsibility | Note |
| --- | --- | --- | --- |
| P `src/user-action-request.ts`, `tests/user-action-request.test.mjs`, `src/index.ts` | Add, Add, Modify | A and its parser | No display text |
| S `user-action-requests/user-action-requests.ts` | Add, from 54 | Owner (C) | Without its `onAsked` and `actionName` |
| S `user-action-requests/user-action-requests-feed.ts` | Add, from 54 | Feed (D) | `runIds` with the delegating agents |
| S `agent-tools/user-action/request-user-action-tool-contract.ts` | Add | Name, texts, schema | Imports no owner |
| S `agent-tools/user-action/request-user-action.ts` | Add | Server checks, result | |
| S `agent-tools/user-action/request-user-action-binding.ts` | Add | Process binding | |
| S `agent-tools/user-action/request-user-action-tool.ts` | Add | Native tool form, registration | |
| S `agent-tools/mcp/providers/request-user-action-mcp-adapter-provider.ts` | Add | MCP form | |
| S `agent-tools/mcp/providers/default-agent-tool-mcp-adapter-providers.ts`, `startup/agent-tool-loader.ts` | Modify | Register | |
| S `agent-tools/mcp/agent-tools-mcp-instructions.ts` | Add | Text and when (D-4) | |
| S `agent-tools/mcp/agent-tools-mcp-method-dispatcher.ts` | Modify | `initialize` | |
| S `agent-tools/mcp/{agent-tool-mcp-adapter,agent-tool-mcp-catalog,agent-tools-mcp-host}.ts` | Modify | D-2 | |
| S `agent-tools/mcp/agent-tool-mcp-session-registry.ts` | Modify | Copies `requestUserActionEnabled` into the session (D-1) | The field is required in the exposure's type |
| S `application-platform/runtime/{application-definition-runtime-readiness,create-application-orchestration-services,build-application-platform-runtime}.ts`, `compositions/studio-application-services.ts`, `standalone-application-host/start-standalone-application-host.ts` | Modify | `reservedToolNames` | Rename only; the standalone host also composes the run history and passes `NO_WAITING_RUNS`, as it does `NO_CLOSED_DELEGATIONS` |
| S `agent-execution/shared/runtime-agent-tool-exposure.ts` and its callers (Claude, Codex, native, Antigravity, ACP, `agent-run-restore-context-factory.ts`) | Modify | D-1, `requestUserActionEnabled` | Callers: one argument. `isSameRuntimeAgentToolExposure` compares the new field |
| S `agent-execution/backends/autobyteus/{autobyteus-runtime-tool-exposure,autobyteus-agent-run-backend-factory}.ts` | Modify | D-3 | |
| S `agent-execution/backends/antigravity/backend/agy-agent-run-backend-factory.ts`, `capsule/{agy-run-capsule,agy-mcp-config-materializer}.ts`, `stream/{agy-mcp-tool-call,agy-stream-event-converter,agy-transcript-step}.ts` | Modify | D-5 | |
| S `api/websocket/user-action-requests.ts`, `api/websocket/index.ts`, `api/security/phone-permissions.ts` | Add (from 54), Modify, Modify | Route, phones | |
| S `compositions/{build-studio-server,collaboration-composition}.ts` | Modify, as 54 | Build, notice slot, `waitingRuns`, binding, feed start; D-15: `runsPutAway` to the supervisor, `requests` out of `deletedRuns`, the closed runs to the feed | |
| S `run-history/services/delegated-work-guard.ts` | Modify | D-15: tells the runs that were put away | `tree` also gives `subtreeOf` |
| S `agent-execution/runtime/{process-run-supervisor-input,process-run-supervisor}.ts` | Modify | Hand `runsPutAway` to the guard | Required and checked like `receivedFiles`; the standalone application host passes a function that does nothing, since its runs can't ask |
| S `remote-collaboration/inbound/closed-delegations.ts` | Modify | `onChange`, told after an entry comes or goes | |
| S `run-history/services/agent-run-history-service.ts` | Modify, as 54 | D-8; D-15: the group archive uses `archiveStoredRun` and answers `failureReasons` | `waitingRuns` required; `NO_WAITING_RUNS` beside its type |
| S `api/graphql/types/run-history.ts`; W `graphql/mutations/runHistoryMutations.ts`, and `generated/graphql.ts` written by codegen | Modify | D-15: `failureReasons` | A clean cut, as DESIGN.md rule 9 says |
| S `agent-collaboration/execution/task/delegated-agent-status.ts`, `agent-tools/delegated-agents/agent-status-contract.ts` | Modify | D-12 | The reader is a required argument, given in `build-studio-server.ts` |
| S `agent-work-journal/rendering/platform/discovery-tool-converters.ts` | Modify | "Ask the user: ..." per action | |
| W `types/userActionRequests.ts`, `types/node.ts`, `utils/nodeEndpoints.ts` | Add, Modify, Modify | Feed types, address | |
| W `types/workspace/outgoingUserMessage.ts` | Add | `OutgoingUserMessage`, `ReturnableDraft` (from `localUserSubmission.ts`), `SendOutcome` | Imports types only |
| W `services/userActionRequests/userActionRequestsFeed.ts` | Add, from 54 | Feed client | |
| W `stores/userActionRequestsStore.ts` | Add, from 54 | Open requests, answered here | |
| W `stores/userActionAnswersStore.ts` | Add | Filled-in answers | |
| W `utils/userActionRequests/{askedUserAction,requestAnswers,answerMessage,requestOpenInChat}.ts` | Add | Read the call; names, missing, answers; E; DEC-016 | Pure |
| W `utils/conversation/sentUserMessage.ts` | Add | D-10 | |
| W `utils/collaborators/collaboratorMentionText.ts` | Modify | Loses `presentSentUserMessage` | Replaced by the file above |
| W `utils/runTreeSummary.ts`, `components/conversation/UserMessage.vue` | Modify | Use it | |
| W `composables/userActionRequests/{useUserActionRequests,useWaitingMarks,useUserActionCard,useShownOpenRequest,useFieldAboveKeyboard}.ts` | Add | Shell's lifetime, marks, card, D-14, phone's keyboard | |
| W `components/workspace/agent/{AgentEventMonitor,AgentConversationFeed}.vue` | Modify | D-14 | The monitor passes `openRequest`; the feed moves |
| W `services/agentStreaming/earlierHistory.ts`, `historyWindow.ts`, `agentStreamMessageProjector.ts` | Keep | On the spines, unchanged | |
| W `composables/runHistory/{useRunHistoryPolling,useRunHistorySectionLoad}.ts` | Add, Modify, as 54 | D-8 | The timer moves, it is not copied |
| W `components/conversation/userAction/*` | Add | The card's parts | As the UI specification divides them; no logic beyond `useUserActionCard` |
| W `components/conversation/segments/ToolCallSegment.vue`, `components/conversation/AIMessage.vue` | Modify | D-11; pass on `file-path-action` | |
| W `components/workspace/common/{WaitingMark,WaitingBadge}.vue` | Add | The hand; the hand on a button | |
| W rows: `components/runList/RunListRow.vue`, `components/workspace/history/{AgentOrgRunMemberTree,ProjectHistorySection,RunDefinitionGroups,WorkspaceAgentOrgHistoryCollection,WorkspaceDelegatedRunRow,WorkspaceHistoryWorkspaceSection,WorkspaceStableExecutionRow}.vue`, `components/mobile/runList/MobileRunRow.vue`, `components/projects/ProjectTaskWorkers.vue` | Modify | The hand after the name, and in the accessible name | Nothing else in the row changes |
| W `components/layout/LeftSidebarStrip.vue`, `components/mobile/runScreen/MobileRunTargetView.vue` | Modify | Badge | |
| W `utils/mobile/mobileRunListRows.ts`, `utils/sectionRunIds.ts` | Modify, Add (from 54) | A row's runs | |
| W `stores/{runListStore,runHistoryRetiredRuns,projectRunsStore}.ts`, `layouts/default.vue`, `components/mobile/MobilePairedShell.vue` | Modify, as 54 | D-8, the feed's lifetime | |
| W `services/agentStreaming/{AgentStreamingService,agentStreamSendAdmissions}.ts` | Modify | D-9: `'accepted'` or `'refused'`; `refusalFor: 'sender'` | |
| W `demo/streams/index.ts` | Modify | The phone's demo answers `/ws/user-action-requests` with an empty list | Its routes are answered by name |
| W `assets/icons/phone-icon-bundle.json` | Modify | `hand-raised-20-solid` | Written by `scripts/build-icon-bundle.mjs`; `buildIconBundle.spec.ts` compares it |
| W `types/workspace/activeAgentWorkspaceTarget.ts`, `services/runSubmission/localUserSubmission.ts`, `stores/{activeContextStore,agentRunStore,agentTeamRunStore,agentOrgContextsStore,delegatedRunsStore}.ts`, `services/chat/chatLaunchService.ts` | Modify | D-9 | |
| W `localization/messages/{en,zh-CN}/userActionRequest.ts` and their `index.ts` | Add, Modify | Words | |
| `GLOSSARY.md`, `TEST-CATALOG.md`, `docs/design-cases.md`; server `docs/modules/{agent_tools,run_history,run_events,antigravity_cli_runtime}.md`, `docs/design/node_access_model.md`, `docs/features/remote_access.md`; web `docs/{agent_execution_architecture,workspace_layout,projects,remote_access}.md` | Modify | As in 54, for this design. `agent_tools.md` and `run_events.md:139` say what `get_agent_status` gives; `antigravity_cli_runtime.md:322` that a tool loaded up front does not come through `call_mcp_tool` | 54's Case 64 gets the next free number; Cases 98 and 100 of the reviews are written. `run_history.md`: Group Archive (each run by `archiveStoredRun`, `failureReasons`), Open user action requests. `agent_execution_architecture.md`: retired runs; Archive All From A Group Header (the message names the reasons) |
| S `computers/computer-manager.ts`, `agent-collaboration/delegation/*`; W `services/nodeChangeFeed/nodeChangeFeed.ts`, `composables/{useComputerFocus,useEventMonitorFilePreview}.ts` | Keep | On the spines, unchanged | |
| W `components/workspace/history/RunSectionHeader.vue`, `components/workspace/agent/AgentStatusDisplay.vue`, `components/runList/RunListRowActions.vue` | Keep | An earlier design changed them; the user's word took it back (DEC-012, DEC-015) | |

## Folder Boundary Check

| Folder | Depth | Clear | Risk | Justification |
| --- | --- | --- | --- | --- |
| S `user-action-requests/` | Main-line, with its small file store inside the owner | Yes | Low | Two files; a separate store file would only forward |
| S `agent-tools/user-action/` | Transport and off-spine texts | Yes | Low | Like `agent-tools/task-delegation/` |
| W `utils/userActionRequests/` | Off-spine, pure | Yes | Low | |

## Derived Layering (If Useful)

Server: contracts, owner, tool forms and WebSocket, composition. Web: utils, stores, composables, components. Each uses only those before it.

## Legacy Removal Policy (Mandatory)

- Obsolete paths in this scope: the Removal plan
- Compatibility wrappers, dual paths or fallbacks kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced by |
| --- | --- | --- |
| `listStaticAdapterToolNames`, `staticAdapterToolNames` | Its one use was the reserved names | `listToolNamesReservedFromApplications`, `reservedToolNames` |
| Comparisons with `call_mcp_tool` in the converter and transcript step | One more form | `isAgyMcpToolCall` |
| `presentSentUserMessage` in `collaboratorMentionText.ts`; the parsing in `runTreeSummary.ts` | Two owners | `sentUserMessage.ts` |
| `send(content, paths)`; the standalone sender's reading of the box | A message that is not the box's | `send(message)` |
| Putting a draft back in `agentTeamRunStore` and `agentOrgContextsStore` | Further places of it | `failLocalSubmission` |
| The poll timer in `useRunHistorySectionLoad` | Needed off screen too | `useRunHistoryPolling` |
| `UserActionRequests.runDeleted`, and its call in `deletedRuns` | A second notice for one event | `runsPutAway`, told by the guard |
| `lackedRunIds` and its rule in `runHistoryRetiredRuns` | An archived run no longer waits | Nothing (D-15) |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why considered | Decision | Instead |
| --- | --- | --- | --- |
| Reading autobyteus-54's form of the file or of the call | That branch wrote both | `Rejected` | Never released |
| `send(content, paths)` beside `send(message)` | Fewer changed files | `Rejected` | All senders change at once |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Marks | A's row folded: hand on A. Unfolded: hand on B, which asked; none on A | A hand on every row above | DEC-011 |
| A folder over two waiting agents | One hand; unfolded, one on each agent | Two hands on a row | One rule |
| The card's failed Send | `sendAnswer` rejects; the card keeps the answers; what he typed in the box is untouched | The answers appear in the message box | D-9 |
| The node refuses the card's answer | The message leaves the chat, the card says why | The message stands in the chat with "Error Occurred", and the card is gone | D-9 |
| His message and answers together | One message: his words, the marker, one block | Two messages: the first one read closes the request, the second would answer nothing | AC-005 |

## Change / Refactor Sequence

1. Contracts: A with its tests.
2. Server: owner, feed, route, run history; then the tool, D-1 to D-6; composition last. The gated live test (AC-012) with the shipped texts.
3. Web without new behavior: D-9 and D-10 with the existing tests green.
4. Web: feed, stores, marks.
5. Web: the card, by the UI specification; the chat opens at it (D-14).
6. Phone.
7. Documents.

Steps 1 to 4 don't need the card's look.

## Key Tradeoffs

- **The answer is text, not a structured command.** Agent and user read the same, every runtime takes it, and history needs nothing new. In exchange the web reads its own
  text form back, strictly, or shows it as text.
- **A feed of its own.** One more socket per window for a handful of entries, against a second meaning in `/ws/run-status`.
- **The whole list on each change.** Small, and never wrong after a lost frame.
- **The request's content is in C, for F, and not in D.** A mark shows no words, and the card has the call.
- **Archive ends the request.** The other way, keeping the record and hiding it while the run is archived, needs the archive state of three catalogs in the feed and a new change notice from
  each, for a return that the app does not offer. If archived runs can one day be brought back, the agent can ask again.

## Risks

- A CLI changes how it shows tools: the gated live test finds it (R-2).
- The web typecheck's memory: autobyteus-1018 is merged; if it still aborts, tell the Project Task Manager.
- D-9 touches every way of sending. The existing tests of the four senders and of autobyteus-540's failure cases must stay green in what they expect of the box.

## Tests

| Where | Proves |
| --- | --- |
| P unit | Every refusal of AC-011 that is pure; lists as JSON text; the schema's examples |
| Server unit | Owner: ask, replace, read, a message that waited, run released and back, put away, file not writable or unreadable (AC-007, 009, 010). Feed: Team, Org, nested delegation with a delegating member, closed Task, removed member, a Task closed and opened again by the delegating node. Guard: after a successful archive the run and all below it are told, after a delete the run alone, after a refusal or failure and on Stop nothing. Group archive: a run whose delegated agent works is refused, the reason names that agent, the other runs are archived, and nothing is told for the refused one; with the real tree, owner and feed for an Agent, a group of Agent runs, a Team, and an Org with a unit that delegated to a stopped agent that waits. Exposure per kind of run; collision policy; the instructions' length; Antigravity's two forms and config; `get_agent_status` of an agent and a Team with each action, stopped too (AC-018); native listed names; an application's agent with its own tool of this name on the native runtime (searched, not listed), on Antigravity (not up front) and in `initialize` (no instructions); run history limit; phone permission |
| Server live, gated | AC-012; ask, restart, answer on Codex, Claude and Gemini, from the cases in the evidence file |
| Web unit | E both ways; names and missing answers; the mark's rule on each row; both stores; the message of a group archive with a refused run (AC-019); the four senders, with and without a draft: delivered, not sent, unknown, refused, each with what the chat shows; a refused or lost box message leaves the request open; a request asked while a message is on its way stays open; box with answers; titles; another node's run: a list of this node changes nothing, a waiting message closes it, its entries go; the feed: card in the loaded part, two pages back, a failed page, he scrolls first, the arrow |
| Browser, built server | AC-001 to AC-010, AC-015 to AC-017, computer and paired phone size, two devices, restart; `MSP-1016-10` unchanged, and the same archive for a Team with a waiting member and for a run whose stopped delegated agent waits, its chat open on the phone; a refused answer; a chat with more than 100 rows after the request |

## Design Walk (Mandatory)

| Walk | Result | What failed and what changed |
| --- | --- | --- |
| UC-001 with choices, own words, `multiple`, `optional` | Pass | |
| UC-001, the node can't be reached at Send | Fixed | The senders put the text into the message box: D-9 |
| UC-001, 002, 013, the node refuses the answer | Fixed | One agent's refused send resolved and stood in the chat as a failed message, so the card would have closed: D-9's table (AR-001) |
| UC-001, Send while the agent still works | Fixed | The request closes only when he is read, so card and hands stayed and he could send twice: answered IDs in the store (AC-017) |
| UC-002, computer gone; Show on the phone | Pass | The existing views tell him |
| UC-013, file gone after the call | Pass | The viewer tells him |
| UC-003, the box's message does not arrive | Fixed | Nothing told the store; `send` answers it now (AR-002) |
| UC-003 with skill and mention in the same message | Fixed | The wrappers' order is fixed in D-10; mentions are looked for in his own words only |
| UC-004; UC-007 with a request already open | Pass | A refusal leaves it |
| UC-005, a Team's member delegated; the row of the member | Fixed | `runIds` with the delegating agents |
| UC-005, he follows the hand; the agent went on for 150 rows after it asked | Fixed | The chat opened without the card: D-14 (AR-006) |
| UC-005, the waiting run is the eighth of its agent; list closed; phone in a chat | Pass | D-8 |
| UC-006, restart between ask and answer; a stopped agent answered | Pass | The answer starts the run; it is followed when published, before it reads |
| UC-010, archive with the chat open on a second device: Agent, group, Team, Org, unit | Fixed | I had walked the row only. The request stayed in the feed, so the form stayed and could be sent: D-15 (CR-005) |
| UC-010, archive while a stopped agent below waits, its chat open elsewhere | Fixed | It has no row afterwards, and its form stayed: the runs below are told too |
| UC-010, delete of a run with a waiting agent below | Pass | That run gets its own row, with the hand |
| UC-010, close the Task here, remove the member | Pass | The feed leaves it out; hands and form go |
| UC-010, the delegating node closes the Task while the chat is open here | Fixed | The row went, the form stayed: the feed asks `ClosedDelegations` |
| UC-010, stop; restart after a stop | Pass | The guard is not passed, the record stays |
| UC-010, archive fails or is refused | Pass | Nothing is told |
| UC-016, one run of the group has a delegated agent that works | Fixed | It was archived past the guard. Refused now, and he reads the reason, which my first version of D-15 dropped (AR-010) |
| UC-010, his answer and the archive at the same time | Pass | An answer makes the run live, and archive refuses a live run; the other way round the message arrives as any other |
| UC-014 | Fixed | The card showed as closed there: DEC-016. A list of this node would have opened an answered card again, or emptied a half-filled one: D-13 (AR-003) |
| UC-015, an agent, a Team's member, stopped, after a restart, answered | Fixed | The status said "idle" as for a finished agent, then only "waits"; the user asked for what it waits: D-12 |
| UC-011, Studio, standalone host, native; an application's agent that lists the name without a tool | Fixed | The owner refuses an application's run. An application's own tool would have been listed or loaded up front: one fact in D-1 (AR-004) |
| UC-008 on each runtime | Pass | Measured; native by test (ASM-001) |
| Overlap check | Pass | Three passes |
| Dependencies | Fixed | `run-history` takes `has` from the composition. The message type closed a cycle: a types file of its own, which the reviewer ran through the check without a new pair (AR-005) |
| Inventory | Pass | Every removal has its replacement |

## Guidance For Implementation

- Reproduction to start from: `evidence/probe-ask.e2e.test.ts.txt` and `evidence/probe-contract.e2e.test.ts.txt`. The texts in
  `evidence/tool-use-measurement.md` are the shipped texts, word for word.
- Read the source with `git show 3569cbb876:<path>`. No ref holds that commit: if it is gone, fetch it from the bundle named in the investigation notes.
- Real keys and live tests: `TESTING.md`, Test vault. Never against the user's running AutoByteus.
- This repository is public: name no private application, also not in tests.
