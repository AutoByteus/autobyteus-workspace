# Handoff: extensions say which environment they need (autobyteus-94)

- Result: `Architecture Design Complete`, SR-003, 2026-12-26 (after ARCH-REV-001)
- Size `Medium`, architectural risk `High` (a field in the extension contract, frozen once released)
- Route applied: rule "task_size=Large or architectural_risk=High" → `/architecture_reviewer`
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), Project Task autobyteus-94 in `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`

## Request

The user wants an extension to say in `extension.json` what environment it needs. Where the computer does not have it,
the extension is listed but cannot be installed, and he can see why. Desktop Control needs GNOME with Wayland, new enough.

## Solution in short

```json
"requires": { "desktop": [ { "name": "GNOME", "session": "wayland", "minVersion": "48" } ] }
```

The node reads its desktop (`XDG_CURRENT_DESKTOP`, `XDG_SESSION_TYPE`, `gnome-shell --version`) and the existing
availability rule compares. No new contract version. Desktop Control 2.0.1 declares it.

## Approval

Requirements SR-003: approved by the Solution Designer within the direction, the user informed in the Solution
Designer's conversation. No decision needs the user. The design needs no approval of his.

## Documents

- `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-94-extension-environment/tickets/in-progress/extension-environment/requirements-doc.md`
- `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-94-extension-environment/tickets/in-progress/extension-environment/investigation-notes.md`
- `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-94-extension-environment/tickets/in-progress/extension-environment/design-spec.md`
- `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-94-extension-environment/tickets/in-progress/extension-environment/solution-revision-record.md`
- `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-94-extension-environment/tickets/in-progress/extension-environment/screens/card-states.png`; evidence: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-94-extension-environment/tickets/in-progress/extension-environment/evidence/prototype-results.md`

## Workspace

- AutoByteus: worktree `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-94-extension-environment`, branch `codex/autobyteus-94-extension-environment`, base `origin/personal` `a7fef927d4`, target `origin/personal`. Packages are installed; `prepare:source` must be run.
- Extensions: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-extensions`, base `origin/main` `ae4dba9`; the worktree is still to be made (design spec, Change Inventory).

## Constraints and risks

- The Mac changes the extension contract at the same time: fetch `origin/personal` right before merging and keep both changes.
- `autobyteus-workspace` is public. Test-owned instances only; do not act on the user's desktop or his node.
- Release (DEC-009), in this order: AutoByteus beta, package `desktop-control-v2.0.1`, catalog.
- Open risks: R-1, R-2 in the investigation notes. Follow-ups: none.

## Expected next

Round 2 of the review; on a Pass, on to the implementation.
