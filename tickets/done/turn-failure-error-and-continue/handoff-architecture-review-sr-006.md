# Handoff: Architecture Design Complete (SR-006, answers to ARCH-REV-002)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83`. `task_size` Large, `architectural_risk` High. Route: `/architecture_reviewer`.
- Reviewed basis: ARCH-REV-002 on SR-005 (Fail, Design Impact: AR-001, AR-004 High; AR-011 Low). Requirements unchanged (SR-005 basis; DEC-016..DEC-018).
- Where answered: design-spec.md, section "SR-006 revision: one carrier per meaning". It supersedes SR-005's "Status" subsection; in-place rows (DS-005, overlap, dependency, interface, file mapping, escalation) are aligned.

## Answers

- AR-004 (one value carrying two meanings):
  - `status` keeps its meaning everywhere (offline = not live). Nothing converts it, and `team-leaf-agent-statuses.ts` is not touched.
  - The open failure travels as `last_turn_failed` on the client contracts: `AgentStatusPayload` frames, the run status feed answer, the standalone and Team list items, Org unit rows, and task root views.
  - The web's status word reads both in one place (`displayedRunStatus`). Every liveness reader keeps reading `status`, and they are listed with that decision.
  - (c): Error in `status` now always means live, so `runStatusOf` keeps isActive for it; a stopped run's context is `offline` + `lastTurnFailed`.
- AR-001: the run status feed is a producer. Every OFFLINE answer becomes `offlineAnswerOf(memoryDir)`, with the memory directory from `agentsOf(root)` entries. The phone list and the desktop Team, Task and Org trees read it through `displayedRunStatus`.
- AR-011: stale lines fixed; `InterAgentMessageSegment.vue` named; `projects → agent-execution` noted as a new direct edge inside an existing strongly connected component.
- Residual (Model Routing releases after a refused click): accepted and stated.
