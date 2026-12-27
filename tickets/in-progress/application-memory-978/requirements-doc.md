# Requirements: each application keeps its agents' memory in its own folder

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-009` (REQ-003, AC-003 and "Accepted": a conversation begun before the update; approved by the Solution Designer within the direction, user informed). Before it: `SR-005` (one rejected scenario stated wrongly, now corrected; one row added to Rejected Scenarios; no requirement changed)
- Request / ticket: Project Task `autobyteus-978` (depends on `autobyteus-973`)
- Requested by: the user, through `/project_task_manager`
- Requirements owner: Solution Designer
- Date: 2026-12-27
- Approved by and reference: Solution Designer within the direction (user informed). Direction: the Task's user words of 2026-12-26 and 2026-12-27.
- Exact approved requirements baseline: this document at SR-009
- Behavior-defining supplements: None

## Problem And Desired Outcome

- Problem: the memory of an application's agents (run folders with their Work Journals, semantic memory, episodic catalogs) lies in the node's one memory folder, mixed with the platform's. Application agents are told to share the platform's global memory, and `search_memory` searches everything in both directions.
- Affected: agents and agent teams of applications, platform agents, the user on the Memory page.
- Desired outcome: each application's memory is its own and lives in `applications/<folder>/`, in the platform's structure. The platform's memory and the applications' stay apart, and so do two applications.
- Success: AC-001 to AC-013.

Terms: a **memory home** is one folder that holds memory in the one structure (run folders, semantic, global semantic, episodic). The platform has one, `<data>/memory/`; each application has one, `<data>/applications/<folder>/memory/`.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | An application starts one of its agents or agent teams | The run works and remembers | A folder that cannot be prepared: the run still starts (as today) | Changed | Run folder in `<data>/memory/agents` or `agent_teams`; platform global memory in the prompt | Run folder, journals, semantic, global semantic and episodic memory in the application's home; the prompt names those folders | Supported Normal Scenario |
| UC-002 | User | The user starts an application's agent from the Agents page | Same agent, same memory | As UC-001 | Changed | As UC-001 | The application's home: the agent is the application's, whoever starts it | Supported Normal Scenario (app-owned agents are listed on the Agents page) |
| UC-003 | User | An application starts a shared platform agent or team (`source: "shared"`) | It works for the application | As UC-001 | Changed | Platform memory | The application's home: what it learns working for an application stays there | Supported Normal Scenario (execution resource contract) |
| UC-004 | User | An application's agent calls `search_memory` | Results of its own application only | Nothing found: the note says so | Changed | Searches the whole node | Its application's semantic and episodic memory | Supported Normal Scenario |
| UC-005 | User | A platform agent calls `search_memory` | Results of the platform only | As today | Changed | Also finds application memory | The platform's memory, no application's | Supported Normal Scenario |
| UC-006 | User | The user browses or searches on the Memory page, opens a run in history, resumes or deletes it | Everything on the node is found and opens, applications' included | As today | Passing through | Works for all runs | Same as current | Supported Normal Scenario |
| UC-007 | Operational | First start after the update, with existing application memory | Existing application runs and semantic folders move into the application's folder | An item that cannot be read or assigned stays where it is, unchanged, with a logged warning; the node starts | New | No current supported behavior | See REQ-007 | Supported Normal Scenario (the Task's constraint) |
| UC-008 | User | The user removes an application, and maybe adds it again | Its data, memory now included, stays and is found again | None | Passing through | Removing keeps `applications/<folder>/` | Same as current; its memory is kept with it | Supported Normal Scenario |
| UC-009 | System | Memory Sync copies run folders to another node | Application runs are synced like today | As today | Passing through | Application runs are synced from `agents/`, `agent_teams/` | Same as current: a moved run is not uploaded again, except that each file whose stored path was corrected is uploaded once more | Supported Normal Scenario |
| UC-010 | User | A paired phone opens a memory file of an application's run | It opens | As today | Passing through | `memory/` is open to a phone; `applications/<folder>/` is closed but for `workspace/` | Same as current for memory files | Supported Normal Scenario |
| UC-011 | User | An agent or team of the platform runs, delegates, resumes | As before | As today | Passing through | `<data>/memory/` | Same as current: same folders, same prompt | Supported Normal Scenario |
| UC-013 | User | The user starts an application's agent or team from the Agents page (UC-002) and it works with a shared agent, on this node or a paired one, which may send files back | It works together as today | As today | Passing through | Such a run has no application binding, so the policy offers it every shared agent | Same as current. The shared agent's run is a new run with its own home, the platform's (REQ-002); the files arrive in the asking run's folder | Supported Normal Scenario |
| UC-012 | Operational | An application runs in its standalone host | Same rule in that host's own data folder | As UC-001 | Changed | Same code, own data folder | As UC-001 | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| A run **an application started** delegates to a platform agent; a platform run delegates to an application's agent | Technically Possible but Unsupported | The collaborator policy refuses both | `collaborator-candidate-policy.ts` (`isApplicationBound`, `ownershipScope === "shared"`) |
| An application's agent reads platform memory files with its shell | Out of this ticket | Separation here is where memory lies and what is searched, not a lock; the sandbox is its own Task | autobyteus-641 |
| Moving `<data>/memory` to another disk | Unsupported | The memory folder is always `<data>/memory` | `config/app-config.ts` `getMemoryDir` |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-005, UC-007, UC-012.

### Out Of Scope

- "Remove also deletes the application's data" (asked in 973, not answered; Remove keeps data as today).
- A lock that stops an application's agent from reading other folders.
- Agent Orgs started by applications (not a supported execution resource).

### Non-Goals

- Viewing an application's global memory on the Memory page (FU-001). It is new, so it starts empty, and it is an ordinary folder.

### Preserved Behavior Boundary

UC-006, UC-008 to UC-011, UC-013. No memory file is deleted. Files the system can rebuild (episodic catalogs, search index) are not memory of their own and may be rebuilt.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding cites a requirement, acceptance criterion or use case here.
- New behavior, policy or obligation is a `Requirement Gap` and needs approval first.
- Concerns outside this boundary are non-blocking follow-ups.

## Requirements

| ID | Requirement | Use Cases | Priority | Rationale | Feasibility | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Each application has its own memory home inside its application folder, with the platform's structure: run folders of agents and agent teams (Work Journals included), each agent's semantic memory, the application's global semantic memory, and episodic catalogs with their index. | UC-001, UC-012 | Must | The user's words | Prototype, design spec | User 2026-12-27 |
| REQ-002 | A run belongs to one home: the application that started it; else the application that owns the agent or agent team; else the platform. It keeps that home for life. | UC-001 to UC-003, UC-011 | Must | One simple rule for "self-scoped" | Prototype | DEC-001 |
| REQ-003 | A run is told the semantic and global semantic folders of its home, in words that are true there. A conversation begun before the update can keep its earlier instructions ("Accepted"). Platform runs get exactly today's text. | UC-001 to UC-003, UC-011 | Must | An application's agents must not share the platform's global memory | N/A | User 2026-12-27; DEC-002 |
| REQ-004 | `search_memory` searches the asking run's home only, both kinds of memory, and the words it reports as not found are judged on that home. The node keeps one search index, so the note on how far indexing has come counts the whole index. | UC-004, UC-005 | Must | "Stay apart" | Prototype | Task outcome |
| REQ-005 | Everything the user can see and do with runs and memory today works for application runs in their new place. | UC-006, UC-008, UC-013 | Must | Preserved | Prototype | Task constraint |
| REQ-006 | Memory Sync and phone access treat application runs as before. | UC-009, UC-010 | Must | Preserved | N/A | Preserved |
| REQ-007 | At the first start after the update, existing application memory moves into the application's folder: run folders and semantic folders, of installed and removed applications. Nothing is deleted or lost. What cannot be read or assigned stays in place with a warning, and never stops the node, an application or new work. | UC-007 | Must | The Task's constraint | Prototype on made-up data | Task constraint |
| REQ-008 | The product's texts and documents that say "every agent on this node" about global memory or search are true after the change. | UC-004, UC-006 | Should | Accuracy | N/A | Principle 9 |

## Acceptance Criteria

| ID | REQ | UC | Trigger | Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | UC-001 | An application starts its bundled agent, and its bundled team | The run folder, with `work_journal/`, is under `applications/<folder>/memory/agents/` or `agent_teams/`; nothing of the run is under `<data>/memory/{agents,agent_teams,semantic,episodic}` | - | E2E through the application's start path |
| AC-002 | REQ-002 | UC-002, UC-003 | A user starts an application's agent; an application starts a shared agent | Both are in the application's home | - | Integration |
| AC-003 | REQ-003 | UC-001 | The composed prompt of an application run, on each runtime | It names the application's semantic and global semantic folders, in the text of DEC-002; both folders exist. For a run begun before the update, this is the prompt AutoByteus composes and passes when it resumes; what the runtime then shows the model is under "Accepted" | A folder that cannot be created is left out; the run starts | Unit for every backend, one E2E |
| AC-004 | REQ-003 | UC-011 | The composed prompt of a platform run | Byte-identical to before | - | Unit |
| AC-005 | REQ-004 | UC-004 | An application's agent searches for words that are in its own, in the platform's and in another application's memory | Only its own application's results, in both groups; `wordsNotFound` speaks of its application | No match: "No matches" | Integration with text and meaning index |
| AC-006 | REQ-004 | UC-005 | A platform agent searches for words found only in an application's memory | No result; the words are listed as not found | - | Integration |
| AC-007 | REQ-004 | UC-004 | Many more platform matches than the search's candidate limit | The application's match is still found | - | Unit |
| AC-008 | REQ-005 | UC-006 | Memory page Browse and Search, run history, open, resume, delete, for application runs of an agent and a team | All work as for a platform run; an agent with runs in several homes shows them all | - | E2E on GraphQL and an isolated instance |
| AC-009 | REQ-001 | UC-001 | After an application run's turn, and after a restart | `applications/<folder>/memory/episodic/` holds the agent's catalog and `index.md` with that run; the platform's index does not list it | - | Integration |
| AC-010 | REQ-006 | UC-009, UC-010 | Memory Sync scan before and after the move; a phone opens an application run's file | Same kind and relative path for each application file; the file opens; `db/`, `logs/`, `runtime/` stay closed to a phone | - | Unit |
| AC-011 | REQ-007 | UC-007 | First start on a data folder with application agent and team runs, platform runs, an application's semantic folders (full and shortened names), and a removed application | Every application run and semantic folder is in its application's home with the same files; platform memory is unchanged; the runs open, resume and are found; a second start changes nothing | A run whose record cannot be read, and a semantic folder no application can be found for, stay in place with a warning; the node starts and new runs work | Migration tests on made-up released shapes; one real start |
| AC-012 | REQ-007 | UC-007 | An earlier data migration of run folders has failed or waits | Application memory stays in place, open and usable, and new application runs join it there; all of it moves at the first start after it succeeds | - | Migration test |
| AC-013 | REQ-008 | UC-004, UC-006 | Read the tool description, the Memory page texts, GLOSSARY and module docs | True for platform and application agents | - | Review |

## UI, Interaction, And Experience Requirements

- Applicable: `No` new screens. One existing explanation text on the Memory page ("shared by every agent on this node") gets a true wording.

## Quality And Non-Functional Requirements

None beyond the project's rules. The move renames folders on one disk; it copies no run.

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes`.
- Must be preserved: every run folder, semantic document and journal; the pictures and files of a conversation still reach the model and still open.
- Accepted: the text of an old conversation can name a file by its old place. The file is in the application's folder and opens from the conversation; the text itself is not changed.
- Accepted (DEC-005): an application's conversation that began before the update can keep the instructions it began with, which name the platform's knowledge folders. Knowledge it writes from then on, for all agents too, lies in the platform's folders, where the application's new runs do not read it. A new conversation uses the application's folders.

