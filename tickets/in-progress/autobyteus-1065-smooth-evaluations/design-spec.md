# Design Spec: smooth evaluations (autobyteus-1065)

## Solution And Approval Basis

- Current solution revision ID: SR-008; requirements baseline SR-001 with REQ-011 and REQ-012, approved as its Document Status says
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (evidence E-01 to E-20)
- Authorities read, 2027-01-01: `references/design-principles.md`; the repository's `DESIGN.md` (rules 1, 5, 8, 9, 11, 13 apply); `autobyteus-agents/AGENTS.md`
- Conflicts with project principles: none

Paths: `S/` is `autobyteus-server-ts/` in the superrepo worktree, `K/` is `agents/agent-package-creator/skills/agent-package-evaluation/` in the agents worktree.

## Current-State Read

`EvaluationInstances.start` (`S/src/evaluation-instances/evaluation-instances.ts`) checks the packages, makes the folder, starts the server, fills it and returns `StartedEvaluationInstance`, which both tool forms pass on as it is. The evaluator types that answer into a file, because `K/scripts/instance.mjs` reads one. `instance.mjs` has one command per step; `wait` polls every 5 s and wants 30 idle seconds for every kind of run. `scan-transcript.mjs` gets each folder and marker as an argument. The owners are right; the handwork comes from what they don't hand over.

