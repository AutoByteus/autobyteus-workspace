# Requirements Document — autobyteus-770 Computers without Docker

## Document Status

- Status: `Approved` for macOS (founder 2026-12-11), delivered as T-1. The Linux part (UC-011, REQ-011, AC-010) moved out of this ticket to its own Task on the Linux node (DEC-013, founder 2026-12-12; FU-770-08, `linux-slice-handoff.md`)
- Current solution revision ID: SR-005 (design and evidence; requirements: DEC-011 added by the founder, no UC/REQ/AC changed since SR-004)
- Package identifier: autobyteus-770-computers-without-docker
- Request / ticket: Project Task autobyteus-770
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-10
- Approved by and reference: User (the founder), 2026-12-11, in the Solution Designer's conversation: "I trust your technical understanding and recommendation", after the recommendation, the Lima/Podman and microVM comparisons; with his scope words on Intel ("We don't have to consider Intel…"), Linux ("many people have Linux machine as well…") and Windows ("Windows I'm not sure…")
- Exact approved requirements baseline / solution revision: SR-004 (SR-002 approved by the founder; SR-004 is his decision DEC-009 and its consequences)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: a computer runs only on a Mac with Docker Desktop. A user without Docker Desktop gets "Docker is not available on this computer: start Docker Desktop and try again." Docker Desktop is a large separate install, needs an administrator password, and is paid for larger companies.
- Affected actors: the owner (user) of a desktop node on a Mac; agents and applications that use computers.
- Desired outcome: the user turns on one AutoByteus extension; it downloads what a computer needs (a small Linux VM and its engine) on first use, with no other program to install, no administrator password and no restart; computers then work as they do with Docker Desktop, with isolation at least as strong.
- Observable definition of success: on a Mac without Docker Desktop, after Install in Settings → Extensions, an agent's `create_computer` returns a ready computer of either kind, and every computer feature works on it.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Owner without Docker | use computers | one Install, no admin, no restart | knows the download and disk cost before Install |
| Owner with Docker Desktop | keep using it | nothing changes unless they turn the extension on | Docker Desktop never touched |
| Agent / application | create, use, remove computers | same tools, results and refusals | — |
| Founder | safe product | isolation not weaker; only redistributable open source shipped | no release in this ticket |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner opens Settings → Extensions on a Mac node | sees the engine extension's card with what it downloads, the disk it may use and that it needs no Docker; Install → progress → On, status Ready | download or check fails → card Failed with the reason, nothing half-installed; catalog not verified → Install refused (existing rule) | New | No current supported behavior | as steps | Supported Normal Scenario: founder's request 2026-12-09 |
| UC-002 | System | Agent calls `create_computer` (plain or with AutoByteus) with the extension On | the engine starts if it is not running; the computer starts in it; the result is the same as with Docker Desktop | engine cannot start → `COMPUTER_START_FAILED` with the reason; other refusals as today | New | refused without Docker Desktop | computer ready, same features (REQ-003) | Supported Normal Scenario |
| UC-003 | System | Agent calls `create_computer` and the Computer Engine is not installed, Off, or cannot run here | refused | `COMPUTER_ENGINE_UNAVAILABLE`: turn on Computer Engine in Settings → Extensions (or, where it is not offered, `COMPUTER_PLATFORM_NOT_SUPPORTED` with the reason) | Changed | `COMPUTER_DOCKER_UNAVAILABLE` "start Docker Desktop and try again" | names the extension only (DEC-009, DEC-010) | Supported Normal Scenario |
| UC-004 | System | Docker Desktop installed and running, Computer Engine not installed or Off | refused as UC-003; no Docker call is made | as UC-003 | Removed | computers run on Docker Desktop (computers.md) | Docker Desktop is never used for computers (Founder 2026-12-11 (DEC-009)) | Supported Normal Scenario |
| UC-005 | System | Docker Desktop present and the Computer Engine On | computers run on the engine, as UC-002 | as UC-002 | Removed (merged into UC-002) | — | Docker Desktop plays no part (Founder 2026-12-11 (DEC-009)) | Supported Normal Scenario |
| UC-006 | Operational | idle removal, destroy, node stop and start, application stop/remove/run delete | each removes the computer from the engine that runs it; the engine VM stops when no computer is left and at node stop | removal failure as today's lifecycle rule | Changed | Docker Desktop only | same rules on both engines | Supported Normal Scenario |
| UC-007 | User | Owner turns the extension Off, Updates or Removes it while computers exist | Off: its computers are removed (reason announced to applications as `node_restarted`-like removal, DEC in design), the VM stops; Update: computers removed, engine replaced, next creation works; Remove: also deletes the VM, its images and all its files | — | New | — | as steps | Supported Normal Scenario |
| UC-008 | User | Owner opens Extensions on Windows, an Intel Mac, or a node in a container | the card says it is not available here and why | — | New | — | as steps | Supported Normal Scenario (extension contract `platforms`, `container` reason) |
| UC-009 | System | An application's agents create computers (752) | same as today on either engine | as today | Passing through | computers.md | Same as current | Supported Normal Scenario |
| UC-010 | System | A computer with AutoByteus on the engine pairs with this node and uses its relay | reaches this node on the Mac's loopback; pairing, relay, delegation, package import work | as today | Changed (new engine) | Docker Desktop only | Same as current on the new engine | Supported Normal Scenario |
| UC-011 | **Moved (DEC-013): its own Task on the Linux node.** User / System | Owner of a Linux node (x86_64 or arm64, not in a container) turns on the extension; an agent creates a computer | Install brings the engine; computers run in its VM and reach this node on the host's loopback, as on the Mac | the host lacks what the extension cannot bring (`/dev/kvm` access, QEMU when not bundled): the card names exactly what is missing and how to add it; computers refuse until then | New | `COMPUTER_PLATFORM_NOT_SUPPORTED` on every Linux host (computer-platform.ts; FU-581-02) | computers work on Linux through the extension's engine | Supported Normal Scenario: founder 2026-12-11 "many people have Linux machine as well" |
| UC-012 | Operational | First start of a node after the update, with computers that ran on Docker Desktop (records, peers, containers) | their records and `computer` peers are removed and their containers in Docker Desktop are removed once, when Docker answers then; result folders kept | Docker not answering at that start: records and peers are still removed, the leftover containers are named in the log and left (stopped containers do not restart) | New | the start sweep removes this node's computers through Docker Desktop at every start | one cleanup at the update, then the node never calls Docker Desktop | Supported Normal Scenario: computers are in beta (739, 752) on Docker Desktop |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why Not | Evidence |
| --- | --- | --- | --- |
| Running the agent's browser or commands directly on the user's Mac, without a VM | Technically Possible but Unsupported | Task: isolation must not get weaker | Task text |
| Native Linux containers (Docker/Podman on the host kernel) as the Linux engine | Technically Possible but Unsupported | no VM boundary: weaker than today's macOS setup | investigation-notes External Contracts |
| Apple `container` as the macOS engine now | Unclear | host access needs `sudo`, disables iCloud Private Relay, lost on restart; macOS 26 + Apple silicon only | apple/container `docs/host-integration.md` |
| Podman as a second engine the user installs | Technically Possible but Unsupported | the user still installs a program: does not answer the request | founder 2026-12-09 |
| Computers on a paired node with Docker (FU-739-02) | Unclear (scope) | does not help a one-machine user; separate capability | DEC-003 |
| Windows hosts in this ticket | Technically Possible but Unsupported (scope) | computers are not implemented on Windows; every Windows engine needs WSL enabled with admin + restart; Windows is not a product focus yet | DEC-002 (founder 2026-12-11) |
| Linux computers on the host's own Docker or Podman (no VM) | Technically Possible but Unsupported | no VM boundary | DEC-005 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-003, UC-004 (Removed), UC-005 (Removed), UC-006, UC-007, UC-008, UC-010, UC-012 on macOS hosts with Apple silicon (DEC-008). UC-011 (Linux hosts, DEC-002) moved to its own Task on the Linux node (DEC-013).

