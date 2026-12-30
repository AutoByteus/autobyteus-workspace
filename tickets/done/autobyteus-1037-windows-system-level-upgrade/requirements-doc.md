# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-005`
- Package identifier: `autobyteus-1037-windows-system-level-upgrade`
- Request / ticket: autobyteus-1037 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-30
- Approved by and reference: `Solution Designer within the direction (user informed)`: the user asked why the whole Linux must be replaced for a server update; the answer and the decision (no new Linux, no reinstall) were given to him in the conversation on 2026-12-30, with the measured proof. `User` for the beta release (DEC-006), 2026-12-30
- Exact approved baseline: this document at SR-004
- Behavior-defining supplements: none

## Problem And Desired Outcome

- **Problem:** the Windows app updates itself, but the AutoByteus server in its Linux stays on an old version. The server's update is refused with `NEEDS_NEW_IMAGE`: the release says it needs system level 4, the Linux provides 3. The screen then shows a Docker command, which means nothing on Windows.
- **Cause:** a release's server package always asks for the level of the image it was built from. autobyteus-884 raised the image to level 4 for one program, the Grok CLI. The server does not need that change: it runs with the older Grok too, and installs and updates Grok itself. So the package asks for more than it needs.
- **Affected:** every Windows installation set up before v1.5.20-beta.6, on beta and on stable. Docker nodes on a level 3 image are refused in the same way until their container is recreated.
- **Desired outcome:** a stuck installation gets the current server through the normal automatic update. Its Linux, home folder, sign-ins and settings stay where they are.
- **Success:** a Linux of a level 3 release updates to a release with this change, with no user step, and keeps its data.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The user opens the updated Windows app; its Linux is from a level 3 release | The app asks the server to update -> the server package is downloaded, checked and started -> the app opens on the new version | A download or start that fails keeps the old version, as today | Changed | Refused, `NEEDS_NEW_IMAGE`; the old server runs (PC, [investigation-notes.md](investigation-notes.md) P-01) | The update succeeds | Supported Normal Scenario; Task |
| UC-002 | User | The same installation after UC-001 | Work, sign-ins, settings and agent runtimes are there; every agent runtime runs | A Grok copy that an older server took from npm is not used any more: the Linux's own Grok runs until the normal update has brought the newest one | Changed | No update, so no such change | Nothing of the user's is lost; Grok works all the time | Supported Normal Scenario; P-06 |
| UC-003 | User | A server update on Windows is refused because its Linux is too old | The screen says in plain words that this version doesn't run there yet, and Continue opens the old version | - | Changed | The screen shows `autobyteus-docker upgrade --all --tag …` | No Docker command, and the text is true for Windows | Supported Explicit Edge Scenario: UC-005 keeps it from happening with a release; the text is for the case that it does |
| UC-004 | System | A Docker node on a level 3 image gets an update (automatic or by the user) | The server package is installed in place | As today | Changed | Refused, `NEEDS_NEW_IMAGE` | The update succeeds. Its image, and the image's Grok, stay until the container is recreated | Supported Normal Scenario; same package and same starter |
| UC-005 | Operational | A developer changes the image's system part, or makes the server need something new from it | The check and the release say what to do. A server package that existing Windows installations can't take is never published | The release stops before anything is offered to a desktop or a node | Changed | Any change of the system part raises the level for the image and for the package together | The image's level and the level the package needs are separate; the needed one can't go above what every Windows installation has | Supported Normal Scenario; Task |
| UC-006 | User | A new Windows setup, a new container, or an installation already on level 4 | Runs and updates | As today | Passing through | Works | Same as current | - |
| UC-007 | User, System | Any other failed or refused update on Windows (no network, no space, a new server that does not start) | The old version runs; the screen shows the reason | - | Passing through | `windowsServerManager.ts` `afterHealth`, `WindowsSetup.vue` | Same as current | - |
| UC-008 | Operational | The change is validated and merged | One new beta with this change is released and checked -> the user's stuck PC updates its app and then its server | A failed release check: no tag until it is resolved. A refused or failed server update on the PC is a failure of this ticket, not of the PC | New | No release has the change | The user's PC runs the new app and the new server, with its data | Supported Normal Scenario; user, 2026-12-30 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case |
| --- | --- | --- |
| Replacing the whole Linux, now, for a stuck installation | Technically possible (rehearsed, P-07) | Nothing in the old Linux stops the current server. See DEC-001 |
| A stuck installation updating to a release that already exists (v1.5.20-beta.6 to v1.5.22-beta.9) | Not possible | Those packages are signed with level 4. The next release has the change |
| A node on a level 1 or 2 image | Out of scope | Docker only, no Windows installation has it. It is refused as today and recreated by the user |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-005 and UC-008.

### Out Of Scope

- A way to replace the Linux of a Windows installation. It is needed when a server really needs a newer system part (FU-001 in [follow-ups.md](follow-ups.md)). Until it exists, UC-005 refuses such a release.
- What the image contains, the Grok channels and the Switch (autobyteus-884).
- The `autobyteus-docker upgrade` text on a Docker node's row and in the launcher: it is right for Docker.
- A stable release, and any deployment.

