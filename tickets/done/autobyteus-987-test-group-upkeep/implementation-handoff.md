# Implementation Handoff: autobyteus-987

## Upstream Artifact Package

- Route: the Solution Designer finishes this ticket itself, at Ryan's wish. This result goes to `/solution_designer`, not to API/E2E.
- Requirements, design, investigation, solution history: `requirements-doc.md`, `design-spec.md` (SR-005), `investigation-notes.md`, `solution-revision-record.md` in this folder.
- Supplement: `evidence/role-texts-analysis.md` (section 7 holds the role texts).
- Design review: `N/A — not applicable`. No implementation revision record was written, because only the comparison and this file were asked for.

## Current Implementation Summary

- Cycle: `Initial`. Related solution revisions: SR-001 to SR-005.
- **Superrepo**, branch `codex/autobyteus-987-test-group-upkeep`, base `c6f7f8ce80`:
  - `8d6808bea8`: the split. 38 files moved, 7 other files updated (the catalog among them).
  - `a5c6558261`: the rule in `TESTING.md`.
- **`autobyteus-agents`**, same branch name, base `a71d375`: `14e4016`, the 8 role texts.
- Nothing is pushed or merged. The ticket folder is not committed.

## Routing Classification (Mandatory)

- Task size `Medium`, architecture risk `Low`: `Confirmed`. No product code changed, no assertion changed, no change to `scripts/test-catalog/`.
- Design impact: `None`.

## Reviewed Behavior Implementation Trace

| UC / AC | Implemented where | Result |
| --- | --- | --- |
| UC-001, AC-001 | `TESTING.md` "Keeping the catalog true"; `TEST-CATALOG.md` "Keep it true"; implementation engineer's skill and handoff template | Texts in place |
| UC-002, AC-001 | API/E2E engineer's skill, coverage investigation and testing guideline templates | Texts in place |
| UC-003, AC-001 | Code reviewer's skill and report template; `shared/ticket-scope.md` | Texts in place |
| UC-004, AC-004 | `TEST-CATALOG.md`: 68 groups, 28 + 14 + 10 files in the three new ones, kind 10 | IMP-03 |
| UC-005 | The skills' `N/A — no test catalog` sentences are unchanged; the new bullets start "With a test catalog" | Read |
| UC-006, AC-005 | The 38 moves and the relisted folders | IMP-01, IMP-02 |
| AC-006 | Every file that names a moved path | IMP-04 |
| AC-002, AC-003 | Blind runs | Not done here; the Solution Designer runs them |

- Changes stayed within the Scope Guardrail: `Yes`.

## Where The Result Differs From The Design, Or Goes Beyond It

- **No package reviewer checked the role texts** (DEC-009).
- **Three wording changes to section 7's role texts**, recorded under "Final check" in the analysis copy in the agents worktree (`tickets/in-progress/se-test-group-upkeep-987/`), not in `evidence/role-texts-analysis.md`:
  - The reviewer first checks the Group Evaluation, then records `Not Applicable`. The adopted text named the steps in the other order.
  - The Group Evaluation is an item of its own in the test-code review list.
  - Both tables say `None` when the ticket touches no test.
- **Runtime groups' "Proves" lines** in the catalog gained a few words for the tests they received. The design asked only for their "Code" lines.
- `src/runtime-management/` has no `antigravity` folder. That group's "Code" line names `antigravity-*.ts` instead.
- `agent_runtimes.md` "Tests" also names the two new unit folders.

## Known Risks

- **One mixed file.** `agent-runtime-status-service.test.ts` stays in `runtime-availability`, as designed. Most of it is about checks and sign-in, but it also has suites for updating and switching a runtime's channel. Separating those means splitting a test file, not moving one.
- Whoever has a branch that adds a test to an old `runtime-management` folder gets a failing catalog check after merging this.

## Task Design Health Assessment Implementation Check

- Implementation matched the design's assessment: `Yes`. The group id and its emptied folders are gone; nothing keeps the old name.

## Legacy / Compatibility Removal Check

- Compatibility mechanisms: `None`. Old behavior retained: `No`. Dead code found elsewhere: `None`. No product source file changed.

## Persisted Data Transition Check

- `Not Affected`.

## Environment Or Dependency Notes

- My setup left five untracked `dist/` folders in the superrepo worktree: `applications/brief-studio`, `autobyteus-application-backend-sdk`, `autobyteus-application-devkit`, `autobyteus-application-frontend-sdk`, `autobyteus-application-sdk-contracts`. They are build output: don't commit them.

## Test Impact Plan

