# Investigation Notes

## Investigation Meta

- Package identifier: `tool-array-argument-json-text`; Project Task `autobyteus-88`
- Workspace root: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text`, branch `codex/tool-array-argument-json-text` (push guarded: `pushRemote no_push`)
- Base: `origin/personal` at `0d5ff8db68` (fetched 2026-12-10); finalization target `origin/personal`
- Bootstrap: the first `git worktree add` was interrupted by the user's turn interrupt and left a folder without its git admin directory; the folder (checked-out files only) was removed and the worktree added again from the branch. No other effect.
- Current solution revision: `SR-001`
- Authorities read (2026-12-10, this conversation): `references/requirements-engineering.md`, `design-principles.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `handoff.md`; `/DESIGN.md`
- Status: complete

## Source Log

| Source | Exact Source | Finding | Established |
| --- | --- | --- | --- |
| Agent traces | `memory/agent_teams/product_team_64b81000…/product_ui_ux_designer_4eb169ef…/raw_traces_active.jsonl`, calls `toolu_011tG1KyW7f7eYuobUnWm2gX` (07:23 UTC, two paths) and `toolu_01SZzB2Yn61iamxUqjZ87xpM` (07:35, one path) | `tool_args.reference_files` is a `str` holding a JSON array; `tool_error` "Invalid value for parameter 'reference_files' … Expected type compatible with array." | Read |
| Agent traces | same file, `search_tools` result | `send_message_to` is a searchable tool for that agent: it was called through `call_tool` | Read |
| Code | `autobyteus-ts/src/agent/tool-search/call-tool.ts` (`callToolArgumentSchema`) | `call_tool.arguments` is a bare `OBJECT`: the provider-level schema the model writes against says nothing about `reference_files`; the found tool's schema reaches the model only as text in the search result. `toCalledToolInvocation` passes `arguments` unchanged to the real tool | Read |
| Code | `autobyteus-ts/src/agent/streaming/handlers/llm-streaming-response-handler.ts:93-113` | Anthropic tool input is accumulated from `input_json_delta` and parsed once with `JSON.parse`: the string came from the model's JSON, not from our parsing | Read |
| Code | `autobyteus-ts/src/tools/base-tool.ts:107-160` (`coerceValueRecursively`), `:208-220` (`validateAgainstSchema`), `:251-254` (`validateValue`) | Strings are coerced for integer, float, boolean only; array requires `Array.isArray`; the message names only the expected type | Read |
| Code | `autobyteus-server-ts/src/agent-tools/agent-communication/send-message-to-parameter-schema.ts` | `reference_files`: ARRAY of STRING; sent to providers as `items: {type: "string"}` (`autobyteus-ts/src/utils/parameter-schema.ts:146-152`) | Read |
| Log | `/home/autobyteus/data/logs/server.log` | Two `Expected type compatible with array` lines (921870, 923981), both `send_message_to` `reference_files`; none for object; no `invalid reference_files validation` line (MCP surface) | Measured (grep) |
| Code | `autobyteus-server-ts/src/agent-tools/mcp/agent-tool-mcp-tool-executor.ts`, `providers/send-message-to-mcp-adapter-provider.ts`, `agent-communication/services/send-message-to-tool-argument-parser.ts` | Other runtimes reach tools through the Agent Tools MCP endpoint; each adapter parses its own raw arguments; no `BaseTool` coercion there | Read |
| Code | `autobyteus-ts/src/tools/mcp/tool.ts:9` | `GenericMcpTool extends BaseTool`: configured MCP servers' tools on the native runtime are covered by the fix | Read |
| Code | grep `Expected type compatible with` | Only in `base-tool.ts`; no test or caller matches the message text | Measured |

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Artifact |
| --- | --- | --- | --- | --- |
| PRB-001: `cd <checkout with node_modules>/autobyteus-ts && ABTS_SRC=<worktree>/autobyteus-ts/src node_modules/.bin/vitest run --root <ticket>/probes` | A tool with `reference_files: ARRAY of STRING` given the recorded one-path JSON text | Real array accepted; JSON text refused with exactly the designer's error | Reproduced (2026-12-10 07:32, against base code identical to `0d5ff8db68`) | `probes/prb-001-json-text-array.test.ts` |

## Why one agent failed and another succeeded

The Product designer (native runtime, `claude-sonnet-5-5`) and this Solution Designer (native runtime since 05:19, `claude-opus-5-5`) both call `send_message_to` through `call_tool`, whose `arguments` is untyped at the provider level. Opus wrote `reference_files` as a JSON array; Sonnet wrote it as a JSON string holding the array. The model's output did not match the tool's schema; the runtime accepts that for numbers and booleans but not for arrays, and its refusal does not say a string arrived, so the agent dropped the files instead of correcting the call.

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| R-001 | Risk | `BaseTool` is shared by every native tool | Bounded: the change only replaces a string for an array/object parameter, which validation refuses today; no accepted value changes |
| U-001 | Unknown | Whether models also stringify arrays on the MCP surface | FU-001 |
