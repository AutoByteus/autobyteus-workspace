# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-006
- Package identifier: `application-open-runtime-status-68`
- Request / ticket: Task autobyteus-68 (urgent)
- Requested by: `/project_task_manager`
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: the user, in the Solution Designer's conversation, 2026-12-29. Two messages:
  - "what I can accept is that we don't even need to check it to be honest and let the system handle it."
  - "as long as the agent shows error … the user will just go to the settings and log in their provider … Then I don't have to check it at all to be honest."
- Decided by the Solution Designer within that direction, the user informed: DEC-003, DEC-005, DEC-006, DEC-007
- SR-006 changes only AC-007 and DEC-003 (a model that is no longer offered), decided by the Solution Designer within the same direction, the user informed
- Exact approved baseline: SR-006. It replaces SR-001 and SR-004, where the node kept each runtime's answer and renewed it
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: opening an application asks its agents' runtime, every time and once per agent, whether it is there, signed in and offers the model. When the runtime is slow, opening is slow; when it does not answer, "isn't set up yet" replaces the application and what it has saved cannot be read.
- Affected: a person opening an application on the desktop or the phone.
- Desired outcome: AutoByteus does not check a runtime for an application. The application opens. When its agent cannot run, the agent says so and where to fix it, in the application's chat and in the agents area, as every other agent does.
- Success: measured before and after, on phone and desktop views.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A person taps a stopped application on the phone | "Opening…" → "Starting…" → the application | package invalid, saved choice invalid, or a required setting missing: "X isn’t set up yet", as today | Changed | waits for the runtime; its problem blocks | opens; no runtime is asked | Supported Normal Scenario |
| UC-002 | User | A person opens an application's page on the desktop and presses Enter | Enter is on as soon as the saved setup is read | as UC-001: Enter off with its reason | Changed | Enter off until the runtime answered, and while it has a problem | Enter does not depend on a runtime | Supported Normal Scenario |
| UC-003 | User | A person opens the phone's Applications list | rows at once; "Not set up" for a saved choice or a required setting that is missing | a reading that fails marks nothing | Changed | asks every application's runtime | asks no runtime | Supported Normal Scenario |
| UC-004 | Contract | An application's backend asks for its agent's or team's configuration and starts it | the start goes on | the runtime is signed out, not installed, without its key or silent, or the model is not offered: the start, or the first message, fails with a sentence that says what is wrong; the server goes on | Changed | asks the runtime for every agent of every entry, then refuses with 409 `APPLICATION_SETUP_REQUIRED` | the start and the turn report, as for every other agent | Supported Normal Scenario |
| UC-005 | User | A person reads in the chat or the agents area that the runtime is not signed in, signs in under Settings → Agent Runtimes, and sends again | the agent answers | still signed out: the same message again | Changed | a notice before entering, with a sign-in button and "Check again" | the agent's own message; nothing to check again | Supported Normal Scenario |
| UC-006 | User | A person saves or resets the agents' setup, or picks a model in a chat | saved, with the new view | an unusable AutoByteus model is refused on Save, as today | Changed | the answer waits for the runtimes | asks no runtime for the answer | Supported Normal Scenario |
| UC-007 | Operational | AutoByteus starts, or an application is installed, updated or reloaded | applications are ready | a definition error quarantines the application, as today | Changed | asks every application's runtimes and uses none of it | asks no runtime | Supported Normal Scenario |
| UC-008 | Operational | The standalone host starts one application | runs | a missing runtime, sign-in, key or model ends the start with the reason | Passing through | as described | Same as current | Supported Normal Scenario |
| UC-009 | User | A person opens a running application | its page opens | — | Passing through | no check today | Same as current | Supported Normal Scenario |

UC-010 (a switched account shows in the notice) is dropped: nothing is kept, so nothing can be out of date.

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why Not |
| --- | --- | --- |
| An application that reads `APPLICATION_SETUP_REQUIRED` to tell a signed-out runtime from other failures | Technically possible, unsupported | none of the sample applications does; the start's own error carries the reason |

## Scope Guardrail (Mandatory)

### In Scope

The use cases with status Changed.

### Out Of Scope

- Normal (non-application) launches, delegations, Settings → Agent Runtimes and `list_available_agent_runtimes`.
- The runtime and model pickers in Configure and in an application's chat (the chat's picker is Task autobyteus-89).
- How long an application's own program needs to start (`ensure-ready`): measured, not changed.
- How long a runtime may take at an agent's start (Codex: 120 s).
- The start check of the standalone host (DEC-006).

