# Requirements Document — autobyteus-834: the Shared File System extension

## Document Status

- **Status:** Approved.
- **Current solution revision ID:** SR-015 (AC-013 and AC-014 on a refused Mac, DEC-834-27). SR-014 (AC-013's limit for a refused Mac whose connection was just lost, DEC-834-26). SR-013 (REQ-001 and AC-001 name network drives, AC-013 names macOS's refusal, DEC-834-25). SR-012 (the release is part of this ticket: REQ-012, AC-024, DEC-834-24). SR-011 (QR-002 for a Mac, DEC-834-23; DEC-834-21 corrected). SR-010 (after AR-014: a Mac asks again about each file; REQ-004, AC-009 and DEC-834-21 corrected). SR-009: the pulled disk and the letter case accepted (REQ-005, AC-011, DEC-834-10, DEC-834-22). Before it SR-005 (REQ-011, AC-022 and DEC-834-20 added at the founder's request of 2026-12-23).
- **Package identifier:** `autobyteus-834-shared-file-system`.
- **Request / ticket:** Project Task autobyteus-834 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`); it merges autobyteus-270.
- **Requested by:** `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`).
- **Requirements owner:** Solution Designer.
- **Date:** 2026-12-22 (first draft 2026-12-14).
- **Approved by and reference:** the direction, the screens and DEC-834-01 to 08 by the founder (each row names the date). The rest by the Solution Designer within that direction; the founder is told in the Solution Designer's conversation.
- **Exact approved baseline:** SR-001 with the changes of SR-002, SR-005, SR-009 to SR-015. **Not covered:** the technical design and building. The founder approves the design before anything is built (Task).
- **Behavior-defining supplements:** the Product Team's `ui-ux-spec.md` with its visual references, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-file-system-834/` @ `0c0a91d7` (approved, DEC-834-08).

## Problem And Desired Outcome

- **Problem:** the founder has computers with big disks (another Mac; a Linux machine he can add hard disks to). His AutoByteus nodes on other computers cannot use that space. Today files only move between nodes as copies attached to a delegation (587).
- **Affected actors:** the owner of several computers; the agents on them.
- **Desired outcome:** a **Shared File System** extension. On one computer he chooses one folder and shares it. On his other computers he connects to it. There it is an ordinary folder, at the same path on every computer, and its files live on the first computer's disk.
- **Observable success:** a file an agent on computer B writes into the shared folder is on A's disk, and A's agents see it at the same path. Each computer asks for its administrator password once and never again.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Outcome | Constraint |
| --- | --- | --- | --- |
| Owner | Use a big disk from his other computers | One folder, chosen by him, usable from his other nodes | Never a whole disk, credentials or keys; the password once per computer; never exposed to the internet |
| Agents on any of his nodes | Read and write project files | Ordinary local paths | A lost storage computer gives errors, never a hang |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps → Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 Share | User | Owner; the extension's page on the storage computer | Name → Folder → Share → (first time) the one administrator step → shared with his own computers | Refused with the reason: `/`, a whole disk, a system folder, a place that holds or contains keys, a folder under `/Volumes/autobyteus-files`, a disk that is not connected, a folder AutoByteus cannot write to, a name that is invalid or used. macOS does not allow the disk. Password window closed. Not available in Docker or on Windows | New | No current supported behavior | As stated | Supported Normal (founder, 2026-12-14; screens approved 2026-12-22) |
| UC-002 Connect | User | Owner; the same page on another of his computers | The shares of his own computers are listed → Connect → (first time) the one administrator step → the folder is at `/Volumes/autobyteus-files/<name>` | The other computer is away; the extension is off there; its disk is away or not allowed; the name is already in use here; macOS does not allow the folder; password window closed; any other failure is in the log | New | — | As stated | Supported Normal |
| UC-003 Work in it | User, System | Owner chooses the folder in the chat's workspace menu; an agent uses the path | Files are read and written on the storage disk, git included; several computers at once | Two saves of one file at once: the last wins | New (existing workspace choice, new group in the menu) | Workspaces are local folders | The shared folder is one of them, also on the storage computer | Supported Normal |
| UC-004 Something is missing | System | The storage computer, the connection or the disk goes away | A short pause, then errors; page and card say what is missing; it comes back by itself | Files on the system disk are never written in place of a missing disk | New | — | No hang | Supported Explicit Edge (Task: "a slow or lost share must not hang a run") |
| UC-005 End it | User | Owner: Stop sharing, Disconnect, Turn off, Remove | Asked first where something stops; the folder goes away on the affected computers; the files stay on the storage disk | Agents working there get errors | New | — | As stated | Supported Normal |
| UC-006 Restart | System | AutoByteus or a computer restarts, or AutoByteus crashed | Shares and connections come back without a password or a click | The other computer is away: as UC-004 until it is back | New | — | As stated | Supported Normal |
| UC-007 Files by reference | User, System | An agent sends files of a shared folder with a message or delegation to an agent on another node | The other agent gets the path in the shared folder, not a copy | The other node cannot use that share now: copies, as today | New (270) | Copies only (587, `outgoing-files.ts`) | As stated | Supported Normal (270) |
| UC-008 Skills in a shared workspace | System | Agents on two computers run in the same shared workspace, with configured skills | Each agent has its skills; no computer breaks the other's | A folder of that name that the user made keeps today's rule | New (follows from UC-003) | A second computer would replace the first one's skill links (notes C-14, C-18) | As stated | Supported Normal (consequence of UC-003) |
| UC-009 Retire the NFS tool | Operational | The app's Nodes page and the documents | The NFS Guide tab and its texts are gone; the repository holds the extension's file server | — | Removed | Nodes → NFS Guide (notes C-16) | No second file-sharing product | Founder (DEC-834-06) |
| UC-010 Files by copy | System | A message or delegation with files outside a share | Copies in the receiver's folder | As today | Passing through | 587 | Same as current | Supported Normal |
| UC-011 Other extensions | System | Voice Input, Tailscale, Your VPN, Computer Engine | As today | As today | Passing through | Contract versions 1–4 | Same as current | Supported Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | What Would Settle It |
| --- | --- | --- | --- |
| Sharing with a teammate's node | Unclear | The founder chose own nodes only for the first version | His later decision |
| A Docker node or an agents' computer as storage or client | Technically Possible but Unsupported | It cannot mount on the host; folders are given to it separately | A later stage |
| Windows | Unsupported | Not in the first version | — |
| Another user account of the same computer using the share | Unsupported | The share belongs to the account that runs AutoByteus | — |
| Two AutoByteus installations on one computer, both with this extension | Unsupported | One shared location per computer | — |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-009. The UI lives in the extension's own page (the founder). AutoByteus itself changes only where the extension cannot work without it: a channel to the same extension on his own nodes, the page and card additions of the approved screens, the workspace menu, files by reference, and skills. The AutoByteus NFS project becomes the file server program of this extension.

### Out Of Scope

- Teammates' nodes, Docker nodes, agents' computers, Windows.
- Sync, backup, offline copies, version history.
- Exposing anything to the internet.
- Touching the founder's machines or disks without his yes. Publishing the extension without his word.

### Non-Goals

- Local-disk speed over a long distance.
- File locks between computers, other than lock files (which work).
- Databases that need shared memory between programs (SQLite in WAL mode) in a shared folder used by two computers.
- The app's file list showing another computer's change by itself.

### Preserved Behavior Boundary

UC-010, UC-011. Pairing, the rule who may call a node, and credentials. Workspaces outside a share, their skills included, behave as today.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites a requirement, acceptance criterion or use case it protects.
- A finding that brings new product behavior, policy or promise is a `Requirement Gap` and needs approval first.
- An adjacent concern may be recorded as a risk or a follow-up; it is not a required correction.
- A reviewer's comment does not change this document; the Solution Designer does.

## Requirements

| ID | Requirement | UC | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | One folder per computer can be shared. It is never `/`, a whole disk, a system folder, a place of keys or passwords or a folder that contains one, a folder on a network drive, or a folder under `/Volumes/autobyteus-files`. The storage computer runs macOS or Linux directly | UC-001 | Must | Safety | Notes P-3, P-8 | Task; DEC-834-03 |
| REQ-002 | A share is offered to and usable by the owner's own paired nodes only. File traffic goes only over the existing node-to-node connection, encrypted; nothing listens on a network address for it. Other programs' users on the same computer cannot use it | UC-001, 002 | Must | Safety | P-1, P-2, P-12 | DEC-834-02, 12 |
| REQ-003 | One administrator step per computer, in the operating system's own prompt; AutoByteus never sees the password. Afterwards no password, also after restarts. The path is `/Volumes/autobyteus-files/<name>` everywhere | UC-001, 002, 006 | Must | The founder's condition | P-2, P-9; evidence 08, 09 | DEC-834-05, 07, 13 |
| REQ-004 | Ordinary file work in the share works on every connected computer and on several at once, git included, with the contents that were written. What a program reads when it opens a file is what is there now (DEC-834-21). One limit: letter case is as the shared disk has it (DEC-834-22) | UC-003 | Must | The purpose | P-3, P-4, P-7, P-8 | Task |
| REQ-005 | When the storage is lost, file work pauses at most 5 s, then gets errors; no single file call waits longer than 15 s. It goes on by itself. What another program was told is saved is lost only as DEC-834-10 says | UC-004, 006 | Must | "Must not hang a run" | P-6, P-11 | Task; DEC-834-10, 11 |
| REQ-006 | Page, card, dialogs and workspace menu are those of the approved specification | UC-001 to 006 | Must | Approved screens | Prototype | DEC-834-08 |
| REQ-007 | A share has one name and path on all computers. Files in it sent to an agent on a node that can use it arrive as that path; otherwise as copies | UC-007 | Must | 270 | — | 270; DEC-834-15 |
| REQ-008 | Configured skills work for agents on every computer in a shared workspace at the same time | UC-008 | Must | Otherwise UC-003 breaks runs | By reading (C-14); N-5 is checked first in the build | DEC-834-16 |
| REQ-009 | Ending a share or connection, or the extension, removes the mounted folder and leaves the files. While a share is not mounted, nothing can be written at its path | UC-005 | Must | No files in a wrong place | Evidence 09, 11 | Task |
| REQ-010 | The standalone NFS tool, its guide in the app and its documents are retired | UC-009 | Should | One way to share files | C-16 | DEC-834-06 |
| REQ-011 | The chat says why an agent cannot work in a shared folder: a start there is refused with a plain sentence that names the folder, the computer and what is missing; a running agent's failed file work shows as an error in its chat, and the chat stays usable | UC-003, 004 | Must | The founder: "agents will report error on the front end, maybe a proper error message will appear" | C-24, C-25; N-9 | Founder, 2026-12-23 |
| REQ-012 | After the merge this ticket is released, so that the owner can install and use it: (1) an AutoByteus **beta**, (2) the check of macOS's questions with that signed app, (3) the file server program `v0.3.0`, its repository `autobyteus-nfs` renamed to `autobyteus-file-server`, (4) the extension package `shared-file-system-v1.0.0`, then its catalog entry and the catalog. In this order; no stable AutoByteus release | all | Must | Without it nobody can install the extension | The extension needs an app that reads contract version 5 | DEC-834-24 |

## Acceptance Criteria

| ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001, 006 | UC-001 | macOS and Linux; a valid name and folder (existing, new, on an external disk) | The folder is shared within 10 s after the step; his other nodes list it within 10 s | Each refusal of REQ-001 shows its own text at its field, all at once | Unit for each refusal; e2e |
| AC-002 | 001 | UC-001 | A node in Docker; Windows | Not available, with the reason | — | Unit; UI |
| AC-003 | 002 | UC-002 | A teammate's node, an agents' computer, a node not paired, an unpaired node with an open connection | Never lists, asks or opens the share, and is never told the name, path or size of a file in it; an open one closes when the pair ends | Holds on both sides, each checking for itself | Integration with real nodes |
| AC-004 | 002 | UC-002 | Traffic captured or changed between two nodes on a plain network | No file name or content is readable; a changed byte ends the connection and no wrong content is written | — | Integration |
| AC-005 | 002 | UC-002 | Another program on the same computer connects to the local port, guesses or repeats the token | Refused | Nothing but the loopback address listens | Integration |
| AC-006 | 003 | UC-001, 002, 006 | First Share or Connect; then connect, reconnect, restart AutoByteus, restart the computer | Exactly one password prompt per computer, in macOS's own window or the user's terminal | Closing the window changes nothing | e2e on the virtual machines |
| AC-007 | 003 | UC-002 | Linux: an ordinary program tries to use the helper for other paths, options, ports or names, or replaces the file before the step | Refused; the step refuses a changed file | — | The probe's test, as an automated test |
| AC-008 | 004 | UC-003 | On a connected Mac and Linux: git init, commit, status; 500 small files; rename; executable bit; links; a 200 MB file | The same results and contents as on a local disk | — | e2e, with checksums |
| AC-009 | 004 | UC-003 | Two connected computers and the storage computer work at once; 200 lock files; one file created by two; a file saved over, and one appended to, by a computer that looked for it before another computer made it; **an edit** (read all, change a line, save all) and a git commit on a computer, a Mac too, that read the file or looked at the repository shortly before another computer changed it | No text of another is lost, and no file holds a mix of two saves; every lock is won once | Two saves of one file, or an edit begun before the other's save: the last wins, as on one computer. On a Mac this holds also for an edit begun less than 0.05 s after the other's save: in that moment a program can read the old text, or the new one cut off; a moment later it reads the right one (DEC-834-21) | e2e, several rounds; Linux with kernel 6.8 and with 7.0, and macOS |
| AC-010 | 005 | UC-004 | The storage goes away for 3 s, 14 s, and freezes | A pause; errors after 5 s; no call over 15 s. Contents reported as written before are there | It goes on by itself within 10 s after the return | e2e |
| AC-011 | 001, 005 | UC-004 | The shared disk is pulled, then connected again; another disk at the same place | Errors at once; nothing is made on the system disk; it goes on by itself. Saves older than a second before the pull are there | A different disk is not shared in its place. A save in the last second before the pull may be gone (DEC-834-10) | Real disk image on both systems |
| AC-012 | 005 | UC-006 | AutoByteus is killed on either side, or restarts for an update, with an agent running in the share, then is started | No dead mount stays; the folder works again by itself. The agent is brought back when the folder is there, and sees its files | The storage stays away: agents in other folders come back at once; this one when the storage is back | e2e |
| AC-013 | 009 | UC-005 | Stop sharing, Disconnect, Turn off, Remove, quit; the same on a Mac whose user chose "Don't Allow" when macOS asked | Within 5 s the folder is gone or empty and locked; files unchanged on the storage disk; the others say "No longer shared" (Stop) or "Shared File System is off there" (Turn off) | A program inside gets errors. On a Mac that macOS refuses the folder: each of these actions completes, Dismiss too, and the row goes. The folder is unmounted within about 5 s, or about 15 s when another program on that Mac does not answer macOS's disk service (DEC-834-26, 27). The empty, locked folder may stay longer | e2e |
| AC-014 | 006 | UC-001 to 005 | Every state of the specification | Texts, order, actions and focus as VIS-01 to VIS-64, English and Chinese, 1440 and 390 px. While macOS refuses this Mac the folder, also when it refuses the mount, the row says "Not allowed by macOS". Every connection's row has a button that ends it, also while it says "Connecting…" (DEC-834-27) | — | Component tests; rendered check |
| AC-015 | 006 | UC-003 | The workspace menu, sharing, connected, not usable, off | The group and lines of the specification; choosing one starts the chat there | — | Component and e2e |
| AC-016 | 007 | UC-007 | A file in a share sent to an agent on a connected node; on a node that is not connected; both kinds in one message | The path in the share; a copy; one of each | The other node cannot use that file now: a copy. A teammate's node: always a copy, never asked. A path that leads out of the share: refused, nothing delivered | Integration |
| AC-017 | 008 | UC-008 | Two nodes run agents with the same and with different skills in one shared workspace; one ends first. Also: the folder is shared, and sharing is stopped, while an agent works in it; the extension is turned off, an agent starts there, and it is turned on again | Each finds its skills throughout | A folder the user made keeps today's rule | Integration; N-5 with one real agent program |
| AC-018 | 004 | UC-003 | A 1 GB copy through a node | The node keeps answering: event-loop delay p99 at most 20 ms | — | Measured |
| AC-021 | 004, 005 | UC-003, 004 | The node itself uses a connected share with calls that block it, and starts an agent there, on Linux and macOS; also two computers that use each other's folder at the same time | Each call takes about as long as from another program (well under 1 s for small ones); none fails | Storage lost or frozen: at most one wait of 15 s for the node per loss, then errors at once; it goes on by itself | e2e, as in evidence 13 |
| AC-022 | 005, 011 | UC-003, 004 | A real agent (Claude and Codex) works in the connected folder; the storage computer goes offline; he sends another message; he starts a second agent there; the storage computer comes back | The running agent's failed file work shows as an error in the chat, and the agent answers or its turn ends with an error; nothing hangs. The second agent does not start: the chat shows "“projects” on Office Mac can’t be reached. Check that it is on and connected, then try again." After the return the same message, sent again, works in both chats, without a restart | One case per other state of the sentence table in the design. A start never runs in the empty folder of a share that is not there; right after a restart it waits up to 10 s for the connection | e2e with real agents, read from the page; the states by integration |
| AC-023 | 004, Preserved | UC-003, 008 | An agent with a skill starts in an ordinary folder while the extension is updated, is off, or cannot be loaded | It starts as without the extension | An agent in a share meanwhile gets the sentence | Integration |
| AC-024 | 012 | all | The ticket is merged | The beta is published and offered to those who receive betas. A node on it lists Shared File System in Settings → Extensions, installs it with the published file server, shares a throwaway folder and connects from a second test node | The check of step 2 shows other questions, or a needed restart: the page's sentences are corrected before steps 3 and 4. A failed step stops the later ones | Release report; an install from the public catalog on test nodes, never on the founder's computers |
| AC-019 | 010 | UC-009 | The Nodes page; a search for the tool in app and documents | No NFS Guide; no mention outside history | An old link to the tab opens Manage | Component; search |
| AC-020 | — | UC-010, 011 | The existing tests of files between nodes and of extensions | Pass unchanged | — | Existing tests |

## UI, Interaction, And Experience Requirements

- **Applicable:** Yes.
- **Specification and support artifacts:** `ui-ux-spec.md`, `product-ticket.md` and `visual-references/` in the folder named above. Externally owned.
- **Design repository / revision:** `/Users/normy/autobyteus_org/autobyteus-web-design`, `personal` @ `0c0a91d75a3c446bfacba2137461f912ff108ac4`.
- **User confirmation:** DEC-834-08.
- **Normative details and permitted variation:** its "Implementation Fidelity Boundary".
- **Open points O-1 to O-5 of the specification:** DEC-834-18.
- **Product decisions that need the user:** none.

## Quality And Non-Functional Requirements

| ID | REQ / AC | Area | Constraint | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | AC-010 | Reliability | Pause at most 5 s; no file call over 15 s | Both systems | e2e |
| QR-002 | AC-008 | Performance | On one network: 500 small files within 5 s, on a connected Mac within 25 s (DEC-834-23); 200 MB within 10 s | Two computers of this kind, not under other load | Measured once, reported |
| QR-003 | AC-018 | Performance | The node keeps answering | During a big copy | Measured |
| QR-004 | AC-003, 004, 005, 007 | Security | As stated there | — | Tests of refusal |

## Data Continuity And Acceptable Loss

- **Persisted data affected:** new only (the extension's own records). No existing record changes.
- **Must be preserved:** every file in a shared folder, in every operation of this extension.
- **Acceptable loss:** what was written in the last second before the storage computer loses power, or before the shared disk is pulled out without ejecting it (DEC-834-10). The extension's records may be lost with Remove; the folder's files not.
- **Unknowns:** none.

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| macOS's and Linux's own NFS client (version 3) | Mount from the loopback address | Evidence 01–11 | Options differ per system; the tested set is in the design |
| macOS privacy questions | The texts and places in the specification | Not tested (N-1) | DEC-834-18 |
| The extension contract | Grows by optional fields and one version | `docs/modules/extensions.md` | Frozen once published |
| Apple signing and notarization of the file server for macOS | A downloaded program must start | The NFS project signs today | Needs its existing secrets |

## Supplemental Artifacts

The inventory is in `investigation-notes.md`.

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | One account per computer runs AutoByteus with this extension | One shared location | Stated in the extension's document | Accepted |

## Decisions

| ID | Question | Decision, reasoning first | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-834-01 | The approach | AutoByteus serves the folder itself, over the node-to-node connection; not the NFS tool | Founder, 2026-12-14 | Decided |
| DEC-834-02 | Who may use a share | Own nodes only, first version | Founder | Decided |
| DEC-834-03 | Which computers | Mac and Linux, directly; no Windows, no Docker | Founder | Decided |
| DEC-834-04 | Where the UI lives | In the extension's own page | Founder | Decided |
| DEC-834-05 | Is the administrator password acceptable? | Yes. One step per computer at setup, typed only into the operating system's own prompt; it gives the same path on every computer | Founder, 2026-12-14; the same path derived by the Solution Designer | Decided |
| DEC-834-06 | The AutoByteus NFS project | Refactored in this ticket into the extension's program; the standalone tool is retired, nobody uses it; v0.2.1 stays downloadable | Founder, 2026-12-22 | Decided |
| DEC-834-07 | The shared path | `/Volumes/autobyteus-files/<name>`: `autobyteus-shared` already names another folder (K1) | Solution Designer, told to the founder | Decided |
| DEC-834-08 | The screens, with Q1, Q2, Q3, Q5 | Approved at `b61c3b4f` by the founder's rule: "if you find No problem, then it's automatically approved from my side as well" (2026-12-22). Final revision `0c0a91d7` | Founder, through the Solution Designer | Decided |
| DEC-834-09 | A library or our own file server | The library lost text when two computers wrote (P-3); correcting it means replacing its core. Our own small server passed. No outside code runs in the file path | Solution Designer | Decided |
| DEC-834-10 | When is a file "saved"? | Waiting for the disk at every file is 9 times slower (P-5). A file is answered when the storage computer has it and is on the disk within a second. That second can be lost in two cases only: the storage computer loses power, or the shared disk is pulled out without ejecting it (measured: 1 of 65 saves, made 0.26 s before the pull). A crash of AutoByteus loses nothing. The pull was missing here until SR-009. It is accepted: the systems themselves keep an ordinary program's saves longer in memory (a file written on that disk by a local program 29 s before the pull was empty too) | Solution Designer; the founder told 2026-12-24 | Decided |
| DEC-834-11 | How long may work wait? | Short breaks (Wi-Fi) should not disturb: 5 s pause, then errors at once. A frozen storage gives errors after about 12 s, because a slow disk must not be taken for a dead one | Solution Designer | Decided |
| DEC-834-12 | Encryption | Today's connection on a home network is not encrypted; signatures protect requests, not a long stream. Files deserve more: the stream is encrypted and tied to both nodes | Solution Designer | Decided |
| DEC-834-13 | How Linux mounts without a password | A small helper owned by root, allowed by one rule, that can only mount from this computer into the shared location. The command checks the helper before it installs it, so a program cannot slip in its own | Solution Designer | Decided |
| DEC-834-14 | Which folders hold keys | The specification's list, extended: ssh, gnupg, aws, azure, kube, docker, gh, gcloud, netrc, git-credentials, password-store, system and desktop keyrings, browser profiles, the sign-in folders of the agent programs, AutoByteus's own data | Solution Designer | Decided |
| DEC-834-15 | Files by reference | The receiver gets the real file and may change it: that is the wish of 270. Checked first with the other node; if it cannot use the file now, a copy. Paths written in message text are the same on every computer; on the storage computer agents may see the real folder's path instead and then name that | Solution Designer | Decided |
| DEC-834-16 | Skills in a shared workspace | A link in the shared folder must mean the right thing on every computer, so it points to a place that each computer has for itself | Solution Designer | Decided |
| DEC-834-17 | The NFS Guide in the app | Goes with the tool (DEC-834-06) | Solution Designer | Decided |
| DEC-834-18 | macOS's question (O-1 to O-5) | Not testable before a signed app exists; low risk, because only two sentences depend on it. Tested on a Mac virtual machine with its protection on, with the signed app of the beta, before the file server and the extension are released (DEC-834-24). If AutoByteus must be restarted after "allow", those sentences say so (Product's own text O-1) | Solution Designer | Decided |
| DEC-834-19 | The shared folder itself was deleted or moved while its disk is there (the screens have no state for it) | It is not made again: an empty folder in its place would hide the loss. The sharing computer shows the amber box: "{folder} isn’t there any more. Put it back, or stop sharing." / “{folder} 已不存在。请将它放回原处，或停止共享。” Card: "{name} can’t be used: its folder is gone." / “{name} 无法使用：它的文件夹已不存在。” The others see "No longer shared". It goes on when the folder is back | Solution Designer (a gap in the approved screens) | Decided |
| DEC-834-20 | What the chat shows when the storage computer is offline (founder's request) | Refuse a start there with a sentence, because today it would fail with a raw system error after a wait. The sentences are English, as the server's other start errors in the chat are. A running agent is not stopped: it can still answer, and its work goes on after the return | Founder (that it is shown and tested, 2026-12-23: "you can also put that in the test as well"); Solution Designer (how) | Decided |
| DEC-834-21 | How fresh is a file on a connected Mac? | A Mac asks the storage computer about a file each time it is opened, as Linux does. Until SR-010 it remembered files for 3 s: 49 of 90 edits right after another computer's save removed that change and nobody was told (AR-014), and git refused every commit in that time. Accepted cost: writing many small files on a Mac is slower (DEC-834-23); `git status`, big files, listing and searching are as before. The Mac repeats an answer for 0.05 s, else a big file read in small pieces takes 111 s instead of 3; so in that moment a program can read the old text, or the new one cut off; a moment later it reads the right one (read at once: always; after 0.02 s: 5 of 64; from 0.04 s on: none). Reading so does not change the file. An edit saved from such a text does: it removes the other's change and can leave a NUL byte where the text was cut. It counts as begun before the other's save; from 0.05 s on it was not seen in 288 rounds. That is far shorter than the time between an agent's read and its save, in which the last save wins on any computer (evidence 16) | Solution Designer; the founder told 2026-12-24 | Decided (replaces the acceptance of SR-009) |
| DEC-834-22 | Names that differ only in letter case | The shared disk decides, as for every program on that computer. On a Mac's usual disk `Readme.txt` and `README.txt` are one file, also when a Linux computer makes them; the second save replaces the first. A share with a rule of its own would hide files that are there, or refuse names a local program may use | Solution Designer; the founder told 2026-12-24 | Decided |
| DEC-834-23 | How fast must a connected Mac write many small files? | 500 files within 25 s on one network; Linux stays at 5 s. Since a Mac asks again about each file, copying with `cp` takes about 3 times as long as before (API/E2E: 14 to 21 s instead of 5 to 6; my VM: 77 s instead of 23 at 1 ms each way). Other ways of writing take 1.4 to 1.9 times as long (tar, git clone, Python, Node). Only speed is lost, and only for many files at once; one file takes a few hundredths of a second. The other choice was files changed without a word (DEC-834-21). A door that learns from the Mac's own saves was tried: `cp` still takes twice as long, and the rule that must never be wrong gets much larger. Not in this ticket: FU-834-12 (evidence 17) | Solution Designer; the founder told 2026-12-24 | Decided |
| DEC-834-24 | Is this ticket released? | Yes, all four steps of REQ-012. Told to him before: the extension list has no beta, so anyone with a new enough app can install the extension once it is listed. Not covered: a stable AutoByteus release, and anything on his own computers, each of which needs his yes | Founder, 2026-12-24. Asked: "Do I have your yes for all four steps? If so, I'll write the release into the ticket and tell the delivery engineer." His answer: "in your requirements. If you didn't write, you do it immediately, write it in your requirements. So that's a delivery engineer. … Then you send a message there so that it can continue." | Decided |
| DEC-834-25 | The check with the signed app (N-1) | macOS's network question is as the page says, and a later "allow" works without a restart. Two failures found there are fixed before the file server and the extension are released: Disconnect after "Don't Allow", and a folder on a network drive. **A network drive is refused**, in plain words: its files would travel twice, it has no lasting identity to recognise it by, and each computer can use that drive directly. **macOS's question for an external disk stays untested:** a virtual Mac cannot get a real one. Accepted: it is the same mechanism as the network question, which works; at worst a sentence of the page fits badly, no file is at risk | Solution Designer; the founder told 2026-12-24 | Decided |
| DEC-834-26 | A refused folder whose connection has just ended (CR-011) | It may stay about 5 s instead of going within 5 s: macOS's disk service asks the file client first, and the door holds that call until 5 s after the loss (26 of 27 runs 5.19 to 5.27 s; one over 15 s, not seen again in 23 more). It needs a user who chose "Don't Allow" and kept the connection. The folder cannot be used meanwhile and no file is at risk. A door that is told to stop holding would save this time, but adds a command to the program for it. Not built | Solution Designer, by the founder's guidance of 2026-12-24 ("very very small timing … or very rare issue we don't solve it") | Decided |
| DEC-834-27 | What "Don't Allow" does to the signed app (CR-012 to CR-014) | macOS then also refuses, for one to a few minutes, to remove the empty folder and to mount it again. (1) **A connection is ended when its folder is unmounted.** The empty folder is locked, so nothing can be saved in it; it is removed at once if macOS lets us, else at the next start or when the name is used again. Rejected: waiting for the removal, which kept the user in a dead end. (2) **A refused mount says "Not allowed by macOS"**, which is true and says what to do, and goes on by itself. (3) **A connection's row always has its button**, whatever failed. (4) **Turn off, Update and Remove may take about 5 s here**, as in DEC-834-26: AutoByteus ends the streams first; 0.1 to 0.3 s over the limit, no file at risk. (5) macOS's disk service waits 10 s for any program that does not answer it, seen once with a widget of Apple's Photos; the page says "Disconnecting…" meanwhile. Accepted: own share under the same name within those minutes, after the other computer stopped sharing it, says that it did not work; it works on a later try | Solution Designer; the founder told 2026-12-24 | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, 004 | AC-001, 002, 011 |
| REQ-002 | UC-001, 002 | AC-003, 004, 005 |
| REQ-003 | UC-001, 002, 006 | AC-006, 007 |
| REQ-004 | UC-003 | AC-008, 009, 018, 021, 023 |
| REQ-005 | UC-004, 006 | AC-010, 011, 012, 021 |
| REQ-006 | UC-001 to 006 | AC-001, 014, 015 |
| REQ-007 | UC-007 | AC-016 |
| REQ-008 | UC-008 | AC-017 |
| REQ-009 | UC-005 | AC-013 |
| REQ-010 | UC-009 | AC-019 |
| REQ-011 | UC-003, 004 | AC-022 |
| REQ-012 | all | AC-024 |
| Preserved | UC-010, 011 | AC-020 |

## Architecture Phase Input

- **Paths to map:** UC-001 to UC-011.
- **Constraints to keep:** the extension contract grows by optional fields; one owner of the route to a peer; no password or token in a log or on a command line that others can read for longer than the mount.
- **Deferred to the design:** the channel's shape, the records, the program's commands, the place of the skill links.
- **Risks:** N-1 to N-7 of the notes.

## Readiness Check

- Every use case listed with status, behavior and evidence: Yes. Scope and non-goals clear: Yes. Requirements testable and traceable: Yes. Scenario basis and rejected scenarios: Yes. Product design integrated, with its approval: Yes. Decisions visible with reasoning: Yes. **Content ready:** Yes.
- Approval recorded: Yes. Exact basis recorded: Yes. **Ready for architecture design:** Yes. Blocker: none.
