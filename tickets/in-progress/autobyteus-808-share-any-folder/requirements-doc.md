# Requirements Document: autobyteus-808, computers can share any folder, and "create a folder and share it"

## Document Status

- Status: `Ready for Approval` (DEC-004, DEC-005, DEC-012 need the founder)
- Current solution revision ID: `SR-002`
- Package identifier: `autobyteus-808-share-any-folder`
- Request / ticket: Project Task autobyteus-808 (project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), carrying the founder's decisions
- Requirements owner: Solution Designer (`solution_designer_203abb71c38646eba7fc166f1d02fb3c`)
- Date: 2026-12-12
- Approved by and reference: not yet
- Exact approved requirements baseline / solution revision: not yet
- Behavior-defining supplements and their approved versions: the Product Team's UI mock for UC-002…UC-005 (requested; not yet returned)

## Problem And Desired Outcome

- Problem:
  - A computer can share a host folder only when it lies inside the folders the Computer Engine's virtual machine (VM) mounts at its start, `SHARED_FOLDER_ROOTS`: on the Mac `/Users`, `/Volumes` and `/private`.
  - On Linux the same approach fails. Lima refuses `/home`, `/tmp`, `/opt`, `/usr`, `/var` and other system paths as mount points, so the VM would not even start with `/home` (P-2b run 1).
  - Today there is no way in the app to give a computer a folder: shared folders come only from an agent's `create_computer` call with an absolute path.
- Affected actors or systems:
  - the user (Mac, Linux);
  - the agent that creates computers;
  - core's computer code;
  - the Computer Engine package (Mac now, Linux in autobyteus-800);
  - the app's UI.
- Desired outcome:
  - (FR-1) A computer can share any host folder, on Mac and Linux, except the refused places, and only to the computer it was chosen for. Read-only by default.
  - (FR-2) The easiest path: the user makes a new folder in the app, puts files in it, and tells the agent to use it by name.
  - (FR-3, the founder 2026-12-12) For each folder in the list, the user chooses whether computers can only read it, or read and change it.
- Observable definition of success:
  - On both OS, a folder anywhere the user can read (for example `/opt/data`, `/home/<user>/Projects/x`, `/tmp/x`, a folder on another disk) is visible read-only in the computer at `/home/autobyteus/shared/<name>`.
  - A listed folder the user set to "read and change" can be written by the computers created afterwards.
  - Every refused place is still refused.
  - A user who never typed a path can share a folder by clicks and one sentence to the agent.

### What the VM and a computer can read, before and after (PM condition 1, plain words)

