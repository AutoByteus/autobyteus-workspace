# API/E2E Revision Record: autobyteus-1049

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-005 (DEC-007), ARCH-REV-002, IR-002, CRR-002 | N/A | Pass / 94.6% |

## Revision Entries

### API-REV-001 — First run of the new installer on Windows

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 1
- Triggering finding or case IDs: none; source review passed
- Related upstream revision IDs: SR-005, ARCH-REV-002, IR-002, CRR-002
- Why recorded: baseline
- Coverage decisions or durable test paths changed: no durable test added, changed, moved or removed
- Cases added after the first plan, each for what the run showed: PRB-02, PRB-03 (how to drive the permission step), WIN-15 (update with two copies), WIN-16 (installer crash at start), WIN-09-asked (the runner elevates administrators without asking)
- Commands, environment, fixture, or broader-validation delta: AC-009's refused step is a real click on "No". The runs were on the throwaway branch `e2e/1049-app-folder`; each case log names its harness commit.

Fixes to my own test scripts between runs (none touched product code):

| Harness Commit | What Changed And Why |
| --- | --- |
| `0ac6102` | app tests run after `nuxt prepare` (one suite had not loaded) |
| `37d5fa9` | shortcut targets read as Unicode; default button read from its style; held old files allowed to stay (AC-014); old copies in spaced paths installed through the pages; installer start crash retried once with a log line |
| `56fd637` | the retry also covers the window driver |
| `ec1a67f`, `d5567b9`, `851d919` | the "No" button on Windows' prompt found through the window that has the keyboard |
| `dcca8fc` | full failing command recorded when first setup fails |
| `851d919` | a crashed installer no longer counts as "finished" (it had passed one line of WIN-02-D's first run) |
| `297b269` | "Yes" answered at the second update too |

#### Prior Failure Resolution

None.

- Canonical artifacts: coverage investigation, execution coverage report, test progress log, this record, `evidence/`, `follow-ups.md` (FU-1049-03, 04, 05 added)
- Prior result and confidence: N/A
- Current result and confidence: Pass, 94.6%
- New or remaining failure IDs: none
- Recommended owner: N/A
- Remaining risks, blocked evidence, or untested scope: a Windows 11 home PC; macOS and Linux only built; no durable installer journey
