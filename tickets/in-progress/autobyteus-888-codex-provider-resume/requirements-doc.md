# Requirements — autobyteus-888: changing a runtime's account works in every conversation

## Document Status

- Status: `Approved`. Current solution revision: `SR-003` (replaces SR-001); clarified in SR-005 (AC-013, DEC-006).
- Package: `autobyteus-888-codex-provider-resume`. Task autobyteus-888, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Owner: Solution Designer. Date: 2026-12-21
- Approved by: the founder, 2026-12-21, in the conversation: "for the ones which doesn't support it, you need to do a handover … do runtime switch"; "for the ones which don't support you will just, we will just use, yeah, just like the runtime switch would do"; "you need to do proper design for handover, right? if they want to use the API key for that". He approved the page the same day.
- Behavior-defining supplement: the UI/UX specification below.

## Problem And Desired Outcome

- **Problem.** On Settings → Agent Runtimes one click changed the account at once (E-3). Afterwards a Codex conversation repeated the same error at every message (E-7, E-8). Open conversations stayed on the old account, also after changing back (E-10 to E-12). A signed-in Grok never uses the key, although the page says "Billed to API" (E-22).
- **Desired outcome:** the page asks first and says what it costs. After a confirmed change every conversation, new or already started, uses the chosen account from its next message. Where the runtime cannot continue its session on the other account, the conversation goes on in a new session, as after a runtime switch.

## Words

- **Account:** what a runtime calls its provider with: its own `sign-in`, or the `api-key` in use in the Key Vault.
- **Handover:** the conversation goes on in a new session of the runtime, which continues from the work journal. The user keeps the whole history (autobyteus-316, 599).

## Use Cases

| UC ID | Actor And Trigger | Expected Outcome | Errors | Status | Current Behavior |
| --- | --- | --- | --- | --- | --- |
| UC-001 | The user changes a runtime's account on the page | A question, with the billing warning when it goes to the key; confirm saves; the row shows the new choice | No key or a vault problem: the reason and "Open Key Vault", nothing saved. Save fails: the question stays with the error | Changed | One click saves |
| UC-002 | A new run starts | It uses the account chosen now | No key in use: refused with the reason, never the sign-in | Passing through; Grok changed | Grok ignores the key |
| UC-003 | The user sends the next message in a stopped or closed conversation after a change | Claude, Antigravity: the same session continues on the chosen account. Codex, Grok: handover, then the message is answered on the chosen account | As UC-002; not signed in: the runtime's own sign-in message | Changed | Codex repeats its refusal; Grok ignores the key |
| UC-004 | The same in a conversation whose agent is still open and idle | As UC-003 | As UC-003 | Changed | It stays on the old account until its process ends |
| UC-005 | A message arrives while the agent works (a turn, queued input, a running background task) | The work goes on, on the account it started with. The first message after it is done is UC-004 | – | Changed | As UC-004 |
| UC-006 | A teammate, an Org member, a delegated agent or an application's agent gets its next message | As UC-003 to UC-005 | As UC-003 | Changed | As UC-003, UC-004 |
| UC-007 | The user looks at the row after a change | "Checking…", then the state of the account in use | Unknown state as today | Changed | Shows the old account's state (E-13) |
| UC-008 | The conversation's model is not offered on the chosen account (for example Claude in Antigravity on a key, E-21) | Refused with today's message; the user picks another model and goes on | – | Passing through | Same |
| UC-009 | A relayed node, DeepSeek Harness, AutoByteus's own runtime | Same as current: no choice | – | Passing through | Same |
| UC-010 | The key in use changes while runs are on a key; a saved session is lost | Same as current (autobyteus-779, 599) | – | Passing through | Same |

Rejected: keeping a conversation on the account it started with (SR-001; the founder: then the switch "doesn't make any sense"). Interrupting a working agent to change its account: it would lose work.

## Scope Guardrail (Mandatory)

- **In scope:** UC-001 to UC-007 for Codex, Claude Agent SDK, Antigravity and Grok Build, in standalone, Team, Org, delegated and application runs.
- **Out of scope:** several sign-in accounts per runtime (autobyteus-498); changing the account automatically at a usage limit (Model Routing); refunds or repair of the live runs of 2026-12-21.
- **Non-goals:** showing a conversation's account in the conversation; a new kind of handover.
- **Preserved:** UC-008 to UC-010; history, workspace, files and Tasks of a run; the user's own settings of the runtimes (`~/.grok`, `~/.codex`, …), which AutoByteus never edits.
- **Prerequisites:** none.
- Reviewers may question evidence and gaps; a new behavior needs the founder.