### Out Of Scope

- Computers on Windows hosts, and computers on a paired node (FU-739-02) (DEC-002, DEC-003). On Linux, computers without the extension's engine (the host's own Docker) stay refused.
- Changes to Docker Desktop, its contexts, settings or VM; the founder's nodes.
- The pre-existing exposure of the Mac's loopback services to every computer (FU-770-01).
- Phones (FU-739-05), hosted computers (FU-739-03).
- Linux hosts (UC-011, REQ-011, AC-010): their own Task on the Linux node (DEC-013, FU-770-08).
- An Install card in the agent's conversation for `COMPUTER_ENGINE_UNAVAILABLE`: the error-card ticket in the 8001 node owns it (DEC-011, FU-770-04).

### Non-Goals

- Faster computers than Docker Desktop; replacing Docker Desktop for users who have it.
- Running other containers (Docker nodes, the message gateway) on the engine.

### Preserved Behavior Boundary

UC-009; Docker nodes on Docker Desktop (untouched); every computers.md rule except the engine: tools and their results, refusal codes, limits (4 per node; 6 GiB and 4 CPUs each), idle removal, lifecycle rule, application events, folders kept after removal, file ownership, screen in Studio.

### Prerequisites

None found.

### Review Authority

As the template: blocking findings cite a REQ/AC/UC; new behavior is a Requirement Gap needing the founder.

