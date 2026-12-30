# Investigation notes: autobyteus-1016

## Investigation Meta

- Package identifier: `autobyteus-1016-request-user-action`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1016-request-user-action`
- Task worktree / branch: that folder, `codex/autobyteus-1016-request-user-action`
- Base and finalization target: `origin/personal`, created at 554a1c0a34
- Bootstrap result: complete, no blocker
- Current solution revision: SR-013
- Authorities read: `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `handoff.md`, the project's `DESIGN.md` (2026-12-29); `design-principles.md` (2026-12-30)
- Status: requirements and architecture evidence complete

## Initial Request And Clarifications

- Original request: Task autobyteus-1016 with its `context.md`; the user's words are quoted in the requirements.
- The user, 2026-12-30: settled the tool's input in conversation (SR-002, DEC-002, DEC-003).
- Comments on the Task: private applications may be read, never named or copied here; how their two tools work; the web
  typecheck's memory limit is autobyteus-1018; the SDK form is autobyteus-1017.

## Source Log

| Date | Source | Exact Source | Why | Finding |
| --- | --- | --- | --- | --- |
| 2026-12-29 | Data | `autobyteus-54-dropped.bundle` | The dropped branch | SHA-256 matches the Task. Commit `3569cbb876`, merge base `9e4924fa17` |
| 2026-12-29 | Command | `git merge-tree` of that commit with 554a1c0a34 (nothing written) | Can it be merged? | About 19 files conflict: a source, not a branch to merge |
| 2026-12-29 | Doc | That branch's review CRR-001 | Its state | CR-001 (High) open: the marks stop at a Team's member that delegated |
| 2026-12-29 | Code | `autobyteus-server-ts/src/agent-execution/shared/runtime-agent-tool-exposure.ts` | Who gets which tools | `PLATFORM_GIVEN_TOOL_NAMES` reach every run, an application's too; `automaticCollaborationToolNames(context)` reach every run with a member context, which application and system runs do not have |
| 2026-12-29 | Code | `autobyteus-server-ts/src/agent-tools/mcp/agent-tools-mcp-method-dispatcher.ts` `dispatchInitialize` | What our MCP server says about itself | Name and version, no `instructions` |
| 2026-12-29 | Code | `.../backends/claude/agent-tools-mcp/claude-agent-tools-mcp-materializer.ts` | Claude | `alwaysLoad: true`: the descriptions are in its context |
| 2026-12-29 | Code | `.../backends/antigravity/capsule/agy-mcp-config-materializer.ts`, `stream/agy-mcp-tool-call.ts` | Antigravity | One server entry; MCP calls are recognised only as `call_mcp_tool` |
| 2026-12-29 | Code | `.../backends/autobyteus/autobyteus-runtime-tool-exposure.ts`; GLOSSARY "Listed tool" | Native runtime | A request carries four base tools, `search_tools` and `call_tool`; all others must be searched |
| 2026-12-29 | Contract | openai/codex at `rust-v0.180.0`: `codex-mcp/src/rmcp_client.rs`, `core/src/tools/handlers/mcp.rs`, `core/src/mcp_tool_exposure.rs`, `core/src/context/world_state/tools.rs` | Why Codex never used the tool | Every MCP tool is deferred when tool search is on; the model sees one line per namespace, its text is the server's `instructions`, cut at 250 characters |
| 2026-12-29 | Contract | https://antigravity.google/docs/ide-mcp | Why Gemini never used it | MCP tools load lazily: only names in the prompt, the schema in a file; `tools.<name>.eager: true` loads one up front |
| 2026-12-29 | Code | `runtime-management/claude/client/claude-sdk-client.ts`, `grok/grok-build-launch-profile.ts` | The CLIs' own question tools | Switched off; stay off |
| 2026-12-29 | Code | `autobyteus-web`: `AgentEventMonitor.vue`, `useEventMonitorFilePreview`, `useComputerFocus.ts`, `useMobileNavigation`, `stores/activeContextStore.ts` | Show, Send, phone | One chat component for computer and phone; files and computers already open from it on both; `port.send(text, paths)` is the one way to send for every kind of run |
| 2026-12-29 | Command | `git log 9e4924fa17..HEAD -- <run list components>` | Did the lists change? | One commit only (autobyteus-1001): the places of autobyteus-54's marks are still right |
| 2026-12-29 | Command | Search of the server and web for messaging channels and notifications | Other places a question could be missed | None: an agent is reached only through the app; the app has no system notification |

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| Prototype of the tool in a throwaway clone; 63 real runs | Seven cases, three times, on Codex, Claude and Gemini, with a description only | Claude 12 of 12; Codex and Gemini 0 of 12; 0 of 9 unwanted on each | Measured | A description is not enough on two of three runtimes | evidence/tool-use-measurement.md |
| Codex session file of one of those runs | What did the model see? | `mcp__autobyteus_agent_tools` with an empty description | Reproduced | Fill it | same |
| The same with server instructions and the eager tool; 63 runs | Same | 12 of 12 and 0 of 9 on each | Measured | REQ-013 is reachable without a change to a system prompt | same |
| The same runs | Gemini's events | The eager tool arrives as `mcp_autobyteus_agent_tools_request_user_action` with an extra `toolSummary` | Reproduced | The converter must give it its own name, and drop the extra | same |
| The same runs | Codex | 9 of 12 asking turns end without any text | Measured | The card must stand alone | same |

