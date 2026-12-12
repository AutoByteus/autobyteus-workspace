# Requirements Document: autobyteus-808, Shared folders and computers you manage, in the Computer Engine

## Document Status

- Status: `Approved` (2026-12-12). The founder's open points (DEC-018, DEC-004's flow, DEC-012's details, DEC-016) are settled by the flow and the mock he reviewed and changed (DEC-024…DEC-031).
- Current solution revision ID: `SR-025` (approved baseline `SR-016`; SR-017…SR-025 add clarifications from the design, its reviews and validation: UC-023, UC-024, DEC-032…DEC-043, the AC-004/AC-005 wording, the REQ-022 wording; intended behavior unchanged)
- Package identifier: `autobyteus-808-share-any-folder`
- Request / ticket: Project Task autobyteus-808 (project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), carrying the founder's decisions
- Requirements owner: Solution Designer (`solution_designer_203abb71c38646eba7fc166f1d02fb3c`)
- Date: 2026-12-12
- Approved by and reference: the Solution Designer, 2026-12-12, under the founder's delegation, after validating the final mock (design `shared-folders-808` at `0ef290c6`) against the flow: consistent across screens, the engine card and the Computers tab, states and messages, en and zh-CN (160 texts each). **Approval delegated** by the founder (2026-12-12): "you validate the UI design again, validate the consistency, the logical flow … it's automatically approved when you think that it follows correct logic and correct flow and consistent as well." The Solution Designer's pass of the final mock approves the mock and these requirements together; the founder is informed.
- Exact approved requirements baseline / solution revision: `SR-016` (this document and `shared-folders-flow.md` as committed with this status)
- Behavior-defining supplements and their approved versions: `shared-folders-flow.md` (SR-016); the Product Team's UI mock, design repo `autobyteus-web-design`, branch `design/shared-folders-808`, commit `0ef290c6` (the Product Team closed its ticket on 2026-12-12, merged into `personal` at `cf2251e8`, `0ef290c6` its ancestor; UI/UX spec, screenshots VIS-001…VIS-064 and review notes at `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-folders-808/`)

## Problem And Desired Outcome

- Problem:
  - A computer can share a host folder only inside the folders the Computer Engine's virtual machine (VM) mounts at its start (`SHARED_FOLDER_ROOTS`; on the Mac `/Users`, `/Volumes`, `/private`).
  - On Linux that approach cannot even start: Lima refuses `/home`, `/tmp` and other system paths as mount points (P-2b run 1).
  - There is no way in the app to choose folders. Today an agent passes any absolute path, and the user is not asked.
- Desired outcome, in the founder's direction:
  - (FR-1) Any folder can be shared: "we definitely need to support share any folder … otherwise, there is a huge limit".
  - (FR-2) The easiest path is creating a new folder in the app.
  - (FR-3) For each folder, the user chooses: "Read" or "Read, write".
  - (FR-5, 2026-12-12, the founder via the PM, garbled transcript, reading to confirm) "When I install this computer extension … Then use a master input folder": one folder that exists once the Computer Engine is installed, where the user puts files for computers.
  - (FR-6, 2026-12-12, the founder, scope added to this ticket: "I wouldn't make it its own ticket. I want it to be done in this ticket.") **Computers you manage**: on the Computer Engine's page the user sees every computer, opens and closes them, and creates computers, either plain or with AutoByteus inside, which are kept until the user deletes them. Agents list the user's computers and use them by name, not only create new ones.
  - (FR-4, 2026-12-12) The user's list is mandatory and the only way in: "should always ask a user … in the UI … which folder. … it's like a configuration, you put the folder there … it's like mandatory … instead of like the machine, like a reader, all those top level".
- Observable definition of success:
  - From the Computer Engine's install, the user has one folder, **AutoByteus-Shared**. Anything put in it (files, new folders) reaches computers without any restart.
  - The VM and every computer see only AutoByteus-Shared, the other folders the user put in the list, and each computer's own workspace.
  - Any folder the user can read can be put in the list, except the refused places.
  - A folder the user did not put in the list never reaches a computer, whoever asks.

### What the VM and a computer can read, before and after (PM condition 1, plain words)

