# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-013
- Package identifier: autobyteus-910-agent-kept-computers
- Request / ticket: Project Task autobyteus-910
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for Ryan
- Requirements owner: Solution Designer
- Date: 2026-12-22
- Approved by and reference: Solution Designer within the direction (user informed). Ryan's words are in `investigation-notes.md`; he asked "So is the requirement clear? Yes or no?" and got the three points below as the answer, with the offer to take point 2 out.
- Exact approved requirements baseline: SR-013 (SR-003 plus AC-010 to AC-013, DEC-011 to DEC-017, on Ryan's words of 2026-12-22; SR-003 is SR-001 with REQ-005, UC-008 and AC-006 completed; approved by the Solution Designer within the direction, Ryan informed)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: an agent cannot stop a computer (only the user or 30 idle minutes can), and every computer an agent creates is deleted when it is destroyed, unused for 30 minutes, or AutoByteus restarts.
- Affected: the user, agents of the user's own conversations.
- Desired outcome: agents find, start, use and stop the user's computers; and an agent can create a computer with a name that stays, with its files and logins.
- Success: "create a marketing computer" and, days later in another conversation, "use the marketing computer" work with the same files and logins; the agent stops it when done.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| User | Give agents a lasting computer | It is in his list, whoever created it | Only he deletes it |
| Agent of the user's conversation | Work in it, leave it tidy | Find, start, run, stop, create | Never deletes, renames or changes one that stays |
| Agent of an application | Its own temporary computers | Unchanged | Never sees or creates one that stays |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | "Use my marketing computer" | The agent calls `list_computers`, finds it by name, runs commands by name; a stopped one starts first | Unknown name -> `COMPUTER_NOT_FOUND`; 4 running -> `COMPUTER_LIMIT_REACHED` | Passing through | Works: `computer-manager.ts` `listUsable`, `runIn`; real VM: 808 SKL-09 | Same as current | Supported Normal: Ryan's example |
| UC-002 | User | The agent has finished in a computer that stays, or is told to stop it | `stop_computer` by ID or name -> it stops; files, logins and settings stay; it can be started again | See UC-003, UC-004; unknown -> `COMPUTER_NOT_FOUND` | New | No current supported behavior: no tool | As described | Supported Normal: Ryan, "then can stop it" |
| UC-003 | System | `stop_computer` while a command runs in it, or while it starts | Refused with `COMPUTER_IN_USE`; nothing stops | - | New | No current supported behavior | As described | Supported Explicit Edge: several agents share the user's computers (808 REQ-022) |
| UC-004 | System | `stop_computer` on the agent's own temporary computer | Refused with `COMPUTER_ARGUMENT_INVALID`; the message says to use `destroy_computer`, and that a computer created with a name stays | - | New | No current supported behavior | As described | Supported Explicit Edge: the tool's own contract |
| UC-005 | User | "Create a marketing computer for me" | `create_computer { name, sharedFolders? }` -> a plain computer that stays, ready to use, in the user's list under that name | Name taken or invalid; 8 already exist; 4 running; a folder not listed as a whole, waiting or missing; with `autobyteus`: each refused, nothing left behind | New | No current supported behavior: `create_computer` makes only temporary ones | As described | Supported Normal: Ryan, 2026-12-22 (first message) |
| UC-006 | User | Another conversation, or the same one after an AutoByteus restart, uses the computer from UC-005 | As UC-001, with the same files and logins | As UC-001 | New | Kept computers survive restarts (808 REQ-020) | As described | Supported Normal |
| UC-007 | User | Settings and the Computers tab show the computer from UC-005 | Listed as his: Open, Start, Stop, Edit, Delete; no Temporary tag | - | New | The list shows `owner.kind: "user"` this way | As described | Supported Normal |
| UC-008 | System | The start inside UC-005 fails | The agent gets the reason; the computer is removed and does not take a place | The start is ended from outside (the user stops it, the Computer Engine stops or restarts): `COMPUTER_START_INTERRUPTED`, the computer stays, stopped, and the message says so. The user deletes it: it is gone, and the message says so. AutoByteus closes: it stays, stopped | New | A failed temporary creation leaves nothing behind | Same rule | Supported Explicit Edge |
| UC-009 | User | `create_computer` without a name | A temporary computer, exactly as today | As today | Passing through | `computer-temporary.ts` | Same as current | Supported Normal |
| UC-010 | Contract | An application's agent uses the computer tools | Temporary ones as today; `create_computer` with a name and `stop_computer` on the user's refused with `COMPUTER_NOT_YOURS` | - | Changed | 808 REQ-022: applications' agents never use the user's computers | Same rule for the new input and tool | Supported Explicit Edge |
| UC-011 | User | The user creates, stops, deletes in Settings; idle stop after 30 minutes; engine stops | Unchanged, also while an agent's command runs, except that the user's Stop and the idle stop now keep a login made just before (DEC-017) | - | Passing through; its Stop changed | `computer-kept.ts` | Same as current, with the login kept | Supported Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Turning an existing temporary computer into one that stays | Technically Possible but Unsupported | Nobody asked; its home is not in named volumes, so it would need a different mechanism. The agent creates a named one instead | `computer-container-spec.ts` `containerSpecOf` |
| An agent deleting a computer that stays | Unsupported | The user owns it; Ryan was told he deletes it in Settings | DEC-004 |

## Scope Guardrail (Mandatory)

### Out Of Scope
- A named computer With AutoByteus made by an agent (DEC-003). The user makes one in Settings.
- The Computer Engine extension, images, idle time, and the limit of 4 running.
- The public skill `autobyteus-computers` and agent definitions (other repositories): follow-up FU-910-01.
- autobyteus-843, autobyteus-818, and a stable release. A beta release is part of this ticket (DEC-016).

### Non-Goals
- A login made in the last half minute before AutoByteus quits, Restart now, or the Computer Engine being turned off or updated while the computer runs (DEC-017, FU-910-11).
- Protecting a delegated run inside a computer With AutoByteus from another agent's stop.

### Preserved Behavior Boundary
- UC-001, UC-009, UC-011 (but for the login kept by a Stop, DEC-017). No agent deletes, renames or changes a computer that stays.

### Prerequisites
None.

### Review Authority
As the template: findings cite an approved REQ, AC or UC; new behavior is a Requirement Gap.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A tool `stop_computer` takes exactly one of `computerId` and `computerName` and stops a computer that stays, keeping everything a user's Stop keeps. Stopping a stopped one succeeds. It answers the computer as `list_computers` shows it. | UC-002 | Must | The missing step in Ryan's example | The user's Stop works on the real VM (808 SKL runs) | Ryan |
| REQ-002 | `stop_computer` is refused with `COMPUTER_IN_USE` while any agent's `run_in_computer` is running or waiting for it to start, and while it starts. The user's own Stop is never refused. | UC-003, UC-011 | Must | One agent must not break another's work | N/A | DEC-005 |
| REQ-003 | `stop_computer` refuses the agent's own temporary computer, another run's computer, and for an application's agent the user's computers. | UC-004, UC-010 | Must | Clear next step; 808 REQ-022 | N/A | DEC-002 |
| REQ-004 | `create_computer` accepts an optional `name`. With it, the new plain computer belongs to the user and follows every rule of one he made in Settings (name rules, list, limits, idle stop, restarts, deletion). Without it, nothing changes. | UC-005, UC-006, UC-007, UC-009 | Must | One kind of lasting computer | Same mechanism as New computer | Ryan; DEC-001 |
| REQ-005 | A named creation returns only when the computer is ready. A refused or failed one leaves no computer and no folder. A creation ended from outside (the user's Stop, the Computer Engine stopping, AutoByteus closing) leaves the computer, stopped, and the agent is told that it exists. | UC-005, UC-008 | Must | Today's promise of `create_computer` | N/A | DEC-006 |
| REQ-006 | A named computer's `sharedFolders` are whole entries of the Shared folders list, by name. A path, a subfolder, a waiting or a missing folder is refused with what to do. | UC-005 | Must | A computer that stays keeps list entries, not paths | N/A | DEC-007 |
| REQ-007 | At most 8 computers can stay, the user's and agent-created together (4 today). At most 4 run at once, unchanged. | UC-005, UC-011 | Must | Agents now also fill the places | Disk facts in the notes | DEC-008 |
| REQ-008 | The tool texts let an agent choose correctly: name for something to come back to, no name for a quick task, stop when done. The app's texts no longer say that only the user makes computers that stay. | UC-002, UC-005, UC-007 | Must | Agents act on tool texts | N/A | DEC-009 |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 (critical) | REQ-004, REQ-005 | UC-005, UC-006 | An agent creates "Marketing computer", writes a file in its home and signs in to a test page, stops it. Another run uses it by name. | Same file, still signed in | After the node restarts: the same | Server tests; one run on the real Computer Engine from a test-owned node |
| AC-002 (critical) | REQ-001 | UC-002 | `stop_computer` by name and by ID on a running one | Stopped, listed `stopped`; the next `run_in_computer` starts it | Already stopped -> success | Server tests; the same real run |
| AC-003 (critical) | REQ-002 | UC-003, UC-011 | A command runs; another agent stops the computer | `COMPUTER_IN_USE`, the command finishes | The command ends -> stop succeeds. The user's Stop works during a command. A stop and a command arriving together: either the stop is refused or the command starts the computer or is refused; a command never starts and is then stopped by an agent | Server tests with held steps |
| AC-004 | REQ-003 | UC-004, UC-010 | Stop on own temporary; another run's; an application's agent on the user's; an application's agent creating with a name | The refusals of UC-004 and UC-010; nothing changes | - | Server tests |
| AC-005 | REQ-004, REQ-006 | UC-005 | Name taken (any case), invalid; with `autobyteus`; folder by path, subfolder, unlisted, waiting, missing | Each refused with its code and what to do; no record, folder or container left | A listed folder by name, in either writing (`Tax 2025`, `tax-2025`) -> mounted with its access | Server tests |
| AC-006 | REQ-005 | UC-008 | (a) The start fails, or its folders cannot be made; (b) the user stops it, or the engine stops, while it starts; (c) the user deletes it while it starts; (d) AutoByteus closes while it starts; (e) the run ended before the record | (a) removed, its place free, no folder; (b) stays, stopped, and the message says that it exists and how to start it; (c) gone, and the message says so; (d) listed stopped after the start; (e) `COMPUTER_RUN_ENDED`, nothing written | (a) also for the user's own creation when its folders cannot be made | Server tests |
| AC-007 | REQ-007 | UC-005 | 8 stay, a ninth by the agent and by the user; 4 run and an agent creates a named one | Refused, naming the limit; refused with `COMPUTER_LIMIT_REACHED`, nothing written | The user's creation with 4 running is made stopped, as today | Server tests; web test for the shown number |
| AC-008 | REQ-008 | UC-007 | Settings and the Computers tab with an agent-created named computer, English and Chinese | Shown like the user's own; texts of DEC-009; the tab updates when `stop_computer` ends | - | Web tests; one look at the rendered page |
| AC-009 | REQ-001 | UC-009 | An agent without `stop_computer` in its tool list; `create_computer` without a name | No tool offered; temporary as today | - | Existing tests |
| AC-010 | DEC-011 | - (test repair, no behavior change) | `application-run-single-stop.integration.test.ts` | All 7 cases pass; the SR-008 case still proves that stopping an ended app run answers not found and ends nothing again | - | That file, run on this branch |
| AC-011 | DEC-012 | - (test repair) | `node-access-boundaries.test.ts` | Each of NAS-83 to NAS-85 and NAS-87 to NAS-89 is named by a test that proves that row of `node_access_model.md`; the check stays red for NAS-86 alone, as on the base | The test or the row is not weakened | That file and the named tests |
| AC-012 | DEC-012 | - (test repair) | `team-stream-clients-wait-for-connected.test.ts` | Passes, and still flags a client that sends on open | The check still covers the two account-switch suites if their helper stops waiting | That file |
| AC-013 | DEC-013 | - (repair) | The phone settings sheet at the default and the largest App font size; `app-font-size-fixed-px-audit` and `codex-turn-lifecycle-native-to-live-projection` integration tests | Default: looks as before. Largest: the sheet's texts grow and are not cut off. Both test files pass | - | Those files; one look at the rendered sheet |

## UI, Interaction, And Experience Requirements

- Applicable: Yes, texts only. No new screen or control. Product Design: N/A.

## Quality And Non-Functional Requirements

None beyond the criteria above.

## Data Continuity And Acceptable Loss

- Persisted data affected: No change of shape. Existing computers, including the user's own, stay as they are.

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Computer Engine VM | 100 GiB disk at most | `autobyteus-extensions` `computer-engine/server/index.mjs:311` | Low at 8 computers |

## Supplemental Artifacts

None.

## Assumptions

None.

## Decisions

| Decision ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Is every agent computer kept, or only some? | Only one created with a name. Quick test computers would otherwise fill the places. A computer that stays then needs no new kind: it is one of the user's computers. | Solution Designer (Ryan informed) | Decided |
| DEC-002 | What does stop do on a temporary computer? | Refuse. "Stopped" means "still there", which a temporary one is not. | Solution Designer | Decided |
| DEC-003 | May an agent create a named computer With AutoByteus? | Not now. An agent makes these to try a package in a fresh node; a lasting one also needs package import and access in the app. Nobody asked for it. | Solution Designer | Decided |
| DEC-004 | Who deletes a computer an agent created with a name? | Only the user, in Settings: it can hold his logins, and it is hard to undo. This replaces my earlier suggestion that the creating conversation could. | Solution Designer (Ryan informed) | Decided |
| DEC-005 | May an agent stop a computer others use? | Not during a command. A person looking at the screen does not block it: an open tab would block it for ever. | Solution Designer (Ryan informed) | Decided |
| DEC-006 | A named creation with 4 running? | Refuse. The agent needs a ready computer. The user's own creation still makes it stopped. | Solution Designer | Decided |
| DEC-007 | Folders of a named computer | Whole list entries only, as in Settings. | Solution Designer | Decided |
| DEC-008 | How many can stay? | 8. A stopped computer uses no memory. The images are shared; the user's VM uses 7.7 GB with one computer. The heaviest kind adds about 4 GB, so 8 fit well inside 100 GiB. | Solution Designer (Ryan informed) | Decided |
| DEC-009 | Texts | See the design spec's Texts. | Solution Designer | Decided |
| DEC-010 | A separate start tool? | No. `run_in_computer` starts a stopped computer; a second way adds nothing. | Solution Designer (Ryan informed) | Decided |
| DEC-011 | Fix the SR-008 single-stop test, red on `personal` since `08b4565549`, here or in its own Task? | Here. Ryan: "Come on, we should fix the test here. Fix the test in this ticket." The test only; when the app turns out to be wrong, the implementation engineer reports it first. | Ryan, 2026-12-22 | Decided |
| DEC-012 | Fix the two further tests that are red on the base (FU-910-03, FU-910-04) here too? | Yes. Ryan, 2026-12-22: "it doesn't make any sense that we continue to raise the follow up and do not fix the test failure, right? Then in the end, we'll have more and more failures." Tests only; a real access fault comes to the Solution Designer first. | Solution Designer, on Ryan's words | Decided |
| DEC-013 | Four web cases are red on the base: fix them here, also the one where the app is wrong? | Yes. The phone settings sheet's four `text-[15px]` (from autobyteus-779) ignore the App font size: they become `text-[0.9375rem]`, the size other files already use. The rest is tests only. | Solution Designer, on Ryan's words (DEC-012), Ryan informed | Decided |
| DEC-014 | A paired phone can change saved keys, and where they are sent, through GraphQL (found under AC-011). Fix it here? | No. Ryan, 2026-12-22: "If it's some test we want to fix, we found much bigger than we don't do it in this ticket. It doesn't belong to us." NAS-86 stays unnamed and the check red for it, because the row is not true yet; both go with FU-910-06 to autobyteus-782. | Ryan, 2026-12-22 | Decided |
| DEC-015 | Go on repairing what is already red on `personal`? | No. Ryan, 2026-12-22: "from now on let's do our own tickets … if we fix all the errors on the personal branch I think our scope is becoming bigger and bigger." The repairs already done (AC-010 to AC-013) stay; no new ones. | Ryan, 2026-12-22 | Decided |
| DEC-016 | Is a release part of this ticket? | Yes, a beta, after the merge and by `RELEASE.md`. Ryan, 2026-12-22: "Do you know that for this ticket we need a beta release?" The Task had said "No release requested". No stable release. | Ryan, 2026-12-22 | Decided |
| DEC-017 | A login made seconds before a stop is lost: Chromium writes logins to disk only about every 30 s, and a stop kills it (CR-002). Fix it here? | Yes. Every Stop of a computer that stays closes its browser first: the agent's, the user's and the idle one. When the browser does not answer, the computer stops all the same. AC-001 already asks for the login; nothing else changes for the user. Ryan first asked whether it is a problem at all ("it happens to normal computers as well"), then: "If you have a solution, go ahead. Why not?" The engine's own stops stay as they are (Non-Goals). | Ryan, 2026-12-22 | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-002 | AC-002, AC-009 |
| REQ-002 | UC-003, UC-011 | AC-003 |
| REQ-003 | UC-004, UC-010 | AC-004 |
| REQ-004 | UC-005, UC-006, UC-007, UC-009 | AC-001, AC-005, AC-009 |
| REQ-005 | UC-005, UC-008 | AC-001, AC-006 |
| REQ-006 | UC-005 | AC-005 |
| REQ-007 | UC-005, UC-011 | AC-007 |
| REQ-008 | UC-002, UC-005, UC-007 | AC-008 |

## Readiness Check

- Use cases, scope, criteria, evidence and decisions complete: Yes. Product design: N/A.
- Approval recorded and package ready for architecture design: Yes. Remaining blocker: none.
