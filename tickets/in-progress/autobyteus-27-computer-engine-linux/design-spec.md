# Design spec — autobyteus-27 Computer Engine on Linux x64 (Mac -800)

## Solution and approval basis

- SR-012. Design status: **Ready** for renewed review. HOLD remains in force. Replaces SR-010's “only mount point” decision. No prior Linux pass applies.
- Linux `requirements-doc.md` SR-012 approved by Solution Designer 2026-12-12, DEC-012 user notice, within founder direction (SR-002,004). Not a new product decision; separate design approval not required. DEC-006 / AC-008 stays open outside x64. No merge or release authorization.
- Incorporated: externally approved 808 requirements SR-016 with clarifications 1232126e22 and direct SR-023 correction fd8519f495, flow SR-016 copy 507a322ab2, mock 0ef290c6. Mac design ARCH-REV-002/SR-018, header SR-020, **plus** handoff CR-6 d2bf61e. IDs here are Linux unless qualified. Not landing references.
- Evidence and supplements: [investigation-notes.md](investigation-notes.md), SR-012 inventory and L1–L5. M = supplied 808 documents; I = extensions 4230519 computer-engine/server/index.mjs; W = core 6a4ba6a4cc. No claim to have inspected landed 808.
- Authorities read 2026-12-12: solution-designer SKILL, references/design-principles.md, design-examples 4/7/11/12, design-spec template, handoff, ticket-scope, finding-the-cause, project-documents; worktree DESIGN.md (shared policy, no closer file), AGENTS, TESTING.md, GLOSSARY.md Computers, design cases 48/49 and server migration guideline sections 1–2. No conflict. Preserve project's single extension module; deviation below. No new glossary entry: Computer Engine still the extension, computer the desktop within it; use 808's kept vs temporary, never conflate engine image with desktop image.

## Current-state read, intended change and architecture investigation evidence

Restore the Linux **platform delta** on the approved 808 owners. The old extension's physical install and VM reuse assumptions are wrong for retained data and list permissions (L2/L3), not a bug report about 808. The owner window, server, Mac build, package page and common tests must come from 808, not recreated for Linux. L1 fixes boundaries and ordering, L4 exposes consumers a gate-only change misses, L5 bounds what earlier prototypes establish. See `ir-001-delta-for-808.md` for exact old lines; P-2…2d, IMP/API evidence and prior reviews are historical, not rerun authority.

## Use cases and production paths

| UC / status | Real trigger and IR-001 path | Required target |
| --- | --- | --- |
| 001 New | Settings install → ExtensionManager → package setup (L1/2), old stamp | DS-001, verified fresh C-D |
| 002 New | Install on deficient host → host check → Failed (I:596–599) | DS-001/004 step before download |
| 003 New | agent or application → manager → role → VM → desktop or paired node (L3) | DS-002 both kinds, no host execution |
| 004 Changed | user/agent folders → roots/pairs/direct binds (L3) | DS-005/002 listed boundaries only |
| 005 Changed | idle, stop, Off, Remove, Update → unload/removal, no kept distinction (L1/3) | DS-003/006/007 preserve kept |
| 006 Passing through | create → unavailable/container (role:68–105) | DS-002 refusal without boot |
| 007 Changed | running VM used regardless of input (I:651–672) | DS-005 consent + DS-002 CR-6 |
| 008 New | no kept entry; sweeps drop all (L3) | DS-006 both kinds, labels, state, peer |
| 009 Changed | user Update → unload → install → destructive mismatch (L1/2) | DS-007 in place |

Normal paths from Task and 808 flow. Supported edges: lost seat (P-2), missing shares, cancellation, interrupted start, leftover Running after failed stop (W computer-engine.ts:78–98), changed lists on actual start per CR-6, failed update and removal. Not supported: forged state migrations, hot-add, emulation, host Docker or arm64 by extrapolation.

## Task design health assessment

Feature integration with changed behavior. **Missing invariant** in old basis: kept state and requested authority must survive every lifecycle transition. Refactor now by taking 808's owners, not by patching a second Linux branch into IR-001. Triggers: stored/derived contract and persistence (L2/3 → C-C/D), more kinds/forms (both computer kinds, both lifetimes and both platforms), repeated coordination and stale state (L1/3 → one host guard and action queue), capability reuse, vocabulary, ownership overlap, dynamic plugin loading, size and legacy pressure (L1/4 → checks below). No generic migration, event bus or wrapper.

## Data contract — first decision

Adopt M C-A…D, H/I and CR-6 exactly. No Linux-specific wire field, manifest version or on-disk selector. These are the fields the platform work reads or changes:

