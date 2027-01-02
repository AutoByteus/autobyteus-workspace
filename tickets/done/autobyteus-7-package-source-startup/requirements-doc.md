# Requirements — autobyteus-7: start agents after a package moves from a local folder to GitHub

## Document Status

- Status: **Approved**
- Current solution revision: `SR-010` (requirements baseline **R3** of `SR-008`; cases spelled out after ARCH-REV-001, no change of behavior)
- Task: autobyteus-7. Requested by: `/project_task_manager`, for the user. Owner: Solution Designer. Date: 2027-01-02
- Approved by: **User**, 2027-01-02, through the Project Task Manager (recorded in the Task's comments). Asked whether he is
  happy with the three behaviors below ("a single yes covers starting the team and all three"), he answered: **"Yes, start it
  now."** The three, as put to him:
  1. It asks you to confirm before replacing an old leftover link (showing the old and new location).
  2. If an agent is still running with the old copy, it tells you to stop it and try again.
  3. Removing a package also cleans up the unused links AutoByteus created.
- Decided by the Solution Designer within that direction, and told to the user: DEC-004 to DEC-008.
- Behavior-defining supplements: none. R1 and R2 (2026-11) were never approved; R3 replaces them (`solution-revision-record.md`).

## Problem And Desired Outcome

- Problem: AutoByteus gives an agent its skills through links in the workspace (`<workspace>/.codex/skills/<skill>` and the
  like). When the user replaces a local package folder with the same package from GitHub, a link left behind still points to
  the local folder. The next agent that needs the skill is refused with "Workspace skill path collision … already points to
  live target …". The user can only repair it by deleting links or folders by hand.
- It really happened on the user's computer (twice in its server log), and leftovers are normal there: 106 links to the old
  local package in two workspaces (investigation E2, E3). He is about to make the same move on a second computer.
- Desired outcome: remove the local package, import it from GitHub, start the agents. No files to delete by hand.
- Success: on a computer with leftover links, that sequence starts every agent with the GitHub copy without a question; a link
  that the removal could not see is settled with one click; an agent still using the old copy is named.

## Use Cases

| UC ID | Actor and trigger | Steps -> expected outcome | Error and refusal outcomes | Status | Current behavior (evidence) |
| --- | --- | --- | --- | --- | --- |
| UC-001 | User removes a package in Settings (Agent Packages) | The package is removed, and so is every unused skill link AutoByteus made to it, in every workspace AutoByteus knows. Same page, same message as today | A link an agent is using stays. It goes when that agent stops, or UC-003 settles it later. A workspace in a folder shared with other computers is skipped: its links are made another way (UC-006) and a lost share must not hold up the removal. A link that cannot be removed is logged; the package removal still succeeds | Changed | Links are not touched (E1) |
| UC-002 | User starts or continues an agent or a team after removing the local package and importing it from GitHub | The agent starts with the GitHub copy. The same for the way back (GitHub to local) and for one local folder to another | UC-003, UC-004 | Changed | Refused when a leftover link still leads to an existing folder (E1, E2) |
| UC-003 | The same start, when an old link is still there (for example the package was removed before this fix) | The start is refused with a card in the chat: the old location, the new location, the skills, and **Use new location**. He presses it: the old links from that location are removed, and the card says to send the message again. The new message starts the agent | He does not press it: nothing changes. A link changed meanwhile is left alone. An agent began to use one meanwhile: nothing is removed, and the card names the agent. Nothing left to replace (already done, or AutoByteus was restarted): the card says to send the message again. A real file or folder, or a relative link (the project's own), is never offered; today's message stays | Changed | Text only, no way to settle it in the app (E1) |
| UC-004 | The same start, while another agent in that workspace still uses the old copy | The start is refused with a message that names that agent and says to stop it and send the message again. After he stops it, the start works | The running agent is not touched and its skills do not change | Changed | Refused with a text that names two paths and no agent (E1) |
| UC-005 | The start happens where there is no card: an application's agent, or an agent another agent delegated to | The refusal's text reaches the application or the delegating agent; it names both locations and the ways to settle it | — | Changed | Same path, unclear text |
| UC-006 | Every other start with workspace skill links | Same as current: a missing link is made; a link to the same skill is used; a dead link is replaced; `ALL_INSTALLED` agents leave an existing entry in place; GitHub skill sources move to their new version; shared folders keep their own links; a link goes when its last agent stops | Same as current | Passing through | E1, existing tests |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why it is not a use case |
| --- | --- | --- |
| Two agents use the old and the new copy of one skill in one workspace at the same time | Technically possible but unsupported | One link per skill and workspace; approved answer is to stop the old one |
| The user makes the exact link AutoByteus makes (same name, same full path) by hand and wants to keep it after removing the package | Technically possible but unsupported | It cannot be told apart from AutoByteus's own, and it leads to a package he just removed (DEC-005) |
| Another program changes links in the milliseconds between check and removal | Technically possible but unsupported | No supported trigger |

## Scope Guardrail

- **In scope:** UC-001 to UC-005, for every runtime whose skills are linked into the workspace (Claude, Codex, Grok, DeepSeek Harness).
- **Out of scope:** the name-conflict refusal when the GitHub package is imported while the local one is still there (today's
  order stays: remove, then import); skill sources (Skills page) removal; Antigravity (its skills live in a folder per run);
  why a quit can leave links behind (`follow-ups.md` FU-001); the silent use of an old copy by `ALL_INSTALLED` agents
  (UC-006; UC-001 removes its usual cause); deleting any skill, source, folder, setting or conversation.
- **Non-goals:** sending the refused message again by itself; cleaning all workspaces at start-up; a saved record of links.
- **Preserved:** UC-006 and REQ-006.
- **Prerequisites:** None.
- **Review authority:** a blocking finding cites a REQ, AC or UC above. A finding that adds product behavior is a
  `Requirement Gap` and needs the user's approval. Anything else is a follow-up.

## Requirements

| ID | Requirement | UC | Source |
| --- | --- | --- | --- |
| REQ-001 | Removing an agent package removes, in every workspace folder AutoByteus has saved and its temporary workspace, each link whose name and full target path are exactly those AutoByteus makes for a skill of that package, unless an agent is using it. Links left by earlier versions are included. Workspaces in a shared folder are skipped | UC-001, UC-002 | Approval 3; DEC-005 |
| REQ-002 | The cleanup never makes the package removal fail, and never reads a shared folder, which may be lost | UC-001 | DEC-005 |
| REQ-003 | A start blocked by an old link is refused with the old location, the new location and the skills, and can be settled from the chat with one confirmation. The confirmation covers every link in that skills folder that comes from the same old location and exists at the new one | UC-003 | Approval 1; DEC-004 |
| REQ-004 | Nothing is replaced without that confirmation at start. On confirmation each link is checked again: a changed link is left, and if an agent uses one of them, nothing is removed and that agent is named | UC-003 | Approval 1 |
| REQ-005 | A start blocked because an agent uses the old copy names that agent and says to stop it and send the message again. This includes a Codex agent that found the copy itself | UC-004 | Approval 2 |
| REQ-006 | Files, folders, relative links, links with another name or target, running agents, settings, sources and conversations are never changed by this work; UC-006 stays as it is | UC-006 | Task |
| REQ-007 | The refusal's text alone (no card) says what is wrong and what to do | UC-005 | Task ("actionable") |

## Acceptance Criteria

| ID | REQ | Trigger | Expected | Verification |
| --- | --- | --- | --- | --- |
| AC-001 | 001 | A workspace holds leftover links to a local package, as an ended AutoByteus left them. Remove the package | The links are gone; the local folder and everything else in the workspace is unchanged | Server with its own data, through the GraphQL removal |
| AC-002 | 001 | Then import the same package from the other location and start an agent that uses the skill | It starts, and its link leads to the new copy; no question. Also on the way back | Real start of at least one runtime |
| AC-003 | 001, 002, 006 | The same removal with: a link in use (held, and one Codex found itself), a real folder, a relative link, a link of another name or target, a missing workspace folder, a workspace in a shared folder, a link that cannot be removed | Each is left as it is; the package is removed in every case | Server tests |
| AC-004 | 003 | Leftover links, package already replaced; the user sends a message to an agent | The card shows old location, new location and the skills. After **Use new location** and the message sent again, the agent runs with the new copy | Changed app, screenshot; one agent and one team member |
| AC-005 | 003 | Several leftover links from the same old location in that folder | One confirmation settles them all; links from elsewhere stay | Server test |
| AC-006 | 004 | The link was changed since, an agent began to use it, the button is pressed twice, AutoByteus was restarted in between; the blocking link is the project's own relative one | As UC-003's refusals; nothing wrong is removed | Server and component tests |
| AC-007 | 005 | An agent runs with the old copy (it was linked to it, Codex found it itself, or an `ALL_INSTALLED` agent was left with it); another is started with the new one | The refusal names the running agent; the running agent is unaffected; after stopping it the same start works | Server test, and one real run |
| AC-008 | 007 | The same refusals for an application's agent or a delegated agent | The text names both locations and what to do | Server test |
| AC-009 | 006 | The existing link, collision-policy, shared-folder and managed-source tests | Pass without weakened assertions | Existing suites |

## UI, Interaction, And Experience Requirements

- Applicable: Yes, small; no separate Product Design. The existing error card in the chat gets the text and one button:

```text
  Old skill links are in the way
  This workspace still gets 51 skills from an old location, so the agent could not start.
  Old location: <folder of the local package>
  New location: <folder of the GitHub package>
  Skills: agent-package-creation, api-e2e-engineer, architecture-reviewer, … and 48 more

  [ Use new location ]                 after it: "Done. Send your message again."
```

- Title, button and the lines after the button in English and Chinese, as the app's texts are; the body is the server's text,
  shown word for word like other start errors. The button appears where the user can write to that run, also on the phone; not
  in read-only views, a peer's run or an application's run.

## Data Continuity And Acceptable Loss

No saved data changes, so no migration. Only links are removed; AutoByteus makes them again when an agent needs them.

## Decisions

| ID | Question | Reasoning and decision | Owner / status |
| --- | --- | --- | --- |
| DEC-001 | Ask before replacing an old link at start? | Yes, showing both locations | User / Approved 2027-01-02 |
| DEC-002 | An agent still uses the old copy? | Say which to stop; he stops it and tries again | User / Approved 2027-01-02 |
| DEC-003 | Clean up when a package is removed? | Yes, unused links | User / Approved 2027-01-02 |
| DEC-004 | One question per skill, per agent, or per old location? | Per old location in that skills folder. A team has many agents and skills; on the real leftovers one question covers 51 and 44 links (E3) instead of one per skill | Solution Designer / Decided |
| DEC-005 | How is a link known to be AutoByteus's own, when nothing recorded it? | By its exact form: the name and full path AutoByteus writes for a skill of the removed package, inside a workspace's skills folder of a runtime. On the real computer it matches all 95 links that still work and nothing else (E3). A saved record would miss every link made before this fix, which are the ones that hurt. A hand-made link of the same form would be removed too; nothing is lost with it | Solution Designer / Decided |
| DEC-006 | R2's stricter rules for dead links and for the user's own links to the current copy? | Dropped: today's behavior there stays (UC-006). They fixed no reported problem and were not part of what the user approved | Solution Designer / Decided |
| DEC-007 | Send the refused message again automatically after the click? | No. He was told "try again", and a message must never go twice | Solution Designer / Decided |
| DEC-008 | Merge hold of 2026-12-03 | Over (Project Task Manager, 2027-01-02) | Requester / Closed |

## Delivery Required By The Task

- Merge into `origin/personal` after refreshing onto it and re-checking; then a **beta** release (user's standing rule of
  2026-12-24; confirmed for this ticket by the user on 2027-01-02: a new beta; no stable release). **Tell `/project_task_manager` before cutting the beta**: it tells the Mac.
- The release notes name the three behaviors. Afterwards bring the user's own checkout up to date and clean up the worktree.
- This repository is public: no home paths or account names in committed files.

## Architecture Phase Input

Verify: how the error's code reaches the chat on each start path; that a Codex agent without a hold is known as a user; that
the cleanup reads the package's skills before its files go. Readiness: content `Yes`, approval recorded `Yes`.
