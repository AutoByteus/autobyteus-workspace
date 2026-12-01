# Handoff — codex-client-cleanup-lock, SR-003: Architecture Design Complete (after ARCH-REV-002 Fail)

- Package: `codex-client-cleanup-lock`; Project Task `autobyteus-43`, requested by `/project_task_manager`. `task_size=Medium`, `architectural_risk=High`. Route: `/architecture_reviewer` (re-review).
- Workspace: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock`, branch `codex/codex-client-cleanup-lock`, base `origin/personal` `b835c56f5c`.
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/`
- Original request, approval basis and earlier changes: `handoff-sr001.md`, `handoff-sr002.md`. Requirements intent unchanged.

## What changed for AR-005

1. **Remembered group.** The client records pid and pgid at spawn and keeps them after the leader exits. `close()` and the forced step signal the remembered group whenever the app-server is not gone, whether or not the leader still runs. The `this.process` guards (`:98-99`, `:110`) are removed.
2. **Latch.** `isGone` latches. After it is proven, the client never checks or signals that pgid or pid again, and `close()` resolves without signalling (RSK-004).
3. **Windows.** `taskkill` runs only while the leader has not exited (an exited pid may be reused). After that, Windows relies on stdin EOF, which reaches an orphaned native app-server (OBS-011).
4. **Pruning.** The manager removes a gone generation from `retiring` at four points: its close resolves; `onClose` finds it already gone; the predecessor scan finds it gone; it is retired before spawning.
5. **Tests.** AR-005 (i)–(iii), and client integration case (d): the leader exits while a group member stays, and then `close()` ends the member.

## Routing record

- 2026-12-01: `get_handoff_rules` → "Architecture Design Complete with … architectural_risk=High" → `/architecture_reviewer`.
- 2026-12-01: architecture re-review Pass, ARCH-REV-003 on SR-003 (`design-review-report.md`, `architecture-review-revision-record.md`); the reviewer routed to `/implementation_engineer` with non-blocking N-1 (start closing an unexpectedly exited, not-yet-gone generation in `onClose`). Informational; no Solution Designer action.
