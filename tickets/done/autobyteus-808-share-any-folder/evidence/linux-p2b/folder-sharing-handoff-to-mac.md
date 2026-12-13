# Folder sharing for computers: handoff from autobyteus-27 (Linux) to the Mac team

- From: Solution Designer, Linux node, 2026-12-12
- Decision: the founder, 2026-12-12, in the Linux Solution Designer's conversation: "send a message to project task manager and ask project task manager to send message to the Mac project task manager, we do the task on the mac computer … because they already worked on the computer feature … its best to do it there."
- What moves to the Mac: the two founder requirements below (both OS: core, contract, UI). autobyteus-27 keeps the Linux engine build and takes the folder mechanism the Mac team decides.

## The founder's requirements (via the PTM, 2026-12-12)

1. **Share any folder** (FR-1): a computer can share ANY host folder, on Linux and on the Mac, not only folders inside `SHARED_FOLDER_ROOTS`. Kept: the refusals in `resolveGivenFolder` (the home folder itself and anything containing it; `~/.ssh`, `~/.claude`, `~/.codex`, `~/.grok`, `~/.config`, `~/.aws`, `~/.gnupg`, `~/.docker`, `~/.kube`, `~/.netrc`, `~/Library`, `~/.autobyteus*`; the AutoByteus data; the test vault); shared folders read-only; each computer sees only its own folders; isolation not weaker (container inside the VM, nothing on the host). The founder chose this over the smaller "only a new shared folder in a safe place".
2. **The main use case** (FR-2): "most users … just want to create a folder, and then put the folder there for the computer engine." The user creates a new folder and shares it with a computer in a simple, clear flow, on Mac and Linux, and it must be the easiest path. It needs its own requirement and acceptance criteria. Whether the app creates the folder or the user picks one is the designer's call.

## What the Linux investigation found that bears on the mechanism

- **Lima refuses some mount points.** Lima 2.3.1 refuses `/`, `/bin`, `/dev`, `/etc`, `/home`, `/opt`, `/sbin`, `/tmp`, `/usr` and `/var` as a mount's `mountPoint` (`pkg/limayaml/validate.go:186`: "must not be a system path"). The VM therefore cannot see a host folder at the same path when it is one of these. Measured on Linux (P-2b run 1, `evidence/P-2b/walk-run1-system-path.log`): `/home` and `/tmp` as roots stopped the VM's start. The Mac's roots (`/Users`, `/Volumes`, `/private`) are not on the list, which is why the Mac worked.
- **What follows for "share any folder".** Same-path mounts cannot cover every folder. The Linux Solution Designer's proposal (not decided, for the Mac team to judge):
  - every top-level host folder is mounted read-only under one prefix in the VM, for example `/host/<dir>`;
  - core's `ComputerDocker` translates a bind mount's `src` to `/host<path>`;
  - this is a change to contract C-2 (`start`'s `hostFolders` meaning, plus the prefix as a constant or an answer field), which is acceptable now because contract v3 has not been released;
  - the computers folder stays the one writable mount, at `/host<computersFolder>`.
- **Folders the VM must not get:** `/proc` (`/proc/<pid>/environ` of the user's processes holds secrets such as API keys), `/sys`, `/dev` and `/run` (user runtime and keyring sockets); also `/boot`, `lost+found` and unreadable folders such as `/root`. Core refuses a shared folder under them ("computers cannot see this folder"). On the Mac, the equivalents to judge are `/dev` and the autofs folders `/home` and `/net`.
- **The trade-off.** The VM can then read (never write) everything the node's user can read, outside the excluded folders. That is wider than `/Users` + `/Volumes` + `/private`, but the user's home, including `~/.ssh`, was already visible to the VM with the old roots. Each container still gets only its chosen folders, and the app's checks are the boundary for containers. Adding a folder needs no VM restart, so running computers are untouched. The other options, judged:
  - one mount per folder with a VM restart: stops every running computer;
  - hot-adding mounts: QEMU 9p cannot add a share at runtime; virtiofs can (vhost-user-fs `device_add`), but its read-only is not enforced by the host on QEMU (virtiofsd#97); Lima offers neither; vz on the Mac neither.
- **Read-only must be enforced by the host.** On Linux only 9p (`-virtfs …,readonly=on`) does that, and P-2b will show it holds even after a `mount -o remount,rw` by the VM's root. On the Mac, vz's `readOnly` share does it.
- **DEC-008** (a shared folder strictly inside a root) disappears when there are no roots. What stays: the home folder itself and its parents are refused (already in `resolveGivenFolder`).

## The Linux Solution Designer's proposal for FR-2 (for the Mac team to decide)

The founder was shown this and asked for it to go to the Mac team.
- **A "Shared folders" list** in the app, on the Computer Engine's page or under Settings → Computers.
- **"New shared folder":** the user types a name; the app creates `~/AutoByteus Shared/<name>` (never a refused place) and opens it in Finder or Files so the user can drop files in.
- **Each folder in the list** has *Open*, *Copy path* and *Remove from list*; removing keeps the folder and its files.
- **The agent shares a listed folder by name:** "use my folder invoices" → `/home/autobyteus/shared/invoices`, read-only and live. `create_computer` and the `autobyteus-computers` skill say so.
- **Any other folder** still works through its path, with the refusals.
- **The list belongs in core**, not in the extension, because the agent's tool reads it.
- **Not included:** a picker for each computer, syncing, write access.
- **Today** there is no UI for shared folders at all: they come only from `create_computer`'s `sharedFolders: [{path, name}]` (`agent-tools/computers/computer-tool-contract.ts:13,41`).

## What autobyteus-27 keeps and needs

- **Kept here:** the Linux engine build (pins, QEMU/KVM, the check before Install and the card's step per distribution, 9p, `platforms` `linux-x64`), the Linux live runs, and DEC-006 (arm64).
- **Needed from the Mac team:** the folder mechanism and the C-2 change. Until they are decided, autobyteus-27 validates the Linux engine with the `/host/<dir>` layout in its probe (P-2b) and reports the result to the Mac team, so the decision rests on a Linux measurement as well.
- **Linux facts already measured:**
  - Install 191 s on the HDD (VM created, Docker provisioned offline), 2.3 GiB after install;
  - refusal without QEMU at once, with the apt command, nothing written;
  - the socket path is 63 bytes on the HDD;
  - evidence in `evidence/P-2/`, `evidence/P-2b/`.
