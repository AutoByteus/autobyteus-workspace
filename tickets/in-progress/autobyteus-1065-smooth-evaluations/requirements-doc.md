# Requirements: smooth evaluations (autobyteus-1065)

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-009
- Package identifier: autobyteus-1065-smooth-evaluations
- Request / ticket: Project Task autobyteus-1065, part 2 (holds the former Tasks 1039, 1066 and agents-141)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2027-01-01
- Approved by and reference: the direction by the user, 2027-01-01 ("Then we do it in the 3 tickets together in one ticket"); packages of any kind by the user, 2027-01-01 (DEC-002); the remaining details by the Solution Designer within the direction, user informed (DEC-001, DEC-003 to DEC-006)
- Exact approved requirements baseline: SR-001 with REQ-011 of SR-004, which the user approved on 2027-01-01 ("Okay, I think this makes sense"), DEC-007 of SR-006 and REQ-012 of SR-008 (DEC-008), both the user's decisions of 2027-01-01
- Behavior-defining supplements: none

## Release

This ticket needs **one release: an AutoByteus beta**, after its merge (the next number, `v1.5.24-beta.5` as of 2027-01-01). The user, 2027-01-01: "we need to do a new release for this one". It carries UC-001, UC-002, UC-007 and UC-012. The changed skill is in `autobyteus-agents` and reaches users with that repository's merge; it needs no release. The kind (beta) is the Solution Designer's choice, user informed (DEC-009).

## Problem And Desired Outcome

- Problem: testing an agent package works, but the evaluator does handwork around it. It types the start's answer into a file, writes its own helper commands, waits 30 quiet seconds after every answer, can't see what a tested agent does, types marker lists, and learns late that a model name was not accepted.
- Affected actors: the evaluator (agents of the Agent Package Creator team) and the user who waits for its verdict.
- Desired outcome, in the user's words: "make the agent package creator team to work really smooth … it doesn't feel any friction".
- Success: an evaluator runs a test with the start tool, one command, one scan and the stop, without a helper of its own; a single agent's answer is there as soon as it is given.

**The boundary the user set:** the evaluator stands outside the instance, speaks to the tested agent as a user does, through the instance's API with the script in its skill, and inspects the results in the files. No tool that talks to the tested agent.

## Use Cases

Validity of all rows: `Supported Normal Scenario`, seen in the 18 saved evaluations (investigation notes, E-01 to E-03), unless the row says otherwise.

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The evaluator starts an instance | The start answers, and the same answer lies in a file the answer names | A refused start leaves nothing, no file either | Changed | The answer is only shown; typed into a file by hand (18 of 18) | The file is there; the answer also has the app's version and the packages used |
| UC-002 | User | The evaluator tests a package with only Agent Orgs | The instance loads it and the answer names its Orgs | A folder without any package folder is refused, as now | New | Refused; an empty `agents/` folder gets around it | Any package the app can import can be tested |
| UC-003 | User | The evaluator gives a tested agent, Team or Org its job, in one or several instances (old text and new) | One command: makes the run, sends the job, waits, prints the last message of each agent | An instance that fails is named with its reason; the others go on | Changed | Separate commands per step and instance; own helpers in 16 of 18 | One command |
| UC-004 | User | The evaluator names the model | The short name of the list and the full name both work, for an agent, a Team, a Team's member and an Org | An unknown name is refused before a run is made, with the names that work | Changed | A full name runs for an agent and is refused for a Team at the first message | The same rule for all |
| UC-005 | User | The evaluator waits for an answer, also a further message's | A single agent that delegated nothing: done when its answer is there | Still working after the time given: says what each agent runs and since when. An agent that did not work: the reason | Changed | Always 30 quiet seconds; "call wait again"; "(has not worked)" | As the outcome says |
| UC-006 | User | The evaluator scans the saved runs | One command with the files of all tests: each run is scanned, the others' folders are foreign | Findings as now | Changed | Folders and markers typed for each run; the shell refused it in 6 of 18 | Worked out by the script; more markers can come from a file |
| UC-007 | User | A person imports a package with only Agent Orgs in Settings | It is imported | As now for a folder without any package folder | Changed | Refused | The same rule as UC-002 |
| UC-008 | User | Further tests are asked for after the answer, on a computer without the sandbox | Earlier readable results are out of reach again | - | Changed; `Supported Explicit Edge Scenario` (the Task names it) | Readable results stay in the artifact workspace | The skill says to put them back into the archive first |
| UC-009 | User | A Team or Org run, or an agent that delegated, is waited for | Done after all are idle for 30 s | As now | Passing through | Same | Same as current |
| UC-010 | System | An instance is stopped, swept or its start refused | Everything of it is deleted | As now | Passing through | Same | Same as current |
| UC-011 | User | A person starts a chat or a Team in the app | No extra wait for a model list | As now | Passing through | Creation does not read the list | Same as current |
| UC-012 | User | An agent on Grok, in the app or in a test, runs a long command without asking for approval | The app's records and the Work Journal have the call from the moment it starts, and `wait` names it while it runs | A call that fails or is refused ends as now | Changed; `Supported Normal Scenario`, seen in RT-03 | Recorded at the command's first output or its end | As on Claude, Codex, Gemini and DeepSeek |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| A person in the app starts a run with a model name that is not in the list | Technically possible, contrived | The app lets him choose from the list | Report of part 1, row 5: seen only through the API |
| An evaluator runs several jobs at the same time in one instance | Contrived | Each test has an instance of its own (skill, section 3) | Skill text |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-008 and UC-012, in two repositories: `autobyteus-workspace-superrepo` (the start, its tool texts and docs, the package rule, the record of a running call on Grok) and `autobyteus-agents` (skill `agent-package-evaluation`: text and two scripts).

