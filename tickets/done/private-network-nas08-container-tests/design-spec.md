# Design Spec · Round 12 · A stand-in for container detection in the private-network resolver tests

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–002, AC-001–004, DEC-001–005). Task autobyteus-107.
- Evidence: investigation-notes.md E1–E6.
- Design: SR-002, 2026-12-14 UTC, Solution Designer.

## Current-State Read

The resolver tests compose the real private network. Its role asks `runsInContainer()` (the `/.dockerenv` check) before anything else in `vpnOverview()`. Two tests assert `notRouted`, so they depend on the machine (E1, E2).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One test file, a few lines.
- **architectural_risk: Low.** Test-only; no src, build, gate or data change.
- Route: Small/Low matches the direct rule; per DEC-004 the Architecture Reviewer comes first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E2 | private-network-composition.ts:136; runs-in-container.ts; private-network-role.ts:229 | The real detection reaches the overview | Stand in that module | — |
| E3 | resolver test :28, :47, :100, :123 | Other cases don't depend on it | File-wide stand-in is safe | — |
| E4 | private-network-role.test.ts:93–95 | Container state tested | No new case | — |

## Intended Change

At the top of `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts`, after the imports:

```ts
// The VPN overview asks whether this server runs in a container (/.dockerenv). These tests are about the resolver,
// not the machine: answer "no" here; the container state has its own test (private-network-role.test.ts).
vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }));
```

No other change in the file; no other file.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `tests/unit/private-network/private-network-resolver.test.ts` | Module stand-in for `runsInContainer` | REQ-001 |

Not changed: any src file, other test files, package.json, docs, rule files.

## Terminology

No new terms.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001/002 | Changed (test) | test → composition → role → real `/.dockerenv` check | test → composition → role → stand-in `false` | DS-001 |
| UC-003 | Preserved | role test with `runsInContainer: () => true` | Same | — |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- A test read a fact of the machine it runs on. Fix: stand in that one fact at the test's boundary.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Test | UC-001/002 | — | resolver test | VPN overview | the test file | Determinism |

## Primary Execution Spine(s)

Production paths unchanged.

## Return Or Event Spine(s)

None.

## Bounded Local / Internal Spines

None.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The test composes the real private network; only the container question is answered by the test | composition, role, stand-in | test file | — |

## Spine Actors / Main-Line Nodes

`composePrivateNetwork`, `PrivateNetworkRole.vpnOverview`, `runsInContainer` (stand-in).

## Ownership Map

- The test file owns its stand-in; src owns detection.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| Container stand-in | `runsInContainer`, `vi.mock` | tests | Role tests inject it; composition does not take it | Module mock in the file |

## Main Domain Subject Naming Check

Not applicable.

## Dependency Rules

- No new imports in src.

## Interface Boundary Mapping

None.

## Interface Boundary Check

None.

## Subsystem / Capability-Area Allocation

Server unit tests, private-network.

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None.

## Shared Structure Tightness Check

Not applicable.

## Final File Responsibility Mapping

Unchanged.

## Applied Patterns

- Stand in a machine fact at the test boundary.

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
| Inject `runsInContainer` into `composePrivateNetwork` | src change (excluded) |
| Spy `role.vpnOverview` | Hides the real overview path |
| Skip the tests in containers | Loses coverage where the team runs |

## Concrete Examples / Shape Guidance

See Intended Change.

## Change / Refactor Sequence

1. Add the stand-in. 2. Run the file here (container) and record `/.dockerenv`. 3. Base run and mutation. 4. Marker-absent run or probe. 5. `tests/unit/private-network`, unit suite comparison, cycle check.

## DESIGN.md Rule 12 Obligations

- Not triggered.

## Key Tradeoffs

- File-wide stand-in versus per test: file-wide is simpler and safe (E3).

## Risks

- A future case in this file that needs the container state would need to override the stand-in; the comment says where that state is tested.

## Design Walk (Mandatory)

- In a container: stand-in `false` → `notRouted` → tests pass.
- On a laptop: same.
- Container state: role test :95 unchanged.

## Guidance For Implementation

- Proofs per AC-001–004. For AC-002 a private mount namespace (`unshare`) may not be available; a probe showing the real module is not consulted (for example the stand-in's call count, or a throwing stand-in variant run once) is acceptable, recorded.
- Tests and scratch setups only; no user nodes, real data, release, publish, version or tag.
