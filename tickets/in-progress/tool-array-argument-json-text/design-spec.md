# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements: `requirements-doc.md` at SR-001, Solution Designer within the direction, user informed 2026-12-10
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (this folder)
- Authorities read (2026-12-10): `references/design-principles.md`, `/DESIGN.md` (rules 1, 4, 5, 11 apply; no persisted data)
- Project principle conflicts: none

## Current-State Read

`BaseTool.prepareExecution` (`autobyteus-ts/src/tools/base-tool.ts:264-276`) coerces each argument by its declared parameter (`coerceValueRecursively`, `:107-160`), then validates (`validateAgainstSchema` `:208-220`, `validateValue` `:225-258`). Coercion turns a string into an integer, float or boolean when the parameter says so, recurses into objects with an object schema and into arrays of objects, and leaves every other value alone. An array or object parameter given a string is therefore always refused, with "Expected type compatible with array" and no word of what arrived. A searchable tool called through `call_tool` reaches the same path after `toCalledToolInvocation` (`agent/tool-search/call-tool.ts`); its arguments were written by the model without a typed schema, which is where the observed string came from (investigation notes).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small` (one method changed and one message in one file; unit tests; one built-server check)
- Architectural risk: `Low`
- Risk rationale: `BaseTool` is shared by every native tool (22 subclasses plus `GenericMcpTool`), but the change only acts on a value validation refuses today (a string for an array or object parameter); every value accepted today gets the same result. No contract, persistence, security, concurrency or ownership change. The message text has no reader in code or tests (grep).
- Escalation trigger: a caller or test that relies on a string reaching an array/object parameter, or on the message text.

## Change Scope (Mandatory)

- In scope: UC-001..UC-004; `autobyteus-ts/src/tools/base-tool.ts` and its unit test.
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
- Does not own: what a tool does with the value; the model's schema.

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
The existing `ARRAY && value === ''` → `[]` rule stays before it. Message: `Invalid value for parameter 'reference_files': '<preview>...'. Expected type compatible with array; received string.` (received: `array`, `null`, or `typeof`).

Avoided shape: a per-tool parse in `send_message_to` (repeats coercion policy per tool, P8).

## Removal / Decommission Plan

Nothing replaced. Dead code in `base-tool.ts`: the `try/catch` around the integer/float/boolean coercion (`:135-157`) cannot throw (`parseInt`, `parseFloat`, `toLowerCase` on a string); implementation removes the `try/catch` and keeps its branches (P17).

## Backward-Compatibility Rejection Log

| Candidate | Decision |
| --- | --- |
| Keep the old message text for callers | Rejected: no reader (grep) |

## Change Sequence

1. Turn PRB-001 into a unit test in `autobyteus-ts/tests/unit/tools/base-tool.test.ts` (fails on base).
2. Change `coerceValueRecursively` and the message; add AC-002..AC-004 tests.
3. Built-server check AC-005 (native agent, scripted LLM emitting the recorded call shape through `call_tool`; local recipient and a peer node).

## Key Tradeoffs And Risks

- Accepting model text that does not match the schema hides the model's mistake; it is the same tolerance the runtime already gives numbers and booleans, and the value is exactly what the model spelled.
- Risk bounded as above.

## Design Walk (Mandatory)

| Walk | Result | Notes |
| --- | --- | --- |
| UC-001 recorded call via `call_tool` | Pass | `toCalledToolInvocation` → real tool → coercion → `["…product-ticket.md"]` |
| UC-001 object parameter, nested object property | Pass | recursion after parse |
| UC-002 `"not json"`, `"{}"` for array, `"\"a.md\""` for array | Pass | stays string → refused, message "received string" |
| UC-003 string parameter `"[1,2]"` | Pass | rule applies only to array/object parameters |
| UC-003 `""` for array | Pass | existing `[]` rule first |
| UC-004 to a peer node | Pass | tool runs with the array; the existing delivery copies files |
| Overlap check | Pass | one coercion owner |
| Change inventory | Pass | one source file, one test file |

## Guidance For Implementation

- Reproduction to start from: `tickets/in-progress/tool-array-argument-json-text/probes/prb-001-json-text-array.test.ts` (command in the investigation notes); port it into `base-tool.test.ts`.
- Built-server check: use the scripted LLM the server's E2E tests use for native runs; send the exact `call_tool` input shape of the recorded call (`{"name":"send_message_to","arguments":{…,"reference_files":"[\"<abs path>\"]"}}`).
