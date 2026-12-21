# Product design request, round 4: stop the Team to change its settings (team-member-stop-729)

- From: Solution Designer, 2026-12-21, at the founder's request. It builds on round 3 (branch `design/team-member-stop-729`, 03362075: the old left side, checked and kept).

## The founder's words

"If you want to change the setting on the individual agent, you stop it first. If you want to change the team setting, you stop it first … if you don't stop it, it's grayed out. In this way we make the understanding more streamlined and consistent."

## The rule now (REQ-010, REQ-011, DEC-017)

One rule for a member and for a Team: **stop it to change it**.

1. **Team running** (also when all its members are idle or stopped one by one): the Team card's runtime, model and thinking are locked, looking like a running member's card, with "Stop <Team> to change its settings." and "Stop <Team>" in the header.
2. **Team stopped:** the fields open. The note "Changes here apply to every member (N members)." and the blue preview of each member stay.
3. **Save:** a confirmation only when a member would lose its own setting: title, lead, "Will lose their own setting", [Cancel] [Change all members]. No "Working now, will be stopped" list, and no "started working" notice. Saving never stops anyone.
4. **The Team starts again before Save** (a message arrives): the same as for a member (TR-004): the edit is kept, the fields lock, "<Team> started again (a message arrived). Stop it to save your changes." shows, Save is off, and the Save bar says only "Unsaved changes". If the confirmation was open, it closes.
5. **After Save** the Team stays stopped. "Saved. Every member uses the new settings from its next message." stays.
6. A single member can still be stopped and changed while its Team runs (UXJ-001, UXJ-002): unchanged. Started Teams and Team copies, desktop and phone, behave the same.

## What to update

- `ui-ux-spec.md`: UXJ-003 to UXJ-005, rules (a) to (c), "Several Teams in one Save" (every Team in it is stopped), the transitions, states, texts and references that follow. Remove texts nobody uses any more. Correct anything else that assumes a running Team can be edited.
- The runnable reference and every desktop and phone picture this changes. At least: the running Team view (locked), the stopped Team view with the preview, the confirmation in English and Chinese, saved, and the new "Team started again" state. Keep the names of pictures that keep their meaning. Remove or replace those whose state is gone (for example VIS-108).
- The preview on port 3729.

## Please also judge the logic yourself

Walk each step as the user would, for one member, a started Team and a Team copy, and look for any other place where the same kind of thing follows two different rules. Tell me what you find, even when it matches the current spec.

## Done when

The spec, the preview and the pictures agree with the rule, and you report the commit to the Solution Designer. The founder then looks at the preview once for round 3 and round 4 together. Do not put it on `personal` before he approves.
