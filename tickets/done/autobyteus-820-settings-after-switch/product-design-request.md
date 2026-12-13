# Product Design Requested — autobyteus-820 (purpose: New Request)

- **From:** Solution Designer of software_engineering_team, run `solution_designer_9832f6cf84fb4d118ecee634dc303d00`.
- **Task:** autobyteus-820 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- **Requested by:** the founder, in the Solution Designer's conversation, 2026-12-13: "could you send to product design to work on the design first".

## The user's requested outcome, in his words
- About the failed turn's "Switch model" form: "why there is no model configuration selection in the switch form, its strange, i didnt see it when i try to select codex and astra model. it should show me thinking if and either fast or not. basically just the same configuration when we see in the setting place".
- "look the switch model does not have the same look and feel like our setting area. and also for example, it does not allow me to select other model options".
- "i meant why it does not provide the same capabilities like the user selection model runtime in the settings right? it does not make sense, and the feel is also different why not similar ui experience".
- The original bug of the Task: "i have already switched the runtime model, but the setting still shows the old, look. Its a bug." After a switch, the run's Settings (Agent Configuration) must show the run's current runtime and model.

## What the design must answer
1. **The switch form on a failed turn's card** (desktop and phone): how it offers the same model choice as the run's Settings. That means the model (runtime, then model) and that model's settings (thinking or reasoning effort, fast or service tier, any other setting the model has), with the same look and feel as Settings' model area.
2. **Settings after a switch:** how a run's Settings (desktop Agent Configuration and the phone's Configure screen) shows that the run is now on its new runtime, model and settings, including while Settings is open during the switch. If the user has unsaved edits at that moment, the current proposal keeps the edits and shows the existing "refresh" note; the design may refine this.
3. **The lock line on a running run** ("Stop this copy to change its model; its next message resumes it on the new model.") beside the current values.

## Established requirements and constraints (not to be changed by the design)
- **Requirements:** `requirements-doc.md` (Approved, SR-001). The UI-related items are:
  - UC-003, UC-005, UC-006;
  - REQ-003, REQ-004, REQ-005, REQ-007;
  - AC-004, AC-006, AC-007, AC-008.
- **Kept from autobyteus-83:**
  - The form lists only models that can run now; used-up, blocked and failed models are not listed (the founder's decision RI-1).
  - A suggested model is listed first and preselected.
  - One action, "Switch and continue", plus "Cancel".
  - The outcomes and their texts (already switched, refused with the node's reason, switched but not continued) stay.
- **Settings' editing rules stay:** a running run's model is locked; a person stops the run, then saves. An automatic switch at a usage limit uses the model's default settings.
- **Feasibility:** everything in the outcome is feasible.
  - The model and settings rows exist in Settings today (`autobyteus-web/components/run-settings/RunSettingsCard.vue`: the Model row with `ChatModelMenu`, and the Thinking row with `ChatThinkingControl` over the model's settings schema).
  - The server can accept the chosen settings with the switch (an optional field to add).
  - Nothing visible depends on an unproven claim.
- **Product context, current files:**
  - the switch form: `autobyteus-web/components/conversation/TurnFailureSwitchPicker.vue` and `components/conversation/segments/TurnFailureSegment.vue`;
  - Settings: `components/run-settings/ExistingRunSettings.vue`, `RunSettingsCard.vue`, `RunSubjectCard.vue`;
  - phone: `components/mobile/views/MobileRunSettings.vue`.
- **The founder's screenshots:**
  - `evidence/founder-9-switch-form.png` (the switch form today);
  - `evidence/founder-8-settings.png` (Settings showing the old model);
  - `evidence/founder-7-conversation.png` (the conversation after the switch).
- **Non-goals:** a redesign of Settings; listing blocked models; autobyteus-815, 771 and 777.

## Artifacts
In `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch/tickets/in-progress/autobyteus-820-settings-after-switch/`:
- `requirements-doc.md`, `investigation-notes.md` (E7–E10 for the form and Settings), `design-spec.md` (the current technical proposal, DS-002/DS-003, to be revised to the approved UI);
- `evidence/founder-*.png`.

## Expected return
An approved UI/UX result for the three points above, desktop and phone, with the founder's approval. Return it to the Solution Designer (run `solution_designer_9832f6cf84fb4d118ecee634dc303d00`).
