# Agent Package Analysis: `software-engineering-team, engineers evaluate and reorganize test groups in every ticket (autobyteus-987)`

- Status: `Completed`
- Kind of work: `update`; package: Agent Team, `agent-teams/software-engineering-team`
- Request (from the Solution Designer, run `solution_designer_f46be1078d424bb9aa4dc31028f4448b`): "Update the Software Engineering Team's role texts so that its engineers evaluate and reorganize test groups in every ticket." Ryan's words: "The engineers do themselves every time. Whenever it wants to add a test: do I need to create a new group or put it in an existing group? And if I put it in an existing group, how big is this group, do I need to refactor the structure of this group? Do I need to create two groups, or rename the group ... just like software engineering." "Do I need to rename or just move them around? Do I need to create a new folder? ... You need to make sure that you have a really perfect group and this group contains exactly what it is ..."
- Fixed meaning, numbered as in the request:
  - F1: the implementation engineer checks each group where the ticket adds, changes or moves tests, reorganizes it in the ticket when it no longer holds exactly one feature, and records one answer with a reason per group in its Test Impact Plan.
  - F2: the API/E2E engineer judges the same groups on its own, after using them, compares, corrects what was missed, and records its answers in its coverage investigation.
  - F3: the code reviewer checks the answers against the groups' real files. A missing or wrong answer is a `Local Fix`.
  - F4: `ticket-scope.md` says reorganizing such a group belongs to the ticket, with a test catalog. Untouched groups are follow-ups.
  - F5: projects without a catalog work as today.
  - The full rule (the signs; size alone is no reason) stays in the project's `TESTING.md`.