| Record / boundary | Writer, meaning and identity | Readers and lifecycle |
| --- | --- | --- |
| `extension.json` | package `platforms` includes darwin-arm64 and linux-x64, descriptions en/zh-CN; id computer-engine, 1.0.0, contractVersion 3, role unchanged | signed listing and core gate → card and server part `ctx.platform`. Unknown platform refuses. |
| Build, keyed by platform | package `pins.{lima,image,cli,engine}` each label/file/url/sha256; `vm.{vmType,arch,mountType}`, Linux legacyBIOS/ninePCache, socketLimit, hostCheck | progress, verified downloads, YAML, path/host checks. CLI and engine may reference one immutable descriptor, not one action. |
| M C-A/B | SharedFolders writes `computer-lists/shared-folders.json` (sharedRoot.writable; added name/real path/writable). Manager writes `computer-lists/computers.json`: computerId, run or user owner (runId vs name and requested folder names), state/timestamps, image, ports, workspace, optional node and applied spec | Both under app data, outside writable computers. Revalidate at use. Desired vs applied folders (name/vmPath/writable), image, ports and non-secret environment drive reuse, rebuild, UI and sweeps. Applied null means not known to match. Start generation is manager memory only. Linux neither duplicates nor relocates. |
| C-C, C-2 `start` | core SharedFolders.hostFolders → ComputerEngineRole sends `{hostFolders:[{path,writable,mountPoint}]}`. Real checked source, boolean **VM** right, core vmPathOf result (access prefix + absolute path). Two invariants + 0…10 added. | `hostFoldersOf` retains triples; `mountPointOf` checks before use; VM YAML `location`, `writable`, `mountPoint` exactly supplied; running-list equality uses all three. Every Linux entry adds `9p.cache: mmap`. Docker binds use VM paths plus descendant. Core applied list for waiting and pending, not persisted as permission. |
| Response | package `{dockerCommand,dockerHost,dockerConfig}` = private CLI, socket URI, config directory; stop `{}`. `status` returns ready/message; page posts `{resize:{height}}`. | role validates and ComputerDocker connects for this epoch only. Card readiness; frame height (W docs/modules/extensions.md:151). No credential or new transport. |
| C-D, one `ctx.dir/engine.json` per installation | package writes `{pins:{lima,cli,engine},image:{file,sha256}}` last; pin values are **hashes** of installed programs. Fresh setup alone selects the installed image basename and digest. | `isSetUp` requires image metadata but compares only three program hashes. Install diffs those programs, keeps stamped image in downloads. All existing-instance YAML reads that file and digest, not a new candidate. |
| M C-I volumes | core Docker names `autobyteus-<computerId>-home` → /home/vncuser; With AutoByteus adds -data → /home/autobyteus/data, -root → /root, -server-packages → /home/autobyteus/server-packages. Containers and each kept volume bear `autobyteus.computer=<computerId>` **and** `autobyteus.computer.host=<hostNodeId>`. | one or four per kept ID; reattach on rebuild. Core sweeps by host + computer labels against manager keep set, not name prefix. Temporary anonymous volumes retain prior lifecycle. |

### Data contract validation: walks with concrete examples

| UC | Reads → writes or refusal | Finding |
| --- | --- | --- |
| 001 | linux-x64, fresh → pins lima=7689… cli=6813… engine=6813…, image ubuntu-26.04-server-cloudimg-amd64-20261129.img / 28e6… (I:56–74; hashes abbreviated here only) | three distinct files; **two** Docker uses |
| 002 | kvm denied → Failed step, zero download or stamp | independent of input list |
| 003 | plain or node, ready → endpoint for c, bind `/host/w/data/computers/cmp_4e1a7c9b20/workspace` and node memory only for node | no host daemon |
| 004 | `{"path":"/opt/t","writable":false,"mountPoint":"/host/r/opt/t"}` → container shared/t ro. `/home/test/AutoByteus-Shared` maps to `/host/w/home/test/AutoByteus-Shared` even for Read. | VM and container rights differ intentionally. Reject unlisted or invalid inputs, no default target. |
| 005 | Off with run R and kept K → R removed, K stopped. Remove fails → K remains. | stopping is not removal |
| 006 | container node → platform-not-supported; Off → engine-unavailable | no endpoint |
| 007 | `/mnt/a` Read → Read, write changes target from `/host/r/mnt/a` to `/host/w/mnt/a` on next applicable boot; cancel keeps pending; denied reboot yields no endpoint | corrected running shortcut |
| 008 | host H, kept K, deleted D → keep={K}; H:D removed, H:K and other host spared; missing K share omitted from applied | labels needed on volumes too |
| 009 | stamp (L0,C0,E0,I0), candidates (L1,C1,E1,I1) → (L1,C1,E1,I0); image-only stays current; failure before stamp does not advance it | candidate-pruning would break next boot |

Contract evidence: L1–5, M design contract validation and real Mac P-1/P-2 (including changed Docker/Lima); Linux P-2b/c/d demonstrate narrower dependency properties only. Static comparison found the mismatches above. No new Linux contract or independently invented schema. No runtime validation allowed this round; recheck every reader against landed source before running and prove combined behavior on QEMU. Do not equate paper walks with acceptance.

## Persisted data / state transition decision

[Migration guideline](../../../autobyteus-server-ts/docs/design/data_migration_guideline.md) section 2, L1–3, M:394–398. (1–3) No migration. Zero released Computer Engine stamps per 770/808; unreleased missing-image stamp **not set up**, like incomplete setup. Only disposable dev/test setup: **Discard or Rebuild** on explicit Install from verified pins, never use that cleanup for an installed update. Valid C-D **Directly Usable — No Migration**, including different candidate image. Released old temporary records (`computer-records-store.ts:13–27` per M) are ephemeral: 808 starts the new store empty and neither reads nor deletes old `computers/computers.json`. No real user files sampled. No released predecessor migration for this package.
(4–6) Keep old user files; missing/unreadable list handled by 808 (logged/defaults, no rewrite on read). Engine issue blocks that capability, not app startup. No dual reads. Failed update preserves VM and prior stamp until successful commit; retry below, no journal or history scan. (7–10) One small stamp, bounded lists, existing node references and named volumes; no bulk rewrite of multi-GB disk. Check fresh, incomplete, valid, failed and changed stamps and state retention (AC-001/005/011/012). Independent architecture and code review required. Unknown deployed shape or any need to delete user data → stop for decision, never infer permission from a read error.

