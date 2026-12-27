# Design Review Report

Paths are under `autobyteus-server-ts/src/` unless they say otherwise. `TF` is the ticket folder.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-005; requirements and criteria as at SR-002)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001 to SR-005)
- Reviewed Design Spec: `design-spec.md` (SR-005)
- Supplemental Task Artifacts Reviewed: `data-contract.md`, `prototype/memory-homes-prototype.patch`, `follow-ups.md`, `docs/design-cases.md` (cases 37, 44, 87)
- Relevant Solution Revision IDs: SR-005 (answers ARCH-REV-001)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: revised package after ARCH-REV-001 (`Fail`)
- Prior Review Round Reviewed: 1
- Latest Authoritative Round: 2
- Current-State Evidence Basis: branch `codex/autobyteus-978-application-memory` at `759628aa90`; source equal to the base `0101ce414a`, which is still the head of the target branch. No test was run in this review; all evidence is from reading the code and from an import graph.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: about 40 files in 10 areas; a one-way move of users' stored runs; a change of where every run is looked up
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: each application's runs, semantic, global semantic and episodic memory lie in `applications/<folder>/memory/`; platform and applications do not see each other's memory; the user still sees everything
- Relevant existing behavior and evidence confirmed: `AgentMemoryLayout`, both creators, the listings, search limits, record A, capability readiness, the runner, both containment checks, the collaborator policy and both hosts' startup were opened at the cited lines
- Scope guardrail confirmed: yes; UC-006, UC-008 to UC-011 and UC-013 are preserved behavior
- Every prospective blocking `Design Impact` finding is traceable: no blocking finding
- Remaining material ambiguity: none
- Use cases missing from the design: none. UC-013 (round 1, AR-002) is in the requirements and walked
- Statements about existing code, opened at their lines: hold

| UC ID | UC Status | Design Alignment With Approved Intent | Trigger And Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-002, UC-013 | Changed; passing through | Pass | Pass | Pass | Confirmed | - |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-004, UC-005 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-006 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-007 | New | Pass | Pass | Pass | Confirmed | - |
| UC-008 to UC-011 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-012 | Changed | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Internally Complete? | Consistent With Core Artifacts? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `data-contract.md` | Pass | Pass | Pass | Pass | Pass | - |
| `prototype/memory-homes-prototype.patch` | Pass | Pass | Pass | Pass | Pass: evidence only | - |

The structures in `data-contract.md` were compared with the types in the code (`agent-run-metadata-types.ts`, `team-run-execution-tree.ts`, `work-journal-models.ts`, `memory-search-store.ts`, `application-folder-store.ts`) and agree. Its examples hold no real ID, path or name.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Design spec, Task Design Health | - |
| Root-cause classification is explicit and evidence-backed | Pass | `Missing Invariant`, four triggers with lines | - |
| Refactor decision is explicit | Pass | All responses are in this change | - |
| Refactor decision is supported by the design sections | Pass | Removal plan and sequence follow it | - |

## Data Contract Verdict

| Record / Message | Fields Have Meaning, Writer, Reader? | Identities And Lifecycle Explicit? | Flows Walked, With Examples? | Checked Against Existing Data? | Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Memory home and run folder | Pass | Pass | Pass | Pass | Pass | Pass |
| `run_metadata.json.memoryDir` | Pass | Pass | Pass | Pass | Pass | Pass — deviation recorded, reason holds (D-3) |
| Team run tree, work journal | Pass | Pass | Pass | Pass | Pass | Pass |
| Semantic, global semantic, episodic | Pass | Pass | Pass | Pass | Pass | Pass |
| Search index | Pass: `record` described as a derived copy | Pass | Pass | Pass | Pass | Pass |
| Record A | Pass | Pass | Pass | Pass | Pass | Pass |

D-3 in detail: `AgentRunMetadataStore` is the one reader and writer, so replacing the stored value on read and on write reaches every caller, including those that pass it on as `storedMemoryDir`. The frozen readers that refuse a file without the field are real. Keeping the field is right.

## Persisted-Data Transition Verdict

| Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety Complete? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Application run folders | Migration Required | Pass | Pass: one read and one rename | Pass | Pass | A repeated old migration is harmless (D-8) |
| Semantic and episodic folders | Migration Required | Pass | Pass | Pass | Pass | Proof only for a shortened name |
| Search index, embeddings, catalogs | Rebuild | Pass | Pass | N/A | Pass | - |
| Record A | One added row for a removed application | Pass | Pass | Pass | Pass | Harmless to `application-platform-state-store.ts:25` |

