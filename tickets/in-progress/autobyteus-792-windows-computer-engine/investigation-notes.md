# Investigation Notes — autobyteus-792

## Bootstrap

- 2026-12-12: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine`, branch `codex/autobyteus-792-windows-computer-engine`, base `origin/personal` @ `a8d348cd22` (contains the 790 fix `52c5b43c49` and 770's archive). Finalization target: `personal`.

## Facts received (PM, 2026-12-12; not yet re-checked)

- The Windows desktop app did not start since stable 1.5.9 (a 250 ms timer in ServerProcessShutdown); fixed in personal `52c5b43c49`, not released; found on GitHub Windows runners (run 48833898422); the published beta.5 installer check passed (run 48900150553).
- Linux (autobyteus-800): Phase 1 done on ryan-ai-linux: works with 770's design, no contract change; QEMU/KVM; 9p; one install step per distribution named on the card; DEC-008 "shared folder strictly inside a root" proposed (touches `computer-folders.ts`).
- The founder's Mac is an M1 Max: no nested virtualization; a Windows VM needs a licence.

## Sources To Read

- `tickets/done/autobyteus-770-computers-without-docker/` (contract, design, FU-770-05)
- `tickets/in-progress/autobyteus-790-windows-start-failure/` (Windows start failure, runner method, LIC-001)

## Supplements

| Supplement | Purpose | Owner | Related | Status | Approval applies |
| --- | --- | --- | --- | --- | --- |
| `product-design-brief.md` | Product Design request for the Windows first-run experience (founder's request 2026-12-12) | Solution Designer (brief); the design result is Product-owned | DEC-001, DEC-002 | Sent 2026-12-12 to `/product_team` (team run `product_team_c0acd21ce94f4b8b9281762e4a67ce59`, coordinator `product_ui_ux_designer_ba0a768f6ef549e2a44a1c8e4183bcc4`) | Yes, once the founder approves the design |
| Product design `windows-first-run-792` (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/windows-first-run-792/ui-ux-spec.md`) | The Windows first start (WSL step, drive choice) and the Your AutoByteus row in the Computer Engine card | Product UI/UX Designer | DEC-004, DEC-006…DEC-009 | Integrated 2026-12-13 at design `personal` `4c1c4174` (ticket result `53fdf20e`); closed by the Product Team. The brief was sent by message, so there is no delegated Task to close. Still open with Product: F-4 sizes re-measured on the release build, F-5 Windows paths for Shared folders, the failure-screens brief | Yes: approved by the Solution Designer under the founder's delegation (DEC-009); it applies to Part B once the founder approves the Part B requirements |
| Product correction `windows-one-download-792` (same spec, updated in place; record `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/windows-one-download-792/product-ticket.md`) | B.12: one download, four steps ("Download your AutoByteus", "Set up on {drive}:", "Start your AutoByteus"); the Your AutoByteus row without Edit folders | Product UI/UX Designer | DEC-012, DEC-014, design-spec B.12 | Integrated 2026-12-13 at design `personal` `fe1f899f`; accepted by the Solution Designer under DEC-009. A further correction was requested the same day: the Computer Engine card's "How it works" and "What it brought" on Windows must describe the Linux engine inside Your AutoByteus, not WSL | Yes (DEC-009 delegation) |
| Product correction `windows-engine-card-792` (same spec; record `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/windows-engine-card-792/product-ticket.md`) | UIS-W5: the Computer Engine card and page on Windows read as on Linux (no WSL), VIS-008/009/010/018/019 retaken, VIS-020 new | Product UI/UX Designer | DEC-014, B.12 item 3 | Integrated 2026-12-13 at design `personal` `7df845f8`; accepted by the Solution Designer under DEC-009, keeping the Linux wording (one virtual machine, a container per computer). SR-011's further correction (B.12 item 4, DEC-018's "Your AutoByteus" tile) was requested the same day by message | Yes (DEC-009 delegation) |
| Product correction `windows-own-desktop-792` (same spec; record `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/windows-own-desktop-792/product-ticket.md`) | SR-011's copy: the "Your AutoByteus" node-desktop tile and sign-in line with "Open its screen" (DEC-018); the picker's "Share this folder first" dialog (DEC-017); "Updating AutoByteus to {v}…" and the update-failed screen with Continue (DS-B4); the still-seen removed folder (DS-B3); Your AutoByteus not counted as an engine computer (DEC-014). UXJ-W5…W8, UIS-W6…W9, TR-W8…W15, VIS-021…031, 026b | Product UI/UX Designer | DEC-014, DEC-017, DEC-018, B.12 item 4 | Integrated 2026-12-13 at design `personal` `0af209a2`; accepted by the Solution Designer under DEC-009, with its own copy and the engine-computer consequence confirmed. Not yet in it: DEC-019's setup card (SR-012/SR-013), to be requested after the architecture review | Yes (DEC-009 delegation) |
| Product corrections `windows-sr014-792` (design `77a39d36`) and `windows-docker-card-792` (design `82677150`; same spec, records under `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/`) | B.12 items 5–6 (own-window scope, failed-update title, Windows paths, still-seen line, the setup's checks and failure lines, DEC-021) and the DS-B12 card (NAT card, restart, saved / not turned on, Nodes line, mirrored Allow and firewall help, the Docker node's lead) | Product UI/UX Designer | UC-B8, UC-B10…UC-B12; REQ-B8, REQ-B12…REQ-B14; SR-014, SR-017…SR-019 | Accepted by the Solution Designer under DEC-009 after walking the references (2026-12-13); the firewall port in both windows is Your AutoByteus's (VIS-054, VIS-059) | Normative for implementation |

