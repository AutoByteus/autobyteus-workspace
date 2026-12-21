# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `grok-node-managed-channels-884`
- Request / ticket: autobyteus-884 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-21
- Approved by and reference: `User` for the Docker behavior (DEC-001, DEC-002, DEC-003; his words are in [investigation-notes.md](investigation-notes.md#initial-request-and-clarifications)); `Solution Designer within the direction` for the rest
- Exact approved baseline: this document at SR-001
- Behavior-defining supplements: none

## Problem And Desired Outcome

- **Problem:** AutoByteus's Docker image and its nodes install Grok from npm. npm has only Grok 1.x, so a node says "Up to date" at 1.0.116 while xAI's current product is 2.0.25, and nothing on the page says so. Two smaller faults from #882: a turn that Grok starts itself and that fails is shown as completed, and a typed `/compact` is recorded as automatic.
- **Affected:** users of Docker nodes and of the computers AutoByteus provides; every Grok user for the two faults.
- **Desired outcome:** where AutoByteus installs Grok, it installs the latest Grok with xAI's official installer and keeps it the latest. Where the user installed Grok, the user keeps the choice, as #882 built it.
- **Success:** a new image starts with Grok 2.x; a node updates to the newest 2.x by its normal update; the page names the channel; the sign-in stays; agents run with their tools.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Someone starts a node or computer from a new AutoByteus image | The node runs -> Grok is the newest 2.x at the time the image was built | A failed or unusable Grok download fails the image build | Changed | The image has Grok 1.x from npm (`Dockerfile.monorepo:86-115`) | The image has the latest Grok | Supported Normal Scenario; user, 2026-12-21 |
| UC-002 | System, User | The node's update check, automatic or by the user's Update | The check finds a newer Grok -> the node installs it beside the one in use, checks that it starts, then uses it. The row names the channel | As today: waits while a Grok agent runs; a failed download changes nothing; a version that does not start is skipped and the old one stays | Changed | Checks and installs from npm; no channel (`agent-runtime-node-installs.ts`) | Checks and installs from xAI. A node on 1.x goes to 2.x as a normal update | Supported Normal Scenario; user, 2026-12-21 |
| UC-003 | User | "Use previous version" on a node | Confirm -> the kept version runs again, also after a restart, and also when it is a 1.x copy that an earlier AutoByteus installed | As today: refused while Grok agents run or without a previous version | Changed | Works for npm copies only | Works for old and new copies | Supported Normal Scenario; autobyteus-344 |
| UC-004 | Operational | An existing container is recreated with a new image and keeps its volumes | The node starts -> it uses the image's newer Grok, and the copy used before is the previous version | An image Grok the user went back from is not used again | Passing through | `reconcileCommand` | Same as current | Supported Normal Scenario |
| UC-005 | User | An agent runs on Grok on a node, before and after an update | The agent starts, uses AutoByteus tools and answers; the user stays signed in to Grok | As in #882 | Passing through | #882; `evidence/managed-copies.txt` | Same as current | Supported Normal Scenario |
| UC-006 | System | Grok starts a turn itself (a background command ended, a goal continues) and its prompt fails | The turn ends -> it shows as failed with Grok's reason | See DEC-005 when a message of the user waits in the same turn | Changed | Shown as completed, no reason (`evidence/managed-copies.txt`) | Failed, with the reason, like a failed message | Supported Normal Scenario; Task, FU-008 of #882 |
| UC-007 | User | The user sends `/compact`, with or without words after it | Grok compacts -> the compaction is recorded as manual | A failed or stopped one is recorded as manual too | Changed | 2.x: recorded as automatic | Manual. Compactions Grok starts by itself stay automatic | Supported Normal Scenario; Task, FU-003 of #882 |
| UC-008 | User | Settings -> Agent Runtimes for an install the user made (Mac, Linux desktop) | Channel, newer channel and Switch, as #882 built them | As today | Passing through | #882 | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case |
| --- | --- | --- |
| A Switch button for channels on a node | Technically possible | The user decided that Docker always runs the latest (DEC-001) |
| Running `grok update` in a node's terminal to change what agents run | Technically Possible but Unsupported | The node runs its own copy. This is unchanged and documented |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-003, UC-006 and UC-007.

### Out Of Scope

- How Codex, Claude Code, Antigravity and DeepSeek Harness are installed.
- User installs of Grok, the lowest supported Grok version and Grok 1.x support (#882's FU-007 waits for xAI's `stable`).
- FU-002, FU-004 and FU-005 of #882.
- Cleaning Grok's own folder `~/.grok/runtime` (FU-001).
- Showing the manual or automatic label of a compaction in the UI. No runtime shows it today.
- Changes to live nodes or to the user's own installs, paid calls, a release or a deployment.

### Non-Goals

- Reinstalling a node's existing 1.x copies. They stay until an update or a new image replaces them.

### Preserved Behavior Boundary

UC-004, UC-005, UC-008. Automatic updates still follow their switch in Settings, and a temporary computer still installs nothing.

### Prerequisites

None.

### Review Authority

As the team's shared rule: a blocking finding cites a requirement, criterion or use case above; new product behavior is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The AutoByteus server image contains the newest Grok of xAI's unified (2.x) channel at build time, installed with xAI's official installer, for linux-x64 and linux-arm64 | UC-001 | High | Docker is installed by AutoByteus, so it is the latest | `evidence/latest-in-image.txt` | User |
| REQ-002 | A node that installs its own agent runtimes reads Grok's newest version from xAI's unified channel and installs exactly that version with xAI's official installer. npm is no longer used for Grok | UC-002 | High | Same | `evidence/latest-in-image.txt` | User |
| REQ-003 | A node on Grok 1.x gets 2.x through its normal update, automatic when automatic updates are on | UC-002 | High | DEC-002 | `evidence/managed-copies.txt` | User |
| REQ-004 | The node's Grok row names its channel; the node offers no channel switch | UC-002 | Medium | "Up to date" must say of what | #882's page does this already for user installs | Task, User |
| REQ-005 | An install changes nothing in the user's Grok home (sign-in, settings) and leaves no files outside the node's store. Only the program is kept | UC-002, UC-005 | High | The sign-in must stay | `evidence/managed-copies.txt`, `evidence/latest-in-image.txt` | Task |
| REQ-006 | The node's safeguards stay: refused while Grok agents run, start check, return on failure, skipped versions, one previous version, all kept over a restart. They also hold for the 1.x copies installed before | UC-002, UC-003, UC-004 | High | Safe updates | Container test NI-01 to NI-06 | Task |
| REQ-007 | A turn that Grok started itself and whose prompt fails ends as failed and shows Grok's reason | UC-006 | High | A failure must not look like success | `evidence/managed-copies.txt` | Task |
| REQ-008 | A compaction that runs because the user sent `/compact` is recorded as manual from its start to its end; one Grok starts itself as automatic | UC-007 | Low | The record says who asked | `evidence/managed-copies.txt` | Task |
| REQ-009 | The page's list of contacted services and the documentation name xAI as Grok's source on nodes | UC-002 | Medium | The list must be true | - | Consistency |

## Acceptance Criteria

| AC ID | Requirement IDs | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Image built from this branch, both architectures | `grok --version` in a clean home prints 2.x; the program is a native file outside the root home; no npm Grok in the image | The build fails when Grok can't be downloaded or run | Image smoke script on a local arm64 image; the Server Docker Release's `build_only` run for both architectures |
| AC-002 | REQ-002, REQ-003, REQ-005 | UC-002 | A throwaway node with Grok 1.x as image copy; the user presses Update | The row goes from 1.x to the newest 2.x and says "Up to date on the unified channel"; the node's launcher runs it; `.staging` is empty; the files in `/root/.grok` are unchanged by the install | - | Container test |
| AC-003 | REQ-003, REQ-006 | UC-002 | The same with automatic updates on | It updates without a click once no Grok agent runs | While a Grok agent runs, Update is refused and automatic updates wait | Existing unit and API tests; container test where possible |
| AC-004 | REQ-006 | UC-002 | The download fails, or the new version does not start | The old version stays in use. A version that does not start is skipped | The row shows the reason | Unit test |
| AC-005 | REQ-006 | UC-003 | After AC-002: "Use previous version", then a node restart | 1.x runs after both; 2.x is skipped until a newer one appears | - | Container test |
| AC-006 | REQ-006 | UC-003, UC-004 | A store with a Grok 1.x copy installed by an earlier AutoByteus, active or previous | The copy still runs, and stays available as the previous version when the image or an update brings 2.x | - | Unit test with the old folder layout |
| AC-007 | REQ-005, REQ-006 | UC-005 | After AC-002, an agent run on Grok through the node's launcher, with the local stand-in model | The agent starts, calls an AutoByteus tool and answers. The sign-in file is unchanged | - | Container test, or the launcher in the container plus the real-version suite |
| AC-008 | REQ-004 | UC-002 | A node's Grok row, in its own and in a remote window | Names the channel `unified`; no Switch button and no switch command | A Mac install shows what #882 built | Component and API tests |
| AC-009 | REQ-007 | UC-006 | Real Grok 1.x and 2.x; Grok's own prompt after a background command gets HTTP 400 from the stand-in model | The turn ends as failed with a text that contains Grok's reason; the run then takes the next message | A message of the user that waited is answered first; see DEC-005 | Real-version suite, unit tests |
| AC-010 | REQ-008 | UC-007 | 2.x: `/compact` and `/compact keep the file names`; then an automatic compaction | Every event of the first two says manual, those of the third automatic | A stopped or failed `/compact` says manual | Unit tests; real-version suite for `/compact` |
| AC-011 | REQ-009 | UC-002 | Settings -> Update checks on a node, English and Chinese | The list names xAI for Grok | - | Component test |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, texts only. The Agent Runtimes row already shows a channel and an update. No new control, so no Product design.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Constraint | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-005 | Security | The installer runs with its own home and temporary folder; no credential is read, copied or logged | Unit test of the command's environment |

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes`, the node's agent runtime store. Its state file keeps its shape.
- Must be preserved: the copy in use, the previous copy, the skipped version, Grok's sign-in and settings.
- After going back from 2.x to 1.x, Grok 1.x can't open a conversation made by 2.x. AutoByteus then renews the session, as it does today for a lost session (autobyteus-599).

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| xAI's 2.x installer and version feed | Installs a named version into the given home and checks its SHA-256 | [investigation-notes.md](investigation-notes.md#external-contracts) | xAI can change it. The node then shows a failed check or update, and the version in use stays |

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Which Grok does a node install? | The latest, 2.x. AutoByteus installs it, so an older version makes no sense there. xAI's docs give new users the 2.x installer. No channel switch on nodes | User | Decided |
| DEC-002 | How does a node on 1.x get 2.x? | As a normal update. This replaces the Task's "no automatic channel switch" for nodes only. It still holds for user installs | User ("in the Docker, I think it will be automatically the latest version") | Decided |
| DEC-003 | Does it hold for computers too? | Yes, for every AutoByteus image. A temporary computer uses the image's version | User | Decided |
| DEC-004 | What happens to existing containers? | The image's system part changes, so by the existing rule the system level goes from 3 to 4. A container on an older image keeps its server, and its Grok 1.x, until it is recreated with the new image. Its volumes, sign-in and previous version stay. This fits "People just installed the new Docker" | Solution Designer | Decided |
| DEC-005 | Grok's own prompt fails while a message of the user waits in the same turn, and Grok then answers it. How does the turn end? | As failed with the reason, after the answer. It is the rule a failed message in such a turn already follows; ending it as completed would hide the failure | Solution Designer | Decided |
| DEC-006 | Where does "manual" appear? | In the compaction's event and record. The UI shows it for no runtime | Solution Designer | Decided |

## Traceability

| Requirement | Use Cases | Criteria |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001 |
| REQ-002, REQ-003, REQ-005 | UC-002, UC-005 | AC-002, AC-003, AC-007 |
| REQ-004 | UC-002, UC-008 | AC-008 |
| REQ-006 | UC-002, UC-003, UC-004 | AC-003 to AC-007 |
| REQ-007 | UC-006 | AC-009 |
| REQ-008 | UC-007 | AC-010 |
| REQ-009 | UC-002 | AC-011 |

## Readiness Check

- Use cases, scope, criteria, decisions and evidence complete: `Yes`
- Approved basis recorded, ready for design: `Yes`
- Remaining blocker: none
