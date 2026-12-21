# UI review by the Solution Designer, round 4 (team-member-stop-729)

- Date: 2026-12-21. Reviewed: design branch `design/team-member-stop-729` at 84940b8b.
- Read: `ui-ux-spec.md` UXJ-003…UXJ-006 and the transitions; `design-review-notes.md` R4-1…R4-10; pictures VIS-007…013, 015…017, 024, 025, 105…107, 109…114. The live preview was not clicked through.
- Checked twice: against the requirements (SR-010), and on its own logic: does the same kind of thing follow one rule everywhere?

## Result

The one rule "stop it to change it" holds on every reviewed screen, desktop and phone, for a member, a started Team and a Team copy. **One correction is needed before the founder looks** (UIR-06), with two small ones (UIR-07, UIR-08).

| ID | Finding | Decision |
| --- | --- | --- |
| UIR-06 (R4-1) | The Team badge says "Running" in green while no member works (VIS-111: every member is stopped). On the same screen green means Idle for a member and blue means Running (VIS-007). One word and one colour have two meanings. | Fix here. The Team badge uses the members' words and colours: blue "Running" while at least one member works; green "Idle" while the Team is up and nobody works, also when every member is stopped; then "Stopping…" and "Stopped". This is REQ-005's status, which the run list already uses. The lock, the lock line and "Stop <Team>" follow whether the Team is up, never the badge: an Idle Team is locked and has its stop, as an Idle member. |
| UIR-07 | Phone, locked Team that started again (VIS-114): the label "Thinking" stays dark while Runtime, Model and Effort are grey. | Fix here: grey like the others. |
| UIR-08 | Not said: only members were changed in the Team view, and the Team starts again while the changed member stays stopped. | Say it in the spec: the edit follows the member's rule. Save stays on while every changed member is stopped. It goes off, with the member's "started again" text, only when a changed member started. A Team-level edit in the same Save follows the Team's rule. |
| R4-9 / DC-15 | An opened locked member row says "Stop <member> to change its settings." | Accepted (REQ-006). |
| R4-10 / DC-16 | The Save bar names the changed members. | Accepted. |
| Member rows in the desktop Team view | A stopped member can be changed in its row while the Team runs. | Accepted: the same member, the same rule (REQ-006 now says so). |
| R4-6, R4-7 | Phone member rows only show the setting; the phone leaves after Save. | Kept as they are. |
| R4-2, R4-3, R4-4, R4-5, R4-8 | Older screens or controls outside the Team change. | Follow-ups FU-729-09…FU-729-13. |
