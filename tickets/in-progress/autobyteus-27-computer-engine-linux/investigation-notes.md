# Investigation Notes — autobyteus-27 Computer Engine on Linux hosts

## Investigation Meta

- Package identifier: autobyteus-27-computer-engine-linux
- Request / ticket: Project Task autobyteus-27 (project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda), delegated by `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`); the Linux part of the Mac node's autobyteus-770 (DEC-013, its Task autobyteus-800 on the Mac)
- Workspace root: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux`
- Repository mode: Git
- Task worktree / branch: the path above, branch `design/autobyteus-27-computer-engine-linux`
- Resolved base remote / branch / revision: `origin/personal` @ `631ac539d6` (SR-013, L10); original `a8d348cd22` (fetched 2026-12-12 04:50 CET; includes the 770 merge `fb93de87c9` and its archive `b9ce77d6bb`)
- Finalization target remote / branch: `origin/personal` (the PTM is told before any merge; it checks with the Mac PTM)
- Second repository: `AutoByteus/autobyteus-extensions` `origin/main` @ `43c5911aff` → `feat/autobyteus-27-computer-engine-linux` (original `ac4ed3d` → IR-001 `4230519`), `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions`; target main
- Bootstrap result: worktree created from the fetched base; no blocker. The shared checkout (`autobyteus-workspace`, 15 commits behind) was not touched.
- Current solution revision ID: SR-013; 808 merged, package edits held for Mac -819
- Authorities read: solution-designer `SKILL.md`; `references/requirements-engineering.md` (in full); `references/ticket-scope.md` (in full); `TESTING.md` §Environments, §Rules; the Task autobyteus-27 (get_project_task, 2026-12-12); `linux-slice-handoff.md`, `770-follow-ups.md`; 770's `requirements-doc.md`, `investigation-notes.md` (in full), `design-spec.md` (lines 1-351: contract, spines, file mapping, risks); the package `computer-engine/server/index.mjs` and `extension.json` at `ac4ed3d`; my semantic memory notes.
- Phase 1 snapshot (historical, including tables through P-2 below): **Phase 1 (read-only) complete.** Items 1, 2, 3, 7, 8 answered by reading and read-only probes; items 4, 5, 6, 9 need a VM on this machine (P-2b), subsequently run with the founder’s yes (prior contract).

## Initial Request And Clarifications

- Task (2026-12-12): bring the Computer Engine extension to Linux hosts (x86_64 and arm64; a node not in a container): Install; computers of both kinds ready; the same checks as 770's AC-002…AC-004 and AC-007. No administrator beyond one named step. Isolation not weaker: every computer in a container inside a VM; the agent's browser and commands never on the host. 770's REQ-011 / UC-011 / AC-010.
- Phase 1: investigate with read-only probes (P-2 items 1–9), then send a recommendation to the PTM before building; the PTM takes it to the founder and the Mac PTM.
- Constraints: founder's yes before any install or heavy run (name what and how much disk; HDD only; DEC-007/011); never touch the founder's running AutoByteus (desktop node 29695, docker-8001/8002, their data, ports, containers); DESIGN/TESTING/RELEASE.md apply; no release without his word (order: app, package, catalog entry); tell the PTM before any merge; no change to `scripts/public/docker/`, TESTING.md, RELEASE.md, DESIGN.md without his yes.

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
| `SHARED_FOLDER_ROOTS` | darwin only | DEC-004 withdrawn; no Linux roots |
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
| — test disk | `df` | `/tmp` is a 16 GiB tmpfs (RAM); former SSD plan withdrawn, DEC-007 HDD only | Measured |

## External Contracts, Standards, And Dependencies

| Dependency | Linux fact | Licence | Risk |
| --- | --- | --- | --- |
| Lima 2.3.1 (Linux tarballs) | QEMU driver; needs `qemu-system-<arch>`, `qemu-img`, `ssh` on PATH; firmware as above | Apache-2.0 | same version as the Mac (one release line) |
| QEMU (distribution) | 10.2.1 on Ubuntu 26.04; 6.2 on 22.04 (Lima's recommended minimum) | GPL-2.0, from the distribution (we ship nothing of it) | version spread across distributions; security updates by the distribution |
| KVM | `/dev/kvm` openable by the node's user | kernel | seat ACL only during a local session; servers need group `kvm` |
| Ubuntu 26.04 cloud images release-20261129 | amd64 and arm64 | redistributable | R-2 of 770 (rebuild cadence) |
| Docker 29.10.2 static (linux x86_64 / aarch64) | engine for the VM and CLI for the host in one tarball | Apache-2.0 | — |

## Persisted Data And State Facts

- Pre-808 only: `computers.json` unchanged; the extension's `ctx.dir` and `ctx.shortDir` (`<app data>/vm/<6 hex>`) hold everything; Remove deletes both. On Linux Lima's cache goes to `ctx.dir/home/.cache/lima` (HOME is set there; no `XDG_*` passed).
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
| R-L3 | Risk | the VM sees the roots read-only with the node user's rights (its home, `~/.ssh` included), as on the Mac (`/Users`) | obsolete exposure forbidden under 808 |
| R-L4 | Risk | other distributions' package names and paths (Fedora, Arch, openSUSE) are not testable here | DEC-002: text per distribution family from `/etc/os-release`; Debian/Ubuntu proven, others named as unverified |

## Requirement Implications (SR-012)

- Current status: old branch static evidence only, no old-contract work authorized. Authority for the replacements is 808 via the PTM; Linux must realize that behavior on QEMU. No top-level exports. Keeping a computer makes loss of the VM on update unacceptable. Old folder and update acceptance would approve the wrong behavior.
- Keep one distribution-admin step (QEMU + kvm group only if needed), host-enforced read-only via 9p, and check loss of seat before every required boot. No arm64 proof here.
- Earlier measurements are evidence of feasibility or risk, not validation of final C-2.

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
- Historical assessment superseded: preservation and restart affect 27, SR-012.

## SR-012 — evidence on resumption, 2026-12-12

### Authority, holds and supplement inventory (continuation)

PTM updated autobyteus-27 (Mac -800) Phase 2, comments and urgent messages. Read both pairs of attachments; **external Mac references only**, same basenames are not this ticket's files. Directory M = `/home/ryan-ai/.autobyteus/server-data/memory/agents/project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805/received_files/project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`. Also in saved Task context. Earlier `808-requirements-doc.md` draft is not authority.

| Source (M unless noted) | Owner, purpose / related IDs | Revision and standing |
| --- | --- | --- |
| linux-handoff-note.md | Mac 808 SD, exact Linux conditions UC-004…009 | after 808 ARCH-REV-002, incl. CR-6 extensions d2bf61e and DEC-041; SHA256 68d99ddb68f3f0aa70553aa3ff10bb3bff22b7da618c0dabb59db8963c4cca58 |
| design-spec.md | Mac 808 SD, C-A…D, H/I, DS-001…016b, Linux integration boundary | SR-020 header; ARCH-REV-002 passed SR-018 (507a322ab2), SR-019 size exception, SR-020 UIS-006; SHA256 872c3961196b1b65bca016c979c53733254485e228a6af385f223f437c11530a |
| requirements-doc.md | Mac 808 SD, UC-004…009 and 808:AC-012 | approved under founder delegation SR-016, header SR-020, clarifications through SR-022 (1232126e22); SHA256 0d8fec3d20f8c83e75ae3f7a99e68a08fc4fb0a15910691c645e2fce34f4156c |
| Direct message Embedded Node `solution_designer_203abb71c38646eba7fc166f1d02fb3c` | 808 SD correction to that attachment | SR-023 fd8519f495 (not landing). AC-004 exactly four = two added plus writable AutoByteus-Shared and computers. AC-005 no other host folders or app data; those two mandatory exceptions. Confirms mmap + every-boot check, leaves size to Linux. No semantics change. |
| shared-folders-flow.md | 808 SD, product behavior and warnings, UC-004…009 | approved SR-016, copy 507a322ab2 SHA256 e024f7f82868fc958db6a44cca04da6089c11ddca8b31c3c89cb2bbdaea875e0. Approved mock by reference only, autobyteus-web-design 0ef290c6 merged cf2251e8, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-folders-808/ui-ux-spec.md` + visual references. Not independently re-approved or copied here. |
| ticket phase1-recommendation.md; folder-sharing-handoff-to-mac.md | Linux SD, DEC-001…009, split | historical; DEC-007 HDD supersedes SSD, no old roots |
| ticket evidence/P-2b, P-2c, P-2d summaries and raw logs; probes/p2b | Linux SD, UC-001…005 | earlier dependencies only; don't rerun |
| ticket implementation-handoff.md + revision record; evidence/IMP; code/design review reports and revision records; evidence/API and API/E2E records, probes/api-e2e | respective roles, UC-001…006 | historical IR-001, ARCH-REV-001…003, CRR-001, API-04…07; no credit for revised build |
| ticket ir-001-delta-for-808.md | Linux SD, static delta UC-004…009 | sent to PTM for Mac; supporting evidence, no approval force |

