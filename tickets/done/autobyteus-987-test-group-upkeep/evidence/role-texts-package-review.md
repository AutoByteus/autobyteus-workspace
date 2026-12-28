# Package Review: `software-engineering-team, committed test-group texts (autobyteus-987)`

## Review 1: `analysis, round 1 (evaluation-of-committed-texts.md)`, with the committed texts judged too

- Outcome: `Analysis Not Passed`
- Reviewed: `evaluation-of-committed-texts.md`; the texts in `a71d375..3861591` (9 files); `TESTING.md` and `TEST-CATALOG.md` at `a6ec56f4ba`
- Read: the diff in full, with all 40 added or changed sentences judged; `SKILL.md` and templates of the implementation engineer, API/E2E engineer and code reviewer; `team.md`, `team-config.json`, `ticket-scope.md`, `reusing-test-results.md`, `handoff.md`, `project-documents.md`; `TESTING.md` lines 105 to 235. Searched only: the skills and templates of the Solution Designer, architecture reviewer and delivery engineer. Read in part: the ticket's requirements, the code review report, the blind-run README and the Group Evaluation parts of the blind agents' handoffs.

**What holds.** E1, E2, E3, E4, E6 and E7 are real, apart from the corrections below. I found no contradiction with the unchanged roles or `team.md`. I agree that FU-005's direct-route gap can wait: there the API/E2E engineer is the second judge, and a wrong answer breaks no product behavior.

### Findings on the analysis

| # | Kind | Place | Text | What goes wrong because of it |
| --- | --- | --- | --- | --- |
| R1 | `Logic` | Sections 2 to 4 | Three parts of the template are missing: the "Kind of record" table, the row "Anti-patterns checked", and the sentence counts per file | The analysis is not complete. The record table would have shown R2: two roles each keep a Group Evaluation, and nothing says which one a later source review reads |
| R2 | `Logic` | Section 2; section 5, "Every handover works, except M4" | No use case has the work coming back to source review after the API/E2E engineer reorganized groups | The handover breaks there. The reviewer's skill checks "the plan's Group Evaluation", but the API/E2E engineer recorded its split in the investigation. The new group then has no answer in the plan (`Medium`, a failed review), or its tests count as outside the picked groups. In 96 of 462 finished tickets with a review history, a source review follows a test-code review, often after delivery merged the base. I counted the route, not failures: the texts are new. Text in T1 |
| R3 | `Logic` | E5, new columns "The Plan's Answer" and "What You Reorganized, And Why" | The proposal drops "Where They Differ, What Decided" | When the two answers differ and the API/E2E engineer keeps the plan's, nothing records why. UC-002 says "A disagreement is resolved, not dropped". Text in T2 |
| R4 | `Logic` | Q4 (a), "Judge each test by what it says it proves, its header and case names" | `TESTING.md`, "Choosing the path", step 2 already says "Inspect what each candidate drives and asserts". Section 1 does not list that part as read | The new sentence is weaker than the rule already there. A header can be missing or wrong: CRR-001 found 19 entries with no stated purpose, one of them a misplaced probe. Text in Q4 below |
| R5 | `Logic` | Q4 (b), "A runtime that a test uses only as a scripted stand-in is not the test's feature" | Many tests that belong in `antigravity-runtime` also script the AGY CLI, for example the compaction, interrupt and context-file tests | A reader can move those out as well. The sentence needs its other half. Text in Q4 below |
| R6 | `Logic` | E3 | It corrects two sentences of `TESTING.md` and misses a third: "The code reviewer compares the picked groups with the diff" | That sentence promises the same check on the direct route, and E1 edits the text right after it. Text in T5 |
| R7 | `Logic` | E7 | "Moved" is added to two tables only | Six other places keep the closed list "added, updated, or removed". A round that only moved tests can be reported as "no" change, and the moved files are then not handed over for review. Places in T6 |
| R8 | `Logic` | Section 5, question 2: "138 of 261 finished tickets with an execution report have no test-code review report" | I count 372 of 772 in the superrepo's `tickets/done` (files named `api-e2e-execution-coverage-report.md`). "11 of 39" is right | The caller would get a number nobody can repeat. Correct it, or say which tickets were counted. The conclusion does not change |
| R9 | `Logic` | M5, "an incoming test in a folder that is gone is caught" | True only when the folder is gone | After a partial split the old folder stays. An incoming test there passes the catalog check and sits in the wrong group. Say so as a known limit; no new rule is needed |

