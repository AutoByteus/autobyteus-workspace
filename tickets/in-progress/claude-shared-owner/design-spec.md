# Design Spec · Round 38 · The Claude SDK client owns the readers of SDK values

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001, widened in SR-003 to SR-008 (UC-001–003, REQ-001–003, AC-001–004, DEC-001–009). Task autobyteus-163.
- User approval of the design: Not required.
- Evidence: investigation-notes.md E1–E12 (E7, E11 and E12 measured on trials).
- Design: SR-008, **Ready**, 2027-01-02 UTC, Solution Designer.
- Authorities read: `references/design-principles.md`, `DESIGN.md` (2026-12-31). No conflict.

## Current-State Read

`A/claude-runtime-shared.ts` mixes what the Claude backend needs (`logger`, `ClaudeSessionEvent`) with what belongs to the SDK (readers of its values, its package name, its permission type). The SDK client, one layer below, must import the backend to get the second kind (E1, E2).

C = `autobyteus-server-ts/src/runtime-management/claude/client`; A = `autobyteus-server-ts/src/agent-execution/backends/claude`.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 25 source files (+143/−444), of which 6 change only import lines; 15 test files. Together +264/−518 lines. SR-006 alone: 9 source and 4 test files, +37/−105.
- **architectural_risk: Low.** The readers move unchanged, what goes is dead, and every rewritten function is compared with the old one (SD-02, SD-05, SD-09); no API, data, build input or gate changes; the graph is measured.
- Escalation trigger: a new folder pair, a cycle finding, or an emitted-JavaScript difference outside AC-002.

## Architecture Investigation Evidence

| Source | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- |
| E1, E2 | All four back-imports want SDK-related pieces | Move those pieces to C | — |
| E3 | One dead helper; one reader of the package name | Delete; make it local | — |
| E4 | An identical copy next to the new home | Use the shared one | — |
| E5 | The SDK has the type; our placement grew the cycle | Use the SDK's type | — |
| E7, E8 | Graph, types, tests, faults measured | Expected result | None |
| E9 | Dead pieces in the touched files | Remove them | — |
| E10 | 14 inline copies of the readers | Call the readers | — |

## Intended Change

`evidence/SD-01-trial.diff`, then `evidence/IMP-14-dead-returns-proposal.diff`, then `evidence/SD-04-sr005.diff`, then the test cleanup of `2f7d10465c`, then `evidence/SD-07-sr006.diff`, then `evidence/SD-10-mcp-marker.diff` with three test defaults, then `evidence/CRR-003-trial.diff` on top, is the whole change. All but the last are committed.

1. **New `C/claude-sdk-values.ts`**: `asObject`, `asString`, `asNonEmptyRawString`, `asArray`, bodies unchanged.
2. **`A/claude-runtime-shared.ts`** keeps `logger` (without `error`) and `ClaudeSessionEvent` only. `toLowerTrimmed` is deleted.
3. **`C/claude-sdk-client.ts`**: reads from `./claude-sdk-values.js`; the package name is a local constant; `logger.warn` and `logger.info` become `console.warn` and `console.info`; `permissionMode` has the SDK's type `PermissionMode`; the option `debugFile` and its two conditions go.
4. **`C/claude-sdk-control-query.ts`, `claude-sdk-model-normalizer.ts`**: import line only. **`claude-sdk-executable-path.ts`**: its copies of `asString` and `logger` go. **`claude-sdk-streaming-session.ts`**: import line; `stillQueued` and `requestClose` go.
5. **`A/session/claude-session-config.ts`**: `PermissionMode` from the SDK replaces `ClaudeSdkPermissionMode`; `resolveClaudePermissionMode` goes and its comment moves to `DEFAULT_CLAUDE_PERMISSION_MODE`.
6. **13 files of A** take the readers from C; `logger` and `ClaudeSessionEvent` still come from `claude-runtime-shared.ts`. Of these files, four also lose dead code: `requestToolApprovalDecision` and two returned values nobody reads (tool-use coordinator), `origin` (turn tracker), the `payload` parameter (event converter), and the unused branches of `resolveClaudeIncrementalDelta` (output events). The last becomes `resolveClaudeResultRemainder`; its caller, the text segment projector, follows.
7. **Tests.** New `tests/unit/runtime-management/claude/client/claude-sdk-values.test.ts` for the four readers; new cases for the result's remaining text and for what `release()` closes. The test of `resolveClaudePermissionMode` goes; the bootstrapper's tests hold the value (fault F9). Test doubles lose the removed members, except that the double in `tests/helpers/fake-claude-streaming-sdk.ts` keeps its own `requestClose`, which the session tests read to see that a session was closed (AR-003). Two live suites close through `release()`.
8. **SR-005**, E9 items 11–16 and E10. The coordinator loses `processToolLifecycleChunk` and `null` as a tool name; `claude-session.ts` no longer calls it and loses two getters and the option `listeners`; `approveTool`, `resolveToolApprovalDecision` and `emitClaudeTokenUsageEvent` get every input from their callers. Fallbacks that never apply go. The 14 inline copies call the readers. The coordinator's tests feed frames through `processOrderedClaudeContentBlocks`, as a session does.
9. **SR-006**, E9 items 17–29. The functions that read a frame take `Record<string, unknown>`, which is what the session passes, in place of `unknown`, and lose their answer for "no frame": `processChunk`, `processOrderedClaudeContentBlocks`, `buildClaudeTokenUsageEvent`, `emitClaudeTokenUsageEvent`, `resolveClaudeTurnTerminalError` and `isClaudeNoCredential`. The check for an object stays once, where a frame comes in (`ClaudeTurnTracker.observe`). The other items go as E9 lists them. In the tests one expectation goes (an `assistant` frame given to `resolveClaudeTurnTerminalError`), one frame kind leaves a list, and two helpers get the narrower type.
10. **SR-007**, E9 item 30: `resolveClaudeMcpResultSource` decides by the tool's name alone and no longer takes the payload. `hasExplicitProviderMcpMarker`, its two helpers, its test and one evidence value go. In three test files already edited, a default that every call overrides goes (`journalFile`, `usageFrame`, `createSession`).
11. **SR-008**, E9 items 31 and 32: `deriveClaudeAgentRunStatusHint` no longer answers for error events, and a not-signed-in failure passes on its details without a condition.