All five consumers confirmed HOLD (implementation, code and architecture review, API/E2E, delivery). Reports: zero local ticket jobs or queued work, VM removed, no additional active consumer known. No remote queue assertion. Historical artifacts preserved (API HOLD recorded core 6a4ba6a4cc). PTM has the delta and requested both landings; personal cd5720b8f0, main ac4ed3ddee and Mac document or CR commits do **not** establish them. No fetch/rebase, build, probe, test or VM operation this round. No QEMU refusal or swap divergence observed on final C-2 because it has not been run.

### Source trace after approval (static unless labelled)

Authorities: design-principles, design-examples 4/7/11/12, design-spec template, workspace DESIGN.md, TESTING.md, AGENTS, GLOSSARY.md:640–663, docs/design-cases.md cases 48/49, [migration guideline sections 1–2](../../../autobyteus-server-ts/docs/design/data_migration_guideline.md) at core 6a4ba6a4cc. No closer applicable DESIGN files. Commands: `git status -sb`, `git diff --name-only <base> HEAD`, `git show <rev>:<path> | nl -ba`, `git grep -nE` for hostFolders / engineHostFolders / vmPathOf / removeLeftovers / engineStopping / isSetUp / checkLinuxX64Host / sharedFolders / stamp / load across both repos excluding tickets; read logged fixtures, no executable test. Two untracked SDK dist directories in core pre-existed; not evidence. E = extensions 4230519, I = computer-engine/server/index.mjs there. W = core 6a4ba6a4cc, paths below under autobyteus-server-ts. These are **pre-808**. M is target path evidence, not locally landed code.

