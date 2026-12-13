# Requirements Document — autobyteus-792 AutoByteus for Windows users through the Computer Engine

## Document Status

- Status: Part A/A2 `Approved` and delivered; Part B `Approved` (2026-12-13) by the founder, with DEC-014 open (SR-007: a Requirement Gap found in design; the design waits for it)
- Current solution revision ID: `SR-004` (Part A approved, corrected SR-002; Part A2 SR-003; Part B for approval SR-004)
- Package identifier: autobyteus-792-windows-computer-engine
- Request / ticket: Project Task autobyteus-792 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-12
- Approved by: Part A/A2 the Solution Designer within the founder's direction; Part B the founder, 2026-12-13, "okayyy continue with your work solution", answering "the only thing we're waiting on right now is your yes… you can simply say 'go with your recommendations'" (DEC-011…DEC-013 as recommended)

## Part A: the engine's setup record fix (from autobyteus-819, landed first)

- Status: `Approved` (2026-12-13) by the Solution Designer within the founder's direction ("the urgent fix also in windows ticket", 2026-12-13); the founder is informed. Part A lands first, as its own merge with its own hash (the PM: the Linux build and 801 wait for it). Part B (Windows) stays `Draft`.
- Found by: the Linux Solution Designer's static review of the merged package (extensions `43c5911aff`, `computer-engine/server/index.mjs`), confirmed by the Solution Designer on the Mac code (2026-12-13).
- Problem:
  - (1) `readStamp` returns "no stamp" for **any** failure: a read error (permission, I/O), an unparseable file, or an unknown shape. `install` then runs `clearUnfinished`, which deletes the virtual machine and with it every kept computer's files. It is rare, because stamp writes are atomic (808 SR-025), but the loss is total and silent. The user's own folders on the host are never touched.
  - (2) With a stamp, `install` downloads all three programs, also the unchanged ones whose archive is not in `downloads/`.
- Exposure: none. The engine package was never published; this gates any publication (autobyteus-801).

| ID | Use case | Status |
| --- | --- | --- |
| UC-A1 | An Install or Update finds the engine's setup record unreadable (not missing) | New |
| UC-A2 | An Update with some programs unchanged | Changed |
| UC-A3 | A first install, an install cut short, or an unreleased 770 stamp without `image` | Preserved (808 C-D: set up again) |

| ID | Requirement | Use case |
| --- | --- | --- |
| REQ-A1 | Only a **missing** setup record (or the genuine unreleased 770 record: exactly `{pins:{lima,image,engine,cli}}`, SR-002) means "not set up". Any other failure to read it (a read error other than "not found", unparseable content, an unknown shape) deletes nothing. Install and Update fail with "Its setup record cannot be read: <reason>. Nothing was deleted." The card's status is not ready with the same text, and a computer start is refused with it. The machine, its disk, the image and the kept computers stay. | UC-A1, UC-A3 |
| REQ-A2 | An Update downloads only the programs it replaces (those whose pin differs from the setup record, `"replacing"` included). A first install downloads all, as today. | UC-A2, UC-A3 |

| ID | Acceptance criterion | Verification |
| --- | --- | --- |
| AC-A1 | With `engine.json` unreadable (a directory in its place, or no read permission) and with unparseable content: `install` throws the REQ-A1 text, and no `limactl stop/delete` runs. The instance folder, `lima/`, `cli/` and `downloads/` remain. `status` gives `{ready:false}` with the same text, and `start` refuses with it. | package tests (scripted `limactl`) |
| AC-A2 | A missing stamp and the genuine 770 record (exactly `{pins:{lima,image,engine,cli}}`, four hex hashes): set up again, as before. Any other record without a valid current shape (`{"pins":{}}`, three pins with no `image`, `"replacing"` with no `image`) refuses as AC-A1 (revised SR-002). | package tests |
| AC-A3 | A valid stamp with only the engine changed, and the Lima and CLI archives absent from `downloads/`: only the engine is downloaded. With nothing changed, nothing is downloaded. | package tests |
| AC-A4 | The package stays within its size bound (808 SR-019/SR-025: 600 effective lines; 490 now). No contract change (C-2, C-D shape). | code review |

