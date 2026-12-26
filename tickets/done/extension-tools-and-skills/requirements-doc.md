# Requirements: extensions bring their own tools and skills

## Document Status
- Status: `Approved`
- Current solution revision ID: SR-004 (SR-001 approved by the user; SR-002 adds AC-013 and DEC-008, SR-004 adds DEC-009, within that direction)
- Package identifier: extension-tools-and-skills
- Request / ticket: the user, directly, 2026-12-25, after using the released autobyteus-60. No Project Task
- Requested by: the user
- Requirements owner: Solution Designer; date 2026-12-25
- Approved by and reference: the user, 2026-12-25. The direction in his words: "the platform contains only tools that
  belongs to the platform itself … those tools belong to the extension itself", "our platform itself should support
  extension to have their own tools and their own skills. Then... I am able to configure like one agent with a certain
  extension." The picture `screens/agent-extensions.png` was shown to him and he raised no objection. On the way to
  build it: "We can definitely use the same pattern for extension" (the pattern of applications).
- Behavior-defining supplement: `screens/agent-extensions.png` (`.html`)

## Problem And Desired Outcome
- Problem: an extension cannot give agents tools or a skill. So autobyteus-60 put Desktop Control's six tools into
  AutoByteus itself. Every AutoByteus now carries tools that work on one kind of Linux desktop and only with that extension.
- Outcome: an extension brings its own tools and skills. The user ticks an extension on an agent; that agent, and no
  other, can use them. AutoByteus itself knows nothing about desktops.

## Use Cases
| UC | Actor and trigger | Steps and outcome | Errors and refusals | Status | Basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | User opens Settings → Extensions | An installed extension that brings something says what it gives agents ("6 tools and 1 skill") and which agents use it | An extension that brings nothing shows neither line (Voice Input, networks) | New | Shown picture |
| UC-002 | User edits an agent and ticks an extension | The page lists the installed extensions that bring something, each with its tools and skills. After Save the agent has them, also while it is running, and hears it | Turned off: listed greyed with where to turn it on; it can be unticked, not newly ticked. Ticked but not installed: listed, says so, can be unticked | New | Shown picture; "configure like one agent with a certain extension" |
| UC-003 | An agent with the tick calls a tool | The extension does the work and answers | Wrong arguments, off, busy with an update, or the extension's own refusal: a message the agent can act on | New | Applications' tools work this way |
| UC-004 | An agent without the tick | Has neither tools nor skill, whether or not it uses "all installed skills" | A call by name is unknown | New | His words: one agent with a certain extension |
| UC-005 | User turns off, updates or removes a ticked extension | Off or removed: tools and skill are gone, running agents hear it, the tick stays. On again: they are back. Update: new tools of the extension come by themselves | A call that arrives during it fails with the reason | New | Agreed picture |
| UC-006 | User has an agent from a package or a built-in agent | His ticks are his personal settings: package updates keep them; "Reset to the package's setting" works | | Changed | Tools and skills work this way today |
| UC-007 | User asks the Computer Use Operator for a desktop task | As today: it looks, clicks and types with Desktop Control. The tools and their instructions now come from the extension | As today (REQ-008) | Changed | autobyteus-60 |
| UC-008 | An agent run by an application | Never gets an extension's tools | Refused also when called by name | Passing through | autobyteus-60 REQ-005, decided by the user |

Rejected: choosing single tools of an extension per agent (not asked for; the tick is the choice). Extensions installed
from any repository (the signed catalog stays the only source).

## Scope Guardrail
- Out of scope: new desktop abilities; other desktops; tools of an extension for application runs; an extension's tools
  on another node; making an integration or an MCP server an extension.
- Non-goal: AutoByteus versions before and after this change working together, beyond the frozen extension contract.
- Preserved: other extensions and their contract; applications' tools; platform, MCP and collaboration tools; the
  Skills page (it lists no extension skills); everything Desktop Control guarantees (REQ-008).
- Prerequisites: None.
- Review authority: blocking findings cite an ID here; new behavior is a Requirement Gap.

## Requirements
| ID | Requirement | UC | Feasibility |
| --- | --- | --- | --- |
| REQ-001 | An extension declares its agents' tools and carries its skills in its own package. AutoByteus holds no tool, instruction, role or text of a particular extension's tools | 001, 003, 007 | Measured with a dummy extension (E-01) |
| REQ-002 | The user ticks extensions per agent. Only a ticked agent gets the extension's tools and skills, on every runtime | 002, 004 | E-01: scripted MCP runtime and AutoByteus's own; Claude and Codex read only (E-02) |
| REQ-003 | Tick, untick, install, on, off, update and remove reach running agents without a restart, and the agents are told | 002, 005 | E-01 for tools; skills read only |
| REQ-004 | The tick stays while the extension is off or not installed and works again when it is back | 005 | |
| REQ-005 | Ticks on package and built-in agents are personal settings, with the same reset as tools and skills | 006 | Read |
| REQ-006 | When a name is already taken, the agent's own tool or skill wins, then the extensions in the order ticked. The one left out is written to the server's log with both names | 002 | Read: MCP tools today |
| REQ-007 | A run of an application gets no extension's tools | 008 | Read |
| REQ-008 | Desktop Control keeps every guarantee of autobyteus-60 (its REQ-001 to REQ-012), with the same six tool names, limits and refusal messages | 007 | Its server part does not change in this |
| REQ-009 | An AutoByteus too old for such an extension says "Needs a newer AutoByteus" and keeps the version it has | 005 | Read: contract version |
| REQ-010 | Released together, in this order: AutoByteus beta, Desktop Control package, catalog entry, Computer Use Operator | 007 | autobyteus-60 did this |

