# Code Review Report: one search for semantic and episodic memory (autobyteus-512)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc: `requirements-doc.md` (SR-003, approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-004)
- Supplemental Task Artifacts: `tool-description.txt`, `evidence/lessons-matching/`, `evidence/implementation/`
- Relevant Solution Revision IDs: SR-003, SR-004
- Design Review Report / Architecture Review Revision Record: `design-review-report.md`, `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: implementation handoff IR-001
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- API/E2E, delivery and failure fields: N/A

Paths are under `autobyteus-server-ts/src/` unless said otherwise. Reviewed commit: `a173ee3647` (last code or test commit `c4a51296db`), base `4f85e08da4`.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`.
- Selected route: `Implementation Review`
- Independent source review required: `Yes`
- Classification evidence or correction required: none. A new tool result for every agent, on a privacy boundary.

## Review Scope

- Changed implementation reviewed: all 16 changed source files, the four changed or new test files, the docs and `GLOSSARY.md`.
- Unchanged code read because the change relies on it: `EmbeddingIndex` and `CollectionIndexingJob`, `AgentSemanticMemory` and its layout, the text rule, the secret masker, both tool entry forms, `AgentRunManager.getActiveRun` and its registry, the native backend factory.
- Exclusions: the untracked `dist/` folders. API/E2E coverage and AC-007's live run belong to the next stage.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes
- Design's use cases and production paths verified against the code: yes
- Design review report and round confirmed: ARCH-REV-002, round 2, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none
- Remaining material ambiguity: none

| UC ID | Status | Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `memory-native-tools.ts:23` or `memory-tools-mcp-adapter-provider.ts:13` -> `memory-tool-manifest.ts:52-60`: both searches start together, and the result holds `semantic`, then `episodic`. If one fails, the call fails with its message, as designed |
| UC-002 | Confirmed | `asking-agent.ts:8` -> `memory-search.ts:68` -> `semantic-memory-search.ts:68-84`: two folders, words, meaning, alternated, one section per document, five at most |
| UC-003 | Confirmed | `memory-search.ts:73`; `memory-search-service.ts:98,158` use the extracted rules. IMP-02 shows 15 queries identical apart from the note's words |
| UC-004 | Confirmed | `memory-tool-contract.ts:51-55`, `memory-tool-manifest.ts:57-58`: the other search is not called |
| UC-005 | Confirmed | `api/graphql/types/memory-search.ts:184`. The page's store takes `wordsNotFound`, not `note` (`autobyteus-web/stores/memorySearchStore.ts:204-213`) |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Initiator | Goal Or Event | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, UC-002 | System | An agent | Starts a job or looks up a rule | `search_memory` | Normal | As above | Two groups | Requirements E-1 to E-5 | Supported Normal Scenario | Use |
| S-2 | REQ-002, QR-001 | Contract | An agent | Must not reach another agent's documents | `search_memory` | Normal | run ID set by the server -> definition ID -> two folders | Nothing of others, no hint | REQ-002 | Supported Normal Scenario | Use |
| S-3 | REQ-007 | System | An agent | Searches on a node with no model, a loading model or an edited document | `search_memory` | Normal | `semantic-memory-search.ts:87-107` | Found by words, and said | REQ-007, MP-001 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The search now fails when the run ID is not an active run. Before, an ID mismatch only left the asking run in the results. Could the native ID differ? | S-1 | A native agent calls the tool | `this.agentId` -> `getActiveRun` | `backends/autobyteus/autobyteus-agent-run-backend-factory.ts:217` refuses an agent whose ID is not the run ID; MCP uses the session owner's run ID | Reject | - | The IDs are equal in both entry forms |
| C-2 | `EmbeddingIndex.search` returns at most 20 sections per folder, so one long document could push other documents out of the meaning list | S-1 | A folder with one long document | 20 best sections from one file | Probe below: at most 15 sections passed the relevance rule in one document, and the limit never cut anything. Word matches have no limit | Reject | - | Not observed on real folders |
| C-3 | A concurrent search of the same folder could return an ID the caller's item map lacks (`semantic-memory-search.ts:103`, `!`) | S-1 | Two runs of one agent search at once | Sync and vector snapshot | `embeddings/embedding-index.ts`: `search` syncs and `query` takes `freshVectors()` before the first `await` | Reject | - | Each call sees its own items |
| C-4 | After a model switch the next semantic search deletes the old model's vectors | Accepted risk | The user switches the model | As documented | design-review-report.md, Residual Risks; now in `memory_search.md` | Reject | - | Ruling of the architecture review holds; no new evidence |
| C-5 | `askingAgentOf` returns a `runId` that nothing reads | DESIGN.md rule 13 | - | `asking-agent.ts:4,10`; the only caller reads `agentDefinitionId` (`memory-tool-manifest.ts:53`) | grep over src and tests | Promote | This ticket | CR-001, `Low` |
| C-6 | `DOCUMENT_SECTION_MAX_CHARACTERS` is exported and nothing imports it | Principle 17 | - | `document-sections.ts:6` | grep over src and tests | Promote | This ticket | CR-002, `Low` |
| C-7 | The embedding model setting says it is for "meaning search of Project Tasks" only | - | The user reads the setting | `embeddings/catalog/embedding-model-setting.ts:9` | Already incomplete on the base, where journal cards use the model | Promote | Follow-up | FU-002 |

