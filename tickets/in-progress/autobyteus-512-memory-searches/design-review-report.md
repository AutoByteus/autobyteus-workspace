# Design Review Report: one search for semantic and episodic memory (autobyteus-512)

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-003, with `memory_type` from `fa2f5b4ccc`)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at `fa2f5b4ccc`
- Supplemental Task Artifacts Reviewed: `tool-description.txt`, `evidence/contract-walk/`, `evidence/lessons-matching/`, `evidence/EXP-03/new-description.txt`
- Relevant Solution Revision IDs: SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: handoff from the Solution Designer, 2026-12-22, and its rename message during the review
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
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
- Statements about existing code opened: A-1 to A-7 and C-9 hold. One claim about the new design does not: "After that only changed parts are done again" (AR-002).

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass; rules missing (AR-001 to AR-004) | Confirmed | See findings |
| UC-003 | Preserved | Pass | Pass | Pass | Confirmed | None |
| UC-004 | New | Pass | Pass | Pass | Confirmed | None |
| UC-005 | Passing through | Pass | Pass | Pass. The page fetches `note` but shows it nowhere, so its new words are not visible | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Complete? | Consistent? | Status And Approval Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `tool-description.txt` | Pass | Fail | Pass | Pass | Fail | AR-005: the text to build from, but in no supplement inventory |
| `evidence/contract-walk/` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/lessons-matching/`, `EXP-01` to `EXP-03` | Pass | Pass | Pass | Fail | Pass | AR-003: the measured rule has parts the design does not state |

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
| `semantic` group | Pass, except `coverage` (AR-001) | Pass | Pass | Pass | Pass | Pass here; AR-001 is scored in category 11 |
| `episodic` group | Pass | Pass | Pass | Pass | Pass | Pass |
| Vector items of a semantic folder | Pass | Fail: the item's ID is not stated, and the identity given (file and lines) breaks the design's own update claim | Fail: no walk edits a document | Fail | Pass | Fail (AR-002) |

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

Module graph of the current code: `scripts/module-cycles/check.mjs`, type-only imports included, base `fa2f5b4ccc` (source identical to `4f85e08da4`), with the planned imports added in a scratch clone. No new reciprocal folder pair (exit 0) and no new file cycle. `agent-tools/memory` and `agent-execution/services` were already in one cyclic folder group; the new edge lies inside it and follows the spine. `memory-search/semantic` joins the group its parent is in. The checker will list both for a recorded disposition: accepted, for these reasons.

The planned graph is explicit: `Fail` (AR-004)

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Checker result above | N/A | Pass |
| An edge pointing back against a spine | No | `asking-agent -> agent-run-manager` is a step of DS-001 | N/A | Pass |
| A lower module depending on a feature | No | `memory-search -> agent-execution`, `agent-tools` forbidden | N/A | Pass |
| A boundary bypass | No | | N/A | Pass |
| A hidden dependency | No | `AgentRunManager.getInstance()` is typed, set before any run exists, and throws when absent | N/A | Pass |
| An unused or a missing edge | Yes: missing edges | `memory-search/semantic` may import only `search/{snippet,alternate}`, but a heading must be masked | AR-004 | Fail |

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
| Tool results | Yes | Pass | Pass | Pass | No example of a partly built meaning index (AR-001) |

## Design Walk Verdict

`Fail`. Walked: both groups found; no index; no model; a new agent; one memory only; every refusal; an agent that has just changed a document. The last one fails: no rule says what `coverage` reports (AR-001), and the vectors of unchanged sections are lost (AR-002). The matching rule that was measured is only partly in the design (AR-003).

## Material Premise Validation

### MP-001 — A semantic folder's meaning index is partly built when an agent searches

- Related requirement: REQ-007 ("matching by words only is said")
- Relevant use case: UC-002
- Initiating basis kind: `System`
- Independent trigger: an agent writes or edits a document in its own or the global semantic folder, as its prompt asks it to
- Support evidence: agents write these folders during their work; all agents share the global one
- Forward path: document saved -> nothing indexes it on writing -> the next `search_memory` syncs the collection -> the changed section is pending, the others have vectors -> `EmbeddingIndex.search` answers `preparing/indexing` together with meaning matches (`embeddings/embedding-index.ts`, `query` and `readinessOf`)
- Lifecycle preconditions and consequence: every first search after an edit. The result's statement about how documents were matched is wrong or missing
- Reachability: `Reachable`
- Review consequence: AR-001, AR-002

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`: three categories are below `9.5`. The structure is sound: ownership, boundaries, privacy and placement pass. What is missing are rules of the semantic search that the prototypes contain and the design does not state, or states in a way that does not hold.

## Findings

### AR-001 — `semantic.coverage` has no rule for a partly built meaning index or a failed model

- Type: `Design Impact`. Severity: `Medium`, category 11
- Protects: REQ-007, AC-008, UC-002. Scope: `Within Approved Scope`. Changes approved behavior: No
- Problem: the contract says `coverage` is present "only when lessons were matched by words only". Three supported states have no rule:
  1. The own folder is ready and the global one is not, or the reverse.
  2. One section changed and the others have vectors. Meaning matches are returned.
  3. The model is on disk but failed to load. `activeModelOnDisk()` answers false for this too (`embedding-index.ts`), so "the embedding model is not downloaded" would be false.