- Temporary diagnostics: a throwaway clone and its results under `~/.cache/e1016`, nothing in this worktree. To be deleted
  when the design is handed over. The live runs used the signed-in CLIs of this computer, so their session lists hold a few
  hundred test sessions in temporary folders.
- Reproduction for implementation to start from: `evidence/probe-ask.e2e.test.ts.txt` (use of the tool) and
  `evidence/probe-contract.e2e.test.ts.txt` (ask, restart, answer).

## Stakeholder And User Evidence

| Source | Need | Implication |
| --- | --- | --- |
| The user, 2026-12-29 | "you output it in the text directly" | The tool must be used unprompted (REQ-013) |
| The user, June 2026 | Claude's question tool posted several questions, went green and could not be answered; "annoying" | Answers have a way back (DEC-004); no asking without need (DEC-008) |
| The user, autobyteus-54 | After seeing it built: the Product Team should design it, and he wants an address to try | The look goes to the Product Team |
| Tools he uses today | One to ten questions; choices; optional; replace; take back; at once; never a password | DEC-002, DEC-004, DEC-008 |

## Persisted Data And State Facts

- New: open requests, a handful of small records. autobyteus-54 kept them in one JSON file under the server's data folder.
- Nothing existing is read or changed. That branch was never released, so no such file exists anywhere.

## Product Design Request Context

- User's requested outcome: "One request_user_action tool for every agent: what to do, questions with choices and where to do
  it, shown in the chat and on the phone."
- Use cases: UC-001 to UC-006. Critical journey: he is elsewhere, sees the mark, follows it, answers, goes on.
- Reference: see the brief in `handoffs/product-design-request.md`.

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution | Status |
| --- | --- | --- | --- | --- |
| R-1 | Unknown | The AutoByteus runtime with a real model: the test key source is not running and its start script names a removed folder; no local chat model is installed | A test that a request carries the tool | Accepted in ASM-001 |
| R-2 | Risk | A CLI update changes how it shows our tools | The measurement becomes a gated live test (AC-012) | Open |
| R-3 | Risk | Web typecheck runs out of memory | autobyteus-1018; tell the Project Task Manager | Open |

## Architecture Investigation Findings

### The contract, tried with real agents (2026-12-30)

`evidence/probe-contract.e2e.test.ts.txt`, run in the throwaway clone at f3eabce042 with the prototype's tool, owner, feed and
WebSocket, on Codex 0.180.0, Claude and Gemini (Antigravity), each signed in on this computer; results `~/.cache/e1016/c2.jsonl`.

| Step | Codex | Claude | Gemini |
| --- | --- | --- | --- |
| The agent asks two questions, one with choices, unprompted by name | Yes | Yes | Yes |
| The request is in the file and in the feed | Yes | Yes | Yes |
| The server is stopped and started: still there | Yes | Yes | Yes |
| His answers, sent as text (`> question`, answer), are used in the file the agent writes | Yes | Yes | Yes |
| The request is closed, the file is empty | Yes | Yes | Yes |
| A message sent before it asked does not close it | Yes | Yes | Yes; here it really was read after the request |

The first run (c1) failed on Claude and Gemini because the test counted the requests of its earlier agents; the test was wrong. The marker line
`[Answers to your request_user_action]` and the empty line between blocks were added to the text form after this run; the gated live test
has to use the final form.

### The code

