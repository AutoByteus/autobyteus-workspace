# Code Review Report: autobyteus-987

## Review Round Meta

- Review Entry Point: `Implementation Review`, asked for by Ryan (the Medium / Low route does not select one)
- Reviewed: superrepo `c6f7f8ce80..b847cbc66d`; `autobyteus-agents` `a71d375..14e4016`
- Read as context: `requirements-doc.md`, `design-spec.md`, `solution-revision-record.md` (SR-001 to SR-007), `investigation-notes.md`, `implementation-handoff.md`, `follow-ups.md`, `evidence/`
- Design review, API/E2E and delivery records: `N/A`
- Code Review Revision Record: `code-review-revision-record.md`. Current: `CRR-001`, round 1, `Full Review`
- Task size / risk: `Medium` / `Low`, confirmed. No product source file changed, so there is no source-file size audit and no dependency graph to compare.

## Answers To The Four Questions

| # | Question | Answer |
| --- | --- | --- |
| 1 | Does each of the 79 groups hold one feature (REQ-007)? | **No.** The ten new groups are one feature each, except two files in `nodes`. `runtime-availability` is one feature. Ten files in `settings`, `nodes` and `orgs` belong to other groups by the ticket's own bar: CR-001 |
| 2 | Did only paths change (AC-005)? | **Yes.** 168 renames, 122 of them unchanged. After replacing each path by its file name, every changed line in every test file is identical. The only other changes are doc sentences and typecheck-baseline keys. The results claim has a gap, which I closed: CR-003 |
| 3 | Do `TESTING.md` and the role texts agree (AC-001)? | **Yes.** No contradiction on when to evaluate, which groups, who answers or what a missing answer means. One place to record the check is missing: CR-004 |
| 4 | Does the reason in DEC-014 hold? | **Yes.** See below |

### DEC-014

- AC-003 protects against needless splits. I checked all twelve runs of rounds 2 to 4 in the agents' own trees (`/tmp/987blind`): the number of groups never changed. Seven runs moved nothing and five moved single files, as the README says.
- The criterion assumed groups of exactly one feature. The groups used were not that yet, so a right move counted as a failure. Repeating it would test the groups, not the rule.
- The one doubtful move (two Antigravity CLI tests) did not come back in the two `antigravity-runtime` runs after REQ-008 and the clearer descriptions. Two runs are thin proof; the remaining risk in DEC-014 says so.
- Condition: Ryan is told that AC-003 is not met as written, as DEC-014 already says.

## Use Cases And Behavior Basis

| UC | Status | Evidence |
| --- | --- | --- |
| UC-001 to UC-003 | `Confirmed` | The rule in `TESTING.md` "Keeping the catalog true"; one answer per group in both record templates; a missing answer is `Medium` in the reviewer's scorecard |
| UC-004 | `Confirmed`, with CR-001 | 79 groups; every `Code:` path in the catalog exists; no folder line ends in the name of a group that does not own it because of this ticket |
| UC-005 | `Confirmed` | The `N/A — no test catalog` sentences are unchanged; the new bullets start "With a test catalog" |
| UC-006 | `Confirmed` | `check:test-catalog`: 3749 test files, 79 groups, 762 folder lines, OK. No old path outside `tickets/` except in old logs. All imports in moved files resolve |

Both target branches are where they were at the start (`origin/personal` `c6f7f8ce80`, `origin/main` `a71d375`), and both branches merge without conflict.

## Candidates

| ID | Observation | Contract | Evidence | Disposition | Result |
| --- | --- | --- | --- | --- | --- |
| CAND-1 | Ten files prove another group's feature | REQ-007, DEC-012 | below | `Promote` | CR-001 |
| CAND-2 | A probe's name says another group's feature | `TESTING.md`, "a name that says what it proves" | below | `Promote` | CR-002 |
| CAND-3 | "Every moved test ran before and after" is not true for seven files | AC-005 | below | `Promote` | CR-003 |
| CAND-4 | The reviewer's new check has no row in its template | AC-001, REQ-003 | below | `Promote` | CR-004 |
| CAND-5 | `ts-other` names six parts | REQ-007 | Multimedia: 2 of 3 merges also touch the rest; secrets: 3 of 6. Neither is under half | `Reject` | Passes DEC-012's bar |
| CAND-6 | Browser tools in `agent-tools`; published artifacts in `user-files` | REQ-007 | 0 of 1 merge; 0 of 4, all four wide sweeps | `Hold for Evidence` | Too few merges to judge. No action asked |
| CAND-7 | Docker launcher stays in its group (DEC-013) | Scope Guardrail | The workflow names one of the Python tests by path, and `catalog.mjs:236` finds them only directly in `scripts/tests/` | `Reject` | The reason holds |
| CAND-8 | `ARP-card` failed once in my run at the new path | AC-005 | Passed in the engineer's runs and in both of my reruns; only a usage comment changed in the file | `Reject` as this ticket's | FU-007 |

## Findings

### CR-001 (`Medium`, category 11): ten files are in a group whose feature they do not prove

Protects REQ-007 and UC-004. Classification: `Local Fix`, owner Solution Designer.

The measure is DEC-012's own: in how many of the merges that touch this part is the group's other code touched too. Under half means it does not belong. Script and named merges: `evidence/code-review/cochange-check.txt`.