## Acceptance Criteria
| ID | REQ | Expected outcome | Verification |
| --- | --- | --- | --- |
| AC-001 | 001, 002 | With a test extension: a ticked agent calls its tool and gets the answer; an unticked one is refused | Built server, both tool routes |
| AC-002 | 002 | The real Claude and the real Codex each call the test extension's tool and read its skill, once | Live gate, test data |
| AC-003 | 003 | A running agent gets tool and skill after a tick and after an install, loses both after untick, off and remove, and is told each time. After an update a changed skill is announced | Built server |
| AC-004 | 004 | Off, restart of the node, on: the tick is still there and the tools are back. No false "removed" notice after a restart | Built server |
| AC-005 | 002 | An agent with "all installed skills" and no tick has no extension skill; with the tick it has both. The Skills page lists none | Server tests |
| AC-006 | 005 | Ticks on a package agent survive a package update; reset restores the package's | Server tests |
| AC-007 | 006 | Two extensions with one tool name: the first ticked one works, the log names both | Server tests |
| AC-008 | 007 | An application's run neither lists nor can call the tool | Server tests |
| AC-009 | 001 | No tool name, role or class of Desktop Control in `autobyteus-server-ts/src` and `autobyteus-web` | Search; architecture test |
| AC-010 | 008 | Look, click, drag, scroll, type, keys, stop, in use and forget work as before through the new path | Extension's tests and its GNOME test desktop |
| AC-011 | 001, 002 | Card and agent page match the picture, in English and Chinese; Save, reload and personal reset keep or restore the ticks | Rendered page |
| AC-013 | 002 | The chat's `/` menu offers a ticked agent the skill of its extension with its description, and does not when the extension is off or not ticked. The agent's card names the ticked extensions, and the list's search finds it by them | Server test for the answer; rendered page |
| AC-012 | 009, 010 | Published beta installs the new Desktop Control from the public catalog; a node on beta.9 shows "Needs a newer AutoByteus" for it | Delivery, isolated nodes |

## Data Continuity
New optional field on agents and in personal settings; every existing file reads as "no extension ticked". The only
known agent with the six tool names is the Computer Use Operator, updated with the release.

## Decisions
| ID | Question | Reasoning | Decision | Owner |
| --- | --- | --- | --- | --- |
| DEC-001 | Who owns an extension's tools? | A tool that works only with one extension does not belong to every AutoByteus | The extension | User, 2026-12-25 |
| DEC-002 | How are tools limited to an agent? | His idea was one address per extension. The address per run that applications use already limits tools to an agent and updates live, for less code | Same pattern as applications | User, 2026-12-25 |
| DEC-003 | Tick whole extensions or single tools? | One choice, and new tools come by themselves | Whole extension | User (shown picture) |
| DEC-004 | Same tool name twice | The catalog is AutoByteus's own, so a clash is very unlikely. Refusing Install for it would need checks in several places | The earlier one wins, the other is logged | Solution Designer |
| DEC-005 | What an agent typed, in its work journal | Today the journal shows only the number of characters, through a rule in AutoByteus for this one tool. The run's history already holds the text, as for every tool, and a command line typed into a shell is in the journal too. Consequence: `search_memory` searches the journals of all runs on the node, so other agents there can find the text | The general rule for tools applies. The tool still says never to type a password | Solution Designer; told to the user |
| DEC-006 | The released role `desktop-control` | The contract is frozen, but this role is one day old, has one extension and one user, and he asked for its removal | Removed. Desktop Control 1.0.0 stays installed and does nothing until its update, released the same day | User's direction (DEC-001) |
| DEC-008 | Where else an agent's extensions show | The chat's `/` menu promises the skills the agent really has, so it must have them. Counts and lists of tools and skills show what the user picked one by one; an extension is one pick with a name | `/` menu: the extension's skills too. Card: a line with the extensions' names, counts stay the agent's own. Search finds both | Solution Designer, 2026-12-25 |
| DEC-009 | The new Computer Use Operator on an older AutoByteus (measured on beta.10, `evidence/UPG-04-older-node.json`) | Who takes the agent package before the app loses the desktop tools there until he updates the app; the running agent is told. It is one click he can undo by updating, nothing is lost, and versions before and after working together is a non-goal. Keeping the six names would put back into the package what DEC-001 takes out. But the operator's skill would send him to an Extensions section his version does not have | Accepted. The operator's skill says to update AutoByteus when the agent has no Extensions section; the release notes say to update AutoByteus before the agent package. The six names are not kept | Solution Designer, 2026-12-26; the user is told |
| DEC-007 | Which release, and when | New feature. Publishing is the user's decision. Asked whether the three parts may be released together when built and tested, he answered: "this ticket needs beta release and also, I mean, needs both release, right? Release for both" | **This ticket releases both:** a beta of AutoByteus, and the extension Desktop Control in the public catalog, with the updated Computer Use Operator, in the order of REQ-010. Merge and releases follow once all validation has passed, without asking again | User, 2026-12-25 |

## Readiness Check
Approved basis ready for design. Nothing is open for the user; the release is decided (DEC-007).