### Non-Goals

- Keeping a runtime's status or model list for applications.
- A warning before the first message that a runtime is signed out.

### Preserved Behavior Boundary

UC-008, UC-009. An invalid package quarantines. An invalid saved choice or a missing required setting still keeps the application from opening and says why. Save still refuses an AutoByteus model that cannot be used. The texts of `RUNTIME_NOT_SIGNED_IN` and of a missing key.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites an approved requirement, acceptance criterion or use case.
- A finding that adds product behavior is a `Requirement Gap`.
- An adjacent concern is a note or a follow-up.

## Requirements

| Requirement ID | Requirement | Use Cases | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | In AutoByteus, opening an application, its page, Configure, the phone's list, Save, Reset, a start of AutoByteus, an install, an update and a reload ask no agent runtime whether it is there, signed in or offers a model. | UC-001–UC-003, UC-006, UC-007 | Critical | the user's words | with the check taken out, the setup is read in 0.01–0.03 s | user |
| REQ-002 | Only the package, the saved choice and the application's own required settings can keep an application from opening, with the texts of today. | UC-001, UC-002, UC-003 | High | nothing else is needed to show what it has saved | N/A | DEC-001 |
| REQ-003 | Before an agent starts, an application's configuration is refused only for the reasons of REQ-002. Whether the runtime can run it, the start and the turn say. | UC-004 | Critical | "let the system handle it" | measured, `evidence/start-without-check.json` | user |
| REQ-004 | When a runtime cannot run an application's agent, the application gets the sentence that says what is wrong and where to fix it. A failed turn is also shown at that agent in the agents area. This holds for an agent and for a team member. | UC-004, UC-005 | Critical | "as long as the agent shows error" | measured for Codex and Claude signed out, a missing Claude and a missing key | user |
| REQ-005 | When Codex is not installed, that sentence is "Codex App Server isn't installed on this node. Install it in Settings → Agent Runtimes." instead of technical text with folder names. | UC-004 | High | the check that goes away was what said it in plain words | the cause is known where Codex is started | DEC-007 |
| REQ-006 | A `codex` program that ends at once never ends the AutoByteus server. | UC-004 | Critical | the agent cannot report its error when the server is gone | reproduced, `probes/codex-exits-at-once.mjs` | DEC-007 |
| REQ-007 | The notices and controls that only explained a runtime problem before entering go away: its lines, the sign-in button, the link to install, "Choose another runtime or model" and "Check again". The notice stays for a saved choice that no longer works. | UC-002, UC-005 | High | they would never show | N/A | DEC-005 |
| REQ-008 | The standalone host's start still checks and still refuses. | UC-008 | High | it has no Settings page | N/A | DEC-006 |

REQ-009 of SR-001 is now part of REQ-001 and REQ-008.

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Expected Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | phone; the application's runtime never answers; tap | the application's page opens, in the same time (within 1 s) as with an answering runtime; saved content can be read | phone view against a built server |
| AC-002 | REQ-001 | UC-002 | desktop; the runtime never answers | Enter is on within 1 s of the page's setup being shown; Enter opens the application | desktop view against a built server |
| AC-003 | REQ-003, REQ-004 | UC-004, UC-005 | the runtime is signed out; the application opens and sends its agent a message; then the runtime is signed in and the application sends again | the chat shows "{runtime} isn't signed in …" and the agents area shows it at the same agent; after the sign-in the same conversation answers, with nothing reopened. Once for an agent, once for a team member | server test; desktop view with a screenshot of both places |
| AC-004 | REQ-002 | UC-001–UC-003 | saved choice invalid, or a required setting missing | does not open, with today's words; the phone's row says "Not set up" | existing tests |
| AC-005 | REQ-001 | UC-001–UC-003, UC-006, UC-007 | 2 applications, each a team of 3 on a scripted runtime; start of the server, import, reload, two setup reads, Save, Reset | 0 programs of the runtime started, 0 model lists asked | server test with counts |
| AC-006 | REQ-005, REQ-006 | UC-004 | no `codex` program; and a `codex` that ends at once with 127, started 20 times | each start fails with the sentence of REQ-005, without a path; the server answers the next request | client unit test; server test |
| AC-007 | REQ-003 | UC-004 | the saved model is not offered any more | the application gets a failure that names the model: for a single agent's first start from the runtime, as the start's error or as the failed first message; for a team member from the start, "… its saved model '…' is not offered by {runtime} now …". No agent works on another model | server test, once for an agent and once for a team member |
| AC-008 | REQ-008 | UC-008 | standalone host with a signed-out runtime | its start ends with the reason, as today | existing test |
| AC-009 | REQ-001 | UC-001, UC-002 | the same test AutoByteus on the base commit and on this branch, runtime answering at once, after 3 s, and never | a before/after table of tap → page (phone) and page → Enter on → application (desktop), the application's own program start shown separately | API/E2E |
| AC-010 | REQ-007 | UC-002 | a saved choice that no longer works | the notice says so with its fix, in English and Chinese, without a sign-in, an install link or "Check again" | component tests |
| AC-011 | REQ-001 | UC-003 | the list with an application whose runtime is signed out | the row has no "Not set up"; a tap opens it | phone view |

