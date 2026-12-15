# Product Design Request — switch runtime and model from an app's chat (autobyteus-844)

- Purpose: `New Request`
- From: Solution Designer, Software Engineering Team (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`)
- Ticket: Project Task `autobyteus-844`. Requirements, approved at SR-002:
  `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-844-app-runtime-switch/tickets/in-progress/autobyteus-844-app-runtime-switch/requirements-doc.md`.
  Evidence is in `investigation-notes.md`, in the same folder.

## The founder's words (2026-12-14)

- On his phone in Lead Radar, the agent stopped on a Codex usage limit, and the chat offered only "Try again" until Dec 19. His question: "does vertical app support runtime switch … if it supports that will be super cool".
- Then: "enable the runtime model switch for individual apps … otherwise the user is locked to one runtime … in the future when we built other vertical AI applications it … becomes … a general feature".
- And: "the majority of vertical AI applications will have … this agent chat window, otherwise we will not … design this universal vertical application framework".
- The Task asks for the design first, shown to him before building.

## What to design

The application framework's chat panel (`@autobyteus/application-frontend-sdk/agent-chat`) is the chat every app shows: a docked panel on the desktop and a bottom sheet on the phone. Its source is `autobyteus-application-frontend-sdk/src/agent-chat/` (`agent-chat-view.ts`, `agent-chat-styles.ts`). It is plain DOM and CSS inside the app's page, so the app page cannot use the main product's Vue components. Three things are needed in it, on phone and desktop:

1. **The failed-turn card** (UC-001, UC-004, UC-006, UC-007). It is the main product's card, with the same wording:
   - "`<Runtime>` usage limit reached";
   - "Resets at `<time>`";
   - the guidance: "Switch the model, or continue after the reset." / "…or continue later." / for other errors, "An Error Occurred" with the message and "Continue to try again, or switch the model.";
   - the buttons "Continue" and "Switch model";
   - "Show the runtime's message";
   - the refusal lines.

   Only the latest failed turn's card has buttons. It replaces today's "The agent couldn't finish" + "Try again" for a failed turn. A send that never started a turn keeps "Try again" (UC-012).
2. **The picker** (UC-002, UC-005). It is the main product's "Switch model and continue":
   - only the models that can run now, grouped by runtime;
   - the preselected pick marked "Suggested";
   - the model's setting (Thinking);
   - "Cancel" and "Switch and continue";
   - the loading and empty texts.

   After the switch, the conversation shows the "Continued after an error" row, and the agent works.
3. **The conversation's model in the panel header** (UC-013, UC-014, new for apps):
   - The header shows the runtime and model the conversation runs on.
   - While the agent is not working, the user can open the same picker there (the current model preselected) and switch. Nothing is sent. The header shows the new model at once. The main product's "Agent runtime changed" row (or "Model changed from … to …." when only the model changes) appears in the conversation when it next runs, before the next message: the row is written at the hand-over.
   - While the agent works, the model shows but cannot be changed.
   - In an empty conversation (no run yet) it shows no model and no switch: the app decides what new runs start with (Lead Radar's "New searches use" already shows it).

## Settled (do not reopen)

- **Wording and behaviour** come from the main product's approved card and picker (autobyteus-83's UI/UX spec in the design repository, `personal` `0ac618ab`, plus its later changes: the picker's explain line removed, autobyteus-820). The pick shown preselected is the same as the main card's: Model Routing's proposal when it is on, the agent's history pick when it is off (autobyteus-771 is reworking that pick; the design shows "Suggested" the same way).
- **Scope of a switch:** it changes this conversation only, never the app's setting for new runs (DEC-001). The panel offers no "also make it the default" option.
- **No automatic switching.**
- **App-specific text:** an app can still give its own wording for its own errors; the framework's card is the default.

## Questions the design should answer

- Where the header model sits in the panel's header (the agent's name and subtitle are there now), on a narrow phone sheet and on the docked desktop panel.
- How the picker fits a bottom sheet: inline below the card's buttons, as in the main product's chat, or as its own sheet.
- The header control while working, and in an empty conversation.

## Constraints

- The Lead Radar and Proofline repositories are public. The founder's phone screenshots (attached as references) and anything private must stay out of them, and out of any public artifact.
- No release, publication or listing change.
- The Solution Designer checks the result against the requirements. The founder sees it before building.

## Not designed here

- The main product's own card.
- autobyteus-771's proposal behaviour.
- App Configure screens.