Part A2 (SR-003, 2026-12-13): the first boot's network wait. The Linux team's real x64 QEMU boot failed twice at Ubuntu 26.04's "Wait for Network to be Online", after about 120 s each time. Lima 2.3.1's own `templates/_images/ubuntu-26.04.yaml` (l. 89-94) sets `param: internal_netplanOptional: "true"` for this image on every architecture, with the comment "the first-boot rename to eth0 fails on 26.04 (LP: #2136392) and would block boot for 120s". Lima's `network-config` template then marks the NIC `optional: true`. The package's own `vmYaml` (extensions `331725ecd9`, l. 174-199; no Lima template) omits it, so the Mac (vz, arm64, the same `release-20261129` image) is exposed by configuration. No Mac first boot failed in 808's real-VM runs. One Mac boot timeout, SKL-11 (an in-place update boot stuck at "SSH connection" for 180 s, cause Unclear), fits this race but is not proven to be it.

| ID | Requirement / criterion | Verification |
| --- | --- | --- |
| REQ-A3 | The engine's VM description sets `param: internal_netplanOptional: "true"`, as Lima's own template does for this image, so no boot waits for the NIC rename. | — |
| AC-A5 | `vmYaml`'s output contains the param, and Lima 2.3.1 accepts it (`limactl validate` on the written YAML, scripted test). One real Mac first install and one in-place update boot (test-owned, as in 808 DEC-040) complete well within `LIMITS.boot`, each with its boot time recorded. Their serial logs show no failed `systemd-networkd-wait-online`. | package test; one real-VM run on this Mac |

Scope Guardrail for Part A (A2 included): only `computer-engine/server/index.mjs` and its tests in `autobyteus-extensions`. No core, web or contract change; no catalog change; no publication. The Linux build takes the fixed package; it does not edit the file in parallel.

## Problem And Desired Outcome

- The founder (2026-12-11): "the currently the Windows user cannot really use our product"; his idea: start a computer with AutoByteus from the UI and connect to it. Dispatched 2026-12-12 on his word: "I want to discuss with that team for the computer on Windows".
- Desired outcome: Part B below.

## Part B: AutoByteus for Windows users

- Status: `Approved` (2026-12-13, SR-005) by the founder: "okayyy continue with your work solution", after the Solution Designer asked for his yes or "go with your recommendations" on DEC-011…DEC-013. The design still needs approval before a build (Task constraint; architecture review Pass counts as design approval, global founder rule).
- Evidence: investigation-notes.md, "The founder's Windows PC" and "The real WSL test" (W-01…W-17). The integrated Windows design is `windows-first-run-792` (design `personal` `4c1c4174`, Approved under DEC-009).

### Recommendation (the Task's "Done when")

**Build AutoByteus inside its own WSL Linux on Windows (DEC-002), with the Computer Engine's Windows build.** The test on the founder's PC shows that this works without Docker Desktop and without the user's own Linux:
- a Linux of ours is downloaded (0.42 GB) and imported onto D: in under a minute (W-01, W-02);
- Docker runs in it (W-06), and AutoByteus runs in a container there, healthy 9 s after start (W-13, W-14);
- the Windows side reaches it on `localhost` by itself, with no setting changed (W-15);
- after the first time, a start takes about 13 s (W-11, W-14).

