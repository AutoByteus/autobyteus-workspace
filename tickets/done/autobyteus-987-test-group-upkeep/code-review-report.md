# Code Review Report: autobyteus-987

## Review Round Meta

- Review Entry Point: `Implementation Review`, asked for by Ryan (the Medium / Low route does not select one)
- Reviewed this round: superrepo `aa940c5904..9264bb0a51`; `autobyteus-agents` `4d673bf..0bdaa71`
- Earlier rounds: superrepo from `c6f7f8ce80`, `autobyteus-agents` from `a71d375`
- Read as context: `requirements-doc.md`, `design-spec.md`, `solution-revision-record.md` (SR-001 to SR-010), `implementation-handoff.md`, `follow-ups.md`, `evidence/`
- Design review, API/E2E and delivery records: `N/A`
- Code Review Revision Record: `code-review-revision-record.md`. Current: `CRR-003`, round 3, `Targeted Delta Review`: the changes are the fixes of CR-005 to CR-007 and the FU-005 sentences
- Task size / risk: `Medium` / `Low`, confirmed. No product source file changed, so there is no source-file size audit and no dependency graph to compare.

## Prior Findings

| Finding | Result | Checked |
| --- | --- | --- |
| CR-001 to CR-004 | `Resolved` in round 2 | - |
| CR-005 (`Medium`) | `Resolved` | The ten files are in `nodes`: six by catalog line, four moved with unchanged content. Descriptions, `Code:` entries and the evaluation table follow |
| CR-006 (`Low`) | `Resolved` | Two parts have their own group, two stay with a reason. Step 5 says what `all-folders.py` leaves out |
| CR-007 (`Low`) | `Resolved` | FU-004 names the new probe; FU-005 is closed |

- The changed lines in the 11 moved files are paths only. No old path is left outside `tickets/`.
- The group sizes in the evaluation table match the catalog: `nodes` 57, `updates` 42, `web-shell` 62, `skills` 45, `mcp-and-tool-lists` 45, `running-agent-updates` 13.
- I did not repeat the runs. They are recorded as the same on both sides (55 pass, 8 skip, TLU-001 passes).

## The New Group `running-agent-updates`

**Right as a group.** I read the case names of all 13 files and counted the merges again.

- **One feature:** every file proves what a running agent gets or is told when its skills or tools change. Both halves subscribe to the same definition changes and are created together in `platform-notice-sources.ts`.
- **They change together:** in 5 of the 6 merges that touch `tool-list-updates` (`evidence/code-review/crr-003-running-agent-updates.txt`). Seen from `skill-update-notices` it is 5 of 11, but three of those merges are older than `tool-list-updates` (2026-10-29).
- **Neither belongs where it was:** 2 of 11 with `skills`, 2 of 6 with `mcp-and-tool-lists`.
- **Not complete:** two files of `skills` belong to it (CR-008).
- `agy-skill-update-notice-transport` stays in `antigravity-runtime`: it proves how AGY takes the notice.

**The two parts kept:** both reasons hold. `agent-package-definitions` reads what a package brings, and no single group owns `server-addressing`. The sentence added to DEC-012 covers the second case and asks for a written reason each time.

## The FU-005 Sentences (`0bdaa71`)

`Pass`. I am their first reviewer.

- **Severity:** a group the plan left out and a failing catalog check are now `Medium`. This fits the skill, which already calls both a `Local Fix`. "So that nobody judged its tests" gives the reason and keeps a harmless omission out.
- **Three new rows** in the test-code review report: they ask for the same three things as the skill's list, with the same exception for recorded moves.
- **"Moved"** is in every place E7 of the evaluation names. A round that only moves tests now counts as a changed test and gets a test-code review.
- **The direct route** stays without a check of the API/E2E engineer's answer. That is the route's design, and `TESTING.md` says so.

## DEC-014

- AC-003 protects against needless splits. I checked all twelve runs of rounds 2 to 4 in the agents' own trees (`/tmp/987blind`): the number of groups never changed. Seven runs moved nothing and five moved single files, as the README says.
- The criterion assumed groups of exactly one feature. The groups used were not that yet, so a right move counted as a failure. Repeating it would test the groups, not the rule.
- The one doubtful move (two Antigravity CLI tests) did not come back in the two `antigravity-runtime` runs after REQ-008 and the clearer descriptions. Two runs are thin proof; the remaining risk in DEC-014 says so.
- Condition: Ryan is told that AC-003 is not met as written, as DEC-014 already says.

## Use Cases And Behavior Basis

