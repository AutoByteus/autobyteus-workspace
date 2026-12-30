# Handoff: autobyteus-1037, Windows installations stuck on the old server

- **Result:** `Architecture Design Complete`, SR-003. Task size `Medium`, architectural risk `High`.
- **From:** Solution Designer (`solution_designer_cabe6011b3924ebc95cd4a056fb4c394`). Requested by `/project_task_manager`, for the user.
- **Approval:** requirements approved by the Solution Designer within the direction; the user was informed. The design needs no approval of the user.

## In Short

The server package says that it needs system level 4, because the image it was built from has level 4. The server needs only 3. A real update of an old Windows Linux to 1.5.22-beta.9 succeeded in 90 seconds when only that number was changed.

1. The package gets a needed level of its own: 3. Stuck installations then update by themselves, with the starter they have.
2. The level check refuses a needed level above 3, and the release starts each package on a real level 3 image (1.5.16) before it signs it; the arm64 leg of that job moves to an arm64 runner.
3. The Windows screen gets its own sentence instead of the Docker command.

**This differs from the Task's suggestion** to rebuild the Linux: DEC-001 has the reasons. The rehearsed way to replace a Linux is kept as FU-001.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1037-windows-system-level-upgrade`
- Branch: `codex/autobyteus-1037-windows-system-level-upgrade`, base `origin/personal` @ `e34ade4fb5`; target `personal`
- Only ticket documents are committed; no source is changed yet.

## Documents (this folder)

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `evidence/`

## Watch

- Does anything in the current server need level 4? I found nothing: the only difference is where Grok comes from (R-01).
- The user's PC is for tests, with his standing permission, but his `AutoByteus` Linux stays stuck until the next release, and his files in `D:\AutoByteus` are not touched.
- One new beta is part of this ticket (REQ-009, REQ-010, the user's decision DEC-006), with the proof on his PC after it. No stable release.

## Next

Architecture review, then implementation. Route: see below.

Route applied (2026-12-30): architectural risk High, so `/architecture_reviewer`.

Second round (2026-12-30): SR-003 answers ARCH-REV-001 (AR-001 to AR-003 all accepted), again to `/architecture_reviewer`.

SR-004 (2026-12-30): the user added the beta. Design and review stand; `/implementation_engineer`, who has the package now, was told.
