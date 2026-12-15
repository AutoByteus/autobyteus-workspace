# Design Spec · Round 14 · Stand-ins for "unreadable" and macOS's /System, only where the machine lacks them

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–003, AC-001–004, DEC-001–005). Task autobyteus-109.
- Evidence: investigation-notes.md E1–E5.
- Design: SR-002, 2026-12-15 UTC, Solution Designer. **Revised by SR-003** (below).

## SR-003 Revision (2026-12-15, base moved) — supersedes Intended Change 2

- The base (`21ca4244b7`, autobyteus-27 commit `71f7cdc9c0`) already makes `computer-folder-refusals.test.ts` machine-independent: real `/System` only on macOS, the platform policy on simulated folders via its own module mock. **Intended Change 2 is withdrawn**; the ticket takes the base's version of that file unchanged. Keeping the designed stand-in on top would be dead code.
- **Change Scope** is now one file: `tests/unit/agent-package-definitions/unreadable-package-root.test.ts` (Intended Change 1, unchanged). No helper, no src.
- Task size and risk unchanged (Small / Low). Proofs: AC-001, AC-002 and the revised AC-004 (requirements-doc SR-003).

## Current-State Read

`unreadable-package-root.test.ts` relies on `chmod 0o000` refusing reads, which root ignores (E1). `computer-folder-refusals.test.ts` relies on `/System` existing, which only macOS has (E3).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** Two test files (tens of lines), optional helper.
- **architectural_risk: Low.** Test-only; no src, build, gate or data change.
- Route: Small/Low matches the direct rule; per DEC-004 the Architecture Reviewer comes first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1, E2 | unreadable test; src readers via `fs.promises` | Spy-able shared object | Probe-gated EACCES spies | — |
| E3 | computer-folder-refusals.ts:1, :100–145 | Named imports; realpath/stat first | Module mock for `/System` | — |
| E4 | `/dev` case; non-root runs | Real cases remain | Gate stand-ins on the machine | — |
| E5 | evidence/SD-01 | 2/2 and 7/7 | Feasible | — |

## Intended Change

### 1. `tests/unit/agent-package-definitions/unreadable-package-root.test.ts`

- A module-level probe: create a temporary folder, `chmod 0o000`, try `readdirSync`; `ignoresPermissions = true` if it succeeds; restore and remove it.
- `denyReads(folder)`: `vi.spyOn` on the `node:fs/promises` default object (the same object as `require("node:fs").promises`):
  - `readdir`, `opendir`, `readFile`, `open`: throw an `EACCES` error (`code: "EACCES"`, `errno: -13`, `path`) for the folder itself or anything below;
  - `stat`, `lstat`, `access`, `realpath`: throw `EACCES` for anything **below** the folder (the folder itself remains stat-able, as with 0o000).
- The existing `chmod(mode)` helper keeps calling the real `fs.chmod`, and additionally, only when `ignoresPermissions`, calls `denyReads(...)` for `0o000` and restores the spies (`vi.restoreAllMocks()`) for any other mode. `afterEach` already restores 0o755; add `vi.restoreAllMocks()` there too.
- A comment: "Root reads a folder with no permissions; where this process does, the test stands in the refusal an ordinary user gets (EACCES). Elsewhere the real chmod decides."

### 2. `tests/unit/computers/computer-folder-refusals.test.ts`

- `vi.hoisted` holder for a stand-in folder path; `vi.mock("node:fs/promises", …)` returning the real module with `realpath` and `stat` (also on `default`) wrapped: when the machine has no `/System` (`existsSync("/System")` false) and the path is `/System` or below, `stat` reads the mapped test-owned folder and `realpath` checks the mapped folder exists and answers the given `/System…` path; otherwise the real functions.
- `beforeEach` creates the stand-in folder under the test's temporary root (removed with it).
- A comment: "macOS's /System, where the machine has none (Linux): a test-owned folder answers for it; on macOS the real one decides."

