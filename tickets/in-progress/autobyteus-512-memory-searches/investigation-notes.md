# Investigation Notes

## Investigation Meta

- Package: `autobyteus-512-memory-searches` (Project Task autobyteus-512, FU-004 only)
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-512-memory-searches`, `codex/autobyteus-512-memory-searches`
- Base and finalization target: `origin/personal` @ `4f85e08da4` (fetched 2026-12-22)
- Current solution revision: SR-001
- Authorities read: `solution-designer` SKILL.md, `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`; project `DESIGN.md` (rules 1-14, start simple)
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

## Measurements (`evidence/scope-and-semantic-probe.txt`; read-only, word matching only, no meaning tier)

- Episodic, 3 questions about the article team, article-team runs in the top 10: node-wide 2, 3, 3 (first at rank 6, 3, 6); filtered to the team 10, 10, 10 by construction, and faster (101-475 ms against 277-1,704 ms, one run each).
- The real tool (words and meaning) on the first question: 6 of 10 were article-team runs; the PM's run was first.
- Semantic: 171 Markdown files, 1.5 MB on the node, in 18 non-empty agent folders and the global one. The largest agent folder has 142 files. Own plus global splits into 136 sections (Solution Designer) and 234 (article writer), indexed in memory in 4-17 ms.
- Semantic, word matching: of the 3 Solution Designer questions whose answer I know, the right file came first for 2; the third missed the right rule in its top 3. The 3 article questions were not judged. Meaning matching is not measured.

## Earlier decisions

- #651 (2026-11-26): no episodic path in the prompt. 24 runs (Haiku, synthetic data, no search tool): 12/12 correct with the line and 12/12 without; about one step fewer with it; fewer answers doubting whose history it was (2/12 against 6/12). One real catalog was 320 KB. (My role's run `solution_designer_4089c8ac…`, `work_journal_000002.md:5222-5420`.)
- #496: Ryan chose node-wide search for every agent, privacy deferred, own memory to rank first later. Own-runs design at `cf29ff1cd8`.
- #497: the privacy rule, parked (FU-001 in the #496 follow-ups).
- #678: a Memory Hub across nodes, awaiting Ryan's answers; its search would label each result's node.
- #233: semantic memory as facts built from episodes, with sources and approval. Per `tickets/done/work-journal-search/requirements-doc.md:37`.

## Supplement inventory

| Path | Purpose | Status |
| --- | --- | --- |
| `evidence/scope-and-semantic-probe.py`, `.txt` | The measurements above | Evidence only |

## Unknowns

- Whether a better description makes agents open predecessors' journals: untested. Needs a before/after run on the model Ryan uses.
- Meaning-match quality on semantic documents.
- How many team members' runs have a readable team and agent definition.
