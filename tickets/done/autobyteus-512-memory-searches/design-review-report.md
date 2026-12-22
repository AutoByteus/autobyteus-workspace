# Design Review Report: one search for semantic and episodic memory (autobyteus-512)

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-005, approved by Ryan 2026-12-22)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at `9ea2d28123`
- Supplemental Task Artifacts Reviewed: `tool-description.txt`, `evidence/contract-walk/`, `evidence/lessons-matching/`, `evidence/owner-names/`, `evidence/EXP-04/` to `EXP-06/`
- Relevant Solution Revision IDs: SR-003, SR-004, SR-005
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: SR-005, changed intended behavior after ARCH-REV-002: every agent's semantic memory is searched, and each result names its owner
- Prior Review Round Reviewed: 2 (ARCH-REV-002, Pass)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: source at `9ea2d28123` (SR-004 built); base `4f85e08da4`

This round reviews the changed half. The episodic group, `memory_type`, sections, snippets, headings and coverage texts are unchanged and carried from ARCH-REV-002.

Code paths below are under `autobyteus-server-ts/src/`.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`.
- Classification rationale reviewed: a new tool result for every agent on every runtime, and one agent's notes become findable by every other. Correct.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The design's user approval is `Obtained` for SR-005, with Ryan's words quoted.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes. One tool, two labelled groups, every agent's and the global documents by match alone, each with its owner, past work unchanged, an optional `memory_type`.
- Relevant existing behavior and evidence confirmed: tool contract and manifest, both entry forms, `MemorySearch`, `MemorySearchService`, pipeline, `EmbeddingIndex` and its indexing job, `AgentSemanticMemory` and `AgentMemoryLayout`, `AgentDefinitionService` with its providers for shared, team, org and application agents, and the SR-004 code.
- Scope guardrail confirmed: yes. Ryan lifted "no expanding access" for semantic documents; the privacy rule (#497) stays out of scope
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code opened: O-1 to O-3 hold. `getAgentDefinitionById` resolves shared, team, org and application IDs; the definition list reads nested agents of teams only, so it leaves out an Org's.

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass. One shipped text becomes untrue | Confirmed | AR-006 |
| UC-003 | Preserved | Pass | Pass | Pass | Confirmed | None |
| UC-004 | New | Pass | Pass | Pass | Confirmed | None |
| UC-005 | Passing through | Pass | Pass | Pass. The page fetches `note` but shows it nowhere, so its new words are not visible | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Complete? | Consistent? | Status And Approval Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `tool-description.txt` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/contract-walk/` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/lessons-matching/`, `evidence/owner-names/`, `EXP-01` to `EXP-06` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | `Behavior Change` | None |
| Root cause explicit and backed | Pass | E-1, E-3: the search found the journals; the agent was not told to open them | None |
| Refactor decision explicit | Pass | Three extractions and one rename | None |
| Decision supported by the design | Pass | File mapping and sequence step 1 | None |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader? | Identities And Lifecycle Explicit? | Flows Walked, Examples? | Checked Against Real Dependencies? | Layers Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Tool input | Pass | Pass | Pass | Pass | Pass | Pass |
| `semantic` group | Pass; `owner` has a rule for every kind of folder | Pass; `owner` is looked up at each search, never stored | Pass: agent, team, org, shortened name, deleted, unreadable | Pass | Pass | Pass |
| `episodic` group | Pass | Pass | Pass | Pass | Pass | Pass |
| Vector items, one collection for all folders | Pass | Pass: path inside the memory folder and hash of the searchable text | Pass; a deleted folder leaves the collection | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient? | Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Embedding store (derived) | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | One new collection. The per-folder collections of SR-004 were never released |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative? | Facade Vs Owner? | Naming? | One Owner Per Node, In Order? | Off-Spine Off Main Line? | Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Bounded local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 | Bounded local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `MemorySearch` | Pass | Pass | Pass | Pass | Takes a query only |
| `AgentSemanticMemory` | Pass | Pass | Pass | Pass | Composes, lists and names the ID of a folder; the rule stays in `AgentMemoryLayout` |
| `EmbeddingIndex` | Pass | Pass | Pass | Pass | |
| Privacy (QR-001, REQ-008) | Pass | Pass | Pass | Pass | Only Markdown inside the semantic folders; links skipped; snippets and headings masked. Reach approved by Ryan |

## Existing Capability / Subsystem Reuse Verdict

| Need | Existing Area Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| An agent's name, team, org | Pass | Pass | Pass | Pass | `AgentDefinitionService`, by ID. The Memory page's name map holds no team and misses an Org's agents, so it is rightly not reused |
| Who is asking | Pass | Pass | N/A | Pass | Not needed any more; only the run ID, as before the ticket |
| Meaning search | Pass | Pass | N/A | Pass | `search` with `activeModelOnDisk`, as Project Task search uses them |
| Text index for documents | Pass | Pass | Pass | Pass | Reading at each search is measured (S-1) |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Snippet, alternation | `memory-search/search/memory-search-service.ts` (`toMatch`, `interleave`), semantic search | One owner | Pass | None |
| Markdown heading | `agent-execution/prompt/markdown-heading-containment.ts:1-40`, document sections | One owner | Pass | None |
| Definition ID to folder name and back | `agent-memory/store/agent-memory-layout.ts:63`, `MemoryOwners` | One owner | Pass | None |
| Cutting text at 2,000 characters | `memory-search/index/journal-chunker.ts`, document sections | Separate | Pass | Entries with days against headings: different input |

## Dependency Graph Verdict

Module graph of the current code: `scripts/module-cycles/check.mjs`, type-only imports included, run in a scratch clone of `9ea2d28123` with SR-005's planned imports added and `asking-agent.ts` removed.

- Against the SR-004 build: exit 0, no new reciprocal folder pair, no group enlarged. The new edges `memory-search -> agent-definition/services` and `memory-search/semantic -> agent-definition/services` lie inside a cyclic folder group that already holds both sides.
- Against `4f85e08da4`: exit 0, no new pair; `memory-search/semantic` joins its parent's group, as in ARCH-REV-002.

The checker lists these for a recorded disposition. Accepted: the edge is a step of DS-002, and the definition service never imports `MemorySearch` back.

The planned graph is explicit: `Pass`

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Checker result above | N/A | Pass |
| An edge pointing back against a spine | No | `memory-owners -> agent-definition-service` is a step of DS-002; the edge to `AgentRunManager` is removed | N/A | Pass |
| A lower module depending on a feature | No | `memory-search -> agent-execution`, `agent-tools` forbidden | N/A | Pass |
| A boundary bypass | No | | N/A | Pass |
| A hidden dependency | No | `MemorySearch` takes the definition service as an optional function, by default the process instance, called at a search | N/A | Pass |
| An unused or a missing edge | No | The edges to the masker, the result types and the heading rule are listed | N/A | Pass |

Claims about imports: O-3 `Pass`. My own walk with the TypeScript parser: 179 files are reachable from the definition service by value imports, of `memory-search` only `settings/memory-search-settings.ts`. With type-only and dynamic imports, `memory-search.ts` and `semantic/` are still not reachable.

## Interface Boundary Verdict

| Interface | Subject? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `AgentSemanticMemory.agentFolders()`, `definitionIdOf(folder)` | Pass | Pass | Pass | Low | Pass |
| `MemoryOwners.ownerOf(folder)` | Pass | Pass | Pass | Low | Pass |
| `searchSemanticMemory(query)` | Pass | Pass | Pass | Low | Pass |
| `searchEpisodicMemory(query, {limit?, askingRunId?})` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `MemoryOwners` decides the text and what stands there when the definition is gone.

## Subsystem / Capability-Area Allocation Verdict

| Area | Clear? | Decision Sound? | Right Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-tools/memory` | Pass | Pass | Pass | Pass | |
| `memory-search/semantic` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Structure | Need Evaluated? | File Choice? | Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Snippet, alternation, headings | Pass | Pass | Pass | Pass | `utils/` fits the heading rule: two unrelated areas use it |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | Redundancy Removed? | Overlap Controlled? | Core / Variant? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Lesson result | Pass | Pass | Pass | N/A | Pass | |

