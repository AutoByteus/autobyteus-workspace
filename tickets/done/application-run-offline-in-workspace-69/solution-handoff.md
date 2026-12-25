# Solution Handoff: autobyteus-69

- **Result:** `Architecture Design Complete`, `task_size=Small`, `architectural_risk=Low`, direct implementation (`/implementation_engineer`). SR-002.
- **Request:** the user, 2026-12-24: an application's agent opened in the workspace is first shown as busy, "and afterwards it becomes offline" while it still works, with all his applications. Start approved 2026-12-25. Delegated by `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), Task autobyteus-69 in Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`.
- **Goal:** a run that an application started shows its true status for as long as it is open, for single agents and teams.
- **Cause (reproduced):** the page's 5 s list refresh takes an open run that the list does not hold as stopped, closes its stream and writes Offline. Applications' runs are not listed by default; the user's own older runs drop out too.
- **Change:** the refresh acts only on runs the list holds. Design spec, "Concrete Examples".
- **Approval:** requirements SR-001, by the Solution Designer within the direction; no decision is open.
- **Workspace:** worktree `autobyteus-worktrees/autobyteus-69-app-run-status` (absolute path in the message), branch `codex/autobyteus-69-app-run-status`, base `origin/personal` `6a569d8bd7`, target `origin/personal`. Installed and built.
- **Documents:** this folder; evidence and probe are listed in `investigation-notes.md`.

## Constraints

- The repository is public: no names of private applications, no screenshot of the user's. The Task's text names one; do not copy it.
- Test-owned instances only; never the user's running AutoByteus.
- `AGENTS.md`, `DESIGN.md`, `TESTING.md`, `RELEASE.md` apply.

## Done When (Task)

- Shown in a test AutoByteus with a test-owned application: the status stays right past the point where it used to turn Offline, and after reopening (AC-001 to AC-005, AC-007).
- Merged into `origin/personal`: the team's own merge, newest `origin/personal` first, overlap checked, the Project Task Manager told afterwards. An AutoByteus beta released. Cleaned up. Follow-ups recorded.

## Open

- Not yet shown on the real system: the end of an unlisted run (AC-003), reopening (AC-004), the Team part of the change (AC-006, web test at least).
- Accepted risk: an unlisted run keeps its connection after it ended.
- Follow-ups FU-001 and FU-002, not urgent; the Solution Designer sends them at the end.