| ID | Files / lines; findings | Implication / unknown |
| --- | --- | --- |
| L1 | W src/extensions/services/extension-manager.ts:68–77,111–171,441–479,521–533 unload tells listeners before stop; update stage calls install with persistent dirs **before** package swap. Failure records error, discards staged package, may start installed code. W src/extensions/server-parts/server-part-host.ts:9–11,83–123 fresh load URL, stop/status 5 s; docs/modules/extensions.md:59,111–151 single module, role + resize; E scripts/lib/extension-package.mjs:39–42 packs one server file. | staging does not undo VM changes; verify retry including failure between stamp and package swap, no assumed rollback. |
| L2 | E I:32–99,103–125,126–252,371–387,413,438–463,555–618; hashes and host steps, isolated client, shared Docker artifact, four-hash comparator, unconditional download set and destructive mismatch. E tests/computer-engine.test.mjs:140–157,171–235,392,475–495,565ff encodes these. See static note for counts and exact calls. | replace expectations; distinguish logical installs from physical bytes; valid updates cannot enter fresh cleanup. |
| L3 | W src/compositions/computer-composition.ts:39–62 wires manager/engine/role/listener; src/computers/computer-manager.ts:108–148,277–329,362–378,443–475 availability, bindings and temporary sweep; computer-engine.ts:44–117 cached return, epoch, docker connect, removes host containers; computer-engine-role.ts:68–105 refusals and action; computer-folders.ts:70–95 roots. E I:302–318,358–364,395–418,619–685 parses pairs, ignores new target, skips all running transitions. | not adequate for listed/kept contract; M C-A…D, H/I, DS-002/005/008/011/014…016b and CR-6 govern. |
| L4 | W tests/e2e/computers/computer-engine-live.e2e.test.ts:137,285–288,511,610–657,720–804 old status, records, arbitrary share, root checks, temporary shutdown/update races. helpers/test-engine-host.mjs:36–44,77–81 raw pairs and endpoint; plain-computer-live.e2e.test.ts:85,105–140 empty hostFolders; computer-live.e2e.test.ts:374–385,702–705 path/refusal. W package.json:15–22 owns prepare:shared/prepare:source. E I:109 and ui/index.html:23–39 old status and no resize. | gates alone insufficient; include setup, record paths and affected indirect consumers. |
| L5 | Read-only existing fixture review: evidence/P-2b/walk.json:23–30,57–89,128–145 real Docker 29.10.2, prior 9p exports, writes resisted remount, workspace uid=1000; walk-run1-system-path.log Lima rejects system targets. P-2c above; P-2d/space.json spaced path. API-06 stop ~0.1 s unexplained per api-e2e-test-progress.md. M design:377–398 and requirements “Architecture Phase Input” record Mac P-1/P-2 (older Lima/Docker → current, retained volumes, forced stop) not Linux. | real prototypes for dependencies, not final proof. New /host/r and /host/w, changed-list reboot, 12 exports, DS-015 and exact cleanup must be measured anew. |

The five Linux criteria are in requirements-doc.md, corrected via SR-023. Separate possible fixture gap: `/tmp` here is tmpfs, not another disk; HDD under `/home`; system `/opt` not an authorized scratch area. No evidence that this machine already provides every allowed, isolated path. Do not equate tmpfs with another disk or create paths on founder's system. Exact cases stay open pending safe fixtures. No other user data inspected.

## SR-013 — ARCH-REV-004 recovery evidence, 2026-12-12

Linux design-only finding on SR-012 (2e77051eda), not a change to approved requirements, not a Linux runtime failure. Read design-review-report.md and architecture-review-revision-record.md in full. Reused the complete phase gates and authorities from SR-012 in this conversation. Task and comments refreshed. W/E still pre-808; M is design evidence only. Static source reads (`nl -ba`, `sed`, `git grep`); no program, probe, fetch or test run. W paths below under autobyteus-server-ts except Web = autobyteus-web. EM = `src/extensions/services/extension-manager.ts`.

