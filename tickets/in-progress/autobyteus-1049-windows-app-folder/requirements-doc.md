# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-004
- Package identifier: autobyteus-1049-windows-app-folder
- Request / ticket: autobyteus-1049 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run id `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-31
- Approved by and reference: `User`, 2026-12-31, for the way old copies are updated ("We don't move anything", DEC-006) and for the default place of the data (DEC-002); the rest by the Solution Designer within the direction, user informed.
- Exact approved requirements baseline / solution revision: SR-004 (the user's decisions are from SR-003; SR-004 sharpened the acceptance criteria and extended REQ-006 to a second, per-user copy)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- **Problem:** the app keeps all of a person's agents, chats, settings and sign-ins in `X:\AutoByteus\Linux`. The installer lets people install the program into `X:\AutoByteus`, and its own message suggests it. Then an ordinary update, or an uninstall with "Keep", deletes everything. This was reproduced on Windows with the released versions 1.5.21 and 1.5.22.
- **Affected:** everyone whose program is in `X:\AutoByteus` on the data drive. The user: "its very common". Every released Windows version has the error, stable v1.5.22 included.
- **Desired outcome:** the program has its own folder. The person's data sits beside it, in the folder the person chose, and no install, update or uninstall touches it unless the person asks to remove it.
- **Definition of success:** on Windows, a copy in `D:\AutoByteus` and one in `C:\AutoByteus`, with data there, are updated from a released version to this one and then uninstalled with Keep, and the data is still there and works.

```text
D:\AutoByteus\        the folder the person chose
   App\               the program: updates and uninstall only touch this
   Linux\             the person's agents, chats, settings and sign-ins
   downloads\         only during the first setup
