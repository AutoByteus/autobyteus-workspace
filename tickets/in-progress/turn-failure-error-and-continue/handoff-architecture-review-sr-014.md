# Handoff: Architecture Design Complete (SR-014, answers to CRR-004 CR-008)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83`. `task_size` Large, `architectural_risk` High. Route: `/architecture_reviewer`; then implementation, code review, and the API/E2E built-server rerun (its five failing cases pass unedited).
- Worktree: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`, branch `codex/turn-failure-error-and-continue`. Implementation at `859062b7a7` (CR-006 via `restoreUnitRootOf`, CR-007 via SR-013); code review documents at `b21ade1cbb`.
- Reviewed basis: ARCH-REV-010 Pass on SR-013. CRR-004 amended CRR-003: CR-008 (Design Impact, cat 4) is the cause of CR-001 and CR-006; CR-006 is now "resolved through CR-008". The user asked the code reviewer to look for the design cause rather than patch one by one.
- Where: design-spec.md, section "SR-014 revision"; solution-revision-record.md SR-014; follow-ups.md FU-008.

## CR-008

- Verified. DS-007 delivered through `LiveAgentRoots`, Model Routing's live-run lookup, so each handler hand-wrote a restore to match it. The Team handler has three copies of its restore chain.
- The rule now: admission and restore are the message path's per root kind; delivery goes through the root that restore returned (`AgentInputTarget`, bound by `agentInputTargetOf` beside `liveAgentRootOf`).
- `FailedTurnContinuation` keeps its rules and drops `LiveAgentRoots`, which stays Model Routing's.
- The Team handler's three restore copies become one `admitForInput`. The Org container's `unitRootOf` is the one owner of an Org agent's unit root. CR-006 is resolved by construction.
- The reviewer's question, whether the message admission refuses what Continue must accept, is answered case by case in the section.

## CR-007's question

One census owner for every carrier was considered and not taken in 83, with reasons. It is recorded as FU-008 (not urgent). SR-013 stays.