| ID | Trace and evidence | Consequence |
| --- | --- | --- |
| L6 / AR27-004 | I:187–215,378–382,596–599,619–627,651–660 renders one “Install again” suffix. `src/extensions/server-parts/server-part-host.ts:32–45,135–170` gives install only context and progress, not the operation. EM:111–136,332–360,414–426,441–479 invokes the same hook; status not ready still installed. Web `components/settings/extensions/ExtensionCard.vue:33–39,64–104,191–203` shows Install again only in failed state. W `src/computers/computer-engine-role.ts:88–98,108–114` relays start error. | Preserve fresh wording only for fresh setup. Status and action start know their own entry. An existing valid setup may reach the shared hook via Update **or** Install. No fictional ctx.operation. |
| L7 / AR27-005 | M:272–277,447,906 claims old version works; EM:447–479,482–514 stages into same data and short dirs, then on failure may reload old code. I:416–435,463–493 conflates unreadable setup with missing and treats missing limactl as absent. P-2 ACL can expire before maintenance. | A readable previous C-D is necessary, not sufficient, for safe admission. Host/guest programs can have changed before its commit. Prevent false Ready and destructive fresh cleanup across process reload, not merely in a transient flag. No evidence of actual 808 binaries or QEMU behavior. |
| L8 / AR27-006 | W `src/extensions/packages/extension-package-installer.ts:26–45,51–63` verified stage; clear .old → move installed aside → rename staged → remove .old. EM:441–462 catches all rejections alike, discards staged only. `src/extensions/storage/installed-extension.ts:12–26` reads only package/extension.json. EM:87–102,310–360,375–378 plus Web `stores/extensionsStore.ts:70–71,102–154,174–190` and Card L6: catalog must verify, item must be installed with a newer version to Update. | Failed publish after move can leave none; error hidden, verified offer shows Install, otherwise possibly no item. Successful publication with failed cleanup leaves current version and a failure message but no Update. Even if Install restores missing package, EM:117 vs :132,358 does not clear prior update failure. |
| L9 / shared boundary | W `src/extensions/storage/extension-state-store.ts:24–46`, `src/extensions/services/extension-install-sweep.ts:22–39`, EM:229–236,278–283,414–439: state entry is separate from readable package. Sweep cannot republish .old. Install may change enablement. W `docs/modules/extensions.md:181–198` promises retained old version on failed Update. W `tests/unit/extensions/extension-manager.test.ts:211–224` throws **inside** install before publication; `extension-parts.test.ts:170–181` covers successful swap only. | Neither case covers post-mutation or publication failures. A common installer decision is necessary; the part no longer has control. No admission to change shared core here. |

PTM received ARCH-REV-004 and the publication prerequisite request for 808. 808 ownership confirmed; reviewed corrections and landing evidence pending. Authoritative supplements for this round: prior inventory plus Linux reviewer report and record (ARCH-REV-004, Fail 9.2, AR27-004…006 High, UC-002/003/005/007/009). The receipt in the architecture-review record identifies the failure baseline.

## SR-013 — merged evidence and supplement inventory, 2026-12-13

PTM RESUME after the previous full pause; refreshed saved Task including comments. Same phase gates already read in this conversation. Workspace DESIGN.md, applicable AGENTS and server migration guideline unchanged vs original base; read changed TESTING.md hunks (including clean module-cycle, licensing and artifact gates), GLOSSARY.md:663–709, skill and handoff again. Files inspected using git show/diff/status/log/ls-tree, nl, sed, rg, sha256sum and nonempty-line count. **No build, live probe, test, install, fixture or host change in this round.** No real QEMU evidence for v4.

### L10 — landed bases and local recovery

- GitHub `git ls-remote --exit-code origin refs/heads/<branch>`, explicit no-tags fetch of each branch, `git log -1` and `git merge-base --is-ancestor` verified the exact three tips reported by PTM. AutoByteus/autobyteus-workspace personal `631ac539d605f14134c66cd90d0b150687379dfc`, parent/code merge `e57ac88c86e1969b4c8c067eb0fe8f8a09904898`; autobyteus-extensions main `43c5911aff6cead6ec4ec03987b64162a8c29d2d`; autobyteus-skills main `a3a68369a05946fdfd0d594010d0f2cb36be29d0` verified only. Targets personal and extensions main unchanged. No integration-branch checkout edited.
- Created `backup/autobyteus-27-pre-808` in each repo at the old tip W `2e77051eda` and E `4230519`. W tracked edits kept in private ref `refs/autobyteus-27/paused-808` = `16f82988694ffae8be1b89632307eee971c684e2`, reapplied after rebase. Ticket diff vs snapshot empty immediately after restore, docs/design-cases.md addition preserved, same 76 untracked SDK files and aggregate hash before/after. Reviewer edits preserved separately from authored changes.
- `git rebase --no-update-refs --no-autostash --onto <verified-tip> <original-base>`. W `44e7c5be51`: conflicts in docs/modules/{computers,extensions}.md, CEL and helpers/test-engine-host.mjs; retained 808 in those files (v4, kept computers, new helpers), replayed six clean platform gate diffs in `2e3ff3bdc4`. 27 commits replayed, W head `ff34f2395a` before design edits. E `c661d70` conflicted in server module (cannot separate its old test factory from its incompatible lifecycle); dependent `4230519` conflicted across server, manifest, README and package test. Parked both whole commits on backup; rebased branch equals 808, **not** an integrated Linux implementation. Recover selectively after clearance from `git diff ac4ed3d 4230519` in E and `git show 44e7c5be51` in W; no wholesale replay. PTM told conflicts/dispositions; all five roles told resume gates, then package hold.
- Supplement authority M now = W [tickets/done/autobyteus-808-share-any-folder](../../done/autobyteus-808-share-any-folder/), not prior attachments. PTM Task context `ctx_955ad57e65f8__808-merged-linux-handoff-note.md` and `ctx_f31a693259d0__808-merged-design-spec.md` byte-identical to M linux-handoff-note.md / design-spec.md (SHA256 be0bb41a… and 5cd13af2…). 808 SD, approved design SR-027, ARCH-REV-003/SR-025 and -004/SR-027 supplement -002/SR-018. M requirements-doc.md approved SR-016, SR-028 header with DEC-041,043,045,046 clarifications; shared-folders-flow.md unchanged hash e024f7f8…; mock unchanged. Covers all UCs, overrides earlier M. Mac DEC-046 is not Linux permission. Linux review report + record (ARCH-REV-004 Fail) and IR-001 inputs above remain historical. No old evidence counted toward v4.

