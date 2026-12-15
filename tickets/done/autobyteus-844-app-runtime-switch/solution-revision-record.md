# Solution Revision Record — autobyteus-844

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-844, 2026-12-14) | N/A | N/A | Ready for Approval | UC-001..UC-012, REQ-001..REQ-011, AC-001..AC-013, DEC-001..DEC-007 | DEC-001 asked of the founder |
| SR-002 | Requirements | The founder: a general switch, not locked to one runtime | N/A | Ready for Approval | Approved | UC-013, UC-014, REQ-012, AC-013..AC-015, DEC-001, DEC-008 | Approved within direction |
| SR-003 | Design | Architecture design and its contract prototype (rule 13) | N/A | Approved (requirements) | Design Ready | Design: all. Requirements: REQ-004 wording, UC-014, REQ-012 row timing, AC-014, AC-015 | Ready for architecture review |
| SR-004 | Design | ARCH-REV-001 (round 1, Fail, Design Impact) | AR-001, AR-002, AR-003 | Design Ready | Design Ready | Design only (DS-002 placement, contract E's offer rule, the shared rule's shape); no requirement change | Ready for architecture review round 2 |
| SR-005 | Requirements (wording) | The Product Team's UI checked against the requirements (round 1) | F-1..F-8 | Approved / Design Ready (ARCH-REV-002 Pass) | Approved / Design Ready | AC-001 and UC-001 title wording; design-spec contract A `runtimeName` example | UI approved with one change to the Product Team |
| SR-006 | Design | DI-1 from implementation: a second switch before the next message is refused | DI-1 | Design Ready (ARCH-REV-002 Pass on SR-004) | Design Ready | Design only: contract C's `from` guard and `ALREADY_SWITCHED` meaning; "Pending switch" section; walk row; no requirement change | Ready for architecture review round 3 (SR-006 only) |
| SR-007 | Requirements | The founder adds the release to this ticket | N/A | Approved (SR-002) | Approved | Scope Guardrail; REQ-013; AC-016; DEC-009 | Approved by the founder; delivery proceeds with the release |

## Revision Entries

### SR-001 — the main product's failed-turn card in the app chat

