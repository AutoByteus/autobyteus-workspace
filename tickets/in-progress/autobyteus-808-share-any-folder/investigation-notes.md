# Investigation Notes: autobyteus-808

## Investigation Meta

- Package identifier: `autobyteus-808-share-any-folder`
- Request / ticket: Project Task autobyteus-808
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder`
- Repository mode: Git
- Task worktree / branch: the above, `codex/autobyteus-808-share-any-folder`
- Resolved base: `origin/personal` at `a8d348cd22` (fetched 2026-12-12)
- Finalization target: `origin/personal`
- Extensions repository (the computer-engine package): `/Users/normy/autobyteus_org/autobyteus-extensions`, `main` at `ac4ed3d`; a ticket branch is created at design time
- Bootstrap result: OK
- Bootstrap blocker: none
- Current solution revision ID: SR-001
- Authorities read: `references/requirements-engineering.md` (2026-12-12); SKILL.md (2026-12-12)
- Authorities read for architecture (2026-12-12): `references/design-principles.md` (in full); the project's `DESIGN.md` (in full); `references/design-examples.md` Example 12 and Case Studies 1–12; `templates/design-spec-template.md`; `autobyteus-server-ts/docs/design/node_access_model.md` §1–3; `data_migration_guideline.md` §2; `GLOSSARY.md` "Computers"; `docs/modules/extensions.md`, `computers.md`
- Investigation status: requirements investigation done; architecture investigation not started

## Initial Request And Clarifications

- Original request: Task autobyteus-808 (FR-1 share any folder; FR-2 create a folder and share it; the PM's six conditions; the split with autobyteus-800/27), with the founder's words quoted in requirements DEC-001…DEC-003.
- Clarifications:
  - 2026-12-12, the founder in this conversation: keep 808 separate from Windows (792) and work on it now ("please work on the shared folder now … Afterwards, we come back to the Windows one").
  - 2026-12-12, the PM: 808 before 792 unless they collide; a UI mock first; the Mac is under heavy load, so one heavy run at a time, none above load 20, no wait loops; send the mechanism once decided.
- Constraints: Task text (no install without the founder's word; his AutoByteus and Docker nodes untouched; no release; public notes never describe autobyteus-782).

## Source Log

| Date | Kind | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-12 | Code | `autobyteus-server-ts/src/computers/computer-folders.ts` | `SHARED_FOLDER_ROOTS` darwin `/Users`, `/Volumes`, `/private`. `engineHostFolders` = roots ro + the computers folder rw (`realpath`). `resolveGivenFolder` checks by path only: realpath, home and parents, `PROTECTED_HOME_ENTRIES` by the first segment under the home, appDataDir and test vault (in or containing). |
| 2026-12-12 | Code | `computer-inputs.ts:27-45` | `resolveSharedFolders`: name rule `^[a-z0-9][a-z0-9-]{0,39}$`, unique, `resolveGivenFolder`, then `withinSharedRoots` (`COMPUTER_SHARED_FOLDER_INVALID`). Agent packages: `resolveGivenFolder` only, no root check. |
| 2026-12-12 | Code | `computer-manager.ts:349-407` | Container mounts: workspace rw, run memory rw (node), shared → `/home/autobyteus/shared/<name>` ro. Bind sources are host paths (valid in the VM only because the mounts use the same paths). Agent packages go in with `docker cp`, which reads on the host (no VM visibility needed). |
| 2026-12-12 | Code | `computer-docker.ts:66-81` | `--mount type=bind,src=<hostPath>,dst=…[,readonly]`: the one place a host path reaches the engine's Docker. |
| 2026-12-12 | Code | `computer-engine.ts:51-53`; `compositions/computer-composition.ts:40` | `hostFolders()` = `engineHostFolders(appDataDir)` at each engine start; `role.start(hostFolders)`. |
| 2026-12-12 | Code | `computer-records-store.ts:63` | Records in `<appData>/computers/computers.json`, inside the folder the VM can write. The new list must not live there. |
| 2026-12-12 | Code | extensions `computer-engine/server/index.mjs:166-225, 485-507` | `vmYaml`: `vmType: vz`, `mountType: virtiofs`, mounts `location` + `writable` (mountPoint = location). `hostFoldersOf` validates `{path, writable}`. `lima.yaml` is rewritten at each start from stopped; a running VM is reused as is. |
| 2026-12-12 | Code | extensions `computer-engine/extension.json` | `version 1.0.0`, `contractVersion 3`; neither is released (autobyteus-801 waits). |
| 2026-12-12 | Code | `agent-tools/computers/computer-tool-contract.ts` | `create_computer` `sharedFolders: [{path, name}]`, both required. |
| 2026-12-12 | Code | `autobyteus-web/electron/application/electronApplication.ts:331-339, 366` | Electron IPC already uses `shell.openPath` and `dialog.showOpenDialog({openDirectory})`: Open and a folder picker are available in the desktop app. |
| 2026-12-12 | Code | `autobyteus-web/components/workspace/tools/ComputersPanel.vue`, `components/settings/ExtensionsManager.vue` | Existing Computers tab and Extensions page; no shared-folder UI anywhere. |
| 2026-12-12 | Command | `ls -la /`; `mount` (this Mac, read-only) | Top level: `Applications Library System Users Volumes bin cores dev opt private sbin usr`. Symlinks `etc tmp var` → `private/…`, `home` → `/System/Volumes/Data/home` (autofs `auto_home`). Hidden `.vol .nofollow .resolve .file`. Mounts: `/System/Volumes/Data` (the data volume, a second name for `/Users` …), `/Library/Developer/CoreSimulator/Volumes/…` nested in `/Library`, DMGs in `/Volumes`. |
| 2026-12-12 | Evidence | Linux P-2b (`evidence/linux-p2b/p2b-summary.md`, `p2b-walk.log`) | 26 PASS. Lima 2.3.1, QEMU 10.2.1/KVM, 9p. Every readable top-level folder (`etc home media mnt opt snap srv tmp usr var`) is mounted ro at `/host/<dir>`. The computers folder is mounted rw at `/host<path>`, nested inside ro `/host/home`. Bind sources are `/host<path>`. The VM's root cannot write `/host/home` even after `remount,rw`. The container sees only workspace + `shared/<name>`. Files the container writes belong to uid 1000. Reads from the HDD mount under `/home` and from tmpfs `/tmp` work. Excluded `/proc /sys /dev /run /boot /lost+found /root /cdrom`: `ls /host/proc` → none. |
| 2026-12-12 | Evidence | `evidence/linux-p2b/p2b-walk-run1-system-path.log` | Lima refuses `mounts[].mountPoint` `/home` and `/tmp` ("must not be a system path"), validate.go:186. |
| 2026-12-12 | Archive | 770 `api-e2e-execution-coverage-report.md:62, 88, 97` | CEL-03 (Mac): VM mounts exactly the 3 roots ro + computers rw. The container has only its folders. A folder on a `/Volumes` disk image is shared read-only, so vz virtiofs crosses into a mounted volume under a shared folder. AC-003 proven. |
| 2026-12-12 | Archive | 770 `investigation-notes.md:114` (P-3) | The Mac nested rw computers folder inside ro `/private`/`/Users` works on vz. Not measured on the Mac: the VM's root writing a ro share; host changes reaching a running computer. |
| 2026-12-12 | Evidence | `evidence/linux-p2b/p2c-summary.md` (Linux P-2c, via the PM) | 9p `fscache` (Lima's read-only default): new and deleted files show at once, but changed contents never show within 30 s (in place, same size, rename-save). `mmap`: every change at the first poll (≈0.08 s); 100 MB in 0.17 s. `none`: live; 100 MB in 1.1 s. The Linux build sets `9p.cache: mmap` on every mount (its DEC-009). |
| 2026-12-12 | Evidence | `evidence/linux-p2b/autobyteus-27-design-spec-SR-005.md` (via the PM) | The Linux design places a single function `mountPointOf(folder)` in the package, "written by 808"; its `vmYaml` calls it. A changed 9p option on a kept VM applies one boot late, while a new mount point applies at once (P-2c finding 2). |
| 2026-12-12 | Evidence (via the PM) | Linux PTM, autobyteus-27 SR-010 and P-2d | SR-003's C-2 (`hostFolders: [{path, writable, mountPoint}]`, mountPoint taken as given) fits their reviewed design (ARCH-REV-002); their one change at the rebase is `vmYaml` → `mountPointOf(folder)`. P-2d (real VM): a mount point with a space (`AutoByteus Shared`) mounts and reads, ro and rw, over two boots with the pinned Ubuntu 26.04 image (its cloud-init escapes the space in fstab); rerun on an image pin change. On Linux too, a new mount point applies at once and a changed option on a kept one one boot late, so changing the mount point with the access is right. Read-only is host-enforced from each start's `lima.yaml` (QEMU), whatever the guest's fstab says. |
| 2026-12-12 | Probe | Mac P-1 and P-1b (`probes/p1/`, `evidence/mac-p1/walk*.log/json`), the founder's go, run at load 30–50 on his word | P-1: install 145 s; start 7.2 s (4 shares); mounts exactly the list at `/host<path>` (a path with a space works); VM root cannot write a ro share, also after `remount,rw` (host Permission denied); a container writes a rw share, the file uid 501; ro refused; live changes ≤ 0.6 s (new, in place, same size, rename-save, delete) in ro and rw shares; a folder made in the rw always-shared folder after the start bound by a new container at once, computer 1 untouched; 100 MB read 0.1 s; stop with 2 computers 12.1 s. P-1b: a removed share is gone at the next start; a new share is there at once; **the same mountPoint with `writable` changed stays ro at that start and is rw at the following one** (one start late, as Linux P-2c); `/opt/homebrew/share` and a folder on another volume readable; starts with 10, 14, 18 shares (8.2–8.6 s); **22 shares do not start** (Lima's hostagent goes fatal after `Using EFI Boot Loader`; the reason is not in its log). Everything cleaned: no process, no `~/.lima`, the probe folders deleted. |
| 2026-12-12 | Code | `computer-engine.ts:104-113`; `computer-manager.ts:327-341, 368, 475`; `computer-docker.ts:66-115`; `computer-readiness.ts` | At each engine start `removeLeftovers` removes every container labelled with this node; at the node's start `sweepAtStart` removes every record. The engine stops when the last record goes. Plain computers have no volume; computers with AutoByteus inside get anonymous volumes (`/home/autobyteus/data`, `/root`, `/home/autobyteus/server-packages`), removed with `rm -f -v`. The screen is published at create (`-p 127.0.0.1:<port>:5900`). Readiness: `curl` to `127.0.0.1:9222/json/version` inside. |
| 2026-12-12 | Registry | Docker Hub, `autobyteus/chrome-vnc@sha256:665ba1…` (index), arm64 config (read without pulling) | User not set (the entrypoint runs Chromium as `vncuser`, uid 1000); WorkingDir `/home/vncuser/workspace`; no VOLUME, no STOPSIGNAL; ports 5900, 6080, 9223; layers 1.17 GB compressed. |
| 2026-12-12 | Probe | Mac P-2 (`probes/p2/`, `evidence/mac-p2/walk.log/json`), the founder's go, load 30–66 | 26 PASS, 0 FAIL. Installed with older pins (Lima 2.3.0 matching Lima's SHA256SUMS, Docker 29.10.1) in 147 s; start 7.4 s. The desktop image: pulled in 117 s, 4.7 GB in the VM. A kept desktop computer with its home in a named volume at `/home/vncuser` (filled from the image, 6.5 MB): Chromium ready in 2.5 s; the screen port answers on the Mac (`RFB 003.008`). The node's lifecycle stop right after a 1 MB write: 3.2 s, forced; at the next start (7.8 s) both containers Exited; `docker start` 0.2 s; Chromium back 1.8 s; home, system layer, workspace and the just-written file (same SHA-256) kept. Graceful `docker stop` of the desktop computer 0.4 s. Rebuilt with another folder (home volume kept): Chromium starts with the profile a different container (other hostname) left, 1.8 s; the system layer is gone; the new folder there, read-only. Engine graceful stop with it running 12.8 s. In-place update: `lima/` and `docker/` replaced 0.4 s; Lima 2.3.1 lists the old VM Stopped with no warning and starts it (8.1 s); Docker Engine replaced in the VM 3.1 s (29.10.2 both sides); containers, volumes and image kept; both start, Chromium 1.8 s, everything kept; the updated part reports itself set up. Cleaned: no process, no `~/.lima`, the probe and downloads folders deleted. |
| 2026-12-12 | Code | `scripts/public/docker/autobyteus-docker.d/bash/container-config.sh:41-89`; `autobyteus-server-ts/docker/docker-compose.yml:20-25`; `docker/Dockerfile.monorepo:126-151`; `docker/starter/starter.mjs`, `package-store.mjs:154-185`, `starter-paths.mjs` | The shipped Docker node keeps named volumes "during recreate/destroy/reset": `<node>-data` → `/home/autobyteus/data` (DB, logs, memory, media, agents, skills), `<node>-root-home` → `/root` (Codex/Claude auth), `<node>-chromium-profile` → the Chromium profile, `<node>-server-packages` → `/home/autobyteus/server-packages`. The image's starter runs the newer of its installed package and the image's built-in one (or reports NEEDS_NEW_IMAGE), rolls back an interrupted update, and expects `server-packages` to be its own volume. So a kept computer with AutoByteus inside follows the upgrade path `autobyteus-docker` already ships. |
| 2026-12-12 | Registry | Docker Hub `autobyteus/autobyteus-server` tags | 1.5.15 (latest, 2026-12-07) and 1.5.16-beta.5 (2026-12-11), amd64 and arm64, about 2.3 GB compressed each: the pair for AC-026's final Mac run. |

## Security Facts For DEC-004

- `/proc/<pid>/environ` holds the user's process environments, API keys included. It is Linux-only and on the never-list.
- On the Mac, `/.vol/<device>/<inode>` opens any file by number, bypassing path checks. It is a hidden entry, on the never-list.
- On the Mac, `/System/Volumes/Data` is a second name for `/Users`, `/private` and the rest: `/System/Volumes/Data/Users/<u>/.ssh` is the same folder as `~/.ssh`, but `realpath` keeps the long name, so today's path check would not see it. Fixes: `/System` goes on the never-list, and REQ-002 compares the folder's identity (device + inode), not only its path. The same identity check covers Linux bind mounts.
- Unix sockets inside a shared folder (for example an ssh-agent socket in `/tmp`) cannot be connected through 9p or virtiofs: a socket file in the VM connects in the VM's own kernel. So sharing `/tmp` gives no way to reach the user's agents.
- Copies of credential folders (Time Machine, another disk) are different folders on disk. They are covered by refusing credential-named folders anywhere (REQ-002).
- What the VM reads beyond the old roots, on the Mac: `/Applications`, `/Library`, `/opt`, `/usr`, `/bin`, `/sbin`, which hold programs and system-wide settings. Root-only files stay unreadable: the share runs as the user.

## Options For "Any Folder" (PM condition 3)

| Option | Live | Restart for a new folder | Read-only by the host | VM's view | Verdict |
| --- | --- | --- | --- | --- | --- |
| A. Every top-level folder ro at `/host/<dir>`, minus the never-list | Yes | No | Yes (vz, 9p) | wider (programs, settings) | Recommended; measured on Linux |
| B. One mount per shared folder | Yes | **Yes: stops every running computer** | Yes | narrowest | Rejected: a restart for each new folder |
| C. Hot-add mounts | — | No | virtiofs on QEMU: no (virtiofsd#97) | narrow | Not possible with Lima (9p and vz cannot; virtiofs not offered) |
| D. Copy into the computer | No | No | N/A | narrow | Rejected: not live, doubles disk |

## Adding A Folder To A Running VM (SR-003; what was checked, and how)

| Where | Fact | How established |
| --- | --- | --- |
| Lima 2.3.1 on the Mac (vz) | Shares are attached only while the VM's configuration is built, before `machine.Start()` (`attachFolderMounts` → `SetDirectorySharingDevicesVirtualMachineConfiguration`, called from `createVM` in `startVM`). No code changes a share on a running VM. Read-only per share: `vz.NewSharedDirectory(mount.Location, !*mount.Writable)`. | Read in Lima's source, `pkg/driver/vz/vm_darwin.go` at v2.3.1 (fetched 2026-12-12). Not measured. |
| Apple's Virtualization framework | `VZVirtioFileSystemDevice.share` is `{ get set }` on the running device (macOS 12+), and `VZMultipleDirectoryShare` exists, so the framework itself allows changing shares at runtime. Lima does not use it. | Apple documentation (`vzvirtiofilesystemdevice`, `…/share`); an Apple forum thread (732128). Not measured. |
| `limactl edit --mount` | The docs say nothing about running instances. Mounts go into `lima.yaml`, which applies at start. | lima-vm.io `limactl_edit` (fetched). The package rewrites `lima.yaml` at each start. |
| QEMU 9p (Linux) | There is no `fsdev_add`, so a 9p share's host side exists only on the command line; `device_add virtio-9p` can only use an fsdev given at start. | QEMU developer list, 2018 (lists.gnu.org qemu-devel 2017-12/msg03856), and libvirt threads. Not rechecked against QEMU 10.2 (the Linux team can check with `query-commands`). |
| QEMU virtiofs (Linux) | `vhost-user-fs` can be hot-plugged, and Rust virtiofsd now documents `--readonly` (docs.rs virtiofsd 1.14.0). That would be new work: QMP calls and a virtiofsd per share, outside Lima. | docs.rs; libvirt 11.0 notes. Not measured. |
| Lima on Linux | A changed 9p option on a kept mount applies one boot late; a new mount point applies at once. | Linux P-2c (measured). |

Conclusion: with Lima, a change to the VM's folders needs an engine restart on both OS. Hot-add is possible only by building on Apple's runtime `share` (Mac) or on QEMU's virtiofs hot-plug (Linux), outside Lima: follow-up FU-808-01. One folder fixed from the VM's creation (`~/AutoByteus Shared`, FR-5) avoids restarts for everything put inside it.

## Unknowns

- ASM-001: freshness of host changes.
  - vz virtiofs: unmeasured; to measure in the Mac probe.
  - Lima 9p: settled by P-2c (`mmap`).
- The "one boot late" effect for changed mount options (P-2c finding 2), and whether it also holds on vz for a changed mount list: to check in the Mac probe.
- ASM-002: vz with mount points under `/host` and a rw share nested in a ro one at those paths.
- The Mac never-list on another Mac:
  - `/net` is absent on this one;
  - `/home` is a symlink here, but could be an autofs mount point on others.

## Architecture Investigation (SR-017, 2026-12-12)

Code read at `a8d348cd22` (the worktree's base) unless stated. "Read" = read in the source; "Run" = executed.

| ID | Source | Observation | How established |
| --- | --- | --- | --- |
| A-01 | `src/computers/computer-folders.ts:32-95` | `resolveGivenFolder` refuses by `realpath` and home-relative first segment (`PROTECTED_HOME_ENTRIES`), appData, test vault; `SHARED_FOLDER_ROOTS` darwin `/Users`, `/Volumes`, `/private`; `engineHostFolders` = roots ro + computers folder rw; `HostFolder = {path, writable}` | Read |
| A-02 | `probes/design/identity-check.mjs` | `~` vs `/System/Volumes/Data~` and `~/.ssh` vs `/System/Volumes/Data~/.ssh`: same (dev, ino), `realpath` differs; `/private/tmp` vs `/tmp`: both equal. `realpath` keeps macOS's second name; (dev, ino) catches it | Run (read-only, this Mac) |
| A-03 | `computer-records-store.ts:13-27, 63`; `computer-folders.ts:84-88` | `computers.json` lives in `<appData>/computers`, the folder the VM writes; record `{computerId,image,workspaceFolder,screenPort,node,createdAt,lastUsedAt,createdByRunId,state}` | Read |
| A-04 | `computer-manager.ts:142, 278-294, 302-313, 327-341, 475`; `computer-engine.ts:104-113` | limit counts all records; idle, engine-stopping and start sweeps remove every computer; the engine stops when the last record goes; each engine start removes every container labelled with this host | Read |
| A-05 | `computer-pairing.ts:57-133` | the setup code is read over `docker exec` from the node's local control socket, exchanged at `127.0.0.1:<port>`; the owner credential stays in memory; pairing `relation:"own"`, `computer:true` | Read |
| A-06 | web `composables/useAddWithAccessCode.ts`, `utils/accessCode.ts:26`, `electron/nodeAccess/nodeConnectService.ts`, `nodeCredentialStore.ts`; `stores/nodeListStore.ts:236, 291` | add-by-code makes a desktop entry and stores the owner credential (safeStorage); `openNode`, `changeAddress` exist; the reader accepts `127.0.0.1:port` | Read |
| A-07 | web `electron/server/backendPortAvailability.ts` | the embedded node's port is fixed; a conflict is an error, not a new port | Read |
| A-08 | `remote-collaboration/settings/peer-directory.ts:153` | `changeAddress(nodeId, address)` | Read |
| A-09 | `extensions/services/extension-manager.ts:152, 191, 419, 447, 520-533`; `extension-stopping-listeners.ts:7-8` | `unload(id)` from remove, setEnabled, install again, update; the notice is `{id, provides}` with no reason | Read |
| A-10 | `autobyteus-extensions@ac4ed3d computer-engine/server/index.mjs:69, 166-193, 262-268, 405-459, 485-507` | status text; `start` rewrites `lima.yaml` (`location`, `writable`); `isSetUp` compares all four pins; `setUp` deletes the VM | Read |
| A-11 | `evidence/mac-p2/walk.log` | named home volume, `docker start` 0.2 s, rebuild with volumes 1.8 s, forced node stop safe, in-place Lima and Docker update | Run (earlier, P-2) |
| A-12 | `run-history/services/agent-run-history-catalog-service.ts:118` | `getCatalogRow(runId)` → `agentName`, `summary` | Read |
| A-13 | `application-computers/studio-application-computer-service.ts:28-32`; `application-platform/runtime/build-application-platform-runtime.ts:95-110`; `application-storage/stores/application-global-platform-state-store.ts:44-55`; `compositions/studio-application-services.ts:39`; `standalone-application-host/start-standalone-application-host.ts:286` | an application's run = a row in the run lookup (members included); the lookup needs only the global state store, which opens the database per call and prepares its schema lazily, so it can be built before the computers | Read |
| A-14 | `api/security/node-route-permissions.ts:78-97` | owner actions include exactly `/rest/computers`; new routes need rows | Read |
| A-15 | `autobyteus-application-sdk-contracts/src/application-computers.ts:22`; `application-computer-event-relay.ts:13` | six removal reasons reach applications | Read |
| A-16 | `credential-proxy/provider-relays/provider-relay-settings.ts`; `computer-manager.ts:370-378` | a computer's node gets the relay offer in its environment at container creation | Read |

## Supplement Inventory

| Artifact | Purpose | Owner | Related | Status | Approval |
| --- | --- | --- | --- | --- | --- |
| `evidence/linux-p2b/*` | The Linux measurement of option A; the Linux designer's handoff | Linux Solution Designer (autobyteus-27) | REQ-001, REQ-003, REQ-004 | received | evidence |
| `product-design-brief.md` → Product Team UI mock | Shared folders experience | Product Team (team run `product_team_a4f1434e1f7349959760eac70bde9fac`, coordinator `product_ui_ux_designer_155e8b453cf34cd9881eb6e8302c538d`) | REQ-007…REQ-011 | approved `0ef290c6` (2026-12-12); Product ticket closed and merged (`personal` `cf2251e8`); spec and screenshots at `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-folders-808/` | Solution Designer under the founder's delegation (SR-016) |
| Linux freshness measurement (ASM-001) | REQ-010 on 9p | Linux Solution Designer (`solution_designer_3a220ce1701e4564aa6f792827b2ecbc`, ryan-ai-linux) | REQ-010 | requested 2026-12-12 | evidence |
| `probes/design/identity-check.mjs` | REQ-002 by (dev, ino) | Solution Designer | REQ-002, AC-002 | run 2026-12-12 (read-only) | evidence |
| `design-spec.md` | the architecture design | Solution Designer | all | SR-017, for architecture review | the reviewer's Pass (founder's rule) |

## Product Design Request Context

- Present. The Task's "Done when" requires the founder's approval of a UI mock, and the PM asked for "a UI mock for FR-2 first".