```

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| A person with the program in `X:\AutoByteus` | Update, reinstall, uninstall with Keep | Loses nothing | The old version's uninstaller can't be changed |
| A new Windows user | Install into a folder of his choice | Program and data both go there | About 10 GB of data |
| Whoever prepares the next Windows release | Must know about this Task | Release notes carry the advice in REQ-012 | No release without the user's word |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Runs the installer on a PC without the app | Chooses a folder -> program installed in `App` inside it | Folder can't be written: message, back to the folder page | Changed | Program goes straight into the folder (`installer.nsh`) | REQ-001, REQ-009 | Normal |
| UC-002 | User | First start of the app | Setup proposes the folder the person installed into -> data goes to `Linux` beside `App` | Too little space there: another drive is proposed. No drive fits: today's message | Changed | Always `X:\AutoByteus`, another drive than C: first (`windowsSetup.ts:26-32,135-141`) | REQ-002, REQ-003, REQ-010 | Normal |
| UC-003 | System | The app installs an update; its program is in `X:\AutoByteus` | Update -> program now in `X:\AutoByteus\App`, app opens, data intact | See UC-012 | Changed | Data deleted, or the update fails (IN-1, IN-3) | REQ-004, REQ-005 | Normal: "its very common" |
| UC-004 | User | Runs a newer installer by hand over a copy in `X:\AutoByteus` | As UC-003, with the installer's pages | See UC-012 | Changed | Same data loss: same old uninstaller runs | REQ-004 | Normal: how people update when the app's own update is slow |
| UC-005 | User or system | As UC-003 or UC-004, but the copy was installed for all users | From the app: as UC-003, with Windows' permission question. By hand: the installer says to update from the app and not to uninstall | Permission refused: nothing changes | Changed | From the app: data loss. By hand: told to uninstall first, which deletes the data | REQ-004, REQ-006 | Normal: until 1.5.17 the installer offered "all users" |
| UC-006 | User | Uninstalls in Windows and keeps the data | Program gone, `Linux` and `downloads` stay, the next install finds them | - | Changed | Data deleted when program and data share the folder (IN-2) | REQ-005 | Normal |
| UC-007 | User | Uninstalls and answers Yes to removing the data | Program and data gone; the person's other files stay | Windows can't remove it: message, data kept | Changed | Works only for `X:\AutoByteus\Linux` (`installer.nsh:107`) | REQ-007 | Normal |
| UC-008 | System | Update of a copy in any other folder, e.g. `D:\Program Files\AutoByteus` | Updated in the same folder | As today | Passing through | Works; data is elsewhere | Same as current | Normal |
| UC-009 | User | Starts the app with data already set up | Goes straight to the server | As today | Passing through | `distribution()` accepts `X:\AutoByteus\Linux` only | Same, for data in any folder the app chose | Normal |
| UC-010 | User | Picks a Windows folder to share with agents | Shared | The app's own folder, a folder inside it or around it is refused | Changed | Only the fixed `X:\AutoByteus` is refused (`windowsSharedFolders.ts:16`) | REQ-008 | Normal |
| UC-011 | System | Setup continues after the restart for WSL, or after a broken download | Same drive and folder, download goes on where it stopped | As today | Passing through | Works | Same as current | Normal |
| UC-012 | System | During UC-003 to UC-005 a program file is busy, or the PC goes off | The update succeeds, or can be run again; data intact | - | Changed | Error window; the next try deleted the data (IN-3) | REQ-011 | One coincidence |
| UC-013 | Operational | The team's isolated test profile | Keeps its fixed folder and its own Linux | - | Passing through | `windowsDistribution.ts:9-19` | Same as current | Governing test contract |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| A person types a folder inside the Linux folder, such as `D:\AutoByteus\Linux`, as install folder | Contrived | Nobody has a reason to; even then only `App` in it would ever be removed | - |
| An old installer is run over the new layout and pointed back at `X:\AutoByteus` by hand | Contrived | It proposes `…\App` by itself; the person would have to download an old version and change the folder | `multiUser.nsh` reads `InstallLocation` |
| The person starts the uninstaller of 1.5.22 or earlier with the program in `X:\AutoByteus` | Real, but can't be prevented here | That program is already on the PC | REQ-012 |

## Scope Guardrail (Mandatory)

### In Scope

The use cases above that are `New` or `Changed`.

### Out Of Scope

- autobyteus-843's free choice of a data folder in the app, its notice and its download display (paused by the user).
- Moving existing data to another folder or drive.
- Moving copies that are in another folder than `X:\AutoByteus`.
- Removing a half-finished download when a person uninstalls before the setup ever finished (as today).
- macOS and Linux.

### Non-Goals

- Protecting a person who runs an already installed old uninstaller.
- Moving anything of an old copy, or a complete clean-up of it.
- A taskbar pin that keeps working for a copy that was in `X:\AutoByteus`.

### Preserved Behavior Boundary

UC-008, UC-009, UC-011, UC-013. Per-user installs ask for no administrator rights. Silent updates stay silent. A silent or update uninstall never removes data. The limits for free space stay: 10 GB on C: after setup, never below 5 GB.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites an approved requirement, acceptance criterion or use case it protects.
- New product behavior, policy or promises are a `Requirement Gap` and need approval.
- Adjacent concerns are follow-ups, not corrections.
- A reviewer's comment does not amend these requirements.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A new install, by hand or silent, puts the program into `App` inside the folder the person chose. `AutoByteus` is added to the chosen folder first when it is missing, as today. | UC-001, UC-004 | Critical | Program and data can never share a folder | Installer hooks exist (`customPageAfterChangeDir`, `customInit`) | Task 1; DEC-001 |
| REQ-002 | When the program is in such an `App` folder, the first setup puts the data beside it (`Linux`, `downloads`). On another drive, or for a program elsewhere, it uses `X:\AutoByteus`, as today. | UC-002, UC-011 | Critical | "it should be downloaded … inside the folder where user installed it" | - | User; DEC-002 |
| REQ-003 | The setup proposes the drive the program was installed on when it has enough space. A drive the person chose, or one that holds an unfinished download, goes first. Otherwise the first drive that fits, as today. | UC-002, UC-011 | High | Same words of the user | - | User; DEC-002 |
| REQ-004 | An update, or an installer run by hand, never deletes, moves or opens `Linux` or `downloads`, also when the installed copy is an earlier version in `X:\AutoByteus`, also while the Linux runs or Windows still holds its disk. For such a copy the installer works as for a new user: the program is installed into `X:\AutoByteus\App`, and nothing is moved. Its old program files are deleted afterwards as far as possible. | UC-003, UC-004, UC-005, UC-012 | Critical | The error itself; the old uninstaller runs during an update | Reproduced on Windows (IN-1 to IN-3) | Task 2, 3 |
| REQ-005 | An uninstall with Keep, a silent uninstall and the uninstall inside an update leave `Linux` and `downloads` as they are. A later install finds and uses them. | UC-006 | Critical | "when I uninstall … maybe we don't just remove the downloads" | Follows from REQ-001 and REQ-004 | Task 2; user |
| REQ-006 | When a copy for all users exists and it, or a per-user copy, is in `X:\AutoByteus`, an installer run by hand says to update from the app and not to uninstall, and changes nothing. | UC-005 | High | Following today's advice deletes the data | - | DEC-005 |
| REQ-007 | The uninstaller's question works for data in any folder the app chose, names that folder, and keeps the data by default. Yes removes the Linux and its empty folders, never other files. | UC-007 | High | Data is no longer only in `X:\AutoByteus` | - | Task 2 |
| REQ-008 | A folder that is, contains or is inside the folder holding the data can't be shared with agents. | UC-010 | High | Agents could otherwise change the disk file of their own Linux | - | Follows from REQ-002 |
| REQ-009 | No text of the installer or the app suggests installing into `X:\AutoByteus`. | UC-001 | Medium | - | - | Task 4 |
| REQ-010 | The first-start screen names the folder the data goes to, in English and Chinese, and also for each drive in the choice. | UC-002 | Medium | About 10 GB; the person must see where | - | DEC-002 |
| REQ-011 | A busy file or an interruption never puts the data at risk. The old program still opens until the new one is installed, and the update can be run again. | UC-012 | High | Today the second try deleted the data | - | Task 3 |
| REQ-012 | The release notes text for this change tells people whose program is in `X:\AutoByteus` to update before they uninstall. | - | High | The only case that can't be protected | - | Task comment |
| REQ-013 | The shortcuts on the Start menu and the desktop open the new program after such an update. | UC-003, UC-004 | Medium | - | The template makes them anew | - |

## Acceptance Criteria

"Old copy" is a published version, 1.5.22 or earlier. "Data" is a real WSL distribution named `AutoByteus` with a marker inside, plus a file in `downloads`.

| AC ID | REQ IDs | UC IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-004 | UC-003 | Old copy and data in `D:\AutoByteus`; Windows has released the disk; updated as the app does it (`--updated /S --force-run`) | Program in `D:\AutoByteus\App`; marker, disk and `downloads` file unchanged; `AutoByteus.exe` and `resources` gone from `D:\AutoByteus` itself; the app opens | - | Windows runner. This is the case that lost data |
| AC-002 | REQ-004 | UC-003 | Same in `C:\AutoByteus` | Same | - | Windows runner |
| AC-003 | REQ-004 | UC-003 | Same as AC-001 with the Linux running, and once more right after it stopped | Same, without a window that waits | - | Windows runner |
| AC-004 | REQ-004, REQ-001 | UC-004 | Same copy; the new installer is run by hand; then once more over the result | Same; the program is in `D:\AutoByteus\App` after both runs, never in `App\App` | - | Windows runner, both runs through the pages |
| AC-005 | REQ-005 | UC-006 | After AC-001 and AC-002: uninstall with Keep, and silent | `App` gone; marker, disk and `downloads` file unchanged; the entry in Windows' list is gone; a new install starts with the same data | - | Windows runner |
| AC-006 | REQ-001, REQ-005 | UC-001 | New installs into `D:\AutoByteus`, `D:\Program Files`, the proposed folder, and a folder with a space and Chinese characters | Program in `<folder>\AutoByteus\App` (`D:\AutoByteus\App` for the first) | A folder without rights: message, back to the page, nothing left | Windows runner |
| AC-007 | REQ-002, REQ-003 | UC-002, UC-011 | First setup after AC-006 | Data in `<folder>\AutoByteus\Linux` and it starts, also with the space and Chinese characters | Program's drive too small: the next drive that fits, in `X:\AutoByteus` | Unit tests; one real import per kind of path on a runner |
| AC-008 | REQ-003 | UC-011 | A drive holds an unfinished download, or was chosen before the restart | That drive goes first | - | Unit tests |
| AC-009 | REQ-004 | UC-005 | Old all-users copy with data in `D:\AutoByteus`, updated as the app does it | As AC-001 | Permission refused: nothing changed | Windows runner. Its account is an administrator, so the step where the installer asks Windows for permission needs an account without those rights; when that can't be done there, API/E2E asks for an evidence decision |
| AC-010 | REQ-006 | UC-005 | Same copy, installer run by hand | The new message; nothing changed | Any other all-users copy: today's message | Windows runner |
| AC-011 | REQ-007 | UC-007 | Data in a chosen folder; uninstall, answer Yes | Linux gone, empty folders gone, a person's own file in the folder still there | - | Windows runner |
| AC-012 | REQ-008 | UC-010 | Data in `D:\Apps\AutoByteus` | Sharing `D:\Apps`, `D:\Apps\AutoByteus` and `…\Linux` is refused; `D:\Work` is accepted | - | Unit tests |
| AC-013 | REQ-009, REQ-010 | UC-001, UC-002 | Read the texts | No suggestion of `X:\AutoByteus`; the folder is shown in both languages | - | Unit tests; screenshots |
| AC-014 | REQ-011 | UC-012 | A program file of the old copy is held open during the update | Update succeeds, data intact; that file may stay | - | Windows runner |
| AC-015 | REQ-011, REQ-013 | UC-012 | The installer is ended when `App\AutoByteus.exe` exists and the copy isn't finished; the update is then run again. Once per user, once for all users | Before the second run the old program is still there; after it the update is complete, the shortcuts point to `App\AutoByteus.exe`, the old program is gone, data intact | - | Windows runner |
| AC-016 | - | UC-008 | Old copy in `D:\Program Files\AutoByteus`, data in `D:\AutoByteus`, updated | Same program folder, data intact | - | Windows runner |
| AC-017 | REQ-013 | UC-003 | After AC-001 | Start menu and desktop shortcuts point to `App\AutoByteus.exe` | - | Windows runner reads the shortcut targets |
| AC-018 | REQ-004 | UC-003 | The next update after AC-001 | Stays in `App`, data intact | - | Windows runner: run the new installer twice |
| AC-019 | REQ-012 | - | Read the change's release text and the packaging doc | Advice and layout are there | - | Review |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, texts only. No Product design: the existing size line and drive list gain the folder.
- Product design fields: `N/A — not applicable`.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Constraint | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-004 | Reliability | At no moment does a failure or a power cut leave the data deleted or moved | Every step of the update | AC-014, AC-015 |
| QR-002 | REQ-004 | Security | A per-user install or update still needs no administrator rights | - | Existing checks |

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes`. The WSL disk of every Windows user.
- Must be preserved: all of it, where it is. It is never moved.
- Acceptable loss: the old program's own files; a taskbar pin of such a copy.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| electron-builder's installer templates 25.1.8 | Order of hooks and registry keys as read | Investigation notes, IT-1 to IT-8 | A later version can change it; the installer test checks the version read |
| Published old versions | Their uninstaller deletes its whole folder | Reproduced | Can't be changed |