### Actual merged readers and writers

W = landed workspace 631ac539d6 (under autobyteus-server-ts unless Web), E = landed extensions 43c5911aff, J = E computer-engine/server/index.mjs, EM as in L6; I remains historical. This is static evidence; distinction matters for L12.

| ID | Trace | Implication |
| --- | --- | --- |
| L11 | W src/extensions/domain/extension-description.ts:10–31,90–96, docs/modules/extensions.md:22–30,64; E computer-engine/extension.json:1–14, scripts/lib/extension-package.mjs:26–42, tests/computer-engine.test.mjs:121–159. Host 1…4, engine role minimum 4, packer rejects 3. Manifest 1.0.0, v4, Mac only. J:31–85,173–204,210–222,543–590,621–629, ui/index.html:23–42. | Retain v4, status/resize and self-contained loading. J 589 nonempty of 631 lines via awk NF. Regex + normalization checks target shape, not who may share or equality with source: core derives. Running equality uses serialized mounts block, not live hot-add. |
| L12 | J:229–250 readStamp, writeStamp via temp rename, changedPrograms and setUpStamp; :309–328 stage/rename and guest copy; :356–375,434–460 delete on fresh setup; :465–519 marking all changed programs before host and guest, retained image and full stamp last. Tests :195–385 cover interrupted/legacy setup, atomic stamp, marker retry; :386–607 running list, cancellation, limits. **Static hazard** :235 catches all errors as null → :504 clearUnfinished → deleteVm; :507 loops every program, :387 skips fetch only on matching cache. | No loss or excess download measured. PTM escalated; 808 SD confirmed both, Mac -819 owns fixes, no contract change. Await fixed SHA. No parallel package edits. Need read-error/unknown-shape preservation and no-fetch proof with absent unchanged archives, not just normal warm-cache success. |
| L13 | W src/extensions/{server-parts/server-part-host.ts:9–11,32–45,104–174,services/extension-manager.ts:111–137,200–237,311–382,418–538}. Same permanent dirs, no operation flag; update stops before preparation. Installed item with status false remains installed, status throw → failed. On enabled readable provider the action can be called regardless of status.ready. W src/computers/computer-engine-role.ts:70–115 maps package action refusal to COMPUTER_START_FAILED. | Installed boot guidance cannot name Install. Package readiness and refusing start both matter. startInBackground is not action.start; J has no optional lifecycle start. Failure map is in memory only. |
| L14 | W src/extensions/{packages/extension-package-installer.ts:59–78,storage/installed-extension.ts:12–26,services/extension-install-sweep.ts:22–39}, EM L13. Web components/settings/{ExtensionsManager.vue:42–56,extensions/ExtensionCard.vue:17–39,67–110,190–211,sharedFolders/EngineUpdateSteps.vue}, stores/extensionsStore.ts:71. Tests unit/extensions/extension-parts.test.ts:183–233 and extension-manager.test.ts:258–320. | Restore, double failure, warning after commitment, Install clearing prior error present. With no package but retained state entry, sweep spares VM. Two failures logged; notInstalled exposes no updateFailure notice. Update needs installed + newer compatible; Install for absent/failed. Verified catalog and not busy for enabled actions. |
| L15 | W src/compositions/computer-composition.ts:50–96, src/computers/{shared-folders.ts:98–143,182–197,222–239,265–305,325ff,computer-folder-refusals.ts:38–58,100–end,computer-folders.ts:25–37,computer-container-spec.ts:39–95,computer-engine.ts:62–81,137–153,computer-docker.ts:94–98,226–243}. | Core rechecks and omits unavailable folders; normal writable defaults, bind sources use VM paths; cached running connection short-circuits role call. New epoch records grants after success, then sweeps by ownership (failures logged, not proof of removal). |
| L16 | W src/computers/{computer-manager.ts:100–109,215–277,319–433,computer-record-steps.ts:8–35,computer-kept.ts:144–201,223–261,286ff,computer-temporary.ts:83–135,177ff,computer-image-pulls.ts}. | Actual internal owners split under manager: shared serialized record tail and keptIds, generation and desired-spec rebuild in KeptComputers, temporary in TemporaryComputers. Separate successful Remove notification. No new Linux core writer. |
| L17 | W tests/e2e/computers/{helpers/engine-test-node.ts:68–87,209–254,271ff,helpers/test-engine-host.mjs:5–16,34–49,helpers/test-engine.ts:123–130,computer-engine-live.e2e.test.ts:89–111,150–153,260–283,341–424,584,662,computer-engine-shared-kept-live.e2e.test.ts:49–56,83–109,230–266,308–357,409–499,845–895}. Rebased six gate-only files still admit Linux without an architecture check. | New EngineTestNode centralizes process count/serial/mount inventory, still Mac-only; CEL retains some direct assertions. SKL mutates single-platform older pins by first label and global version replace, builds a Mac disk, uses /private/tmp. Cannot reuse as-is for two builds or for HDD-only. Test host builds v4 triples; stand-in is not real proof. |
| L18 | P-2 readonly-probes.md:83–84 records HDD /dev/sdb1 and OS /dev/sdc2, /tmp tmpfs. W src/computers/computer-folder-refusals.ts final canBeWritable + SharedFolders.setAccess prohibit outside-HOME scratch writes except under /mnt or /media. tests/unit/computers/computer-folder-refusals.test.ts:93–100 includes Linux /media and /srv but /opt example is Darwin, not complete Linux evidence. | Direct 808 SD rulings 2026-12-13 and PTM relaying Mac confirmation: withdraw outside writable and privileged mount proposals. DEC-013 split and three explicit residuals; test device and real reads/writes still outstanding. Prior Task fixture proposal superseded, not permission. |