## Data-flow spine inventory and narratives

Paths below extend the approved M spines, not a Linux controller. Primary arrows name the main actors in order. Parentheses identify the sequencing owner. Secondary flows name their attachment. The area is the owner and file inventory below.

| ID, UC | Primary execution → outward consequence |
| --- | --- |
| DS-001, 001/002 | Owner Install → ExtensionManager.install/stageAndPrepare (L1) → loaded part.install → DS-004 + socket check → setup from verified pins → boot empty → provision Docker offline, wait, stop → stamp → On, Ready or Failed. ExtensionManager governs operation, package governs setup. |
| DS-002, 003/004/006/007/008 | Tool, user Start or application → ComputerManager eligibility and limits → ComputerEngine.ensureRunning(keep) → SharedFolders.hostFolders → ComputerEngineRole.start → provider action → VM/Docker → epoch check, connect, applied list and removeLeftovers(keep) → manager builds desired container → ComputerDocker → browser ready, node pairing if requested → result. Role unavailable/container exits before boot. |
| DS-003, 005 | Last running closes/idle → manager.stopEngineIfIdle → engine.stop → role stop → package action stop. Separately node close or Off/Update/Remove → extension lifecycle → stopping notification/release → part.stop; only successful Remove clears extension dirs, then onRemoved → manager.engineRemoved forgets kept records and peers. |
| DS-005, 004/007 | Owner list actions → 808 routes → SharedFolders checked mutation → view vs applied → waiting or ready. Confirm Restart now → manager.restartEngine ends generations, closes temporary, stops kept, queues engine stop → stopped → next requested DS-002. Later uses normal last close. |
| DS-006, 008 | Owner New/Edit/Start/Open, or permitted run_in_computer by name → ComputerManager serialized record and generation → DS-002 → start or rebuild → ready, paired and controlled for kept node. Stop → stopped. Delete → claim removing, wait prior sequence, remove owned objects if running, peer and record → workspace stays. |
| DS-007, 009 | Owner confirmed Update → ExtensionManager.runUpdate unload (DS-003) → staged part.install (M DS-015) → in-place program changes → stopped, stamp → package swap → status or explicit failure. |
| DS-008, 001/002/005/009 | Settings opens extension → manager item → package status → card; package iframe → resize notification → host frame. The 808 panel, not the package, manages folders and computers. |

### Return / event spines

- R1 at DS-001/007 install (package): progress via ctx → ExtensionManager operation → card. Throw host reason or actual failed step, not success; distinguish Install Failed from Update failure (installed package remains). R2 at DS-008 status: current setup plus existing machine required; absent/not set up refuses, stopped Linux checks host; Running unaffected. Exact **Stopped: starts when a computer starts**, Running and page bridge height on load/height changes.
- R3 at DS-002 role: action failure or bad endpoint → COMPUTER_START_FAILED and reason; unavailable/busy provider or container preserves 770 codes (L3). No stale connection. Manager reports ready workspace and selected shared paths, desktop or paired node; application receives temporary ready/removed. Kept failure returns stopped plus reason. A superseded kept generation reports COMPUTER_START_INTERRUPTED.
- R4 at DS-005 SharedFolders removal: notify manager to drop forgotten names. New uses never see removed entries; existing running computers keep old grants until closure. Return NOT_LISTED (ask user), INVALID, AMBIGUOUS or PENDING with 808 guidance, never silently share. Cancel closes nothing. Confirmation names affected computers, temporary loss and kept rebuild effects per DEC-038. R5 at DS-003: provider stopping releases endpoint and ends kept starts; successful removal notification is separate. At DS-006 first kept node ready, app takes control via existing owner bridge; address changes update existing identity.

### Bounded local spines

