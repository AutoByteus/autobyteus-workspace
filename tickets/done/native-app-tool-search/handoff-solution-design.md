# Handoff — Solution Design → Implementation (native-app-tool-search, autobyteus-54)

- Result: `Architecture Design Complete`, `task_size = Medium`, `architectural_risk = Low` → direct implementation route (handoff rule: Small/Medium and Low → `/implementation_engineer`).
- Package: `native-app-tool-search`, Project Task `autobyteus-54` (project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), SR-001.
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`) for Ryan (the user). Prerequisite P-1 of autobyteus-36 (Lead Radar).
- Worktree: `/home/autobyteus/workspace/autobyteus-54`, branch `autobyteus-54-native-app-tool-search` (`pushRemote = no_push`), base `origin/personal` `8340b9069a`; finalization target `origin/personal`. Dependencies installed (`corepack pnpm install --frozen-lockfile --offline`; plain `pnpm` is not on PATH here, use `corepack pnpm`).
- Ticket folder: `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/`

## Original request (summary)

On the native AutoByteus runtime, an application's agent cannot find its application's tools: `search_tools` names them but never finds them, and a wrong `call_tool` call returns no schema, so real models (Nebius, API-key, local) fail at their first application tool call. Done when a native-runtime agent with a real tool-capable model finds an application tool through `search_tools` and calls it successfully; tests cover per-run tools not in the default registry; docs synced; merged on origin/personal; worktrees/branches cleaned; follow-ups recorded; the autobyteus-36 designer told the merged commit.

## Approval basis

Requirements approved by the Solution Designer within the Task's direction (no `Needs user` decision); user informed in the designer's conversation, 2026-12-04. Design approval not required by the Task.

## What to build (design-spec.md is authoritative)

1. `autobyteus-ts` `AgentToolSearch`: one private resolver "definition of an agent's tool" = `tools[name].definition ?? defaultToolRegistry.getToolDefinition(name)`; `search(query, tools)` and `requestToolSchemas(tools, provider)` take the agent's tool instances (callers: `search-tools-tool.ts:48`, `llm-phase.ts:149`); new `argumentsMismatchHelp(toolName, tools)`.
2. New `autobyteus-ts/src/tools/tool-arguments-error.ts` (`ToolArgumentsError extends Error`, does not set `name`, so today's text is unchanged); `BaseTool.prepareArguments` throws it.
3. `tool-phase.ts`: at both catch sites, when `toolInvocation.calledThrough === CALL_TOOL_NAME` and the error is a `ToolArgumentsError`, append the schema line.
4. Server `application-agent-tool.ts`: set `this.definition` from the declaration (category constant `'Application'`, origin LOCAL); map the gateway's `APPLICATION_TOOL_INVALID_INPUT` to `ToolArgumentsError("Invalid arguments for tool '<t>': <cause message>")`. Shared gateway untouched.
5. Docs: `autobyteus-ts/docs/tool_schema_and_configuration.md` §4.8; `autobyteus-server-ts/docs/modules/agent_tools.md` (native tool exposure).

Reproduction to start from: P-01 as the AC-001 test (see design spec, Guidance For Implementation). Acceptance criteria AC-001–AC-007 in the requirements doc; AC-005 (real model, LM Studio qwen/gemma, no keys) is for API/E2E.

## Constraints

- Lead Radar unchanged; other runtimes unchanged; registered tools' request bytes identical (QR-001).
- No owner keys (hack-day Nebius/Tavily). Do not commit in `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application` (on hold).
- Shared-worktree git: commit only own paths (`git add -- <paths>`; `git commit --only -m "… [<role>]: …" -- <paths>`) until autobyteus-56 lands.

## Open risks

- R-01: a local model may still fail Lead Radar's whole workflow after finding the tools (AC-005's alternate outcome).
- R-02 (accepted): after an MCP server reconfiguration, the search describes the instance the agent keeps.
- DEC-004: Nebius not run (no keys); same OpenAI-compatible path as LM Studio.
- Follow-ups: FU-001 (system-prompt guidance; not sent yet, goes with the ticket's result).

## Documents

- `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, `follow-ups.md`, `evidence/` (API-27 logs, proposal copy).

## Route record

- `get_handoff_rules` 2026-12-04: matched "Architecture Design Complete with task_size=Small or Medium and architectural_risk=Low" → `/implementation_engineer`. No other rule matched.
- Next expected action: implementation engineer implements and hands off per its rules.
