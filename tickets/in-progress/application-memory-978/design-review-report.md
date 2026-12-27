# Design Review Report

Paths are under `autobyteus-server-ts/src/` unless they say otherwise. `TF` is the ticket folder.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-008: one sentence added under Data Continuity And Acceptable Loss)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001 to SR-008)
- Reviewed Design Spec: `design-spec.md` (SR-008)
- Supplemental Task Artifacts Reviewed: `data-contract.md` (9.1 is new), `prototype/memory-homes-prototype.patch`, `follow-ups.md`, `docs/design-cases.md` (case 37)
- Downstream artifacts reviewed: `code-review-report.md` (CRR-001), `evidence/CRR-001-pinned-media-after-the-move.txt`, `implementation-handoff.md`
- Relevant Solution Revision IDs: SR-006, SR-007 (autobyteus-204 is merged), SR-008 (answers CRR-001)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: the code review failed with a `Design Impact` (CR-001); SR-008 changes the migration
- Prior Review Round Reviewed: 2
- Latest Authoritative Round: 3
- Current-State Evidence Basis: branch `codex/autobyteus-978-application-memory` at `3477e9e52e`, which holds the built change and autobyteus-204. No test was run in this review; the evidence is from reading the code that writes and reads the files of a run folder. Verdicts on parts SR-008 does not touch are carried from `ARCH-REV-002`.

**What the earlier rounds missed.** Rounds 1 and 2 accepted "attachments are relative to the run folder" without tracing it. It was wrong, and the module's document already said so (`docs/modules/agent_memory.md:138`). In this round every file of a run folder was followed to its writer.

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
- Statements about existing code, opened at their lines: hold. The false one, "attachments are relative to the run folder", is gone

| UC ID | UC Status | Design Alignment With Approved Intent | Trigger And Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-002, UC-013 | Changed; passing through | Pass | Pass | Pass | Confirmed | - |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-004, UC-005 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-006 | Passing through | Pass, with one limit to complete (AR-010) | Pass | Pass | Confirmed | - |
| UC-007 | New | Pass | Pass | Pass | Confirmed | - |
| UC-008 to UC-011 | Passing through | Pass; UC-009 needs one sentence (AR-011) | Pass | Pass | Confirmed | - |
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
| Path fields of a moved run (`data-contract.md` 9.1) | Pass | Pass | Pass | Pass | Pass | Pass: agrees with the design's table; see Stored Paths below |
| `run_metadata.json.memoryDir` | Pass | Pass | Pass | Pass | Pass | Pass — deviation recorded, reason holds (D-3) |
| Team run tree, work journal | Pass | Pass | Pass | Pass | Pass | Pass |
| Semantic, global semantic, episodic | Pass | Pass | Pass | Pass | Pass | Pass |
| Search index | Pass: `record` described as a derived copy | Pass | Pass | Pass | Pass | Pass |
| Record A | Pass | Pass | Pass | Pass | Pass | Pass |

D-3 in detail: `AgentRunMetadataStore` is the one reader and writer, so replacing the stored value on read and on write reaches every caller. That makes the argument `storedMemoryDir` a second source for the same fact; it goes (CR-002). The frozen readers that refuse a file without the field are real. Keeping the field is right.

## Persisted-Data Transition Verdict

| Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety Complete? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Application run folders | Migration Required | Pass | Pass: one read and one rename | Pass | Pass | - |
| Paths inside the moved files (step 7) | Migration Required | Pass | Pass: only files that hold an old path are written | Pass | Pass | AR-011 (Low) |
| Semantic and episodic folders | Migration Required | Pass | Pass | Pass | Pass | Proof only for a shortened name |
| Search index, embeddings, catalogs | Rebuild | Pass | Pass | N/A | Pass | - |
| Record A | One added row for a removed application | Pass | Pass | Pass | Pass | Harmless to `application-platform-state-store.ts:25` |

