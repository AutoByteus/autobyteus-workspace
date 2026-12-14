# Design Spec · Round 8 · Close-within-timeout primitive moves to the devkit engine

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–003, AC-001–004, DEC-001–005). Task autobyteus-101.
- Evidence: investigation-notes.md E1–E8 (E5 measured).
- Design: SR-002, 2026-12-14 UTC, Solution Designer.

## Current-State Read

`development/development-process-lifetime.ts` holds two things: a generic primitive (close within a budget, else `ProcessShutdownTimeoutError`) and the development shutdown built on it. The engine controller needs only the primitive, and importing it from development is the devkit's only engine → development edge (E1–E3).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One new 27-line module (moved verbatim), one file loses those lines and gains an import, one import edit, plus direct tests.
- **architectural_risk: Low.** Behavior is unchanged by construction. The graph effect is measured: −1 pair at each depth, 0 new (E5). No public API, build, gate or data change.
- Route: Small/Low matches the direct rule; per DEC-004 the Architecture Reviewer comes first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1 | engine/autobyteus-engine-controller.ts:4–7, :257–268 | Only engine → development edge; uses the two names | Move only these | — |
| E2 | development/development-process-lifetime.ts:1–27 / 28–66 | Generic primitive vs development shutdown | Split at line 27 | — |
| E4 | development, commands → engine | engine is lower | Home under engine/ | — |
| E5 | evidence/SD-01 | D1–D3 development ↔ engine gone, 0 new | Expected graph | None |
| E6 | package.json exports, src/index.ts | No public exposure | No API change | — |
| E7 | engine tests :239, CLI test :306 | Timeout path covered; pass-through, timer and default not directly | Add direct tests | — |

## Intended Change

1. Create `autobyteus-application-devkit/src/engine/close-within-timeout.ts` containing lines 1–27 of `development-process-lifetime.ts` verbatim (the class and the function). Optionally add a one-line doc comment saying it is the engine's and development's shared close budget.
2. In `development-process-lifetime.ts`, delete those lines and add `import { closeWithinTimeout, ProcessShutdownTimeoutError } from '../engine/close-within-timeout.js';`.
3. In `engine/autobyteus-engine-controller.ts`, import the two names from `./close-within-timeout.js`.
4. Add direct tests per AC-003 (DEC-003), importing `../dist/engine/close-within-timeout.js`.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `src/engine/close-within-timeout.ts` (new) | The primitive, verbatim | REQ-001 |
| `src/development/development-process-lifetime.ts` | Lines 1–27 removed; import added | REQ-001 |
| `src/engine/autobyteus-engine-controller.ts` | Import path | REQ-001 |
| one devkit test file (existing, script-listed) | Direct primitive tests | REQ-003 |

Not changed: `waitForDevelopmentShutdown`, the CLI, test helpers, package.json (version, scripts unless a new test file needs its entry), exports, DESIGN.md (line 504 stays true), other packages.

## Terminology

No new terms.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | engine controller → development/development-process-lifetime | engine controller → engine/close-within-timeout; development-process-lifetime → engine/close-within-timeout | DS-001 |
| UC-002 | Refactored | `stopNow` → `closeWithinTimeout` → timeout → log + SIGKILL | Same | DS-002 |
| UC-003 | Refactored | signal → `waitForDevelopmentShutdown` → `closeWithinTimeout` | Same | DS-003 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Cause L (a shared primitive on the wrong side). The fix splits the generic piece from the development policy and places it on the lower side. No new abstraction.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Structural | UC-001 | — | importer | primitive | engine/close-within-timeout | Direction |
| DS-002 | Primary | UC-002 | — | engine stop | ended or force-killed | `AutoByteusEngineController.stopNow` | Engine shutdown |
| DS-003 | Primary | UC-003 | — | user signal | process closed | `waitForDevelopmentShutdown` | Dev shutdown |

## Primary Execution Spine(s)

DS-002, DS-003: unchanged; only the primitive's module differs.

## Return Or Event Spine(s)

None.

## Bounded Local / Internal Spines

None.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-002 | Stopping the engine asks the child to stop and waits within its budget; on timeout it reports and force-kills | controller, primitive | controller | — |
| DS-003 | Ctrl-C, SIGTERM or terminal close starts the development shutdown, which closes within its budget | development shutdown, primitive | development-process-lifetime | — |

## Spine Actors / Main-Line Nodes

`AutoByteusEngineController`, `waitForDevelopmentShutdown`, `closeWithinTimeout`.

## Ownership Map

- engine owns the close-budget primitive (it is the lower layer and the first user). development owns the development shutdown policy.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| Close within a budget | `closeWithinTimeout`, `setTimeout` race | K/src | development-process-lifetime.ts:1–27 | Move, not copy |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| Close-budget primitive | `close-within-timeout.ts` | Yes (named after the function) | Yes | Low | none |

## Dependency Rules

- engine/ imports nothing from development/ (REQ-001). The new module imports nothing.

## Interface Boundary Mapping

- Same two exports, same signatures; internal to K (not in exports).

## Interface Boundary Check

- No public change (E6).

## Subsystem / Capability-Area Allocation

autobyteus-application-devkit engine.

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None new.

## Shared Structure Tightness Check

Not applicable.

## Final File Responsibility Mapping

| File | Responsibility |
| --- | --- |
| `engine/close-within-timeout.ts` | Close within a time budget, or reject with `ProcessShutdownTimeoutError` |
| `development/development-process-lifetime.ts` | The development process's shutdown on signals and terminal close |

## Applied Patterns

- Split a generic primitive from its policy user; place it on the lower side.

## Target Subsystem / Folder / File Mapping

development-process-lifetime.ts:1–27 → engine/close-within-timeout.ts.

## Folder Boundary Check

- engine stays below development.

## Derived Layering

commands, development → engine (unchanged), and engine → development removed.

## Legacy Removal Policy (Mandatory)

- No re-export from development-process-lifetime.ts; the lines are removed there.

## Removal / Decommission Plan (Mandatory)

- Lines 1–27 removed from development-process-lifetime.ts.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Re-export the primitive from development | Keeps two homes; nothing external needs it (E6) |
| Move the whole file to engine | The development shutdown is development policy; DESIGN.md:504 cites it as such |
| A new shared `process/` folder | Analysis: no generic common folder; engine is already the lower side |

## Concrete Examples / Shape Guidance

```ts
// development/development-process-lifetime.ts (top)
import { closeWithinTimeout, ProcessShutdownTimeoutError } from '../engine/close-within-timeout.js';
```

## Change / Refactor Sequence

1. New module (verbatim). 2. Trim and import in development. 3. Engine import. 4. Tests. 5. Gates.

## DESIGN.md Rule 12 Obligations

- Not triggered: no script, tsconfig or cross-package import change. The devkit tests already build `dist` in their own `test` script.

## Key Tradeoffs

- None material.

## Risks

- Moving more or fewer lines than 1–27. AC-001's verbatim check and the tests catch it.

## Design Walk (Mandatory)

- Engine stop times out: same primitive, same message, SIGKILL (engine test :239).
- Ctrl-C in `dev`: same shutdown, same primitive (helpers and pty tests).
- Graph: development ↔ engine gone at D1–D3 (E5).

## Guidance For Implementation

- Proofs: AC-001 (`git grep`, verbatim compare of the moved lines), AC-002 (`pnpm check:module-cycles --ticket`), AC-003 (devkit `test` script; the new primitive tests also run against the base's module, recorded), AC-004 (devkit build, server and web typechecks; `git diff` shows no package.json version change).
- No user nodes, no real data, no release, no devkit publish, version or tag.
