# Handoff Summary: Computers for applications (autobyteus-752)

## State

**Delivered and released.** Merged into `personal`; `v1.5.16-beta.3` and Application SDK 0.1.4 are published
(`release-deployment-report.md`).

- `task_size` Large, `architectural_risk` High, reviewed route (architecture review ARCH-REV-005, code review CRR-007,
  test review CRR-008).
- Ticket branch `codex/computers-for-applications-752`, with `origin/personal` `5aa4842d0e` merged.

The ticket folder moved to `tickets/done/` at finalization; `tickets/in-progress/` paths in earlier records were true when
written.

## What The Change Does

An application's agents' computers become the application's own: its page lists them and shows a screen (View or
Control), its backend lists and removes them and receives ready and removed events. Stop, package removal and the
deletion of a run by the backend remove them. A standalone host answers "Computers need AutoByteus Studio." A very small
sample app, `applications/computer-desk`, shows all of it.

## Decisions Since The First Delivery Round

- **DEC-009** (the founder): the sample is AGPL-3.0-only. The licensing check now passes.
- **DEC-010** (Solution Designer, within DEC-004 and REQ-001): deleting a run also removes its computers. It was found
  when the base brought autobyteus-80's run deletion, which removes the records that say who owns a computer.
- **DEC-006** (Solution Designer's decision, on the founder's delegation "You decide release you are solution
  designer"): after the merge, release the next AutoByteus beta that carries this change, then Application SDK 0.1.4.

## Verification

Evidence judged **sufficient** for AC-001 to AC-012 (table in `release-deployment-report.md`). API/E2E round 3: 95%
confidence; the live suite 11/11 with real Docker computers, the whole server E2E run, and one journey in the packaged
app (I opened its Control screenshot: `example.com/cfa752control` in the computer's browser, inside the app's page).

## Not Tested

- `COMPUTER_REMOVED_WHILE_STARTING` and `COMPUTER_RUN_ENDED` not observed live (unit and integration tests; the second
  is also shown by IMP-27).
- The live suite shortens the 30-minute idle limit to 3 minutes (allowed by AC-006).
- A live Codex run for this release: the founder waived the Codex rows of the release smoke check.

## Open After This Ticket

- The `autobyteus-computers` skill change is merged (`AutoByteus/autobyteus-skills#15`, `a3599a3049`).
- Follow-ups in `follow-ups.md` (the Solution Designer owns the list). FU-752-04 is recorded as urgent: the same step
  passed on CI and, here, with corepack 0.37.0, so it is this Mac's corepack 0.34.0 as far as seen.
- Proposed project-rule changes in `project-rule-lessons.md` (PRL-1 to PRL-6) and in the release report; the rule files
  are unchanged.
