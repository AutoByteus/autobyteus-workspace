# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/module-dependency-r11-node-visibility-settings/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/module-dependency-r11-node-visibility-settings/investigation-notes.md` (E1–E7)
- Upstream Solution Revision Record: `tickets/in-progress/module-dependency-r11-node-visibility-settings/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/module-dependency-r11-node-visibility-settings/design-spec.md` (SR-002, commit `1b822b57a8`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `evidence/SD-01-node-visibility-experiment-cycle-check.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/module-dependency-r11-node-visibility-settings/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-106 (Task 98 Round 11), Small/Low, reviewed under the standing user rule DEC-004.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `5b7bc71aea`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings`, HEAD `1b822b57a8` (ticket documents only);
  - S = `autobyteus-server-ts/src`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed:
  - one source file changes: one type import is removed and one input type is narrowed;
  - direct tests are added;
  - no behavior, data, API, build or gate change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by DEC-004. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: `private-network/` imports nothing from `services/`. NodeVisibility's `settings` input becomes a local two-method type, and the composition is unedited.
  - REQ-002: `private-network ↔ services` is removed at D1–D3, with 0 new pairs.
  - REQ-003: behavior is identical, with direct tests for the points not yet pinned.
- Relevant existing behavior confirmed at the cited lines:
  - `S/private-network/node-visibility.ts:1` is the only import from the top-level `services/` folder in `private-network/`. The other `services` paths there (`extensions/services`, `remote-access/services`) belong to other modules.
  - `:24` uses the import only as `Pick<ServerSettingsService, "getBooleanSetting" | "setBooleanSetting">`, and the class calls nothing else on `settings` (`:33–34`, `:43–44`).
  - The two signatures are `server-settings-service.ts:505` `getBooleanSetting(key: string): boolean | null` and `:514` `setBooleanSetting(key: string, enabled: boolean): void`. The local type lists exactly these.
  - `server-settings-service.ts:1–32` imports setting keys from credential-proxy, computers, private-network (`:12`), update-notifications, runtime-management and config. So services collecting feature keys is the established direction (E3).
  - NodeVisibility is constructed in four places (grep across `src` and `tests`):
    - the composition `private-network-composition.ts:142` passes `getServerSettingsService()`;
    - `node-info.test.ts:35`, `:44` and `local-network.test.ts:52`, `:170` pass plain two-method objects.
    - All of them fit the narrowed type structurally. No file derives a type from NodeVisibility's constructor parameters.
  - Behavior points (`:31–48`), each of which AC-003 pins:
    - `state()` maps anything other than `true` to off and freezes the result, which is (a);
    - `set()` writes only the switches given as booleans, and always calls `changed` after the writes, which is (b);
    - the refusal throws before any write and before `changed`, which is (c);
    - `localNetworkAllowed` is consulted only when `localNetwork === true`, which is (d).
- Scope guardrail confirmed:
  - in scope: the input type and the direct tests;
  - out of scope: the composition, the settings service, the keys, GraphQL, docs, rule files and publishing; nothing runs against the user's node or real data.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass (E1, E3, E5) | Pass | Confirmed | None |
| UC-002 (read visibility) | Refactored | Pass | Pass (node-info `:33`; new (a)) | Pass | Confirmed | None |
| UC-003 (change visibility) | Refactored | Pass | Pass (node-info `:42`, local-network `:168`; new (b)–(d)) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-node-visibility-experiment-cycle-check.log` | Pass | Pass (E5) | Pass. It includes the experiment diff, which is exactly the designed change. | Pass. My `--ticket` run at `1b822b57a8` reproduces its base side: S 83/673/77, 306/1944/114, 397/2485/134; totals 91/226/260. | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | A feature named the whole settings service type to describe the two methods it calls. That is a back edge against the established direction, services → feature keys. | None |
| Decision explicit | Pass | DEC-002 | None |
| Decision supported | Pass | E1–E5 | None |

## Data Contract Verdict

`N/A`. The stored keys and values are unchanged.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 (structural direction) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 (resolver → NodeVisibility → allowed check → settings → `changed`) | Pass | Pass | N/A | Pass | Pass. NodeVisibility owns the switches, their keys and the local-network rule; services owns storage. | Pass | Pass (`changed` → announcer) | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `NodeVisibility` (private-network) | Pass | Pass | Pass | Pass | It now states the dependency it needs, and nothing more. |
| `ServerSettingsService` (services) | Pass | Pass | Pass | Pass | Unchanged. It still provides the two methods through the composition. |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A boolean-settings input | Pass (only the service class provides it) | Pass | Pass. A local unexported structural type has one user and no shared owner to reuse. | Pass | The same technique as Round 9. |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The visibility setting keys | `node-visibility.ts:4`, `:6` (read by services `:12`) | Stay in private-network | Pass. Each feature owns its keys, and services collects them (E3). | None |
| The signature of the two settings methods | services `:505`, `:514`, and now restated in NodeVisibility's local type | Accepted | Pass. The local type states what NodeVisibility *needs*, not a second definition of the service. A signature drift would fail the type check at the composition `:142`. | None |

**DEC-002 holds.** The cause of the pair is the feature → services type edge, so removing that edge is the correct cut. Moving the keys into services would leave this edge and break the pattern by which features own their keys. Moving the keys to another private-network file would not remove the type edge either.

## Dependency Graph Verdict

Module graph of the current code: I ran `node scripts/module-cycles/check.mjs --ticket` at `1b822b57a8` after `corepack pnpm install --frozen-lockfile --ignore-scripts`. S was 83/673/77, 306/1944/114 and 397/2485/134; totals 91/226/260; 0 new; exit 0. This equals SD-01's base.

SD-01 measured the designed change:
- S drops by one pair at each depth;
- `private-network ↔ services` is gone at D1, D2 and D3;
- 0 new pairs.

This also follows from the structure. `:1` is private-network's only top-level `services/` import, and the change adds no import.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Adds/Extends | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No (removes one at D1–D3) | SD-01; my baseline run | The cause: a feature typed its input by the whole service. The move: type the input by what it calls. | Pass |
| Back-edge against a spine | No (removes private-network → services) | E1, E3 | Same | Pass |
| Shared/lower depending on higher | No | — | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | — | — | Pass |
| Unused or missing edge | No | — | — | Pass |

The import claim "the only private-network → services import" was checked by grep: `Pass`. AC-001's grep pattern `(\.\./)+services/` does not match `../extensions/services/` or `../remote-access/services/`, so it checks exactly the pair.

Rule 12 is not triggered, because no script, tsconfig, gate or cross-package import changes: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Shape | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `new NodeVisibility({ settings, localNetworkAllowed, changed? })` | Pass | Pass | Pass. `settings` has exactly the two methods called. | Low | Pass |

The type is local and unexported, which is right: no caller names it.

Empty indirection check: `N/A`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/private-network` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Local `VisibilitySettings` | Pass | Pass | Pass (see the Ownership Overlap Verdict) | N/A | Pass | |

Principle 9: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `private-network/node-visibility.ts` | Pass | Pass | Pass | Pass | |
| `tests/unit/private-network/node-info.test.ts` (DEC-003) | Pass | Pass | N/A | Pass | It already holds the NodeVisibility describe block, at `:32–48`. Its `settingsStore` keeps `Map<string, boolean>`, so case (a) needs a store that can hold `null`; that is a local test detail. |

## Subsystem / Folder / File Placement Verdict

`N/A`. No files move.

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The `ServerSettingsService` type import | Pass | Pass (a local type) | Pass | Pass | No alias. |

## Legacy / Backward-Compatibility Verdict

| Area | Compat Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| The `settings` input type | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Type → typecheck → tests, with the new cases also run against the base module → gates | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The local type | Yes | Pass (design-spec step 2) | Pass (`Pick<ServerSettingsService, …>`) | Pass | |

## Design Walk Verdict

`Pass`. My walk:
- **Fresh node:** both settings are `null`, so both switches are off and the state is frozen.
- **Private on:** `localNetworkAllowed` is not consulted, the private switch is written, and `changed` is called.
- **Local on while not allowed:** `LOCAL_NETWORK_NOT_ALLOWED` is thrown with nothing written and no `changed` call, even when a private switch is given in the same call.
- **`null` or omitted switches:** nothing is written, and `changed` is called with the unchanged state.
- **Composition:** `getServerSettingsService()` fits the local type.
- **Graph:** the pair is gone at D1–D3.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A (no data) | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (10 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge (DEC-004). An informational note goes to `/solution_designer`.

## Residual Risks

- None material. A drift in the service's method signatures would fail the type check at the composition.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10
- Notes:
  - DEC-002 (narrow the input and keep the keys with the feature) and DEC-003 are sound.
  - The server's `private-network ↔ services` pair goes away.