| UC | Status | Evidence |
| --- | --- | --- |
| UC-001 to UC-003 | `Confirmed` | The rule in `TESTING.md` "Keeping the catalog true"; one answer per group in both record templates; a missing answer is `Medium` in the reviewer's scorecard |
| UC-004 | `Confirmed`, with CR-008 | 80 groups; every `Code:` path in the catalog exists; no folder line ends in the name of a group that does not own it because of this ticket |
| UC-005 | `Confirmed` | The `N/A — no test catalog` sentences are unchanged; the new bullets start "With a test catalog" |
| UC-006 | `Confirmed` | `check:test-catalog`: 3749 test files, 80 groups, 762 folder lines, OK. No old path outside `tickets/` except in old logs. All imports in moved files resolve |

Checked again at `9264bb0a51`: `check:test-catalog` is OK, and neither target branch has moved (`origin/personal` `c6f7f8ce80`, `origin/main` `a71d375`).

## Candidates

| ID | Observation | Disposition | Result |
| --- | --- | --- | --- |
| CAND-15 | Two tests of a skill added to a running agent are still in `skills` | `Promote` | CR-008 |
| CAND-16 | `codex-tool-list-reopen.test.ts` in `codex-runtime` | `Reject` | One runtime's own thread handling, by the design's principle for the runtimes |
| CAND-17 | `platform-notice-sources.ts` in the new group's `Code:` line also creates background task and team change notices | `Reject` | It is the shared place both halves are created in; the entry misleads nobody |

## Findings

### CR-008 (`Low`, category 7): two tests of the new group's feature are still in `skills`

Protects REQ-007. Owner: Solution Designer.

| File in `autobyteus-server-ts/tests/unit/agent-execution/` | Proves |
| --- | --- |
| `backends/skills/mid-run-workspace-skills.test.ts` | A skill added to a running agent's definition is linked for the run, on Claude, Codex and Grok |
| `skills/agent-run-apply-definition-skills.test.ts` | A running agent's changed definition is handed to its runtime |

- Both test `applyDefinitionSkills`. Its only caller in the product is `skill-update-notice-service.ts`, the new group's code.
- Their twin for tools, `immediate-tool-list-apply.test.ts`, did move, and it tests `applyDefinitionSkills` too.
- A ticket that changes how a running agent takes a new skill and picks only `running-agent-updates` misses both.

**Why `Low`:** CR-001 and CR-005 were whole features in the wrong group. Here both groups hold one feature, and two single files are left behind.

**Action:** move them to `backends/running-agent-updates/` (its catalog line exists) and `running-agent-updates/` (this line replaces `tests/unit/agent-execution/skills/`). In `TEST-CATALOG.md`, "Changes that reach other features", item 1 sends Codex thread changes to `skills` because of the first file: name `running-agent-updates` there. Correct the two rows of the evaluation table and run both files once.

## Structural Checks

| Check | Category | Result |
| --- | --- | --- |
| Behavior and approved texts | 1 | `Pass` |
| Ownership: the rule has one owner, `TESTING.md`; catalog and skills point to it | 4 | `Pass` |
| Placement of files | 7 | `Pass` with CR-008 (`Low`) |
| Names | 8 | `Pass` |
| No old group id or compatibility entry kept | 9 | `Pass` |
| Records and docs match the result | 10 | `Pass` |
| Test Plan And Placement: every moved test in its group's folder | 11 | `Pass` |
| Test Plan And Placement: catalog entries and check | 11 | `Pass`: check OK |
| Group Evaluation borne out by the files | 11 | `Pass`: each changed group holds one feature; two single files are CR-008 |
| Data, spines, dependencies, interfaces | 2, 3, 5, 6 | `N/A`: no product code |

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
| 7 | Separation and placement of files | 9.5 | CR-008 |
| 8 | Naming | 10 | |
| 9 | No legacy | 10 | |
| 10 | Cleanup | 10 | |
| 11 | Tests | 10 | |

Overall 10.0 (9.95). The pass bar is 9.2 in every category; every category reaches it.

## Follow-ups

- None new. FU-007 (round 1): `ARP-card` fails now and then.

## Residual Risks

- How often parts change together rests on few merges for small parts. Parts with fewer than four merges are not judged.
- For most groups that this ticket did not change I read the description and measured the code, not every test.
- No fresh agent has run the API/E2E engineer's or the test-code review's new texts.
- Not run by anyone here: the probes and gated tests listed at the end of `implementation-handoff.md`, and the 8 cases that need real provider accounts.

## Latest Authoritative Result

- Review Decision: `Pass` (CRR-003), with CR-008 (`Low`) open
- Recommended Recipient: `/solution_designer`, who finalizes both repositories
- CR-008 can be fixed before the merge without another review, when the change is only what its action names.
- Any other change after `9264bb0a51` or `0bdaa71`, such as the three lines in `TESTING.md` that wait for Ryan, needs its own look.