## Supplemental Artifacts

None.

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | WSL imports into a folder with spaces and Chinese characters | People in China name folders in Chinese | AC-007 on a runner, early | Open |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How to keep program and data apart | The whole Task | (a) refuse `X:\AutoByteus`; (b) program in `App` inside it; (c) leave them together and teach every later uninstaller to spare the data (843) | (a) refuses what people naturally choose. (c) needs a guard in every later version, and one mistake deletes everything. (b) makes the loss impossible by position. | Solution Designer | Decided; shown to the user |
| DEC-002 | Where the data goes by default | About 10 GB | Today: the drive with most space other than C: | The user: "by default, it should be downloaded … inside the folder where user installed it … because I installed the software into this folder and then it should be downloaded there." So a default install on C: now keeps its data on C: when at least 10 GB stay free there; the screen names the folder and offers Change. | User | Decided |
| DEC-003 | Which existing copies change to `App`? | Paths others rely on | Only `X:\AutoByteus` can meet the data | Only those on an update. An installer run by hand uses `App` always. | Solution Designer | Decided |
| DEC-004 | A taskbar pin of such a copy | It opens nothing afterwards | Leave it, or rewrite the pin's shortcut | Leave it. Few people use the Windows app; the user wants the simplest way. | Solution Designer, from DEC-006 | Decided |
| DEC-005 | All-users copy, installer run by hand | Today's advice deletes the data | Only a text; or start the update from the installer | Only the text. | Solution Designer, from DEC-006 | Decided |
| DEC-006 | How to treat a copy that is already in `X:\AutoByteus` | Simplicity against a complete clean-up | SR-002 moved the old program aside, with a way back | The user, 2026-12-31: "just update the software as if like the user completely is a new user, they installed it from scratch. We don't move anything … if due to this moving it causes tons of issues for us, then let's drop that … we still don't have many users." And: "it's like a very simple, let's say, in the next upgrade, for example, and then I would be fine." The data still stays: not running the old uninstaller is one deleted registry value. | User | Decided |
| DEC-007 | Evidence decision: where to prove AC-001 to AC-007, AC-009 to AC-011 and AC-014 to AC-018 | No installer behavior of this change has run on Windows | Push the ticket branch and a throwaway test branch to the public repository, for GitHub `windows-2025` runners; or leave the criteria unproven | Push both. The Task names these runners, `RELEASE.md` requires the build-only run on the ticket branch for Windows packaging, and the Task ends with a merge into the same public repository. That the error is readable before a release is a low risk: nobody can use it against a person from outside. Unproven would be the larger risk, because the error deletes data. Nothing is published; no tag, merge or push to `personal`. A standard account created on the runner for AC-009 is part of this. Untested scope accepted: none. | Solution Designer | Decided |