Probe for C-2, run by this review: the branch's built `SemanticMemorySearch` and `EmbeddingIndex` with the real default model (`granite-embedding-small-english-r2`), read-only on this node's code reviewer folder (69 sections) and the global folder (22 sections), vectors in a scratch folder that is now deleted. The first search answered by words in 37 ms with the "not ready yet" text. All sections were embedded after 15 s, and `coverage` then disappeared. Eight further searches took 22-42 ms. This is one agent's folder and not an API/E2E result.

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's path | 1 | Pass | Table above. Refusals: unknown `memory_type`, `null` included; inactive run; blank query. `coverage` traced for ready, partly indexed, loading, not on disk and failed; each gives the design's text. Masking works on whole lines, before a line is cut and also when a long line spans parts (`document-sections.ts:48`, `snippet.ts:16`) | None |
| Matches behavior-defining supplements | 1 | Pass | The description equals `tool-description.txt` (compared by script, 1,572 characters) | None |
| Data contract followed | 2 | Pass | All group fields as designed; item ID is path and hash of the searched text (`semantic-memory-search.ts:40-42`). CR-001 is one unread in-process field | CR-001 |
| Persisted-data decision followed | 2 | Pass | Only new collections in the existing store; no index change | None |
| Reusable owned structures | 2 | Pass | Snippet, alternation and heading rules each have one file | None |
| Shared-structure tightness | 2 | Pass | `SemanticMemoryMatch` has one meaning per field | None |
| Data-flow spine preserved | 3 | Pass | DS-001, DS-002, DS-003 and DS-005 run through the designed owners in order | None |
| Off-spine concern clarity | 3 | Pass | Headings, masking and snippet serve the two searches | None |
| Task design health assessment preserved | 4 | Pass | Three extractions and one rename, as decided | None |
| Ownership boundaries | 4 | Pass | Paths come only from `AgentSemanticMemory`; vectors and relevance only from `EmbeddingIndex` | None |
| Capability reuse | 4 | Pass | Text rule, masker and embedding layer reused | None |
| Repeated coordination | 4 | Pass | None added | None |
| No duplication | 4 | Pass | Private copies removed | None |
| Empty indirection | 4 | Pass | `askingAgentOf` resolves and refuses; `searchSemanticMemory` is the subsystem's boundary | None |
| Authoritative Boundary Rule | 4 | Pass | Nothing outside imports `semantic/` or `search/` | None |
| Dependency graph | 5 | Pass | IMP-04 (repository checker, base to branch, type imports included): 0 new reciprocal pairs. Two review items: `memory-search/semantic` joins its parent's group, and `agent-tools/memory -> agent-execution/services`. Both are allowed rows of the design's Dependency Rules and were accepted in review; I accept them for the same reasons | None |
| Visible dependencies | 5 | Pass | Folders and embedding index are constructor arguments. `AgentRunManager.getInstance()` is typed and throws when absent | None |
| Interface clarity | 6 | Pass | One subject per method; the caller names an agent definition, never a folder | None |
| Separation of concerns | 7 | Pass | Files, sections and word match are separate; the search composes them | None |
| File placement | 7 | Pass | As the design's mapping | None |
| Layout | 7 | Pass | Three small files in `semantic/` | None |
| Naming | 8 | Pass | `semantic` and `episodic` as in the prompt and `GLOSSARY.md` | None |
| Patch-on-patch control | 9 | Pass | None | None |
| Test scenarios and assertions | 11 | Pass | Each AC but AC-007 and AC-010 has a case that asserts its outcome; AC-002 watches real folder reads and collection keys | None |
| Fixtures and helpers | 11 | Pass | Existing fake model and journal fixtures reused | None |
| No stale tests | 11 | Pass | Old note words and the flat shape are gone from the server tests | None |
| Plan: tests outside the picked groups | 11 | Pass | None: `memory`, `agent-tools`, `others` | None |
| Plan: placement and names | 11 | Pass | `tests/unit/memory-search/semantic-memory-search.test.ts` | None |
| Plan: catalog | 11 | Pass | No entry needed; IMP-09 `check:test-catalog` OK | None |
| API/E2E readiness | 11 | Pass | IMP-07 shows the wiring through a real server | None |

I checked these recorded results against the code and did not rerun them: IMP-01 to IMP-09. After IMP-03 only one test file changed, and it was rerun.

## Source File Size And Structure Audit

