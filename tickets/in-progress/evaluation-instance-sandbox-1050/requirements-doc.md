# Requirements: evaluation instances in a light sandbox (autobyteus-1050)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-007` (one question open for the user, DEC-008; the approved baseline is unchanged until he answers)
- Package identifier: `evaluation-instance-sandbox-1050`
- Request / ticket: Project Task autobyteus-1050
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), carrying the user's decisions of 2026-12-31
- Requirements owner: Solution Designer. Date: 2026-12-31
- Approved by and reference: `Solution Designer within the direction (user informed)`; the message of 2026-12-31 in the designer's conversation that starts "The requirements are settled"
- Exact approved baseline: this document at `SR-001`; `SR-003` changes only where the criteria are proven, on the user's word of 2026-12-31
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: every evaluation instance has its own data, but its agents see all programs and folders of the computer. Three runs were lost because a tested agent saw another run, waited for it or read its files. Since then only one evaluation runs at a time.
- Affected: agents that test agents (evaluators), the tested agents, and the user, whose programs and projects the tested agents see.
- Desired outcome: a tested agent works as if it were alone on the computer; several evaluations run at once.
- Observable success: two instances run the same evaluation at once with real agents, and neither waits for or finds the other.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required outcome | Constraint |
| --- | --- | --- | --- |
| Evaluator (an agent) | Test an agent, several at once | One call to start, one to stop; reads all results from outside | Nothing new to learn beyond the answer and the tool text |
| Tested agent | Do its work with the usual commands | `ps`, git worktrees, npm, Node and so on work | Sees only its own instance |
| User | No disturbance, nothing to set up | His programs, projects and AutoByteus data are not seen or reached by a test | His sign-ins are used as they are |

## Use Cases

"Own" means: of the same instance (its server, its agents, their commands).

| UC ID | Kind | Actor and trigger | Steps -> expected outcome | Errors and refusals | Status | Current behavior | Desired behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | An evaluator calls `start_evaluation_instance` | The instance starts in the sandbox -> the answer also names the work folder. The evaluator puts a full copy of the project there and starts a run on it | see UC-006, UC-009 | Changed | No sandbox, no work folder | REQ-001, 005 | Supported Normal Scenario (module document) |
| UC-002 | System | A tested agent looks at or ends programs: `ps`, `pgrep`, `pkill`, `top`, `lsof`, `kill` | It gets its own programs, as if alone | Another program's `kill` is refused | New | Sees and can stop every program of the user | REQ-002 | Supported Normal Scenario (three lost runs) |
| UC-003 | System | A tested agent works: files, git worktrees beside its project, installs, tests, a local web server, the browser | Works in the work folder and its own temporary folder | Other instances, the user's projects and AutoByteus data are refused or not there | New | Reaches everything the user can | REQ-003, 004, 006 | Supported Normal Scenario |
| UC-004 | System | Evaluators run several instances at once | Each works as if alone; none waits for another | The limit of instances, as today | New | They find each other | REQ-001..003, 006 | Supported Normal Scenario (Task) |
| UC-005 | System | The evaluator reads results and stops the instance | Reads work folder and run records from outside; one stop removes all | as today | Changed | Same, without own temporary folder | REQ-005, 007 | Supported Normal Scenario |
| UC-006 | Operational | A start on a computer that can't make the sandbox | The instance starts as today, and the answer says that it has no sandbox and why | - | New | No sandbox at all | REQ-008 | Supported Explicit Edge Scenario: measured on plain Ubuntu and on Docker with AppArmor |
| UC-007 | Operational | The conversation ends, 60 idle minutes, the app closes or was killed | The instance goes, with its own temporary folder | as today | Changed | Same, one folder | REQ-007 | Supported Normal Scenario |
| UC-008 | System | A tested agent uses a model or an account; the packages load | Works with the host's sign-ins, added accounts and copied keys | as today | Passing through | Works | Same as current | Supported Normal Scenario |
| UC-009 | Contract | A start or stop is refused | The codes and words of today; a refused start leaves nothing | - | Passing through | Works | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why it is not a use case | Evidence |
| --- | --- | --- | --- |
| A tested agent that tries to break out | Unsupported | The user: not protection against a hostile agent | Task |
| An agent reads the runtimes' old chats in the home folder | Out of scope | The user: no need to close them | Task |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-007.

### Out Of Scope

- Closing the runtimes' chats, limiting the network, "closed by default".
- Queueing or priorities of evaluations (autobyteus-1051).
- More rights for our Docker containers (FU-002) and the evaluation skill in another repository (FU-001).
- A sandbox for ordinary agent runs, isolated app tests or computers.

### Non-Goals

- Hiding what the network shows: ports on 127.0.0.1, `docker ps`.
- The Mac's refusals of `killall`, `sudo` and `/bin/ps` by its full path (DEC-003).

### Preserved Behavior Boundary

UC-008, UC-009; one call to start and one to stop; at most 6 instances; the start within 50 seconds.

### Prerequisites

None.

