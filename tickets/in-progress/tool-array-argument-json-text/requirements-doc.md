# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `tool-array-argument-json-text`
- Request / ticket: Project Task `autobyteus-88` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), from FU-003 of autobyteus-83
- Requested by: `/project_task_manager` (run `project_task_manager_2f41a1df4e464bf2aa8970327d9d7ad0`); the user (Ryan) asked on 2026-12-10 to fix it at once, ahead of autobyteus-83
- Requirements owner: Solution Designer
- Date: 2026-12-10
- Approved by and reference: Solution Designer within the direction (the Task's DONE WHEN; no `Needs user` decision); user informed in the Solution Designer's conversation, 2026-12-10
- Exact approved baseline: this document at SR-001
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: on the native AutoByteus runtime, a tool argument the model sends as JSON text for an array (or object) parameter is rejected before the tool runs ("Expected type compatible with array"). The agent then resends without it: the Product designer's two `send_message_to` calls of 2026-12-10 lost their attachments.
- Desired outcome: such an argument is accepted as the array (or object) it spells; nothing else is accepted that was refused before; a real type error still fails, with a message that says what was expected and what arrived.
- Observable success: the recorded call (PRB-001) passes; on a built server a native agent's `send_message_to` with `reference_files` as JSON text delivers the files, also to another node.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Agent → tool | A native agent calls a tool (directly or through `call_tool`) with an array or object argument written as JSON text | The tool runs with the parsed array/object | — | Changed | Refused before the tool runs (PRB-001; designer's calls `toolu_011tG1KyW7f7eYuobUnWm2gX`, `toolu_01SZzB2Yn61iamxUqjZ87xpM`) | Accepted as parsed | Supported Normal Scenario: observed twice |
| UC-002 | Agent → tool | The same with text that is not valid JSON, or JSON of another type (e.g. `"{}"` for an array, `"a.md"` for an array) | — | Refused as today, the message naming the expected type and the type received | Changed (message) | Refused; the message names only the expected type | Clear refusal | Supported: the model must be able to correct itself |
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

UC-001..UC-004 on the native runtime: every tool whose arguments go through `BaseTool` (native tools, server tools registered for the native runtime, `GenericMcpTool` for configured MCP servers).

### Out Of Scope

- The Agent Tools MCP surface of the other runtimes (FU-001).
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
| REQ-002 | Validation is unchanged. A refused value's message names the parameter, the expected type and the received type, with the short preview as today. | UC-002 | Must | "a real type error still fails with a clear message" | `base-tool.ts:216-218` | Task |
| REQ-003 | No other argument changes (UC-003). | UC-003 | Must | Preserved | — | Task |

## Acceptance Criteria

| AC ID | Related REQ | UC | Trigger | Expected Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | PRB-001's recorded `reference_files` text | The tool receives the one-path array | Unit test (PRB-001 turned green) |
| AC-002 | REQ-001 | UC-001 | An object parameter given as JSON object text; a nested object property given as JSON text | Parsed object | Unit test |
| AC-003 | REQ-002 | UC-002 | `"not json"`, `"{}"` and `"\"a.md\""` for an array; `"[1]"` for an object | Refused; message has "array"/"object" and "string" | Unit test |
| AC-004 | REQ-003 | UC-003 | A string parameter given `"[1,2]"`; integer/boolean coercions; a real array | Unchanged results | Unit test (existing `base-tool.test.ts` green) |
| AC-005 | REQ-001 | UC-004 | Built server; a native agent with a scripted model calls `send_message_to` through `call_tool` with `reference_files` as JSON text, to a local agent and to a peer node's agent | Both receive the message with its file | Built server; scripted LLM; peer node per TESTING.md |

## Data Continuity

Not affected: no stored data.

## Decisions

| Decision ID | Question | Options | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | Where to accept JSON text | (a) `BaseTool` argument coercion; (b) each tool; (c) `call_tool` conversion only | (a): one owner of argument coercion already turns text into numbers and booleans (`base-tool.ts:134-158`); (b) repeats it per tool; (c) misses direct calls by weaker models. **Decided: (a).** | Solution Designer | Decided |
| DEC-002 | The other runtimes' MCP surface | Fix now or record | Same gap by reading, never observed, and those runtimes give the model typed schemas; the user wants this fix at once. **Decided: record FU-001.** | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, UC-004 | AC-001, AC-002, AC-005 |
| REQ-002 | UC-002 | AC-003 |
| REQ-003 | UC-003 | AC-004 |

## Readiness Check

- Content ready: `Yes`; approval recorded: `Yes` (SR-001, within the direction, user informed); ready for design: `Yes`.
