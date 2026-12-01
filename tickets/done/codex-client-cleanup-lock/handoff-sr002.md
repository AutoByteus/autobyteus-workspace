# Handoff — codex-client-cleanup-lock, SR-002: Architecture Design Complete (after ARCH-REV-001 Fail)

- Package: `codex-client-cleanup-lock`; Project Task `autobyteus-43`, requested by `/project_task_manager`.
- Result: `Architecture Design Complete`, SR-002 (`Design Impact` recovery). `task_size=Medium`, `architectural_risk=High`.
- Route: `/architecture_reviewer` (re-review).
- Workspace: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock`, branch `codex/codex-client-cleanup-lock`, base `origin/personal` `b835c56f5c`.
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/`
- Original request, approval basis, findings: see `handoff-sr001.md`; requirements intent unchanged (SR-001 approval applies).

## What changed for ARCH-REV-001

- **AR-001:**
  - The predecessors of a new generation are every not-gone retiring generation of the folder.
  - A generation retired before it spawned anything is gone at once, so it never stands in for a live one.
  - The test for the reviewer's sequence is specified.
- **AR-002:** one rule. The wait closes any not-gone retired predecessor, whatever its holders.
- **AR-004:** confirmed by measurement (OBS-010, OBS-011, `evidence/codex-stop-forms.log`).
  - A SIGKILL to the wrapper pid leaves the native child alive. A SIGKILL to the process group ends both. stdin EOF stops both forms, 23–36 ms.
  - The client now spawns in its own process group on POSIX.
  - Stop: stdin EOF + SIGTERM. Forced step: SIGKILL to the group (POSIX), `taskkill /T /F` (Windows).
  - `isGone` means: POSIX, exit seen and the group empty (reusing `src/utils/process-tree.ts`); Windows, exit plus stdio close. The release scope reads the same `isGone`.
  - AC-006 adds the forwarding-parent script.
  - RSK-002: the Windows path is unit-tested for its logic only.
- **AR-003:** the `holdClient` try/catch and null, the `| null` return, the service's try/catch, and the test are in the removal plan.

## Expected output

Re-review of SR-002, then the configured route.

## Routing record

- 2026-12-01: `get_handoff_rules` → "Architecture Design Complete with … architectural_risk=High" → `/architecture_reviewer`.