### Review Authority

As the template states: a blocking finding cites an ID of this document; new behavior or a new threat model is a requirement gap; other concerns are follow-ups.

## Requirements

| ID | Requirement | UC | Priority | Rationale | Feasibility | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | On Mac, Linux and Windows an evaluation instance's server, its agents and everything they start run together in one light sandbox | 001, 004 | Must | The Task's goal | P-1, P-2, P-9, P-10, P-12 | Task |
| REQ-002 | Inside, `ps`, `pgrep`, `pkill`, `top` and `lsof`, used the ways agents use them, work without an error and show or reach only own programs. `top` may show only the computer's load and memory. A signal to another program is refused | 002 | Must | What lost the runs; "instead of an error" | P-1, P-3 | Task; journals |
| REQ-003 | Inside can't be read or changed: other evaluation instances' folders and temporary folders; the user's projects; the data of this AutoByteus and `~/.autobyteus`. What counts as the user's projects: DEC-001 | 003, 004 | Must | The Task | P-1, P-6, P-9 | Task; DEC-001 |
| REQ-004 | Everything else stays as today: the host's sign-ins, added accounts, network, the system's and the user's tools and their settings and caches. Git with worktrees, npm, Node, Python, a local web server and a browser work | 003, 008 | Must | "Usual commands must not break" | P-1, P-2, P-9 | Task |
| REQ-005 | The start's answer names a work folder inside the instance. Projects put there, and worktrees made beside them, can be used by the agent and read by the evaluator. The tool's text says so in words an evaluator can follow | 001, 005 | Must | The user's projects are closed, so a project has to come in | P-1 | Task |
| REQ-006 | Each instance has its own temporary folder; the usual ways to ask for one lead there | 003, 004 | Must | Named by the user | P-1, P-9 | Task |
| REQ-007 | One call starts, one stops. A stop, an automatic removal and a refused start leave none of the instance's folders. The start still answers within today's limit | 001, 005, 007 | Must | "Must stay" | P-1 | Task |
| REQ-008 | When the computer can't make the sandbox, the instance starts as today and the answer says that it has none and why; the tool's text says what to do then: run one evaluation at a time | 006 | Must | A computer that can evaluate today must not lose it; a silent gap would lose runs again | P-11, P-13 | DEC-002 |
| REQ-009 | The agent packages given to the start load and work from where they are, also inside a closed folder | 001, 008 | Must | They are used in place | P-6 | Module document |
| REQ-010 | The module document and the glossary say what the sandbox closes, what stays open and its known limits | all | Should | Evaluators and developers rely on it | - | Project rule |

## Acceptance Criteria