- **DS-004**, package at DS-001/002/007/008. One linux-x64 host probe and one rendering rule below. Run before downloads and required boots (including changed-list and maintenance, recheck after lengthy staging), and stopped status, not merely when initial state says Stopped. No change to a healthy running instance for seat loss alone. Keep `ctx.shortDir` real-path socket checks before install/start: max of Lima longest and Docker socket byte lengths must be <108 Linux, <104 Mac (I:237–252); include symlink and non-ASCII cases. Keep node status/stop bounds; never wait behind slow credentials or image pulls.
- **L-start**, package at DS-002: queued start → validate all triples, platform/socket and C-D, inspect state. `path` real absolute source from core; target absolute, normalized non-root strictly below `/host/r/` or `/host/w/`, no parent segment, not a bare prefix; reject malformed/missing values. Use 808 validation, never reconstruct permissions or substitute host location. The core rule forbids a host root or a bare export prefix; there is no alias or top-level export mode. Require core-generated path/access agreement end-to-end. Use CR-6 comparison against running configuration (all applied triples, not requested paths alone). Only proven same may return without boot after Docker wait. Different or uncertain → stop old VM, confirm stopped, run DS-004 before boot, write new `lima.yaml` **while stopped** with installed image and exact list, start c, wait for Docker. Absent → not set up. Non-running partial instance → use bounded stop before rewrite. On failure no endpoint and no new applied state. Check cancellation after awaits, before boot and before returning. Do not treat a pending **UI edit** as a package start: 808 decides when to call; no forced closures on Later.
- **L-stop**, package at DS-003: one queue per loaded part; stop action cancels start, joins lifecycle stop on cancellation. Lifecycle stop interrupts rather than waits behind actions (I:119–124,395–413,463ff,630–685), bounded list 400 ms, graceful up to 3 s then force ~1.4 s, direct force if in flight, within core 5 s; measure whole path. Ordinary action uses existing longer bounds. Do not leave an in-flight install/start to restart after lifecycle shutdown. No widened timeout.
- **L-kept**, manager at DS-006/003 (M C-B/DS-008…014): create stopped; four kept and four running limits separately. Previous start settles before next Docker call; generation + starting checked before/after each, stop/delete invalidate, interrupted late start stops its own container. Reuse existing container via docker start only for matching image, applied folders/access/environment and available ports. Else prepare image, mark applied null, remove container without deleting named volumes, record new applied spec per M, recreate with same volumes, update ports/peer address as necessary. System installs can reset on rebuild; never treat it as VM replacement. Temporary ownership remains per run (application agents cannot use kept); 30 min idle removes temporary, stops kept. Node start sweep stops VM, clears temporaries and finished deletions, resets kept to stopped, retains their peers. First engine connection removes only this host's unkept labelled containers then volumes (including orphan volumes); remove individually, no prune. Delete while stopped/off removes record and peer without boot, leftovers next start. Failed extension Remove does not fire forgetting.
- **L-update**, package at DS-007: inspect C-D after DS-004. Only incomplete fresh setup may clear unfinished artifacts; keep valid VM across equal pins, all changes and failures. Select differing **program** hashes first, deduplicate identical verified physical files by name and digest second (conflict refuses); fresh uses all four logical inputs. Program-only changes do not fetch candidate image. Verify SHA before use, including local download overrides. Retain installed image even when no longer a candidate, preserve prior files through failure. Equal or image-only: no replacement or new image fetch. Stopped VM required for host changes. Unpack changed Lima/CLI under `lima.new` / `docker.new` and rename into place per 808 (CLI member `docker/docker` alone, leave config alone). Replace same-filesystem staged directories using 808's replacement sequence, **not** assuming a rename overwrites a nonempty directory. Keep usable binaries or a safe retry on interrupted swap.
- Changed engine: check host, boot **same** disk for maintenance without exposing stale folder grants (no computers or endpoint; use empty exports for maintenance), copy verified archive, guest `systemctl stop docker` → unpack into `/usr/local/bin` → `systemctl start docker` → wait for private Docker → stop VM → publish C-D last, preserving installed image. No guest provisioning/reset. Next user boot uses fresh C-C. On error surface failed step, stop maintenance VM, clear only temporary staging, keep data and old stamp before commit. No catch into fresh setup. A retry applies outstanding changes. If package swap fails **after** C-D, old part may be not ready; no claim that binary rollback occurred. Retry verified Update to reconcile, never delete VM. Verify this boundary and maintenance exports against actual 808; route any required difference before proceeding.

### The host check's steps (DS-004; AR27-001)

`hostCheck` owns every text below; the package exports the table as `HOST_STEPS`. The texts are English, as all of the part's messages are (770 `TEXT`).

**Facts, in a fixed order** (from the host probe):
1. KVM: `absent` (no `/dev/kvm`), `denied` (`/dev/kvm` cannot be opened read-write), or `ok`.
2. QEMU: `missing` (`qemu-system-x86_64` or `qemu-img` not found on `TOOL_PATH`, the PATH `limactl` gets, I:103,413), `old` (`qemu-system-x86_64 --version` below 6.2), or `ok`.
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

**Examples** (assert all six in package tests):

1. Ubuntu with no QEMU: "The Computer Engine needs QEMU (qemu-system-x86_64 and qemu-img in /usr/bin). Run: sudo apt install --no-install-recommends qemu-system-x86 qemu-utils, and Install again."
2. A Debian server with no QEMU, no ssh and no seat ACL: "The Computer Engine needs access to /dev/kvm, QEMU (qemu-system-x86_64 and qemu-img in /usr/bin) and the OpenSSH client (ssh). Run: sudo apt install --no-install-recommends qemu-system-x86 qemu-utils openssh-client && sudo usermod -aG kvm $USER, then log out and back in, and Install again."
3. Ubuntu 20.04 (QEMU 4.2.1) with no seat ACL: "The Computer Engine needs access to /dev/kvm and QEMU 6.2 or newer (this computer has 4.2.1). Update to a release of your distribution with QEMU 6.2 or newer (for example Ubuntu 22.04, Debian 12 or Fedora 36); then run: sudo usermod -aG kvm $USER, then log out and back in, and Install again."
4. Fedora with virtualization off and no QEMU: "The Computer Engine needs hardware virtualization (/dev/kvm is missing) and QEMU (qemu-system-x86_64 and qemu-img in /usr/bin). Turn on virtualization (Intel VT-x or AMD-V) in this computer's firmware settings; then run: sudo dnf install qemu-system-x86-core qemu-img, and Install again."
5. Another distribution with no QEMU and no ssh: "The Computer Engine needs QEMU (qemu-system-x86_64 and qemu-img in /usr/bin) and the OpenSSH client (ssh). Install QEMU (qemu-system-x86_64 and qemu-img) and the OpenSSH client with your distribution's packages, and Install again."
6. Arch with only ssh missing: "The Computer Engine needs the OpenSSH client (ssh). Run: sudo pacman -S openssh, and Install again."



