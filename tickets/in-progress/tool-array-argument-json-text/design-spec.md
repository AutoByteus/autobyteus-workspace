# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-004`
- Approved requirements: `requirements-doc.md` at SR-002 (SR-002 on the user's own direction, 2026-12-10)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (this folder)
- Authorities read (2026-12-10): `references/design-principles.md`, `/DESIGN.md` (rules 1, 4, 5, 11 apply; no persisted data)
- Project principle conflicts: none

## Current-State Read

`BaseTool.prepareExecution` (`autobyteus-ts/src/tools/base-tool.ts:264-276`) coerces each argument by its declared parameter (`coerceValueRecursively`, `:107-160`), then validates (`validateAgainstSchema` `:208-220`, `validateValue` `:225-258`). Coercion turns a string into an integer, float or boolean when the parameter says so, recurses into objects with an object schema and into arrays of objects, and leaves every other value alone. An array or object parameter given a string is therefore always refused, with "Expected type compatible with array" and no word of what arrived. A searchable tool called through `call_tool` reaches the same path after `toCalledToolInvocation`; its refusal gets the tool's schema appended (`tool-phase.ts:244-255`, autobyteus-54). A direct call's refusal reaches the model as `Error preparing tool '<name>' (ID: …): Error: Invalid arguments for tool '<name>': <problems>` (`tool-phase.ts:278`, `base-tool.ts:340`), where each problem is either `Required parameter 'x' is missing.` (`parameter-schema.ts:212`) or `Invalid value for parameter 'x': '<50 chars>...'. Expected type compatible with <type>.` (`base-tool.ts:216-218`). The observed call was direct (investigation notes, corrected).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small` (`base-tool.ts`, a new `tool-argument-feedback.ts`, the refusal text in `tool-phase.ts`, one description string; unit tests; one built-server check)
- Architectural risk: `Low`
- Risk rationale: `BaseTool` is shared by every native tool (22 subclasses plus `GenericMcpTool`), but the change only acts on a value validation refuses today (a string for an array or object parameter); every value accepted today gets the same result. No contract, persistence, security, concurrency or ownership change. The message text has no reader in code or tests (grep).
- Escalation trigger: a caller or test that relies on a string reaching an array/object parameter, or on the message text.

## Change Scope (Mandatory)

- In scope: UC-001..UC-004; `autobyteus-ts/src/tools/base-tool.ts`, `autobyteus-ts/src/tools/tool-argument-feedback.ts` (new), `autobyteus-ts/src/agent/loop/tool-phase.ts` (refusal text only), `autobyteus-server-ts/src/agent-communication/services/send-message-to-tool-contract.ts` (one example), their unit tests.
- Derived consumers: none (no shared structure changes).
- Deliberately left alone: `call_tool` (its untyped `arguments` is what tool search needs); the Agent Tools MCP adapters (FU-001); providers' tool-call parsing (correct: investigation notes).
- Follow-ups: FU-001.

## Use Cases And Production Paths

| UC | Status | Target Path |
| --- | --- | --- |
| UC-001, UC-004 | Changed | model tool call → `LlmStreamingResponseHandler.buildInvocation` → (`toCalledToolInvocation`) → ToolPhase → `BaseTool.prepareExecution` → coerce: JSON text → array/object → validate → `_execute` (send_message_to → dispatcher → delivery, files copied to the peer as today) |
| UC-002 | Changed (message) | coerce leaves it → validate refuses → message with expected and received type → tool result error to the model |
| UC-003 | Passing through | unchanged branches |

## Task Design Health Assessment

- Change posture: `Bug Fix`
- Current design issue found: `Yes`: `Missing Invariant`. The owner of argument coercion is right; it does not apply the rule "text that spells the declared type is that value" to arrays and objects as it does to numbers and booleans.
- Structural triggers: *Capability-area reuse* (P7): the coercion owner exists, extended; no other trigger fires (no data contract, no new owner, no dependency change).
- Refactor needed now: `No`.

## Data Contract

N/A: no stored or exchanged shape changes; the tool's declared schema is the contract and stays as it is.

## Ownership Map

**`BaseTool`** (`base-tool.ts`). Now: decides argument coercion and validation for every native tool. After:
- Decides: as now, plus: a string for an array/object parameter whose trimmed text starts with `[` / `{` and parses with `JSON.parse` to that type becomes the parsed value, then is coerced recursively as that value (so an object's properties and an array's object items keep today's handling). A string that does not parse, or parses to another type, stays the string. The refusal message adds the received type.
- Holds, creates, starts, publishes: none.
- Throws `ToolArgumentsError` carrying the problems (parameter definition, received value, problem kind: `missing`, `type`, `enum`, `pattern`); its message is the model-facing text from `tool-argument-feedback.ts`.
- Does not own: what a tool does with the value; the model's schema; the wording (feedback).

**`tool-argument-feedback.ts`** (new, `autobyteus-ts/src/tools/`)
- Decides: the model-facing refusal text for every native tool: `<tool> was not run: its arguments do not fit.` then one line per problem: `- <param> must be <expected>` + (list/object) `, for example <json example from the schema>` + `; you sent <received>` + (list/object sent as text) `. Send the <list|object> itself, not text` ; missing: `- <param> is required: <expected>`; then `Call <tool> again with corrected arguments.` Expected words: string `a string` (pattern: `a string matching <pattern>`), integer `a whole number`, float `a number`, boolean `true or false`, enum `one of: <values>`, array `a list of <item words>`, object `an object with <first 3 property names>`. Example values: string `"text"`, integer `1`, float `1.5`, boolean `true`, enum first value, array `[<item example>]`, object `{"<prop>": <example>}` for its required properties (else first). Received: `a string "<first 60 chars>…"`, `a number`, `true or false`, `a list`, `an object`, `null`.
- Holds, creates, starts, publishes: none. Used by: `BaseTool`. Does not own: validation (BaseTool, ParameterSchema).

**`ToolPhase.prepareToolExecution`** (`tool-phase.ts:257-302`). After: for a `ToolArgumentsError`, the tool result text is the error's message (no `Error preparing tool … Error:` prefix), with the `call_tool` schema appended as today; the tool log and the diagnostic error event keep the full prefixed text and stack. Other preparation errors unchanged.

## Dependency Rules

No new dependency.

## Concrete Shape

```ts
// coerceValueRecursively, before the OBJECT and ARRAY branches:
if (typeof value === 'string' && (paramDef.type === ParameterType.ARRAY || paramDef.type === ParameterType.OBJECT)) {
  const parsed = parseJsonTextOfType(value, paramDef.type); // undefined unless it parses to that type
  if (parsed !== undefined) return this.coerceValueRecursively(parsed, paramDef);
}
```
The existing `ARRAY && value === ''` → `[]` rule stays before it.

The recorded case, if the text had not been valid JSON (e.g. a bare path), now reads:
```
send_message_to was not run: its arguments do not fit.
- reference_files must be a list of strings, for example ["text"]; you sent a string "/home/autobyteus/workspace/autobyteus-web-prototype-worktr…". Send the list itself, not text.
Call send_message_to again with corrected arguments.
```
A missing required parameter: `- content is required: a string.`

Avoided shape: a per-tool parse in `send_message_to` (repeats coercion policy per tool, P8).

## Removal / Decommission Plan

Replaced: the problem strings of `validateAgainstSchema` (`base-tool.ts:216-218`) and the use of `ParameterSchema.validateConfig`'s missing-parameter strings in the refusal (`base-tool.ts:334-339`): `BaseTool` collects problems and `tool-argument-feedback.ts` words them. `validateConfig` itself stays (other callers: grep). Dead code in `base-tool.ts`: the `try/catch` around the integer/float/boolean coercion (`:135-157`) cannot throw (`parseInt`, `parseFloat`, `toLowerCase` on a string); implementation removes the `try/catch` and keeps its branches (P17).

## Backward-Compatibility Rejection Log

| Candidate | Decision |
| --- | --- |
| Keep the old message text for callers | Rejected: no reader (grep) |

## Change Sequence

1. Turn PRB-001 into a unit test in `autobyteus-ts/tests/unit/tools/base-tool.test.ts` (fails on base).
2. Change `coerceValueRecursively`; add AC-002, AC-004 tests.
3. `tool-argument-feedback.ts`, `BaseTool` problems, `ToolPhase` refusal text; AC-003 tests. `reference_files` example (AC-006).
4. Built-server check AC-005 (native agent, scripted LLM emitting the recorded call shape, directly and through `call_tool`; local recipient and a peer node).

## Key Tradeoffs And Risks

- Accepting model text that does not match the schema hides the model's mistake; it is the same tolerance the runtime already gives numbers and booleans, and the value is exactly what the model spelled.
- Risk bounded as above.

## Design Walk (Mandatory)

| Walk | Result | Notes |
| --- | --- | --- |
| UC-001 recorded call via `call_tool` | Pass | `toCalledToolInvocation` → real tool → coercion → `["…product-ticket.md"]` |
| UC-001 object parameter, nested object property | Pass | recursion after parse |
| UC-002 `"a.md"`, `"{}"` for array; missing `content`; enum; integer `"abc"` | Pass | refused; feedback line per problem; direct call: message only; `call_tool` call: message + schema |
| UC-002 grep for other readers of the old texts | Pass | `Expected type compatible with` only in `base-tool.ts`; implementation greps tests for `Required parameter '` and updates the ones asserting the refusal text |
| UC-003 string parameter `"[1,2]"` | Pass | rule applies only to array/object parameters |
| UC-003 `""` for array | Pass | existing `[]` rule first |
| UC-004 to a peer node | Pass | tool runs with the array; the existing delivery copies files |
| Overlap check | Pass | one coercion owner |
| Change inventory | Pass | one source file, one test file |

## Guidance For Implementation

- Reproduction to start from: `tickets/in-progress/tool-array-argument-json-text/probes/prb-001-json-text-array.test.ts` (command in the investigation notes); port it into `base-tool.test.ts`.
- Built-server check: use the scripted LLM the server's E2E tests use for native runs; send the exact `call_tool` input shape of the recorded call (`{"name":"send_message_to","arguments":{…,"reference_files":"[\"<abs path>\"]"}}`).

## SR-003 revision: tools that check their arguments before `BaseTool`

- Finding: API/E2E FU-007 (evidence `evidence/API-06-real-tool-sweep.log`). Three tool families override `prepareExecution` and run their own parser on the RAW arguments before calling `super.prepareExecution`: `ProjectTaskNativeTool` (`autobyteus-server-ts/src/agent-tools/project-tasks/project-task-native-tools.ts:15-20`, 8 tools; list/object parameters `workspaces`, `context_files`, `depends_on`), `ComputerNativeTool` (`computer-native-tools.ts:15-19`, 3 tools; `sharedFolders`, `autobyteus`, `argv`) and the memory tool (`memory-native-tools.ts:15-20`, `search_memory`, scalars). Their parser refuses a list written as JSON text (and a number or boolean written as text) before `BaseTool` coerces it, so REQ-001 does not reach them. My SR-001 walk checked `BaseTool`'s callers but not its overrides: a Design Impact of this design, fixed here.
- Change: `BaseTool.coerceArgumentTypes` (`base-tool.ts:94`) becomes `protected` (name kept). Each of the three overrides parses `this.coerceArgumentTypes(args)` instead of `args`, then calls `super.prepareExecution` with its normalized result as today (coercion again is a no-op on already-typed values). Their own refusals keep their wording: they are domain rules ("must be an array of absolute file paths"), still specific, and a list sent as text no longer reaches them.
- Not changed: `ApplicationAgentTool` (`application-agent-tool.ts:68-84`) skips `BaseTool`'s preparation and validates an installed application's JSON Schema with AJV in `_execute`; coercion against a JSON Schema is the same open question as the Agent Tools MCP surface: FU-012, with FU-001.
- Tests: for each family one case with a list (or for memory, a number) written as JSON text that is accepted, and the existing refusal cases unchanged.
- Classification: still `Small` / `Low` (three one-line call changes and one visibility change; only values refused today change).

| Walk | Result |
| --- | --- |
| `create_task` with `context_files` as JSON text | Pass: coerced to a list, then the domain parser checks absolute paths |
| `create_computer` with `sharedFolders` as JSON text | Pass |
| `search_memory` with a numeric parameter as text | Pass: coerced, as on every other native tool |
| Existing refusals of the three families (relative path, unknown project) | Pass: unchanged wording |
| Application tool | Out of scope: FU-012 |

## SR-004 revision: the JSON-text rule in the tools' shared parsers (replaces SR-003's change)

- Finding: implementation IR-002 (`evidence/IMP-11-sr003-existing-tests.log`, `IMP-11-sr003-attempt.patch`). SR-003's change (parse `this.coerceArgumentTypes(args)`) breaks 8 project-task tests, for two reasons. (1) `parseProjectTaskToolInput` (`project-task-tool-contract.ts:269`) is shared by the native tool and by the MCP adapter (`project-task-tool-manifest.ts:115`), with tested parity: it refuses `workspaces: ""`, which `BaseTool`'s rule would turn into `[]` and which would unlink every workspace on `update_project`. (2) `coerceArgumentTypes` was only ever given arguments a parser had already accepted: on raw input it turns a Date item or a non-plain object into a plain object. My SR-003 walk row "existing refusals: Pass" was wrong. SR-003's change is withdrawn: no `protected coerceArgumentTypes`, no override change.
- The rule gets one owner: `BaseTool.parseJsonTextOfType` (`base-tool.ts:176-189`, private now) moves to an exported function in `autobyteus-ts/src/tools/tool-argument-json-text.ts`: `jsonTextOfType(text: string, type: "array" | "object")` returns the array or plain object the text spells, else `undefined`. `BaseTool` calls it, with unchanged behavior.
- Each shared parser applies it first to its own list and object fields when the value is a string: `parseProjectTaskToolInput` (`workspaces`, `context_files`, `depends_on`, and any other list or object field of the project-task contract), the computer contract's parsers (`computer-tool-contract.ts`: `sharedFolders`, `autobyteus`, `argv`), and `normalizeExplicitAgentCommunicationReferenceFiles` (`agent-communication-reference-files.ts:17`, `reference_files`). A string that is not JSON of that type goes on to the parser's existing checks unchanged, so `""` and `"a.md"` keep their current refusals. Item checks (absolute paths, plain-object rows, Date) run on the parsed items as today.
- Effect: native and the other runtimes' MCP surface accept the same text for these tools. FU-001 narrows to the remaining MCP adapters; application tools stay FU-012.
- Tests: the project-task parity cases are rewritten. `workspaces: "[]"` and a valid list as text are accepted on both surfaces; `""`, `"not json"`, `"[1]"` (bad item) and `"{}"` stay refused with today's wording; the Date and non-plain cases are unchanged. One accepted-text case each for computer `argv` and for `send_message_to` through the MCP adapter. `search_memory`: no change (no list or object parameter).
- Classification: still `Small` / `Low` (one helper moved, three parsers call it; only values refused today change, on both surfaces).

| Walk | Result |
| --- | --- |
| `create_task` `context_files` as JSON text, native and MCP | Pass: parsed in the shared parser, then the absolute-path check |
| `update_project` `workspaces: ""` | Pass: not JSON, refused as today ("workspaces must be an array.") |
| `update_project` `workspaces: "[]"` | Pass: accepted as `[]` (unlink all), as the model spelled it |
| `workspaces: [new Date()]`, non-plain top-level arguments | Pass: unchanged, no raw coercion |
| `run_in_computer` `argv` as JSON text | Pass |
| `send_message_to` `reference_files` as JSON text through the MCP adapter (Codex, Claude) | Pass |
| Overlap check: the JSON-text rule | Pass: one owner (`tool-argument-json-text.ts`), four callers |
