# Code Review Report: one search for semantic and episodic memory (autobyteus-512)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc: `requirements-doc.md` (SR-005, approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-005)
- Supplemental Task Artifacts: `tool-description.txt`, `evidence/implementation/`
- Relevant Solution Revision IDs: SR-005 (on SR-004)
- Design Review Report / Architecture Review Revision Record: `design-review-report.md`, `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-002
- API/E2E Revision Record: `api-e2e-revision-record.md` (API-REV-001; it judged SR-004)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 2
- Review Scope: `Full Re-Audit`. SR-005 changes the result shape, whose documents are read, and the semantic spine. The episodic half and the extractions are carried from CRR-001 where the diff shows them unchanged
- Trigger: implementation handoff IR-002
- Prior Review Round Reviewed: 1 (CRR-001, Pass, on SR-004)
- Latest Authoritative Round: 2
- Delivery and failure fields: N/A

Paths are under `autobyteus-server-ts/src/` unless said otherwise. Reviewed commit: `646aa02867` (last code or test commit `dd39e06de2`); this round starts after `95ca176655`; base `4f85e08da4`.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`.
- Selected route: `Implementation Review`
- Independent source review required: `Yes`
- Classification evidence or correction required: none. Every agent can now find every other agent's notes.

## Review Scope

- Changed implementation reviewed: the 11 source files of this round, the seven changed or new test files, the four module docs and `GLOSSARY.md`.
- Unchanged code read because the change relies on it: `AgentDefinitionService` lookups by ID and by list, `EmbeddingIndex` and `CollectionIndexingJob`, the folder name rule, `document-sections.ts`.
- Exclusions: untracked `dist/`. AC-007's live run and the live runtimes belong to API/E2E.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. Ryan's words for every agent's memory and for `owner` are quoted in the requirements
- Design's use cases and production paths verified against the code: yes
- Design review report and round confirmed: ARCH-REV-003, round 3, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none beyond SR-005
- Remaining material ambiguity: none

| UC ID | Status | Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | Both entry forms -> `agent-tools/memory/memory-tool-manifest.ts:51-58`: both searches start together, `semantic` comes first. Only the asking run's ID is used, for past work |
| UC-002 | Confirmed | `memory-search/memory-search.ts:74` -> `memory-search/semantic/semantic-memory-search.ts:53`: every folder (`:67`), words, meaning in one collection (`:89`), alternated, one section per document, five at most, then `owner` (`:98`) |
| UC-003 | Confirmed | `memory-search/memory-search.ts:79` onward is unchanged; IMP-17 shows no difference in search, pipeline, store, index and journal code, so IMP-02 still holds |
| UC-004 | Confirmed | `memory-tool-manifest.ts:54-57`; an unknown value is refused (`memory-tool-contract.ts:52-54`) |
| UC-005 | Confirmed | No GraphQL or web file changed in this round |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Initiator | Goal Or Event | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, UC-002 | System | An agent | Starts a job or looks up a rule | `search_memory` | Normal | As above | Two groups; each lesson says whose it is | Requirements E-1 to E-5, REQ-002 | Supported Normal Scenario | Use |
| S-2 | REQ-002, AC-002 | System | An agent | A matching document belongs to an agent that is gone, unreadable, or has a shortened folder name | `search_memory` | Edge | `memory-owners.ts:28-48` | The ID, or the folder name; no failure | MP-002, O-1 | Supported Explicit Edge Scenario | Use |
| S-3 | REQ-007 | System | An agent | Searches with no model, a loading model, or while documents are being embedded | `search_memory` | Normal | `semantic-memory-search.ts:86-93` | Found by words, and said | REQ-007, MP-001 | Supported Normal Scenario | Use |
| S-4 | QR-001 | Contract | An agent | Must get nothing from outside the semantic folders | `search_memory` | Normal | `agentFolders()` and `readDocumentSections` | Only Markdown inside them, links not followed, secrets masked | QR-001 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

C-1 to C-7 are round 1's. C-1 and C-5 no longer apply: `asking-agent.ts` is gone. C-6 is fixed. C-3, C-4 and C-7 stand as decided. C-2 is judged again because its condition changed.

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-2 | `EmbeddingIndex.search` returns at most 20 sections. That limit now covers every agent's documents together, so a few long documents could push others out | S-1 | A query many sections match | `embeddings/embedding-index.ts:77,406` | Probe B: the limit cut the list in 3 of 16 queries, and the five results were the same without it in all 16 | Reject | - | No result changes on this node's real folders |
| C-8 | A search could be slow while about 1,500 sections are embedded for the first time | S-3 | The first searches after the update | The query waits behind an embedding batch | Probe A: 50-379 ms during the four minutes, 47-69 ms after | Reject | - | Small |
| C-9 | An unreadable shared or team agent gives its ID without `MEMORY_OWNER_DEFINITION_UNREADABLE` in the log | S-2 | A broken `agent-config.json` | The lookup returns null and does not throw (`agent-definition/services/agent-definition-service.ts:245-246`) | Read | Reject | - | AC-002 asks for the ID, and it is given. The definition store already keeps the problem as a load issue; a second log line would add nothing |
| C-10 | `agentFolders()` throws when `semantic/` exists but cannot be listed, so the whole call fails | S-1 | Permissions of the node's own folder | `agent-memory/services/agent-semantic-memory.ts:50` | Read | Reject | - | No supported event takes the server's rights to its own memory folder. The error would be shown, not hidden |

