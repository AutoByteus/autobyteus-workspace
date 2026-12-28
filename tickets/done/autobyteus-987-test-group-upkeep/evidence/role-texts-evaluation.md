# Agent Package Analysis: `software-engineering-team, evaluation of the committed test-group texts (autobyteus-987)`

- Status: `Completed`
- Kind of work: `review`; package: Agent Team, `agent-teams/software-engineering-team`, range `a71d375..3861591` (9 files). Nothing in the package was edited.
- Request, from the Solution Designer of the Software Engineering Team for Ryan: "are they consistent, and do they fit the whole software engineering team?" Four questions: (1) contradictions between the changed texts, TESTING.md and every other text of the team; (2) does every handover work on both routes, and is it right to leave FU-005's gap (nobody checks the API/E2E engineer's answer on the direct route) for later; (3) is each changed sentence clear to a first-time reader; (4) do we agree with adding three lessons on judging a group to TESTING.md. "Evaluate only: don't edit, commit or push."
- Left out: whether the 79 groups are right (the code reviewer's CRR-001), and new live runs (asked for only "if you doubt something specific").

Short names: `W` = the agents worktree, `S` = the superrepo ticket worktree, `T` = `S/tickets/in-progress/autobyteus-987-test-group-upkeep`.

## 1. Files read

Agents repository at `3861591`; superrepo at `a6ec56f4ba`, and the later commits to `effe34f417` (they move ten tests and update the ticket's records; `TESTING.md` is unchanged).

| File | Read | What it is for |
| --- | --- | --- |
| The diff `a71d375..3861591` | in full | the 9 changed files |
| `SKILL.md` of all six roles, `team.md`, `team-config.json` | in full in the first analysis at `a71d375`; the changed sections and `team-config.json`'s rules again now | the roles and the routes |
| `shared/ticket-scope.md`, `reusing-test-results.md`, `design-principles.md` | in full now | scope, reruns, design |
| Other `shared/` files | in full in the first analysis; `design-examples.md` searched only | |
| Templates of the Solution Designer and Delivery Engineer | in full now | do they need anything? |
| `architecture-reviewer`'s report template | start only, rest searched | no catalog or test-group text in it |
| `S/TESTING.md` | "Choosing the path", "Using the test catalog", "Keeping the catalog true", the layer table, rerun rules, cheap gates | the full rule |
| `S/TEST-CATALOG.md` | the "How to use" and format part | |
| `T`: `code-review-report.md`, `implementation-handoff.md` (Group Evaluation), `follow-ups.md`, `evidence/blind-runs/README.md`, the prompts; requirements, decisions and revisions | in full; `design-spec.md` searched | |
| The blind agents' own `handoff.md` and git state in `/tmp/987blind` | group picks, Group Evaluation tables, references to moved files | what readers really did |
| `T/evidence/cochange.txt`, `stated-purpose.txt` | not read | no finding rests on them |

## 2. The map

| Use case | Who does what, and the record written, in order | Where it stops; when it fails | Every result has a receiver? | Redoes recorded work? |
| --- | --- | --- | --- | --- |
| M1 reviewed route | implementation: tests in place, Group Evaluation in the plan → code reviewer: rows of category 11 → API/E2E: own Group Evaluation, reorganizes → code reviewer: test-code review → delivery | a missing or contradicted answer is `Medium`, `Local Fix`; back to the owner | yes: `team-config.json` has a rule for each arrow and each `Local Fix` | no: API/E2E runs only moved tests with no result since the move |
| M2 direct route | implementation → API/E2E: judges the plan's answer and writes its own → delivery | API/E2E corrects what implementation missed; nobody judges API/E2E's answer, nor any other of its test work | yes | no |
| M3 no test touched | both write `None`; source reviewer accepts; test-code review `Not Applicable` | | yes | no |
| M4 implementation touched tests, API/E2E changed none | test-code review first checks the Group Evaluation | a wrong answer: the texts say both `Local Fix` and `Not Applicable` (E2) | **no:** the rule for a failed test-code review exists, but only a `Fail` triggers it | no |
| M5 merge of the base at delivery | the catalog check is one of TESTING.md's cheap gates "after every change and every merge", so an incoming test in a folder that is gone is caught. Known limit: after a partial split the old folder stays, and an incoming test there passes the check in the wrong group; the next ticket that touches the group finds it | back to implementation as a code or packaging `Local Fix` | yes | no |
| M7 back to source review after API/E2E reorganized groups (a failed test-code review with an implementation fix, a delivery-stage fix) | implementation fixes → code reviewer reviews the source again → API/E2E | the reviewer's text reads only the plan's Group Evaluation; API/E2E recorded its split in the investigation. The new group has no answer in the plan (`Medium`), or its tests count as outside the picked groups | **no** (E8). The route is common: in 96 of 463 finished tickets with a review record, a source review follows a test-code review | - |
| M6 a moved file is named elsewhere (package.json, docs, typecheck baseline) | no text says to correct it | in the blind runs every agent did it unasked: of the 19 moved files in six runs, 10 were named elsewhere or in their own header, and none was still named by its old path afterwards | - | - |

| Kind of record | Written by | Read by, for what step | Where it lives | One place? |
| --- | --- | --- | --- | --- |
| Group answer of the implementation engineer | implementation engineer | source review checks it; API/E2E compares it with its own | implementation handoff, Test Impact Plan | yes |
| Group answer of the API/E2E engineer | API/E2E engineer | test-code review checks it | coverage investigation | yes, one per role on purpose: two judgements. But a later source review needs both, and its text names only the first (E8) |
| Moves and new groups | in the two answers | both reviews, for the picked-groups check | same two places | as above |
| The catalog | both engineers | everyone who picks groups | `TEST-CATALOG.md` | yes |

| Rule | Files that state it | One owner? | Do they agree? |
| --- | --- | --- | --- |
| How to judge and reorganize a group | `TESTING.md`; the skills say "as the guideline says" | yes | yes |
| Which groups | `TESTING.md`, `TEST-CATALOG.md`, three skills, four templates, `ticket-scope.md` | yes | yes: "adds, changes or moves" everywhere. The definition in `ticket-scope.md` leaves the limit to its row (E6) |
| Tests outside the picked groups | reviewer `SKILL.md` (2 places), report template, `TESTING.md` "Where the record goes" | no | **No.** The three package places except recorded moves, `TESTING.md` does not (E1) |
| Who runs moved API and E2E tests | implementation `SKILL.md`: `api_e2e_engineer`; `TESTING.md`: "run the moved ones once", to both engineers | no | nearly (E4) |
| Who checks the answers | `TESTING.md`: "The code reviewer checks the answers", without condition; `team-config.json`: only when `Large` or `High` | - | **No** on the direct route (E3) |
| A wrong answer when no durable test file changed | reviewer `SKILL.md`; test-review template | - | **No** (E2) |
| Unchanged roles | architecture reviewer, delivery engineer, solution designer, `team.md`: no text on test groups. The design's change inventory covers "every file in the area"; `ticket-scope.md`'s row covers a reorganization the design did not name | - | yes, and none needs a change |

## 3. Logic

| Level | Result | Evidence |
| --- | --- | --- |
| 1. The flow | two breaks: M4 and M7 | section 2 |
| 2. The nodes | ok: each role judges what it already owns; API/E2E judges again, does not redo | M1, M2 |
| 3. The files | ok: the rule has one owner, `TESTING.md` | rule table |
| 4. Inside each file | E1 to E10 | section 7 |
| 5. The lines | section 4 | |
| Anti-patterns checked | 4 (one rule in several places): the rule has one owner, but E1 and E3 are copies in `TESTING.md` that did not follow. 13 (a proxy as proof): size is "no reason by itself", and lesson (c) needs its limit. 15 (one full procedure for all): a ticket that touches no test writes `None`. 22 (a standard the reviewer cannot read): both reviews can open `TESTING.md`; the measure in E2 and Q4 (c) was missing. 30 (more judges than needed): API/E2E knows what the first judge did not, it has used the groups. 43 (a step only at the start): API/E2E's step stands in its Operating Sequence. 1 to 3, 5, 12, 18 to 21, 25, 33, 35 to 37: the change adds no route, tool, link, role or shared state | |
| File checks | `check-links.py`: 0 broken links; `check-private-info.py`: nothing found | both exit 0 |

**Candidates that did not hold,** so nobody has to look again:
- "Selected to run" does not fall under the new heading: it stands before `### Group Evaluation` in the handoff template.
- A rule to correct the places that name a moved test's old path is not needed: see M6.
- "Test Files Before → After" is clear: the eight blind runs whose rows were looked at all wrote counts ("64 → 65").

## 4. Sentences

Counted with `text-measures.py --sentences FILE --from a71d375`: 40 added or changed sentences and table cells (a rewrapped line counts as one).

| File | Read | Stay | Rewritten |
| --- | --- | --- | --- |
| implementation `SKILL.md` | 5 | 5 | 0 |
| `implementation-handoff-template.md` | 4 | 3 | 1 (E9) |
| API/E2E `SKILL.md` | 7 | 5 | 2 (E5) |
| `api-e2e-coverage-investigation-template.md` | 5 | 3 | 2 (E5, E9) |
| `testing-guideline-template.md` | 5 lines, 2 sentences | 1 sentence | 1 (E10) |
| code reviewer `SKILL.md` | 6 | 1 | 5 (E1, E2, E8) |
| `api-e2e-test-review-report-template.md` | 1 | 0 | 1 (E2) |
| `code-review-report-template.md` | 3 | 1 | 2 (E1, E8) |
| `ticket-scope.md` | 4 | 2 | 2 (E6) |

None is to be cut or merged. Of the unchanged sentences, the first analysis judged those about tests, groups, scope and severity; the unchanged "Review result" line of the test-review template is in E2 because the change made it untrue.

## 5. Cause: the answers

**Overall:** the texts are consistent with each other in what they ask, and they fit the team. The rule has one owner, the three working roles point to it, and the other three roles and `team.md` need no change. Four places should be corrected before the merge, because they are contradictory, untrue or break a handover: E1, E2, E3 and E8. The rest is small.

**Question 1.** Two contradictions with `TESTING.md` (E1, E3), one inside the reviewer's texts (E2), one near miss (E4). None with the unchanged roles. CRR-001 answers "No contradiction on when to evaluate, which groups, who answers or what a missing answer means"; E1 to E3 are about other points. `ticket-scope.md`'s new row leaves one point open: the Scope Guardrail (E6).

**Question 2.** Every handover works, except two: M4 (E2), and the return to source review after API/E2E reorganized groups, M7 (E8). FU-005's direct-route gap can stay a follow-up:
- There API/E2E is the second judge of the implementation engineer's answer. What nobody judges is API/E2E's own answer, and the same is true of all its test work on that route. That is the route's design, not a gap this ticket made.
- A wrong answer breaks no product behavior, and the next ticket that touches the group looks again.
- It is not a rare route, though: 371 of 771 finished tickets with an execution report have no test-code review report; among the 39 whose handoff has "Picked groups", 11. A missing report is not proof of the direct route, so these are upper bounds.
- The check does find things: on this ticket the reviewer found ten misplaced files.
- So: leave it, say the truth in `TESTING.md` now (E3), and look at the first direct-route tickets before adding a check.

**Question 3.** Yes, but for the places in section 4.

**Question 4.** Agree with all three, and with `TESTING.md` as their place: it holds the whole rule, and (b) and (c) speak of this project's runtimes and history. `project-documents.md` keeps "the team's general practice" out of a project document; these are how this project's groups are judged, so it does not apply. Limits:
- (a) is the best supported. `TESTING.md` already says "Inspect what each candidate drives and asserts" when tests are picked, so the lesson must not ask for less. Names misled twice: `model-routing-settings-probe` tested the "Agent runtimes now" list, and CR-001 found ten files. It must also apply when the name seems clear, because those names seemed clear. It costs little: run `r4-agy2` read the case titles of 64 files.
- (b) rests on one case, `agy-skill-update-notice-roots`. It is right, and it needs its other half: many tests that belong in `antigravity-runtime` also script the AGY CLI.
- (c) is evidence, not proof: CRR-001 decided on 6 merges, and set two candidates aside for one merge and for four wide sweeps (CAND-6). It also gives both engineers and the reviewer one measure: CR-001 used DEC-012's "under half", which no text they read contains. Say when it shows nothing. No fixed percentage: DEC-012 rests on one analysis.

**What is not proven:** all blind runs were implementation engineers. No fresh agent has run the API/E2E engineer's new texts or the test-code review's. The new source-review texts have one real use, CRR-001, by a reviewer who was asked about them. We do not ask for more runs now: nothing in the texts gives a specific doubt that a run would settle and a first real ticket would not.

## 6. Design

Recommended only. Each change is wording at the place that is wrong; no new rule, record or role. Not proposed: a check of API/E2E's answer by delivery (delivery judges proof of acceptance criteria, not tests), and any change to unchanged roles.

| Use case | With the proposed texts |
| --- | --- |
| M4, wrong answer | result `Fail`, `Local Fix`; `team-config.json`: "When post-API/E2E test-code review fails and an API/E2E-owned correction is required" sends it to API/E2E |
| M7 | the reviewer reads the investigation's answers for the groups and moves recorded there; the implementation engineer copies nothing |
| M3, `None` is right | `Not Applicable`, as before |
| M2 | `TESTING.md` says a code review checks the answers when the ticket has one |
| A split with a new test in the new group | not "outside the picked groups", in the skill, both templates and `TESTING.md` |

| Any way the new exception lets something wrong through? | Answer |
| --- | --- |
| A test in a group the ticket did not think of, passed off as "new group" | The Group Evaluation has to record the group with its reason, and the reviewer checks that answer against the group's files |
| Which other way for E8, and why not? | The implementation engineer could copy API/E2E's answers into the plan: a second place for one record, and work for a role that decided nothing |

## 7. Edits

Recommended, not made. `Before merge` or `Small`. `CR` = `agents/code-reviewer/skills/code-reviewer`, `API` = `agents/api-e2e-engineer/skills/api-e2e-engineer`, both in the team's folder.

### Before the merge

**E1. `TESTING.md` still calls every test outside the picked groups an error.** `S/TESTING.md`, "Where the record goes": "The code reviewer compares the picked groups with the diff: a test the ticket changed outside them means the plan or the catalog was wrong; fix the plan, and correct the catalog in the same ticket."
- Proposed (with E3's condition): "When the ticket has a code review, the code reviewer compares the picked groups with the diff: a test the ticket changed outside them, other than one that a Group Evaluation records as moved or put in a new group, means the plan or the catalog was wrong; fix the plan, and correct the catalog in the same ticket."

**E2. A wrong answer can end as `Not Applicable`.** `CR/SKILL.md`: "If no durable test file changed: with a test catalog, first check the investigation's Group Evaluation; a missing or wrong answer is a `Local Fix`. Then record `Not Applicable` and pass quickly."
- Proposed: "If no durable test file changed: with a test catalog, first check the investigation's Group Evaluation. An answer that is missing or that the group's files contradict is a `Local Fix`, and the result is `Fail`. Otherwise record `Not Applicable` and pass quickly."
- `CR/templates/api-e2e-test-review-report-template.md`: "Review result when no durable test file changed: `Not Applicable`" → "Review result when no durable test file changed: `Not Applicable`; `Fail` when the Group Evaluation check below fails".
- One measure in both reviews (`Small`): in the test-code review list, "the investigation's Group Evaluation has a right answer for every group with added, changed or moved tests" → "the investigation's Group Evaluation has an answer for every group with added, changed or moved tests, and the group's files bear it out"; the same words in the template's new row, which keeps "(group, answer, right)".

**E3. `TESTING.md` promises checks that the direct route does not have.** `S/TESTING.md`, "Keeping the catalog true":
- "The code reviewer checks the answers against the groups' files." → "When the ticket has a code review, the code reviewer checks the answers against the groups' files; without one, the API/E2E engineer's answer is the last check."
- "the code reviewer checks their work" → "the code reviewer checks their work when the ticket has a code review".
- The third sentence is in E1.

**E8. A later source review does not know what API/E2E reorganized.** `CR/SKILL.md`, source review bullet: "an answer for every group with added, changed or moved tests, each checked against that group's files."
- Proposed: add after it "On a later round, the investigation's Group Evaluation counts for the groups and moves the API/E2E engineer recorded there."
- `CR/templates/code-review-report-template.md`, first Test Plan And Placement row: "other than moves the plan's Group Evaluation records" → "other than tests that the plan's Group Evaluation, or on a later round the investigation's, records as moved or put in a new group".
- Its new row: "the plan's Group Evaluation has an answer for every group with added, changed or moved tests, and the group's files bear it out" → "the plan's Group Evaluation, on a later round together with the investigation's, has an answer for every group with added, changed or moved tests, and the group's files bear it out".

### Small

**E1, the reviewer's side.** The exception names only moves, but a split also makes a group that gets new tests (the autobyteus-498 case), and "moves" and "records" can each be read as verb or noun. Low risk today: all six blind runs looked at put the receiving or new group in the picked groups by themselves.
- `CR/SKILL.md`, source review bullet: "other than moves the plan's Group Evaluation records" → "other than tests that the plan's Group Evaluation records as moved or put in a new group".
- `CR/SKILL.md`, test-code review list: "other than moves its Group Evaluation records" → "other than tests that its Group Evaluation records as moved or put in a new group".

**E4. Who runs moved API and E2E tests.** `S/TESTING.md`: "Move tests without changing what they assert, and run the moved ones once." The implementation engineer's skill gives the API and E2E ones to `api_e2e_engineer`.
- Proposed: "Move tests without changing what they assert, and run the moved ones once; the API/E2E engineer runs moved API and E2E tests."

**E5. The API/E2E engineer's texts.**
- `API/templates/api-e2e-coverage-investigation-template.md`, last column: "The Plan's Answer; Where They Differ, What Decided And What You Changed" → two columns: "The Plan's Answer" and "Where They Differ: What Decided, And What You Reorganized".
- `API/SKILL.md`: "compare it with the plan's, and reorganize what was missed as the guideline says" → "compare it with the plan's, settle each difference, and correct the groups where the plan was wrong, as the guideline says". Today's text covers a split the plan missed, not one it made needlessly. In `S/TESTING.md`, "corrects what was missed" → "corrects what was missed or wrong".
- `API/SKILL.md`: "Reorganizing a group where the ticket adds, changes or moves tests is related" → "Reorganizing a group where the ticket adds, changes or moves tests belongs to this ticket".

**E6. `shared/ticket-scope.md`.**
- First table: "or a test group that no longer holds one feature (Common situations below)" → "or a test group that no longer holds one feature and in which the ticket adds, changes or moves tests (Common situations below)".
- New row: "even when the design's Change Scope does not name it" → "even when neither the Scope Guardrail nor the design's Change Scope mentions it". The implementation engineer also has to stay within the guardrail.

**E7. FU-005 in `T/follow-ups.md`.** It names the missing row for where a test sits and is named. Rows for the picked groups and the catalog's check are missing too. The missing "moved" matters more now, because API/E2E moves tests as part of its work: a round that only moved tests can be reported as "no" change. It can stay in FU-005, with all places named:
- "Change (`Added`/`Updated`/`Removed`)" in `CR/templates/api-e2e-test-review-report-template.md` and `API/templates/api-e2e-execution-coverage-report-template.md`;
- "added, updated, or removed" in `API/SKILL.md` (`Pass`), `CR/SKILL.md` (what the test-code review accepts, and "Review only durable test files ..."), and the execution report's "this round" line; its "Added or updated paths attached" line;
- "Added, updated, and removed coverage agrees ..." in the test-review template; "Will Be Added / Updated / Removed" in the coverage investigation template.

**E9. Both Group Evaluation templates:** "`None` when it touches no test" → "`None` when there is no such group". A ticket that only removes tests touches a test and has no row to fill.

**E10. `API/templates/testing-guideline-template.md`:** "how to tell that a group no longer holds one feature and reorganize it (its size alone is no reason)" → "how to tell that a group no longer holds one feature (its size alone is no reason), and how to reorganize it".

### Q4. The three lessons, if Ryan agrees

In `S/TESTING.md`, "Evaluate the group every time":
- (a) and (b), at the end of step 2: "Judge each test by what it drives and asserts, not by its file name or folder. Its header and case names usually say it; read the code when they don't. When a test scripts a runtime only to prove another feature, it belongs to that feature. A test of how AutoByteus works with that runtime stays in the runtime's group, also when its CLI is scripted."
- (c), after the sign "A change to one part of it would not need the tests of the other part.": "When you are unsure, look in git history at whether the code of the two parts usually changes in the same merges, and give the merges you counted in your reason. Mostly apart is a sign of two features; one or two merges, or only sweeps over the whole code base, show nothing."

## Round 2: `the reviewer's Analysis Not Passed (package-review.md, review 1)`

- **Which step's output was wrong:** the map (step 2): no record table, and no use case for the return to source review, so question 2's answer was wrong (R1, R2). The read: "Choosing the path" of `TESTING.md` was not read, so lesson (a) asked for less than the rule already there (R4). The design: E5's columns lost "Where They Differ" (R3), lesson (b) had one half (R5), E3 missed a sentence (R6), E7 missed seven places (R7). A count: the script had stopped at the 400 newest ticket folders (R8). M5 was too wide (R9).
- **All corrected above.** The reviewer's findings on the texts are taken over: T1 is E8; T2, T3 are in E5; T4 in E1; T5 in E1 and E3; T6 in E7; T7 is E9; T8 in E6; T9 is E10; the order of E2's sentence too.
- **Checked again by us:** 96 tickets with a source review after a test-code review, of 463 with a record; 371 of 771 without a test-code review report (one ticket less than the reviewer's 372 of 772); one more place for T6, the coverage investigation template's "Will Be Added / Updated / Removed".
- **Statements about the same things in other files:** searched for "picked groups", "Group Evaluation", "added, updated" and "code reviewer checks" in the package and in `TESTING.md` and `TEST-CATALOG.md`; no further place.

## Final check

- Every quoted sentence was compared with the files at `3861591` and `a6ec56f4ba`; `TESTING.md` is the same at `effe34f417`.
- After review 2: R10 (E7, FU-005's new text) and R11 (section 4, what the first analysis judged) corrected; wording only.
- The worktree `W` is clean.
- By mistake, a read of `/tmp/987blind` used `git add -N`, which added `handoff.md` to the git index of the copies `ac2new` and `ac2old` as intent-to-add. Both entries were removed again. No file's content changed, and the other 15 copies' indexes are older than the command.
