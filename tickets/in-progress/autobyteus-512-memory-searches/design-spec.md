# Design Spec: one memory search for lessons and past work

## Solution And Approval Basis

- Current solution revision ID: SR-002
- Approved requirements baseline: SR-002, by Ryan, 2026-12-22 (quoted in [requirements-doc.md](requirements-doc.md))
- Behavior-defining supplements: none
- User approval of the design: `Pending`. Ryan asked to review it before the architecture reviewer gets it.
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md) (IDs E-, C-, A-, I-, L-, X- below)
- Authorities read (2026-12-22): `references/design-principles.md`; project `DESIGN.md`
- Conflicts between principles: none
- **[F]** marks every part that exists only for the past-work filter (REQ-005). If Ryan takes DEC-006's recommendation, the [F] parts go and nothing else changes.

## Current-State Read

`search_memory {query, limit?}` is one contract with two entry forms, native and MCP. Both pass only the asking run's ID (A-1) to `MemorySearch`, the one public boundary of `src/memory-search`, which searches a derived index of Work Journals by words and by meaning. The Memory page uses the same boundary. Nothing searches semantic memory. `AgentSemanticMemory` is the only composer of its folder paths, and `EmbeddingIndex` the only owner of vectors.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 25 source files, 9 of them [F]; most changes are a few lines. One new small area (`memory-search/lessons`).
- Architectural risk: `High`
- Risk rationale: every agent on every runtime gets a new tool result, and the change sits on a privacy boundary (REQ-002).
- Escalation trigger: a runtime whose tool call has no active run; a need to change the index schema.

## Architecture Investigation Evidence

| Evidence | Decision supported |
| --- | --- |
| A-1, A-2, A-3 | The tool module asks `AgentRunManager` who is asking |
| A-4 | Lessons use the definition ID the run's own folder was prepared from |
| A-5, M-1 | [F] The filter goes into both queries, before their limits |
| A-6 | [F] New run facts go inside the JSON record; no schema change, no rebuild |
| A-7, L-1, L-2 | Lessons match by words and by meaning, with the relevance rule, only with the model on disk |
| L-3 | Lessons are read and matched at each search; no stored lessons index |
| X-2 | The description's text |
| C-9 | The result's shape can change without another reader |

## Intended Change

`search_memory` also searches the asking agent's own and the global semantic memory. Its result has two groups, `lessons` and `pastWork`. Its description says when to search and to open what is found. [F] `pastWorkOf` narrows past work.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-004; the memory tool, `memory-search`, and [F] the two facts that say which agent and team a run belongs to.
- Derived consumers of the changed shapes: the tool result has none (C-9). `MemorySearchResult` (Memory page, evaluation): unchanged. [F] `DiscoveredRun` also feeds the episodic catalog, which ignores the new field.
- Deliberately left alone: past-work ranking, the index pipeline, the system prompt, the Memory page, the journal line `Search memory "…"`.
- Follow-ups: None.

## Terminology

- **Lesson**: a part of a semantic memory document that a search returns. It may be a rule, a preference or a fact.
- **Past work**: what the Work Journals hold.

Both go into `GLOSSARY.md` § Memory, whose "Memory search" entry changes with them.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | tool entry -> manifest -> `MemorySearch.search` -> index | tool entry -> manifest -> who asks -> lessons and past work -> one result | DS-001, DS-002, DS-003 |
| UC-002 | New | none | the same; lessons group | DS-001, DS-002 |
| UC-003 | Preserved | as UC-001 | the same; past-work group without a filter | DS-001, DS-003 |
| UC-004 [F] | New | none | the same; the filter resolved from who asks, or refused | DS-001, DS-003, DS-004 |
| UC-005 | Passing through | GraphQL -> `MemorySearch.search` | GraphQL -> `MemorySearch.searchPastWork` (renamed) | DS-005 |

## Relevant Supplemental Task Artifacts

`evidence/EXP-02/` (the description, REQ-006), `evidence/lessons-matching/` (REQ-003, REQ-007), `evidence/scope-and-semantic-probe.*` (REQ-005). Evidence only.

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: No
- Structural triggers: *a second kind of source behind one boundary*: lessons get their own owner beside the past-work search, because they differ in source, freshness and privacy. *Repeated logic*: the snippet rule, the alternation of two ranked lists and the Markdown heading rule each get one shared function instead of a copy.
- Deliberate deviations: None
- Root cause classification: `No Design Issue Found`. The 2026-12-19 failure was the tool's guidance, not its structure.
- Refactor needed now: only the three extractions above and the rename of `search` to `searchPastWork`, since `search` beside `searchLessons` would not say what it searches.
- Deferrals: None

