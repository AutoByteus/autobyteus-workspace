# Linux Slice Handoff — Computers without Docker on Linux (from autobyteus-770)

- From: autobyteus-770's Solution Designer (Mac node), 2026-12-12
- Decision: the founder, 2026-12-12 (DEC-013): "For Linux then you should ask project task manager to send a message to the project task manager on the Linux machine to continue working there … If the part on Mac is finished, then this Mac ticket is done right?" The Linux part leaves autobyteus-770 and becomes its own Task, worked by the team on the Linux node. autobyteus-770 closes with the Mac part (T-1).
- Where the Mac work is: merged into `personal` (merge `fb93de87c9`, record `5e0b99b8a3`); the ticket folder is archived under `tickets/done/autobyteus-770-computers-without-docker/` (until the archive commit lands: `tickets/in-progress/…`). Pull `personal` first.

## What exists already (shared by Mac and Linux)

- **Core** (`autobyteus-server-ts`), OS-independent except one table:
  - computers run only in the engine of an extension that provides the role `computer-engine` (extension contract version 3);
  - `ComputerEngineRole` (`src/computers/computer-engine-role.ts`) and `ComputerEngine` (`src/computers/computer-engine.ts`);
  - `ComputerDocker` talks to the endpoint the role's `start` returns;
  - `ExtensionManager.onStopping` and `ctx.shortDir`;
  - the refusal rule (`COMPUTER_ENGINE_UNAVAILABLE`, `COMPUTER_PLATFORM_NOT_SUPPORTED`).
  - The one Linux gap in core: `SHARED_FOLDER_ROOTS` in `src/computers/computer-folders.ts` has macOS roots only (`/Users`, `/Volumes`, `/private`). On Linux every shared folder is refused until Linux roots are added.
- **The Computer Engine package** (`AutoByteus/autobyteus-extensions`, `computer-engine/`, 1.0.0, main `ac4ed3d`):
  - Lima 2.3.1 with Apple's vz;
  - Ubuntu 26.04 cloud image release-20261129;
  - rootful Docker 29.10.2 from Docker's static binaries, installed offline in the VM;
  - `platforms: ["darwin-arm64"]` only;
  - pins with SHA-256 for darwin-arm64 only;
  - the 104-byte socket check (macOS `UNIX_PATH_MAX`).
  - It is not in the catalog yet (release on the founder's word).
- **Contract** (design-spec C-1, C-2): role actions `start { hostFolders }` → `{ dockerCommand, dockerHost, dockerConfig }` and `stop`; `status`; `ctx.shortDir`. A Linux build should need no contract change, only `platforms` widened and Linux pins.

## What the Linux slice must deliver (approved requirements, autobyteus-770)

- **REQ-011:** on Linux hosts (x86_64 and arm64, a node not in a container) the same extension brings the engine, and computers work there as on the Mac (REQ-002…REQ-008, REQ-010).
- **No administrator beyond one named step:** what the extension cannot bring itself (access to `/dev/kvm`; QEMU, unless the design bundles it) is checked before Install and named on the card with the exact step. Nothing else needs an administrator.
- **AC-010:** on a Linux host with KVM: Install; computers of both kinds ready; the same checks as AC-002…AC-004 and AC-007. With no `/dev/kvm` access or no QEMU: the card names the missing step and no computer starts.
- **Isolation (Task rule):** not weaker than today. Every computer runs in a container inside a VM; the agent's browser and commands never run on the host.
- **Founder decisions that apply:** DEC-002 (Linux with Docker still uses a VM), DEC-009 (computers only on the extension), DEC-010, DEC-011.

## What to find out first (P-2, on the Linux machine)

1. `/dev/kvm` exists and the node's user can open it (group `kvm`); the exact step to name when it cannot.
2. QEMU: Lima on Linux uses QEMU. Decide whether to bundle a static QEMU (licence: GPL-2.0, its notices) or require the distribution's package. Measure what each costs.
3. Pins for `linux-x64` and `linux-arm64`: Lima Linux builds, the Ubuntu cloud image (amd64, arm64), Docker static (x86_64, aarch64), the Docker CLI.
4. Host folders on QEMU: virtiofs (needs virtiofsd) or 9p. **File ownership:** a file a container's root writes into a writable host folder must belong to the node's user (it does on the Mac). 9p's security model may differ: test it.
5. Host reach: `host.docker.internal` → the host's loopback (`host.lima.internal`, user-mode networking); a port published on the VM's `127.0.0.1` reachable on the host's `127.0.0.1`.
6. `--memory` / `--cpus` enforced in the VM (cgroup v2).
7. The socket path limit on Linux (108 bytes) with `ctx.shortDir`, and the default app data folder on Linux.
8. Linux shared-folder roots for `SHARED_FOLDER_ROOTS` (for example `/home`, `/mnt`, `/media`, `/srv`): decide and record.
9. VM start, stop and size on the machine; nothing left after Remove (no `~/.lima`, no Lima cache, no QEMU or `limactl` process).

The Mac prototype and probes to copy from: `probes/p3/engine-part.mjs`, `probes/p3/walk.mjs`, `investigation-notes.md` (P-1, P-1b, P-3), `design-spec.md` (Data Contract Validation).

## Expected change scope

- Core: Linux roots in `SHARED_FOLDER_ROOTS`, with tests; nothing else expected.
- Package: Linux pins and builds; the `/dev/kvm` and QEMU checks before Install, named on the card; `platforms` widened; licence notices (QEMU if bundled).
- Docs: `docs/modules/computers.md`, the card texts (en, zh-CN).
- Tests: the Computer Engine suites (CEL, PLC, RDC, CMP, CFA) on the Linux machine with a real VM.

## Rules that carry over

- DESIGN.md, TESTING.md and RELEASE.md apply. Test data only, test-owned nodes, never the user's running AutoByteus or its data.
- One heavy run at a time.
- The founder's yes is needed for using the machine. Release only on his word, in the extensions README's order: the app, then the package, then the catalog entry.
