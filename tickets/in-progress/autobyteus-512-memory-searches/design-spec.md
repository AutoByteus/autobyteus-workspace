# Design Spec: one search for semantic and episodic memory

## Solution And Approval Basis

- Current solution revision ID: SR-004 (technical corrections after ARCH-REV-001; requirements unchanged since SR-003)
- Approved requirements baseline: SR-003, by Ryan, 2026-12-22 (quoted in [requirements-doc.md](requirements-doc.md))
- Behavior-defining supplement: [tool-description.txt](tool-description.txt), the description agents read (REQ-006); its wording was shown to Ryan with the design, and he named `memory_type`
- User approval of the design: `Obtained`. Ryan, 2026-12-22, after three rounds on the design, to "Shall I send it to the architecture reviewer?": "Yeah, the episodic results possibly also give like the time when it works. […] you know the best, right?"
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md) (IDs E-, C-, A-, I-, L-, X- below)
- Authorities read (2026-12-22): `references/design-principles.md`; project `DESIGN.md`
- Conflicts between principles: none

## Current-State Read

`search_memory {query, limit?}` is one contract with two entry forms, native and MCP. Both pass only the asking run's ID (A-1) to `MemorySearch`, the one public boundary of `src/memory-search`, which searches a derived index of Work Journals by words and by meaning. The Memory page uses the same boundary. Nothing searches semantic memory. `AgentSemanticMemory` is the only composer of its folder paths, and `EmbeddingIndex` the only owner of vectors.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 16 source files; most changes are a few lines. One new small area (`memory-search/semantic`).
- Architectural risk: `High`
- Risk rationale: every agent on every runtime gets a new tool result, and the change sits on a privacy boundary (REQ-002).
- Escalation trigger: a runtime whose tool call has no active run; a need to change the index.

## Architecture Investigation Evidence

| Evidence | Decision supported |
| --- | --- |
| A-1, A-2, A-3 | The tool module asks `AgentRunManager` who is asking |
| A-4 | Lessons use the definition ID the run's own folder was prepared from |
| A-7, L-1, L-2 | Lessons match by words and by meaning, with the relevance rule, only with the model on disk |
| L-3 | Lessons are read and matched at each search; no stored lessons index |
| X-2, X-3 | The description's text; both memories by default |
| S-1 | Reading the folder at each search still works with 1,000 documents |
| C-9 | The result's shape can change without another reader |

## Intended Change

`search_memory` also searches the asking agent's own and the global semantic memory. Its result has two groups, `semantic` and `episodic`. Its description says when to search and to open what is found. An optional `memory_type` picks one of the two.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-004; the memory tool and `memory-search`.
- Derived consumers of the changed shapes: the tool result has none (C-9). `MemorySearchResult` (Memory page, evaluation): unchanged.
- Deliberately left alone: past-work ranking, the index pipeline, the system prompt, the Memory page, the journal line `Search memory "…"`.
- Follow-ups: None.

## Terminology

