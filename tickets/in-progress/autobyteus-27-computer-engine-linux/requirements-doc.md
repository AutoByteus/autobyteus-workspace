# Requirements Document — autobyteus-27 Computer Engine on Linux hosts

## Document Status

- Status: `Approved` for linux-x64 (SR-012); linux-arm64 (AC-008) waits for DEC-006
- Current solution revision ID: SR-030 (API-11g spent; one bounded replacement directed; unchanged x64 intent SR-012, design SR-027, ARCH-REV-007 Pass).
- Package identifier: autobyteus-27-computer-engine-linux
- Request / ticket: Project Task autobyteus-27 (the Linux part of autobyteus-770, DEC-013; the Mac's Task autobyteus-800)
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-13
- Prior SR-002 approval: User (the founder), 2026-12-12, in the Solution Designer's conversation, after the Phase 1 recommendation: "continue to work … your job is to make sure that the computer … features completely working on the current system … Linux, this is why you receive this task". Read as: yes to using this machine (DEC-007) and to the recommended DEC-001 (distribution QEMU) and DEC-004 (Linux roots); the founder was told this reading and can correct it. DEC-006 (arm64) is not answered.
- SR-012: Linux adoption of 808, not a Linux redesign. Approved by Linux Solution Designer within the Task direction, 2026-12-12, message “I’ve approved Linux x64 requirements SR-012” (DEC-012); incorporates the following supplements. Parent 770 REQ-011/UC-011/AC-010 approved 2026-12-11. DEC-004/008 withdrawn; DEC-006 remains separate.
- Behavior-defining inputs: [merged 808](../../done/autobyteus-808-share-any-folder/requirements-doc.md) approved by its Solution Designer under founder delegation (SR-016, current header SR-028 clarifications incl. SR-023 and DEC-043/045), approved flow SR-016 (unchanged) and mock `0ef290c6`. Technical input: merged 808 design through SR-027, including SR-025 and CR-6; this is not Linux approval. AC evidence method DEC-013 below confirmed on 2026-12-13 by 808 SD and PTMs. Unprefixed IDs below are Linux.

- Authorities read: solution-designer SKILL, requirements-engineering, handoff, ticket-scope, finding-the-cause, project-documents; AGENTS (workspace/server/web), TESTING.md, Task and comments, Mac direction and supplements above.

## Problem And Desired Outcome

- Problem: on the 770 baseline, Linux computers are refused (`COMPUTER_PLATFORM_NOT_SUPPORTED`): the Computer Engine offers `darwin-arm64` only. Core also accepts no shared folder on Linux (`SHARED_FOLDER_ROOTS` has macOS roots only, `computer-folders.ts:71`); that gap is closed by the Mac's autobyteus-808 (folder mechanism, contract C-2), not here (SR-004).
- Affected actors: the owner of a Linux node not in a container (x86_64 or arm64); agents and applications that use computers.
- Desired outcome: the owner turns on the same Computer Engine extension; it brings everything a computer needs except what only an administrator can add, which it names before downloading anything as one step; computers then work as on the Mac, each in a container inside a VM.
- Observable definition of success: on a Linux x86_64 host with KVM, after Install in Settings → Extensions, `create_computer` returns a ready computer of either kind, and 770's checks AC-002…AC-004 and AC-007 pass there as amended by 808; folder isolation, changed lists, continuity and user-chosen update are proved on the real Linux VM.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Owner of a Linux node | computers on Linux | Install; at most one named administrator step; no restart of the computer | knows the download and the step before anything is downloaded |
| Agent / application | create, use, remove computers | same tools, results and refusals as on the Mac | — |
| Founder | a safe product | isolation not weaker than on the Mac; only redistributable components shipped | release only on his word: app, then package, then catalog |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner of a Linux node (x86_64, not in a container; arm64 pending DEC-006) opens Settings → Extensions and installs the Computer Engine | card shows what it downloads (about 0.9 GB) and the disk it may use; Install checks this computer first, then downloads, creates the VM, puts Docker in it; On, Ready | download or check fails → Failed with the reason, nothing half-installed (770 REQ-004) | New | card not available here (`platform`) | as steps | Supported Normal Scenario: founder 2026-12-11 "many people have Linux machine as well" (770 DEC-002, REQ-011) |
| UC-002 | User | as UC-001, on a host that lacks what the extension cannot bring: QEMU, access to `/dev/kvm`, or KVM at all | Install stops before any download; the card's Failed reason names exactly what is missing and the one step that adds it ("Install again" afterwards) | no `/dev/kvm` at all: names turning on virtualization in the computer's firmware settings (no OS step can add it); the engine never falls back to emulation | New | — | as steps | Supported Normal Scenario: 770 REQ-011, AC-010 |
| UC-003 | System | Agent calls `create_computer` (plain or with AutoByteus), or an application run requests its temporary computer on a Linux node with the engine On | the engine starts if stopped; the computer starts in it; same result and features as on the Mac | the engine cannot start (e.g. `/dev/kvm` access lost since Install) → `COMPUTER_START_FAILED` "The Computer Engine could not start: <reason with the step>" | New | `COMPUTER_PLATFORM_NOT_SUPPORTED` | as on the Mac (770 UC-002, UC-010) | Supported Normal Scenario |
| UC-004 | User / agent | Select an allowed listed folder or descendant | Computer gets only selected shares with inherited Read or Read, write. Live files appear without restart. | Missing omitted and shown; refused, unlisted, ambiguous or pending requests never bind | Changed | 770 roots only, no Linux | 808 list alone | Supported, 808 FR-1…5 |
| UC-005 | Operational | Last running computer closes; node stop, Off, Update or Remove | Stop VM; temporary computers go, kept stop. Successful Remove alone clears extension and forgets remaining kept computers, after confirmation naming them. | Cancel or failed Remove does not forget | Changed | 770 temporary-only | preserve as UC-008/009 | Supported, 770 and 808 flow part 5 |
| UC-006 | System | `create_computer` on Linux without the engine (not installed, Off, failed) or on a node in a container | refused as 770 C-3 says | `COMPUTER_ENGINE_UNAVAILABLE` / `COMPUTER_PLATFORM_NOT_SUPPORTED` `container` | Passing through | 770 refusal rule | Same as current | Supported Normal Scenario |
| UC-007 | System | User changes access, adds or removes an external share | Idle: ready next start. Busy: pending until last closes (Later) or confirmed Restart now names affected computers and stops them; next start takes new list. | Cancel closes nothing. Pending unavailable; removal blocks new grants now. Stale running VM cannot satisfy a different requested list. | Changed | IR-001 reuses any running VM | Correct access on first applicable start | Supported, 808 REQ-006, DEC-036, CR-6 |
| UC-008 | User / system | Create, use, stop, edit, restart or delete a kept Plain or With AutoByteus computer | Returns stopped with state preserved; only user deletes. User conversation agents may use by name. | Missing share omitted with notice; application agents excluded. Delete while Off needs no boot. | New | 770 sweep removes all | Same as 808 | Supported, 808 FR-6, REQ-018…022,024…025 |
| UC-009 | User | Accept a program update on installed engine | Upgrade in place; keep machine, system, images, computers and data; new base OS only for fresh installs | Cannot complete → explain steps; keep and permit retry, never reset | Changed | IR-001 deletes VM on changed pin | Same as 808 | Supported, 808 DEC-022, REQ-026 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| Computers on the host's own Docker or Podman (no VM) | Technically Possible but Unsupported | no VM boundary: weaker isolation (770 DEC-005) | 770 requirements |
| Falling back to QEMU emulation (TCG) when KVM is missing | Technically Possible but Unsupported | a desktop with Chromium is unusably slow without KVM; Lima would do it silently (`qemu.go:1285`) | Lima source |
| A Linux node in a container running the engine | Technically Possible but Unsupported | needs `/dev/kvm` and QEMU inside the container: the container reason stays (770 UC-008) | 770 C-3 |
| linux-arm64 proven on this node | Unclear | no arm64 Linux machine with KVM here; the founder's Mac (M1 Max) has no nested virtualization | DEC-006 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001…009, Linux x64 build and parity: pins, host check and recovery step, QEMU 9p, sockets, integration of 808 behavior, en/zh-CN card, notices, Linux docs (computers and extensions), suites, real VM proof. Scope is the Linux side only. AC-008 stays open without authorizing arm64 work.

### Out Of Scope

- Any change to the extension contract (C-1, C-2), core's engine path, the refusal rule, or macOS behavior. C-2's change comes from 808; this ticket follows it.
- The folder mechanism (SR-004, owned by autobyteus-808): `computer-folders.ts`, `SHARED_FOLDER_ROOTS` (no Linux roots here), the never-list, translating Docker bind sources, the folder UI, Mac contract, managed-computer behavior, UI and persistence implementation.
- Windows (770 DEC-002, FU-770-05); computers on a paired node.
- The loopback exposure of computers (FU-770-01); the conversation's Install card (FU-770-04); the first-computer timeout (FU-770-07).
- Installing QEMU or changing group membership for the user (the extension never runs `sudo`).
- `scripts/public/docker/`, TESTING.md, RELEASE.md, DESIGN.md (no change without the founder's yes).

### Non-Goals

- Bundling QEMU; hot-adding mounts; broad exports; separate Linux UI, lifecycle, permission policy or storage migration.
- Distributions other than Debian/Ubuntu proven on a real host (their step is named, not tested; R-L4).

### Preserved Behavior Boundary

UC-006; preserve 770's tools, screen, refusal, workspace, limits and isolation except where 808 explicitly replaces behavior; preserve Mac 808 and application-owned temporary computers. No silently closing running computers to apply a user list edit.

### Prerequisites

- PTM resume 2026-12-13. 808 landed, both bases verified and both branches rebased (investigation L10). 808 SR-025 supplies AR27-005/006 shared recovery. Fresh independent Linux architecture review is required **before** implementation, builds or checks, including keyless. Never run old jobs.
- **SR-027 current:** Verified -792 A2 base c279b6aa56 (L29) supersedes 331725ecd9. DEC-026 consumed. Review required for the revised internal readiness check. No new live clearance; the [current gate](handoff-execution-gate.md) controls.
- **2026-12-13 prior gate DEC-015:** port/build/static/unit and after review bounded keyless x64 real validation only on corrected extensions base `331725ecd9e386cb82401c234de3f1ec026bae31` (Mac -792 Part A, not -819 or d46741823d), W retained. ARCH-REV-005 passed. L21 isolated result 31/31. [Execution gate](handoff-execution-gate.md) supersedes previous holds and limits. DEC-014 supersedes DEC-011. Re-review material differences.
- No merge, tag, publication, catalog change or release without explicit founder authorization through Mac PTM and Mac checks. Tell PTM before either merge. Order when separately approved: app reading v4 → one package 1.0.0 → catalog.

### Review Authority

Blocking findings cite a REQ/AC/UC here; changed intended behavior re-enters requirements approval; product direction remains the founder’s.

## Requirements

| ID | Requirement | UC | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | On Linux hosts (x86_64; arm64 per DEC-006), not in a container, the Computer Engine brings Lima, the Ubuntu image and Docker (each pinned, SHA-256 checked) and computers work there as on the Mac: 770 REQ-002…REQ-008 and REQ-010 as revised by 808. | UC-001, UC-003, UC-005 | Must | 770 REQ-011 | pins and sizes measured (P-2); core OS-independent except the roots (grep); the VM path: P-2b | 770 REQ-011 |
| REQ-002 | Before any download, Install checks what the extension cannot bring: KVM present and openable by the node's user, QEMU (`qemu-system-<arch>` ≥ 6.2, `qemu-img`, on arm64 its UEFI firmware), and the `ssh` client. Each missing item is named with the exact step; the step is one administrator command at most (one line combining what is missing); nothing else needs an administrator. The engine never runs without KVM. | UC-002 | Must | "no administrator beyond one named step" | P-2 items 1, 2: udev ACL, Lima's lookup paths and TCG fallback, package names | Task; 770 AC-010 |
| REQ-003 | Check before every required Linux boot, including changed list and update, and for stopped status. A lost seat blocks boot with the step, never silently falls back. Running unchanged is unaffected. | UC-003,007,009 | Must | ACL lifetime | P-2 | R-L1, CR-6 |
| REQ-004 | Each computer is a container inside the VM. Only allowed host exports reach that VM; added Read is enforced by host even against guest root. Only own workspace, own node memory where applicable and selected shares reach each computer as host binds. Writable files belong to node user. | UC-003,004 | Must | isolation | P-2b earlier fixtures | 770, 808 REQ-003/005 |
| REQ-005 | Use 808 list and recheck refusals at add and use. AutoByteus-Shared and computers always writable to VM. Default Read, one inherited access per listed folder selected only by user; for AutoByteus-Shared enforce at container, changes for new computers without restart. At most ten added, present and allowed only. External changes per UC-007, never reuse stale grants; live contents ≤5 s. | UC-004,007 | Must | timely least access | P-2c | 808 REQ-001…006,010,012,014…017 |
| REQ-006 | en/zh-CN card gives platform download and Linux prerequisite before install, actionable failures; correct stopped status, page loads and sizes, 808 restart/update warnings unchanged. | UC-001,002,005,007…009 | Must | informed choice | existing card | 770 REQ-004, approved flow |
| REQ-007 | Only redistributable open-source components are shipped, with their licence notices (Lima, Docker, Ubuntu image); no program is installed outside the extension's folders. | UC-001 | Must | 770 REQ-010 | licences | 770 REQ-010 |
| REQ-008 | Keep both kinds through stops, idle, quit, restart, rebuild, Off and Update with logins, settings, files, identity, node data and pairing/control where applicable. Stop within existing 5 s node bound. Only deliberate Delete or successful confirmed Remove forgets; leave workspaces. Distinguish temporary cleanup. | UC-003,005,008 | Must | FR-6 | Mac P-2; QEMU pending | 808 REQ-020…022,024…025 |
| REQ-009 | Only user-chosen Update changes installed programs, never replaces VM, stored OS or images. Failure keeps state and gives next steps. | UC-005,009 | Must | continuity | Mac P-2; QEMU pending | 808 REQ-026 |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-006 | UC-001 | Linux x86_64 with KVM and QEMU; Install from a test-signed catalog | progress; On and Ready; no password prompt; downloads ≈ 0.9 GB, all SHA-checked | failed download → Failed, nothing left | live, this machine, test-owned node, data on the HDD (DEC-007) |
| AC-002 | REQ-001 | UC-003 | `create_computer` plain and with AutoByteus | 770 AC-002 on Linux: both ready; Chromium; screen View/Control; command with time limit; folders; node paired, relay call, package import | engine start failure → `COMPUTER_START_FAILED` with the reason | the reworked live suites (CEL, PLC, RDC, CMP, CFA) on this machine |
| AC-003 | REQ-004,005 | UC-003,004 | Two computers, distinct choices | Exact VM and per-computer isolation and user ownership per 808 crosswalk; own workspace writable | Guest root cannot change protected files | real VM and container inventories plus negative writes |
| AC-004 | REQ-001,008 | UC-005,008 | Last running closes or node stops, including just-written kept data | No residual engine, QEMU or Lima process; node stop ≤5 s; restart intact, kept stopped | interrupted start cannot return a usable stale endpoint | timed real quit/restart, file and login, process inventory |
| AC-005 | REQ-001,008,009 | UC-005,008,009 | Off, Update, Remove while live | Stop kept; close temporary. Successful confirmed Remove names kept and clears extension, VM, peers, ctx.dir/shortDir, no stray Lima/cache/process. Host files and list remain. | Cancel/failed Remove never forgets | isolated lifecycle, records and residue |
| AC-006 | REQ-002,003 | UC-002,003,006,007,009 | Missing tools/KVM, access loss, unavailable or container node | Named step before downloads/required boots, no emulation. Without engine or in container preserve UC-006 codes. | Unchanged running unaffected | scripted host matrix and isolated missing-tool environment; do not uninstall or change host |
| AC-007 | REQ-005,004 | UC-004,007 | Final C-2 on Linux | All five 808 checks below pass, plus refusal and capacity controls | no extra grant or missed write denial | real QEMU plus 808 Linux server checks |
| AC-008 | REQ-001 | UC-001, UC-003 | linux-arm64 | per DEC-006 | — | per DEC-006 |
| AC-009 | REQ-007 | UC-001 | package content | licence notices; `platforms` include `linux-x64` (and `linux-arm64` per DEC-006); pins per platform | — | package listing review |
| AC-010 | REQ-003,005,006 | UC-004,007 | External add/remove, Read → Read, write → Read; running same vs different list | First applicable boot has exactly new access; unchanged no interruption. Confirm/Later/Cancel per UC-007; default folder contents and new access available to new computers without interruption. | No stale success on cancellation, missing host capability, invalid list or pending change | QEMU reboots and access checks, server, card |
| AC-011 | REQ-008 | UC-003,005,008 | Plain and With AutoByteus, stop, idle, restart, edit folders, sweep and delete online/off | State survives; unchanged system survives, rebuild retains user state. Node stays paired/controlled. Unkept owned leftovers cleared at next start, kept/foreign/unlabelled spared. Temporary paired only. | Lost folder omitted; no boot on offline delete; no forgetting on failed removal | live markers + isolation/cleanup matrix |
| AC-012 | REQ-009,003,006,008 | UC-005,009 | User updates from older valid programs to current; separately same pins, image alone and failures | Same VM and disk, images, both computers preserved, versions correct, no base OS change. Only new installs take new image. | No success on failure; explain, keep state and retry | real QEMU version transition plus partial-failure checks and card |
| AC-013 | REQ-006 | UC-001,002,005,007…009 | Open card and package page in isolated app | Linux cost, prerequisites and recovery; Running or “Stopped: starts when a computer starts”; proper height, no Loading overlay; names and effects before confirmation | no duplicate controls or obsolete roots | en/zh-CN UI and frame checks |

### Exact 808:AC-012 / DEC-041 crosswalk (not Linux AC-012)

Linux AC-003/007 require **all five on real Linux QEMU, final C-2** before Linux release. PTM receives per-row evidence. Use the corrected 808 SR-023 assertions and the Linux evidence decision DEC-013 under 808 DEC-041 below; this is not a pass.

| 808 AC | 808 REQ / UC | Linux acceptance (no stand-in for VM proof) |
| --- | --- | --- |
| 001 | 001,005 / 001,003 | Two distinct listed test folders: synthetic HOME/projects under /home and a Read folder outside test HOME on the HDD. Read both sentinels by name at `/home/autobyteus/shared/<name>`. Record actual HDD vs OS device proof. Original /opt and /tmp cases: report residuals below. |
| 003 | 005 / 009 | Two computers, different selections: each sees only its workspace, its own shared names and its node memory if applicable among host binds. |
| 004 | 003,017 / 006,014 | Read outside synthetic HOME, Read, write inside; **exactly four** host exports including writable computers and `~/AutoByteus-Shared`. Guest root cannot write Read before or after a remount,rw attempt; no broad roots in VM or container mounts. Computer writes Read, write; host user owns file. |
| 005 | 003 / 006 | Same VM, **next start** after removing the inside-HOME addition (DEC-013). Check the complete inventory again, including absence of the removed grant. Nothing else visible: no home or other home folders except AutoByteus-Shared; no other AutoByteus data (DB, settings, keys, logs), only computers. |
| 010 | 010 / 008 | While computer runs, host adds a file and changes an existing file; both contents visible in ≤5 s each. |

- Linked conditions: 808 REQ-002 and Linux REQ-004 apply at add **and** use, including aliases. Refuse home and ancestors; protected entries, app data and test vault including inside/containing them; credential-folder names anywhere per 808; never under `/proc /sys /dev /run /boot /root /lost+found /cdrom`. Reject overlaps. No access beyond listing; missing, ambiguous and pending handled by 808; no agent permission changes. Read, write only inside home or `/media/*` or `/mnt/*`, never hidden, ~/Applications, program or system folders. Check 808 AC-002/011/016 refusals and AC-017 (12 exports start; 11th addition refused); not substitutes for the five.
- DEC-013 evidence method under 808:DEC-041 (2026-12-13). Test-owned scratch only, not a way to bypass access policy. Confirm `findmnt`/device identities on that run: HDD distinct from OS counts even if both fixtures are on it. If not confirmed, report the gap. Separate real results from automated Linux path eligibility checks. No system paths, privileged mounts, additional disk or real home data. Any missing required proof or divergence goes immediately to PTM as Design Impact.
- Carry these three exact lines in the Linux handoff **and** release report for Mac PTM, regardless of server test results:

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

## UI, Interaction, And Experience Requirements

- Preserve approved 808 flow and mock including owner window, pending/confirmation warnings, computer list, stopped state, Open and access. No new UI design; Linux adds platform information in existing card/text/Failed surface. Product mock/spec owned by Mac team, not recreated here.

## Quality And Non-Functional Requirements

| ID | REQ / AC | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001 | Performance | plain computer ready ≤ 30 s with the engine running and the image present; first computer from a stopped engine (image present) ≤ 30 s (770 QR-001/002) | this machine, VM data on the HDD (DEC-007) | live |
| QR-002 | REQ-001 | Operability | engine download ≤ about 1 GiB (measured 0.90 GiB x64, 0.96 GiB arm64); no engine process and no VM memory when no computer runs after shutdown | — | release sizes; process listing |
| QR-003 | REQ-001 | Performance | first Install to a ready engine ≤ 5 minutes on a normal connection, computer images extra (770 QR-005) | this machine | probe |
| QR-004 | REQ-005 | Performance | 12 shares start no more than 5 s slower than 2 (808 QR-002) | comparable warm cache | paired real starts |

## Data Continuity And Acceptable Loss

- 808 owns persisted list, records, peer state and kept volumes. Preserve VM and installed image, workspace and user files, list, logins, profile and node state. Temporary sessions end on closure. Rebuilding for changed folders/access or node release/offer resets system-layer installs, not home or node data; retain 808 warnings. Successful Remove deletes VM, images and kept internal state after naming losses. Explicit Delete drops only that kept state. Never delete host shares or workspaces.
- No released legacy data transition: only unfinished/unreleased pre-808 test setup may be discarded, not an installed update or user data.
- The QEMU packages the user installs stay; Remove names them as the user's own to remove (no administrator rights).

## External Contracts And Dependencies

| Dependency | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Lima 2.3.1 Linux | QEMU driver; `qemu-system-<arch>`, `qemu-img`, `ssh` on PATH | Lima source | — |
| QEMU (distribution) | ≥ 6.2 recommended | Lima source; Ubuntu 26.04 has 10.2.1 | version spread (R-L4) |
| KVM | `/dev/kvm` openable | P-2 | seat ACL (R-L1) |
| Extension contract v4 | `computer-engine` declares `contractVersion: 4`; earlier hosts cannot install, no old pairs or broad roots | 808 SR-027/DEC-045, C-C/D and C-J | preserve packer and role gate |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/P-2/readonly-probes.md` | P-2 read-only evidence | all | historical | evidence |
| `evidence/P-2b/summary.md` | P-2b real-VM evidence (`/host/<dir>` layout) | REQ-001…REQ-005 | historical | evidence |
| `evidence/P-2c/summary.md` | 9p freshness and read speed (asked by 808) | REQ-005, DEC-009 | historical | evidence |
| `folder-sharing-handoff-to-mac.md` | what went to the Mac's 808 | UC-004, REQ-005 | sent | evidence |

See also investigation SR-012/013 inventories (approved Mac supplements, authorities, review evidence and scope).

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | 9p `security_model=none` gives the node's user the files a container's root writes | REQ-004 | P-2b run 2: a file the container's root writes belongs to uid 1000 (`evidence/P-2b/walk.json`) | Confirmed |
| ASM-002 | The Ubuntu 26.04 amd64 cloud image boots with SeaBIOS | DEC-005 | P-2b run 2: cold start 20.2 s | Confirmed |
| ASM-003 | Lima's port forwarding and host loopback work under QEMU as under vz | REQ-001 | P-2b run 2: host reach and a published port work | Confirmed |

## Decisions

SR-003…010 history is indexed in the revision record. DEC-004/008 proposals were withdrawn by the founder's move of folder policy to 808. The earlier “only mount point” assumption is superseded.

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | QEMU: the distribution's package, or bundled with the extension? | the admin step, licence, security patching | A: distribution: one command (`sudo apt install --no-install-recommends qemu-system-x86 qemu-utils`; 19 packages, 18 MiB download, 109 MiB installed on Ubuntu 26.04); security fixes by the distribution; nothing GPL shipped. B: bundle: AutoByteus builds QEMU (+ `qemu-img`, firmware) for two CPUs (no upstream static builds), ships it under GPL-2.0 with its source, rebuilds for every QEMU security fix; about 30–60 MiB more download; removes the step on desktops with a seat ACL, but servers still need group `kvm` | QEMU's device emulation is the VM's border to the host: keeping it patched by the distribution is the safer, cheaper choice, and Lima, Podman and Colima all use the distribution's QEMU on Linux. B adds a second built-and-patched artifact (beside the Ubuntu image, R-2) for one command saved. **Recommend A**; revisit B if users find the step a barrier. Card text per distribution family: phase1-recommendation.md §3a. | Founder | Decided: A (founder 2026-12-12, see Document Status) |
| DEC-002 | How the missing step reaches the user | UC-002 | a new contract field for host checks / the package's Install refusing first with the step as the Failed reason | No contract change: Install checks before any download and fails with the reason (the card already shows a Failed install's reason and offers Install again); `status` and `start` repeat the check. The text names the command for Debian/Ubuntu (from `/etc/os-release` `ID`/`ID_LIKE`); for Fedora and Arch their package command; otherwise "install QEMU (qemu-system-x86_64, qemu-img) with your distribution's packages". Missing `/dev/kvm` access: `sudo usermod -aG kvm $USER`, then log out and in; missing items joined into one line. | Solution Designer | Decided |
| DEC-003 | How the VM sees host folders on Linux | REQ-004 isolation | 9p (Lima's default on Linux; `readonly=on` enforced by QEMU on the host; no extra package) / virtiofs (read-only only inside the guest, virtiofsd#97; needs the `virtiofsd` package) / reverse-sshfs (slow) | The Mac's vz enforces read-only on the host; only 9p does on QEMU. **9p**; P-2b measures ownership, the nested writable folder and a file on another file system under `/home`. | Solution Designer | Decided (P-2b confirms) |
| DEC-004 | Linux shared-folder roots (withdrawn, SR-004) | what the VM can read; which folders agents can share | `/home`, `/mnt`, `/media`, `/srv`, `/tmp` / only the node user's home | The Mac shares Docker Desktop's defaults (`/Users`, `/Volumes`, `/private`, which hold `/tmp` too). Linux equivalents: users' folders (`/home`), extra drives (`/mnt`, `/media`), served data (`/srv`) and scratch (`/tmp`). The VM reads them with the node user's rights only (QEMU runs as that user); a computer sees only the folders it is given. **Recommend `/home`, `/mnt`, `/media`, `/srv`, `/tmp`.** P-2b run 1: Lima refuses `/home` and `/tmp` as mount points. | Founder (security: what the VM sees) | Withdrawn from 27 (SR-004): no Linux roots; the mechanism is 808's |
| DEC-005 | x86_64 firmware | one package less in the step | UEFI (needs `ovmf`) / SeaBIOS (`firmware.legacyBIOS: true`, part of `qemu-system-x86`) | The Ubuntu cloud image is built for both; SeaBIOS keeps the step to two packages. **SeaBIOS**; P-2b confirms the boot. | Solution Designer | Decided (P-2b confirms) |
| DEC-006 | linux-arm64: how to prove it | AC-008; a supported platform | A: an arm64 Linux machine with KVM (a Raspberry Pi 5 with 8 GB, or a Linux arm64 machine the founder has) reached as a node / B: offer `linux-x64` only now, `linux-arm64` its own Task when such a machine exists (narrows REQ-011: needs the founder) / C: ship `linux-arm64` untested | arm64 differs in what can break: UEFI firmware package, `qemu-system-aarch64`, KVM on arm64 boards, the image. Shipping it untested (C) offers a platform we never ran. **Recommend A if the founder has or buys such a machine; otherwise B.** | Founder | Needs user |
| DEC-008 | May a shared folder be a root itself (all of `/mnt`, `/tmp`; on the Mac `/Volumes`, `/private`)? | the container should never get a root (Mac PTM point 3) | today `within` accepts equality / strictly inside a root | A root whole gives a computer everything under it (other drives, every temp file); nothing needs that. **Strictly inside a root, on both OS** (one-line tightening, unit tests). Mac PTM agrees (2026-12-12: the root rule came with 770's a43d212707, in no release; no stored computer has an equal-root folder). Conditions: the refusal says what to pick instead (a folder inside it); per-platform tests through `platform` (equal-root refused, inside accepted, Mac roots unchanged); a Mac delta list sent to the PTM when the design is final; the Mac's real-VM checks (CEL-03, CMP) rerun before the merge, arranged by the Mac PTM. | Founder (asked by the PTM) | Withdrawn from 27 (SR-004): 808 decides what may be shared |
| DEC-009 | The read-only 9p mounts' cache | REQ-005 / 808's REQ-010: a host change must show in a running computer within 5 s | Lima's default `fscache` / `mmap` / `none`; measured in P-2c (`evidence/P-2c/summary.md`) | `fscache` never showed changed contents within 30 s (new and deleted files were at once); `mmap` and `none` showed every change at the first poll (≈0.08 s); 100 MB read: `mmap` 0.17 s, `none` 1.1 s. **`mmap` on every 9p mount, set explicitly.** Lima applies a changed option one boot late, so it is in the VM description from 1.0.0. | Solution Designer | Decided (P-2c) |
| DEC-010 | Evidence for AC-002's computers with AutoByteus (CMP-01…08, DSK-06/07) on Linux: this machine has no test vault | the Linux network path, pairing and relay inside the QEMU VM are unproven; provider calls are made by the host node and are OS-independent (770) | (a) the founder provisions the vault; (b) a keyless probe: pairing and one relayed call to a test-owned scripted provider stand-in; (c) accept as unverified | (c) is rejected: AC-002 names these features and a Linux-only failure would be invisible. **(b) is required after review and package gates**: it proves the Linux-specific part (the VM network, pairing, relay, the amd64 node image) without keys. (a) historical only; DEC-015 supersedes it for this run: keyless only even if a vault exists. See DEC-017/018. | Solution Designer (evidence); the founder for (a) | Decided: (b); (a) not authorized |
| DEC-011 | Earlier short-clone exception | Older CEL runtime name exceeded the socket limit | Historical SR-011 only | **Withdrawn; no scratch outside ab27** | PTM | Superseded by DEC-014 |
| DEC-007 | Use this machine | Task constraint 1 | Phase 1 recommendation; founder: “my SSD … possibly broken … better to use just normal disk” | QEMU installed by founder. Test data HDD only under `/home/ryan-ai/hdd_drive/ab27/` including clone per DEC-014, ≤25,000,000,000 bytes for all simultaneous scratch, no overlapping clones, one heavy at a time, exact cleanup and report, no host nodes or Docker. | Founder | Yes, 2026-12-12; subject to current gates |
| DEC-012 | Adopt 808 vs maintain earlier read-only and disposable update | Older AC contradicts kept computers and inherited access | Task, approved flow, corrected 808 AC-004/005 and CR-6 | Adopt Mac behavior and all Linux gate rows; no second Linux policy, no destructive update. Old-contract hold superseded only as stated in Prerequisites. | Linux Solution Designer within founder direction | Decided |
| DEC-013 | Linux evidence for AC-003/007, 808:AC-001/004/005 under DEC-041 | HDD-only; outside synthetic HOME the writable rule excludes the HDD scratch path | Privileged fixture rejected; VM evidence on two ordinary HDD entries, next-start negative inventory, automated eligibility checks | Same C-C transport regardless of prefix. Prove real live rights together then no remaining home access. Only the three specific location gaps above remain for reporting even on success. No waiver of isolation, supported paths, second-disk proof or VM gate. | Linux SD, 808 SD direct 2026-12-13 ruling and PTM relaying Mac confirmation; user notice “The 808 owner accepted a two-start check” | Decided, proof pending |
| DEC-014 | Test isolation, all Linux UCs | PTM and Mac scope is narrower than DEC-011 | Shorten only the test leaf, not the product guard | All controlled test scratch, HOME, temporary files, caches, build/test outputs and any test clone must be inside `/home/ryan-ai/hdd_drive/ab27/`. No outside clone, symlink shortcut or external fixture. Optional dedicated clone `/home/ryan-ai/hdd_drive/ab27/w` only if free. Verify ownership and resolved containment, refuse pre-existing/foreign paths, and verify actual Linux data root ≤69 bytes and both full socket paths <108 bytes before any live use; otherwise stop and report. | Linux SD location decision; PTMs 2026-12-13 L25: only incidental OS/limactl/QEMU internal files in /tmp tmpfs allowed; never deliberate fixtures, scratch or host setting changes | Effective now; DEC-015 for live gate |
| DEC-015 | Real Linux evidence after source review | PTM obtained founder YES and both explicit Mac clarifications | No automatic retry or wider scope | Keyless only, one heavy job/VM, originally 4 active hours including retries (DEC-028 extends only the time cap to 300 minutes total for the correction, review and one supervised attempt), 25,000,000,000 bytes aggregate peak, ab27 only. Exact teardown before successor; same VM across paired checks. Noninteractive guest root only for offline Docker setup, guest v4 swap and read-only remount check. No host elevation/changes, secrets, providers or founder data. Record available RAM and swap used before launch; require headroom and continuous read-only monitoring. Immediate VM stop and escalation at ≥256,000,000 bytes swap growth, I/O error, ambiguous storage fault, unexpected result or genuine timeout including fallback. Only three exact CEL-03, PLC-02 and RDC-03 expected command-limit assertions per [execution gate](handoff-execution-gate.md); keep their evidence. Safe test-only cleanup, no automatic retry. Linux SD owns technical retry decisions within limits per DEC-019. Three milestone reports. | Founder via Mac and Linux PTMs, 2026-12-13, L24–25 | Cleared within limits, not release authority |
| DEC-016 | AC-013 renderer vs shell; API-15 | No approved desktop install or isolated display | Partial browser coverage vs unsupported shell claim | Use existing sandboxed headless Chrome with test-owned node and real card, dialogs, bridge and installed package frame, both locales. Report exact assertions and fixture boundaries. Not the desktop journey: Electron unproven, no waiver. | Linux SD 2026-12-13, TESTING.md, L26, PTM confirms desktop gap | Renderer only; full isolated app outstanding |
| DEC-017 | DEC-010 relay in AC-002/011; API-13 | No real keys, external providers or vault access | Script only the host's provider boundary, not the tested transport | In-memory synthetic non-secret at the test-owned host seam, loopback upstream only. No DB seeding of secrets, vault, environment keys or inference. Prove real paired VM node, package import, peer relay and response. | Linux SD 2026-12-13 under DEC-015, L26 | Method decided; requires DEC-018 |
| DEC-018 | AC-002/011/012 matching amd64 node; API-13/14 | Neither archive nor fresh install authority; matching image and peak unproven | Verified matching package or proven equivalent guest-only overlay, never blind base reuse | **Both versions held through network resolution.** 808 SD accepts an equivalent private guest overlay only with verified equivalence and peak per [SR-018](handoff-evidence-sr018.md). No VM kept waiting, no fresh install, export, host Docker or waiver. Record gaps separately from unaffected results. | Linux SD, PTM and 808 SD 2026-12-13, L26–27 | Conditional method; no image result |
| DEC-019 | AC-001,003,007 and 808:AC-012 / SKL-L1 | Guest wait-online failure stopped first Install; no cause or final install result | One monitored reproduction, not blind retries, no timeout bypass | [SR-018](handoff-evidence-sr018.md): capture bounded sanitized guest and Lima boot evidence from launch. If healthy, finish same-machine paired cases. Same safety stops; stop/report immediately on recurrence. Technical decisions with Linux SD under existing limits. | Founder direct 2026-12-13, confirmed via PTMs, Linux SD L27 | Consumed by API-11b; STOP; no scope or release change |
| DEC-020 | After second guest wait-online failure / API-11b | No usable Install result, no pair or swap | Same real evidence required; not another unchanged retry or an accepted gap | Design Impact. Resolve the boot description, then after reconciliation and review prove a fresh monitored Install, paired folder starts and retained upgrade on the corrected build. Keep deadlines, safety checks and DEC-013…018. No untested scope accepted. | Linux SD 2026-12-13, L28, [SR-019](handoff-architecture-sr019.md) | Technical disposition only. No live start on prior source. |
| DEC-021 | API-11 / DI-27-boot · AC-001, QR-003; retained paths AC-010/012 | A2 uses an optional NIC for early wait, not an optional network | Observe the expected condition skip on the real Linux guest, not a forced service execution | [SR-021](handoff-evidence-sr021.md) requires direct evidence of optional=true and skip by condition on first boot, elapsed boot plus separate Install timing, actual readiness and usable networking. A genuine failure remains an immediate stop. No privilege, run, budget or timing exception. | Linux SD 2026-12-13 after Mac 792 owner clarification, L30 | Evidence only, not a start instruction or result |
| DEC-022 | API-11c L2 failed before desktop; missing Linux AC-002/003/007 and 808:AC-012; first-boot detail AC-001, QR-003 | A normal installed status and host response cannot demonstrate a working guest pull or isolation | Arrange one instrumented, isolated reproduction via the ordinary product, not substitute images or accepted risk | [SR-022](handoff-evidence-sr022.md). Capture sanitized failure category before the public limit, first-boot condition and second-boot route separately. One fresh API-11d L1→L2 under existing limits after verified teardown and monitor preflight. If healthy prove both DEC-013 starts on that machine. If failure STOP immediately; no loop. Preserve API-11c Fail for failure-origin review. | Linux SD 2026-12-13, delegated technical scope L27, founder's intermittent connection report and L31 | Evidence only. No host changes, acceptance, design change, extra privileges or release. |
| DEC-023 | CRR-005 F27-IMAGE unclear; F27-SUPERVISION execution gap. AC-001/002/003/007, QR-003, 808:AC-012 | An interrupted pull is neither a failure reproduction nor safe evidence of success | Arrange reliable protection before any more real work; no substitute desktops or safety waiver | [SR-023](handoff-evidence-sr023.md) clears only API/E2E's isolated inert local supervision fix and proof. Fail closed on loss of control, independent terminal receipt required. No VM clearance. Preserve the two actual installed/stopped results and aggregate condition evidence, not the specific DEC-021 cause. No diagnostic-only boot or privilege expansion. | Linux SD 2026-12-13, delegated technical scope L27, L32, API-REV-001 and CRR-005 | Execution-only. DEC-022 consumed; live STOP until separate SD assessment. No approval or risk change. |
| DEC-024 | API-16 after CRR-005; AC-001/002/003/007, QR-003 and 808:AC-012 | The collector survived all six controls; losing it could still orphan a live VM | Keep live STOP; arrange independent protection, not an unattended retry | [SR-024](handoff-evidence-sr024.md) uses temporary test-only process grouping through the existing Linux user manager. Limit this exception to that contact and incidental manager metadata only. Prove outer-command loss and safe shutdown with inert children first. Reserve one normal create attempt only after separate SD verification. No change in behavior, safety, time, disk or release gates. | Linux SD, L33; user directly on 2026-12-13 after being told the sole outstanding permission was the temporary group: “ask it to continue downloading” | Proceed under the described monitoring arrangement only. API-16 inert proof first; live STOP until separate SD assessment. DEC-023 spent. |
| DEC-025 | API-16 s24b, AC-001/002/003/007, QR-003 and 808:AC-012 | Requested desktop pull after interrupted monitoring | Arrange one protected real attempt, no substituted proof | [SR-025](handoff-evidence-sr025.md) uses DEC-024 temporary scope, two foreground protectors and owning subreaper. Four inert cases cover individual foreground exits, not atomic native enrollment. Mandatory live preflight, unconditional cancellation and ownership checks. Only one fresh signed Install and pinned plain create sequence; both DEC-013 starts on that machine if healthy. | Linux SD 2026-12-13, L27 delegated technical decisions, L33 user “ask it to continue downloading”, L34 | Conditional single live clearance, no automatic retry or acceptance. DEC-014/015 and all limits stand. |
| DEC-026 | API-16 identification during Install, AC-001/002/003/007, QR-003 and 808:AC-012 | API-11e stopped before the desktop request | Distinguish exact Lima capability checks from the actual guest; no weakening of guest identity | [SR-026](handoff-evidence-sr026.md). Verify both roles on inert inputs first. Only if full safety and time gates fit, one replacement protected suite launch to reach the still-outstanding pinned download; no repeated desktop request or other tests. If not feasible leave blocked. | Linux SD 2026-12-13, L27 delegated technical recovery, L33 user direction, L35 | DEC-025 consumed. Fresh conditional decision within original 240 minutes and DEC-024 environment; no added risk or release authority. |
| DEC-027 | Private Docker readiness, UC-001/003/005/009, AC-001/002/012 and dependents | API-11f stopped at unidentified executable. The CLI can call system plugins despite private configuration. | Do not accept the risk or allowlist names. Eliminate unnecessary discovery from the readiness check. | [DI-27-probe](design-spec.md) in this ticket under existing REQ-001 and 770 REQ-006/010. Same guest-only question for both builds, no new behavior. Independent review, strict package tests and real changed-candidate proof required. | Linux SD 2026-12-13, L36, 792 SD concurrence; founder informed in conversation | Decided. No execution grant, attribution to PID or substitution for acceptance. |
| DEC-028 | Additional **active time only**, after API-11f | 226/240 including API reporting, then design/review. Even before those, ≥23 min needed for one protected run including teardown. | Keep four hours and stop before another run or add up to 60 minutes for correction, review and one attempt | Recommend the bounded addition. No automatic retry, new privileges, reduced safeguards or higher disk cap. No change to product intent or technical design approval. | Founder directly 2026-12-13, L37, after Linux SD named the exact extension and explained the time hold: “Yeah then it's your responsibility to fix it … what are you waiting for” | **Yes** to proceed within the proposed +60 active minutes (300 total, no reset). Execution time only. [Gate](handoff-execution-gate.md) controls sequencing. |
| DEC-029 | E5 real guest readiness, AC-001/002/003/007, QR-003 and 808:AC-012 | IR-005 CRR-006 source Pass cannot prove guest and desktop after the correction | Arrange a safe environment, no acceptance by substitution | [SR-029](handoff-evidence-sr029.md): API/E2E alone, one fresh monitored signed SKL-L1→L2 after preflight, private built-in guest query, exact pinned desktop then paired starts on same VM if healthy. DEC-013/014/015/021/024 protections and DEC-028 budget apply. No host plugin allowance, blind retry, upgrade, overlay or other suite. | Linux SD 2026-12-13 under L27 and direct user L37, evidence L38 | Conditional single live clearance, not a pass. Earlier attempts spent. |
| DEC-030 | API-16 exact parent; AC-001/002/003/007, QR-003 and 808:AC-012 | API-11g spent, stopped after setup before any desktop request | Keep blocked or use remaining time only for a protected replacement | [SR-030](handoff-evidence-sr030.md) exact direct Node version check in addition to private Lima checks, intercepted proof before release. No generic allowance, host changes, additional time, weakened safety or waiver. | Linux SD 2026-12-13 L39; founder directly: “the ticket it should still continue … we should just starts yeah we should have work on this ticket” | **Yes** to the proposed single replacement within 300 total. New preflight and dual proof required. No further attempt. |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, UC-003, UC-005 | AC-001, AC-002, AC-004, AC-005, AC-008 |
| REQ-002 | UC-002 | AC-006 |
| REQ-003 | UC-003,006,007,009 | AC-006,010,012 |
| REQ-004 | UC-003,004 | AC-003,007 |
| REQ-005 | UC-004,007 | AC-003,007,010 |
| REQ-006 | UC-001,002,005,007…009 | AC-001,010,012,013 |
| REQ-007 | UC-001 | AC-009 |
| REQ-008 | UC-003,005,008 | AC-004,005,011,012 |
| REQ-009 | UC-005,009 | AC-005,012 |

## Architecture Phase Input

Use one 808 mechanism including C-C/D, DS-015 and CR-6. Linux-specific decisions: host check on all required boots, combined size, physical download sharing, real-VM and affected suite coverage. No new platform or product choices.

## Readiness Check

Use cases, guardrails, continuity, crosswalk, verification intent and decisions complete for x64. 808 landed. No Linux runtime result implied; bounded work only per Prerequisites. Approved SR-012 as above. AC-008/DEC-006 separate.