**Probes, run by this review.** The branch's built `MemorySearch` and `EmbeddingIndex` with the real default model (`granite-embedding-small-english-r2`), on a temporary copy of this node's semantic folders (1,523 sections), now deleted. Definitions were a stub, so names were not tested. No note text was printed.

- Probe A: the first search answered in 67 ms by words. The meaning index was complete after 244 s, and `coverage` went from "not ready yet" through "covers N of 1523" to absent.
- Probe B: 16 queries, each with the 20-section limit and without it.

These are not API/E2E results.

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's path | 1 | Pass | Table above. `owner` traced for global, standalone, team, org, org team, application, application team with a shortened name, gone, unreadable, and a folder name that does not decode (`memory-owners.ts:28-48`). `coverage` traced for ready, partly indexed, loading, not on disk and failed | None |
| Matches behavior-defining supplements | 1 | Pass | The description equals `tool-description.txt` (compared by script, 1,921 characters) | None |
| Data contract followed | 2 | Pass | `owner`, `file`, `lines`, `heading`, `snippet`. Item ID is the path inside the memory folder and the text's hash (`semantic-memory-search.ts:77`), so equal documents of two agents stay two | None |
| Persisted-data decision followed | 2 | Pass | One new collection, `semantic-memory`; nothing else stored; no folder created | None |
| Reusable owned structures | 2 | Pass | None added; snippet, alternation and headings still have one file each | None |
| Shared-structure tightness | 2 | Pass | `owner` is one text with one meaning; `scope` is gone | None |
| Data-flow spine preserved | 3 | Pass | DS-002 in the designed order; DS-001, DS-003 and DS-005 as before | None |
| Off-spine concern clarity | 3 | Pass | Names are looked up only for the results returned | None |
| Task design health assessment preserved | 4 | Pass | No further refactor, as decided | None |
| Ownership boundaries | 4 | Pass | The folder name rule and its way back are in one file (`agent-memory-layout.ts`); only `AgentSemanticMemory` lists and names folders; names come from `AgentDefinitionService` | None |
| Capability reuse | 4 | Pass | Existing definition lookups and embedding search | None |
| Repeated coordination | 4 | Pass | None | None |
| No duplication | 4 | Pass | None | None |
| Empty indirection | 4 | Pass | `MemoryOwners` decides the text and the fallback | None |
| Authoritative Boundary Rule | 4 | Pass | Nothing outside imports `semantic/`. `SemanticMemorySearch` uses `memoryDir` only to name items, not to build folder paths | None |
| Dependency graph | 5 | Pass | IMP-12 (repository checker, base to branch, type imports included): 0 new reciprocal pairs. New edges `memory-search -> agent-definition/services` and `memory-search/semantic -> agent-definition/{services,domain}` follow DS-002 inside an existing group. The first two are rows of the design's Dependency Rules; the third is a type-only import of what those lookups return. I accept them. The edge to `agent-execution` is gone | None |
| Visible dependencies | 5 | Pass | The definition service is an optional constructor argument and is asked at a search. The architecture test that lists such lookups names the file with its reason | None |
| Interface clarity | 6 | Pass | `searchSemanticMemory(query)`; no identity is needed | None |
| Separation of concerns | 7 | Pass | Owner names have their own small file | None |
| File placement and layout | 7 | Pass | As the design's mapping; four files in `semantic/` | None |
| Naming | 8 | Pass | `owner`, `agentFolders`, `definitionIdOf` say what they give | None |
| Patch-on-patch control | 9 | Pass | The two-folder merge was removed, not kept beside the new path | None |
| Test scenarios and assertions | 11 | Pass | AC-002 uses the real definition service with files on disk for every kind of agent; QR-001 watches real folder reads; AC-008 checks that no folder is created | None |
| Fixtures and helpers | 11 | Pass | Existing disk-definition helper, fake model and harness reused | None |
| No stale tests | 11 | Pass | Tests that said another agent's document is never found now say the opposite | None |
| The two E2E files changed after CRR-002 | 11 | Pass | Exact lists stay for the scripted agent; each of eight documents is found by its own word with its owner (MR-03); for a real model all planted documents must be there with their owners | None |
| Plan: tests outside the picked groups | 11 | Pass | One, found by the suite and added to the plan: the definition-lookup guard in `others` | None |
| Plan: placement, names and catalog | 11 | Pass | `memory-owners.test.ts` in the `memory` group folder; IMP-14 `check:test-catalog` OK | None |
| API/E2E readiness | 11 | Pass | IMP-15: 15 passed through a real server | None |