One migration that waits for all earlier run-folder migrations, with one capability, is the right shape. Every prerequisite is `requiredOnStartup`, so none can hold it back only because it is never scheduled.

D-8 in detail: I listed every registered migration that Settings can run again, inherited policies included. The run-folder ones are the 14 in the design's table; the follow-up classes (`agent-org-units-follow-ups.ts`, `delegated-runs-preserved-items-v1.ts`) inherit `STARTUP_ONLY`. Of the 14, only three write a history list: the two that D-8 corrects, and `20260814_team_run_execution_tree_v1` (FU-002). The correction follows the guideline: same ID, no ledger change, no difference on a data folder without application homes. The helper in `frozen/` is allowed by `app-data-migration-boundaries.test.ts`.

FU-002 is rightly outside this ticket: the list is emptied at the base, for the platform's teams too, and this change makes it no worse.

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Governing Owner Clear? | Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Stays Off? | Secondary Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-006 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

D-5 in detail: the scope is needed in all three queries the design names (`textCandidates`, `hasChunk`, `EmbeddingIndex.nearest`), before each cut. Every runtime's tool session carries the run's folder, so the asker is always known.

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Risk Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AgentMemoryLayout` | Pass | Pass | Pass | Pass | The root getters go |
| `MemoryHomes` | Pass | Pass | Pass | Pass | Both containment checks ask `ofPath` |
| `MemoryHomeRule` | Pass | Pass | Pass | Pass | - |
| `MemorySearch` | Pass | Pass | Pass | Pass | - |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Area Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Application to folder | Pass | Pass | N/A | Pass | Record A reused |
| Owner of a definition ID | Pass | Pass | Pass | Pass | `agent-definition-service.ts:79` has only the yes or no |
| Hold back until migrated | Pass | Pass | Pass | Pass | Capability readiness extended |
| Scope of a search | Pass | Pass | N/A | Pass | - |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Where a run's folder is | Layout; record's `memoryDir` | One owner | Pass | - |
| Which home | `MemoryHomes`, `MemoryHomeRule` | Separate owners | Pass: a change of the rule touches only the second | - |
| Semantic and episodic paths | Layout, `MemoryHome` | One owner | Pass | - |
| Definition folder name | Layout, catalog store, frozen copy | One owner in current code | Pass | - |
| Run roots' names | Five places | One owner | Pass | - |
| "Is this inside the memory?" | `context-files`, `received-files.ts` | One owner for the root | Pass: one checks an existing file without links, the other builds a target path | - |

## Dependency Graph Verdict

Module graph of the current code: TypeScript parser, type-only imports included, 2,531 files of `autobyteus-server-ts/src` at `0101ce414a`. 62 module pairs already import each other. 79 modules, `agent-memory`, `memory-sync`, `application-storage` and `application-bundles` among them, already reach each other through third modules. The change adds no new pair. (Graph carried from `ARCH-REV-001`; the base did not change.)

The planned graph is explicit: `Pass`, with one import not named (AR-008, Low).

| Common Dependency Break | Adds Or Extends It? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | New module edges: `startup → agent-memory` and `app-data-migrations → agent-memory`; `agent-memory` imports neither. All other edges in the table exist at the base. No new mutual pair | - | Pass |
| An edge back against a spine | No | - | - | Pass |
| A lower-level module depending on a feature | No | `agent-memory` gets two functions, no import of `application-storage` or `application-bundles` | - | Pass |
| A boundary bypass | No | - | - | Pass |
| A hidden dependency | The rule and the Memory Sync folders are bound for the process | Bound after `applyCapabilityReadiness` and before the server is built, in both hosts (`server-runtime.ts:195`, `start-standalone-application-host.ts:158`); reading them unbound throws; the bound functions call no user of theirs | Same pattern as `bindProcessFileShares` | Pass — deviation recorded, reason holds |
| An unused or a missing edge | No | - | - | Pass |

Claims about imports ("Module Edge" column, "`agent-memory` imports `memory-sync`; not the other way", "no new pair"): `Pass`. 62 mutual pairs is the number to compare with when done.

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `MemoryHomes.*` | Pass | Pass | Pass | Low | Pass |
| `MemoryHomeRule.placeNewRun`, `.homeOfDefinition` | Pass | Pass | Pass | Low | Pass |
| `AgentSemanticMemory.*` | Pass | Pass | Pass | Low | Pass |
| `MemorySearch.search…`, `SearchScope` | Pass | Pass | Pass | Low | Pass |
| `ContextFileLayout.memoryHomeDirOf`, `MemorySyncFolders` | Pass | Pass | Pass | Low | Pass |
| `EmbeddingIndex.nearest(…, {limit, keep?})` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`; no new piece only forwards.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Allocation Clear? | Decision Sound? | Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-memory` | Pass | Pass | Pass | Pass | Homes and the rule |
| `memory-search`, `agent-episodic-catalog`, `run-history`, `node-files` | Pass | Pass | Pass | Pass | Changed only where they list or scope |
| `app-data-migrations` | Pass | Pass | Pass | Pass | Sealed |

## Reusable Owned Structures Verdict

| Structure | Extraction Evaluated? | File Choice Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Definition folder name rule | Pass | Pass | Pass | Pass | - |
| Record A access for migrations | Pass | Pass | Pass | Pass | `frozen/` rules of `app-data-migration-boundaries.test.ts` are met |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | Redundancy Removed? | Overlap Controlled? | Core Vs Variant Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `MemoryHome` | Pass | Pass | Pass | N/A | Pass | - |
| `RunSemanticMemoryFolders` | Pass | Pass | Pass | N/A | Pass | Replaces two composer inputs |

Derived consumers of the changed structure listed with a decision for each: `Pass`

Each domain word keeps one meaning: `Pass`

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `memory-homes.ts`, `memory-home-rule.ts`, `definition-folder-name.ts`, `application-of-definition.ts` | Pass | Pass | Pass | Pass | - |
| `application-memory-composition.ts`, `memory-sync-folders.ts` | Pass | Pass | N/A | Pass | - |
| Modified files in the mapping | Pass | Pass | N/A | Pass | `server-runtime.ts` (289 lines) and the standalone start (438) have room |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear? | Folder Matches Owner? | Mixed Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-memory/{store,services}` | Pass | Pass | Low | Pass | - |
| `app-data-migrations/{migrations/application-memory-folders,frozen/application-folders}` | Pass | Pass | Low | Pass | - |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Root getters, stored `memoryDir` as a source, `FOLDER_OF_KIND`, composer inputs | Pass | Pass | Pass | Pass | Remaining callers of the getters are all in the mapping |

