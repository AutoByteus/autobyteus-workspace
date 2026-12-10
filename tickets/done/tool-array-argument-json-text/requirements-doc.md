# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-004`
- Package identifier: `tool-array-argument-json-text`
- Request / ticket: Project Task `autobyteus-88` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), from FU-003 of autobyteus-83
- Requested by: `/project_task_manager` (run `project_task_manager_2f41a1df4e464bf2aa8970327d9d7ad0`); the user (Ryan) asked on 2026-12-10 to fix it at once, ahead of autobyteus-83
- Requirements owner: Solution Designer
- Date: 2026-12-10
- Approved by and reference: SR-001: Solution Designer within the direction (the Task's DONE WHEN; no `Needs user` decision), user informed 2026-12-10. SR-002 (helpful refusal for every native tool; JSON example in `reference_files`): the user's own direction in the Solution Designer's conversation, 2026-12-10 ("The message should be helpful… even tell it what is the correct way to send… Do we are we able to arrive at a design that… can help with any tool")
- Exact approved baseline: this document at SR-002
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: on the native AutoByteus runtime, a tool argument the model sends as JSON text for an array (or object) parameter is rejected before the tool runs ("Expected type compatible with array"). The agent then resends without it: the Product designer's two `send_message_to` calls of 2026-12-10 lost their attachments.
- Desired outcome: such an argument is accepted as the array (or object) it spells; nothing else is accepted that was refused before; when any native tool refuses its arguments, the model reads a short, plain message that says, per problem, what the parameter must be (with a correct example), what it sent, and that it should call again with corrected arguments, so the next call is right.
- Observable success: the recorded call (PRB-001) passes; on a built server a native agent's `send_message_to` with `reference_files` as JSON text delivers the files, also to another node.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Agent → tool | A native agent calls a tool (directly or through `call_tool`) with an array or object argument written as JSON text | The tool runs with the parsed array/object | — | Changed | Refused before the tool runs (PRB-001; designer's calls `toolu_011tG1KyW7f7eYuobUnWm2gX`, `toolu_01SZzB2Yn61iamxUqjZ87xpM`) | Accepted as parsed | Supported Normal Scenario: observed twice |
| UC-002 | Agent → tool | Any native tool call whose arguments do not fit: a wrong type (e.g. `"a.md"` or `"{}"` for an array), a missing required parameter, a value outside an enum, a string not matching its pattern | — | Refused as today; the model reads, per problem, what the parameter must be with a correct example, what it sent, and to call again | Changed (message) | Refused with "Expected type compatible with array" (no received type, no example; the designer repeated the same mistake) | Helpful refusal | Supported: the recorded case; every native tool shares the refusal |
| UC-003 | Agent → tool | A real array/object, and every argument of another type (string, integer, float, boolean, enum) | As today | As today | Passing through | `base-tool.ts:107-160` | Unchanged | — |
| UC-004 | Agent → other agent | `send_message_to` with `reference_files` as JSON text, recipient on this node or another node | Message delivered with its files | — | Changed | Not sent | Files delivered | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why Not | Evidence |
| --- | --- | --- | --- |
| A comma-separated or single path string for an array parameter (`"a.md, b.md"`) | Technically Possible but Unsupported | Guessing a split invents arguments; the refusal message lets the model resend correctly | DESIGN rule 1 |
| Array items written as JSON text (`["{\"a\":1}"]` for an array of objects) | Unclear, not observed | No recorded case | Server log: none |
| The Agent Tools MCP surface used by Claude Agent SDK, Codex, Antigravity, DeepSeek harness | Same gap by reading, not observed | Each MCP adapter parses its own arguments (e.g. `send-message-to-tool-argument-parser.ts` requires an array); those runtimes give the model each tool's own schema, so it writes typed JSON; server log has no `invalid reference_files validation` line | FU-001 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001..UC-004 on the native runtime: every tool whose arguments go through `BaseTool` (native tools, server tools registered for the native runtime, `GenericMcpTool` for configured MCP servers), including the tools whose own parser runs before `BaseTool`'s and is shared with their Agent Tools MCP adapter (the project-task tools, the computer tools, and `send_message_to`'s `reference_files`): their parser accepts JSON text for their list and object fields through the same rule, so both surfaces behave alike (SR-004, DEC-004). `search_memory` has no list or object parameter: no change.

### Out Of Scope

- The Agent Tools MCP surface of the other runtimes (FU-001), except the tools named under In Scope, whose shared parser now accepts the text on both surfaces.
- Application tools (`ApplicationAgentTool`), which validate an installed application's JSON Schema themselves and skip `BaseTool`'s preparation (FU-012).
- `call_tool`'s untyped `arguments` (by design of tool search).

### Non-Goals

- Guessing values from non-JSON text.

### Preserved Behavior Boundary

Every value accepted today is accepted with the same result; every refusal today stays a refusal except UC-001.

### Prerequisites

None.

### Review Authority

As the team's standard: blocking findings cite a REQ/AC/UC ID; new behavior is a Requirement Gap.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | For a parameter of type array (or object), a string argument whose trimmed text parses as JSON of that same type is replaced by the parsed value before validation, at every level the argument coercion already visits; any other string is left unchanged. | UC-001, UC-004 | Must | The observed failure | PRB-001 | Task; DEC-001 |
| REQ-002 | Validation is unchanged. When a native tool refuses its arguments, the tool result the model reads is one short message: the tool was not run; one line per problem, saying what the parameter must be in plain words ("a list of strings", "a whole number", "true or false", "one of: a, b", "an object with …", "a string matching <pattern>", "required") with a correct JSON example for lists and objects, and what was sent (its kind and a short preview); for a list or object sent as text, "send the list itself, not text"; and to call the tool again with corrected arguments. No internal prefixes. For a tool called through `call_tool`, the tool's schema is still appended (autobyteus-54). The log keeps the full diagnostic. | UC-002 | Must | The user's direction, SR-002 | `base-tool.ts:208-220,331-343`; `tool-phase.ts:244-300`; `parameter-schema.ts:209-215` | User, 2026-12-10 |
| REQ-004 | `send_message_to`'s `reference_files` description gives its example as a JSON list (`["/Users/me/project/implementation-handoff.md", "/Users/me/project/test.log"]`), not as quoted text in Python style. | UC-004 | Should | The only misleading hint in the schema the model received | `send-message-to-tool-contract.ts:20` | SR-002 |
| REQ-003 | No other argument changes (UC-003). | UC-003 | Must | Preserved | — | Task |

## Acceptance Criteria

| AC ID | Related REQ | UC | Trigger | Expected Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | PRB-001's recorded `reference_files` text | The tool receives the one-path array | Unit test (PRB-001 turned green) |
| AC-002 | REQ-001 | UC-001 | An object parameter given as JSON object text; a nested object property given as JSON text | Parsed object | Unit test |
| AC-003 | REQ-002 | UC-002 | `"a.md"` and `"{}"` for a list of strings; `"[1]"` for an object; a missing required parameter; an enum value outside it; an integer parameter given `"abc"` | The tool result is exactly the specified message for each (expected in plain words, example for list/object, what was sent, call again); no "Error preparing tool … Error:" prefix; the tool did not run | Unit tests on `ToolPhase` with a real `BaseTool` subclass |
| AC-006 | REQ-004 | UC-004 | Read `send_message_to`'s definition | The example is a JSON list | Unit test or snapshot of the definition |
| AC-004 | REQ-003 | UC-003 | A string parameter given `"[1,2]"`; integer/boolean coercions; a real array | Unchanged results | Unit test (existing `base-tool.test.ts` green) |
| AC-005 | REQ-001 | UC-004 | Built server; a native agent with a scripted model calls `send_message_to` through `call_tool` with `reference_files` as JSON text, to a local agent and to a peer node's agent | Both receive the message with its file | Built server; scripted LLM; peer node per TESTING.md |

## Data Continuity

Not affected: no stored data.

## Decisions

| Decision ID | Question | Options | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | Where to accept JSON text | (a) `BaseTool` argument coercion; (b) each tool; (c) `call_tool` conversion only | (a): one owner of argument coercion already turns text into numbers and booleans (`base-tool.ts:134-158`); (b) repeats it per tool; (c) misses direct calls by weaker models. **Decided: (a).** | Solution Designer | Decided |
| DEC-002 | The other runtimes' MCP surface | Fix now or record | Same gap by reading, never observed, and those runtimes give the model typed schemas; the user wants this fix at once. **Decided: record FU-001.** | Solution Designer | Decided |
| DEC-004 | Tools whose own parser runs first and is shared with the MCP surface (implementation IR-002: the project-task tests require refusing `workspaces: "[]"` with "MCP parity") | (A) leave them strict; (B) accept text on the native tool only; (C) accept JSON text in the shared parser, through the same rule as `BaseTool` | (C): the parser is the one owner of these tools' argument contract on both surfaces; (B) breaks their tested native/MCP parity; (A) leaves the user's "any tool" unmet for `create_task`, `update_task` and the others. The parity tests' real purpose stays: `""` is still refused (it is not JSON and must not become `[]`, which for `update_project` would unlink every workspace), and Date or non-plain values are still refused. Text that spells `[]` is accepted as `[]`: the model wrote it. **Decided: (C)**, applied the same way to the computer tools and to `send_message_to`'s shared parser. | Solution Designer, within the user's direction | Decided |
| DEC-003 | Help on any refusal: append the schema, or explain the problem | (a) append the tool's whole schema to every refusal; (b) a plain line per problem with a correct example; (c) tell the model to search again | (b): a direct tool's schema is already in the request, and repeating it costs tokens without pointing at the mistake; (c) is a round trip, and `call_tool` refusals already carry the schema (autobyteus-54). **Decided: (b) for every native tool, plus the existing schema for `call_tool`.** | Solution Designer, on the user's direction | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, UC-004 | AC-001, AC-002, AC-005 |
| REQ-002 | UC-002 | AC-003 |
| REQ-003 | UC-003 | AC-004 |
| REQ-004 | UC-004 | AC-006 |

## Readiness Check

- Content ready: `Yes`; approval recorded: `Yes` (SR-001, within the direction, user informed); ready for design: `Yes`.