| Runtime | Until when |
| --- | --- |
| Claude Code | Until it compacts the conversation |
| Antigravity, Grok Build | For the whole conversation |
| DeepSeek Harness | It gets the old and then the current instructions, as before this change; they now name different folders |
| Codex, AutoByteus's own runtime | Not affected: they get the current ones |

- Accepted: what a shared agent (one that belongs to the platform) learned while it worked for an application before the update stays in its platform folder, mixed with the rest of what it knows; nothing says which part came from the application. For the application it starts with an empty folder (REQ-002, DEC-003).
- May be rebuilt: episodic catalogs, search index, embeddings of moved items.
- Going back to an older AutoByteus after the update: the moved application runs are still on disk, but that version does not look there. The release notes say so (guideline § 4).

## External Contracts And Dependencies

None. The application SDK does not expose memory paths.

## Supplemental Artifacts

None.

## Assumptions

None open.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Do the run folders with their Work Journals move too? | 973 advised no: "large and riskier" | That estimate counted files that name the memory folder. Traced now: they get a run's path by run ID from one class; about ten places list folders | The user asks for the same structure in the application's folder, and the cost is moderate. Move everything | Solution Designer | Decided |
| DEC-002 | Does an application have global memory, and what are its agents told? | The user left it open: "we can also plan global memory for application, that's fine, but it should exist in their own folder" | Leave it out, or give each application its own | Its own: the same structure for all, and agents of one application need a shared place. Text below | Solution Designer | Decided (user told) |
| DEC-003 | A platform agent started by an application: which memory? | Its knowledge could be on either side | Platform, or the application | The application: it is self-scoped, and what it learns there would else reach the platform's agents | Solution Designer | Decided (user told) |
| DEC-005 | A Claude Code conversation begun before the update is still told the platform's knowledge folders | It is the most used runtime, and the outcome is that the two stay apart | (1) Accept. (2) Turn Claude Code's recording of the instructions off. (3) Tell the agent the new folders in the conversation | Accept, as for Antigravity and Grok Build. It concerns only conversations begun before the update, nothing old is lost, and it ends with the next compaction or a new conversation. (2) is against Anthropic's advice for production: the changed request cannot use the prompt cache, and the model can lose its earlier thinking. (3) is the way Anthropic recommends, but it needs a new notice and a record of who was told; that is worth building once, for every change of an agent's instructions, which has the same gap today (FU-008), not for these few conversations | Solution Designer | Decided (user told) |
| DEC-004 | What does the user's own search on the Memory page cover? | It could be cut the same way | Everything, or the platform only | Everything, as today: the separation is between agents, not from the owner | Solution Designer | Decided |

