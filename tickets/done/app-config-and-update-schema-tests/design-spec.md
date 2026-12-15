# Design Spec · Round 15 · An ordinary node for the schema test; a read-only stand-in where the process writes anyway

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–004, REQ-001–003, AC-001–004, DEC-001–005). Task autobyteus-110.
- Evidence: investigation-notes.md E1–E6.
- Design: SR-002, 2026-12-15 UTC, Solution Designer.

## Current-State Read

- **Schema test.** `update-notifications-schema.test.ts` builds the real `UpdateAutomationSettingsService` singleton. Without injected deps, the singleton asks the node policy. On an AutoByteus image, the policy answers "node installs, checks on", by design (E2), and the case expects an ordinary node.
- **App-config test.** The read-only case in `app-config.test.ts` relies on `chmod 0o400` refusing writes, which root ignores (E4, E5).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** Two test files, tens of lines.
- **architectural_risk: Low.** Test-only; no src, build, gate or data change.
- **Route:** Small/Low matches the direct rule. Per DEC-004 the Architecture Reviewer comes first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1, E2 | agent-runtime-node-policy.ts:5, :25–47; update-automation-settings-service.ts:81, :97 | Image marker → defaults true, by design (autobyteus-344) | Not a defect; stand in an ordinary node | — |
| E3 | update-automation-settings-service.test.ts:35; agent-runtime-node-policy.test.ts | Image-node defaults tested with injected facts | The real case keeps its tests | — |
| E4, E5 | app-config.ts:501–530; environment-assignment-file.ts:18–24 | Removal writes via `fs.writeFileSync` on the shared `node:fs` object; errors are caught | Probe-gated `writeFileSync` spy | — |
| E6 | evidence/SD-01 | 5/5 and 47/47 as root and as nobody without capabilities | Feasible | — |

## Intended Change

### 1. `tests/unit/api/graphql/updates/update-notifications-schema.test.ts`

- After the imports, add a partial module mock of `../../../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js` that spreads `await importOriginal()` and replaces:
  - `installsAgentRuntimesByDefault: () => false`
  - `checksAgentRuntimes: () => false`
- Add a comment along these lines: "An ordinary node: not an AutoByteus image, whose marker turns agent-runtime updates and checks on (autobyteus-344), and not the desktop's own node. The image node's defaults have their own tests (update-automation-settings-service and agent-runtime-node-policy tests)."
- The mock is always active. The case's premise is an ordinary node on every machine (DEC-002).

### 2. `tests/unit/config/app-config.test.ts`

