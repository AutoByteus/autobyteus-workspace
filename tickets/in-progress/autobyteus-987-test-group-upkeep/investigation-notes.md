# Investigation Notes: autobyteus-987

- Request: Project Task autobyteus-987, from `/project_task_manager` for Ryan. He chose option 2 on 2026-12-28.
- Worktree / branch: `autobyteus-987-test-group-upkeep` / `codex/autobyteus-987-test-group-upkeep`, from `origin/personal` `c6f7f8ce80`.
- Second worktree: `autobyteus-agents-987-test-group-upkeep`, same branch name, from `origin/main` `a71d375`. Finalization targets: `personal` and `main`.
- Current solution revision: SR-005.
- Authorities read: `references/requirements-engineering.md`, `TESTING.md`, `TEST-CATALOG.md`.
- Period: catalog introduced 2026-12-13 (autobyteus-823); data to 2026-12-27.

## Findings

| # | Finding | How established |
| --- | --- | --- |
| 1 | 65 groups at the end of 823, 66 now. One added (`file-shares`); none split, merged or removed. Six descriptions edited; two existing test files moved to another group. | Snapshots of the catalog in git (`987a.py`) |
| 2 | Tests grew from 3573 to 3749 files (+5%). | Same |
| 3 | `runtime-management` grew from 61 to 86 files. 23 of its 25 new files are about runtime accounts (15) or runtime installs (8). It now holds about 20 account files, 10 install files and 23 Claude/Codex client files beside its own subject, availability. The rule "a new feature gets a new group" was not applied; the plans of 498, 344, 959 and 979 list the group and do not question it. | File names sorted by topic (`987i.py`, approximate); handoffs |
| 4 | `collaboration` (157 files, the largest) holds about 10 files on writing and admitting definitions, which are not about agents talking to each other. | `987e.py`, `987g.py` |
| 5 | 87 tickets picked a median of 12 groups, 23.5% of all test files. 97% of the test files they changed were inside their picks (1961 of 2016). 38% of picked groups held a test the ticket changed. | `987d.py`; a pick without a changed test can still be right |
| 6 | Engineers use a picked group as a list of candidates and choose files in it. In 37 tickets that named their end-to-end files, the median was 6 named against 211 in the picks. Runs by folder are not counted, so the real number run is higher. | `987f.py`; handoffs of 784 and 979; API/E2E engineer's `server-e2e-runs.md` |
| 7 | Time inside test commands per ticket: median 0.76 h before the catalog (53 tickets), 0.59 h after (51). Whole-suite runs: mean 0.47 h to 0.05 h. | Raw traces on this Mac (`987c.py`) |
| 8 | After the catalog the median rose: 0.53 h, 0.58 h, then 1.18 h from 12-24. In the 42 tickets matched to their code, the median change also grew, from 18.5 to 49 source files, and median test minutes per source file stayed near level (1.29, 1.39, 1.46). Tickets of 16-60 files did rise (0.54, 0.44, 1.12 h; 3, 8 and 7 tickets). | `987h.py` |
| 9 | Batches of 100 or more test files took 4.3 h of 53.1 h (8%) in 44 tickets. | `987c.py` data |
| 10 | Two incidents tied to groups too wide to run whole. 784: the whole server end-to-end suite was started and stopped after 202 files; Ryan had asked why testing was still going on. 687: a group was picked, but its Org migration tests were red and no recorded run included their folder. | 784 execution report line 11; 687 code review report CAND-10 and the code reviewer's lesson |
| 11 | No rule asks anyone to split or merge a group. The check covers placement and format only. The code reviewer checks placement. | `TESTING.md` "Keeping the catalog true", `check.mjs`, role skills |
| 12 | No agent message or ticket report was found that proposed splitting, merging or re-cutting a group. | Keyword search over 455 journals that mention the catalog; "none found", not proof |
| 13 | `TESTING.md` gets many edits (about 35 commits since 12-13), mostly added facts about how to test something. | `git log -- TESTING.md`, read by title |
| 14 | The PM's "208" and "151" are folders, not groups: server unit `agent-execution` spans 21 groups, e2e `runtime` spans 23. | Count on the current tree |

## Limits

- Two weeks of data. Traces of the Linux workers are missing. Tickets are matched by worktree name.
- Time spent reading and choosing tests was not measured.
- Whether the rise in finding 8 comes from group structure was not isolated.

## Architecture findings (2026-12-28)

| # | Finding | Source |
| --- | --- | --- |
| 15 | No sentence in `TESTING.md`, `TEST-CATALOG.md` or the three role skills asks to evaluate a group. Tests get a "Still Valid" decision; groups get none. | Search and full read of the catalog sections, 2026-12-28 |
| 16 | The table "The change affects ..." stands under "Keeping the catalog true" without a heading of its own. | `TESTING.md:197` |
| 17 | `unit/runtime-management/{claude,codex,acp,grok,deepseek-harness}` and `integration/runtime-management/{claude,codex}` are folders of one runtime each: a catalog line moves them, no file does. | Folder list |
| 18 | `model-context-capacity.test.ts` imports only `llm-management/services/native-model-capacity`. `ClaudeRuntimeCard` and `CodexFullAccessCard` test each runtime's own setting. | Imports and test names |
| 19 | The planned split passes the real check in a throwaway clone: 3749 test files, 68 groups, 735 folder lines. 38 files move, one of them a helper. | `evidence/scripts/try-split.py`, `evidence/try-split.txt` |
| 20 | Moved paths are named in `package.json`, `typecheck-baseline.json`, two module docs and the tests' own headers. No workflow names them. | `git grep`, 2026-12-28 |
| 21 | `stores/capabilities/createBoundNodeCapabilityStore.ts` is used only by `updateChecksCapabilityStore.ts`, which only the update notification, auto-update and update-checks components use. The trial split (finding 19) still had its test in `runtime-availability`. | `git grep`, 2026-12-28 |
| 22 | Two `Low` findings in a category pass a source review (`code-review-report-template.md:279-306`), and implementation engineers are told that E2E tests belong to API/E2E (`SKILL.md:81`). So the first draft let a missing answer pass and left half a split undone. | `evidence/role-texts-analysis.md`; both lines checked 2026-12-28 |

Supplements: `report.md` (the answer given to Ryan), `follow-ups.md`, `evidence/`.
