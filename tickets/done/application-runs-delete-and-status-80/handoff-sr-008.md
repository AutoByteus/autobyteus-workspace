# Handoff SR-008: Architecture Design Complete, revised after ARCH-REV-005 (autobyteus-80)

- From: Solution Designer, 2026-12-09. To: Architecture Reviewer (Large / High).
- Supersedes `handoff-sr-006.md` (SR-007 was a clarification sent to implementation).
- Answers ARCH-REV-005 (Fail): AR-014, AR-015. No design decision changed; intended behavior unchanged.

## Changes (design-spec.md, Dependency Rules; use-case-spines.md §12)

- **AR-014.** The supervisor's `applicationHost` input is typed `{ applicationRunOf: ApplicationRunOf; runVisibility: ApplicationRunVisibility }`. The two types come from `runtime-management/domain/application-owned-run.ts` and `run-history/services/application-run-visibility.ts`, never from `compositions/late-application-host.ts`. A new forbidden row bars `agent-execution/**` and `agent-team-execution/**` from importing `compositions/**`, asserted by the boundary test.
- **AR-015 (1).** The kept two-way dependency `agent-execution` ↔ `run-history` is recorded. Its reason: one subject, a run, split into its live and stored sides, each needing the other's data. Only `application-run-rows.ts` is new on the forward side. Follow-up FU-004 covers untangling it.
- **AR-015 (2).** A new table declares the dependencies that static imports do not show:
  - the late host bind;
  - the `WorkspaceManager` registration, whose absence fallback becomes FU-005 (not urgent: both hosts register it after this ticket);
  - the profile attach;
  - the liveness `getInstance()` dynamic import.
- **AR-015 (3).** Every graph end is named by path or module.
- **AR-015 (4).** The `composeCollaboration` input is named `applicationHost`, the same as the supervisor's.
- **Your suggestion, adopted.** The forbidden module rows are asserted by the rewritten boundary tests, since the project has no dependency checker.

## Downstream

The implementation engineer holds the supervisor input type until this review, as you told it; everything else is unaffected.