| Files | Now in | With that group | Belongs to | With that group |
| --- | --- | --- | --- | --- |
| Personal settings, 5 files: `autobyteus-server-ts/tests/unit/personal-settings/` (3), `tests/e2e/personal-settings/` (2) | `settings` | 0 of 6 | `agent-definitions` | 6 of 6 |
| Node files, 2 files: `tests/unit/node-files/`, `tests/e2e/node-files/` | `nodes` | 1 of 6 | `user-files` | 5 of 6 |
| `AboutSettingsManager.spec.ts`, `AboutSettingsManager.autoCheck.spec.ts` | `settings` | 2 of 6 | `updates` | 4 of 6 |
| `agent-org-role-labels-probe.mjs` | `orgs` ("runs") | - | `team-org-definitions` | - |

- **Personal settings** are the user's own changes to a package's agent, team or org: tools, skills, picture, model. They are not on the Settings pages. A ticket that changes them and picks `agent-definitions` misses these five tests today. The evaluation table says `settings` is "still one feature".
- **Node files** is one file of this node read by absolute path, by the owner or a paired phone. The catalog calls it "files on another node", which is not what the tests prove.
- **The About page** tests cover update checks, the beta switch, download and install. `UpdateChecksCard`'s tests are already in `updates`.
- **The role labels probe** opens only `/agent-orgs?view=org-list` and `org-detail`: role labels, the handoff editor and editing. Its unit twin, `AgentOrgDetailRoleLabels.spec.ts`, is already in `team-org-definitions`.

**Why it was missed:** step 4 of the design says 300 stated purposes were read, but 19 entries of `evidence/stated-purpose.txt` have none (`D:` and nothing after it), this probe among them. I read the case names and routes of the 19: the other 18 give no sign of a wrong group.

**Action:** move the ten files' group (for the first two rows a catalog line is enough, no file has to move), correct the descriptions of the groups touched, update the evaluation table, and run any file that moves once.

### CR-002 (`Low`, category 8): `model-routing-settings-probe.mjs` is named after the group it left

All seven cases test the "Agent runtimes now" list, and the file is now in `runtime-availability`. Its name still says `model-routing`, a group of its own since this ticket. Blind agent `r3-routing2`, whose move was adopted, also renamed it to `agent-runtimes-now-probe.mjs`; the rename was left out. **Action:** rename it, with its script in `autobyteus-web/package.json` and the docs that name it. Owner: Solution Designer.

### CR-003 (`Low`, category 10): three statements in the records are not right

- SD-01 says every moved test ran on both sides. The seven tests that `af8ebbc166` moved did not: IMP-02 ran at the commit before it, and the later comparison starts from it. **I ran them at `b847cbc66d`:** 22 E2E and all unit tests pass; the probe passes in two of three runs (CAND-8). So AC-005 holds. Cite `evidence/code-review/second-commit-moves-run.txt`.
- The "300 read" statement in the design, step 4 (CR-001).
- FU-003 places the Docker launcher tests in a group `server-docker`. There is none; they are in `build-release`.

### CR-004 (`Low`, category 11): the reviewer's new check has no place in its report

`code-reviewer/SKILL.md` now asks the test-code review to check the Group Evaluation, also when no test changed. `api-e2e-test-review-report-template.md` has no row for it, so nothing shows whether it was done. FU-005 lists this as an older gap, but this ticket adds the check. **Action:** add one row to that template, and take that part out of FU-005. The rest of FU-005 can stay a follow-up. That includes the direct route, where no reviewer looks: the design names it openly.

## Structural Checks

| Check | Category | Result |
| --- | --- | --- |
| Behavior and approved texts | 1 | `Pass`: texts 1 to 6 are in place |
| Ownership: the rule has one owner, `TESTING.md`; catalog and skills point to it | 4 | `Pass` |
| Names | 8 | `Fail`: CR-002 |
| No old group id or compatibility entry kept | 9 | `Pass` |
| Records and docs match the result | 10 | `Fail`: CR-003 |
| Test Plan And Placement: every moved test in its group's folder | 11 | `Fail`: CR-001 |
| Test Plan And Placement: catalog entries and check | 11 | `Pass`: check OK |
| Group Evaluation borne out by the files | 11 | `Fail`: `settings`, `orgs`, `nodes` (CR-001) |
| Data, spines, dependencies, interfaces, file structure | 2, 3, 5, 6, 7 | `N/A`: no product code |

- Docs impact: `Yes`, only with CR-002.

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
| 8 | Naming | 9.5 | CR-002 |
| 9 | No legacy | 10 | |
| 10 | Cleanup | 9.5 | CR-003 |
| 11 | Tests | 8 | CR-001, CR-004 |

Overall 9.7. The pass bar is 9.2 in every category; category 11 is below it.

## Follow-ups

- FU-007 (added by this review): `ARP-card` fails now and then.

## Residual Risks

- How often parts change together rests on few merges for small parts (6 for each measured row of CR-001).
- I read all 79 descriptions, and the full file lists of the ten new groups, `runtime-availability` and the groups that gave files to them. For most other groups I read the description only.
- Not run by anyone here: the probes and gated tests listed at the end of `implementation-handoff.md`.

## Latest Authoritative Result

- Review Decision: `Fail` (CRR-001)
- Classification: `Local Fix`, all four findings, owner Solution Designer, who did this part of the work
- Recommended Recipient: `/solution_designer`
- Next round: a `Targeted Delta Review` of the fixes