## Ownership map and boundaries

Now → after is relative to IR-001. Cross-system rows refer to unchanged 808 owners by M identifiers (do not duplicate their algorithms).

| Owner (evidence) | Decides | Holds or writes | Creates | Starts | Publishes to | Used by | Does not own |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ExtensionManager / server part host (L1) | signed stage, unload, success | operation, installed package, load counter | fresh module context | install/status/stop | lifecycle listeners, card | 001/003/007/008 | guest data (part) |
| Extension part (L2/3) | four-hash reset → C-D install/update; any-running → CR-6; host/boot check | private dirs, binaries, image, VM YAML, stamp, action queue | VM c and private CLI endpoint | downloads, Lima, bounded waits | progress, errors, status, endpoint to core | 001…004/007/008 | listing, bind policy or keep set |
| SharedFolders (M C-A/C-C) | roots → user's allowed list, rechecks, VM targets | list, mutation tail | default folder | disk checks | view, triples, removals | 002/005 | boot or container lifecycle |
| ComputerManager (L3, M C-B) | temporary-only → owner/access, lifecycle, generation, keep IDs | records, start generations | computer IDs and workspaces | readiness, pairing, idle sweep | tools, app and panel | 002/003/005/006 | VM state or folder permission |
| ComputerEngine (W computer-engine.ts:44–117, M DS-002) | epoch, connection, selective leftovers | queue, connection and applied grants | connection epoch | role actions and cleanup | ready/refusal to manager, applied to list | 002/003/005/006 | user list or VM implementation |
| ComputerEngineRole (W :68–105) | provider availability and result validation | existing manager dependency | typed refusal | provider call | engine | 002/003 | hardware or stored data |
| ComputerDocker (M C-I/DS-008) | execution on supplied endpoint | connection | labelled containers and volumes from spec | CLI/stream | engine and manager | 002/006 | whose objects to keep |
| 808 UI (M DS-005…012, flow parts 3/5/7) | interaction/confirmation | view and controlled node entry via app | owner request | refresh, screen | owner; iframe reports height | 001/005…008 | folder admissibility or host check |

Numeric DS references here omit the DS- prefix. Off-spine: platform pins/build table, TEXT/HOST_STEPS, socket layout, hash/download/unpack, timeouts and logging all serve package lifecycle (I:32–252,371–555); do not move decisions to messages, UI or tests. Limit work to ≤12 exports, three program comparisons, only changed downloads and labelled leftovers of this host. No global user-data walk or new cache.

### Ownership overlap check and reuse

1. L1–L4 searches: one permission and target owner (M:251–266 vs I:358–364): core derives, package validates and refuses, never falls back. One boot policy (I:378–382/598/625/660) shared by setup, update, status and start. One C-D comparison; stop using I:383–387 four-way equality. Same Docker bytes at I:56–74 → one verified fetch, two required readers at :569/581. Only manager supplies keep IDs. No new state owner.
2. Rechecked separate concerns: M:251–266 decides user access vs I:302–318 translates transport (changing cache touches only transport); W engine:44–58 records successful core connection vs I:651–672 evaluates Running VM config after process restart (a failed provider stop needs only the latter check); W manager:302–329 determines retained records vs W extension-manager:152–171 determines successful removal (installer error handling need not change record identity); I:569 vs :581 host CLI layout can change without guest install. No new overlaps, unresolved identities or cycles.

### Dependency rules, interfaces and composition

- **Only changed runtime import surface:** package `computer-engine/server/index.mjs` → Node built-ins only (I:22–30 child_process, crypto, fs and fs/promises, os, path, stream and stream/promises, timers/promises). Host access via injected build/host and context (`createComputerEngine` I:371, default :689). No dependency on repository sources, siblings, global Docker, platform sniffing instead of ctx, or alternate composition.
- **Retain 808 graph** (M dependency/file mappings; W src/compositions/computer-composition.ts:1–62). Composition wires manager → SharedFolders, records, spec, pairing/readiness, engine and Docker; engine → folder contract, role, Docker and refusals; role → ExtensionManager action boundary. Extensions → server-part-host → dynamic validated package (runtime flow, not a static import); bridge contract owned by W docs/modules/extensions.md sections 2/4/5. Linux adds **no** core production imports, hooks, callbacks, registries or endpoints. No Linux-specific permissions in UI, route directly to Docker, core importing package, role reading stamp or direct consumer of the VM's YAML. Narrow plugin role carries JSON and validates endpoint; no mixed identity selector.
- Existing hidden dependencies: tools obtain typed ComputerManager via `computer-process-binding.ts:3–16`, composed before serving, throws when unbound; no call back into tool registry. Plugin import chosen by verified package at load and checked before invocation (L1); missing methods fail loudly. No reverse sequence. Test suites → helpers/test-engine and test-owned package (L4); helper/shims never providers in production. Review real import graph against landing and diff; no new cycle or bypass.


## File responsibility, structural choices and change inventory