Written before any file moved. No product code changes, so no behavior needs a new or changed test. The tests that move or change group are the affected tests.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `runtime-management` (becomes `runtime-availability`, `runtime-accounts`, `runtime-installs`) | Every one of its 86 files moves or changes group | — |
| `claude-runtime`, `codex-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `antigravity-runtime` | They receive 32 of the 86 files. Only the received files are affected | — |
| `llm-providers` | Receives one file | — |
| `updates` | Receives one file; one of its own tests imports a helper that moves | 7 (shared test helper) |
| `others` | Runs on every ticket; its checks read `TESTING.md`, the catalog and test paths | — |

Unaffected areas:

- No product code, contract, stored data or runtime behavior changes: every other group.
- `agent-tools`: its `switch-agent-runtime-account-tool.test.ts` imports `agent-runtime-status-fixtures.ts`, which stays where it is.

Search:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| The old test folders | `git grep -nP '(tests\|__tests__\|e2e\|unit\|runtime\|graphql)/runtime-management'` outside `tickets/` | the moved tests' own headers; `agent-runtimes-resolver.test.ts`, `switch-agent-runtime-account-tool.test.ts`, `agent-runtime-rollback-notifications.test.ts` (imports) |
| Each moved file's name | `git grep -nF <name>` for all 38 | `agent-runtimes-settings-probe.mjs` (imports `account-failure-cases.mjs`), `agent-runtime-rollback-notifications.test.ts` (imports `fake-node-installer.ts`) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| The 86 files of `runtime-management` (`evidence/affected-before.txt`) | the groups above | `Still Valid` | AC-005 | Path changes only; the same names and results before and after |
| `autobyteus-server-ts/tests/unit/update-notifications/agent-runtime-rollback-notifications.test.ts` | `updates` | `Needs Update` (one import path) | AC-005 | It imports the helper that moves |
| `others` | `others` | `Still Valid` | AC-004, AC-006 | Reads the changed catalog and paths |

- Selected to run: IMP-01 to IMP-04. `others` and the gates were picked but not run; see "Not run".

### Group Evaluation

Judged from each group's file list after the split. "Before" is the base commit; the old `runtime-management` had 86 files.

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `runtime-availability` | 86 → 28 | Split and renamed from `runtime-management` | It held accounts, installs and six runtimes' own tests. What is left says which runtimes and models can be used now. One mixed file remains (Known Risks) |
| `runtime-accounts` | new → 14 | New group, files moved | Accounts, their sign-ins and Switch are a feature of their own |
| `runtime-installs` | new → 10 | New group, files moved | Installing and updating runtimes does not need the availability or account tests |
| `claude-runtime` | 47 → 62 | Still one feature; received 15 files | They test Claude's own client, settings and card |
| `codex-runtime` | 49 → 57 | Still one feature; received 8 files | They test Codex's own client, settings and card |
| `acp-runtime` | 13 → 17 | Still one feature; received 4 files | The connection and handshake of the same protocol layer |
| `grok-runtime` | 13 → 16 | Still one feature; received 3 files | Grok's capability, launch profile and usage limits |
| `deepseek-runtime` | 7 → 8 | Still one feature; received 1 file | The harness's own launch and discovery |
| `antigravity-runtime` | 66 → 67 | Still one feature; received 1 file | Whether the AGY command line can run |
| `llm-providers` | 68 → 69 | Still one feature; received 1 file | It tests `src/llm-management/services/native-model-capacity.ts` |
| `updates` | 45 → 46 | Still one feature; received 1 file, one import path changed | The received test covers the switch for update checks |

## Checks Run

All on Darwin arm64, Node v22.23.1. No gate variable was set, so gated tests skip on both sides.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Criteria | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `evidence/scripts/run-affected.sh <worktree> before evidence/affected-before.txt` | `c6f7f8ce80` | the 86 files of the old group, and the one test elsewhere whose import changes | AC-005 | `Pass` | `evidence/IMP-01-before-summary.txt` | 21 steps `exit 0` |
| IMP-02 | the same script with `evidence/affected-after.txt`, then `evidence/scripts/compare-affected.py before after evidence/try-split.txt` | `a5c6558261` | the same tests at their new places | AC-005 | `Pass` | `evidence/IMP-02-after-summary.txt`, `evidence/IMP-02-comparison.txt` | 21 steps `exit 0`; `identical`: 837 tests on each side, the same names and statuses (806 passed or `Not applicable`, 31 skipped). With one status changed on purpose, the comparison reports it and exits 1 |
| IMP-03 | `pnpm check:test-catalog`; `pnpm test-catalog:files <group>` for each group above | `a5c6558261` | `TEST-CATALOG.md`, all test paths | AC-004 | `Pass` | this row | `3749 test files in 68 groups, 735 folder lines; OK`; the base said 3749 in 66 groups |
| IMP-04 | `git grep` for the 38 old paths and the old folders, outside `tickets/`, `test-results/` and `frontend-execution-evidence/` | `a5c6558261` | the whole repository | AC-006 | `Pass` | this row | none now; the same searches find 26 and 32 lines on the base |
| IMP-05 | the agents repository's commit hook (private-info and analysis checks), `check-links.py` on the team | `14e4016` | the 8 role texts | AC-001 | `Pass` | this row | `0 broken link(s)` |

- Not run, because the remaining work was limited to the comparison and this file:
  - the `others` group;
  - both typechecks. The change renames one key in `autobyteus-server-ts/typecheck-baseline.json`, a build input, so `TESTING.md` asks for them on a fresh clone;
  - web guards, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `pnpm check:module-cycles --ticket`, and `scripts/check_secrets.sh` after the evidence is committed.
- Not run, gated: the real image node test, the live-agents test and three Claude and Codex integration files that need real accounts. They skip on the base as well.

## Frontend Rendered-Result Check

`Not Applicable`: no frontend source changed. The Settings browser probe is part of IMP-01 and IMP-02.


## The Wide Reorganization (SR-006, SR-007), By The Solution Designer

- Commits after the engineer's: `af8ebbc166` (Agent Runtimes page), `72ba04faef` (all groups, and REQ-008's sentence in `TESTING.md`), `807b6b3134` (one test to `skills`).
- After the code review: `35cefb24be` (CR-001, CR-002).
- After the second round: `a875a4e82c` (CR-005, CR-006).
- After the third round: `06e428a09a` (CR-008).
- 328 tests change group; 143 of them move folder. 80 groups, 3749 test files, 762 folder lines. No product file changed. In the moved files only paths changed (checked: no changed line without a path, outside `TESTING.md` and `TEST-CATALOG.md`).
- The parts above describe the first split. Where numbers differ, this part is right.

### Group Evaluation, all groups

A percentage is how many of that part's changes also touched the old group (603 merges). The groups not listed were reviewed and changed nothing.

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `agent-definitions` | 52 → 55 | Still one feature; received 5 `settings`; gave 2 `person-profile` | Agents and the user's own changes to them; the person's picture is no agent feature |
| `agent-tools` | 48 → 21 | Still one feature; gave 10 `collaboration`, 7 `projects`, 6 `media-tools`, 1 `runtime-availability`, 1 `runtime-accounts`, 1 `memory`, 1 `user-files` | The tool host, browser tools and shared results. It was grouped by layer |
| `antigravity-runtime` | 67 → 63 | Still one feature; gave 3 `work-journal`, 1 `running-agent-updates` | How AGY itself behaves |
| `collaboration` | 157 → 158 | Still one feature; received 10 `agent-tools`, 1 `projects`; gave 10 `team-org-definitions` | Agents working with each other, now with their tools |
| `composer` | 32 → 33 | Still one feature; received 1 `streaming` | New-chat drafts are composer drafts |
| `computers` | 59 → 58 | Still one feature; gave 1 `nodes` | Computers and the node desktop |
| `desktop-shell` | 60 → 66 | Still one feature; received 6 `settings` | The app window, its server process and that process's screens |
| `embeddings` | new → 11 | New group; received 11 `llm-providers` | 25% of its changes touch the rest of the old group |
| `extensions` | 51 → 37 | Still one feature; gave 11 `github-connection`, 3 `integrations` | Extensions only |
| `github-connection` | new → 11 | New group; received 11 `extensions` | 33% |
| `integrations` | new → 18 | New group; received 15 `node-access`, 3 `extensions` | 17% |
| `llm-providers` | 69 → 36 | Still one feature; gave 21 `model-routing`, 11 `embeddings`, 1 `runtime-availability` | Providers, their keys and model lists |
| `media-tools` | new → 9 | New group; received 6 `agent-tools`, 2 `user-files`, 1 `settings` | 0% |
| `memory` | 80 → 81 | Still one feature; received 1 `agent-tools` | Memory and its agent tool |
| `memory-sync` | 19 → 20 | Still one feature; received 1 `settings` | The sync and its settings card |
| `model-routing` | new → 21 | New group; received 21 `llm-providers` | 40% |
| `node-access` | 68 → 28 | Still one feature; gave 25 `secrets`, 15 `integrations` | Who may reach a node |
| `nodes` | new → 57 | New group; received 46 `remote-collaboration`, 9 `updates`, 1 `computers`, 1 `web-shell` | The user's nodes, how they reach each other and how they are updated; 38% |
| `orgs` | 65 → 50 | Still one feature; gave 15 `team-org-definitions` | Running an org |
| `person-profile` | new → 7 | New group; received 5 `settings`, 2 `agent-definitions` | 33% |
| `projects` | 108 → 114 | Still one feature; received 7 `agent-tools`; gave 1 `collaboration` | Projects and their agent tools |
| `remote-collaboration` | 97 → 49 | Still one feature; gave 46 `nodes`, 2 `user-files` | Agents working across nodes |
| `run-history` | 152 → 94 | Still one feature; gave 57 `run-list`, 1 `run-settings` | Stored runs |
| `run-list` | new → 57 | New group; received 57 `run-history` | The list and tree of runs in the web; 41% |
| `run-settings` | 55 → 59 | Still one feature; received 3 `settings`, 1 `run-history` | Settings of a run |
| `runtime-accounts` | 14 → 15 | Still one feature; received 1 `agent-tools` | Accounts and the tool that switches them |
| `runtime-availability` | 17 → 19 | Still one feature; received 1 `agent-tools`, 1 `llm-providers` | What is asked the same way of every runtime |
| `secrets` | new → 26 | New group; received 25 `node-access`, 1 `settings` | 10% |
| `settings` | 42 → 18 | Still one feature; gave 6 `desktop-shell`, 5 `agent-definitions`, 5 `person-profile`, 3 `run-settings`, 1 `secrets`, 1 `media-tools`, 1 `memory-sync`, 2 `updates` | Server settings and the Settings pages |
| `running-agent-updates` | new → 15 | New group; received 8 `skills`, 6 `mcp-and-tool-lists`, 1 `antigravity-runtime` | What a running agent is told when its skills or tools change |
| `skills` | 51 → 43 | Still one feature; gave 8 `running-agent-updates` | Skills and their sources |
| `mcp-and-tool-lists` | 51 → 45 | Still one feature; gave 6 `running-agent-updates` | MCP and the tools the user manages |
| `streaming` | 64 → 63 | Still one feature; gave 1 `composer` | Live run streams |
| `team-org-definitions` | new → 44 | New group; received 19 `teams`, 15 `orgs`, 10 `collaboration` | Definitions of teams and orgs change together (85%) |
| `teams` | 103 → 84 | Still one feature; gave 19 `team-org-definitions` | Running a team |
| `updates` | 46 → 42 | Still one feature; received 3 `web-shell`, 2 `settings`; gave 9 `nodes` | Update notices, the updater, the About page |
| `user-files` | 36 → 37 | Still one feature; received 2 `remote-collaboration`, 1 `agent-tools`; gave 2 `media-tools` | Files the user opens or an agent produces |
| `web-shell` | 66 → 62 | Still one feature; gave 3 `updates`, 1 `nodes` | The app frame |
| `work-journal` | 24 → 27 | Still one feature; received 3 `antigravity-runtime` | The journal, whatever the runtime |

### Checks

| Check | Commit | Result | Evidence |
| --- | --- | --- | --- |
| SD-01: every test moved after `af8ebbc166` on both sides; the seven that commit moved were run at their new path by the code reviewer (`evidence/code-review/second-commit-moves-run.txt`), by name and status | `af8ebbc166`, `72ba04faef`, `807b6b3134` | `Pass`: the same 884 server, web and desktop tests (3 need a real GitHub account or Docker and skip on both sides) and the same browser cases, except MRP-01 once | `evidence/regroup-comparison.txt` |
| SD-02: `pnpm check:test-catalog` | `807b6b3134` | `Pass` | this row |
| SD-03: old paths outside `tickets/` | `807b6b3134` | `Pass`: none | this row |
| SD-04: both typechecks on a fresh clone | `807b6b3134` | `Pass`, baselines unchanged in size | this row |
| SD-05: `others` | `72ba04faef` | **Three checks fail, and fail the same way on the base** | FU-006 |
| SD-06: module cycles, licensing, artifact hygiene, web boundary guards | `807b6b3134`; the last three at `72ba04faef` | `Pass` | this row |
| SD-07: AC-002, AC-003 with fresh agents | see there | AC-002 met, but proves little. **AC-003 not met as written** (DEC-014) | `evidence/blind-runs/README.md` |

- **Fails before and after alike:** 3 tests of `org-definition-navigation.spec.ts` (FU-002) and one case in each of five browser probes (FU-004).
- **Not run, only shown to parse and to resolve their imports:** `nodes-docker-address-probe` and the GitHub Docker node test (no node image here), `team-reload-member-freshness-probe` and the SSR cases of `settings-saved-model-refresh-cases` (they open app windows on Ryan's desktop), `chat-draft-rows-live-probe` (needs a signed-in Codex), the GitHub test against the real GitHub.
- **No package reviewer checked the role texts** in `autobyteus-agents` (`14e4016`).