This replaces, for the default folder, 843's approved "`AutoByteus Data` next to the program folder" (its REQ-001, DEC-001). 843's record gets a note.

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, UC-004 | AC-004, AC-006 |
| REQ-002 | UC-002, UC-011 | AC-007 |
| REQ-003 | UC-002, UC-011 | AC-007, AC-008 |
| REQ-004 | UC-003, UC-004, UC-005, UC-012 | AC-001 to AC-004, AC-009, AC-018 |
| REQ-005 | UC-006 | AC-005, AC-006 |
| REQ-006 | UC-005 | AC-010 |
| REQ-007 | UC-007 | AC-011 |
| REQ-008 | UC-010 | AC-012 |
| REQ-009, REQ-010 | UC-001, UC-002 | AC-013 |
| REQ-011 | UC-012 | AC-014, AC-015 |
| REQ-012 | - | AC-019 |
| REQ-013 | UC-003, UC-004 | AC-017 |

UC-008, UC-009 and UC-013 are preserved: AC-016, AC-001 (the app opens on existing data) and the existing tests.

## Architecture Phase Input

- Paths to map: all use cases above.
- Constraints: the old uninstaller must not run for a copy in `X:\AutoByteus`; the data is never moved.
- Deferred to design: hooks, order of steps, all-users flow.
- Risks: installer behavior can only be proven on Windows.

## Readiness Check

- Every use case listed with evidence: `Yes`
- Scope and non-goals clear: `Yes`
- Testable and traceable: `Yes`
- Supported scenario basis, rejected ones recorded: `Yes`
- Product design: `N/A`
- Decisions visible with reasoning: `Yes`
- Content ready for approval: `Yes`
- Approval recorded: `Yes`
- Approved package ready for architecture design: `Yes`
- Remaining blocker: none
