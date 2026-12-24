# Requirements: what a paired phone may do on a node (autobyteus-782)

> **Do not push this folder before the fix is on `personal`**: the repository is public (Task constraint).

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-006`
- Package identifier: `autobyteus-782-phone-owner-boundary`
- Request / ticket: autobyteus-782 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for Ryan
- Requirements owner: Solution Designer
- Date: 2026-12-23
- Approved by and reference: the direction by Ryan in the Solution Designer's conversation, 2026-12-23. Asked "Shall I design it this way: one permission list for phones, plus the data folder rule?" he answered: "I think you did a really good analysis. You know the best about the design. Let's go. Yeah Because I just want to make If you think this is a right way to do it, then we have used design principles to do proper designs". The details below (`Decided` rows) are the Solution Designer's, within that direction.
- Exact approved requirements baseline: `SR-006`: `SR-004` with the log clause of QR-001 and AC-006 made exact (DEC-009, approved by the Solution Designer). `SR-004` is `SR-003` with one more case in AC-011 (AR-004; REQ-008 already asks for it). `SR-003` is `SR-002` plus UC-009, REQ-008, AC-011, AC-012 and DEC-007 (CR-001). Approved by the Solution Designer within Ryan's direction ("a phone cannot open AutoByteus's own files"), Ryan informed 2026-12-23. `SR-002` was (`SR-001` with the expected outcomes of AC-001, AC-006 and UC-004 made exact, and one step added to AC-005; Ryan's direction is unchanged)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: a node knows whether a caller is a desktop (owner) or a paired phone, but its main API (GraphQL, about 295 operations behind one address) is open to phones except for about 30 operations that each check it themselves. So a phone's credential can change saved keys, send a saved key to another address, manage runtime accounts, and read and write files in the node's data folder, the key vault included. None of this is offered on a phone screen.
- Affected: the owner of a node with a paired phone, above all when a phone is lost, stolen, sold or lent.
- Desired outcome: one list says what a phone may do; everything else is the owner's, also what is added later. A phone cannot open AutoByteus's own files.
- Success: every phone screen works as before; everything not on the list is refused before it runs; the data folder's own files cannot be read or changed with a phone's credential; no file a phone may read gives it a credential of the node.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Owner on the desktop | Uses everything | No change | The desktop's credential opens everything it opens today |
| Owner on his phone | Runs, files, applications, accounts, dictation | No change on any phone screen | The phone page comes from the node itself, so both always have the same version |
| Someone else holding a paired phone | Misuse the credential directly | Only what the phone app itself can do | The product promises that owner actions stay with owners (NA-7) |
| Developer adding an operation | — | It is closed to phones until it is put on the list; a test says so when the phone page needs it | — |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner uses the phone page: start and follow runs, stop, change a run's model, answer a delegation card, files, activity, background tasks, desktop view, applications, accounts, dictation | Each screen -> its result | As today | Passing through | Works; the operations are listed in investigation notes, "What the phone sends" | Same as current | Supported Normal Scenario; `autobyteus-web/pages/mobile.vue` |
| UC-002 | Contract | A holder of a phone credential calls an operation the phone page does not have (saved keys, server settings, integrations, MCP servers, runtime accounts, skills, definitions, packages, memory sync, writing files, …) | GraphQL request -> refused | `NODE_ROUTE_NOT_PERMITTED`; nothing runs, nothing changes | Changed | Runs (IMP-14, IMP-15) | Refused | Supported Explicit Edge Scenario: NA-7 and NAS-86 promise protection |
| UC-003 | Contract | The same holder calls a REST route the phone page does not use | REST request -> refused | 403 `NODE_ROUTE_NOT_PERMITTED` | Changed | Open unless someone listed it as an owner action (`node-route-permissions.ts`, last line) | Refused unless listed | As UC-002 |
| UC-004 | Contract | The same holder opens a file of the node's data folder: by path, through a workspace, through a link, with other letter case, or by another name of the same folder | Request -> refused | REST 403 and `fileContent`: code `NODE_FILE_CLOSED_TO_PHONE`; `folderChildren`: its existing error answer, `{ "error": message }`, with the same message and no entries. The reply names no path | Changed | Served (`probe03-results.json`: vault database and root key, 200) | Refused | As UC-002 |
| UC-005 | User | Owner opens on the phone a file an agent made or named, in one of the content folders inside the data folder (default workspace, memory, project files, skills, attachments, media, …) | Tap -> the file | As today (missing, folder) | Passing through | Works | Same as current | Supported Normal Scenario; the default workspace lies in the data folder |
| UC-006 | User | Owner opens on the phone a file outside the data folder | Tap -> the file | As today | Passing through | Works (NAS-39) | Same as current | Ryan's decision in autobyteus-436 |
| UC-007 | User | Owner uses the desktop app with any node | Any screen -> its result | As today | Passing through | Works | Same as current | Supported Normal Scenario |
| UC-009 | Contract | The holder of a phone credential reads a file outside the data folder that holds AutoByteus's own secrets: the system's process information (`/proc` on Linux), or the server packages folder of a Docker or WSL node | Request -> refused | As UC-004 | Changed | Served. On a Linux or Windows desktop node `/proc/self/environ` holds the node's owner credential (CR-001, reproduced); the server packages folder holds a copy of the data folder during some updates (read in code) | Refused | As UC-002 |
| UC-008 | User | Owner taps on the phone a path of AutoByteus's own files that an agent mentioned (such as a log) | Tap -> the viewer's existing "could not be opened" message | — | Changed | The file opens | Refused with the existing message | Supported Normal Scenario; rare, accepted (DEC-005) |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Someone with access to the node's computer swaps a file for a link between the check and the read | Technically Possible but Unsupported | Whoever can do that already reads the files; the model excludes software running as the user | Node access model, "Out of the model" |
| An old phone page against a new node | Unsupported | The node serves the page | DESIGN.md rule 9 |

## Scope Guardrail (Mandatory)

### In Scope

UC-002, UC-003, UC-004, UC-008, UC-009. The list covers all three ways in: GraphQL, REST and WebSocket.

### Out Of Scope

- What an agent or application started from a phone may do (autobyteus-441, autobyteus-310).
- Different permissions per phone, roles, a settings page, expiring phone credentials (autobyteus-441).
- Files outside the data folder (Ryan's decision in autobyteus-436), except AutoByteus's own named in UC-009.
- Handing the owner credential to the node in another way than its environment (FU-782-03): a program running as the node's user can read the vault anyway, so for agents this belongs to autobyteus-441.
- Other client kinds: peers, vault clients, memory sync sources.
- Releasing.

### Non-Goals

- Protecting a node from its owner's desktop credential.
- Hiding the names of folders: a phone may still see that a folder exists beside its own (AC-006).

### Preserved Behavior Boundary

UC-001, UC-005, UC-006, UC-007.

### Prerequisites

None.

### Review Authority

As the team's template: a blocking finding cites a REQ, AC or UC of this document; anything new is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A phone's credential may use only the GraphQL operations, REST routes and WebSocket routes on one list. Everything else is refused before it runs, also what is added later | UC-002, UC-003 | Critical | A check per operation is forgotten; a list is not | A central check over every root operation was tried on a small schema: aliases and fragments refused, no refused operation ran (`investigation-notes.md`, E-6) | Ryan 2026-12-23; Task items 1, 2 |
| REQ-002 | The list holds exactly what the phone page sends. A test fails when the page sends something not listed, or the list holds something the page does not send | UC-001, UC-002 | Critical | Protects the phone's screens and keeps the list small | The web already keeps an exact, checked list of the operations the phone sends or not (`demo/graphql`, E-2) | Ryan: "Normal phone use keeps working" (Task) |
| REQ-003 | With a phone's credential no file of the node's data folder can be read, listed or searched, except in the content folders (REQ-004). The real file decides: links, `..`, letter case and other names of the same folder do not get around it. A Docker node's data folder too | UC-004, UC-008 | Critical | The folder holds the vault, its root key and other secrets | Compared by the folder's own identity, all four ways were caught on macOS, about 0.03 ms per check (E-5) | Task item 3 |
| REQ-004 | The owner's content inside the data folder stays readable on the phone: default workspace, memory, projects and Tasks, skills, agents, teams, orgs, packages, media, attachments, received files, downloads, computers' work folders, internal and application workspaces | UC-005 | Critical | Closing everything would break the phone's default workspace | Folder list read from the code (E-4) | Told to Ryan 2026-12-23 |
| REQ-005 | With a phone's credential no file on the node can be written, created, moved, renamed or deleted through the node's API, except the phone's own uploads | UC-002, UC-004 | Critical | No phone screen does it | E-2, reason `fileEditing` | Task item 3 |
| REQ-006 | The desktop app works as before on every node | UC-007 | Critical | — | The owner's credential passes the check first | Task |
| REQ-008 | With a phone's credential no file of the system's process information, and none of the server packages folder of a Docker or WSL node, can be read, listed or searched | UC-009 | Critical | They can hold the node's owner credential and a copy of the vault | CR-001; the kernel names the file system of `/proc` (`statfs`), whatever path it is mounted on | CR-001 |
| REQ-007 | The node access model, its scenarios, the feature docs and the glossary say what holds, and what stays reachable with a phone | all | High | Done when | N/A | Task |

## Acceptance Criteria

| AC | REQ | UC | Trigger | Expected Outcome | Alternate Or Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001 | 002 | A phone's credential sends every GraphQL operation of the schema that is not listed (read from the schema, not typed by hand), also by alias, fragment and in one request with a listed one | Each is refused with `NODE_ROUTE_NOT_PERMITTED`; its code does not run | In a request that also holds a listed operation, the listed one may run and the whole answer may be empty (`data: null`); the phone page sends no such request | Server test over the real `/graphql` route |
| AC-002 | 001, 005 | 002 | On an isolated node with test keys: the IMP-14 and IMP-15 steps, the six runtime operations, and each file and skill write | Refused; keys, settings, accounts and files are unchanged; the test key reaches no other address | The same calls with the owner's credential work | E2E on a test-owned node; written first, failing on the base |
| AC-003 | 001 | 003 | A phone's credential on every registered REST route that is not listed | 403 `NODE_ROUTE_NOT_PERMITTED` | — | Server test over the registered routes |
| AC-004 | 002 | 001 | The list compared with what the web says the phone sends | Equal; a difference fails and names the operation | — | Test in the normal suites |
| AC-005 | 002 | 001 | Every phone screen used on an isolated node with a phone's credential: run list, new run, conversation with stop, model change and earlier history, Team and Org run, delegation card, files and search, Artifacts, Activity, background tasks, run settings, node desktop, applications (list, open one for the first time after a page load, configure), accounts (check, switch), dictation, uploads | Works; the phone page receives no `NODE_ROUTE_NOT_PERMITTED` and no `NODE_FILE_CLOSED_TO_PHONE` | — | Existing `tests/e2e/phone` cases, with the refusals counted on the phone's side (the node does not log a closed file) |
| AC-006 | 003 | 004 | A phone opens a data folder file through `/rest/node-files`, a workspace's content and static routes, `fileContent`, `folderChildren` and `searchFiles`; the workspace is the data folder, inside it, or above it; the path is direct, through a link, with `..`, with other letter case, or by another name of the folder | REST 403 and `fileContent`: code `NODE_FILE_CLOSED_TO_PHONE`; `folderChildren`: `{ "error": message }` with the same message and no entries; search returns none of its files; no path in the reply; no content in the log, and no line with the path except the node's existing request log (DEC-009) | A folder above the data folder still lists it by name | Server tests; letter case and the alias on macOS; the rest also on Linux |
| AC-007 | 003 | 004 | The same main paths on a Docker node | As AC-006 | — | A test-owned container from the branch's image; never Ryan's nodes |
| AC-008 | 004 | 005, 006 | A phone opens a file in each content folder, and one outside the data folder | The file | — | Server tests, one per folder; each path comes from the code that owns the folder, so a renamed folder fails the test |
| AC-009 | 006 | 007 | The owner's credential on every operation, route and file above | As before | — | Existing suites; the same tests with the owner |
| AC-011 | 008 | 009 | On Linux, a running node started with a launch credential as the desktop app does (a made-up one): a phone opens `/proc/self/environ`, `/proc/<pid>/environ` and a link to it through `/rest/node-files`, and through a workspace on `/proc/self` with the content and static routes, `fileContent`, `folderChildren`, `searchFiles` and the file stream. Also a file that is deleted but still open, at `/proc/<pid>/fd/<n>`, through a workspace on `/proc/<pid>` by the content route, the static route and `fileContent` | Refused as AC-006; the credential is in no reply. An ordinary file outside the data folder still opens | The owner still reads them | Server test on Linux in a test-owned container, failing first |
| AC-012 | 008 | 009 | On a Docker node, a phone opens a file in `/home/autobyteus/server-packages/data-copy/` | Refused as AC-006 | — | Test-owned container; the folder may be made by the test |
| AC-010 | 007 | all | Docs and `node-access-boundaries.test.ts` | NAS-86 is proven over REST and GraphQL and the test is green; "what stays reachable" names autobyteus-441 and autobyteus-310 | — | Test and review |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. No screen changes; a refused file shows the viewer's existing "could not be opened" message.

## Quality And Non-Functional Requirements

| ID | Related | Area | Requirement | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-003 | Privacy | A refusal never answers the path or contents of a file, and writes no log line of its own that holds them. The node's existing request log is unchanged: it writes its usual line for an answer of 400 or more, with the address the caller sent and never the content (DEC-009) | AC-006 |
| QR-002 | REQ-001 | Security | No new exploit detail or probe is pushed before the fix is on `personal`; no real key is read, printed or logged; Ryan's nodes are never probed | Every role |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`.

