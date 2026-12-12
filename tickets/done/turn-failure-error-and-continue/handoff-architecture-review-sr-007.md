# Handoff: Architecture Design Complete (SR-007, answers to ARCH-REV-003)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83`. `task_size` Large, `architectural_risk` High. Route: `/architecture_reviewer`.
- Reviewed basis: ARCH-REV-003 on SR-006 (Fail, Design Impact: AR-012 High, AR-011 Low). Requirements unchanged; the user's choice to keep `turn_failures.jsonl` is noted.
- Where answered: design-spec.md, section "SR-007 revision: the web consumer side of `last_turn_failed`".

## Answers

- AR-012:
  1. Where the flag is kept, one place per status source: `context.state.lastTurnFailed`, set by the agent, team and org stream status handlers; `RunTreeRow.lastTurnFailed` from the list item, overlaid in `mergeHistoryRowWithContext`; `runStatusStore.turnFailed`; the task root view.
  2. Every renderer found by your search (headers, phone header and Settings line, Settings badge, run list rows, stable and delegated rows with their callers, Org member tree, phone list rows, task roots) goes through `displayedRunStatus`. Liveness readers are listed as unchanged.
  3. The `runStatusOf` row is corrected: it is unchanged, and SR-006's two-argument form is withdrawn.
- A Team's own aggregate dot stays unchanged by decision: the failed member's row says Error.
- Your suggestion is adopted: the flag is read only when `status` is `offline`.
- AR-011: lines 176 and 526 now say `already_switched`.
