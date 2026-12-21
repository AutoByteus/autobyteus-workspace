# Handoff — autobyteus-729, SR-004: Architecture Design Complete (Large / High)

- From: Solution Designer, 2026-12-15
- To: Architecture Reviewer
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`, branch `codex/autobyteus-729-team-member-stop` (base `origin/personal` f16a53a1cc; nothing pushed)
- Ticket folder: `tickets/in-progress/team-member-stop-729/`

## What to review

The package for Task autobyteus-729, "Team members: stopping one member must not stop the others; and changing the team's settings applies to every member".

- `requirements-doc.md`: Approved, SR-003 with the Product UI integrated at SR-004. It covers UC-001…014, REQ-001…016, AC-001…025 and DEC-001…010.
  - The founder's direction: in an agent's view the stop stops that agent, and in the Team view it stops the Team.
  - A live Team's settings can be changed. A note and a live member preview show where the change goes. A confirmation appears at Save only when something would be lost, and on confirm only the working members stop while the Team stays live.
- `design-spec.md`: Ready for architecture review.
  - Node:
    - the member command `stop` in `RootTeamRun`'s gate;
    - the live Team Save `TeamLaunchSave` in the gate, with outcomes `MEMBERS_WORKING` and `MEMBER_STOP_FAILED`;
    - `planTeamLaunchSave` (renamed);
    - Team editability;
    - GraphQL: `stopTeamRunMember`, and `updateTeamRunSelections` with `stopWorkingMemberAddresses`.
  - Web:
    - one Team-change rule in `existingTeamModelConfigDraft`, used for started Teams and for copies;
    - `teamChangeConfirmation`;
    - the stores' `teamChange` state;
    - `teamScopeEditable` with `lock`;
    - `useRunStopAction` `team_member`;
    - the view rows mapped to the Product UI.
- `investigation-notes.md`: A-01…A-47; the SR-003 architecture work is A-37…A-47.
- `solution-revision-record.md`: SR-003 and SR-004 entries.
- `follow-ups.md`: FU-729-01…03 and 05…07 (out of scope). FU-729-04 is absorbed.
- Normative UI (externally owned by the Product Team, approved): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md`, with `visual-references/` VIS-001…020 and VIS-101…113, at design repository `personal` 1efc4a42.

## Classification

`Large` / `High`. Reasons:
- a changed node–web contract;
- new concurrency, because a member is stopped and saved while the others run in the root's gate;
- live writes of the persisted Team tree;
- one web rule replacing two.

## Points that most need an independent eye

1. **`TeamLaunchSave` inside `materializationGate`.** Check the order: prepared quiet stops, then the named user stops, then one `commitExecutionTreeMutation`, then `replaceSelection`. Also check the refusal with nothing changed (QR-002), and the fail-stop after a live commit has started.
2. **Ownership against `TeamMemberRuntimeSwitch`.** They are kept as separate owners and share only `memberSelectionOf`; see the overlap check, pass 1.
3. **V-1, verified first in implementation.** The question is whether the user stop publishes an `offline` AGENT_STATUS event.
4. **The web confirmation lists.** They are decided only by the Team draft, and the views read them from the stores. Check rules (a)–(c) against the Product spec.
5. **The application-owned Team refusal**, kept on both new paths.

## Constraints that carry forward

- DESIGN.md and TESTING.md apply.
- Use the isolated test instance and test data only. Never touch the founder's runs, nodes or Docker.
- One heavy run at a time.
- No release and no merge without the founder's word.
- Rule files change only with his yes.
- Tell the implementation engineer before any rebase.
