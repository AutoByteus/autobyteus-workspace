# Implementation Revision Record: autobyteus-959

The current code and `implementation-handoff.md` are the authority.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | architecture_reviewer / `design-review-report.md` / 2 (pass) | N/A | `Initial Baseline` | `SR-001`, `SR-002`, `SR-003`, `ARCH-REV-001`, `ARCH-REV-002` | Ready for code review |
| IR-002 | architecture_reviewer / `design-review-report.md` / 4 (pass), after code_reviewer / `code-review-report.md` / `CRR-002` | `CR-002`, `CR-001`, `AR-007` | `Design Impact` rework | `SR-005`, `SR-006`, `ARCH-REV-003`, `ARCH-REV-004`, `CRR-001`, `CRR-002`, `API-REV-001` | Ready for code review |

## Revision Entries

### IR-001 — A change of account continues the agents it stopped

- Triggering role, report path, and round: architecture_reviewer, `design-review-report.md`, round 2 (pass)
- Triggering finding IDs: N/A (AR-004 is wording only; DEC-005 is the decision, nothing is built for it)
- Classification: Initial Baseline
- Prior authoritative result: N/A
- Current authoritative result: implemented; Medium / High confirmed; route Code Review
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: initial implementation handoff
- Approved behavior or requirement IDs affected: REQ-001 to REQ-006; AC-001 to AC-009
- Implementation delta:
  - `RunWaker` and `RootWakeRule` take the wake out of `RestartResumer`.
  - `RuntimeAccountRestart`, `LimitStoppedRuns` and the account change notice replace the two account stoppers.
  - A hand-over carried by a notice counts as delivered; the hand-over says an interrupted step was cut off.
  - `workingAgentsStopped` is gone; desktop and phone texts say stopped agents continue by themselves.
  - Found by the built-server check and fixed within this baseline: a unit of an Org has no history row, so its wake
    is judged by its Org's (`WakeTarget.historyRoot`).
- Changed files or areas: `autobyteus-server-ts/src/{restart-resume,compositions,agent-execution,agent-memory,
  runtime-handover-notices,runtime-management}`, `autobyteus-web/{components,localization,graphql}`, tests, probes,
  module documents, `GLOSSARY.md`
- Local validation and result: see "Checks Run" in `implementation-handoff.md`
- Next recipient or routing: code review (Medium / High)
- Remaining limitations or risks: no real vendor program or real usage limit was used; follow-ups FU-002 and FU-003; two test commands are red on the base (FU-004, FU-005; both already recorded
  by autobyteus-953 and autobyteus-823). FU-001 was
  withdrawn: the screenshot behind it was taken before the card had read the accounts.

### IR-002 — Also after a restart; a run the person stopped stays stopped

- Triggering role, report path, and round: architecture_reviewer, `design-review-report.md`, round 4 (pass). The
  rework began with `API-REV-001` (`E2E-02`) and the code review's failure-origin result `CRR-002`.
- Triggering finding IDs: `CR-002` (Design Impact), `CR-001` (documentation), `AR-007` (file size)
- Classification: rework of the design, implemented
- Prior authoritative result: `IR-001`, code review `CRR-001` pass; API/E2E round 1 failed
- Current authoritative result: implemented; Medium / High confirmed; route Code Review
- Related solution revision IDs: `SR-004`, `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-004`
- Related code-review revision IDs: `CRR-001`, `CRR-002`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: N/A
- Why this revision is recorded: design steps 6 and 7
- Approved behavior or requirement IDs affected: REQ-004, REQ-005; AC-003, AC-006
- Implementation delta:
  - `RootHistory` gives a root's stored state and the runs that are present; `LimitStoppedRuns` searches those, not
    the live and loaded ones. `DelegationIndex.openLocalRuns` is gone again.
  - `WakeTarget.historyRoot` is now `org`; an Org is restored before its unit; an Org that is not on the node leaves
    the unit where it is.
  - `TurnFailureStops` notes the failed turn a person's Stop ended (Team run, member, Org run); the finder leaves it.
  - `terminateTeamRunAsOwner` notes only a Team run that is not an Org's unit (departure from the design: the Org's
    container stops units through it, also at a server shutdown).
  - `createApplicationRunAccess` moved to `application-run-access.ts`; the supervisor went from 500 to 494 lines.
  - `agent_runtimes.md` and `restart_resume.md` corrected (`CR-001`); one sentence in `agent_memory.md`.
- Changed files or areas: `autobyteus-server-ts/src/{restart-resume,compositions,agent-execution,agent-team-execution,
  agent-org-execution,agent-collaboration/delegation}`, its tests, three module documents
- Local validation and result: see "Checks Run" (`IMP-32` onward) in `implementation-handoff.md`
- Next recipient or routing: code review (Medium / High)
- Remaining limitations or risks: no real vendor program or usage limit; the finder's cost on a large history is not
  measured; FU-003 (the update restart's Org units) stays.
