# Product Design Request — autobyteus-729 (Team member stop and Team settings)

- Classification: `Product Design Requested`, purpose `New Request`
- Package: `team-member-stop-729`, solution revision SR-003
- Requested by: the founder, in the Solution Designer's conversation, 2026-12-15: "I think it makes sense that you can just delegate a task to the product team to work on the UI".
- Sent by: Solution Designer (software engineering team). Project Task autobyteus-729 was delegated by `/project_task_manager` for the founder.
- Requirements: `requirements-doc.md` (attached, SR-003, Approved). The UI-relevant IDs are REQ-002, REQ-006, REQ-007, REQ-011, REQ-013 and REQ-014, with AC-008…AC-022 and DEC-005…DEC-010.

## The user's goal, in his words

- "When I'm on the individual agent view, the stop should stop the individual agent; when I'm on a team view, the stop stops the team."
- Members "can even use different backend … why stop one agent stopped the whole team, this is weird."
- On changing the Team's settings: "if the user changes the team model and then when they save … maybe there's an overlay asking the user: are you sure, this setting will override all the other ones … and it will also stop all the team members."
- "Even when the team is running the user can make the changes, but during the saving there is a confirmation."
- He asked that the user be told **while changing** the Team setting that it propagates to every member, not only at Save.

## The product today (AutoByteus desktop app and its phone web app)

- **Desktop**, run Settings (`autobyteus-web/components/run-settings/ExistingRunSettings.vue`, inside `components/workspace/config/ExistingRunConfigEditor.vue`):
  - One agent at a time.
  - A member of a Team shows a "This agent | Team settings" switch.
  - A small red stop icon sits right after the member's name and status, and it stops **the whole Team** (or the whole Team copy an agent delegated).
  - Fields are locked while the Team runs, with the note "Stop this copy to change its model; its next message resumes it on the new model."
  - "Team settings" shows the Team's card (runtime locked, model and thinking) and its members, read-only.
- **Phone** (`autobyteus-web/components/mobile/views/MobileRunSettings.vue`):
  - Settings of the open member only.
  - A red stop icon, labelled "Stop run", stops the whole Team.
  - Rows for runtime, model and thinking, then a Save button.
  - There is no Team view.
- **Two kinds of Team:** a Team the user started, and a Team copy that an agent delegated. A Team copy appears on the desktop inside the delegating run's Settings, with its own rows.
- Docs: `autobyteus-web/docs/settings.md`.

## Intended behavior the UI must carry (approved)

1. **"This agent" view** (desktop and phone):
   - The stop stops **only that member**: "Stop <member name>". One tap, no confirmation. The other members keep working.
   - While that member is stopped and the Team runs, its runtime, model and thinking can be changed and saved for that member alone. Its next message starts it on the new settings.
   - While it runs, its fields are locked, with a short note that the member must be stopped to change them.
2. **"Team" view** (desktop and phone; the phone gets the switch it lacks today):
   - "Stop <Team name>" stops the whole Team. It is shown whenever the Team runs, also when every member is already stopped.
   - The Team's runtime, model and thinking can be changed **while the Team runs or when it is stopped**.
   - A note says that changes apply to every member, with their number.
   - While the user edits, before Save, the members list shows each member's resulting setting: the Team's new choice, except a member he changed himself in the same edit.
3. **The confirmation at Save of a Team change.** It appears only when something would be lost:
   - a member whose own different setting will be overridden;
   - a member working right now, which will be stopped.

   It names those members in the two lists, with [Cancel] and [Change all members]. Cancel changes nothing.

   When neither list has a member, Save just saves.

   If a member starts working after the confirmation opened, nothing is saved and the confirmation shows again with the new names. In the "This agent" view a working member is never offered this confirmation: the note says to stop it first.
4. **After a confirmed Team change** on a live Team:
   - only the working members are stopped;
   - the Team stays running (its dot stays green);
   - every member uses the new setting from its next message.
5. **A stopped member that gets a teammate's message** starts again and answers (DEC-005). The UI should make clear that a stopped member is stopped (grey), not gone.
6. English and Simplified Chinese texts.
7. **Accessibility:** each control's accessible name equals its visible text. The confirmation is keyboard-reachable, and Escape cancels.

## What the design should answer

- The member stop and the Team stop, on desktop and on phone:
  - where each sits;
  - their words;
  - how the user tells the two views apart at a glance.
- The phone's "This agent / Team" switch and its Team view, within the phone's existing Settings layout.
- The note and the live members preview in the Team view (desktop and phone).
- The confirmation dialog (desktop and phone): its title, its two lists, and how it reads with one list or both.
- The states:
  - running member;
  - stopped member;
  - stopping…;
  - a stop that failed;
  - Save refused because a member started working;
  - Team running with every member stopped.
- The Team copy case on the desktop (the copy's rows inside the delegating run's Settings): how its Team row and member rows show the same two stops and the same Team change.

## Constraints

- Keep the existing Settings patterns (rows, cards, the small red stop) unless the design shows a clear gain. The desktop and phone Settings were redesigned recently (autobyteus-820, 778).
- Orgs and application Teams are out of scope: their Settings stay as today.
- No change to the composer's Stop button (it interrupts one turn) or to the run list's Team stop.
- The founder's test and live data must not be used: use fixtures or an isolated test instance only, never his nodes, runs or Docker.
- No release and no merge come from this work. The software engineering team builds after the UI is approved.

## Open questions for the Product Team to settle with the founder

- The exact words of the note, the confirmation title and the two list headings (illustrative wording is in `requirements-doc.md`, REQ-011 and REQ-014).
- Whether the "This agent / Team" switch keeps its current form on the desktop and how it looks on the phone.

## Expected output

An approved UI/UX specification with reference screenshots and a runnable UI reference for the states above, desktop and phone. The Solution Designer integrates it into the design spec before the architecture review and the build.

## Attached

- `requirements-doc.md` (SR-003, Approved)
- `investigation-notes.md` (code paths A-12, A-21…A-23, A-44…A-46)
