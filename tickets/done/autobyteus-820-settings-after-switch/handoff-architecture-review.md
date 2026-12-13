# Handoff — autobyteus-820 to architecture review (SR-003, for ARCH-REV-002)

- **Result:** `Architecture Design Complete`. task_size **Medium**, architectural_risk **High**.
- **Package:** `autobyteus-820-settings-after-switch`. Task autobyteus-820 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the founder.
- **Workspace:**
  - worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch`;
  - branch `codex/autobyteus-820-settings-after-switch`;
  - base `origin/personal` at 631ac539d6;
  - finalization target `personal`, then a beta release (REQ-009).
- **Request:**
  - The Task: Settings shows the old runtime and model after a switch; fix every path, desktop and phone, with a test that catches it.
  - The founder added: the failed turn's "Switch model" form must be Settings' model area (model plus that model's settings), and he wants a release.
- **Approval basis:**
  - Requirements: approved within the Task's direction and the founder's words (SR-003).
  - The Product UI/UX spec: approved in the founder's name under DEC-007, with Product's amendment DEC-008.
  - Design: a Pass counts as the founder's design approval.
- **Constraints:**
  - No real keys read from files or the environment.
  - Never the founder's app, nodes or data; an isolated node only.
  - TESTING.md Machine load.
  - Do not mix with autobyteus-815, 771 or 777.
  - The PM's "stop if a contract change" was waived by the founder (DEC-002).

## Documents
In `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch/tickets/in-progress/autobyteus-820-settings-after-switch/`:
- `requirements-doc.md`: Approved, SR-003. UC-001..008, REQ-001..010, AC-001..010, DEC-001..008.
- `investigation-notes.md`: E1–E13, all `Read`.
- `design-spec.md`: SR-003, one body. It ends with "Review findings resolution (ARCH-REV-001)".
- `solution-revision-record.md`: SR-001..SR-003.
- `product-design-request.md` and `evidence/founder-*.png`.
- Your `design-review-report.md` and `architecture-review-revision-record.md`.
- The Product spec: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/switch-model-settings-820/ui-ux-spec.md`, with VIS-001..016 in `visual-references/`.

## Design in short (SR-003)
1. **DS-001:** `live-agent-root-of.ts` reports `launchChanged(root.rootIdentity)` = `rowChanged` after `switched` or `switched_not_posted`, on both switch routes.
2. **DS-002:** both Settings containers follow their run's `treeRevision`.
   - Both edit owners re-read: `existingRunConfigStore.followRunChange()` and `delegatedLaunchDraftStore.followRowChanges()`. Each compares per scope with the loaded original.
   - A scope that is unchanged gets nothing.
   - A scope that changed with no edit is applied in place.
   - A scope that changed with an edit is marked: the edit is kept, Save is disabled, a note line is added, and Refresh drops the edit.
   - The note is new; its lines follow DEC-008 (a standalone run: "This run now uses …"; a Team or Org run: "{{name}} now uses …").
3. **DS-003:** the form uses `RunSettingsCard` (desktop, with `catalog` and `suggested`) or `MobileRuntimeModelRows` (phone, with new `allowed` and `suggested`), chosen by `isMobileRemoteAccessRuntime()`.
   - `switch_to.llm_config` carries the settings, and the roots validate them.
   - "View decision" is hidden for an automatic switch's source, by `AUTOMATIC_SWITCH_TASK_KIND`, which moves to the contracts package.
4. **Step 0** reproduces the stale row on an isolated node first.

## Open risks
- An Org unit's container path (escalation trigger).
- One settings read per tree notice while Settings is shown.

## Route record
`get_handoff_rules`, 2026-12-13: Large or High → `/architecture_reviewer`.