No new waiver, founder request or authorized scratch in these decisions. Pending Linux runs and assembly, current package hold, evidence gaps, release conditions and revision references are carried in the handoff.

## SR-014 · 2026-12-13 · independent landing check (UC-001/005/009)

**L19 — Read / verified.** PTM corrected the shared dependency: Mac -792 Part A, not -819 (Windows Part B separate). Reviewed saved Task including comments, IR-002 checkpoint, ARCH-REV-005, existing approved requirements and design. Same phase authorities already read; reviewed testing isolation and cause guidance again. W HEAD 361adc3aa0 based on personal 631ac539d6 unchanged in code; reviewer files and existing SDK dist left alone. E clean feat/autobyteus-27-computer-engine-linux 43c5911aff → `git ls-remote --exit-code origin refs/heads/main`, no-tags fetch, exact SHA/parent checks, `git rebase --no-update-refs --no-autostash d46741823de5342f2dc45d77b7072347654e91a3`, resulting clean HEAD exactly that SHA, backup still 4230519. No conflict or replay. Two commits: 9784eb741c fix/tests and d46741823d README. Diff limited to 3 files. No v4 manifest or core change. 587 nonempty lines in the landed part, not integrated size.

**L20 — Reproduced / measured.** Linux SD's [isolated evidence and exact command](evidence/P-792A/finding.md), [probe](evidence/P-792A/record-probe.mjs), [output](evidence/P-792A/d46741823d.txt). External prerequisite for DS-007 / REQ-008,009 and AC-005,012, not acceptance. 770 original writer in `git show ac4ed3d:computer-engine/server/index.mjs`:31–52,232,431. New module :224–237 → :498–499 → :368–374 → :356–364. Upstream tests:371–444 read only (literal /tmp at :56; adapt to authorized scratch before any later run). 31 disposable cases with actual public entrypoints, real filesystem, no VM. Seven refusals and two controls behaved as expected. Six nonlegacy shapes with no top-level image lost synthetic markers, including three-pin v4 with or without a replacing marker, before first transfer. Record existence alone does not establish safety. :245,501–509 changed program selection confirmed for 16 delta sets with no cached program archives, no transfer of original or candidate image. Deliberate stop before mutation; not proof of guest swap. No production loss observed. No destructive probe on a VM. Exact scratch removed.

PTM escalated the incomplete-shape issue to Mac -792 owner and -801. All roles informed to keep holds. Await corrected fixed SHA and explicit clearance before E edits, Linux build or acceptance. Preserve DEC-007/010/011/013 conditions. No owner, intended-behavior or schema change; no parallel package work.

## SR-015 · 2026-12-13 · L21 — independent corrected-landing result

Verified and rebased clean E to `331725ecd9e386cb82401c234de3f1ec026bae31` as requested by PTM. Read correction, upstream test changes and docs; no other E edits. 586 nonempty server lines at this base, not an integrated count. Reran unchanged SR-014 [probe](evidence/P-792A/record-probe.mjs) once: [receipt, command, digests and limits](evidence/P-792A/corrected-landing.md), [output](evidence/P-792A/331725ecd9.txt). Linux SD investigation for UC-001/005/009, not approval of implementation. Relative to L20 only six A1 outcomes changed. All 13 refusals preserved record bytes and markers; only absence and exact historical 770 cleared the synthetic machine. All 16 absent-cache selection cases matched. No exception beyond intentional controls. HDD scratch removed, verified absent. PTM authorized only rebase and reproduction; no subsequent port/build, VM, AC-012 or publication clearance.

## SR-016 · L22 — gate and runtime location · 2026-12-13

PTM relays Mac -792 A clearance for x64 port/build/static/unit **only** on 331725ecd9; founder via Mac PTM “could you ask the linux machine to start its own computer engine task ?” No new live permission. E HEAD and origin/main matched that exact hash, no working edits at resumption. Diff from 43c5911aff limited to reader, selection, tests and README; no wire, manifest, owner or core change. SR-013 already requires both changes; 586 nonempty lines before port. W 257da7a922 retains reviewed 631ac539d6 ancestor, IR-002 open. [Run proposal](real-run-request.md) holds exact founder wording from original messages and one proposed request through PTM. The quoted messages are not approval of VM runs.

