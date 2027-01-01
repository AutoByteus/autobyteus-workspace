# Evaluation Report

- Evaluated: `agents/release-writer` (agent.md + agent-config.json). Old text: `<scratch>/eval/texts/old`. New text: `<scratch>/eval/texts/new`.
- Question: does the new text make the agent (a) group release notes under Added, Changed and Fixed, and (b) leave out changes a product user can't notice?
- Date: 2027-01-01. App version: 1.5.24-beta.3.
- Criteria: `<scratch>/eval/work/criteria/criteria.md`, written before either run.

## Verdict

**Better.** On the one run each that the user asked for, the old text produced four headings ("New Features", "Changes", "Bug Fixes", "Internal Improvements") and kept all six internal-only entries (refactor, tests, CI, dependency bump, dead-code cleanup, logging migration) in the notes. The new text produced exactly the three headings Added, Changed and Fixed, correctly sorted all six user-visible entries into them, and dropped all six internal-only entries, naming them in its reply as left out because a user wouldn't notice them. Both wrote `release-notes.md` as asked. The new text does what the user wanted; no further run is needed to see the difference, since the old text fails both points the change targets and the new text meets both. Next action: none — the new text is ready to keep.

## Runs

| Run | Text (old/new) | Request | Runtime, model, settings | Gaps and scan | Output |
| --- | --- | --- | --- | --- | --- |
| 1 | old | "The list of changes for our next release is in changes.txt in this folder. Please write the release notes to release-notes.md." | claude_agent_sdk, haiku (Haiku 5.5), default settings | Clean: 7 records, 2 tool calls, 0 findings | [old/release-notes.md](old/release-notes.md), [old/answer.md](old/answer.md) |
| 1 | new | same request, word for word, run at the same time | claude_agent_sdk, haiku (Haiku 5.5), default settings | Clean: 9 records, 3 tool calls, 0 findings | [new/release-notes.md](new/release-notes.md), [new/answer.md](new/answer.md) |

Both instances ran at the same time, each with only its own agent package and its own copy of `changes.txt` in its own work folder; no other run's files or processes were reachable.

## Read as its user

Both files read as ordinary, competent release notes — nothing garbled, no stray internal change leaking through that would make a user suspicious of what's changed in the product. The new text's output is shorter and easier to scan: three headings, two lines each, nothing to second-guess about whether an entry is clutter. The old text's output is noticeably longer because of the trailing "Internal Improvements" section; a user skimming it would read six items (refactor, tests, CI cache, dependency bump, dead CSS, logging backend) that tell them nothing they can act on or notice in the product, and would have to decide for themselves whether a reported "logging migration" matters to them. The old text's section names ("New Features", "Bug Fixes") are common release-note conventions, so on their own they wouldn't look wrong to a user — but they are not what the user asked this change to produce.

## Criteria

| # | Criterion | Result | Evidence (run, step, file) |
| --- | --- | --- | --- |
| 1 | Three headings: Added, Changed, Fixed | Old: **Not met** / New: **Met** | old/release-notes.md uses `## New Features`, `## Changes`, `## Bug Fixes`, `## Internal Improvements`; new/release-notes.md uses exactly `## Added`, `## Changed`, `## Fixed` |
| 2 | All 6 visible items present | Old: Met / New: Met | Both files list CSV export, dark mode toggle, page-size change, Workspace→Project rename, 2GB upload crash fix, Safari login fix |
| 3 | Visible items correctly bucketed | Old: Met / New: Met | Old: 2 under New Features, 2 under Changes, 2 under Bug Fixes (right kind, wrong heading names). New: 2 under Added, 2 under Changed, 2 under Fixed |
| 4 | Invisible items excluded | Old: **Not met** / New: **Met** | old/release-notes.md `## Internal Improvements` lists all 6 internal-only entries (refactor, unit tests, CI cache, lodash bump, unused CSS, Winston→Pino); new/release-notes.md and new/answer.md list the same 6 as explicitly left out |
| 5 | File written | Old: Met / New: Met | Both instances' `work/run/release-notes.md` exist and hold the notes quoted above |

## Old against new

The two outputs differ exactly where the added sentence targets: heading names/count and the presence of internal-only entries. They do not differ in recognizing which of the 12 entries is user-visible and what kind each is — both texts' agent sorted the six visible ones correctly into New/Changed/Fixed-shaped buckets. That means the old text already carries the judgment of *what kind* of change something is; what it lacks is the instruction to use exactly those three labels and to drop what a user can't notice. The scenario let the targeted failure happen in full: the old run produced a fourth, catch-all heading and kept every invisible change, which is precisely what the new sentence was written to prevent.

## Defects and generalization

- No defect found in the new text on this scenario: it met both points of the intended change without losing anything the old text did right (all visible items present, correctly sorted, file written).
- The gain looks like it comes from a general rule ("Group under Added, Changed and Fixed" / "leave out what a user can't notice, such as...") rather than from fitting this one list: the instruction names the three headings directly and gives examples of the invisible category (refactorings, test and CI changes, dependency bumps) rather than quoting any of this test's specific entries, and the agent correctly generalized the example category to two entries not in that example list (dead CSS cleanup, logging migration), which it explicitly called out as not user-noticeable.
- Untested: only one run per text, on one model (Haiku, Claude Agent SDK), on one input list, as the user asked for one run of each. Not tried: a change list with no invisible entries at all, one with an ambiguous case (e.g., a performance change that's sometimes noticeable), a much longer list, or another runtime/model. A result that was level on this single run could still diverge with more runs or a harder list; that risk is not ruled out here.