**One deliberate exception** (Principle 15 / 500 effective lines). Keep the engine lifecycle self-contained. L1, extension contract **section 2** (`extensions.md:59`), packer :39–42 and part host :106–123: siblings would not ship and would not share the fresh-load identity. No bundler, loader modification, split lifecycle or second platform implementation. Linux combined review ceiling **740 nonempty lines** in `computer-engine/server/index.mjs` only: 808 SR-019 limit 580 + measured old Linux increment 160 (491 → 651 by `awk 'NF{n++}END{print n}'`). This is an upper bound, not an actual merged count or additive waiver for future work. Keep named sections for platform pins, host check, layout and transport, stamp/setup/update, queue/start/stop/status and one lifecycle factory. Remove duplication first. Record actual base/final counts, changed-line signal and cohesion in handoff and review; excess or second responsibility returns for Design Impact. 808 FU-808-04 owns possible multi-file support. No change to general policy.

Draft → final: rejected a second Linux engine, a second mount mapper, bundled QEMU and new storage helpers. The tight immutable build descriptor, existing loader and release shape suffice. All paths relative to their repositories. Keep means retain **landed 808**, not checkout ours. M's own change inventory defines its internal unchanged files.

| File / group | Action and authority after rebase |
| --- | --- |
| extensions `computer-engine/server/index.mjs` | Modify. Preserve M and CR-6; integrate I:32–99 platform descriptors. linux-x64 Lima 2.3.1 Linux-x86_64, Ubuntu 26.04 amd64 20261129, Docker 29.10.2 linux-x86_64 both logical roles (exact HTTPS and checksums I:56–74). QEMU x86_64 legacyBIOS SeaBIOS, 9p mmap, socket 108, DS-004. Preserve 808 Mac pins, vz/aarch64/virtiofs, 104, no Linux check. Keep CPU/memory, disk and private HOME/LIMA_HOME per setup; no daemon on host. |
| `computer-engine/extension.json`, `README.md` | Modify. Add only linux-x64 alongside darwin-arm64. Keep 808 product language, notices, actual image costs and accepted descriptions, not IR-001 “agents only”. Mention ~0.90 GiB Linux engine plus images, disk and one named step. Example suffix en “On Mac no administrator password is needed. On Linux you need QEMU and KVM. Install shows what’s missing and how to add it.” zh-CN “在 Mac 上无需管理员密码。在 Linux 上需要 QEMU 和 KVM。安装时会说明缺少什么以及如何补齐。” Name distribution ownership; Remove does not uninstall it. |
| `computer-engine/ui/index.html`; packer; catalog | Keep 808 page including resize, status semantics and component licences. Verify listing; never publish or bump 1.0.0 here. |
| `tests/computer-engine.test.mjs` | Modify both builds' cases, including all expectations below. |
| W `src/compositions/computer-composition.ts`; `src/computers/{computer-manager,computer-engine,computer-engine-role,computer-docker,computer-folders,computer-folder-refusals,computer-container-spec,shared-folders,computer-records-store,computer-pairing,computer-process-binding}.ts`; `src/extensions/{services/extension-manager,server-parts/server-part-host}.ts`; 808 routes, views, desktop and app flows | Keep 808; see L1/3 and M named owners. Compare actual landed names and contracts; report policy gaps to 808, do not implement a Linux-only fix. |
| W `docs/modules/{computers,extensions}.md` | Modify Linux setup, limits, lifecycle, C-2 and in-place update notes; no root or disposable VM text. Keep 808 glossary and approved managed-computer behavior. |
| W `tests/e2e/computers/computer-engine-live.e2e.test.ts` (CEL) | Modify per L4 and table. Take 808 status, records under computer-lists, actual user list setup, VM-path checks. Distinguish temporary disappearance from stopped kept records in CEL-06/07/12/13; preserve stop-race coverage. |
| W `tests/e2e/computers/{plain-computer-live,computer-live,computer-desktop-live,remove-docker-desktop-computers-live,sandboxes-migration-live}.e2e.test.ts` (PLC/CMP/DSK/RDC/SMG) and `tests/e2e/applications/application-computers-live.e2e.test.ts` (CFA) | Modify gates and instructions for Linux x64 and Mac arm64 only, retain live/provider gates. Preserve 808 checked list/manager wiring, image and memory mappings, caller ownership; no broad path fixtures. Check every helper and applicable refusal, not just collection. |
| W `tests/e2e/computers/helpers/test-engine-host.mjs` and `test-engine.ts` | Modify first for platform socket/path usage and final 808 inputs including triples; keep 808 endpoint shims in second, adapt fixtures only if required. Test-only role stand-ins do not prove package behavior. Preserve 808 engine, manager and role units, extension manager, UI and any new managed-computer suites; inventory again on landing. |
| Further evidence | API/E2E owns durable gated keyless case (DEC-010/API-13) under W tests/e2e/computers plus any necessary dedicated parity cases there, with test-code review. Old ticket probes and logs remain historical, not executable instructions. |

**AR27-002 trace: CEL pre-IR line anchors** (locate by behavior after 808; Linux extends, never restores old assertions).