## Legacy / Backward-Compatibility Verdict

| Area | Dual Path Exists? | Clean Cut Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Capability off | No | Pass | Pass | The same code with the platform's home |
| Old paths, links, fallback reads | No | Pass | Pass | Rejection log |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| The five steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Create, scope, list; stored structures | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Pass`. I walked these again with the code:

| Walk | Result |
| --- | --- |
| UC-006, attachment on the page and for the agent | Pass: the home of the file is the root; a link out of it is still refused |
| UC-013, a file from another node | Pass: any home is accepted; a folder outside every home still throws |
| UC-007, an old migration run again | Pass: D-8 |
| UC-007, shortened folder name; and the next attempt after an interruption | Pass: equal name only; run records of every home are read |
| Startup order in both hosts | Pass: the first use of the rule is after the binding |
| Capability off | Pass: the rule answers before it asks record A |

## Material Premise Validation

### `MP-001`: a user-started run of an application's agent receives a file from another node

- Related approved requirement: REQ-005; UC-002
- Initiating basis kind: `User`
- Trigger: the user starts an application's agent from the Agents page and asks it to involve a shared agent of a paired node, which sends a file back
- Support evidence: Agents page; `@` and delegation of a run without an application binding
- Forward path: the run has no application binding → `standaloneRootCollaboratorPortFor` gives `isApplicationBound: false` (`standalone-agent-run-root/services/standalone-root-collaborators.ts:31`; a Team: `team-run-collaborators.ts:26`, `applicationBinding !== null`) → the policy offers every shared agent and team (`collaborator-candidate-policy.ts:114`) → the peer's reply with files → `standalone-root-message-delivery.ts:172` or `team-run-message-delivery.ts:147` → `ReceivedFiles.planFor`
- Consequence without the change of SR-005: `planFor` throws, because the run's folder is not under `<data>/memory`
- Reachability: `Reachable`
- Response: resolved in SR-005 (UC-013)

### `MP-002`: an old index migration runs again after the application runs have moved

- Related approved requirement: REQ-005, REQ-007; UC-007
- Initiating basis kind: `User`
- Trigger: Settings shows a migration that finished with warnings and offers Retry; the user wants the warnings gone
- Support evidence: `autobyteus-web/components/settings/ServerMigrationsManager.vue:69-79`; the runner's rule (`app-data-migration-runner.ts:180`: `ANYTIME` and not `SUCCEEDED` can be retried). The investigation notes record "some with warnings" on a real installation, without saying which
- Forward path: Retry → `runMigration` → `20260521_team_run_history_index_v2` or `20260521_run_history_index_v2` (neither sets a policy, so both are `ANYTIME`) → the index is written again
- Consequence without the change of SR-005: rows of application runs are dropped
- Reachability: `Reachable`
- Response: resolved in SR-005 (D-8)

### `MP-003`: a shortened definition folder that no run record in the platform's home explains

- Related approved requirement: REQ-007, AC-011; UC-007
- Initiating basis kind: `User`
- Trigger: the user removed a locally imported application before short folder names existed (so it has no row in record A; this shape was seen in real data) and deleted its runs from history. Another locally imported application is still there
- Support evidence: Remove keeps the data; run history offers Delete; deleting a run does not delete semantic memory
- Forward path: first start → step 5 → no equal name among the records → the guess by prefix
- Consequence without the change of SR-005: the folder could go to another application
- Reachability: `Reachable`. A second way, an attempt that ended after the runs had moved, is the design's own interrupted case (Design Walk) and is not needed for the finding
- Response: resolved in SR-005 (step 5, F-11, F-12)

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

All seven findings of round 1 are resolved; I checked each in the documents and against the code (`architecture-review-revision-record.md`, ARCH-REV-002). Two `Low` findings remain. Implementation can fix both in passing.

## Findings

Both: type `Design Impact`, scope status `Within Approved Scope`, changes approved behavior: `No`, not blocking.

### AR-008: one import of the composition is not named

- Severity and category: `Low`, category 6 (Dependency Graph)
- Protects: REQ-001; UC-001 to UC-003
- Problem: `folderOfApplication(applicationId)` calls `ApplicationFolderStore.allocate(applicationId, localApplicationId)`. The local ID comes from the application ID with `parseCanonicalApplicationId` (`application-bundles/utils/application-bundle-identity.ts:48`). The Dependency Rules list only `application-of-definition.ts` for the composition. The module edge is listed, so the graph does not change.
- Required update: name the import; an application ID that cannot be parsed is an error, not the platform's home.
- Recipient: implementation, in passing

### AR-009: small leftovers of the revision

- Severity and category: `Low`, category 11 (Design Walk)
- Protects: AC-011 (the fixtures)
- Problem: the guideline checklist, point 3, says "F-1 to F-10; each has a fixture", while Guidance says F-1 to F-12, which is right. The spine inventory's DS-001 does not list UC-013, though the use case table does. "Refactor needed now: the three responses" has four triggers above it. In the investigation notes an empty line cuts the Source Log table in two.
- Required update: correct the four places when the documents are touched next.
- Recipient: implementation or Solution Designer, in passing

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 9.5 | AR-008 |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 9.5 | AR-009 |

Overall: 9.9 / 10. Pass bar: 9.5 in every category.

## Classification

N/A (`Pass`)

## Recommended Recipient

Implementation Engineer; the Solution Designer is informed.

## Residual Risks

- Task autobyteus-982 (FU-002) and this ticket touch the same rule. Whichever is merged second must make sure that a retry of `20260814_team_run_execution_tree_v1` also keeps the rows of team runs in an application's home.
- When all runs of an agent with a very long ID were deleted, its semantic folder stays in the platform's home with a warning. Stated in the design; AC-011 allows it.
- After an attempt that failed in between, a new application run can start with an empty semantic folder in the platform's home until the next successful start, which joins both. Stated in the design.
- `homeOfDefinition` uses the same function as a new run, so showing an application's agent on the Agents page can add the application's row in record A. Harmless: the row is what the application's first start would write.
- An Antigravity run started before the move keeps the old folder in its prompt (accepted in the design).
- The move of a real installation is not verified by anyone before the release; the design says so.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9 / 10; category 6: 9.5 (AR-008); category 11: 9.5 (AR-009)
- Notes: round 2; findings AR-001 to AR-007 resolved
