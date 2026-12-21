# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-011`
- Package identifier: `grok-node-managed-channels-884`
- Request / ticket: autobyteus-884 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-21
- Approved by and reference: `User` for the Docker behavior and the one shared Switch rule (DEC-001, DEC-002, DEC-003, DEC-007), the beta (DEC-010), the old npm copies (DEC-012) and the removal of "Use previous version" (DEC-013; his words are in [investigation-notes.md](investigation-notes.md#initial-request-and-clarifications)); `Solution Designer within the direction` for the rest
- Exact approved baseline: this document at SR-007
- Behavior-defining supplements: none

## Problem And Desired Outcome

- **Problem:** AutoByteus's Docker image and its nodes install Grok from npm. npm has only Grok 1.x, so a node says "Up to date" at 1.0.116 while xAI's current product is 2.0.25, and nothing on the page says so. Two smaller faults from #882: a turn that Grok starts itself and that fails is shown as completed, and a typed `/compact` is recorded as automatic.
- **Affected:** users of Docker nodes and of the computers AutoByteus provides; every Grok user for the two faults.
- **Desired outcome:** AutoByteus's Docker image has the latest Grok, installed with xAI's official installer. The page follows one rule everywhere: the Grok that is installed decides what the row says and whether it offers a Switch, not who installed it or where.
- **Success:** a new image starts with Grok 2.x and shows no Switch; a node that runs 1.x says so and offers the Switch, as a Mac does; the sign-in stays; agents run with their tools.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Someone starts a node or computer from a new AutoByteus image | The node runs -> Grok is the newest 2.x at the time the image was built | A failed or unusable Grok download fails the image build | Changed | The image has Grok 1.x from npm (`Dockerfile.monorepo:86-115`) | The image has the latest Grok | Supported Normal Scenario; user, 2026-12-21 |
| UC-002 | System, User | The node's update check, automatic or by the user's Update | The check finds a newer Grok on the channel of the installed Grok -> the node installs it beside the one in use, checks that it starts, then uses it. The row names the channel | As today: waits while a Grok agent runs; a failed, hanging or stopped download ends and changes nothing; a version that does not start is skipped and the old one stays | Changed | Checks and installs from npm; no channel (`agent-runtime-node-installs.ts`) | Checks and installs from xAI, on the installed channel. An update never changes the channel | Supported Normal Scenario; user, 2026-12-21 |
| UC-003 | User | "Use previous version" on a node, for any agent runtime | - | - | Removed | A button goes back to the kept copy and skips the version left (autobyteus-344) | The option does not exist: no button, no operation, no kept version, no "you went back from it" | Removed by the user (DEC-013) |
| UC-004 | Operational | Someone recreates an existing container with a new image and keeps its volumes. This is how an existing node on Grok 1.x gets 2.x | The node starts -> for each agent runtime it uses the image's copy when that is newer than the one in use | An image copy that can't be read at one start changes nothing | Changed | `reconcileCommand`: also keeps the old copy as previous, and leaves out a version the user went back from | Newer image copy, else the copy in use. Also from 1.x to 2.x (DEC-002) | Supported Normal Scenario |
| UC-005 | User | An agent runs on Grok on a node, before and after an update | The agent starts, uses AutoByteus tools and answers; the user stays signed in to Grok | As in #882 | Passing through | #882; `evidence/managed-copies.txt` | Same as current | Supported Normal Scenario |
| UC-006 | System | Grok starts a turn itself (a background command ended, a goal continues) and its prompt fails | The turn ends -> it shows as failed with Grok's reason | See DEC-005 when a message of the user waits in the same turn | Changed | Shown as completed, no reason (`evidence/managed-copies.txt`) | Failed, with the reason, like a failed message | Supported Normal Scenario; Task, FU-008 of #882 |
| UC-007 | User | The user sends `/compact`, with or without words after it | Grok compacts -> the compaction is recorded as manual | A failed or stopped one is recorded as manual too | Changed | 2.x: recorded as automatic | Manual. Compactions Grok starts by itself stay automatic | Supported Normal Scenario; Task, FU-003 of #882 |
| UC-008 | User | Settings -> Agent Runtimes for an install the user made (Mac, Linux desktop) | Channel, newer channel and Switch, as #882 built them | As today | Passing through | #882 | Same as current | Supported Normal Scenario |
| UC-009 | User | A node runs Grok 1.x; the user opens Agent Runtimes | The row names the stable channel, says that a newer version is on the unified channel, and offers Switch -> the user presses it -> the node runs the unified version | Refused while Grok agents run; a version that does not start is undone, and the row says so. Without a press nothing changes | Changed | The row says "Up to date", names no channel and offers nothing | The same row, rule and Switch as on a Mac | Kept by the user's decision (DEC-012), as the one shared rule. The new image has 2.x, so a node normally has nothing to switch to |
| UC-010 | Operational | The ticket is validated and merged | One new beta with this change is released and checked | A failed release check: no tag until it is resolved | New | No beta has this change | Users who follow the beta can get the new Docker image and the app | User, 2026-12-21 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case |
| --- | --- | --- |
| An automatic update that moves a node from 1.x to 2.x | Technically possible | "Never silently switch" (Task). Only a new image or the user's Switch changes the channel |
| A node on an image with Grok 1.x that runs this server | Not possible | The image's level is too low; the server does not start there (DEC-004) |
| Keeping a Grok that an older AutoByteus installed from npm usable | Rejected by the user | It was installed the wrong way. The user takes the new image (DEC-012) |
| Running `grok update` in a node's terminal to change what agents run | Technically Possible but Unsupported | The node runs its own copy. This is unchanged and documented |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-003 (its removal, for all agent runtimes), UC-004, UC-006, UC-007, UC-009 and UC-010.

### Out Of Scope

- How Codex, Claude Code, Antigravity and DeepSeek Harness are installed. They share the node store, so UC-004's rule and REQ-010 hold for them too.
- User installs of Grok, the lowest supported Grok version and Grok 1.x support (#882's FU-007 waits for xAI's `stable`).
- FU-002, FU-004 and FU-005 of #882.
- Cleaning Grok's own folder `~/.grok/runtime` (FU-001).
- Showing the manual or automatic label of a compaction in the UI. No runtime shows it today.
- Changes to live nodes or to the user's own installs, paid calls, a stable release, or a deployment: upgrading 8001 or installing the beta on the user's computers stays his own step.

### Non-Goals

- Supporting Grok copies that an older AutoByteus installed from npm. The code assumes the new image and has no special case, message or test for them.
- Going back to an older version, by any button, on any install.

### Preserved Behavior Boundary

UC-005, UC-008. Automatic updates still follow their switch in Settings, and a temporary computer still installs nothing.

### Prerequisites

None.

### Review Authority

As the team's shared rule: a blocking finding cites a requirement, criterion or use case above; new product behavior is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The AutoByteus server image contains the newest Grok of xAI's unified (2.x) channel at build time, installed with xAI's official installer, for linux-x64 and linux-arm64 | UC-001 | High | Docker is installed by AutoByteus, so it is the latest | `evidence/latest-in-image.txt` | User |
| REQ-002 | A node that installs its own agent runtimes reads Grok's newest version from xAI, on the channel of the installed Grok, and installs exactly that version with xAI's official installer for that channel. A node without Grok installs the unified channel's newest. npm is no longer used for Grok | UC-002 | High | One correct way to install | `evidence/latest-in-image.txt`, `evidence/version-names-channel.txt` | User |
| REQ-003 | An update, automatic or not, never changes the channel. The channel changes only when the user presses Switch or starts a new image. A restart changes nothing | UC-002, UC-004, UC-009 | High | DEC-002 | `evidence/version-names-channel.txt` | Task, User |
| REQ-004 | One rule for every install, node or user: the row names the channel of the installed Grok, and offers Switch when the unified channel has a newer version than an install on another channel. The user's Switch installs it | UC-002, UC-008, UC-009 | High | The user: "it's the same set of logic" | #882 for user installs; `evidence/version-names-channel.txt` for nodes | Task, User |
| REQ-005 | An install changes nothing in the user's Grok home (sign-in, settings) and leaves no files outside the node's store. Only the program is kept | UC-002, UC-005 | High | The sign-in must stay | `evidence/managed-copies.txt`, `evidence/latest-in-image.txt` | Task |
| REQ-006 | The node's safeguards stay, also for a Switch: refused while Grok agents run; the new version is checked before and after the change, and if it does not start, the version in use stays in use. That version is then skipped by updates until a newer one appears; the user's own Switch may try it again. All this holds over a restart | UC-002, UC-004, UC-009 | High | Safe updates | Container test NI-01 to NI-06 | Task |
| REQ-007 | A turn that Grok started itself and whose prompt fails ends as failed and shows Grok's reason | UC-006 | High | A failure must not look like success | `evidence/managed-copies.txt` | Task |
| REQ-008 | A compaction that runs because the user sent `/compact` is recorded as manual from its start to its end; one Grok starts itself as automatic | UC-007 | Low | The record says who asked | `evidence/managed-copies.txt` | Task |
| REQ-009 | The page's list of contacted services and the documentation name xAI as Grok's source on nodes | UC-002 | Medium | The list must be true | - | Consistency |
| REQ-010 | An install on a node ends within its time limit and when it is stopped, with everything it started, and a time-out is shown as a time-out | UC-002, UC-009 | High | xAI's installer sets no time limit for its downloads; the row would stay busy | `evidence/arch-rev-001-checks.txt`, `evidence/stop-process-group.txt` | Architecture review AR-001 |
| REQ-011 | After the validation passed and the change is merged into `personal`, one new beta that contains it is released as `RELEASE.md` describes, and the published beta is checked. Its notes tell users that an existing Docker container must be recreated with the new image to get Grok 2.x, and that the old Grok 1.x is then gone | UC-010 | High | The user wants the change in a beta | `RELEASE.md`, "Beta notes with a user action" | User |
| REQ-012 | "Use previous version" is removed completely, for all agent runtimes: button, texts, operation, API, stored values, documentation and tests. No older version is kept for the user | UC-003, UC-004 | High | The user: "It's completely redundant" | `evidence/no-previous-version-prototype.txt` | User |
| REQ-013 | Removing the old copy never breaks an agent that still runs from it | UC-002, UC-004 | High | An agent can start while an update downloads | `evidence/no-previous-version-prototype.txt` | Solution Designer |

## Acceptance Criteria

| AC ID | Requirement IDs | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Image built from this branch, both architectures | `grok --version` in a clean home prints 2.x; the program is a native file outside the root home; no npm Grok in the image | The build fails when Grok can't be downloaded or run | Image smoke script on a local arm64 image; the Server Docker Release's `build_only` run for both architectures |
| AC-002 | REQ-002, REQ-003, REQ-005 | UC-002 | A throwaway node running an older Grok 1.x; the user presses Update | The row goes to the newest 1.x and says "Up to date on the stable channel"; the node's launcher runs it; the unified version is offered, not installed; `.staging` is empty; the files in `/root/.grok` are unchanged by the install | Also with an old `~/.grok/version.json`, with which Grok 1.x prints `[alpha]` | Container test, unit test |
| AC-003 | REQ-003, REQ-006 | UC-002 | The same with automatic updates on | It updates without a click once no Grok agent runs, and stays on 1.x | While a Grok agent runs, Update is refused and automatic updates wait | Unit and API tests; container test where possible |
| AC-004 | REQ-006 | UC-002 | The download fails, or the new version does not start | The old version stays in use. A version that does not start is skipped | The row shows the reason | Unit test |
| AC-005 | REQ-012 | UC-003 | A node after an update of any agent runtime, in its own and in a remote window; also with the state file of a released version that has a previous version and one the user went back from | No "Use previous version" and no text about going back. The state has only the copy in use and, after a failed check, the skipped version. A version the user once went back from is a normal update again | - | Component, API and unit tests; the container test |
| AC-006 | REQ-001, REQ-006 | UC-004 | A container of the previous image, with its volumes, is recreated with the new image | Grok is the image's 2.x, the row says "Up to date on the unified channel" without a Switch and without another click, and the sign-in file is unchanged | - | Once in a container with an image built from this branch. No durable test for the old copy |
| AC-007 | REQ-005, REQ-006 | UC-005 | After AC-012, an agent run on Grok through the node's launcher, with the local stand-in model | The agent starts, calls an AutoByteus tool and answers. The sign-in file is unchanged | - | Container test, or the launcher in the container plus the real-version suite |
| AC-008 | REQ-004 | UC-001, UC-002, UC-008 | A node with the newest 2.x, in its own and in a remote window | "Up to date on the unified channel"; no Switch | A Mac install shows what #882 built | Component and API tests |
| AC-009 | REQ-007 | UC-006 | Real Grok 1.x and 2.x; Grok's own prompt after a background command gets HTTP 400 from the stand-in model | The turn ends as failed with a text that contains Grok's reason; the run then takes the next message | A message of the user that waited is answered first; see DEC-005 | Real-version suite, unit tests |
| AC-010 | REQ-008 | UC-007 | 2.x: `/compact` and `/compact keep the file names`; then an automatic compaction | Every event of the first two says manual, those of the third automatic | A stopped or failed `/compact` says manual | Unit tests; real-version suite for `/compact` |
| AC-011 | REQ-009 | UC-002 | Settings -> Update checks on a node, English and Chinese | The list names xAI for Grok | - | Component test |
| AC-012 | REQ-004, REQ-005, REQ-006 | UC-009 | A node on 1.x; the user presses Switch, in the node's own or a remote window | The node runs the unified version, the row names the channel, the sign-in file is unchanged | While a Grok agent runs it is refused. A version that does not start is undone, and Switch can be pressed again. | Container test, unit and API tests |
| AC-013 | REQ-010 | UC-002, UC-009 | The installer's downloads hang | At the time limit, or when stopped, the install ends within seconds, no download runs on, and the row says that it timed out | - | Unit test with a script that leaves a background child |
| AC-016 | REQ-013 | UC-002, UC-004 | An update or a new image replaces a copy | The replaced copy's folder, and the private Node it runs on, are still there after the change. It is gone after the next start, or at the next update of that runtime | - | Unit test |
| AC-014 | REQ-011 | UC-010 | The change is merged and the release guide's checks pass | A new beta is published from a state that contains this ticket, with all artifacts `RELEASE.md` names, for both Docker architectures. The notes have the user action | A failed check or job is handled as the guide says; the result names what is missing | Release report |
| AC-015 | REQ-011 | UC-010, UC-001, UC-004 | The published beta image, in a throwaway container with test-owned volumes | Grok is 2.x; the row says "Up to date on the unified channel" without a Switch. A container of the image before it, recreated with the beta image, runs 2.x too | - | Check of the published image, never on `autobyteus-server-0`, `-1` or `-2` |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, the Agent Runtimes row of #882 already has the channel, the Switch and their texts. No new control, so no Product design.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Constraint | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-005 | Security | The installer runs with its own home and temporary folder; no credential is read, copied or logged | Unit test of the command's environment |

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes`, the node's agent runtime store. Its state file loses two things: the previous version and the reason "went back". No migration: the reader ignores them and the next write drops them. The kept older copies are deleted.
- Must be preserved: the copy in use, a version skipped because it did not start, Grok's sign-in and settings.
- Accepted loss, by the user (DEC-012): Grok programs that an older AutoByteus installed from npm.

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| xAI's installers and version feeds, one pair per channel | Each installs a named version into the given home and checks its SHA-256 | [investigation-notes.md](investigation-notes.md#external-contracts) | xAI can change it. The node then shows a failed check or update, and the version in use stays |

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Which Grok does AutoByteus's image have? | The latest, 2.x. AutoByteus installs it, so an older version makes no sense there. xAI's docs give new users the 2.x installer | User | Decided |
| DEC-002 | How does an existing node on 1.x get 2.x? | When its container is recreated with a new image. The node then uses the image's newer Grok, by the rule that already holds for every agent runtime.  Updates do not change the channel. The user was told that existing containers, such as 8001, must be recreated once | User ("People just installed the new Docker") | Decided |
| DEC-003 | Does it hold for computers too? | Yes, for every AutoByteus image. A temporary computer uses the image's version | User | Decided |
| DEC-004 | What happens to existing containers? | The image's system part changes, so by the existing rule the system level goes from 3 to 4. A container on an older image keeps its server, and its Grok 1.x, until it is recreated with the new image. Its volumes and sign-in stay. This fits "People just installed the new Docker" | Solution Designer | Decided |
| DEC-005 | Grok's own prompt fails while a message of the user waits in the same turn, and Grok then answers it. How does the turn end? | As failed with the reason, after the answer. It is the rule a failed message in such a turn already follows; ending it as completed would hide the failure | Solution Designer | Decided |
| DEC-006 | Where does "manual" appear? | In the compaction's event and record. The UI shows it for no runtime | Solution Designer | Decided |
| DEC-007 | Does a node offer the Switch? | Yes, by the same rule as a Mac. The user: "whether there's a switch button depends on whether what is installed [...] the logic itself, It doesn't matter, it's the same set of logic". This replaces SR-001's "no switch on nodes" | User | Decided |
| DEC-008 | (After going back, two buttons for the same version) | No longer applies: DEC-013 | - | Withdrawn |
| DEC-009 | (One more stored field, `seenImage`) | Withdrawn before any release. It only served users who had gone back; without that, a newer image copy is simply always used | Solution Designer | Withdrawn |
| DEC-010 | Release? | The Task allowed none. The user then asked: "there should be a beta release. Write this in the requirement." This approves one beta for this ticket. It approves no stable release and no change to live containers | User | Decided |
| DEC-011 | The Mac is too busy for the real checks of AC-008 (05c, 05i on a rebuilt image) and for 03f, the shared controls and the desktop build 07. Other evidence, or wait? (Evidence decision, API-REV-002) | Keep the real checks, on this Mac, later. The load is temporary: it comes from other work on the Mac and in Docker. Only a real container has shown the wrong status after a recreated container, so a unit test alone does not prove the fix. Nothing is waived, and AC-008 stays open until 05c and 05i pass. Another ARM64 Mac is not needed | Solution Designer | Decided |
| DEC-012 | Does the code keep Grok copies usable that an older AutoByteus installed from npm? | No. The user: "the source code just doesn't try to be compatible with how the incorrect grug were installed in the Docker", and "it's their responsibility to update the docker image". The old program is dropped at the first start of the new image; going back to it is not possible. Sign-in and conversations stay. Grok 1.x support and the shared Switch rule on nodes are not removed: "It's not about removing the 1.x support from Docker nodes" | User | Decided |
| DEC-013 | Keep "Use previous version"? | No, remove it completely, for every agent runtime. The user: "Why would I go back to the previous version?", "Remove this functionality completely in this ticket as well", "It's completely redundant". It replaces REQ-006 of autobyteus-344. Consequence: if a new version starts but works badly, the user waits for the next version. The automatic protection stays: a version that does not start is never used | User | Decided |
| DEC-014 | When is the old copy deleted? | At the next start or at the next update of that runtime, not at once. An agent can have started from it while the update was downloading. Until then it is only a folder on the disk; nothing offers it | Solution Designer | Decided |
| DEC-015 | Is there still a hold on releases from `personal`, must autobyteus-888 land first, and may the beta's checks use the user's signed-in CLIs? | No hold applies: the one for #882 ended with v1.5.20-beta.4 on 2026-12-20. autobyteus-888 is not a condition: no decision names it, and its fault is already in the published v1.5.20-beta.5. The beta includes the routine checks of RELEASE.md with the signed-in Claude, Codex and Grok (DESIGN.md rule 14; the user was told and did not exclude them): plan quota only, no change to his programs, settings or data. Tests that sign in, switch, install or update stay in throwaway homes | Solution Designer, applying DEC-010 and the release rules | Decided |
| DEC-016 | The Mac is still too busy for the checks of the merged code (evidence decision, API-REV-004). Wait, or another environment? | Another environment: a GitHub-hosted native ARM64 Linux runner (`ubuntu-24.04-arm`), the kind that builds the released ARM64 image. The image build, the recreation from v1.5.20-beta.5 (AC-006, AC-008), the real Grok pair and the affected container and HTTP checks run there, from a throwaway branch with its own read-only workflow, without secrets or a sign-in. The unsigned desktop build may use a hosted macOS ARM64 runner in the same way. Either may still run on this Mac when TESTING.md's load rule allows it. This replaces "on this Mac" in DEC-011; nothing is waived. Not covered there: Docker Desktop on a Mac, which the recreation before the merge covers (APIF-001) The run uses the user's GitHub login on this Mac, through `git` and `gh`. Asked whether the tester may do that for these tests, the user answered on 2026-12-21: "Of course the user is my GitHub login, okay? Of course, come on, we have always been using GitHub login." | Solution Designer; the use of the login: User | Replaced by DEC-017 |
| DEC-017 | Where do the checks of the merged code run? | On this Mac, now. The user: "No need to get quiet enough", "Just ask the API E2E engineer to use my current computer for the testing" (2026-12-21). For this ticket's remaining checks the load limit of 20 does not apply. The hosted runners are not used; nothing was pushed or started there. Everything else in TESTING.md stays, such as one heavy run at a time | User | Decided |

## Traceability

| Requirement | Use Cases | Criteria |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001 |
| REQ-002, REQ-003, REQ-005 | UC-002, UC-004, UC-005, UC-009 | AC-002, AC-003, AC-006, AC-007, AC-012 |
| REQ-004 | UC-002, UC-008, UC-009 | AC-008, AC-012 |
| REQ-006 | UC-002, UC-004, UC-009 | AC-003, AC-004, AC-006, AC-007, AC-012 |
| REQ-007 | UC-006 | AC-009 |
| REQ-008 | UC-007 | AC-010 |
| REQ-009 | UC-002 | AC-011 |
| REQ-010 | UC-002, UC-009 | AC-013 |
| REQ-011 | UC-010 | AC-014, AC-015 |
| REQ-012 | UC-003, UC-004 | AC-005 |
| REQ-013 | UC-002, UC-004 | AC-016 |

## Readiness Check

- Use cases, scope, criteria, decisions and evidence complete: `Yes`
- Approved basis recorded, ready for design: `Yes`
- Remaining blocker: none
