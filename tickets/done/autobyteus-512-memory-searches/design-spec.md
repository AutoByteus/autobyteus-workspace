# Design Spec: one search for semantic and episodic memory

## Solution And Approval Basis

- Current solution revision ID: SR-005: every agent's documents, each with its owner. SR-004 is implemented on this branch and passed code review and API/E2E; [What SR-005 changes in the code](#what-sr-005-changes-in-the-code) lists the difference
- Approved requirements baseline: SR-005, by Ryan, 2026-12-22 (quoted in [requirements-doc.md](requirements-doc.md))
- Behavior-defining supplement: [tool-description.txt](tool-description.txt), the description agents read (REQ-006); its wording was shown to Ryan with the design, and he named `memory_type`
- User approval of the design: `Obtained` for SR-005's result shape and reach ("let's use owner", "I think we settled", "Yeah, continue"; quoted in the requirements). For the rest, Ryan, 2026-12-22, after three rounds on the design, to "Shall I send it to the architecture reviewer?": "Yeah, the episodic results possibly also give like the time when it works. […] you know the best, right?"
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md) (IDs E-, C-, A-, I-, L-, O-, X- below)
- Authorities read (2026-12-22): `references/design-principles.md`; project `DESIGN.md`
- Conflicts between principles: none

## Current-State Read

`search_memory {query, limit?}` is one contract with two entry forms, native and MCP. Both pass the asking run's ID (A-1) to `MemorySearch`, the one public boundary of `src/memory-search`, which searches a derived index of Work Journals by words and by meaning. The Memory page uses the same boundary. Nothing searches semantic memory. `AgentSemanticMemory` is the only composer of its folder paths, `EmbeddingIndex` the only owner of vectors, and `AgentDefinitionService` knows every agent's name, team and org. (The state before the ticket.)

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 16 source files; most changes are a few lines. One new small area (`memory-search/semantic`).
- Architectural risk: `High`
- Risk rationale: every agent on every runtime gets a new tool result, and one agent's notes become findable by every other (REQ-002).
- Escalation trigger: a need to change the journal index; a kind of agent whose definition cannot be found by its ID.

## Architecture Investigation Evidence

| Evidence | Decision supported |
| --- | --- |
| O-1, O-2 | An owner is looked up by the ID its folder was named from, one by one; the list of definitions is asked only for a shortened name |
| O-3 | `memory-search` may use `AgentDefinitionService` |
| L-4 | One collection for all documents; 5 results stay enough (10 would find no more) |
| A-7, L-1, L-2 | Lessons match by words and by meaning, with the relevance rule, only with the model on disk |
| L-3 | Lessons are read and matched at each search; no stored lessons index |
| X-2, X-3, X-4 | The description's text; both memories by default |
| S-1 | Reading the folder at each search still works with 1,000 documents |
| C-9 | The result's shape can change without another reader |

## Intended Change

`search_memory` also searches the semantic memory of every agent on the node and the global one, and names each document's owner. Its result has two groups, `semantic` and `episodic`. Its description says when to search and to open what is found. An optional `memory_type` picks one of the two.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-004; the memory tool and `memory-search`.
- Derived consumers of the changed shapes: the tool result has none (C-9). `MemorySearchResult` (Memory page, evaluation): unchanged.
- Deliberately left alone: past-work ranking, the index pipeline, the system prompt, the Memory page, the journal line `Search memory "…"`.
- Follow-ups: None from the design.

## Terminology