| | Before (today, Mac) | After (Mac and Linux) |
| --- | --- | --- |
| **The Computer Engine's VM can read** | everything the user can read in `/Users` (all homes, ~/.ssh and the AutoByteus data included), `/Volumes` (other disks) and `/private` (`/tmp`, `/var`, `/etc`). | **only `~/AutoByteus-Shared`, the other folders in the user's list** (as they were when the engine started), and the computers folder. Nothing else of the user's computer: no home folder, no ~/.ssh, no AutoByteus data. **Much narrower than today.** |
| **The VM can write** | only the computers folder (`<AutoByteus data>/computers`: each computer's workspace). | the computers folder, `~/AutoByteus-Shared`, and the other listed folders set to "Read, write". |
| **Read-only enforced by** | macOS (the share is read-only at the hypervisor). | for the other listed folders: macOS on the Mac, QEMU on Linux (held even after the VM's root remounts read-write, P-2b). Inside `~/AutoByteus-Shared`: by each computer's container, the same wall that keeps computers apart, because that folder is writable for the VM so its access choices need no restart. |
| **A computer (the container) sees** | its workspace (rw), its node's run memory (rw, a computer with AutoByteus) and the shared folders an agent chose for it (ro), anywhere inside the roots. | its workspace, its node's run memory, and the listed folders (or folders inside them) the agent chose for it, each with the access the user set. Nothing else. |
| **Who decides** | the agent, with AutoByteus's refusals as the check. | **the user**, through the list; the agent only picks from it. The refusals stay as a second check. |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| The user (non-technical included) | decide what computers may see, give them files | AutoByteus-Shared (Open, put things in it), Add folder for anything else, one access per listed folder | no paths, no terminal; told plainly when a change needs the engine to restart |
| The agent | create a computer with the user's files | uses folders from the list by name | never shares a folder outside the list; asks the user to add it |
| The founder | product direction | the list is mandatory; any folder; read or read-and-change | approves the requirements, the design and the UI mock |
| The Linux PTM (autobyteus-27) | the Linux engine build | one mechanism for both OS (C-2) | its `mountPointOf` takes the place in the VM from core |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User (via agent) | An agent calls `create_computer` with `sharedFolders` naming a listed folder (`{name}`), or a path inside a listed folder (`{path, name}`) | The folder is at `/home/autobyteus/shared/<name>` with the listed folder's access | Not in the list → `COMPUTER_SHARED_FOLDER_NOT_LISTED`: the agent is told to ask the user to add it (UC-013). A refused place → `COMPUTER_SHARED_FOLDER_INVALID` (UC-007). Listed but not yet in the running engine → `COMPUTER_SHARED_FOLDER_PENDING` (UC-012). | Changed | Any absolute path inside the roots (`computer-inputs.ts:41`); none on Linux | Only from the list | Supported: FR-1, FR-4 (DEC-004) |
| UC-002 | User | Computer Engine card → AutoByteus-Shared → Open; makes a folder or puts files in it in Finder/Files | Computers created from now on can use it, also while other computers run: no restart. It has AutoByteus-Shared's access. (No "New shared folder" button: DEC-028.) | — | New | No current supported behavior | As described | Supported Normal: FR-2, FR-5 (DEC-002, DEC-018) |
| UC-014 | System / User | The Computer Engine is installed (or, on a node where it already is, its first start after this change) | Core creates `~/AutoByteus-Shared` when it is missing, and every engine start shares it with the VM. The card shows it at the top of the list with its access and Open; the folders inside it are not listed (DEC-025). A folder the user makes in Finder/Files inside it is usable by name at once, with no restart. | The folder already exists → used as is, files kept. Deleted by the user → made again, empty, at the next engine start. | New | No current supported behavior | As described | FR-5 (DEC-018, reading to confirm) |
| UC-003 | User | "Add folder" → the system folder picker (which can also make a new folder) | Checked (UC-007); listed under its own name ("Read") | A refused place → its reason, not added | New | No current supported behavior | As described; **the core of the list** | Supported Normal: FR-4 (DEC-005) |
| UC-004 | User | A listed folder: Open, Copy path, Remove from list | Open shows it in Finder/Files; Copy path copies its path; Remove takes it off the list and keeps the folder and files | Folder gone from disk → shown as missing; Remove works | New | No current supported behavior | As described | Supported Normal: FR-2 proposal |
| UC-005 | User → agent | "use my folder invoices" → the agent passes `{name: "invoices"}` | As UC-001 | Unknown name → `COMPUTER_SHARED_FOLDER_NOT_LISTED`, listing the names | New | No current supported behavior | As described | Supported Normal: FR-2 |
| UC-006 | System | The engine starts (the first computer when none runs, or a restart) | The VM gets exactly the listed folders (each with its access) and the computers folder | A listed folder missing on disk → left out, shown as missing; the engine still starts | Changed | VM mounts the 3 roots + the computers folder (`computer-folders.ts:91`) | As in the before/after table | FR-4 |
| UC-007 | System | A folder given to the list, or to `create_computer`, is a refused place | Refused with its reason | — | Changed | `resolveGivenFolder` by path, plus "inside a root" | The refusals and the never-list stay as a second check, and hold under any name of the folder (REQ-002) | Founder's keep-list; PM condition 2 |
| UC-008 | System | The user adds or changes a file in a shared folder while a computer runs | The computer sees it | — | Passing through (never measured on the Mac) | Linux P-2c: live with 9p `mmap` | Live within 5 s (REQ-010) | FR-2 |
| UC-009 | System | Two computers, each with its own shared folders | Each sees only its own | — | Passing through | 770 AC-003 (CEL-03) | Same as current, re-proved on both OS | 770 AC-003 |
| UC-010 | Contract | The Linux build (autobyteus-800/27) takes the mechanism | One `start` contract on both OS | — | Changed | C-2: the VM shows each host folder at its own path | Core names each folder's place in the VM; the package mounts it there (C-2, `mountPointOf`) | PM split |
| UC-011 | User | Sets AutoByteus-Shared, or a folder he added, to "Read" (the default) or "Read, write"; everything inside it has that access | AutoByteus-Shared: for computers created from now on. An added folder: as UC-012. | "Read, write" refused where computers may only read (REQ-014) | New | No current supported behavior | As described | FR-3 (DEC-012) |
| UC-012 | User | Changes the list for a folder **outside** `~/AutoByteus-Shared` (adds, removes, changes access). Inside it, nothing waits. | **No computer running:** the change is ready at once (the engine is stopped; its next start uses the list). **Computers running:** the list shows "Waiting for the Computer Engine to restart", with two choices. "Restart now" names the computers that will close and asks first. "Later" applies by itself when the last computer has closed. | The user cancels "Restart now" → nothing closes; the change keeps waiting | New | No current supported behavior | As described | FR-4; Lima mounts are fixed while the VM runs (DEC-004) |
| UC-013 | User ← agent | An agent needs a folder that is not in the list | The agent tells the user which folder it needs and asks them to add it in the list. It never shares a folder silently. | — | New | Today an agent shares any path without asking | As described | FR-4 (DEC-016) |
| UC-015 | User | The Computer Engine's page → Computers | Every computer of this node: the user's kept ones (running or stopped) and the agents' temporary ones, each with its kind, its owner (the user, or the agent and conversation), its folders and its state. Open shows its screen; Start / Stop for kept ones; Close for temporary ones. | — | New | No current supported behavior: computers appear only in the creating conversation's Computers tab (`listForRun`) | As described | FR-6 |
| UC-016 | User | "New computer": a name, the kind (Plain / With AutoByteus), its folders ticked from the Shared folders list (each with its access) | The computer starts and opens. It is **kept**: it stays until the user deletes it. | 4 kept computers already exist → refused. 4 computers already running → it is created stopped, and the user is told why. A name already used → refused. | New | No current supported behavior | As described | FR-6 (DEC-019, DEC-020) |
| UC-017 | System | A kept computer through an engine stop and start (the last running computer closes, Restart now, AutoByteus quits or restarts) | It comes back **stopped**, with its logins, files and setup, and starts when the user or an agent uses it | Its folder is missing → it starts without it and says so | New | Today every computer is removed at the engine's start and the node's start (`sweepAtStart`, `removeLeftovers`) | As described | FR-6 |
| UC-018 | User → agent | "Use my computer Research" | The agent lists the computers it may use (`list_computers`) and works in "Research": commands, browser, files. A stopped one is started first. | A computer that does not exist, or one the agent may not use → a refusal naming the computers it may use. Agents never delete, rename or change a kept computer. | New | Today an agent uses only computers its own run created (`requireOwned`) | As described | FR-6 (DEC-021) |
| UC-019 | — | Withdrawn (DEC-026): no "Keep" on an agent's computer; the user makes a kept computer with New computer | — | — | — | — | — | — |
| UC-020 | User | Change a kept computer's folders, or its name | Applied at its next start, keeping its logins, files and setup | — | New | No current supported behavior | As described | FR-6 |
| UC-021 | User | Delete a kept computer (asked first) | Its container and its kept state go; its workspace folder on the host stays, as today | — | New | No current supported behavior | As described | FR-6 |
| UC-023 | System (via an application) | An application's run creates a computer (autobyteus-752) | Unchanged: the application's computer is temporary, owned by its run, reported `ready`/`removed` to the application. It appears in the Computer Engine's page list with its application as owner and no actions (DEC-037). | As today | Passing through (added SR-017) | `application-computers/*` (752) | Same as current | 752 |
| UC-024 | User | The Computers tab shows a running computer's screen (`/ws/computer-desktop`) | Unchanged for a running computer; a stopped kept computer shows the stopped tile with Start | — | Passing through (added SR-017) | `ComputersPanel.vue`, `DesktopTile.vue` | Same as current for running computers | 770 |
| UC-022 | System | A kept computer with AutoByteus inside after AutoByteus itself is updated | At its next start it runs the new release, keeping its data | — | New | Computers' nodes run this node's release (DESIGN rule 9); today none outlives a restart | As described | FR-6, DESIGN rule 9 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| The VM reads every top-level folder (the earlier option A) | Rejected by the founder | "instead of like the machine, like a reader, all those top level" | DEC-004 history |
| An agent adds a folder to the list, or makes a folder writable | Unsupported | Only the user decides (FR-4) | DEC-016 |
| A folder added while a computer runs appears inside that running computer | Not possible now | Mounts are fixed while the VM runs (Lima, both OS) | investigation notes, "Adding a folder to a running VM" |
| Syncing; a per-computer picker in the UI; Windows | Out of scope | Non-goals; Windows is autobyteus-792 | Task text; founder |

## Scope Guardrail (Mandatory)

### In Scope

UC-001…UC-007, UC-010…UC-022. UC-008 and UC-009 are re-proved. UC-023 and UC-024 pass through unchanged.

### Out Of Scope

- The Linux engine build: autobyteus-800/27.
- Windows: autobyteus-792.
- The Computer Engine release: autobyteus-801.
- The first-pull wait (autobyteus-802).
- Agent packages: copied into the computer with `docker cp`, which reads on the host, so they are not shared and are unchanged.
- Adding folders to a running VM without a restart: follow-up FU-808-01.
- An in-app prompt where the agent asks and the user clicks Allow: follow-up FU-808-02.
- Applications' computers (autobyteus-752): unchanged; they stay owned by their application's runs.
- Other systems inside a computer, or other sizes: the two kinds, plain and with AutoByteus inside, at today's 6 GB / 4 CPUs.

### Non-Goals

- Syncing.
- A per-computer picker.
- Showing which computer uses which folder.
- Write access chosen by an agent.
- Writable program, system or hidden folders.

### Preserved Behavior Boundary

- 770 AC-003 (UC-009).
- The workspace and run memory folders.
- `/home/autobyteus/shared/<name>`.
- A running computer is never stopped without the user's explicit yes (or its own idle removal, as today).

### Prerequisites

None.

### Review Authority

As the template.

## Requirements

| REQ | Requirement | UC | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Any folder the user can read can be put in the Shared folders list, on Mac and Linux, except the refused places (REQ-002, REQ-004). Computers can share only listed folders, or folders inside them. | UC-001, UC-003, UC-005 | Must | FR-1, FR-4 | Lima mounts any folder at a non-system mount point (P-2b) | DEC-001, DEC-004 |
| REQ-002 | Refused, with a reason the user understands, when added to the list and again at each use:<br>- the home folder and every folder containing it;<br>- inside or containing ~/.ssh, ~/.claude, ~/.codex, ~/.grok, ~/.config, ~/.aws, ~/.gnupg, ~/.docker, ~/.kube, ~/.netrc, ~/Library, ~/.autobyteus*;<br>- inside or containing the AutoByteus data (engine folders, VM, computers folder) or the test vault;<br>- a folder named like a credential folder (`.ssh`, `.aws`, `.gnupg`, `.claude`, `.codex`, `.grok`, `.docker`, `.kube`, `.config`, `.autobyteus*`), wherever it is.<br>This holds under every name of the folder: a link, `..`, a bind mount, macOS's `/System/Volumes/Data/...`. | UC-007 | Must | Founder's keep-list; PM condition 2 | N/A | DEC-009 |
| REQ-003 | The VM reads only `~/AutoByteus-Shared`, the other listed folders and the computers folder. It writes only the computers folder, `~/AutoByteus-Shared`, and the other listed folders set to "Read, write". Another listed folder set to "Read" is read-only for the whole VM, enforced by the host, even after remounting. Inside `~/AutoByteus-Shared`, "Read" is enforced by the computer's container. | UC-006, UC-011, UC-014 | Must | FR-4, FR-5; isolation stronger than today | Linux P-2b (remount rw refused; a nested rw mount works); Mac: to measure | DEC-004, DEC-012, DEC-018 |
| REQ-004 | Never in the list (the second layer). Mac: under `/System`, `/dev`, `/cores`, `/home`, `/net`, hidden `/.*`. Linux: under `/proc`, `/sys`, `/dev`, `/run`, `/boot`, `/root`, `/lost+found`, `/cdrom`. | UC-007 | Must | `/proc/<pid>/environ` holds API keys; `/.vol` opens any file by number; `/System/Volumes/Data` is a second name for every folder | P-2b | DEC-004 |
| REQ-005 | Each computer sees only its workspace, its node's run memory and the folders chosen for it. | UC-009 | Must | 770 AC-003 | 770 CEL-03; P-2b | 770 |
| REQ-006 | Inside `~/AutoByteus-Shared`, every change (a new folder, an access change) applies to computers created afterwards, with no restart. A change to the list for any other folder reaches the VM at the engine's next start. With no computer running it is ready at once. With computers running, the user chooses "Restart now" (which names the computers that will close and asks) or "Later" (applies by itself after the last computer closes). No computer closes without that yes. | UC-012 | Must | Mounts fixed while the VM runs; PM condition 3 | Lima code: vz shares attached only before start (`attachFolderMounts`); Linux: no 9p hot-add (P-2b, Lima) | DEC-004 |
| REQ-007 | AutoByteus-Shared's row offers Open (Finder/Files); anything made or put in it is usable at once, with no restart. No separate "New shared folder" button (DEC-028). | UC-002 | Must | FR-2, met by AutoByteus-Shared and the picker's New Folder | N/A | DEC-002, DEC-006, DEC-028 |
| REQ-008 | Each listed folder offers Open, Copy path and Remove from list, which keeps the folder and its files. A folder missing on disk is shown as missing. | UC-004 | Must | FR-2 | N/A | DEC-010 |
| REQ-009 | "Add folder" adds a picked folder (the picker allows making a new one: Electron `showOpenDialog` `createDirectory`), checked like REQ-002/REQ-004. | UC-003 | Must | FR-4: the list is the only way in | Electron folder dialog exists (`electronApplication.ts:366`) | DEC-005 |
| REQ-010 | Files added or changed in a shared folder appear in a running computer within 5 s. | UC-008 | Must | FR-2 "live" | Linux P-2c: 9p `mmap` ≈ 0.08 s (the default `fscache` fails); Mac vz: to measure | ASM-001 |
| REQ-011 | `create_computer`'s `sharedFolders` takes `{name}` (a listed folder) or `{path, name}` (a path inside a listed folder). The description and the `autobyteus-computers` skill say so, and say to ask the user when a folder is missing. Every use re-checks REQ-002. | UC-001, UC-005 | Must | FR-2, FR-4 | N/A | DEC-016 |
| REQ-012 | One behavior and one `start` contract on Mac and Linux. | UC-010 | Must | PM split; Windows (792) reuses the list later | P-2b | — |
| REQ-013 | The user and agent docs explain the list, the access choice, the restart, the refusals and what the VM can see. | all | Must | PM condition 1 | N/A | — |
| REQ-014 | One access per list entry (AutoByteus-Shared, and each added folder): "Read" (the default) or "Read, write", set only by the user. Everything inside the folder has its access, including the folders inside AutoByteus-Shared; no folder has an access of its own inside another (DEC-024). "Read, write" only inside the home or on another disk (Mac `/Volumes/*`; Linux `/media/*`, `/mnt/*`); never inside a hidden folder or `~/Applications`. A change applies as REQ-006: at once for AutoByteus-Shared, at the engine's next start for an added folder. | UC-011 | Must | FR-3; DEC-024; a computer that can write `~/.local/bin` or `/opt/homebrew` could change what the user's computer runs | Lima `writable` per mount (P-2b) | DEC-012 |
| REQ-015 | A folder outside the list is never shared. `COMPUTER_SHARED_FOLDER_NOT_LISTED` names the folder and tells the agent to ask the user to add it in Settings → Extensions → Computer Engine → Shared folders. A listed folder the running engine does not have yet gives `COMPUTER_SHARED_FOLDER_PENDING`, with what the user can do. | UC-001, UC-013 | Must | FR-4 | N/A | DEC-016 |
| REQ-017 | `~/AutoByteus-Shared` exists from the Computer Engine's install. Core creates it when it is missing, keeps files already in it, and shares it with the VM at every engine start. The app shows it at the top of the list with its access and Open, and does not list the folders inside it (DEC-025): Open shows them in Finder/Files. An agent shares a folder inside it by its name (`{name: "invoices"}`), or the whole folder (`{name: "autobyteus-shared"}`); either way with AutoByteus-Shared's access. It is never refused by REQ-014's "read and change" places: it is in the home. | UC-014, UC-002 | Must | FR-5: one folder fixed when the VM is created needs no restart, ever | the same mount as the computers folder (P-2b, 770 P-3) | DEC-018 |
| REQ-016 | Up to 10 added folders besides `~/AutoByteus-Shared`. The 11th is refused with a plain message. | UC-003 | Must | Each added folder is one device of the VM. People add one or two (the founder: "no human being will just bother … to put 50"). | Mac P-1b: 18 shares start (8.2 s); 22 do not start (vz). 10 added + AutoByteus-Shared + the computers folder = 12, safely under 18. | DEC-017 |
| REQ-018 | The Computer Engine's page lists every computer of this node with its kind, owner, folders and state, and offers Open, Start/Stop (kept) and Close (temporary). Open goes to the right-side Computers tab with that computer selected (DEC-027); the tab lists the user's kept computers and this conversation's agents' computers in one list, no group headings; an agent's computer carries a Temporary tag. | UC-015 | Must | FR-6; also lets the user close computers instead of waiting for "Later" | `listComputers` exists | DEC-019 |
| REQ-019 | "New computer" creates a kept computer: name (1–40 characters, unique), kind (Plain / With AutoByteus), folders from the Shared folders list. | UC-016 | Must | FR-6 | today's create path (`computer-manager.ts:107`) | DEC-019 |
| REQ-020 | A kept computer keeps its logins, browser settings and files (its home and its workspace) when it stops, when the engine stops or restarts, when AutoByteus quits or restarts, when its folders change, when the engine updates and when AutoByteus is updated. Programs the user installed into its system (outside its home) are kept too, except when its folders change or a computer with AutoByteus inside moves to a new release: the computer is then rebuilt from its image with its home kept, and the user is told so before he confirms the change. It goes only when the user deletes it, or when the user removes the Computer Engine (asked first, naming the kept computers). | UC-017, UC-020, UC-022 | Must | FR-6 "kept until the user deletes it" | Mac P-2: the home in a named volume, the workspace on the Mac; kept through a forced node stop, an engine restart, a rebuild with other folders (Chromium starts with the profile, 1.8 s) and an in-place update. The system layer is kept by `docker start` and lost by a rebuild (measured). Linux PTM: containers come back Exited; a change of binds needs the container recreated (fact a). | DEC-020, DEC-022 |
| REQ-021 | Limits: at most 4 computers running at a time (as today, 6 GB / 4 CPUs each); at most 4 kept computers. A running kept computer unused for 30 minutes is stopped, not deleted. | UC-016, UC-017 | Must | memory; today's limit and idle time | `COMPUTER_LIMITS` | DEC-020 |
| REQ-022 | Agents: a new tool lists the computers the agent may use (its own temporary ones and the user's kept ones), and `run_in_computer` accepts a kept computer by name (there are no separate desktop tools: the agent tools are `create_computer`, `run_in_computer` and `destroy_computer`; clarified SR-017). Agents of the user's own conversations may use kept computers. Applications' agents may not. No agent deletes, renames or changes a kept computer. | UC-018 | Must | FR-6 | today `requireOwned` limits a run to its own computers | DEC-021 |
| REQ-023 | Withdrawn (DEC-026). An agent's computer shows Open and Close (asked first) only. | — | — | — | — | DEC-026 |
| REQ-024 | Quitting or restarting AutoByteus leaves running kept computers intact, within today's 5 s stop bound: quitting takes no longer than today. | UC-017 | Must | kept state must not be damaged | Mac P-2: the node's stop (3 s graceful, then forced) 3.2 s, right after a 1 MB write in a kept computer: the file intact (same SHA-256), Chromium back in 1.8 s; a desktop computer stops normally in 0.4 s; Docker's shutdown wait is 1 s | DEC-023 |
| REQ-025 | A kept computer With AutoByteus is paired with this node and controlled by this app, both automatically at creation: the app keeps its access credential as for a node added by its access code (today's computers keep it in memory during creation only, `computer-pairing.ts`), so it is listed in Settings → Nodes as controlled by this app and its ⋯ offers Open its AutoByteus (its own window, as the Nodes page opens a controlled node today; a stopped computer starts first); the pairing and the access survive its stops, engine restarts, rebuilds and release changes (a changed address updates its entry, no new pairing); an agent's temporary computer is paired only, as today (DEC-031). It runs this node's release; after AutoByteus updates, its next start uses the new release and keeps its data. | UC-022 | Must | DESIGN rule 9 | — | DEC-020 |
| REQ-026 | The Computer Engine updates in place, only when the user chooses. The card already shows "Update available" with the new version (today's extension catalog), and says what the update changes. Updating keeps the virtual machine, its kept computers and its images. A new Lima replaces only the program on the computer. A new Docker is replaced inside the VM and restarted. A new Ubuntu applies only to new installs: an existing engine keeps its system. When a step cannot be done automatically, the card shows the user what to do, step by step. | UC-017 | Must | The founder: "it's up to the user whether they want to update … you provide functionality to detect the new versions … I don't know if it can be done automatically. That's best. But if it cannot … put the instruction on the extension UI itself." | The card's update detection exists (`ExtensionCard.vue:17-39`). Mac P-2, measured: Lima 2.3.0 → 2.3.1 and Docker 29.10.1 → 29.10.2 in place: the Mac-side files replaced in 0.4 s while the VM is stopped; the new Lima starts the old VM (8.1 s); Docker replaced inside in 3.1 s; the VM, two kept computers, their volumes, the 4.7 GB desktop image kept; both start, Chromium back in 1.8 s. | DEC-022 |

## Acceptance Criteria

| AC | REQ | UC | Trigger | Expected | Alternate / Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-005 | UC-001, UC-003 | Listed test folders on each OS: outside the old Mac roots (`/opt/<t>`), in the home, on another disk, and on Linux under `/home` and `/tmp` | Each is shared at `/home/autobyteus/shared/<name>` with its file readable | — | real VM, both OS |
| AC-002 | REQ-002, REQ-004 | UC-007 | Each refused place by real path, link, `..`, second name (Mac `/System/Volumes/Data/Users/<u>/.ssh`; Linux a bind mount, or a stand-in), a folder containing the home, a `.ssh` copy on another disk, `/proc/...`, `/dev/...` | Refused when added and when used; no container started | — | unit tests on real temporary folders; second names on the real OS |
| AC-003 | REQ-005 | UC-009 | Two computers with different folders | Each container: only workspace, its own `shared/<name>`, and a node's memory | — | real VM, both OS |
| AC-004 | REQ-003, REQ-017 | UC-006, UC-014 | A started VM with two added folders, one "Read" and one "Read, write" | The VM's shared folders are exactly four: `~/AutoByteus-Shared` and the computers folder (always shared, writable for the VM) and the two added folders (each at `/host/r…` or `/host/w…` by its access); no other. The VM's root cannot write the "Read" one, also after `remount,rw`. A "Read, write" folder is writable from a computer, and the file belongs to the user. (Wording corrected SR-023: AutoByteus-Shared was left out of the list; the intended assertion is unchanged, REQ-003, REQ-017.) | — | real VM, both OS |
| AC-005 | REQ-003 | UC-006 | Same VM | Nothing else of the host is visible in the VM: not the home folder or any other folder of it (only `~/AutoByteus-Shared` inside it), and no AutoByteus data other than the computers folder (no database, settings, keys or logs). (Wording corrected SR-023: the computers folder is part of the AutoByteus data and is shared by design.) | — | real VM, both OS |
| AC-015 | REQ-006, REQ-007, REQ-017 | UC-002, UC-014 | A computer runs. The user makes "Invoices" and another folder in Finder inside `~/AutoByteus-Shared`, sets AutoByteus-Shared to "Read, write", and the agent creates a second computer with both. | The second computer has both, writable, at once. The first computer keeps running, unchanged. No restart is offered. | — | real VM, Mac; server tests |
| AC-018 | REQ-017 | UC-014 | Install the Computer Engine on a test node whose home has no `AutoByteus-Shared`, then on one where it exists with a file | Created in the first; kept with its file in the second; shown at the top of the list; in the VM after the engine starts | Deleted while the engine is stopped → made again at the next start | real VM, Mac; server tests |
| AC-006 | REQ-006 | UC-012 | (a) No computer runs; add a folder outside `~/AutoByteus-Shared`; the agent creates a computer with it. (b) A computer runs; add such a folder. | (a) It works, without any question. (b) The list shows "waiting". "Restart now" names the running computer and asks; on yes it closes and the next computer has the folder. With "Later", the agent gets `PENDING` until the last computer closes, then it works. | Cancel → nothing closes | real VM, Mac; server and UI tests |
| AC-007 | REQ-007 | UC-002 | AutoByteus-Shared's Open; a folder "Invoices" made in it | Finder/Files opens `~/AutoByteus-Shared`; "Use my folder Invoices" works at once | — | UI and server tests; Mac by hand |
| AC-008 | REQ-008 | UC-004 | A listed folder | Open, Copy path and Remove work; Remove keeps the files | Deleted on disk → "missing" | UI and server tests |
| AC-009 | REQ-009 | UC-003 | Pick `/opt/<t>`, then `~/.ssh` | The first is listed; the second is refused with its reason | — | UI and server tests |
| AC-010 | REQ-010 | UC-008 | A file added and one changed on the host while a computer runs | Both visible within 5 s | — | real VM, both OS |
| AC-011 | REQ-011, REQ-015 | UC-001, UC-005, UC-013 | `{name: "invoices"}` listed; `{path}` inside it; `{path}` outside the list; an unknown name | The first two work. The other two give `NOT_LISTED`, which names the folder and tells the agent to ask the user. | A listed folder replaced by a link to ~/.ssh → `INVALID` | server tests; one real-VM run |
| AC-012 | REQ-012 | UC-010 | The Linux engine on the final C-2 | AC-001, AC-003, AC-004, AC-005, AC-010 pass on Linux | — | Linux PTM's run |
| AC-013 | REQ-013 | — | Docs | They state the list, the access choice, the restart, the refusals and the VM's view | — | review |
| AC-014 | REQ-014 | UC-011 | "Read, write" for a folder in the home, applied | A computer creates, changes and deletes a file there; back to "Read" and applied → the next computer cannot write | — | real VM, Mac; server tests |
| AC-016 | REQ-014 | UC-011 | "Read, write" for `/opt/<t>`, `~/.local/<t>`, `~/Applications/<t>`, and a folder on a test disk | Refused for the first three, with the reason; allowed on the disk | — | server tests; both OS |
| AC-017 | REQ-016 | UC-003 | The 11th added folder | Refused: "up to 10 folders" | — | server test; the engine starts with 12 shares on Mac and Linux |
| AC-019 | REQ-018 | UC-015 | One kept and one temporary computer | Both listed with kind, owner, folders and state; Open shows the screen; Close removes the temporary one; Stop stops the kept one | — | UI and server tests; Mac run |
| AC-020 | REQ-019, REQ-020 | UC-016, UC-017 | Create "Research" (plain) with one folder; log in to a test site and write a file in its home; restart the engine; quit and start AutoByteus | "Research" is listed stopped, starts, and the login and file are still there | — | real VM, Mac; server tests |
| AC-021 | REQ-020 | UC-020 | Change "Research"'s folders (add one; switch one to "Read, write") | At its next start it has the new folders with their access, and the login and file are still there | — | real VM, Mac |
| AC-022 | REQ-021 | UC-016, UC-017 | 4 computers running; create a fifth kept one. Separately, 4 kept exist and the user creates another. Separately, a kept one is unused for 30 minutes. | The fifth is created stopped, with the reason; the fifth kept one is refused; the unused one is stopped, not deleted | — | server tests (shortened idle time) |
| AC-023 | REQ-022 | UC-018 | An agent in the user's conversation: "use my computer Research" | It lists, starts and works in "Research" | An application's agent → refused. Delete or rename → refused. | server tests; one real run |
| AC-024 | REQ-018 | UC-015 | An agent's temporary computer in the list | It offers Open and Close only; Close asks first and removes it | — | UI and server tests |
| AC-025 | REQ-024 | UC-017 | "Research" running with a file just written and a login; quit AutoByteus | AutoByteus quits within today's bound; at the next start "Research" starts with the file and the login intact | — | real VM, Mac |
| AC-026 | REQ-025 | UC-022 | A kept computer with AutoByteus inside; the node's release changes | At its next start its node reports the new release; its agents and data are there | — | server tests; Mac run with two local images |
| AC-027 | REQ-020, REQ-026 | UC-017 | A kept computer with a login and a file; the user updates the engine from a test package with older Lima and Docker pins to the current ones. Separately, Remove. | After the Update: the same VM, the computer starts with its login and file, and Lima and Docker report the new versions. Remove asks first, naming the kept computer. | An update step that cannot run automatically → the card shows the steps; nothing is deleted | real VM, Mac; package tests |

Release gate (PM condition 5): the Mac rerun on this Mac (CEL-03, CMP, the install, on the final package) with the founder's word, before any merge into personal.

## UI, Interaction, And Experience Requirements

- Applicable: Yes. Product Team design ticket `shared-folders-808`, approved (`0ef290c6`) and closed; spec at `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-folders-808/ui-ux-spec.md`.
- Placement (DEC-015, the founder): in the Computer Engine's card, Settings → Extensions, once the engine is installed. Managed in the desktop app only, in this computer's own window (DEC-034).
- Required:
  - the list and its empty state;
  - AutoByteus-Shared (Open) and "Add folder" as the two ways in;
  - the access per folder, with refusals;
  - the "waiting for the Computer Engine to restart" state, with "Restart now" (names the computers that will close, asks) and "Later";
  - Open, Copy path, Remove, and the missing state;
  - what to tell the agent;
  - one line per access ("Read": the computer can read but never change; "Read, write": computers can change and delete files there).

## Quality And Non-Functional Requirements

| QR | Related | Area | Requirement | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-002 | Security | A refusal check takes under 200 ms for a folder 20 levels deep | unit timing |
| QR-002 | REQ-006, REQ-016 | Performance | The engine starts with 12 shares no more than 5 s slower than with 2 | Mac P-1b: 8.2 s with 18 vs 7.2 s with 4 |
| QR-003 | REQ-006 | Operability | "Restart now" finishes (old computers closed, engine stopped) within the engine's stop time measured in 770 (≈ 12 s on the Mac) plus 10 s; the next computer's start then takes the engine's start time (≈ 7 s) (DEC-036) | Mac rerun |

## Data Continuity And Acceptable Loss

- New persisted data: the Shared folders list (name, path, access), kept by the node outside the VM-writable computers folder.
- Must be preserved: the user's folders and files. The list never deletes or empties a folder.
- Acceptable loss:
  - "Restart now" closes the running computers, with the user's yes. Their containers go as at any removal; their workspace folders stay on disk, as today.
  - The list starts empty: nothing to migrate, because contract v3 and the package are unreleased.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Lima 2.3.1 | One mount per listed folder at a non-system mount point, with `writable`. Mounts are fixed while the VM runs. A new mount point applies at once; a changed option on an existing one applies one boot late (Linux P-2c). | validate.go:186; vz `attachFolderMounts` before start only; P-2b, P-2c | The design must not change an option on a kept mount point (access → mount point, design) |
| macOS vz | Read-only per share (`NewSharedDirectory(location, !writable)`). Apple documents a settable `share` on a running device, but Lima does not use it. | Lima source; Apple docs | FU-808-01 |
| QEMU 9p | `readonly=on` holds; `cache=mmap` live | P-2b, P-2c | — |
| Role contract C-2 (770) | `start { hostFolders: [{ path, writable, mountPoint }] }`: the listed folders and the computers folder; the place is core's (`vmPathOf`), the package mounts it there (`mountPointOf`) | 770 C-2; Linux design SR-009 | unreleased: changed in place |

## Assumptions

| ID | Assumption | Validation | Status |
| --- | --- | --- | --- |
| ASM-001 | vz virtiofs shows host changes within 5 s | Mac P-1 | Confirmed: ≤ 0.6 s for every kind of change |
| ASM-002 | vz accepts the shares under `/host`, writable beside read-only | Mac P-1, P-1b | Confirmed up to 18 shares (22 fail); start 7.2 s with 4, 8.2 s with 18 |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Any folder | Scope | Founder: "we definitely need to support share any folder … otherwise, there is a huge limit, that's not acceptable." | Any folder, through the list | Founder | Decided |
| DEC-002 | The main use case | Scope | Founder: "most users … just want to create a folder, and then put the folder there for the computer engine." | REQ-007 | Founder | Decided |
| DEC-003 | Team and order | Planning | Founder: "we do the task on the mac computer …"; "please work on the shared folder now … Afterwards, we come back to the Windows one." | 808 now, separate from 792 | Founder | Decided |
| DEC-004 | How folders reach the VM | Security; restarts | **History.** SR-001 recommended (A): the VM reads every top-level folder. The founder rejected it (2026-12-12, via the PM): "should always ask a user … in the UI … which folder … it's like mandatory … instead of like the machine, like a reader, all those top level". **Now:** only the listed folders reach the VM. **Options for applying a change:**<br>(B) Restart the engine at the next opportunity: by itself when no computer runs, or at once with the user's yes.<br>(C) Add folders to a running VM. Not available: Lima attaches vz shares only before start (its code), and QEMU 9p has no hot-add (`fsdev_add` does not exist). It could be built (FU-808-01): Apple's `share` property is settable on a running VM, and QEMU can hot-plug virtiofs, but that means our own VM launcher or a Lima change. Not measured.<br>(D) A file server of our own on the host. Not measured; slower; a new component.<br>(E) The founder's "master input folder" (FR-5): one folder, `~/AutoByteus-Shared`, fixed when the VM is created, so never a restart for anything put in it. | **E for everyday use, plus B for any other folder**, with the flow in REQ-006. What it costs users: only when they change the list while an agent's computer is running. Then they either wait until it closes (it closes by itself after its idle time) or say "Restart now", which closes the named computers: their browser pages and logins are lost, and their workspace files stay. With no computer running (the usual moment to set things up), a change is instant. | Founder | Decided (flow settled by the reviewed flow and mock, SR-016) |
| DEC-005 | "Add folder" (was "Add a folder you already have") | Scope | FR-4 makes the list the only way in | Included: the core of the list | Founder's direction (via the PM) | Decided |
| DEC-006 | Where the AutoByteus-Shared folder is, and its name | Visible; where the user's files live | `~/AutoByteus Shared` (with a space: the founder disliked it); `~/.autobyteus/computers/shared` (the founder's idea); `~/AutoByteus-Shared`; `~/AutoByteusShared`; `~/AutoByteus/Shared` | `~/AutoByteus-Shared`. Not inside `~/.autobyteus`, for three reasons: it is hidden in Finder, so users could not find it to drop files in; it is AutoByteus's private data (database, settings, keys), which the engine is deliberately kept away from (REQ-002); and the app's "reset server data" deletes it, which would take the user's files with it. Visible and in the home, beside Documents and Downloads. No space, as the founder asked. One level, so easy to find and to say. The founder (2026-12-12): "You will decide … I think you have a good recommendation, let's go for it." | Solution Designer (the founder delegated the choice) | Decided |
| DEC-007 | Name rules | Agents say the name | — | 1–40 characters: letters of any language, digits, spaces, `-`. In the computer: lower-case, spaces as `-`. Unique. | Solution Designer | Decided |
| DEC-009 | 770 DEC-008 ("inside a root") | — | — | Superseded by the list, and the refusals become stronger (REQ-002) | Solution Designer | Decided |
| DEC-010 | Remove from list | Data safety | — | Keeps the folder and files | Solution Designer | Decided |
| DEC-011 | Order of `computer-folders.ts` | Shared with the Linux branch | — | 808 merges first; Linux rebases | Solution Designer | Decided |
| DEC-012 | Read and change | Founder's direction; security | The founder (via the Product Team): "it's not only read … depends on the user … both okay"; "… can be both the read and write" | Per folder, chosen only by the user, default "Read", changeable at any time, applied as REQ-006. Only in the home or on another disk; never hidden or program folders. | Founder | Decided (details settled by the mock, DEC-024, DEC-029; SR-016) |
| DEC-013 | Running computers after Remove or an access change | Product Team's question | — | They keep what they got until they close | Solution Designer | Decided |
| DEC-014 | Names of picked folders | Product Team's question | — | The folder's own name when valid and free; else the user names it from a cleaned version | Solution Designer | Decided |
| DEC-015 | Where the list lives | Visible | The founder: "I think the extension should allow user to just put a certain folder there right" | The Computer Engine's card | Founder | Decided |
| DEC-016 | An agent names a folder outside the list | FR-4 | Share it silently (today), or refuse and ask the user | Refuse with `NOT_LISTED`. The agent asks the user to add it. Paths inside a listed folder are allowed, with its access. An agent never adds folders or changes access. | Solution Designer (within FR-4) | Decided (SR-016) |
| DEC-018 | One AutoByteus-Shared folder from install (the founder's "master input folder") | Removes restarts from the main use case | The founder (via the PM, transcript garbled): "When I install this computer extension … Then use a master input folder. This is what I mean". The PM's reading is to be confirmed with him. | `~/AutoByteus-Shared`, created from install and always shared; folders inside it by name; files already there kept. "Read" by default, "Read, write" per folder, enforced by the container inside it. Together with the list for any other folder (FR-1, FR-4), which needs a restart. | Founder | Decided (the founder reviewed and changed the mock built on it, SR-016) |
| DEC-017 | Size of the list | Each folder is one VM device | Mac P-1b: 18 shares start, 22 fail; the founder: be practical, people add one or two | Up to 10 added folders: far more than people use, and well under the measured limit | Solution Designer (the founder's direction) | Decided |
| DEC-019 | Computers you manage, in this ticket | Scope | The founder proposed it; I recommended a separate ticket; the founder: "I wouldn't make it its own ticket. I want it to be done in this ticket." Kinds: "one is without our product inside. Another option is …" (read as plain / with AutoByteus inside) | In 808: UC-015…UC-022 | Founder | Decided |
| DEC-020 | Lifetime and limits of kept computers | Memory, disk | — | Kept until deleted. They come back stopped after any engine stop. At most 4 running at a time, at most 4 kept, and an unused running kept computer is stopped after 30 minutes. A computer with AutoByteus inside follows the node's release. | Solution Designer | Decided (founder informed) |
| DEC-021 | Which agents may use a kept computer | Logins are in it | All agents; the user's own conversations; per computer | Agents of the user's own conversations, by name, as for folders. Not applications' agents: an application is a package that should not get the user's logins. No agent deletes, renames or changes a kept computer. | Solution Designer | Decided (founder informed) |
| DEC-022 | Kept computers and an engine Update that changes its pinned parts (a new Lima, Ubuntu or Docker), or Remove | Founder: "kept until the user deletes it" | Today's package deletes and recreates the VM when a pinned part changes (Linux PTM, fact c): a choice made in 770 when computers were temporary, not a necessity. The founder (2026-12-12): "Really? The engine has to be rebuilt? Why?"; then: "it's up to the user whether they want to just update or not … provide functionality to detect the new versions … if it can be done automatically. That's best. But if it cannot … put the instruction on the extension UI itself." | Update in place, on the user's choice (REQ-026): a new Lima or Docker CLI replaced on the computer while the VM is stopped, a new Docker Engine replaced inside the VM; a new Ubuntu image only for new installs. Never delete the VM in an Update; Remove asks first, naming the kept computers. Measured on the Mac (P-2). Updating the Linux system inside the engine (security updates) is follow-up FU-808-03. | Founder | Decided |
| DEC-023 | AutoByteus quitting with kept computers running | Fact b: the VM is stopped by force after 3 s | (1) Keep the 5 s bound; (2) stop kept computers normally first, quitting up to 15 s longer | (1). Mac P-2: the node's stop (3.2 s, forced) right after a 1 MB write kept the file intact and Chromium came back in 1.8 s; a desktop computer stops normally in 0.4 s, and the VM's 3 s graceful stop already stops Docker's containers (1 s shutdown wait). Waiting longer buys nothing measurable. Revised from (2), SR-008. | Solution Designer | Decided (founder informed) |
| DEC-024 | Access of the folders inside a folder | Simplicity | The founder (2026-12-12, on the mock): "Why do we need the sub folder permissions? To make it simple, just the parent folder and all the subfolders are inherited. That's it by default. Otherwise, it would become really complicated." | One access per list entry; everything inside inherits it; the folders inside AutoByteus-Shared are listed by name only (then not listed at all, DEC-025). | Founder | Decided |
| DEC-025 | Listing the folders inside AutoByteus-Shared | Many or nested folders | The founder (2026-12-12, on the mock): "Are we showing all the subfolders? What if there are many nested folders? … I think we don't have to, right?" | Not listed: AutoByteus-Shared is one row (access, Open, ⋯). New shared folder still creates a folder and opens it in Finder/Files. Agents name a folder inside it (`{name}`, checked on the disk when asked) or give a path inside it. | Founder | Decided |
| DEC-026 | "Keep" on an agent's temporary computer | Simplicity | The founder on the mock: "why there is open and keep"; Keep was my addition, not asked for | Withdrawn: an agent's computer shows Open (look in, step in) and Close (asked first; needed so the user can end computers for a folder restart). A computer that stays is made with New computer. | Solution Designer (founder questioned it; informed) | Decided |
| DEC-027 | Where a computer's screen opens from the Computer Engine's page | One place for screens | The founder on the mock: "in the right side of tabs, we already have computers. Why can't we show it there? … We cannot show it there, or we have to use one overlay?" No technical reason: the overlay came from the list being in Settings; the tab lists by the conversation's run today (`ComputersPanel.vue`, `listForRun`). | Open goes to the Computers tab, which shows the user's kept computers and this conversation's agents' computers in one list (REQ-018); no overlay. Managing stays on the engine's page. | Solution Designer (the founder's direction; informed) | Decided |
| DEC-028 | "New shared folder" beside "Add a folder you already have" | Simplicity | The founder on the mock: "why there is a new shared folder and then add a folder you already have. What's the difference? The new shader folder is already the one that you already have." | One button, "Add folder" (the picker can make a new folder). The everyday way is AutoByteus-Shared: Open, put things in it, no restart. "New shared folder" is dropped. | Solution Designer (the founder's direction; informed) | Decided |
| DEC-029 | The access labels | Short words | The founder on the mock: "Why don't you just read and write? Make it short … Normally, people make it very concise. It's like read, comma, write." | "Read" (the default) and "Read, write". No write-only choice: a folder computers can write they can also read (bind mounts have no write-only mode). | Founder | Decided |
| DEC-030 | The second kind's name | Short words | The founder on the mock: "We remove the inside, the word inside. There's no need to keep the word … with a plan or with the autobyteus" | The kinds are "Plain" and "With AutoByteus" (lower-case "with AutoByteus inside" in running text may stay as description). | Founder | Decided |
| DEC-031 | Paired vs controlled, for computers With AutoByteus | The founder (2026-12-12): "there's a difference between paired and have access code can control, right?" | Paired = node-to-node trust for handing work; controlled = the app holds the node's access credential. Today a computer gets the first only. | A computer the user makes: both, automatically; an agent's temporary one: paired only. | Solution Designer (the founder's question; informed) | Decided |
| DEC-032 | A kept computer With AutoByteus after the host's provider relay offer changes | Its node reads the offer from its environment, fixed when its container is made (`computer-manager.ts:370-378`) | Keep the old offer until a folder or release change; rebuild at its next start | Rebuild at its next start, keeping its home and node data (REQ-020's volumes): its node then uses the host's current providers. Its system layer is reset, as at a release change. Clarifies REQ-020. | Solution Designer | Decided (SR-017) |
| DEC-033 | A folder inside or containing a listed folder, or inside AutoByteus-Shared | One access per folder (DEC-024) | Allow (a folder would have two accesses); refuse | Refused when added, with its reason ("It is inside Tax 2025, which is already shared"; "It is inside AutoByteus-Shared: agents can use it by name"). | Solution Designer | Decided (SR-017) |
| DEC-034 | Where Shared folders and Computers are managed | Folders and the access code are this computer's | Every window; only this computer's own window | Only in the window of this computer's own AutoByteus (the embedded node). A window of another node shows a note instead: the folders are that computer's. Within DEC-015 "desktop app only". | Solution Designer | Decided (SR-017) |
| DEC-035 | `{name}` that matches both an added folder and a folder inside AutoByteus-Shared | Agents name folders | First match; refuse | Refused as ambiguous, naming both and asking for the path (`COMPUTER_SHARED_FOLDER_AMBIGUOUS`). One name, one folder otherwise. | Solution Designer | Decided (SR-017) |
| DEC-036 | What "Restart now" does | REQ-006 | Stop and start again at once; stop only | Stop: agents' computers close, kept ones stop; the engine starts again with the next computer, with the list. Nothing starts that nobody asked for. | Solution Designer | Decided (SR-017) |
| DEC-037 | An application's computers on the Computer Engine's page | 752's applications own them | Close like an agent's; list without actions; hide | Listed with the application as owner and no actions; "Restart now" names them among the computers that will close. | Solution Designer | Decided (SR-017) |
| DEC-038 | Where the user is told that a list change resets programs in kept computers (REQ-020: "told so before he confirms the change") | Architecture review ARCH-REV-001 AR-005: the flow told it only in Edit, yet an access change or a Remove from the list changes the folders of every kept computer using that folder | Tell it where the change is made; or read REQ-020 as Edit only | Tell it where the change is made: the access menu and the Remove dialog name the kept computers that use the folder and say they get the change at their next start, files, logins and browser settings kept, programs installed into their systems reset (the mock's Edit wording). Shown only when a kept computer uses it. Keeps REQ-020 as approved. | Solution Designer | Decided (SR-018) |
| DEC-039 | Where the empty Agents view of a computer's own window (UIS-006) shows | Code review CRR-001 CR-5: approved in the mock, no owner in the design | Only in a kept computer's window (the window would need to know its node is a computer: a new field in the desktop's node registry); in every other node's window | Every other node's window with no agents at all: "<name> has no agents yet", its line and New agent. The line is true of every other node, so one rule needs no new data; this computer's own window keeps today's empty state. | Solution Designer | Decided (SR-020) |
| DEC-040 | Evidence decision: how the VM criteria (AC-001, 003–006, 010, 014, 015, 018, 019–021, 023, 025–027) are proved before the release gate | API/E2E after CRR-002: they need a real Computer Engine VM; without it the round ends Blocked | (A) test-owned real-VM runs on this Mac now; (B) none until the release gate; (C) the release gate's run only | (A), with conditions in `evidence-decision-dec-040.md`: test HOME under /private/tmp, test disk under /Volumes, downloads in test folders, one heavy run at a time at load ≤ 20, cleanup by exact name, the founder's app, data, home and Docker untouched. AC-001's /opt/<t> moves to the final Mac run (the founder creates it). Defects surface before the release gate, which stays separate. | Solution Designer (within the founder's go for real-VM runs on this Mac, P-1/P-2; founder informed) | Decided (SR-021) |
| DEC-041 | Evidence decision: does AC-012 (the Linux engine on the final C-2) gate 808 | API/E2E API-REV-002: the Linux PTM's run has no receipt; the Linux designer was not reachable (`linux-handoff-note.md`) | Wait for the Linux PTM; accept unverified Linux risk; move AC-012 to the Linux build's gate | AC-012 is the Linux build's acceptance gate (autobyteus-27 / autobyteus-800), not 808's. 808's engine package is offered only on `darwin-arm64` (`computer-engine/extension.json` `platforms`, extensions `d2bf61e`), so no Linux node runs these VM changes until the Linux build ships, and that build may not release until AC-012 passes on Linux. 808 validates its Linux-relevant core rules that need no VM (REQ-004 Linux never-list, credential names, identity checks, C-2 `mountPoint` validation) with unit and integration tests. The Linux build must take `linux-handoff-note.md` (with CR-6: a running VM whose mounts changed starts again with them) before it builds; FU-808-05 (urgent) carries that to the Project Task Manager now. | Solution Designer (within REQ-012's verification, "Linux PTM's run"; founder informed) | Decided (SR-022) |
| DEC-042 | Which failed engine Updates show steps, and what they say (REQ-026, AC-027) | Code review CRR-005 CR-7 after API/E2E SKL-11: the VM did not boot during an in-place update; the card showed only the error; the design named "the steps text" without an owner | Steps per failure kind from the package (needs room past SR-019 and a contract code); one set of retry steps for every failed engine Update, owned by core's UI | Every failed Update of the Computer Engine shows the same steps under its error line: nothing was deleted and the installed version works; press Update again; if it fails again, restart the computer and press Update again; if it still fails, keep using the installed version and copy the error line when asking for help. A retry redoes every step because the stamp is written last. The package and the extension contract are unchanged. | Solution Designer | Decided (SR-024); its texts revised by DEC-043 |
| DEC-043 | What a failed engine Update leaves working, and what the steps promise (REQ-026, AC-027) | The Linux team's review of the shared contract (AR27-005, AR27-006), confirmed in 808's code: a failure after some programs were replaced left the old stamp, so the old version reported ready with mixed programs; a refused package publish was not restored, and a cleanup failure after a good publish counted as a failed Update; a successful Install kept an earlier Update's failure | (a) Keep DEC-042's promise "the installed version works": impossible once programs are replaced. (b) The stamp never certifies a program being replaced: after a mid-update failure the engine reads "Not set up: update it again" until an Update succeeds; nothing is deleted. (c) Roll programs back on failure: more steps that can fail too, and a guest roll-back needs the old Docker kept in the VM | (b). Before the first replacement the stamp marks the programs being replaced; every stamp write is atomic; Update again redoes every step. Core restores the installed package when its publish is refused; a leftover old folder after a good publish is logged, not a failure; Install clears an earlier Update's failure. The steps' title says "Nothing was deleted: your computers and their files are kept." and step 3 says "If it still fails, copy the line above when you ask for help." A failure before any replacement (a download) still leaves the installed version working. Supersedes DEC-042's text "the installed version works" and its "keep using" step | Solution Designer | Decided (SR-025) |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, UC-003, UC-005 | AC-001, AC-012 |
| REQ-002 | UC-007 | AC-002, AC-009, AC-011 |
| REQ-003 | UC-006, UC-011 | AC-004, AC-005, AC-012 |
| REQ-004 | UC-007 | AC-002 |
| REQ-005 | UC-009 | AC-001, AC-003 |
| REQ-006 | UC-012, UC-002 | AC-006, AC-015 |
| REQ-007 | UC-002 | AC-007 |
| REQ-008 | UC-004 | AC-008 |
| REQ-009 | UC-003 | AC-009 |
| REQ-010 | UC-008 | AC-010 |
| REQ-011 | UC-001, UC-005 | AC-011 |
| REQ-012 | UC-010 | AC-012 |
| REQ-013 | all | AC-013 |
| REQ-014 | UC-011 | AC-014, AC-016 |
| REQ-015 | UC-001, UC-013 | AC-011 |
| REQ-016 | UC-002, UC-003 | AC-017 |
| REQ-017 | UC-014, UC-002 | AC-015, AC-018 |
| REQ-018 | UC-015 | AC-019 |
| REQ-019 | UC-016 | AC-020 |
| REQ-020 | UC-017, UC-020, UC-022 | AC-020, AC-021, AC-027 |
| REQ-021 | UC-016, UC-017 | AC-022 |
| REQ-022 | UC-018 | AC-023 |
| REQ-023 | withdrawn | — |
| REQ-024 | UC-017 | AC-025 |
| REQ-025 | UC-022 | AC-026 |
| REQ-026 | UC-017 | AC-027 |

## Architecture Phase Input

- C-2: `start { hostFolders: [{ path, writable, mountPoint }] }`.
  - `hostFolders` = `~/AutoByteus-Shared` (writable, always) + the other listed folders (present on disk) + the computers folder.
  - `mountPoint` = core's `vmPathOf` (a `/host…` place, never a Lima system path).
  - The package's `mountPointOf` returns it after checking.
  - Since P-2c shows a changed option on a kept mount point applies one boot late, an access change must give the folder a new mount point (for example, access in the path), so it applies at once.
- Core must know which list the running engine has, to show "waiting" and to answer `PENDING`.
- Kept computers (facts from the Linux PTM, package ac4ed3d, P-2b/P-2c; both OS):
  - (a) bind mounts are fixed when a container is created; a changed folder (new mount point, or removed) leaves an empty directory at the old path, so `docker start` would show an empty folder. A change to a kept computer's folders means recreating its container, with its state kept outside the container's own layer. The computers folder's place in the VM must stay stable.
  - (b) the node's stop is usually a forced VM stop (3 s graceful, then `limactl stop --force`, within core's 5 s). Mac P-2: kept computers come through it intact (DEC-023).
  - (c) the VM's disk is deleted today by: Install after an unfinished install, an Update whose pins differ, a failed set-up, and Remove. Off, and an Update with the same pins, keep it. DEC-022: an Update must no longer delete it (REQ-026). This is a package change, on both OS.
  - (d) the VM's memory and CPUs are recomputed at each start; per-container limits stay.
  - The removals are core's: `sweepAtStart`, `removeLeftovers` and the idle sweep must spare kept computers; containers come back Exited and core starts them; a kept computer's node peer must survive the start sweep.
- Kept computers, measured on the Mac (P-2, `evidence/mac-p2/`):
  - A kept computer's home is a named volume (`<computerId>-home`) at the image's home (`/home/vncuser` for the desktop image, whose user is `vncuser`); Docker fills a new named volume from the image (6.5 MB), and Chromium starts with it in 2.5 s. Its workspace stays on the Mac in the computers folder. A kept computer with AutoByteus inside uses, besides the home, the named volumes the shipped Docker node tool already keeps through image upgrades (`scripts/public/docker/autobyteus-docker.d/bash/container-config.sh:65-89`): `/home/autobyteus/data` (DB, logs, memory, agents), `/root` (Codex/Claude logins), `/home/autobyteus/server-packages` (the starter's installed server versions; the starter runs the newer of installed and built-in, `docker/starter/package-store.mjs:154-185`). Today these are anonymous volumes, removed with the computer. That tool keeps only the Chromium profile of the home; a kept computer keeps the whole `/home/vncuser` (downloads, desktop files too), measured in Mac P-2. The release change (REQ-025) is a rebuild with the new image and the same volumes, the path `autobyteus-docker upgrade` ships; measured in the final Mac run (AC-026), not separately.
  - Start: `docker start` when nothing changed (0.2 s; its system layer kept). Rebuild (`docker rm` without `-v`, then `run` with the same named volumes) when its folders, their access, its screen port or its image changed: Chromium starts with the profile the previous container used (1.8 s); the system layer is lost.
  - The screen port is fixed at create; a port taken on the Mac at start means a rebuild with a new port.
  - Delete removes the container and its named volumes (`docker rm -v` does not remove named volumes).
  - `removeLeftovers` and `sweepAtStart` must spare kept computers; the engine stops when no computer runs (not when no record exists).
  - Disk: the desktop image takes 4.7 GB in the VM (1.2 GB download, 117 s).
- In-place update (Mac P-2): stop the VM; replace `lima/` and `docker/` on the computer (0.4 s); start with the new Lima (8.1 s; it starts the VM the old one made); in the VM `systemctl stop docker`, unpack the new static files into `/usr/local/bin`, `systemctl start docker` (3.1 s); write the stamp. The image pin is not applied to an existing VM. This is a package change (both OS); the Linux designer's QEMU build needs the same steps checked.
- "Restart now" = stop and start through the existing engine queue, with the computers' removal (reason as at any engine stop).
- Facts to verify: ASM-001, ASM-002, and vz's behavior for a changed mount list.

## Readiness Check

- Use cases, scope, REQ/AC, decisions: Yes.
- Content ready for approval: Yes.
- Approval recorded: Yes (SR-016, 2026-12-12, the Solution Designer under the founder's delegation; see Document Status). SR-017's additions are evidence-only clarifications within that direction.
