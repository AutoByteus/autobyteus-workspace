# Design Spec · Round 11 · NodeVisibility states the settings it uses

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–003, AC-001–004, DEC-001–005). Task autobyteus-106.
- Evidence: investigation-notes.md E1–E7 (E5 measured).
- Design: SR-002, 2026-12-14 UTC, Solution Designer.

## Current-State Read

`NodeVisibility` reads and writes two boolean settings through a `settings` dependency typed as `Pick<ServerSettingsService, "getBooleanSetting" | "setBooleanSetting">` (E1, E2). That type import is private-network's only services import; services imports the visibility keys from private-network (E3).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One source file: one import removed, one type narrowed. Plus direct tests.
- **architectural_risk: Low.** Type-only; graph effect measured (E5); no API, data, build or gate change.
- Route: Small/Low matches the direct rule; per DEC-004 the Architecture Reviewer comes first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1, E2 | node-visibility.ts:1, :22–30; settings service :505, :514 | Two methods used | Narrow type | — |
| E3 | server-settings-service.ts:1–30 | Services collects feature keys | Keep keys in private-network | — |
| E4 | composition :142; tests | Full service and plain objects both fit | Callers unchanged | — |
| E5 | evidence/SD-01 | D1–D3 gone, 0 new | Expected graph | None |
| E6 | node-info, local-network tests | Unpinned points listed | Direct tests | — |

## Intended Change

1. In `autobyteus-server-ts/src/private-network/node-visibility.ts`, delete line 1 (the type import).
2. Define, in that file, a type for the dependency, for example:
   ```ts
   /** The two settings NodeVisibility reads and writes (the server settings service provides them). */
   type VisibilitySettings = Readonly<{
     getBooleanSetting(key: string): boolean | null;
     setBooleanSetting(key: string, enabled: boolean): void;
   }>;
   ```
   and type `settings` with it. Exporting it is unnecessary (no caller names it). Nothing else in the file changes.
3. Add the direct tests of AC-003 to `tests/unit/private-network/node-info.test.ts` (DEC-003).

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `src/private-network/node-visibility.ts` | Import removed; `settings` type narrowed | REQ-001 |
| `tests/unit/private-network/node-info.test.ts` | Direct NodeVisibility tests | REQ-003 |

Not changed: the composition, the settings service, other private-network files, GraphQL, docs, package.json, rule files, other packages.

## Terminology

No new terms.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | node-visibility → settings service type | node-visibility → own settings type | DS-001 |
| UC-002 | Refactored | resolver → `state()` → settings | Same | DS-002 |
| UC-003 | Refactored | resolver → `set()` → allowed check → settings → `changed` | Same | DS-002 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Cause T (type import of a wider type than needed, against the established direction). Fix states the dependency at its true size.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable (stored keys and values unchanged).

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Structural | UC-001 | — | node-visibility | its settings type | NodeVisibility | Direction |
| DS-002 | Primary | UC-002, UC-003 | — | owner request | stored switches, announcement | NodeVisibility | Visibility |

## Primary Execution Spine(s)

DS-002 unchanged.

## Return Or Event Spine(s)

- `changed(state)` → local network announcer sync; unchanged.

## Bounded Local / Internal Spines

None.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-002 | The owner asks for or changes visibility; NodeVisibility checks the local network rule, stores the switches and tells its listener | resolver, NodeVisibility, settings | NodeVisibility | announcer |

## Spine Actors / Main-Line Nodes

Private-network GraphQL resolver, `NodeVisibility`, the server settings service.

## Ownership Map

- private-network owns the visibility switches and their keys; services owns storage.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| Boolean settings port | `getBooleanSetting` | server | Only the service class | Local structural type |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| Settings dependency | `VisibilitySettings` (suggested) | Yes | Single use | Low | none |

## Dependency Rules

- private-network/ imports nothing from services/ (REQ-001).

## Interface Boundary Mapping

- `new NodeVisibility({ settings, localNetworkAllowed, changed? })`: same shape; `settings` narrower and satisfied by every current caller.

## Interface Boundary Check

- Internal to the server.

## Subsystem / Capability-Area Allocation

autobyteus-server-ts private-network.

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None new beyond the local type.

## Shared Structure Tightness Check

- The type lists only the two methods called.

## Final File Responsibility Mapping

| File | Responsibility |
| --- | --- |
| `private-network/node-visibility.ts` | The two visibility switches, their keys and rules, over the two settings it needs |

## Applied Patterns

- Depend on the narrowest input used (as Round 9).

## Target Subsystem / Folder / File Mapping

No file moves.

## Folder Boundary Check

- services → feature keys stays; feature → services removed.

## Derived Layering

compositions, services → private-network; private-network → services removed.

## Legacy Removal Policy (Mandatory)

- No alias of the old type.

## Removal / Decommission Plan (Mandatory)

- The import line is removed.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Move the keys into services | Breaks the feature-owns-its-keys pattern (E3) |
| `Pick<ServerSettingsService, …>` | Keeps the import |

## Concrete Examples / Shape Guidance

See Intended Change, step 2.

## Change / Refactor Sequence

1. Narrow the type, remove the import. 2. Server typecheck. 3. Tests and base parity. 4. Cycle check and gates.

## DESIGN.md Rule 12 Obligations

- Not triggered: no script, tsconfig, gate or cross-package import change.

## Key Tradeoffs

- None material. If the service's method signatures change, the composition's type check fails and points here.

## Risks

- None material; AC-001's diff limit and the typecheck catch drift.

## Design Walk (Mandatory)

- Fresh node: both off (node-info :33; new (a)).
- Local on while not allowed: refused, nothing written, no `changed` (node-info :42; new (c)).
- Graph: private-network ↔ services gone at D1–D3 (E5).

## Guidance For Implementation

- Proofs: AC-001 (`git grep`, `git diff --stat` under src, server typecheck at baseline), AC-002 (`pnpm check:module-cycles --ticket`), AC-003 (`tests/unit/private-network`; new tests also against the base module, recorded), AC-004.
- Tests and scratch setups only. Nothing runs against the user's node (8000/8001) or real data; no release, publish, version or tag.
