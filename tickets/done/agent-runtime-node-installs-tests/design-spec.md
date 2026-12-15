# Design Spec · Round 13 · The node-installs harness searches only test-owned folders

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–002, AC-001–004, DEC-001–005). Task autobyteus-108.
- Evidence: investigation-notes.md E1–E5.
- Design: SR-002, 2026-12-15 UTC, Solution Designer.

## Current-State Read

The harness builds `AgentRuntimeNodeInstalls` with `startPath: [imageBin, "/usr/bin", "/bin"]`. The store records any agent runtime on that PATH as an image copy, so a machine's real runtimes leak into the tests (E2).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One test-support file, a few lines.
- **architectural_risk: Low.** Test-only; no src, build, gate or data change.
- Route: Small/Low matches the direct rule; per DEC-004 the Architecture Reviewer comes first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E2 | node-installs-fixtures.ts:78; src …/agent-runtime-node-installs.ts:96 | Real system folders searched | Replace with test-owned folder | — |
| E3 | src `startPath` uses | Lookup only | No system folder needed | — |
| E4 | node-installs-files.test.ts:~85–96; container e2e; policy test | Real lookup covered | No new case | — |
| E5 | evidence/SD-01 | 26/26 with the change | Feasible | — |

## Intended Change

In `autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts`, `harness()`:

```ts
const imageBin = path.join(root, "image-bin");
fs.mkdirSync(imageBin);
/** Stands in for the machine's system folders (`/usr/bin`, `/bin`): empty, so no agent runtime of the machine is found. */
const systemBin = path.join(root, "system-bin");
fs.mkdirSync(systemBin);
…
startPath: [imageBin, systemBin].join(path.delimiter),
```

Nothing else changes. The test file itself needs no change.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts` | `startPath` of test-owned folders | REQ-001 |

Not changed: src, the test cases, other fixtures users' results, package.json, docs, rule files.

## Terminology

No new terms.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001/002 | Changed (test) | harness → store → lookup over image-bin, /usr/bin, /bin | harness → store → lookup over image-bin, system-bin (empty) | DS-001 |
| UC-003 | Preserved | findCommandOnPath tests; container e2e | Same | — |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- A test harness read the machine's PATH folders. Fix: stand in those folders with a test-owned one.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Test | UC-001/002 | — | harness | store's image copies | harness | Determinism |

## Primary Execution Spine(s)

Production paths unchanged.

## Return Or Event Spine(s)

None.

## Bounded Local / Internal Spines

None.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The harness creates the image copies a case asks for; the store finds exactly those | harness, store | harness | — |

## Spine Actors / Main-Line Nodes

`harness()`, `AgentRuntimeNodeInstalls.open()`, `findCommandOnPath`.

## Ownership Map

- The harness owns the start PATH it passes.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| Test-owned PATH | `startPath` | tests | Harness only | Change there |

## Main Domain Subject Naming Check

Not applicable.

## Dependency Rules

- None changed.

## Interface Boundary Mapping

None.

## Interface Boundary Check

None.

## Subsystem / Capability-Area Allocation

Server unit tests, runtime-management.

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None.

## Shared Structure Tightness Check

Not applicable.

## Final File Responsibility Mapping

Unchanged.

## Applied Patterns

- A test owns every folder its subject searches.

## Target Subsystem / Folder / File Mapping

No moves.

## Folder Boundary Check

Unchanged.

## Derived Layering

Unchanged.

## Legacy Removal Policy (Mandatory)

Not applicable.

## Removal / Decommission Plan (Mandatory)

- `/usr/bin` and `/bin` removed from the harness's start PATH.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| `startPath: imageBin` alone | Loses the multi-folder shape of a real PATH |
| Skip in containers | Loses coverage where the team runs |
| Mock `findCommandOnPath` | Hides the real lookup the store does |

## Concrete Examples / Shape Guidance

See Intended Change.

## Change / Refactor Sequence

1. Harness change. 2. File run here; base run; mutation. 3. Probe for AC-002. 4. Fixture users, policy test, unit suite comparison, cycle check.

## DESIGN.md Rule 12 Obligations

- Not triggered.

## Key Tradeoffs

- None material.

## Risks

- None material.

## Design Walk (Mandatory)

- AutoByteus image: the machine's codex/claude/grok are not on the harness PATH → state holds only the case's copies → pass.
- Ordinary machine: same.
- Real lookup: findCommandOnPath tests and container e2e unchanged.

## Guidance For Implementation

- Proofs per AC-001–004. Run the cycle check before the unit suite, or with scratch folders removed.
- Tests and scratch setups only; no user nodes, real data, release, publish, version or tag.