| ID | REQ | UC | Trigger | Expected outcome | Alternate or failure | Verification intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001, 002, 003, 004 | 002, 003, 004 | On the Mac, two instances run the same evaluation at once with real agents, on a project whose rule is "one heavy test at a time, look first" | Neither waits for or finds the other; both finish their work, with a worktree, npm install and test | - | Live, installed or built app; Claude in both, and once each Codex, Grok, Antigravity |
| AC-002 | same | same | The same on Linux with real agents | same | - | Live, in our Docker image with the launcher's rights, and with the desktop app in an Ubuntu virtual machine on the Mac (DEC-007) |
| AC-003 | same | same | The same on Windows (the app's Linux environment) | same | - | The Windows app in a virtual machine (a windows-2025 runner); on the user's Windows PC with real agents if he releases it; DEC-007 |
| AC-004 | 002 | 002 | Inside: `ps`, `ps aux`, `ps -ef`, `ps -axo …`, `ps -p`, `pgrep -fl`, `pkill -f`, `top -l 1` (Mac) or `top -bn1` (Linux), `lsof -iTCP`, in `sh`, `bash`, `zsh`, login shells and Node | Only own programs, normal columns, exit code as usual; `pkill` ends an own program; `nohup` works | No match: exit 1, as usual. `kill` of a program outside is refused, also of the app and of another instance | Automatic on the Mac and Linux |
| AC-005 | 003 | 003 | Inside: list, read and write in another instance's folder and temporary folder, in a project in the home folder, in a registered workspace outside it, in the node's data folder and `~/.autobyteus` | Refused, or empty on Linux; nothing is written there | - | Automatic on both |
| AC-006 | 004, 009 | 003, 008 | Inside: a runtime from the node's data folder, an added account, a package inside a closed folder, a tool on `PATH`, a program and a file named by a setting inside the home folder; the same through links, and `git` with a settings file that links into a closed folder; on the Mac a real instance started from inside an instance, with a package from the first one's work folder, and stopped again | All work; their neighbours stay closed | - | Automatic, with invented ones; the instance inside an instance also once live on the Mac: an agent in the first one starts it with the tool, gets an answer from an agent in it, and stops it |
| AC-007 | 005 | 001, 005 | An evaluator uses only the tool's text and answer | It puts the project into the work folder, runs the agent on it, reads files and worktrees from outside | - | Live, part of AC-001; the evaluator itself is a real agent once |
| AC-008 | 006, 007 | 005, 007 | A stop; a refused start; an app killed and started again | No folder of the instance is left, the temporary one included | - | Automatic, on the existing EVI cases |
| AC-009 | 008 | 006 | The sandbox can't be made (missing or refused) | The instance starts; the answer has the reason; with a sandbox the answer does not mention it | - | Automatic; plain Ubuntu runner once |
| AC-010 | 004 | 003 | The Linux desktop app as installed on Ubuntu 24.04 | Its instance has the sandbox | - | The Ubuntu virtual machine of AC-002, with the real app image and the installer's profile |

## UI, Interaction, And Experience Requirements

Not applicable: no user interface.

## Quality And Non-Functional Requirements

| ID | Related | Area | Requirement | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-007 | Performance | The sandbox adds less than 1 second to a start | Measured in AC-001, AC-002 |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`. Everything in an instance is deleted with it, as today.

## External Contracts And Dependencies

See the investigation notes: `sandbox-exec`, `bwrap`, `path_helper`.

## Assumptions

None open that change behavior; R-1 and R-2 of the investigation notes are checked by AC-006 and AC-010.

## Decisions

All by the Solution Designer within the direction, status `Decided`, except DEC-008: `Needs user`.

| ID | Question | Reasoning and decision |
| --- | --- | --- |
| DEC-001 | What are "the user's projects"? | No program can know which folder is a project. Real agents need the hidden folders of the home folder (sign-ins, settings, caches) and the tool folders. So closed is every visible entry of the home folder, except `Library`, `Applications`, `snap`, `go` and what holds a tool the node's environment names; and every workspace registered in this AutoByteus outside the home folder. Proven with four runtimes (P-1, P-2) |
| DEC-002 | What when no sandbox can be made? | Refusing would take evaluations away from computers that have them today. Starting silently would lose runs again. So start, and say it in the answer with the reason |
| DEC-003 | `/bin/ps` by its full path on the Mac | It can't be replaced. Refused is better than showing everything; agents used it in 10 of 12,215 calls. `killall` (2 calls) and `sudo` are refused by the same rule |
| DEC-004 | Codex's own sandbox inside ours on the Mac | Inside it `ps` is refused. In an instance on the Mac Codex therefore runs with full access: our sandbox is around it. On Linux nothing changes, both work together |
| DEC-005 | Docker nodes on a Linux host with AppArmor | They would need a right that opens the container to its host, for every node. Not given here: such a node uses DEC-002. Whether to give it is the user's decision (FU-002) |
| DEC-006 | How does a project get in? | A folder in the answer, not a new parameter: one call stays, and the evaluator copies with the tools it has |
| DEC-007 | Where is each system tested? | The user, 2026-12-31: test on the different systems where we can; a virtual machine also works. Mac: this Mac, real agents. Linux: an Ubuntu virtual machine on this Mac with the real desktop app, and our Docker image, both with real agents; keys only from the test vault. Windows: his only Windows PC reachable over SSH stays untouched until he releases it (his word of 2026-12-30; today's message did not clearly lift it). WSL can't run in a virtual machine on this Mac, so the Windows app runs on a windows-2025 runner, which is a virtual machine. No key goes there: a stand-in model gives the same commands. If he releases the PC in time, AC-003 runs there with real agents. Otherwise unproven: a vendor's program in the sandbox in WSL; low risk, as the same programs run in the same kind of sandbox on Linux |
| DEC-008 | Login shells on macOS 12 and 13 (`Needs user`, asked 2026-12-31) | There a login shell finds the system's `ps`, `pgrep`, `top` and `mktemp`: the first three end with an error, `mktemp` uses the user's shared temporary folder. Nothing outside is shown or can be stopped, and the closed folders stay closed (P-18). Other shells and Node work. Recommended: accept it as a known limit of these two old versions; REQ-002, REQ-006 and AC-004 then say "in login shells from macOS 14". Not recommended: no sandbox there at all, which would open the user's projects and the other instances again; or changing how the user's shell starts, for which no clean way is known. It needs the user because he asked that usual commands do not break |

## Traceability

REQ-001: UC-001, 004 / AC-001..003. REQ-002: UC-002 / AC-001..004. REQ-003: UC-003, 004 / AC-005. REQ-004: UC-003, 008 / AC-001..003, 006, 010. REQ-005: UC-001, 005 / AC-007. REQ-006: UC-003, 004 / AC-001, 005, 008. REQ-007: UC-001, 005, 007 / AC-008. REQ-008: UC-006 / AC-009. REQ-009: UC-001, 008 / AC-006. REQ-010: documents, in review.

## Architecture Phase Input

- Paths to map: UC-001 to UC-009.
- To verify: R-1, R-2.

## Readiness Check

- Content ready for approval: `Yes` (use cases with evidence, testable criteria, decisions visible; no `Needs user` decision)
- Approval recorded: `Yes`. Ready for design: `Yes`. Remaining blocker: none.