## Requirements

| ID | Requirement | UC | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An AutoByteus extension from the signed catalog brings everything a computer needs on a Mac with Apple silicon (every macOS version AutoByteus supports from 13 on; Intel Macs are not supported, DEC-008): no other program for the user to install, no administrator password, no restart. | UC-001 | Must | the founder's request | P-1 2026-12-11: Lima vz started, ran and stopped without an administrator password or restart; Apache-2.0 | founder 2026-12-09; DEC-001 |
| REQ-002 | Every computer runs inside a Linux VM on the host's hypervisor, in a container inside that VM; the agent's browser and commands never run on the host. A computer sees no more of the host than with Docker Desktop: its workspace (and run-memory) folder writable, its shared folders read-only, the host's loopback. | UC-002, UC-010 | Must | Task point 3 | Lima vz VM + container | Task |
| REQ-003 | On the engine, every computer feature works as with Docker Desktop: both kinds, desktop screen in Studio (View/Control), Chromium, `run_in_computer` with its time limit and caps, workspace/run-memory/shared folders, files owned by the user, the node kind's pairing, relay and package import, limits, idle removal, destroy, start sweep, applications' computers and events. | UC-002, UC-006, UC-009, UC-010 | Must | preserved behavior | P-1 2026-12-11: 739 computer-flow probe passes unchanged on the engine; host loopback, limits, ownership, node kind health. P-1b: 739's three live suites (plain; with AutoByteus incl. pairing, relay, delegation, restart; screen and idle) 19/19 on the engine, product code unchanged (investigation-notes) | computers.md |
| REQ-004 | The extension's card states the download size and the disk it may use before Install; Install shows progress; every download is pinned and checked by SHA-256; an interrupted Install leaves nothing behind. | UC-001 | Must | user knows the cost | existing extension rules | extensions.md |
| REQ-005 | The engine runs only while a computer needs it: it starts at the first `create_computer` and stops when its last computer is removed and when the node stops; with no computer it uses no memory or CPU. | UC-002, UC-006 | Must | two VMs would compete with the user's apps | P-1: warm start 8 s, stop 3 s; memory is freed only by stopping the VM | R-3 |
| REQ-006 | Computers run only on the Computer Engine's engine; the node never calls Docker Desktop (or any other Docker on the host) for computers. A computer is always removed from the engine that runs it. | UC-002, UC-004, UC-005, UC-006 | Must | one engine: one install, one code path, one test setup | P-1b: the product's Docker CLI calls work unchanged against the engine's socket | Founder 2026-12-11 (DEC-009) |
| REQ-007 | With no engine available the refusal is `COMPUTER_ENGINE_UNAVAILABLE` (replacing `COMPUTER_DOCKER_UNAVAILABLE`) and says: turn on Computer Engine in Settings → Extensions; on a host where the extension is not offered, `COMPUTER_PLATFORM_NOT_SUPPORTED` names why. The agents' skill (`autobyteus-computers`) says the same. | UC-003 | Must | today's text names Docker Desktop | — | DEC-009, DEC-010 |
| REQ-008 | Off removes the extension's computers and stops the VM; Update removes them, replaces the engine and keeps working; Remove also deletes the VM, its images and every file of the extension. Docker Desktop's computers are not touched by any of these. | UC-007 | Must | clean lifecycle | extension Remove deletes `<id>/` | extensions.md |
| REQ-009 | Windows, an Intel Mac and a node in a container show the card as not available here with the reason; computers there refuse as today. | UC-008 | Must | honest offer | contract `platforms`, `container` reason | extensions.md |
| REQ-010 | Only redistributable open-source components are shipped (licence notices included); nothing of Docker Desktop. The engine keeps its own folders and never uses or changes the user's Docker Desktop, Docker contexts, or a Lima/Podman the user installed. | UC-001, UC-004 | Must | licence and coexistence | Apache-2.0 (Lima, Moby, Docker CLI), Ubuntu image | investigation-notes |
| REQ-011 | **Moved (DEC-013): its own Task on the Linux node.** On Linux hosts (x86_64 and arm64, a node not in a container) the same extension brings the engine and computers work there as on the Mac (REQ-002…REQ-008, REQ-010). What the extension cannot bring itself (access to `/dev/kvm`; QEMU, unless the design bundles it) is checked before Install and named on the card with the exact step; nothing else needs an administrator. Without the extension's engine, computers on Linux refuse with the extension named. | UC-011, UC-003 | Must | founder 2026-12-11 | Lima on Linux uses QEMU + KVM (Lima docs); P-2 on a Linux machine | DEC-002 |
| REQ-012 | At the first start after the update, computers that ran on Docker Desktop leave nothing behind: their records and `computer` peers are removed and their containers in Docker Desktop removed once (bounded wait; when Docker does not answer, the containers are named in the log and left); result folders are kept. It runs once; afterwards no Docker Desktop call is made. Docker nodes and every other Docker Desktop container are untouched. | UC-012 | Must | computers are in beta on Docker Desktop | sandboxes→computers migration precedent (`20261207_sandboxes_to_computers`) | DEC-009 |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-004 | UC-001 | Mac (Apple silicon) without Docker Desktop; Install | card shows size/disk; progress; On and Ready; no password prompt, no restart | failed download → Failed with reason, no `package/` | packaged app on a clean macOS user account (Apple silicon) |
| AC-002 | REQ-002, REQ-003 | UC-002, UC-010 | `create_computer` plain and with AutoByteus | ready computers; Chromium answers; screen View/Control; command with time limit; folders; node paired, relay call works, package imported | engine start failure → `COMPUTER_START_FAILED` | 739's computer-flow and packaged-app probes against the engine |
| AC-003 | REQ-002 | UC-002 | inside a computer | host folders other than its own and its shared folders are not visible; it runs in a VM | — | probe lists mounts in the container and in the VM |
| AC-004 | REQ-005 | UC-002, UC-006 | last computer removed; node stop | VM stopped; no engine process left | — | process listing before/after |
| AC-005 | REQ-006 | UC-004, UC-005, UC-002 | Docker Desktop running; Computer Engine Off, then On | Off: `COMPUTER_ENGINE_UNAVAILABLE` and no Docker Desktop call (no container created there); On: computer on the engine, none in Docker Desktop | — | probe with both |
| AC-006 | REQ-007 | UC-003 | no engine; a host where the extension is not offered | `COMPUTER_ENGINE_UNAVAILABLE` naming the extension; `COMPUTER_PLATFORM_NOT_SUPPORTED` with the reason; skill table updated | — | unit + skill diff |
| AC-007 | REQ-008 | UC-007 | Off / Update / Remove with a live computer | computers removed, VM stopped; Remove leaves no extension file; Docker Desktop's computers untouched | — | probe |
| AC-008 | REQ-009 | UC-008 | Windows, an Intel Mac, node in a container | card not available, reason shown | — | unit over platform/container |
| AC-009 | REQ-010 | UC-001 | package content | licence notices present; no Docker Desktop part; own folders only | — | package listing review |
| AC-010 | **Moved (DEC-013): its own Task on the Linux node.** REQ-011 | UC-011 | Linux host with KVM | Install; computers of both kinds ready; same checks as AC-002…AC-004, AC-007 | no `/dev/kvm` access or no QEMU → card names the missing step, no computer starts | P-2 on the Linux machine the PM arranges (founder's yes needed for that machine) |
| AC-011 | REQ-012 | UC-012 | upgrade test data: a released computers.json with a plain and a node-kind record, a `computer` peer, labelled containers in a test-owned Docker (never the user's) | records and peers gone, containers removed, folders kept, a Docker node container and an unlabelled container untouched; a second start does nothing; Docker not answering: records/peers gone, containers named in the log | — | migration test on synthesized data (TESTING.md) |

## UI, Interaction, And Experience Requirements

- Applicable: Yes (one extension card and its page, a refusal text). Product Design not requested.
- Required states: card Not installed (with size/disk), Installing (progress), On (Ready / Starting / Stopped while no computer), Failed (reason), Not available here (reason). The page may show the engine's disk use and a "Free disk" action (design decides).
- Decisions needing the user: the extension's name (DEC-006).

## Quality And Non-Functional Requirements

| ID | REQ / AC | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-003 | Performance | plain computer ready ≤ 30 s when the engine runs and the image is present (today's QR-001) | Apple silicon | probe |
| QR-002 | REQ-005 | Performance | first computer with the engine stopped and the image present: ready ≤ 30 s (P-1: VM warm start 8 s + plain computer 1.9 s; node kind 8.2 s) | Apple silicon | probe |
| QR-003 | REQ-004 | Operability | engine download ≤ about 1 GiB (P-1 measured: Lima 50 MiB + Ubuntu 26.04 image 885 MiB + Docker CLI 10 MiB; Docker itself was installed inside from the internet); engine disk after install ≤ about 4 GiB plus images (P-1: VM 3.1 GiB; Lima's converted image cache 3.3 GiB is removable), computer images extra as today (plain 1.1 GiB, with AutoByteus 2.2 GiB compressed) | — | release asset sizes |
| QR-004 | REQ-005 | Operability | no engine process and no VM memory while no computer exists (P-1: the Mac keeps all memory the VM has touched until the VM stops, 8.2 GB after image loads) | — | process listing |
| QR-005 | REQ-001 | Performance | first Install to a ready engine ≤ 5 minutes on a normal connection, computer images extra (P-1: 163 s, of which 89 s download) | Apple silicon | probe |

## Data Continuity And Acceptable Loss

- Persisted data affected: Yes (computer records may need the engine; the extension's folder).
- Must be preserved: computers' result folders; Docker nodes and every Docker Desktop container that is not a computer of this node.
- Acceptable loss: running computers, the VM and its images on Off/Update/Remove; at the update, the computers that ran on Docker Desktop (records, peers, containers; disposable by design). Their pulled images stay in Docker Desktop as the user's Docker data.

## External Contracts And Dependencies

| Dependency | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Lima (Apache-2.0) | vz without root; host loopback as `host.lima.internal` | Lima docs | P-1 |
| Docker Engine + CLI (Apache-2.0) | same CLI core uses | download.docker.com static | rootful inside the VM (design P-3 finding 1); limits enforced (U-3, P-3) |
| Linux guest image (Ubuntu, redistributable) | pinned, SHA-256 | cloud-images.ubuntu.com | AutoByteus must rebuild it for security updates (R-2) |
| Extension contract | new role → contract version 3 | extensions.md | older apps show "Needs a newer AutoByteus" |
| `autobyteus-skills` | refusal table | SKILL.md:163 | separate PR |

## Assumptions

| ID | Assumption | Validation | Status |
| --- | --- | --- | --- |
| ASM-001 | Lima's port forwarding carries container-published `127.0.0.1` ports to the Mac's loopback | the screen and the node kind's port are published this way | P-1 | Confirmed |
| ASM-002 | Docker can be installed in the VM without the internet and without an AutoByteus-built image | P-3 2026-12-11: the extension downloads the pinned Ubuntu image and Docker's static binaries (each checked by SHA-256) and installs Docker in the VM from them; no new repository or published image needed | P-3 | Confirmed |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which engine does the extension bring on macOS? | cost, coverage, risk | Lima + Docker Engine; Podman 6; Apple `container`; own vfkit tooling | Lima covers Apple silicon and Intel, needs no admin, reaches the host's loopback under the name core already uses and speaks the Docker CLI core already calls: the smallest core change. Podman 6 dropped Intel Macs; Apple `container` needs `sudo` for host access (and turns off Private Relay) and runs only on macOS 26 Apple silicon; own vfkit tooling re-implements Lima. **Recommend Lima + Docker Engine in one VM.** Revisit Apple `container` when it reaches host services without admin. Founder 2026-12-11 (after the Lima/Podman and microVM comparisons): "I trust your technical understanding and recommendation". | Founder | Decided |
| DEC-002 | Hosts in this ticket (founder 2026-12-11: "many people have Linux machine as well … Linux part on Linux machine"; proposed: Mac + Linux here, Windows later; Linux with Docker still uses a VM unless he says otherwise; awaiting his confirmation and a Linux test machine with KVM; founder on Windows 2026-12-11: "Windows I'm not sure, because our product currently do not even support Powershell I think". Fact: on Windows the agent's terminal runs through WSL, not PowerShell (`autobyteus-ts/src/tools/terminal/session-factory.ts`, `wsl-utils.ts:6` "WSL is not available. Install it with `wsl --install` and reboot"), so a Windows user with a working terminal already has WSL; Windows stays a later Task) | scope | macOS only; + Windows; + Linux | Windows needs WSL enabled once (admin + restart; Microsoft's own WSLC engine since 2026-09) and computers are not implemented on Windows at all (FU-581-02); a Linux VM needs KVM and the distribution's QEMU. Founder chose: Apple-silicon Macs and Linux in this ticket, Windows later (2026-12-11, quotes above; "I trust your technical understanding and recommendation" for the proposed scope). | Founder | Decided |
| DEC-003 | FU-739-02 (computers on a paired node) | scope | fold in / own Task | A one-machine user without Docker gains nothing; it needs remote folders and a remote screen through the peer channel. **Recommend its own later Task.** Founder 2026-12-11: "I trust your technical understanding and recommendation". | Founder | Decided |
| DEC-004 | Docker Desktop and the extension both present | predictability | prefer Docker Desktop / prefer extension | Superseded by DEC-009 (only the extension). | Solution Designer | Superseded |
| DEC-005 | Linux without a VM | isolation | native containers / VM | Task direction excludes it. | Solution Designer (Task) | Decided |
| DEC-006 | The extension's name | visible product | "Computer Engine", "Computers", "Computer VM" | The feature is already called Computers; the extension is what runs them without Docker. **Recommend "Computer Engine"** ("Run agents' computers without Docker Desktop. Downloads about 650 MB."; P-3 measured about 1 GB with the Ubuntu 26.04 image). Founder 2026-12-11: "I trust your technical understanding and recommendation". | Founder | Decided |
| DEC-007 | Probe P-1 on the founder's Mac | install rule | yes / no | Without it start time, disk, memory and four unknowns (U-1…U-4) stay unmeasured. Scratch folder only, no admin, Docker Desktop untouched, all deleted afterwards. **Recommend yes.** Founder 2026-12-11: "I trust your technical understanding and recommendation" (P-1 run the same day, Lima only). Linux P-2: on `ryan-ai-linux` only after the PM relays the founder's yes for that machine and the QEMU install. | Founder | Decided (P-1); P-2 pending |
| DEC-008 | Intel Macs | scope | support / drop | Founder 2026-12-11: "We don't have to consider Intel, because Mac don't even produce I tell anymore it's all M chips". The extension offers `darwin-arm64` only; an Intel Mac shows it as not available. Removes Podman 6's and Apple `container`'s Intel disadvantage from DEC-001; Lima stays recommended (no admin, Docker CLI, same tool on Linux). | Founder | Decided |
| DEC-009 | Keep Docker Desktop as a second engine for computers? | one or two engine paths | keep both / only the extension | One install for everyone, one code path and test setup, a narrower VM view of the host, no dependency on Docker Desktop's terms; costs: users with Docker Desktop download the engine too (about 1 GB plus images), beta users install it once, old Docker Desktop computers cleaned up once. Founder 2026-12-11: "I think this solution may be better right instead of using docker for the computers because then user can directly install the extension", then "Okay since your data investigation and you also think it's better now I think we can start to work on it" and "I mean work on this ticket maybe not just the extension". | Founder | Decided |
| DEC-010 | Refusal code when no engine | agents and the skill read it | keep `COMPUTER_DOCKER_UNAVAILABLE` / rename | Docker is no longer what is missing; the founder prefers clean names over keeping a misleading one. **Rename to `COMPUTER_ENGINE_UNAVAILABLE`**, skill table updated in the same ticket. | Solution Designer | Decided |
| DEC-011 | How the user is asked to install the engine when an agent needs a computer | the user, at the moment of need | A: the refusal's text, relayed by the agent / B: an Install card in the conversation built here / C: B plus a one-time notice after the update | Founder 2026-12-11: the in-conversation card for a specific error comes from the error-card ticket being worked on in the 8001 node; this ticket does not wait for it ("maybe we can develop independently"). **This ticket delivers A** with the fixed code `COMPUTER_ENGINE_UNAVAILABLE` as the card's stable key; the card reads the `computer-engine` extension's current state for Install / Turn on, and offers nothing for `COMPUTER_PLATFORM_NOT_SUPPORTED` (FU-770-04). The refusal carries no extra fields: the state may change after the refusal. | Founder | Decided |
| DEC-012 | Evidence: a real Computer Engine VM on the founder's Mac for API/E2E | AC-001…AC-005, AC-007, AC-011, R-F, QR-001/002/004/005, REQ-003 (the reworked 739/752 live suites) | A: the full run on a real VM / B: the engine suite only / C: no VM (accepted unverified) | Founder 2026-12-11, asked by the Solution Designer for API/E2E's request: "of course we want to make sure that it's working". **A**, as API/E2E proposed: test-owned built nodes in scratch folders under `/private/tmp/ab770a…` (app data real path ≤ 65 bytes); the real package from a test-signed local catalog; pinned files from `/private/tmp/ab770p3/downloads` through `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS` (still SHA-checked; no fresh upstream download); images pulled inside the VM; one VM at a time, suites serial, `uptime` first; no command to Docker Desktop (a recording PATH shim proves it; no Docker Desktop listing); AC-011's test-owned Docker is the engine's own; at the end Remove through the product, scratch folders deleted by exact name, no `~/.lima`, `~/Library/Caches/lima`, `limactl` or VM process left. Never the founder's running app, its data, his Docker nodes or Docker Desktop. | Founder | Decided |
| DEC-013 | Where the Linux part is built | UC-011, REQ-011, AC-010 | keep T-2 in this ticket / its own Task on the Linux node | Founder 2026-12-12: "For Linux then you should ask project task manager to send a message to the project task manager on the Linux machine to continue working there. Because we are on Mac right? If the part on Mac is finished, then this Mac ticket is done right?" The Linux part needs a Linux machine for its probe, build and tests. **Its own Task, worked by the team on the Linux node**; this ticket closes with T-1 (macOS). Context: `linux-slice-handoff.md`, FU-770-08. | Founder | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001 |
| REQ-002 | UC-002, UC-010 | AC-002, AC-003 |
| REQ-003 | UC-002, UC-006, UC-009, UC-010 | AC-002 |
| REQ-004 | UC-001 | AC-001 |
| REQ-005 | UC-002, UC-006 | AC-004 |
| REQ-006 | UC-002, UC-004, UC-005, UC-006 | AC-005 |
| REQ-007 | UC-003 | AC-006 |
| REQ-008 | UC-007 | AC-007 |
| REQ-009 | UC-008 | AC-008 |
| REQ-010 | UC-001, UC-004 | AC-009 |
| REQ-011 | **Moved (DEC-013): its own Task on the Linux node.** UC-011, UC-003 | AC-010 |
| REQ-012 | UC-012 | AC-011 |

## Architecture Phase Input

- Approved use cases: UC-001…UC-010 once approved.
- Constraints: one owner of engine calls; extension contract frozen except optional fields/new version; DESIGN.md rule 13 (contract first: the role and its actions); no Docker Desktop change.
- Deferred to design: engine port; role and actions; VM lifecycle and the 5 s stop budget; VM mounts; image build and publication (a repository: PM/founder); record engine identity; removal reasons on Off/Update.
- Facts to verify: U-1…U-5.

## Readiness Check

- Use cases listed with current/desired behavior: Yes
- Scope and non-goals clear: Yes, pending DEC-002/DEC-003
- Requirements and ACs testable and traceable: Yes
- Scenario basis and rejected scenarios recorded: Yes
- Decisions visible with reasoning: Yes
- Content ready for approval: Yes
- Approval recorded: Yes (SR-002); Linux feasibility (REQ-011, AC-010) pending P-2
