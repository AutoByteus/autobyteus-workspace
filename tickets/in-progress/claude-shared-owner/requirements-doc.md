# Round 38 · runtime-management no longer imports agent-execution

## Document Status

- Status: **Approved** (SR-001, scope of the cleanup widened in SR-003 to SR-008, 2027-01-02) by the Solution Designer, within the user's standing direction for Task 98 and Task autobyteus-163's saved text. No decision needs the user.
- Task **autobyteus-163** (part of autobyteus-98). Requested by /project_task_manager. Base origin/personal `751733192f`.
- Evidence: investigation-notes.md E1–E12. S = `autobyteus-server-ts`.
- Authorities read: requirements-engineering.md, ticket-scope.md, finding-the-cause.md, reality-check.md, handoff.md, `DESIGN.md`, `TESTING.md`.

## Problem And Desired Outcome

- **The problem.** `agent-execution` runs agents and uses `runtime-management`, which knows the installed runtimes and their SDKs (120 imports). Four files of the Claude SDK client import back, all from one file of the Claude backend (E1, E2). So neither folder can be read or changed on its own.
- **Desired.** Only `agent-execution` → `runtime-management` remains. Nothing the node does changes.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | A maintainer changes the Claude SDK client | It depends on the Claude backend that depends on it (E1, E2) | The client depends on nothing in `agent-execution` | Task text |
| UC-002 | Behaviour · Passing through | The user runs an agent on Claude: text, tools, background tasks, compaction, token use, errors | Each SDK message is read with four small readers (E2) | Unchanged | Task text |
| UC-003 | Behaviour · Passing through | The node lists Claude's models or checks the sign-in | The client loads the SDK and reads its answer with the same readers | Unchanged | Task text |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- The right owner for what the four files take from `claude-runtime-shared.ts`, with every importer following.
- In the touched files: dead code, also when it was dead before (E9), and copies of the moved pieces, also written inline (E10).
- The tests that used any of it.

### Out Of Scope

- Any behaviour, message text or value.
- Options of the touched files that only tests set, members only tests read, and exports only their own file uses (FU-002, FU-005).
- Reading of untyped values that DEC-007 keeps, and the text path of FU-006.
- Other folder pairs; the two Claude files with their own value readers (E6); the barrel files of follow-ups.md.
- Rule files.

### Non-Goals

- One shared set of value readers for the whole server.

### Preserved Behavior Boundary

- Emitted JavaScript as AC-002 states.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | No file of `S/src/runtime-management` imports from `S/src/agent-execution`. Each moved piece has one owner. No dead code and no copy of a moved piece stays in the touched source files. | Task text; E1–E5, E9, E10 |
| REQ-002 | UC-002, UC-003 | No behaviour change. | Task text; E7 |
| REQ-003 | All | No new folder pair at any depth; typecheck at its baseline. | Task text; E7 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | `git grep agent-execution -- autobyteus-server-ts/src/runtime-management` finds no import. `CLAUDE_AGENT_SDK_MODULE_NAME` exists once; `ClaudeSdkPermissionMode` and `toLowerTrimmed` nowhere in code; the pieces of E9 and the copies of E10 no longer where those rows name them (AR-003: `requestClose` stays a local function of `claude-sdk-session-opening.ts` and a member of the test double in `tests/helpers/fake-claude-streaming-sdk.ts`; `debugFile` is also the SDK's own option). `--noUnusedLocals --noUnusedParameters` reports nothing in the touched source files. | Search; `tsc` |
| AC-002 | REQ-002 · UC-002, UC-003 | Emitted JavaScript differs only by import lines, the moved readers, the local SDK name, three `logger` calls that become `console` calls, the removed copies of `asString` and `logger`, the removed `toLowerTrimmed`, the removals of E9 and the readers called in place of the copies of E10. The rewritten `resolveClaudeResultRemainder` answers as the old function did for `source: "result"`. Every function SR-005 to SR-008 rewrite answers as before for what a session can give it. | Emitted-JS comparison (SD-03); old against new (SD-02, SD-05, SD-09) |
| AC-003 | REQ-002 · UC-002, UC-003 | Every suite with `claude` in its path or naming a touched file, and the architecture tests, pass; live suites skip by their gates. The built client loads the real SDK. | Suites, under `env -i`; one probe |
| AC-004 | REQ-003 · All | `check.mjs`: 74/216/247 (base 75/217/248), 0 new pairs, no finding. Server typecheck: production 0, tests 711 in 242. Web typecheck at its baseline. | Gates |

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- No API, CLI, file or environment contract changes.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The readers go to the Claude SDK client's folder: they read what the SDK returns, and both the client and the backend need them. The backend already depends on that folder. | Solution Designer · Decided |
| DEC-002 | Our type `ClaudeSdkPermissionMode` goes; both users take `PermissionMode` from the SDK. Ours was a hand-made copy of it with two values missing. Keeping it in `claude-sdk-client.ts` would pull `claude-session-config.ts` into the large import cycle (E5). Only the value `"default"` is used, as before. | Solution Designer · Decided |
| DEC-003 | The client calls `console` directly. Both old `logger`s, the backend's and the private one of `claude-sdk-executable-path.ts`, only forwarded to `console`, so the output is the same. The private one goes too, so the whole folder logs in one way. | Solution Designer · Decided |
| DEC-004 | No fresh-start proof (DESIGN.md rule 12): no build input changes. | Solution Designer · Decided |
| DEC-005 | The session's own `requestClose` goes. Production closes a session through the opening's `release()`; only tests used the second way. Two live suites that called it now use `release()` as well. | Solution Designer · Decided |
| DEC-007 | What counts as dead here, for E9 and its review: a check, fallback or value whose condition no caller in `src` can meet, where the caller's own types or code show it. **Not dead, and staying:** (a) reading a value the SDK sends as `unknown` or as a loose record, also when today's CLI always sends one shape; (b) a check the compiler needs to narrow a type; (c) a check that refuses a wrong call of a public method, and a guard that lets a promise or a turn settle once only (`finalize` in the coordinator, `settle` in the turn tracker); (d) the event converter's reading of `ClaudeSessionEvent.params`, which is typed as a loose record, except for fields no event ever has. To drop (d) the events need types of their own: FU-007. | Solution Designer · Decided |
| DEC-008 | Where the cleanup stops. The touched files are the 23 that SR-001 to SR-006 change. Two more, `mcp-tool-source.ts` and `mcp-effective-tool-result-projector.ts` in `S/src/agent-tools/mcp`, change only to lose what E9 item 30 leaves without a user. What else is unused there goes to FU-008: it also changes the Codex, Grok and DeepSeek backends, which have no part in this pair. A recorded deviation from Principle 17 for these two files. | Solution Designer · Decided |
| DEC-009 | One more dead piece found later needs no design round when all of this holds: it is in one of the 23 files, it is dead by DEC-007, removing it changes no behaviour and touches no further source file. The Implementation Engineer removes it and adds its row to E9 in the same commit; AC-001 and AC-002 then cover it. A reviewer who finds one may call it a `Local Fix`. Anything else comes back to the Solution Designer. | Solution Designer · Decided |
| DEC-006 | Architecture review, then code review; finalization without asking; no release or tag. The secret scan runs before any push. | User, Project Task Manager · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-004
- UC-002, UC-003 → REQ-002 → AC-002, AC-003
