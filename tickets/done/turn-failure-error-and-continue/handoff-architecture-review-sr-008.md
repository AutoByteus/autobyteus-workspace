# Handoff: Architecture Design Complete (SR-008, answers to ARCH-REV-004)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83`. `task_size` Large, `architectural_risk` High. Route: `/architecture_reviewer`.
- Reviewed basis: ARCH-REV-004 on SR-007 (Fail: AR-013, High, category 1).
- Where answered: design-spec.md, section "SR-008 revision".

## Answer to AR-013

- The design now follows the approved UI spec: UXJ-001, VIS-016 and the reference's `mobile-world.mjs:59-66`. SR-007's Team-dot decision is withdrawn as wrong; no requirement or UI change. The user said the Solution Designer adjusts an approved UI only where it is unreasonable, and this one is reasonable.
- Your option (a) for a Team run's own row: the feed's `RunState` carries `lastTurnFailed` (any member offline with the flag), and the web shows `displayedTeamStatus(status, flag)`. That equals the Team rule over the members' shown statuses.
- Where the web already folds members (`teamBranchStatus`, an Org's mounted team), it uses the members' flags (SR-007) with the same function.
- The Team-row renderers are listed. `resolveTeamStatus` and the folds stay raw for liveness and every other reader.
