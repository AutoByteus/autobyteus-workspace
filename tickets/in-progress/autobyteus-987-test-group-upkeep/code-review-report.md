# Code Review Report: autobyteus-987

## Review Round Meta

- Review Entry Point: `Implementation Review`, asked for by Ryan (the Medium / Low route does not select one)
- Reviewed this round: superrepo `a6ec56f4ba..adc175d3dd`; `autobyteus-agents` `14e4016..4d673bf` (round 1: up to `b847cbc66d` and `14e4016`)
- Read as context: `requirements-doc.md`, `design-spec.md`, `solution-revision-record.md` (SR-001 to SR-009), `investigation-notes.md`, `implementation-handoff.md`, `follow-ups.md`, `evidence/`
- Design review, API/E2E and delivery records: `N/A`
- Code Review Revision Record: `code-review-revision-record.md`. Current: `CRR-002`, round 2, `Targeted Delta Review`: the changes stay within CR-001 to CR-004 and the four corrections of the package team's evaluation
- Task size / risk: `Medium` / `Low`, confirmed. No product source file changed, so there is no source-file size audit and no dependency graph to compare.

## Prior Findings

| Finding | Result | Checked |
| --- | --- | --- |
| CR-001 (`Medium`) | `Resolved` for the ten files named | All ten are in the proposed groups; three files moved, their content is unchanged. Descriptions, `Code:` lines and `package.json` follow. The group sizes in the evaluation table match `pnpm test-catalog:files`. The search for more files like these is CR-005 and CR-006 |
| CR-002 (`Low`) | `Resolved` | `agent-runtimes-now-probe.mjs`, its script, docs, fixture comment and output folder. No old name outside `tickets/`; one is left in FU-004 (CR-007) |
| CR-003 (`Low`) | `Resolved` | SD-01, the "300 read" statements and FU-003 |
| CR-004 (`Low`) | `Resolved` | The row is in the template |

I did not repeat the runs of the three moved files and the renamed probe. They are recorded as the same on both sides, and only paths changed.

## The Role Texts (SR-009)

`Pass`. E1, E2, E3, E8 and the small corrections are in the files as the evaluation words them. `TESTING.md` and the role texts agree.

- **E2 works for me.** A wrong answer now ends as `Fail`, and `team-config.json` has a rule that sends a failed test-code review with an API/E2E-owned correction to that engineer. The template's result line and its row say the same as the skill.
- **E8 works for me.** The investigation is in the ticket folder, so I can read it on a later source review. The sentence says which answer counts: the API/E2E engineer's, for the groups and moves recorded there. Before any API/E2E round there is no investigation, and the plan alone counts. If the implementation engineer changes such a group again afterwards, the check against the group's files decides.
- Not proven, as SR-009 says: no fresh agent has run the API/E2E engineer's or the test-code review's new texts.

## Question 1 Again: Does Each Group Hold One Feature?

**Not yet.** You asked me to look at the judgement on `evidence/all-folders.txt`. It does not hold, for two reasons:

- **The script sees only part of each group's code.** It uses a product folder only when all its tests are in one group. That leaves out 52 product folders, and 50 of the 79 groups have fewer than two folders left and are not measured. It gives personal settings 0 of 6 with `agent-definitions`, where the design says 6 of 6, because `agent-definition/` itself is left out.
- **It printed a real case.** `updates` / `node-update`: own 0 of 6.

I measured again with all the code that the catalog's `Code:` lines name (`evidence/code-review/crr-002-all-parts.txt`), then the parts that stood out with their exact files (`crr-002-node-updates.txt`). Result: CR-005 and CR-006.

### DEC-014

- AC-003 protects against needless splits. I checked all twelve runs of rounds 2 to 4 in the agents' own trees (`/tmp/987blind`): the number of groups never changed. Seven runs moved nothing and five moved single files, as the README says.
- The criterion assumed groups of exactly one feature. The groups used were not that yet, so a right move counted as a failure. Repeating it would test the groups, not the rule.
- The one doubtful move (two Antigravity CLI tests) did not come back in the two `antigravity-runtime` runs after REQ-008 and the clearer descriptions. Two runs are thin proof; the remaining risk in DEC-014 says so.
- Condition: Ryan is told that AC-003 is not met as written, as DEC-014 already says.

## Use Cases And Behavior Basis

| UC | Status | Evidence |
| --- | --- | --- |
| UC-001 to UC-003 | `Confirmed` | The rule in `TESTING.md` "Keeping the catalog true"; one answer per group in both record templates; a missing answer is `Medium` in the reviewer's scorecard |
| UC-004 | `Confirmed`, with CR-005 | 79 groups; every `Code:` path in the catalog exists; no folder line ends in the name of a group that does not own it because of this ticket |
| UC-005 | `Confirmed` | The `N/A — no test catalog` sentences are unchanged; the new bullets start "With a test catalog" |
| UC-006 | `Confirmed` | `check:test-catalog`: 3749 test files, 79 groups, 762 folder lines, OK. No old path outside `tickets/` except in old logs. All imports in moved files resolve |

Checked again at `adc175d3dd`: `check:test-catalog` is OK, and neither target branch has moved (`origin/personal` `c6f7f8ce80`, `origin/main` `a71d375`).

## Candidates