Non-empty lines, counted with `grep -c '[^[:space:]]'`.

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-execution/prompt/markdown-heading-containment.ts` | 57 | 23 | Pass | Pass | Pass | Pass | - | None |
| `agent-tools/memory/asking-agent.ts` | 0 | 9 | Pass | Pass | Pass | Pass | - | CR-001 |
| `agent-tools/memory/memory-tool-contract.ts` | 39 | 50 | Pass | Pass | Pass | Pass | - | None |
| `agent-tools/memory/memory-tool-manifest.ts` | 45 | 68 | Pass | Pass | Pass | Pass | - | None |
| `api/graphql/types/memory-search.ts` | 165 | 165 | Pass | Pass | Pass | Pass | - | None |
| `memory-search/domain/memory-search-models.ts` | 105 | 125 | Pass | Pass | Pass | Pass | - | None |
| `memory-search/evaluation/memory-search-evaluation.ts` | 182 | 182 | Pass | Pass | Pass | Pass | - | None |
| `memory-search/memory-search.ts` | 148 | 159 | Pass | Pass | Pass | Pass | - | None |
| `memory-search/search/alternate.ts` | 0 | 18 | Pass | Pass | Pass | Pass | - | None |
| `memory-search/search/memory-search-service.ts` | 172 | 153 | Pass | Pass | Pass | Pass | - | None |
| `memory-search/search/snippet.ts` | 0 | 15 | Pass | Pass | Pass | Pass | - | None |
| `memory-search/semantic/document-sections.ts` | 0 | 108 | Pass | Pass | Pass | Pass | - | CR-002 |
| `memory-search/semantic/section-text-match.ts` | 0 | 23 | Pass | Pass | Pass | Pass | - | None |
| `memory-search/semantic/semantic-memory-search.ts` | 0 | 99 | Pass | Pass | Pass | Pass | - | None |
| `utils/markdown-headings.ts` | 0 | 44 | Pass | Pass | Pass | Pass | - | None |
| `../scripts/evaluate-memory-search.mjs` | 75 | 75 | Pass | Pass | Pass | Pass | - | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | No flat fields beside the groups, no alias for `search` |
| No legacy old-behavior retention | Pass | |
| Dead code removed in touched files | Pass | `interleave` and `toSearchMemoryToolResult` have no hits. CR-002 is an unneeded `export` on a constant that is used |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change: `memory_search.md`, `agent_memory.md`, `agent_tools.md`, `embeddings.md`, `README.md`, `GLOSSARY.md`. I checked them against the code and found no wrong statement.
- `autobyteus-web/docs/memory.md:240-241` still says "in your memory". That is right: it quotes the page's own unchanged strings.

## Additional Material Premise Validation

- Upstream MP-001: `Confirmed`.
- New or reclassified: None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | None |
| 2 | `Data Contract And Data-Model Tightness` | 9.5 | CR-001 |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | None |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | None |
| 5 | `Dependency Graph And Direction` | 10 | None |
| 6 | `API / Interface / Query / Command Clarity` | 10 | None |
| 7 | `Separation Of Concerns And File Placement` | 10 | None |
| 8 | `Naming Quality And Local Readability` | 10 | None |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | None |
| 10 | `Cleanup Completeness` | 9.5 | CR-002 |
| 11 | `Tests And API/E2E Readiness` | 10 | None |

Overall: `9.9 / 10`

## Findings

### CR-001 — `askingAgentOf` returns a run ID that nothing reads

- Severity: `Low`, category 2. It is an unread field of a small in-process value with one caller, so it changes neither behavior nor structure.
- Protects: DESIGN.md rule 13 (no field that nothing reads). Gate record C-5.
- Evidence: `agent-tools/memory/asking-agent.ts:4,10`; the only caller is `memory-tool-manifest.ts:53`. The design's interface table names both fields, so the code follows it.
- Action: when this file is next changed, return only what is read. No round is needed for it.
- Owner: implementation

### CR-002 — `DOCUMENT_SECTION_MAX_CHARACTERS` is exported without an importer

- Severity: `Low`, category 10. The constant is used in its file; only the `export` is unneeded.
- Protects: Principle 17. Gate record C-6.
- Evidence: `memory-search/semantic/document-sections.ts:6`; no other file names it.
- Action: when this file is next changed, drop the `export`. No round is needed for it.
- Owner: implementation

## Follow-ups

- Follow-ups this review added: FU-002 (not urgent)
- FU-001 (red on the base) is correctly outside this ticket and already a Task.

## Classification

N/A: the review passes.

## Recommended Recipient

`/api_e2e_engineer`; `/implementation_engineer` for information.

## Residual Risks

- AC-007 is open: whether a fresh agent opens a predecessor's journal with the real tool. So far it rests on a stub, one scenario and one model.
- AC-010 is open on the other runtimes. Only scripted AGY has run; the native runtime takes the changed schema through its own provider conversion.
- After a model switch the old model's vectors are deleted at the next semantic search (accepted).
- `a4f00d9c9d` does not typecheck alone; the next commit fixes it. This matters only for a bisect.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.9/10`; category 2 `9.5` (CR-001), category 10 `9.5` (CR-002)
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
