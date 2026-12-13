# Handoff — autobyteus-820 to architecture review (SR-002)

## SR-002 update
- The SR-001 review was held while the Product Team designed the UI, at the founder's request.
- The approved Product spec is now the behavior-defining supplement: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/switch-model-settings-820/ui-ux-spec.md`, references VIS-001..016 in `visual-references/` next to it. Design revision 262c1cb8, integrated at bb5492ab.
  - Round 1 was the founder's feedback; round 2 was approved in his name under DEC-007.
- design-spec.md's section "SR-002: the approved UI" revises DS-002 and DS-003:
  - the desktop `RunSettingsCard` rows and the phone `MobileRuntimeModelRows`;
  - the 512 px card, with Cancel then "Switch and continue";
  - the "This run now uses …" note with Save disabled, on desktop and on a new phone row;
  - the "Suggested" group;
  - the removed explanation line;
  - the "View decision" rule (REQ-010, DEC-006).
- The server design (DS-001, `switch_to.llm_config`) is unchanged.
- Also new since SR-001: DEC-006 and DEC-007, REQ-010, and E12 (the sources a switch records).

---


- **Result:** `Architecture Design Complete`. task_size **Medium**, architectural_risk **High**.
- **Package:** `autobyteus-820-settings-after-switch`. Task autobyteus-820 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the founder.
- **Workspace:**
  - worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch`;
  - branch `codex/autobyteus-820-settings-after-switch`;
  - base `origin/personal` at 631ac539d6;
  - finalization target `personal`, then a beta release (REQ-009, the founder's word).
- **Request:**
  - Task: after a runtime/model switch, Settings still shows the old one; fix it on every switch path, desktop and phone, with a test that would have caught it.
  - The founder added in this conversation: the failed turn's "Switch model" form must offer the same model choice as Settings (thinking, fast, other settings), with the same look.
  - He also wants a release.
- **Approval basis:**
  - Requirements: approved within the Task's direction and the founder's words (quoted in the requirements' Document status).
  - Design: a Pass counts as his design approval (standing rule).
- **Constraints:**
  - No real keys read from files or the environment; nothing printed.
  - Never the founder's running app, nodes or data; an isolated node with test data only.
  - TESTING.md Machine load.
  - Do not mix with autobyteus-815, 771 or 777.
  - The PM's "stop if a contract change" was waived by the founder (DEC-002).

## Documents
In `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch/tickets/in-progress/autobyteus-820-settings-after-switch/`:
- `requirements-doc.md`: Approved, SR-001. UC-001..008, REQ-001..009, AC-001..010, DEC-001..005.
- `investigation-notes.md`: E1–E11, all `Read`.
- `design-spec.md`.
- `solution-revision-record.md`: SR-001.
- `evidence/founder-*.png`: the founder's three screenshots.

## Design in short
1. **Cause** (E6): an in-place switch never reports its launch change. A Settings Save does, through `ChildRowsFeed.rowChanged`. So a delegated run's tree row, which is what Settings shows for a delegated run, keeps the old launch. An open Settings view also never re-reads its run (E4).
2. **DS-001:** `live-agent-root-of.ts`, the one per-kind translation both switch routes use, reports `launchChanged(rootIdentity)` after a committed switch. That is the same `rowChanged` a Save uses.
3. **DS-002:** both Settings containers (desktop and phone) follow their run's `RUN_TREE_CHANGED` revision. They re-read when nothing is dirty; otherwise they keep the edits and show the existing refresh-required note.
4. **DS-003:** the switch form renders `RunSettingsCard` (model and thinking rows) with the node reading's catalog and the suggestion. `switch_to` gains an optional `llm_config`, which the roots validate where they pass `null` today. An automatic switch keeps `null`.
5. **Step 0** reproduces the stale row on an isolated node before any fix.

## Open risks
- An Org unit's container path (escalation trigger).
- Settings re-reads on any tree change of its run while shown (cheap).

## Expected next action
Architecture review of design-spec.md against the approved requirements.

## Route record
`get_handoff_rules`, 2026-12-13: Large or High → `/architecture_reviewer`.