**Location evidence only.** PTM limits all scratch including any clone to `/home/ryan-ai/hdd_drive/ab27/`. DEC-011 exception withdrawn. Read W autobyteus-server-ts/tests/e2e/computers/helpers/engine-test-node.ts:69–72 and test-support/live-e2e/test-runtime-bootstrap.mjs:14,174–181,205–222. The latter requires a strict descendant of tests/.tmp, not a particular prefix. For clone ab27/w, calculated real-path candidates (ASCII byte lengths): data root ending tests/.tmp/cel-ab1234 or skl-ab1234 = 73; ending tests/.tmp/ab1234 = 69; adding /vm/a1b2c3/c/ssh.sock.1234567890123456 = 107. These are arithmetic, **not** evidence of actual runtime lengths. No clone created or fixture run here. Verify or stop per DEC-014. Same product and tests; no widened limit.

### L23 — read-only disk observations for PTM (2026-12-13)

- Prior Linux [walk.log](evidence/P-2b/walk.log):10,38 using du: after install ~1.1 GiB extension files plus ~1.1 GiB virtual machine, VM ~1.2 before Remove; **no** full desktop peak. 100 GiB is virtual capacity. 770 investigation:44–45 reported compressed amd64 pulls 1,127 and 2,255 MiB and Mac Docker unpacked accounting 4.73 and 8.24 GB, not measured Linux v4 disk growth. L21 used inert files only.
- Read-only du and ls snapshot ~04:32 UTC (05:32 CET). HDD ab27/downloads allocated 963,760,128 bytes (~0.90 GiB); active ab27/ir002 ~5.3 GiB growing at observation, mostly copied ticket history; ab27 total then ~6.2 GiB. Separate retained authoring W ~9.0 GiB (tickets ~7.0 GiB incl. this ticket ~1.1 MiB, node_modules ~1.8 GiB; server tests/.tmp 324 KiB), E ~1.6 MiB, historical /tmp/ab27-bin/pnpm ~4 KiB. No former outside short clone or /var/tmp/ab27 at observation. Not all allocated blocks necessarily unique. No search of founder data, health check, change or cleanup as part of this inventory.
- Planning only: sum cache 0.9, installed 2.2, lean test copy assumption ~2, plain layer estimate ~4.4 plus pull ~1.1 GiB and writes → ~10–12 GiB. For both kinds substitute ~11–13 GiB unpacked and ~3.3 GiB pulls → ~19–22 GiB, **before** possible extra archives and distinct layers. A full checkout cannot be assumed to fit. Reuse the same disk on second start. PTM requires **25,000,000,000 bytes total simultaneous scratch** (not 25 GiB), no concurrent clones or real runs. Stop before any unsafe overlap; report actual I/O failure immediately.

### L24 — acceptance authority, not test results (2026-12-13)

Founder via Mac PTM after the proposal and space caveat: “of course real right? it should work on the linux part for the computer engine right?” Linux PTM expressly relayed YES. Checked the ambiguity against guest setup and swap (`computer-engine/server/index.mjs` engineIntoVm uses guest-only root) and successive test lifetimes. PTM held starts for clarification, then confirmed BOTH: noninteractive guest-only root solely for offline Docker setup, guest v4 swap and Read remount check; successive machines only after removing previous run resources, one at a time, same machine for the paired folder checks. [Execution gate](handoff-execution-gate.md) records DEC-014/015 and supersedes earlier run holds, cap and location notes. [One proposal](real-run-request.md) contains exact prior words and scope. No VM result or release authorization. No automatic retry after any new I/O error or timeout.

### L25 · SR-016 preflight clarifications · 2026-12-13

- [CRR-003](code-review-report.md) passed [IR-003](implementation-handoff.md) W af68dbbd48 / E 93885237a9 for source, not validation. Linux FU-27-02 remains failed/open. API/E2E reports no new scratch, job or VM at initial preflight; ~39 active minutes reported. PTM distinguished missing guessed skill paths from storage failures; read listed absolute references first.
- E computer-engine/server/index.mjs:370 explicitly passes only PATH, HOME and LIMA_HOME to limactl, not TMPDIR. No outside write measured. PTM reports /tmp on tmpfs with SSD-backed swap. Mac PTM via Linux PTM authorized incidental OS/limactl/QEMU sockets/locks/temp internals only, requiring pre-launch available memory, swap baseline and read-only monitoring with stop at growth ≥256,000,000 bytes. Not permission to place test files there or claim real folder coverage.
- API/E2E inventoried W autobyteus-server-ts/tests/e2e/computers and applications/application-computers-live. SD checked computer-engine-live.e2e.test.ts:387,428–429 and plain-computer-live.e2e.test.ts:184–196 (different exit code representations), remove-docker-desktop-computers-live.e2e.test.ts:212–230 (synthetic shim, warning naming both containers for manual removal; empty new records, original released records and results retained, only lan-peer). No other intentional timeout reported. Explicit Mac PTM via Linux PTM, DEC-015, covers exactly these asserted outcomes. See [gate](handoff-execution-gate.md). No runtime result inferred.

### L26 · SR-017 · API-13/14/15 evidence request · 2026-12-13

