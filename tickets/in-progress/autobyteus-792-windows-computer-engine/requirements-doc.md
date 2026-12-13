# Requirements Document — autobyteus-792 AutoByteus for Windows users through the Computer Engine

## Document Status

- Status: `Draft` (discussion with the founder first, as he asked; then investigation with one real Windows test)
- Current solution revision ID: `SR-003` (Part A approved, corrected SR-002; Part B draft)
- Package identifier: autobyteus-792-windows-computer-engine
- Request / ticket: Project Task autobyteus-792 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-12
- Approved by: not yet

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
- Desired outcome: to be decided with the founder after investigation and one real Windows test (the Task's "Done when").

## Use Cases

To be written after the discussion and the investigation.

## Scope Guardrail (Mandatory)

- No build, merge or release before the founder approves requirements and design (Task constraint).
- Nothing bought or installed on the founder's machines without his word; a Windows VM on his Mac (M1 Max) needs a licence and cannot run WSL2 (no nested virtualization).
- Linux is Task autobyteus-800 (ryan-ai-linux); `computer-folders.ts` is not edited without checking with the PM (the Linux branch carries DEC-008).
- Carried from autobyteus-808 (shared folders, the founder's FR-4/FR-5, 2026-12-12): the engine's Linux on Windows sees only `C:\Users\<name>\AutoByteus-Shared`, the folders the user added to Shared folders (each with the access he chose), and the computers' own folder; nothing else of the Windows disk. WSL2 mounts every drive at `/mnt/c` by default, so the design must turn that off (`[automount] enabled=false` in the distribution's `wsl.conf`) and share only the listed folders. Unlike the Mac's VM, root inside a WSL2 distribution can still mount a drive itself (`mount -t drvfs`) and start Windows programs (interop, off with `[interop] enabled=false`): whether "nothing else" holds against the Linux's root, or only against the containers, is to be checked in the real Windows test and said plainly to the founder.

## Decisions

| ID | Decision | Owner | Status |
| --- | --- | --- | --- |
| DEC-001 | Who the Windows users are | Founder 2026-12-12: "a lot of Windows user they don't understand anything so it's just the normal user right … whatever user who is running the trying to install it". Everything works with clicks; no command for the user to type. | Founder | Decided |
| DEC-002 | What is built: AutoByteus itself runs inside the Linux the Computer Engine brings on Windows; the Windows app is the window to it | Founder 2026-12-12 (correcting my first reading, which was "computers for agents only"): "they need to run our application inside … the computer itself … because our runtime doesn't work on Windows … a lot of them don't know how to use a wsl … why not run our application inside … the computer uses Linux … and pair with or just have access control to it so that user can open a separate window … some users don't even know how to install docker". So: Task point 2 ("Run AutoByteus in Linux") is the goal; no Docker or WSL knowledge asked of the user; the app connects by itself. | Founder | Decided |
| DEC-004 | What a Windows user gets at first start | Founder 2026-12-12: "even when the user installs the windows … there's already a computer created. And that computer has our product internally installed … not the plain one … this computer engine extension will by default be in the configuration page. It will install it … We'll configure it … they can just go to the extension. And then they can see that the computer is there." So: on Windows the app installs and configures the Computer Engine by itself at first start, and the engine creates the user's computer with AutoByteus inside, which the app connects to. It is listed in the Computer Engine's Computers list (autobyteus-808) as "Your AutoByteus": Open shows its screen; no Delete, and no Stop while the app uses it (it holds the user's agents and data); it follows the app's release. More computers, of either kind, come from New computer. A permission prompt or restart Windows may need to turn WSL on is explained on the first-start screen (to be seen in the real Windows test). | Founder | Decided |
| DEC-005 | Who manages the engine and further computers on Windows | The founder (2026-12-12) confirmed the first start: install → the engine installed by the app → Your AutoByteus downloaded and started → "also have access, also have control". On the Mac the node on the Mac runs the Computer Engine extension and pairs with computers With AutoByteus (autobyteus-808 DEC-031); on Windows no AutoByteus node runs on Windows itself, so Your AutoByteus needs control (the app keeps its access credential) but no pairing. Open: who installs/starts the engine and creates further computers: (a) the desktop app directly, or (b) Your AutoByteus from inside the engine (Docker in the same Linux). The UI is the same either way (808's flow 5.11). To design and test on the real Windows PC. | Solution Designer | Open |
| DEC-003 | A real Windows PC (x64) for the WSL2 test | The founder's own PC (2026-12-13): Windows 11 Home 23H2, i5-9300H, 16 GB, WSL 2.6.3 working; reached over SSH on the home network with his setup and only the agent's key. His words: "if using driving D possibly, use Drive:D as much as possible": the engine's machine, images and test data go on D: (about 140 GB free; C: about 18 GB, never filled, stop below 5 GB). Nothing installed and no Windows setting changed without his word for that action | Founder | Decided |
| DEC-006 | How the first start names the one-time Windows step (UIS-007, VIS-037) | The founder on the mock's "Turn on a Windows feature" (2026-12-13): "why dont we say turn on the WSL feature, be more clear?" Recommendation, adopted: name it as Windows names it, with a plain line. Title "Turn on WSL (Windows Subsystem for Linux)"; line "A free part of Windows that AutoByteus runs in. Windows asks for your permission, then restarts your PC once." The user then recognizes the name in Windows' own prompt and can search it for help, and the line keeps it clear for a normal user (DEC-001). For the Product Team's Windows round | Founder | Decided |
| DEC-007 | The Product Team's parked Windows draft (`windows-first-run-792`, rounds 1–2, with a separate "This PC" settings page) | The founder (2026-12-13), on its "This PC" page: "why there is something like this PC so strange to me", then "it should be updated, please tell product ui ux designer". Windows follows the approved shared-folders design. The folders are the Computer Engine's Shared folders list, and AutoByteus is the "Your AutoByteus" row (UIS-007, DEC-004). The version, the disk used, restart and the remove note move into that row and its menu. There is no separate "This PC" page. Sent to the Product UI/UX Designer the same day | Founder | Decided |
| DEC-008 | The first-start screen's "A" badge and the drive it names | The founder (2026-12-13) on the draft's first start: "it shows A, and afterwards some texts, i think just remove the A words", so the badge is removed. Added by the Solution Designer under his "use Drive:D as much as possible": the space line names the drive AutoByteus is set up on, and the drive is chosen before setup when the default one is short; setup never fills C:. Sent to the Product UI/UX Designer | Founder (badge); Solution Designer (drive line, within his direction) | Decided |
| DEC-009 | The Product Team's round 3 (`windows-first-run-792` at `d31400d5`): D-8, D-9, D-10 | The founder delegated the approval (2026-12-13): "if you think there's no problem, it's automatic approved". D-8 accepted: another drive with room first, C: only if 10 GB stays free, changeable until step 2 (his "use Drive:D as much as possible"). D-9 changed: Restart in Your AutoByteus's menu restarts **only Your AutoByteus**, in a few seconds, with the reconnecting overlay. The engine restart stays where 808 has it (folder changes, Update), and its dialog names the running computers it closes (808 REQ-020/DEC-038); the round-3 dialog restarted the whole engine without naming them. D-10 accepted: the remove note at the end of the menu. The design is approved once D-9 is applied. The sizes (8 GB, 2.2 GB) stay design values until measured (F-4); Windows paths for Shared folders come with the later brief (F-5) | Solution Designer (founder's delegation) | Decided |
| DEC-010 | Evidence decision for AC-A5 (Part A2 real first install and in-place update on this Mac) while the 1-minute load is above 20 (API/E2E 2026-12-13: 80.69 ten minutes after a reboot, then 36–52) | Requested by API/E2E (IR-003 applied 808 DEC-040's "start only at load ≤ 20"). The founder's standing word (global rule founder-rule-machine-load, 2026-12-12, confirmed 2026-12-13 "no, not pausing"): no agent pauses or waits for the load; a handoff's load bound does not make a run wait. Decision: arrange the safe environment, now. Run the one isolated heavy probe (test-owned VM in test folders, as DEC-040: nothing of the founder's touched, cleanup by exact name, no keys) without waiting for load ≤ 20; read and record the load at the start and end of each boot in the evidence; still one heavy run at a time, nothing else heavy in parallel, no wait loop, no generated load. The boot timings are read against the load recorded: a boot slower than LIMITS.boot under high load is reported with that load, not dismissed. Not a user decision: no credential, privilege, release or new risk; the founder's rule already covers it | Solution Designer (founder's standing rule) | Decided |