### Non-Goals

- Making the server run on images below level 3.

### Preserved Behavior Boundary

UC-006, UC-007. The node-update contracts C1 to C4 (DESIGN.md rule 9) keep their fields and meaning. The starter in an installed Linux is not changed, because nothing can change it there.

### Prerequisites

None.

### Review Authority

A blocking finding cites a requirement, criterion or use case above. New product behavior is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A release's server package asks for the lowest system level that its server needs, not for the level of the image it was built from. Today that is level 3 | UC-001, UC-004 | High | The cause | P-02, P-04 | Task |
| REQ-002 | A level 3 installation takes such a release with the normal automatic update: no user step, and no change to an installed Linux beforehand | UC-001, UC-004 | High | It must reach installations whose server is old | P-02, P-03 | Task |
| REQ-003 | The update keeps the user's work, sign-ins, settings, home folder and agent runtimes' sign-ins. Every agent runtime runs before and after | UC-002 | High | Nothing may be lost | P-02, P-06 | Task |
| REQ-004 | The Windows app's own screen shows no Docker command, in its text or its details. For an update refused because the Linux is too old, it says so in plain words, in English and Chinese | UC-003 | High | The command does nothing there | - | Task |
| REQ-005 | A change of the image's system part raises the image's level only. The level the package needs is raised only on purpose | UC-005 | High | Raising both together was the mistake | - | Task |
| REQ-006 | The level check fails when the package needs a level above the one every Windows installation has (3), and says that a way to replace the Linux on Windows must exist first | UC-005 | High | Wanted 3; FU-001 of autobyteus-845 | P-05 | Task |
| REQ-007 | Before a release publishes a server package, that exact package has been started on a released image that provides only the needed level, for both architectures. If it does not run there, it is not published | UC-005 | High | Otherwise the needed level is only a claim, and a wrong one breaks nodes instead of refusing them | P-04 | Solution Designer |
| REQ-008 | The documents say what each level means, when to raise which, and why | UC-005 | Medium | The earlier warning was written down and did not reach autobyteus-884 | - | Task |
| REQ-009 | After the validation passed and the change is merged into `personal`, one new beta that contains it is released as `RELEASE.md` describes, and the published beta is checked. Its notes say that Windows installations and Docker nodes that were stuck on an older server update by themselves again | UC-008 | High | A stuck installation gets the fix only with a release | `RELEASE.md` | User |
| REQ-010 | The published beta is proved on the user's own stuck PC, through the app's normal update | UC-008, UC-001, UC-002 | High | It is the installation the Task is about | P-01, P-02 | User |

## Acceptance Criteria

| AC ID | Requirement IDs | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | A server package built from this branch | Its `server-package.json` and its published description say `systemLevel` 3; the image's `/opt/autobyteus/system-level` says 4 | - | Unit test; the server image's build-only run |
| AC-002 | REQ-002 | UC-001, UC-004 | A node of a published level 3 release, with its own unchanged level and starter; the package from this branch, offered as a newer version from a test source with a test key | The starter accepts it, `succeeded`; health answers with the new version; after a restart it still runs the new version | Changed back to level 4, the same package is refused with `NEEDS_NEW_IMAGE` | Container test |
| AC-003 | REQ-002, REQ-003 | UC-001, UC-002 | The same on Windows in a separate test Linux made from a published level 3 archive, started as the app starts it, with a conversation, a setting, a sign-in file and a file in the home folder | The new version runs; all four are there and unchanged | - | Once on the Windows PC or a GitHub Windows machine. The user's own `AutoByteus` is not used |
| AC-004 | REQ-003 | UC-002 | A data folder whose Grok copy came from npm (`grok/<version>/node_modules/…` in use) on a level 3 image, then the new server | `grok --version` through the node's launcher answers at once and after the reconcile; the files in the Grok home are unchanged | - | Container check |
| AC-005 | REQ-004 | UC-003 | The update is refused with `NEEDS_NEW_IMAGE`, at once or after it was accepted | The screen names both versions and the plain reason, in English and Chinese; "autobyteus-docker" and "Docker" appear neither in the text nor in the details; Continue opens the old version; the log has the starter's message | Another failure shows its own message as today | Unit and component tests; a screenshot |
| AC-006 | REQ-005 | UC-005 | The system part is changed | The check asks for a new image level and hash and not for a new needed level | - | Unit test |
| AC-007 | REQ-006 | UC-005 | The needed level is set to 4; or above the image's level; or is missing | The check fails and names the reason; for 4 it names Windows | - | Unit test |
| AC-008 | REQ-007 | UC-005 | The package job of the server release, also build-only, for both architectures | The package runs on the released level 3 image and the job goes on | A package that needs more, or a server that does not start, fails the job before anything is signed or uploaded | The branch's build-only run; the script against a good, a refused and a broken package |
| AC-009 | REQ-008 | UC-005 | Reading the server's Docker README, GLOSSARY, RELEASE and the Windows section of the packaging document | They say the same: what the image provides, what the package needs, when to raise which | No text still says that existing nodes need a new image for a level 4 release | Review |
| AC-010 | REQ-009 | UC-008 | The change is merged and the release guide's checks pass | A new beta is published with all artifacts that `RELEASE.md` names; its server package descriptions say `systemLevel` 3 for both architectures; the run check passed for both in the release run | A failed check or job is handled as the guide says; the result names what is missing | Release report |
| AC-011 | REQ-010, REQ-002, REQ-003 | UC-008 | The user's PC with its server still on 1.5.19-beta.2 and level 3; the app takes the published beta | After the app's start the server runs the beta too, in the same Linux (level still 3); its data folder, `/home/vncuser` and the agent runtimes' sign-ins are there as before; no failure screen | If the PC was reinstalled or already updated by then, AC-003 stands for it and the report says so | On the PC, once, with a listing of the folders before and after. Nothing on it is changed to help the update. If an app window has to be restarted, tell the user first |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, one sentence on an existing screen. No Product design.
- English: "This version can't run on this PC yet. AutoByteus updates itself when a version can."
- Chinese: "这个版本暂时还不能在这台电脑上运行。有合适的版本时，AutoByteus 会自动更新。"