### Findings on the committed texts that the analysis missed

| # | Weight | File and sentence | What goes wrong | Proposed wording |
| --- | --- | --- | --- | --- |
| T1 | Before merge | `code-reviewer/SKILL.md`, source review bullet | R2 | Add after "each checked against that group's files": "On a later round, the investigation's Group Evaluation counts for the groups and moves the API/E2E engineer recorded there." Add "or, on a later round, the investigation's" to the two matching rows of `code-review-report-template.md` |
| T2 | Small | `api-e2e-coverage-investigation-template.md`, last column of Group Evaluation | One column asks four things; E5's fix loses one (R3) | Two columns: "The Plan's Answer" and "Where They Differ: What Decided, And What You Reorganized" |
| T3 | Small | `api-e2e-engineer/SKILL.md`: "compare it with the plan's, and reorganize what was missed as the guideline says" | It covers a split the plan missed, not one the plan made needlessly. The engineer writes "should be merged" and leaves it | "compare it with the plan's, settle each difference, and correct the groups where the plan was wrong, as the guideline says". `TESTING.md`: "corrects what was missed" → "corrects what was missed or wrong" |
| T4 | Small | `code-reviewer/SKILL.md` (two places) and `code-review-report-template.md`: "other than moves the plan's Group Evaluation records", "other than moves its Group Evaluation records" | Hard to read: "moves" and "records" can each be verb or noun. E1's proposal keeps this | "other than tests that the plan's Group Evaluation records as moved or put in a new group"; in the test-code review list, "its Group Evaluation" |
| T5 | With E1 and E3 | `TESTING.md`, "Where the record goes": "The code reviewer compares the picked groups with the diff" | R6 | "When the ticket has a code review, the code reviewer compares the picked groups with the diff", then E1's text |
| T6 | Small, can stay in FU-005 | "added, updated, or removed": `api-e2e-engineer/SKILL.md` (`Pass` result); `code-reviewer/SKILL.md` (Upstream Inputs; "Review only durable test files ..."); `api-e2e-execution-coverage-report-template.md` (the "this round" line and the "paths attached" line); `api-e2e-test-review-report-template.md` ("Added, updated, and removed coverage agrees ...") | R7 | Add "moved" in each, together with E7's two tables |
| T7 | Small | Both Group Evaluation templates: "`None` when it touches no test" | A ticket that only removes tests touches a test but has no row to fill | "`None` when there is no such group" |
| T8 | Small | `ticket-scope.md`, new row: "even when the design's Change Scope does not name it" | The implementation engineer must also "Stay within the requirements doc's Scope Guardrail". The row does not say what holds when the guardrail is silent | "even when neither the Scope Guardrail nor the design's Change Scope mentions it" |
| T9 | Small | `testing-guideline-template.md`: "how to tell that a group no longer holds one feature and reorganize it (its size alone is no reason)" | "how to tell ... and reorganize it" does not parse at first reading | "how to tell that a group no longer holds one feature (its size alone is no reason), and how to reorganize it" |

**E2, order of the sentence** (`Wording`). The proposal says "pass quickly" before the check that has to come first. Better: "If no durable test file changed: with a test catalog, first check the investigation's Group Evaluation. An answer that is missing or that the group's files contradict is a `Local Fix`, and the result is `Fail`. Otherwise record `Not Applicable` and pass quickly."

**Looked at, and no finding:** "Move its API and E2E tests too" stands apart from the bullet that gives E2E tests to `api_e2e_engineer`. Blind agents given the new text moved E2E files without trouble.

### The four questions, my own answers

1. **Contradictions:** E1, E2 and E3 (with T5) are real. T8 is an open point rather than a contradiction. None with the unchanged roles or `team.md`.
2. **Handovers:** two break, not one: M4 (E2) and the return to source review (T1). Leaving FU-005's direct-route gap for later is right.
3. **Clear to a first-time reader:** yes, apart from E2, E5, E6 and T2, T3, T4, T7, T9.
4. **The three lessons:** agree with all three, in `TESTING.md`, once Ryan decides.
   - (a) "Judge each test by what it drives and asserts, not by its file name or folder. Its header and case names usually say it; read the code when they don't."
   - (b) "When a test scripts a runtime only to prove another feature, it belongs to that feature. A test of how AutoByteus works with that runtime stays in the runtime's group, also when its CLI is scripted."
   - (c) The analysis's text is good. "A few merges" needs care: CRR-001 decided on 6 merges and set 4 aside. Without a number, two readers can disagree, so the reason should name the merges counted.