## External Contracts And Dependencies

None changed for others. The node's API and the phone page are one release (DESIGN.md rule 9).

## Supplemental Artifacts

The Task's evidence (`probe03-results.json`, IMP-14, IMP-15) stays in the Task's folder. `phone-credential-secrets.md` (a check in each of 28 methods, reviewed in ARCH-REV-005) is **replaced** by this package on Ryan's word; AR-008 falls away with it.

## Assumptions

None open.

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | A check in each operation, or one list | One list, closed by default. The forgotten check caused this problem; WebSockets already work this way | Ryan (2026-12-23) | Decided |
| DEC-002 | REST too | Yes. "One list of what a phone may do" is what Ryan was told; today a new REST route is open to phones. It also replaces two lists of owner actions by one of phone routes | Solution Designer | Decided |
| DEC-003 | Model routing and update checks ("keep working", Task) | What the phone has keeps working: the switch proposal in a conversation, and checking runtimes on the Accounts screen. Their settings (`setModelRouting*`, `setUpdateChecks*`, …) have no phone screen, so they are closed like the rest. This replaces AR-008's list | Solution Designer, Ryan informed | Decided |
| DEC-004 | Which files in the data folder stay open | Closed by default, content folders open. A list of secrets would miss the next one | Ryan (told 2026-12-23); the folder list by the Solution Designer | Decided |
| DEC-005 | A log or settings file an agent mentions no longer opens on the phone | Accept: rare, and the message is clear. The desktop opens it. The same holds for a file a runtime's own tool puts in its account folder: the sign-in files lie there too | Solution Designer | Decided |
| DEC-006 | Release, and whether the merge waits for it | The merge does not wait. Asked about it, Ryan said on 2026-12-23: "I don't think that's a problem right as you said that the only only people who use the phone … I scan them able to use a phone and there's always a unless somebody steal my phone". Only a paired phone can use the holes. Then, on the release, the same day: "So just release the beta." So: merge, then the next beta. **A stable release is not approved**; it needs his own yes | Ryan | Decided: merge and beta. Stable: open |
| DEC-007 | A phone can read the node's owner credential or a copy of the vault outside the data folder (CR-001) | Close both places in the same file rule. All of `/proc`, not only `environ`: nothing there is the owner's content, and child processes show their environment too. All of the server packages folder: it is AutoByteus's own. No phone screen opens either. A new way to hand over the credential alone would leave the other processes' environments readable | Solution Designer, Ryan informed | Decided |
| DEC-008 | Evidence for REQ-008, UC-009 on a WSL node (API/E2E's request; the Windows test PC is off) | Accept other evidence, no WSL run. (1) The four AC-011/012 tests pass on Linux containers of both node kinds (IMP-13) and fail before the fix (IMP-09). (2) The one thing that could differ on WSL is the file system type of `/proc`, and Microsoft's own kernel source says it is the same: `PROC_SUPER_MAGIC 0x9fa0` (`include/uapi/linux/magic.h`), set in `proc_fill_super` (`fs/proc/root.c`), branch `linux-msft-wsl-6.6.y`; the Windows test PC ran 6.6.87.2 of it (autobyteus-792, W-12). **Unproven:** the read on a running WSL node. If it were wrong, a phone could read the owner credential there, as in every version released today. Likelihood very low, so the ticket does not wait for the PC | Solution Designer, Ryan informed 2026-12-23 | Decided |
| DEC-009 | The node's request log writes its usual line for a refused file request, and the address in it holds the path (CR-003) | Leave the request log as it is; QR-001 and AC-006 are about the reply and what the refusal itself writes, as autobyteus-436 QR-001 said for the same route. The phone sent that path itself, and the line shows the owner what a lost phone tried to open. The node's own log file is closed to phones, but two copies of the server's output are not (AR-005): the desktop app's `~/.autobyteus/logs/app.log` and a Docker node's `/var/log/supervisor/autobyteus_server.log`. They hold addresses, never a file's content, and no log call that writes a credential was found. Removing it would need a new link between the log and the file rule, for nobody | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-002, UC-003 | AC-001, AC-002, AC-003 |
| REQ-002 | UC-001 | AC-004, AC-005 |
| REQ-003 | UC-004, UC-008 | AC-006, AC-007 |
| REQ-004 | UC-005 | AC-008 |
| REQ-005 | UC-002, UC-004 | AC-002 |
| REQ-006 | UC-007 | AC-009 |
| REQ-007 | all | AC-010 |
| REQ-008 | UC-009 | AC-011, AC-012 |

## What Stays Reachable With A Phone After This

For the docs (REQ-007) and for Ryan:

- **A run or application started from the phone** works as the node's user, so an agent can read or change any file, the vault included (autobyteus-441, autobyteus-310).
- **The node's desktop**, on a node that has one: the phone's desktop screen can also control it (autobyteus-441).
- **Files outside the data folder**, read-only (autobyteus-436), except AutoByteus's own (UC-009). Other programs' files are among them, for example an SSH key.
- **Copies of the server's output** outside the data folder: the desktop app's log and a Docker node's supervisor log (DEC-009).
- **Names, not contents:** in a workspace above the data folder, live file-change messages can name a file inside it.
- So a lost phone must still be removed in AutoByteus right away.

## Readiness Check

All content items: `Yes` (UI: `N/A`). Approval recorded: `Yes`. Ready for architecture design: `Yes`. Remaining blocker: none.
