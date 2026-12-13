# API/E2E execution coverage report — autobyteus-27 / Mac -800

## Round and routing classification

Reopened round 1, 2026-12-13 UTC. [Investigation and rebase rerun plan](api-e2e-coverage-investigation.md) API-12 · [progress](api-e2e-test-progress.md) · [execution gate](handoff-execution-gate.md). CRR-003, Reviewed, Medium / High; on Pass proportional test-code review Required. No completed API-REV yet. Earlier cases and scores at d65455b311 concern the old contract only; no approval carried. [Implementation evidence](implementation-handoff.md) reused by check ID. New evidence folder: /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API-linux/. No release authority.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

## Tested builds and environments

| Env | Code | Host and settings |
| --- | --- | --- |
| W/E | W af68dbbd48 on personal 631ac539d6, execution documents through 6d1915f83e. E 93885237a9 on corrected 331725ecd9 | Linux x86_64. Keyless isolation only. No host Docker, credentials, data, services, elevations or system changes. |

## Cases

| ID | UC / AC | Surface | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-12 | all | rebase impact | git diff --stat 257da7a922 HEAD (excluding tickets); E 9b8450be79 93885237a9 | W/E | Pass | API-12-impact.txt | extensions.md only; E two files | No pre-808 reuse. |
| API-01 | 001…009, AC-001,003…007,009…012 | part | Reused IMP-08 E01 | — | Pass | see IR-002 | # pass 75 | No change to server part, synthetic CLI only. IMP-10 supersedes descriptor. |
| API-02 | 003…009, AC-003…007,010…013 | server and components | Reused IMP-07 W08…12 | — | Pass | see IR-002 | 163 and 14 passed | Unchanged approvals, scoped facts/controls and simulated path eligibility only. |
| API-03a | all | repo gates | Reused IMP-07 W01…05,W07 | — | Pass | see IR-002 | no reciprocal pair; web 85 at baseline | Before new test changes; no new install. |
| API-07a | 001,005 AC-009,013 | listing | Reused IMP-10 E04,05 | — | Pass | see IR-003 | 2 passed; 129545aa…9440f; macCEL02, enRemoval, zhRemoval true | Exact E SHA. |
| API-03b | all | server typecheck | Reused IMP-06 W06b and W06base | — | Fail | see IR-002 | TS2307 frontend SDK; 848 test-file errors in 275 files at baseline | Pre-existing FU-27-02 Mac -822 remains open; no waiver, unaffected checks only. |
| API-07b | 001 AC-009, QR-002 | pin provenance | sha256sum --check on Linux descriptors, wc -c, inspect package notices and v4 readers | W/E | Pass | API-07b-pins.txt | 3 OK, 963742513 total | 808 report IMP-70: released beta.6…8 reject v4 before Install; final role/contract unchanged, compare IMP-10. |
| API-03c | 001…009 | build for live node | ab27/api/bin/clean pnpm -C autobyteus-server-ts build | W archive 6d1915f83e, Node 22.23.2 | Pass | API-03c-build.txt, API-16-preflight.txt | Sanitized built-module/bootstrap smoke passed without DATABASE_URL. | Recreated missing live build in exclusive ab27/w with existing dependencies; not fresh-install or a typecheck. |
| API-07c | 001,006 AC-006,009 | contract | clean node --input-type=module - E; assert checkDescription and readExtensionDescription on final and v3 copy; isSupportedContractVersion(5) | W/E | Pass | API-07c-reader.txt | PASS actual v4 | Matches 808 IMP-70 contract. |
| API-04 | 006 AC-006 | built isolated node, signed stand-ins | RUN_COMPUTER_ENGINE_LIVE_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts -t CEL-01 --no-watch --bail=1 | W + path/platform test edits | Pass | API-04-CEL-01.txt | 7 steps, linux-x64, hostDockerCalls: [], records 0 | No package; 12 skipped not results. No VM. |

## Validation confidence — post-repository checkpoint before first VM

Initial partial scope after API-01…04 and 07, before remaining fixture and gate deltas. Requirement proof 30% (most AC need VM); changed-boundary directness 40% (scripted failures and v4 reader but no KVM execution); integration realism 25% (real isolated node and refusals, no guest); environment 50% (verified cache, paths, build, no guest yet); failure/lifecycle 45% (recovery scripts, no real reuse); user surface 25% (listing and mocks, no rendered card); durable regression quality 45% (Linux coverage not yet proven). Equal mean 37.1%. No Pass. Broader validation **Required**: real live API, filesystem, guest, process, pairing and isolated changed app. No critical VM or UI proof from scripts. Case rows continue below.

