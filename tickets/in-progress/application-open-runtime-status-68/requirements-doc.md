# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-004
- Package identifier: `application-open-runtime-status-68`
- Request / ticket: Task autobyteus-68 (urgent)
- Requested by: `/project_task_manager`
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: Solution Designer within the direction (user informed in the Solution Designer's conversation, 2026-12-29)
- Exact approved baseline: SR-004 (SR-001 with DEC-004 and DEC-005 changed on the user's word of 2026-12-29: "once the user is logged in, normally it's not knocked out for a very long time, for example for one month or even more than two months")
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: opening an application asks its agents' runtime, every time and once per agent, whether it is there, signed in and offers the model. When the runtime is slow, opening is slow; when it does not answer, the application is replaced by "isn't set up yet" and what it has saved cannot be read.
- Affected: a person opening an application on the desktop or the phone.
- Desired outcome: an application opens without waiting for a runtime. The node keeps each runtime's answer and reuses it. A changed sign-in or account shows correctly.
- Success: measured before and after, on phone and desktop views.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A person taps a stopped application on the phone | "Opening…" → "Starting…" → the application | package invalid, saved choice invalid, or a required setting missing: "X isn’t set up yet", as today | Changed | waits for the runtime; its problem blocks | opens; no runtime is waited for, whatever it answers | Supported Normal Scenario |
| UC-002 | User | A person opens an application's page on the desktop and presses Enter | Enter is on as soon as the saved setup is read | as UC-001: Enter off with its reason | Changed | Enter off until the runtime answered, and while it has a problem | Enter does not depend on a runtime; a known problem shows as a notice beside it | Supported Normal Scenario |
| UC-003 | User | A person opens the phone's Applications list | rows at once; "Not set up" where the node knows a problem | a reading that fails marks nothing | Changed | asks every application's runtime | asks nothing it waits for; the mark uses what the node knows | Supported Normal Scenario |
| UC-004 | Contract | An application's backend asks for its agent's or team's configuration and starts it | the start goes on | runtime missing, signed out, key missing, model not offered, or no answer: 409 `APPLICATION_SETUP_REQUIRED` with the reason, as today | Changed | asks the runtime for every agent of every entry | a good kept answer is used; otherwise the runtime is asked once, for the asked entry only | Supported Normal Scenario |
| UC-005 | User | A person reads the notice, fixes the problem (signs in, switches the account, saves a key, chooses another model), presses Check again or opens the page again | the notice goes away | the check fails: "Couldn't check again", as today | Changed | asks everything again | the same outcome; asked once per runtime | Supported Normal Scenario |
| UC-006 | User | A person saves or resets the agents' setup, or picks a model in a chat | saved, with the new view | an unusable AutoByteus model is refused on Save, as today | Changed | the answer waits for the runtimes | the answer does not wait | Supported Normal Scenario |
| UC-007 | Operational | AutoByteus starts, or an application is installed, updated or reloaded | applications are ready | a definition error quarantines the application, as today | Changed | asks every application's runtimes and uses none of it | asks no runtime | Supported Normal Scenario |
| UC-008 | Operational | The standalone host starts one application | runs | a missing runtime, sign-in, key or model ends the start with the reason | Passing through | as described | Same as current | Supported Normal Scenario |
| UC-009 | User | A person opens a running application | its page opens | — | Passing through | no check today | Same as current | Supported Normal Scenario |
| UC-010 | User | A person switches the account or signs in again in Settings → Agent Runtimes, then opens an application | the application shows the state of the account now in use | the new account is signed out or does not offer the model: the notice says so once the node has asked | Changed | asked anew each time | an answer of another account or an earlier sign-in is never shown | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why Not |
| --- | --- | --- |
| A runtime signed in only through a project file in an application's work folder (Codex `.codex/config.toml`) while the node's own Codex is signed out | Technically possible, unsupported | AutoByteus has no way to set it, and every other sign-in reading uses the home folder |

## Scope Guardrail (Mandatory)

### In Scope

The use cases with status Changed.

### Out Of Scope

- Normal (non-application) launches, delegations, Settings → Agent Runtimes and `list_available_agent_runtimes`: they keep reading as they do.
- The runtime and model pickers in Configure.
- How long an application's own program needs to start (`ensure-ready`). It is measured, not changed.
- How long a runtime may take to answer; its limits stay.

### Non-Goals

- Keeping answers over a restart of AutoByteus.
- Noticing a sign-out done in a terminal at once.

### Preserved Behavior Boundary

UC-008, UC-009; an invalid package quarantines; an invalid saved choice or a missing required setting still keeps the application from opening and says why; Save's checks; the causes and texts of a refused start; the desktop's unsaved changes survive a check.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites an approved requirement, acceptance criterion or use case.
- A finding that adds product behavior is a `Requirement Gap`.
- An adjacent concern is a note or a follow-up.

## Requirements

| Requirement ID | Requirement | Use Cases | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Opening an application (phone, desktop) never waits for an agent runtime, and no answer of a runtime, or none, keeps it from opening. | UC-001, UC-002 | Critical | the Task's outcome | the wait is only in the setup read (measured) | user, Task |
| REQ-002 | Only the package, the saved choice and the application's own required settings can keep an application from opening, with the texts of today. | UC-001, UC-002 | High | nothing else is needed to show what it has saved | N/A | DEC-001 |
| REQ-003 | The node keeps, for each agent runtime and the account in use, whether it is there, signed in and which models it offers, and reuses it for every application and every agent. | UC-001–UC-006 | Critical | "keep the status and reuse it" | N/A | user |
| REQ-004 | A runtime is asked at most once at a time, whatever number of applications and agents want its answer. | all | High | today once per agent | N/A | measurement |
| REQ-005 | A kept answer is renewed without anybody waiting: when it says something is wrong, after an agent could not start or was told that the runtime is not signed in, and otherwise once a day. An answer of another account or an earlier sign-in is never used. | UC-001–UC-005, UC-010 | Critical | "a changed sign-in or account shows correctly" | account and sign-in revision exist in the code | user, DEC-004 |
| REQ-006 | An agent's start uses a good kept answer. Without one it asks the runtime once and waits for that, for the asked entry only. A problem in the new answer refuses the start as today. | UC-004 | High | the check belongs to the use of an agent | N/A | DEC-003 |
| REQ-007 | The desktop page and Configure show what the node knows about the agents' runtime, follow a check that is running, and say that the application can be entered while its agents cannot start. "Check again" asks anew. | UC-002, UC-005 | High | the person must still learn about a signed-out runtime | N/A | DEC-002 |
| REQ-008 | The phone's list keeps its "Not set up" mark for an application the node knows cannot run its agents; opening it still works. | UC-003 | Medium | keeps today's mark | N/A | DEC-002 |
| REQ-009 | A start of AutoByteus, an install, an update or a reload asks no runtime. The standalone host's start still does and still refuses. | UC-007, UC-008 | High | the answers were not used | measured: 8 lists, 10 processes for 2 applications | code |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Expected Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | phone; the application's runtime never answers; tap | the application's page opens, in the same time (within 1 s) as with an answering runtime; saved content can be read | phone view against a built server |
| AC-002 | REQ-001 | UC-002 | desktop; the runtime never answers | Enter is on within 1 s of the page's setup being shown; Enter opens the application | desktop view against a built server |
| AC-003 | REQ-001, REQ-002 | UC-001, UC-002 | the runtime is signed out, or missing | the application opens; its agent's start is refused with the reason | both views; server test |
| AC-004 | REQ-002 | UC-001, UC-002 | saved choice invalid, or a required setting missing | does not open, with today's words | existing tests |
| AC-005 | REQ-003, REQ-004 | UC-001–UC-004 | 2 applications, each a team of 3 on one runtime; read both setups twice, then start both teams, some hours later on the test's clock | the runtime's model list was asked once and its sign-in once for these readings (the agents' own processes apart) | server test with counts |
| AC-006 | REQ-005 | UC-005, UC-010 | switch the account; sign in anew; sign out while the page is open and press Check again | the next reading never shows the earlier account's or sign-in's answer; the notice follows the new state without a reload | server test; desktop view |
| AC-007 | REQ-005, REQ-006 | UC-004 | the kept answer says signed out; the person signs in in a terminal; the application starts its agent | the start asks anew and goes on | server test |
| AC-008 | REQ-009 | UC-007, UC-008 | start with 2 applications; install one | 0 questions to a runtime; the standalone host with a signed-out runtime still ends its start with the reason | server tests |
| AC-009 | REQ-001 | UC-001, UC-002 | the same test AutoByteus on the base commit and on this branch, runtime answering at once, after 3 s, and never | a before/after table of tap → page (phone) and page → Enter on → application (desktop), the application's own program start shown separately | API/E2E |
| AC-010 | REQ-007 | UC-005 | a runtime problem while the application can be entered | the notice's title and effect say that the agents cannot start and that the application can be entered, in English and Chinese; unsaved changes stay | component tests; screenshot |
| AC-011 | REQ-008 | UC-003 | list with one application whose runtime is known to be signed out | the row says "Not set up"; a tap opens it | phone view |

## UI, Interaction, And Experience Requirements

- Applicable: yes, small. No Product Design.
- Notice while the application can be entered: title "{app}'s agents can't start yet"; effect "You can enter {app} and see what it has saved. Until this is fixed, it can't start its agents." Problems, fixes and Check again are unchanged. When the application itself cannot be entered, title, effect and the reason under Enter stay as today.
- Nothing shows while the node asks a runtime for the first time: no spinner beside Enter.

## Data Continuity And Acceptable Loss

- Persisted data affected: No.

## External Contracts And Dependencies

| Contract | Constraint |
| --- | --- |
| `@autobyteus/application-sdk-contracts` `ApplicationLaunchConfigurationView` | the setup view's shape changes; its readers are AutoByteus's own pages. The `requireRunnable` result and the refusal's shape do not change |
| Phone permissions | no new route |

## Assumptions

None open; unknowns are in the investigation notes (U-1 to U-3).

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | What may keep an application from opening? | Its page works without agents, and the user wants to read what it saved. Only what the application itself needs: a valid package, a saved choice that can be read, its required settings. Follows the Task's outcome, and also covers an application whose runtime is missing (a comment in the Task) | Solution Designer | Decided |
| DEC-002 | How does a person learn that the runtime is signed out, if nothing stops him? | The kept status says so: in the notice on the desktop page and in Configure, and by the phone list's mark. At first use the start's own refusal says it, as today | Solution Designer | Decided |
| DEC-003 | Is the runtime checked at an agent's start? | Not when the kept answer is good: the start itself talks to the runtime, and a runtime that has signed out since then says so. When the kept answer is bad or missing, it is asked, so a fixed problem never blocks a start | Solution Designer | Decided |
| DEC-004 | How long is a good answer used without asking again? | A sign-in lasts for weeks (the user, 2026-12-29), so time is no reason to doubt it; an event is: a sign-in or account switch in AutoByteus, an agent that could not start or was told it is not signed in, Check again, a restart of AutoByteus. Once a day the next opening or start asks behind the scenes, without anybody waiting, for what no event tells, e.g. a model that the runtime no longer offers. First decided as 5 minutes, which asked for something that almost never changes | Solution Designer, on the user's word | Decided |
| DEC-005 | Signed out in a terminal while the kept answer says signed in? | The notice is missing and an agent's start goes on, until the first agent says that the runtime is not signed in, as it does for every other agent. That marks the answer, so the next opening shows the notice. Accepted: rare, clear and harmless | Solution Designer | Decided |
| DEC-006 | A runtime that gives no answer at an agent's start | Refused with the reason after the runtime's own limit, as today, but asked once and not once per agent. Shorter limits would refuse a slow computer that works today | Solution Designer | Decided |

## Delivery Conditions

- Merged into `personal`, verified and cleaned up; a beta release afterwards (the user's standing rule for tickets that change AutoByteus). A stable release is not asked for.
- The user's own test is not a condition.

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, UC-002 | AC-001, AC-002, AC-003, AC-009 |
| REQ-002 | UC-001, UC-002 | AC-003, AC-004 |
| REQ-003 | UC-001–UC-006 | AC-005 |
| REQ-004 | all | AC-005 |
| REQ-005 | UC-001–UC-005, UC-010 | AC-006, AC-007 |
| REQ-006 | UC-004 | AC-003, AC-007 |
| REQ-007 | UC-002, UC-005 | AC-006, AC-010 |
| REQ-008 | UC-003 | AC-011 |
| REQ-009 | UC-007, UC-008 | AC-008 |

## Readiness Check

- Use cases with status, evidence and desired behavior: Yes. Scope and non-goals clear: Yes. Requirements testable and traceable: Yes. Scenario basis recorded: Yes. Product design: N/A. Decisions visible with reasoning: Yes.
- Content ready for approval: Yes. Approval recorded: Yes. Ready for architecture design: Yes. Remaining blocker: none.