One migration that waits for the earlier run-folder migrations, with one capability, is the right shape. After autobyteus-204 only two of those are left; both are `requiredOnStartup` and `STARTUP_ONLY`, so D-8 and FU-002 have ended with the migrations they were about.

### Stored Paths: is one missing?

I listed every file name the code writes into a run folder and followed each to its writer.

| File | What the writer stores | Table of the design |
| --- | --- | --- |
| `working_context_snapshot.json` | Only `image_urls`, `audio_urls`, `video_urls` name files (`working-context-snapshot-serializer.ts`, `Message.toDict`); provenance holds ranges, not paths | Complete |
| `raw_traces_*.jsonl`, `raw_traces_archive/` | `media`, `file_attachments[].uri` (`raw-trace-item.ts`, `raw-trace-attachments.ts`); all else is what was said | Complete |
| `communication_messages_*`, `team_communication_messages_*` | `referenceFiles`; `counterpart` is an address and a node ID (`message-log.ts`, `encodeLine`) | Complete |
| `file_changes.json` | `entries[].path`; the entry ID is built from it at each read | Complete |
| `published_artifacts.json` | `path` in `summaries` and `revisions`; the content is opened by `snapshotRelativePath` | Kept, right: the ID holds the path |
| `run_metadata.json`, the team tree, the history lists | `memoryDir` (not read), `workspaceRootPath` | Right. A workspace is not a memory folder; the node refuses to run in an agent's knowledge folder |
| `agy-project/` | `manifest.json`: the workspace, relative skill paths, a hash of the agent text; `mcp_config.json` is written at each start; `agent.md` names the knowledge folders | Kept; see AR-010 |
| Manifests, `seen_*.json`, `conversation_account.json`, `stopped_turn_failure.json`, `compaction_lineage.jsonl` | No path into the memory folder | Right |

Outside the run folder: the stores of `restart-resume`, `application-orchestration`, `remote-collaboration`, `projects` and `file-shares` keep no run folder path of their own; a Task holds only what someone attached to it (an accepted limit of the design). The search index and the catalogs are rebuilt.

**Result: no stored path is missing.**

### The rule that finds moved folders

- *Run folders.* A run made in an application's home was never in `memory/`, so no text can name its supposed old folder. The rule is harmless there.
- *Definition folders.* Step 7 runs after step 6. An owned definition that moved is no longer in the platform's home; one that could not move still is, and its paths stay as they are until the next attempt. A shared platform agent has its folder in both homes, so its platform paths stay. All right.
- *Stopped in between.* Step 7 looks at the application homes and remembers nothing, so the next attempt finishes it. In the meantime pinned pictures are kept, because cleaning up compares the last two path parts (`working-context-snapshot-store.ts`, `pinnedFileNameOf`).
- *Other readers of the changed files.* The archive manifests hold no size or hash of the trace files. A changed trace file gets a new size, so the search index reads it again. Memory Sync does the same: AR-011.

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
| Correct the paths of moved files | Pass | Pass | Pass | Pass | No current code rewrites them. The snapshot store's match by the last two parts keeps files, it does not open them; the rejection holds |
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

SR-008 adds no module edge: `stored-run-paths.ts` lies in the migration's folder and only the migration calls it. The built change was measured again after the merge of autobyteus-204 (`implementation-handoff.md`, IMP-09, IMP-10): 61 pairs before and after, none new. That is now the number to compare with.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Adds Or Extends It? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | New module edges: `startup → agent-memory` and `app-data-migrations → agent-memory`; `agent-memory` imports neither. All other edges in the table exist at the base. No new mutual pair | - | Pass |
| An edge back against a spine | No | - | - | Pass |
| A lower-level module depending on a feature | No | `agent-memory` gets two functions, no import of `application-storage` or `application-bundles` | - | Pass |
| A boundary bypass | No | - | - | Pass |
| A hidden dependency | The rule and the Memory Sync folders are bound for the process | Bound after `applyCapabilityReadiness` and before the server is built, in both hosts (`server-runtime.ts:195`, `start-standalone-application-host.ts:158`); reading them unbound throws; the bound functions call no user of theirs | Same pattern as `bindProcessFileShares` | Pass — deviation recorded, reason holds |
| An unused or a missing edge | No | - | - | Pass |

