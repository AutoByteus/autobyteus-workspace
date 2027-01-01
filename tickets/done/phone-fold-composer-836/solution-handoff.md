# Solution Handoff: autobyteus-836, phone-fold-composer-836

- **Result:** `Architecture Design Complete`, SR-010, 2027-01-01. `task_size` Medium, `architectural_risk` Low. Direct to implementation; the reasons are in `design-spec.md`.
- **Request, in the founder's words:** "if I tap in the main screen area, then the chat component ... just goes into as a keyboard ... I want to do input again. I just click it again." And: "you shouldn't change my agent input form".
- **Goal:** on the phone's run screen, a tap on the conversation folds the message box into a keyboard icon at the bottom right; a tap on the icon brings it back, ready to type, with nothing lost.
- **Requirements:** approved by the Solution Designer within the founder's direction; he was told. References are in `requirements-doc.md`.
- **Scope:** the run screen on phones only. Smaller than December: no setting rows, and no keyboard setting on other phone screens.
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-fold-composer-836`, branch `codex/phone-fold-composer-836` (not pushed), on `origin/personal` b48cd48868. Finalization target: `personal`.
- **Earlier code to port from:** branch `codex/phone-fold-composer-836-december`. Keep it; do not merge it.
- **Product spec:** `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-fold-composer-836/ui-ux-spec.md`. Its reference shows the behavior; `design-spec.md` decides where the code goes.
- **Superseded documents in this folder:** `design-review-report.md`, `architecture-review-revision-record.md`, `implementation-handoff.md` and the December evidence describe December's design.
- **To prove, because nobody has yet:** the keyboard rules in the Android app itself (AC-004, AC-017), and the iPhone Simulator opening its keyboard (AC-016).
- **Return to the Solution Designer** when an escalation trigger in the design fires.
- **Release:** the founder asked for one beta with this change (REQ-REL-001, AC-018, AC-019), cut by the delivery engineer after the merge. He tries it on his phone there. A stable release or a store review still needs his word.
- **Expected next:** implementation with its own checks, then the configured route.