## Data Contract (Mandatory)

- Contract location: this section
- Shown to the user: with this design, 2026-12-22; answer pending

### 1. What an agent sends

| Field | Type | Meaning | Read by |
| --- | --- | --- | --- |
| `query` | text, required | What it is looking for, in its own words | both groups |
| `limit` | 1-20, optional | Most past-work runs; unchanged. Lessons are always at most 5. | past work |
| `pastWorkOf` [F] | `my_agent` or `my_team`, optional | Whose past work. Left out: every run on this node. | past work |

Any other argument is refused, as today.

### 2. What it gets back

| Field | Meaning |
| --- | --- |
| `lessons.results[]` | Best first; at most 5, one per document |
| `.memory` | `own` or `global`: whose semantic memory the document is in |
| `.file` | The document's absolute path |
| `.lines` | The matching part, for example `12-20` |
| `.heading` | The heading that part stands under; absent when there is none |
| `.snippet` | Up to 3 lines of it, 200 characters each, secrets masked |
| `lessons.coverage` | Present only when lessons were matched by words only, and why |
| `lessons.note` | Present only when nothing matched |
| `pastWork` | Today's whole result, unchanged: `results[]`, `coverage`, `wordsNotFound`, `note` |

Each group carries its own `coverage` and `note`, so a statement about journals can never be read as one about lessons. For the same reason the two past-work notes say "in past work" instead of "in your memory". Empty fields are left out by the platform's result rule, as for every tool. An empty group still has its note, so it never disappears.

Left out on purpose, because no reader would act on them: a score, how a lesson matched, a document's date, the agent's name on an own lesson.

### 3. What the index remembers about a run [F]

Two fields more in the run's existing JSON record (`MemoryRun`), and one on `DiscoveredRun`, where they come from:

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `agentDefinitionId` | Which agent the run is a run of; null when no record says so | run mapping, from the run's attribution | the filter |
| `teamDefinitionId` | Which team held the agent; null outside a team | run mapping, from the discovered run, from the run's tree | the filter |

IDs, not names: a renamed team keeps its past work. `subject.agentDefinitionId` stays; it is the address the Memory page opens a run by.

### 4. Who is asking

Read from the active run for each call, never stored and never sent by the agent, so an agent cannot ask as another.

| Field | Meaning | Source |
| --- | --- | --- |
| `runId` | The asking run, left out of past work | the entry form, as today |
| `agentDefinitionId` | Selects the own semantic folder; [F] `my_agent` | the active run's configuration |
| `teamDefinitionId` [F] | `my_team`; null outside a team | the active run's member context (new field, set by its builder) |

### Identities, invariants and lifecycle

- A lesson is identified by its file and lines; it exists only in the answer. The document stays the truth.
- An own lesson always comes from the folder `AgentSemanticMemory.folderOf(agentDefinitionId)` of the asking agent. No other agent's folder is opened.
- Nothing new is stored, except [F] the two fields and the lesson vectors in the embedding layer's existing store: one collection per semantic folder (`semantic-memory/<folder name>`, `semantic-memory-global`), kept in step at each search.

### One example per case

Both groups found:

```json
{"lessons":{"results":[
   {"memory":"own","file":"/…/semantic/article-writer/style.md","lines":"12-20","heading":"Length","snippet":"Keep articles short: under 900 words."},
   {"memory":"global","file":"/…/semantic-global/product.md","lines":"1-6","heading":"Product","snippet":"The product is …"}]},
 "pastWork":{"results":[
   {"agent":"article_writer","team":"Article Writing Team","member":"article_writer","runId":"article_writer_1001","workspace":"/w/articles",
    "firstDay":"2026-12-08","latestDay":"2026-12-08",
    "source":"Article Writing Team / article_writer · run article_writer_1001 · 2026-12-08 · work_journal_000003.md:210-240",
    "matches":[{"journalFile":"/…/work_journal_000003.md","lines":"210-240","day":"2026-12-08","snippet":"User: too much text …","matchedBy":"text","matchedWords":["article"]}]}]}}
```

