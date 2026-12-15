# Design Spec · Round 16 · Route ETag cases past the timestamp tick; each version part pinned with test-set times

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–004, REQ-001–003, AC-001–004, DEC-001–005). Task autobyteus-111.
- Evidence: investigation-notes.md E1–E6.
- Design: SR-002, 2026-12-15 UTC, Solution Designer.
- The product defect the investigation found is **autobyteus-113** (not in this ticket).

## Current-State Read

- The route cases in `user-file-routes.test.ts:124–155` set mtime with `utimes` and rely on the kernel's change time to tell the in-place rewrite apart. Within one tick it cannot (E2), so the cases are flaky (E1).
- The same fact makes production versions repeat (E3, autobyteus-113).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One test file, about 35 lines.
- **architectural_risk: Low.** Test-only; no src, build, gate or data change.
- **Route:** Small/Low matches the direct rule. Per DEC-004 the Architecture Reviewer comes first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1, E2 | user-file-routes.test.ts:124–155; user-file-reply.ts:33–40 | The in-place step is told apart only by ctime, which ticks | Wait for the tick (DEC-002) | — |
| E3, E4 | evidence/SD-01 | Real same-tick rewrites repeat the version; stale 304 | autobyteus-113, named, not hidden | — |
| E5 | mutation, no inode | Route cases catch it in 3 of 5 runs | Test-built stat case (DEC-003) | — |
| E6 | evidence/SD-02 | 30/30; all three mutations caught every run; typecheck at baseline | Feasible | Second-granularity filesystems: bounded wait |

## Intended Change

All changes are in `autobyteus-server-ts/tests/unit/api/rest/user-files/user-file-routes.test.ts`.

### 1. The route cases' in-place step (REQ-001)

- `rewrite(write, untilChangeTimeMoves = false)` reads `before = statSync(filePath).ctimeMs` before writing. After writing, it calls `utimesSync(filePath, second, second)` once. When `untilChangeTimeMoves` is set, it repeats that call while `ctimeMs === before`, until a 3 s deadline. It then asserts `ctimeMs` is not `before`, and asserts as today that `mtimeMs === second`.
- The in-place call passes `true`. The replaced call stays as it is: a new inode tells it apart, and its own ctime is not forced.
- A comment says this. The change time comes from the kernel's clock, which steps in ticks (1 ms here, up to seconds elsewhere). An in-place rewrite is told apart only by that time, so the test sets the times back until the change time has left the tick of the version before. Two in-place rewrites within one tick keep the version: autobyteus-113.

### 2. Added case: each part of the version (REQ-002)

- Add `import type { UserFileStat }` and `const { sendUserFile } = await import(".../user-file-reply.js")`, matching the file's dynamic imports.
- The case `the version tells apart a change of modification time, change time or inode alone`:
  - It builds its own fastify instance with one route that calls `sendUserFile(reply, { mimeType, path: <the xml file>, stat }, request)`, where `stat` is a variable the test sets.
  - The base stat has the file's real `size` and `ino`, and `mtimeMs = ctimeMs = 1_700_000_000_000`.
  - Assertions:
    - the same stat (a copy) gives the same ETag;
    - `mtimeMs + 1`, `ctimeMs + 1` and `ino + 1`, each alone, give an ETag different from the original.
  - The instance is closed in `finally`.
- A comment says: "654-J1 with the times set by the test: the version tells apart a rewrite by its modification time, its change time (in place) or its inode (replaced), each alone; the same stat keeps it."

The trial code is in evidence/SD-02 ("Trial diff"). The implementer may refine names; the behaviour must stay as above.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `autobyteus-server-ts/tests/unit/api/rest/user-files/user-file-routes.test.ts` | In-place step waits past the tick; added stat case | REQ-001, REQ-002 |

## Terminology

- **Tick:** the step in which the kernel's file timestamps advance (1 ms here).
- **Version:** the ETag `size-mtimeMs-ctimeMs-ino`.

## Use Cases And Production Paths (Mandatory)

- No production path changes. The routes and `sendUserFile` are exercised as today.

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- The fix sits where the time fact enters the test. A stand-in for `stat` across the routes was rejected (Rejection Log). The product defect goes to its own Task, as the direction requires.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