| ID | Observation | Disposition | Result |
| --- | --- | --- | --- |
| CAND-9 | Node updates in `updates` | `Promote` | CR-005 |
| CAND-10 | Four more parts change without their group's other code in more than half of their merges | `Promote` | CR-006 |
| CAND-11 | `agentRuntimesPresentation.spec.ts` in `runtime-accounts`; its source changes with the Agent Runtimes page in 8 of 8 merges | `Reject` | The spec tests only account names and how an account looks |
| CAND-12 | Credential proxy and integrations page in one group | `Reject` | The package measured integrations and relays at 50%, which is not under half |
| CAND-13 | Node desktop in `computers` | `Reject` | 5 of 6 with the full code of `computers` |
| CAND-14 | The runtimes, `teams` and `orgs`, `run-history`, `ts-*` | `Reject` | They are whole groups that change together, not a second feature inside one |

## Findings

### CR-005 (`Medium`, category 11): the node update tests are in `updates`, but change with `nodes`

Protects REQ-007 and UC-004. Classification: `Local Fix`, owner Solution Designer. I missed this in round 1.

| Files | With `updates` | With `nodes` |
| --- | --- | --- |
| `autobyteus-server-ts/tests/unit/node-update/` (1) | 0 of 6 | 4 of 6 |
| `autobyteus-web/electron/nodeAutoUpdate/__tests__/` (5) | 1 of 4 | 3 of 4 |
| `autobyteus-web/components/settings/nodes/__tests__/updates/` (3) | 1 of 5 | 4 of 5 |
| All nine together | **1 of 11** | **8 of 11** |

- They test how a node is brought to another version: the version cell, "Update to <version>" and the automatic switch in the node's row on the Nodes page, and the server route behind them. `updates` is about the desktop app's own updates and the notices.
- A ticket on the Nodes page that picks `nodes` misses these nine tests today.
- One more file of the same kind: `autobyteus-web/types/__tests__/web-shell/node.spec.ts` tests the node registry's entries and node IDs. `types/node.ts` changes with `nodes` in 6 of 11 merges.

**Action:** give the ten files to `nodes`. For `tests/unit/node-update/` and `electron/nodeAutoUpdate/` a catalog line is enough. The three web specs and `node.spec.ts` move to a `nodes/` folder, because their folders carry another group's name. Move the `Code:` entries and "node updates" to `nodes`, correct the evaluation table, and run the four moved files once.

### CR-006 (`Low`, category 10): the record says no part is left, but four are under the bar

Design step 5 says `all-folders.txt` "shows no further misplaced feature". With the fuller measure, these parts change without their group's other code in more than half of their merges:

| Part | Group | With the group's other code |
| --- | --- | --- |
| `skill-update-notices` | `skills` | 2 of 11 |
| `agent-package-definitions` | `agent-packages` | 2 of 6 |
| `tool-list-updates` | `mcp-and-tool-lists` | 2 of 6 |
| `server-addressing` | `node-access` | 2 of 6 |

None of them clearly belongs to another existing group, and many of the merges are wide or touch one file of the part, so I do not call them wrong. The strongest case is `skill-update-notices`: its three real changes (3, 7 and 10 files) all came without other `skills` code.

**Action:** decide each one, split or keep, and write the reason next to DEC-012. Correct step 5 and say what `all-folders.py` leaves out. Keeping all four with a reason is fine.

### CR-007 (`Low`, category 10): two follow-ups to correct before they are sent

- FU-004 names `model-routing-settings-probe`, which no longer exists: it is `agent-runtimes-now-probe`.
- FU-005 now lists five gaps, and its action says "Close the four gaps".

## Structural Checks

| Check | Category | Result |
| --- | --- | --- |
| Behavior and approved texts | 1 | `Pass` |
| Ownership: the rule has one owner, `TESTING.md`; catalog and skills point to it | 4 | `Pass` |
| Names | 8 | `Pass` |
| No old group id or compatibility entry kept | 9 | `Pass` |
| Records and docs match the result | 10 | `Fail`: CR-006, CR-007 |
| Test Plan And Placement: every moved test in its group's folder | 11 | `Pass` for the files moved this round |
| Test Plan And Placement: catalog entries and check | 11 | `Pass`: check OK |
| Group Evaluation borne out by the files | 11 | `Fail`: `updates`, `web-shell` (CR-005) |
| Data, spines, dependencies, interfaces, file structure | 2, 3, 5, 6, 7 | `N/A`: no product code |

- Docs impact: `No`.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Runtime correctness | 10 | |
| 2 | Data contract | 10 (`N/A`) | |
| 3 | Data-flow spines | 10 (`N/A`) | |
| 4 | Ownership | 10 | |
| 5 | Dependencies | 10 (`N/A`) | |
| 6 | Interfaces | 10 (`N/A`) | |
| 7 | Separation and placement of files | 10 | |
| 8 | Naming | 10 | |
| 9 | No legacy | 10 | |
| 10 | Cleanup | 9.2 | CR-006, CR-007 |
| 11 | Tests | 8 | CR-005 |

Overall 9.7. The pass bar is 9.2 in every category; category 11 is below it.

## Follow-ups

- None new. FU-007 (round 1): `ARP-card` fails now and then.

## Residual Risks

- How often parts change together rests on few merges for small parts.
- My measure depends on the catalog's `Code:` lines. Where a line names little or no web code, a part can look more separate than it is; I checked by hand only the parts named in this report. Parts with fewer than four merges are not judged.
- Not run by anyone here: the probes and gated tests listed at the end of `implementation-handoff.md`.

## Latest Authoritative Result

- Review Decision: `Fail` (CRR-002)
- Classification: `Local Fix`, all three findings, owner Solution Designer
- Recommended Recipient: `/solution_designer`
- Next round: a `Targeted Delta Review` of CR-005 to CR-007. I know of no other part to raise under question 1.