## Test environment (2026-12-12, sources)

- The founder's Mac (M1 Max) cannot run WSL2 inside a Windows VM: no nested virtualization; a Windows VM also needs a licence (PM, 790 LIC-001).
- GitHub's standard Windows runners: WSL 1 only by default; current WSL is a Store app that needs a logged-in user while runners run as a service (Ubuntu WSL docs, "Run your own WSL GitHub workflow for Ubuntu on Azure"); nested virtualization not enabled on standard Windows runners (runner-images discussion #7191); GitHub announced nested virtualization for larger runners (2023; current Windows support unconfirmed). So the WSL2 steps need a real Windows PC, a self-hosted Windows runner, or a cloud Windows VM with nested virtualization.

## Part A: the setup record read (2026-12-13)

- Source: `autobyteus-extensions` `origin/main` `43c5911aff`, `computer-engine/server/index.mjs`. `readStamp` l. 229-240 catches every error and returns null. `install` l. 499-515: no stamp → `clearUnfinished` → `deleteVm` (l. 360-365: `limactl stop --force`, `delete --force`, `rm instance`); with a stamp it downloads `PROGRAMS.map(pins)`, all three. `download` l. 384 skips a present file with the right SHA-256. `status` l. 622 and `start` l. 565 use `setUpStamp`.
- Found by the Linux Solution Designer (static review, via the PMs, 2026-12-13); confirmed here by reading the code. Established by reading; the unit tests in Part A will reproduce it.
- Size: about 490 effective lines now (non-blank, non-comment; bound 600, 808 SR-025).

## The founder's Windows PC (DEC-003; read-only checks over SSH, 2026-12-13)

- Host `autobyteus-windows` (192.168.2.137), user `desktop-2scelki\happy`. The founder ran the setup script: OpenSSH Server, only the agent's key, password login off, the firewall rule set to LocalSubnet.
- Windows 11 Home 23H2, build 22631, 64-bit; Intel i5-9300H; 15.9 GB RAM; `HypervisorPresent` True (WSL 2 running, so `VirtualizationFirmwareEnabled` reads False).
- WSL 2.6.3.0, kernel 6.6.87.2-1, WSLg 1.0.71. Distributions: `Ubuntu` (Running, 2, default) and `docker-desktop` (Stopped, 2), so Docker Desktop is installed. `wsl.exe` output over SSH is UTF-16; `$env:WSL_UTF8=1` makes it readable.
- Disks: C: 95.9 GB used and 18.7 GB free; D: 29.7 GB used and 140.2 GB free. Docker Desktop's `docker_data.vhdx` is 12.5 GB on C:.
- More read-only checks (2026-12-13):
  - `happy` is in Administrators, and the SSH session is elevated (an admin key). The app itself runs unelevated.
  - There is no `%USERPROFILE%\.wslconfig`, so WSL defaults apply (NAT networking, localhost forwarding).
  - Windows features: `VirtualMachinePlatform` and `Microsoft-Windows-Subsystem-Linux` are enabled (1); `HypervisorPlatform` is disabled (2).
  - WSL is the Store package 2.6.3.0. The Ubuntu disk is at `C:\Users\happy\AppData\Local\wsl\{a0e76c5d…}`, Docker Desktop's at `C:\Users\happy\AppData\Local\Docker\wsl\main`.
  - AutoByteus is installed at `%LOCALAPPDATA%\Programs\AutoByteus` and **running** (7 processes). It is the founder's and is never touched.
  - D: holds the founder's folders `D:\autobyteus` (an old source checkout) and `D:\autobyteus-org`. They are never touched; test data goes in a new folder of our own.
  - Not testable on this PC: turning WSL on for the first time, because it is already on. Microsoft documents that `wsl --install` needs an administrator and a restart; this is to be cited in the recommendation.

## The real WSL test on the founder's PC (2026-12-13, his "yes", "continue"; all under `D:\autobyteus-test`)