## UI, Interaction, And Experience Requirements

- Applicable: yes, small; it removes. No Product Design.
- No new text on a page. New text of the server: REQ-005.

## Data Continuity And Acceptable Loss

- Persisted data affected: No.

## External Contracts And Dependencies

| Contract | Constraint |
| --- | --- |
| `context.agentResources.requireRunnable(slotKey)` | same shape and the same refusal `APPLICATION_SETUP_REQUIRED`; it no longer says that the runtime is ready |
| `ApplicationLaunchIssue.cause` in `@autobyteus/application-sdk-contracts` | removed with its only reader; optional, never needed by an application |
| Phone permissions | no new route |

## Assumptions

None open; unknowns are in the investigation notes (U-1, U-2).

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | What may keep an application from opening? | Its page works without agents, and the user wants to read what it saved. Only a valid package, a saved choice that can be read, and its required settings. It also covers an application whose runtime is missing (a comment in the Task) | Solution Designer | Decided |
| DEC-002 | How does a person learn that a runtime is signed out? | From the agent, when it is used: in the chat and in the agents area, with the way to Settings. The platform does this for every agent already | The user | Decided |
| DEC-003 | Is the runtime checked before an application's agent starts? | No. The start talks to the runtime anyway and says what is wrong. For a model that is no longer offered, an application's agent does what every run does: a single agent's first start lets the runtime say it, every other start is refused by the run's own check. Adding that check to the first start would read the runtime's model list again, up to 8 s, which is what the user does not want; every runtime names the model itself and none takes another one (investigation notes, finding 21) | Solution Designer, on the user's word | Decided |
| DEC-004 | Keep the runtime's status and reuse it (SR-001 to SR-004)? | Dropped. The Task asked for it as a way to avoid the repeated check. With no check there is nothing to keep, to renew or to get wrong | The user | Decided |
| DEC-005 | What about the notice with the sign-in button, "Check again" and the phone's "Not set up" for a runtime (autobyteus-55)? | They need the check, so they go. The user was told | Solution Designer, on the user's word | Decided |
| DEC-006 | The standalone host | Unchanged: it has no Settings page where a person could sign in, whoever starts it reads the reason, and the user speaks of opening applications in AutoByteus | Solution Designer | Decided |
| DEC-007 | Codex not installed: technical text, and in one case the server ends | In scope: the removed check was the only plain sentence for it, and REQ-004 needs a server that goes on. The crash exists today for every agent on such a node. The other runtimes already say it in words | Solution Designer | Decided |

## Delivery Conditions

- Merged into `personal`, verified and cleaned up; a beta release afterwards (the user's standing rule for tickets that change AutoByteus). A stable release is not asked for.
- The user's own test is not a condition.

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001–UC-003, UC-006, UC-007 | AC-001, AC-002, AC-005, AC-009, AC-011 |
| REQ-002 | UC-001–UC-003 | AC-004 |
| REQ-003 | UC-004 | AC-003, AC-007 |
| REQ-004 | UC-004, UC-005 | AC-003 |
| REQ-005, REQ-006 | UC-004 | AC-006 |
| REQ-007 | UC-002, UC-005 | AC-010 |
| REQ-008 | UC-008 | AC-008 |

## Readiness Check

- Use cases with status, evidence and desired behavior: Yes. Scope and non-goals clear: Yes. Requirements testable and traceable: Yes. Scenario basis recorded: Yes. Product design: N/A. Decisions visible with reasoning: Yes.
- Content ready for approval: Yes. Approval recorded: Yes. Ready for architecture design: Yes. Remaining blocker: none.