- Evidence: MP-001. `evidence/contract-walk/walk.mjs` says "matched by words only" whenever either folder is not ready, also when it returns meaning matches. In my probe a search with 40 of 41 sections ready was `preparing` and returned 20 meaning matches. Indexing starts only at a search, so this happens on the first search after every edit to either folder.
- Required update: write the rule that maps the state of both collections to the text or to nothing: not downloaded, failed (with its reason), loading, nothing built, partly built, ready. Add one example for "partly built". The episodic group already decides the same question: a few pending items after a live update say nothing (`memory-search.ts`, `coverage`).
- Proportionate: a small table in the contract; no new mechanism.

### AR-002 — The identity of a vector item is not stated, and file plus lines loses the vectors of unchanged sections

- Type: `Design Impact`. Severity: `Medium`, category 2
- Protects: REQ-007, UC-002. Scope: `Within Approved Scope`. Changes approved behavior: No
- Problem: the contract stores one item per section but does not say what its ID is. The only identity it gives is "its file and lines", and both prototypes use `file#line`. The embedding index removes every ID that is absent from the new set. One line added near the top therefore gives every later section a new ID, and all of them are embedded again. Until that ends they cannot be found by meaning. This contradicts Key Tradeoffs: "After that only changed parts are done again".
- Evidence: `embeddings/collection-indexing-job.ts`, `sync` and `remove`. `evidence/architecture-review/result.txt`: a section added at the top of a 40-section document embeds 41 of 41 again and returns 0 meaning matches; with IDs that do not depend on position, 1 of 41 and 20 matches. At the design's 0.3 s per section that is about 12 seconds against 0.3.
- Required update: state the item's ID, chosen so that it does not change when other parts of the document move, and what happens with two equal sections in one file. Keep lines as something the search reads from the document, not as identity. Add the walk "a document was edited".
- Proportionate: one line in the contract and a different key; no new state.

### AR-003 — Parts of the measured matching rule are missing from the design

- Type: `Design Impact`. Severity: `Medium`, category 11
- Protects: REQ-002, REQ-003, UC-002. Scope: `Within Approved Scope`. Changes approved behavior: No
- Problem: L-1 to L-3 justify the matching, but they measured a rule with parts that DS-002 does not state. An implementer who follows the design builds a different search, and the evidence no longer covers it. The missing parts:
  1. The document's file name is searched, both by words and in the embedded text.
  2. A section with only a heading is left out.
  3. The meaning matches of the two folders are merged by similarity into one list before the alternation. The relevance rule runs per folder.
- Evidence: `evidence/lessons-matching/contract-probe.mjs` and `contract-walk/walk.mjs` (`name(s)`, the section filter, the sort by `score`). None of the three is in `design-spec.md`.
- Required update: state the three rules in DS-002 with their owner, or drop one deliberately and measure again.
- Proportionate: three sentences.

### AR-004 — Masking a heading has no owner, and the planned graph does not allow it

- Type: `Design Impact`. Severity: `Medium`, category 6
- Protects: REQ-008, AC-009, UC-002. Scope: `Within Approved Scope`. Changes approved behavior: No
- Problem: REQ-008 requires secrets masked in headings. The contract mentions masking only for `.snippet`, and no owner masks `.heading`. The Dependency Rules let `memory-search/semantic` import only `search/{snippet,alternate}` from `search/`, so it cannot reach `search/secret-masker.ts`. Built as written, a key in a heading reaches the agent. AC-009 checks only snippets and would not notice.
- Evidence: `design-spec.md`, § 2 What it gets back and § Dependency Rules. Both prototypes do mask the heading.
- Required update: say that `.heading` is masked and who does it, and add the edge it needs. In the same table add the two other planned edges that are missing: `memory-search/semantic -> memory-search/domain` and `agent-execution/prompt/markdown-heading-containment -> utils/markdown-headings`. Have the test for AC-009 plant a key in a heading too.
- Proportionate: one contract line and three edges.

### AR-005 — `tool-description.txt` is in no supplement inventory

- Type: `Design Impact`. Severity: `Low`, category 1
- Protects: REQ-006. Scope: `Within Approved Scope`. Changes approved behavior: No
- Problem: implementation takes the description from this file, yet the inventories in the requirements doc and the investigation notes do not list it, and the design spec says "Behavior-defining supplements: none".
- Required update: list it with its purpose and approval.

Recommended recipient for all: `/solution_designer`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-005 |
| 2 | `Data Contract And Persisted Data` | 8 | AR-002 |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 8 | AR-004 |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 8 | AR-001, AR-003 |

Overall: `9.4 / 10`

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- After the user switches the embedding model, the next semantic search loads the new model, and the embedding layer then deletes the old model's vectors, journal cards included. Project Task search already does this today. Journal cards are embedded again in the background, without the user, if the user switches back.
- The description was tested with the parameter named `memory`, on one scenario and one model. The design says so, and AC-007's live run covers the final text.
- The module-cycle checker will list two items for a disposition; the accepted reasons are under Dependency Graph Verdict.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall `9.4/10`; category 1: 9.5 (AR-005); 2: 8 (AR-002); 6: 8 (AR-004); 11: 8 (AR-001, AR-003)
- Notes: the rename to `memory_type` (`fa2f5b4ccc`) is reviewed and has no finding.