Derived consumers listed: `Pass`. Vocabulary: `Pass`; `semantic` and `episodic` match the prompt and the glossary.

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All rows of the design's mapping, and What SR-005 changes in the code | Pass | Pass | Pass | Pass | One text file is missing: AR-006 |

## Subsystem / Folder / File Placement Verdict

| Path | Clear? | Matches Boundary? | Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `memory-search/semantic/` | Pass | Pass | Low | Pass | Beside `search/` |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Flat result, `MemorySearch.search`, private snippet, alternation and heading rules | Pass | Pass | Pass | Pass | Done in SR-004 |
| `asking-agent.ts`, `scope`, the per-folder collections and their merge | Pass | Pass | Pass | Pass | Listed in What SR-005 changes in the code |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Kept? | Clean Cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Tool result and method name | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic? | Seams Explicit? | Cleanup? | Verdict |
| --- | --- | --- | --- | --- |
| SR-005, from the current branch | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Bad Shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool results | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass`. Walked for the changed half: a document of a standalone, a team, an Org and an application team agent; a shortened folder name; a deleted and an unreadable definition; a new agent without a folder; a folder deleted; two agents searching at the same time. For the last one: `EmbeddingIndex.search` syncs the collection and takes its vectors in one synchronous step, so each call only gets matches from its own items, although all agents now share one collection. The designer's result file shows all checks passing; I read it and did not run it again.

## Material Premise Validation

### MP-001 — A semantic folder's meaning index is partly built when an agent searches

- Related requirement: REQ-007 ("matching by words only is said")
- Relevant use case: UC-002
- Initiating basis kind: `System`
- Independent trigger: an agent writes or edits a document in its own or the global semantic folder, as its prompt asks it to
- Support evidence: agents write these folders during their work; all agents share the global one
- Forward path: document saved -> nothing indexes it on writing -> the next `search_memory` syncs the collection -> the changed section is pending, the others have vectors -> `EmbeddingIndex.search` answers `preparing/indexing` together with meaning matches (`embeddings/embedding-index.ts`, `query` and `readinessOf`)
- Lifecycle preconditions and consequence: every first search after an edit. In SR-003 the statement about how documents were matched was wrong or missing; SR-004 states the covered share
- Reachability: `Reachable`
- Review consequence: AR-001 and AR-002, both resolved in SR-004

### MP-002 — A semantic folder whose definition is gone, unreadable, or whose name cannot be read back

- Related requirement: REQ-002, AC-002
- Relevant use case: UC-002
- Initiating basis kind: `System` and `User`
- Independent trigger: the user deletes an agent; an application's team agent runs
- Support evidence: the system never deletes a semantic folder (`agent-memory/services/agent-semantic-memory.ts`); application team IDs hold the bundle path in hex and exceed the file name limit (`agent-memory-layout.ts:61`); this node has a folder without a definition (O-1)
- Forward path: the folder stays or is created under its shortened name -> every search lists it -> its document matches -> `ownerOf` finds no definition by ID, or has no ID
- Lifecycle preconditions and consequence: normal use; without a rule the result would have no owner or the search would fail
- Reachability: `Reachable`
- Review consequence: the ID fallback and the list lookup are justified

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`: the behavior basis is confirmed, every category is at least `9.5`, and no mechanism rests on an unsupported premise. The changed half is ready for implementation. One `Low` finding is fixed in passing.