None new. *Semantic memory* and *episodic memory* (the runs' Work Journals) are the words of the agents' prompt and of `GLOSSARY.md` § Memory, whose "Memory search" entry changes. "Lesson" below means a matching part of a semantic memory document.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | tool entry -> manifest -> `MemorySearch.search` -> index | tool entry -> manifest -> semantic and episodic memory -> one result | DS-001, DS-002, DS-003 |
| UC-002 | New | none | the same; semantic group | DS-001, DS-002 |
| UC-003 | Preserved | as UC-001 | the same; episodic group | DS-001, DS-003 |
| UC-004 | New | none | the same; only the memory asked for is searched | DS-001, DS-002 or DS-003 |
| UC-005 | Passing through | GraphQL -> `MemorySearch.search` | GraphQL -> `MemorySearch.searchEpisodicMemory` (renamed) | DS-005 |

## Relevant Supplemental Task Artifacts

`evidence/EXP-02/` to `EXP-06/` (the description, REQ-006), `evidence/lessons-matching/` (REQ-002, REQ-003, REQ-007), `evidence/owner-names/` (REQ-002). Evidence only.

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: No
- Structural triggers: *a second kind of source behind one boundary*: lessons get their own owner beside the past-work search, because they differ in source and freshness. *Repeated logic*: the snippet rule, the alternation of two ranked lists and the Markdown heading rule each get one shared function instead of a copy.
- Deliberate deviations: None
- Root cause classification: `No Design Issue Found`. The 2026-12-19 failure was the tool's guidance, not its structure.
- Refactor needed now: only the three extractions above and the rename of `search` to `searchEpisodicMemory`, since `search` beside `searchSemanticMemory` would not say what it searches.
- Deferrals: None

## Data Contract (Mandatory)

- Contract location: this section
- Shown to the user: 2026-12-22, and field by field again for SR-005. His changes: no past-work filter; a memory category; `owner` instead of `scope`, because "own" and "global" do not say whose memory it is; every agent's memory. His last wish, the time of past work, was already served: `day` on each match, `firstDay` and `latestDay` on each run, and the time of day in the snippet. Approved as above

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
| `.owner` | Whose semantic memory the document is in, in words; the rule is below |
| `.file` | The document's absolute path |
| `.lines` | The matching part, for example `12-20` |
| `.heading` | The Markdown heading that part stands under, secrets masked; absent when there is none (5 of this node's 190 documents have none) |
| `.snippet` | Up to 3 lines of it, 200 characters each, secrets masked |
| `semantic.coverage` | Present only while meaning search does not cover every section searched; the rule is below |
| `semantic.note` | Present only when nothing matched |
| `episodic` | Today's whole result, unchanged: `results[]`, `coverage`, `wordsNotFound`, `note` |

With `memory_type` set, only that group is in the answer.

**The rule for `semantic.results[].owner`.**

| The document is in | `owner` |
| --- | --- |
| the global folder | `Everyone (shared by all agents)` |
| an agent's folder | the definition's `name`; when it belongs to a team, `Name (Team name)`; when it belongs to an org directly, `Name (Org name)` |
| the folder of an agent whose definition is gone or cannot be read | its definition ID, as the folder says it; for a shortened folder name, that name |

It is one text, not separate fields: only a language model reads it, and a name with its team is how people say it. The name is looked up at each search and never stored, so a renamed agent shows its new name. The asking agent knows its own name and team, so its own documents need no mark. Two agents with the same name and team cannot be told apart by `owner`, but `file` still differs.

**The rule for `semantic.coverage`.** *Total* is the number of section items of all folders (see Identities), *covered* how many of them have a vector for their current text, as the collection's readiness says (ready: all; indexing: its `done`; loading or unavailable: none).

| State | Text |
| --- | --- |
| covered = total, also when there is no document | absent |
| 0 < covered < total: any agent's document was written or edited since the last search | "The meaning index covers 139 of 141 document sections; the others were matched by words only." |
| covered = 0, the model is on disk: loading, or nothing embedded yet | "Documents were matched by words only: their meaning index is not ready yet." |
| covered = 0, the model is not on disk, or it failed to load | "Documents were matched by words only: the embedding model is not available." |

One text serves "not on disk" and "failed", because `activeModelOnDisk()` answers false for both and the agent can do nothing about either; the reason is in the log and in Settings. A few pending sections are named, unlike in the episodic group, because they are the newest lessons: the ones an agent may have been told about a minute ago. With many agents writing, the line will appear often; it is short and true, and the sections are still matched by words.

Each group carries its own `coverage` and `note`, so a statement about journals can never be read as one about lessons. For the same reason the two journal notes say "in episodic memory" instead of "in your memory". Empty fields are left out by the platform's result rule, as for every tool. An empty group still has its note, so it never disappears.

Left out on purpose, because no reader would act on them: a score, how a lesson matched, a document's date, a mark on the asking agent's own documents.

### 3. Who is asking

Only the asking run's ID, as today: past work leaves that run out. The semantic group is the same for every asking agent, so it needs no identity.

### Identities, invariants and lifecycle

- A result points to a file and lines as they are at this search. Lines are never an identity, because they move when the document is edited.
- **The item in the meaning index** is identified by the document's path inside the memory folder and the SHA-256 of the section's searchable text: `semantic/article-writer/style.md#<hash>`, `semantic-global/product.md#<hash>`. A section keeps its item, and its vector, while other parts of the document change or move. A changed section is a new item, and its old one is removed. Two equal sections in one document are one item, which points to the first of them; a document is listed only once anyway.
- Only the folders `AgentSemanticMemory` names are read: the direct subfolders of `semantic/` and the global folder. Links are not followed, neither folders nor files. No folder is created by a search.
- A folder's owner is the definition whose ID gives that folder name. The rule from ID to folder name and the way back stay in one place, `agent-memory-layout.ts`.
- Nothing new is stored, except the documents' vectors in the embedding layer's existing store: one collection, `semantic-memory`, for all folders, kept in step at each search. A deleted document or folder leaves it at the next search. No released version has the per-folder collections of SR-004, so there is nothing to clean up.

### One example per case

Both groups found; the second document has no heading:

```json
{"semantic":{"results":[
   {"owner":"Article Writer (Article Writing Team)","file":"/…/semantic/team-local-agent%3Aarticle-writing-team%3Aarticle-writer/style.md","lines":"12-20","heading":"Length","snippet":"Keep articles short: under 900 words."},
   {"owner":"Release Engineer","file":"/…/semantic/release-engineer/announcements.md","lines":"1-3","snippet":"Announce a release with one short article."},
   {"owner":"Everyone (shared by all agents)","file":"/…/semantic-global/product.md","lines":"1-6","heading":"Product","snippet":"The product is …"}]},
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
{"semantic":{"results":[{"owner":"Article Writer (Article Writing Team)","file":"/…/style.md","lines":"12-20","heading":"Length","snippet":"Keep articles short: under 900 words."}]}}
```

One section of a document was just edited:

```json
{"semantic":{"results":[{"owner":"Article Writer (Article Writing Team)","file":"/…/style.md","lines":"14-22","heading":"Length","snippet":"…"}],
            "coverage":"The meaning index covers 140 of 141 document sections; the others were matched by words only."}}
```

A word no journal holds, but a document does; nothing is embedded yet:

```json
{"semantic":{"results":[{"owner":"Article Writer (Article Writing Team)","file":"/…/vault.md","lines":"3-9","heading":"Porkbun","snippet":"…"}],
            "coverage":"Documents were matched by words only: their meaning index is not ready yet."},
 "episodic":{"results":[…],"wordsNotFound":["porkbun"],"note":"Not found in episodic memory: porkbun."}}
```

### 4. The description agents read

The text is [tool-description.txt](tool-description.txt), 1,924 characters (before the ticket 1,443), the exact text tested in EXP-06. It says *when* to search, then *what to open*: "Before you start such work, open files from both groups: the lessons that fit, and the journal of the most similar earlier run […] One does not replace the other: lessons rarely hold every correction." Then what each group holds, with whose documents and `owner`, and "What another agent learned for its own role may not hold for yours."

The place of the second paragraph matters. With another agent's fitting lesson in the result, runs read the lesson and left the earlier journal closed: 2 of 5 opened it with the SR-004 wording, 6 of 8 with one more sentence in the middle, 8 of 8 with this text (X-4).

### Data Contract Validation

| UC | Flow step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Search, choose, open | both groups; `file`/`journalFile` and `lines` | nothing | No at first with every agent's documents: a fitting lesson kept 3 of 5 runs from the journal. Changed: the description (EXP-06: 8 of 8) |
| UC-001 | Judge whether another role's lesson fits | `owner` | nothing | Yes (a misleading rule of another role was followed in 0 of 21 runs, a colleague's useful one used in 21) |
| UC-001 | Index incomplete or missing | `episodic.coverage` | nothing | No at first: one shared `coverage` was ambiguous. Changed: one per group |
| UC-002 | Find a rule | `semantic` | lesson vectors | Yes (L-1) |
| UC-002 | No match | `semantic.note` | nothing | Yes |
| UC-002 | Whose document: every kind of agent, a deleted one, an unreadable definition, a shortened folder name | `owner` | nothing | Yes (W-1). The first idea, one list of all definitions, would have shown an Org's agents by their ID (O-2) |
| UC-002 | Model absent, failed or loading | `semantic.coverage` | nothing | Yes (W-1) |
| UC-002 | A document was just edited, or a folder is new or deleted | the item's identity, `semantic.coverage` | the changed section's vector only | No at first: "file and lines" lost the vectors of every later section, and "by words only" was false (AR-001, AR-002). Changed: identity by text, and the coverage rule |
| UC-002 | A word only lessons hold | `episodic.note` | nothing | No at first: "Not found in your memory" would be false. Changed: "in episodic memory" |
| UC-003 | Recall across the node | `episodic` | nothing | Yes, same object as today |
| UC-004 | Search one memory | `memory_type` | nothing | Yes (EXP-03; no run chose to) |
| UC-005 | Memory page | `MemorySearchResult` | nothing | Yes, unchanged |

- Checks run, all read-only or synthetic: `evidence/lessons-matching/contract-probe.mjs` (the lessons rule on real folders with the product's own matching, masking and embedding code), `scale-build.py` with it for size (S-1), EXP-01 to EXP-06; `all-agents-probe.mjs` for every agent's documents (L-4).
- The whole contract, `evidence/contract-walk/`: every case above and every refusal on synthetic data, with the real journal index, search, embedding model, masking and result rule built at the base commit; only the new semantic half and the tool's input are a prototype. All 36 checks pass, among them every row of the owner rule, an edited document, a new and a deleted folder, two equal sections, and a model that fails to load. It also shows today's note claiming "None of these words appear in your memory" while a document holds the word, which the new wording corrects.
- Contract changes they caused: groups with their own `coverage` and `note`; the relevance rule for meaning (L-2); "in episodic memory"; one result per document.

## Persisted Data / State Transition Decision

- Subject: the embedding layer's existing store, derived data.
- Change: new rows for the semantic documents, in their own collection. No change of its shape. The journal index is not touched.
- Decision: `Directly Usable — No Migration`

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | 001-004 | - | the agent's call | the two-group result | memory tool manifest | The whole call |
| DS-002 | Bounded Local | 001, 002 | DS-001 at `MemorySearch` | query | semantic group | `SemanticMemorySearch` | Freshness, matching, whose it is |
| DS-003 | Bounded Local | 001, 003, 004 | DS-001 at `MemorySearch` | query | episodic group | `MemorySearchService` | Preserved behavior |
| DS-005 | Primary End-to-End | 005 | - | the Memory page | past work | `MemorySearch` | Must not change |

## Primary Execution Spine(s)

- DS-001: `agent -> native tool or MCP adapter -> manifest (parse) -> MemorySearch.searchSemanticMemory + MemorySearch.searchEpisodicMemory -> manifest (one result) -> agent`
- DS-005: `Memory page -> GraphQL -> MemorySearch.searchEpisodicMemory -> Memory page`

## Bounded Local / Internal Spines

- DS-002: `every agent's folder and the global one -> Markdown files -> sections -> matches by words; matches by meaning -> the two lists alternated, words first -> one per document, at most 5 -> snippets and owners`
- DS-003: as today.

## Spine Narratives

| Spine | Narrative | Governing owner | Off-spine |
| --- | --- | --- | --- |
| DS-001 | The manifest parses the arguments, runs the searches asked for, both by default, at the same time and puts their answers side by side. If either fails, the call fails with its message, as today. | manifest | result-text rule |
| DS-002 | `SemanticMemorySearch` asks `AgentSemanticMemory` for every agent's folder and the global one, reads their `.md` files and cuts them at headings (parts of at most 2,000 characters); a section with only a heading is left out. **What is searched** is the section's text with the document's file name in front (without `.md`, `-` and `_` as spaces), both by words and by meaning, so a well-named document is found by its name. It matches words with an in-memory text index over all sections and, when the model is on disk, meaning with one `EmbeddingIndex.search` over the one collection, so the relevance rule compares all documents with each other. For the results it returns, at most five, it asks `MemoryOwners` for the owner. It masks each heading; the shared snippet rule masks the lines. A file that cannot be read is skipped with a warning; a missing folder is empty. Nothing is cached: reading and indexing all 190 documents of this node takes 60-125 ms (L-4), about a third of a second with 1,000 (S-1). | `SemanticMemorySearch` | headings, masking, snippet, owner names |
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

MemorySearch (src/memory-search/memory-search.ts; existing, modified)
- Now: the subsystem's one public boundary; settings, coverage, note, index commands
- After: also searchSemanticMemory; search is renamed searchEpisodicMemory
- Creates: SemanticMemorySearch, MemoryOwners, MemorySearchService, the pipeline, the store

SemanticMemorySearch (src/memory-search/semantic/semantic-memory-search.ts; planned)
- Decides: which documents are searched, a section's searchable text and item identity, how matches are merged and ordered, how many, when meaning is used, the coverage text
- Holds or writes: its collection name; the section items through EmbeddingIndex; masks headings (secret-masker)
- Used by: DS-002
- Does not own: folder paths (AgentSemanticMemory), vectors, relevance and models (EmbeddingIndex), names (MemoryOwners)

MemoryOwners (src/memory-search/semantic/memory-owners.ts; planned)
- Decides: the text of `owner` for a semantic folder, and what stands there when the definition is gone or unreadable
- Holds or writes: none; asks AgentDefinitionService at each call
- Used by: DS-002, for the results returned
- Does not own: an agent's name, team and org (AgentDefinitionService), the folder name rule (AgentMemoryLayout)

AgentSemanticMemory (src/agent-memory/services/agent-semantic-memory.ts; existing, modified)
- Decides: where semantic folders are. After: also lists every agent's folder, and says which definition ID a folder name holds
- Holds or writes: as today; the two new methods create nothing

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
| Owner names | DS-002 | semantic results | A folder's agent, in words |
| Snippet | DS-002, 003 | both searches | Which lines are shown, how long, masked |
| Alternation | DS-002, 003 | both searches | Two ranked lists into one, each item once |
| Text rule | DS-002, 003 | both searches | Words, CJK, search syntax (`memory-text-normalizer.ts`, unchanged) |

## Existing Capability / Subsystem Reuse Check

| Need | Existing holder | Decision |
| --- | --- | --- |
| The semantic folders' paths | `AgentSemanticMemory` | Extend: `agentFolders()`, `definitionIdOf(folder)` |
| An agent's name, team, org | `AgentDefinitionService.getAgentDefinitionById` | Reuse: it resolves every kind of ID (O-2) |
| The Memory page's names | the explorer's map of the definition list, then a recorded name, then the ID | Not reused: it holds no team, and its list leaves out an Org's agents; the last fallback, the ID, is the same |
| Meaning search with a relevance rule, no download | `EmbeddingIndex.search`, `activeModelOnDisk` | Reuse |
| Query words, CJK, search syntax | `memory-text-normalizer.ts` | Reuse |
| Masking | `secret-masker.ts` | Reuse, for headings and in the snippet |
| Headings outside code fences | private in `markdown-heading-containment.ts:1-40` | Extract to `utils/markdown-headings.ts` |
| Snippet, alternation | private in `MemorySearchService` | Extract |
| A stored text index for lessons | the journal index's store | Not used: lessons change under the agents' hands, and reading them takes milliseconds |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same everywhere | Action |
| --- | --- | --- | --- | --- |
| What was learned | `semantic` | Yes | Yes: the prompt says "Semantic Memory" | none |
| What happened | `episodic` | Yes | Yes: glossary | none |
| Whose memory | `owner` | Yes | Yes; Ryan's word | none |
| The boundary's methods | `searchSemanticMemory`, `searchEpisodicMemory` | Yes | Yes | Rename `search` |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Snippet rule | `MemorySearchService`, `SemanticMemorySearch` | One owner | The same rule | `search/snippet.ts` |
| 1 | Alternation | same two | One owner | The same rule | `search/alternate.ts` |
| 1 | What a Markdown heading is | prompt containment, lesson sections | One owner | The same rule | `utils/markdown-headings.ts` |
| 1 | From ID to folder name and back | `AgentMemoryLayout`, `MemoryOwners` | One owner | Two halves of one rule | `AgentMemoryLayout` keeps both |
| 1 | An agent's display name | `MemoryOwners`, `agent-memory-explorer-service` | Separate owners | A card names an agent beside its ID and place; `owner` is one text for a language model with team or org. Both read the name from the definition | none |
| 1 | Cutting text into parts of 2,000 characters | `journal-chunker`, `document-sections` | Separate owners | Journals are cut by entry and day, documents by heading; changing one does not change the other | none |
| 2 | Re-check | all | - | Nothing new | none |

## Ownership Boundaries

`MemorySearch` stays the only way into `memory-search`. The caller passes a query, never a folder.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden |
| --- | --- | --- | --- |
| `MemorySearch` | `SemanticMemorySearch`, `MemorySearchService`, store, pipeline | manifest, GraphQL, startup | Importing `semantic/` or `search/` from outside |
| `AgentSemanticMemory` | folder names | `SemanticMemorySearch`, `MemoryOwners` | Composing, listing or decoding a semantic folder's path elsewhere |
| `EmbeddingIndex` | models, vectors, relevance | `SemanticMemorySearch`, `MemorySearchService` | Reading the vector store |

## Dependency Rules

| From | To | Used by | Rule |
| --- | --- | --- | --- |
| `memory-search/memory-search` | `memory-search/semantic`, `agent-memory/services/agent-semantic-memory` | DS-002 | Allowed |
| `memory-search/semantic` | `agent-memory/services/agent-semantic-memory` (the folders and their IDs) | DS-002 | Allowed |
| `memory-search/memory-search`, `memory-search/semantic/memory-owners` | `agent-definition/services/agent-definition-service` | DS-002: owner names | Allowed (O-3: no import cycle) |
| `memory-search/semantic` | `embeddings/embedding-index`, `memory-search/index`, `utils/markdown-headings` | DS-002 | Allowed |
| `memory-search/semantic` | `memory-search/search/{snippet,alternate,secret-masker}`, `memory-search/domain` | DS-002: snippet, order, masked heading, result types | Allowed |
| `memory-search/search/snippet` | `memory-search/search/secret-masker`, `memory-search/index` | DS-002, DS-003 | Allowed |
| `agent-execution/prompt/markdown-heading-containment` | `utils/markdown-headings` | Off-spine: prompt headings | Allowed |
| `memory-search` | `agent-execution`, `agent-tools` | - | Forbidden |
| `agent-tools/memory` | `agent-execution` | - | Forbidden; not needed any more |

Contracts shared at runtime: None. Collaborators: `SemanticMemorySearch` gets its folders, `MemoryOwners` and the embedding index as constructor arguments from `MemorySearch`. `MemorySearch` takes the definition service like its embeddings: an optional function, by default `AgentDefinitionService.getInstance()`, called at a search and not at construction.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `MemorySearch.searchSemanticMemory(query)` | lessons | `{results, coverage, note}` | none |
| `MemoryOwners.ownerOf(folder)` | the owner's text | a string, never an error: a failed lookup is logged and gives the ID | semantic folder |
| `AgentSemanticMemory.agentFolders()` | every agent's semantic folder | absolute paths of `semantic/`'s direct subfolders, sorted; none when it is missing | none |
| `AgentSemanticMemory.definitionIdOf(folder)` | the ID a folder is named from | the ID, or null for a shortened name | semantic folder |
| `MemorySearch.searchEpisodicMemory(query, {limit?, askingRunId?})` | past work | today's result | run ID |

Nothing here only forwards.

## Interface Boundary Check

| Interface | Singular | Identity explicit | Selector risk | Action |
| --- | --- | --- | --- | --- |
| `searchSemanticMemory`, `searchEpisodicMemory` | Yes | Yes | Low | none |

## Subsystem / Capability-Area Allocation

| Area | Owns | Decision |
| --- | --- | --- |
| `agent-tools/memory` | contract, joining the groups | Extend |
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
| `src/agent-tools/memory/memory-native-tools.ts`, `src/agent-tools/mcp/providers/memory-tools-mcp-adapter-provider.ts` | Keep | Entry forms |
| `src/memory-search/memory-search.ts` | Modify | `searchSemanticMemory`; `searchEpisodicMemory`; the notes' words |
| `src/memory-search/domain/memory-search-models.ts` | Modify | The semantic result types |
| `src/memory-search/semantic/semantic-memory-search.ts` | Add | DS-002 |
| `src/memory-search/semantic/memory-owners.ts` | Add | `ownerOf(folder)` |
| `src/memory-search/semantic/document-sections.ts` | Add | Files of a folder into sections; skips links, other file types and sections with only a heading |
| `src/memory-search/semantic/section-text-match.ts` | Add | Word matches over sections, in memory |
| `src/memory-search/search/snippet.ts`, `alternate.ts` | Add | Moved out of the service |
| `src/memory-search/search/memory-search-service.ts` | Modify | Uses both |
| `src/utils/markdown-headings.ts` | Add | Headings outside code fences |
| `src/agent-execution/prompt/markdown-heading-containment.ts` | Modify | Uses it |
| `src/api/graphql/types/memory-search.ts`, `src/memory-search/evaluation/memory-search-evaluation.ts`, `scripts/evaluate-memory-search.mjs` | Modify | The renamed call only |
| `src/agent-memory/services/agent-semantic-memory.ts`, `src/agent-memory/store/agent-memory-layout.ts` | Modify | List the agents' folders; the ID a folder name holds, beside `definitionFolderName` |
| `src/memory-search/index/*`, `src/memory-search/pipeline/*`, `src/memory-search/search/secret-masker.ts` | Keep | Reused as they are |
| `docs/modules/memory_search.md`, `agent_memory.md`, `agent_tools.md`, `embeddings.md`; `GLOSSARY.md` (repository root) | Modify | The new behavior and words |

## Folder Boundary Check

| Folder | Clear | Risk | Justification |
| --- | --- | --- | --- |
| `memory-search/semantic` | Yes | Low | One concern, four files; beside `search/` (past work) |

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

## What SR-005 changes in the code

SR-004 is built on this branch. The difference:

| File | Change |
| --- | --- |
| `src/agent-tools/memory/asking-agent.ts` | Remove, with its tests: nobody else needs who asks |
| `memory-tool-manifest.ts` | `searchSemanticMemory(query)`; `owner` in place of `scope` |
| `memory-tool-contract.ts` | The new description |
| `memory-search-models.ts` | `owner: string` in place of `scope` |
| `memory-search.ts` | No agent definition ID; the definition service as a dependency |
| `semantic-memory-search.ts` | All folders, one collection, item IDs from the memory folder, no merging of two folders, `owner` |
| `memory-owners.ts` | Add |
| `agent-semantic-memory.ts`, `agent-memory-layout.ts` | `agentFolders`, `definitionIdOf` and the rule behind it |
| Unit and E2E tests, docs, glossary | Every place that says "own and global" or tests that another agent's document is not found |

Unchanged: `document-sections.ts`, `section-text-match.ts`, `snippet.ts`, `alternate.ts`, `markdown-headings.ts`, the renamed boundary methods, `memory_type`, the whole episodic side.

## Change / Refactor Sequence

1. Extract snippet, alternation and headings; rename to `searchEpisodicMemory`. No behavior change; existing tests stay green.
2. `semantic/` and `searchSemanticMemory`.
3. The manifest's two groups, the description.
4. Docs and glossary.

For SR-005, from the current branch: the folders and `memory-owners`; then the search and its result; then the tool; then the tests, docs and glossary.

## Key Tradeoffs

- **Lessons are read at each search, not indexed on disk.** An agent finds what it wrote a second ago, and there is no index to keep in step. It costs tens of milliseconds today, about a third of a second at 1,000 documents (S-1). If the documents ever grow far beyond that, a stored index can be added behind `SemanticMemorySearch` without changing the contract.
- **Meaning matching for lessons.** It finds more (17 of 20 in the first three against 13 by words, L-1) for one call to an existing owner. Until its meaning index is built in the background, a document is matched by words only. The first search on this node starts about 3.5 minutes of embedding for all 1,521 sections (L-4), once; some 20 minutes for 1,000 documents. After that only changed sections are done again, wherever they move in the document (W-1).
- **Every agent's documents, by match alone.** An agent learns from the others, and the code is simpler: one collection, no asking identity. The price: its own document is pushed down at times (first three: 14 of 20 instead of 17), and other agents' notes become visible (accepted by Ryan). Five results stay: ten would have found no more of the expected documents (L-4).
- **`owner` as one text**, looked up by ID per result. A list of all definitions would be one call but leaves out an Org's agents; it is used only for a shortened folder name, which cannot be read back. Such names come from application teams, which the list has.
- **Both groups by default**: at most about 4,000 characters more. An agent starting a job needs no second call and cannot forget one memory. `memory_type` costs a few lines; no test run used it (X-3).

## Risks

- EXP-02 to EXP-06 are small: one article scenario, one model, five to eight runs, a stub. AC-007 adds a live run with another agent's fitting lesson in the memory.
- Which other agents' lessons help in real work was not measured; only questions about my own and the global documents were judged.
- Any agent can now see parts of any other agent's notes, at whatever model provider it runs. Accepted by Ryan; a rule for it is #497.
- Matching can return unrelated lessons, more often with more documents (L-2, L-4). There are at most five, and the agent sees headings and snippets.
- The installed embedding model is English: a question in another language can miss a lesson (L-1).
- Only Markdown files are searched. A script in the folder is found only through a document that names it; on this node that concerns mainly one agent's folder, with 120 scripts and other files.

## Design Walk (Mandatory)

| Walk | Result | What failed and what changed |
| --- | --- | --- |
| UC-001 | Fixed | With another agent's fitting lesson the earlier journal stayed closed (EXP-04); the description now says to open both, first |
| UC-002, first run of a new agent: empty folder | Pass | It gets every agent's lessons; the result does not depend on who asks |
| UC-002, an Org's agent; an application team's agent with a shortened folder name; a deleted agent; an unreadable definition | Fixed | The list of definitions misses the first, decoding misses the second; lookup by ID, the list only for shortened names, else the ID |
| UC-002, no journal index | Fixed | Lessons first sat behind the "index has content" check; they are now a separate method |
| UC-002, no model on disk | Fixed | `EmbeddingIndex.search` could start a download; it is asked only when the model is on disk |
| UC-002, a document edited just before | Fixed | Identity by lines lost every later vector; now by text |
| UC-002, some sections not embedded yet; a model that fails to load | Fixed | `coverage` had no rule for them |
| UC-002, a key in a heading | Fixed | Nobody masked the heading, and the edge to the masker was missing |
| UC-003, UC-005 | Pass | Same code path |
| UC-004 | Pass | The other search is not run |
| Two agents search at the same time | Pass | Both bring the one collection in step with the same files, as the global one before |
| Overlap, dependencies, change inventory | Pass | - |

## Guidance For Implementation

- Reproduction to start from: None (not a bug).
- Take the description from `tool-description.txt` as one paragraph. If a sentence must change, say so in the handoff, because the tested text is the evidence for REQ-006.
- `owner` in tests: use the real definition service's records for a standalone, a team, an org and an application team agent, not only a fake map.
- `MemoryOwners` logs a definition that cannot be read, with the ID and the reason, and goes on.
- AC-009: plant a key in a heading as well as in the text.
- AC-004: run the same queries before step 1 and after step 4 on one fixture index and compare the past-work results.
- Follow `TESTING.md`; the live check extends `tests/e2e/runtime/memory/search-memory-default-tool-live.e2e.test.ts`.
