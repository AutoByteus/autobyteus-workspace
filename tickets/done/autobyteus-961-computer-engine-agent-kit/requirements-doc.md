# Requirements: the Computer Engine brings its own agent tools and skill

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-009` (evidence and release only: DEC-007, DEC-010)
- Package identifier: `autobyteus-961-computer-engine-agent-kit`
- Request / ticket: autobyteus-961, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (relaying the user, 2026-12-26)
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the message in this run's conversation of 2026-12-26 that reports this design
- Exact approved requirements baseline: `SR-001`. UC-011 of `SR-004` was withdrawn by the user on 2026-12-26 (`SR-006`)
- Behavior-defining supplements: `contract-prototype/extension.json` (`agentTools`: names, texts, parameters), `contract-prototype/skills/autobyteus-computers/SKILL.md` (draft; REQ-006 says what must be proven before it is final)

## Problem And Desired Outcome

- **Problem:** AutoByteus itself holds the five computer tools, although they work only with the Computer Engine extension. The skill that explains them is in a third place (autobyteus-skills) and is out of date. Every change to a tool needs an AutoByteus release.
- **The user's words** (relayed 2026-12-26): "we need to include the tools and the skill for the computer engine in the extension itself." His reason for the skill (2026-12-25): it should teach agents how to work with computers. On 2026-12-26 in this conversation: look at how the Desktop Control extension is implemented and design this one from it.
- **Desired outcome:** installing the Computer Engine and ticking it on an agent gives that agent the five tools and the skill, as Desktop Control does. AutoByteus holds none of them.
- **Success:** a ticked agent does everything with computers it can do today, with the same answers; the computers people already have, and their files, are still there after the update.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The user ticks Computer Engine under Extensions on an agent | The agent's next turn has the five tools and the skill | Engine off or not installed: the row says so; the tick stays and the tools come back with the engine | Changed | The tools are picked one by one in the agent's tool list; the skill is installed separately (`computers.md:81`) | One tick gives all | Supported Normal Scenario: the same journey as Desktop Control (`extensions.md`, Tools and skills for agents) |
| UC-002 | User | An agent with the tick creates, lists, uses, stops or destroys a computer | Same results, limits and refusals as today, on every runtime | Every refusal keeps its code and message form `{ "error": { "code", "message" } }` | Refactored | `src/agent-tools/computers/` calls `ComputerManager` | Same as current | Supported Normal Scenario |
| UC-003 | User | An application's agent uses a temporary computer | Same as today: only temporary computers, shown in the application's page | A name or a user's computer: `COMPUTER_NOT_YOURS` | Changed | The application's agent names the tools in `toolNames` (`applications/computer-desk`) | It names the extension in `extensionIds` | Supported Normal Scenario: autobyteus-752, the sample application |
| UC-004 | User | An application's agent has Desktop Control or another extension in `extensionIds` | It gets nothing of it | As today | Passing through | `extension-tool-gateway.ts`; the user's decision in autobyteus-60 | Same as current | Supported Explicit Edge Scenario |
| UC-005 | System | AutoByteus is updated while the Computer Engine is still the earlier version | Computers in Settings, their screens and an application's page keep working; agents have no computer tools until the user updates the extension | The extension's card offers Update | New | No current supported behavior | As stated | Supported Normal Scenario: the update of the app comes first on every computer |
| UC-006 | System | The catalog lists the new Computer Engine while AutoByteus is older | An installed engine keeps working, with the tools AutoByteus has. A new Install says "Needs a newer AutoByteus" | - | Passing through | `extension-availability.ts:26`; `signed-list.ts:89` (one entry per id) | Same as current | Supported Normal Scenario |
| UC-007 | User | The user updates the Computer Engine | The computers that stay, their files and logins are kept; running ones stop, temporary ones are removed | A failed update changes nothing | Passing through | `extensions.md`, Computer Engine, Update | Same as current | Supported Normal Scenario |
| UC-008 | User | Settings, the Computers tab, a phone and an application's page manage and show computers | Same as today | As today | Passing through | `src/computers/`, owner routes | Same as current | Supported Normal Scenario |
| UC-009 | User | The user looks at a finished or running conversation in which an agent used a computer | "Open computer" on the call, the Computers tab refreshes, the journal lines read as today, also for earlier conversations | - | Passing through | `utils/computerToolResult.ts`, `computer-tool-converters.ts` | Same as current | Supported Normal Scenario |
| UC-010 | User | An existing agent of the user's own names the computer tools in `toolNames` | After the update it has no computer tools until the user ticks Computer Engine; the release notes say so | An application's agent that still names them does not start: "tool 'create_computer' is not registered" | Changed | The names give the tools | The tick gives them (DEC-003) | Supported Normal Scenario; no such agent on the user's Mac (investigation notes) |


### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| An agent whose own tool is also named `create_computer` | Technically Possible but Unsupported/Contrived | Nobody names a tool so; the existing rule (the agent's own wins) covers it | `extension-agent-kits.ts` `toolsFor` |
| The engine is updated in the middle of an agent's command | Technically Possible but Unsupported/Contrived | A second action in the same seconds; the computers stop first, as today | `computer-composition.ts` `onStopping` |
| UC-011: the Computer Use Operator's package ticks the Computer Engine (`SR-004`) | Withdrawn | The user leaves it to each user; ticking it is UC-001 | The user, 2026-12-26; DEC-008 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-003, UC-005, UC-010 in three repositories: this one (the tools leave, the contract grows), autobyteus-extensions (the tools and skill arrive), autobyteus-agents (Agent Package Creator gets the tick).

### Out Of Scope

- Managing computers (records, lifecycle, limits, pairing, screens, Settings) stays in AutoByteus and does not change.
- New abilities of the tools; new limits; another engine.
- Any extension other than the Computer Engine for applications' agents.
- Removing the public skill and the old names for users of the stable version (FU-961-01).

### Non-Goals

- An agent page that explains why a tool is missing beyond what Extensions shows today.

### Preserved Behavior Boundary

UC-002, UC-004, UC-006 to UC-009.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites an approved requirement, acceptance criterion or use case that it protects.
- A finding that adds product behavior is a `Requirement Gap` and needs approval first.
- An adjacent concern is a follow-up, not a required correction, unless it is a prerequisite.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An agent gets the five computer tools and the skill by having the Computer Engine in its extensions, and in no other way | UC-001 | High | The user's request | Desktop Control ships this way | User, 2026-12-26 |
| REQ-002 | The tools keep their names, texts, parameters, results, limits, refusal codes and messages on every runtime. Small differences allowed: an argument of the wrong type is refused in the words of the extension path; empty fields of a result are present (`"node": null`) instead of left out; "Studio's Computers tab" reads "the Computers tab"; a refusal may word an action without a tool's name | UC-002 | High | Agents, skills and saved journals know them | Prototype: 21 of 21 calls answered the same | Preserved behavior |
| REQ-003 | A list or an object that a model writes as JSON text is accepted for these tools as today | UC-002 | High | autobyteus-88; the extension path refuses it today | Prototype | Preserved behavior |
| REQ-004 | An application's agent that names the Computer Engine in `extensionIds` gets its tools and skill, with today's rules for applications. No other extension serves applications' agents | UC-003, UC-004 | High | They must not lose the computers | Prototype, 4 application calls | Task, point 1; DEC-002 |
| REQ-005 | Computers that stay, their files, logins, names and folders survive the update of the app and of the extension, on Mac and on Linux | UC-005, UC-007, UC-008 | High | The user's data | Records stay in AutoByteus; the machine is kept | Task, points 4 and 5 |
| REQ-006 | The skill teaches an agent to choose, feed, use and finish with a computer. It covers computers that stay (`name`, `stop_computer`), says nothing the product no longer does, and works without another skill beside it. Every command in it was run in a real computer | UC-001 | High | The user's reason for the skill; autobyteus-910, 918 | Draft supplement | User, 2026-12-25; DEC-004 |
| REQ-007 | AutoByteus holds no tool, tool text or skill of the Computer Engine. It keeps recognizing the five names where it shows a conversation or writes a journal | UC-009 | High | The user's rule (Desktop Control DEC-001) | - | User; DEC-006 |
| REQ-008 | The release notes tell users, in this order, to update the Computer Engine in Settings → Extensions and to tick it on agents that use computers | UC-005, UC-010 | High | Without it the tools seem to have disappeared | `RELEASE.md`, Beta notes with a user action | DEC-003 |
| REQ-009 | Agent Package Creator works with the Computer Engine on the stable version and on the new one | UC-010 | Medium | It is published for both | - | Task, point 2; DEC-005 |

## Acceptance Criteria

| ID | Requirement IDs | Use-Case IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Engine installed and on; tick it on an agent in the app | The agent's page shows 5 tools and 1 skill; the agent creates a computer | Untick: the next turn has none of them | Live, isolated desktop app |
| AC-002 | REQ-001, REQ-007 | UC-001 | An agent without the tick | The computer tools are not in the tool list of the agent editor, and the agent has none | - | E2E |
| AC-003 | REQ-002 | UC-002 | Each tool, natively and over Agent Tools MCP | Create (temporary, named, with a shared folder, with AutoByteus), run, list, stop and destroy give today's results; each refusal keeps its code | Contract test: declared texts and parameters equal the ones released before, except the allowed differences | Unit, E2E, and live on one native and one external runtime |
| AC-004 | REQ-003 | UC-002 | `argv`, `sharedFolders` or `autobyteus` as JSON text | Accepted | Text that is not a list or object: refused | Unit at the gateway; E2E over MCP |
| AC-005 | REQ-004 | UC-003 | Computer Desk with `extensionIds` | Its agent creates a temporary computer, shown in the application's page, and uses it | `name` or a user's computer: `COMPUTER_NOT_YOURS` | Live, sample application |
| AC-006 | REQ-004 | UC-004 | An application's agent with another extension in `extensionIds`: its own agent, a member of its own team, and a user's agent it starts | None of its tools or skills | A direct call is refused as today. The user's own run of that same agent has them | Unit, E2E |
| AC-007 | REQ-005 | UC-005, UC-007 | A computer that stays, with a file and a browser login, made with the released app and engine 1.0.0 | After updating the app, then the engine, it is in the list with the same name and folders; it starts, and the file and login are there | - | Live on Mac; the same on Linux by a node there |
| AC-008 | REQ-005 | UC-005 | New app, engine 1.0.0 | Settings and the Computers tab work; an agent with the tick has no computer tools; the card offers the update | - | Live |
| AC-009 | - | UC-006 | Released stable app, catalog with the new engine | The installed 1.0.0 works; a new Install says "Needs a newer AutoByteus" | - | Existing availability test, plus one run of the released app on a test catalog |
| AC-010 | REQ-006 | UC-001 | An agent with only the tick, in a real task: open a page, take a screenshot, keep a named computer for later, finish | It picks the right kind, drives the browser, and stops the named computer (destroys a temporary one) at the end | - | Live run, transcript as evidence |
| AC-011 | REQ-007 | UC-009 | A conversation from before the update, and a new one | "Open computer", the Computers tab's refresh and the journal lines work in both | - | Web unit, journal unit, one live look |
| AC-012 | REQ-009 | UC-010 | Agent Package Creator's new definition | On the new version it has the tools by its tick; on the stable version by its tool names | - | Both versions, its definition loaded |
| AC-013 | REQ-008 | UC-005, UC-010 | The release | `release-notes.md` has both steps under "What you need to do" | - | Delivery |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. The agent page's Extensions list and the extension's card already show everything; no screen changes. The remaining fields: `N/A — not applicable`.

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. Computers' records, the Shared folders list and the engine's machine keep their form and place.
- An agent's saved `toolNames` may still hold the old names; they are ignored, as any unknown name is.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Extension contract (frozen parts 1 to 5) | Grows by optional fields; a new version, 10 | `extensions.md`; 9 is released | None |
| Extensions catalog | One entry per id: once it lists the new engine, users of the stable app who do not have the engine cannot install it until a stable release supports version 10 | `check-catalog.mjs:20`, `signed-list.ts:89` | A release decision of the user (DEC-007) |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | What moves | Size and risk | Everything with computers, or only tools, texts and skill | Settings, applications, pairing and the screens use computers without any agent. Only what an agent sees moves; managing stays | Solution Designer | Decided |
| DEC-002 | Applications' agents | The user decided in autobyteus-60 that an application's run gets no extension tools; the Task says they must not lose these | (a) no tools; (b) only the engine's; (c) any extension that asks | (b). They have these tools today, and AutoByteus itself limits what an application's run may do with computers. His earlier decision was about the user's own screen, and it stays for every other extension | Solution Designer | Decided; user informed |
| DEC-003 | Agents that name the tools | They lose them silently | (a) rewrite saved agents automatically; (b) say it in the release notes | (b). Users have to update the extension by hand anyway, so the notes carry both steps; none of the user's agents is affected; one agent may have been given fewer tools on purpose, and a rewrite would widen it | Solution Designer | Decided; user informed |
| DEC-004 | The skill's name and place | A skill with that name is already public | A new name, or the same | The same name: an agent that has both then gets one skill, not two that disagree | Solution Designer | Decided |
| DEC-005 | The public skill and Agent Package Creator now | They also serve the stable version, which cannot use the new engine | Remove now, or after a stable release | Agent Package Creator gets the tick in addition now; the old names and the public skill go with the first stable release that supports the new contract (FU-961-01) | Solution Designer | Decided |
| DEC-006 | AutoByteus still knows five tool names in the chat and the journal | They will belong to the extension | Drop the card and the lines, invent a way for extensions to describe them, or name them in the contract | Name them in the contract as the role's tool names. Dropping loses "Open computer"; a general way for one extension is more than this needs | Solution Designer | Decided |
| DEC-007 | When the catalog lists the new engine | See the catalog row above | Together with the beta, or with the next stable release | Together with the beta: "we need to do merge and release" (Task autobyteus-971). The user knows that an AutoByteus without the needed contract cannot newly install the engine until a stable release | User, 2026-12-26 | Decided |
| DEC-008 | Whether an agent package that does not use computers today gets the tick, such as the Computer Use Operator | It decides for the user | In the package, or by the user | The user ticks it himself: "It depends on the user. When they add it, then they get it." The tick is his personal setting and stays when the package is updated (`personal-settings-service.ts:66, 160`). Agent Package Creator keeps its tick, because it uses the tools today (DEC-005) | User, 2026-12-26 | Decided |
| DEC-009 | How the Linux half of AC-007 is proven | No Linux x86_64 with KVM is available to the API/E2E engineer | (a) the Windows test PC with WSL2; (b) a Linux node through the Project Task Manager; (c) accept it unproven | (b): the Task asks for both systems and names this way. It runs the update of the engine and the tools (`linux-check-request.md`). Accepted without a Linux run: the step from the released app to this one, proven on the Mac; the change touches no record and no platform code. If no node can be found, (a) is next, not (c) | Solution Designer | Replaced by DEC-010 |
| DEC-010 | When the Linux half of AC-007 is checked | The Linux check was to come before the release | Before, or after | After the merge and the beta, by the Linux side as separate work: "We can release and then ask the Linux version to do its separate work". Until then the update and the tools are unproven on Linux: a kept computer there could fail to start or lose its data. Low: no record and no platform code changes | User, 2026-12-26 | Decided; untested scope accepted until that check |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001, AC-002 |
| REQ-002 | UC-002 | AC-003 |
| REQ-003 | UC-002 | AC-004 |
| REQ-004 | UC-003, UC-004 | AC-005, AC-006 |
| REQ-005 | UC-005, UC-007, UC-008 | AC-007, AC-008 |
| REQ-006 | UC-001 | AC-010 |
| REQ-007 | UC-009 | AC-002, AC-011 |
| REQ-008 | UC-005, UC-010 | AC-013 |
| REQ-009 | UC-010 | AC-012 |

## Readiness Check

- Use cases, scope, criteria, decisions and scenario basis complete: `Yes`. Product design: `N/A`.
- Approval recorded, baseline `SR-001` with `SR-006`: `Yes`. Ready for architecture design: `Yes`. Remaining blocker: none.