Nothing found; the journal index was never built:

```json
{"lessons":{"note":"No lessons match; try other words."},
 "pastWork":{"coverage":"Memory index not built yet: ask the user to start it on the Memory page."}}
```

A word no journal holds, but a lesson does; the meaning index of the lessons is still being made:

```json
{"lessons":{"results":[{"memory":"own","file":"/…/vault.md","lines":"3-9","heading":"Porkbun","snippet":"…"}],
            "coverage":"Lessons were matched by words only: their meaning index is still being built."},
 "pastWork":{"results":[…],"wordsNotFound":["porkbun"],"note":"Not found in past work: porkbun."}}
```

[F] `{"query":"article length","pastWorkOf":"my_team"}` from an agent outside a team:

```json
{"error":{"code":"MEMORY_TOOL_ARGUMENT_INVALID","message":"You are not in an agent team, so there is no team to search. Leave pastWorkOf out, or use my_agent."}}
```

### 5. The description agents read

The tested text is [evidence/EXP-01/new-description.txt](evidence/EXP-01/new-description.txt), 1,461 characters, about as long as today's (1,443). It starts with *when*: "Search memory before you start work like something done before (an article, a release, a design, a review), and whenever the user or the task refers to earlier work". Then it says what each group holds, and: "Results are pointers, not facts: before you start the work or answer, open the files at their lines with your file tool."

### Data Contract Validation

| UC | Flow step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Search, choose, open | both groups; `file`/`journalFile` and `lines` | nothing | Yes (EXP-02: 5 of 5) |
| UC-001 | Index incomplete or missing | `pastWork.coverage` | nothing | No at first: one shared `coverage` was ambiguous. Changed: one per group |
| UC-002 | Find a rule | `lessons` | lesson vectors | Yes (L-1) |
| UC-002 | No folder yet, no match | `lessons.note` | nothing | Yes (`contract-result.txt`: agent without a folder) |
| UC-002 | Model absent or loading | `lessons.coverage` | nothing | Yes (L-3: by words in 41 ms) |
| UC-002 | A word only lessons hold | `pastWork.note` | nothing | No at first: "Not found in your memory" would be false. Changed: "in past work" |
| UC-003 | Recall across the node | `pastWork` | nothing | Yes, same object as today |
| UC-004 [F] | Narrow to agent or team | `agentDefinitionId`, `teamDefinitionId` on both sides | nothing | Yes (I-1: all 3,372 team runs have both) |
| UC-004 [F] | Not in a team | asking `teamDefinitionId` is null | nothing | Yes: refused |
| UC-005 | Memory page | `MemorySearchResult` | nothing | Yes, unchanged |