## Findings

### AR-006 — A shipped text says nobody else reads the Model Router's notes

- Severity: `Low`. Category 9.
- Protects: REQ-002, DEC-009 (UC-002)
- Problem: `built-in-agents/templates/model-router/agent.md:16` tells the Model Router about its knowledge file in its semantic memory: "no one else reads it". With SR-005 every agent can find and read it, so the statement is false. The design's change list names tests, docs and glossary, not this template.
- Required update: remove "; no one else reads it" from the sentence and add the file to the change list. The template is copied to the node at each start, so nothing else is needed.
- Checked: I searched the server's source and docs, the web docs and texts, and the glossary for similar statements and found no other.

AR-001 to AR-005 stay resolved.

## Review Scorecard

| # | Category | Score | Open finding IDs | Basis |
| --- | --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | None | SR-005 approval quoted; checked again |
| 2 | `Data Contract And Persisted Data` | 10 | None | `owner` rule and item identity checked |
| 3 | `Data-Flow Spines` | 10 | None | DS-002 checked again |
| 4 | `Boundary Encapsulation` | 10 | None | checked again |
| 5 | `Ownership Overlap And Reuse` | 10 | None | checked again |
| 6 | `Dependency Graph` | 10 | None | checker and import walk run again |
| 7 | `Interface Boundaries` | 10 | None | checked again |
| 8 | `Shared Structures` | 10 | None | carried from ARCH-REV-002 |
| 9 | `Owner-To-File Mapping` | 9.5 | AR-006 | lowered: one file missing |
| 10 | `Removal And Legacy` | 10 | None | checked again |
| 11 | `Design Walk` | 10 | None | changed half walked again |

Overall: `9.95 / 10`

## Classification

AR-006 is non-blocking; no failure classification.

## Recommended Recipient

`/implementation_engineer`; `/solution_designer` for information.

## Residual Risks

- **For implementation:** `agentFolders()` lists every direct subfolder, whoever made it. `decodeURIComponent` throws on a name such as `100%`. `ownerOf` is "never an error", so let such a name fall back to the folder name, like a shortened one.
- A shortened folder name of an Org's agent would show the folder name instead of the agent's name, because the list leaves Orgs out. It needs an encoded ID over 255 bytes; folder names made in the app are plain ASCII, so it would take about 200 characters of names; not worth code.
- **For validation:** AC-007's live run opens a document in another agent's folder, which is outside the folders a run is prepared with. Journals of other runs already lie outside them too. I did not check how each runtime's approval treats it.
- The description was tested on one scenario, one model and a stub. A fitting lesson can still keep an agent from the journal in other work.
- After the user switches the embedding model, the next semantic search loads the new model, and the old model's vectors are deleted, journal cards included (known since ARCH-REV-001).
- The module-cycle checker lists items for a disposition; the accepted reasons are under Dependency Graph Verdict.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.95/10`; category 9 at `9.5` (AR-006)
- Notes: AC-007's live run with the real tool, the final description and another agent's fitting lesson is still to be done in validation.
