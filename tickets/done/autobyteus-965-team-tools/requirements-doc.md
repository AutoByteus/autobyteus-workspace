# Requirements: Tools set on a Team

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `autobyteus-965-team-tools`
- Request / ticket: autobyteus-965, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: `Solution Designer within the direction (user informed)`; the user's words in the Task, and the message to the user of 2026-12-26 in this run
- Exact approved requirements baseline: this document at SR-001
- Behavior-defining supplements: None

## Problem And Desired Outcome

- Problem: giving every member of a Team the same tool means configuring each agent one by one. The user (2026-12-26): "When I configure on the team page, I configure the tools and then ... just provision that to every agent."
- Affected actors: a user who runs Agent Teams; the Teams' agents.
- Desired outcome: tools are set once on the Team, and every member has them.
- Observable definition of success: a tool set once on the Team page is in the tool list of every member in a real run.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| User | Give a whole Team a tool in one place | One setting on the Team page | Looks and works like the agent's Tools section |
| Team member (agent) | Do its work | Has its own tools and the Team's | Its own configuration is not changed |
| Package author | Ship a Team | May put tools in the Team's file | A user's own choice survives package updates |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The user edits (or creates) a Team and picks tools, MCP tools included, in its Tools section | Pick or "add all" from the same grouped list as on the agent page -> Save -> the Team page shows the tools | A failed save shows the form's existing error and keeps the edits | New | No current supported behavior: a Team has no tools (investigation notes, F-1) | As stated | Supported Normal Scenario: the user's request |
| UC-002 | User | The user starts a run of the Team | Each member starts with its own tools and the Team's | A Team tool that no longer exists on this node is left out, as an agent's own is | New | Members have only their own tools | As stated | Supported Normal Scenario |
| UC-003 | User | The user changes the Team's tools while the Team is running | Running members take the change without a restart, and hear of it in the notice they get when their own tools change | As for an agent's own tool change | New | Only a change of the agent's own tools reaches a run | As stated | Supported Normal Scenario: the same as changing an agent's tools today |
| UC-004 | User | The user removes a tool from the Team | Members lose it, except a member that has it itself | None | New | - | As stated | Supported Normal Scenario |
| UC-005 | User | The Team comes from an imported package | The user's tools are a personal setting: kept across package updates, marked as personal, with "Reset to the package's setting" | A reset shows the package's own Team tools (often none) | New | A Team's personal settings are avatar and runtime/model (F-4) | As stated | Supported Normal Scenario: the SE Team is a package Team |
| UC-006 | User | The Team runs in an Org, or an agent delegates a Task to the Team | Its members get the Team's tools there too; the Org's other agents do not | None | New | - | As stated | Supported Normal Scenario |
| UC-007 | User | A member's agent runs outside the Team (alone, delegated alone, in another Team) | It has only its own tools (and that other Team's) | None | Passing through | Has its own tools | Same as current | Supported Normal Scenario |
| UC-008 | User | A saved Team run is opened again after the Team's tools changed | Members come back with the Team's tools as they are now | None | New | Members come back with their agent's current tools | As stated | Supported Normal Scenario |
| UC-009 | User | The user edits an agent's tools | Unchanged page and behavior | Unchanged | Passing through | Works today; its form shares the tool picker | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| A Team inside a Team | Technically impossible | A Team holds agents only | `docs/modules/agent_team_definition.md`, Scope |
| Keeping one member from getting a Team tool | Unsupported | The user asked for the tool to go to every member; nobody asked for an exception | Task |
| Deleting a Team's definition while it runs | Rare | No special handling: with the Team gone, its tools are gone; members keep their own | - |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-006 and UC-008.

### Out Of Scope

- Skills and extensions on a Team (the user: "Only tools. Not skills, not extensions."). Tools that come from an extension (`extensionIds`) stay per agent.
- Tools on an Org.
- Editing Teams that belong to an Org: AutoByteus has no edit page for them today. Tools in such a Team's file do reach its members.
- A list on the agent's page of what its Teams give it.
- A release: none without the user's word.

### Non-Goals

- Per-member exceptions to the Team's tools.

### Preserved Behavior Boundary