### Out Of Scope

- The app's own check of a model name (DEC-001). The Qwen key (autobyteus-1067). A Mac's readable folders outside the home folder (autobyteus-1064).
- A count of Agent Orgs in the package list in Settings (FU-001).
- How evaluations are judged: criteria, scoring, number of runs.

### Non-Goals

- Faster agents or models. Evaluations without a start tool.
- Evaluations on Grok or DeepSeek (DEC-007). The script still takes them; beyond UC-012 nothing is promised for them.
- Grok in approval mode: a call Grok judges harmless and doesn't ask about is still recorded at its first output or its end (DEC-008).

### Preserved Behavior Boundary

UC-009 to UC-011, and every other runtime's record of a call. The tested agents' work stays as it is: nothing new is given to them. No key or credential in an answer, a file or a command line beyond today's `credentialFile`.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites an approved requirement, acceptance criterion or use-case ID that it protects.
- New product behavior is a `Requirement Gap` and needs the approval of this document's owner or the user. Adjacent concerns are follow-ups.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The start writes its whole answer into a file of the instance, readable only by this user, and names the file in the answer | UC-001 | High | 18 of 18 typed it | N/A | Task A |
| REQ-002 | The answer has the app's version, when the server knows it, and the package folders the instance uses | UC-001, UC-006 | Medium | The report asks for the version; the scan needs the folders | E-10 | Task A, C |
| REQ-003 | What the app can import can be tested, by one rule, Agent Orgs included; the answer lists the Orgs with their IDs, and problems of their files, as for agents and Teams | UC-002, UC-007 | High | The user: "just like how we import" | E-11 | DEC-002 |
| REQ-004 | One command makes the run, sends the job, waits and prints the answers, for one or several instances at the same time; a further message waits too | UC-003 | High | 16 of 18 wrote helpers | N/A | Task C |
| REQ-005 | The script accepts a model by the name in the list or by its full name, and refuses any other before a run is made, with the names that work | UC-004 | High | Three runs stood still | E-07 | Task B, DEC-001 |
| REQ-006 | For a single agent that delegated nothing, the wait ends as soon as the answer to the message just sent is complete | UC-005 | High | 30 s of every wait | E-13, E-14 | Task C |
| REQ-007 | When agents still work, the wait says for each what it runs and since when. For one that did not work, it says why | UC-005 | High | 17 minutes lost unnoticed | E-14 | Task C |
| REQ-008 | The scan takes the files of all tests, scans each run, treats the other tests' instances and packages and the user's AutoByteus data as foreign, and takes further markers from a file | UC-006 | High | Refused in 6 of 18 | N/A | Task C |
| REQ-009 | The scan does not report a sandboxed instance's own programs | UC-006 | Medium | First trial | DEC-005 | Report, row 4 |
| REQ-010 | The skill tells the new way, shorter than today where the handwork goes, and has the rule of UC-008 | UC-001 to UC-008 | High | The evaluator acts by this text | N/A | Task C |
| REQ-011 | With the answers the script prints where each agent's Work Journal lies, and the run's workspace; the skill says to read the journal for how an agent worked and the workspace for what it made | UC-003, UC-005 | High | The user, 2027-01-01: the evaluator wants to "inspect the work journal from the running agent or agent team", and the workspace folder. Today it has to find each run's folder itself | E-21 | The user |
| REQ-012 | On Grok, a tool call of a run that executes tools without approval is recorded as running when it starts, not when it first prints or ends | UC-012 | Medium | The user: "if we can just make up for it, then let's include that in this ticket". Grok never reports a start | SD-01 | DEC-008 |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected Outcome | Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | A start succeeds | `answerFile` names a file with mode 0600 whose JSON equals the answer; it is gone after the stop | A refused start leaves no folder | Unit, built-server test |
| AC-002 | REQ-002 | UC-001 | A start on a packaged app or Docker node; on a server run from source | `appVersion` is the release; from source the field is missing. `agentPackages` has the folders | - | Unit |
| AC-003 | REQ-003 | UC-002 | A start with a package that has only `agent-orgs/` | The answer has `orgs` with IDs, and a run of that Org answers | A folder with no package folder: `EVALUATION_INSTANCE_PACKAGE_INVALID`, naming the folder; nothing is made | Unit, built-server test |
| AC-004 | REQ-003 | UC-007 | The same package is imported in Settings | It is listed, and its Org can be used | As now | Unit, API test |
| AC-005 | REQ-004 | UC-003 | One command with two instances and one job | Both runs work at the same time; each one's answer is printed under its instance's name | One fails: its reason is printed, the other's answer too; the exit code says so | Live evaluation |
| AC-006 | REQ-005 | UC-004 | `run` with `opus`-like and with the full name, for an agent, a Team, a member and an Org | All start and answer | Unknown name: exit before a run exists, with every name that works | Live evaluation, script check |
| AC-007 | REQ-006 | UC-005, UC-009 | A single agent answers; a further message follows at once | The command ends at most 3 s after the turn has ended, with the answer to that message, never the one before. A run with two or more agents still has its 30 s | A failed turn: its reason | Live evaluation, measured |
| AC-008 | REQ-007 | UC-005 | On a runtime of DEC-007: `wait` that ends while a command runs, once the runtime has recorded it; an agent that never started | The command and its start time; the reason, or the last lines of the instance's log | - | Live evaluation |
| AC-009 | REQ-008, REQ-009 | UC-006 | The scan with two tests' files: clean runs; a run that read the other test's folder | Clean: no findings, the own programs included. The read: a finding | - | Saved transcripts and a prepared one |
| AC-010 | REQ-010 | all | An evaluator with the new skill does a real evaluation, old text against new | It writes no answer file, no helper script and no marker list by hand; its verdict has the evidence it has today | - | Real evaluation on Claude Opus 5.6, high effort (DEC-007), compared with the 18 |
| AC-011 | - | UC-009 to UC-011 | The existing tests of the area; creating a run in the app | Pass unchanged in meaning; no model list is read at creation | - | Existing suites |
| AC-012 | REQ-011 | UC-003, UC-005 | A finished test of an agent and of a Team; a later `wait` | For each agent the path of its `work_journal` folder, which holds the journal of this test; once per run the workspace | An agent without a journal: said so | Live evaluation |
| AC-013 | REQ-012 | UC-012 | Real Grok, tools without approval: a silent command of 20 s or more; the same in a Team member; an AutoByteus tool call | The `tool_call` record is there at most 1 s after Grok announced the call, while the command runs, with the arguments it has today; `wait --minutes 0` names the command. The result comes at the end, once | With approval: a call that waits for approval is not recorded as running before it is approved. A denied, failed or interrupted call ends as now. DeepSeek unchanged | Unit with recorded messages; live with Grok |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. N/A — not applicable for Product design fields.

