# Solution Revision Record: autobyteus-987

## SR-001: Analysis answered (2026-12-28)

- Trigger: Project Task autobyteus-987.
- Result: `report.md`, with evidence in `investigation-notes.md` and `evidence/`.
- Decision needed from Ryan: DEC-001, which option. Recommended: option 2.
- Requirements and design: not started; they follow only if he chooses a change.

## SR-002: Ryan's decision, requirements and design (2026-12-28)

- Trigger: Ryan's two messages of 2026-12-28 in the Solution Designer's conversation, quoted in `requirements-doc.md`.
- Decision: DEC-001, option 2. The engineers evaluate the groups themselves in every ticket; the first split is `runtime-management`.
- Prior status: analysis only. Current: requirements Approved (REQ-001 to REQ-006, AC-001 to AC-006); design Ready.
- Added within the direction: DEC-002 to DEC-006. The split also covers the Grok, DeepSeek, ACP and Antigravity tests, and renames the group.
- Classification: Medium, Low. Route: implementation engineer, without independent design review.
- Open: FU-001.

## SR-003: One more misplaced test (2026-12-28)

- Trigger: question of the implementation engineer (`implementation_engineer_395d92562d624c78bbc5967ff11a0482`) during implementation.
- Change: the test in `autobyteus-web/stores/capabilities/` goes to `updates` (DEC-007). `runtime-availability` holds 28 test files, not 29. `autobyteus-web/docs/settings.md` joins the files that name a moved path.
- Approval: no renewed approval needed; it is within Ryan's direction that a group holds exactly what its name says. Classification and route unchanged.

## SR-004: The role texts go through the package quality check (2026-12-28)

- Trigger: the implementation engineer's question. The pre-commit check of `autobyteus-agents` refuses a change of role texts without a package analysis.
- Change: DEC-008. The Agent Package Creator Team takes over the texts in `autobyteus-agents`; the implementation engineer keeps the superrepo part. Merge order set: superrepo first, or both together. Text 6 now says "adds, changes or moves", as REQ-004 does.
- Approval: intended behavior unchanged. Classification and route of the superrepo part unchanged.

## SR-005: Our own team finishes the role texts (2026-12-28)

- Trigger: Ryan stopped the Agent Package Creator Team ("I think it's better to stop it").
- Change: DEC-009 replaces DEC-008. The implementation engineer applies the texts of the analysis that team left. They close five gaps in the first draft (design, Texts 3 to 6). `TESTING.md` gains one sentence on `others`.
- Approval: Ryan's intended behavior is unchanged; REQ-003 ("a missing answer is not a pass") is now really enforced. Classification and route unchanged.

## SR-006: All groups, and the Solution Designer finishes (2026-12-28)

- Trigger: Ryan's messages of 2026-12-28 (requirements, quoted), and the blind runs.
- **AC-003 failed on its first run.** The agent split `runtime-availability` again. It was right: the group still held the Agent Runtimes page. So the criterion rested on a group that was not one feature. The split is adopted, and the check was repeated with a pass bar written down before (`evidence/blind-runs/README.md`).
- **AC-002 passed but does not show that the new texts help:** the agent with the old texts also made an accounts group. The comparison on the same one-test request does: with the old texts two of two agents changed nothing, with the new ones the agent found the second feature.
- Change: REQ-007, REQ-008, DEC-010 to DEC-013; design "All Groups".
- Approval: Ryan widened the scope himself. Classification: Medium, Low (still no product code). Route: the Solution Designer finishes, as Ryan asked. No independent review.

## SR-007: Every group checked, results compared, review requested (2026-12-28)

- Trigger: round 3 of the blind runs showed that tests without product imports had been judged by name only. Ryan then asked for a code review.
- Change: 300 such tests read; nine more moved, then one found by round 4. Runtime descriptions made clear. DEC-014 records that AC-003 is not met as written.
- Results: every test that can run here gives the same result before and after (`evidence/regroup-comparison.txt`). Both typechecks pass on a fresh clone.
- Approval: within Ryan's direction ("all groups, in this ticket"). Classification unchanged: Medium, Low.
- Route: `/code_reviewer`, at Ryan's request, before anything is merged. SR-006's "no independent review" no longer holds.

## SR-008: Code review findings (2026-12-28)

- Trigger: CRR-001, Fail: CR-001 (Medium), CR-002 to CR-004 (Low). All four checked against the files and accepted.
- Change: ten more tests go to the group they prove; one probe renamed; three wrong statements corrected; one row added to the reviewer's test report template (`autobyteus-agents` `3861591`). Correction to SR-007: of the 300 tests, 19 state no purpose and had not been read.
- To find what the review could still have missed, every folder was measured, not only the suspected ones (`evidence/all-folders.txt`).
- Also at Ryan's request: the Agent Package Creator Team evaluates the role texts. Nothing is merged before both are done.
- Approval and classification unchanged. Route: back to `/code_reviewer` for the changes only.

## SR-009: The Agent Package Creator Team's evaluation (2026-12-28)

- Trigger: Ryan asked that team to evaluate the role texts. Verdict: they fit the whole team; the unchanged roles and `team.md` need no change. Four places to correct before the merge (E1, E2, E3, E8), the rest small (`evidence/role-texts-evaluation.md`; its reviewer passed the evaluation).
- Change: all of it taken over in the team's wording, in 8 role texts and in `TESTING.md`. E8 is the main one: after the API/E2E engineer splits a group, a later source review now also reads that engineer's answer; before, a right split could fail.
- Not proven: no fresh agent has run the API/E2E engineer's or the test-code reviewer's new texts. Watch the first real tickets.
- Open, for Ryan: the three lessons on how to judge a group. The team agrees with them and proposes wording. They are not in the texts.
- Approval: within Ryan's direction; no rule changes who does what. Classification unchanged. Route: `/code_reviewer`, the changes only.

## SR-010: Second code review round, and FU-005 (2026-12-28)

- Trigger: CRR-002, Fail: CR-005 (Medium), CR-006 and CR-007 (Low), all accepted. The Agent Package Creator Team also passed on Ryan's wish to close FU-005 now.
- Change: updating a node moves to `nodes`. New group `running-agent-updates` (13 files) instead of a written reason to keep its two halves apart. Two small parts kept with reasons. Design step 5 corrected: my own measurement had covered only 29 of the 79 groups. Role texts: gaps 1 to 3 of FU-005 closed (`0bdaa71`).
- Results: the moved tests give the same result before and after (`evidence/regroup-comparison.txt`).
- Not reviewed by the package team's reviewer: the FU-005 sentences. The code reviewer reads them now.
- Approval and classification unchanged. Route: `/code_reviewer`, the changes only.

## SR-011: Review passed, last finding fixed, finalized (2026-12-28)

- Trigger: CRR-003, Pass, with CR-008 (Low) open.
- Change: two more tests to `running-agent-updates` (`06e428a09a`), only what the finding lists, so no further review is needed. 8 tests, the same before and after.
- Not in this ticket: the three lessons on how to judge a group. Ryan has not decided; the wording is in `evidence/role-texts-evaluation.md`.
- Finalization: the superrepo first, then `autobyteus-agents`. No release.