Not applicable (test-only).

## Primary Execution Spine(s)

Unchanged.

## Return Or Event Spine(s)

Unchanged.

## Bounded Local / Internal Spines

Unchanged.

## Spine Narratives (Mandatory)

- **Route case:**
  1. `utimes(second)` → original ETag.
  2. In-place write, then `utimes(second)` until ctime leaves the tick → a new ETag.
  3. A stale If-None-Match gets 200 and the new bytes.
  4. Replaced write → a new inode → a new ETag.
- **Stat case:** test-built stat → `sendUserFile` → ETag per part.

## Spine Actors / Main-Line Nodes

Unchanged.

## Ownership Map

- The test file owns both changes.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

- `sendUserFile` takes the stat as input (`UserFileContent.stat`), so the added case needs no stand-in: it calls the real function with test data.

## Main Domain Subject Naming Check

- `untilChangeTimeMoves` says what the step waits for.

## Dependency Rules

- The test imports src modules only, as today.

## Interface Boundary Mapping

None.

## Interface Boundary Check

None.

## Subsystem / Capability-Area Allocation

- Server unit tests, `tests/unit/api/rest/user-files`.

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None.

## Shared Structure Tightness Check

None.

## Final File Responsibility Mapping

See Change Scope.

## Applied Patterns

- Wait for an observed condition, bounded, then assert it.
- Real function with test-built input.

## Target Subsystem / Folder / File Mapping

See Change Scope.

## Folder Boundary Check

- Test-only; no folder pair changes.

## Derived Layering

Unchanged.

## Legacy Removal Policy (Mandatory)

Nothing to remove.

## Removal / Decommission Plan (Mandatory)

None.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Fix the version in src | Forbidden in this Task; it is autobyteus-113 |
| Stand in `fs.stat` across the routes with distinct ctimes | Spreads over several src stat sites, and makes same-tick rewrites look distinct, which hides 113 |
| A fixed `sleep` before the rewrite | Guesses the tick; slow everywhere, and still wrong on coarser filesystems |
| Retries or `it.skip` | Not deterministic; done-when (1) |
| Control mtime only (the direction's wording) | mtime is already controlled; ctime cannot be set from user space (E2) |
| Force the replaced step past the tick too | It would stop the replaced step from testing the inode (the added case pins it anyway) |

## Concrete Examples / Shape Guidance

- See Intended Change and the trial diff in evidence/SD-02.

## Change / Refactor Sequence

1. In-place wait.
2. Added stat case.
3. Repeated runs (file alone ≥ 30; whole suite ≥ 3); a fine-grained `TMPDIR`; a non-root run; mutations; a run with the wait removed.
4. Typecheck, folder suite, unit suite comparison, cycle check.

## DESIGN.md Rule 12 Obligations

- Not triggered.

## Key Tradeoffs

- On a second-granularity filesystem the in-place step can wait up to one tick (1–2 s), under the 3 s deadline and vitest's 5 s timeout. Here it waits about 1 ms; on fine-grained filesystems it does not wait.

## Risks

- None material.

## Design Walk (Mandatory)

- **Here (1 ms ticks):** the in-place step waits less than 1 ms → a new ETag → pass. Replaced → a new inode → pass. The stat case is deterministic.
- **Fine-grained filesystem:** no wait → pass.
- **A version without ctime, inode or mtime** (a src regression): caught every run (E6).

## Guidance For Implementation

- Proofs per AC-001–004. Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared`. Never commit the `dist/` folders that the second command builds.
- **Fine-grained run (AC-002):** `TMPDIR=<a folder on the workspace mount> npx vitest run <file>`; remove the folder afterwards. At the base this passes 5/5 (SD-02).
- **Non-root run:** `setpriv --reuid=65534 --regid=65534 --clear-groups --inh-caps=-all --bounding-set=-all env HOME=/tmp/nobodyhome PATH=$PATH npx vitest run <file> --cache=false`.
- Tests and scratch setups only; no user nodes, real data, release, publish, version or tag. Do not start or change autobyteus-113.
