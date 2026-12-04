# API/E2E Coverage Investigation — autobyteus-725 C1, phase C-2 (small-reds-725-c1)

## Meta

- Requirements: Round C's `requirements-doc.md` (REQ-C1, REQ-C2; DEC-C1, DEC-C4, DEC-C5, DEC-C8). Design: `design-spec.md` (the one idle policy). Architecture review ARCH-REV-001 passed. Code review CRR-001 passed (no findings).
- Implementation: `implementation-handoff.md`, commit `10ac5c086b` on origin/personal `cfd111ac9a`. Medium / High (DEC-C4). Release: a beta soak only (DEC-C5).
- API/E2E revision `API-REV-001`, round 1.

## Review Findings

- `TaskExecutionIdleShutdownSchedule` implements the design's table exactly:
  - `start` arms;
  - `observeStatus` arms only on a change into quiet from active or unseen (per key), and active cancels;
  - `observeTaskEnded` arms;
  - a `not_quiet` fire re-arms only when no signal arrived during the fire (the `signals` counter);
  - other outcomes do nothing, and a throw counts as `failed`.
- The owners only map events. `RootTeamRun.shutDownIfQuiet` returns `not_applicable` / `not_quiet` / `shut_down` / `failed`.
- No `it.fails` is left in the rule files.

## Planned Cases

| Case | Criteria | Kind | Steps |
| --- | --- | --- | --- |
| API-01 | REQ-C1 (rules, owner) | Rerun | the two rule files and `delegated-run-idle-shutdown.test.ts` |
| API-02 | REQ-C1 / AC-004 timing (Agent and Team copies, three root kinds) | Rerun, scripted | `task-copy-idle-lifetime` (`RUN_AGY_FAILURE_E2E=1`, fixture CLI) |
| API-03 | AC-004/005 live (agent) | Rerun, live | 701 `claude-delegated-background-task` |
| API-04 | Team idle-out live | Rerun, live | 702 `mixed-task-delegation-approval-and-team -t UC-003` |
| API-05 | REQ-C2 (RC-12) and regression of remote idle | Run | the whole `remote-delegation-two-server` at load ≤ 20 (the only RC-12 evidence; not edited) |
| API-R1 | typecheck, unit folders, 701 AGY gate, 702 file 1 | Reused | IMP-C1-03/04/09/10/13 |

The live runs start at load ≤ 40 (701 DEC-005); the two-server file at ≤ 20.

## Decision

- Proceed: `Yes`. Durable coverage changed by API/E2E: `No`.