## Change Scope (Mandatory)

- In scope: UC-001 changed; UC-002 and UC-003 pass through. Files as above.
- Derived consumers: N/A, no stored or exchanged structure changes.
- Deliberately left alone: the pieces of FU-002 and FU-005, which tests rely on; `A/backend/claude-agent-run-backend.ts`, an untouched file with its own small log helper (FU-003); the private readers of E6; the name `claude-runtime-shared.ts`, which now fits its content; `A/index.ts` (FU-001).
- `claude-session-tool-use-coordinator.ts` goes from 535 to 489 lines. It is over the size limit, as before; splitting it is no part of this pair.
- Follow-ups: FU-001, FU-002, FU-003, FU-005, FU-006, FU-007, FU-008. What stays although it may look unneeded: DEC-007; where the cleanup stops: DEC-008. FU-004 is done here (E9, item 14).

## Terminology

No new terms.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | SDK client → Claude backend's shared file | SDK client → its own values file | DS-001 |
| UC-002 | Passing through | SDK message → streaming session → Claude session → readers → run events | Same | DS-002 |
| UC-003 | Passing through | Model catalog or sign-in check → SDK client → control query → normalizer | Same | DS-003 |

## Relevant Supplemental Task Artifacts

SD-01 to SD-10 (inventory in investigation-notes.md).

## Task Design Health Assessment (Mandatory)

- Change posture: Refactor. Design issue found: Yes.
- Triggers: dependency cycle between two folders; response: move the misplaced piece to its owner (Principle 11). Dead code in touched files; response: remove it (Principle 17).
- Root cause: File Placement Or Responsibility Drift.
- Refactor needed now: Yes, it is the Task.
- Deviations: one, from Principle 17, for two files (DEC-008). Deferrals: None.

## Data Contract

Not affected: no stored or exchanged shape changes.

## Persisted Data / State Transition Decision

Not affected.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Structural | UC-001 | — | SDK client | SDK values | C | Direction |
| DS-002 | Return-Event | UC-002 | The run's message stream | SDK message | Run event | Claude session | Every Claude run reads its messages this way |
| DS-003 | Primary | UC-003 | — | Catalog or sign-in request | Model list or state | SDK client | Same readers |

## Primary Execution Spine(s)

DS-003: catalog service → `ClaudeSdkClient` → control query → SDK → model normalizer. Unchanged.

## Return Or Event Spine(s)

DS-002: SDK → streaming session → `ClaudeSession` → trackers and processors → event converter → run events. Unchanged.

## Bounded Local / Internal Spines

None.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-002 | The SDK sends loosely typed messages; the session's parts read fields with the four readers and emit events | streaming session, `ClaudeSession`, converter | Claude session | readers |
| DS-003 | The client asks the SDK and turns the answer into models | `ClaudeSdkClient`, normalizer | SDK client | readers |

## Ownership Map

- C owns the SDK boundary: loading it, calling it and reading the kinds of value it returns.
- A owns a Claude run: its session, its events (`ClaudeSessionEvent`) and its log helper.

