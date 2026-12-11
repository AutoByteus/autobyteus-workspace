# Handoff — autobyteus-790: Architecture Design Complete (Small / Low) → implementation

- Package: `autobyteus-790-windows-start-failure`, SR-001
- From: Solution Designer (team coordinator), 2026-12-11
- Original request: Project Task `autobyteus-790` (PM `/project_task_manager`, on the founder's word): a user's Windows
  desktop app (stable 1.5.15) does not start; find the cause (VM on the founder's Mac, or a Windows runner), say whether
  stable and beta are both affected, then the fix in this ticket if small; no release without the founder's word.
- Workspace: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-790-windows-start-failure`, branch
  `codex/autobyteus-790-windows-start-failure`, base `origin/personal` @ `de5fcf8d3b`, finalization target
  `origin/personal`.
- Ticket folder: `tickets/in-progress/autobyteus-790-windows-start-failure/` (absolute:
  `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-790-windows-start-failure/tickets/in-progress/autobyteus-790-windows-start-failure`)

## Result

**Cause (proven).** Since 1.5.9 the embedded server's shutdown owner sends its IPC readiness message with a 250 ms
limit right before the synchronous Prisma migrations. On Windows the pipe write's confirmation arrives in a later
event-loop phase than the overdue timer, so the server counts its IPC as broken, cancels its own start-up silently and
exits 1. Reproduced with the published installers on native x64 Windows runners (1.5.9, 1.5.14, 1.5.15,
1.5.16-beta.4 fail; 1.5.8 starts), measured (timer fired 4213 ms after the send, the error-free confirmation 1 ms
later), and proven by a control (the same 1.5.15 with only the limit raised starts). Investigation notes: Cause, RUN-1
to RUN-4, PRB-1.

**Fix (design spec).** In `autobyteus-server-ts/src/shutdown/server-process-shutdown.ts` only: the readiness send has no
time limit; only a send error (callback error or synchronous throw) is a transport failure, logged once; at stop time
a still-missing readiness confirmation is waited for at most 250 ms (then exit 1, as today). Plus the unit test that
reproduces the Windows ordering on any OS (AC-001, red first), the error-line test (AC-003), and one doc sentence.

## Classification

`task_size=Small`, `architectural_risk=Low` (design spec, with rationale and escalation trigger). Route: direct
implementation (handoff rule for Small/Medium + Low).

## Approval basis

Requirements SR-001 approved by the Solution Designer within the direction ("Then the fix, in this ticket if
small"), founder informed in this conversation 2026-12-11. Design approval: not required by the direction.

## For implementation

- Start from the reproduction: `evidence/probe/windows-ipc-ordering-probe.mjs` (see design spec, Guidance For
  Implementation). Write the AC-001 unit test first and see it fail on the base commit.
- Change only the files in the design spec's mapping; no project rule file (`TESTING.md`, `DESIGN.md`, `RELEASE.md`).
- Machine load: TESTING.md "Machine load" applies (the founder's Mac ran at load 47–80 today); run the shutdown unit
  file and the shell's shutdown tests, not whole suites.
- AC-002 (the built Windows app starts) is API/E2E's: a build of this branch with `pnpm release:test --ref <branch>`
  (RELEASE.md), installed and started on a Windows runner with the diagnostic workflow in
  `evidence/diag-windows-desktop-start.yml` (it ran on the throwaway branch `diag/autobyteus-790-windows-start`,
  which the Solution Designer deletes at the end of the ticket).

## Open items

- DEC-003 (release): the founder decides; recommendation in the requirements doc.
- Follow-ups: FU-001 (urgent; sent to the PM now), FU-002.
- Nothing was installed or downloaded on the founder's Mac (no VM was needed; DEC-001).

## Route record

- `get_handoff_rules` (2026-12-11): rule "task_size=Small or Medium and architectural_risk=Low" →
  `/implementation_engineer`.
