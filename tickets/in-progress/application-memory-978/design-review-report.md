# Design Review Report

Paths are under `autobyteus-server-ts/src/` unless they say otherwise. `TF` is the ticket folder.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-002)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001 to SR-004)
- Reviewed Design Spec: `design-spec.md` (SR-004)
- Supplemental Task Artifacts Reviewed: `data-contract.md`, `prototype/memory-homes-prototype.patch`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-002, SR-003, SR-004
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: completed architecture package from the Solution Designer; `data-contract.md` (SR-004) was added during the round and is included
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Current-State Evidence Basis: branch `codex/autobyteus-978-application-memory` at `35e80d16db`; source equal to the base `0101ce414a`. No test was run in this review; all evidence is from reading the code and from an import graph.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: about 40 files in 10 areas; a one-way move of users' stored runs; a change of where every run is looked up
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed` for the intended behavior; one statement about existing behavior is wrong (AR-002)
- Approved requirements / intended behavior understood: each application's runs, semantic, global semantic and episodic memory lie in `applications/<folder>/memory/`; platform and applications do not see each other's memory; the user still sees everything
- Relevant existing behavior and evidence confirmed: `AgentMemoryLayout`, both creators, the listings, search limits, record A, capability readiness and the runner were opened at the cited lines
- Scope guardrail confirmed: yes; UC-006 and UC-008 to UC-011 are preserved behavior
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: a run of an application's agent that the user starts (UC-002) works with other agents, also on another node, and gets files from them. The requirements reject it as "refused by the policy" (AR-002)
- Statements about existing code, opened at their lines: hold, except:
  - "The collaborator policy refuses both" (Requirements, Rejected Scenarios): AR-002
  - "none of them can meet a new run in an application's home" (D-7): AR-003
  - "No cycle" (Design Walk): AR-005

| UC ID | UC Status | Design Alignment With Approved Intent | Trigger And Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-002 | Changed | Pass | Fail | Fail: received files | Needs Correction | AR-002 |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-004, UC-005 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-006 | Passing through | Pass | Pass | Fail: attachments; history after a retried old migration | Needs Correction | AR-001, AR-003 |
| UC-007 | New | Pass | Pass | Fail: owner of a shortened folder | Needs Correction | AR-004 |
| UC-008 to UC-011 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-012 | Changed | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Internally Complete? | Consistent With Core Artifacts? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `data-contract.md` | Pass | Pass | Fail: `runs.record` | Pass | Pass | AR-007 (Low) |
| `prototype/memory-homes-prototype.patch` | Pass | Pass | Pass | Pass | Pass: evidence only | - |

The structures in `data-contract.md` were compared with the types in the code (`agent-run-metadata-types.ts`, `team-run-execution-tree.ts`, `work-journal-models.ts`, `memory-search-store.ts`, `application-folder-store.ts`) and agree. Its examples hold no real ID, path or name.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Design spec, Task Design Health | - |
| Root-cause classification is explicit and evidence-backed | Pass | `Missing Invariant`, three triggers with lines | - |
| Refactor decision is explicit | Pass | Three responses, all in this change | - |
| Refactor decision is supported by the design sections | Pass | Removal plan and sequence follow it | - |

## Data Contract Verdict

| Record / Message | Fields Have Meaning, Writer, Reader? | Identities And Lifecycle Explicit? | Flows Walked, With Examples? | Checked Against Existing Data? | Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Memory home and run folder | Pass | Pass | Pass | Pass | Pass | Pass |
| `run_metadata.json.memoryDir` | Pass | Pass | Pass | Pass | Pass | Pass — deviation recorded, reason holds (D-3) |
| Team run tree, work journal | Pass | Pass | Pass | Pass | Pass | Pass |
| Semantic, global semantic, episodic | Pass | Pass | Pass | Pass | Pass | Pass |
| Search index | Fail: `record` | Pass | Pass | Pass | Pass | AR-007 (Low) |
| Record A | Pass | Pass | Pass | Pass | Pass | Pass |

D-3 in detail: `AgentRunMetadataStore` is the one reader and writer, so replacing the stored value on read and on write reaches every caller, including those that pass it on as `storedMemoryDir`. The frozen readers that refuse a file without the field are real. Keeping the field is right.

## Persisted-Data Transition Verdict

| Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety Complete? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Application run folders | Migration Required | Pass | Pass: one read and one rename | Fail | Fail | AR-003: a later retry of an old index migration |
| Semantic and episodic folders | Migration Required | Pass | Pass | Fail | Fail | AR-004: owner of a shortened name |
| Search index, embeddings, catalogs | Rebuild | Pass | Pass | N/A | Pass | - |
| Record A | One added row for a removed application | Pass | Pass | Pass | Pass | Harmless to `application-platform-state-store.ts:25` |

One migration that waits for all earlier run-folder migrations, with one capability, is the right shape. Every prerequisite is `requiredOnStartup`, so none can hold it back only because it is never scheduled.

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
| `MemoryHomes` | Pass | Pass | Pass | Pass | `ofPath` already offers what AR-001 and AR-002 need |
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

## Dependency Graph Verdict

Module graph of the current code: TypeScript parser, type-only imports included, 2,531 files of `autobyteus-server-ts/src` at `0101ce414a`. 62 module pairs already import each other. 79 modules, `agent-memory`, `memory-sync`, `application-storage` and `application-bundles` among them, already reach each other through third modules. The change adds one new direct pair: `memory-sync` and `agent-memory` (AR-005).

The planned graph is explicit: `Fail` (AR-006).

| Common Dependency Break | Adds Or Extends It? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | Yes | `memory-sync/source/local-memory-export-scanner.ts` → `agent-memory/store/agent-memory-layout.ts`; back: `agent-memory/services/memory-explorer-source-service.ts` → `memory-sync/{hub,shared}` | The scanner needs folders, not the layout: give it the folders | Fail (AR-005) |
| An edge back against a spine | No | - | - | Pass |
| A lower-level module depending on a feature | No | - | - | Pass |
| A boundary bypass | No | - | - | Pass |
| A hidden dependency | Yes | `MemoryHomeRule` as a process instance; its collaborator is not named | See AR-006 | Fail (AR-006) |
| An unused or a missing edge | Yes | Edges the file mapping needs and the graph does not list | See AR-006 | Fail (AR-006) |

Claims about imports: "`application-storage` imports nothing of `agent-memory`": `Pass` as a direct import; through others it does (`application-bundles` → `application-packages` → `services` → `agent-memory`). "No cycle": `Fail`.

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `MemoryHomes.*` | Pass | Pass | Pass | Low | Pass |
| `MemoryHomeRule.placeNewRun`, `.homeOfDefinition` | Pass | Pass | Pass | Low | Pass |
| `AgentSemanticMemory.*` | Pass | Pass | Pass | Low | Pass |
| `MemorySearch.search…`, `SearchScope` | Pass | Pass | Pass | Low | Pass |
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

Derived consumers of the changed structure listed with a decision for each: two are missing, `context-files` and `remote-collaboration`; counted in AR-001 and AR-002.

Each domain word keeps one meaning: `Pass`

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `memory-homes.ts`, `memory-home-rule.ts`, `definition-folder-name.ts`, `application-of-definition.ts` | Pass | Pass | Pass | Pass | - |
| Modified files in the mapping | Pass | Pass | N/A | Pass | The files of AR-001 and AR-002 are to be added |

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

`Fail`. My walk differs from the design's in these rows:

| Walk | Design | This Review |
| --- | --- | --- |
| UC-006, open and resume a run with attachments | Pass | Fail: AR-001 |
| UC-002, the run gets a file from another node | Not walked | Fail: AR-002 |
| UC-007, the user retries an old migration after the move | Not walked | Fail: AR-003 |
| UC-007, shortened folder name; and the next attempt after an interruption | Pass | Fail: AR-004 |
| Dependencies | Pass | Fail: AR-005, AR-006 |

All other rows hold.

## Material Premise Validation

### `MP-001`: a user-started run of an application's agent receives a file from another node

- Related approved requirement: REQ-005; UC-002
- Initiating basis kind: `User`
- Trigger: the user starts an application's agent from the Agents page and asks it to involve a shared agent of a paired node, which sends a file back
- Support evidence: Agents page; `@` and delegation of a run without an application binding
- Forward path: the run has no application binding → `standaloneRootCollaboratorPortFor` gives `isApplicationBound: false` (`standalone-agent-run-root/services/standalone-root-collaborators.ts:31`; a Team: `team-run-collaborators.ts:26`, `applicationBinding !== null`) → the policy offers every shared agent and team (`collaborator-candidate-policy.ts:114`) → the peer's reply with files → `standalone-root-message-delivery.ts:172` or `team-run-message-delivery.ts:147` → `ReceivedFiles.planFor`
- Consequence: `planFor` throws, because the run's folder is not under `<data>/memory`
- Reachability: `Reachable`
- Proportionate response: AR-002

### `MP-002`: an old index migration runs again after the application runs have moved

- Related approved requirement: REQ-005, REQ-007; UC-007
- Initiating basis kind: `User`
- Trigger: Settings shows a migration that finished with warnings and offers Retry; the user wants the warnings gone
- Support evidence: `autobyteus-web/components/settings/ServerMigrationsManager.vue:69-79`; the runner's rule (`app-data-migration-runner.ts:180`: `ANYTIME` and not `SUCCEEDED` can be retried). The investigation notes record "some with warnings" on a real installation, without saying which
- Forward path: Retry → `runMigration` → `20260521_team_run_history_index_v2` or `20260521_run_history_index_v2` (neither sets a policy, so both are `ANYTIME`) → the index is written again
- Consequence: rows of application runs are dropped
- Reachability: `Reachable`
- Proportionate response: AR-003

### `MP-003`: a shortened definition folder that no run record in the platform's home explains

- Related approved requirement: REQ-007, AC-011; UC-007
- Initiating basis kind: `User`
- Trigger: the user removed a locally imported application before short folder names existed (so it has no row in record A; this shape was seen in real data) and deleted its runs from history. Another locally imported application is still there
- Support evidence: Remove keeps the data; run history offers Delete; deleting a run does not delete semantic memory
- Forward path: first start → step 5 → no equal name among the records → the guess by prefix
- Consequence: see AR-004
- Reachability: `Reachable`. A second way, an attempt that ended after the runs had moved, is the design's own interrupted case (Design Walk) and is not needed for the finding
- Proportionate response: AR-004

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

The structure is good: one lookup, one rule, one migration behind one capability, scope inside the queries. It fails on two consumers that the search for folder names could not find, on two holes in the migration, and on the dependency graph. Each fix is small and changes no decision.

## Findings

All findings: type `Design Impact`, scope status `Within Approved Scope`, required update changes approved behavior: `No`, recommended recipient: Solution Designer.

### AR-001: attachments of application runs cannot be opened, and the agent does not get them

- Severity and category: `High`, category 11 (Design Walk)
- Protects: REQ-005, AC-008, AC-011; UC-006, UC-002
- Problem: an attached file is accepted only when it lies inside the one memory folder. A run in an application's home fails this check. The page gets "not found" for the file, and the file is silently left out of what the agent receives.
- Evidence: `context-files/services/context-file-path-validation.ts:7-11` (`startsWith(root)` with the memory folder as root); called with `layout.getMemoryRootDirPath()` in `context-file-read-service.ts:41` (→ `null`) and `context-file-local-path-resolver.ts:146` (`catch` → `null`). `context-files` is not in the file mapping. The search in the design's Risks looks for the names `agents`, `agent_teams`, `agent_orgs` and cannot find it.
- Required update:
  - Add the `context-files` files. The caller first gets the run's folder from its owner, then checks that the file lies in it, or in the home that `MemoryHomes.ofPath` answers. The link protection stays as it is.
  - Extend the Risks search to checks against the memory folder: `getMemoryRootDirPath`, `path.relative(memoryDir`, `startsWith(` with the memory folder, `inside(`. My search found these callers in current code: the two above, `received-files.ts:170` (AR-002), and `memory-search.ts:119`, `semantic-memory-search.ts:72` and `run-folder-discovery.ts:150,234`, which the design already changes.
  - Add a test: an attachment of a moved run and of a new application run opens on the page and reaches the agent.
- Why proportionate: two call sites and one test; the needed interface is already planned.

### AR-002: a user-started run of an application's agent can work with other nodes, but cannot receive their files

- Severity and category: `High`, category 1 (Use Cases And Behavior Basis)
- Protects: REQ-005, REQ-002; UC-002
- Material premise: `MP-001`
- Problem: the requirements reject "an application run delegates to a platform agent" because "the collaborator policy refuses both". The policy refuses only runs with an application **binding**. A UC-002 run has none, so it can involve shared agents, also on another node. When such an agent sends a file, `planFor` throws, since the run's folder is outside `<data>/memory`. Today this works.
- Evidence: `remote-collaboration/inbound/received-files.ts:170`; constructed with the memory folder in `compositions/remote-files-composition.ts:29`; callers `agent-team-execution/domain/root-team-run.ts:167`, `team-run-message-delivery.ts:147`, `standalone-agent-run-root/domain/standalone-agent-run-root.ts:147`, `standalone-root-message-delivery.ts:172`.
- Required update:
  - Correct the rejected scenario: only bound runs are refused. State the case for UC-002: the delegated run of a platform definition is a new run with its own home, the platform's, by REQ-002 as approved.
  - Add `received-files.ts` and its composition: the agent's folder must lie in a home (`MemoryHomes.ofPath`), then the file is placed inside that folder as today.
  - Walk the case and add a test.
- Why proportionate: one check; the behavior is the approved rule applied.

### AR-003: retrying an old index migration removes application runs from the history

- Severity and category: `High`, category 2 (Data Contract And Persisted Data)
- Protects: REQ-005, REQ-007, AC-008; UC-006, UC-007
- Material premise: `MP-002`
- Problem: D-7 says no earlier migration can meet a run in an application's home. The prerequisites order only the first run. A migration that finished with warnings can be run again from Settings at any time. Both index migrations then drop every row whose folder is not under `memory/agent_teams` or `memory/agents`, so all application runs disappear from the run history. I found nothing at startup that adds them again; only a manual repair script does, and not for Agent runs.
- Evidence: `app-data-migrations/migrations/team-run-history-index-v2/existing-team-row-repair.ts:82-85`; `migrations/run-history-index-v2/run-history-index-v2-migration.ts:308-317`; `app-data-migration-runner.ts:180`; `tests/…/app-data-migration-runner.test.ts:225-300` (a warned `ANYTIME` migration can be retried).
- Required update: decide in the design how a second run of a prerequisite stays harmless, name the owner, and correct D-7. Look at every `run-folders` predecessor that can be retried, and record the result in the classification. Two possible shapes:
  - these two migrations keep a row whose run they do not find, when it is in an application's home, as a same-ID correction (guideline, "Correcting a released migration"; a retry runs the corrected code);
  - the runner refuses to run a migration again once a migration that requires it has succeeded. This takes the Retry away from the Settings page for such entries, so if you choose it, say so to the user.
  - Add a test: move, retry, all rows still there.
- Why proportionate: two writers are affected; the others I read only list the platform's folder.

### AR-004: a shortened definition folder can be given to the wrong application, or stay behind for good

- Severity and category: `High`, category 2 (Data Contract And Persisted Data)
- Protects: REQ-007, AC-011 ("a semantic folder no application can be found for stays in place with a warning"); UC-007
- Material premise: `MP-003`
- Problem: two holes in step 5.
  1. *The prefix is a guess.* A shortened name keeps 120 bytes. `team-local-agent%3Abundle-team__` takes 32; the other 88 are hex, that is 44 characters of `<package ID>`. A locally imported application's package ID is `application-local:` and its encoded path (`application-packages/utils/application-package-root-summary.ts:43`), so the prefix often ends inside the path, before the application's ID. All local applications beside each other then start alike. When only one of them is in record A, "the one application whose definition IDs can start like the name" is that one, also when the folder belongs to a removed one. Its knowledge is then in the wrong application and found by the wrong agents, and it is not found when its own application is added again. The migration guideline, section 2, says to stop where an answer needs a guessed identity.
  2. *The proof is lost on the next attempt.* Steps 1 and 2 read only the runs still in the platform's home. After an attempt that moved the runs but not all definition folders, the records that prove the owner are in the application homes and are not read. The folder falls to the guess, or stays with a warning, and that result is final.
- Required update:
  1. Accept only proof: an equal folder name computed from a known definition ID. Sources: run records, and, if you want to find more, the definition IDs of installed applications, given to the migration through a port. Without proof the folder stays, with a warning, as AC-011 says.
  2. Collect the definition IDs also from the runs that are already in the application homes.
  3. Fixtures: two local applications with a common path, one of them removed and without a row; an attempt that ended between runs and definition folders.
- Why proportionate: it removes a rule and widens one listing.

### AR-005: Memory Sync and agent memory would import each other

- Severity and category: `Medium`, category 6 (Dependency Graph)
- Protects: REQ-006; UC-009. DESIGN.md and Principle 11
- Problem: `local-memory-export-scanner.ts → agent-memory/store/agent-memory-layout.ts` closes a new direct cycle. Today only `agent-memory` imports `memory-sync` (`services/memory-explorer-source-service.ts`, five imports); `memory-sync` imports nothing of `agent-memory`. The walk's "No cycle" does not hold.
- Ownership cause: the scanner owns which files are sent. It needs only a list of folders for each of its two kinds. Which folders exist is `agent-memory`'s decision.
- Required update: the scanner takes its folders as input, with a type of its own (it has a small `AppConfigLike` for this today). The composition root, which knows both, asks the layout at each scan (homes can appear while the node runs) and passes the answer in. `memory-sync` starts the scan and calls that input; nothing calls back into it. Remove the edge from Dependency Rules.
- Why proportionate: one constructor argument.

### AR-006: the planned graph is not complete, and the rule's own collaborator is not said

- Severity and category: `Medium`, category 6 (Dependency Graph)
- Protects: REQ-001, REQ-002; UC-001 to UC-003, UC-012. Principles 11 and 13
- Problem: the graph cannot be checked after implementation, and one decision is left open.
  1. *Missing edges* that the file mapping needs: `agent-semantic-memory.ts` → `memory-home-rule.ts`; `memory-home-rule.ts` → `application-memory-capability.ts`; `startup/app-data-capability-readiness.ts` → the same capability; `application-bundles/utils/application-of-definition.ts` → `agent-team-definition/utils/team-local-definition-id.ts`; `agent-definition-service.ts` → `application-of-definition.ts`; the migration registry's port for `memoryHomesChanged` and who wires it; and those that AR-001, AR-002 and AR-005 change.
  2. *Record A.* `MemoryHomeRule` is a process instance and needs an `ApplicationFolderStore`. That store needs the global state store, and both are built today in `build-application-platform-runtime.ts:113` and `standalone-application-configuration.ts:149`. The design does not say whether the rule builds its own or gets that one, who sets it in each host, and what happens before it is set. The reason given for a process instance is a file's line count, which is not one of Principle 13's.
  3. *The indirect way back.* `agent-memory → application-storage` and `→ application-bundles` are new. Both already reach `agent-memory` through `application-packages → services`. The design states only the direct fact.
- Required update: list every edge with its user; name who builds the rule and its store in both hosts, when, and that a missing one fails loudly. For the third point, either give the rule its answer from the composition root ("folder of this application"), or keep the edges and record the way back and the reason.
- Why proportionate: a table and one wiring decision; without it the implementation would decide it.

### AR-007: `runs.record` is not described in the data contract

- Severity and category: `Low`, category 2 (Data Contract And Persisted Data)
- Protects: REQ-005
- Problem: section 6 names the column but not its content. It is JSON that also holds `runKey` and the run's absolute `memoryDir` (`memory-search/domain/memory-search-models.ts:8`). The rule in section 8, "The folder says which home; no field repeats it", reads as if this did not exist.
- Required update: name the content of `record`, and say that it is derived and made again by the index pass after a move. No code changes.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 7 | AR-002 |
| 2 | `Data Contract And Persisted Data` | 7 | AR-003, AR-004, AR-007 |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 8 | AR-005, AR-006 |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 7 | AR-001 |

Overall: 9.0 / 10. Pass bar: 9.5 in every category.

## Classification

`Design Impact`

## Recommended Recipient

Solution Designer

## Residual Risks

- After an attempt that failed in between, the capability is off while a semantic folder may already have moved. New application runs then start with an empty folder in the platform's home until the next successful start, which merges both. "The node and applications work as before" is not exactly true for that time. No change asked.
- An Antigravity run started before the move keeps the old folder in its prompt (accepted in the design).
- The move of a real installation is not verified by anyone before the release; the design says so.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 to MP-003 are reachable)
- Score: overall 9.0 / 10; category 1: 7 (AR-002); category 2: 7 (AR-003, AR-004, AR-007); category 6: 8 (AR-005, AR-006); category 11: 7 (AR-001)
- Notes: `data-contract.md` (SR-004) is part of this result
