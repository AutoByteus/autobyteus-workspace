# Investigation Notes — autobyteus-770 Computers without Docker

## Investigation Meta

- Package identifier: autobyteus-770-computers-without-docker
- Request / ticket: Project Task autobyteus-770 (project_a1377344-25db-482a-97cc-ecfdb0fb495a), delegated by `/project_task_manager`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-computers-without-docker`
- Repository mode: Git
- Task worktree / branch: the path above, branch `codex/autobyteus-770-computers-without-docker`
- Resolved base remote / branch / revision: `origin/personal` @ `526161cb80` (fetched 2026-12-10)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created from the fetched base; no blocker
- Bootstrap blocker: None
- Current solution revision ID: SR-001
- Authorities read: `references/requirements-engineering.md` (2026-12-09, in full); solution-designer SKILL.md; my lessons file and memory notes (runtime-sandbox, real-device PoC isolation, extensions facts); global founder rules
- Investigation status: macOS complete, measured by P-1 on 2026-12-11. Linux (P-2) waits for the founder's yes for `ryan-ai-linux` and its QEMU install, relayed by the PM (2026-12-11).

## Initial Request And Clarifications

- Original request (founder, 2026-12-09): "Regarding the computer service what if user didn't install docker? Is it possible to use other technique, like when user didn't install docker but we could provide one packaged version, not docker, VM is also fine". After the PM proposed an extension: "Ahhh extension good idea, because we already support extensions."
- Founder in this conversation (2026-12-10): "Okay yeah please continue I guess you need to do a lot of Investigation but I think you also have very deep knowledge".
- Constraints from the Task: DESIGN.md and TESTING.md apply; test data only; no changes to the founder's Docker nodes, running app or Docker Desktop; install nothing on his Mac without his yes; no release. Isolation must not get weaker; running the agent's browser or commands directly on the host without a VM is not an option.
- FU-739-02 (remote computers from a paired node) is folded into this investigation (PM comment 2026-12-09).

## Product And Domain Understanding

- A **computer** (autobyteus-739, autobyteus-752) is a disposable Linux desktop a node creates for an agent: one container with Chromium on a virtual screen, a workspace folder, read-only shared folders; two kinds: plain (`autobyteus/chrome-vnc`) and with AutoByteus (the node's own release image, paired as a peer, relayed through this node).
- An **extension** (autobyteus-516, 661, 736, 737) is an optional, signed capability of a node: `extension.json`, a server part running inside the node, its own page, programs it downloads into `ctx.dir`. Roles (`provides`) let core use an extension without importing it (today only `private-network`).

## Source Log

| Date | Type | Source / Command | Why | Finding |
| --- | --- | --- | --- | --- |
| 2026-12-10 | Doc | `autobyteus-server-ts/docs/modules/computers.md` | current computers | Platform gate macOS + Docker Desktop; one owner of Docker calls; host reached as `host.docker.internal`; screen and node ports published on `127.0.0.1`; 6 GiB / 4 CPUs per computer; at most 4 per node; idle removal 30 min; start sweep removes labelled containers |
| 2026-12-10 | Code | `src/computers/computer-platform.ts` | refusal | `process.platform !== "darwin"` → `COMPUTER_PLATFORM_NOT_SUPPORTED`; `docker info` fails → `COMPUTER_DOCKER_UNAVAILABLE` "Docker is not available on this computer: start Docker Desktop and try again."; OS string must match `/docker desktop/i` |
| 2026-12-10 | Code | `src/computers/computer-docker.ts` | engine coupling | Every call is an argument list to a `docker` CLI whose command is configurable (`options.command`); environment passed by name; uses `run -d --name --label -p 127.0.0.1:… --memory --cpus --mount type=bind -v -e`, `exec -w`, `cp`, `rm -f -v`, `ps -a --filter label= --format {{.Label "…"}}`, `info --format {{.OperatingSystem}}` |
| 2026-12-10 | Code | `src/computers/computer-pairing.ts:108-131` | host reachability | the computer's node keeps the first host address that answers from inside the container: `host.docker.internal` for a node on loopback |
| 2026-12-10 | Code | `src/computers/computer-images.ts`, `docker/system-level.json` | images | plain `autobyteus/chrome-vnc@sha256:665ba198…`; node kind `autobyteus/autobyteus-server:<release>` |
| 2026-12-10 | Doc | `autobyteus-server-ts/docs/modules/extensions.md` | extension fit | contract v1/v2; `offeredOn`, `platforms`, `provides` role, `needsHostNetwork` (container reason); install downloads into `ctx.dir`, SHA-256 checked; server part runs in the node, opens no ports; all stop with the node, 5 s each; Remove deletes `<id>/` |
| 2026-12-10 | Doc | `tickets/done/computers-739/investigation-notes.md` §2.4, §3; `api-e2e-execution-coverage-report.md` QR-001/002 | measured today | plain computer ready 2.2–3.2 s (Docker Desktop, image present); node kind 8.9–10 s |
| 2026-12-10 | Doc | `tickets/done/computers-739/follow-ups.md` FU-739-02; `tickets/done/sandbox-provider-relay-581/follow-ups.md` FU-581-02 | folded follow-ups | FU-739-02: remote computers from a paired node with Docker; FU-581-02: Linux/Windows hosts need host-reachability design (a Linux node on 127.0.0.1 is unreachable from containers) |
| 2026-12-10 | Doc | `autobyteus-skills/autobyteus-computers/SKILL.md:163-164` | agent-visible text | refusal table tells the agent to "Ask the user to start Docker Desktop" |
| 2026-12-10 | Command | `sw_vers; uname -m; sysctl …; command -v container podman limactl vfkit …` | host facts (read-only) | macOS 26.5.2, Apple M1 Max, 64 GiB, 10 cores; none of `container`, `podman`, `limactl`, `vfkit`, `krunkit`, `qemu`, `colima`, `orb` installed; Docker Desktop 29.0.1 present (linuxkit 6.12.54, its VM 16 GB) |
| 2026-12-10 | Command | `docker images` (read-only) | local image sizes | chrome-vnc 1.5.0 4.73 GB, autobyteus-server 1.5.16-beta.1 8.24 GB (unpacked, Docker Desktop's accounting) |
| 2026-12-10 | Command | Docker Hub registry API, manifests of the pinned images (read-only) | compressed pull sizes | chrome-vnc pin: arm64 1113 MiB, amd64 1127 MiB; autobyteus-server 1.5.16-beta.1: arm64 2220 MiB, amd64 2255 MiB |
| 2026-12-10 | Command | `gh api repos/<r>/releases/latest`, `repos/<r>` | release sizes, licences | see External Contracts table |
| 2026-12-10 | Command | `curl -sIL` on Ubuntu cloud images, Docker static CLI, Docker Desktop dmg, Kata kernel archive | download sizes | Ubuntu 24.04 cloud image arm64 588 MiB (616,522,752 B), amd64 593 MiB; Docker CLI static 29.10.1 darwin-arm64 9.9 MiB; Docker Desktop dmg arm64 548 MiB, amd64 603 MiB; Kata kernel archive used by Apple `container` 645 MiB |
| 2026-12-10 | Doc (vendor) | `apple/container` README, `docs/host-integration.md`, `docs/resource-usage.md`, `docs/command-reference.md`, `ContainerSystemConfig.swift` | Apple container | macOS 26+ only, Apple silicon; installer needs the administrator password (files under `/usr/local`); `system start --install-root/--app-root` exist; each container is its own lightweight VM (default 1 GiB, 4 CPUs); `run` has `--label --mount --publish -v -e`, plus `exec`, `cp`, `ls`; **reaching a host service needs `sudo container system dns create … --localhost <ip>`, which disables iCloud Private Relay and whose packet-filter rule is removed on restart** |
| 2026-12-10 | Doc (vendor) | `lima-vm/lima` `templates/docker.yaml`, `templates/_default/mounts.yaml`, `website/…/network/_index.md` | Lima | no root needed (vz); host loopback reachable from the guest as `host.lima.internal` (192.168.5.2), including services bound to the host's 127.0.0.1; its docker template maps `host.docker.internal` → `host.lima.internal`, runs rootless Docker Engine in the guest and forwards its socket to `<instance>/sock/docker.sock` on the host; default template mounts `~` (read-only); `networkOpts.hostLoopback: false` exists since v2.3 (vz) |
| 2026-12-10 | Web | podman-desktop.io "Intel Mac Podman 6 transition"; Podman v6.2.1 release assets | Podman | Podman 6 dropped Intel Macs (and Windows 10); only `podman-installer-macos-arm64.pkg` is published; machine providers: libkrun (default) / applehv on macOS, WSL / Hyper-V on Windows, QEMU on Linux (optional there) |
| 2026-12-10 | Web | Microsoft WSL install docs; WSL 3.0.5 release notes; Phoronix / It's FOSS on WSLC | Windows | `wsl --install` needs an administrator PowerShell and a restart; WSL is MIT since 2.6.0 (some Windows-image parts excluded); **WSL Containers (`wslc.exe`, SDK `Microsoft.WSL.Containers`) generally available since 2026-09-29**, installed with `wsl --update` |
| 2026-12-10 | Web | `cloud-images.ubuntu.com` | guest image | Ubuntu 24.04 release-20261017 cloud images (pinned by Lima 2.3.1) |

## Existing Use Cases And Supported Product Paths

| UC ID | Kind | Trigger | Current behavior | Evidence |
| --- | --- | --- | --- | --- |
| UC-001 | User | the user turns on a non-Docker engine | No current supported behavior | extensions.md: only Voice Input, Tailscale, Your VPN |
| UC-002 | System | an agent calls `create_computer` | needs macOS + Docker Desktop; else refused | computer-platform.ts |
| UC-003 | System | no engine answers | `COMPUTER_DOCKER_UNAVAILABLE` "start Docker Desktop and try again"; Linux/Windows `COMPUTER_PLATFORM_NOT_SUPPORTED` | computer-platform.ts; skill table |
| UC-004 | System | Docker Desktop present | as computers.md | computers.md |
| UC-006 | Operational | idle, destroy, node start sweep, application stop/remove/run delete | as computers.md (removal, lifecycle rule) | computers.md |
| UC-009 | System | an application's agents create computers | as computers.md (752) | computers.md |

## Relevant Codebase And Technical Facts

| Component | Current | Implication |
| --- | --- | --- |
| `computer-docker.ts` | the only owner of engine calls, a CLI with a configurable command | An engine that speaks the Docker CLI/API (Docker Engine inside a VM) needs the least core change: the command and its socket. Another CLI (`container`, `podman`, `wslc`) needs an adapter per engine and a check of each flag and template |
| `computer-platform.ts` | gate by OS + Docker Desktop's OS string | The gate becomes "an engine is available": Docker Desktop, or the engine an extension provides |
| `computer-pairing.ts` | host reached as `host.docker.internal` (the Mac's loopback through Docker Desktop) | Any engine must give containers the host's loopback under that name (or core gets the name from the engine); Lima's docker template already maps it |
| Published ports `127.0.0.1:<port>` | Docker Desktop forwards to the Mac's loopback | Lima forwards guest-loopback ports to the host's loopback (port forwarding by the host agent); to verify for container-published ports in P-1 |
| Bind mounts of host folders | Docker Desktop's file sharing (`/Users`, …) | The engine's VM must see the computers folder writable and the shared folders read-only; ownership of written files must stay the user's (computers.md "Reading results") |
| Extension roles (`provides`) | `private-network` only | A new role (e.g. `computer-engine`) through which core finds the engine; an older AutoByteus cannot use it → a contract version bump (the v2 precedent) |
| Extension stop | all stop with the node, 5 s each | A VM may need longer to shut down cleanly; a forced stop is acceptable since the start sweep removes computers anyway (to design) |

## Structural And Payload Surface Inventory

- Payload: `computers.json` records (no engine field today); the extension's `extension.json` (new role value); the extension's catalog entry; a pinned VM image (new published artifact).
- Structural: engine selection inside `src/computers/`; extension role resolution (`manager.enabledProvider(role)`); refusal texts; the skill's refusal table (separate repository `autobyteus-skills`).
- Potential impacts: extension contract (new role → contractVersion 3); a new published program/VM image (needs a repository: outside the team's reach → PM/founder); security boundary (VM file sharing, host loopback exposure).

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established |
| --- | --- | --- | --- |
| Registry API + HEAD requests | download sizes | see Source Log | Measured (sizes) |
| P-1 (2026-12-11, founder's yes "I trust your technical understanding and recommendation"), Lima 2.3.1 vz, `template:docker` without the home mount, 4 CPUs / 8 GiB, scratch `LIMA_HOME` and HOME under `/tmp/ab770lima`, only `/private/tmp/ab770data` shared; load average 20–46 from other agents' test runs during the probe | first start | 163 s total: Ubuntu 26.04 cloud image download 885 MiB in 89 s, boot + Docker install from the internet about 70 s | Measured |
| P-1 | stop / warm start | stop 3 s (inside the extensions' 5 s stop budget); warm start 8 s to a Docker server answering | Measured |
| P-1 | what the VM sees of the Mac | `/proc/mounts`: only `/private/tmp/ab770data` (virtiofs, rw); no home folder | Measured |
| P-1 | engine | Docker 29.10.2, **rootless**, cgroup v2, seccomp, Ubuntu 26.04.1, kernel 7.0.0 | Measured |
| P-1 | images | `docker save` from Docker Desktop (read-only) → `docker load`: chrome-vnc 55 s, server 1.5.16-beta.1 68 s; the pinned digest `autobyteus/chrome-vnc@sha256:665ba198…` resolves | Measured |
| P-1, 739 `computer-flow-probe.mjs` unchanged, `DOCKER_HOST` = the VM's socket ([log](evidence/P-1/computer-flow-probe-lima.log)) | plain computer | no-switch Chromium refuses (as on Docker Desktop); **ready in 1.9 s** (Docker Desktop 2.2–3.2 s); nothing of ours inside; label sweep finds it; `run_in_computer` echo, nohup job kept, time limit stops `sleep 30` at 2 s (`timedOut`); browser-automation opens example.com, runs a script, screenshot lands in the bind-mounted workspace; RFB 3.8 1920×1080 from the Mac on the published `127.0.0.1` port, Control pointer reaches the display; destroy removes it, workspace kept | Measured |
| P-1 [engine-extra-checks.sh](probes/engine-extra-checks.sh) ([log](evidence/P-1/engine-extra-checks.log)) | host and limits | `host.docker.internal` reaches a server bound to the Mac's 127.0.0.1; `memory.max` 6 GiB, `cpu.max` 4 CPUs enforced under rootless Docker; a file the computer wrote is owned by the Mac user (`normy`) | Measured |
| P-1 ([log](evidence/P-1/node-kind-lima.log)) | computer with AutoByteus (server 1.5.16-beta.1, same flags as `computer-manager.ts:370-392`) | `/rest/health` answered the Mac on the published port after **8.2 s** (Docker Desktop 8.9–10 s); Chromium inside answers; `host.docker.internal` → 192.168.5.2 (Lima's host loopback). The pairing exchange itself was not run (no test host node); its two network directions are proven | Measured |
| P-1 | disk | VM disk 3.1 GiB after install, 11 GiB with both computer images; Lima's image cache 3.3 GiB (885 MiB download + 2.5 GiB converted copy, deletable after the VM is created); programs: Lima 112 MiB unpacked, Docker CLI 32 MiB | Measured |
| P-1 | memory | idle VM CPU 0.3 %; guest uses 0.6–0.7 GiB, but **the Mac keeps every page the guest has touched: footprint 8.2 GB after the image loads, unchanged after the guest dropped its caches** (no balloon); stopping the VM frees it at once | Measured |
| P-1 | cleanup | VM stopped (process gone) and deleted; `/tmp/ab770lima`, `/tmp/ab770dl`, `/private/tmp/ab770data` removed by exact name; no `~/.lima`, no `~/Library/Caches/lima`; Docker Desktop containers and contexts as before (`desktop-linux` current) | Measured |

**Probe P-1 (asks the founder's yes):** download Lima 2.3.1 (50 MiB) into the ticket's scratch folder (no Homebrew, no `/usr/local`, no administrator password), with its own `LIMA_HOME` under that folder; start one VM (vz) with Docker Engine; `docker save` the two pinned images from Docker Desktop (read-only there) and load them into the VM, so nothing big is downloaded twice; point the 739 computer-flow probe at the VM's socket with an isolated test node (`env -i`, scratch HOME, test data); measure cold VM start, disk used after install and after images, idle memory, plain-computer readiness, node-kind pairing over `host.docker.internal`, screen over the published port, bind mounts and file ownership, `--memory/--cpus` under the guest's engine, removal; then stop and delete the VM and the folder. Docker Desktop, its contexts and settings, the founder's nodes and app are not touched. About 30–45 minutes; one heavy step at a time (TESTING.md machine load).

### P-1b: 739's live computer suites on the Lima engine (founder 2026-12-11: "please have a full test for example the pairing")

- Setup: detached worktree at `v1.5.16-beta.3` (removed afterwards), server built; Lima 2.3.1 VM (6 CPUs, 10 GiB) sharing only `/private/tmp/ab770t` (the tests' TMPDIR) and the worktree's `tests/.tmp`; computer images pulled inside the VM from Docker Hub (chrome-vnc pin 125 s, `autobyteus/autobyteus-server:1.5.16-beta.3` 125 s, Mac load 100–340 from another agent's iOS simulators). Every `docker` call went to the VM through a PATH shim ([evidence/P-1b/docker-shim.sh](evidence/P-1b/docker-shim.sh)) whose only change is that `docker info`'s OperatingSystem reads "Docker Desktop (Lima engine probe)", so the unchanged platform gate admits it (the gate change is the build's, REQ-006). Product code and tests ran unchanged.
- `plain-computer-live`: **4/4 passed** (15 s) ([log](evidence/P-1b/plain.log)).
- `computer-live` first run 5/8: CMP-01, CMP-03, CMP-06 failed because the test vault's Anthropic key had reached its usage limit (direct host turns failed the same way; FU-770-02). After the founder replaced the key (PM: 10:29 CET; one direct call 200), **rerun unchanged: 8/8 passed** (151 s) ([log](evidence/P-1b/live-rerun.log), [evidence](evidence/P-1b/live-rerun/)): computer with AutoByteus ready in 8.1 s; the host marks it a `computer` peer and its node pairs back as `host`; internet 200 and host 200 from inside; relayed turns on native (claude-haiku-5-5), Claude, Codex and Grok; the relay adds no time (median 674 ms vs 726 ms direct); delegation into the computer returns the answer and its file, and the value scan finds no secret; another run refused; unpair refuses the next call before any provider call; delegated work counts as use; a host crash's leftover computer is removed at the next start; the home folder is refused.
- `computer-desktop-live`: **7/7 passed** (879 s) ([log](evidence/P-1b/desktop.log)): screen stream View/Control, real idle sweep with stream close 4502, phone refused, 4404/4429 closes, four computers at once and the fifth refused, a long delegated run keeps a computer with AutoByteus, a Claude agent with the skills drives the computer's Chromium and hands the sign-in to the user.
- Afterwards: no container with the computer label in the VM; VM disk 11 GiB; VM, scratch folders and the test worktree deleted; no `~/.lima` or `~/Library/Caches/lima`; Docker Desktop's containers unchanged.
- **Total: 19/19 of 739's live computer cases pass on the engine with the product code unchanged.**

### P-3: the data contract against the real dependencies (2026-12-11, design phase)

- What: a disposable draft of the Computer Engine's server part (`probes/p3/engine-part.mjs`) and core's side (`probes/p3/walk.mjs`), walking install, `start`, core's Docker calls, `stop`, the leftover sweep, the node-stop budget and Remove through data contract C-2 (design-spec.md). Lima 2.3.1 vz, Ubuntu 26.04 cloud image release-20261129 (SHA-256 `acb311a9…`, retained releases go back to 2024 on cloud-images.ubuntu.com), Docker 29.10.2 static for linux-aarch64 (`99b00c61…`) and the macOS CLI (`d014808f…`), Lima tarball `79d2b6c3…`; all matched upstream checksums. Scratch `/private/tmp/ab770p3` only; Docker Desktop untouched; load 32 falling at the start.
- Results ([log](evidence/P-3/walk.log), [json](evidence/P-3/walk.json)): install 149 s without the download (VM created, Docker installed rootful from the static files with no internet in the VM, VM stopped); cold `start` 7.2 s, repeat `start` 0.02 s; the VM's shares were exactly `/Users` ro, `/Volumes` ro, `/private` ro and the nested computers folder rw; Docker answered with only `DOCKER_HOST` and `DOCKER_CONFIG` and pulled busybox although `~/.docker/config.json` named `credsStore: desktop`; published `127.0.0.1` port reached from the Mac; a file the container's root wrote is owned by uid 501; shared folder read-only; `host.docker.internal` reached a server on the Mac's 127.0.0.1; `memory.max` 6442450944, `cpu.max` 400000 100000; `docker cp` and `ps` by label work; `stop` 12 s with a running container (Docker's 10 s wait), VM processes gone; warm start 7.2 s; the left container is `exited` and removed by label; bounded server-part stop 4.05 s; engine folder 3.7 GiB; Remove left nothing in `~/.lima` or `~/Library/Caches/lima`.
- Finding: Lima creates a missing host mount folder rather than failing (`/private/tmp/ab770p3/does-not-exist` appeared). Finding: the Ubuntu 26.04 image has `dbus-user-session` and `iptables` but no `uidmap` (image manifest), so rootless Docker would need internet packages; rootful Docker in the VM is used (the boundary Docker Desktop has).
- Established: Measured (all of the above); the scratch folders were deleted by exact name afterwards, the verified downloads kept in `/private/tmp/ab770p3/downloads` for the build.

## External Contracts, Standards, And Dependencies

| Candidate | Version (2026-12-10) | Hosts | User must install/enable | Admin / restart | Licence, redistribution | Download (measured) | Host loopback from a computer | Isolation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Docker Desktop (today) | 29.0.1 here | macOS (both CPUs), Windows, Linux | yes, the user installs it | admin to install | proprietary; paid for larger companies; not redistributable | dmg arm64 548 MiB, amd64 603 MiB | yes (`host.docker.internal`) | one Linux VM, containers inside |
| **Lima (vz) + Docker Engine in the guest** | Lima 2.3.1; Ubuntu 24.04 cloud image; Docker CLI 29.10.1 | macOS Apple silicon and Intel (vz, macOS 13+); Linux via QEMU; Windows via WSL2 (Lima docs) | nothing (the extension brings it) | **none on macOS** | Apache-2.0 (Lima, Docker Engine/Moby, Docker CLI); Ubuntu image redistributable; we may ship it | Lima 50 MiB (arm64) / 37 MiB (Intel) + image 588/593 MiB + CLI 10 MiB ≈ **650 MiB** | yes: `host.lima.internal`, mapped to `host.docker.internal` by Lima's docker template | one Linux VM (same boundary as today); P-1 used rootless Docker inside, P-3 chose rootful Docker inside the VM (finding 1: the pinned image has no `uidmap`), the same boundary as Docker Desktop |
| Podman 6 machine | v6.2.1 | macOS **Apple silicon only** (Intel dropped in 6.0); Windows via WSL/Hyper-V; Linux optional QEMU | nothing if the extension ships client + gvproxy + vfkit/krunkit + machine image | none on macOS (pkg installer needs admin; loose binaries do not) | Apache-2.0 | client 24 MiB + gvproxy 25 MiB + vfkit 63 MiB + machine image (not measured) | via gvproxy (`host.containers.internal`); not verified | one Linux VM |
| Apple `container` | 1.7.1 | macOS 26+, Apple silicon only | pkg (or unpacked with `--install-root`, unverified) + kernel download | installer: admin; **host access: `sudo` DNS rule, disables Private Relay, lost on restart** | Apache-2.0 (kernel from Kata, GPL-2.0 kernel) | pkg 161 MiB + kernel archive 645 MiB | only with the `sudo` rule | one VM per container (stronger) |
| vfkit alone (own VM tooling) | v0.6.4 | macOS | — | none | Apache-2.0 | 63 MiB + our own guest + our own networking | we would build it (gvproxy) | one VM; we re-implement Lima |
| WSL2 / WSLC | WSL 3.0.5; WSLC GA 2026-09-29 | Windows 11 (WSLC preview coverage names Windows 11) | WSL itself (`wsl --install`) when absent | **admin + restart once** | MIT (most of WSL) | WSL MSI x64 350 MiB, arm64 325 MiB | not checked (WSLC networking new) | one Hyper-V utility VM |
| Native Linux Docker/Podman | — | Linux | the user's engine | admin to install | Apache-2.0 | — | needs host-gateway design (FU-581-02) | **no VM: containers share the host kernel → weaker than today** |
| Lima on Linux | 2.3.1 | Linux | system QEMU (package manager) and `/dev/kvm` access | admin once (QEMU install, often `kvm` group) | Apache-2.0 Lima; QEMU GPL-2.0 (from the distribution) | Lima 33–37 MiB + image ≈ 590 MiB | `host.lima.internal` | one VM |

## Persisted Data And State Facts

- `<app-data-dir>/computers/computers.json` records (no engine field); `<app-data-dir>/computers/<id>/workspace|run-memory` folders (kept after removal); the extension's `<data dir>/extensions/<id>/data/` (`ctx.dir`, deleted on Remove) would hold the engine program, the VM disk and its images.
- Must be preserved: the computers' result folders (as today); Docker Desktop's state (never touched).
- Acceptable loss: the engine's VM, its images and running computers on extension Off/Remove (computers are disposable; folders stay).

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| U-1 | Unknown → Resolved | Cold VM start time, disk use, idle memory on Lima vz | P-1: 163 s first, 8 s warm, 11 GiB with images, memory held until stop |
| U-2 | Resolved (P-1, works) | Container-published `127.0.0.1` ports reach the Mac's loopback through Lima's forwarding (rootless Docker uses rootlesskit's port driver) | P-1 |
| U-3 | Resolved (P-1, enforced) | `--memory/--cpus` with rootless Docker in the guest (cgroup v2 delegation) | P-1 |
| U-4 | Resolved (P-1, the Mac user) | Ownership of files a computer writes into a bind-mounted host folder (rootless user namespace + virtiofs) | P-1 |
| U-5 | Unknown | Shared folders outside the folders the VM mounts (e.g. `/Volumes/…`) | design; P-1 checks home and the data folder |
| R-1 | Risk | Every computer (plain too) can reach every service on the Mac's loopback through `host.docker.internal` — pre-existing with Docker Desktop (FU-770-01) | follow-up; not weakened by this ticket |
| R-2 | Risk | A VM image is a new published artifact AutoByteus must rebuild for security updates | design / release process; a repository is outside the team's reach (PM/founder) |
| R-3 | Risk (confirmed by P-1: footprint stays at the VM's size until it stops) | Two VMs at once (Docker Desktop and the engine) use memory; VZ allocates guest memory as touched | P-1 measures idle memory; requirement: VM stopped when no computer runs |

## Requirement Implications

- Only a VM-based engine meets "isolation not weaker" on every host; native Linux containers are excluded by the Task's direction.
- On macOS, Lima + Docker Engine in a VM is the one candidate that covers both CPU types, needs no administrator password, reaches the host's loopback under the name core already uses, and speaks the Docker CLI core already calls. Apple `container` fails "no admin" for host access today and excludes Intel and macOS < 26; Podman 6 excludes Intel.
- Windows: every candidate needs WSL2 (or Hyper-V), enabled once with admin and a restart; AutoByteus computers are not implemented on Windows at all yet (FU-581-02). Linux: a VM needs KVM and a VMM the distribution provides (admin once). Both are larger than an engine choice and belong to their own staged Tasks.
- FU-739-02 (computers on a paired node) does not help a user with one machine and no Docker; it is a separate capability (remote folders, remote screen through the peer channel).

## Notes For Architecture Design

- Use cases and paths: requirements-doc UC-001…UC-010.
- Verify in design: engine port shape in `src/computers/` (Docker Desktop and the extension's engine behind one owner); the extension role and contract version; VM lifecycle (start on demand, stop when no computer, node stop within the 5 s stop budget or a forced stop); folders the VM mounts; where the VM image is built and published; how the engine's computers are removed on Off/Remove and in the start sweep; `computers.json` engine identity if computers of two engines can coexist.

## Linux test machine (PM, 2026-12-11)

- `ryan-ai-linux` (Ubuntu desktop, LAN 192.168.2.124) runs the founder's live Linux node; reach it through its node and its PTM, not SSH; workspace on an HDD (numbers there will be slower: say so). PM asked its PTM for read-only facts (`/dev/kvm`, RAM, disk, QEMU, sudo) and the founder for his yes. Do not touch it before the PM says "approved". Not the droplet (production autobyteus.com), not the Mac Docker nodes.
