# autobyteus-27 — Phase 1 recommendation: the Computer Engine on Linux

- From: Solution Designer (Linux node), 2026-12-12, for the PTM, the founder and the Mac PTM
- Status: Phase 1 (read-only investigation) done; **nothing installed, nothing built**. Phase 2 waits for the founder's answers below.
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux`, branch `design/autobyteus-27-computer-engine-linux`, base `origin/personal` @ `a8d348cd22` (the 770 merge and archive included)
- Documents: `requirements-doc.md` (Ready for Approval, SR-001), `investigation-notes.md`, `evidence/P-2/readonly-probes.md`, `solution-revision-record.md` (same folder)

- Route: no team handoff rule applies (requirements not yet approved; nothing to design or build). As the Task asks, this goes back to the delegator `/project_task_manager`, which brings it to the founder and the Mac PTM. Committed locally as `9bb9c89d4c` (not pushed).

## 1. Short answer

Linux works with the same design and **no contract change**. The core change is small: Linux folder roots. Most of the work is in the package: a Linux build of the same engine (Lima + QEMU/KVM + Docker inside a VM). It needs one thing from an administrator: **QEMU from the distribution, installed with one command**. On desktops like this one, access to `/dev/kvm` is already granted. Isolation stays as on the Mac: every computer runs in a container inside a VM, and the VM sees the shared roots read-only, enforced by QEMU on the host.

## 2. What the read-only probes found (P-2 items 1–9)

| # | Question | Finding |
| --- | --- | --- |
| 1 | `/dev/kvm` | Present; Intel VT-x with nested virtualization. `root:kvm 0660` plus an ACL for `ryan-ai` that systemd gives the user of the **active local session** (`uaccess`). The node's user can open it: tested with the KVM API call, and also from a process outside the session. It is not in group `kvm`. Without a local session (a server, SSH only, or when another user takes the seat) the ACL is gone: the step is `sudo usermod -aG kvm $USER`, then log out and in. Without `/dev/kvm` at all, virtualization is off in the firmware, and no OS step fixes that. **Lima silently falls back to emulation without KVM**, so the extension must check KVM itself and refuse. |
| 2 | QEMU | Ubuntu 26.04 has QEMU 10.2.1. `sudo apt install --no-install-recommends qemu-system-x86 qemu-utils` is 19 packages: **18 MiB download, 109 MiB installed** (arm64: `qemu-system-arm qemu-utils qemu-efi-aarch64`). Lima needs QEMU ≥ 6.2 (Ubuntu 22.04 has it). Bundling QEMU: there are no upstream binaries, so we would build, publish (GPL-2.0 with source) and patch QEMU ourselves for two CPUs: about 30–60 MiB more download (estimate). See DEC-001. |
| 3 | Pins | All verified: Lima 2.3.1 Linux (x86_64 `7689effb…`, aarch64 `95860913…`), Ubuntu 26.04 release-20261129 (amd64 `28e6cfe7…`; arm64 = the Mac pin `acb311a9…`), Docker 29.10.2 static (x86_64 `6813af07…`; aarch64 = the Mac pin `99b00c61…`). On Linux one Docker archive holds both the engine (for the VM) and the CLI (for the host). **Download: 0.90 GiB (x64), 0.96 GiB (arm64).** |
| 4 | Host folders, file ownership | Lima on Linux offers 9p, virtiofs or sshfs. **Only 9p has QEMU enforce read-only on the host.** Virtiofs on QEMU is read-only only inside the guest (a VM root could write into `/home`), and it needs another package. So: 9p. File ownership, the writable computers folder inside the read-only `/home`, and the HDD mount under `/home` must be measured in a VM (P-2b). |
| 5 | Host reach | Lima's QEMU network maps `host.lima.internal` to the host's loopback, and its port forwarding works as on the Mac (Lima docs). To be measured in P-2b. |
| 6 | `--memory`/`--cpus` | Same guest image and rootful Docker as the Mac, where they were enforced. To be measured in P-2b. |
| 7 | Socket limit, data folder | Default Linux data folder: `/home/<name>/.autobyteus/server-data`. Longest socket is 68 + name-length bytes, under Linux's 108 for every possible user name (75 here). The package's macOS-only 104-byte check becomes per OS. |
| 8 | Shared-folder roots | Recommend `/home`, `/mnt`, `/media`, `/srv`, `/tmp` (DEC-004). |
| 9 | Start, stop, size, cleanup | Needs a VM (P-2b). |

Other facts: core is OS-independent apart from the roots. The extension card already labels `linux-x64` and `linux-arm64`. Every live suite is gated to macOS today, and the gates will be widened. This machine's `/tmp` is a 16 GiB RAM disk, so VM test data goes to the SSD under `/var/tmp`.

## 3. Decisions for the founder (each with my recommendation)

1. **DEC-001 QEMU: distribution package (recommended) or bundled?** QEMU's device emulation is the border between the VM and the computer. The distribution patches it automatically, and Lima, Podman and Colima all rely on the distribution's QEMU on Linux. Bundling saves one command, but it adds a GPL binary we must build and patch for two CPUs, and servers still need the `kvm` group step. **Recommend the distribution's package.** The card names the command at Install, before anything is downloaded.
2. **DEC-004 Linux shared-folder roots: `/home`, `/mnt`, `/media`, `/srv`, `/tmp` (recommended).** These are the Linux counterparts of the Mac's `/Users`, `/Volumes` and `/private`. The VM reads them read-only, with the node user's rights only. A computer sees only the folders an agent gives it.
3. **DEC-006 linux-arm64.** There is no arm64 Linux machine with KVM here, and the Mac (M1 Max) cannot run a VM inside a VM. Options: **A** test on an arm64 Linux machine (for example a Raspberry Pi 5 with 8 GB, about €100, or one the founder has); **B** offer `linux-x64` now and make `linux-arm64` its own Task once such a machine exists (this narrows REQ-011, so the founder decides); **C** ship arm64 untested (not recommended). **Recommend A if a machine is available, otherwise B.**
4. **DEC-007 Using this machine for Phase 2**, with this exact scope:
   - **What only the founder can do (we have no sudo):** run once in a terminal on this machine `sudo apt install --no-install-recommends qemu-system-x86 qemu-utils`. That is 19 packages, 18 MiB download and 109 MiB in `/usr`. This is also the product's own named step. Before he runs it, we first record the extension refusing without QEMU (AC-006). Afterwards, should QEMU stay or be removed (`sudo apt remove qemu-system-x86 qemu-utils`)? His choice.
   - **Everything else in user space on the SSD, under `/var/tmp/ab27…`:** the pinned downloads (0.9 GiB); the VM (about 4 GiB after install); computer images pulled inside it (about 3.3 GiB compressed, about 11–13 GiB unpacked). **Peak ≤ 25 GiB of the SSD's 126 GB free.** Network: about 4.2 GiB. Nothing goes in `~/.lima`, `~/.cache/lima` or the founder's `~/.autobyteus`.
   - **Runs, one heavy run at a time:** P-2b first (770's P-3 walk adapted for Linux, about 30–45 minutes; it answers items 4, 5, 6 and 9 before the build), then the build, then the Computer Engine suites (CEL, PLC, RDC, CMP, CFA) with a real VM on test-owned nodes. The VM takes up to 8 vCPUs and 15 GiB of RAM while it runs, and the RAM is freed when it stops.
   - **Never touched:** the desktop node (29695), docker-8001/8002, their data, ports and containers, and the host's own Docker. Keys come only from the test vault.
   - **Afterwards:** Remove through the product; the scratch folders are deleted by exact name; we check that no `qemu-system`/`limactl` process, `~/.lima` or `~/.cache/lima` is left.

## 3a. Additions after the Mac PTM's review (2026-12-12)

> Superseded for the step texts by `design-spec.md` § The host check's steps (SR-007): the full table, including the ssh package per family, the too-old-QEMU text and the joining rule.

**1. What each distribution's card shows (DEC-001, DEC-002).** The package reads `/etc/os-release` (`ID`, `ID_LIKE`) and names one command:

| Family (`ID` / `ID_LIKE`) | x86_64 | arm64 | Source |
| --- | --- | --- | --- |
| debian, ubuntu (Debian, Ubuntu, Mint, Pop!_OS…) | `sudo apt install --no-install-recommends qemu-system-x86 qemu-utils` | `sudo apt install --no-install-recommends qemu-system-arm qemu-utils qemu-efi-aarch64` | measured here (apt simulate, Ubuntu 26.04, QEMU 10.2.1) |
| fedora (Fedora, RHEL-like) | `sudo dnf install qemu-system-x86-core qemu-img` | `sudo dnf install qemu-system-aarch64-core qemu-img edk2-aarch64` | Fedora mdapi: f44 10.2.2, f45 11.1.2 (`qemu-system-x86-core` requires `seabios-bin`) |
| arch | `sudo pacman -S qemu-base` | the same | archlinux.org: `qemu-base` 11.1.4 = qemu-img + qemu-system-x86 + virtiofsd |
| any other | "Install QEMU (`qemu-system-x86_64` or `qemu-system-aarch64`, and `qemu-img`) with your distribution's packages, then Install again." | | — |

The `/dev/kvm` group step (`sudo usermod -aG kvm $USER`, then log out and in) is added to the same line only when `/dev/kvm` exists but cannot be opened. On Fedora `/dev/kvm` is normally open to every user. Only the Debian/Ubuntu line is proven on a real host (here). The Fedora and Arch lines come from their package indexes and are named as untested (R-L4).
**The card's description stops saying "No administrator password" for every platform.** The description is one text for all platforms (the contract has no per-platform description), so it becomes: "…On a Mac it needs no administrator password. On Linux it needs QEMU from your distribution: one command, shown when you install." The zh-CN text changes the same way.

**3. The container never gets a root (DEC-004).** By the code: the roots go only to the VM (`compositions/computer-composition.ts:40` → `engineHostFolders` → the engine's `start { hostFolders }`). A container gets only its workspace (read-write), its node's run-memory folder (read-write, node kind) and each given shared folder at `/home/autobyteus/shared/<name>`, read-only (`computer-manager.ts:362-366`). **One gap:** `withinSharedRoots` also accepts a folder *equal to* a root (`within` is true for equality). `/home` is refused anyway (it contains the user's home), but an agent could share all of `/mnt`, `/media`, `/srv` or `/tmp`, as it can share `/Volumes` or `/private` on the Mac today. **Decision (Solution Designer, Mac PTM informed): a shared folder must be strictly inside a root, on both OS.** It is a one-line tightening with a unit test per root. Phase 2 proves it in a real run (CEL-03 terms, below).

**4C. A hosted arm64 runner with KVM: not available.** GitHub's hosted arm64 Linux runners expose no `/dev/kvm`. GitHub's answer in actions/runner-images#14062 (closed 2026-08-20): "the ARM64 hosted fleet doesn't surface a nested KVM device … nested virtualization isn't officially supported on GitHub-hosted runners in general". In #14549 a commenter reports that `/dev/kvm` was also gone from the `ubuntu-22.04-arm` and `ubuntu-24.04-arm` images on 2026-12-07 (screenshots). Cloud arm64 VMs generally have no KVM; bare-metal Graviton instances (`*.metal`) do, at an hourly price, which needs the founder's word and a cap. DEC-006 stays: **A**, an arm64 Linux machine (founder's word and cap), or **B**, linux-x64 now and arm64 as its own Task.

## 3b. Phase 2 plan additions (Mac PTM points 2 and 5)

- **Disk (founder 2026-12-12): the SSD may be failing; all VM and test data go on the HDD under `/home/ryan-ai/hdd_drive/ab27/`, nothing on the SSD.** This replaces `/var/tmp/ab27` in §3 above.

- **9p proven by real tests, not by reading** (CEL-03's terms): (a) a file the container's root writes into its workspace belongs to the node's user (`ownedByNodeUser: true`, uid 1000 here); (b) AC-003: inside the VM `/proc/mounts` shows the five roots as 9p `ro` and the computers folder `rw`, and a write by the VM's root into a root fails; inside the container only `shared/inputs` (read-only) and the workspace (read-write) are visible, and `/home`, `/mnt` etc. of the host are not. Also proven: a file under the HDD mount `/home/ryan-ai/hdd_drive` reads correctly through the `/home` export, and a root itself given as a shared folder is refused.
- **Secrets:** no secret or key in any file or log. Real provider keys come only through the test vault (`AUTOBYTEUS_TEST_VAULT`), never from `.env` or the environment. The CEL/PLC/RDC/CMP scripted evaluator stays as in 770.
- **One heavy run at a time** (`uptime` first). The founder's desktop node (29695), docker-8001/8002 and the host's Docker are never touched.
- **A cleanup report at the end:** the VM data under `/var/tmp/ab27…` deleted by exact name; no `qemu-system`/`limactl` process, `~/.lima` or `~/.cache/lima` left; QEMU left installed or removed, by the founder's choice.

## 4. Expected Phase 2 scope (unchanged from the Task, made precise)

- **Core** (`autobyteus-server-ts`): `SHARED_FOLDER_ROOTS.linux` (DEC-004) with unit tests. Nothing else.
- **Package** (`autobyteus-extensions/computer-engine`, still 1.0.0, unreleased): a table per platform (pins; `vmType: qemu` with `arch`, `mountType: 9p` and, on x86_64, SeaBIOS so no `ovmf` is needed; socket limit per OS); the KVM/QEMU/ssh check before any download, and again at `status` and `start`, with the exact step as the reason; `platforms` gains `linux-x64` (and `linux-arm64` per DEC-006); description texts (en, zh-CN) name the Linux need; licence notices; package tests with scripted checks.
- **Docs:** `docs/modules/computers.md`, `extensions.md` (Computer Engine section).
- **Tests:** widen the live suites' macOS gates; Linux roots in `computer-engine-live`; run them here with a real VM.
- **Release:** none without the founder's word (order: the app that reads contract v3, then the package, then the catalog entry). Merges into `personal` only after telling the PTM.

## 5. Risks to know

- **R-L1:** `/dev/kvm` access depends on an active local session on desktops. When it is lost, the next engine start fails and names the step. A running VM is not affected.
- **R-L2 (FU-770-01, pre-existing):** computers can reach the host's loopback services. On this machine that includes the founder's node, and tests never call it.
- **R-L4:** only Debian/Ubuntu can be proven here. Fedora/Arch/openSUSE get their own command named, but untested.
- **Open until P-2b:** 9p file ownership, the nested writable folder, and SeaBIOS boot of the amd64 image. If one of them fails, I come back before building (for example, to virtiofs with its own checks, or UEFI with `ovmf` in the step).