Grok (UC-012): `AcpSessionUpdateConverter.applyToolCall` reports a call as started when its status is `in_progress` or terminal, as the protocol says. Grok announces a call in two messages at once, both without a status, runs it about 0.1 s later and sends `in_progress` only with output (SD-01). The converter is shared with DeepSeek, which sends `in_progress` at once.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`: five source files of one server area and the package rule, one skill with two scripts; for REQ-012 four source files of the ACP runtimes, a few lines each.
- Architectural risk: `Low`: optional fields added to an answer whose only program reader is the changed script; no stored data, route, GraphQL type, security boundary or lifecycle changes. The new file holds no secret, has mode 0600 and goes with the folder that is deleted today. The import accepts one more folder name that definition loading already reads (E-18).
  REQ-012 is Low too: an existing event comes earlier, only for Grok and only without approval. Its readers (records, app, file changes, application streams) get that order from the other runtimes today, also an approval after the start (Claude). Nothing stored changes its shape.
- Escalation trigger: a change of the shared converter for a profile that doesn't ask for it; a need for a new server API, a change of run creation or of the WebSocket protocol, or any key in the new file.

## Architecture Investigation Evidence

In the notes; decisions rest on E-04 (file name taken), E-07 and E-15 (full names), E-08 (cost of the list), E-13 and E-14 (records), E-16 (version), E-17 and E-18 (Orgs), E-19 (crash on a refusal).

## Intended Change

The start hands over its answer as a file with all a script needs. The script does a whole test with one command and knows by itself the run, the message, the model names and the foreign folders.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-008, UC-012; the files under Target Mapping.
- Derived consumers: of `StartedEvaluationInstance`: the tool contract's text and docs (updated), both tool forms (pass it on unchanged), the script (reads the new fields).
- Deliberately left alone: run creation and its model checks in the app (DEC-001); the sandbox; keys; the package summary's counts (FU-001); `wait`'s rule for more than one agent; both scripts for UC-012 (they read the record); the protocol's default for a missing status; Grok in approval mode (DEC-008).
- Follow-ups: FU-001, FU-002.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | tool -> `startEvaluationInstance` -> `EvaluationInstances.start` -> `bringUp` -> answer | the same; `bringUp` writes the answer with `EvaluationInstanceFolder.writeAnswer` before it returns it | DS-001 |
| UC-002 | New | refused in `checkedPackages` | `checkedPackages` -> `validatePackageRoot` -> import -> `definitions` lists Orgs | DS-001 |
| UC-003, UC-004 | Changed | `models`, `run`, `say`, `wait` by hand for each instance | `run --text`: model name -> create -> send -> wait -> print, for each `--instance` at the same time | DS-002 |
| UC-005, UC-009 | Changed / passing | `wait`: 5 s polls, 30 s idle | `wait` and every sent message use the same finish rule | DS-003 |
| UC-006 | Changed | FOLDER, `--allow`, `--marker` typed | the answer files of all tests | DS-004 |
| UC-007 | Changed | `validatePackageRoot` refuses | accepts `agent-orgs` | DS-005 |
| UC-008 | Changed | - | a rule in `K/SKILL.md`, section 5 | - |
| UC-012 | Changed | Grok's message -> `AcpAgentSession` -> converter: no start until `in_progress` -> record at the first output or the end | the same path; the converter reports the start at the first update after the announcement -> record | DS-006 |
| UC-010, UC-011 | Passing | `remove()` deletes the folder; creation reads no list | unchanged | DS-001 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: `Yes`, one small: `Duplicated Policy`. `checkedPackages` has its own list of package folders beside `validatePackageRoot`.
- Triggers: Data contract (below); Repeated coordination (the package rule: one owner now); Shared-structure tightness (answer: each field has a reader). Ruled out: persisted data, hidden dependency (the version is passed in), split sequence (the script drives each test itself).
- Deliberate deviations: None.
- Refactor needed now: `Yes`, only that list, which goes.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Shown to the user: the outcome in the message of 2027-01-01; no field needs his decision.

| Record | Where | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Start's answer (`StartedEvaluationInstance`) | Tool answer, and the same JSON in `<instance folder>/answer.json`, 0600 | `answerFile` (new) | The path of that file | `EvaluationInstances.bringUp` | The evaluator, as `--instance` |
| | | `appVersion` (new, optional) | The app's release; missing for a server run from source | `bringUp`, from a value the composition gives | The evaluator, for the report; printed by `run` |
| | | `agentPackages` (new) | The package folders in use, as absolute paths | `bringUp` | `scan-transcript.mjs` |
| | | `orgs` (new) | As `agents` and `teams`: `id`, `name`, `loadIssue?` | `fillInstance` | The evaluator, as `--org` |
| | | all others | unchanged | | |
| The test's state | `<instance folder>/test-run.json` | `run` | The ID of the run `instance.mjs` made last | `instance.mjs` `run` | `say`, `wait` without `--run` |
| | | `workspace` | The workspace the run was given, as an absolute path | `instance.mjs` `run` | `say`, `wait`, to print it |
| | | `messageId` | The ID of the message sent last; missing before the first | `instance.mjs`, before it sends | the finish rule |

- Identities: an answer belongs to one instance (`instanceId`); the state to one instance and its last run. The instance's folder is the folder of `credentialFile`.
- Lifecycle: `answer.json` is written once, when the instance is ready, and goes with the folder. An empty `orgs` is left out of the tool's answer by the tool result rule, as `teams` is; in the file it is `[]`, so a script reads `?? []`.

Example of the file:

```json
{ "instanceId": "ei_0123456789", "address": "http://127.0.0.1:53123",
  "answerFile": "/private/var/…/autobyteus-evaluation-srv_x-ei_0123456789/answer.json",
  "appVersion": "1.5.24-beta.3", "agentPackages": ["/Users/Shared/test-1/new"],
  "credentialFile": "…/credential", "nodeJsProgram": "…/node", "memoryFolder": "…/server-data/memory", "workFolder": "…/work",
  "agents": [], "teams": [], "orgs": [{ "id": "writing-org", "name": "Writing Org" }] }