- **Probe.** A module-level probe, `writesIgnoreMode`: in a temporary folder, write a file, `chmodSync 0o400`, then try `writeFileSync`. It is `true` if the write succeeds. The folder is always removed.
- **Helper.** `refuseWritesWhereModeIsIgnored(file)`: returns `null` when the probe is off. Otherwise it returns a `vi.spyOn(fs, "writeFileSync")` (the `node:fs` default object) that throws an `EACCES` error (`code: "EACCES"`, message as Node's) for that exact path and calls the original for every other target.
- **The read-only case.** After `chmod(envPath, 0o400)`, call `const readOnly = refuseWritesWhereModeIsIgnored(envPath)`, and call `readOnly?.mockRestore()` right after `config.initialize()`. The file's `afterEach` `vi.restoreAllMocks()` (:75) covers a failing run.
- **Comments.** On the probe: "Whether this process may write a file whose mode forbids it (root, or a process with CAP_DAC_OVERRIDE, may)." On the helper: it stands in the `EACCES` an ordinary user gets, and elsewhere the real chmod decides.

The trial code is in evidence/SD-01 ("Trial diff"). The implementer may refine names; the behaviour must stay as above.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `autobyteus-server-ts/tests/unit/api/graphql/updates/update-notifications-schema.test.ts` | Ordinary-node policy stand-in | REQ-001 |
| `autobyteus-server-ts/tests/unit/config/app-config.test.ts` | Probe-gated `EACCES` stand-in for the read-only case | REQ-002 |

## Terminology

- **Image node:** a node whose machine has `/opt/autobyteus/system-level`.
- **Ordinary node:** neither an image node nor the desktop's own node.

## Use Cases And Production Paths (Mandatory)

- No production path changes. The production paths these tests exercise (GraphQL settings read; AppConfig retired-key discard) are untouched.

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- The fix sits where the machine fact enters the test. src already offers `deps` injection for the service, but the schema test uses the singleton through GraphQL, so the module mock is the test's seam. Adding a test-only setter in src was rejected before (CR-001, E3).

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

- **Schema:** GraphQL query → resolver → `UpdateAutomationSettingsService.read()` → policy, stood in as an ordinary node → `false`/`false`.
- **App-config:** `initialize` → `discardRetiredSettings` → `delete` → `removeEnvironmentAssignmentFromFile` → `writeFileSync` → `EACCES` (real or stand-in) → caught → the key is inert in-session and the file is unchanged.

## Spine Actors / Main-Line Nodes

Unchanged.

## Ownership Map

- Each stand-in is owned by the test file that needs it.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

- No shared test helper exists for "process ignores file modes". Round 14's probe is local to its file (folder reads). Each probe is a few lines, so a shared helper is not required. The implementer may extract one under `tests/helpers/` if both read better that way.

## Main Domain Subject Naming Check

- The names say the machine fact: `writesIgnoreMode`, `refuseWritesWhereModeIsIgnored`.

## Dependency Rules

- The tests import src modules only, as today. No new src imports.

## Interface Boundary Mapping

None.

## Interface Boundary Check

None.

## Subsystem / Capability-Area Allocation

- Server unit tests: `tests/unit/config`, `tests/unit/api/graphql/updates`.

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None.

## Shared Structure Tightness Check

None.

## Final File Responsibility Mapping

See Change Scope.

## Applied Patterns

- **Partial module mock:** `vi.mock` with `importOriginal`.
- **Probe-gated spy:** the Round 14 pattern.

## Target Subsystem / Folder / File Mapping

See Change Scope.

## Folder Boundary Check

- Test-only; no folder pair changes (the module-cycle check confirms this).

## Derived Layering

Unchanged.

## Legacy Removal Policy (Mandatory)

Nothing to remove.

## Removal / Decommission Plan (Mandatory)

None.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Report the schema case as a code defect | The rule is intended (autobyteus-344, E2) |
| Skip either case on such machines | The done-when asks them to pass with a stand-in |
| Change the schema expectation to the machine's answer | The test would then depend on the machine the other way |
| Stand in the marker file only (`existsSync`) | Ties the test to the marker path; leaves the desktop-node fact real |
| A src test-only setter for the node facts | Removed by CR-001; src must not change |
| Always refuse writes in the app-config case | Would stop the real chmod path where the machine honours it |
| Decide by `process.getuid() === 0` | Wrong for a non-root process with `CAP_DAC_OVERRIDE` (Round 14 FU-001) |

## Concrete Examples / Shape Guidance

- See Intended Change and the trial diff in evidence/SD-01.

## Change / Refactor Sequence

1. Schema stand-in.
2. App-config stand-in.
3. Runs as root and as non-root; base; mutations; record the probe state.
4. Neighbouring suites, unit suite comparison, cycle check.

## DESIGN.md Rule 12 Obligations

- Not triggered (no build step or gate change).

## Key Tradeoffs

- The app-config stand-in names `writeFileSync`, the call the removal uses today (E5). If that changes, the case fails as root, where the probe is on, and stays real on ordinary machines.

## Risks

- None material.

## Design Walk (Mandatory)

- **Image, root (here):**
  - schema: mock → ordinary node → pass;
  - app-config: probe true → `EACCES` → line kept → pass.
- **Ordinary laptop, non-root:**
  - schema: mock, the same answer the machine would give → pass;
  - app-config: probe false → real chmod → pass.
- **Image, non-root** (E1: base fails): schema: mock → pass.

## Guidance For Implementation

- Proofs per AC-001–004. The schema file needs `pnpm exec prisma generate` and `pnpm prepare:shared` first. Never commit the `dist/` folders that the second command builds.
- For AC-003, the non-root run used here was `setpriv --reuid=65534 --regid=65534 --clear-groups --inh-caps=-all --bounding-set=-all env HOME=/tmp/nobodyhome PATH=$PATH npx vitest run <file> --cache=false`.
- Tests and scratch setups only; no user nodes, real data, release, publish, version or tag.
