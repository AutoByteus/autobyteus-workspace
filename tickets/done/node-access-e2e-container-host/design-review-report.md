# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/node-access-e2e-container-host/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/node-access-e2e-container-host/investigation-notes.md` (E1–E10)
- Upstream Solution Revision Record: `tickets/in-progress/node-access-e2e-container-host/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/node-access-e2e-container-host/design-spec.md` (SR-002, commit `a6a7df5c3f`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md`, `evidence/SD-01-trial.log`, `evidence/r31-follow-ups-FU-001-002.md`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/node-access-e2e-container-host/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-142 (Round 31's urgent FU-001 plus FU-002), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `1b4121f8d3`;
  - my own reproduction in a throwaway worktree (removed), on this container host (`/.dockerenv` present): both edits applied as written, then committed;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`. One test file gets a `vi.mock` line and a comment, and one doc comment changes.
- Architectural risk: `Low`. No production code path changes.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**The fact's owner.** `runs-in-container.ts` exports only `runsInContainer()`, which reads `/.dockerenv` once per process. Nothing else in `src` reads `/.dockerenv`.

**Its 5 readers** (all through that import):
- `node-network-service.ts:121–186`: the admission facts and the network facts;
- `node-access-composition.ts:37`: the access-code address;
- `extensions-composition.ts:59`: which extensions are available;
- `private-network-composition.ts:136`: the private-network role;
- `remote-collaboration-services.ts:109`: the peer-address hint.

**The admission rule.** `network-admission.ts:111` is `return snapshot.runsInContainer;`, which is NA-4.

**The suite.** `node-access-model.e2e` composes the studio server in its own process (header, and `startStudioE2eRuntimeServer`), so a module mock reaches every reader. Its one `spawnSync` (NAS-31) only prints the environment.

**The precedents.**
- `private-network-resolver.test.ts:17` mocks the same module.
- `phone-access-running-routes.e2e` and `studio-server-http-contract.integration` branch on the fact instead.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (the suite on a container host) | Changed | Pass | Pass (E1, E6, E7; reproduced) | Pass | Confirmed | None |
| UC-002 (the suite on a computer) | Passing through | Pass (the pinned value is a computer's own; E8) | No computer host available; the recorded reason is acceptable under AC-005 | Pass | Confirmed | None |
| UC-003 (NA-4 coverage) | Passing through | Pass | Pass (E5; both tests exist and pass) | Pass | Confirmed | None |
| UC-004 (the doc comment) | Changed | Pass | Pass. Each named effect matches a reader above | N/A | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-trial.log` | Pass | Pass (E6, E7) | Pass | Pass. My edit's lines equal its trial diff | Pass | None |
| `evidence/r31-follow-ups-FU-001-002.md` | Pass (the Task's origin) | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | The suite reads the host's real container fact, while it checks NA-3, the rule for a node not in a container | None |
| Decision explicit | Pass | DEC-001, DEC-002 | None |
| Decision supported | Pass | E1–E10, SD-01 | None |

## Data Contract Verdict

`N/A`. No data contract changes.

## Persisted-Data Transition Verdict

`N/A`. No stored data is affected.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001: suite → in-process studio server → `runsInContainer()` (mocked `false`) → admission facts → NA-3 refusal of `203.0.113.9` → refusal log line | Pass | Pass | N/A | Pass | Pass. The mock targets the fact's one owner, so every reader sees one value | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`.
- **The test seam is the module boundary.** No production seam is added, which matches DESIGN.md rule 11 and the Task's constraint.
- **The precedent:** `private-network-resolver.test.ts:17` mocks the same module the same way.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. The design reuses the existing mock precedent and the existing NA-4 coverage (DEC-002).

## Ownership Overlap Verdict

`Pass`.
- `runsInContainer` stays the one owner of the fact.
- The suite owns its own setup.
- NA-4's coverage stays with the unit test and the HTTP contract's container branch.

**DEC-001's rejected alternatives hold:**
- A production injection seam would be a production change for a test.
- A fake `/.dockerenv` cannot remove the real one.
- Branching keeps the suite blind on container hosts; the mutation check shows this design restores detection.
- The TESTING.md fallback is not needed.

## Dependency Graph Verdict

`N/A`.
- No source import changes; the doc comment's emitted JS is identical.
- The test already imports from `src/`, and `vi.mock` adds no module edge.
- Rule 12 is not triggered.

## Interface Boundary Verdict

`Pass`. The mock factory returns the module's only export with its signature, `() => boolean`.

## Subsystem / Capability-Area Allocation Verdict

`N/A`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/tests/e2e/node-access/node-access-model.e2e.test.ts` | Pass | Pass | N/A | Pass | The mock and its reason |
| `S/src/server-addressing/runs-in-container.ts` | Pass | Pass | N/A | Pass | Comment only |

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`Pass`. Nothing is removed. The stale claim in the doc comment ("never a request") is replaced.

## Legacy / Backward-Compatibility Verdict

`N/A`.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit → the suite in the clean and inherited environments → the mutation, restored → AC-003 → emitted JS and typecheck | Pass | Pass (the mutation is restored, with `git diff` empty) | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Both edits applied verbatim: 2 files, 9 + / 1 −, equal to SD-01's trial diff.

## Design Walk Verdict

`Pass`. My walk, with my own runs on this container host:

- **AC-001:** under `env -i` as the suite's header prescribes, the suite passes 23/23.
- **AC-003:** with the inherited environment, the suite together with `network-admission.test.ts`, `studio-server-http-contract.integration.test.ts` and `private-network-resolver.test.ts` passes 44/44 across 4 files.
- **AC-002:** with `network-admission.ts:111` set to `return true;`, NAS-07/NAS-11 and NAS-29 fail (2 failed, 21 passed). After restoring the file, `git diff` is empty. The suite now catches a refusal regression on container hosts.
- **NA-4 coverage:**
  - `network-admission.test.ts:78` "NA-4 admits every arrival in a container (the published port decides)";
  - `studio-server-http-contract.integration.test.ts:121–130`, whose container branch runs on this host.
- **AC-004:**
  - the emitted JS of `runs-in-container.ts` is identical;
  - build typecheck 0;
  - the test typecheck has 845 errors before and after, with an identical set.
- **AC-005:** no computer host is available. E8's reason is sound: on a computer, `/.dockerenv` is absent, so the pinned value equals the real one.
- **Architecture tests:** 85 passed and 1 failed. The failure is NAS-80, which predates this change.

## Material Premise Validation

No assumed scenario is involved. The witness is the real `/.dockerenv` on this team's hosts, and the mutation check shows the regression is caught.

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
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | N/A | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10 / 10** (8 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **Coverage on a computer host:** the HTTP contract's container branch does not run there, so NA-4 is covered by its unit test only. This is unchanged by this design.
- **Hosts with VPN state:** on container hosts the suite now exercises the non-container paths, including the private-network role's host-VPN read. It passed here; on a host with unusual VPN state that path is the same one a computer takes.
- **Base failures:** NAS-80 predates this change.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10/10 (8 applicable categories)
- Notes:
  - Reproduced on a container host: 23/23 under `env -i`, 44/44 across the 4 AC-003 files, and the mutation caught (NAS-07/NAS-11, NAS-29).
  - The emitted JS is identical and the typecheck is at its baseline.
  - The doc comment's claims match the fact's 5 readers.
