# Requirements Document: autobyteus-808, the AutoByteus-Shared folder and the user's list of other folders

## Document Status

- Status: `Ready for Approval` (DEC-018 the AutoByteus-Shared folder, DEC-004's flow, DEC-012's details and DEC-016 need the founder)
- Current solution revision ID: `SR-004`
- Package identifier: `autobyteus-808-share-any-folder`
- Request / ticket: Project Task autobyteus-808 (project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), carrying the founder's decisions
- Requirements owner: Solution Designer (`solution_designer_203abb71c38646eba7fc166f1d02fb3c`)
- Date: 2026-12-12
- Approved by and reference: not yet
- Exact approved requirements baseline / solution revision: not yet
- Behavior-defining supplements and their approved versions: the Product Team's UI mock (design ticket `shared-folders-808`; in progress)

## Problem And Desired Outcome

- Problem:
  - A computer can share a host folder only inside the folders the Computer Engine's virtual machine (VM) mounts at its start (`SHARED_FOLDER_ROOTS`; on the Mac `/Users`, `/Volumes`, `/private`).
  - On Linux that approach cannot even start: Lima refuses `/home`, `/tmp` and other system paths as mount points (P-2b run 1).
  - There is no way in the app to choose folders. Today an agent passes any absolute path, and the user is not asked.
