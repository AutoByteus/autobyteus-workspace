# Requirements Document — autobyteus-27 Computer Engine on Linux hosts

## Document Status

- Status: `Approved` for linux-x64 (SR-002); linux-arm64 (AC-008) waits for DEC-006
- Current solution revision ID: SR-011
- Package identifier: autobyteus-27-computer-engine-linux
- Request / ticket: Project Task autobyteus-27 (the Linux part of autobyteus-770, DEC-013; the Mac's Task autobyteus-800)
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-12
- Approved by and reference: User (the founder), 2026-12-12, in the Solution Designer's conversation, after the Phase 1 recommendation: "continue to work … your job is to make sure that the computer … features completely working on the current system … Linux, this is why you receive this task". Read as: yes to using this machine (DEC-007) and to the recommended DEC-001 (distribution QEMU) and DEC-004 (Linux roots); the founder was told this reading and can correct it. DEC-006 (arm64) is not answered.
- Exact approved requirements baseline / solution revision: SR-002 (the parent requirement, 770's REQ-011 / UC-011 / AC-010, was approved by the founder on 2026-12-11)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: on a Linux computer, computers are refused (`COMPUTER_PLATFORM_NOT_SUPPORTED`): the Computer Engine offers `darwin-arm64` only. Core also accepts no shared folder on Linux (`SHARED_FOLDER_ROOTS` has macOS roots only, `computer-folders.ts:71`); that gap is closed by the Mac's autobyteus-808 (folder mechanism, contract C-2), not here (SR-004).
- Affected actors: the owner of a Linux node not in a container (x86_64 or arm64); agents and applications that use computers.
- Desired outcome: the owner turns on the same Computer Engine extension; it brings everything a computer needs except what only an administrator can add, which it names before downloading anything as one step; computers then work as on the Mac, each in a container inside a VM.
- Observable definition of success: on a Linux x86_64 host with KVM, after Install in Settings → Extensions, `create_computer` returns a ready computer of either kind, and 770's checks AC-002…AC-004 and AC-007 pass there.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Owner of a Linux node | computers on Linux | Install; at most one named administrator step; no restart of the computer | knows the download and the step before anything is downloaded |
| Agent / application | create, use, remove computers | same tools, results and refusals as on the Mac | — |
| Founder | a safe product | isolation not weaker than on the Mac; only redistributable components shipped | release only on his word: app, then package, then catalog |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner of a Linux node (x86_64 or arm64, not in a container) opens Settings → Extensions and installs the Computer Engine | card shows what it downloads (about 0.9 GB) and the disk it may use; Install checks this computer first, then downloads, creates the VM, puts Docker in it; On, Ready | download or check fails → Failed with the reason, nothing half-installed (770 REQ-004) | New | card not available here (`platform`) | as steps | Supported Normal Scenario: founder 2026-12-11 "many people have Linux machine as well" (770 DEC-002, REQ-011) |
| UC-002 | User | as UC-001, on a host that lacks what the extension cannot bring: QEMU, access to `/dev/kvm`, or KVM at all | Install stops before any download; the card's Failed reason names exactly what is missing and the one step that adds it ("Install again" afterwards) | no `/dev/kvm` at all: names turning on virtualization in the computer's firmware settings (no OS step can add it); the engine never falls back to emulation | New | — | as steps | Supported Normal Scenario: 770 REQ-011, AC-010 |
| UC-003 | System | Agent calls `create_computer` (plain or with AutoByteus) on a Linux node with the engine On | the engine starts if stopped; the computer starts in it; same result and features as on the Mac | the engine cannot start (e.g. `/dev/kvm` access lost since Install) → `COMPUTER_START_FAILED` "The Computer Engine could not start: <reason with the step>" | New | `COMPUTER_PLATFORM_NOT_SUPPORTED` | as on the Mac (770 UC-002, UC-010) | Supported Normal Scenario |
| UC-004 | System | Agent gives a computer a shared folder on Linux | core accepts or refuses the folder by 808's rule and passes the VM's folders to `start` as 808's C-2 says; the Linux VM mounts exactly those folders at the places C-2 names (read-only ones read-only, enforced by the host; the computers folder writable); the computer sees the folder read-only | refusals are 808's | New (rule owned by autobyteus-808; this ticket owns the Linux VM side) | every shared folder refused on Linux | as on the Mac after 808 | Supported Normal Scenario (770 REQ-003; founder FR-1/FR-2 in 808) |
| UC-005 | Operational | last computer removed; node stop; extension Off / Update / Remove | as on the Mac (770 UC-006, UC-007): VM stops; Remove leaves no file of the extension and no Lima or QEMU process | — | New | — | as on the Mac | Supported Normal Scenario |
| UC-006 | System | `create_computer` on Linux without the engine (not installed, Off, failed) or on a node in a container | refused as 770 C-3 says | `COMPUTER_ENGINE_UNAVAILABLE` / `COMPUTER_PLATFORM_NOT_SUPPORTED` `container` | Passing through | 770 refusal rule | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| Computers on the host's own Docker or Podman (no VM) | Technically Possible but Unsupported | no VM boundary: weaker isolation (770 DEC-005) | 770 requirements |
| Falling back to QEMU emulation (TCG) when KVM is missing | Technically Possible but Unsupported | a desktop with Chromium is unusably slow without KVM; Lima would do it silently (`qemu.go:1285`) | Lima source |
| A Linux node in a container running the engine | Technically Possible but Unsupported | needs `/dev/kvm` and QEMU inside the container: the container reason stays (770 UC-008) | 770 C-3 |
| linux-arm64 proven on this node | Unclear | no arm64 Linux machine with KVM here; the founder's Mac (M1 Max) has no nested virtualization | DEC-006 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001…UC-005 on Linux hosts; the package's Linux builds (`linux-x64`, and `linux-arm64` per DEC-006): pins, the QEMU/KVM check with the step per distribution, 9p mounts of the folders `start` receives laid out as 808's C-2 says; the card texts (en, zh-CN); `docs/modules/computers.md` and `extensions.md`'s Computer Engine section (Linux parts); the live suites' Linux gates.

### Out Of Scope

- Any change to the extension contract (C-1, C-2), core's engine path, the refusal rule, or macOS behavior. C-2's change comes from 808; this ticket follows it.
- The folder mechanism (SR-004, owned by autobyteus-808): `computer-folders.ts`, `SHARED_FOLDER_ROOTS` (no Linux roots here), the never-list, translating Docker bind sources, the folder UI, the Mac package's `hostFolders`.
- Windows (770 DEC-002, FU-770-05); computers on a paired node.
- The loopback exposure of computers (FU-770-01); the conversation's Install card (FU-770-04); the first-computer timeout (FU-770-07).
- Installing QEMU or changing group membership for the user (the extension never runs `sudo`).
- `scripts/public/docker/`, TESTING.md, RELEASE.md, DESIGN.md (no change without the founder's yes).

### Non-Goals

- Bundling QEMU (unless the founder chooses it in DEC-001).
- Distributions other than Debian/Ubuntu proven on a real host (their step is named, not tested; R-L4).

### Preserved Behavior Boundary

UC-006; every 770 behavior on macOS (its REQ-001…REQ-010, REQ-012, AC-001…AC-009, AC-011); computers.md rules (tools, refusal codes, limits 4 per node / 6 GiB / 4 CPUs, idle removal, lifecycle, folders kept, file ownership, screen).

### Prerequisites

- autobyteus-808 (Mac team) merged into `personal` first (founder, 2026-12-12): it owns the folder mechanism and C-2. Until then this ticket builds everything that does not depend on the folder mechanism and rebases onto 808 when it is merged. The `/host/<dir>` layout (808's first proposal, proven here in P-2b run 2) was rejected by the founder on 2026-12-12 (SR-009): folders reach a computer only through an explicit list the user makes in the UI; 808 is revising its requirements with him; the final mechanism and C-2 change come through the PTM. Nothing of 27 merges before 808.

### Review Authority

Blocking findings cite a REQ/AC/UC here; new behavior is a Requirement Gap needing the founder.

## Requirements

| ID | Requirement | UC | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | On Linux hosts (x86_64; arm64 per DEC-006), not in a container, the Computer Engine brings Lima, the Ubuntu image and Docker (each pinned, SHA-256 checked) and computers work there as on the Mac: 770 REQ-002…REQ-008 and REQ-010. | UC-001, UC-003, UC-005 | Must | 770 REQ-011 | pins and sizes measured (P-2); core OS-independent except the roots (grep); the VM path: P-2b | 770 REQ-011 |
| REQ-002 | Before any download, Install checks what the extension cannot bring: KVM present and openable by the node's user, QEMU (`qemu-system-<arch>` ≥ 6.2, `qemu-img`, on arm64 its UEFI firmware), and the `ssh` client. Each missing item is named with the exact step; the step is one administrator command at most (one line combining what is missing); nothing else needs an administrator. The engine never runs without KVM. | UC-002 | Must | "no administrator beyond one named step" | P-2 items 1, 2: udev ACL, Lima's lookup paths and TCG fallback, package names | Task; 770 AC-010 |
| REQ-003 | The same check runs when the engine starts and in its status: access lost after Install (the user's seat session ended) refuses the start with the step; a running VM is not affected. | UC-003 | Must | the seat ACL follows the active local session (P-2 item 1) | P-2 | R-L1 |
| REQ-004 | Isolation not weaker than on the Mac: every computer runs in a container inside the VM; the VM sees only the folders `start` receives (808's C-2), read-only ones enforced read-only by the host, and the node's computers folder writable; files a computer writes there belong to the node's user. | UC-003, UC-004 | Must | Task rule | 9p `readonly=on` is enforced by QEMU (Lima source); virtiofs on QEMU is not (DEC-003); ownership P-2b | Task; 770 REQ-002 |
| REQ-005 | On Linux, 808's folder behavior works unchanged: the Linux VM mounts every folder `start` receives at the path C-2 names, so a shared folder core accepts is read-only in the computer. No Linux rule of its own (SR-004: Linux roots, DEC-004 and DEC-008 left this ticket for 808). | UC-004 | Must | the main use case (FR-2) must work on Linux too | P-2b run 2 (`/host/<dir>` layout, 26 PASS) | founder via PTM 2026-12-12 |
| REQ-006 | The card says what it downloads on each platform and, on Linux, that QEMU from the distribution is needed (named at Install), in en and zh-CN. | UC-001, UC-002 | Must | the user knows the cost first (770 REQ-004) | sizes P-2 | 770 REQ-004 |
| REQ-007 | Only redistributable open-source components are shipped, with their licence notices (Lima, Docker, Ubuntu image; QEMU's only if DEC-001 bundles it); nothing is installed outside the extension's folders. | UC-001 | Must | 770 REQ-010 | licences | 770 REQ-010 |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-006 | UC-001 | Linux x86_64 with KVM and QEMU; Install from a test-signed catalog | progress; On and Ready; no password prompt; downloads ≈ 0.9 GB, all SHA-checked | failed download → Failed, nothing left | live, this machine, test-owned node, data on the HDD (DEC-007) |
| AC-002 | REQ-001 | UC-003 | `create_computer` plain and with AutoByteus | 770 AC-002 on Linux: both ready; Chromium; screen View/Control; command with time limit; folders; node paired, relay call, package import | engine start failure → `COMPUTER_START_FAILED` with the reason | the reworked live suites (CEL, PLC, RDC, CMP, CFA) on this machine |
| AC-003 | REQ-004 | UC-003, UC-004 | inside a computer and inside the VM | 770 AC-003: only its own folders and its shared folders in the container; in the VM only the roots and the computers folder; a write by the VM's root into a root fails; a file the computer writes in its workspace belongs to the node's user | — | probe of mounts in container and VM |
| AC-004 | REQ-001 | UC-005 | last computer removed; node stop | 770 AC-004: VM stopped; no `qemu-system-*` or `limactl` process | — | process listing |
| AC-005 | REQ-001 | UC-005 | Off / Update / Remove with a live computer | 770 AC-007; after Remove no `ctx.dir`, `ctx.shortDir`, `~/.lima`, `~/.cache/lima`, QEMU or `limactl` process | — | probe |
| AC-006 | REQ-002, REQ-003 | UC-002, UC-003 | no QEMU; `/dev/kvm` not openable; no `/dev/kvm` | Install fails before any download with the exact step named on the card; `create_computer` refuses (no computer starts); with access lost after Install, the start fails naming the step; never emulation | — | package tests with scripted checks; live: the no-QEMU Install before QEMU is installed on this machine |
| AC-007 | REQ-005 | UC-004 | after the rebase onto 808: a shared folder core accepts on Linux (one in the user's home; one on another drive under `/home` or `/mnt`) | read-only in the computer; its files readable; a write fails; 808's refusals unchanged on Linux | — | live on this machine (808's folder checks run on Linux) |
| AC-008 | REQ-001 | UC-001, UC-003 | linux-arm64 | per DEC-006 | — | per DEC-006 |
| AC-009 | REQ-007 | UC-001 | package content | licence notices; `platforms` include `linux-x64` (and `linux-arm64` per DEC-006); pins per platform | — | package listing review |

## UI, Interaction, And Experience Requirements

- Applicable: Yes (the card's description and Failed reason texts). Product Design not requested.
- Required states: as 770 (Not installed with size, Installing, On, Failed with reason, Not available here); the Failed reason on Linux carries the step.

## Quality And Non-Functional Requirements

| ID | REQ / AC | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001 | Performance | plain computer ready ≤ 30 s with the engine running and the image present; first computer from a stopped engine (image present) ≤ 30 s (770 QR-001/002) | this machine, VM data on the HDD (DEC-007) | live |
| QR-002 | REQ-001 | Operability | engine download ≤ about 1 GiB (measured 0.90 GiB x64, 0.96 GiB arm64); no engine process and no VM memory while no computer exists | — | release sizes; process listing |
| QR-003 | REQ-001 | Performance | first Install to a ready engine ≤ 5 minutes on a normal connection, computer images extra (770 QR-005) | this machine | probe |

## Data Continuity And Acceptable Loss

- Persisted data affected: No new data. The extension's folders as on the Mac.
- Acceptable loss: the VM, its images and running computers on Off/Update/Remove (as 770).
- The QEMU packages the user installs stay; Remove names them as the user's own to remove (no administrator rights).

## External Contracts And Dependencies

| Dependency | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Lima 2.3.1 Linux | QEMU driver; `qemu-system-<arch>`, `qemu-img`, `ssh` on PATH | Lima source | — |
| QEMU (distribution) | ≥ 6.2 recommended | Lima source; Ubuntu 26.04 has 10.2.1 | version spread (R-L4) |
| KVM | `/dev/kvm` openable | P-2 | seat ACL (R-L1) |
| Extension contract v3 | unchanged | 770 C-1, C-2 | — |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/P-2/readonly-probes.md` | P-2 read-only evidence | all | current | evidence |
| `evidence/P-2b/summary.md` | P-2b real-VM evidence (`/host/<dir>` layout) | REQ-001…REQ-005 | current | evidence |
| `evidence/P-2c/summary.md` | 9p freshness and read speed (asked by 808) | REQ-005, DEC-009 | current | evidence |
| `folder-sharing-handoff-to-mac.md` | what went to the Mac's 808 | UC-004, REQ-005 | sent | evidence |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | 9p `security_model=none` gives the node's user the files a container's root writes | REQ-004 | P-2b run 2: a file the container's root writes belongs to uid 1000 (`evidence/P-2b/walk.json`) | Confirmed |
| ASM-002 | The Ubuntu 26.04 amd64 cloud image boots with SeaBIOS | DEC-005 | P-2b run 2: cold start 20.2 s | Confirmed |
| ASM-003 | Lima's port forwarding and host loopback work under QEMU as under vz | REQ-001 | P-2b run 2: host reach and a published port work | Confirmed |

## Decisions

**SR-003 (2026-12-12):** the founder added "share any folder" (FR-1) and "create a folder and share it" as the main use case (FR-2), then moved both to the Mac team ("we do the task on the mac computer … they already worked on the computer feature"); see `folder-sharing-handoff-to-mac.md`. P-2b run 1 measured that Lima refuses `/home` and `/tmp` as mount points, so DEC-004's roots cannot stand as written; the folder mechanism (and with it DEC-004, DEC-008, REQ-005, AC-007) now waits for the Mac team's decision. This ticket keeps the Linux engine build.

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | QEMU: the distribution's package, or bundled with the extension? | the admin step, licence, security patching | A: distribution: one command (`sudo apt install --no-install-recommends qemu-system-x86 qemu-utils`; 19 packages, 18 MiB download, 109 MiB installed on Ubuntu 26.04); security fixes by the distribution; nothing GPL shipped. B: bundle: AutoByteus builds QEMU (+ `qemu-img`, firmware) for two CPUs (no upstream static builds), ships it under GPL-2.0 with its source, rebuilds for every QEMU security fix; about 30–60 MiB more download; removes the step on desktops with a seat ACL, but servers still need group `kvm` | QEMU's device emulation is the VM's border to the host: keeping it patched by the distribution is the safer, cheaper choice, and Lima, Podman and Colima all use the distribution's QEMU on Linux. B adds a second built-and-patched artifact (beside the Ubuntu image, R-2) for one command saved. **Recommend A**; revisit B if users find the step a barrier. Card text per distribution family: phase1-recommendation.md §3a. | Founder | Decided: A (founder 2026-12-12, see Document Status) |
| DEC-002 | How the missing step reaches the user | UC-002 | a new contract field for host checks / the package's Install refusing first with the step as the Failed reason | No contract change: Install checks before any download and fails with the reason (the card already shows a Failed install's reason and offers Install again); `status` and `start` repeat the check. The text names the command for Debian/Ubuntu (from `/etc/os-release` `ID`/`ID_LIKE`); for Fedora, Arch, openSUSE their package command; otherwise "install QEMU (qemu-system-x86_64, qemu-img) with your distribution's packages". Missing `/dev/kvm` access: `sudo usermod -aG kvm $USER`, then log out and in; missing items joined into one line. | Solution Designer | Decided |
| DEC-003 | How the VM sees host folders on Linux | REQ-004 isolation | 9p (Lima's default on Linux; `readonly=on` enforced by QEMU on the host; no extra package) / virtiofs (read-only only inside the guest, virtiofsd#97; needs the `virtiofsd` package) / reverse-sshfs (slow) | The Mac's vz enforces read-only on the host; only 9p does on QEMU. **9p**; P-2b measures ownership, the nested writable folder and a file on another file system under `/home`. | Solution Designer | Decided (P-2b confirms) |
| DEC-004 | Linux shared-folder roots (withdrawn, SR-004) | what the VM can read; which folders agents can share | `/home`, `/mnt`, `/media`, `/srv`, `/tmp` / only the node user's home | The Mac shares Docker Desktop's defaults (`/Users`, `/Volumes`, `/private`, which hold `/tmp` too). Linux equivalents: users' folders (`/home`), extra drives (`/mnt`, `/media`), served data (`/srv`) and scratch (`/tmp`). The VM reads them with the node user's rights only (QEMU runs as that user); a computer sees only the folders it is given. **Recommend `/home`, `/mnt`, `/media`, `/srv`, `/tmp`.** P-2b run 1: Lima refuses `/home` and `/tmp` as mount points. | Founder (security: what the VM sees) | Withdrawn from 27 (SR-004): no Linux roots; the mechanism is 808's |
| DEC-005 | x86_64 firmware | one package less in the step | UEFI (needs `ovmf`) / SeaBIOS (`firmware.legacyBIOS: true`, part of `qemu-system-x86`) | The Ubuntu cloud image is built for both; SeaBIOS keeps the step to two packages. **SeaBIOS**; P-2b confirms the boot. | Solution Designer | Decided (P-2b confirms) |
| DEC-006 | linux-arm64: how to prove it | AC-008; a supported platform | A: an arm64 Linux machine with KVM (a Raspberry Pi 5 with 8 GB, or a Linux arm64 machine the founder has) reached as a node / B: offer `linux-x64` only now, `linux-arm64` its own Task when such a machine exists (narrows REQ-011: needs the founder) / C: ship `linux-arm64` untested | arm64 differs in what can break: UEFI firmware package, `qemu-system-aarch64`, KVM on arm64 boards, the image. Shipping it untested (C) offers a platform we never ran. **Recommend A if the founder has or buys such a machine; otherwise B.** | Founder | Needs user |
| DEC-008 | May a shared folder be a root itself (all of `/mnt`, `/tmp`; on the Mac `/Volumes`, `/private`)? | the container should never get a root (Mac PTM point 3) | today `within` accepts equality / strictly inside a root | A root whole gives a computer everything under it (other drives, every temp file); nothing needs that. **Strictly inside a root, on both OS** (one-line tightening, unit tests). Mac PTM agrees (2026-12-12: the root rule came with 770's a43d212707, in no release; no stored computer has an equal-root folder). Conditions: the refusal says what to pick instead (a folder inside it); per-platform tests through `platform` (equal-root refused, inside accepted, Mac roots unchanged); a Mac delta list sent to the PTM when the design is final; the Mac's real-VM checks (CEL-03, CMP) rerun before the merge, arranged by the Mac PTM. | Founder (asked by the PTM) | Withdrawn from 27 (SR-004): 808 decides what may be shared |
| DEC-009 | The read-only 9p mounts' cache | REQ-005 / 808's REQ-010: a host change must show in a running computer within 5 s | Lima's default `fscache` / `mmap` / `none`; measured in P-2c (`evidence/P-2c/summary.md`) | `fscache` never showed changed contents within 30 s (new and deleted files were at once); `mmap` and `none` showed every change at the first poll (≈0.08 s); 100 MB read: `mmap` 0.17 s, `none` 1.1 s. **`mmap` on every 9p mount, set explicitly.** Lima applies a changed option one boot late, so it is in the VM description from 1.0.0. | Solution Designer | Decided (P-2c) |
| DEC-010 | Evidence for AC-002's computers with AutoByteus (CMP-01…08, DSK-06/07) on Linux: this machine has no test vault | the Linux network path, pairing and relay inside the QEMU VM are unproven; provider calls are made by the host node and are OS-independent (770) | (a) the founder provisions the vault; (b) a keyless probe: pairing and one relayed call to a test-owned scripted provider stand-in; (c) accept as unverified | (c) is rejected: AC-002 names these features and a Linux-only failure would be invisible. **(b) is required now**: it proves the Linux-specific part (the VM network, pairing, relay, the amd64 node image) without keys. (a) is asked of the founder; if the vault is provisioned before Phase 2 ends, CMP and DSK-06/07 also run as written. Keys only through the vault (Mac PTM condition). | Solution Designer (evidence); the founder for (a) | Decided: (b); (a) requested |
| DEC-011 | Where the Phase 2 clone may live | the CEL suite needs the data root's real path ≤ 69 bytes on Linux, so the clone path ≤ 26 bytes; `…/hdd_drive/ab27/w` gives 73 | `/home/ryan-ai/hdd_drive/w` (68 bytes) | The founder's rule (DEC-007) is the HDD, not the SSD; `ab27/` was the Solution Designer's own convention. `/home/ryan-ai/hdd_drive/w` is on the HDD (checked free 2026-12-12), test-owned, deleted by its exact path afterwards and named in the cleanup report. | Solution Designer | Decided |
| DEC-007 | Using this machine for Phase 2 | Task constraint 1 | see the recommendation file §4 | **Recommend yes**, with the scope named there: QEMU installed by the founder (one command, ~110 MiB in `/usr`); everything else under `/var/tmp/ab27…` on the SSD, peak ≤ 25 GiB, deleted afterwards; one VM at a time; never the founder's nodes; secrets only through the test vault; a cleanup report at the end (Mac PTM, §3b). **Location changed by the founder (2026-12-12): "my SSD … possibly broken … better to use just normal disk": all test data on the HDD under `/home/ryan-ai/hdd_drive/ab27/`; nothing on the SSD** (the 0.9 GiB downloaded to `/var/tmp/ab27` moved there, re-verified, `/var/tmp/ab27` removed). | Founder | Decided: yes (founder 2026-12-12) |

**SR-009 (2026-12-12):** the founder rejected 808's `/host/<dir>` approach (the VM reading every top-level folder): folders must reach a computer only through an explicit, user-made list in the UI. This ticket's requirements do not change: REQ-004 and REQ-005 already say the Linux VM mounts exactly the folders `start` receives, wherever C-2 places them. The folder layout, the Linux live runs (AC-002, AC-003, AC-007) and the rebase wait for 808's approved mechanism.

**SR-004 (2026-12-12):** the founder confirmed that autobyteus-808 merges first and owns `computer-folders.ts`, the folder mechanism, C-2 and the Mac package's `hostFolders`. This ticket adds no Linux roots; DEC-004 and DEC-008 are withdrawn here; REQ-005 and AC-007 now say that 808's behavior works on Linux, checked live here after the rebase. 808's mechanism is not final until the founder approves 808's design; this ticket designs against the `/host/<dir>` layout until then.

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, UC-003, UC-005 | AC-001, AC-002, AC-004, AC-005, AC-008 |
| REQ-002 | UC-002 | AC-006 |
| REQ-003 | UC-003 | AC-006 |
| REQ-004 | UC-003, UC-004 | AC-003 |
| REQ-005 | UC-004 | AC-007 |
| REQ-006 | UC-001, UC-002 | AC-001 |
| REQ-007 | UC-001 | AC-009 |

## Architecture Phase Input

- Approved use cases: UC-001…UC-006 once approved.
- Constraints: no contract change here (C-2's change is 808's); 770's design (C-1…C-4, DS-001…DS-006) stays; package per-platform table; no change to `computer-folders.ts`.
- Deferred to design: the check's text per distribution; the package's platform table; the live suites' Linux gates.
- Facts verified: U-L1…U-L4 (P-2b run 2, `evidence/P-2b/summary.md`).

## Readiness Check

- Use cases listed with current/desired behavior: Yes
- Scope and non-goals clear: Yes
- Requirements and ACs testable and traceable: Yes (AC-008 per DEC-006)
- Scenario basis and rejected scenarios recorded: Yes
- Decisions visible with reasoning: Yes
- Content ready for approval: Yes
- Approval recorded: Yes (SR-002) for linux-x64; DEC-006 open for arm64
