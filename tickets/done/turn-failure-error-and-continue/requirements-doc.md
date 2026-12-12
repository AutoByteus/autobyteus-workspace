# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-008`
- Package identifier: `turn-failure-error-and-continue`
- Request / ticket: Project Task `autobyteus-83` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`)
- Requested by: `/project_task_manager` (run `project_task_manager_2f41a1df4e464bf2aa8970327d9d7ad0`), from the user's report of 2026-12-09
- Requirements owner: Solution Designer
- Date: 2026-12-09
- Approved by and reference: Solution Designer within the direction. SR-001: user informed in the Solution Designer's conversation, 2026-12-09. SR-002 (the user's added scope from the Task comment of 2026-12-09, "switch in place", and the two cuts DEC-010/DEC-011 already told to the user on 2026-12-09 20:41): user informed in the Solution Designer's conversation, 2026-12-10. No decision needed the user.
- SR-004 (the user's decisions during the Product review, 2026-12-10: RI-1 no blocked models in the picker; RI-5 the continue is one sentence; RI-6 show the full message; RI-7 "where it was left off", shared with Model Routing; Q-1 the button stays "Switch model"; and in the Solution Designer's conversation, "yes one rule" for showing the full message, also after a Settings switch): the user's own decisions; the user's approval of the Product design is conditional on the Solution Designer's consistency check (Product Team, 2026-12-10)
- Exact approved requirements baseline / solution revision: this document at SR-004
- Behavior-defining supplements and their approved versions: Product UI/UX design, `Approved` 2026-12-10 (the user's confirmation, completed by the Solution Designer's consistency check; the two fixes and the one rule in design commit `dfc70df0`): `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` with its 23 final visual references in `visual-references/`, integrated on the design repository's `personal` at `0ac618ab` (integration record `31b6126c`)

## Problem And Desired Outcome

- Problem: when a run's turn fails without an answer (here Codex's usage limit), the failure reaches only a client that is connected at that moment, as up to three error frames. It is not stored: a reload, a later client, the phone, or a server restart shows the request as the last row and the turn as completed, with no error (PRB-001, PRB-002). A run that is not live reads "Stopped". To continue after switching the model or after the reset, the user must type a filler message.
- Affected actors or systems: the user (desktop app and phone); every agent run the user can message (standalone, Team member, Org unit) on every runtime.
- Desired outcome: a failed turn shows one error card in the chat, on every client and after reloads, with the runtime's message and what to do; the run's status says Error; the user continues the failed turn with one click, without the platform replaying the request; from the same card the user switches the run (or Team member) to another usable runtime/model and continues, in one flow, without opening Settings.
- Observable definition of success: on a built server with a reproduced usage-limit failure, the desktop app and the phone both show the Error status and one card with the runtime's message and the guidance, also after a reload; after a model switch (or the reset), one click on Continue makes the agent continue the task, and an action the failed turn had already done is not done again; "Switch model" on the card, one pick and "Switch and continue" switch the run and continue it.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| The user | Knows why a run stopped and gets it going again | Error status, one card, Continue | Same on desktop and phone |
| Agent run (any runtime) | Continues the task it was given | Gets a continue with its record of the failed turn | Never re-executes on the platform's behalf |
| Model Routing | Switches runs automatically when on | Unchanged | Off publishes nothing (autobyteus-675 W1) |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System → User | A run's turn fails on its runtime's usage limit; the user opens the run afterwards (another client, a reload, the phone, after a server restart) | The chat shows, at the failed turn, one error card: the runtime's message and what to do; the run's status is Error | The reset time is unknown: the card says to switch the model or try again later | Changed | No error anywhere; the turn replays as completed; status "Stopped" when not live (PRB-001, PRB-002, screenshot) | One stored failure, shown everywhere | Supported Normal Scenario: the user's report |
| UC-002 | System → User | The same failure while the user watches the run | One error card appears live; status turns Error | — | Changed | Three `ERROR` frames for one failure (PRB-001) | One card per failed turn | Supported Normal Scenario |
| UC-003 | System → User | Any other turn that ends with an error and no answer (provider or key error, runtime crash), on any runtime | As UC-001/UC-002, with the runtime's message and a general "what to do" | — | Changed | Live only, like UC-001 | Same card and status | Supported Normal Scenario (Task: "other turn failures that end a turn without an answer") |
| UC-004 | User | After a failure, the user switches the run's runtime or model (in place, UC-013, or in the run's Settings) and continues | The run starts a new turn with a continue notice (no typed text); the agent continues the task from its record (the hand-over on a switched run) | The run cannot take input now (busy with another turn): Continue waits like a sent message, or is not offered (design) | New | User must type a filler message | One click | Supported Normal Scenario: the user's request |
| UC-005 | User | The limit resets (same runtime and model); the user clicks Continue | As UC-004 on the same runtime | The limit is still in force: the new turn fails and shows a new card (UC-012) | New | Filler message | One click | Supported Normal Scenario |
| UC-006 | User | Continue on a turn that had already done an action that cannot be undone (a send, a submission) before it failed | The agent is told to continue the task where it was left off; its record (its session, or the hand-over's work journal after a switch) shows the action; it does not repeat it | — | New | No continue exists | Platform never replays the request and runs no tool; one continue per failure (REQ-006, REQ-007) | Supported Normal Scenario: the Task's safety condition; the user's pending one-time DM. RI-5 (the user, 2026-12-10): one sentence, no safety sentence |
| UC-007 | User | The user looks at a run whose latest turn failed, live or stopped: run list rows, the run header, team member rows, on desktop and phone | Status reads Error (error dot) until a new turn of that run starts | — | Changed | `error` while live; "Stopped" when not live (status projection; screenshot) | Error until the next turn | Supported Normal Scenario |
| UC-008 | System | Model Routing on; the run's turn fails on a usage limit and the run is switched and continued automatically | As today: marker row, automatic continue; the failure card shows the failure before the marker; no Continue (a newer turn started) | — | Changed (card added) | Marker and continue; error live only (run_events.md) | Unchanged switching; failure stored | Supported Normal Scenario (autobyteus-646/675) |
| UC-009 | System → User | Model Routing on, nothing usable (R-18 notice) | Card and the R-18 notice; after the user switches, Continue works as UC-004 | — | Changed | R-18 notice; user types | Continue | Supported Normal Scenario |
| UC-010 | User / System | After a failure, the user or another agent sends a new message | The run takes it as today; the status leaves Error; Continue is no longer offered on the old card | — | Passing through (Continue removal is new) | Message runs | Same as current; old card keeps its text, loses Continue | Supported Normal Scenario |
| UC-011 | User | Continue is clicked twice, or on two clients | Exactly one continue turn | The second click has no effect | New | — | One continue per failure | Supported Explicit Edge Scenario: two clients (desktop and phone) are a supported setup |
| UC-012 | System → User | The continue turn fails again | A new card for the new turn with Continue; the old card has none | — | New | — | As UC-001 for the new turn | Supported Normal Scenario |
| UC-013 | User | After a failure (live or stopped run, standalone, Team member or Org unit), the user clicks "Switch model" on the card (desktop or phone) | The product's model menu lists only the runtimes and models that can run now (RI-1; the failed model and blocked models are not listed); a suggested model, when there is one, is shown first and preselected; the user picks one and clicks "Switch and continue": the run is switched (the new runtime gets the hand-over, as after a Settings switch) and the failed turn is continued as in UC-004, in one step; no user-message row is added | The run is no longer on the failed model (switched meanwhile), or the failure was already continued: nothing changes and the card says so; the switch is refused (the run cannot stop quietly, the model is refused by the runtime): nothing changes, the card shows the reason and keeps Switch and Continue | New | Only through Settings, after stopping a live run (Settings refuses a live run: `standalone-stopped-run-selection-updater.ts:116-121`) | One flow from the card | Supported Normal Scenario: the user's added scope (Task comment, 2026-12-09) |
| UC-014 | User | The user opens "Switch model" when no other model can run now (every runtime blocked or signed out) | The picker says no other model can run now and to continue after the reset; Continue stays on the card | — | New | — | — | Supported Normal Scenario: the user's case (Codex used up) with no other runtime signed in |
| UC-015 | User | After switching a run's model in Settings, the user types the next message (the hand-over rides on it) | The user's message row shows what was typed, with a collapsed "Show the full message": the hand-over, a blank line, the typed text; the "Agent runtime changed" row stays above it | — | Changed | The hand-over reaches the agent and is shown nowhere | One rule for every row that carried a hand-over (REQ-011) | Supported Normal Scenario: the user, 2026-12-10, "yes one rule" |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| Automatically continuing when the user saves a model switch in Settings | Technically Possible but Unsupported | Rejected by DEC-001: acts without the user's last word on a task that may hold an irreversible action, and does not cover the reset case | DEC-001 |
| Retrying inside the runtime until the limit resets | Technically Possible but Unsupported | Burns quota and time; the user chooses when | Task direction |
| An application-owned run's failure | Unclear | The user cannot message these runs (read-only); the application's stream already gets `{type: ERROR, message}` | `application-agent-stream-event-projector.ts`; kept as is |
| A peer node's run seen through this node | Unclear | Its card is shown from its own node's history; Continue and Switch on a peer run are not offered here (DEC-014) | FU-002 |
| An input that failed before it was sent (no turn started) | Rejected (DEC-011) | No turn exists, so there is nothing to continue; the composer already reports the send as not delivered and puts the text back (`autobyteus-web/services/runSubmission/messageNotDelivered.ts`, `localUserSubmission.ts`); the live `ERROR` stays as today | DEC-011 |
| Switching from a card of an older failure (a newer turn exists) | Technically Possible but Unsupported | The run moved on; the run's Settings switch it as today | REQ-007 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001..UC-007, UC-009, UC-011..UC-015; the failure card in UC-008; the removal of Continue in UC-010; the shared continue sentence in Model Routing's continue notice (RI-7); the native runtime keeping a failed call's accepted input (REQ-006).

### Out Of Scope

- autobyteus-44's own scope: platform notices after a failed turn (its REQ-001/002), key checks on save (REQ-003/004), organization-scoped keys (REQ-006), and the key-error guidance wording (REQ-005). This ticket gives that guidance its place (the card) and uses it when present (DEC-008).
- Telling the agent that sent the message (e.g. `/job_application_agent`) that the recipient's turn failed: FU-001.
- Model Routing's own behavior (event, exhaustion memory, switching, its records).
- Backfilling failures of runs that failed before this change.
- The user's Job Application Team run: not resumed, messaged or changed.
- Continue and Switch on a peer node's run seen through this node (FU-002); an input that failed before it was sent (DEC-011).
- Model Routing's settings and its automatic choice; the picker shows the node's runtimes, it does not ask the Model Router.

### Non-Goals

- Automatic retries or automatic continues without the user's click (except Model Routing's existing switch).
- Per-tool knowledge of which actions are irreversible.

### Preserved Behavior Boundary

- UC-008's switching (run_events.md, model_routing.md), UC-010's message handling, Model Routing off publishing nothing, the redaction of runtime messages, application-run streams, and how the hand-over is built.

### Prerequisites

None found.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A turn that ends with an error and without an answer produces exactly one failure for that turn: the runtime's message (redacted as today), whether it is a usage limit, the runtime and model it failed on, and when it happened. Several errors of one turn (Codex sends three) make one failure; a usage-limit classification that arrives later updates that failure. | UC-001..UC-003 | Must | The user's view (1): one error event | PRB-001 (three frames today) | Task; DEC-004, DEC-010 |
| REQ-002 | The failure is part of the run's stored history: a client that connects later, a reload, the phone and a restarted server show it at the failed turn as one error card, and the turn no longer reads as completed. | UC-001, UC-002, UC-003 | Must | The reported gap | PRB-001/002 | DEC-005 |
| REQ-003 | The card shows the runtime's message and what to do. Usage limit: "<runtime> usage limit reached", the reset time in the viewer's local time when the node's runtime reading knows it when the card is shown, and "Switch the model, or continue after the reset." (reset unknown: "Switch the model, or continue later."). Other failures: the message and "Continue to try again, or switch the model." Key failures: autobyteus-44's guidance once it exists. | UC-001, UC-003, UC-009 | Must | "what to do" (Task) | Reset read exists (`availableAgentRuntimes` model `blocked.until`) | DEC-006, DEC-008, DEC-010 |
| REQ-004 | While a run's latest turn failed and no newer turn has started, its status is Error (error dot and the word "Error") everywhere the run's status shows on desktop and phone (run lists, run header, team member rows), whether the run is live or stopped, and after a server restart. A new turn clears it. | UC-007, UC-010 | Must | "not a plain Stopped" | Status projection read; PRB-002 | DEC-003 |
| REQ-005 | The card of a run's latest failed turn offers "Continue" on desktop and phone. Continue starts a new turn of that run carrying a continue notice, with nothing typed; it works on a live and on a stopped run (restoring it as a sent message does), after a runtime or model switch and after the reset. | UC-004, UC-005, UC-009 | Must | The user's request | Continue notice path exists (`presentAsNoticePostOptions`) | DEC-001 |
| REQ-006 | Continue never sends the failed turn's input again as a new request and runs no tool. Its notice is one sentence, "Continue the task where it was left off." The agent has the failed turn's request and what the turn already did when it continues, on every runtime: in its own session, or in the hand-over's work journal after a runtime switch. The native AutoByteus runtime keeps a turn's accepted input in its working context when the model call fails (only the call's output is discarded). | UC-004..UC-006 | Must | Safety condition of the Task | `llm-request-assembler.ts` (snapshot before the input today); Codex/Claude sessions to verify | DEC-002, DEC-015; RI-5 |
| REQ-007 | One continue per failure: a second click, a second client, or a click after a newer turn started does nothing; the card then shows no Continue. | UC-010, UC-011 | Must | No duplicate turns | N/A | DEC-002 |
| REQ-008 | Model Routing behaves as today, on and off, except that its continue notice reads the shared sentence "Continue the task where it was left off." (RI-7). With it on, the switched run's failure is still shown (REQ-002) and Continue is not offered once the switch's continue turn started; with nothing usable (R-18), Continue is offered. | UC-008, UC-009 | Must | Preserved | UL-01..UL-16 exist | Task |
| REQ-009 | The card of a run's latest failed turn (the card that offers Continue) also offers "Switch model". It opens the product's model menu with only the runtimes and models that can run now; a blocked model, the failed model and a runtime with none left are not listed (RI-1). "Switch and continue" switches the run (standalone, Team member or Org unit; live or stopped) to the picked runtime and model, as a person's switch (the hand-over as after a Settings switch, no automatic-switch marker), and continues the failed turn as REQ-005/REQ-006, in one action; REQ-007 holds for the pair. A refusal changes nothing and is shown on the card. | UC-013, UC-014 | Must | The user's added scope | Live switch primitive exists (`standalone-agent-run-root.ts:193`, `root-team-run.ts:388`) | Task comment; DEC-012 |
| REQ-010 | The picker suggests a model when the node knows a fitting one: the one this agent ran on most recently that can run now, else the node's fallback, never the failed model. Without one it suggests nothing. | UC-013 | Should | "a suggested one" (Task comment) | `FallbackChooser.fallbackLaunch` (history, node fallback; no router) | DEC-012 |
| REQ-011 | One rule: every conversation row whose input carried platform text the agent read in front of it, and that text is not shown as its own row (the runtime hand-over), shows a collapsed "Show the full message"; expanded: that text, a blank line, the row's own text. It holds for the "Continued after an error" row after Switch and continue, Model Routing's continue row after its switch, and the user's message after a Settings switch; live, after a reload, on the phone, after a restart. No other row shows it. | UC-004, UC-008, UC-013, UC-015 | Must | Transparency (RI-6; "yes one rule") | `combinePreface` keeps the text in the message metadata (`agent-run-input-preface-dispatch.ts:21-45`) | RI-6; the user, 2026-12-10 |

## Acceptance Criteria

| AC ID | Related REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002, REQ-003 | UC-001, UC-002 | Model Routing off; a standalone run on Codex; the turn fails on the usage limit while the desktop watches | One card with "usage limit reached", the reset time and the guidance; no second or third error row | — | Built server, scripted Codex limit (PRB-001 setup), desktop web UI screenshot |
| AC-002 | REQ-002, REQ-004 | UC-001, UC-007 | As AC-001; then reload, open on the phone, and restart the server and open again | Same single card at the failed turn and status Error each time; history no longer ends with a completed turn | — | Built server; desktop and `/mobile` screenshots before and after; stream/history frames |
| AC-003 | REQ-002, REQ-004 | UC-001, UC-007 | A Team member on Codex fails on the limit (PRB-002 setup); the user opens the team and the member on the phone | Member row and member header show Error; the member's chat shows the card | — | Built server; `/mobile` screenshots |
| AC-004 | REQ-005, REQ-006 | UC-004 | After AC-001's failure, switch the run to another runtime/model in Settings, click Continue | A new turn starts without typed text; the new runtime receives the hand-over, a blank line, "Continue the task where it was left off."; the agent continues the task; no user-message row is added for the continue | — | Built server, scripted fallback model records the request |
| AC-005 | REQ-005 | UC-005 | After AC-001's failure, the scripted limit resets; click Continue | The same runtime continues | Limit still in force: a new card (AC-008) | Built server |
| AC-006 | REQ-006 | UC-006 | A turn runs a scripted "send" tool once and then fails (limit) | The continue request carries the earlier tool call and result (session, or the hand-over's journal after a switch) and the continue sentence; the request is not sent again as a user message; the send tool is not called again by the platform | — | Built server, scripted runtime/model, tool call log |
| AC-007 | REQ-006 | UC-004 | Native AutoByteus run whose first call fails (the input is rolled out today); Continue | The continue request contains the failed turn's input in the working context (not quoted in the notice) | — | Built server, scripted model |
| AC-008 | REQ-005, REQ-007 | UC-011, UC-012 | Click Continue twice / from desktop and phone; then make the continue turn fail | One continue turn; then a new card with Continue and the old card without it | — | Built server, two clients |
| AC-009 | REQ-004, REQ-007 | UC-010 | After a failure, the user types a message | The message runs; status leaves Error; the old card keeps its text and has no Continue | — | Built server |
| AC-010 | REQ-008 | UC-008, UC-009 | Model Routing on: (a) a switch happens; (b) nothing usable | (a) marker and automatic continue as today, card shown, no Continue; (b) R-18 notice, card with Continue | — | The usage-limit built-server E2E (UL suite) extended |
| AC-011 | REQ-001, REQ-002 | UC-003 | A native AutoByteus provider failure | One stored card (no separate error row), also after a reload | — | Built server, scripted model |
| AC-012 | REQ-009, REQ-010 | UC-013 | After AC-001's failure on the live run, and (b) on a Team member (PRB-002 setup), click "Switch model" on the card on the phone, keep the suggestion or pick another usable model, click "Switch and continue" | One new turn on the picked runtime with the hand-over and the continue notice; Settings shows the new model; the card has no Continue or Switch; the "Agent runtime changed" row (no automatic-switch cause) then the "Continued after an error" row | The failed model and blocked models are not listed | Built server, scripted Codex limit and scripted fallback model; `/mobile` and desktop screenshots |
| AC-013 | REQ-009 | UC-013 | As AC-012 on a stopped run (after a server restart) | As AC-012: the run restarts on the picked model and continues | — | Built server |
| AC-014 | REQ-009 | UC-014 | Every other runtime blocked or signed out; open "Switch model" | "No other model can run now; continue after the reset."; Continue still offered | — | Built server, scripted runtimes |
| AC-015 | REQ-007, REQ-009 | UC-011, UC-013 | "Switch and continue" on the phone while Continue is clicked on the desktop | Exactly one continue turn; the other action is refused with "already continued" and changes nothing | — | Built server, two clients |
| AC-016 | REQ-011 | UC-013, UC-015, UC-008 | (a) after AC-012; (b) after a Settings switch and a typed message; (c) after a Model Routing switch (UL suite); reload and phone each time | Each of the three rows shows "Show the full message" collapsed; expanded, the hand-over, a blank line, the row's text; a plain Continue's row and other rows show no toggle | — | Built server; desktop and `/mobile` |
| AC-017 | REQ-006 | UC-004, UC-005 | A native AutoByteus run whose first model call fails (scripted); Continue on the same model; and the same on Codex and Claude (scripted) | The continue request holds the failed turn's input once, then the continue sentence; providers accept the request | — | Built server, scripted models; per-runtime request capture |

## UI, Interaction, And Experience Requirements

- Product UI/UX result (SR-004): Product UI/UX design, `Approved` 2026-12-10 (the user's confirmation, completed by the Solution Designer's consistency check; the two fixes and the one rule in design commit `dfc70df0`): `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` with its 23 final visual references in `visual-references/`, integrated on the design repository's `personal` at `0ac618ab` (integration record `31b6126c`). It is the normative UI; the items below are its summary.
- Applicable: `Yes`: an error card in the conversation, "Continue" and "Switch model" buttons on it, a model picker opened from the card, and the Error status word/dot already defined. Product Design requested by the user on 2026-12-10 ("i think we should first work on UI right?"), delegated to `/product_team` with `product-design-request.md`; its result is approved and integrated (SR-004).
- Linked UI/UX or interaction supplement: `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (`Approved` 2026-12-10)
- Linked runnable UI reference, separate design repository/root, UI/UX specification: design repository `/home/autobyteus/workspace/autobyteus-web-prototype` (default branch `personal`), runbook `ui-reference-runbook.md` section `turn-failure-error-and-continue`; the specification above
- Product ticket record and folder: `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/` (`product-ticket.md`)
- Design repository revision or commit: `0ac618ab` (integration record `31b6126c`)
- UI/UX user-confirmation reference: the user, in the Product conversation, 2026-12-10 ("…if a solution designer thinks it's consistent and logically, then it's automatically approved."), completed by the Solution Designer's consistency check
- Approved visual-reference baseline: the spec's 23 final visual references (`visual-references/`, VIS-001..VIS-022, VIS-021a)
- Normative visual and interaction details: the card's texts (REQ-003; reset unknown: "Switch the model, or continue later."), one card per failed turn, Continue and Switch model only on the latest failed turn, the Error status word (also the run Settings badge); the picker: the product's Model row and model menu with only what can run now (RI-1), the suggestion first and preselected with the label "Suggested", one "Switch and continue" button, and the empty text of UC-014; the rows after a continue: "Continued after an error" with "Continue the task where it was left off.", after a switch preceded by "Agent runtime changed"; "Show the full message" per REQ-011, collapsed.
- Explicitly illustrative content: exact layout and colors follow existing error rows.
- Required states: card with Continue and Switch model; card without them (a newer turn); Continue or Switch and continue pressed (pending, then gone); a refusal text on the card; status Error; picker loading, with options, empty (UC-014).
- Accessibility: Continue and Switch model are real buttons with accessible names ("Continue the failed turn", "Switch model and continue"); the picker is a list of radio options; touch targets as other `/mobile` buttons (≥ 44 px).
- Product decisions that need the user: none open (Q-1 decided: "Switch model").

