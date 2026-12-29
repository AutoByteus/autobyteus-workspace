# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `refused-definition-saves`
- Request / ticket: autobyteus-158 (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`)
- Requested by: `/project_task_manager`
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: `Solution Designer within the direction (user informed)`; the Task's direction, and my message to the user in this conversation on 2026-12-29
- Exact approved requirements baseline / solution revision: this document at SR-001
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem: two faults when a save of an AgentOrg or a Team is refused.
  1. A refused save (a blank name) leaves the folder it was prepared in. The node lists that folder as a broken definition, and it stays after the definition is deleted.
  2. When a definition's own file is broken on disk, its save is refused with "changed after this draft was loaded. Refresh it". Refreshing cannot help, and nothing names the broken file.
- Affected actors: the user editing an AgentOrg or Team; an API client that creates or edits one.
- Desired outcome: a refused save leaves the disk as it was, and says what the user has to fix.
- Observable definition of success: AC-001 to AC-006.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| User editing an AgentOrg or Team | Save a change, or learn why not | The message names the file to fix | Files on disk are never overwritten |
| API client | Create or update a definition | A refusal without side effects | – |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | `Contract` | An API client creates an AgentOrg or Team with a name the file format refuses (blank) | Refused; nothing on disk | "… requires name" | `Changed` | Refused, but `<id>.stage.<pid>.<uuid>` stays (Reproduced, `evidence/SD-01-base.log`) | Refused, and no folder stays | `Supported Explicit Edge Scenario`: the GraphQL contract refuses it. The web form refuses a blank name before sending |
| UC-002 | `Contract` | An API client updates an AgentOrg or Team to a blank name | Refused; the definition unchanged | as above | `Changed` | As UC-001, with a full copy of the folder left (Reproduced) | Refused, only the definition's own folder stays, unchanged | as UC-001 |
| UC-003 | `User` | The user saves an AgentOrg or Team while one of its two files is broken on disk (the app shows its last working version) | Refused; nothing overwritten | Names the broken file and why | `Changed` | `DEFINITION_REVISION_CONFLICT`, "Refresh it" (Reproduced for both kinds) | The refusal names the file and the reason, with the code the app already gives that problem | `Supported Normal Scenario`: the web shows an AgentOrg with its last working version and lets the user edit it; it shows the refusal's text (Read, `AgentOrgExperience.vue` `saveOrg`) |
| UC-004 | `User` | The user saves an AgentOrg or Team whose files changed since it was opened and can be read | Refused | "changed after this draft was loaded" | `Passing through` | Conflict (Reproduced) | Same as current | `Supported Normal Scenario` |
| UC-005 | `User` | The user saves a valid change | Saved | – | `Passing through` | Saved through a staging folder that is renamed into place | Same as current | `Supported Normal Scenario` |
| UC-006 | `User` | The user changes only the picture or model of a Team or AgentOrg from an agent package while its files are broken | Saved as a personal setting; the files are not written | – | `Passing through` | Saved (Read, `updateDefinition`) | Same as current | `Supported Normal Scenario` |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| The app removes staging folders left by earlier refused saves (DEC-002) | – | See DEC-002 | – |
| Saving an AgentOrg that has been broken since the node started | `Technically Possible but Unsupported/Contrived` | It has no working version, so no list offers it for editing; the page's notice names its broken file. Its save says "not found" | API-04-05-summary R1 (attached to the Task); `DefinitionProblemsNotice.vue` |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-003, for AgentOrgs and Teams.

### Out Of Scope

- Agents (another save path, no revision check).
- Recovery after the server is killed during a save (FU-001).
- How definition folders are listed or watched.

### Non-Goals

- Removing leftovers of earlier refused saves (DEC-002).

### Preserved Behavior Boundary

UC-004 to UC-006. A successful save, the revision check and "nothing is overwritten" stay exactly as they are.

### Prerequisites

None.

### Review Authority

As the team's template states: a blocking finding cites an ID above; new behavior is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A refused create or update of an AgentOrg or Team leaves no folder or file of that save on disk | UC-001, UC-002 | Must | The leftover is listed as a broken definition | `evidence/SD-02-trial.log` | Task, direction |
| REQ-002 | When a save's file write is refused and the definition's own files on disk cannot be read, the refusal names the broken file and the reason, never a revision conflict | UC-003 | Must | It is what the user has to fix | same | Task, direction; DEC-001 |
| REQ-003 | Files on disk are never overwritten by a refused save; a readable but changed definition is still a revision conflict; valid and personal-only saves are unchanged | UC-004 to UC-006 | Must | Task constraint | same | Task, constraints |

## Acceptance Criteria

| ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Create an AgentOrg, and a Team, with a name of only spaces | Refused; `agent-orgs/` or `agent-teams/` holds nothing new | – | Durable test, fails on the base |
| AC-002 | REQ-001 | UC-002 | Update a saved AgentOrg, and Team, to a name of only spaces | Refused; only its own folder is there, file contents unchanged | – | Durable test, fails on the base |
| AC-003 | REQ-001 | UC-001, UC-002 | The same on a running server through GraphQL | After the watcher has settled, `definitionProblems` lists no leftover | – | API/E2E |
| AC-004 | REQ-002, REQ-003 | UC-003 | A saved AgentOrg, and Team; `org.md` / `team.md`, then the config, is broken on disk; save an edit | Refused; the message has the file's path and the same reason the app shows for it; code as that load issue's (`DEFINITION_CONTRACT_INVALID`); the broken file unchanged | – | Durable test, fails on the base; API/E2E for one kind through GraphQL |
| AC-005 | REQ-003 | UC-004 | The files changed on disk and can be read; save an old draft | `DEFINITION_REVISION_CONFLICT` | – | Durable test |
| AC-006 | REQ-003 | UC-005, UC-006 | A valid save; a personal-only save while the files are broken | Saved as before | – | Existing tests; one check for the personal-only save |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. The web already shows the refusal's text; no web file changes.

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`. Only a folder the refused save itself created is removed.

## Assumptions

None.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Does the clearer refusal also hold for Teams? The Task names AgentOrgs | Teams have the same save with the same wrong message (Reproduced) | AgentOrgs only; both | Both: it is one rule, and two different answers to the same fault would confuse the user | Solution Designer | `Decided` |
| DEC-002 | What happens to staging folders already left on a node? | The Task asks | Remove at start by name pattern; hide them from the lists; leave them | Leave them. Only a direct API request with a blank name was seen to make one, so few or none exist. Each failed its check, so the page's notice already lists it with its path, and the user can delete that folder. An automatic removal would delete folders by name, also inside the user's own package folders, for almost no gain; hiding them would leave rubbish nobody sees | Solution Designer | `Decided` |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002 | AC-001, AC-002, AC-003 | SD-01, SD-02 |
| REQ-002 | UC-003 | AC-004 | SD-01, SD-02 |
| REQ-003 | UC-003 to UC-006 | AC-004, AC-005, AC-006 | SD-01, SD-02 |

## Architecture Phase Input

- Preserve: the save's order (check, stage, journal, swap) and its lock.
- Verify: a broken file the watcher has not reported yet is also named.

## Readiness Check

All content checks: `Yes`. Approval recorded: `Yes`. Ready for architecture design: `Yes`. Blockers: none.