I checked IMP-10 to IMP-17 against the code and did not rerun them. After IMP-11 only the guard test changed, and it was rerun. The reds left are FU-001 and FU-003; both are outside this change.

The target branch changed no definition, memory search or embedding file since the base. `GLOSSARY.md` changed on both sides and merges clean (`git merge-tree`).

## Source File Size And Structure Audit

Non-empty lines after the change; delta of this round.

| Source File | After | Delta | `>500` | `>220` Delta | SoC | Placement | Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-memory/services/agent-semantic-memory.ts` | 100 | +22/-1 | Pass | Pass | Pass | Pass | None |
| `agent-memory/store/agent-memory-layout.ts` | 176 | +18/-0 | Pass | Pass | Pass | Pass | None |
| `agent-tools/memory/asking-agent.ts` | removed | -11 | Pass | Pass | Pass | Pass | None |
| `agent-tools/memory/memory-tool-contract.ts` | 51 | +5/-4 | Pass | Pass | Pass | Pass | None |
| `agent-tools/memory/memory-tool-manifest.ts` | 66 | +3/-5 | Pass | Pass | Pass | Pass | None |
| `built-in-agents/templates/model-router/agent.md` | 12 | +1/-1 | Pass | Pass | Pass | Pass | None |
| `memory-search/domain/memory-search-models.ts` | 125 | +2/-2 | Pass | Pass | Pass | Pass | None |
| `memory-search/memory-search.ts` | 165 | +10/-4 | Pass | Pass | Pass | Pass | None |
| `memory-search/semantic/document-sections.ts` | 108 | +1/-1 | Pass | Pass | Pass | Pass | None |
| `memory-search/semantic/memory-owners.ts` | 46 | +51/-0 | Pass | Pass | Pass | Pass | None |
| `memory-search/semantic/semantic-memory-search.ts` | 95 | +53/-57 | Pass | Pass | Pass | Pass | None |

The other changed source files of the branch are as CRR-001 measured them.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | No `scope` beside `owner` |
| No legacy old-behavior retention | Pass | The per-folder collections were never released, so nothing cleans them up |
| Dead code removed in touched files | Pass | No hits for `askingAgentOf`, `semantic-memory-global` |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change: `memory_search.md`, `agent_memory.md`, `agent_tools.md`, `embeddings.md`, `GLOSSARY.md`. I checked them against the code.
- I searched source, docs and web texts for statements that only the owner can read its notes, or that the search covers own and global only. None is left. The prompt's "It belongs to you" stays true.

## Additional Material Premise Validation

- Upstream MP-001, MP-002: `Confirmed`.
- New or reclassified: None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | None |
| 2 | `Data Contract And Data-Model Tightness` | 10 | None |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | None |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | None |
| 5 | `Dependency Graph And Direction` | 10 | None |
| 6 | `API / Interface / Query / Command Clarity` | 10 | None |
| 7 | `Separation Of Concerns And File Placement` | 10 | None |
| 8 | `Naming Quality And Local Readability` | 10 | None |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | None |
| 10 | `Cleanup Completeness` | 10 | None |
| 11 | `Tests And API/E2E Readiness` | 10 | None |

Overall: `10 / 10`

## Findings

None open. CR-001 is resolved because `asking-agent.ts` is removed. CR-002 is resolved because the constant is no longer exported (`memory-search/semantic/document-sections.ts:6`).

## Follow-ups

- Follow-ups this review added: None
- FU-002 stands. FU-001 and FU-003 are correctly outside this ticket and already Tasks.

## Classification

N/A: the review passes.

## Recommended Recipient

`/api_e2e_engineer`; `/implementation_engineer` for information.

## Residual Risks

- AC-007 is open with the real tool: a fresh agent must open the earlier journal although another agent's lesson already fits. A stub showed 8 of 8.
- That run opens a file in another agent's folder. I did not check how each runtime's approval treats it.
- AC-010 is open on the real runtimes; only scripted AGY has run with `owner`. Owner names with real definitions and the real model together are not run either.
- On this node the first search starts about four minutes of background embedding, once.
- After a model switch the old model's vectors are deleted at the next semantic search (accepted).
- One result per document (REQ-003, approved): an agent whose lessons are in one long file shows one section per search.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10/10`; no category below `10`
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