### The questions of the analysis template, for what the change adds

| The group answer (both records) | Answer |
| --- | --- |
| Every way it comes in; who changes or removes it? | "every group where you add, change or move tests" and "every group where the ticket adds, changes or moves tests". Each role changes its own. Nobody carries the API/E2E engineer's answer into the plan (T1) |
| Each role that gets it: what does it do next? | The API/E2E engineer compares and reorganizes (T3); the reviewer checks both, one per review. Delivery does nothing with it |
| It fails or is taken back after work was done? | `Local Fix` to its writer. With no changed test file, the text also says `Not Applicable` (E2) |
| Which cases does it not fit? | A ticket that only removes tests (T7). `others` is settled in `TESTING.md` |
| To the letter: stops what is right, lets through what is wrong? | Stops a right split made by the API/E2E engineer when the ticket returns to source review (T1). Lets a needless split stand (T3) |
| Which other limit decides the same? | "Keep durable coverage changes narrow" has its exception beside it. The Scope Guardrail is not named (T8). `TESTING.md` on tests outside the picked groups differs (E1) |
| Written once? | Once per role; the rule itself only in `TESTING.md` |

Earlier findings: none. An earlier review, of `agent-package-analysis.md`, was stopped before anything was written. R2/T1, R3's need for a settled difference, T6 and T8 come from that reading.

For the user: none.

## Review 2: `analysis, round 2 (evaluation-of-committed-texts.md)`

- Outcome: `Analysis Not Passed`, for two wording findings only. No logic finding is open.
- Reviewed: `evaluation-of-committed-texts.md`, round 2; the package at `3861591`; the superrepo at `effe34f417`, one commit after the `35cefb24be` the analysis names
- Read: the whole analysis; the superrepo diff `a6ec56f4ba..effe34f417` for the catalog and the ticket's records. `TESTING.md` is unchanged in it. I compared the texts quoted in section 7 with the files by script.

| # | Kind | Place | Text | What goes wrong because of it |
| --- | --- | --- | --- | --- |
| R10 | `Wording` | E7, first two sentences | "It says the test-review template \"has no row for the catalog checks\"." | FU-005 no longer says this. Since `effe34f417` it reads "has no row for where a test sits and is named (its row for the Group Evaluation was added in this ticket, CR-004)". The caller would look for a sentence he has already corrected. Proposed: "It names the missing row for where a test sits and is named. Rows for the picked groups and the catalog's check are missing too." The rest of E7 stands. Section 1 and the final check should name `effe34f417` |
| R11 | `Wording` | Section 4, last paragraph | "The unchanged sentences of these files were judged in the first analysis" | Not true: that analysis says it judged "the sentences about tests, groups, scope and severity". Proposed: "Of the unchanged sentences, the first analysis judged those about tests, groups, scope and severity." |

The questions of the analysis template: my answers of Review 1 stand. The proposed texts now answer the open ones: a later source review (E8), a needless split (E5), a ticket that only removes tests (E9), the Scope Guardrail (E6).

Earlier findings:
- R1 to R7 and R9: fixed.
- R8: fixed. 371 of 771 and my 372 of 772 differ by one ticket; the conclusion is the same.
- T1 to T9: taken over, in E8, E5, E5, E1, E1 with E3, E7, E9, E6 and E10. The seventh place for T6 is right; I had missed it.
- E2, order of the sentence: fixed.

For the user: none.

## Review 3: `analysis, round 2 after the wording corrections (evaluation-of-committed-texts.md)`

- Outcome: `Analysis Passed`
- Reviewed: `evaluation-of-committed-texts.md`; the package at `3861591` (unchanged, worktree clean); the superrepo at `effe34f417` (unchanged since Review 2)
- Read: the corrected places in sections 1, 4 and 7 (E7) and the final check, then sections 5 to 7 again in full

Findings: none.

Earlier findings:
- R10: fixed. E7 describes FU-005 as it reads now.
- R11: fixed. Section 4 says which unchanged sentences the first analysis judged.
- All findings of Review 1 stay fixed.

This passes the evaluation. The committed texts themselves still have the open points it lists: E1, E2, E3 and E8 before the merge, the rest small. Nothing in the package was edited, and this review clears no edit: the caller asked for an evaluation only.

For the user: none.