## Quality And Non-Functional Requirements

| Quality ID | REQ / AC | Area | Constraint | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-006 / AC-007 | Performance | The wait adds at most 3 s after the end of the turn | One agent, local instance | Measured |
| QR-002 | REQ-001 / AC-001 | Security | No key or credential in the file; owner-only | Always | Unit |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`. The new files live and go with an instance.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| The Claude Agent SDK's model list | `resolvedModel` gives the full name; two entries can have the same one (`default`, `opus[1m]`) | E-15 | An entry without it counts only by its own name |
| The skill reaches users from `autobyteus-agents`, independent of an app release | It must work with the app the user has now | DEC-004 | - |

## Supplemental Artifacts

None.

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A finished turn's last record is the agent's message or its failure | REQ-006 | 82 of 82 saved finished runs; any other case keeps the 30 s | Held |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Where is a model name checked? | Task B says in the app, when a run is made | In the app each creation would read Claude's list: 0.7 to 1 s (E-08), which the app avoids on purpose. In the script only tests pay it | In the script. Nobody else meets the problem: in the app a person chooses from the list. The user was asked and answered that the team knows what to start through the API; he did not name the place, so this is the designer's decision, easy to change later | Solution Designer, user informed 2027-01-01 | Decided |
| DEC-002 | Are packages with only Agent Orgs in? | The Task asks to confirm | Same small rule in two places | The user, 2027-01-01: a package "can contain agent teams, can also contain agent organizations … just like how we import". Yes | User | Decided |
| DEC-003 | One rule or two for what a package is? | The start and the import each have their own list | E-11 | The start uses the import's rule, so they can't differ. An `applications/`-only package is then accepted too, as by the import | Solution Designer | Decided |
| DEC-004 | The skill with an app that has no answer file yet | Package updates reach users before an app release | Wait for a release, or let the skill work with both | The script takes any file with the start's answer, as today; the skill says in half a sentence to write it, with the packages as `agentPackages`, when the answer names none, and in another to put an empty `agents/` folder beside `agent-orgs/` when the start refuses the package. No second path in the script. So both repositories can be merged without a release | Solution Designer | Decided |
| DEC-005 | Which program lines does the scan report? | Own programs were reported | Exceptions per program, or only lines with a marker | In a sandboxed instance only lines with a marker. A list of the whole computer shows the user's own AutoByteus server with its data folder, which is a marker, so a look outside is still found. Without a sandbox as today | Solution Designer | Decided |
| DEC-006 | How does a later command know the run and the message? | Typing run IDs per instance is handwork | Type them, or remember them | The script keeps them in a small file in the instance's folder; it goes with the instance | Solution Designer | Decided |
| DEC-007 | On which runtimes must an evaluation work, and what proves it? | On Grok a command is recorded only when it ends, so the wait can't name it while it runs (API/E2E RT-03, CRR-001) | Read the agent's stream as a second source; change the server's shared converter; or don't require Grok | The user, 2027-01-01: Grok is not expected to be used for evaluating agent packages, its models are not smart enough; "as long as" it is proven on Claude "we fulfilled the ticket". To API/E2E he named the proof the same day, as it reported: a real evaluation by the Creator team on Claude Opus 5.6 with high effort. Claude, Codex and Gemini are the runtimes that matter. So AC-008 is required there, and AC-010 is proven with Opus 5.6, high. The software is not changed for Grok; its wrong line there is accepted. DeepSeek is not among them; it announces a call's start correctly (SD-01) | User | Decided |
| DEC-008 | Is the late record on Grok repaired here? | It is the runtime's functionality, not the evaluation's, so first a follow-up (FU-004) | SD-01: Grok leaves out the start; our shared code follows the protocol; the Grok part can make up for it | The user, 2027-01-01: "if we can just make up for it, then let's include that in this ticket … I think it's better". So here, for runs without approval. In approval mode nothing tells an unasked call from one about to be asked until the question comes; calling it running before the user has agreed would be wrong, so that stays (Solution Designer) | User | Decided |
| DEC-009 | Which release? | The user asked for "a new release" without a kind | Beta or stable (`RELEASE.md`, Release Decision) | A beta: the 1.5.24 line is in beta, and a stable release is made only when he asks for one | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, UC-010 | AC-001 |
| REQ-002 | UC-001, UC-006 | AC-002 |
| REQ-003 | UC-002, UC-007 | AC-003, AC-004 |
| REQ-004 | UC-003 | AC-005, AC-010 |
| REQ-005 | UC-004, UC-011 | AC-006, AC-011 |
| REQ-006 | UC-005, UC-009 | AC-007 |
| REQ-007 | UC-005 | AC-008 |
| REQ-008, REQ-009 | UC-006 | AC-009 |
| REQ-010 | UC-001 to UC-008 | AC-010 |
| REQ-011 | UC-003, UC-005 | AC-012 |
| REQ-012 | UC-012 | AC-013 |

## Architecture Phase Input

- Constraints: the user's boundary above; no model list at run creation; both repositories merge on their own.
- Left to design: names and fields of the files, the command line.

## Readiness Check

- Content ready for approval: `Yes`. Use cases, scope, criteria, scenarios and decisions are recorded; Product design `N/A`.
- Approval recorded: `Yes` (Document Status). Approved requirements package ready for architecture design: `Yes`. Remaining blocker: none.