```

`test-run.json`: `{ "run": "writer_ab12…", "workspace": "…/work/shop", "messageId": "user-1767290000000" }`

### Data Contract Validation

| UC | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Start; refused start | - | `answer.json` last, after the last check | Yes; a refusal removes the folder |
| UC-002 | Start a run of the Org | `orgs[].id` | - | Yes (E-17) |
| UC-003 | `run --text`, two instances | address, credential file, work folder | each instance's own state | Yes |
| UC-005 | `wait` in a later call; a message sent right before | `run`, `messageId` | - | Yes; the ID tells the new answer from the one before |
| UC-006 | Scan two tests | memory folder, folder of `credentialFile`, `agentPackages`, `instanceId` | - | Yes; `agentPackages` was added for it |

- Checks run: E-13 to E-17.

## Persisted Data / State Transition Decision

`Not Affected`: both files live in an instance's folder, and an instance never outlives its app's run.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached At | Start | End | Governing Owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, 002, 010 | - | The evaluator's tool call | The answer, shown and in the file | `EvaluationInstances` | Hands over what a test needs |
| DS-002 | Primary | UC-003, 004 | - | `run --text` | Each agent's last message | `instance.mjs` | The one command |
| DS-003 | Bounded local | UC-005, 009 | DS-002 at "wait" | A sent message, or `wait` | Finished, or what still runs | `instance.mjs`, function `untilFinished` | One finish rule |
| DS-004 | Primary | UC-006 | - | The scan command | Findings per test | `scan-transcript.mjs` | Validity of a run |
| DS-006 | Primary | UC-012 | - | Grok's tool messages | The `tool_call` record and the card | `AcpSessionUpdateConverter` | The start of a call |
| DS-005 | Primary | UC-007 | - | Import in Settings | The Org is listed | `AgentPackageService` | One package rule |

## Primary Execution Spine(s)

- DS-001: `tool call -> EvaluationInstances.start -> checkedPackages (validatePackageRoot) -> folder, sandbox, server -> fillInstance (keys, packages, definitions) -> EvaluationInstanceFolder.writeAnswer -> answer`
- DS-002, for each instance at the same time: `run -> offered model name -> create the run (API) -> write test-run.json -> send the message (socket) -> wait (DS-003) -> print`
- DS-004: `answer files -> for each: own folders, foreign markers -> transcripts -> findings`
- DS-006: `Grok's tool_call, tool_call_update -> AcpAgentSession -> AcpSessionUpdateConverter.applyToolCall -> TOOL_EXECUTION_STARTED -> RuntimeMemoryEventAccumulator (record), app`
- DS-005: `Settings -> importAgentPackage -> AgentPackageService -> validatePackageRoot -> register the root -> definitions reload`

## Bounded Local / Internal Spines

DS-003, once a second: `agents of the run + status of their runs -> finished? -> yes: last words | time over: what runs`.

**Finished**, the one rule:

1. Something works (`running`, `initializing`, or `backgroundTasksRunning > 0`): not finished.
2. The run has one agent in all (`agentsOf(run)` has one row, and the run is an agent's), the state has this run's `messageId`, and that agent's records have the `user` record with this `message_id` and after the last such record an `assistant` or `turn_failure` as the last record of the two or `user`: **finished now**.
3. Otherwise: finished when nothing has worked for 30 s, as today. This covers Teams, Orgs, delegations, an agent that ended without a message, and a `--run` that is not the one in the state.

Rule 2 needs the status and the records together: the status alone is still `idle` just after sending, the records alone can hold a message in the middle of a turn.

## Spine Narratives (Mandatory)

| Spine | Narrative |
| --- | --- |
| DS-001 | As today. When all is loaded and the last check has passed, `bringUp` builds the answer, writes it, and returns the same object. A failed write is a failed start. |
| DS-002 | The script reads the model list of the runtime once for each instance and maps the name; for a Team also each member's own model in `--members`. An unknown name ends that instance's test before a run exists. Then it makes the run, writes the state, sends and waits. Results are printed per instance in the order given. |
| DS-004 | For each test: its own folders are its instance's folder and its packages. Foreign are every other test's `instanceId`, instance folder and packages, `~/.autobyteus`, and the markers given. |

## Ownership Map

```text
EvaluationInstances (S/src/evaluation-instances/evaluation-instances.ts; modified)
- Now: start, order, removal. After: also builds the answer once, for the file and the caller
- Holds: the running instances. Does not own: file names and modes (EvaluationInstanceFolder), the version (given by the composition)

EvaluationInstanceFolder (…/evaluation-instance-folder.ts; modified)
- After: `answerFile` (root/answer.json), `writeAnswer(answer)`, mode 0600

checkedPackages, fillInstance (…/evaluation-instance-contents.ts; modified)
- After: no own package rule; turns validatePackageRoot's refusal into EVALUATION_INSTANCE_PACKAGE_INVALID naming the folder; returns orgs too

EvaluationInstanceClient (…/evaluation-instance-client.ts; modified)
- After: also asks for agentOrgDefinitions and definitionProblems(kind: AGENT_ORG)

validatePackageRoot (S/src/agent-packages/utils/package-root-summary.ts; modified)
- Decides: what an agent package is. After: `agent-orgs` counts too; its message names all four folders

instance.mjs (K/scripts; modified)
- Decides: the model name taken, the finish rule. Holds: test-run.json. Does not own: whether an instance or its run is valid

scan-transcript.mjs (K/scripts; modified)
- Decides: what is foreign to a test
```

## The Start Of A Call On Grok (REQ-012)

- **The profile says what its agent leaves out.** `AcpAgentSessionProfile` gets one optional field, `readonly omitsToolCallStart?: true`: the agent doesn't report that a call has started, and its announced calls start right away when nobody has to approve them. Only `grokBuildSessionProfile` sets it.
- **The session decides whether it counts.** `AcpAgentSession` knows `autoExecuteTools`; it builds the converter with `startsCallsUnreported = autoExecuteTools && profile.omitsToolCallStart === true`. The converter gets this one boolean, not the run's mode.
- **The converter applies it in one place**, `applyToolCall`: a call that is already tracked and gets a further message **without a status** starts its lifecycle. So the start comes with Grok's second message, not with the announcement: only that one carries the locations, from which an edit's path can come, so the recorded arguments stay as today. An explicit `pending` is respected. When no second message comes, the start comes as today.
- The snapshot's status stays what the agent reported (`pending`). `hasOpenToolCall` and `openToolCalls` go by the end of a call and don't change.
- A restored run without approval can still be asked by Grok; AutoByteus approves by itself. The approval then follows the start. The record takes the first of both once, and the card stays at running.
- Rejected: `in_progress` as the default status in the shared converter (wrong by the protocol, and for approvals); rewriting Grok's messages before the converter (a second place that interprets them); a start at the announcement (arguments differ); a timer (guesses).

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| App version | DS-001 | `EvaluationInstances` | `evaluation-instance-composition.ts` passes `appVersion: embeddedServerVersionFromEnvironment()` as a required dependency (`string \| null`) |
| Tool texts and docs | DS-001 | The evaluator | Name the new fields; "one or more agent package folders, each with an `agents/`, `agent-teams/` or `agent-orgs/` folder" |
| Reason of an agent that did not work | DS-003 | `instance.mjs` | The refusal when the app gave one; otherwise the last 15 lines of `server.log` in the instance's folder |

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Found | Decision |
| --- | --- | --- | --- |
| The app's version | `releaseVersion`, `RELEASE_VERSION`, `appVersion` | `node-update-routes.ts:11` | Reuse the function |
| What a package is | `agent-teams`, `validatePackageRoot` | `package-root-summary.ts:55` | Extend, and use it in the start |
| A file in the instance's folder | `writeRecord`, `instance.json` | `evaluation-instance-folder.ts` | Extend; `instance.json` stays the process record |
| The full model name | `canonicalName` | GraphQL `ModelDetail.canonicalName` | Reuse |

## Main Domain Subject Naming Check

`answerFile` follows `credentialFile`; `agentPackages` is the tool's own parameter name; `orgs` follows `teams`. `test-run.json` is the script's. No glossary word is new.

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | What Changes |
| --- | --- | --- | --- | --- |
| 1 | What an agent package is | `checkedPackages`, `validatePackageRoot` | One owner: `validatePackageRoot` | `PACKAGE_FOLDERS` and its check go |
| 1 | Which model names work | The script; `RunModelSelectionService` in the app | Separate: the app decides what a run accepts (the listed ID); the script only turns a full name into that ID and refuses earlier. A change of the app's rule leaves the script's mapping as it is, and the app still refuses for itself | - |
| 1 | The answer's JSON | `bringUp` (object), folder (file) | One owner: `bringUp` builds it once | - |
| 2 | nothing new | | | |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `evaluation-instance-contents.ts` | `agent-packages/utils/package-root-summary.ts` | DS-001, package check | Allowed |
| `evaluation-instance-composition.ts` | `node-update/node-update-routes.ts` (the version function) | DS-001, version | Allowed |
| `evaluation-instances/*` | `node-update/*`, `process.env` for the version | - | Forbidden: it is passed in |
| `instance.mjs`, `scan-transcript.mjs` | each other, npm packages | - | Forbidden: each stays one file without an install |
| The script | The app's server, other than the instance's address | - | Forbidden (the user's boundary) |

New process-wide bindings: none.

## Interface Boundary Mapping

**`instance.mjs`**, after the change. `--instance FILE` is the start's answer; given more than once, the command does the same in each instance at the same time.

| Command | Does |
| --- | --- |
| `models --runtime R` | As today, and the full name when it differs: `opus  (Opus 5.6)  claude-opus-5-6` |
| `run (--agent \| --team \| --org ID) --runtime R --model M [--workspace F] [--settings J] [--members J] [--text T \| --text-file F] [--to A] [--minutes 9]` | Makes the run. With a text: sends it, waits, prints the answers. Without: prints the run's ID and its agents, as today |
| `say (--text T \| --text-file F) [--run ID] [--to A] [--minutes 9]` | Sends a further message, waits, prints |
| `wait [--run ID] [--minutes 9]` | Waits on. `--minutes 0` says at once what runs |
| `gql` | As today |

- `--workspace`: a relative path lies in the instance's `workFolder`; without it, `workFolder` itself. So one command fits several instances.
- `--to`: an agent's run ID, or its address in the run, such as `/editor`. An Org needs it, as today; several agents with that address: refused, naming them.
- `--model`, and `llmModelIdentifier` in `--members`: a name of the list as it is; otherwise the entries whose full name it is, the first that is not `default`; otherwise refused with every name that works, short and full. When the list can't be read or is empty, the name goes to the app as it is, as the app itself does.
- With the answers (REQ-011), the **run details** (the user's choice of name, 2027-01-01; the script's head, its output and the skill use it): under each agent its last message and `work journal: <its run folder>/work_journal`, the folder beside the records the script reads anyway (E-21), or that it has none; once per run `workspace: <path>`, which all members share. For a `--run` that is not the one in the state, no workspace line.
- Printed for each instance when there are several: a line with its answer file, then as today `--- name (ID)` and the last message. Once at the start of `run`: the app's version.
- Still working: for each working agent its name, the last `tool_call` without a `tool_result` (tool and the first 200 characters of its command or arguments) and its start time; without one, the time of its last record.
- Exit codes: 0 finished, 1 something failed or was refused, 3 still working; 1 before 3. A turn that failed in the tested agent is an answer, not a failure of the command, as today.
- A refusal or error inside the socket handler rejects its promise (E-19).

**`scan-transcript.mjs`** `--instance FILE [--instance FILE …] [--marker TEXT …] [--marker-file F] [--allow FOLDER …]`

- Scans the `memoryFolder` of each file and prints the findings per test. A file whose folder is gone (a stopped instance's saved answer) gives only its markers, and the scan says that it was not scanned.
- `--marker-file`: one marker a line; the folders of the criteria and earlier results.
- `--allow` stays for a folder outside the instance that belongs to all tests of the command.
- A package two tests share is own to both, so it is no marker.
- Foreign programs: with a sandbox (no `withoutSandbox`) only lines with a marker count (DEC-005).
- The old call with a folder as first argument goes.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `S/src/evaluation-instances/evaluation-instance-calls.ts` | Modify | The four fields of the answer |
| `S/src/evaluation-instances/evaluation-instance-client.ts` | Modify | Orgs and their problems |
| `S/src/evaluation-instances/evaluation-instance-contents.ts` | Modify | No package rule of its own; `orgs` |
| `S/src/evaluation-instances/evaluation-instance-folder.ts` | Modify | `answerFile`, `writeAnswer` |
| `S/src/evaluation-instances/evaluation-instances.ts` | Modify | Builds and writes the answer; `appVersion` dependency |
| `S/src/compositions/evaluation-instance-composition.ts` | Modify | Passes the version |
| `S/src/agent-tools/evaluation-instances/evaluation-instance-tool-contract.ts` | Modify | Tool texts |
| `S/src/agent-packages/utils/package-root-summary.ts` | Modify | `agent-orgs` counts; message |
| `S/src/agent-execution/backends/acp/acp-agent-session-profile.ts` | Modify | `omitsToolCallStart` |
| `S/src/agent-execution/backends/acp/events/acp-session-update-converter.ts`, `.../acp/session/acp-agent-session.ts` | Modify | The start of a call; passes the boolean |
| `S/src/agent-execution/backends/grok/grok-build-session-profile.ts` | Modify | Sets the field, with the reason |
| `S/docs/modules/grok_build_runtime.md` | Modify | Tool projection: when a call counts as started, and why |
| `S/tests/unit/agent-execution/backends/acp/acp-session-update-converter.test.ts`, `.../acp/acp-agent-session.test.ts` | Modify | AC-013, its refusals, and a profile without the field |
| `S/src/node-update/node-update-routes.ts`, both tool forms, `agent-package-service.ts`, `github-agent-package-installer.ts` | Keep | Use or pass on |
| `S/docs/modules/evaluation_instances.md` | Modify | Answer table, the folder, packages |
| `S/tests/unit/evaluation-instances/evaluation-instances.test.ts`, `S/tests/unit/agent-tools/evaluation-instances/evaluation-instance-tools.test.ts`, `S/tests/unit/agent-packages/package-root-summary.test.ts`, `S/tests/e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` | Modify | AC-001 to AC-004 |
| `K/scripts/instance.mjs`, `K/scripts/scan-transcript.mjs` | Modify | As above |
| `K/SKILL.md` | Modify | Section 3: step 1 and 2 keep two half sentences for an app without this ticket's change (DEC-004): when the start refuses a package with only `agent-orgs/`, put an empty `agents/` folder beside it; the answer lies in the file `answerFile` names, and when it names none, write it into one, with the packages as `agentPackages`; step 3 one command; step 4 `wait` only for what the command could not see; also that the printed Work Journal shows how an agent worked and the workspace what it made, while the records stay for the scan and for output the journal shortens (also in section 4, point 3, where the evidence of a criterion is looked up); step 5 the scan before an instance is stopped, with the files of all tests; a stop deletes the instance's answer file, so a copy is kept beside the criteria and given for a stopped test. Section 5: the rule of UC-008. "When a sign-in …" keeps its sense |
| `K/templates/evaluation-report-template.md` | Keep | It asks for the version already |

`instance.mjs` grows from 133 lines to an estimated 220; it stays one file, since the skill runs it without an install.

## Legacy Removal Policy (Mandatory)

- Obsolete with an app that has this change: the evaluator's typed answer and the empty `agents/` folder. Obsolete in code: `PACKAGE_FOLDERS`, the scan's folder argument.
- Compatibility paths kept: `None`. The skill's two half sentences for an app without this change (DEC-004) need no code: the script reads any file with the start's answer.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `PACKAGE_FOLDERS`, `isFolder` and the three checks in `evaluation-instance-contents.ts` | One package rule | `validatePackageRoot` |
| `scan-transcript.mjs FOLDER` | The files name the folders | `--instance` |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision | Instead |
| --- | --- | --- |
| Keep the scan's old call beside the new one | Rejected | One call |
| A version check of the app in the script | Rejected | A missing field is a missing field |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided |
| --- | --- | --- |
| A test, old against new | `"$node" instance.mjs run --instance $OLD --instance $NEW --agent writer --runtime claude_agent_sdk --model opus --text-file job.md` | Loops and helpers around `run`, `say` and `wait` |
| The scan | `"$node" scan-transcript.mjs --instance $OLD --instance $NEW --marker-file markers.txt` | An array of `--marker` in the shell |
| Still working | `--- writer (writer_ab12) works: Bash "find / -name '*.md'" since 10:42:07 (4 min)` | `still working: call wait again` |

## Change / Refactor Sequence

1. Superrepo: the package rule, then the answer's fields, client, file, tool texts, docs, tests.
2. Agents repository: the scripts, then the skill text.
   Then REQ-012, a commit of its own.
3. Live checks of both together on a build of the ticket's branch, then one real evaluation by an evaluator with the new skill (AC-010).
4. Each repository merges on its own, in any order. No release; the app part reaches users with the next one the user decides.

## Key Tradeoffs

- The name is checked in the script, not in the app: no chat gets slower, and another program using the API is not warned early (DEC-001).
- Polling once a second instead of following events: a local call each second for a short time, and the script stays simple.

## Risks

- A runtime that writes its last message after its status turns idle: the rule then waits for the record, or falls to 30 s. Never an answer too early.
- The status turns idle between two turns of one agent, for example when a background task ends: `backgroundTasksRunning` holds the wait, as today.

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001, refused start included | Pass | The file is written after the last check, so no refused start leaves one |
| UC-002 | Pass | - |
| UC-003, one of two fails | Fixed | Exit codes and order of printing fixed in the spec |
| UC-004: agent, Team, member, Org | Fixed | `--members` maps too; two entries with one full name (E-15) |
| UC-005: right after sending; further message; no record; time over | Fixed | `messageId` in the state, written before sending |
| UC-006: a shared package; a stopped instance | Fixed | Shared is own; its saved answer still gives markers |
| UC-007, UC-008, UC-009, UC-010, UC-011 | Pass | - |
| UC-012: silent, with output, two calls at once, refused, interrupted, restored, approval mode, DeepSeek | Fixed | Start at the second message, for the arguments; only without approval |
| Dependencies, inventory, claims | Pass | - |

## Guidance For Implementation

- Reproduction to start from: `None` for REQ-001 to REQ-011. For REQ-012 `evidence/api-e2e/probes/grok-tool-updates.mjs` (the late record) and `evidence/solution-design/probes/grok-acp-driver.mjs` (Grok's messages alone); facts in `evidence/solution-design/SD-01-grok-start-signal.md`.
- REQ-012 tests: the recorded messages in `tests/fixtures/grok-acp/` (`prompt.jsonl` without approval, `permission.jsonl` with it) are from Grok 1.0.41; 2.0.31 sends the same two messages. Live Grok uses the signed-in account, few short turns.
- `autobyteus-agents/AGENTS.md` applies there: change only that repository; no synchronizing elsewhere. Skill text follows that repository's plain, short style; keep every rule not named here.
- The repository `autobyteus-agents` has no test runner. Check the scripts against a live instance, and the finish rule and scan also against saved and prepared records; keep the evidence in this ticket's folder, without private content.
- Don't disturb the Creator team, its instances or its files. Its journals are private; the repositories are public.
- The open work of autobyteus-764 also adds to `K/SKILL.md`; keep the edits small and local.
- Live tests use the accounts already signed in, a cheap model, few runs; the user's Windows PC is off limits.