- Checks run, all read-only or synthetic: `evidence/lessons-matching/contract-probe.mjs` (the lessons rule on real folders with the product's own matching, masking and embedding code), EXP-01, EXP-02, the identity count (I-1).
- Contract changes they caused: groups with their own `coverage` and `note`; the relevance rule for meaning (L-2); "in past work"; one result per document.
- Not checked by a prototype: [F] the filter inside the real queries. The words side was measured with equivalent SQL (M-1).

## Persisted Data / State Transition Decision

- Subject: the journal index, `<app data>/memory-search/memory-search.sqlite`: 4,311 run records and 1.55 million text parts here. Derived data.
- Change [F]: two more fields in the JSON run record. No table changes and `SCHEMA_VERSION` stays, since a new version would delete the index and make the user build it again (A-6).
- Direct use: the start catch-up writes every found run's record again before anything else, and its status says "Indexing in progress" (A-6, AC-006). Until then a record without the fields matches no filter; unfiltered searches never read them.
- Decision: `Directly Usable — No Migration`
- Lesson vectors: new derived rows in the existing embedding store; no change of its shape.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | 001-004 | - | the agent's call | the two-group result | memory tool manifest | The whole call |
| DS-002 | Bounded Local | 001, 002 | DS-001 at `MemorySearch` | query, agent definition | lessons group | `LessonSearch` | Privacy, freshness, matching |
| DS-003 | Bounded Local | 001, 003, 004 | DS-001 at `MemorySearch` | query, filter | past-work group | `MemorySearchService` | Preserved behavior |
| DS-004 [F] | Bounded Local | 004 | DS-003 at the index store | a run folder | its record with both IDs | `MemoryIndexPipeline` | How the filter's facts get there |
| DS-005 | Primary End-to-End | 005 | - | the Memory page | past work | `MemorySearch` | Must not change |

## Primary Execution Spine(s)

- DS-001: `agent -> native tool or MCP adapter -> manifest (parse; who asks; [F] resolve the filter) -> MemorySearch.searchLessons + MemorySearch.searchPastWork -> manifest (one result) -> agent`
- DS-005: `Memory page -> GraphQL -> MemorySearch.searchPastWork -> Memory page`

## Bounded Local / Internal Spines

- DS-002: `folders of the asking agent and the node -> Markdown files -> sections -> matches by words; matches by meaning -> the two lists alternated, words first -> one per document, at most 5 -> snippets`
- DS-003: as today; [F] the filter picks the runs, and both queries search only those, before their limits.
- DS-004 [F]: `run tree or metadata -> RunFolderDiscovery -> toMemoryRun -> index record`

## Spine Narratives

| Spine | Narrative | Governing owner | Off-spine |
| --- | --- | --- | --- |
| DS-001 | The manifest parses the arguments, asks for the calling run's identity, runs both searches at the same time and puts their answers side by side. If either fails, the call fails with its message, as today. | manifest | result-text rule |
| DS-002 | `LessonSearch` asks `AgentSemanticMemory` for exactly two folders, reads their `.md` files and cuts them at headings (parts of at most 2,000 characters). It matches words with an in-memory text index and, when the model is on disk, meaning with `EmbeddingIndex.search`. A file that cannot be read is skipped with a warning; a missing folder is empty. Nothing is cached: reading and indexing a folder takes 29-63 ms. | `LessonSearch` | headings, masking, snippet |
| DS-003 | The sequence of today. | `MemorySearchService` | snippet, alternation |
| DS-004 [F] | Discovery already reads the record that names the team; it now also hands on the ID. | pipeline | - |

## Spine Actors / Main-Line Nodes

Tool entry forms, manifest, `MemorySearch`, `LessonSearch`, `MemorySearchService`.

## Ownership Map

```text
memory tool manifest (src/agent-tools/memory/memory-tool-manifest.ts; existing, modified)
- Decides: the tool's result shape. After: also that both groups are searched, and [F] what my_agent and my_team mean for the asker
- Holds or writes: none   - Creates, starts, publishes: none
- Used by: DS-001, both entry forms
- Does not own: how lessons or past work are found (MemorySearch)

asking agent (src/agent-tools/memory/asking-agent.ts; planned)
- Decides: who a tool call's run is: agent definition, [F] team definition
- Holds or writes: none; reads the active run from AgentRunManager on each call
- Used by: DS-001, manifest
- Does not own: run configuration (AgentRunConfig, MemberExecutionContext)

MemorySearch (src/memory-search/memory-search.ts; existing, modified)
- Now: the subsystem's one public boundary; settings, coverage, note, index commands
- After: also searchLessons; search is renamed searchPastWork
- Creates: LessonSearch, MemorySearchService, the pipeline, the store
- Does not own: who may ask

LessonSearch (src/memory-search/lessons/lesson-search.ts; planned)
- Decides: which documents are searched, how matches are ordered, how many, when meaning is used
- Holds or writes: its collection names; the lesson items through EmbeddingIndex
- Used by: DS-002
- Does not own: folder paths (AgentSemanticMemory), vectors, relevance and models (EmbeddingIndex)

MemorySearchService (src/memory-search/search/memory-search-service.ts; existing, modified)
- Decides: the past-work order and matches. After: [F] applies the filter
- Does not own: what my_team means

RunFolderDiscovery (src/agent-memory/services/run-folder-discovery.ts; existing, modified [F])
- Decides: what a run's records say about it. After: also its team definition ID

MemberExecutionContext and its two builders (existing, modified [F])
- After: also carries the ID of the team that holds the agent; null outside a team
```

## Thin Entry Facades / Public Wrappers

| Facade | Owner behind it | Must not own |
| --- | --- | --- |
| Native tool, MCP adapter (unchanged) | manifest | any search rule |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| Markdown headings | DS-002 | `lesson-sections`, prompt headings | What a heading is, outside code fences |
| Snippet | DS-002, 003 | both searches | Which lines are shown, how long, masked |
| Alternation | DS-002, 003 | both searches | Two ranked lists into one, each item once |
| Text rule | DS-002, 003 | both searches | Words, CJK, search syntax (`memory-text-normalizer.ts`, unchanged) |

## Existing Capability / Subsystem Reuse Check

| Need | Existing holder | Decision |
| --- | --- | --- |
| The semantic folders' paths | `AgentSemanticMemory.folderOf`, `globalFolder` | Reuse |
| Meaning search with a relevance rule, no download | `EmbeddingIndex.search`, `activeModelOnDisk` | Reuse |
| Query words, CJK, search syntax | `memory-text-normalizer.ts` | Reuse |
| Masking | `secret-masker.ts` | Reuse |
| Headings outside code fences | private in `markdown-heading-containment.ts:1-40` | Extract to `utils/markdown-headings.ts` |
| Snippet, alternation | private in `MemorySearchService` | Extract |
| Who is asking | `AgentRunManager.getActiveRun(…).config` | Reuse |
| A stored text index for lessons | the journal index's store | Not used: lessons change under the agents' hands, and reading them takes milliseconds |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same everywhere | Action |
| --- | --- | --- | --- | --- |
| What was learned | `lessons` | Yes | New word for a search result; the store stays "semantic memory" | Glossary entry |
| What happened | `pastWork` | Yes | The glossary already says "finding past work" | Glossary entry |
| The boundary's methods | `searchLessons`, `searchPastWork` | Yes | Yes | Rename `search` |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Snippet rule | `MemorySearchService`, `LessonSearch` | One owner | The same rule | `search/snippet.ts` |
| 1 | Alternation | same two | One owner | The same rule | `search/alternate.ts` |
| 1 | What a Markdown heading is | prompt containment, lesson sections | One owner | The same rule | `utils/markdown-headings.ts` |
| 1 | Cutting text into parts of 2,000 characters | `journal-chunker`, `lesson-sections` | Separate owners | Journals are cut by entry and day, documents by heading; changing one does not change the other | none |
| 1 | An agent's definition ID [F] | `MemoryRun.agentDefinitionId`, `subject.agentDefinitionId` | Separate owners | A fact to filter by; an address of the Memory page that exists for one run kind only. One mapping writes both from one attribution | none |
| 1 | A run's team [F] | the live context, the stored record | Separate owners | One describes the running agent, one the past run; both come from the same Team run | none |
| 2 | Re-check | all | - | Nothing new | none |

## Ownership Boundaries

`MemorySearch` stays the only way into `memory-search`. The caller names an agent definition; it never passes a folder. The manifest is the only place that turns "my" into IDs, always from the active run.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden |
| --- | --- | --- | --- |
| `MemorySearch` | `LessonSearch`, `MemorySearchService`, store, pipeline | manifest, GraphQL, startup | Importing `lessons/` or `search/` from outside |
| `AgentSemanticMemory` | folder names | `LessonSearch` | Composing a semantic path elsewhere |
| `EmbeddingIndex` | models, vectors, relevance | `LessonSearch`, `MemorySearchService` | Reading the vector store |

## Dependency Rules

| From | To | Used by | Rule |
| --- | --- | --- | --- |
| `agent-tools/memory/memory-tool-manifest` | `agent-tools/memory/asking-agent` | DS-001 | Allowed |
| `agent-tools/memory/asking-agent` | `agent-execution/services/agent-run-manager` | DS-001 | Allowed (A-3: no cycle) |
| `agent-tools/memory/memory-tool-contract` | `agent-run-manager` or the manifest | - | Forbidden: the run manager reaches the contract, so this would be a cycle |
| `memory-search/memory-search` | `memory-search/lessons`, `agent-memory/services/agent-semantic-memory` | DS-002 | Allowed |
| `memory-search/lessons` | `embeddings/embedding-index`, `memory-search/index`, `memory-search/search/{snippet,alternate}`, `utils/markdown-headings` | DS-002 | Allowed |
| `memory-search` | `agent-execution`, `agent-tools` | - | Forbidden |

Contracts shared at runtime: None. Collaborators: `LessonSearch` gets its folders and the embedding index as constructor arguments from `MemorySearch`. The one process-wide binding used is the existing `AgentRunManager.getInstance()`, set at start before any run exists; it fails loudly when absent.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `askingAgentOf(runId)` | the calling agent | `{runId, agentDefinitionId, teamDefinitionId [F]}`; an error when the run is not active | run ID |
| `MemorySearch.searchLessons(query, agentDefinitionId)` | lessons | `{results, coverage, note}` | agent definition ID |
| `MemorySearch.searchPastWork(query, {limit?, askingRunId?, only? [F]})` | past work | today's result | `only`: `{agentDefinitionId}` or `{teamDefinitionId}` |
| `MemorySearchStore.textCandidates(ftsQuery, limit, runKeys? [F])` | text matches | only among these runs, before the limit | run keys |
| `EmbeddingIndex.nearest(collection, query, {limit, among? [F]})` | meaning matches | only items `among` accepts, before the limit | item IDs |

Nothing here only forwards.

## Interface Boundary Check

| Interface | Singular | Identity explicit | Selector risk | Action |
| --- | --- | --- | --- | --- |
| `searchLessons`, `searchPastWork` | Yes | Yes | Low | none |
| `only` [F] | Yes | Yes: a named ID, never both | Low | none |

## Subsystem / Capability-Area Allocation

| Area | Owns | Decision |
| --- | --- | --- |
| `agent-tools/memory` | contract, who asks, joining the groups | Extend |
| `memory-search/lessons` | finding lessons | Create |
| `memory-search` (rest) | finding past work | Extend |
| `agent-memory`, `agent-collaboration`, `embeddings` | the facts and the primitive the filter needs [F] | Extend |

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
| `MemoryRun` [F] | Yes | Low (see the overlap check) | none |

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

Paths under `autobyteus-server-ts/`. This is also the final file responsibility mapping; no draft differed from it.

| Path | Change | Responsibility |
| --- | --- | --- |
| `src/agent-tools/memory/memory-tool-contract.ts` | Modify | The description; [F] `pastWorkOf` in schema and parser |
| `src/agent-tools/memory/memory-tool-manifest.ts` | Modify | Runs both searches, builds the two groups; [F] resolves the filter |
| `src/agent-tools/memory/asking-agent.ts` | Add | `askingAgentOf(runId)` |
| `src/agent-tools/memory/memory-native-tools.ts`, `src/agent-tools/mcp/providers/memory-tools-mcp-adapter-provider.ts` | Keep | Entry forms |
| `src/memory-search/memory-search.ts` | Modify | `searchLessons`; `searchPastWork`; the notes' words |
| `src/memory-search/domain/memory-search-models.ts` | Modify | The lesson types; [F] two fields on `MemoryRun` |
| `src/memory-search/lessons/lesson-search.ts` | Add | DS-002 |
| `src/memory-search/lessons/lesson-sections.ts` | Add | Files of a folder into sections; skips links and other file types |
| `src/memory-search/lessons/lesson-text-match.ts` | Add | Word matches over sections, in memory |
| `src/memory-search/search/snippet.ts`, `alternate.ts` | Add | Moved out of the service |
| `src/memory-search/search/memory-search-service.ts` | Modify | Uses both; [F] applies the filter |
| `src/utils/markdown-headings.ts` | Add | Headings outside code fences |
| `src/agent-execution/prompt/markdown-heading-containment.ts` | Modify | Uses it |
| `src/api/graphql/types/memory-search.ts`, `src/memory-search/evaluation/memory-search-evaluation.ts`, `scripts/evaluate-memory-search.mjs` | Modify | The renamed call only |
| `src/agent-memory/domain/discovered-run.ts`, `services/run-folder-discovery.ts` | Modify [F] | `teamDefinitionId` |
| `src/agent-org-execution/services/agent-org-execution-tree-location-service.ts` | Modify [F] | The team definition ID of an Org's team member |
| `src/memory-search/runs/memory-run-mapping.ts` | Modify [F] | Writes both IDs |
| `src/memory-search/store/memory-search-store.ts`, `src/embeddings/embedding-index.ts` | Modify [F] | Narrow before the limit |
| `src/agent-collaboration/execution/domain/member-execution-context.ts` | Modify [F] | `teamDefinitionId`, required, may be null |
| `src/agent-team-execution/services/member-team-context-builder.ts`, `src/standalone-agent-run-root/services/standalone-run-agent-context-builder.ts` | Modify [F] | Set it: the Team run's definition; null |
| `src/agent-memory/services/agent-semantic-memory.ts`, `src/memory-search/index/*`, `src/memory-search/pipeline/*`, `src/memory-search/search/secret-masker.ts` | Keep | Reused as they are |
| `docs/modules/memory_search.md`, `agent_memory.md`, `agent_tools.md`; `GLOSSARY.md` (repository root) | Modify | The new behavior and words |

## Folder Boundary Check

| Folder | Clear | Risk | Justification |
| --- | --- | --- | --- |
| `memory-search/lessons` | Yes | Low | One concern, three files; beside `search/` (past work) |

## Legacy Removal Policy (Mandatory)

- Obsolete paths: the old description, the flat result, the name `search`.
- Compatibility wrappers or dual paths kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced by |
| --- | --- | --- |
| The flat tool result | Two groups | `lessons`, `pastWork` |
| `MemorySearch.search` | Does not say what it searches | `searchPastWork` |
| Private `interleave` and the snippet lines in `MemorySearchService` | Used twice now | `alternate.ts`, `snippet.ts` |
| Private heading and fence rules in `markdown-heading-containment.ts` | Used twice now | `markdown-headings.ts` |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision | Instead |
| --- | --- | --- |
| Keep the flat fields beside the groups | Rejected | No reader needs them (C-9) |
| A new index version so that the fields are filled [F] | Rejected | It would delete the index; the start catch-up fills them |

## Concrete Examples / Shape Guidance

See One example per case. Avoided shape: one mixed list with a `kind` on each row. It would need a common ranking of two things that do not compare, and long journal matches would push lessons out.

## Change / Refactor Sequence

1. Extract snippet, alternation and headings; rename to `searchPastWork`. No behavior change; existing tests stay green.
2. `lessons/` and `searchLessons`.
3. `asking-agent`, the manifest's two groups, the description.
4. [F] The two IDs from their records to the index and the live context; then the filter in store, embedding index, service and contract.
5. Docs and glossary.

## Key Tradeoffs

- **Lessons are read at each search, not indexed on disk.** An agent finds what it wrote a second ago, and there is no index to keep in step. It costs tens of milliseconds.
- **Meaning matching for lessons.** It finds more (17 of 20 in the first three against 13 by words, L-1) for one call to an existing owner. The first search after a new folder is by words only.
- **Every search returns both groups**: at most about 4,000 characters more. Agents need no second call and no choice.

## Risks

- EXP-02 is small: one task, one model, five runs per arm, a stub. AC-007 adds a live run.
- Lesson matching was judged on my own and the global folder only.
- Word matching can return unrelated lessons (L-2). There are at most five, and the agent sees headings and snippets.
- The installed embedding model is English: a question in another language can miss a lesson (L-1).
- [F] If the start catch-up fails, a filter finds too little until the next one.

## Design Walk (Mandatory)

| Walk | Result | What failed and what changed |
| --- | --- | --- |
| UC-001 | Pass | - |
| UC-002, first run of a new agent: empty folder | Pass | Global lessons still found |
| UC-002, no journal index | Fixed | Lessons first sat behind the "index has content" check; they are now a separate method |
| UC-002, no model on disk | Fixed | `EmbeddingIndex.search` could start a download; it is asked only when the model is on disk |
| UC-003, UC-005 | Pass | Same code path without a filter |
| UC-004 [F], a predecessor outside the first 4,000 text parts | Fixed | The filter moved into the queries |
| UC-004 [F], a new agent's first call, its run not indexed yet | Fixed | Who asks comes from the active run, not from the index |
| UC-004 [F], outside a team | Pass | Refused |
| Overlap, dependencies, change inventory | Pass | - |

## Guidance For Implementation

- Reproduction to start from: None (not a bug).
- Take the description from `evidence/EXP-01/new-description.txt` as one paragraph. If a sentence must change, say so in the handoff, because the tested text is the evidence for REQ-006.
- AC-004: run the same queries before step 1 and after step 4 on one fixture index and compare the past-work results.
- Follow `TESTING.md`; the live check extends `tests/e2e/runtime/memory/search-memory-default-tool-live.e2e.test.ts`.
