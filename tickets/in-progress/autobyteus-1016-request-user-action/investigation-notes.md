# Investigation notes: autobyteus-1016

## Investigation Meta

- Package identifier: `autobyteus-1016-request-user-action`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1016-request-user-action`
- Task worktree / branch: that folder, `codex/autobyteus-1016-request-user-action`
- Base and finalization target: `origin/personal`, created at 554a1c0a34
- Bootstrap result: complete, no blocker
- Current solution revision: SR-002
- Authorities read: `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `handoff.md`, the project's `DESIGN.md` (2026-12-29)
- Status: requirements evidence complete; architecture investigation follows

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
  dozen test sessions in temporary folders.
- Reproduction for implementation to start from: the probe's cases, listed in the evidence file.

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

To follow.
