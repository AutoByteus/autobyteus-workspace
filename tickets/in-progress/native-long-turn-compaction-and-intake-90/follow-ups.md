# Follow-Ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, `design-spec.md` | `autobyteus-ts/src/memory/memory-manager.ts` (560 lines) and `autobyteus-server-ts/src/agent-execution/domain/agent-run.ts` (551 lines) are over the 500-line file limit. This ticket removes code from both (next-turn delegations; the recovery and uncertain dispatch), but `memory-manager.ts` likely stays over. | `wc -l` on origin/personal `0d5ff8db68` | Both were over before this ticket; the ticket works without a split | No | Split `memory-manager.ts` and `agent-run.ts` by concern so each file is under 500 lines, with no behavior change. | |
