# Investigation Notes

## Investigation Meta

- Package: `autobyteus-512-memory-searches` (Project Task autobyteus-512, FU-004 only)
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-512-memory-searches`, `codex/autobyteus-512-memory-searches`
- Base and finalization target: `origin/personal` @ `4f85e08da4` (fetched 2026-12-22)
- Current solution revision: SR-005
- Authorities read: `solution-designer` SKILL.md, `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`; `design-principles.md`, `design-spec-template.md`; project `DESIGN.md` (complete, 2026-12-22)
- Limits: `get_project_task` refuses other Tasks (`TASK_READ_OUT_OF_SCOPE`), so #233, #497, #651 and #678 are known only through repository documents, the Task description, my role's own earlier run (#651) and the uncommitted #678 worktree.

## The motivating case, 2026-12-19 (autobyteus-879 learning from 758)

| ID | Finding | Source | Established |
| --- | --- | --- | --- |
| E-1 | 05:18:18: the new writer searched "Build and Run Any Vertical AI Application on AutoByteus article". Of 10 runs returned, the first two were the 758 writer (`…1608b0d3…`) and the 758 reviewer (`…51daadf2…`); each result carries its journal's absolute path. | run `article_writer_39c5c7327d354b6ba7fca474aca6a8e5`, `raw_traces_000001.jsonl` records 32, 34 | Read |
| E-2 | 05:18:06-09: before that, it listed and read its own semantic folder (index, lessons) and global documents, unprompted. | same run, `work_journal_000001.md:20-91` | Read |
| E-3 | No sign was found that it opened the 758 journals before 05:30:07, after the PM sent it the paths. (Search of its journal text for the two folders; a long command shown shortened could be missed.) | same file, 3418-3593 | Read |
| E-4 | The PM looked in `task-results`, then asked the old writer for the path. No memory search by the PM was found in that journal file. The old writer, asked at 05:28:55, gave exact paths by 05:29:23 without a path in its prompt. | PM `work_journal_000043.md:3366-3490` | Read |
| E-5 | Ryan, 05:32:26: asks for a search of episodic and one of semantic memory, and whether the episodic path belongs in the system instruction, because agents "don't know" it; and says the episodic search is "not just its own". | same file, after 3490 | Read |

Conclusion: the search found the right journals. What failed was use: nothing told the writer that these were a predecessor's experience worth opening before similar work. The description names "do you remember" and "last time", not "you are about to do a similar job".

## Current behavior

| ID | Finding | Source | Established |
| --- | --- | --- | --- |
| C-1 | `search_memory {query, limit?}` searches Work Journals of every run on the node except the asking run. No scope, no semantic memory. Every agent has it. | `src/agent-tools/memory/`, `runtime-agent-tool-exposure.ts`, `docs/modules/memory_search.md` | Read |
| C-2 | Every agent has its own semantic folder and the global one, and its prompt names both. No team-level semantic memory exists. | `carpenter-prompt-sections.ts`; tickets/done/semantic-memory-for-every-agent | Read |
| C-3 | Each agent definition has a catalog of its runs, `memory/episodic/<name>/catalog.md`; the prompt does not name it. | `docs/modules/agent_episodic_catalog.md` | Read |
| C-4 | The index holds 4,311 runs, 9,051 journal files, 1,550,467 chunks. `TEAM_MEMBER` rows (3,371) have a team name but no agent definition ID and no team definition ID. Discovery already has the agent ID (`attribution`) and reads the team tree, which holds `teamDefinitionId`. | read-only SQL; `memory-run-mapping.ts`; `run-folder-discovery.ts` | Measured / Read |
| C-5 | The catch-up at server start rewrites every found run's record (`upsertRun`), so new identity fields should need no rebuild. To prove in design. | `memory-index-pipeline.ts:270-272` | Read |
| C-6 | `search_memory` is listed in 5 agent configs and named in 3 skills in `autobyteus-agents`, and in the built-in Model Router's request text and two skills. | grep | Read |
| C-7 | The tool description is about 1,440 characters. | count | Measured |
| C-8 | Agents with file tools can already open other agents' semantic folders: the new writer read the Model Router's (05:18:56). Files, not the search, are today's boundary. | run in E-1, `work_journal_000001.md:769` | Read |

| C-9 | No program parses the tool's result: the Memory page uses its own GraphQL query and never reads `note`; the journal renderer shows only the query. The Model Router's texts name the tool to find journal lines, which stays true. | grep over `src`, `autobyteus-web`; `discovery-tool-converters.ts:14-15`; `memorySearchStore.ts:204-213` | Read |

## Measurements (`evidence/scope-and-semantic-probe.txt`; read-only, word matching only, no meaning tier)

- (M-1) Episodic, 3 questions about the article team, article-team runs in the top 10: node-wide 2, 3, 3 (first at rank 6, 3, 6); filtered to the team 10, 10, 10 by construction, and faster (101-475 ms against 277-1,704 ms, one run each).
- The real tool (words and meaning) on the first question: 6 of 10 were article-team runs; the PM's run was first.
- Semantic: 171 Markdown files, 1.5 MB on the node, in 18 non-empty agent folders and the global one. The largest agent folder has 142 files of any kind; the most Markdown files in one folder is 31. Own plus global splits into 136 sections (Solution Designer) and 234 (article writer), indexed in memory in 4-17 ms.
- Semantic, word matching: of the 3 Solution Designer questions whose answer I know, the right file came first for 2; the third missed the right rule in its top 3. The 3 article questions were not judged. Meaning matching: see L-1.

## Earlier decisions

- #651 (2026-11-26): no episodic path in the prompt. 24 runs (Haiku, synthetic data, no search tool): 12/12 correct with the line and 12/12 without; about one step fewer with it; fewer answers doubting whose history it was (2/12 against 6/12). One real catalog was 320 KB. (My role's run `solution_designer_4089c8ac…`, `work_journal_000002.md:5222-5420`.)
- #496: Ryan chose node-wide search for every agent, privacy deferred, own memory to rank first later. Own-runs design at `cf29ff1cd8`.
- #497: the privacy rule, parked (FU-001 in the #496 follow-ups).
- #678: a Memory Hub across nodes, awaiting Ryan's answers; its search would label each result's node.
- #233: semantic memory as facts built from episodes, with sources and approval. Per `tickets/done/work-journal-search/requirements-doc.md:37`.

## Architecture investigation (2026-12-22, after approval)

| ID | Finding | Source | Established |
| --- | --- | --- | --- |
| A-1 | Both entry forms know only the asking run's ID: native `this.agentId`, MCP `session.owner.runId`. | `memory-native-tools.ts:26`; `memory-tools-mcp-adapter-provider.ts:14` | Read |
| A-2 | The active run holds the agent definition ID and the member context: `AgentRunManager.getActiveRun(runId).config`. The member context has no team definition ID; its builder has it (`teamContext.teamNode.teamDefinitionId`). | `agent-run-manager.ts:187`; `agent-run.ts:149`; `agent-run-config.ts:7,14`; `member-execution-context.ts`; `member-team-context-builder.ts` | Read |
| A-3 | No import cycle when the tool module imports `AgentRunManager`: of the memory tool files, only the contract file is reachable from it. | import walk over 538 files | Measured |
| A-4 | A run's own semantic folder is prepared from the same `agentDefinitionId`. | `agent-semantic-memory.ts` `prepareForRun` | Read |
| A-5 | Both search tiers cut to a node-wide limit before runs are known: 4,000 text chunks and 300 cards. A filter must apply before the cut. | `memory-search-service.ts:20-22`; `memory-search-store.ts:115`; `embedding-index.ts` `nearest` | Read |
| A-6 | An index run record is JSON in one column, and every found run is written again on `catchUp`, whose status is `building`; a changed `SCHEMA_VERSION` deletes the index. | `memory-search-store.ts:24-37`; `memory-index-pipeline.ts:255-277` | Read |
| A-7 | `EmbeddingIndex.search` syncs, applies the model's relevance rule and may start a download; `activeModelOnDisk()` tells before. Project Task search is the precedent. `nearest` has no relevance rule. | `embedding-index.ts:103-140`; `project-task-search-service.ts` | Read |
| A-8 | A run's tool receives only its semantic folders as extra folders, not the memory folder. | `preparedSemanticMemoryFolders` | Read |
| I-1 | All 3,372 team-member runs have a readable team definition ID and agent definition ID; 23 team names, none with two IDs. Runs without a team: 591 with an agent ID, 225 without. 115 Org members, 9 folders without a record. | read-only script over this node, 2026-12-22 | Measured |
| L-1 | Lessons, 20 paraphrased questions with the expected file written down first; expected file in the first 3: words 13, meaning 17, both alternated 17; in the first 5: 16, 18, 18. Six exact-word questions, first place: words 6, meaning 4, both 6. A German and a Chinese question were missed by all (English model). | `evidence/lessons-matching/result.txt` | Measured (my own and the global folder only) |
| L-2 | An unrelated question returns 0 meaning matches with the relevance rule, 33-36 files without it. Word matches can still be noise ("football results of last weekend": 5). | same; `contract-result.txt` | Measured |
| L-3 | The designed rule on real folders: at most 4,000 characters for the group, 25-222 ms; the first search ever answered by words in 41 ms while about 40-48 s of embedding ran. | `contract-result.txt`, `result.txt` | Measured |
| X-1 | EXP-01: opened a journal new 5/5, old 4/5: no clear difference; the old runs listed the ten-run memory folder, which the product does not give them. | `evidence/EXP-01/` | Measured |
| X-2 | EXP-02, product-like access: searched 5/5 against 2/5, opened 5/5 against 2/5. The filter was used in none of the 10 new runs of both. | `evidence/EXP-02/` | Measured (one task, one model, a stub) |
| X-3 | EXP-03, the final description with the optional `memory` category: 5 of 5 runs starting a job searched both and opened the earlier journal; 3 of 3 review runs did too. No run set `memory`. | `evidence/EXP-03/` | Measured (same limits) |
| S-1 | Synthetic folders, about 4 sections per document, first search by words: 50 documents 19 ms, 200: 69 ms, 1,000: 332 ms, 3,000: 1,063 ms. Embedding took about 0.3 s per section (L-3), so some 20 minutes for 1,000 documents, in the background, once (calculated). | `evidence/lessons-matching/scale-result.txt` | Measured / Calculated |
| S-2 | Real folders: at most 31 Markdown files per agent. The API/E2E engineer's has 142 files, 22 of them Markdown, the rest mostly scripts. | file count | Measured |
| W-1 | The complete contract on synthetic data with the built server of the base commit: all 36 checks pass (SR-005: every agent, owners). The first version (21 checks) identified an item by file and line and said "by words only" also when meaning matches were returned; both are corrected (ARCH-REV-001). | `evidence/contract-walk/result.txt` | Measured |
| W-2 | A section added at the top of a document of 40 sections: identified by file and line, 41 of 41 are embedded again and none is found by meaning until then; identified by text, 1 of 41. | reviewer's probe, `evidence/architecture-review/result.txt` | Measured |
| L-4 | Every agent's documents (190, 1,521 sections), the 20 questions of L-1 whose expected file is in my own or the global folder. Expected file in the first 3: 14 (own and global: 17); first 5: 15 (17); exact words, first 3: 6 of 6. Other agents' documents take 67 of the first 94 places; some look useful by name, some not; the benefit was not measured. Reading 22-81 ms, word index about 40 ms, matching 12 ms; first embedding 213-223 s, once, in the background. An unrelated question can bring noise: "football results" 5 results, 20 sections by meaning (own and global: 5 and 2). | `evidence/lessons-matching/all-agents-result.txt` | Measured |
| O-1 | A semantic folder is named by the encoded definition ID, not the display name; above 255 bytes it is shortened and ends in `#` and a hash, so the ID cannot be read back. 16 of this node's 18 folders get a name from definition files; `image-designer` has none left, and one belongs to an application, whose files were not read. | `agent-memory-layout.ts` `definitionFolderName`; `evidence/owner-names/` | Read; Measured |
| O-2 | A definition carries `name`, `ownerTeamName`, `ownerOrgName`. `getAgentDefinitionById` resolves every kind of ID. `getAgentDefinitionsWithTeamLocal` includes application team agents but leaves out an Org's own agents and those of its teams. | `agent-definition-service.ts:256-300`; `agent-org-folder-reader.ts:86-119` | Read |
| O-3 | No import cycle when `memory-search` uses `AgentDefinitionService`: from it, 179 files are reachable, of `memory-search` only `settings/memory-search-settings.ts`. | import walk | Measured |
| X-4 | EXP-04 to EXP-06: with a fitting lesson of another agent in the result, the earlier journal was opened in 2 of 5 runs, with one more sentence in 6 of 8, with "open files from both groups" at the front of the description in 8 of 8. Another role's misleading rule was followed in 0 of 21; the useful lesson was used in 21 of 21. | `evidence/EXP-04/` to `EXP-06/` | Measured (one task, one model, a stub) |
| W-3 | `activeModelOnDisk()` also answers false for a model that failed to load; `search` reports `done` of `total` while indexing, together with the matches it already has. | `embedding-index.ts` `activeModelOnDisk`, `readinessOf`, `query` | Read; walked |

## Supplement inventory

| Path | Purpose | Status |
| --- | --- | --- |
| `evidence/scope-and-semantic-probe.py`, `.txt` | The first measurements | Evidence only |
| `evidence/lessons-matching/` | L-1 to L-4 | Evidence only |
| `evidence/EXP-01/` to `EXP-06/` | X-1 to X-4 | Evidence only |
| `evidence/owner-names/` | O-1 | Evidence only |
| `evidence/contract-walk/` | W-1 | Evidence only |
| `tool-description.txt` | The description agents read (REQ-006) | Behavior-defining; SR-005 text |

## Unknowns

- Whether agents behave the same with the real search and on other runtimes: AC-007's live run.
- How useful other agents' lessons are in real work: L-4 judged only questions about my own and the global documents.