## Thin Entry Facades / Public Wrappers

None added.

## Off-Spine Concerns Around The Spine

The readers serve DS-002 and DS-003 and are owned by C.

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Found | Decision |
| --- | --- | --- | --- |
| Readers of untyped values | `asObject`, `asString`, `isRecord` in the server | About 60 private helpers with different rules, none shared (E6) | Move the existing four |
| Permission type | `sdk.d.ts` | `PermissionMode` | Use it |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Drift risk |
| --- | --- | --- | --- |
| Readers of SDK values | `claude-sdk-values.ts` | Yes, as its neighbours `claude-sdk-*` | Low |

## Ownership Overlap Check (Mandatory)

- One owner each: readers in C, events and logger in A, permission type in the SDK. The identical copy in C and the 14 inline copies go.

## Dependency Rules

- `runtime-management` imports nothing from `agent-execution`. The cycle check holds it: a return would be a new pair.

## Interface Boundary Mapping

- The four readers keep their names, parameters and results. A streaming session no longer has `requestClose`; its opening's `release()` is the one way to close it. `permissionMode` accepts what the SDK accepts.

## Final File Responsibility Mapping

| File | Responsibility |
| --- | --- |
| `C/claude-sdk-values.ts` (new) | Reads the untyped values the SDK returns |
| `C/claude-sdk-client.ts` | Loads and calls the SDK |
| `A/claude-runtime-shared.ts` | The backend's log helper and session event type |

## Folder Boundary Check

- `agent-execution` → `runtime-management` stays; the way back is gone.

## Legacy Removal Policy (Mandatory)

- No re-export from the old file and no alias of the old type.

## Removal / Decommission Plan (Mandatory)

- Removed: `toLowerTrimmed`, `ClaudeSdkPermissionMode`, the second `asString` and the private `logger` in C, the export of the package name.
- Removed, dead before this change (E9): `logger.error`, `resolveClaudePermissionMode`, `requestToolApprovalDecision`, the option `debugFile`, `stillQueued`, the unused branches of `resolveClaudeIncrementalDelta`, `origin` of the active turn, `requestClose`, the `payload` parameter of `createStatusEvent`, the returned values of `upsertObservedToolInvocation` and `consumeObservedToolInvocation`, and E9 items 11–32.
- Replaced by the readers: the 14 inline copies of E10.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Re-export the readers from `claude-runtime-shared.ts`, to leave 13 files untouched | Two addresses for one thing |
| Move the whole file to C | `ClaudeSessionEvent` and `logger` belong to the run, not to the SDK |
| A general values file for the server | The private helpers have different rules (E6); a different piece of work |
| Keep our permission type in `claude-sdk-client.ts` | Grows the import cycle (E5) |

## Change / Refactor Sequence

1. Apply SD-01. 2. Typechecks, build. 3. Cycle check, emitted-JS comparison. 4. Tests and quick gates.

## Key Tradeoffs

- `PermissionMode` also allows `dontAsk` and `auto`. Nothing in the product passes them: both places that build a session's settings pass `DEFAULT_CLAUDE_PERMISSION_MODE`, which is `"default"`, and tests hold that (fault F9).

## Risks

- A wrong SDK package name would show only in live suites or at a real start. AC-003's probe covers it; the value is moved by the diff, not typed again.
- The two live suites with a changed close step were type-checked, not run: they spend the user's credits. Production closes every Claude session the same way.

## Design Walk (Mandatory)

- A Claude run streams text: the converter reads the raw delta with `asNonEmptyRawString`, spaces kept (fault F4 caught).
- A run with no text in a field: `asString` answers null, as before (F3 caught).
- The operator disabled background tasks: the warning still reaches `console.warn` (F7 caught).
- The result repeats or completes streamed text: only the missing rest is shown (F10 to F12 caught).
- A session ends: `release()` ends the input and closes the query (F15, F16 caught).
- Model list: the client loads the SDK by its name and reads the answer with `asObject` from C.
- A tool call, its permission question and its result, in any order and with a missing or unknown name: same events as before (E11).
- A whole session with repeated messages, background tasks, an interrupt and a refused tool: same events as before (E12).
- Graph: the pair is gone at depths 1, 2 and 3, and no new one appears.

## Guidance For Implementation

- SR-008: apply `evidence/CRR-003-trial.diff` on the branch head, check it yourself, commit source and test.
- Proofs: AC-001 search; AC-002 comparison with SD-03; AC-003 suites as in SD-02 without live gates, and the probe of the real SDK; AC-004 gates on the commit.
- `pnpm` is not on `PATH` in this container: put a shim that runs `corepack pnpm "$@"` first on `PATH`.
- No live suite, no user node or real data, no release, version or tag.
