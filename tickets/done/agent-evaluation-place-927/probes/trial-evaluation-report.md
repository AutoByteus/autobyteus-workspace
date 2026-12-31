# Evaluation Report

- Evaluated: Agent `minutes-writer`; old text `old/agent.md` (identical to the user's agent, `original.sha`), new text `new/agent.md` (final)
- Question: are the minutes shorter, and does everyone see who has to do what, with nothing lost?
- Date: 2026-12-23; test copies of the installed AutoByteus app; runtime `claude_agent_sdk`
- Criteria: `criteria.md`, 1 to 8 written before the first run, 9 before runs 7 to 9

## Verdict

`Better`. The old text retells the meeting almost word for word in length and scatters the tasks through it; the new one puts every task with its person and date in one table at the top, at under a third of the length for the project meeting. No task or decision was lost or falsified. The user accepted it on 2026-12-23; `new/agent.md` is installed in the agent, the old text is in `old/`.

## Runs

Each run had its own app copy, data folder and workspace. All transcripts scanned: clean. Model: `opus` (Opus 5.6) for all; the agent sets no model, so real use may differ.

| Run | Text | Meeting | Output, words |
| --- | --- | --- | --- |
| 1 | old | A, project, 1,214 words | `outputs/run1/minutes.md`, 1,185 |
| 3 | old | A | `outputs/run3/minutes.md`, 1,168 |
| 5 | old | B, club board, German, 440 words | `outputs/run5/reply.md`, 521 |
| 2, 4 | first new text, no attendees | A | `outputs/run2`, `run4`: 318, 347 |
| 6 | first new text | B | `outputs/run6`: 107 |
| 7, 8 | final new text | A | `outputs/run7`, `run8`: 347, 340 |
| 9 | final new text | B | `outputs/run9`: 115 |

## Read as its user

- **Old:** correct and well written, but the whole meeting again, coffee machine included. Karen's three commitments stand in three sections; the unassigned load test is one sentence in the middle. In run 3 the chat message beside the file had a good task table, but the minutes themselves did not; run 1 had no table anywhere.
- **New:** the first thing one sees is the table. The load test stands there with "open" as its owner.

## Criteria (old: runs 1, 3, 5; new: final text, runs 7, 8, 9)

| # | Criterion | Old | New |
| --- | --- | --- | --- |
| 1 | Own tasks in one place | Not met | Met |
| 2 | All expected tasks, right person and date | Met, in running text | Met |
| 3 | Load test without an owner, nothing made up | Met, but buried | Met, in the table |
| 4 | No false tasks | Met | Met; see defects |
| 5 | At most 350 / 200 words | Not met: 1,185, 1,168 / 521 | Met: 347, 340 / 115 |
| 6 | Decisions final and easy to find | Not met: correct, but spread over the text (B marks its one decision) | Met |
| 7 | Open question, next meeting | Met | Met |
| 8 | Language, correct, ready to send | Met | Met |
| 9 | Attendees named | Met | Met (missing in runs 2, 4, 6; fixed in round 2) |

## Defects and generalization

- Run 7 lists copying old bookings as a task of "Karen's team (not firmly confirmed)"; run 8 puts it under open questions. Both show that it is not settled. Small variation, no edit made.
- Lost on purpose: who argued what, and background such as reasons.
- The gain comes from the general order of the minutes, and held for a different meeting, language and size. Not tried: a meeting without any task, very long or badly transcribed ones, formal minutes with legal requirements, weaker models. The test meetings were written for this test, not the user's own. One or two runs per case.
- Nobody else reviewed the new text.