- Clarified by the Solution Designer while the analysis was in review: "Make the 8 draft texts clear and short. An engineer who reads them for the first time must know when to do it, what to do and where to write the answer." "KEEP IT SMALL: no redesign of the team, no new files in the package, no live runs of your own unless you find a real risk ... Report other problems you notice, but don't fix them here." So the edits stay within the 8 drafted files.
- Left out: the two further templates an earlier version of this plan changed (`api-e2e-test-review-report-template.md`, `api-e2e-execution-coverage-report-template.md`); `TESTING.md` and `TEST-CATALOG.md` (the implementation engineer's worktree); any other change of the team's workflow (the request's scope); push, pull request, merge (delivery does them).
- Starting point: a staged draft for 8 files, saved as `draft.patch` beside this file.

## 1. Files read

At commit `a71d375` (`origin/main`, fetched 2026-12-28, nothing newer), with the draft staged. Paths from `agent-teams/software-engineering-team/`.

| File | Read | What it is for |
| --- | --- | --- |
| `agents/implementation-engineer/`: `agent.md`, `SKILL.md`, both templates | in full | the role that writes the Test Impact Plan |
| `agents/api-e2e-engineer/`: `agent.md`, `SKILL.md`, all six templates | in full | the role that writes the Independent Group Pick |
| `agents/code-reviewer/`: `agent.md`, `SKILL.md`, all four templates | in full | the role that checks both |
| `shared/`: `ticket-scope.md`, `reusing-test-results.md`, `handoff.md`, `project-documents.md`, `evidence-files.md`, `reality-check.md`, `finding-the-cause.md` | in full | rules every role shares |
| `team.md`, `team-config.json` | in full | routes |
| `SKILL.md` of solution-designer, architecture-reviewer, delivery-engineer | in full | roles the scope rule also reaches |
| `shared/design-principles.md` | the section Task Size And Architectural Risk; the rest searched for rules on test files and groups | supports only the finding on classification |
| `shared/design-examples.md`, templates of solution-designer, architecture-reviewer and delivery-engineer, `requirements-engineering.md` | searched for the same words | no finding rests on them |
| Superrepo worktree: `TESTING.md` (test layers to "Which layer proves the change", with the new rule), head of `TEST-CATALOG.md` | those parts | the rule the roles point to |
| Ticket: `requirements-doc.md`, `design-spec.md`, `report.md`, `investigation-notes.md`, `follow-ups.md` | in full | the request's basis |
| Real records: code review reports of 779, 792, 925; three investigations and three handoffs; the first handoff and pick lines of 14 API/E2E journals | the lines on groups | how the roles act today |

## 2. The map

| Use case | What starts it | Who does what, and the record written, in order | Where it stops; what happens when it fails | Every result has a receiver, every step its tools? | A step that redoes recorded work? |
| --- | --- | --- | --- | --- | --- |
| M1 Implementation plans and places tests | an approved design | picks groups, searches, decides per test in the handoff's Test Impact Plan; then codes, places tests, runs the catalog's check | hands off to review (`Large`/`High`) or API/E2E (direct) | yes | no |
| M2 Source review | M1 on the reviewed route | compares the plan with the diff (three Test Plan And Placement rows), scores category 11 | finding: `Local Fix` to M1. **Pass allows two `Low` per category** | yes | no |
| M3 API/E2E validates | M2 `Pass`, or M1 on the direct route | writes its own pick, reads the handoff, plans, runs cases, scores, hands off | `Pass`: M4 or delivery. `Fail`: failure-origin review | yes | no |
| M4 Test-code review | M3 `Pass`, reviewed route | checks the test files API/E2E changed | "If no durable test file changed, record `Not Applicable` and pass quickly" | yes | no |
| M5 Direct route | `Small`/`Medium` + `Low` | M1, M3, delivery; no reviewer | delivery | yes | no |
| M6 Fix round | a `Local Fix` | the owner fixes, updates its plan or investigation | back through M2 or M3 | yes | no |
| M7 Base merged | any stage | the rerun plan; the project's cheap whole-tree checks | conflict: to implementation | yes | no |
| M8 No test catalog | any ticket | `N/A — no test catalog` in plan, investigation and report | as today | yes | no |
| M9 A problem outside the ticket | any role | `ticket-scope.md` decides; follow-ups in `follow-ups.md` | the Solution Designer sends them | yes | no |

| Kind of record | Written by | Read by, for what step | Where it lives | One place? |
| --- | --- | --- | --- | --- |
| The implementation engineer's group answers | implementation engineer | M2 to check, M3 to compare | handoff, Test Impact Plan | yes |
| The API/E2E engineer's group answers | API/E2E engineer | M4 to check | coverage investigation | yes; a second judgement, not a copy |
| The signs that a group needs work | API/E2E engineer owns the document | all three | the project's `TESTING.md` | yes |

| Rule the request touches | Files that state it | One owner, others point to it? | Do they agree (at the base, and with the draft)? |
| --- | --- | --- | --- |
| Reorganizing a group belongs to the ticket | `ticket-scope.md` (draft) | yes | **No.** The API/E2E `SKILL.md`: "Keep durable coverage changes narrow ... Do not use this stage to introduce unrelated test or source architecture changes." `ticket-scope.md` Common situations: old design debt in an edited module is a "Follow-up" |
| Who moves API and E2E tests | implementation `SKILL.md`: "Treat API test authoring, API test execution, E2E tests ... as owned by `api_e2e_engineer`, not by you" | - | **No.** Groups span all layers, so a split moves E2E files too |
| Changed tests stay inside the picked groups | code-reviewer `SKILL.md` (both reviews), report template | yes | **No.** A split moves tests into a new group nobody picked: "A test outside the plan, a missing group ... is a `Local Fix`" |
| A missing or wrong answer sends the work back | code-reviewer `SKILL.md` (draft) | - | **No.** The scorecard lets a `Low` pass, and names no severity for it |
| API/E2E's answers are checked | code-reviewer `SKILL.md`, test-code review list (draft) | - | **No.** "If no durable test file changed ... pass quickly", and the report template has no row for it |
| API/E2E judges on its own | API/E2E `SKILL.md` | - | in the text yes; in real runs the whole handoff is read first (section 5) |

## 3. Logic

| Level (principles §4) | Result | Evidence |
| --- | --- | --- |
| 1. The flow | **Fails in the draft, five times:** (a) a missing answer can pass source review; (b) API/E2E's answers go unchecked when it changed no test; (c) a correct split breaks the "outside the picked groups" check; (d) nobody is told who moves E2E tests in a split; (e) API/E2E judges after its cases ran, but no step of its Operating Sequence does it, and nothing runs the tests it moves | map, rule table; API/E2E `SKILL.md` steps 1 to 9 |
| 2. The nodes | Holds: no new role, file or route. Each record has one owner | record table |
| 3. The files | One gap, outside the 8 files, reported: `api-e2e-test-review-report-template.md` has no row for the group answers, nor for the catalog checks the skill already lists | the template's eight check rows |
| 4. Inside each file | **Fails in the draft:** the handoff table stands between the coverage decisions and their line "Selected to run"; the `Yes`/`No` column is unclear after a split (yes now, or no before?) and differs from `TESTING.md`, which asks for "still one feature" or what changed; three added clauses in one sentence of a bullet that was already long | draft hunks; `TESTING.md`, "Write one answer per group" |
| 5. The lines | section 4 | |
| Anti-patterns checked, and what was found | 4 (one rule in several places): the draft's role texts state duties and point to the guideline, passes. 13 (proxy as proof): the size column is information, passes. 22 (a standard the reviewer cannot read): the reviewer reads the project's guideline, passes. 25, 35 (links): none added outside `references/`. 43 (a guard only at the start): fix rounds are covered by "update it when the change grows"; passes. 11 (ceremony): one row per group with changed tests, asked for by Ryan | |

## 4. Sentences

All lines of these files were read. I judged by the three questions the sentences about tests, groups, scope and severity, and every sentence of the draft. The known filler in the rest of these files belongs to the plain-text work (764) and is outside this request, so it is not listed.

| File the change touches | Sentences read | Stay | Cut | Merged | Rewritten |
| --- | --- | --- | --- | --- | --- |
| `implementation-engineer/SKILL.md` | 162 | 161 | 0 | 0 | 1 (librarian sentence) |
| `implementation-handoff-template.md` | 124 | 124 | 0 | 0 | 0 |
| `api-e2e-engineer/SKILL.md` | 306 | 303 | 0 | 0 | 3 (librarian sentence, step 9, "unrelated") |
| `api-e2e-coverage-investigation-template.md` | 156 | 156 | 0 | 0 | 0 |
| `testing-guideline-template.md` | 50 | 49 | 0 | 0 | 1 |
| `code-reviewer/SKILL.md` | 338 | 334 | 0 | 0 | 4 |
| `code-review-report-template.md` | 338 | 336 | 0 | 0 | 2 |
| `ticket-scope.md` | 163 | 162 | 0 | 0 | 1 |

Counts are for the files at the base. Draft sentences that do not stay:

| Writing anti-pattern | Place | Before | After |
| --- | --- | --- | --- |
| 2 circling, too long | implementation `SKILL.md`, draft | "... evaluate every group where you add, change or move tests (does it still hold exactly one feature?) and split, merge, rename or move in the same ticket when it does not, as the guideline says; record one answer per group in the plan, and run ..." | a second bullet with the steps in order (section 7) |
| 2 | API/E2E `SKILL.md`, draft | "... evaluate, on your own and after using them, every group ..., compare with the plan's answers, and split, merge, rename or move what was missed; record ..." | a second bullet (section 7) |
| 8 repetition | investigation template, draft | "Look at the whole group, not only the changed test. Then compare with the Test Impact Plan's answers." | cut: the skill says it, and the last column asks for it |

Other files, measured only: `text-measures.py` over the package. `code-review-report-template.md` stands out (13 rule names, 3 "Mandatory"), as known from 764.

## 5. Cause

**Why groups were never reorganized:** level 1. No step asked for it and no record had a place for the answer. The rule "a new feature gets a new group" already stood in `TESTING.md`, yet tickets 498, 344, 959 and 979 passed it by (`investigation-notes.md`, finding 3). So the answer has to be a field somebody fills and somebody else checks. The draft does that, and the request is right.

**Why the draft would not hold,** from real runs:

- **A wrong group record passes review.** In three tickets the plan missed groups whose tests the change edited, and the reviewer rated it `Low` each time: 779 (CR-003), 925 (CR-001, "Low, passed with"), 792 (CR-21, a `Local Fix` left open in a `Pass` of 9.95). A `Low` does not fail a review. The requirement says "A missing answer is not a pass" (REQ-003).
- **API/E2E sees the plan's answers before it judges.** It prints the whole handoff in one command, before or right after writing its pick: so in 13 of the 14 journals I looked at (in the other I did not find the command). The plan's answers are in that file (F1), and F2 puts its own answer later. So its judgement can be its own, but not blind.
- **Implementation leaves E2E files to API/E2E.** The plan of ticket 884 says "API/E2E owns executable API/E2E changes". Without a sentence, a split would leave the E2E half in the old group.

## 6. Design

Keep the draft's approach: a duty in each skill, a table in each record, the signs in `TESTING.md`. Change what follows.

- **D1. One name, one form.** Both records get a subsection `### Group Evaluation` with an Answer column: `Still one feature`, or what you changed. That is `TESTING.md`'s own form.
- **D2. The skills** get a second bullet for placing tests and evaluating groups. The picking bullet keeps its text.
- **D3. Splits and E2E tests:** the implementation engineer moves the files; API/E2E runs them.
- **D4. API/E2E's step:** step 9 of its sequence does the evaluation, before a `Pass`. It judges from the group's files and does not copy the plan's answer, as the reviewer's reality check already says ("do not copy the tester's answer"). It runs moved tests that have no result since the move.
- **D5. The reviewer:** moves a Group Evaluation records are not "outside the picked groups"; a missing answer, or one the group's files contradict, is `Medium`; the test-code review checks the answers also when no test file changed.
- **D6. Scope:** the short item in the definition, and one row in Common situations with both sides (touched: this ticket; not touched: follow-up). API/E2E's "unrelated" sentence gets the exception beside it.

Other ways, and why not:

- **Rows and a `Moved` value in the two further templates:** useful, but outside the 8 files. The code reviewer's skill states the check and what a missing answer leads to, so the duty works without them.
- **The draft as it is:** the five breaks of section 3.
- **Only the rule in `TESTING.md`:** a rule nobody has to answer was passed by four times.
- **One shared file for all three roles:** the three duties differ, and the common part already has an owner, `TESTING.md`. It would be one more file to open.
- **A blind second judgement** (API/E2E answers before it opens the handoff, or the answers in a file of their own): against F2 ("after using them") or F1 ("in its Test Impact Plan"). Reported to the Solution Designer instead.

| Use case | Walked through the new text | Result |
| --- | --- | --- |
| M1, new tests fit the group | lists the files, writes `Still one feature` and why | passes; no split |
| M1, account tests in an availability group (498) | the files show two features; splits, moves unit and E2E files, one row per group, lists the E2E files as not run | passes |
| M1, no test added, changed or moved | no row; the table says `None` | passes |
| M2, a correct split | the moves are recorded, so not "outside"; the answers match the files | passes |
| M2, a missing answer, or `Still one feature` over two features | `Medium` in category 11, score 8, `Fail`, `Local Fix` to implementation | sent back |
| M2, the reviewer would cut the groups differently | the files do not contradict the answer; "a structure you would prefer" is no finding | passes |
| M3, agrees with the plan | step 9: judges from files and use, writes its answer, compares | passes |
| M3, finds a missed split | reorganizes, runs the moved tests, runs the check, says what decided | passes |
| M3, the round fails | step 9 says before a `Pass`: the evaluation waits for the round that can pass | no lost work |
| M4, API/E2E changed no test, but gave no answer | the skill puts the check before `Not Applicable`: `Local Fix` to API/E2E, recorded in the report's Findings | sent back |
| M5, direct route | API/E2E's own answer is the second check, as the design spec accepts | passes |
| M6, a fix adds a test to another group | the plan is updated "when the change grows": one more row | passes |
| M7, the base brings a test into a folder the ticket moved | the catalog's check is a cheap whole-tree check, and fails until it is placed | passes |
| M8, no catalog | both second bullets start "With a test catalog"; `N/A` sentences unchanged; guideline section deleted as today | as today |
| M9, a picked group nobody edits looks wrong | Common situations: follow-up | passes |

| Level | With the design |
| --- | --- |
| 1 The flow | every answer has a writer, a checker and a way back; the five breaks are closed |
| 2 The nodes | no new role, file or route |
| 3 The files | no new file; the test-review template's missing row is reported |
| 4 Inside each file | the exception stands beside the rule it changes; one name, "Group Evaluation" |
| 5 The lines | each new sentence is in section 7 and carries an action, a condition or a boundary |

| The group answer (both records) | Answer |
| --- | --- |
| Every way it comes in; who changes it and who removes it? | "evaluate every group where you add, change or move tests" (M1); "every group where the ticket adds, changes or moves tests" (M3). Each role changes only its own. Nobody removes it |
| Each role that sends it or gets it: what does it do next? | Reviewer: checks it against the files. API/E2E: compares, and reorganizes what was missed. Delivery: nothing |
| It fails, is refused or is taken back after work was done? | `Local Fix` to its writer, who corrects the groups and the row. Files already moved stay, or move again; the catalog's check guards both |
| Which cases does it not fit? | A group that is not a feature by definition, such as AutoByteus's `others` (checks that read the whole code base). The project's catalog defines it; reported to the Solution Designer as a point for `TESTING.md` |
| Followed to the letter: what that is right does it stop? What that is wrong does it let through? | It stops nothing right: a large group of one feature gets `Still one feature`. It lets through a wrong answer that both engineers give on the direct route |
| Which other limit decides the same? | "Keep durable coverage changes narrow ... unrelated test ... changes" (API/E2E): a split differs, so the exception is added. "Do not apply ... forced file splitting to tests" (reviewer): about files, not groups; no case differs. "tests the change touched outside the picked groups" (reviewer): a split differs, so the exception is added. "leave out-of-scope items untouched" (implementation): points to `ticket-scope.md`, which decides it |
| Where is it written down: once? | once per role, in that role's record |

| The scope rule (`ticket-scope.md`) | Answer |
| --- | --- |
| Every way it comes in | any role that judges a group: "This ticket when it adds, changes or moves tests in that group" |
| Each role whose work it decides | implementation and API/E2E reorganize; the reviewer returns it as `Local Fix`; the others record a follow-up |
| Taken back after work was done | does not apply: a scope definition |
| Cases it does not fit | a project without a catalog: "in a project with a test catalog" |
| To the letter: stops something right, lets something wrong through? | a one-line test edit in a bad group makes the split part of the ticket. That is Ryan's wish ("every time"), and the design accepts it |
| Other limits | the Follow-up row, "even code the change touches", and the design-debt row: they differ for a group, and the definition's "a team rule makes it part of every change" decides, as for dead code. The design's Change Scope: "even when the design's Change Scope does not name it" |
| Written once? | the rule in the Common situations row; the definition points to it |

| The severity (`Medium`) | Answer |
| --- | --- |
| Every way it comes in | source review only; the test-code review has no severities, a finding there fails it |
| Who acts | implementation, by `Local Fix` |
| Taken back | resolved in the next round like every finding |
| Does not fit | a reason that is thin but right: the files do not contradict it, so no finding |
| Stops something right? | a plan with a forgotten row for a one-line edit fails a round. The requirement asks for it ("not a pass"), and the fix is one row |
| Other limits | the `Low` list has nothing on group records. The older record gaps (a group not picked) stay unlisted, and are reported |
| Written once? | in the severity list; the skill says who gets it |

## 7. Edits

Paths from the repository's root. No structure change. The staged draft is replaced by these texts.

- `agent-teams/software-engineering-team/agents/implementation-engineer/skills/implementation-engineer/SKILL.md`: the catalog bullet ends after "update it when the change grows. Without a test catalog, write `N/A — no test catalog` there and keep the plan where the guideline says." New bullet after it:
  > With a test catalog, you are the librarian of the tests you add, change or move: put each in its group's folder, give it a name that says what it proves, and add a group for a new feature. Then evaluate every group where you add, change or move tests: list its files and ask whether it still holds exactly one feature. When it does not, reorganize it in this ticket (split, merge, rename, move files) as the guideline says. Move its API and E2E tests too; `api_e2e_engineer` runs them. Record one answer with its reason per group in the plan's Group Evaluation, and run the catalog's check before you hand off.
- `agent-teams/software-engineering-team/agents/implementation-engineer/skills/implementation-engineer/templates/implementation-handoff-template.md`: at the end of Test Impact Plan, after "Selected to run":
  > ### Group Evaluation
  >
  > One row for every group where this change adds, changes or moves tests, groups that received files included. Fill it when the tests are in place.
  >
  > | Group | Test Files Before → After | Answer (`Still one feature`, or what you changed: split, merged, renamed, files moved, new group) | Reason |
- `agent-teams/software-engineering-team/agents/api-e2e-engineer/skills/api-e2e-engineer/SKILL.md`:
  - the catalog bullet ends after "not one to drop. Without a test catalog, write `N/A — no test catalog` there." New bullet after it:
    > With a test catalog, you are the librarian of the tests you add, change or move: put each in its group's folder, give it a name that says what it proves, and add a group for a new feature. After your cases have run, evaluate every group where the ticket adds, changes or moves tests, the implementation engineer's included: does it still hold exactly one feature? Judge from the group's files and from using them; do not copy the plan's answer. Record one answer with its reason per group in the investigation's Group Evaluation, compare it with the plan's, and reorganize what was missed as the guideline says. Run each moved test that has no result since its move, and the catalog's check, before you hand off.
  - Operating Sequence, step 9 starts: "With a test catalog, evaluate the groups before a `Pass` (Coverage Investigation Rules below)."
  - after "unrelated test or source architecture changes.": "Reorganizing a group where the ticket adds, changes or moves tests is related ([ticket-scope.md](references/ticket-scope.md#common-situations))."
- `agent-teams/software-engineering-team/agents/api-e2e-engineer/skills/api-e2e-engineer/templates/api-e2e-coverage-investigation-template.md`: at the end of Independent Group Pick:
  > ### Group Evaluation
  >
  > One row for every group where the ticket adds, changes or moves tests, by you or by the implementation engineer. Fill it after your cases have run, before a `Pass`.
  >
  > | Group | Test Files Now | Your Answer (`Still one feature`, or what needs to change) | Reason | The Plan's Answer; Where They Differ, What Decided And What You Changed |
- `agent-teams/software-engineering-team/agents/api-e2e-engineer/skills/api-e2e-engineer/templates/testing-guideline-template.md`, Test Catalog: "..., how a new test or a new feature gets its group and folder, and how to tell that a group no longer holds one feature and reorganize it (its size alone is no reason)."
- `agent-teams/software-engineering-team/agents/code-reviewer/skills/code-reviewer/SKILL.md`:
  - source review bullet: "tests the change touched outside the picked groups, other than moves the plan's Group Evaluation records; tests found by the plan's search but given no decision; each added, moved or renamed test's folder and name against its group; and the Group Evaluation: an answer for every group with added, changed or moved tests, each checked against that group's files. A test outside the plan, a missing group, an answer that is missing or that the group's files contradict, or a catalog check that fails is a `Local Fix`."
  - test-code review list: "... the changed tests stay within the union of the coverage investigation's Independent Group Pick, other than moves its Group Evaluation records, that Group Evaluation has a right answer for every group with added, changed or moved tests, and the catalog's check passes"
  - "If no durable test file changed, record `Not Applicable` and pass quickly. With a test catalog, check the investigation's Group Evaluation first: a missing or wrong answer is a `Local Fix` there too."
- `agent-teams/software-engineering-team/agents/code-reviewer/skills/code-reviewer/templates/code-review-report-template.md`: the first Test Plan And Placement row gains "other than moves the plan's Group Evaluation records"; new row "Test Plan And Placement: the plan's Group Evaluation has an answer for every group with added, changed or moved tests, and the group's files bear it out (group, answer, right)", category 11; the `Medium` list, category 11, gains "a group answer that is missing or that the group's files contradict".
- `agent-teams/software-engineering-team/shared/ticket-scope.md`: the definition's list gains ", or a test group that no longer holds one feature (Common situations below)"; new row in Common situations after dead code: "A test group no longer holds exactly one feature, in a project with a test catalog | This ticket when it adds, changes or moves tests in that group, even when the design's Change Scope does not name it; any other group: a follow-up | Leaving it because nobody asked for it, or reorganizing groups the ticket does not touch".

Found, and left alone (to report): older group-record gaps have no severity, so they still pass as `Low`; `api-e2e-test-review-report-template.md` has no row for any catalog check its skill lists (folder, name, union, catalog check, and now the group answers); the tables of changed test files have no value for a moved test (`Added`/`Updated`/`Removed`); on the direct route nobody checks API/E2E's answer; `TESTING.md` does not say how `others` is judged.

## Final check

By the implementation engineer of the Software Engineering Team, 2026-12-28 (autobyteus-987, DEC-009), after applying section 7 and reading the 8 changed files as a first-time reader. No package reviewer checked the texts. Three wording changes that keep section 7's meaning:

- `agents/code-reviewer/skills/code-reviewer/SKILL.md`: "If no durable test file changed ..." now names the steps in their order: first the Group Evaluation, then `Not Applicable`. In the test-code review list, the Group Evaluation is an item of its own, because one item held two checks.
- `templates/implementation-handoff-template.md` and `templates/api-e2e-coverage-investigation-template.md`: the line above each table says `None` when the ticket adds, changes or moves no test, as use case M1 of section 6 expects.

- 2026-12-28, by the Solution Designer, after code review finding CR-004: `templates/api-e2e-test-review-report-template.md` (code reviewer) gets one row for the Group Evaluation. `SKILL.md` asks for this check also when no test changed, and the template had no place to record it.

- 2026-12-28, by the Solution Designer: E1 to E6, E8 to E10 of `evaluation-of-committed-texts.md` applied in the wording it proposes. E7 stays a follow-up (FU-005).

- 2026-12-28, by the Solution Designer: gaps 1 to 3 of FU-005 closed, in the wording the Agent Package Creator Team proposed at the user's wish. Its reviewer has not read these sentences. Gap 4 (direct route) stays as it is.