- Inputs: API/E2E [prerequisite report](evidence/API-linux/API-15-prerequisites.txt), [coverage report](api-e2e-execution-coverage-report.md) API-13a/15a, W 83ff948238 after CRR-003, E 93885237a9. [First QEMU observation](evidence/API-linux/API-11-first-start.txt) and [paths](evidence/API-linux/API-11-paths.txt): 05:19:44 UTC during Install, swap 5,070,848 bytes unchanged. Not readiness or image proof. PTM received milestone 1 locally; Mac relay pending, not a Linux run timeout.
- TESTING.md:91–108,620–654,676–710 separates renderer, shell and full journeys. Chrome available; no approved display, prepare-server.sh:161 requires install. W autobyteus-web/components/settings/ExtensionsManager.vue:15–17,107,117 intentionally withholds desktop management in a browser. extensions/ExtensionPageFrame.vue:3–16,31–55 uses a sandbox without same-origin, node-served UI, bridge action and resize to remove Loading. No changed W renderer or Electron source between 631ac539d6 and CRR-003. Real browser component/bridge evidence is useful for package content and geometry but does not exercise owner launch, desktop navigation or IPC. DEC-016.
- W autobyteus-server-ts/src/credential-proxy/credential-proxy-host.ts:85–125 has injectable management and relay collaborators. tests/integration/credential-proxy/provider-relay-peer.integration.test.ts:42–49,97–124,139–149 uses a synthetic value and loopback while refusing guest vault reads. Not live VM evidence. TESTING.md:531–532,563ff; no need to seed a database or touch a vault to specify the transport test. DEC-017.
- TESTING.md:477–490,522–530 requires the worktree server, not just a release tag. W docker/Dockerfile.monorepo under autobyteus-server-ts:32 performs frozen install. tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts:53–55,83–91,759–847 currently requires an archive and asserts two release identities plus state. No archive reported. Earlier Mac 808 [API report](../../done/autobyteus-808-share-any-folder/api-e2e-execution-coverage-report.md):336 and evidence/api-e2e/scripts/node-image.sh, node-images-skl.sh used server and workspace dist overlays on a different base and exported an archive. Not a Linux precedent for permissions, parity or disk space.
- Static `git diff --name-only e1d9516c3e af68dbbd48` (beta.9 source candidate vs reviewed W): 41 server source changes; SDK manifests including backend and SDK contracts 0.4.0→0.4.1 (version only), web changes. Server manifest, lock, docker, Prisma, SDK runtime sources and autobyteus-ts unchanged. Does **not** prove published image contents. Bare beta.9 and an unexplained dist-only substitution cannot establish the matching worktree server. API-16's plain-guest budget is not a two-image budget. PTM asked for verified amd64 package or approved equivalent approach. Mac management link unavailable per PTM; keep both affected image versions on hold, release VM after unaffected checks. DEC-018.

### L27 · SR-018 · first Linux attempt and technical recovery · 2026-12-13

- API-11 SKL-L1 [stop and exact teardown](evidence/API-linux/API-11-stop.txt), [supervisor](evidence/API-linux/API-16-supervisor.txt), [start](evidence/API-linux/API-11-first-start.txt), [paths](evidence/API-linux/API-11-paths.txt). Install started at 05:19:24 UTC; VM creation logged at 05:19:28, QEMU observed 05:19:44, guest “Wait for Network to be Online” failed at 05:22:06. Supervisor stopped ~142 s after QEMU observation, ~158 s into Install, before a tool result. Not evidence of host connectivity failure, an E timeout, /host refusal or a Linux mount failure. No swap growth reported. Exact private resources removed at 05:23:46; 963,764,224 pre-existing bytes left, 59 active minutes charged. Guest swap and paired checks not reached. All three milestones and teardown sent to Linux PTM.
- Comparison only: [IMP-05](evidence/IMP/IMP-05-real-part-smoke.log):28–34 first machine creation 3.6→172.8 s, install 184.5 s; [P-2b](evidence/P-2b/summary.md) 190.7 s. Same Lima 2.3.1, Ubuntu 26.04 build and QEMU/KVM generation. Compare probes/p2b/engine-part-linux.mjs:106–132 and E 93885237a9 computer-engine/server/index.mjs:299–329,596–622: same guest network defaults/host alias, empty exports at creation, Docker setup only after limactl returns. W tests/e2e/computers/computer-engine-linux-folders-live.e2e.test.ts:156–168 checks ready, no survivors, ≤300 s, not the serial line. Earlier installs finished later than this stop; their serial/service histories are unknown. Cannot conclude prior success despite the same event. No evidence yet identifying the delayed guest interface, lease, resolver, or underlying cause. Repeating without earlier diagnostics risks another inconclusive stop.
- Founder direct “I think the network may be working now”, then “your solution designer … it's only you don't ask anymore”. Linux PTM relayed Mac closure of prior question and confirmed technical decisions belong to Linux SD inside unchanged authority. No time, space, privilege, provider or delivery exception. DEC-019 is one reasoned retry after verified cleanup, not automatic retry. PTM reports no linux/amd64 artifact for the exact integrated W. 808 SD accepts DEC-018 guest-only method subject to the five controls and mandatory unproven disclosures in [SR-018](handoff-evidence-sr018.md); this is not runtime evidence.