The implementer may move either stand-in into a small helper under `tests/helpers/` if that reads better; behavior as above.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `tests/unit/agent-package-definitions/unreadable-package-root.test.ts` | Probe-gated EACCES stand-in | REQ-001 |
| `tests/unit/computers/computer-folder-refusals.test.ts` | `/System` stand-in where absent | REQ-002 |
| (optional) `tests/helpers/…` | Helper for either stand-in | REQ-001/002 |

Not changed: src, every existing assertion, other tests, package.json, docs, rule files.

## Terminology

No new terms.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed (test) | chmod → (root reads anyway) | chmod + EACCES stand-in → store marks unavailable | DS-001 |
| UC-002 | Changed (test) | `/System` → ENOENT → notAFolder | `/System` → stand-in folder → never-list → system | DS-002 |
| UC-003 | Preserved | Real chmod / real `/System` | Same (stand-ins inactive) | — |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Tests read machine facts (privilege, OS folders). Fix: stand them in at the test boundary, only where the machine lacks them.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Test | UC-001 | — | test makes folder unreadable | load issue | test file | Determinism |
| DS-002 | Test | UC-002 | — | test asks about `/System` | `system` refusal | test file | Determinism |

## Primary Execution Spine(s)

Production paths unchanged.

## Return Or Event Spine(s)

None.

## Bounded Local / Internal Spines

None.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The test makes the folder unreadable; where the process ignores permissions, the stand-in refuses reads as the OS would | test, store | test | — |
| DS-002 | The test asks about `/System`; where it is missing, a test-owned folder answers for it | test, checkShareable | test | — |

## Spine Actors / Main-Line Nodes

Definition store, `checkShareable`.

## Ownership Map

- Test files own their stand-ins; src owns the decisions.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| Permission stand-in | `EACCES`, `ignoresPermissions` | tests | None reusable | New, local |

## Main Domain Subject Naming Check

Not applicable.

## Dependency Rules

- None changed.

## Interface Boundary Mapping

None.

## Interface Boundary Check

None.

## Subsystem / Capability-Area Allocation

Server unit tests.

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None.

## Shared Structure Tightness Check

Not applicable.

## Final File Responsibility Mapping

Unchanged.

## Applied Patterns

- Stand in a machine fact at the test boundary, gated on the machine lacking it.

## Target Subsystem / Folder / File Mapping

No moves.

## Folder Boundary Check

Unchanged.

## Derived Layering

Unchanged.

## Legacy Removal Policy (Mandatory)

Not applicable.

## Removal / Decommission Plan (Mandatory)

None.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Skip as root / on Linux | Done-when asks to pass with a stand-in |
| Always stand in | Would stop the real cases where the machine has them |
| Replace `/System` with `/dev` | Changes what the case asserts (macOS never-list entry) |
| Run the suite as non-root | Rule-file/environment change, outside this Task |

## Concrete Examples / Shape Guidance

See Intended Change; trial code in evidence/SD-01's description.

## Change / Refactor Sequence

1. Unreadable stand-in. 2. `/System` stand-in. 3. Runs as root and as non-root; base; mutations; probes. 4. Folder suites, unit suite comparison, cycle check.

## DESIGN.md Rule 12 Obligations

- Not triggered.

## Key Tradeoffs

- The EACCES stand-in names the `fs.promises` functions the store uses today; the probe keeps the real path live on ordinary machines, so a future reader through another function would show up there.

## Risks

- None material.

## Design Walk (Mandatory)

- Root in a container: probe true → stand-in → `DEFINITION_SOURCE_UNAVAILABLE` → pass.
- Non-root laptop: probe false → real chmod → pass.
- Linux: `/System` → stand-in → `system`; macOS: real `/System` → `system`.

## Guidance For Implementation

- Proofs per AC-001–004. The unreadable file needs `pnpm prepare:shared` first. Run the cycle check before the unit suite or with scratch folders removed.
- Tests and scratch setups only; no user nodes, real data, release, publish, version or tag.