## Data Continuity And Acceptable Loss

- Persisted data affected: `No` new shape. The update runs the releases' existing data migrations, with the starter's existing copy and rollback.
- Accepted: the npm copy of Grok in the node's store is dropped (the user's decision DEC-012 of autobyteus-884); Grok itself, its sign-in and settings stay.

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| C3, `server-package.json` and the description | `systemLevel` stays "the level this package needs". Its value changes, not its meaning | DESIGN.md rule 9; `system-facts.mjs` | None: installed starters read it already |
| Docker Hub, `autobyteus/autobyteus-server` 1.5.16 by digest | Stays available for the release check | Read on 2026-12-30 | If it is removed, the job fails and names it |

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | The Task suggests to rebuild the Linux from the release archive. Do we? | No. The only difference between level 3 and 4 is where the image takes its Grok CLI from; the base image is the same digest. The current server ran on the old Linux after the number alone was changed: a real update in 90 seconds. A rebuild would download 2.8 GB, copy the home folder, need twice the disk space and replace a Linux that has nothing wrong. All three wanted results are reached without it. The user asked the same question | Solution Designer | Decided |
| DEC-002 | The user's idea: keep the home folder on a shared Windows folder, so that it survives a new Linux | Not needed: the Linux stays, so the home folder never moves. It would also make sign-in files readable to every Windows program | Solution Designer | Decided |
| DEC-003 | Keep one number and lower it to 3 again? | No. The image did change, and a future server may really need it. One number can't say both, which is how this happened | Solution Designer | Decided |
| DEC-004 | Does this change what the user decided for Grok (DEC-002 and DEC-012 of autobyteus-884)? | No. A node on an old image keeps Grok 1.x until the user presses Switch or takes a new image; updates don't change the channel. Only the refusal of the server update goes | Solution Designer | Decided |
| DEC-005 | Build the replacement of the Linux now, for a later level? | No. No release needs it. The check refuses such a release until it exists, and the rehearsed way is recorded in FU-001 | Solution Designer | Decided |
| DEC-006 | Release? | The Task asks for none. Without one, the user's PC stays on the old server, so I recommended a beta. The user: "Come on, of course, we need a new beta, very important." This approves one beta for this ticket. It approves no stable release | User | Decided |
| DEC-007 | Evidence decision asked by API/E2E for AC-001 and AC-008: the server image's build-only run on GitHub's machines needs a branch push, the user's GitHub login on this Mac and the release signing key. The tester has no GitHub access and its rules forbid that login. Who runs it? | The delivery engineer, before the merge, with `git` and `gh` as signed in on this Mac: rewrite the commit identities, run the secret check, push only the ticket branch, start the run with `build_only=true`, give API/E2E the run ID, the log lines and both digests. No tag, no release, the token is never read or printed. A failed run goes back as a finding and blocks the merge. The user, 2026-12-30, asked in the Solution Designer's conversation whether the delivery engineer may use his GitHub login for this trial build: "Of course it is able to use my GitHub login." | User | Decided |

## Traceability

| Requirement | Use Cases | Criteria |
| --- | --- | --- |
| REQ-001 | UC-001, UC-004 | AC-001 |
| REQ-002 | UC-001, UC-004 | AC-002, AC-003 |
| REQ-003 | UC-002 | AC-003, AC-004 |
| REQ-004 | UC-003 | AC-005 |
| REQ-005, REQ-006 | UC-005 | AC-006, AC-007 |
| REQ-007 | UC-005 | AC-008 |
| REQ-008 | UC-005 | AC-009 |
| REQ-009 | UC-008 | AC-010 |
| REQ-010 | UC-008 | AC-011 |

## Readiness Check

Content ready for approval: `Yes`. Approval recorded: `Yes`. Ready for architecture design: `Yes`. Remaining blocker: none.