| | Before (today, Mac) | After (Mac and Linux) |
| --- | --- | --- |
| **The Computer Engine's VM can read** | everything the user can read in `/Users` (all homes, ~/.ssh and the AutoByteus data included), `/Volumes` (other disks) and `/private` (`/tmp`, `/var`, `/etc`). | everything the user can read in every top-level folder of the computer, except a never-list. Mac: `/System`, `/dev`, `/cores`, `/home`, `/net` and the hidden `/.*` entries. Linux: `/proc`, `/sys`, `/dev`, `/run`, `/boot`, `/root`, `/lost+found`, `/cdrom`. New on the Mac: `/Applications`, `/Library`, `/opt`, `/usr`, `/bin`, `/sbin`, which hold programs and system settings readable by every user. The secrets that matter (the home folder with ~/.ssh) were already readable by the VM before. |
| **The VM can write** | only the computers folder (`<AutoByteus data>/computers`: each computer's workspace). | the computers folder, `~/AutoByteus Shared` (where the app makes new folders), and the listed folders the user set to "read and change", as they were when the engine started. Nothing else. |
| **Read-only enforced by** | macOS (the share is read-only at the hypervisor). | the same on the Mac; on Linux QEMU (`readonly=on`, held even after the VM's root remounts it read-write, P-2b). Exception: a read-only folder inside `~/AutoByteus Shared` is read-only for computers through their container; the VM itself could write there. |
| **A computer (the container) sees** | its workspace (read-write), its node's run memory (read-write, a computer with AutoByteus) and the shared folders chosen for it (read-only), which had to be inside the roots. | the same three, and nothing else. Its shared folders can now be anywhere except the refused places. Each is read-only, or read-write when it is a listed folder the user set to "read and change". |
| **Who decides what a computer sees** | AutoByteus checks each folder (the refusals) before it starts the computer; the computer cannot ask for more. | the same, with the refusals made stronger (REQ-002). |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| The user (non-technical included) | give a computer files to work on | make a folder, drop files in, say "use my folder invoices" | no paths, no terminal; nothing of theirs writable by the computer |
| The agent | create a computer with the user's files | share a folder by its name in the list, or any folder by path | refusals explain what to do |
| The founder | product direction | any folder; isolation not weaker | approves the requirements, design and UI mock |
| The Linux PTM (autobyteus-27) | the Linux engine build | gets one mechanism that works on Linux | validated in P-2b |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User (via agent) | An agent calls `create_computer` with `sharedFolders: [{path, name}]` | Folder checked → computer starts → the folder is at `/home/autobyteus/shared/<name>`, read-only | `COMPUTER_SHARED_FOLDER_INVALID` with the reason (UC-007) | Changed | Only inside `/Users`, `/Volumes`, `/private` on the Mac (`computer-inputs.ts:41`); none on Linux | Any folder the user can read, except the refused places, on both OS | Supported Normal: founder FR-1, DEC-001 |
| UC-002 | User | In the app: "New shared folder", types a name | The app creates `~/AutoByteus Shared/<name>`, adds it to the Shared folders list, opens it in Finder/Files | Invalid or duplicate name → message, nothing created; the folder already exists on disk → it is added to the list as is (never emptied) | New | No current supported behavior | As described | Supported Normal: founder FR-2, DEC-002 |
| UC-003 | User | In the app: "Add a folder you already have", picks a folder | Checked like UC-001; added to the list under a name | A refused place → the reason, not added | New | No current supported behavior | As described | Needs user (DEC-005) |
| UC-004 | User | In the Shared folders list: Open, Copy path, Remove from list | Open shows the folder in Finder/Files; Copy path puts its path on the clipboard; Remove takes it off the list and keeps the folder and its files | Folder gone from disk → shown as missing; Remove still works | New | No current supported behavior | As described | Supported Normal: FR-2 proposal the founder saw |
| UC-005 | User → agent | The user says "use my folder invoices"; the agent calls `create_computer` with `sharedFolders: [{name: "invoices"}]` | The listed folder's path is used; it is at `/home/autobyteus/shared/invoices`, with the access the user set for it (UC-011) | Unknown name → `COMPUTER_SHARED_FOLDER_INVALID` naming the listed folders; a listed folder now refused (moved, replaced by a link to a refused place) → refused with the reason | New | No current supported behavior | As described | Supported Normal: FR-2 |
| UC-006 | System | The Computer Engine starts (first computer) | The VM can read the host's top-level folders except the never-list, read-only; it writes only the computers folder | — | Changed | VM mounts the three Mac roots + computers folder at the same paths (`computer-folders.ts:91`) | As in the before/after table | Contract: founder FR-1; Lima limit (P-2b run 1) |
| UC-007 | System | A folder given by UC-001/UC-003/UC-005 is a refused place | Refused with the reason; no computer starts with it | — | Changed | `resolveGivenFolder` by path, plus "inside a root" | Refusals hold whatever name the folder is given (REQ-002) | Supported: founder's keep-list; PM condition 2 |
| UC-008 | System | The user adds or changes a file in a shared folder while the computer runs | The computer sees the change | — | Passing through (never measured) | Not measured | Live within 5 s (REQ-010) | Supported Normal: FR-2 "live" |
| UC-009 | System | Two computers run, each with its own shared folders | Each sees only its own workspace, memory and shared folders | — | Passing through | 770 AC-003 proven on the Mac (CEL-03) | Same as current, re-proved on both OS with the new layout | 770 AC-003 |
| UC-011 | User | In the list, the user sets a folder to "Can read" (the default) or "Can read and change" | Computers created afterwards get that access. Computers already running keep the access they got. Inside `~/AutoByteus Shared` "read and change" works at once. Elsewhere it works from the Computer Engine's next start (it stops by itself when no computer is left), and the list says so until then. | "Read and change" refused for a place where computers may only read (REQ-014), with the reason | New | No current supported behavior | As described | Supported Normal: the founder, FR-3 (DEC-012) |
| UC-010 | Contract | The Linux engine build (autobyteus-800/27) takes the mechanism | One contract for the engine's `start` on both OS | — | Changed | C-2: the VM shows each host folder at its own path | The VM shows host folders at one place; core translates | PM split |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| An agent makes a folder writable (by path, or by asking for write) | Unsupported | Only the user chooses "read and change", in the list (DEC-012). Folders an agent gives by path are always read-only. | DEC-012 |
| Making a folder writable for a computer that is already running | Unsupported | A running computer's folders are fixed when it starts (Docker mounts); it gets the new access when the agent creates a new computer | Docker mounts |
| Choosing folders per computer in the UI (a picker on each computer) | Unsupported | Excluded in the FR-2 proposal; the agent creates computers | Task text |
| Syncing or copying folders into the computer | Unsupported | Excluded; the folder is live | Task text |
| Windows folders | Out of this ticket | autobyteus-792 (Windows) reuses the list later | Founder 2026-12-12 |
| A top-level folder created on the host while the engine runs | Supported Explicit Edge (rare) | Visible after the engine's next start; until then refused with that reason (DEC-008) | Lima mounts are fixed while the VM runs |

## Scope Guardrail (Mandatory)

### In Scope

UC-001…UC-007, UC-010, UC-011. UC-008 and UC-009 are re-proved.

### Out Of Scope

- The Linux engine build (pins, QEMU/KVM, the card, 9p, `linux-x64`): autobyteus-800/27.
- Windows: autobyteus-792.
- The release of the Computer Engine: autobyteus-801.
- The first-pull wait (FU-770-07, autobyteus-802).
- Agent packages: they are copied into the computer, not shared, and are unchanged.
- Docker Desktop computers (removed in 770).

### Non-Goals

- Write access chosen by an agent, or for folders outside the home and other disks.
- Syncing.
- A picker per computer.
- Showing in the UI which computer uses which folder.
- Closing the VM's read access to the home folder. It was already open before; containers stay the boundary.

### Preserved Behavior Boundary

- 770 REQ-002/AC-003: each computer sees only its own folders (UC-009).
- The workspace and run memory folders, the `/home/autobyteus/shared/<name>` place, `create_computer`'s `{path, name}` form and every refusal of `resolveGivenFolder`.
- No change to a running computer when a folder is added to the list.

### Prerequisites

None.

### Review Authority

As the template: blocking findings cite a REQ/AC/UC ID; new policy is a Requirement Gap needing the founder.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A computer can share any folder the user can read, on Mac and Linux, except the refused places (REQ-002). | UC-001, UC-005, UC-006 | Must | FR-1 | Linux P-2b: 26 PASS with every top-level folder under `/host`; Mac: to be measured in the Mac rerun | DEC-001, DEC-004 |
| REQ-002 | Refused, with a reason the user understands:<br>- the home folder and every folder containing it;<br>- inside or containing ~/.ssh, ~/.claude, ~/.codex, ~/.grok, ~/.config, ~/.aws, ~/.gnupg, ~/.docker, ~/.kube, ~/.netrc, ~/Library, ~/.autobyteus*;<br>- inside or containing the AutoByteus data (the Computer Engine's folders, the VM and the computers folder with other computers' workspaces included) or the test vault;<br>- a folder the VM cannot see (the never-list, or a top-level folder that appeared after the engine started).<br>The refusals hold for every name that leads to the same folder: a link, `..`, a bind mount or another mount of it (macOS's `/System/Volumes/Data/...`). A folder named like a credential folder (`.ssh`, `.aws`, `.gnupg`, `.claude`, `.codex`, `.grok`, `.docker`, `.kube`, `.config`, `.autobyteus*`) is refused wherever it is (a backup copy, another disk). | UC-007 | Must | Founder's keep-list; PM condition 2; isolation not weaker | N/A | DEC-001, DEC-009 |
| REQ-003 | A shared folder is read-only for the computer unless the user set it to "read and change" (REQ-014). The VM writes only the computers folder, `~/AutoByteus Shared` and the folders set to "read and change" when it started. Every other folder is read-only for the whole VM, enforced by the host: the VM's root cannot write it even after remounting. | UC-001, UC-006, UC-011 | Must | Founder: read-only by default; read and change when the user chooses (DEC-012) | Linux P-2b (remount rw refused; nested rw mount works); Mac: to measure | DEC-001, DEC-012 |
| REQ-004 | The VM never receives the never-list. Mac: `/System`, `/dev`, `/cores`, `/home`, `/net`, `/.*`. Linux: `/proc`, `/sys`, `/dev`, `/run`, `/boot`, `/root`, `/lost+found`, `/cdrom`. | UC-006 | Must | `/proc/<pid>/environ` holds API keys; `/.vol` opens any file by number on the Mac; `/System/Volumes/Data` is a second name for every folder | P-2b `ls /host/proc` → none | DEC-004 |
| REQ-005 | Each computer sees only its workspace, its node's run memory (a computer with AutoByteus) and the shared folders chosen for it. | UC-009 | Must | 770 AC-003 | 770 CEL-03; Linux P-2b | 770 |
| REQ-006 | Sharing a new folder never restarts the VM and never touches running computers. | UC-001, UC-002, UC-005 | Must | A VM restart stops every running computer (PM condition 3) | Lima mounts fixed at start; the chosen layout needs none | DEC-004 |
| REQ-007 | The app has a Shared folders list, kept by the node across restarts. "New shared folder" asks one name, creates `~/AutoByteus Shared/<name>`, adds it and opens it in Finder/Files. | UC-002 | Must | FR-2 | N/A | DEC-002, DEC-006, DEC-007 |
| REQ-008 | Each listed folder offers Open, Copy path and Remove from list. Remove keeps the folder and its files. A folder missing on disk is shown as missing. | UC-004 | Must | FR-2 proposal | N/A | DEC-010 |
| REQ-009 | "Add a folder you already have" adds a picked folder to the list, checked like REQ-002. | UC-003 | Should | FR-1 by clicks | Electron folder dialog exists (`electronApplication.ts:366`) | DEC-005 (Needs user) |
| REQ-010 | Files added or changed in a shared folder on the host appear in a running computer within 5 seconds. | UC-008 | Must | FR-2: "live" | Linux P-2c: Lima's default read-only 9p cache `fscache` FAILS (changed contents stale > 30 s); `cache=mmap` shows every change at the first poll (≈0.08 s), 100 MB in 0.17 s; the Linux build sets `mmap` (its DEC-009). Mac (virtiofs on vz): unmeasured, measured in the Mac probe | ASM-001 |
| REQ-011 | An agent shares a listed folder by its name alone. An unknown name is refused with the listed names. `create_computer`'s description and the `autobyteus-computers` skill say both forms. Each use re-checks the folder (REQ-002). | UC-005 | Must | FR-2 | N/A | DEC-002 |
| REQ-012 | One behavior and one engine contract on Mac and Linux. The list and its rules name no Mac- or Linux-only place except the never-list and the "AutoByteus Shared" location in the home. | UC-010 | Must | The Linux PTM takes the mechanism; Windows (792) reuses the list | P-2b | PM split |
| REQ-013 | The user docs and the agent docs explain what can be shared, what is refused, the two kinds of access and what the VM can read and write. | UC-001…UC-007, UC-011 | Must | PM condition 1 | N/A | — |
| REQ-014 | Each listed folder has an access: "Can read" (the default) or "Can read and change", chosen and changed by the user in the list only. "Can read and change" is allowed only for a folder inside the home or on another disk (Mac `/Volumes/*`; Linux `/media/*`, `/mnt/*`). It is refused inside a hidden folder (a name starting with `.`), in `~/Applications`, and everywhere REQ-002 refuses. A change applies to computers created afterwards. Inside `~/AutoByteus Shared` it works at once. Elsewhere it works from the engine's next start, and the list shows "from the next start of the Computer Engine" until then. Folders an agent gives by path are always read-only. | UC-011, UC-005 | Must | FR-3; a computer that can write program or hidden folders could change what the user's computer runs (for example `~/.local/bin`, `/opt/homebrew`) | Nested rw mount inside a ro one: Linux P-2b (computers folder); Mac 770 P-3 (same paths), `/host` to measure | DEC-012 |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-005 | UC-001 | On each OS, test folders outside the old Mac roots (Mac: `/opt/<test>`; Linux: under `/home` and `/tmp`), inside the home, and on another disk | Each is at `/home/autobyteus/shared/<name>` with its file readable | — | real VM: Mac rerun; Linux P-2b-style run |
| AC-002 | REQ-002 | UC-007 | Each refused place given by its real path, by a link to it, by a path with `..`, by a second name (Mac `/System/Volumes/Data/Users/<u>/.ssh`; Linux a bind mount, or a test stand-in when no bind mount can be made without root), a folder containing the home, a copy named `.ssh` on another disk | Each refused with `COMPUTER_SHARED_FOLDER_INVALID` and its reason; no container started | — | unit tests on real temporary folders; the second-name cases on the real OS |
| AC-003 | REQ-005 | UC-009 | Two computers with different shared folders (CEL-03 terms) | In each container: only `workspace` (rw), its own `shared/<name>` (ro) and, for a node, its memory; no other host folder, no `/host` | — | real VM, both OS: list the mounts in each container and in the VM |
| AC-004 | REQ-003 | UC-001, UC-006 | A running computer with a read-only folder, and its VM | From the container, writing in the read-only folder fails. From the VM's root, writing in `/host/...` outside the writable places fails, also after `mount -o remount,rw`. Writing in the workspace works, and the file belongs to the user. | — | real VM, both OS |
| AC-005 | REQ-004 | UC-006 | A started VM | `/host` holds exactly the expected top-level folders; none of the never-list | — | real VM, both OS |
| AC-006 | REQ-006 | UC-001, UC-005 | One computer running; the user creates a new shared folder; the agent creates a second computer with it | The first computer keeps running (same container, no restart); the second sees the new folder | — | real VM, Mac |
| AC-007 | REQ-007 | UC-002 | The app on Mac / Linux; "New shared folder", name "Invoices" | `~/AutoByteus Shared/Invoices` exists, is listed and opens in Finder/Files. After a node restart it is still listed. | An invalid or listed name → message, nothing created. An existing folder → listed, its files untouched. | UI and server tests; Mac rerun by hand |
| AC-008 | REQ-008 | UC-004 | A listed folder | Open shows it; Copy path copies its path; Remove takes it off the list and the folder and files remain | Folder deleted on disk → "missing", Remove works | UI and server tests |
| AC-009 | REQ-009 | UC-003 | Pick `/opt/<test>` and pick `~/.ssh` | The first is listed; the second is refused with its reason | — | UI and server tests (pending DEC-005) |
| AC-010 | REQ-010 | UC-008 | A running computer sharing a folder; a file is added and another changed on the host | Both visible in the computer within 5 s | — | real VM, both OS (measured) |
| AC-011 | REQ-011 | UC-005 | A listed folder "invoices"; `create_computer` with `sharedFolders: [{name: "invoices"}]` | It is at `/home/autobyteus/shared/invoices` | Unknown name → refusal listing the names. A listed folder replaced by a link to ~/.ssh → refused. | server tests; one real-VM run |
| AC-012 | REQ-012 | UC-010 | The Linux engine on the final mechanism | AC-001, AC-003, AC-004, AC-005, AC-010 pass on Linux | — | Linux PTM's run, reported to this team |
| AC-013 | REQ-013 | — | Docs | They state the shareable places, the refusals, the two kinds of access and the VM's view | — | review |
| AC-014 | REQ-014, REQ-003 | UC-011, UC-005 | A new folder in `~/AutoByteus Shared` set to "Can read and change" while a computer runs; the agent creates a second computer with it | The second computer creates, changes and deletes a file there; the file on the host belongs to the user. The first computer keeps running, unchanged. | Set back to "Can read": the next computer cannot write | real VM, Mac; server tests |
| AC-015 | REQ-014 | UC-011 | "Can read and change" for a folder outside `~/AutoByteus Shared` (a test folder in the home) while a computer runs | The list shows "from the next start of the Computer Engine". A computer created before that start cannot write it. After the last computer is gone and a new one starts, it can. | — | real VM, Mac |
| AC-016 | REQ-014 | UC-011 | "Can read and change" for `/opt/<test>`, `~/.local/<test>`, `~/Applications/<test>`, `/Volumes/<test disk>/x` (Mac) or `/media/<test>/x` (Linux) | Refused for the first three, with the reason; allowed for the disk | An agent's `{path, name}` with a writable request is not possible (no such field) | server tests; Mac and Linux |

Release gate (PM condition 5, the Task): before any merge into personal, the Mac rerun on this Mac:
- CEL-03, CMP and the install, on the final package;
- with the founder's word.

## UI, Interaction, And Experience Requirements

- Applicable: Yes.
- Linked UI/UX supplement: the Product Team's mock (requested 2026-12-12; pending).
- UI/UX user-confirmation reference: pending (the founder approves the mock).
- Required screens and states (for the mock to settle):
  - the Shared folders list in the Computer Engine's card (DEC-015), and its empty state;
  - the access per folder, "Can read" / "Can read and change", with its pending state "from the next start of the Computer Engine" and its refusal (REQ-014);
  - the line about access: for "Can read", that computers can read but never change the files; for "Can read and change", that computers can change and delete files there, so keep a copy of anything important;
  - New shared folder, with name entry, errors, the created state and "opened in Finder/Files";
  - Add a folder you already have, with the picker and refusals (DEC-005);
  - per row: Open, Copy path, Remove and the missing state;
  - how the user learns the sentence to say to the agent ("use my folder invoices");
  - when the app runs on another device than the node (a remote node or the phone), Open is not offered.
- Product decisions that need the user: DEC-005, DEC-012 (a)–(e), and the mock itself.

## Quality And Non-Functional Requirements

| QR ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002 | Security | A refusal check takes under 200 ms for a folder 20 levels deep | local disk | unit timing |
| QR-002 | REQ-001, REQ-006 | Performance | The engine's start is no more than 5 s slower than with the old 3 roots (Mac) | Mac rerun | measured |
| QR-003 | REQ-010 | Performance | A shared file is readable in the computer at the host's speed within 2× for a 100 MB file | both OS | measured, informational |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: Yes, new.
  - The Shared folders list, a new record kept by the node.
  - The engine's `lima.yaml`, rewritten at each start, as today.
- Must be preserved: the user's folders and files. Removing from the list, or a failure, never deletes or empties a folder.
- Acceptable loss: none for files. The list starts empty.
- Unknowns: none. Contract v3 and the package are unreleased (no installed users), so no migration.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Lima 2.3.1 | Mounts at a chosen mountPoint outside its system-path list; mounts fixed while the VM runs | validate.go:186; P-2b | none known on Linux; Mac vz to measure |
| macOS vz virtiofs | read-only share enforced; crosses into mounted volumes | 770 CEL-03 R-F (a folder on a `/Volumes` disk image) | `/host` nesting with vz to measure |
| QEMU 9p | `readonly=on` holds; cache freshness | P-2b | REQ-010 unmeasured |
| Engine role contract C-2 (770) | changes: how the VM shows host folders | 770 design-spec C-2 | unreleased; the Linux branch takes it |

## Supplemental Artifacts

| Artifact | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/linux-p2b/` (summary, logs, probe, the Linux designer's handoff) | Linux measurement of the layout | REQ-001, REQ-003, REQ-004 | received 2026-12-12 | evidence |
| Product Team UI mock | the Shared folders experience | REQ-007…REQ-011 | requested | the founder approves |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Host changes reach a running computer within 5 s on vz virtiofs (Mac) | REQ-010 "live" | Mac probe | Open on the Mac; Linux settled by P-2c with `9p.cache: mmap` |
| ASM-002 | vz virtiofs accepts mount points under `/host` with a writable share nested in a read-only one | the layout on the Mac | Mac probe (770 nested at the same paths worked) | Open |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Any folder, or only a safe new folder? | Scope | Founder: "we definitely need to support share any folder … otherwise, there is a huge limit, that's not acceptable." | Any folder, with the refusals | Founder | Decided |
| DEC-002 | The main use case | Scope | Founder: "most users … just want to create a folder, and then put the folder there for the computer engine." | REQ-007, REQ-011 | Founder | Decided |
| DEC-003 | Which team, and order against Windows (792) | Planning | Founder: "we do the task on the mac computer … because they already worked on the computer feature". Later: "please work on the shared folder now … Afterwards, we come back to the Windows one." He agreed to keep two tickets. | 808 now, separate from 792 | Founder | Decided |
| DEC-004 | How the VM gets "any folder" | Security: the VM's read view becomes wider | (A) The VM reads every top-level folder except the never-list, read-only; adding a folder is instant. (B) One mount per shared folder: each new folder restarts the VM and **stops every running computer**. (C) Adding mounts to a running VM: not possible with Lima (QEMU 9p cannot; virtiofs on QEMU does not enforce read-only; vz cannot). (D) Copying folders into the computer: not live, and doubles disk use. | **A.** It is the only option that is live, needs no restart and keeps read-only enforced by the host. The VM gains read access to programs and settings only; the secrets in the home were already readable by it. Containers see exactly what they saw. Linux measured it: 26 PASS. | Founder (security) | Needs user |
| DEC-005 | Also "Add a folder you already have" in the list? | Visible product scope | Without it, folders outside the new place need the agent and a typed path | **Yes.** It makes FR-1 usable by clicks for non-technical users, at the cost of one button and a picker (the app has one). | Founder | Needs user |
| DEC-006 | Where new folders go | Visible | `~/AutoByteus Shared/<name>` (the Linux proposal); Documents; the app data | `~/AutoByteus Shared/<name>`: easy to find, in the home, never a refused place. The same place on Windows later. | Solution Designer | Decided |
| DEC-007 | Name rules | Agents say the name; it is a folder on disk | Today's computer names: a–z, 0–9, `-` | The user types 1–40 characters: letters of any language, digits, spaces, `-`. The folder on disk keeps the name as typed. In the computer it appears lower-case with spaces as `-` (`Invoices 2026` → `invoices-2026`). Names are unique after that change. The `{path, name}` form accepts the same letters. Non-English users can name folders in their language. | Solution Designer | Decided |
| DEC-008 | A top-level folder created on the host after the engine started | Lima mounts are fixed while running | Restart (stops computers) or refuse until the next start | Refuse with "computers can see this place after the Computer Engine's next start (when no computer is running)". Rare, and it keeps REQ-006. | Solution Designer | Decided |
| DEC-009 | 770 DEC-008 ("inside a root") | No roots any more | — | Superseded by REQ-001/REQ-002. The refusals become stronger: same folder under any name, and credential-named folders anywhere. | Solution Designer | Decided |
| DEC-010 | Remove from list | Data safety | Delete the folder, or keep it | Keep the folder and its files: the list is a shortcut, never the owner of files | Solution Designer | Decided |
| DEC-012 | May computers change files in a shared folder? | Founder's direction; security | The founder (via the Product Team, 2026-12-12): "it's not only read … depends on the user … both okay"; "this is the functionality we want … a user should give the user the capability to put the folder there … can be both the read and write". The VM cannot get a new writable folder without a restart, which stops every running computer (Lima cannot add mounts to a running VM). | **Recommended:** (a) per folder, chosen by the user only, default "Can read", changeable at any time; (b) `~/AutoByteus Shared` writable for the VM from its start, so new folders there can be "read and change" at once, without stopping anything; (c) other folders: from the engine's next start, which happens by itself after the last computer is gone; no forced restart; (d) only in the home or on other disks, never hidden or program folders, because a computer that can write `~/.local/bin` or `/opt/homebrew` could change what the user's computer runs; (e) running computers keep the access they got. Trade-off of (b): a read-only folder inside `~/AutoByteus Shared` is protected from computers by their container, not by the VM's mount. | Founder (security, visible behavior) | Direction Decided; details (a)–(e) Needs user |
| DEC-013 | What a running computer keeps after Remove from list, or after its access changes | Product Team's question | Docker mounts are fixed when a computer starts | It keeps what it got until it is removed. The change applies to computers created afterwards. | Solution Designer | Decided |
| DEC-014 | The name of a folder added with "Add a folder you already have" | Product Team's question | — | The folder's own name when it is valid and not yet listed; otherwise the user names it, starting from a cleaned version | Solution Designer | Decided |
| DEC-015 | Where the list lives | Visible | The founder (via the Product Team): "I think the extension should allow user to just put a certain folder there right" | In the Computer Engine's card in Settings → Extensions, offered once the engine is installed. The list is managed in the desktop app; agents can still share folders by path everywhere. | Founder | Decided |
| DEC-011 | Order of `computer-folders.ts` changes with the Linux branch | Both branches touch it | 808 first, or Linux first | 808 first: it removes the roots the Linux branch would add. Linux rebases onto 808. Sent to the PM 2026-12-12. | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, UC-005, UC-006 | AC-001, AC-012 |
| REQ-002 | UC-007 | AC-002, AC-009, AC-011 |
| REQ-003 | UC-001, UC-006, UC-011 | AC-004, AC-012, AC-014 |
| REQ-004 | UC-006 | AC-005, AC-012 |
| REQ-005 | UC-009 | AC-001, AC-003, AC-012 |
| REQ-006 | UC-001, UC-002, UC-005 | AC-006 |
| REQ-007 | UC-002 | AC-007 |
| REQ-008 | UC-004 | AC-008 |
| REQ-009 | UC-003 | AC-009 |
| REQ-010 | UC-008 | AC-010, AC-012 |
| REQ-011 | UC-005 | AC-011 |
| REQ-012 | UC-010 | AC-012 |
| REQ-013 | UC-001…UC-007, UC-011 | AC-013 |
| REQ-014 | UC-011, UC-005 | AC-014, AC-015, AC-016 |

## Architecture Phase Input

- Use cases to map: UC-001…UC-010.
- Constraints:
  - containers stay the boundary;
  - read-only enforced by the host;
  - the never-list;
  - no VM restart for a new folder;
  - `computer-folders.ts` is shared with the Linux branch (DEC-011);
  - the Mac rerun before merge.
- Deferred to design:
  - the C-2 change (mount points sent by core, or one prefix in the answer);
  - where the list is stored (not in the VM-writable computers folder);
  - the GraphQL surface;
  - Open via Electron;
  - the identity check (device and inode) for REQ-002.
- Facts to verify:
  - ASM-001, ASM-002;
  - Lima's 9p cache mode for read-only mounts;
  - the Mac top-level list on a clean Mac.
- Mac delta list (PM condition 4): written in the design spec.

## Readiness Check

### Content Ready For Approval

- Use cases with status, current and desired behavior: Yes
- Scope and non-goals clear: Yes
- REQ/AC testable and traceable: Yes
- Scenario basis and rejected scenarios: Yes
- Product design integrated: No. The mock is pending; it settles the screens, not the behavior above.
- Decisions with reasoning: Yes
- Content ready for approval: Yes, for the behavior. DEC-004 and DEC-005 need the founder.
- Remaining content blocker:
  - the founder's DEC-004 and DEC-005;
  - REQ-010's measurement (ASM-001) before design approval.

### Approved Basis Ready For Design

- Approval recorded: No