## Quality And Non-Functional Requirements

| Quality ID | Related REQ / AC | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001, REQ-002 | Security | The stored and shown message is the same redacted text the wire carries today; no keys, stacks or raw provider payloads | All runtimes | Review; test with a key-bearing error text |
| QR-002 | REQ-007, REQ-009 | Reliability | At most one continue turn per failure under concurrent clicks from two clients, Continue and Switch and continue included | — | AC-008, AC-015 |
| QR-003 | REQ-002 | Compatibility | Runs stored before the change open as today (no card, no error) | — | Open an old run |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes`: each run's stored history gains a record of a failed turn.
- Data or state that must be preserved: every existing run record and trace; Model Routing's records.
- Acceptable loss: none; failures before the change are not backfilled.
- Retention, privacy: as the run's other records; the redaction of QR-001.
- Unknowns: the store and its readers (journal, memory search, history replay): design.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Codex app-server | Three terminal errors per used-up limit; rate-limit read gives the reset | Fixture, `codex-error-kind.ts` | Real text may differ; the card shows whatever the runtime says |
| Claude Agent SDK, Antigravity, Grok, native AutoByteus | Each runtime's memory of a failed turn | U-003 | REQ-006 covers a runtime that lost the request |
| **HOLD on landing (Project Task Manager, 2026-12-11)** | **Delivery:** do not merge or push anything into `origin/personal` until the Solution Designer records here that the Project Task Manager reported v1.5.16-beta.5 published. The 781 delivery is cutting it from `origin/personal` `ae1be23c77`, and a push in between would change the head it releases from. All work on the branch continues, including merging `origin/personal` into the branch locally; only the landing waits. Before landing, ask the Solution Designer whether the hold is lifted. 83's own beta is v1.5.16-beta.6, when the founder asks | The Project Task Manager's message of 2026-12-11 | Status: **lifted** 2026-12-11. v1.5.16-beta.5 was tagged at `7a2d6fab58`, so 83 may land when ready; the merge-commit line below still applies. A defect from the 781 team on `origin/personal` (the iOS smoke script's skip list) is being fixed there and is not 83's. Tag v1.5.16-beta.6 only when the founder asks and after the Mac-side manager's "go" |
| Release coordination with the 781 beta (Project Task Manager, 2026-12-11) | **Delivery:** before pushing the merge of this ticket into `origin/personal` (or right after, if before is not possible), send the Solution Designer one line with the merge commit. No wait is needed for an answer. The Solution Designer forwards it at once to `/project_task_manager`, who tells the Mac-side manager. A merge between the 781 team's smoke run and its tag changes the head that beta is cut from, and he may want 83 to ride in it. No hold applies; 83 ships in a beta only when the founder says so | The Project Task Manager's message of 2026-12-11 | None for the product; it is a timing notice |

## Supplemental Artifacts

| Artifact Path | Purpose | Related REQ / AC | Status | Approval |
| --- | --- | --- | --- | --- |
| `probes/prb-001-*`, `probes/prb-002-*` | Reproductions | REQ-001, REQ-002, REQ-004 | Current | Evidence only |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The scripted Codex app-server's limit sequence matches real Codex | Verification without spending real quota | The fixture was modeled on recorded Codex (autobyteus-646); when real Codex is exhausted during validation, one real run is added (DEC-009) | Open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Automatic resend, or a button? | The user offered both | (a) Continue automatically when a switch is saved; (b) a Continue button on the failed turn's card | A button covers both ways back (a switch and a reset) with one action, and leaves the last word to the user, which matters for tasks that hold a one-time send; an automatic continue on Save would also fire when the user switches for another reason. **Decided: (b), labeled "Continue".** | Solution Designer | Decided |
| DEC-002 | Continue = resend the input, or a continue notice? | Irreversible actions | Resending the request as a new message can make the agent start the task again; a continue notice keeps the request as the task in progress | **Decided: a continue notice** (REQ-006), the same kind of SYSTEM input the automatic switch uses ("Continue the task where you left off."), plus the "check what you already did" sentence. The guarantee: the platform never replays the request and runs no tool itself; the agent gets its full record of the failed turn (its request and any tool calls and results) and is told to check it; Continue runs at most once per failure (REQ-007). What remains is the agent's own judgment on that record, as in any turn (R-001). | Solution Designer | Decided |
| DEC-003 | Status of a stopped run whose last turn failed | "not a plain Stopped" | "Error"; "Stopped · last turn failed" | One word everywhere; the card says the rest. **Decided: Error until a new turn starts.** | Solution Designer | Decided |
| DEC-004 | Which failures get a card | Scope "by the same means" | Turn ended with an error and no answer (terminal error, or a diagnostic error ending the turn without a final answer; an input that failed before it was sent was removed by DEC-011); not a user Stop, not a tool error the agent handled, not an error after which the turn answered | Matches the Task's "end a turn without an answer". **Decided.** | Solution Designer | Decided |
| DEC-005 | Store the failure in the run's history | Changes "an error is a live row only" (run_events.md) | Store / keep live only | Live only is the reported bug. **Decided: store one record per failed turn; no backfill.** | Solution Designer | Decided |
| DEC-006 | Reset time format | Phone and desktop in the user's zone | Server UTC text; client local time | **Decided: the viewer's local time** (the record keeps an ISO time); omitted when unknown. | Solution Designer | Decided |
| DEC-007 | Surfaces | "desktop and phone" | Desktop app (web UI), `/mobile` in the Android/iOS shells | One web code base serves both (`autobyteus-android/README.md`). **Decided: both, no native shell change.** | Solution Designer | Decided |
| DEC-008 | autobyteus-44 coordination | Shared error path | 44 owns key-error wording and notices after failed turns; FU-001 (keeping the failed input) is covered here by REQ-006 | **Decided:** this ticket owns the stored failure, the card and Continue; the card shows 44's key guidance when it lands; 44's team is told. | Solution Designer | Decided |
| DEC-009 | How to prove a usage-limit failure | No safe way to exhaust real quota on purpose | Scripted Codex on a built server (as the UL suite); real Codex only if it is already exhausted when validation runs | **Decided: scripted Codex for every AC**; one real Codex run added when available, never on the user's runs. | Solution Designer | Decided |
| DEC-010 | Store the reset time with the failure, or read it when the card is shown? | REQ-001, REQ-003 | (a) Stored at failure time: needs a limits read on every failure, off the run's queue, and is stale once the limit resets early or is extended; (b) read when shown from the node's runtime reading (`availableAgentRuntimes`, model `blocked.until`), which the picker reads anyway | (b): one reading for the card and the picker, always current; the record keeps the runtime and model so the reading can be matched. **Decided: (b).** Told to the user 2026-12-09. | Solution Designer | Decided |
| DEC-011 | Does an input that failed before it was sent get a card? | DEC-004 listed it | No turn was started, so there is no failed turn to continue; the composer already reports a not-delivered send and restores the text | **Decided: no card; its live `ERROR` stays as today.** Told to the user 2026-12-09. | Solution Designer | Decided |
| DEC-012 | The in-place switch: where, what is offered, suggested | The user's added scope; the Task leaves it to the team | Offer on usage-limit cards only, or on every card that offers Continue; list every runtime/model, or only usable ones; suggestion from the Model Router, or from this agent's history and the node fallback | **Decided:** "Switch model" on every card that offers Continue (a key or provider failure is also fixed by another model; one card shape); the picker lists the node's runtimes and models from the same reading Model Routing uses, blocked ones disabled with their reset; the suggestion is this agent's most recent usable launch, else the node fallback (`FallbackChooser.fallbackLaunch`), never the failed model; no Router call (off by default, and the user is choosing). One action: "Switch and continue" (the Task's "ideally as one flow"); a switch without a continue stays in Settings. | Solution Designer | Decided |
| DEC-013 | Does Continue give the failed turn's request again? | REQ-006: only when the runtime lost it; U-003 open per runtime | (a) Probe each runtime and give it only where lost; (b) always quote it in the continue notice, framed as the task in progress, not a new instruction | (b): native loses it on a first-call failure; a runtime switch hands over a journal; probing five runtimes and keeping per-runtime rules adds a rule that drifts. The framing keeps it from reading as a new request. **Decided: (b).** Superseded by DEC-015 (SR-004): no quote; the native runtime keeps the input. | Solution Designer | Superseded |
| DEC-014 | Continue and Switch on a peer node's run | The peer view shows the card from the peer's own history | Offer them here; or continue on the run's own node | A peer command path for this would be a new cross-node command; the run's own node offers both. **Decided: not offered on a peer run here; FU-002.** | Solution Designer | Decided |
| DEC-015 | The user's Product review decisions (2026-12-10) | RI-1, RI-5, RI-6, RI-7, Q-1, "yes one rule" | The user decided each in the Product review and in the Solution Designer's conversation | **Decided by the user.** RI-5 replaces DEC-013's quoted request; its two risks (no safety sentence; a native first-call failure lost the input) were resolved by the Solution Designer: safety rests on REQ-006/REQ-007, and the native runtime keeps the accepted input (REQ-006). RI-7 is shared with Model Routing's continue notice by the Solution Designer's decision (one sentence, one owner; that notice is only ever read by a switched-in agent). | The user; Solution Designer for the two consequences | Decided |
| DEC-016 | Model Routing's own continue and the user's Continue for one failure (ARCH-REV-001 AR-002) | Two continuers, one failure (REQ-007) | (a) the user's Continue only; (b) one claim for both, whoever is first | **Decided: (b).** Model Routing's listener claims the run's open failure when it starts handling the usage limit (before it asks for a model), keeps the claim while it waits for the agent to be quiet, marks it continued when its switch posts its continue, and releases it when it finds nothing usable (R-18: Continue works, UC-009) or its switch fails. A user click meanwhile reads "Already continued.". If the user's Continue claimed first (possible only when the usage-limit classification arrives late, e.g. Claude), the listener leaves that failure alone; if the user's continue hits the limit again, that new failure is switched as today. Model Routing's choices, switch and texts are unchanged; it only skips a failure the user already continued, a case that did not exist before Continue. | Solution Designer, within REQ-008 | Decided |
| DEC-017 | "Switch and continue" whose switch is committed but whose continue post is not accepted (rare) | The approved "Couldn't continue. Nothing changed; try again." would be false (the model changed) | (a) that text; (b) a true text | **Decided: (b)** "Switched the model, but couldn't continue; try Continue again." The failure stays open; Continue works; Switch model is refused as already switched. One added error text beside the Product spec's list. | Solution Designer | Decided |
| DEC-018 | Status of a Project Task's worker whose Task is closed (DONE or CANCELLED) | REQ-004 "everywhere the run's status shows" | (a) Error when its last turn failed; (b) offline as today | **Decided: (b)**: a closed Task's worker is finished work, not a run to continue; the Task's own status says it. A worker of an open Task that is not live reads Error per REQ-004. | Solution Designer | Decided |
| DEC-019 | Native runtime: a failed call's kept input carries media (image, audio, video) (implementation question, 2026-12-10) | REQ-006 keeps the accepted input; the existing tested behavior rolls back a refused image so the next turn works (`llm-phase-tool-protocol-recovery.test.ts`, "rolls back one failed image request…"); the native runtime has no typed error telling a media refusal from a usage limit | (A) keep the media too: a provider that refused it refuses every later turn, so the run is stuck; (B) keep the text, drop the media from the working-context copy; (C) keep only inputs without media | **Decided: (B).** After a failed call on the native runtime, the kept input stays without its media in the working context. The raw trace keeps the media, so the conversation still shows it. Text-only inputs behave as REQ-006. Cost: a Continue after, for example, a usage limit does not resend a screenshot; the user can attach it again. A permanently stuck run is worse. Codex and Claude sessions are unaffected (their runtime holds the request). | Solution Designer, within REQ-006's direction; user informed | Decided |
| DEC-020 | Where a failed turn is kept (2026-12-11) | REQ-002 (the failure stays in the run's history), REQ-004 (status of a run that is not live) | (a) a separate `turn_failures.jsonl` per run (kept in the ARCH-REV-003 round); (b) a `turn_failure` record in the run's raw traces | **Decided by the user: (b).** The raw traces are the run's one source and each file belongs to one runtime (a switch archives the old file), so the failure is written where it happened and each reader takes the record types it needs. "Closed" and "continued" are read from the traces (a newer turn's record; the Continue notice's sender). Intended behavior unchanged; design in design-spec.md "SR-009 revision". | The user (Solution Designer's conversation, 2026-12-11) | Decided |
| DEC-021 | The Org's own row when one of its units' latest turn failed (2026-12-11, from CRR-007) | REQ-004 ("everywhere the run's status shows"); the Org row shows only Running/Stopped today (desktop and phone); the UI spec does not name it | (A) unchanged: Running/Stopped; Error shows on the unit's row once the Org is unfolded; (B) the Org row shows Error (red dot, "Error") while a unit's latest failure is open and no unit is working, else Running/Stopped as today | Recommendation (B): a collapsed Org reading Stopped is the user's own complaint (PRB-002 was an Org unit), and the Team row already shows Error by the Team rule (SR-008). Cost: one dot rule on the Org row, desktop and phone, from the feed's existing `RunState` (status fold and `lastTurnFailed`); no server change | Solution Designer, on the user's direction of 2026-12-11 ("you are the solution designer ... you can propose reasonable solution") | **Decided: (B)** |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Supplemental Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001..UC-003 | AC-001, AC-011 | PRB-001 |
| REQ-002 | UC-001..UC-003 | AC-001..AC-003, AC-011 | PRB-001, PRB-002 |
| REQ-003 | UC-001, UC-003, UC-009 | AC-001 | — |
| REQ-004 | UC-007, UC-010 | AC-002, AC-003, AC-009 | PRB-002 |
| REQ-005 | UC-004, UC-005, UC-009 | AC-004, AC-005, AC-008 | — |
| REQ-006 | UC-004..UC-006 | AC-004, AC-006, AC-007, AC-017 | — |
| REQ-007 | UC-010, UC-011 | AC-008, AC-009 | — |
| REQ-008 | UC-008, UC-009 | AC-010 | UL suite |
| REQ-009 | UC-013, UC-014 | AC-012..AC-015 | Product UI/UX spec |
| REQ-010 | UC-013 | AC-012 | Product UI/UX spec |
| REQ-011 | UC-004, UC-008, UC-013, UC-015 | AC-016 | Product UI/UX spec |

## Architecture Phase Input

- Approved use cases: UC-001..UC-015.
- Constraints: Model Routing unchanged; off publishes no run event; redaction kept; application runs unchanged; one web code base.
- Deferred to design: where the failure is stored and replayed; how the three Codex errors become one; how Continue reaches standalone and team roots (one owner); how the continue carries the request when the runtime lost it; status for non-live runs.
- Facts to verify: U-001 (why "Stopped" on the phone), U-002 (rows today), U-003 (each runtime's memory after a failure); readers of stored history (journal, memory search, replay).
- Risks: reach of a change to history replay and status (regression lesson: census every reader).

## Readiness Check

### Content Ready For Approval

- Every use case listed with status, current and desired behavior: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Supported scenario basis with evidence, rejected scenarios recorded: `Yes`
- Product design and supplemental evidence integrated: `N/A`
- UI/UX approval basis: `N/A`
- Decisions visible with reasoning: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; user informed)
- Exact requirements and supplement approval basis recorded: `Yes` (SR-004; Product UI/UX spec approved, design `0ac618ab`)
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