Claims about imports ("Module Edge" column, "`agent-memory` imports `memory-sync`; not the other way", "no new pair"): `Pass`.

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
| `stored-run-paths.ts` (step 7) | Pass | Pass | N/A | Pass | One subject; the migration calls it once |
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
| `storedMemoryDir` of `getStandaloneLocation` (CR-002) | Pass | Pass | Pass | Pass | Four callers pass it: `collaboration-composition.ts:388`, `failed-turn-continuation-composition.ts:31`, `run-failure-facts.ts:26`, `application-conversation-runs.ts:59`. All are in the mapping |

## Legacy / Backward-Compatibility Verdict

| Area | Dual Path Exists? | Clean Cut Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Capability off | No | Pass | Pass | The same code with the platform's home |
| Old paths, links, fallback reads | No | Pass | Pass | Rejection log. Correcting the fields once is right: a reader that also tries the old place would stay for ever |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| The five steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Create, scope, list; stored structures | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Pass`. Walked again with the code in this round:

| Walk | Result |
| --- | --- |
| UC-006, a native conversation with a picture goes on after the update | Pass: step 7 gives the snapshot the new path → restore → the request reads the file. The bytes are the same, so signed reasoning is not affected |
| The same, history from v1.5.14 (picture in `context_files/`) | Pass: any path that goes on from the old run folder is corrected, not only `working_context_media/` |
| UC-006, open an attached, a changed, a published file | Pass |
| UC-013, open a file another node sent before the move | Pass |
| UC-006, a Team member's files | Pass: they lie under the Team's run folder |
| UC-007, stopped after the renames; a write error in one run | Pass: finished by the next start, capability off until then |
| UC-006, go on on Claude, Codex, ACP | Pass: the instructions are composed again at each start and name the new folders |
| UC-006, go on on Grok Build and Antigravity | Pass with a limit: the conversation keeps the instructions it began with (AR-010) |
| UC-009, a sync scan after the move | Pass; the corrected files are uploaded once more (AR-011) |

The other walks are carried from `ARCH-REV-002`.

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

### `MP-CR-001` (from the code review): a run folder holds absolute paths into itself

- Related approved requirement: REQ-005, REQ-007; UC-006, UC-007, UC-013
- Initiating basis kind: `Operational`, then `User`
- Trigger: the first start after the update; then the user goes on in a conversation with a picture
- Reachability: `Reachable`; confirmed at `memory-manager-working-context-controller.ts:67-127` and `working-context-snapshot-store.ts`, `pinMedia`
- Response: resolved in SR-008 (D-9, step 7)

### `MP-004`: an old conversation on Grok Build or Antigravity is still told the old knowledge folder

- Related approved requirement: REQ-003; UC-006
- Initiating basis kind: `User`
- Trigger: the user goes on in a conversation of an application's agent that began before the update, on one of these two runtimes
- Support evidence: `docs/custom-application-development.md:611` ("take instructions only when a conversation begins"); `agy-agent-run-backend-factory.ts`, `restoreBackend` ("Restore retains the immutable main-agent text"); the text names the folder (`carpenter-prompt-sections.ts`)
- Forward path: resume → old instructions → the agent opens or writes its knowledge at `<data>/memory/semantic/<name>` → the folder is made again there; the migration has succeeded and does not run again
- Consequence: what that conversation learns from then on lies in the platform's folder. The application's new runs do not read it, and the platform's search finds it. Nothing old is lost
- Reachability: `Reachable`, for such old conversations only
- Response: an accepted limit of the design (Risks). It is a known rule of both runtimes, not made by this ticket. Its description is incomplete: AR-010

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

SR-008 answers the code review's finding. No stored path is missing from the table, and the rule that finds moved folders from disk holds in every case I could construct from normal use. Three `Low` findings remain; all three are about what the documents say. Implementation can fix them in passing.

## Findings

All: type `Design Impact`, scope status `Within Approved Scope`, changes approved behavior: `No`, not blocking.

### AR-010: the limit for old conversations names one runtime of two, and not what follows from it

- Severity and category: `Low`, category 1 (Use Cases And Behavior Basis)
- Protects: REQ-003; UC-006
- Premise: `MP-004`
- Problem: Risks says that an old Antigravity run "still names the old folder". The same holds for Grok Build. Neither place says what follows: knowledge such a conversation writes from then on lands in the platform's folder, where the application's new runs do not read it. The requirements' list of accepted things does not have it, so the user would not learn of it.
- Required update: in Risks name both runtimes and the consequence; add one line under "Accepted" in the requirements; add it to the release notes line (start a new conversation to use the new folder). No code change is asked: rewriting the instructions of a running conversation is a different change, and Grok Build would not take it.
- Recipient: Solution Designer or implementation, in passing

### AR-011: step 7 makes Memory Sync upload the corrected files once more

- Severity and category: `Low`, category 2 (Data Contract And Persisted Data)
- Protects: UC-009, AC-010
- Problem: the requirements say "with no second upload of moved runs". A file counts as unchanged when its size and time are equal (`memory-file-change-planner.ts`). Step 7 keeps the time, but a corrected file is longer, so it is uploaded once more. That is right: the copy gets the corrected file, and its place there is the same. Only the documents still promise otherwise, and a test written from them would fail.
- Required update: say in step 7 (and in UC-009) that only files with a corrected path are uploaded again, once; let the sync test expect exactly that.
- Recipient: implementation, in passing

### AR-009: small leftovers of the revisions (still open)

- Severity and category: `Low`, category 11 (Design Walk)
- Protects: AC-011 (the fixtures)
- Problem: the places of round 2 were corrected, but SR-008 made one of them wrong again: checklist, point 3, says "F-1 to F-12; each has a fixture"; it is F-1 to F-18. The file mapping, step 4 of the sequence and the tests in Guidance still list D-8 work that SR-007 ended. The document says that SR-007 is right where they differ, so nothing wrong would be built.
- Required update: correct them when the documents are touched next.
- Recipient: implementation or Solution Designer, in passing

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-010 |
| 2 | `Data Contract And Persisted Data` | 9.5 | AR-011 |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 9.5 | AR-009 |

Overall: 9.9 / 10. Pass bar: 9.5 in every category. Categories 3 to 5, 7 and 8 are carried from `ARCH-REV-002`; 6, 9 and 10 were looked at again for SR-008.

## Classification

N/A (`Pass`)

## Recommended Recipient

Implementation Engineer; the Solution Designer is informed.

## Residual Risks

- Delivery must take `personal` at `097c173c09` or newer before the merge.
- For the implementation of step 7: on Windows a path inside JSON has doubled backslashes. The check "does this file name the old folder at all" must see both forms, or a file is skipped without a word.
- When all runs of an agent with a very long ID were deleted, its semantic folder stays in the platform's home with a warning. Stated in the design; AC-011 allows it.
- After an attempt that failed in between, a new application run can start with an empty semantic folder in the platform's home until the next successful start, which joins both. If both folders hold a document of the same name, the older one is renamed `-2`, and an old "changed file" entry then opens the newer one. Not worth more machinery.
- An old path in the text of a conversation, and a platform run's message that names a file in an application run's folder, stay as they are (accepted, in the requirements and the design).
- `homeOfDefinition` can add the application's row in record A when the Agents page shows its agent. Harmless.
- The move of a real installation is not verified by anyone before the release; the design says so.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9 / 10; category 1: 9.5 (AR-010); category 2: 9.5 (AR-011); category 11: 9.5 (AR-009)
- Notes: round 3; CR-001 is answered by the design, CR-002 is in its Removal Plan; AR-008 is resolved