| Source | Finding |
| --- | --- |
| `agent-tool-mcp-catalog.ts`, its test at 269-310 | An application's tool named like a static adapter throws, also when that adapter is unavailable |
| `application-definition-runtime-readiness.ts:65`, `agent-tools-mcp-host.ts:70` | The same names, by another way, mark an application as not ready |
| `runtime-agent-tool-exposure.ts` | All callers have the run's config; a system run has no member context, an application's run has an application context |
| `autobyteus-agent-run-backend-factory.ts` (`AUTOBYTEUS_DEFAULT_TOOL_NAMES`) | The native runtime's listed tools are an argument of `AgentConfig` |
| `agy-stream-event-converter.ts`, `agy-transcript-step.ts` | Six comparisons with `call_mcp_tool` |
| `agent-run-input-rows.ts:70`, `getInputStateSnapshot()` | Every message of a person has a `message_id`, in the queue and in `USER_MESSAGE` |
| `DelegationIndex` (`chainOf`, `parentOf().delegatorAgentRunId`, `currentTaskOf`, `standingOf`) | Everything the feed needs to find the rows above, the delegating agent included |
| `delegated-agent-status.ts`, `agent-status-contract.ts`; `running-agent-entry.ts` | `get_agent_status` gives running, idle, error or stopped per agent and member, with an optional `reason`; an asking agent would read "idle". Nothing on the server holds what an agent asked except its history; a stopped agent's would have to be searched. `RUNNING_AGENT_ENTRY_FIELDS` makes `list_running_agents` refuse unknown fields from another node |
| `AgentRunPlatformNoticeSource`, `build-studio-server.ts` (`platformInputNotices`, `deletedRuns`) | The places where the owner follows runs and hears deletes, as in the source commit |
| `computer-manager.ts:230` | `listUsable({ runId })`: own temporary computers, and kept ones |
| web `localUserSubmission.ts`, `activeContextStore.ts`, `agentRunStore.ts`, `agentTeamRunStore.ts`, `agentOrgContextsStore.ts`, `delegatedRunsStore.ts` | Four senders; the standalone one ignores the port's arguments and reads the box; Team and Org put a failed draft back themselves |
| web `collaboratorMentionText.ts`, `runTreeSummary.ts` | The same wrapper texts are taken off in two places |
| web `delegatedRunsStore.ts` (`peerInteractionOf`), `pendingTray.ts` | A run of another node shows the same calls and results; its requests are not in this node's list (UC-014) |
| web `agentStreamSendAdmissions.ts` `acknowledge`, `AgentStreamingService.ts` `receive`, `agentStreamMessageProjector.ts:131-155`, `pendingTray.ts` `showFailedSend` | One agent's refused send resolves; the projector turns it into a failed row, also for a send that rejects. `teamSendAdmission.ts` and `agentOrgPendingCommands.ts` reject, and nothing else shows it (SR-013) |
| web `AgentConversationFeed.vue`, `earlierHistory.ts`, `historyWindow.ts`; server `history-window.ts:13` | A chat holds its newest whole turns with 100 rows; the live window drops older ones too. Only the feed moves the chat and asks for pages, and it stops at the first failure. Another node's run has no earlier pages (SR-013) |
| `agy-agent-run-backend-factory.ts:105,132`, `agy-run-capsule.ts:65,165`; `agent-tool-mcp-session.ts` | The factory has the exposure at start and restore; the capsule gets only the descriptor. An MCP session holds its `runtimeExposure` (SR-013) |
| `git show 3569cbb876` | Owner, feed, route, run history, web feed, store, polling and marks can be taken over; `onAsked`, the relay and the SDK parts not |

No ref holds commit `3569cbb876`; its objects are in this repository today, and in `autobyteus-54-dropped.bundle`, which the Task's context names.

### Who takes a run out of his sight (2026-12-30, SR-015)

Read in the code at 0c3c0083e3, not run; the failing case itself is in `evidence/API-16-retirement.txt` and `API-16-observer.txt`.

| Source | Finding |
| --- | --- |
| `agent-run-history-service.ts` `archiveStoredRun`, `removeRun`; `team-run-history-service.ts` `archiveStoredTeamRun`, `removeTeamRun`; `agent-org-run-service.ts` `guarded` | Every archive and delete passes `DelegatedWorkGuard.guard`, an Org's once for itself and once for each unit |
| `agent-run-history-service.ts` `archiveStoredAgentRunGroup` | The one exception: it calls `catalogService.archiveRun` for each run. The guard's reason would end there: the result, its GraphQL type (`run-history.ts:275`) and the web's mutation have run IDs only. The web's `RunGroupArchiveOutcome.failureReasons` and `runGroupArchiveSummary.ts` already show reasons (AR-010) |
| `delegated-work-guard.ts` | Refuses while a run one step below that holds an open Task is running, initializing or idle (`openChildrenOf`); it does not look further down (FU-005). A stopped one, or after a restart one not started yet, does not block |
| `delegation-index.ts` `subtreeOf` | Every local run below, at every depth, open or closed; runs on other nodes are left out. An archive does not change the tree |
| `top-level-run-rule.ts`; `taskRootPresentation.ts` `isTaskRootTopRunListed` | A run whose delegating run is stored has no row of its own, archived or not; its Task's page opens it only when its top run is listed. After a delete it is a row |
| `workspace-run-history-service.ts` `listed`; `closed-delegations.ts` | A run started by another node leaves the list when that node closed its Task. The record can be opened again (S-5) and has no change notice. The feed did not read it |
| Catalogs' `unarchiveRun`, `unarchiveTeamRun` | No caller in the API |
| `RunSectionPanel.vue:125`, `useRunHistorySectionLoad.ts` | The Runs and Projects views and the phone read every run; the Workspaces view six per agent and folder. With every run read, a missing run has left the history |
| `runHistoryRetiredRuns.ts` | `lackedRunIds` retires a missing older run only while it still waits. After a delete it doesn't, so this rule served only the archive that kept the request |