- Phase and classification: Requirements, `Initial Baseline`.
- Trigger: the founder's question and screenshots (Lead Radar chat stuck on a Codex usage limit), via the PM.
- Current status: requirements `Ready for Approval`; design not started.
- IDs: UC-001..UC-012, REQ-001..REQ-011, AC-001..AC-013.
  - DEC-002..DEC-007 decided by the Solution Designer within the direction.
  - DEC-001 (does the pick also become the app's setting for new searches) is `Needs user`.
- Why recorded: the baseline put to the founder.
- Intended behavior changed: new behavior. The main product's card, Continue and Switch model, in the SDK chat panel.
- Approval impact: none yet.
- Remaining gaps:
  - DEC-001;
  - ASM-001 (the hand-over for an app-owned run, to probe in design);
  - coordination with 771's pick source.
- Next action:
  1. The founder's answer to DEC-001.
  2. Approve the requirements.
  3. Brief the Product Team (card and picker in the SDK panel, phone and desktop) and start the architecture design: contract first.

### SR-002 — switch at any time from the chat header; requirements approved

- Phase and classification: Requirements, `Refinement` (the founder widened the scope).
- Trigger: the founder in the Solution Designer's conversation, 2026-12-14:
  - "enable the runtime model switch for individual apps … otherwise the user is locked to one runtime … very nicely architectured … a general feature";
  - "the majority of vertical AI applications will have … this agent chat window".
- Changes:
  - UC-013 and UC-014 added (the header shows the conversation's model, and it can be switched at any time while the agent is not working), with REQ-012, AC-014 and AC-015;
  - AC-013 widened;
  - DEC-008 added: option B;
  - DEC-001 decided as recommended (this conversation only). It was asked twice and not answered, and the founder is informed.
- Intended behavior changed: Yes (widened).
- Approval: `Approved` at SR-002, by the Solution Designer within the founder's direction, with the founder informed in the same conversation.
- Next action:
  1. Product Team brief (card, picker and header model, phone and desktop).
  2. Architecture design, contract first.
  3. Coordinate the pick source with 771.

### SR-003 — the architecture design and its prototype

- Phase and classification: Design, `Initial Design`, with three requirement clarifications the design found.
- Trigger: the design phase; the prototype on the built server (`prototype-844.patch`, design-spec "Data Contract Validation").
- Design: `design-spec.md`.
  - The app's binding sequences the platform's existing in-place switch and continuation, in its operation queue.
  - Additive page routes and a version-2 read, plus optional backend operations.
  - Lead Radar handles "Switch and continue" through its own command.
- Requirement clarifications:
  - REQ-004: the user's one action is carried by two platform steps (switch, then continue), so the app can follow the run in between. The guarantees are unchanged: one continue per failure, a switch only from the launch seen and only while the failure is open. The wording now names the two mechanisms.
  - UC-014 / AC-015: an empty conversation shows no model, instead of the app's setting read-only. The app already shows what new runs use (Lead Radar's "New searches use"), and a read-only copy in the header would be a second place for the app's setting (DEC-001).
  - REQ-012 / AC-014: the "Agent runtime changed" row is written at the hand-over, so it shows when the conversation next runs, not at the switch (I-23). The header shows the new model at once.
- Intended behavior changed: UC-014 only, a small narrowing within DEC-001. The other two are wording and timing that follow from the existing mechanism.
- Approval: the Solution Designer, within the founder's direction. The Product Team was told the same day (header in an empty conversation; row timing).
- Next action:
  1. Architecture review (Large / High).
  2. The Product Team's design checked against the requirements.
  3. The founder is shown the contract and the design before implementation.

### SR-004 — answers to ARCH-REV-001

- Phase and classification: Design, `Review Correction` (all three findings within the approved scope; no intended behaviour changes).
- Trigger: `design-review-report.md` round 1 (Fail, 9.5; categories 6, 8, 11 at 8).
- AR-001: `ConversationSwitchOptions` moves to `model-routing/services/conversation-switch-options.ts`, beside the pick it composes. Placed in `available-agent-runtimes` it would have closed a module cycle (model-routing already imports the reading). Dependency Rules, file map and DS-002 corrected; the back edge is listed as forbidden.
- AR-002: contract E now states when the panel offers switching: version-2 page **and** (no custom `send` **or** `continueTurn` provided). Otherwise the card is today's display with "Try again" and the header has no switch. An app that sends through its own backend never gets a continue that bypasses it. Added to the walk and the SDK component tests.
- AR-003: the shared rule's shape is stated: `switchableModels(reading: RuntimeModelsReading, exclude | null): SwitchableModel[]`. The narrow structural input is owned by the shared package and satisfied by both existing report types (type tests on both sides). The output rows are neutral; the web maps them to `ChatModelOption`, the server to contract B. `exclude: null` serves the header.
- Residual notes taken: the Team end state after a header switch is in the walk and the e2e; the `resetsAt` cost is measured in the e2e.
- Approval: no requirement change; the requirements' approval stands.
- Next action: architecture review round 2.

### SR-005 — the Product Team's UI, checked

- Phase and classification: Requirements wording, `Clarification`; no intended behaviour changes.
- Trigger: the Product Team's round-1 design (Lead Radar design repository, branch `design/app-chat-runtime-switch-844`), checked by the Solution Designer state by state on desktop and at phone width (390 px): usage-limit (Switch and continue, and Continue), usage-limit-later, provider-error, no-other-model, switch-refused, continued-elsewhere, turn-fails, not-signed-in, and the header switch.
- Wording: the usage-limit title uses the runtime's name, as the main product's `{{runtime}} usage limit reached` does: "Codex App Server usage limit reached" (F-1). UC-001, AC-001 and contract A's `runtimeName` example corrected.
- Decided findings:
  - F-1 accepted (wording above).
  - F-2 accepted: the "Continued after an error" row has no "Show the full message". It shows only its label, as contract A says (`CONTINUED` text `""`). The prototype printed the agent-facing sentence "Continue the task where it was left off." under the label; that is the one change requested.
  - F-3 accepted: the header's Switch appears only when the choice differs.
  - F-4 accepted: a Thinking-only change adds no row and leaves the header as it is. The server's rule agrees: the same runtime and model continue the same session (`applyRuntimeSelection`, `same_session`), with no pending switch, so no marker is written.
  - F-5, F-6, F-7 and F-8 accepted.
- Approval: the Solution Designer approves the UI by its logic (founder rule). The architecture Pass (ARCH-REV-002) stands; the design is unchanged.
- Next action: the Product Team corrects the CONTINUED row and writes the final screenshots and `ui-ux-spec.md`. The implementation engineer builds the panel's visible part from them.
- Result (same day): the Product Team applied the change and delivered the final package: `ui-ux-spec.md` and VIS-001..VIS-023 (39 desktop and phone screenshots) under `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/app-chat-runtime-switch-844/` (design revision `9132df7`, main `fe06d54`). The Solution Designer opened every screenshot. All match the requirements and the decisions; the continue row is label-only (VIS-006, VIS-008). VIS-020's "Model changed …" row under the label "Agent runtime changed" is the main product's own label and the server's marker for a hand-over; a model change that keeps the same session writes no marker and shows no row. UC-014 (empty conversation) and UC-011 (a node without the switch) exist only as rules there and are covered by the SDK component tests.

### SR-006 — a second switch before the next message (DI-1)

- Phase and classification: Design, `Design Impact` (found by the implementation engineer, by code read). The requirements are unchanged: UC-013 / REQ-012 already allow a switch at any time the agent is not working.
- Cause: contract C answered `ALREADY_SWITCHED` whenever a switch was pending. The in-place switch's R-12 guard refuses while any switch is pending (`StandaloneInPlaceRuntimeSwitch.plan`, `memberStillOn`). A header switch stays pending until the run is next activated, and the header path does not reopen the run. So a second change before the next message would show "switched in the meantime".
- Design: the app's switch re-edits a pending switch, exactly as the main product's run Settings does, with the existing rule (`applyRuntimeSelection` / `applySelectionToConfiguredMember` keep the first `from` and the switch ID; `selectionContextFor` validates against the pending `from`, so going back is the `same_session` undo). Its guard is the current launch equal to `from`, pending or not. One explicit option on the switch input, set only by the application binding; the main product's card and Model Routing keep R-12. Design spec: contract C rows and "Pending switch (SR-006, DI-1)"; walk row UC-013 (SR-006).
- Classification: still Large / High; the change touches the shared in-place switch guard, so the architecture review is repeated for SR-006 before the dependent implementation. The implementation engineer continues the work that does not depend on it.
- Approval: no requirement change; the requirements' approval stands.
- Review: ARCH-REV-003 Pass (10.0), 2026-12-14. One Low finding, L-1, to fix during implementation: on the Team path the option reaches both `memberStillOn` checks. The reviewer routes to the implementation engineer.

### SR-007 — the release is part of this ticket

- Phase and classification: Requirements, `User change to intended behavior` (scope).
- Trigger: the delivery engineer asked for the release decision (CRR-003 handoff). I asked the founder whether to release the four steps. He answered (2026-12-15): "Please add a release in the requirements for this ticket as well."
- Change: releases move from Out Of Scope to In Scope. REQ-013 covers the four steps in order and each release guide's gates, Lead Radar's live gate included. AC-016 says how each step is verified. DEC-009 records the founder's decision. A stable AutoByteus release stays out of scope; the beta suffices.
- Design impact: none. The release order and versions were already in design-spec migration step 6.
- Approval: the founder's word, in the requirements and as the release decision.
- Next action: the delivery engineer merges and runs the chain, step by step.
