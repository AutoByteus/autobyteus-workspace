# Design Spec — small-reds-725 Round C (phase C-1: draft; C-2 after RC-12)

- SR-001 · Status: `Draft` for C1 (final after RC-12's run), `Ready` for D1, the headers and the FU-002 note
- Authorities: architecture-design, design-principles, `DESIGN.md`, `TESTING.md`

## Current-State Read (Read, file:line)

- Agent copy: `DelegatedRunIdleShutdown.watch` (`src/standalone-agent-run-root/services/delegated-run-idle-shutdown.ts:44-57`): `AGENT_STATUS` running/initializing → cancel, else arm; `BACKGROUND_TASK_UPDATED` not running → arm; fire → `shutDownIfQuiet` (`tryPrepareAgentRunTerminationIfQuiescent`; null → nothing).
- Team copy: `DelegatedTeamIdleShutdown.onRootEvent` (`src/agent-team-execution/services/delegated-team-idle-shutdown.ts:38-46`), fed by the Team root's publisher for every member (`root-team-run.ts:207-210`), local and peer-started alike; fire → `RootTeamRun.shutDownIfQuiet` (`:440-448`: all-or-nothing preparation; not quiet → `false`, nothing more).
- `TaskExecutionIdleShutdownSchedule.arm` replaces the pending timer (`task-execution-idle-shutdown-schedule.ts`).
- `LifecycleStatusEventTransformer` puts a canonical `AGENT_STATUS` before every backend event (`lifecycle-status-event-transformer.ts:53`), so today "quiet after quiet" re-arms on any backend event while idle.

## Target (C1, proposal; DEC-C1)

`signal → schedule` per owner: change into quiet → arm; running/initializing → cancel; task ended → arm; fire → owner's `shutDownIfQuiet()` answers `shut down` | `not quiet` | `failed`; `not quiet` → arm once more; `failed` → nothing (logged). Both owners map their event shapes to these signals and share one small policy (the schedule gains `onQuiet`, `onBusy`, `onTaskEnded`, and `onFire` → outcome; or a pure function in the schedule's module), so the policy is written once (Principle 13). Timing kept: a task's end still starts exactly one grace period (AC-004 of idle-shutdown-background-tasks; 701's window 58-75 s).

## C-1 Work (now; no product merge)

1. **Unit tests, red first, in a worktree branch (not merged before RC-12 is understood):** for both owners with the injectable timers: a fire that finds the copy not quiet arms again; quiet after quiet does not restart the grace; a task end arms; a failed shutdown does not arm. These tests describe DEC-C1 and stay red on today's code where the rules differ.
2. **RC-12 diagnostics** prepared as a patch (Round A's `evidence/A1-apply-diagnostics.py` extended per DEC-C2), built into both servers outside the window.
3. **D1** (test only): the two expectations to the current wording.
4. **Headers** (comments only): cite 701 DEC-005.
5. **FU-002 note**: `evidence/design-note-turn-started-origin.md` per DEC-C3.

## Window Needed (for the PM)

About **25 minutes** of 1-minute load ≤ 20: one whole two-server run with diagnostics (about 6-7 minutes, Round A's clean run took about 5), a confirming second run if the first is ambiguous, D1's one live Claude run (a few minutes), and margin; builds happen before the window. A later, shorter window (about 10 minutes) confirms C-2's fix with the two-server file.

## Release Note For C1

C1 soaks in a beta first and does NOT go into the stable unless the founder says so (DEC-C5).

## C-2 (after RC-12)

Finalize DEC-C1 with RC-12's cause → architecture review (DEC-C4) and the plain-words design to the PM for the founder (DEC-C5) → his word → implementation → validation → merge. A product cause found by RC-12 is reported to the PM at once.
