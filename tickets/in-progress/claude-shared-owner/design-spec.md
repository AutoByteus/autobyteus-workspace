# Design Spec · Round 38 · The Claude SDK client owns the readers of SDK values

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–003, AC-001–004, DEC-001–005). Task autobyteus-163.
- User approval of the design: Not required.
- Evidence: investigation-notes.md E1–E8 (E7 measured on the trial).
- Design: SR-002, **Ready**, 2027-01-01 UTC, Solution Designer.
- Authorities read: `references/design-principles.md`, `DESIGN.md` (2026-12-31). No conflict.

## Current-State Read

`A/claude-runtime-shared.ts` mixes what the Claude backend needs (`logger`, `ClaudeSessionEvent`) with what belongs to the SDK (readers of its values, its package name, its permission type). The SDK client, one layer below, must import the backend to get the second kind (E1, E2).

C = `autobyteus-server-ts/src/runtime-management/claude/client`; A = `autobyteus-server-ts/src/agent-execution/backends/claude`.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 21 source files, of which 16 change only import lines; one new test. +82/−71 lines.
- **architectural_risk: Low.** Bodies move unchanged; no API, data, build input or gate changes; the graph is measured.
- Escalation trigger: a new folder pair, a cycle finding, or an emitted-JavaScript difference outside AC-002.

## Architecture Investigation Evidence

| Source | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- |
| E1, E2 | All four back-imports want SDK-related pieces | Move those pieces to C | — |
| E3 | One dead helper; one reader of the package name | Delete; make it local | — |
| E4 | An identical copy next to the new home | Use the shared one | — |
| E5 | The SDK has the type; our placement grew the cycle | Use the SDK's type | — |
| E7 | Graph, types, tests measured | Expected result | None |

## Intended Change

`evidence/SD-01-trial.diff` is the whole change.

1. **New `C/claude-sdk-values.ts`**: `asObject`, `asString`, `asNonEmptyRawString`, `asArray`, bodies unchanged.
2. **`A/claude-runtime-shared.ts`** keeps `logger` and `ClaudeSessionEvent` only. `toLowerTrimmed` is deleted.
3. **`C/claude-sdk-client.ts`**: reads from `./claude-sdk-values.js`; the package name is a local constant; `logger.warn` and `logger.info` become `console.warn` and `console.info`; `permissionMode` has the SDK's type `PermissionMode`.
4. **`C/claude-sdk-control-query.ts`, `claude-sdk-model-normalizer.ts`, `claude-sdk-streaming-session.ts`**: import line only. **`claude-sdk-executable-path.ts`**: its copy of `asString` goes.
5. **`A/session/claude-session-config.ts`**: `PermissionMode` from the SDK replaces `ClaudeSdkPermissionMode`.
6. **13 files of A** take the readers from C; `logger` and `ClaudeSessionEvent` still come from `claude-runtime-shared.ts`.
7. **New test** `tests/unit/runtime-management/claude/client/claude-sdk-values.test.ts`: the four readers directly (E8).

## Change Scope (Mandatory)

- In scope: UC-001 changed; UC-002 and UC-003 pass through. Files as above.
- Derived consumers: N/A, no stored or exchanged structure changes.
- Deliberately left alone: `claude-sdk-executable-path.ts`'s small `logger` (local, used once); the private readers of E6; the name `claude-runtime-shared.ts`, which now fits its content; `A/index.ts` (FU-001).
- `claude-session-tool-use-coordinator.ts` goes from 535 to 536 lines by one import line. It was over the size limit before; splitting it is no part of this pair.
- Follow-ups: FU-001.

## Terminology

No new terms.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | SDK client → Claude backend's shared file | SDK client → its own values file | DS-001 |
| UC-002 | Passing through | SDK message → streaming session → Claude session → readers → run events | Same | DS-002 |
| UC-003 | Passing through | Model catalog or sign-in check → SDK client → control query → normalizer | Same | DS-003 |

## Relevant Supplemental Task Artifacts

SD-01, SD-02, SD-03 (inventory in investigation-notes.md).

## Task Design Health Assessment (Mandatory)

- Change posture: Refactor. Design issue found: Yes.
- Trigger: dependency cycle between two folders. Response: move the misplaced piece to its owner (Principle 11).
- Root cause: File Placement Or Responsibility Drift.
- Refactor needed now: Yes, it is the Task.
- Deviations: None. Deferrals: None.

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

- One owner each: readers in C, events and logger in A, permission type in the SDK. The identical copy in C goes.

## Dependency Rules

- `runtime-management` imports nothing from `agent-execution`. The cycle check holds it: a return would be a new pair.

## Interface Boundary Mapping

- The four readers keep their names, parameters and results. `permissionMode` accepts what the SDK accepts.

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

- Removed: `toLowerTrimmed`, `ClaudeSdkPermissionMode`, the second `asString` in C, the export of the package name.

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

- `PermissionMode` also allows `dontAsk` and `auto`. Nothing in the product passes them; `resolveClaudePermissionMode` still always answers `"default"`, and tests hold that (fault F9).

## Risks

- A wrong SDK package name would show only in live suites or at a real start. AC-003's probe covers it; the value is moved by the diff, not typed again.

## Design Walk (Mandatory)

- A Claude run streams text: the converter reads the raw delta with `asNonEmptyRawString`, spaces kept (fault F4 caught).
- A run with no text in a field: `asString` answers null, as before (F3 caught).
- The operator disabled background tasks: the warning still reaches `console.warn` (F7 caught).
- Model list: the client loads the SDK by its name and reads the answer with `asObject` from C.
- Graph: the pair is gone at depths 1, 2 and 3, and no new one appears.

## Guidance For Implementation

- Apply `evidence/SD-01-trial.diff`, check it yourself, commit source and test.
- Proofs: AC-001 search; AC-002 comparison with SD-03; AC-003 group `claude-runtime` without live gates, and the probe of the real SDK; AC-004 gates on the commit.
- `pnpm` is not on `PATH` in this container: put a shim that runs `corepack pnpm "$@"` first on `PATH`.
- No live suite, no user node or real data, no release, version or tag.