## Requirements

| ID | Requirement | UC |
| --- | --- | --- |
| REQ-001 | The page follows the UI/UX spec. The last sentence of both questions reads "This also applies to conversations you already started." | UC-001 |
| REQ-002 | After a saved change, a conversation's next message is answered on the chosen account, whatever state its agent is in, except while it works (REQ-003) | UC-003, 004, 006 |
| REQ-003 | A working agent is not interrupted, and one agent run never mixes accounts: its account changes only when its agent is started again | UC-005 |
| REQ-004 | Codex's real refusals lead to a handover; other Codex errors stay errors | UC-003 |
| REQ-005 | A signed-in Grok on "API key" uses the key. Grok conversations hand over at a change, in both directions | UC-002, 003 |
| REQ-006 | Claude and Antigravity keep their session at a change | UC-003 |
| REQ-007 | No run ever falls back to the other account | UC-002, 003 |
| REQ-008 | After a save the row reads this runtime's account again | UC-007 |

## Acceptance Criteria

| ID | Criterion | REQ |
| --- | --- | --- |
| AC-001 | Nothing is saved without a confirmation; the billing warning shows only on the way to the key; both languages | REQ-001 |
| AC-002 | Codex, sign-in to key and key to sign-in, agent stopped: one handover, the marker line, the first message answered, no error; the calls go to the chosen account | REQ-002, 004 |
| AC-003 | The same with the agent open and idle, also with another conversation open in the same Codex process | REQ-002, 004 |
| AC-004 | Claude and Antigravity, both directions, stopped and open: the same session ID, calls on the chosen account, no marker line | REQ-002, 006 |
| AC-005 | Grok, signed in on this computer: on "API key" its calls go through the key; both directions hand over once | REQ-005 |
| AC-006 | A change during a turn, with queued input or a running background task: nothing is interrupted, all calls of that work stay on one account; the next message after it uses the other | REQ-003 |
| AC-007 | Changing there and back before the next message: the session continues, no handover | REQ-002 |
| AC-008 | The same for a Team member and a delegated agent; the rest of the Team is untouched | REQ-002 |
| AC-009 | The exact Codex answers recorded in P-1 are recognized; an auth or network failure is not | REQ-004 |
| AC-010 | On "API key" without a usable key: refused with the key's reason; no call on the sign-in | REQ-007 |
| AC-011 | After a save the row shows "Checking…" and then the account in use | REQ-008 |
| AC-012 | Relayed nodes, DeepSeek and the own runtime behave as before | – |
| AC-013 | An application's open agent: after a change its next message is answered on the chosen account, the application receives the answer, its binding stays `ATTACHED` and no `RUN_TERMINATED` is sent; both for a continued session and for a handover | REQ-002 |
| AC-014 | An ordinary standalone conversation left open: the first message after a change uses the chosen account, both directions | REQ-002 |

## Verification Intent

Local stand-ins for the providers prove the routes without cost. With the test keys: Grok on xAI's key (it works, P-4). Claude's and Gemini's test keys are out of quota (E-19, E-20): their answer on a key stays unproven here; Antigravity is to be tried once with a working Gemini key before a stable release (joins FU-008 of autobyteus-779).

## Decisions

| ID | Decision | Owner |
| --- | --- | --- |
| DEC-001 | The switch stays for all four runtimes and applies to started conversations, with a handover where needed | Founder |
| DEC-002 | A working agent finishes first. Interrupting would lose work; the page's sentence stays true, because the next message changes | Solution Designer |
| DEC-003 | The existing handover is used unchanged, its line included ("The saved Codex session of this run was no longer available, so a new session continues from the work journal.") | Solution Designer |
| DEC-004 | Grok on a key gets a Grok folder of its own inside AutoByteus's data. It is the only way that works (E-22 to E-24). The user's Grok settings do not apply there | Solution Designer |
| DEC-005 | Nothing new is stored about a run's account | Solution Designer |
| DEC-006 | A message that an application's agent sends straight to another running agent is answered on that agent's current account; its next message from anywhere else changes it. Rare, one answer at most per message | Solution Designer |

## Product Design

- Specification: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/runtime-account-choice-888/ui-ux-spec.md`, `personal` `5dfc8b287839c5c48f0b2f11b0c5b931d01779b0` (DC-04: the last sentence). When a conversation changes over, and what a working agent does, are decided here (REQ-002, REQ-003).

## Release

No release without the founder's explicit word.
