# Design Spec · Round 9 · The standalone target resolver states its own input

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–003, AC-001–004, DEC-001–005). Task autobyteus-103.
- Evidence: investigation-notes.md E1–E8 (E5 measured).
- Design: SR-002, 2026-12-14 UTC, Solution Designer.

## Current-State Read

`resolveStandaloneApplicationTarget` turns a project root, the project state and a mode into the package and data dir a standalone command works on. It names development's full `ApplicationDevelopmentProjectState` as its input type but reads only `manifest.id` and `outputPackageRoot` (E1, E2). That type import is the devkit's only standalone → development edge, and development calls the resolver for `dev` (E3).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One source file: one import removed, one input type narrowed. Plus direct tests.
- **architectural_risk: Low.** Type-only; the emitted JavaScript is unchanged (type imports and types are erased). Graph effect measured: −1 pair at each depth, 0 new (E5). No public API, build, gate or data change.
- Route: Small/Low matches the direct rule; per DEC-004 the Architecture Reviewer comes first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1 | standalone-application-target.ts:2 | Only standalone → development edge, type-only | Remove it | — |
| E2 | same file, :18–41 | Reads `manifest.id`, `outputPackageRoot` only | Narrow input | — |
| E3 | start.ts:34, config.ts:100, standalone-development-session.ts:61 | Pass the full state | Structural assignability; callers unchanged | — |
| E4 | application-development-project-state.ts | Moving it costs more for the same pair | Reject the move | — |
| E5 | evidence/SD-01 | D1–D3 gone, 0 new; devkit 12/27/0 | Expected graph | None |
| E6 | application-config-command.test.mjs (test:engine-config) | Partial CLI coverage; nothing in `test` | Direct tests | — |

## Intended Change

1. In `autobyteus-application-devkit/src/standalone/standalone-application-target.ts`, delete the import of `ApplicationDevelopmentProjectState`.
2. Add, in the same file, a named input type owned by standalone, for example:
   ```ts
   /** What the target needs from the project state the caller resolved: the manifest's id and the built package's root. */
   export type StandaloneTargetProjectState = Readonly<{
     manifest: Readonly<{ id: string }>;
     outputPackageRoot: string;
   }>;
   ```
   and type `input.state` with it. Nothing else in the file changes (paths, mode check, message, `Object.freeze`).
3. Add direct tests per AC-003 to `tests/application-devkit.test.mjs` (DEC-003), importing `../dist/standalone/standalone-application-target.js`.

The name is a suggestion; the implementer may inline the shape instead, as long as it is defined in the standalone module and lists only these two facts.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `src/standalone/standalone-application-target.ts` | Import removed; input type narrowed and owned here | REQ-001 |
| `tests/application-devkit.test.mjs` | Direct resolver tests | REQ-003 |

Not changed: the three callers, `application-development-project-state.ts`, other src, package.json, exports, docs, rule files, other packages.

## Terminology

No new product terms. `StandaloneTargetProjectState` (if named) is internal.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | standalone target → development project-state type | standalone target → own input type | DS-001 |
| UC-002 | Refactored | start/config → resolve state → resolver (start) | Same | DS-002 |
| UC-003 | Refactored | dev session or config --dev → resolver (dev) | Same | DS-002 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Cause T (a type import for a wider type than needed). The fix states the dependency at its true size. No new abstraction beyond the input type.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Structural | UC-001 | — | standalone module | its input type | standalone-application-target | Direction |
| DS-002 | Primary | UC-002, UC-003 | — | command or dev rebuild | target paths | `resolveStandaloneApplicationTarget` | Which package and data dir are used |

## Primary Execution Spine(s)

DS-002 unchanged.

## Return Or Event Spine(s)

None.

## Bounded Local / Internal Spines

None.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-002 | A command resolves the project state once and asks the resolver for the package and data dir for its mode; the resolver applies overrides or defaults | callers, resolver | resolver | — |

## Spine Actors / Main-Line Nodes

`runStartCommand`, `runConfigCommand`, standalone development session, `resolveStandaloneApplicationTarget`.

## Ownership Map

- standalone owns the target paths and what it needs to compute them. development owns project-state resolution.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| Manifest id + output root type | `ApplicationDevelopmentProjectState`, `outputPackageRoot` | K/src | Only the wide development type | Own a narrow type in standalone |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| Resolver input | `StandaloneTargetProjectState` (suggested) | Yes | Single use | Low | none |

## Dependency Rules

- standalone/ imports nothing from development/ (REQ-001).

## Interface Boundary Mapping

- `resolveStandaloneApplicationTarget(input)`: same function, same output; `input.state` narrower, which every current caller satisfies.

## Interface Boundary Check

- Internal; no public change (E7).

## Subsystem / Capability-Area Allocation

autobyteus-application-devkit standalone.

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None new beyond the input type.

## Shared Structure Tightness Check

- The input type lists only fields the resolver reads.

## Final File Responsibility Mapping

| File | Responsibility |
| --- | --- |
| `standalone/standalone-application-target.ts` | The standalone target's package, data dir and local id for `start` and `dev`, from the facts it needs |

## Applied Patterns

- Depend on the narrowest input the function reads (interface at its true size).

## Target Subsystem / Folder / File Mapping

No file moves.

## Folder Boundary Check

- standalone stays below development and commands.

## Derived Layering

commands, development → standalone; standalone → development removed. The devkit's folder graph has no reciprocal pair (E5).

## Legacy Removal Policy (Mandatory)

- No alias of the old type in standalone.

## Removal / Decommission Plan (Mandatory)

- The import line is removed.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Move `ApplicationDevelopmentProjectState` to a lower folder | More files, same pair (E4); the resolver would still depend on more than it reads |
| `Pick<ApplicationDevelopmentProjectState, …>` | Keeps the import |
| Move the resolver into development | `start` and `config` are not development; it would add commands → development weight for a standalone concern |

## Concrete Examples / Shape Guidance

See Intended Change, step 2.

## Change / Refactor Sequence

1. Narrow the type, remove the import. 2. Build (callers type-check). 3. Tests. 4. Cycle check (before the devkit tests, or with `.tmp-tests/` removed). 5. Gates.

## DESIGN.md Rule 12 Obligations

- Not triggered: no script, tsconfig or cross-package import change.

## Key Tradeoffs

- A small structural type in standalone instead of the shared named type. If the project state's field names change, the callers' type check fails and points here, which is the intended coupling.

## Risks

- None material; AC-001's diff limit and the build catch drift.

## Design Walk (Mandatory)

- `start` without overrides: packageRoot from `outputPackageRoot`, data `.autobyteus/standalone-data` (test a).
- `dev`: `.autobyteus/dev/package|data` (test c); with an override → refusal (test d; existing CLI :188).
- Graph: development ↔ standalone gone at D1–D3 (E5).

## Guidance For Implementation

- Proofs: AC-001 (`git grep`, `git diff --stat` under src, build), AC-002 (`pnpm check:module-cycles --ticket` before the devkit tests or after removing `.tmp-tests/`), AC-003 (`test` script; the new resolver tests also against the base's module, recorded; `test:engine-config` or its recorded reason), AC-004 (no package.json version change).
- No user nodes, no real data, no release, no devkit publish, version or tag.
