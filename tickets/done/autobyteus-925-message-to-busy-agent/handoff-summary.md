# Handoff Summary: autobyteus-925, a message reaches a busy agent

`task_size=Large`, `architectural_risk=High`, reviewed route. Finalization target: `origin/personal`.
Finalization and release results are in `release-deployment-report.md`; this summary says what was delivered and on
what it rests.

## What Was Delivered

- While an agent works, the message box's button is Send when there is something to send and Stop otherwise; Enter only
  sends.
- On Claude, Grok 2 or later and AutoByteus, a message that waits behind a long shell command moves the command to the
  background after about three seconds, so the agent reads the message and then decides about the command. Codex
  already read it mid-command.
- On Antigravity, Stop ends the turn and keeps the run; waiting messages are answered next. Antigravity, DeepSeek
  Harness and Grok 1 read a new message at the turn's end.
- A Grok 2 turn that took a message is counted with the right number of model calls, so the price step is right.

## Integrated State

- Base: `origin/personal` `5e77d09f71` merged by implementation (`e765959725`), then `8fe116875f` merged by delivery
  (`10b412db47`; one docs conflict in `docs/design-cases.md`).
- Delivery's rerun plan for the second merge: `release-deployment-report.md`, logs in `evidence/delivery/`.
- Commit IDs: before the first push, delivery replaced the machine-default author and committer identities of the
  branch's commits with a neutral one. Trees, dates and messages are equal. Documents written earlier name the old
  IDs; `evidence/delivery/commit-id-map.txt` translates them.

## Verification

- Evidence judged `Sufficient`; no user check needed. `AC-001` to `AC-017` are proven; the judgement per criterion is in
  the release/deployment report.
- API/E2E: Pass, confidence 94% (`API-REV-006`); test-code review `CRR-013` Pass, no open finding.

## Accepted Differences And What Was Not Tested

- `DEC-007`: on Claude and Grok 2, a message still unread when the user presses Stop ends with the turn; it stays in the
  conversation.
- `DEC-017`: on Grok 2 a message that just misses a turn has no usage from Grok, and two rare counts are one too high.
- Not tested: WSL, Linux, Windows, a packaged release, Stop on an Agent Org member in the app. Two live Claude suites
  did not run to a result (one is broken on the base, `FU-007`; one needs a provider account that is over its limit).
- A background task ended by a Stop still reads "Stopped: the run ended".

## Follow-Ups

`follow-ups.md`: `FU-001` to `FU-022`. The urgent ones (`FU-004`, `007`, `008`, `015`, `018`) were already sent.
`FU-019` and `FU-022` were taken into this ticket and are not follow-ups. The rest goes out when the ticket leaves the
team.

## Release

`v1.5.21-beta.11`, a beta the user asked for (`DEC-015`). It also carries autobyteus-950. No stable release. Notes:
`release-notes.md`; pipeline results and artifacts are in `release-deployment-report.md`.