Method: SSH from the Mac. The session is elevated, so "no administrator needed" is not shown here (see the limits). Every probe runs inside a test distribution of our own; his `Ubuntu`, Docker Desktop and the running AutoByteus are untouched. Scripts are passed base64-encoded to `wsl.exe -d autobyteus-test -- sh -c`.

| # | Probe | Result |
| --- | --- | --- |
| W-01 | Ubuntu WSL image `ubuntu-26.04.1-wsl-amd64.wsl` (418 MB) downloaded by `curl.exe` to D: | 35 s; SHA-256 `48d56724…4104` equals releases.ubuntu.com SHA256SUMS |
| W-02 | `wsl --import autobyteus-test D:\autobyteus-test\disk <image> --version 2` | 11 s; `ext4.vhdx` 1.1 GB **on D:**; listed as its own distribution |
| W-03 | Default isolation (before `wsl.conf`) | `/mnt/c` and `/mnt/d` mounted: the whole Windows disk visible |
| W-04 | `wsl.conf`: `[automount] enabled=false, mountFsTab=false`, `[interop] enabled=false, appendWindowsPath=false`, `[boot] systemd=true`, `[user] default=root`; then terminate | `/mnt/c` empty (only empty folders); no drvfs mount except WSL's own read-only `drivers` share; `WSLInterop` gone (`cmd.exe: not found`); PATH without Windows paths |
| W-05 | Root in the distribution: `mount -t drvfs C: /tmp/x` | **works: lists C:\.** The distribution's root is not a boundary, unlike the Mac's VM. Root can reach every Windows drive |
| W-06 | Docker Engine in it (`apt install docker.io`, 29.1.3) | 21 s; disk 1.9 GB on D: |
| W-07 | Listed folders: `mount -t drvfs 'D:\…\shared-ro' /host/r/… -o ro` and `…shared-rw` `/host/w/…` | done in the **session's** mount namespace, they are invisible to `dockerd` (PID 1's namespace differs): the container saw empty folders. Done with `nsenter -t 1 -m` (PID 1's namespace), they work |
| W-08 | Container with those binds (`:ro` and rw) | reads both sentinels; `touch` in ro → "Read-only file system" (also for the distribution's root, drvfs `ro`); rw write lands on Windows (`D:\…\shared-rw\from-container.txt`); `mount` (9p, drvfs) → "permission denied": **a container cannot reach Windows drives**; sees only its binds |
| W-09 | Windows → a server in the distribution: nginx container `-p 127.0.0.1:18080:80`, and `python3 -m http.server --bind 127.0.0.1 18081` | both answer `curl.exe http://localhost:1808x/` on Windows (WSL NAT localhost forwarding, no `.wslconfig`) |
| W-10 | Idle | after the last `wsl.exe` session closed, the distribution was **Stopped** within about a minute (systemd and dockerd running do not keep it alive). A long-lived AutoByteus needs the app to hold a `wsl.exe` process, or a WSL idle setting (`.wslconfig` is the user's global file: not ours to change) |
| W-11 | Start after terminate → Docker ready | 4.2 s |
| W-12 | Resources inside | 8 CPUs, 7.8 GB RAM (WSL default: half of 16 GB); kernel 6.6.87.2-microsoft-standard-WSL2 |
| W-13 | AutoByteus itself: `autobyteus/autobyteus-server:1.5.16-beta.9` (the published amd64 image; 2.31 GB compressed on Docker Hub) pulled in the test distribution | **8.14 GB unpacked**. The distribution's disk is now **9.98 GB on D:**; C: stays 18.8 GB free |
| W-14 | `docker run` as 808 makes a computer With AutoByteus: `-p 127.0.0.1:18000:8000`, `CHROMIUM_NO_SANDBOX=1`, the two listed folders bound at `/home/autobyteus/shared/…` (ro and rw), a data volume | healthy in 9 s (`/rest/health` `{"status":"ok"}`) |
| W-15 | From Windows: `curl.exe http://localhost:18000/rest/health` | `{"status":"ok","message":"Server is running"}`: **the Windows side reaches AutoByteus in the Linux by itself** (no `.wslconfig`, no firewall change) |
| W-16 | Inside AutoByteus's container: read the ro sentinel, write the rw folder, `mount -t drvfs C:` | ro read; rw write lands on Windows; mount **denied**. The container runs as uid 0 but without `CAP_SYS_ADMIN` (`capsh`: Docker's default set), so AutoByteus and its agents cannot reach Windows drives |
| W-17 | The PC's sleep | AC sleep after 3600 s (`powercfg`). The SSH session was cut twice while the PC went offline; the test needs the PC awake |

Limits:
- Not run unelevated. Microsoft documents that `wsl --import` and running distributions need no administrator once WSL is on; turning WSL on needs an administrator and a restart.
- First-time WSL enabling is not testable on this PC, because WSL is already on.

Measured sizes (F-4 of the Product Team): download about 0.42 GB (Linux) + 2.3 GB (AutoByteus); disk about 10 GB in total (Linux 1.1 GB + Docker + AutoByteus 8.1 GB). The design's "about 8 GB" should read "about 10 GB", and "about 2.2 GB" should read "about 2.7 GB".

Design consequences (for Part B, SR-004; **superseded by DEC-014 at SR-008**: AutoByteus runs directly in its own Linux as an ordinary user, not in a container; see round 2):
- AutoByteus must run in a container, never as root in the distribution (W-05, W-08).
- The engine mounts listed folders in PID 1's namespace (W-07).
- The app keeps the distribution alive while it runs (W-10).
- The distribution's disk goes on the drive with space (W-02).

Product: the Product Team's DEC-006 correction is merged at design `personal` `18ba3737` (change `da2b8e8d`; VIS-037…039 retaken, VIS-065/066 new). Its note: the earlier line "Choose Yes in the Windows window" was replaced. Its parked ticket `windows-first-run-792` (rounds 1–2) awaits the founder.

## Who runs the engine on Windows (DEC-005; code read 2026-12-13, branch at `ec356c376f` + docs)

- `autobyteus-server-ts/src/extensions/domain/extension-availability.ts`: the `computer-engine` role is unavailable on a node in a container ("works for AutoByteus running directly on a computer, not in a container"). So Your AutoByteus, which runs in a container, cannot host the engine as the code stands.
- `computers/computer-engine-role.ts` `endpointOf`: the engine's `start` must answer `dockerHost` as `unix://<absolute path>`. `computers/computer-docker.ts` l. 192 opens that socket with Node's `request({socketPath})`, and l. 265 runs `dockerCommand` with `DOCKER_HOST`. A socket inside WSL cannot be opened from a Windows process (Node uses named pipes on Windows, and WSL2 has no AF_UNIX interop with Windows). So a Windows engine needs another endpoint kind: an additive contract change for the design.
- `thisPlatform()` = `${process.platform}-${process.arch}`, which is `win32-x64` on the founder's PC. The engine's catalog entry needs a `win32-x64` build.
- The app's own node starts on Windows again since the 790 fix (personal `52c5b43c49`).
- Conclusion: the app's own Windows node runs the engine, as the Mac's node does. Giving Your AutoByteus Docker would give its agents root in the Linux, and root there can mount every drive (W-05).

## Open for the design (Part B)

- The Windows Docker endpoint (above).
- Keeping the Linux alive while the app is open (W-10): a `wsl.exe` process held by the engine, or another way that does not touch the user's `.wslconfig`.
- Shared folders: Windows paths to drvfs mounts in PID 1's namespace (W-07); the Windows refusal list (REQ-B7); `computer-folders.ts` is coordinated with the PM (Linux DEC-008).
- Turning WSL on (`wsl --install --no-distribution`, administrator prompt, restart, continue after sign-in): not testable on the founder's PC (AC-B2).
- An unelevated run (AC-B1): not yet shown, because the SSH session is elevated.

## Design investigation, round 1 (2026-12-13, after SR-006)

Read: design-principles.md, DESIGN.md (rules 9 and 13), extensions.md (contract parts 4 and the role), computers.md (Shared folders, Kept computers, The Computer Engine), the desktop's node registry (`types/node.ts`: a window is bound to one entry) and `windowsServerManager.ts` (the app starts its own node on Windows with `--data-dir ~/.autobyteus/server-data`).

Probes on the founder's PC (test distribution only):
- P-12 Docker from Windows through `wsl.exe -d <distro> -- docker system dial-stdio`, one process per connection, an HTTP `/_ping` written to it: `HTTP/1.0 200 OK`. The first call took 4.4 s, because it started the stopped Linux; the next two took 64 ms and 60 ms. **A named pipe on Windows relayed this way can serve core's Docker client** (`npipe://`, as Docker on Windows uses).
- P-13 An unelevated run through `runas /trustlevel:0x20000` over SSH produced nothing: there is no desktop session for it. Not shown; another way is needed (the founder in a normal window, or a scheduled task with his word).
- P-14 Keeping the Linux alive by holding a `wsl.exe` process: interrupted twice by the founder (it takes about 5 min); not measured.

**Finding (UC-B6, agents' computers).** In the SR-004 design, Your AutoByteus runs in a container, and the engine runs on the app's own Windows node. Core's computer tools act through the `ComputerManager` of the node where the agent runs (`computers/computer-manager.ts`; 808 C-3). An agent of Your AutoByteus would therefore get `COMPUTER_PLATFORM_NOT_SUPPORTED` (a node in a container, `computer-engine-role.ts` TEXT.container). It could get computers only by:
  - (A1) a new cross-node computer path to the Windows node: the tools, the screen stream, files and 752's application computers, all remote; or
  - (A2) a filtering Docker proxy for Your AutoByteus. A Docker socket is root in the Linux, and root reaches every drive (W-05), so the proxy would carry the security wall.
- (B) Another shape avoids both: AutoByteus runs **directly** in our Linux as an unprivileged user (not in a container, not root). It is a Linux node like 800's, and its agents' computers come from the **Linux build of the Computer Engine** (QEMU/KVM virtual machines) inside WSL. The wall for computers is then a virtual machine again, as on the Mac. The engine card is the node's own (808 on Linux). The listed Windows folders are mounted into the Linux by root at its start, from the Windows side (`wsl.exe -u root`); interop and automount stay off. This needs nested virtualization in WSL2 (`/dev/kvm`): on by default on Windows 11 (WSL `nestedVirtualization`), not available on Windows 10. To check on the founder's PC (P-15).
- P-15 `/dev/kvm` in the test distribution (after the founder woke the PC): `crw-rw---- root kvm /dev/kvm`; 16 vmx flags in `/proc/cpuinfo`; `/sys/module/kvm_intel/parameters/nested` = `Y`. **Nested virtualization is on in WSL on this Windows 11 PC** (no `.wslconfig`; WSL's default).
- P-16 A real guest under KVM inside WSL: `apt install qemu-system-x86 linux-image-virtual` in the test distribution (69 s), then `qemu-system-x86_64 -machine accel=kvm -cpu max -m 512` booting Ubuntu's 7.0 kernel and initrd. The guest log says "Hypervisor detected: KVM", and it reached systemd in its initrd at 2.2 s guest time. It then waited for the root device that the test deliberately did not give it, until the 120 s limit. The TCG comparison panicked early ("deadlocked on memory", 512 MB), so it gives no timing. **KVM acceleration works for a guest inside WSL.** A full Lima/QEMU boot of the Linux engine's image was not measured.
- Microsoft's WSL settings documentation: `nestedVirtualization` defaults to true, "Windows 11+ only". **Windows 10 has no nested virtualization in WSL 2**, so shape (B) gives Windows 10 no computers.

## Design investigation, round 2: AutoByteus directly in its own WSL Linux (shape B prototype, 2026-12-13, founder's "please continue")

All under `D:\autobyteus-test`. The test distributions are `autobyteus-test` and `autobyteus-proto`; the founder's `Ubuntu`, Docker Desktop and his running AutoByteus were untouched.

| # | Probe | Result |
| --- | --- | --- |
| P-17 | `docker export` of a container of `autobyteus/autobyteus-server:1.5.16-beta.9` (the published image, 8.14 GB) to `D:\autobyteus-test\proto\rootfs.tar`, done in the test Linux | a 5.50 GB tar, written in about 6 min (the founder's interruption cut the SSH session, but the export finished: the container was removed afterwards, as the script does only on success) |
| P-18 | `wsl --import autobyteus-proto D:\…\proto-disk rootfs.tar --version 2` | 26.7 s; `ext4.vhdx` 5.57 GB **on D:**; C: unchanged (18.9 GB free) |
| P-19 | As root: an ordinary user `autobyteus` (uid 1001; uid 1000 is the base image's `vncuser`), `/home/autobyteus` given to it, `wsl.conf` with automount and interop off and that user as default | done; the image has Node 22.23.5 at `/usr/bin/node` and `/opt/autobyteus/{starter,server-package,system-level}` |
| P-20 | As `autobyteus` (not root): `node /opt/autobyteus/starter/starter.mjs` with `AUTOBYTEUS_DATA_DIR=/home/autobyteus/data`, `AUTOBYTEUS_SERVER_PORT=18010`, `AUTOBYTEUS_BIND_HOST=127.0.0.1` and a `.env` written first (the image's `entrypoint.sh` writes it; without it the server stops with `APP_CONFIG_INITIALIZATION_FAILED`) | the starter runs the built-in server package; "Server listening on 127.0.0.1:18010"; its data folder is filled as the ordinary user. **AutoByteus runs as an ordinary user in its own Linux** |
| P-21 | From Windows: `curl.exe http://localhost:18010/rest/health` | `{"status":"ok","message":"Server is running"}`, answered three times over a minute. `http://127.0.0.1:18010` gave no answer (WSL forwards this listener on `localhost`), and PowerShell's `Invoke-WebRequest localhost` timed out. **The app must use `localhost`**, as W-15 did |
| P-22 | As `autobyteus`: `mount -t drvfs C: /tmp/m`; `cmd.exe /c ver`; `sudo -n true`; `ls /mnt/c` | "must be superuser to use mount"; "cmd.exe: not found"; "a password is required"; `/mnt/c` empty. **The ordinary user cannot reach a drive or a Windows program** |
| P-23 | The Linux with no `wsl.exe` session left | Stopped within about 18 s (WSL's `instanceIdleTimeout`, 15 s by default). **The app keeps it running by holding the `wsl.exe` process that runs AutoByteus**; that process is AutoByteus's own life in the app |
| P-24 | A second start while one runs | the second starter ends with exit 1 (the port is taken). The app starts AutoByteus once and knows when it already runs |

Not shown: a long run (the SSH link dropped several times at Wi-Fi reconnects); the Linux engine's own virtual machine inside this Linux (the Linux build is not delivered yet; P-16 shows KVM works); a shared Windows folder mounted by root and seen by the ordinary user (W-07/W-08 show the drvfs mounts; to repeat with the user's view).

Design consequences:
- AutoByteus's Linux is made from the published node image, exported as a root filesystem, so the Linux build of AutoByteus is the same as the Docker node's. How it reaches the app (built at release time, or made on the PC) is a design decision.
- The image's processes run as root under supervisord (`supervisor-autobyteus-server.conf`: `user=root`); on Windows the starter runs as the ordinary user, without supervisord.
- The app talks to it on `localhost:<port>`.

## Design investigation, round 3 (2026-12-13, ARCH-REV-001)

Code read for the review's findings:
- **The window's "same computer" features.** `windowNodeContextStore.isEmbeddedWindow` (`entryId === 'embedded-local'`) means "this window is its node's own window". Several consumers also read it as "the node sees this computer's files":
  - `stores/fileExplorerContentActions.ts` l.48 and `composables/useEventMonitorFilePreview.ts` l.117 (an absolute path is read through the desktop);
  - `components/agentInput/ContextFilePathInputArea.vue` l.229 and l.390, `composables/agentInput/useComposerFilePathDrop.ts` l.41 and l.50, and `components/conversation/UserMessage.vue` l.141 (a drop gives native paths; image previews by local path through `contextAttachmentPresentation.ts` l.50);
  - `utils/mobileFeatureGates.ts` `canUseLocalFolderPicker`, with its callers `ApplicationInstallDialog.vue`, `ApplicationWorkspaceRootSelector.vue`, `IntegrationImportDialog.vue`, `SkillSourcesModal.vue` and `ChatWorkspaceMenu.vue` (the native folder picker gives a path of this computer);
  - `components/server/ServerLoading.vue` l.145, which offers Reset server data; `electronApplication.ts` l.321-330 then deletes the desktop's native data folder.

  Windows that are not the node's own already have a working way for each one: the `node-file` route, upload for drops, and a typed path.
- **Agents' browser tools.** The node registers them only when `AUTOBYTEUS_BROWSER_BRIDGE_BASE_URL` and `…_TOKEN` are in its environment (`register-browser-tools.ts` l.14-18, `browser-bridge-client.ts` l.66-75). The desktop gives them to its own node as runtime overrides (`browser-runtime.ts` l.40-41, `electronApplication.ts` l.420), with `http://127.0.0.1:<port>` (`browser-bridge-server.ts` l.76). The bridge is plain HTTP: a JSON request to a route, and a JSON answer (l.113-199). Docker and remote nodes get no bridge, so their agents have no browser tools.
- **The base start sequence** (`baseServerManager.ts` `startAttempt` l.135-170) calls `getServerRoot`, `AppDataService.isFirstRun/initializeFirstRun` and `validateServerEnvironment` before `launchServerProcess`, for every platform.
- **The server bundle's build.** `scripts/prepare-server-dispatch.mjs` l.27-31 runs `prepare-server.mjs` on a win32 build host; `prepare-server.mjs` alone imports `scripts/lib/npm-before.mjs`, which is tested by `scripts/__tests__/npm-before.spec.ts`; `package.json` l.44-53. The release workflow's Windows job (`release-desktop.yml` l.611-648) has no server or Prisma checks; l.579-600 belong to the Linux ARM64 job.
- **The devkit's lookup** (`autobyteus-application-devkit/src/engine/autobyteus-installation.ts`): `installedApp` l.64-76 refuses an installation without `resources/server/dist/index.js` ("has no engine"); `serverFolder` l.78-86 accepts a built server folder; the standard locations for `win32` are l.160-163; with nothing found, l.205 says "No AutoByteus installation found".
- **The starter in a WSL Linux** (`docker/starter/*`): updates need `/home/autobyteus/server-packages` to be its own mount (`update-service.mjs` l.31-38, `system-facts.mjs` `isOwnMount`); the socket is `/run/autobyteus/starter.sock` (`starter-paths.mjs` l.13; `starter-socket.mjs` l.68 makes the folder, mode 0700); SIGTERM and SIGINT stop the server and end with 0 (`starter.mjs` l.60, 96-104; `STARTER_LIMITS.stopMs` 120 s). The image's `ENV` (`Dockerfile.monorepo` l.146-151: `NODE_ENV`, `BROWSER`, `HOME=/root`, bind, port, data folder) is not in a `docker export`.
- **The engine's availability** (`extension-availability.ts`): a node in a container gets `container`; a catalog entry without the node's platform gets `platform` ("… is not available on linux-x64"). The web's `extensionsStore.install(id)` sends `InstallExtension` as this window's node's owner.
- **Releases**: GitHub limits each release asset to 2 GiB. The latest release is `v1.5.16-beta.9`, so no newer server package exists to update the prototype to.

Probes on the founder's PC (the test distribution `autobyteus-proto` only; his `Ubuntu` and `docker-desktop` untouched):

| # | Probe | Result |
| --- | --- | --- |
| P-25 | `ls -la /.dockerenv` in the imported Linux | present (`-rwxr-xr-x root 0 bytes`). **A `docker export` carries Docker's marker**, so core would read the node as "in a container" and refuse the Computer Engine (MP-1). The archive must remove it |
| P-26 | As root (`wsl -u root`): make `/run/autobyteus` (autobyteus, 0700); bind-mount `/home/autobyteus/server-packages` on itself; then the starter started as `autobyteus` in a separate `wsl.exe` session | the root session, the user's session and PID 1 have the same mount namespace (`mnt:[4026532217]`), and the user's session sees the bind mount. The starter made `starter.sock` there (`srw------- autobyteus`), and its `GET /status` answered `{"version":"1.5.16-beta.9","state":"running",…,"update":{"state":"idle",…}}`. **A root step before each start gives the starter what its update path needs**, and no `nsenter` is needed for mounts made by `wsl -u root` (B.14's open item, for a Linux without systemd). A real update could not be run: no newer release exists |
| P-27 | `pkill -TERM` of `node starter.mjs`, run as `autobyteus` through a second `wsl.exe` | the starter logged `"stopping","signal":"SIGTERM"`, and the server exited with code 0 within 66 ms. Afterwards no node process was left and the Linux was Stopped. **A signal sent through `wsl.exe` stops AutoByteus gracefully** (the founder interrupted the probe before the held process's exit code was printed) |
| P-28 | The Docker-node way in the test Linux (DEC-018): as root, `vncuser`'s sudo rule removed and `vncuser` out of group `sudo`; `/run/user/1000`, `/run/autobyteus`, the packages bind mount; WSL's own read-only `/tmp/.X11-unix` (WSLg) unmounted in this Linux, then made with mode 1777; then held: `supervisord -n` (at `/usr/local/bin/supervisord`) with the image's `base.conf` and the starter as `vncuser` | the first try failed: WSLg's `/tmp/.X11-unix` is a read-only mount in every WSL Linux, and the image's supervisord is in `/usr/local/bin`. With both fixed: health in 8 s; `Xvnc` and `xfce4-session` as `vncuser`, the starter and server as `vncuser`, only `supervisord` as root; as `vncuser`, `sudo -n true` → "a password is required" and `mount -t drvfs C:` → "must be superuser"; the sign-in helper `open-vnc-browser-url.sh https://example.com` started Chromium (12 processes) as `vncuser` on `:99`; the starter's `/status` answered. SIGTERM to supervisord: the starter stopped the server with code 0, and the desktop programs stopped; the held `wsl.exe` exited with **0 in 3.1 s**. `GET /rest/node-desktop` without a credential answered `NODE_CREDENTIAL_REQUIRED` (as designed; the window carries one). **Your AutoByteus runs as a Docker node does, as an ordinary user, with its own desktop and sign-in browser** |
| P-29 | The image's `start-vnc.sh` runs `Xvnc -rfbport 5900 -SecurityTypes=None -localhost no` (P-28: listening on `0.0.0.0:5900`). In WSL, Linux listeners are forwarded to Windows `localhost` (P-21), so this screen would be open, with no password, to every program on the PC. Test: as `vncuser`, `Xvnc :98 -rfbport -1 -rfbunixpath /run/autobyteus/vnc.sock -rfbunixmode 0600` | TigerVNC 1.13.1: `srw------- vncuser /run/autobyteus/vnc.sock`, no TCP listener, and a client on the socket got `RFB 003.008`. **The screen can be served on a private Unix socket**; core's desktop stream needs a socket target (`desktop-stream.ts` l.78 uses `net.connect({host, port})`) |
| P-30 | The founder's word (2026-12-13, "Go ahead, go ahead, change it"): WSL's mirrored networking on his PC. Before: no `%USERPROFILE%\.wslconfig`; his `Ubuntu` and `docker-desktop` Stopped. Wrote `[wsl2] networkingMode=mirrored`, `wsl --shutdown`, added `New-NetFirewallHyperVRule -Name AutoByteusTest18010 … -Protocol TCP -LocalPorts 18010`. Started the test node as `vncuser` with `AUTOBYTEUS_BIND_HOST=0.0.0.0` (no desktop, so no screen port was open) | in the Linux: `eth1 192.168.2.137/24` (the PC's Wi-Fi address) and `lo`; `0.0.0.0:18010` listening. Windows `curl localhost:18010/rest/health` → ok (45 s after the WSL restart, the first start). **From the Mac on the same Wi-Fi, `http://192.168.2.137:18010/rest/health` → `{"status":"ok"}`.** From the PC itself, its own Wi-Fi address gave no answer. Afterwards the rule and `.wslconfig` were removed and WSL was shut down; checked: both absent, all distributions Stopped. Not checked: the device's address as the node sees it, Tailscale on the PC through mirrored mode, Docker Desktop in mirrored mode (AC-B15) |
| P-31 | In the test Linux as `vncuser`: `wslinfo --networking-mode` | `/usr/bin/wslinfo` present; answer `nat` (WSL 2.6.3.0, no `.wslconfig`). **The Linux can read the mode WSL is actually running in**, which can differ from `.wslconfig` until WSL restarts, or where mirrored mode is unsupported (ARCH-REV-003 MP-5) |
| P-32 (IR-004) | On the founder's PC, in the test Linux `autobyteus-proto` (probe scripts `probe32.ps1`, `probe33.ps1`, `probe34.ps1`; harmless sentinel only): 1) `'sentinel-abc123' \| wsl.exe -d autobyteus-proto -u root --exec bash <script>` with the script `IFS= read -r -t 5 c` → "read 16 chars; starts with: sentinel; in env: 0" (PowerShell adds `\r`; Node writes `\n`); 2) as `vncuser`, `X_PROBE=sentinel node -e 'delete process.env.X_PROBE; …'` → "own env has it: false", yet a sibling process of the same user reads it in `/proc/<pid>/environ` ("visible: 1"); 3) `/usr/bin/setpriv` (util-linux 2.39.3) present | **`wsl.exe` hands stdin to the Linux program**, so the launch credential can reach the start script with no environment, argument or file (IR4-F1). **Deleting a variable does not clear `/proc/<pid>/environ`**: NA-15 protects against inheritance, not against a program of the same user (FU-792-07). `setpriv` can drop the starter to `vncuser` |
| P-33 (ARCH-REV-005) | On the founder's PC, `autobyteus-proto` (automount off), `/proc/self/mounts` under `/mnt` and `ls -la /mnt` (`probe35.ps1`) | `/mnt/wsl` (tmpfs) and `/mnt/wslg` (tmpfs, with `/mnt/wslg/distro` ext4 and overlays) are mounted even with automount off; `/mnt/c` and `/mnt/d` exist at mode 0777 | The start script must leave `/mnt/wsl` and `/mnt/wslg` alone and set its own drive folders to root 0755 (AR-019) |
| P-34 (CRR-005) | On the founder's PC, `autobyteus-proto`: `/etc/supervisor/conf.d/base.conf`, `open-vnc-browser-url.sh`, `xdg-settings get default-web-browser`, `chromium.desktop`, `/etc/chromium.d/*`, `start-chrome.sh` (`probe37.ps1`, `probe38.ps1`) | `base.conf` runs dbus, tigervnc, xfce, fcitx, disable_screensaver, copyq, **chrome** (`start-chrome.sh` with `--remote-debugging-port=9222`), **socat** (`TCP-LISTEN:9223` → 9222) and **websockify** (`6080` → `localhost:5900`). The sign-in helper runs `xdg-open`, the default browser is `chromium.desktop` (`/usr/bin/chromium %U`), and the default flags in `/etc/chromium.d` have no debugging port; only `start-chrome.sh` sets one | The WSL desktop can leave out chrome, socat and websockify and keep the sign-in browser (CR-9) |
| IR-004 code read (2026-12-13) | `docker/starter/server-supervisor.mjs` l.50-58 (the server's spawn environment is `{ ...process.env, AUTOBYTEUS_STARTER_SOCKET }`; `serverPackage.version` known there); `self-check.mjs` l.54 (builds its environment from scratch); `package-store.mjs` l.92 (`tar` inherits the starter's environment); `computers/computer-images.ts` l.30-35 (`computerNodeImage` needs `AUTOBYTEUS_RELEASE_VERSION` or the override); `node-update-routes.ts` l.11-13 (that variable read only without a starter); `phoneAccessStore.ts` l.169-182 (`thisComputerAddressesOf(embeddedNetwork)`) | The starter is the one place that knows the running package (IR4-F3) and can hand the credential to the server alone (IR4-F1); this computer's addresses need a source other than Your AutoByteus under NAT (IR4-F4) |