**The text application runs get (DEC-002):**

> ## Semantic Memory
>
> Your semantic memory is the folder `<path>`. It belongs to you and is shared by all your runs in this application. Write the reusable knowledge you learn there as documents; how you organize them is up to you and your skills.
>
> ## Global Semantic Memory
>
> The global semantic memory of this application is the folder `<path>`. It is shared by every agent of this application: facts that are true for everyone, such as what the product is, the words it uses and the user's standing rules. Read it when you need such facts. Write there only what is true for every agent; keep what only you need in your own semantic memory.

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, UC-012 | AC-001, AC-009 |
| REQ-002 | UC-001 to UC-003, UC-011 | AC-001, AC-002 |
| REQ-003 | UC-001 to UC-003, UC-011 | AC-003, AC-004 |
| REQ-004 | UC-004, UC-005 | AC-005 to AC-007 |
| REQ-005 | UC-006, UC-008, UC-013 | AC-008 |
| REQ-006 | UC-009, UC-010 | AC-010 |
| REQ-007 | UC-007 | AC-011, AC-012 |
| REQ-008 | UC-004, UC-006 | AC-013 |

## Architecture Phase Input

- The design must keep one owner for "where is this run's folder", used by all callers.
- To check by prototype: the current readers find a run in an application's home; search is separated before its candidate limits; the move keeps the runs readable.

## Readiness Check

- Content ready for approval: `Yes`
- Approval recorded, user informed: `Yes` (result message of this round)
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