None new. *Semantic memory* and *episodic memory* (the runs' Work Journals) are the words of the agents' prompt and of `GLOSSARY.md` § Memory, whose "Memory search" entry changes. "Lesson" below means a matching part of a semantic memory document.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | tool entry -> manifest -> `MemorySearch.search` -> index | tool entry -> manifest -> who asks -> semantic and episodic memory -> one result | DS-001, DS-002, DS-003 |
| UC-002 | New | none | the same; semantic group | DS-001, DS-002 |
| UC-003 | Preserved | as UC-001 | the same; episodic group | DS-001, DS-003 |
| UC-004 | New | none | the same; only the memory asked for is searched | DS-001, DS-002 or DS-003 |
| UC-005 | Passing through | GraphQL -> `MemorySearch.search` | GraphQL -> `MemorySearch.searchEpisodicMemory` (renamed) | DS-005 |

## Relevant Supplemental Task Artifacts

`evidence/EXP-02/` and `EXP-03/` (the description, REQ-006), `evidence/lessons-matching/` (REQ-003, REQ-007). Evidence only.

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: No
- Structural triggers: *a second kind of source behind one boundary*: lessons get their own owner beside the past-work search, because they differ in source, freshness and privacy. *Repeated logic*: the snippet rule, the alternation of two ranked lists and the Markdown heading rule each get one shared function instead of a copy.
- Deliberate deviations: None
- Root cause classification: `No Design Issue Found`. The 2026-12-19 failure was the tool's guidance, not its structure.
- Refactor needed now: only the three extractions above and the rename of `search` to `searchEpisodicMemory`, since `search` beside `searchSemanticMemory` would not say what it searches.
- Deferrals: None

## Data Contract (Mandatory)

- Contract location: this section
- Shown to the user: 2026-12-22. His changes: no past-work filter; a memory category. His last wish, the time of past work, was already served: `day` on each match, `firstDay` and `latestDay` on each run, and the time of day in the snippet. Approved as above

### 1. What an agent sends

| Field | Type | Meaning | Read by |
| --- | --- | --- | --- |
| `query` | text, required | What it is looking for, in its own words | both groups |
| `limit` | 1-20, optional | Most episodic runs; unchanged. The semantic group is always at most 5. | episodic |
| `memory_type` | `semantic` or `episodic`, optional | Search only this one. Left out: both. | the manifest |

Any other argument is refused, as today.

### 2. What it gets back

| Field | Meaning |
| --- | --- |
| `semantic.results[]` | Best first; at most 5, one per document |
| `.scope` | `own` or `global`: whose semantic memory the document is in |
| `.file` | The document's absolute path |
| `.lines` | The matching part, for example `12-20` |
| `.heading` | The heading that part stands under, secrets masked; absent when there is none |
| `.snippet` | Up to 3 lines of it, 200 characters each, secrets masked |
| `semantic.coverage` | Present only while meaning search does not cover every section searched; the rule is below |
| `semantic.note` | Present only when nothing matched |
| `episodic` | Today's whole result, unchanged: `results[]`, `coverage`, `wordsNotFound`, `note` |

With `memory_type` set, only that group is in the answer.

**The rule for `semantic.coverage`.** Counted over both folders together: *total* is the number of section items (see Identities), *covered* how many of them have a vector for their current text, as each collection's readiness says (ready: all; indexing: its `done`; loading or unavailable: none).

| State | Text |
| --- | --- |
| covered = total, also when there is no document | absent |
| 0 < covered < total: a document was just written or edited, or one folder is ready and the other is not | "The meaning index covers 139 of 141 document sections; the others were matched by words only." |
| covered = 0, the model is on disk: loading, or nothing embedded yet | "Documents were matched by words only: their meaning index is still being built." |
| covered = 0, the model is not on disk, or it failed to load | "Documents were matched by words only: the embedding model is not available." |

One text serves "not on disk" and "failed", because `activeModelOnDisk()` answers false for both and the agent can do nothing about either; the reason is in the log and in Settings. A few pending sections are named, unlike in the episodic group: a semantic folder is small, so one missing section matters more.

Each group carries its own `coverage` and `note`, so a statement about journals can never be read as one about lessons. For the same reason the two journal notes say "in episodic memory" instead of "in your memory". Empty fields are left out by the platform's result rule, as for every tool. An empty group still has its note, so it never disappears.

Left out on purpose, because no reader would act on them: a score, how a lesson matched, a document's date, the agent's name on an own lesson.

### 3. Who is asking

Read from the active run for each call, never stored and never sent by the agent, so an agent cannot ask as another.

| Field | Meaning | Source |
| --- | --- | --- |
| `runId` | The asking run, left out of the episodic group | the entry form, as today |
| `agentDefinitionId` | Selects the own semantic folder | the active run's configuration |

### Identities, invariants and lifecycle

- A result points to a file and lines as they are at this search. Lines are never an identity, because they move when the document is edited.
- **The item in the meaning index** is identified by the document's path inside its folder and the SHA-256 of the section's searchable text: `style.md#<hash>`. A section keeps its item, and its vector, while other parts of the document change or move. A changed section is a new item, and its old one is removed. Two equal sections in one document are one item, which points to the first of them; a document is listed only once anyway.
- An own lesson always comes from the folder `AgentSemanticMemory.folderOf(agentDefinitionId)` of the asking agent. No other agent's folder is opened.
- Nothing new is stored, except the documents' vectors in the embedding layer's existing store: one collection per semantic folder (`semantic-memory/<folder name>`, `semantic-memory-global`), kept in step at each search.

### One example per case

Both groups found:

```json
{"semantic":{"results":[
   {"scope":"own","file":"/…/semantic/article-writer/style.md","lines":"12-20","heading":"Length","snippet":"Keep articles short: under 900 words."},
   {"scope":"global","file":"/…/semantic-global/product.md","lines":"1-6","heading":"Product","snippet":"The product is …"}]},
 "episodic":{"results":[
   {"agent":"article_writer","team":"Article Writing Team","member":"article_writer","runId":"article_writer_1001","workspace":"/w/articles",
    "firstDay":"2026-12-08","latestDay":"2026-12-08",
    "source":"Article Writing Team / article_writer · run article_writer_1001 · 2026-12-08 · work_journal_000003.md:210-240",
    "matches":[{"journalFile":"/…/work_journal_000003.md","lines":"210-240","day":"2026-12-08","snippet":"User: too much text …","matchedBy":"text","matchedWords":["article"]}]}]}}
```

Nothing found; the journal index was never built:

```json
{"semantic":{"note":"No documents match; try other words."},
 "episodic":{"coverage":"Memory index not built yet: ask the user to start it on the Memory page."}}
```

`{"query":"article length rules","memory_type":"semantic"}`:

```json
{"semantic":{"results":[{"scope":"own","file":"/…/style.md","lines":"12-20","heading":"Length","snippet":"Keep articles short: under 900 words."}]}}
```

One section of a document was just edited:

```json
{"semantic":{"results":[{"scope":"own","file":"/…/style.md","lines":"14-22","heading":"Length","snippet":"…"}],
            "coverage":"The meaning index covers 140 of 141 document sections; the others were matched by words only."}}
```

A word no journal holds, but a document does; nothing is embedded yet:

```json
{"semantic":{"results":[{"scope":"own","file":"/…/vault.md","lines":"3-9","heading":"Porkbun","snippet":"…"}],
            "coverage":"Documents were matched by words only: their meaning index is still being built."},
 "episodic":{"results":[…],"wordsNotFound":["porkbun"],"note":"Not found in episodic memory: porkbun."}}
```

### 4. The description agents read

The text is [tool-description.txt](tool-description.txt), about 1,570 characters (today 1,443). It is the text tested in EXP-03, where the parameter was still named `memory`; Ryan then asked for `memory_type`, and only that word changed. It starts with *when*: "Search memory before you start work like something done before (an article, a release, a design, a review), and whenever the user or the task refers to earlier work". Then it says what each group holds, and: "Results are pointers, not facts: before you start the work or answer, open the files at their lines with your file tool."

### Data Contract Validation

| UC | Flow step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Search, choose, open | both groups; `file`/`journalFile` and `lines` | nothing | Yes (EXP-03: 5 of 5) |
| UC-001 | Index incomplete or missing | `episodic.coverage` | nothing | No at first: one shared `coverage` was ambiguous. Changed: one per group |
| UC-002 | Find a rule | `semantic` | lesson vectors | Yes (L-1) |
| UC-002 | No folder yet, no match | `semantic.note` | nothing | Yes (`contract-result.txt`: agent without a folder) |
| UC-002 | Model absent, failed or loading | `semantic.coverage` | nothing | Yes (W-1) |
| UC-002 | A document was just edited; or one folder is new | the item's identity, `semantic.coverage` | the changed section's vector only | No at first: "file and lines" lost the vectors of every later section, and "by words only" was false (AR-001, AR-002). Changed: identity by text, and the coverage rule |
| UC-002 | A word only lessons hold | `episodic.note` | nothing | No at first: "Not found in your memory" would be false. Changed: "in episodic memory" |
| UC-003 | Recall across the node | `episodic` | nothing | Yes, same object as today |
| UC-004 | Search one memory | `memory_type` | nothing | Yes (EXP-03; no run chose to) |
| UC-005 | Memory page | `MemorySearchResult` | nothing | Yes, unchanged |

- Checks run, all read-only or synthetic: `evidence/lessons-matching/contract-probe.mjs` (the lessons rule on real folders with the product's own matching, masking and embedding code), `scale-build.py` with it for size (S-1), EXP-01, EXP-02, EXP-03.
- The whole contract, `evidence/contract-walk/`: every case above and every refusal on synthetic data, with the real journal index, search, embedding model, masking and result rule built at the base commit; only the new semantic half and the tool's input are a prototype. All 29 checks pass, among them an edited document, one folder ready and the other not, two equal sections, and a model that fails to load. It also shows today's note claiming "None of these words appear in your memory" while a document holds the word, which the new wording corrects.
- Contract changes they caused: groups with their own `coverage` and `note`; the relevance rule for meaning (L-2); "in episodic memory"; one result per document.

## Persisted Data / State Transition Decision

- Subject: the embedding layer's existing store, derived data.
- Change: new rows for the semantic documents, in their own collections. No change of its shape. The journal index is not touched.
- Decision: `Directly Usable — No Migration`

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | 001-004 | - | the agent's call | the two-group result | memory tool manifest | The whole call |
| DS-002 | Bounded Local | 001, 002 | DS-001 at `MemorySearch` | query, agent definition | semantic group | `SemanticMemorySearch` | Privacy, freshness, matching |
| DS-003 | Bounded Local | 001, 003, 004 | DS-001 at `MemorySearch` | query | episodic group | `MemorySearchService` | Preserved behavior |
| DS-005 | Primary End-to-End | 005 | - | the Memory page | past work | `MemorySearch` | Must not change |

## Primary Execution Spine(s)

- DS-001: `agent -> native tool or MCP adapter -> manifest (parse; who asks) -> MemorySearch.searchSemanticMemory + MemorySearch.searchEpisodicMemory -> manifest (one result) -> agent`
- DS-005: `Memory page -> GraphQL -> MemorySearch.searchEpisodicMemory -> Memory page`

## Bounded Local / Internal Spines

- DS-002: `folders of the asking agent and the node -> Markdown files -> sections -> matches by words; matches by meaning, both folders in one list by similarity -> the two lists alternated, words first -> one per document, at most 5 -> snippets`
- DS-003: as today.

## Spine Narratives

| Spine | Narrative | Governing owner | Off-spine |
| --- | --- | --- | --- |
| DS-001 | The manifest parses the arguments, asks for the calling run's identity, runs the searches asked for, both by default, at the same time and puts their answers side by side. If either fails, the call fails with its message, as today. | manifest | result-text rule |
| DS-002 | `SemanticMemorySearch` asks `AgentSemanticMemory` for exactly two folders, reads their `.md` files and cuts them at headings (parts of at most 2,000 characters); a section with only a heading is left out. **What is searched** is the section's text with the document's file name in front (without `.md`, `-` and `_` as spaces), both by words and by meaning, so a well-named document is found by its name. It matches words with an in-memory text index over both folders and, when the model is on disk, meaning with `EmbeddingIndex.search`, once per folder: the relevance rule applies per folder, and the matches are then merged by similarity. It masks each heading; the shared snippet rule masks the lines. A file that cannot be read is skipped with a warning; a missing folder is empty. Nothing is cached: reading and indexing a folder takes 29-63 ms today and about a third of a second with 1,000 documents (S-1). | `SemanticMemorySearch` | headings, masking, snippet |
| DS-003 | The sequence of today. | `MemorySearchService` | snippet, alternation |

## Spine Actors / Main-Line Nodes

Tool entry forms, manifest, `MemorySearch`, `SemanticMemorySearch`, `MemorySearchService`.

## Ownership Map

```text
memory tool manifest (src/agent-tools/memory/memory-tool-manifest.ts; existing, modified)
- Decides: the tool's result shape. After: also which memories are searched and how the groups stand side by side
- Holds or writes: none   - Creates, starts, publishes: none
- Used by: DS-001, both entry forms
- Does not own: how lessons or past work are found (MemorySearch)

asking agent (src/agent-tools/memory/asking-agent.ts; planned)
- Decides: who a tool call's run is: its agent definition
- Holds or writes: none; reads the active run from AgentRunManager on each call
- Used by: DS-001, manifest
- Does not own: run configuration (AgentRunConfig)

MemorySearch (src/memory-search/memory-search.ts; existing, modified)
- Now: the subsystem's one public boundary; settings, coverage, note, index commands
- After: also searchSemanticMemory; search is renamed searchEpisodicMemory
- Creates: SemanticMemorySearch, MemorySearchService, the pipeline, the store
- Does not own: who may ask

SemanticMemorySearch (src/memory-search/semantic/semantic-memory-search.ts; planned)
- Decides: which documents are searched, a section's searchable text and item identity, how matches are merged and ordered, how many, when meaning is used, the coverage text
- Holds or writes: its collection names; the section items through EmbeddingIndex; masks headings (secret-masker)
- Used by: DS-002
- Does not own: folder paths (AgentSemanticMemory), vectors, relevance and models (EmbeddingIndex)

MemorySearchService (src/memory-search/search/memory-search-service.ts; existing, modified)
- Decides: the past-work order and matches. After: the same, with the snippet and alternation rules moved out
```

## Thin Entry Facades / Public Wrappers

| Facade | Owner behind it | Must not own |
| --- | --- | --- |
| Native tool, MCP adapter (unchanged) | manifest | any search rule |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| Markdown headings | DS-002 | `document-sections`, prompt headings | What a heading is, outside code fences |
| Snippet | DS-002, 003 | both searches | Which lines are shown, how long, masked |
| Alternation | DS-002, 003 | both searches | Two ranked lists into one, each item once |
| Text rule | DS-002, 003 | both searches | Words, CJK, search syntax (`memory-text-normalizer.ts`, unchanged) |

## Existing Capability / Subsystem Reuse Check

| Need | Existing holder | Decision |
| --- | --- | --- |
| The semantic folders' paths | `AgentSemanticMemory.folderOf`, `globalFolder` | Reuse |
| Meaning search with a relevance rule, no download | `EmbeddingIndex.search`, `activeModelOnDisk` | Reuse |
| Query words, CJK, search syntax | `memory-text-normalizer.ts` | Reuse |
| Masking | `secret-masker.ts` | Reuse, for headings and in the snippet |
| Headings outside code fences | private in `markdown-heading-containment.ts:1-40` | Extract to `utils/markdown-headings.ts` |
| Snippet, alternation | private in `MemorySearchService` | Extract |
| Who is asking | `AgentRunManager.getActiveRun(…).config` | Reuse |
| A stored text index for lessons | the journal index's store | Not used: lessons change under the agents' hands, and reading them takes milliseconds |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same everywhere | Action |
| --- | --- | --- | --- | --- |
| What was learned | `semantic` | Yes | Yes: the prompt says "Semantic Memory" | none |
| What happened | `episodic` | Yes | Yes: glossary | none |
| The boundary's methods | `searchSemanticMemory`, `searchEpisodicMemory` | Yes | Yes | Rename `search` |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Snippet rule | `MemorySearchService`, `SemanticMemorySearch` | One owner | The same rule | `search/snippet.ts` |
| 1 | Alternation | same two | One owner | The same rule | `search/alternate.ts` |
| 1 | What a Markdown heading is | prompt containment, lesson sections | One owner | The same rule | `utils/markdown-headings.ts` |
| 1 | Cutting text into parts of 2,000 characters | `journal-chunker`, `document-sections` | Separate owners | Journals are cut by entry and day, documents by heading; changing one does not change the other | none |
| 2 | Re-check | all | - | Nothing new | none |

## Ownership Boundaries

`MemorySearch` stays the only way into `memory-search`. The caller names an agent definition; it never passes a folder. The asking agent always comes from the active run.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden |
| --- | --- | --- | --- |
| `MemorySearch` | `SemanticMemorySearch`, `MemorySearchService`, store, pipeline | manifest, GraphQL, startup | Importing `semantic/` or `search/` from outside |
| `AgentSemanticMemory` | folder names | `SemanticMemorySearch` | Composing a semantic path elsewhere |
| `EmbeddingIndex` | models, vectors, relevance | `SemanticMemorySearch`, `MemorySearchService` | Reading the vector store |

## Dependency Rules

| From | To | Used by | Rule |
| --- | --- | --- | --- |
| `agent-tools/memory/memory-tool-manifest` | `agent-tools/memory/asking-agent` | DS-001 | Allowed |
| `agent-tools/memory/asking-agent` | `agent-execution/services/agent-run-manager` | DS-001 | Allowed (A-3: no cycle) |
| `agent-tools/memory/memory-tool-contract` | `agent-run-manager` or the manifest | - | Forbidden: the run manager reaches the contract, so this would be a cycle |
| `memory-search/memory-search` | `memory-search/semantic`, `agent-memory/services/agent-semantic-memory` | DS-002 | Allowed |
| `memory-search/semantic` | `agent-memory/services/agent-semantic-memory` (the two folders) | DS-002 | Allowed |
| `memory-search/semantic` | `embeddings/embedding-index`, `memory-search/index`, `utils/markdown-headings` | DS-002 | Allowed |
| `memory-search/semantic` | `memory-search/search/{snippet,alternate,secret-masker}`, `memory-search/domain` | DS-002: snippet, order, masked heading, result types | Allowed |
| `memory-search/search/snippet` | `memory-search/search/secret-masker`, `memory-search/index` | DS-002, DS-003 | Allowed |
| `agent-execution/prompt/markdown-heading-containment` | `utils/markdown-headings` | Off-spine: prompt headings | Allowed |
| `memory-search` | `agent-execution`, `agent-tools` | - | Forbidden |

Contracts shared at runtime: None. Collaborators: `SemanticMemorySearch` gets its folders and the embedding index as constructor arguments from `MemorySearch`. The one process-wide binding used is the existing `AgentRunManager.getInstance()`, set at start before any run exists; it fails loudly when absent.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `askingAgentOf(runId)` | the calling agent | `{runId, agentDefinitionId}`; an error when the run is not active | run ID |
| `MemorySearch.searchSemanticMemory(query, agentDefinitionId)` | lessons | `{results, coverage, note}` | agent definition ID |
| `MemorySearch.searchEpisodicMemory(query, {limit?, askingRunId?})` | past work | today's result | run ID |

Nothing here only forwards.

## Interface Boundary Check

| Interface | Singular | Identity explicit | Selector risk | Action |
| --- | --- | --- | --- | --- |
| `searchSemanticMemory`, `searchEpisodicMemory` | Yes | Yes | Low | none |

## Subsystem / Capability-Area Allocation

| Area | Owns | Decision |
| --- | --- | --- |
| `agent-tools/memory` | contract, who asks, joining the groups | Extend |
| `memory-search/semantic` | finding lessons | Create |
| `memory-search` (rest) | finding past work | Extend |

## Reusable Owned Structures Check

| Structure | Shared file | Must not become |
| --- | --- | --- |
| Snippet | `memory-search/search/snippet.ts` | a formatter with options per caller |
| Alternation | `memory-search/search/alternate.ts` | a ranking engine |
| Headings | `utils/markdown-headings.ts` | a Markdown parser |

## Shared Structure Tightness Check

| Structure | One meaning per field | Overlap risk | Action |
| --- | --- | --- | --- |
| Lesson result | Yes | Low | none |

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

Paths under `autobyteus-server-ts/`. This is also the final file responsibility mapping; no draft differed from it.

| Path | Change | Responsibility |
| --- | --- | --- |
| `src/agent-tools/memory/memory-tool-contract.ts` | Modify | The description; `memory_type` in schema and parser |
| `src/agent-tools/memory/memory-tool-manifest.ts` | Modify | Runs the searches asked for, builds the groups |
| `src/agent-tools/memory/asking-agent.ts` | Add | `askingAgentOf(runId)` |
| `src/agent-tools/memory/memory-native-tools.ts`, `src/agent-tools/mcp/providers/memory-tools-mcp-adapter-provider.ts` | Keep | Entry forms |
| `src/memory-search/memory-search.ts` | Modify | `searchSemanticMemory`; `searchEpisodicMemory`; the notes' words |
| `src/memory-search/domain/memory-search-models.ts` | Modify | The semantic result types |
| `src/memory-search/semantic/semantic-memory-search.ts` | Add | DS-002 |
| `src/memory-search/semantic/document-sections.ts` | Add | Files of a folder into sections; skips links, other file types and sections with only a heading |
| `src/memory-search/semantic/section-text-match.ts` | Add | Word matches over sections, in memory |
| `src/memory-search/search/snippet.ts`, `alternate.ts` | Add | Moved out of the service |
| `src/memory-search/search/memory-search-service.ts` | Modify | Uses both |
| `src/utils/markdown-headings.ts` | Add | Headings outside code fences |
| `src/agent-execution/prompt/markdown-heading-containment.ts` | Modify | Uses it |
| `src/api/graphql/types/memory-search.ts`, `src/memory-search/evaluation/memory-search-evaluation.ts`, `scripts/evaluate-memory-search.mjs` | Modify | The renamed call only |
| `src/agent-memory/services/agent-semantic-memory.ts`, `src/memory-search/index/*`, `src/memory-search/pipeline/*`, `src/memory-search/search/secret-masker.ts` | Keep | Reused as they are |
| `docs/modules/memory_search.md`, `agent_memory.md`, `agent_tools.md`; `GLOSSARY.md` (repository root) | Modify | The new behavior and words |

## Folder Boundary Check

| Folder | Clear | Risk | Justification |
| --- | --- | --- | --- |
| `memory-search/semantic` | Yes | Low | One concern, three files; beside `search/` (past work) |

## Legacy Removal Policy (Mandatory)

- Obsolete paths: the old description, the flat result, the name `search`.
- Compatibility wrappers or dual paths kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced by |
| --- | --- | --- |
| The flat tool result | Two groups | `semantic`, `episodic` |
| `MemorySearch.search` | Does not say what it searches | `searchEpisodicMemory` |
| Private `interleave` and the snippet lines in `MemorySearchService` | Used twice now | `alternate.ts`, `snippet.ts` |
| Private heading and fence rules in `markdown-heading-containment.ts` | Used twice now | `markdown-headings.ts` |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision | Instead |
| --- | --- | --- |
| Keep the flat fields beside the groups | Rejected | No reader needs them (C-9) |

## Concrete Examples / Shape Guidance

See One example per case. Avoided shape: one mixed list with a `kind` on each row. It would need a common ranking of two things that do not compare, and long journal matches would push lessons out.

## Change / Refactor Sequence

1. Extract snippet, alternation and headings; rename to `searchEpisodicMemory`. No behavior change; existing tests stay green.
2. `semantic/` and `searchSemanticMemory`.
3. `asking-agent`, the manifest's two groups, the description.
4. Docs and glossary.

## Key Tradeoffs

- **Lessons are read at each search, not indexed on disk.** An agent finds what it wrote a second ago, and there is no index to keep in step. It costs tens of milliseconds today, about a third of a second at 1,000 documents (S-1). If a folder ever grows far beyond that, a stored index can be added behind `SemanticMemorySearch` without changing the contract.
- **Meaning matching for lessons.** It finds more (17 of 20 in the first three against 13 by words, L-1) for one call to an existing owner. A new folder is matched by words only until its meaning index is built in the background, about 0.3 seconds per section: under a minute for my folder, some 20 minutes for 1,000 documents. After that only changed sections are done again, wherever they move in the document (W-1).
- **Both groups by default**: at most about 4,000 characters more. An agent starting a job needs no second call and cannot forget one memory. `memory_type` costs a few lines; no test run used it (X-3).

## Risks

- EXP-02 and EXP-03 are small: one article scenario, one model, five runs per arm, a stub. AC-007 adds a live run.
- Lesson matching was judged on my own and the global folder only.
- Word matching can return unrelated lessons (L-2). There are at most five, and the agent sees headings and snippets.
- The installed embedding model is English: a question in another language can miss a lesson (L-1).
- Only Markdown files are searched. A script in the folder is found only through a document that names it; on this node that concerns one agent's folder, with 120 scripts and other files.

## Design Walk (Mandatory)

| Walk | Result | What failed and what changed |
| --- | --- | --- |
| UC-001 | Pass | - |
| UC-002, first run of a new agent: empty folder | Pass | Global lessons still found |
| UC-002, no journal index | Fixed | Lessons first sat behind the "index has content" check; they are now a separate method |
| UC-002, no model on disk | Fixed | `EmbeddingIndex.search` could start a download; it is asked only when the model is on disk |
| UC-002, a document edited just before | Fixed | Identity by lines lost every later vector; now by text |
| UC-002, one folder ready, the other not; a model that fails to load | Fixed | `coverage` had no rule for them |
| UC-002, a key in a heading | Fixed | Nobody masked the heading, and the edge to the masker was missing |
| UC-003, UC-005 | Pass | Same code path |
| UC-004 | Pass | The other search is not run |
| A new agent's first call, its run not indexed yet | Pass | Who asks comes from the active run, not from the index |
| Overlap, dependencies, change inventory | Pass | - |

## Guidance For Implementation

- Reproduction to start from: None (not a bug).
- Take the description from `tool-description.txt` as one paragraph. If a sentence must change, say so in the handoff, because the tested text is the evidence for REQ-006.
- AC-009: plant a key in a heading as well as in the text.
- AC-004: run the same queries before step 1 and after step 4 on one fixture index and compare the past-work results.
- Follow `TESTING.md`; the live check extends `tests/e2e/runtime/memory/search-memory-default-tool-live.e2e.test.ts`.
