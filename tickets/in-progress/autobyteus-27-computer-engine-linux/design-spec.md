# Design Spec — autobyteus-27 Computer Engine on Linux hosts

## Solution And Approval Basis

- Current solution revision ID: SR-007 (SR-004's scope; SR-005 adds DEC-009, the 9p cache, from P-2c; SR-006 takes 808's planned C-2 form and the one package version; SR-007 answers ARCH-REV-001: the host check's full step table (AR27-001) and the live-suite lines split between 808 and this ticket (AR27-002); SR-008 records the part's size exception, raised by implementation, its citation corrected for AR27-003; SR-009 notes that the founder rejected 808's `/host/<dir>` layout; SR-010 takes 808's revised (draft) mechanism, within the escalation trigger)
- Approved requirements baseline: `requirements-doc.md` SR-004, approved for linux-x64 by the founder 2026-12-12 (SR-002); scope narrowed by the founder's own decision that autobyteus-808 merges first (SR-004). linux-arm64 (AC-008) waits for DEC-006.
- Behavior-defining supplements: none. Evidence supplements: `evidence/P-2/readonly-probes.md`, `evidence/P-2b/summary.md`, `evidence/P-2c/` (9p freshness), `folder-sharing-handoff-to-mac.md`.
- User approval of the design: `Not required` (no new behavior; the founder's decisions DEC-001, DEC-007 are recorded). The shared description text changes for the Mac too (Mac delta list, below): the PTM brings it to the Mac PTM.
- **SR-010 revision note (2026-12-12): 808's revised mechanism (808 SR-003, a draft until the founder approves).**
  - C-2 is as planned in SR-006: `start { hostFolders: [{ path, writable, mountPoint }] }`. The list holds `~/AutoByteus Shared` (writable, always), the folders the user listed (writable only with "Can read and change"), and the computers folder (writable). Never top-level folders.
  - `mountPoint` comes from core's `vmPathOf`, under `/host`, never a Lima system path. Core may change a folder's `mountPoint` when its access changes, so the change applies at once (P-2c finding 2: a new mount point applies at once; a changed option on a kept one applies one boot late).
  - The package treats `mountPoint` as given: 808's one `mountPointOf(folder)` returns it after checking it (absolute, not a Lima system path), at its one call site in `vmYaml`. `cache: mmap` stays on every mount.
  - Effect on this design: none beyond what SR-006 planned. Only each folder's mount point comes from C-2, so the escalation trigger is not met.
    - The Linux build mounts exactly what it receives.
    - A writable listed folder is a 9p `rw` mount like the computers folder (P-2b: files written there belong to the node's user).
    - Read-only stays enforced by QEMU on the host. Lima builds QEMU's `-virtfs … readonly=on` from `lima.yaml` at every start (Read, `pkg/driver/qemu/qemu.go`), so an access change from "Can read and change" to "Can read" takes effect on the host side at the next start, whatever the guest's fstab says.
  - Checked for this mechanism (P-2d, Measured): a mount point with a space (`…/AutoByteus Shared`) mounts and reads correctly on 9p, read-only and writable, on two boots. The pinned image's cloud-init escapes it in fstab. Lima's own repair covers only virtiofs, so a change of the image pin reruns P-2d.
  - Effect on the code: at the rebase `vmYaml` calls `mountPointOf(folder)` instead of mounting at `folder.path`. Nothing else.
  - Live suites: CEL-03's folder expectations become 808's listed folders. On Linux, the R-F folder is a folder the suite lists through core (808's API), still created under `os.tmpdir()`.
- **SR-009 revision note (2026-12-12):** the founder rejected 808's `/host/<dir>` approach (every readable top-level folder in the VM). Folders reach a computer only through an explicit, user-made list in the UI, and 808 is revising its requirements with him.
  - What stays: the seam. Core decides each folder's place in the VM (`vmPathOf`) and sends it in `start`; the package reads it only through `mountPointOf` and mounts exactly the folders it receives, 9p, read-only ones enforced by QEMU, `cache: mmap`.
  - What changes: every mention of `/host<path>` or "top-level folders" below is now an example of 808's earlier proposal, not the design's input.
  - Facts that stay true for any mechanism, because Lima refuses system paths as mount points (P-2b run 1): the place must be a non-system path, and Lima fixes mounts at each boot, so a folder added while the VM runs reaches it at the next engine start (770: "the folders apply at each start").
  - Unaffected and built now: the build table, pins, QEMU/KVM check and card step, 9p `mmap`, socket limit.
  - Waiting for 808's approved mechanism: the folder layout, the rows of `computer-engine-live` marked as 808's, the Linux live runs.
- Design status: `Ready` for everything except the folder layout. One dependency: autobyteus-808's C-2 folder change, planned as below and final after the founder approves 808's mechanism and its architecture review. 808's planned form (808 SD via the PTM, 2026-12-12): core owns each folder's place in the VM (it uses the same place as the Docker bind source; core's `computer-folders.ts` `vmPathOf(hostPath)` = `/host<path>`) and sends `start { hostFolders: [{ path, writable, mountPoint }] }`; the package's one exported `mountPointOf(folder)` checks and returns that `mountPoint`, called in `vmYaml`. If the name or meaning changes after 808's review, the PTM passes it on and only that call follows.
- Canonical investigation notes: `investigation-notes.md`
- Authorities read (2026-12-12): `references/design-principles.md` (whole), `DESIGN.md` (worktree root, whole), `templates/design-spec-template.md`, `references/handoff.md`, `references/project-documents.md`, `references/finding-the-cause.md`; 770's `design-spec.md` (C-1…C-4, DS-001…DS-006).
- Conflicts or discrepancies: none.

## Current-State Read

- The Computer Engine package (`AutoByteus/autobyteus-extensions`, `computer-engine/`, 1.0.0, main `ac4ed3d`, unreleased) is one module, `server/index.mjs` (one self-contained ES module, contract §2, `extensions.md:59`; Node built-ins only, its header `index.mjs:9`), built for one platform:
  - `PLATFORM = 'darwin-arm64'` (`index.mjs:55`); `install` refuses another (`:441`, `TEXT.noBuild`);
  - one flat `PINS` (`:31-52`): Lima Darwin-arm64, Ubuntu arm64 image, Docker Engine linux-aarch64, Docker CLI darwin-aarch64;
  - `vmYaml` (`:166-193`) hard-codes `vmType: vz`, `arch: aarch64`, `mountType: virtiofs`, and mounts each host folder at its own path;
  - `UNIX_PATH_MAX = 104` (`:64`) and `TEXT.pathTooLong` say "macOS";
  - the CLI is unpacked whole (`:413`); on Linux Docker's one static tarball holds the CLI and the daemons.
  - Everything else (the action queue, cancel, stop bounds, downloads, stamp, Update rules) is OS-independent.
- `extension.json` `platforms: ["darwin-arm64"]`; its description (en, zh-CN) ends "No administrator password." The contract has one description for every platform.
- `ui/index.html` lists the components and their licences (the same four on Linux); its "How it works" names the macOS folders (808 rewrites that sentence).
- Core (`autobyteus-server-ts`) is OS-independent on the engine path: `thisPlatform()` gives `linux-x64` / `linux-arm64` (`extension-description.ts:133`); the refusal rule reads the catalog's `platforms` (770 C-3); the card already labels `linux-x64` / `linux-arm64` (`ExtensionCard.vue:206`). Its one Linux gap, `SHARED_FOLDER_ROOTS` (`computer-folders.ts:71`), is 808's.
- Live suites are gated to macOS: `computer-engine-live.e2e.test.ts:103-104` (`ON_MAC`, `arm64`), `:336` (other platform), `:477` (`toBe("darwin-arm64")`); `plain-computer-live:48`, `computer-live:90`, `computer-desktop-live:67`, `remove-docker-desktop-computers-live:45`, `sandboxes-migration-live:37`, `application-computers-live:80`. The test engine (`helpers/test-engine-host.mjs`) already passes `platform: ${process.platform}-${process.arch}`.
- P-2b run 2 (a draft Linux part, `probes/p2b/engine-part-linux.mjs`, walked by `walk-linux.mjs`): 26 PASS / 0 FAIL on this machine with Lima 2.3.1 + QEMU 10.2.1/KVM, SeaBIOS, 9p, `/host/<dir>` layout (`evidence/P-2b/summary.md`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`.
- Size rationale: one package module gains a per-platform build table and a host check (about 150 changed lines in `computer-engine/server/index.mjs`), `extension.json`, the page's licence list unchanged, README, the package tests; in core only live-suite gates and two docs. No core source file changes.
- Architectural risk: `High`.
- Risk rationale: a new platform for a security boundary (the VM is the isolation of agents' computers; on Linux the host enforces read-only through QEMU 9p, not vz); a host check that decides when the engine may run (never under emulation); a shared text and package module that the Mac's 808 also changes (merge order and a Mac rerun before merge); a deployment surface (a new `platforms` value in a signed catalog, release order app → package → catalog).
- Escalation trigger: if 808's final C-2 changes more than the mount point of each folder (for example the package must enumerate host folders itself), or if a Linux check fails in Phase 2 live runs (9p, KVM, image boot), the design returns here before implementation continues.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Lima source | `/tmp/ab27-ro/lima` v2.3.1 `pkg/driver/qemu/qemu.go:1285` | `/dev/kvm` not accessible → silent TCG | the package checks KVM before every boot | — |
| Lima source | `pkg/limayaml/validate.go:186` | mountPoint `/ /bin /dev /etc /home /opt /sbin /tmp /usr /var` refused | folders mount at `/host<path>` (808) | — |
| Lima source | `pkg/limayaml/defaults.go:47-48, 845-847`; `pkg/cidata/cidata.go:259` | 9p cache default: `fscache` read-only, `mmap` writable; written into cloud-init's mounts at each start | DEC-009 | — |
| Lima source | `pkg/driver/qemu/qemu.go` (`-virtfs … readonly=on`) | read-only enforced by QEMU on the host | 9p (DEC-003) | — |
| P-2 | `evidence/P-2/readonly-probes.md` | KVM API 12, seat ACL; QEMU 10.2.1 candidate; pins and sizes; socket 68+n bytes | per-platform pins; host check text | — |
| P-2b run 1 | `evidence/P-2b/walk-run1-system-path.log` | `/home`, `/tmp` refused as mount points | `/host` layout | — |
| P-2b run 2 | `evidence/P-2b/walk.json`, `summary.md` | 26 PASS: SeaBIOS boot 20 s, 9p ro enforced, ownership uid 1000, host reach, limits, stop bounds, Remove clean | the whole Linux build | arm64 (DEC-006) |
| P-2b | `evidence/P-2b/01-refusal-without-qemu.log` | Install refused before any download with the apt command; `ctx.dir` not created | REQ-002 order | — |
| P-2c | `evidence/P-2c/summary.md`, `fresh.json`, `fresh-run2.json` | `fscache` (Lima's read-only default): changed contents never seen within 30 s; `mmap`: every change at the first poll (≈0.08 s), 100 MB in 0.17 s; `none`: ≈0.08 s, 100 MB in 1.1 s; a changed option applies one boot late | DEC-009: `9p.cache: mmap` on every mount, explicit | — |
| Package | `computer-engine/server/index.mjs` (lines above) | darwin-only constants | build table | — |
| Core | `extension-description.ts:133`, `ExtensionCard.vue:206`, 770 C-3 | Linux platform strings and labels exist | no core source change | — |

## Intended Change

The package gets a build per platform (`darwin-arm64` unchanged, `linux-x64` new, `linux-arm64` per DEC-006) and, on Linux, a check of what it cannot bring (KVM, QEMU, ssh) before any download and before every boot, which names the one command that adds what is missing. Core changes only tests and docs.

## Change Scope (Mandatory)

- In scope: UC-001…UC-005 on Linux; the package module, description, README and tests; core live-suite gates; `computers.md` and `extensions.md` Linux parts.
- Derived consumers: `extension.json` `platforms` feeds the signed catalog entry (`catalog.json`, written at release) and core's refusal rule; the catalog entry is regenerated at release from the package (release order). The description text feeds the card in both languages.
- Deliberately left alone: `computer-folders.ts`, `SHARED_FOLDER_ROOTS`, the never-list, Docker bind translation, the folder UI, C-2's folder fields (all 808); the action queue, cancel and stop bounds, download, stamp and Update rules (770, OS-independent); the extension contract; macOS behavior except the shared description text.
- Follow-ups: none yet.

## Terminology

- **Build**: what the package needs for one platform: its pins, how the VM is described, its socket limit and its host check.
- **Host check**: on Linux, what the extension cannot bring itself, checked on this computer: KVM openable, QEMU, `qemu-img`, `ssh`.
- **Step**: the one command (or firmware instruction) the host check names.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | New | card "Not available here" (`platforms`) | card → core install → part `install`: build for `ctx.platform` → host check → socket check → downloads (deduped by file) → set-up (build's VM description) → stamp | DS-001 |
| UC-002 | New | — | `install` → host check fails → throws the step before `downloads/` exists → card Failed with the reason | DS-001, DS-004 |
| UC-003 | New | `COMPUTER_PLATFORM_NOT_SUPPORTED` | core `start {hostFolders}` → part `start`: when not Running, host check → VM description with each folder at `mountPointOf` → `limactl start` → Docker answers → endpoint | DS-002, DS-004 |
| UC-004 | New (808's rule) | every folder refused on Linux | as UC-003; core gives the folders and bind sources (808) | DS-002 |
| UC-005 | New | — | unchanged part `stop` / lifecycle stop / Remove (770) on QEMU | DS-003 |
| UC-006 | Passing through | 770 C-3 | unchanged | — |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `probes/p2b/engine-part-linux.mjs` | disposable draft Linux part | REQ-001…REQ-004 | proven shapes reused (vmYaml, host check); not code to copy wholesale | evidence |
| `evidence/P-2b/summary.md` | real-VM walk | REQ-001…REQ-005 | basis of every Linux value | current |
| `evidence/P-2c/` | 9p freshness and read speed | REQ-005 (808 REQ-010) | the read-only mounts' cache | current |
| `phase1-recommendation.md` §3a | step text per distribution | REQ-002, DEC-002 | the `QEMU_STEP` table | approved (SR-002) |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature` (a new platform for an existing extension).
- Current design issue found: `Yes`, small: the package's platform values are scattered constants (`PLATFORM`, `PINS`, `UNIX_PATH_MAX`, `vmYaml` literals) that would each need a branch per OS.
- Structural triggers that fire:
  - *Several kinds or forms* (Principle 1): one mechanism, several platforms. Response: one `BUILDS` table keyed by platform, read once per call by `buildFor(ctx.platform)`; no `if (linux)` branches outside the table and the host check.
  - *Derived data* (Principle 14): `platforms` in `extension.json` and the keys of `BUILDS` say the same thing. Response: a package test asserts they are equal (the description is data the contract freezes; the module cannot import JSON at runtime without a file read, so the test is the single check).
  - *Ownership overlap* (Principle 10): the folder's place in the VM is decided by core (`computer-folders.ts` `vmPathOf`, 808), which uses the same place for the Docker bind source, and sent in C-2 as `mountPoint`. Response: the package only reads it through 808's one exported `mountPointOf(folder)` (check and return); this ticket neither computes nor checks it again.
  - Ruled out: *Data contract* (no field added: C-2 unchanged by this ticket; 808 owns its change); *Persisted data* (none); *Hidden dependency* (the host probe is passed in like `pins`/`env` today).
- Deliberate deviations: one (SR-008, raised by implementation).
  - Principle 15 and the implementation rule of at most 500 effective non-empty lines per source file: `computer-engine/server/index.mjs` grows from 491 to about 600–620 non-empty lines and stays one file.
  - Why the reason holds: the extension contract §2 makes the package's server part "one self-contained ES module" (`autobyteus-server-ts/docs/modules/extensions.md:59`), and `packageFiles` (`scripts/lib/extension-package.mjs:39-42`) ships only `server/index.mjs` under `server/`; Node built-ins only is the module's own rule (`index.mjs:9`). The contract is out of scope (requirements § Out Of Scope).
  - Rejected alternative: splitting the source into `server/src/*.mjs` bundled at pack time. It adds a build step to a package that has none, changes `pack.mjs` and how the tests import the part, and the shipped artifact would still be one file.
  - Compensation: the module keeps the section order of § Draft File Responsibility Mapping, each section with a one-line header comment (pins per platform → `BUILDS` → `TEXT` → host probe, `HOST_STEPS` and `hostCheck` → layout and socket check → run/sha → `vmYaml` → provisioning → `createComputerEngine`).
  - Code review checks the exception against this record, not against the general limit.
- Root cause classification: `File Placement Or Responsibility Drift` (platform facts spread through the module).
- Refactor needed now: `Yes`, local: gather the platform facts into `BUILDS`.
- Evidence: `index.mjs:31-64, 166-193, 441`.
- Design response: `BUILDS` + `buildFor`; `createComputerEngine({ builds, env, host })`.
- Intentional deferrals: linux-arm64 row (DEC-006).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

`Not Affected` by this ticket. C-1 (description), C-2 (`start {hostFolders}` → `{dockerCommand, dockerHost, dockerConfig}`, `stop`, `status`) and the stamp `engine.json { pins }` keep their shape here. `platforms` gains a value (a value, not a field). C-2's folder change is 808's: each `hostFolders` entry gains `mountPoint` (core's `vmPathOf`, `/host<path>`); this design consumes it only through `mountPointOf`, which returns it after 808's check. The Linux build adds no field and no rule of its own on folders. The stamp's `pins` map keeps the four names on every build (`lima`, `image`, `engine`, `cli`); on Linux `engine` and `cli` carry the same SHA-256 (one file).

## Persisted Data / State Transition Decision

`Not Affected`: no stored data changes; a Linux install is new. A Mac install's stamp is unchanged (same names, same pins).

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-002 | - | card Install | On/Ready or Failed with the step | part `install` | the check before any download |
| DS-002 | Primary End-to-End | UC-003, UC-004 | - | core `start {hostFolders}` | endpoint, or refusal with the step | part `start` | never boots without KVM |
| DS-003 | Primary End-to-End | UC-005 | - | core `stop` / lifecycle stop / Remove | VM stopped; nothing left | part `stop` (770) | unchanged on QEMU |
| DS-004 | Bounded Local | UC-002, UC-003 | DS-001 at `install`, DS-002 at `start`, `status` | host probe | `null` or the reason with the step | `hostCheck` of the build | one place decides what is missing and the step |

**Area:** `computer-engine/server/index.mjs` (`BUILDS`, `buildFor`, `hostCheck`, `vmYaml`, `mountPointOf` (808), `install`, `status`, `actions.start`), `computer-engine/extension.json`, `computer-engine/ui/index.html`, `README.md`, `tests/computer-engine.test.mjs`; core: the live suites and `test-engine-host.mjs`; docs `computers.md`, `extensions.md`.

## Primary Execution Spine(s)

- DS-001: `card → core installExtension → part.install(ctx) → buildFor(ctx.platform) → build.hostCheck(host) → checkSocketPaths(build) → download(unique pin files) → setUp(build: vmYaml, unpack CLI member) → stamp`
- DS-002: `core ComputerEngineRole.start → part.actions.start(ctx, {hostFolders}) → buildFor → [state ≠ Running] build.hostCheck → vmYaml(build, hostFolders via mountPointOf) → limactl start → waitForDocker → endpoint`
- DS-003: unchanged (770 DS-…): `part.stop` / `actions.stop` → `stopVm` → `limactl stop [--force]`.

## Return Or Event Spine(s)

- DS-001 at `install`: a thrown `Error(step)` → core marks the install Failed with `message` (contract §4; the card shows it and offers Install again).
- DS-002 at `start`: a thrown `Error(step)` → core `COMPUTER_START_FAILED` "The Computer Engine could not start: <reason>" (770).
- `status` returns `{ ready: false, message: step }` when the VM is not running and the check fails; `Running` is reported as today.

## Bounded Local / Internal Spines

- DS-004, attached at DS-001 `install`, DS-002 `start`, and `status`: `hostCheck(host) → open /dev/kvm (absent | denied | ok) → find qemu-system-<arch>, qemu-img (and on arm64 the UEFI file) on TOOL_PATH → qemu version ≥ 6.2 → find ssh → osFamily(/etc/os-release) → one reason line`. Matters because it is the only guard against Lima's silent emulation and the only place the step text is written.

### The host check's steps (DS-004; AR27-001)

`hostCheck` owns every text below; the package exports the table as `HOST_STEPS` (it replaces the narrower `QEMU_STEP`). The texts are English, as all of the part's messages are (770 `TEXT`).

**Facts, in a fixed order** (from the host probe):
1. KVM: `absent` (no `/dev/kvm`), `denied` (`/dev/kvm` cannot be opened read-write), or `ok`.
2. QEMU: `missing` (`qemu-system-x86_64` or `qemu-img` not found on `TOOL_PATH`, the PATH `limactl` gets, `index.mjs:57, 259`), `old` (`qemu-system-x86_64 --version` below 6.2), or `ok`.
   - The version is read with a 1 s bound, so `status` stays inside core's 5 s (`server-part-host.ts:9`).
   - A version that cannot be read counts as `ok`: Lima then fails at boot with its own message.
3. ssh: `missing` (no `ssh` on `TOOL_PATH`) or `ok`.

**Family**, from `/etc/os-release`:
- `debian`: `ID` or `ID_LIKE` contains `debian` or `ubuntu` (Debian, Ubuntu, Mint, Pop!_OS…).
- `fedora`: `ID` is `fedora`. RHEL-like systems ship QEMU as `qemu-kvm`, outside `TOOL_PATH`, so they get `other`.
- `arch`: `ID` or `ID_LIKE` contains `arch` (Arch, Manjaro, EndeavourOS).
- `other`: anything else, or no file.

**Packages per family** (x86_64; the arm64 row comes with DEC-006):

| Family | Install command | For QEMU `missing` | For ssh `missing` |
| --- | --- | --- | --- |
| debian | `sudo apt install --no-install-recommends <packages>` | `qemu-system-x86 qemu-utils` | `openssh-client` |
| fedora | `sudo dnf install <packages>` | `qemu-system-x86-core qemu-img` | `openssh-clients` |
| arch | `sudo pacman -S <packages>` | `qemu-base` | `openssh` |
| other | none: the phrase "Install <names> with your distribution's packages" | QEMU (qemu-system-x86_64 and qemu-img) | the OpenSSH client |

**What it needs** (sentence 1: "The Computer Engine needs <items joined by ', ' and a final ' and '>."):

| Fact | Item |
| --- | --- |
| KVM `absent` | hardware virtualization (/dev/kvm is missing) |
| KVM `denied` | access to /dev/kvm |
| QEMU `missing` | QEMU (qemu-system-x86_64 and qemu-img in /usr/bin) |
| QEMU `old` | QEMU 6.2 or newer (this computer has <found>) |
| ssh `missing` | the OpenSSH client (ssh) |

**What to do** (sentence 2). The parts below are kept in this order and joined with "; then ":
- a. KVM `absent`: "Turn on virtualization (Intel VT-x or AMD-V) in this computer's firmware settings". No command can add it, and KVM `denied` cannot be known then.
- b. QEMU `old`: "update to a release of your distribution with QEMU 6.2 or newer (for example Ubuntu 22.04, Debian 12 or Fedora 36)". No package command of that release helps.
- c. Packages: one install command of the family with every missing package, QEMU's first and then ssh's. For `other` it is the install phrase instead.
- d. KVM `denied`: `sudo usermod -aG kvm $USER`.

The commands (c for a known family, and d) form a single "run: <c> && <d>" part. That makes one administrator line at most (REQ-002); a and b are the steps that no command can take.

Sentence 2 is the first part capitalised, then the rest. When d is present, ", then log out and back in" follows. The sentence ends with ", and Install again."

**Examples** (the exact texts test 3 asserts):

1. Ubuntu with no QEMU: "The Computer Engine needs QEMU (qemu-system-x86_64 and qemu-img in /usr/bin). Run: sudo apt install --no-install-recommends qemu-system-x86 qemu-utils, and Install again."
2. A Debian server with no QEMU, no ssh and no seat ACL: "The Computer Engine needs access to /dev/kvm, QEMU (qemu-system-x86_64 and qemu-img in /usr/bin) and the OpenSSH client (ssh). Run: sudo apt install --no-install-recommends qemu-system-x86 qemu-utils openssh-client && sudo usermod -aG kvm $USER, then log out and back in, and Install again."
3. Ubuntu 20.04 (QEMU 4.2.1) with no seat ACL: "The Computer Engine needs access to /dev/kvm and QEMU 6.2 or newer (this computer has 4.2.1). Update to a release of your distribution with QEMU 6.2 or newer (for example Ubuntu 22.04, Debian 12 or Fedora 36); then run: sudo usermod -aG kvm $USER, then log out and back in, and Install again."
4. Fedora with virtualization off and no QEMU: "The Computer Engine needs hardware virtualization (/dev/kvm is missing) and QEMU (qemu-system-x86_64 and qemu-img in /usr/bin). Turn on virtualization (Intel VT-x or AMD-V) in this computer's firmware settings; then run: sudo dnf install qemu-system-x86-core qemu-img, and Install again."
5. Another distribution with no QEMU and no ssh: "The Computer Engine needs QEMU (qemu-system-x86_64 and qemu-img in /usr/bin) and the OpenSSH client (ssh). Install QEMU (qemu-system-x86_64 and qemu-img) and the OpenSSH client with your distribution's packages, and Install again."
6. Arch with only ssh missing: "The Computer Engine needs the OpenSSH client (ssh). Run: sudo pacman -S openssh, and Install again."

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | Install picks the build for this computer; on Linux it checks the host first and refuses with the one step before creating any folder; then downloads each distinct file once, creates the VM from the build's description, provisions Docker offline, stops it, stamps | build, pins, VM | `install` | host check, socket limit |
| DS-002 | A start that must boot re-checks the host (KVM access may be gone since Install), writes the VM description with every folder at its `/host` place, boots, waits for Docker, answers the endpoint; a running VM answers at once | build, host folders | `actions.start` | host check |
| DS-003 | unchanged | VM | `stop` | — |
| DS-004 | one function decides what is missing and writes the one line | host facts | `hostCheck` | os-release family |

## Spine Actors / Main-Line Nodes

`install`, `actions.start`, `status`, `stop` (the part's contract surface); `buildFor`; `hostCheck`; `vmYaml`.

## Ownership Map

```text
BUILDS (computer-engine/server/index.mjs; planned, replaces PLATFORM, PINS, UNIX_PATH_MAX and vmYaml's literals)
- Decides: per platform: pins {lima, image, engine, cli}; vm {vmType, arch, mountType, legacyBIOS}; socketLimit; hostCheck (or none)
- Holds: frozen constants only
- Used by: DS-001, DS-002 via buildFor(ctx.platform)
- Does not own: the folders (core / 808), the step texts (hostCheck)

buildFor(platform) (planned)
- Decides: the build for ctx.platform, or throws TEXT.noBuild(platform) (today's refusal, :441)
- Used by: install, status, actions.start

hostCheck (planned; linux builds only)
- Decides: what is missing on this host and the one line naming the step (DEC-002), per arch and distribution family
- Reads: the injected host probe { openKvm, findProgram, qemuVersion (1 s bound), osRelease } (default: the real host)
- Holds: HOST_STEPS (families, packages, items, parts; § The host check's steps)
- Used by: install (before anything), status (when the VM is not running), actions.start (before a boot)
- Does not own: whether the engine is running (vmState)

vmYaml(ctx, build, hostFolders) (existing, modified)
- Now: vz/aarch64/virtiofs literals, mounts at their own path (:166-193)
- After: the build's vm values; each folder at mountPointOf(folder) (808); on Linux every mount carries `9p: { cache: mmap }` (DEC-009; build.vm.ninePCache)

mountPointOf(folder) (808 writes it; existing after the rebase; exported, one call site in vmYaml)
- Decides: nothing of its own: checks and returns the mountPoint core sent (core's vmPathOf decides it: /host<path>)
- Does not own here: anything Linux-specific

checkSocketPaths (existing, modified): the limit from build.socketLimit; TEXT.pathTooLong names "this system" and the limit
setUp (existing, modified): unpacks only `docker/docker` from build.pins.cli; the engine archive copied into the VM as today
install's download loop (existing, modified): each distinct pin file once (Linux: engine = cli)
```

## Thin Entry Facades / Public Wrappers

`N/A`: the part's default export is the contract surface (770).

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| host probe (`openKvm`, `findProgram`, `qemuVersion`, `osRelease`) | DS-004 | `hostCheck` | read the host's facts | tests inject a scripted host, as they inject `pins`/`env` today | checks spread through install/start, untestable |
| distribution family | DS-004 | `hostCheck` | `/etc/os-release` `ID`/`ID_LIKE` → debian / fedora / arch / other | the step's command | — |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| platform of this computer | platform, thisPlatform | core, package | `extension-description.ts:133` (core → `ctx.platform`) | Reuse | — |
| refusal for another platform | noBuild | package | `index.mjs:72, 441` | Reuse | — |
| program runner | spawn, run | package | `run` `index.mjs:128` | Reuse (qemu `--version`) | — |
| host check | kvm, qemu, os-release | package, core, other extensions | none | Create New | nothing checks host prerequisites today |
| folder's place in the VM | mountPoint, /host, vmPathOf | core and package after 808 | core `computer-folders.ts` `vmPathOf` (decides); package `mountPointOf` (reads) | Reuse | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| per-platform set | `BUILDS`, `buildFor` | Yes | Yes ("no build for <platform>" already in TEXT) | Low | — |
| prerequisite check | `hostCheck` | Yes | Yes | Low | — |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | platform list | `extension.json platforms`; `BUILDS` keys | One owner (the description, frozen data) | the test asserts `Object.keys(BUILDS)` equals `platforms` | test added |
| 1 | folder place in VM | core `vmPathOf` (808); package `mountPointOf` (808); P-2b draft `/host${path}` | One owner: core's `vmPathOf`; the package reads it from C-2 | the draft's own computation is not ported | — |
| 1 | the step text | `hostCheck`; card | One owner: `hostCheck` | the card shows the error message as is | — |
| 1 | KVM/QEMU readiness at start | `hostCheck`; Lima (silent TCG) | One owner: `hostCheck` | runs before every boot | — |
| 2 | (re-check) | — | nothing new | — | — |

## Ownership Boundaries

The part's contract surface (`install`, `status`, `stop`, `actions`) stays the only entry. `BUILDS`, `buildFor`, `hostCheck` and the probe are internal; tests reach them through `createComputerEngine({ builds, env, host })` and the exported `BUILDS`, `TEXT`, `QEMU_STEP`.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Mechanism | Upstream Callers | Forbidden Bypass | Fix If Too Thin |
| --- | --- | --- | --- | --- |
| part (default export) | BUILDS, hostCheck, vmYaml, limactl | core's extension host | core reading BUILDS or checking KVM itself | — |

## Dependency Rules

Inside one module there are no imports; the rules are the call direction: `install/status/actions.start → buildFor → BUILDS`; `→ build.hostCheck → host probe`; `actions.start → vmYaml → mountPointOf`. Forbidden: `hostCheck` calling `limactl` or the VM; any `process.platform` read in the part (the platform comes only from `ctx.platform`, as today).

Core: the live suites import `helpers/test-engine.ts` as today; no new edge. A suite's platform gate reads `process.platform`/`process.arch` only in the suite (as today).

| Contract | Owner | Files That Use It | Spine And Step |
| --- | --- | --- | --- |
| C-2 (`start`, `stop`, `status`) | 770 / 808 | core `computer-engine-role`, the part | DS-002 |

Collaborators: `createComputerEngine({ builds = BUILDS, env = process.env, host = realHost })`; the default export uses the defaults. No process-wide lookup added.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `buildFor(platform)` | build | the build or `noBuild` | `<os>-<cpu>` | |
| `hostCheck(host)` | host prerequisites | `null` or one reason line | — | per build (arch fixed by the build) |
| host probe | host facts | `openKvm() → 'ok'|'absent'|'denied'`; `findProgram(name) → path|null`; `qemuVersion(path) → 'x.y.z'|null`; `osRelease() → text` | — | real by default; a scripted one in tests: adds a real seam (two implementations), not a forwarder |

## Interface Boundary Check

| Interface | Singular? | Explicit Identity? | Ambiguity | Action |
| --- | --- | --- | --- | --- |
| buildFor | Yes | Yes | Low | — |
| hostCheck | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision | Notes |
| --- | --- | --- | --- | --- |
| extensions repo `computer-engine/` | builds, host check, VM description | DS-001…DS-004 | Extend | one module (contract §2) |
| core `tests/e2e/computers/` | Linux gates | — | Extend | no source change |
| core docs | Linux facts | — | Extend | |

## Draft File Responsibility Mapping

The part stays one file by contract (§2: one self-contained ES module; `packageFiles` ships only it). Sections inside it in this order: pins per platform → `BUILDS` → `TEXT` → host probe and `hostCheck` → layout/socket check → run/sha → `vmYaml` (+ `mountPointOf`) → provisioning → `createComputerEngine`.

## Reusable Owned Structures Check

| Repeated Structure | Shared File | Owner | Why | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| build | `BUILDS` in `index.mjs` | the part | one shape per platform | Yes (no per-build optional fields except `hostCheck`, `legacyBIOS`) | Yes | a bag of OS flags read by branches |

## Shared Structure Tightness Check

| Structure | One Meaning? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| build `{ pins, vm: {vmType, arch, mountType, ninePCache, legacyBIOS}, socketLimit, hostCheck }` | Yes | Yes | Low | `ninePCache` and `legacyBIOS` only on the 9p/x86_64 builds; `hostCheck` `null` on darwin |

## Final File Responsibility Mapping

As the change inventory below.

## Applied Patterns

Strategy (small): the build's `hostCheck` and `vm` values select per-platform behavior behind one part.

## Target Subsystem / Folder / File Mapping

Extensions repo (`AutoByteus/autobyteus-extensions`):

| Path | Kind | Change | Owner | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `computer-engine/server/index.mjs` | File | Modify | the part | `BUILDS` (`darwin-arm64` as today; `linux-x64`: Lima `lima-2.3.1-Linux-x86_64.tar.gz` `7689effb…1f13`, image `ubuntu-26.04-server-cloudimg-amd64-20261129.img` `28e6cfe7…6ab6d`, Docker `docker-29.10.2-linux-x86_64.tgz` `6813af07…01d9` as `engine` and `cli`; `vm {qemu, x86_64, 9p, legacyBIOS: true}`; `socketLimit: 108`; `hostCheck`); `buildFor`; `hostCheck` + `QEMU_STEP` + host probe; `vmYaml` from the build (`9p.cache: mmap` on every mount, DEC-009); downloads deduped by file; CLI member `docker/docker` only; `TEXT.pathTooLong` OS-neutral; the header comment names both OS | a `process.platform` read; folder rules | `PLATFORM`, `PINS`, `UNIX_PATH_MAX` → `BUILDS` |
| `computer-engine/extension.json` | File | Modify | description | `platforms: ["darwin-arm64", "linux-x64"]` (+ `linux-arm64` per DEC-006); description en/zh-CN (Mac delta 1) | — | — |
| `computer-engine/ui/index.html` | File | Keep (Linux-true after 808's sentence) | page | licences unchanged (same four components; QEMU is the user's own) | — | — |
| `README.md` | File | Modify | docs | the Computer Engine row and section: Linux x86_64, QEMU/KVM check, 9p `mmap`; folders as 808's approved mechanism describes | — | — |
| `tests/computer-engine.test.mjs` | File | Modify | tests | today's cases on the darwin build via `builds`; new cases (below) | — | — |
| `catalog.json` | File | Keep | release | written at release (order: app, package, catalog) | — | — |

Core (`autobyteus-workspace`, branch of this ticket, rebased onto 808):

| Path | Kind | Change | Responsibility |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/computers/computer-engine-live.e2e.test.ts` | File | Modify | the lines below, split between 808 and this ticket (AR27-002) |
| `…/plain-computer-live.e2e.test.ts` `:48`, `computer-live` `:90`, `computer-desktop-live` `:67`, `remove-docker-desktop-computers-live` `:45`, `sandboxes-migration-live` `:37`, `tests/e2e/applications/application-computers-live.e2e.test.ts` `:80` | File | Modify | the gate `process.platform === "darwin"` becomes darwin or linux; the gate comments say "on macOS or Linux" |
| `…/helpers/test-engine-host.mjs` | File | Modify (this ticket's part) | header: the socket limit per OS (104 macOS, 108 Linux); a Linux usage line next to the macOS one. 808 owns its `--share-ro` arguments and the `mountPoint` it sends, because C-2 changes there |

`computer-engine-live.e2e.test.ts`, line by line. **808 rewrites** what follows from the folder layout on both OS; **this ticket adds** the Linux values, on top of 808's version after the rebase:

| Lines (at `a8d348cd22`) | What it is | 808 (layout, both OS) | This ticket (Linux) |
| --- | --- | --- | --- |
| `:21`, `:594`, `:624-626` | CEL-03: "mounts exactly the shared-folder roots"; the probe `ls /Users /Volumes /private`; the expected VM mounts | rewrites them to its approved layout (SR-009: an explicit, user-made folder list; the `/host` top-level layout was rejected) | nothing beyond 808's version: on Linux the same expectations hold with the folders the suite gives |
| `:49-55` | the gate's header: "on macOS", "Apple silicon", "PINS", "65 bytes (a clone under /private/tmp)" | — | "on macOS (Apple silicon) or Linux x86_64"; "the package's pinned files" instead of `PINS`; the data root's limit per OS: 65 bytes on macOS, 69 on Linux (the socket limits 104 and 108 minus the same 39 bytes); example clone roots `/private/tmp` (macOS) and a short folder of the tester's choice (Linux) |
| `:19`, `:558`, `:796`, `:868` | nothing in the node's `~/.lima` or `~/Library/Caches/lima` | — | Lima's cache folder per OS: `Library/Caches/lima` on macOS, `.cache/lima` on Linux |
| `:103-104`, `:297` | gates `ON_MAC`, `arm64` | — | a supported set `{darwin-arm64, linux-x64}` from `process.platform`/`process.arch`; CEL-01 runs on macOS and Linux |
| `:336` | another platform for the refusal case | — | one outside the supported set, `win32-x64`, on every OS |
| `:404-405` | `virtualMachineCount`: `com.apple.Virtualization.VirtualMachine` processes | — | on Linux, `qemu-system-x86_64` processes whose command line names this node's machine folder |
| `:407-410` | machine logs `serialv.log` | — | Linux: `serial.log` (QEMU's console) |
| `:477` | `expect(platform).toBe("darwin-arm64")` | — | the platform is in the supported set |
| `:479-484`, `:500` | R-F: a 16 MB HFS+ disk image under `/Volumes` (`hdiutil`), detached afterwards | 808 may change how the folder is given, not where it lives | Linux: the suite creates its R-F folder under its own test root, `fs.mkdtempSync(path.join(os.tmpdir(), "cel-rf-"))`, with no fixed or personal path. The evidence records whether it is on another file system than the data root (`stat().dev`); on this machine `/tmp` is tmpfs and the data root is on the HDD. The suite removes it by its exact path in `afterAll` |
| `:568` | data root ≤ 65 bytes | — | the limit per OS (65 / 69) |
| `:570` | listed `vmType: "vz"` | — | the platform's type: `vz` / `qemu` |
| `:585` | `findmnt -t virtiofs` | — | the platform's mount type: `virtiofs` / `9p` |
| `:616`, `:636` | evidence key `ownedByMacUser` | — | renamed `ownedByNodeUser` (same check, both OS) |
| `autobyteus-server-ts/docs/modules/computers.md` | File | Modify | the engine on Linux: QEMU/KVM need and the step, 9p |
| `autobyteus-server-ts/docs/modules/extensions.md` (§ Computer Engine) | File | Modify | offered on Apple silicon Macs and Linux x86_64; QEMU (Linux) vs vz (Mac); "no administrator password" only for the Mac |
| `autobyteus-server-ts/src/**` | — | Keep | no change |

New package tests (scripted host, no VM):

1. `BUILDS` keys equal `extension.json` `platforms`; each pin https + SHA-256.
2. linux-x64 install: the VM description says `vmType: qemu`, `arch: x86_64`, `legacyBIOS: true`, `mountType: 9p`, and after a start every mount has `9p: { cache: "mmap" }`; three distinct files downloaded; `docker/docker` unpacked alone; stamp has four names.
3. Host check, each refusing before `ctx.dir/downloads` exists, with the exact texts of § The host check's steps:
   - examples 1–6;
   - KVM `denied` alone;
   - QEMU 6.1 alone (`old`), and 6.2.0 accepted;
   - a version that cannot be read is accepted;
   - the family from `os-release`: Mint (`ID_LIKE=ubuntu`) → debian, Manjaro (`ID_LIKE=arch`) → arch, CentOS (`ID_LIKE="rhel fedora"`) → other, no file → other;
   - the version probe is called with its 1 s bound.
4. `status`: stopped VM + check fails → `ready: false` with the step; running VM → `Running` regardless.
5. `start`: stopped VM + check fails → rejects with the step, `limactl start` never called; running VM → endpoint without a check.
6. Socket limit: linux 108, darwin 104 (today's test parameterized).
7. darwin build unchanged: today's cases pass as before.

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Note |
| --- | --- | --- | --- | --- |
| `computer-engine/server/index.mjs` | Mixed Justified | Yes | Low | one module by contract §2; it passes the 500-line limit by recorded exception (Task Design Health, deviations; SR-008) |

## Derived Layering

`N/A`.

## Legacy Removal Policy (Mandatory)

- Obsolete: `PLATFORM`, flat `PINS`, `UNIX_PATH_MAX`, `vmYaml`'s literals; the description's "No administrator password." for every platform.
- Compatibility wrappers kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `PLATFORM` (`index.mjs:55`) | one platform no longer | `BUILDS` keys + `buildFor` | |
| `PINS` export (`:31`) | pins are per build | `BUILDS[p].pins` (tests import `BUILDS`) | the README's `PINS[].file` wording follows |
| `UNIX_PATH_MAX` export (`:64`) | per OS | `BUILDS[p].socketLimit` | |
| P-2b drafts `probes/p2b/*.mjs` | evidence only | — | stay in the ticket as evidence, never shipped |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut |
| --- | --- | --- | --- |
| keep `PINS`/`UNIX_PATH_MAX` exports beside `BUILDS` | tests import them | Rejected | tests import `BUILDS` |
| a per-platform description field in the contract | the "No administrator password" line | Rejected (contract change) | one text true on both OS |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| platform values | `const b = buildFor(ctx.platform); vmYaml(ctx, b, folders)` | `if (ctx.platform.startsWith('linux')) … else …` in install/start/vmYaml | one table, no scattered branches |
| step text | example 2 of § The host check's steps (one line: what it needs, then one `run:` with every package and the group step) | three separate errors, or "QEMU missing" with no command | REQ-002: one line, one step |

The build shape:

```js
export const BUILDS = Object.freeze({
  'darwin-arm64': { pins: { lima, image, engine, cli }, vm: { vmType: 'vz', arch: 'aarch64', mountType: 'virtiofs' }, socketLimit: 104, hostCheck: null },
  'linux-x64': { pins: { lima: limaLinuxX64, image: ubuntuAmd64, engine: dockerLinuxX64, cli: dockerLinuxX64 },
    vm: { vmType: 'qemu', arch: 'x86_64', mountType: '9p', ninePCache: 'mmap', legacyBIOS: true }, socketLimit: 108, hostCheck: linuxHostCheck('x86_64') },
})
```

Card description (Mac delta 1), en: "…Each kind of computer downloads its image the first time (1.1 GB, or 2.2 GB with AutoByteus). On a Mac it needs no administrator password. On Linux it needs QEMU and KVM: Install names the one command that adds what is missing." zh-CN: "…在 Mac 上无需管理员密码。在 Linux 上需要 QEMU 和 KVM：安装时会给出补齐所缺内容的那一条命令。"

## Change / Refactor Sequence

1. Wait for 808 to merge (core and extensions repo); rebase this branch and branch the extensions work from 808's package.
2. Package: introduce `BUILDS` with the darwin build only; all of today's tests green (pure refactor).
3. Add `linux-x64` build, host probe and `hostCheck`, `QEMU_STEP`; the description and `platforms`; new tests.
4. Core: live-suite gates and docs.
5. Phase 2 on this machine (HDD, one heavy run at a time): the live suites CEL, PLC, RDC, CMP, CFA with the real package; 808's folder checks on Linux (AC-007).
6. Before merge: the PTM and the Mac PTM; the Mac reruns CEL-03, CMP and install on the final package with the founder's word.
7. Release only on the founder's word: app → package → catalog.

## Key Tradeoffs

- Distribution QEMU (DEC-001 A) keeps the step but ships nothing GPL and gets security fixes from the distribution.
- 9p over virtiofs: host-enforced read-only, no extra package. With `mmap` a 100 MB read takes 0.17 s from the host's page cache (P-2c).
- One description for both OS (no contract change) at the cost of a slightly longer text.

## Risks

- R-L1 seat ACL lost → next start refused with the step (designed).
- R-L4 Fedora/Arch steps untested.
- 808's C-2 changes after its review → only the `mountPointOf` call follows; if more changes, escalation.
- Package version: ONE version for 808's and this ticket's changes, no interim bump (808 SD, 2026-12-12): `extension.json` stays `1.0.0` (unreleased); both ride in the first version the Mac's Task 801 publishes.
- 9p freshness (808 REQ-010): settled by DEC-009 (P-2c). A later version that changes a 9p option on a kept VM takes effect one boot late (Lima); such a change should also change a pin or recreate the VM.

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001 | Pass | downloads deduped by file (Linux engine = cli) added after the walk |
| UC-002 | Pass | the check runs before `checkSocketPaths` and before `downloads/` is created (P-2b log 01) |
| UC-003 | Pass | the check runs only when the VM must boot (a running VM unaffected, REQ-003) |
| UC-004 | Pass (depends on 808) | `mountPoint` from core (C-2), read through 808's `mountPointOf` |
| UC-005 | Pass | unchanged stop paths; P-2b timings |
| UC-006 | Pass | `platforms` lacks the computer's platform → 770 refusal |
| status | Fixed | first draft checked always; changed to only when not Running |
| overlap check | Pass | 2 passes |
| change inventory | Pass | every file in the area listed |

## Guidance For Implementation

- Start from: `probes/p2b/engine-part-linux.mjs` (proven Linux values; a draft, not product code) and the package at 808's merge.
- Do not merge before 808 and the Mac rerun; tell the PTM before any merge into `personal`.
- Phase 2 data on the HDD under `/home/ryan-ai/hdd_drive/ab27/`; never the founder's nodes or the host's Docker; keys only through the test vault.

## Mac Delta List (for the PTM and the Mac PTM)

1. `extension.json` description (en, zh-CN): "No administrator password." becomes the two-OS sentence above.
2. `index.mjs`: the darwin values move into `BUILDS['darwin-arm64']` unchanged (same pins, same stamp); the CLI is unpacked as the member `docker/docker` (the Mac archive's only binary).
3. `TEXT.pathTooLong` says "this system allows…" instead of "macOS allows…" (same limit 104 on the Mac).
4. Live suites: gates widened; on the Mac they run as today.
