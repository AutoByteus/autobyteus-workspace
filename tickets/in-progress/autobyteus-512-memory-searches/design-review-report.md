# Design Review Report: one search for semantic and episodic memory (autobyteus-512)

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-004; approved behavior unchanged since SR-003)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at `c1a0d743b4`
- Supplemental Task Artifacts Reviewed: `tool-description.txt`, `evidence/contract-walk/`, `evidence/lessons-matching/`, `evidence/EXP-03/new-description.txt`
- Relevant Solution Revision IDs: SR-003, SR-004
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-004, the answer to ARCH-REV-001
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: source at `4f85e08da4` (no product code changed since); `evidence/architecture-review/`

Code paths below are under `autobyteus-server-ts/src/`.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`.
- Classification rationale reviewed: a new tool result for every agent on every runtime, and a privacy boundary. Correct.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The design's user approval is `Obtained`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes. One tool, two labelled groups, own and global documents only, past work unchanged, an optional `memory_type`.
- Relevant existing behavior and evidence confirmed: tool contract and manifest, both entry forms, `MemorySearch`, `MemorySearchService`, pipeline, `EmbeddingIndex` and its indexing job, `AgentSemanticMemory`, `AgentRunManager` and its activation registry.
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code opened: A-1 to A-7, C-9 and the new W-3 hold.

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass | Confirmed | None |
| UC-003 | Preserved | Pass | Pass | Pass | Confirmed | None |
| UC-004 | New | Pass | Pass | Pass | Confirmed | None |
| UC-005 | Passing through | Pass | Pass | Pass. The page fetches `note` but shows it nowhere, so its new words are not visible | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Complete? | Consistent? | Status And Approval Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `tool-description.txt` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/contract-walk/` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/lessons-matching/`, `EXP-01` to `EXP-03` | Pass | Pass | Pass | Pass | Pass | None |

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
| `semantic` group | Pass; `coverage` has one text per state | Pass | Pass, partly built included | Pass | Pass | Pass |
| `episodic` group | Pass | Pass | Pass | Pass | Pass | Pass |
| Vector items of a semantic folder | Pass | Pass: path and hash of the searchable text; equal sections are one item | Pass, an edited document included | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient? | Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Embedding store (derived) | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | New collections only; the journal index is not touched |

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
| `MemorySearch` | Pass | Pass | Pass | Pass | Takes an agent definition, never a folder |
| `AgentSemanticMemory` | Pass | Pass | Pass | Pass | The only composer of folder paths |
| `EmbeddingIndex` | Pass | Pass | Pass | Pass | |
| Privacy (REQ-002, QR-001) | Pass | Pass | Pass | Pass | Two folders, links skipped, the asking run given by the server in both entry forms. The agent cannot name another agent |

## Existing Capability / Subsystem Reuse Verdict

| Need | Existing Area Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Who is asking | Pass | Pass | Pass | Pass | Searched "asking/calling/caller agent", `getActiveRun(…).config`, `agentDefinitionId` in `agent-tools`: no existing owner. The MCP session's owner has no definition ID |
| Meaning search | Pass | Pass | N/A | Pass | `search` with `activeModelOnDisk`, as Project Task search uses them |
| Text index for documents | Pass | Pass | Pass | Pass | Reading at each search is measured (S-1) |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Snippet, alternation | `memory-search/search/memory-search-service.ts` (`toMatch`, `interleave`), semantic search | One owner | Pass | None |
| Markdown heading | `agent-execution/prompt/markdown-heading-containment.ts:1-40`, document sections | One owner | Pass | None |
| Cutting text at 2,000 characters | `memory-search/index/journal-chunker.ts`, document sections | Separate | Pass | Entries with days against headings: different input |

## Dependency Graph Verdict

Module graph of the current code: `scripts/module-cycles/check.mjs`, type-only imports included, base `c1a0d743b4` (source identical to `4f85e08da4`), run again in round 2 with SR-004's planned imports added in a scratch clone. No new reciprocal folder pair (exit 0) and no new file cycle. `agent-tools/memory` and `agent-execution/services` were already in one cyclic folder group; the new edge lies inside it and follows the spine. `memory-search/semantic` joins the group its parent is in. The checker will list both for a recorded disposition: accepted, for these reasons.

The planned graph is explicit: `Pass`

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Checker result above | N/A | Pass |
| An edge pointing back against a spine | No | `asking-agent -> agent-run-manager` is a step of DS-001 | N/A | Pass |
| A lower module depending on a feature | No | `memory-search -> agent-execution`, `agent-tools` forbidden | N/A | Pass |
| A boundary bypass | No | | N/A | Pass |
| A hidden dependency | No | `AgentRunManager.getInstance()` is typed, set before any run exists, and throws when absent | N/A | Pass |
| An unused or a missing edge | No | The edges to the masker, the result types and the heading rule are listed | N/A | Pass |

Claims about imports: A-3 (no file cycle through the manager; only the contract file is reachable from it): `Pass`

## Interface Boundary Verdict

| Interface | Subject? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `askingAgentOf(runId)` | Pass | Pass | Pass | Low | Pass |
| `searchSemanticMemory(query, agentDefinitionId)` | Pass | Pass | Pass | Low | Pass |
| `searchEpisodicMemory(query, {limit?, askingRunId?})` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `askingAgentOf` turns a run into an agent identity and refuses an inactive run.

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
| All rows of the design's mapping | Pass | Pass | Pass | Pass | |

## Subsystem / Folder / File Placement Verdict

| Path | Clear? | Matches Boundary? | Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `memory-search/semantic/` | Pass | Pass | Low | Pass | Beside `search/` |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Flat result, `MemorySearch.search`, private snippet, alternation and heading rules | Pass | Pass | Pass | Pass | No dead code found in the touched files |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Kept? | Clean Cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Tool result and method name | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic? | Seams Explicit? | Cleanup? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1 to 4 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Bad Shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool results | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass`. Walked: both groups found; no index; no model; a model that fails to load; a new agent; one folder ready and the other not; a document edited just before; two equal sections; a key in a heading; one memory only; every refusal. Each rule has an owner in `SemanticMemorySearch` or the manifest.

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

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`: the behavior basis is confirmed, every category is at least `9.5`, and no mechanism rests on an unsupported premise. The design is ready for implementation.

## Findings

None open. AR-001 to AR-005 are resolved; the evidence is in `architecture-review-revision-record.md`, ARCH-REV-002.

## Review Scorecard

| # | Category | Score | Open finding IDs | Basis |
| --- | --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | None | raised: AR-005 resolved |
| 2 | `Data Contract And Persisted Data` | 10 | None | raised: AR-002 resolved |
| 3 | `Data-Flow Spines` | 10 | None | carried from ARCH-REV-001 |
| 4 | `Boundary Encapsulation` | 10 | None | carried from ARCH-REV-001 |
| 5 | `Ownership Overlap And Reuse` | 10 | None | carried from ARCH-REV-001 |
| 6 | `Dependency Graph` | 10 | None | raised: AR-004 resolved |
| 7 | `Interface Boundaries` | 10 | None | carried from ARCH-REV-001 |
| 8 | `Shared Structures` | 10 | None | carried from ARCH-REV-001 |
| 9 | `Owner-To-File Mapping` | 10 | None | carried from ARCH-REV-001 |
| 10 | `Removal And Legacy` | 10 | None | carried from ARCH-REV-001 |
| 11 | `Design Walk` | 10 | None | raised: AR-001, AR-003 resolved |

Overall: `10 / 10`

## Classification

N/A: no open finding.

## Recommended Recipient

`/implementation_engineer`; `/solution_designer` for information.

## Residual Risks

- After the user switches the embedding model, the next semantic search loads the new model, and the embedding layer then deletes the old model's vectors, journal cards included. Project Task search already does this today. Journal cards are embedded again in the background, without the user, if the user switches back.
- The description was tested with the parameter named `memory`, on one scenario and one model. The design says so, and AC-007's live run covers the final text.
- The module-cycle checker will list two items for a disposition; the accepted reasons are under Dependency Graph Verdict.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10/10`; no category below `10`
- Notes: AC-007's live run with the real tool and the final description is still to be done in validation.