| ID | UC / AC | Surface | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-15a | 001,002,005,007…009 AC-013 | isolated Electron | inspect TESTING.md, docs/isolated-app-instances.md, build:electron:linux and prepare-server.sh; locate dedicated virtual display | W | Not Tested | API-15-prerequisites.txt | line 161 frozen install; no Xvfb/Weston | No fresh install or founder display allowed; requesting renderer proof route. |
| API-13a | 003,008,009 AC-002,011,012 | server package prerequisite | inspect TESTING.md:477–490,522–530 and Dockerfile.monorepo | W | Not Tested | API-15-prerequisites.txt | line 32 frozen install in builder | Need explicit guest-build scope decision. Not authorization for a host install. |
| API-11 (first) | AC-001,003,007; 808:AC-012 | signed catalog, real KVM | API-16-supervisor.txt line 3, SKL-L1 | W 83ff948238 E 93885237a9 | Blocked | API-11-first-start.txt, API-11-paths.txt, API-11-stop.txt | 05:22:06 UTC network-online unit failed during install, supervisor exit 90 | No Install result, no pair, no swap. Isolated tree removed, original 963,764,224 B remained. SR-018 DEC-019 one retry. |
| API-11 (DEC-019) | AC-001,003,007; 808:AC-012 | fresh signed catalog to KVM on second disk | API-11b-supervisor.txt line 2 SKL-L1,L2 only | W 83ff948238 E 93885237a9 | Blocked | API-11b-preflight.txt, API-11b-paths.txt, API-11b-first-start.txt, API-11b-watch.txt, API-11b-stop.txt | matching guest NIC rename busy at guest 12.841152 s, wait-online failed again at 06:13:02.175 UTC | Immediate STOP. No Install return, no SSH readiness confirmation, neither paired check, no swap. No cause assigned or timeout inference. Exact teardown complete. |

## Paused handoff — 2026-12-13, after DEC-019

**Blocked, Design Impact (Linux Solution Designer).** The designer identified a setting in pinned Lima's Ubuntu 26.04 template missing from the custom YAML. The [sanitized watch](evidence/API-linux/API-11b-watch.txt) establishes NIC identity, the busy rename warning and the failed unit, not why the unit failed. [DEC-019](handoff-evidence-sr018.md) was consumed, not waived. Neither attempt returned an observed Install result. AC-001,003,007 and 808:AC-012 remain **Not Proven**. No paired starts, guest swap or upgrade proof. No entitlement to ignore a failed unit or timeout. Other planned tests remain paused pending revised design, implementation and a reviewed source handoff. SR-017 renderer/keyless limits and SR-018 conditional later node-image method are not results. No final score, completed API revision, release authority or test-review request.

[First teardown](evidence/API-linux/API-11-stop.txt) · [Retry teardown](evidence/API-linux/API-11b-stop.txt). No known jobs or disposable resources left. Both checks returned to 963,764,224 pre-existing bytes. Measured retry peak 5,130,203,136 B; upstream recorded peak 10,625,433,600 B. Retry maximum swap growth 0 B. Carry **75/240 active minutes** (74 through report + 1 for evidence handoff), before any subsequent team use. No new VM, trial or cause investigation.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

## CRR-004 resumed checkpoint · DEC-020/021

Source Pass only: W 8e3612b0ed68969c482b7d48e51ca4ad55d61825 / E 92ba78f9c1dff018d72c59878776ee9d3b5502fd, ARCH-REV-006 IR-004, 108 active min charged before this work. Previous two interrupted Install attempts remain blocked on superseded code. No API-REV completed. Review of API-owned suites still required after success.

| ID | UC / AC | Surface | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-12 | DI-27-boot | change impact | git diff --name-only 83ff948238 HEAD -- ':!tickets'; review IR-004 E06–09 | W4, E4 | Pass | implementation-handoff.md and evidence/IR-004/IMP-12-engine.txt, IMP-13-pack-validate.txt | only W docs; shared guest param; 75 selected pass, four parser results | Reused API-01 scripted scope via E07 in place of old run; #25 old stop code only. W unchanged checks retain their original scope, not guest or UI evidence. |
| API-07a | AC-001,009 | reviewed E pack | API-11c-pack.txt inline Node script from E4 | Node 22.23.2 | Pass | API-11c-pack.txt | f0605f53…, server 0ebe3971…, 3 file matches | Different from reserialized test tar, verified separately. |
| API-11c L1 | AC-001, QR-003 | signed Install → KVM → guest Docker setup → stop | API-11c-supervisor.txt line 3; SKL-L1 | W4 + logging, E4 | Pass (Install only) | API-11c-{preflight,pack,paths,first-start,boot1,results}.txt | boot 952843, ready + stopped 136.604 s, zero residual engine or host Docker; extension create → provision 113.656 s | DEC-021 supplied seed true, guest ConditionResult no, exact unmet condition not captured; boot proof partial. |
| API-11c L2 | AC-003,007, 808:AC-012 | same VM, first create | same command SKL-L2 create ro | W4 + logging, E4 | Fail | API-11c-{boot2,results,stop}.txt | PID 953933 Lima running 30.927 s, COMPUTER_START_FAILED at 92.966 s: desktop image HEAD request failed, message ends at colon | No /host refusal or timeout text in marker. Origin unresolved. Running versions, grant counts, retention, swap and pair not proven; immediate supervisor STOP. |
| API-16 | QR-003, safety | observe and verify exact cleanup | DEC-020/021 supervised, no new probe | W4/E4 | Pass (teardown) | API-11c-stop.txt | both QEMUs and observer absent; no active owned listeners, mounts or sockets; 963,764,224 pre-existing B only | Owner notified on obtaining output, delayed vs automated stop. 130/240 charged. |

**Paused after DEC-020.** No new execution or diagnosis. [Evidence](evidence/API-linux/API-11c-stop.txt) distinguishes the two boots. No software acceptance or complete round result. The stopped setup and usable guest IPv4 do not prove a successful image retrieval or 808 paired grants.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