- Desired outcome, in the founder's direction:
  - (FR-1) Any folder can be shared: "we definitely need to support share any folder … otherwise, there is a huge limit".
  - (FR-2) The easiest path is creating a new folder in the app.
  - (FR-3) For each folder, the user chooses: "Can read" or "Can read and change".
  - (FR-5, 2026-12-12, the founder via the PM, garbled transcript, reading to confirm) "When I install this computer extension … Then use a master input folder": one folder that exists once the Computer Engine is installed, where the user puts files for computers.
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
| **The VM can write** | only the computers folder (`<AutoByteus data>/computers`: each computer's workspace). | the computers folder, `~/AutoByteus-Shared`, and the other listed folders set to "Can read and change". |
| **Read-only enforced by** | macOS (the share is read-only at the hypervisor). | for the other listed folders: macOS on the Mac, QEMU on Linux (held even after the VM's root remounts read-write, P-2b). Inside `~/AutoByteus-Shared`: by each computer's container, the same wall that keeps computers apart, because that folder is writable for the VM so its access choices need no restart. |
| **A computer (the container) sees** | its workspace (rw), its node's run memory (rw, a computer with AutoByteus) and the shared folders an agent chose for it (ro), anywhere inside the roots. | its workspace, its node's run memory, and the listed folders (or folders inside them) the agent chose for it, each with the access the user set. Nothing else. |
| **Who decides** | the agent, with AutoByteus's refusals as the check. | **the user**, through the list; the agent only picks from it. The refusals stay as a second check. |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| The user (non-technical included) | decide what computers may see, give them files | a list made by clicks: New shared folder, Add a folder you already have, the access per folder | no paths, no terminal; told plainly when a change needs the engine to restart |
| The agent | create a computer with the user's files | uses folders from the list by name | never shares a folder outside the list; asks the user to add it |
| The founder | product direction | the list is mandatory; any folder; read or read-and-change | approves the requirements, the design and the UI mock |
| The Linux PTM (autobyteus-27) | the Linux engine build | one mechanism for both OS (C-2) | its `mountPointOf` takes the place in the VM from core |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User (via agent) | An agent calls `create_computer` with `sharedFolders` naming a listed folder (`{name}`), or a path inside a listed folder (`{path, name}`) | The folder is at `/home/autobyteus/shared/<name>` with the listed folder's access | Not in the list → `COMPUTER_SHARED_FOLDER_NOT_LISTED`: the agent is told to ask the user to add it (UC-013). A refused place → `COMPUTER_SHARED_FOLDER_INVALID` (UC-007). Listed but not yet in the running engine → `COMPUTER_SHARED_FOLDER_PENDING` (UC-012). | Changed | Any absolute path inside the roots (`computer-inputs.ts:41`); none on Linux | Only from the list | Supported: FR-1, FR-4 (DEC-004) |
| UC-002 | User | Computer Engine card → Shared folders → "New shared folder", types a name | The app creates `~/AutoByteus-Shared/<name>`, shows it in the list ("Can read") and opens it in Finder/Files. Computers created from now on can use it, also while other computers run: no restart. | Invalid or used name → message, nothing created. | New | No current supported behavior | As described | Supported Normal: FR-2, FR-5 (DEC-002, DEC-018) |
| UC-014 | System / User | The Computer Engine is installed (or, on a node where it already is, its first start after this change) | Core creates `~/AutoByteus-Shared` when it is missing, and every engine start shares it with the VM. The card shows it at the top of the list with Open. Each folder inside it is listed by its name. A folder the user makes in Finder/Files inside it is listed too, with no restart. | The folder already exists → used as is, files kept. Deleted by the user → made again, empty, at the next engine start. | New | No current supported behavior | As described | FR-5 (DEC-018, reading to confirm) |
| UC-003 | User | "Add a folder you already have" → the system folder picker | Checked (UC-007); listed under its own name ("Can read") | A refused place → its reason, not added | New | No current supported behavior | As described; **the core of the list** | Supported Normal: FR-4 (DEC-005) |
| UC-004 | User | A listed folder: Open, Copy path, Remove from list | Open shows it in Finder/Files; Copy path copies its path; Remove takes it off the list and keeps the folder and files | Folder gone from disk → shown as missing; Remove works | New | No current supported behavior | As described | Supported Normal: FR-2 proposal |
| UC-005 | User → agent | "use my folder invoices" → the agent passes `{name: "invoices"}` | As UC-001 | Unknown name → `COMPUTER_SHARED_FOLDER_NOT_LISTED`, listing the names | New | No current supported behavior | As described | Supported Normal: FR-2 |
| UC-006 | System | The engine starts (the first computer when none runs, or a restart) | The VM gets exactly the listed folders (each with its access) and the computers folder | A listed folder missing on disk → left out, shown as missing; the engine still starts | Changed | VM mounts the 3 roots + the computers folder (`computer-folders.ts:91`) | As in the before/after table | FR-4 |
| UC-007 | System | A folder given to the list, or to `create_computer`, is a refused place | Refused with its reason | — | Changed | `resolveGivenFolder` by path, plus "inside a root" | The refusals and the never-list stay as a second check, and hold under any name of the folder (REQ-002) | Founder's keep-list; PM condition 2 |
| UC-008 | System | The user adds or changes a file in a shared folder while a computer runs | The computer sees it | — | Passing through (never measured on the Mac) | Linux P-2c: live with 9p `mmap` | Live within 5 s (REQ-010) | FR-2 |
| UC-009 | System | Two computers, each with its own shared folders | Each sees only its own | — | Passing through | 770 AC-003 (CEL-03) | Same as current, re-proved on both OS | 770 AC-003 |
| UC-010 | Contract | The Linux build (autobyteus-800/27) takes the mechanism | One `start` contract on both OS | — | Changed | C-2: the VM shows each host folder at its own path | Core names each folder's place in the VM; the package mounts it there (C-2, `mountPointOf`) | PM split |
| UC-011 | User | Sets a listed folder to "Can read" (the default) or "Can read and change" | Inside `~/AutoByteus-Shared`: for computers created from now on. Elsewhere: as UC-012. | "Can read and change" refused where computers may only read (REQ-014) | New | No current supported behavior | As described | FR-3 (DEC-012) |
| UC-012 | User | Changes the list for a folder **outside** `~/AutoByteus-Shared` (adds, removes, changes access). Inside it, nothing waits. | **No computer running:** the change is ready at once (the engine is stopped; its next start uses the list). **Computers running:** the list shows "Waiting for the Computer Engine to restart", with two choices. "Restart now" names the computers that will close and asks first. "Later" applies by itself when the last computer has closed. | The user cancels "Restart now" → nothing closes; the change keeps waiting | New | No current supported behavior | As described | FR-4; Lima mounts are fixed while the VM runs (DEC-004) |
| UC-013 | User ← agent | An agent needs a folder that is not in the list | The agent tells the user which folder it needs and asks them to add it in the list. It never shares a folder silently. | — | New | Today an agent shares any path without asking | As described | FR-4 (DEC-016) |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| The VM reads every top-level folder (the earlier option A) | Rejected by the founder | "instead of like the machine, like a reader, all those top level" | DEC-004 history |
| An agent adds a folder to the list, or makes a folder writable | Unsupported | Only the user decides (FR-4) | DEC-016 |
| A folder added while a computer runs appears inside that running computer | Not possible now | Mounts are fixed while the VM runs (Lima, both OS) | investigation notes, "Adding a folder to a running VM" |
| Syncing; a per-computer picker in the UI; Windows | Out of scope | Non-goals; Windows is autobyteus-792 | Task text; founder |

## Scope Guardrail (Mandatory)

### In Scope

UC-001…UC-007, UC-010…UC-014. UC-008 and UC-009 are re-proved.

### Out Of Scope

- The Linux engine build: autobyteus-800/27.
- Windows: autobyteus-792.
- The Computer Engine release: autobyteus-801.
- The first-pull wait (autobyteus-802).
- Agent packages: copied into the computer with `docker cp`, which reads on the host, so they are not shared and are unchanged.
- Adding folders to a running VM without a restart: follow-up FU-808-01.
- An in-app prompt where the agent asks and the user clicks Allow: follow-up FU-808-02.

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
| REQ-003 | The VM reads only `~/AutoByteus-Shared`, the other listed folders and the computers folder. It writes only the computers folder, `~/AutoByteus-Shared`, and the other listed folders set to "Can read and change". Another listed folder set to "Can read" is read-only for the whole VM, enforced by the host, even after remounting. Inside `~/AutoByteus-Shared`, "Can read" is enforced by the computer's container. | UC-006, UC-011, UC-014 | Must | FR-4, FR-5; isolation stronger than today | Linux P-2b (remount rw refused; a nested rw mount works); Mac: to measure | DEC-004, DEC-012, DEC-018 |
| REQ-004 | Never in the list (the second layer). Mac: under `/System`, `/dev`, `/cores`, `/home`, `/net`, hidden `/.*`. Linux: under `/proc`, `/sys`, `/dev`, `/run`, `/boot`, `/root`, `/lost+found`, `/cdrom`. | UC-007 | Must | `/proc/<pid>/environ` holds API keys; `/.vol` opens any file by number; `/System/Volumes/Data` is a second name for every folder | P-2b | DEC-004 |
| REQ-005 | Each computer sees only its workspace, its node's run memory and the folders chosen for it. | UC-009 | Must | 770 AC-003 | 770 CEL-03; P-2b | 770 |
| REQ-006 | Inside `~/AutoByteus-Shared`, every change (a new folder, an access change) applies to computers created afterwards, with no restart. A change to the list for any other folder reaches the VM at the engine's next start. With no computer running it is ready at once. With computers running, the user chooses "Restart now" (which names the computers that will close and asks) or "Later" (applies by itself after the last computer closes). No computer closes without that yes. | UC-012 | Must | Mounts fixed while the VM runs; PM condition 3 | Lima code: vz shares attached only before start (`attachFolderMounts`); Linux: no 9p hot-add (P-2b, Lima) | DEC-004 |
| REQ-007 | "New shared folder" asks one name, creates `~/AutoByteus-Shared/<name>`, shows it in the list in the same step and opens it in Finder/Files, with no restart. | UC-002 | Must | FR-2 | N/A | DEC-002, DEC-006, DEC-007 |
| REQ-008 | Each listed folder offers Open, Copy path and Remove from list, which keeps the folder and its files. A folder missing on disk is shown as missing. | UC-004 | Must | FR-2 | N/A | DEC-010 |
| REQ-009 | "Add a folder you already have" adds a picked folder, checked like REQ-002/REQ-004. | UC-003 | Must | FR-4: the list is the only way in | Electron folder dialog exists (`electronApplication.ts:366`) | DEC-005 |
| REQ-010 | Files added or changed in a shared folder appear in a running computer within 5 s. | UC-008 | Must | FR-2 "live" | Linux P-2c: 9p `mmap` ≈ 0.08 s (the default `fscache` fails); Mac vz: to measure | ASM-001 |
| REQ-011 | `create_computer`'s `sharedFolders` takes `{name}` (a listed folder) or `{path, name}` (a path inside a listed folder). The description and the `autobyteus-computers` skill say so, and say to ask the user when a folder is missing. Every use re-checks REQ-002. | UC-001, UC-005 | Must | FR-2, FR-4 | N/A | DEC-016 |
| REQ-012 | One behavior and one `start` contract on Mac and Linux. | UC-010 | Must | PM split; Windows (792) reuses the list later | P-2b | — |
| REQ-013 | The user and agent docs explain the list, the access choice, the restart, the refusals and what the VM can see. | all | Must | PM condition 1 | N/A | — |
| REQ-014 | Access per listed folder: "Can read" (the default) or "Can read and change", set only by the user. "Can read and change" only inside the home or on another disk (Mac `/Volumes/*`; Linux `/media/*`, `/mnt/*`); never inside a hidden folder or `~/Applications`. A change applies as REQ-006: at once inside `~/AutoByteus-Shared`, at the engine's next start elsewhere. | UC-011 | Must | FR-3; a computer that can write `~/.local/bin` or `/opt/homebrew` could change what the user's computer runs | Lima `writable` per mount (P-2b) | DEC-012 |
| REQ-015 | A folder outside the list is never shared. `COMPUTER_SHARED_FOLDER_NOT_LISTED` names the folder and tells the agent to ask the user to add it in Settings → Extensions → Computer Engine → Shared folders. A listed folder the running engine does not have yet gives `COMPUTER_SHARED_FOLDER_PENDING`, with what the user can do. | UC-001, UC-013 | Must | FR-4 | N/A | DEC-016 |
| REQ-017 | `~/AutoByteus-Shared` exists from the Computer Engine's install. Core creates it when it is missing, keeps files already in it, and shares it with the VM at every engine start. The app shows it at the top of the list with Open, and lists the folders inside it by name. An agent shares a folder inside it by its name (`{name: "invoices"}`), or the whole folder (`{name: "autobyteus-shared"}`). It is never refused by REQ-014's "read and change" places: it is in the home. | UC-014, UC-002 | Must (candidate: DEC-018) | FR-5: one folder fixed when the VM is created needs no restart, ever | the same mount as the computers folder (P-2b, 770 P-3) | DEC-018 |
| REQ-016 | Up to 10 added folders besides `~/AutoByteus-Shared`. The 11th is refused with a plain message. | UC-003 | Must | Each added folder is one device of the VM. People add one or two (the founder: "no human being will just bother … to put 50"). | Mac P-1b: 18 shares start (8.2 s); 22 do not start (vz). 10 added + AutoByteus-Shared + the computers folder = 12, safely under 18. | DEC-017 |

## Acceptance Criteria

| AC | REQ | UC | Trigger | Expected | Alternate / Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-005 | UC-001, UC-003 | Listed test folders on each OS: outside the old Mac roots (`/opt/<t>`), in the home, on another disk, and on Linux under `/home` and `/tmp` | Each is shared at `/home/autobyteus/shared/<name>` with its file readable | — | real VM, both OS |
| AC-002 | REQ-002, REQ-004 | UC-007 | Each refused place by real path, link, `..`, second name (Mac `/System/Volumes/Data/Users/<u>/.ssh`; Linux a bind mount, or a stand-in), a folder containing the home, a `.ssh` copy on another disk, `/proc/...`, `/dev/...` | Refused when added and when used; no container started | — | unit tests on real temporary folders; second names on the real OS |
| AC-003 | REQ-005 | UC-009 | Two computers with different folders | Each container: only workspace, its own `shared/<name>`, and a node's memory | — | real VM, both OS |
| AC-004 | REQ-003 | UC-006 | A started VM with two listed folders, one "Can read" and one "Can read and change" | The VM's mounts are exactly those two and the computers folder. The VM's root cannot write the "Can read" one, also after `remount,rw`. A "Can read and change" folder is writable from a computer, and the file belongs to the user. | — | real VM, both OS |
| AC-005 | REQ-003 | UC-006 | Same VM | No home folder, no AutoByteus data, no other folder visible in the VM | — | real VM, both OS |
| AC-015 | REQ-006, REQ-007, REQ-017 | UC-002, UC-014 | A computer runs. The user makes "Invoices" with New shared folder (and another folder in Finder inside `~/AutoByteus-Shared`), sets one to "Can read and change", and the agent creates a second computer with both. | The second computer has both, with their access, at once. The first computer keeps running, unchanged. No restart is offered. | — | real VM, Mac; server tests |
| AC-018 | REQ-017 | UC-014 | Install the Computer Engine on a test node whose home has no `AutoByteus-Shared`, then on one where it exists with a file | Created in the first; kept with its file in the second; shown at the top of the list; in the VM after the engine starts | Deleted while the engine is stopped → made again at the next start | real VM, Mac; server tests |
| AC-006 | REQ-006 | UC-012 | (a) No computer runs; add a folder outside `~/AutoByteus-Shared`; the agent creates a computer with it. (b) A computer runs; add such a folder. | (a) It works, without any question. (b) The list shows "waiting". "Restart now" names the running computer and asks; on yes it closes and the next computer has the folder. With "Later", the agent gets `PENDING` until the last computer closes, then it works. | Cancel → nothing closes | real VM, Mac; server and UI tests |
| AC-007 | REQ-007 | UC-002 | "New shared folder" "Invoices" | `~/AutoByteus-Shared/Invoices` exists, is listed and opens. It is still listed after a node restart. | Invalid or listed name → message. An existing folder → listed, files untouched. | UI and server tests; Mac by hand |
| AC-008 | REQ-008 | UC-004 | A listed folder | Open, Copy path and Remove work; Remove keeps the files | Deleted on disk → "missing" | UI and server tests |
| AC-009 | REQ-009 | UC-003 | Pick `/opt/<t>`, then `~/.ssh` | The first is listed; the second is refused with its reason | — | UI and server tests |
| AC-010 | REQ-010 | UC-008 | A file added and one changed on the host while a computer runs | Both visible within 5 s | — | real VM, both OS |
| AC-011 | REQ-011, REQ-015 | UC-001, UC-005, UC-013 | `{name: "invoices"}` listed; `{path}` inside it; `{path}` outside the list; an unknown name | The first two work. The other two give `NOT_LISTED`, which names the folder and tells the agent to ask the user. | A listed folder replaced by a link to ~/.ssh → `INVALID` | server tests; one real-VM run |
| AC-012 | REQ-012 | UC-010 | The Linux engine on the final C-2 | AC-001, AC-003, AC-004, AC-005, AC-010 pass on Linux | — | Linux PTM's run |
| AC-013 | REQ-013 | — | Docs | They state the list, the access choice, the restart, the refusals and the VM's view | — | review |
| AC-014 | REQ-014 | UC-011 | "Can read and change" for a folder in the home, applied | A computer creates, changes and deletes a file there; back to "Can read" and applied → the next computer cannot write | — | real VM, Mac; server tests |
| AC-016 | REQ-014 | UC-011 | "Can read and change" for `/opt/<t>`, `~/.local/<t>`, `~/Applications/<t>`, and a folder on a test disk | Refused for the first three, with the reason; allowed on the disk | — | server tests; both OS |
| AC-017 | REQ-016 | UC-003 | The 11th added folder | Refused: "up to 10 folders" | — | server test; the engine starts with 12 shares on Mac and Linux |

Release gate (PM condition 5): the Mac rerun on this Mac (CEL-03, CMP, the install, on the final package) with the founder's word, before any merge into personal.

## UI, Interaction, And Experience Requirements

- Applicable: Yes. Product Team design ticket `shared-folders-808` (`/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/shared-folders-808`). Not yet reviewed by the founder.
- Placement (DEC-015, the founder): in the Computer Engine's card, Settings → Extensions, once the engine is installed. Managed in the desktop app only.
- Required:
  - the list and its empty state;
  - "Add a folder you already have" and "New shared folder" as the two ways in;
  - the access per folder, with refusals;
  - the "waiting for the Computer Engine to restart" state, with "Restart now" (names the computers that will close, asks) and "Later";
  - Open, Copy path, Remove, and the missing state;
  - what to tell the agent;
  - one line per access ("Can read": the computer can read but never change; "Can read and change": computers can change and delete files there).

## Quality And Non-Functional Requirements

| QR | Related | Area | Requirement | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-002 | Security | A refusal check takes under 200 ms for a folder 20 levels deep | unit timing |
| QR-002 | REQ-006, REQ-016 | Performance | The engine starts with 12 shares no more than 5 s slower than with 2 | Mac P-1b: 8.2 s with 18 vs 7.2 s with 4 |
| QR-003 | REQ-006 | Operability | "Restart now" finishes (old computers closed, engine ready) within the engine's stop + start time measured in 770 (≈ 12 s + 7 s on the Mac) plus 10 s | Mac rerun |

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
| DEC-004 | How folders reach the VM | Security; restarts | **History.** SR-001 recommended (A): the VM reads every top-level folder. The founder rejected it (2026-12-12, via the PM): "should always ask a user … in the UI … which folder … it's like mandatory … instead of like the machine, like a reader, all those top level". **Now:** only the listed folders reach the VM. **Options for applying a change:**<br>(B) Restart the engine at the next opportunity: by itself when no computer runs, or at once with the user's yes.<br>(C) Add folders to a running VM. Not available: Lima attaches vz shares only before start (its code), and QEMU 9p has no hot-add (`fsdev_add` does not exist). It could be built (FU-808-01): Apple's `share` property is settable on a running VM, and QEMU can hot-plug virtiofs, but that means our own VM launcher or a Lima change. Not measured.<br>(D) A file server of our own on the host. Not measured; slower; a new component.<br>(E) The founder's "master input folder" (FR-5): one folder, `~/AutoByteus-Shared`, fixed when the VM is created, so never a restart for anything put in it. | **E for everyday use, plus B for any other folder**, with the flow in REQ-006. What it costs users: only when they change the list while an agent's computer is running. Then they either wait until it closes (it closes by itself after its idle time) or say "Restart now", which closes the named computers: their browser pages and logins are lost, and their workspace files stay. With no computer running (the usual moment to set things up), a change is instant. | Founder | Direction Decided (FR-4); flow Needs user |
| DEC-005 | "Add a folder you already have" | Scope | FR-4 makes the list the only way in | Included: the core of the list | Founder's direction (via the PM) | Decided |
| DEC-006 | Where the AutoByteus-Shared folder is, and its name | Visible; where the user's files live | `~/AutoByteus Shared` (with a space: the founder disliked it); `~/.autobyteus/computers/shared` (the founder's idea); `~/AutoByteus-Shared`; `~/AutoByteusShared`; `~/AutoByteus/Shared` | `~/AutoByteus-Shared`. Not inside `~/.autobyteus`, for three reasons: it is hidden in Finder, so users could not find it to drop files in; it is AutoByteus's private data (database, settings, keys), which the engine is deliberately kept away from (REQ-002); and the app's "reset server data" deletes it, which would take the user's files with it. Visible and in the home, beside Documents and Downloads. No space, as the founder asked. One level, so easy to find and to say. The founder (2026-12-12): "You will decide … I think you have a good recommendation, let's go for it." | Solution Designer (the founder delegated the choice) | Decided |
| DEC-007 | Name rules | Agents say the name | — | 1–40 characters: letters of any language, digits, spaces, `-`. In the computer: lower-case, spaces as `-`. Unique. | Solution Designer | Decided |
| DEC-009 | 770 DEC-008 ("inside a root") | — | — | Superseded by the list, and the refusals become stronger (REQ-002) | Solution Designer | Decided |
| DEC-010 | Remove from list | Data safety | — | Keeps the folder and files | Solution Designer | Decided |
| DEC-011 | Order of `computer-folders.ts` | Shared with the Linux branch | — | 808 merges first; Linux rebases | Solution Designer | Decided |
| DEC-012 | Read and change | Founder's direction; security | The founder (via the Product Team): "it's not only read … depends on the user … both okay"; "… can be both the read and write" | Per folder, chosen only by the user, default "Can read", changeable at any time, applied as REQ-006. Only in the home or on another disk; never hidden or program folders. | Founder | Direction Decided; details Needs user |
| DEC-013 | Running computers after Remove or an access change | Product Team's question | — | They keep what they got until they close | Solution Designer | Decided |
| DEC-014 | Names of picked folders | Product Team's question | — | The folder's own name when valid and free; else the user names it from a cleaned version | Solution Designer | Decided |
| DEC-015 | Where the list lives | Visible | The founder: "I think the extension should allow user to just put a certain folder there right" | The Computer Engine's card | Founder | Decided |
| DEC-016 | An agent names a folder outside the list | FR-4 | Share it silently (today), or refuse and ask the user | Refuse with `NOT_LISTED`. The agent asks the user to add it. Paths inside a listed folder are allowed, with its access. An agent never adds folders or changes access. | Solution Designer (within FR-4) | Needs user (confirm) |
| DEC-018 | One AutoByteus-Shared folder from install (the founder's "master input folder") | Removes restarts from the main use case | The founder (via the PM, transcript garbled): "When I install this computer extension … Then use a master input folder. This is what I mean". The PM's reading is to be confirmed with him. | `~/AutoByteus-Shared`, created from install and always shared; folders inside it by name; files already there kept. "Can read" by default, "Can read and change" per folder, enforced by the container inside it. Together with the list for any other folder (FR-1, FR-4), which needs a restart. | Founder | Needs user |
| DEC-017 | Size of the list | Each folder is one VM device | Mac P-1b: 18 shares start, 22 fail; the founder: be practical, people add one or two | Up to 10 added folders: far more than people use, and well under the measured limit | Solution Designer (the founder's direction) | Decided |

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

## Architecture Phase Input

- C-2: `start { hostFolders: [{ path, writable, mountPoint }] }`.
  - `hostFolders` = `~/AutoByteus-Shared` (writable, always) + the other listed folders (present on disk) + the computers folder.
  - `mountPoint` = core's `vmPathOf` (a `/host…` place, never a Lima system path).
  - The package's `mountPointOf` returns it after checking.
  - Since P-2c shows a changed option on a kept mount point applies one boot late, an access change must give the folder a new mount point (for example, access in the path), so it applies at once.
- Core must know which list the running engine has, to show "waiting" and to answer `PENDING`.
- "Restart now" = stop and start through the existing engine queue, with the computers' removal (reason as at any engine stop).
- Facts to verify: ASM-001, ASM-002, and vz's behavior for a changed mount list.

## Readiness Check

- Use cases, scope, REQ/AC, decisions: Yes.
- Content ready for approval: Yes. The founder decides DEC-004's flow, DEC-012's details and DEC-016.
- Approval recorded: No.