**What the user must do once:** turn WSL on. On a PC where WSL is off, Windows asks for permission (an administrator's yes) and restarts once. This could not be tried on the founder's PC because WSL is already on there; Microsoft documents it. Everything else is clicks in our app (DEC-001, DEC-006).

**What does not work as on the Mac, and what we do about it:**
- *WSL shows every drive by default* (W-03). We turn that off and share only the listed folders (W-04, W-07, W-08).
- *The Linux's own administrator (root) can still reach every Windows drive* (W-05). On the Mac, the virtual machine is a wall. On Windows, the wall is the container. AutoByteus and every computer run in containers, which see only their shared folders and cannot mount a drive (W-08, W-16). Only the engine runs as root in the Linux. DEC-011 asks the founder to accept this.
- *Windows stops an unused WSL Linux after about a minute* (W-10). The app keeps it running while it is open.

**Native Windows plus the engine only for computers** would be simpler to build: no first-start setup, and no 10 GB. It does not meet the founder's goal (DEC-002): the agent runtimes work best on Linux, and Windows users get the same AutoByteus as Mac and Linux users only if it runs in Linux. Not recommended.

**Who runs the engine (DEC-005, decided):** the app's own AutoByteus node on Windows runs the Computer Engine, as the Mac's node does. It is the same app, and it starts on Windows again since the 790 fix. Your AutoByteus is a computer With AutoByteus that this node creates and pairs with by itself, and the window shows it. The other choice was to let Your AutoByteus manage the engine from inside the Linux. That would give its agents Docker, and Docker is root in that Linux, which can open every drive (W-05). AutoByteus also refuses to run the engine from a container (`extension-availability.ts`: "works for AutoByteus running directly on a computer, not in a container"). The user sees one app either way (the integrated design).

### Use Cases

| ID | Actor | Trigger | Expected outcome | Other paths | Status | Basis |
| --- | --- | --- | --- | --- | --- | --- |
| UC-B1 | Windows user | Opens AutoByteus for the first time after installing it | The first-start screen (UIS-W1) sets everything up with clicks: WSL is turned on (Windows' prompt, one restart), the Linux and Docker are set up on the chosen drive, and Your AutoByteus is downloaded and started. The app then opens at Settings → Extensions → Computer Engine with Your AutoByteus Running (UXJ-W1). | WSL is already on → step 1 "Already on". Later → continues after the restart. No at the prompt → Try again. Not enough space on any drive → UXJ-W2 | New | DEC-001, DEC-002, DEC-004, DEC-006, DEC-009 |
| UC-B2 | System / user | The setup chooses the drive | A drive other than C: with room first; C: only if 10 GB stays free on it; changeable until step 2; never fills C: | No drive fits → wait with Check again | New | DEC-003, DEC-008, DEC-009 D-8 |
| UC-B3 | Windows user | Opens the app later, after an app update, or when Your AutoByteus does not answer | "Starting AutoByteus…" and then the app. After an update, Your AutoByteus is updated to the app's version with its data kept. When it does not answer → Restart AutoByteus (UXJ-W4) | — | New | DEC-004 (it follows the app's release) |
| UC-B4 | Windows user | Uses AutoByteus | Agents, runtimes and data are in Your AutoByteus, in Linux. They see the Windows disk only through the Shared folders list (808), each folder with its access | — | New | DEC-002; 808 FR-4/FR-5 |
| UC-B5 | Windows user | Manages Shared folders, computers and Your AutoByteus in the Computer Engine page | As on the Mac (808 UC-002…UC-024), with Windows folders. Your AutoByteus's row: Open, Edit folders, Restart (only itself), the remove note; no Delete, and no Stop while the app uses it (UIS-W2, UIS-W3) | — | New on Windows (808 behavior) | DEC-004, DEC-007, DEC-009 |
| UC-B6 | User → agent | Asks an agent for a computer | As on the Mac: the agent creates or uses computers through the engine (808 UC-001, UC-018) | — | New on Windows | 808 |
| UC-B7 | Windows user | Uninstalls AutoByteus in Windows Settings → Apps | The uninstaller asks whether the data is kept. "Remove" unregisters our Linux and deletes its folder on the chosen drive; "Keep" leaves them for the next install | — | New | DEC-009 D-10 (the menu's remove note) |
| UC-B8 | Windows user | The PC cannot run it: virtualization off in the firmware, a managed PC where the user cannot say yes, Windows older than 10 22H2, an ARM PC, or the download fails | A plain screen says what is wrong and what to do; nothing is left half set up without saying so | — | New | DEC-001 |
| UC-B9 | Mac and Linux users | Any use | Unchanged | — | Preserved | Scope |

### Requirements

| ID | Requirement | Use cases |
| --- | --- | --- |
| REQ-B1 | On Windows, the app installs and turns on the Computer Engine's Windows build by itself at first start. The engine runs on the app's own AutoByteus node on Windows, as on the Mac. No agent conversation runs on that node; the window shows Your AutoByteus. | UC-B1, UC-B5 |
| REQ-B2 | The engine's Linux is our own WSL distribution, imported from a pinned, checksum-checked Ubuntu WSL image onto the chosen drive. It is separate from any Linux or Docker Desktop the user has, and leaves them untouched. No administrator is needed after WSL is on. | UC-B1, UC-B2 |
| REQ-B3 | Isolation: in that Linux, automount and interop are off. The engine mounts only AutoByteus-Shared, the listed folders (each with its access) and the computers' folder. AutoByteus and every computer run in containers that see only their own shared folders and cannot mount a drive. Only the engine runs as root in the Linux. | UC-B4, UC-B6 |
| REQ-B4 | Your AutoByteus is a kept computer With AutoByteus, at the app's version. It is created at first start, paired by itself with no access code, and shown by the window. It keeps its data through restarts and app updates, and follows the app's release. It cannot be deleted or stopped from the card while the app uses it. | UC-B1, UC-B3, UC-B5 |
| REQ-B5 | Space: the setup needs about 10 GB on one drive. It never uses C: when that would leave less than 10 GB free on it, and stops before C: falls under 5 GB free. Everything of ours (the Linux disk, images, kept computers) lives in one folder on the chosen drive. | UC-B2 |
| REQ-B6 | While the app is open, the Linux stays running (Windows otherwise stops it after a minute). When the app quits, Your AutoByteus and the computers stop as the Mac's engine stops (808 UC-017); kept computers come back stopped. | UC-B3, UC-B5 |
| REQ-B7 | Shared folders on Windows: the list takes Windows folders (from the system folder picker); `C:\Users\<name>\AutoByteus-Shared` takes the place of `~/AutoByteus-Shared`. The refusals of 808 (UC-007) have Windows equivalents, such as the Windows folder and Program Files. The paths agents see in computers are as on the Mac (`/home/autobyteus/shared/<name>`). | UC-B4, UC-B5 |
| REQ-B8 | The first-start, later-opening, restart and row surfaces follow the integrated design `windows-first-run-792`. The failure screens (UC-B8) and the Windows Shared-folder paths (F-5) come from a Product brief before they are built. | UC-B1, UC-B3, UC-B5, UC-B8 |
| REQ-B9 | Supported: Windows 11, and Windows 10 22H2 (the current Windows 10, which runs the current WSL), on x64 (DEC-012). Older Windows, and ARM PCs → UC-B8's screen naming what is needed. | UC-B8 |
| REQ-B10 | The Mac and Linux engines, the extension contract's existing versions and the Mac/Linux apps keep their behavior. A contract change needed for Windows (for example, how Windows reaches Docker in the Linux) is additive. | UC-B9 |

### Acceptance Criteria

| ID | Acceptance criterion | Verification |
| --- | --- | --- |
| AC-B1 | On a real Windows PC with WSL on: from a fresh install, the first start reaches Your AutoByteus Running on the chosen drive, with clicks only, in an unelevated app. Each step's time and the sizes are recorded. C: changes by less than 1 GB. | real Windows PC (test-owned, DEC-003 rules) |
| AC-B2 | Turning WSL on: the step and its prompt, the restart and the continuation after sign-in work on a PC where WSL is off. | real PC with WSL off, or an evidence decision at that point (the founder's PC has WSL on) |
| AC-B3 | Isolation, on the real PC: in our Linux, no drive is mounted except the listed folders, and no Windows program can be started. From Your AutoByteus and from a computer, a read-only folder refuses writes, a read-write folder's writes land on Windows, and `mount` of a drive is denied. | real PC (as W-04, W-08, W-16) |
| AC-B4 | The drive rule: D: (another drive) first; C: disabled when it would leave less than 10 GB; no drive fits → wait with Check again. | unit/component tests; one real PC check |
| AC-B5 | Later opening: Your AutoByteus answers after about 15 s or less, with data kept. After an app update, it runs the new version with data kept. "Restart" restarts only it, and other computers keep running. | real PC; tests |
| AC-B6 | The Linux stays running while the app is open for 10 minutes idle, and the computers stop when the app quits. | real PC |
| AC-B7 | A user's own WSL distributions, Docker Desktop and other AutoByteus data are untouched (listed before and after). | real PC |
| AC-B8 | Shared folders on Windows (REQ-B7): add, change access, Restart now/Later, and use from an agent's computer. | real PC; tests |
| AC-B9 | Each UC-B8 failure shows its screen. | tests with scripted `wsl.exe`/system answers |
| AC-B10 | Uninstall "Remove" leaves no distribution and no folder of ours. "Keep" keeps them, and a new install uses them. | real PC |
| AC-B11 | Mac and Linux: the engine and app suites pass unchanged; the contract change (if any) is additive. | suites; review |

### Scope Guardrail (Part B)

- In scope: the Windows build of the Computer Engine, the Windows app's first start and later openings, Your AutoByteus, Shared folders on Windows, and uninstall.
- Out of scope:
  - an isolated "AutoByteus in Linux" for Mac and Linux users (the Task's "may also serve");
  - moving a user's old native-Windows AutoByteus data into Your AutoByteus (DEC-013);
  - Windows on ARM;
  - any release or publication (the Windows engine's publication goes with 801's kind of gate);
  - the Mac `vmYaml`, owned by Part A/A2.
- Preserved: Mac and Linux behavior (UC-B9). The founder's PC rules (DEC-003): nothing installed or changed without his word for that action; test data only, removed at the end; C: never under 5 GB free.
- Linux is Task autobyteus-800 (ryan-ai-linux); `computer-folders.ts` is not edited without checking with the PM.
- Carried from autobyteus-808 (shared folders, the founder's FR-4/FR-5, 2026-12-12): the engine's Linux on Windows sees only `C:\Users\<name>\AutoByteus-Shared`, the listed folders (each with its access) and the computers' own folder. The real test answered the open question: this holds for the containers (AutoByteus and computers), not for the Linux's root (W-05). See REQ-B3 and DEC-011.

## Decisions

| ID | Decision | Owner | Status |
| --- | --- | --- | --- |
| DEC-001 | Who the Windows users are | Founder 2026-12-12: "a lot of Windows user they don't understand anything so it's just the normal user right … whatever user who is running the trying to install it". Everything works with clicks; no command for the user to type. | Founder | Decided |
| DEC-002 | What is built: AutoByteus itself runs inside the Linux the Computer Engine brings on Windows; the Windows app is the window to it | Founder 2026-12-12 (correcting my first reading, which was "computers for agents only"): "they need to run our application inside … the computer itself … because our runtime doesn't work on Windows … a lot of them don't know how to use a wsl … why not run our application inside … the computer uses Linux … and pair with or just have access control to it so that user can open a separate window … some users don't even know how to install docker". So: Task point 2 ("Run AutoByteus in Linux") is the goal; no Docker or WSL knowledge asked of the user; the app connects by itself. | Founder | Decided |
| DEC-004 | What a Windows user gets at first start | Founder 2026-12-12: "even when the user installs the windows … there's already a computer created. And that computer has our product internally installed … not the plain one … this computer engine extension will by default be in the configuration page. It will install it … We'll configure it … they can just go to the extension. And then they can see that the computer is there." So: on Windows the app installs and configures the Computer Engine by itself at first start, and the engine creates the user's computer with AutoByteus inside, which the app connects to. It is listed in the Computer Engine's Computers list (autobyteus-808) as "Your AutoByteus": Open shows its screen; no Delete, and no Stop while the app uses it (it holds the user's agents and data); it follows the app's release. More computers, of either kind, come from New computer. A permission prompt or restart Windows may need to turn WSL on is explained on the first-start screen (to be seen in the real Windows test). | Founder | Decided |
| DEC-005 | Who manages the engine and further computers on Windows | Decided (SR-004), from the real test and the code. **(a) The app's own AutoByteus node on Windows runs the Computer Engine**, as the Mac's node does; Your AutoByteus is a kept computer With AutoByteus that it creates and pairs with by itself. Rejected: (b) Your AutoByteus managing the engine from inside the Linux. It would need Docker, and Docker is root in our Linux, which can mount every Windows drive (W-05), so its agents could reach the whole disk. Core also refuses the engine in a container (`extension-availability.ts`, 770 C-1). The UI is the same either way (the integrated design). Technical, within DEC-002/DEC-004; the founder is told. Open for the design: core reaches Docker through a `unix://` socket (C-2, `computer-docker.ts` l. 192, 265), which Windows cannot open into WSL. A Windows endpoint is needed, as an additive contract change | Solution Designer | Decided |
| DEC-003 | A real Windows PC (x64) for the WSL2 test | The founder's own PC (2026-12-13): Windows 11 Home 23H2, i5-9300H, 16 GB, WSL 2.6.3 working; reached over SSH on the home network with his setup and only the agent's key. His words: "if using driving D possibly, use Drive:D as much as possible": the engine's machine, images and test data go on D: (about 140 GB free; C: about 18 GB, never filled, stop below 5 GB). Nothing installed and no Windows setting changed without his word for that action | Founder | Decided |
| DEC-006 | How the first start names the one-time Windows step (UIS-007, VIS-037) | The founder on the mock's "Turn on a Windows feature" (2026-12-13): "why dont we say turn on the WSL feature, be more clear?" Recommendation, adopted: name it as Windows names it, with a plain line. Title "Turn on WSL (Windows Subsystem for Linux)"; line "A free part of Windows that AutoByteus runs in. Windows asks for your permission, then restarts your PC once." The user then recognizes the name in Windows' own prompt and can search it for help, and the line keeps it clear for a normal user (DEC-001). For the Product Team's Windows round | Founder | Decided |
| DEC-007 | The Product Team's parked Windows draft (`windows-first-run-792`, rounds 1–2, with a separate "This PC" settings page) | The founder (2026-12-13), on its "This PC" page: "why there is something like this PC so strange to me", then "it should be updated, please tell product ui ux designer". Windows follows the approved shared-folders design. The folders are the Computer Engine's Shared folders list, and AutoByteus is the "Your AutoByteus" row (UIS-007, DEC-004). The version, the disk used, restart and the remove note move into that row and its menu. There is no separate "This PC" page. Sent to the Product UI/UX Designer the same day | Founder | Decided |
| DEC-008 | The first-start screen's "A" badge and the drive it names | The founder (2026-12-13) on the draft's first start: "it shows A, and afterwards some texts, i think just remove the A words", so the badge is removed. Added by the Solution Designer under his "use Drive:D as much as possible": the space line names the drive AutoByteus is set up on, and the drive is chosen before setup when the default one is short; setup never fills C:. Sent to the Product UI/UX Designer | Founder (badge); Solution Designer (drive line, within his direction) | Decided |
| DEC-009 | The Product Team's round 3 (`windows-first-run-792` at `d31400d5`): D-8, D-9, D-10 | The founder delegated the approval (2026-12-13): "if you think there's no problem, it's automatic approved". D-8 accepted: another drive with room first, C: only if 10 GB stays free, changeable until step 2 (his "use Drive:D as much as possible"). D-9 changed: Restart in Your AutoByteus's menu restarts **only Your AutoByteus**, in a few seconds, with the reconnecting overlay. The engine restart stays where 808 has it (folder changes, Update), and its dialog names the running computers it closes (808 REQ-020/DEC-038); the round-3 dialog restarted the whole engine without naming them. D-10 accepted: the remove note at the end of the menu. The design is approved once D-9 is applied. The sizes (8 GB, 2.2 GB) stay design values until measured (F-4); Windows paths for Shared folders come with the later brief (F-5) | Solution Designer (founder's delegation) | Decided |
| DEC-010 | Evidence decision for AC-A5 (Part A2 real first install and in-place update on this Mac) while the 1-minute load is above 20 (API/E2E 2026-12-13: 80.69 ten minutes after a reboot, then 36–52) | Requested by API/E2E (IR-003 applied 808 DEC-040's "start only at load ≤ 20"). The founder's standing word (global rule founder-rule-machine-load, 2026-12-12, confirmed 2026-12-13 "no, not pausing"): no agent pauses or waits for the load; a handoff's load bound does not make a run wait. Decision: arrange the safe environment, now. Run the one isolated heavy probe (test-owned VM in test folders, as DEC-040: nothing of the founder's touched, cleanup by exact name, no keys) without waiting for load ≤ 20; read and record the load at the start and end of each boot in the evidence; still one heavy run at a time, nothing else heavy in parallel, no wait loop, no generated load. The boot timings are read against the load recorded: a boot slower than LIMITS.boot under high load is reported with that load, not dismissed. Not a user decision: no credential, privilege, release or new risk; the founder's rule already covers it. Clarified 2026-12-13: "one" means one heavy run at a time, not one attempt. After the first pair's probe failed on its own disk check (a test fault, not a product failure; first install passed in 14.6 s), a replacement first install + update pair on the same tree is allowed | Solution Designer (founder's standing rule) | Decided |
| DEC-011 | The isolation boundary on Windows (REQ-B3) | On the Mac, the virtual machine is the wall: nothing in it can reach the Mac's disk except the shared folders. In WSL, the Linux's root can mount every Windows drive (W-05), so the wall is the container. AutoByteus, its agents and every computer run in containers that see only their shared folders and cannot mount a drive (W-08, W-16). Only the engine (our code) runs as root in the Linux. Recommendation: accept. It keeps 808's promise for everything an agent can touch. A stronger wall would need a full virtual machine (Hyper-V), which Windows Home does not have. | Founder (2026-12-13, "okayyy continue with your work solution": the recommendation) | Decided |
| DEC-012 | Which Windows (REQ-B9) | The founder (2026-12-13): "I think most Windows users, I think the only user Windows, the newer version now, we don't have to consider older version.", then "because I mean the majority of windows users are maybe windows 10 or windows 11 now" So: **Windows 11 and Windows 10, x64**; nothing older. On Windows 10 that means 22H2, the version almost every Windows 10 PC has, and the one the current WSL supports. ARM PCs and older Windows get a plain screen that names what is needed | Founder | Decided |
| DEC-013 | Earlier native-Windows AutoByteus data | Windows users of 1.5.8 and before have agents and data in the native Windows AutoByteus (`%USERPROFILE%\.autobyteus`). The app has not started on Windows since 1.5.9 (790). Recommendation: no automatic move. That data stays untouched on the PC, and Your AutoByteus starts empty. Moving it would be a data migration that is hard to undo and is rarely needed. If users ask, a later Task can add an import. | Founder (2026-12-13, "okayyy continue with your work solution": the recommendation) | Decided |
| DEC-014 | How AutoByteus and its agents' computers run on Windows (a Requirement Gap found in design, SR-007; it reopens DEC-005, REQ-B1, REQ-B3, REQ-B4) | The SR-004 shape (the engine on the app's own Windows node, Your AutoByteus in a container) leaves Your AutoByteus's agents with no computers (UC-B6). Core refuses computers to a node in a container, and giving it Docker would give it every drive (investigation notes, design round 1). **Recommended, (B):** AutoByteus runs directly in our Linux as an ordinary user (not in a container, not root). Each computer runs in its own small virtual machine inside that Linux, through the Linux team's Computer Engine (autobyteus-800). This is as on the Mac: a virtual machine is the wall around each computer, there is one AutoByteus, and its Computer Engine card is the Linux one. It works on the founder's Windows 11 PC (P-15, P-16). Cost: **Windows 10 cannot run virtual machines inside WSL** (Microsoft: `nestedVirtualization` is "Windows 11 only"). There, AutoByteus works but computers do not, and the card says computers need Windows 11. Not recommended, (A): keep the container and add a bridge to the app's Windows node for computers. That works on Windows 10, but it means a second AutoByteus on the PC, the computer tools, screens and files made remote, or a Docker filter that must itself be the security wall. Much more to build and to keep safe. | Needs user | Open |
