# Investigation Notes — autobyteus-27 Computer Engine on Linux hosts

## Investigation Meta

- Package identifier: autobyteus-27-computer-engine-linux
- Request / ticket: Project Task autobyteus-27 (project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda), delegated by `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`); the Linux part of the Mac node's autobyteus-770 (DEC-013, its Task autobyteus-800 on the Mac)
- Workspace root: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux`
- Repository mode: Git
- Task worktree / branch: the path above, branch `design/autobyteus-27-computer-engine-linux`
- Resolved base remote / branch / revision: `origin/personal` @ `a8d348cd22` (fetched 2026-12-12 04:50 CET; includes the 770 merge `fb93de87c9` and its archive `b9ce77d6bb`)
- Finalization target remote / branch: `origin/personal` (the PTM is told before any merge; it checks with the Mac PTM)
- Second repository: `AutoByteus/autobyteus-extensions` `main` @ `ac4ed3d` (read-only clone in `/tmp/ab27-ro/ext`; not cloned for work yet)
- Bootstrap result: worktree created from the fetched base; no blocker. The shared checkout (`autobyteus-workspace`, 15 commits behind) was not touched.
- Current solution revision ID: SR-001
- Authorities read: solution-designer `SKILL.md`; `references/requirements-engineering.md` (in full); `references/ticket-scope.md` (in full); `TESTING.md` §Environments, §Rules; the Task autobyteus-27 (get_project_task, 2026-12-12); `linux-slice-handoff.md`, `770-follow-ups.md`; 770's `requirements-doc.md`, `investigation-notes.md` (in full), `design-spec.md` (lines 1-351: contract, spines, file mapping, risks); the package `computer-engine/server/index.mjs` and `extension.json` at `ac4ed3d`; my semantic memory notes.
- Investigation status: **Phase 1 (read-only) complete.** Items 1, 2, 3, 7, 8 answered by reading and read-only probes; items 4, 5, 6, 9 need a VM on this machine (P-2b), which waits for the founder's yes (Task constraint 1).

## Initial Request And Clarifications

- Task (2026-12-12): bring the Computer Engine extension to Linux hosts (x86_64 and arm64; a node not in a container): Install; computers of both kinds ready; the same checks as 770's AC-002…AC-004 and AC-007. No administrator beyond one named step. Isolation not weaker: every computer in a container inside a VM; the agent's browser and commands never on the host. 770's REQ-011 / UC-011 / AC-010.
- Phase 1: investigate with read-only probes (P-2 items 1–9), then send a recommendation to the PTM before building; the PTM takes it to the founder and the Mac PTM.
- Constraints: founder's yes before any install or heavy run (name what and how much disk; prefer the SSD); never touch the founder's running AutoByteus (desktop node 29695, docker-8001/8002, their data, ports, containers); DESIGN/TESTING/RELEASE.md apply; no release without his word (order: app, package, catalog entry); tell the PTM before any merge; no change to `scripts/public/docker/`, TESTING.md, RELEASE.md, DESIGN.md without his yes.

## Source Log

| Date | Type | Source / Command | Why | Finding |
| --- | --- | --- | --- | --- |
| 2026-12-12 | Doc | 770 `linux-slice-handoff.md`, `requirements-doc.md`, `design-spec.md`, `investigation-notes.md` | what exists, what Linux must deliver | contract C-1/C-2 OS-independent; one Linux gap in core (`SHARED_FOLDER_ROOTS`); package darwin-arm64 only |
| 2026-12-12 | Code | package `computer-engine/server/index.mjs` @ `ac4ed3d` | what the Linux build changes | darwin-only: `PLATFORM`, `PINS`, `vmType: vz`, `arch: aarch64`, `mountType: virtiofs`, `UNIX_PATH_MAX = 104` and its macOS text, separate macOS CLI pin. OS-independent: queue, cancel, stamp, download/verify, install order, `status`, lifecycle stop |
| 2026-12-12 | Code | `src/computers/computer-folders.ts:66-95` | item 8 | roots darwin only; Linux → no root → every shared folder refused; `engineHostFolders` passes the roots read-only + computers folder writable |
| 2026-12-12 | Code | grep `darwin\|process.platform` in `src/computers`, `src/application-computers`, `src/extensions` | other OS gates | none besides the roots; `thisPlatform()` gives `linux-x64` / `linux-arm64`; `ExtensionCard.vue:206` already labels both |
| 2026-12-12 | Code | live suites `tests/e2e/computers/*live*`, `tests/e2e/applications/application-computers-live…` | test scope | every suite is gated `process.platform === "darwin"`; `computer-engine-live` asserts `darwin-arm64` and lists `/Users /Volumes /private` |
| 2026-12-12 | Command | host facts, `/dev/kvm`, udev rules, `loginctl`, KVM ioctl (evidence/P-2/readonly-probes.md) | item 1 | see Runtime findings |
| 2026-12-12 | Command | `apt-cache policy/show`, `apt-get -s install` (no root, simulated) | item 2 | QEMU 10.2.1 available; sizes measured |
| 2026-12-12 | Code | Lima v2.3.1 source (`pkg/driver/qemu/*`, `pkg/limayaml/defaults.go`, `pkg/qemuimgutil`, `pkg/sshutil`) | items 2, 4 | firmware lookup, mount types, 9p vs virtiofs read-only, host tools needed, TCG fallback |
| 2026-12-12 | Web | Lima `SHA256SUMS` v2.3.1, Ubuntu `release-20261129/SHA256SUMS`, `curl -I` sizes; Docker static streamed to `sha256sum` | item 3 | pins and sizes (evidence file) |
| 2026-12-12 | Command | `ps --forest`, `ss -ltnp` (read-only) | what not to touch; how the desktop node runs | desktop node: AppImage as `ryan-ai`, `app.js --port 29695 --data-dir /home/ryan-ai/.autobyteus/server-data`, listening on `0.0.0.0:29695`; docker-8001/8002 servers run as root in containers |
| 2026-12-12 | Command | `df`, `findmnt` | item 7, disk | `/` SSD 126 GB free; `/home/ryan-ai/hdd_drive` HDD mount inside `/home`; `/tmp` tmpfs 16 GiB |

## Existing Use Cases And Supported Product Paths (on Linux, today)

| Path | Current behavior on a Linux node | Evidence |
| --- | --- | --- |
| Extensions page, Computer Engine card | not in the catalog yet; with a catalog entry `platforms: ["darwin-arm64"]` → `notAvailableHere` `platform` | 770 C-1; `extension-availability.ts` |
| `create_computer` | `COMPUTER_PLATFORM_NOT_SUPPORTED` "the Computer Engine has no build for linux-x64" (or "does not offer" / "cannot be read now" without a catalog item) | 770 C-3 refusal rule |
| A shared folder | refused: no shared-folder root on Linux | `computer-folders.ts:70-78` |
| A Linux node in Docker (docker-8001/8002 kind) | `COMPUTER_PLATFORM_NOT_SUPPORTED` `container` | 770 C-3 rule 1 |

## Relevant Codebase And Technical Facts

| Component | Current | Implication for Linux |
| --- | --- | --- |
| Core (`ComputerEngine`, `ComputerEngineRole`, `ComputerDocker`, refusal rule, `onStopping`, `ctx.shortDir`) | OS-independent | no change beyond the roots (confirmed by grep) |
| `SHARED_FOLDER_ROOTS` | darwin only | add `linux` roots (DEC-004) with tests |
| Package `vmYaml` | vz, aarch64, virtiofs | per platform: `vmType: qemu`, `arch: x86_64` / `aarch64`, `mountType: 9p` (DEC-003), x86_64 `firmware.legacyBIOS: true` (DEC-005) |
| Package `PINS` | darwin only, a separate macOS CLI | a pin table per platform; on Linux one Docker tarball gives `dockerd` (VM) and `docker` (host) |
| Package socket check | 104 bytes, macOS text | per OS: 108 on Linux; neutral text |
| Package `install` | refuses another platform; checks socket length first | on Linux also checks `/dev/kvm` access and QEMU before any download (DEC-002) |
| Package `limactl` environment | only PATH, HOME, LIMA_HOME | QEMU found on `/usr/bin`; no AppImage `LD_LIBRARY_PATH` reaches QEMU; Lima's cache lands in `ctx.dir/home/.cache` |

## Runtime, Probe, Or Reproduction Findings

All read-only (evidence/P-2/readonly-probes.md).

| Item | Method | Observation | Established |
| --- | --- | --- | --- |
| 1 `/dev/kvm` | `ls -l`, `getfacl`, udev rules, `loginctl`, `open(O_RDWR)` + `KVM_GET_API_VERSION` from the shell and from `systemd-run --user` | `root:kvm 0660` + ACL `user:ryan-ai:rw-` from `TAG+="uaccess"` (70-uaccess.rules); user not in `kvm`; both opens return API 12. The ACL follows the active local seat session (moves on a user switch; none on a host without a local session). `kvm_intel` nested=Y | Measured |
| 1 the step to name | udev + Lima source | no `/dev/kvm` at all → virtualization off in firmware (or a VM without nested virtualization): no OS step fixes it; `/dev/kvm` present but not openable → `sudo usermod -aG kvm $USER`, then log out and in. Lima itself only warns and falls back to TCG when `/dev/kvm` is missing (`qemu.go:1285`), so the package must check, not Lima | Measured (code) |
| 2 QEMU from the distribution | `apt-get -s`, `apt-cache` | Ubuntu 26.04: QEMU 10.2.1; `--no-install-recommends qemu-system-x86 qemu-utils`: 19 packages, 18 MiB download, 109 MiB installed (`qemu-system-x86` 66 MiB, `qemu-utils` 12 MiB, `qemu-system-data` 19 MiB); + `ovmf` 25/129 MiB. Lima wants QEMU ≥ 6.2 (hard 4.0) on Linux | Measured |
| 2 firmware | Lima `qemu.go:1370-1446` | x86_64 UEFI needs `ovmf`; `firmware.legacyBIOS: true` needs only SeaBIOS (a dependency of `qemu-system-x86`). aarch64 needs UEFI (`qemu-efi-aarch64`) | Measured (code); the Ubuntu cloud image booting with SeaBIOS is P-2b |
| 2 bundling QEMU | upstream releases, Debian package sizes | QEMU publishes source only, no static system-emulator builds. Bundling = AutoByteus builds `qemu-system-{x86_64,aarch64}`, `qemu-img` and SeaBIOS/EDK2 for two CPUs, publishes them under GPL-2.0 with the corresponding source, and rebuilds for every QEMU security fix (device emulation is the guest-to-host attack surface). Estimated 30–60 MiB per platform (Ubuntu's binaries alone 66 + 12 MiB with shared libraries outside). It removes the QEMU step but not the `kvm` group step on hosts without a seat ACL | Estimated (no build made: not read-only) |
| 3 pins | upstream SHA256SUMS, streamed hash | linux-x64: Lima 37.5 MiB, Ubuntu amd64 806.4 MiB, Docker 75.2 MiB = **0.90 GiB**; linux-arm64: 33.5 + 885.4 + 67.5 = **0.96 GiB**; the arm64 image and Docker pins equal the Mac's | Measured |
| 4 host folders | Lima source | 9p (Lima's default on Linux): `-virtfs …,security_model=none,readonly=on`, read-only **enforced by QEMU on the host**; virtiofs on QEMU: read-only only inside the guest (virtiofsd#97) and needs the `virtiofsd` package. Ownership with `security_model=none`: QEMU (the node's user) creates the files, so they should belong to the node's user; nested writable computers folder inside read-only `/home`, and `/home/ryan-ai/hdd_drive` (another file system under the `/home` export; QEMU's `multidevs` default `warn`) | Code read; **measure in P-2b** |
| 5 host reach | Lima docs, 770 P-1 | QEMU user-mode network: `host.lima.internal` = 192.168.5.2 = the host's loopback; ports a container publishes on the VM's `127.0.0.1` are forwarded by Lima's host agent to the host's `127.0.0.1` | Documented; **measure in P-2b** |
| 6 limits | 770 P-3 | the same guest image and rootful Docker as on the Mac (cgroup v2: `memory.max`, `cpu.max` enforced there) | **measure in P-2b** |
| 7 socket path | `df`, arithmetic | default app data `/home/<name>/.autobyteus/server-data`; longest socket `68 + len(name)` bytes; Linux limit 108, user names ≤ 32 characters → always fits with the default folder (75 bytes here) | Measured |
| 8 roots | `findmnt`, Docker Desktop for Linux and Mac precedent | candidates `/home`, `/mnt`, `/media`, `/srv`, `/tmp` (DEC-004) | Decision |
| 9 start/stop/size/cleanup | — | needs a VM | **P-2b** |
| — the desktop node | `ps`, `ss` | runs as `ryan-ai` from the AppImage, data `/home/ryan-ai/.autobyteus/server-data`; its processes are AppArmor `autobyteus-desktop-1000 (unconfined)` (memory note), so QEMU started from it is unconfined | Observed; QEMU from a packaged app is P-2b/API-E2E |
| — test disk | `df` | `/tmp` is a 16 GiB tmpfs (RAM) → VM data for tests goes to `/var/tmp/ab27…` on the SSD | Measured |

## External Contracts, Standards, And Dependencies

| Dependency | Linux fact | Licence | Risk |
| --- | --- | --- | --- |
| Lima 2.3.1 (Linux tarballs) | QEMU driver; needs `qemu-system-<arch>`, `qemu-img`, `ssh` on PATH; firmware as above | Apache-2.0 | same version as the Mac (one release line) |
| QEMU (distribution) | 10.2.1 on Ubuntu 26.04; 6.2 on 22.04 (Lima's recommended minimum) | GPL-2.0, from the distribution (we ship nothing of it) | version spread across distributions; security updates by the distribution |
| KVM | `/dev/kvm` openable by the node's user | kernel | seat ACL only during a local session; servers need group `kvm` |
| Ubuntu 26.04 cloud images release-20261129 | amd64 and arm64 | redistributable | R-2 of 770 (rebuild cadence) |
| Docker 29.10.2 static (linux x86_64 / aarch64) | engine for the VM and CLI for the host in one tarball | Apache-2.0 | — |

## Persisted Data And State Facts

- Same as 770: `computers.json` unchanged; the extension's `ctx.dir` and `ctx.shortDir` (`<app data>/vm/<6 hex>`) hold everything; Remove deletes both. On Linux Lima's cache goes to `ctx.dir/home/.cache/lima` (HOME is set there; no `XDG_*` passed).
- The QEMU packages, when the user installs them, are the user's system state: Remove does not and cannot remove them (no administrator rights).

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| U-L1 | Unknown | 9p ownership: a file the container's root writes into the computers folder belongs to the node's user | P-2b |
| U-L2 | Unknown | the writable computers folder (in `/home/…/.autobyteus`) mounted inside the read-only `/home` export works with 9p; a file under the HDD mount `/home/ryan-ai/hdd_drive` reads correctly through the `/home` export (`multidevs`) | P-2b |
| U-L3 | Unknown | Ubuntu 26.04 amd64 cloud image boots with SeaBIOS (`legacyBIOS: true`) | P-2b |
| U-L4 | Unknown | host reach, port forwarding, limits, start/stop times, disk, cleanup on this machine | P-2b |
| U-L5 | Unknown | linux-arm64: no arm64 Linux machine with KVM on this node; the founder's Mac (M1 Max) has no nested virtualization | DEC-006 (needs the founder) |
| R-L1 | Risk | the seat ACL disappears when the user's local session ends or another user takes the seat: a running VM keeps its open `/dev/kvm`, the next start fails with the named step | design: the package checks at Install, `status` and `start` |
| R-L2 | Risk | every computer can reach every service on the host's loopback (FU-770-01, pre-existing on the Mac); on this machine that includes the founder's node on 29695 | not weakened; tests never call it |
| R-L3 | Risk | the VM sees the roots read-only with the node user's rights (its home, `~/.ssh` included), as on the Mac (`/Users`) | same boundary as the Mac; containers see only their bind mounts |
| R-L4 | Risk | other distributions' package names and paths (Fedora, Arch, openSUSE) are not testable here | DEC-002: text per distribution family from `/etc/os-release`; Debian/Ubuntu proven, others named as unverified |

## Requirement Implications

- No contract change: the Linux build is the package's per-platform pins, VM description, checks and texts, plus core's Linux roots.
- "No administrator beyond one named step": with the distribution's QEMU the step is one command (QEMU; plus group `kvm` only where `/dev/kvm` is not openable); bundling QEMU would remove it on desktops with a seat ACL but adds a GPL binary we must build and patch (DEC-001).
- "Isolation not weaker": 9p with QEMU's host-side `readonly=on` keeps the roots read-only against the VM itself, as vz does on the Mac; virtiofs on QEMU would not (DEC-003).
- arm64 cannot be proven on this node (DEC-006).

## Notes For Architecture Design

- Per-platform table in the package (pins, `vmType`, `arch`, firmware, mount type, socket limit, prerequisite check and its text).
- Prerequisite check before any download in `install`, again in `status` and `start` (reason as message; core: card Failed with the reason; `COMPUTER_START_FAILED` with the reason).
- Linux live suites: widen the gates, platform-dependent roots in `computer-engine-live`.
- P-2b = 770's P-3 walk (`engine-part.mjs`, `walk.mjs`) adapted for linux-x64.

## Supplement Inventory

| Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/P-2/readonly-probes.md` | raw read-only probe output | UC-001…UC-006 | current | evidence, no approval |
| 770 `linux-slice-handoff.md`, `770-follow-ups.md` (Task context files) | the Mac team's input | all | input | — |

## P-2c — 9p freshness (2026-12-12, Measured)

- Asked by autobyteus-808 (REQ-010). Real VM, two runs, cleaned up.
- Probe: `probes/p2b/fresh-linux.mjs`. Evidence: `evidence/P-2c/summary.md`, `fresh.json`, `fresh-run2.json`.
- Lima's read-only default `fscache` (`defaults.go:47`) serves a changed file's old contents for more than 30 s. New and deleted files show at once.
- `mmap` and `none` show every change at the first poll (≈0.08 s).
- 100 MB read from the host page cache: `mmap` 0.17 s, `none` 1.1 s, `fscache` 0.16 s / 0.08 s.
- Lima writes the 9p options into cloud-init's mounts at every start (`cidata.go:259`), but the mount in force is the previous boot's option. On the first boot after Install the mounts are new and take the option at once.
- Decision: DEC-009 (`mmap` on every 9p mount).

## Kept computers (808 scope change, 2026-12-12): answer to the PTM (Read from the package @ ac4ed3d; P-2b measurements)

- Nothing in the package or the Linux build wipes the VM at start or assumes a clean Docker state.
  - `start` boots the existing instance after rewriting `lima.yaml`.
  - Docker's data is on the VM disk; dockerd is enabled at boot.
- The VM disk is deleted only by:
  - an unfinished install (`clearUnfinished`);
  - an Update with changed pins (`setUp`);
  - a failed set-up;
  - Remove.
- Leftover containers are removed by core (`computer-manager.ts` `sweepAtStart` :327, `removeIdle` :277), not by the package.
- Points for 808:
  - bind mounts are fixed at container creation, so a kept computer whose folder place changes needs its container recreated;
  - the node's stop is usually a forced VM stop (3 s graceful against ≈ 15 s measured);
  - an Update with changed pins loses kept computers.
- 27's design is unaffected. A start/stop contract change is adopted at the rebase.