- UC-007 and UC-009.
- No agent definition or agent personal setting is changed by a Team's tools.
- Definitions and personal settings already saved keep working unchanged.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The Team's create and edit form has a Tools section with the same grouped tool picker as the agent's (local tools and MCP servers' tools, add all of a group, remove one). The Team's page shows the Team's tools, or that there are none | UC-001 | Must | The user's request | N/A | User |
| REQ-002 | Every member of a Team run has its own tools plus the Team's, each once, on every runtime | UC-002 | Must | The user's request | Prototype (investigation notes, P-1) | User |
| REQ-003 | A change of the Team's tools reaches running members the way a change of the agent's own tools does, notice included | UC-003, UC-004 | Must | One rule for tool changes | P-1 | DEC-002 |
| REQ-004 | A tool removed from the Team is taken from a member unless the member's own tools list it | UC-004 | Must | A member keeps its own configuration | P-1 | DEC-001 |
| REQ-005 | For a Team from a package, the user's Team tools are a personal setting with the same rules as an agent's: kept across package updates, marked, resettable. Package files are not written for them | UC-005 | Must | A package update would otherwise lose them | P-1 | DEC-003 |
| REQ-006 | Team tools go to the members of the Team wherever it runs: on its own, in an Org, as a delegated copy, in an application | UC-006 | Must | It is the same Team | P-1 | DEC-004 |
| REQ-007 | An agent that is not running as a member of the Team gets nothing from it | UC-007 | Must | Told to the user by the PM | P-1 | DEC-001 |
| REQ-008 | A reopened Team run uses the Team's current tools | UC-008 | Must | Agents' own tools already work so | N/A | DEC-002 |
| REQ-009 | Teams saved before this change open, run and save as before, with no Team tools | UC-001 | Must | Data continuity | P-1 | - |

## Acceptance Criteria

| AC ID | Requirement IDs | Use-Case IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | In the real app, edit a Team, add a local tool and an MCP server's tools, save, reopen | The form and the Team page show them; the same on a new Team | A Team with none shows "None configured." | Browser journey with screenshots |
| AC-002 | REQ-002 | UC-002 | Start a run of that Team | The tool list of **every** member holds the Team's tools, a configured MCP server's tool included, and its own, each once | A Team tool missing on this node is left out and the member still starts | Real server run; one member calls a Team tool. Each runtime covered at least by its own integration or unit tests |
| AC-003 | REQ-003 | UC-003 | Add a Team tool while members run | Each running member has it without a restart, and its notice names it | - | Real server run |
| AC-004 | REQ-004 | UC-004 | Remove a Team tool that one member also has itself | That member keeps it; the others lose it | - | Real server run |
| AC-005 | REQ-005 | UC-005 | Set tools on a package Team; update the package; then Reset | The package's files are unchanged by the save; the tools are still there after the update; the form marks them personal; Reset returns the package's setting and running members follow | Tools the user wrote into the package's Team file by hand are carried over at an update, as for agents | Server test, and the form in a browser |
| AC-006 | REQ-006 | UC-006 | The Team in an Org; the Team as a delegated copy | Its members have the Team's tools; an Org agent outside the Team has not | - | Real server run |
| AC-007 | REQ-007 | UC-007 | Run a member's agent on its own | Only its own tools | - | Real server run |
| AC-008 | REQ-008 | UC-008 | Stop a Team run, change the Team's tools, open it again | Members have the changed tools | - | Real server run |
| AC-009 | REQ-009 | UC-001, UC-009 | A Team saved without the setting; an agent's edit page | The Team opens, runs and saves; the agent's Tools section works as before | - | Existing suites and one Team fixture without the field |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`. No separate Product design: the section repeats the agent's (DEC-005).
- Edit form: a "Tools" section after Handoffs and before the runtime/model defaults. One help line: "Every member gets these tools, on top of its own." The picker is the agent's. For a package Team it carries the personal mark and Reset, and the note under the form's title names tools as well.
- Team page: a "Tools" card listing the names, in the Team page's card style; empty: "None configured."
- English and Chinese texts.
- Product decisions that need the user: None.

## Quality And Non-Functional Requirements

None beyond the project's rules.

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes`: the Team's `team-config.json` and the node's `personal-settings.json`.
- Must be preserved: every saved Team and personal setting, as it is.
- Acceptable loss: none.

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Agent package format (`team-config.json`) | One optional field; a package without it stays valid | F-2 | None |

## Supplemental Artifacts

None.

## Assumptions

None.

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How do a member's own tools and the Team's combine? | Defines removal | Union; replace | Union, by who listed the tool: the user wants to add for all, not to take over agents' own setup. As the PM told the user | Solution Designer | Decided |
| DEC-002 | Runs that already exist? | A user sets a tool while working | At next start only; live | Live, and at reopen: an agent's own tool change already works so, and two rules would confuse | Solution Designer | Decided |
| DEC-003 | Teams from packages? | The SE Team is one | Write the package's files; personal setting | Personal setting with Reset, exactly as an agent's tools; anything else is lost at the next package update | Solution Designer | Decided |
| DEC-004 | Org, delegated copies, applications? | "Every member" | Only standalone Team runs; everywhere | Everywhere the Team runs: it is the same Team. Another node uses its own Team definition, as for everything else | Solution Designer | Decided |
| DEC-005 | How does it look? | User-visible | A design round; the agent's section | The user asked for one "similar to the agent's": reuse it | Solution Designer | Decided |
| DEC-006 | Phone screens? | Asked in the Task | - | The phone has no Team definition screen and may not edit Teams: nothing to do (F-7) | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001 |
| REQ-002 | UC-002 | AC-002 |
| REQ-003 | UC-003, UC-004 | AC-003 |
| REQ-004 | UC-004 | AC-004 |
| REQ-005 | UC-005 | AC-005 |
| REQ-006 | UC-006 | AC-006 |
| REQ-007 | UC-007 | AC-007 |
| REQ-008 | UC-008 | AC-008 |
| REQ-009 | UC-001, UC-009 | AC-009 |

## Architecture Phase Input

- Deferred to design: the stored shape; where a member's tools are combined; how all runtimes follow with one rule.
- Risk: the shared tool resolution serves five runtimes.

## Readiness Check

- Use cases, scope, requirements and criteria complete, testable and traceable: `Yes`
- Supported basis for each use case; rejected scenarios recorded: `Yes`
- Product design evidence: `N/A`
- Decisions visible with reasoning: `Yes`; content blocker: none
- Approval recorded, ready for design: `Yes`