| Lines (at `a8d348cd22`) | What it is | 808 (layout, both OS) | This ticket (Linux) |
| --- | --- | --- | --- |
| `:21`, `:594`, `:624-626` | CEL-03 old roots and VM expectations | 808 listed folders, VM paths, separate computer choices | compare every real 9p target, mode and denied write; extend to SR-023 four exports and other required fixtures |
| `:49-55` | the gate's header: "on macOS", "Apple silicon", "PINS", "65 bytes (a clone under /private/tmp)" | — | "on macOS (Apple silicon) or Linux x86_64"; "the package's pinned files" instead of `PINS`; the data root's limit per OS: 65 bytes on macOS, 69 on Linux (the socket limits 104 and 108 minus the same 39 bytes); example clone roots `/private/tmp` (macOS) and a short folder of the tester's choice (Linux) |
| `:19`, `:558`, `:796`, `:868` | nothing in the node's `~/.lima` or `~/Library/Caches/lima` | — | Lima's cache folder per OS: `Library/Caches/lima` on macOS, `.cache/lima` on Linux |
| `:103-104`, `:297` | gates `ON_MAC`, `arm64` | — | a supported set `{darwin-arm64, linux-x64}` from `process.platform`/`process.arch`; CEL-01 runs on macOS and Linux |
| `:336` | another platform for the refusal case | — | one outside the supported set, `win32-x64`, on every OS |
| `:404-405` | `virtualMachineCount`: `com.apple.Virtualization.VirtualMachine` processes | — | on Linux, `qemu-system-x86_64` processes whose command line names this node's machine folder |
| `:407-410` | machine logs `serialv.log` | — | Linux: `serial.log` (QEMU's console) |
| `:477` | `expect(platform).toBe("darwin-arm64")` | — | the platform is in the supported set |
| `:479-484`, `:500` | R-F disk under `/Volumes` | keep Mac test disk and checked list setup | Linux must use a test-owned folder on an approved second disk, record device/mount evidence and exact cleanup. `os.tmpdir()` alone proves neither another disk nor HDD compliance; no substitution. |
| `:568` | data root ≤ 65 bytes | — | the limit per OS (65 / 69) |
| `:570` | listed `vmType: "vz"` | — | the platform's type: `vz` / `qemu` |
| `:585` | `findmnt -t virtiofs` | — | the platform's mount type: `virtiofs` / `9p` |
| `:616`, `:636` | evidence key `ownedByMacUser` | — | renamed `ownedByNodeUser` (same check, both OS) |

## Legacy removal policy, decommission and backward-compatibility rejection log

- Reject fallback pair input, old roots, default host-path targets, implicit read-only binds, stale Running shortcut, old status, old store reads, sweeps of every container, and any deletion on changed pin. Replace at L1–L4 readers with the owners above; keep intentional cleanup only for fresh incomplete setup or confirmed removal.
- Reject four-hash comparator, unconditional all-file downloads and candidate-only prune. One current C-D, no schema numbers, no dual reads. Keep single version of all shared flows; no compatibility wrapper, dependency on pre-808 packages, dormant ARM pin or test-only production switch.
- Replace superseded tests (E :152,213–235,392,480–495; W L4), retain incomplete install tests (:171–194), progress, cancellation and access-loss coverage. No independently unreachable source established in inspected delta. Recheck landed references, dynamic exports, packer inputs, imports and unused symbols after integration; remove dead touched code and tests, not externally consumed entrypoints.

## Change and verification sequence — HOLD, not permission to run

1. Fresh independent review of **this design**, including L-start, L-update, size and continuity. Wait for PTM-confirmed 808 landing SHAs **both** workspace personal and extensions main. Do not infer readiness from local docs, branch tips, d2bf61e or fd8519f495. Prior passes and DEC-010 do not permit any old-contract build, test, probe or rerun.
2. Once authorized, preserve isolated branches and evidence, fetch and verify both landing ancestries, rebase both (workspace onto personal; extensions onto main). Record both bases and final trees. Resolve on 808 behavior first, replay platform-only delta; reconcile 808 review fixes, changed tests, M C-C/D, CR-6 and physical update/recovery against source. Reopen review on substantive difference. No integrated checks until both rebases, renewed review and reconciled code. Do not run even CEL-01 or keyless against old bits.
3. Implementation self-checks then independent code review and API/E2E validation per routing. Apply TESTING.md and after-rebase impact inventory to incoming, own and crossing changes; previous Linux evidence not approval. Fresh HDD-only install with frozen lockfile for affected gates per DESIGN rule 12. W `package.json:15–22` prepare:source owns prepare:shared (autobyteus-ts, application-sdk-contracts, application-backend-sdk) plus generated Prisma client; verify gate-owned preparation from clean, no prebuilt SDK dist. No build-step/release-gate change intended. Recheck package, changed compile/typecheck surfaces including web if affected, test collection and affected gated cases. Do not infer a pass from skip or stand-in.
4. **Extension units:** manifest/build agreement, licences, checksums, private CLI member only, arch/YAML/BIOS/cache, exact target validation including relative, prefix-only, traversal, normalization and old pairs, Mac parity, socket limits. DS-004 examples 1–6, denied alone, absent, QEMU 6.1 vs 6.2, unreadable version and 1 s probe, Mint/Manjaro/RHEL/unknown, lost access when stopped vs unchanged Running, changed Running and update boot; no download or boot after denial. Cover C-D missing image, absent VM, fresh failure, equal, image-only, Lima/CLI/engine changes alone and shared, distinct staged actions but one download, retained old image in YAML/prune; fail at download, rename, guest stop/unpack/start/readiness, shutdown, stamp or package swap. Verify actual state, no VM deletion, no false success, actionable card and retry. Observe late cancellation and no orphan endpoint.
5. **Real Linux:** isolated signed test catalog + matching built server and extension; AC-001…007/009…013, QR-001…004 and **every row of requirements section “Exact 808:AC-012”**. Record package/core SHAs, mount inventories from VM and both containers, real reads, negative sentinels (test data only), remount attempt then write, UID and monotonic host add/change timings. Distinguish exact mounts from empty directories; exercise 2/12 shares, spaced paths and A→B→A, access changes both ways on first boot, same and changed Running lists plus forced interruption. Include denied aliases at add/use, protected names anywhere, never-list, absent/pending/ambiguous, access restrictions, overlap and 11th refusal, immediate default folder contents and container-vs-VM enforcement. Use non-home additions for 808 AC-004/005; do not omit invariant exports. AC-001 needs each location and a genuine second disk. Only safe test-owned HDD-backed paths; isolated approved mount views with actual absolute names and device proof if available. If absent seek evidence decision, **no** host mounts, sudo, SSD, tmpfs-as-disk, synthetic replacement or waived row.
6. **Persistence and timing:** both kept kinds, temporary and foreign/unlabelled controls; inspect labels and identities, markers in workspace, profile/login, home and node state. Observe actual PID/socket cessation on idle, quit under 5 s after write, Off, interrupted start, restart, sweep, stop vs Remove failure/success and Delete while Off. Investigate API-06 timing via CEL-04/05/12, not log inference. With two approved real Linux test packages (older verified program versions → current), prove user-triggered DS-015 in kept QEMU VM including actual systemctl stop/unpack/start, changed CLI and guest versions, same VM identity/disk, retained desktop image ID, volumes and markers on next use. Test image-only/no-op separately. Use existing changed-version test catalog seam, no production version bump. If no safe older artifact or disk budget, keep open. Verify UI in changed isolated app, both locales, real height, consent, error steps and stopped status.
7. CEL incl. all cancellation paths, PLC, CMP, DSK, CFA, RDC, SMG and affected 808 suites. Preserve command limits, screen View/Control, Chromium, relay, package import and owner refusals. DEC-010 after gates: mandatory gated test-owned amd64 node from this worktree, actual VM pairing + relay with scripted upstream, destroy and verify cleanup. Not real-provider proof. If founder provisions vault, run CMP and DSK-06/07 as written with live gates, `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` and `pnpm test-vault status`; otherwise name gap, never read keys from env or .env, files or logs.
8. Test-owned node, private VM and temp HOME only, Node 22, clean environment, HDD under `/home/ryan-ai/hdd_drive/ab27/` (DEC-011 short test clone `/home/ryan-ai/hdd_drive/w` only if still free and dedicated), ≤25 GiB peak, check load/space first, one heavy run at a time. Never use founder desktop 29695, docker-8001/8002, user data, host Docker or borrowed sockets. Exact process/path cleanup and report, no system changes. Preserve evidence and report unmet AC, required divergence, **any /host/r or /host/w refusal or different Docker swap immediately** as Design Impact through PTM to 808 SD. No silent workaround.
9. **Mac delta for PTM:** common part now uses platform selection, changed-file dedup, host CLI-only extraction and OS-neutral socket error; keep Mac pins, 104, vz and 808 role/stamp/queue/resize. Shared localized description and live suite gates change. Mac PTM to arrange final package Install, CEL-03/CMP and required Mac checks with founder's word. No merge or release without founder, 808 and Mac checks; notify PTM before either merge. Release coordination 801: app reading v3 → single 1.0.0 package → catalog.

## Design walk

| UC / check | Design result (not test evidence) |
| --- | --- |
| 001/002 | Fixed: DS-001 → DS-004 before download and boot, R1/R2 explain failure, three downloads but separate stamp keys. |
| 003/006 | Pass: application/agent → manager → role; absent/container refuse; both kinds via DS-002/R3, agent temporary paired only. |
| 004/007 | Fixed: DS-005 consent → DS-002 revalidation, CR-6 changed Running and seat check. R4 prevents removed, refused or pending new uses. Four exports not three. |
| 005 | Fixed: DS-003/R5 distinguishes release and successful forgetting; lifecycle cancels and late endpoint rejected. |
| 008 | Pass: DS-006 → L-kept, stop instead of loss, generation cancels, peer and host-labelled orphan boundaries explicit, workspace retained. |
| 009 | Fixed: DS-007/L-update pins vs image, CLI/guest dual use, failure before/after package swap. No VM reset. |
| Area | Two ownership passes settled; imports, plugin and notification paths and removals mapped. Compare landing before work; exact fixture availability, QEMU behavior and combined line count remain unverified. |

## Change scope

UC-001…009 as above, x64 only: platform package, lifecycle integration, translated card text, docs, Linux checks. Derived consumers: status, YAML, installed cache, applied list and binds, views, sweep sets and suite fixtures use current owners. Do not change Mac policy, account/peer model, public Docker scripts, project rule files, release tooling, host, or 808's core behavior. FU-27-01 duplicate Install again text stays with upstream composition; no new local follow-up. DEC-006 separate.

## Task size and architectural risk

- `task_size=Medium`: one existing server part + manifest, shared test adaptation, real coverage and docs. Mac's broad list, UI, node and persistence implementation is a dependency, **not** a Linux rewrite. Payload volume is not structural size.
- `architectural_risk=High`: VM isolation and writable grants, shared contract, queue cancellation, irreversible data-loss potential, update across two owners and deployment surface. No Linux runtime proof yet.
- Re-review trigger: incompatible landing, required contract or policy change, excess size, unsafe fixture needing changed acceptance, data loss/rollback gap, inability to meet boot/stop or isolation requirements. Do not continue a dependent path on old approval.
