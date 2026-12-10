# Product Design Request: failed-turn card, Continue, and switching the model in place (autobyteus-83)

- Classification: `Product Design Requested`, purpose `New Request`
- Requested by: the user (Ryan), in the Solution Designer's conversation, 2026-12-10: "i think we should first work on UI right? you can delegate a ui design task to @Product Team to work on UI design"
- Project Task: `autobyteus-83` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`); requirements owner: Solution Designer of the software engineering team (run `solution_designer_f34c30ad69d840f2950e309c06314f31`)
- Canonical requirements: `requirements-doc.md` (SR-002, approved); evidence: `investigation-notes.md`; technical design (server side, for context only): `design-spec.md` (SR-003). All in `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/`.

## The user's requested outcome, in his words

- Report (Task): his team's agent on Codex hit the usage limit; phone and desktop showed "Stopped · in job application team" and no error, so he could not tell why it stalled. To continue after switching the model he had to type a filler message: "either the UI resends automatically, or gives me some functionality that I can click resend."
- Added scope (Task comment, 2026-12-09): "when there's usage limits... I have to go to the setting and change and switch the runtime. But why not on the event monitor area... there was already given the user a very convenient button or some kind of pop-up to tell the user, okay, want to switch." From the failure itself he switches the run (or team member) in one or two steps, then continues, ideally as one flow.
- Now: work on the UI first, with the Product Team.

## What the design must answer

1. **The failed-turn card** in the conversation (desktop and the phone's `/mobile` view): how one failure looks, its texts (REQ-003), and how it sits among the turn's rows.
2. **Continue** on the card of the latest failed turn: placement, pending state, what the user sees after (the continue notice row, the new turn), and the refusal text when it was already continued (REQ-005, REQ-007).
3. **Switch model in place** (REQ-009, REQ-010, UC-013, UC-014): button or prompt on the card, the picker (runtimes and their models, blocked ones with "Blocked until <local time>", a suggested one first), the one action "Switch and continue", the empty state when nothing can run, refusal states.
4. **Status** where the run's status shows (run lists, run header, team member rows, phone header): "Error" instead of "Stopped" while the latest turn failed (REQ-004). The word and dot already exist; confirm placement and the phone header line.
5. Whether anything belongs in the Activity / event area in addition to the chat (the user named "the event monitor area"; in the code the chat feed itself lives in `AgentEventMonitor.vue`).

## Use cases and requirements in question

UC-001..UC-007, UC-010..UC-014; REQ-003, REQ-004, REQ-005, REQ-007, REQ-009, REQ-010; AC-001..AC-003, AC-008, AC-009, AC-012..AC-015; the UI section of the requirements doc (normative texts, required states, accessibility: real buttons, ≥ 44 px touch targets on `/mobile`).

## Critical journey and states (approved)

- A turn fails → one card at that turn, with the runtime's message and what to do; status Error; also after reload, on the phone, after a server restart.
- Usage limit: "<runtime> usage limit reached", the reset time in the viewer's local time when known, "Switch the model, or continue after the reset." Other errors: the message and "Continue to try again, or switch the model."
- Only the latest failed turn's card has Continue and Switch model; older cards keep their text, no buttons. A new message from anyone removes the buttons.
- Continue / Switch and continue: one continue per failure, even from two devices; the second shows "already continued".
- Continue never resends the user's message; it posts a continue notice to the agent (shown as a notice row) that quotes the failed turn's request and asks the agent to check what it already did.
- Picker: lists runtimes and models; blocked models shown, not pickable; suggestion first and preselected, labelled "Suggested"; no suggestion when none fits; empty state "No other model can run now; continue after the reset."; Continue stays available.

## Constraints and non-goals

- One web code base serves the desktop app and the phone (`/mobile` in the Android/iOS shells); no native shell change (DEC-007).
- No automatic resend or automatic continue on Save (DEC-001); Model Routing's automatic switch stays as is (REQ-008).
- Not offered on a peer node's run or on an application-owned run (DEC-014, FU-002).
- An input that failed before it was sent gets no card (DEC-011).
- Existing styles and components where they fit: `autobyteus-web/components/conversation/segments/ErrorSegment.vue`, `components/conversation/AIMessage.vue`, `components/workspace/agent/AgentEventMonitor.vue`, `components/mobile/runScreen/MobileRunTargetView.vue`, the run Settings model choices in `components/run-settings/`, the node's runtime list in `components/settings/model-routing/AgentRuntimesNowSection.vue`.

## Feasibility of what the UI may show

- Failure message, kind (usage limit or not), runtime and model it failed on: available (design-spec Data Contract).
- Reset time: shown only when the node's runtime reading reports it (`availableAgentRuntimes`, model `blocked.until`); can be unknown → the text without a time.
- Blocked models and their reset: same reading; signed-out runtimes are not listed.
- Suggested model: may be absent (no usable history and no node fallback).
- Switch on a running or stopped run, standalone, team member or Org unit: supported.
- Not available: knowing which of the agent's actions were irreversible; the UI must not claim it.

## Evidence

- The user's phone screenshot: `/home/autobyteus/data/projects/project_f34a9537-07d7-449a-b78f-16368f1aa619/tasks/project_task_bc42a83d-0bb8-4c6f-983e-6f3d589b3de0/context/ctx_d3e05372c848__13.jpg`
- Reproductions of today's behavior: `probes/prb-001-output.json`, `probes/prb-002-output.json` (three error frames for one failure; nothing in history).

## Expected result

A Product design result the user can review and approve, returned to the Solution Designer (run `solution_designer_f34c30ad69d840f2950e309c06314f31`), who integrates the approved behavior into the requirements and the design. Do not change the user's Job Application Team run or node 8001's data.
