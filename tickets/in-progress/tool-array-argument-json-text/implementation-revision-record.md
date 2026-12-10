# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff-implementation-sr-001.md` (design SR-001) and its SR-002 revision message, round 1 | N/A | `Initial Baseline` | SR-001, SR-002; ARCH-REV `N/A`, CRR `N/A`, API-REV `N/A`, DR `N/A` | REQ-001..REQ-004 implemented; AC-001..AC-006 checked; `Small` / `Low` confirmed; direct API/E2E |
| IR-002 | Solution Designer, SR-003 revision message and `design-spec.md` "SR-003 revision" (API/E2E FU-007), round 2 | FU-007 | `Design Impact` | SR-003; IR-001; ARCH-REV `N/A`, CRR `N/A`, API-REV-001, DR `N/A` | No code delta: SR-003 as designed breaks 8 existing project-task tests that pin a refused JSON-text list; returned to the Solution Designer |

## Revision Entries

### IR-001 — JSON text accepted for array/object arguments; one plain refusal message for every native tool; `reference_files` example as a JSON list

- Triggering role, report path, and round: Solution Designer; `tickets/in-progress/tool-array-argument-json-text/handoff-implementation-sr-001.md`, then the SR-002 revision message (same round: SR-002 arrived while SR-001 was being implemented, so one implementation covers both)
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: the code at commit `99b5d5457e` on `codex/tool-array-argument-json-text`; `implementation-handoff.md`
- Related solution revision IDs: SR-001, SR-002
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: first implementation of the ticket (REQ-001..REQ-004)
- Approved behavior or requirement IDs affected: REQ-001 (JSON text parsed), REQ-002 (one plain refusal message), REQ-003 (nothing else changes), REQ-004 (`reference_files` example); UC-001..UC-004; AC-001..AC-006
- Implementation delta:
  - `BaseTool.coerceValueRecursively` parses a string for an array/object parameter when it is JSON of that type, then coerces the parsed value; the unreachable `try/catch` around the integer/float/boolean coercion is removed.
  - `BaseTool` collects the argument problems (`missing`, `type`, `enum`, `pattern`) and throws `ToolArgumentsError` whose message is the plain refusal from the new `tool-argument-feedback.ts` (replaces `validateAgainstSchema` / `validateValue` and the use of `validateConfig`'s strings).
  - `ToolPhase.prepareToolExecution` answers a `ToolArgumentsError` with its message alone (no `Error preparing tool … Error:` prefix; the `call_tool` schema is still appended); the tool log and the diagnostic event keep the prefixed text.
  - `ParameterSchema` gets `getMissingRequiredParameters` (`validateConfig` uses it) and the exported `parameterTypeOfJsonType` (moved out of `BaseTool.mapJsonType`), so `BaseTool` and the wording module share both rules.
  - `send_message_to`'s `reference_files` description shows its example as a JSON list.
  - Tests: unit (`base-tool`, `tool-argument-feedback`, `ToolPhase`), assertions of the old refusal text rewritten, AC-006, and the built-server check AC-005 (local and peer recipient, directly and through `call_tool`).
- Changed files or areas: `autobyteus-ts/src/tools/base-tool.ts`, `autobyteus-ts/src/tools/tool-argument-feedback.ts` (new), `autobyteus-ts/src/agent/loop/tool-phase.ts`, `autobyteus-ts/src/utils/parameter-schema.ts`, `autobyteus-server-ts/src/agent-communication/services/send-message-to-tool-contract.ts`; tests listed in `implementation-handoff.md` (Key Files Or Areas)
- Local validation and result: see `implementation-handoff.md`, Checks Run (IMP-01..IMP-10)
- Next recipient or routing: Direct API/E2E (`Small` / `Low`)
- Remaining limitations or risks: the Agent Tools MCP surface of the other runtimes is untouched (FU-001); two `autobyteus-ts` tests fail on the base commit on this machine (FU-002, FU-003: root user, macOS-only `spawn-helper`)

### IR-002 — SR-003 (tools that check their arguments before `BaseTool`): Design Impact, no code change

- Triggering role, report path, and round: Solution Designer, the SR-003 revision message and `design-spec.md` "SR-003 revision" (from API/E2E FU-007, `evidence/API-06-real-tool-sweep.log`), round 2
- Triggering finding IDs: FU-007
- Classification: `Design Impact`
- Prior authoritative result: IR-001 (code `99b5d5457e`, handoff and evidence at `2c0bf5b821`)
- Current authoritative result: IR-001 stays current. The attempted SR-003 change was reverted; the source equals `2c0bf5b821`.
- Related solution revision IDs: SR-003
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: API-REV-001 (the round that found FU-007)
- Related delivery revision IDs: N/A
- Why this revision is recorded: the change SR-003 specifies cannot be made while "the existing refusal tests stay as they are": the project-task parser is deliberately strict before coercion, and its tests pin that.
- Approved behavior or requirement IDs affected: REQ-001 (reach the project-task tools), REQ-003 (preserved refusals); design-spec "SR-003 revision" walk row "Existing refusals of the three families … Pass: unchanged wording"
- Implementation delta: none kept. Tried: `BaseTool.coerceArgumentTypes` `protected`; the project-task, computer and memory `prepareExecution` parse `this.coerceArgumentTypes(args)` (`evidence/IMP-11-sr003-attempt.patch`, 4 one-line changes). Reverted.
- Changed files or areas: none (evidence only: `evidence/IMP-11-sr003-attempt.patch`, `evidence/IMP-11-sr003-existing-tests.log`)
- Local validation and result: `vitest run tests/unit/agent-tools/project-tasks tests/unit/agent-tools/computers tests/unit/agent-tools/memory` with the change: 163 passed, 8 failed (`IMP-11`). All 8 are in `project-task-tools.test.ts`; the computer and memory tests all pass.
  - 4 failures: "rejects malformed Project input before native coercion with MCP parity" for `workspaces: ""` and `workspaces: "[]"` (expected refusal `workspaces must be an array.`) and `workspaces: [new Date()]` (expected `Each workspace must be a plain object.`). A list written as JSON text is what SR-003 wants accepted; these tests require it refused, on the native tool and the MCP adapter alike (one parser, `parseProjectTaskToolInput`, `project-task-tool-contract.ts:269`, used by the native class and by `executeProjectTaskTool` for the MCP adapter). `coerceArgumentTypes` also turns a `Date` item into `{}` (BaseTool's loose `isPlainObject`).
  - 4 failures: "rejects nonplain top-level Project arguments on every Project mutation tool" (`null`, `[]`, a `Date`, an object with an inherited property; expected `Tool arguments must be a plain object.`). `coerceArgumentTypes` was only ever called on arguments the tool's parser had already accepted; on raw input it throws on `null` and rewrites the others into plain objects (`PROJECT_OPERATION_FAILED` instead of `PROJECT_TOOL_ARGUMENT_INVALID`).
- Next recipient or routing: `/solution_designer` (Design Impact)
- Remaining limitations or risks: the computer and memory families can take the SR-003 change as designed (their tests pass); not applied, pending the Solution Designer's answer for the project-task family. FU-012 (application tools) untouched.
