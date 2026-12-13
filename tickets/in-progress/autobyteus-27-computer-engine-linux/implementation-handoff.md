# Implementation Handoff — autobyteus-27 / Mac -800 · Linux x64

**IR-002 · 2026-12-13 · Ready for independent source review, not for delivery.** The server build and focused checks succeeded except **server typecheck FAILED** on both ticket and base ([FU-27-02](follow-ups.md), Mac -822). Per Linux SD this does not block unaffected implementation or review. It is not waived. **No live result.** [SR-016 execution gate](handoff-execution-gate.md) governs all roles; no previous handoff authorizes a run.

## Upstream Artifact Package

- [Requirements](requirements-doc.md) SR-012 approved for Linux x64, [investigation](investigation-notes.md) L10–24, [solution history](solution-revision-record.md), [design](design-spec.md) SR-013, [architecture handoff](handoff-architecture-review.md). Independent [architecture review](design-review-report.md) and [round record](architecture-review-revision-record.md): ARCH-REV-005 Pass after ARCH-REV-004. AR27-004…006 resolved in design; SD corrected both AR27-007 citations in `769bf454d7`.
- Merged 808 [Linux handoff](../../done/autobyteus-808-share-any-folder/linux-handoff-note.md) and [design](../../done/autobyteus-808-share-any-folder/design-spec.md) SR-027, v4 C-C/D, C-J, CR-6, DS-015 and SR-025 marker. Actual stamp/download prerequisite is **Mac -792 Part A**, not -819. SR-014 held `d46741823d` (incomplete v4 read as 770). SD verified corrected main `331725ecd9`, [SR-015 receipt](evidence/P-792A/corrected-landing.md) 31/31. PTM cleared port and bounded checks, then clarified live limits in SR-016. Never restore the defective intermediate reader.
- [IR-001 comparison](ir-001-delta-for-808.md); historical IMP-01…06 at W `769bf454d7:tickets/in-progress/autobyteus-27-computer-engine-linux/implementation-handoff.md`. Pre-808 CRR-001 does not cover this result.

## Current Implementation Summary

Rework after landing 808, [IR-002](implementation-revision-record.md), SR-012…016 and ARCH-REV-004/005; triggers AR27-004…006 and the reconciled A1/A2 dependency. CRR, API-REV and DR: N/A this round. No new design finding. Review both diffs against the bases below. Ticket: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux`.

| Repository | Active branch and verified base | Result |
| --- | --- | --- |
| W `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux` | `design/autobyteus-27-computer-engine-linux`, personal `631ac539d605f14134c66cd90d0b150687379dfc` (808 code `e57ac88c86`) | SD retained six gates. `71f7cdc9c0` platform adapters, docs and units, `a3709b7187` exact 770 docs and evidence. 16 server files +198/−80 vs base; no W production changes. |
| E `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions` | `feat/autobyteus-27-computer-engine-linux`, main `331725ecd9e386cb82401c234de3f1ec026bae31` | `9b8450be79e47c868fa4099b100bf27521b61adb`, Linux x64 selective port onto corrected v4. Four files +856/−152. |

Skills main `a3a68369a0` verified by SD, unchanged. Both `backup/autobyteus-27-pre-808` refs (W `2e77051eda`, E `4230519`) are comparison material only. No replay. W untracked SDK dist directories and pending review documents are not implementation changes or validation inputs.

## Routing Classification

- **Confirmed** `task_size=Medium`, `architectural_risk=High` per design § Task size and architectural risk. One platform in the existing role, but update/restart, authority, disposal and data retention span the role, manager and VM. The shared lifecycle and Mac changes need review.
- Route: **Code Review**, then API/E2E after review gates. Direct-route lightweight review: N/A. No new design trigger. FU-27-02 is a separate shared gate issue; if it prevents producing the server, source verification or safe AC coverage, stop the dependent work and escalate to Linux SD as a prerequisite.

## Reviewed Behavior Implementation Trace

| UC | Outcome | Implemented path and current evidence |
| --- | --- | --- |
| 001 | Install on Linux x64 | W ExtensionManager → E install/prepare → checked files → setup without shares → stop → stamp. Scripted Linux three-file install, Mac four; real install pending. |
| 002 | Actionable prerequisite failure | E checkLinuxX64Host before transfer and required boots, or stopped status. DS-004 scripted distribution, KVM, QEMU/ssh and correct fresh/retained/start endings. No host changes. |
| 003 | Both computer kinds, guest Docker | W manager → ComputerEngineRole → E start/waitForDocker → private CLI and socket. Endpoint and role units; actual QEMU, containers, pairing and screens pending. |
| 004 | Only checked shares | W computer-folder-refusals → SharedFolders → C-C → E hostFoldersOf/vmYaml and W container spec. Units cover identities, triples and 9p mmap; no real isolation claim. |
| 005 | Stop / Off / Update / Remove | W manager/listeners preserve 808 lifetime rules. E aborts in-flight operations at lifecycle stop; requires stopped state before maintenance and stamp commit after boot. Scripted cancellations and publication failures; process cessation, timing and records pending. |
| 006 | Existing unavailable or unsupported refusals | W role, availability and manager unchanged; CEL-01 platform adapter. Packer rejects v3 role, manager/availability tests cover incompatible listings. Older released host comparison and live denial paths remain. |
| 007 | Reconcile grants on applicable start | CR-6: compare exact mount block; reuse identical Running, otherwise stop and verify, recheck host and apply YAML before boot. Scripted lost access, changed grants and cancelled start. Real consent and first-boot isolation pending. |
| 008 | Keep both kinds, state and control | W KeptComputers, records, sweeps and container binds retained. Focused state/ownership tests; real pairing, persistence, labelled/foreign cleanup still required. |
| 009 | In-place program update and retry | C-D reader → changedPrograms → unique files → atomic marker → placeProgram and/or guest engine step with no shares → readiness/stop → atomic final stamp. Scripted retry, archive, image, publication and failure cases only. Actual DS-015 transition and reload/card convergence pending. |

Scope Guardrail: **Yes**. No arm64 Linux (DEC-006/AC-008), W policy, frontend component, installer, release or catalog changes.

## Key Files Or Areas

E:

- `computer-engine/server/index.mjs`: immutable platform builds chosen by ctx.platform. Mac keeps vz/aarch64/virtiofs and 104 bytes. Linux QEMU/KVM x86_64, SeaBIOS, 9p mmap on **every** share, 108 bytes. Resolve socket paths before use. DS-004 checks access to KVM, QEMU ≥6.2 if readable, qemu-img and ssh; one distribution-specific user step, never executed by the host part.
- Same Lima 2.3.1, Ubuntu 26.04, Docker 29.10.2 version family. One checked Linux Docker archive supplies separate host CLI (only `docker/docker`) and guest placements; reject conflicting file identities. No fetch for unchanged programs, no new image for a retained machine. Existing start/stop queue and lifecycle cancellation now also register an active install for cancellation, not serialization behind an action.
- `computer-engine/extension.json` and `README.md`: v4, 1.0.0, linux-x64 and darwin-arm64; costs, host needs, distribution ownership and recovery. No change to packer, licences, page or version.
- `tests/computer-engine.test.mjs`: scripted host, local archives, fake Lima and Docker; Linux uses the isolated os.tmpdir() rather than the old literal /tmp. No real guest command.

Relative to W `autobyteus-server-ts/`:

- `docs/modules/{computers,extensions}.md`: Linux prerequisites and limits, exact grants, 9p mmap, unchanged-running vs required boot, offline install and retained-machine update.
- `tests/unit/computers/{computer-folder-refusals,shared-folders}.test.ts`: use the actual OS policy for temporary directories (Darwin excludes /home). Simulated directory identities cover Linux never-list, aliases versus distinct devices, protected names, /opt and /tmp Read only, /mnt and /media eligibility, outside-home scratch, hidden and Applications exclusions and Mac roots. Existing list case checks Read → Read, write → Read mount points. No system fixtures.
- `tests/e2e/computers/helpers/engine-test-platform.ts`: one test-owned darwin-arm64/linux-x64 selector. `test-engine.ts` refuses unsupported or unarmed endpoints before Docker config creation. PLC, CMP, DSK, RDC, SMG and applications CFA keep their explicit live, image and applicable provider gates. DSK checks the pair before its hoisted setup. `test-engine-host.mjs`: instructions only; v4 triples unchanged.
- `helpers/engine-test-node.ts`: Linux QEMU count scoped to executable and this machine folder; Mac vz count retained. Select serial log and 9p/virtiofs; parse escaped mount targets and access, surface observation failures. CEL shares that reader with SKL and selects the node-home Lima cache. CEL-01 uses win32-x64 for the other-platform offer. **CEL-02…13 and SKL remain Mac-gated**: the platform-specific fixtures and assertions are inseparable. See below.

## Important Assumptions and Known Risks

- Only mechanical W harness edits. API/E2E owns intertwined fixture, scenario and assertion work, all E2E execution and acceptance evidence. The unit results do not prove QEMU mounts, version transition, process cleanup, real access, timing or UI.
- Escalate unmet AC, changed ownership, unsafe coverage, **any /host/r or /host/w refusal or different in-place Docker swap** immediately to Linux SD for PTM as Design Impact. No fallback or substitute evidence. No merge, tag, publication, catalog change or release. Explicit founder approval via Mac PTM and 808/Mac gates still required; notify PTM before either merge. Mac DEC-040/046 are not Linux permissions.
- Mac delta for PTM: shared platform lookup, transfer de-duplication, CLI member extraction, neutral socket guidance, verified stopping and lifecycle cancellation, en/zh-CN listing and test adapter. Keep Mac pins, limits, C-C/D and page resize. Arrange real Mac Install, CEL-03/CMP and required checks separately.

## Task Design Health Assessment Implementation Check

Feature integration with changed behavior. Missing invariant in old basis: preserve requested authority and kept state across transitions. **Refactor Needed Now**, matched by taking 808 owners. Same mapper, setup reader, queue and lifecycle, no second Linux policy or storage owner. No challenge to design.

## Legacy / Compatibility Removal Check

No fallback, old pair reader or dual writes. Removed broad OS-only eligibility, CEL's duplicate mount parser and single-platform assumptions. No dead code identified in scope or elsewhere in this delta. Shared build descriptors and the existing queue stay narrow. FU-27-02 is a gate follow-up, not a dead code finding.

Design principles reapplied; no new deviations. **Approved Principle 15 exception**, design § File responsibility: E packer ships only server/index.mjs as the server part, loaded with fresh identity. `awk 'NF{n++}END{print n}'` on corrected base/final: **586 → 776**, within 790. +286/−88 (>220 reviewed): platform-specific host/build and placement are integrated into the same labelled layout, setup/stamp, update, queue/actions and status sections. Splitting would require a new loader or bundler; no new responsibility. FU-808-04 covers future multi-file support. W changes are tests/docs.

## Persisted Data Transition Check

Design § Persisted data / DS-007: **Directly Usable — No Migration** for C-D including replacing markers; **Discard or Rebuild** only for absent setup or exact 770 (only pins with four lowercase SHA-256 values including pins.image). Missing top-level image alone is not disposable. Corrected reader preserved unchanged. Unreadable/invalid/unknown blocks without deletion. Retain disk, image and volumes, atomically rename markers before replacement and the final record only after success. No migration or transition deviation. IMP-08 exercises injected read errors, missing image, marker retry and rename failures with fake state.

## Environment Or Dependency Notes

**SR-016 [execution gate](handoff-execution-gate.md) controls every subsequent step. DEC-014 supersedes DEC-011, including the former outside-clone exception. DEC-015 supersedes 25 GiB and all wider permissions.**

1. All scratch (clone, HOME, tmp, caches, downloads, outputs, guest and runtime) under `/home/ryan-ai/hdd_drive/ab27/` on HDD only. No SSD, outside clone (including `/home/ryan-ai/hdd_drive/w`), overlapping clones, symlink shortcuts or unrelated fixtures. Verify ownership and resolved containment; reject pre-existing or foreign paths. For future live testing only: if free, one dedicated `ab27/w` clone; unique exclusive six-character leaf directly in autobyteus-server-ts/tests/.tmp (no cel-/skl- prefix). Verify actual resolved data ≤69 bytes and **both** sockets <108 bytes including suffixes (107 calculated longest), or stop. Keep the tests/.tmp guard.
2. One heavy job and at most one disposable QEMU/KVM VM. **≤25,000,000,000 physical bytes** simultaneous aggregate, including pre-existing downloads, staging copies, images and growing guest disk. Verify load, ownership, fit and cleanup headroom before each step and during growth. **≤4 active hours cumulative including retries**. Implementation 04:31:26–04:48:37 UTC, 17m11s charged as 18 min; at most 3h42m left less any other active use. Keep the ledger. **ANY new I/O error or timeout: STOP immediately, alert Linux SD for PTM/Mac**, time, phase, exact error, last good operation, elapsed, scratch and outstanding resources from existing evidence. No diagnostics, privilege, destructive cleanup or automatic retry.
3. **Live owner API/E2E only after review gates**, keyless, only missing verified engine/test files. Private test nodes, unused loopback ports and synthetic selections only. No host changes, elevation/sudo, mounts, Docker, borrowed sockets, keys, passwords, vault, providers, founder commands/data/services, 29695 or docker-8001/8002. Noninteractive **guest-only** root solely for offline Docker setup, guest v4 swap and Read remount check. Successive VMs only after exact removal; **same VM** for paired folder checks and preserve the machine across the upgrade under test. Stop/Remove only verified run-created IDs and paths; preserve evidence and existing files. Report cleanup including processes, listeners and residual storage. Stop and ask via SD for PTM if uncertain.
4. Send Linux SD **three separate immediate milestone reports** (first VM start, guest swap, 808:AC-012 result), each with observed outcome, evidence path and all three exact disclosures below. No waiver.

## Checks Run

Linux x64 / Node 22.23.2 / pnpm 10.28.2, clean env, private scratch and existing dependencies only. **Not clean-install proof.** W = `257da7a922483612fba5fc2fde88e6a30d07f969`, B = personal `631ac539d605f14134c66cd90d0b150687379dfc`, E = `9b8450be79e47c868fa4099b100bf27521b61adb`. W later edits through this handoff only docs/evidence. IR-002 evidence at W `c35df98f04` and `a3709b7187`; exact commands and unabridged check outputs in linked files. IDs scoped to IR-002.

| ID | Command / area | Commit / criteria | Result and evidence |
| --- | --- | --- | --- |
| IMP-06 | `pnpm -C autobyteus-server-ts typecheck`, server/test graph | W, B / DESIGN 12 | **FAIL**. [Excerpts](evidence/IR-002/IMP-06-typecheck.txt) and [output](evidence/IR-002/IMP-06-output.txt): W06 setup omission, W06b and W06base both TS2307 in Brief Studio, 1 production error, 848 test-file errors in 275 files at baseline. |
| IMP-07 W01…04 | `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py`, `pnpm check:module-cycles --ticket`, `pnpm check:contract-dist` | W / repository and dependency gates | **Pass** [outputs](evidence/IR-002/IMP-07-workspace.txt). 9,796 / 119,257 tracked files respectively; ticket target origin/personal = base B, 0 new pairs, no warnings. Three tracked contracts match. |
| IMP-07 W05, W07 | `pnpm -C autobyteus-web codegen:check`, then web `typecheck` | W / server production build, bootstrap, GraphQL and web | **Pass** [outputs](evidence/IR-002/IMP-07-workspace.txt). Gate-owned prepare:source, Prisma, build:full and sanitized smoke, GraphQL current; web 0 production, 85 test-file errors in 35 files at baseline. |
| IMP-07 W08 | `pnpm -C autobyteus-server-ts exec vitest run <10 unit paths in evidence> --no-watch` | W / UC-003…009, folder refusals, triples, container specs, manager, roles, kept, publication/recovery, stopping | **Pass** [output](evidence/IR-002/IMP-07-workspace.txt) 163/163 across 10 files. Simulated prefix/device cases are not real mounts. |
| IMP-07 W09…12 | `pnpm -C autobyteus-web` guard:web-boundary, guard:localization-boundary, audit:localization-literals and test:nuxt ExtensionCard + ExtensionDialogs --maxWorkers=2 --run --no-watch | W / UC-001,002,005,009; common controls | **Pass** [outputs](evidence/IR-002/IMP-07-workspace.txt) zero unresolved findings, 14/14 component tests. No real listing. |
| IMP-08 E01 | `node --check` server/test, `git diff --check origin/main HEAD`, `node --test --test-concurrency=1 tests/computer-engine.test.mjs` | E / AC-001,003…007,009…012 scripted roles only | **Pass** [TAP](evidence/IR-002/IMP-08-engine.txt) 75/75, 0 skipped. Injected EIO/guest failures are deliberate fakes, not incidents. |
| IMP-08 E02 | Local packExtension, readTarGz, compare v4 role, platforms and bytes | E / AC-009 | **Pass** [output](evidence/IR-002/IMP-08-engine.txt) three original files, SHA-256 `e5d879bb73cd4446e15cad7160763f07dac5a6f9950722739c41afb48a8ddf40`. Temporary tar removed, nothing published. |
| IMP-09 | `du -B1 --max-depth=1`, exclusive path and exact cleanup | W/B/E / DEC-014/015 | **Pass** [timed samples](evidence/IR-002/IMP-09-budget.txt). Highest observed 10,625,433,600 bytes incl. ir002 9,661,669,376. Removed only `/home/ryan-ai/hdd_drive/ab27/ir002`; 963,764,224 remain including pre-existing downloads. No session, socket, VM or listener left by implementation. |

- W06 omitted application node_modules in the scratch copy. W06b included those existing dependencies and W06base compared the same setup on B. Both fail on the generated client's frontend SDK import, outside this delta. The gate prepares the backend SDK, not the untracked frontend SDK dist. **FU-27-02** is with Mac -822 via PTM. No manual SDK build/copy, dependency install, baseline change, gate modification, workflow launch or waiver. DESIGN 12 remains mandatory. Recheck on Linux after corrected landing and authorization; no green delivery claim.
- Nonfatal warnings: experimental SQLite, Nuxt duplicate imports, module type, KaTeX DOM mode and deliberate negative-unit messages. No actual I/O error or timeout. No new install authority. W build output only in scratch, not retained as a live server.
- SD rebased W on B and E on corrected main before the port; no further merge in IR-002. Did not credit pre-808 results. W01…12 cover the workspace gates and affected unit paths, E01…02 both platform branches and v4 crossings in isolation. Reuse unchanged results, rerun affected checks after edits or new landing, both cheap typechecks and current hygiene gates as required, full `pnpm check:module-cycles` on refreshed integrated commit against fetched target at delivery.
- Not run: fresh frozen installation, broader unrelated suites, live collection or execution, actual install/VM, real upgrade, provider, desktop, Mac or release checks. Implementation was limited to build/static/scripted units. No stale jobs or approval inferred from skips.

## Frontend Rendered-Result Check

No frontend code changed. Manifest copy and host messages reach the existing card. AC-013 / 808 flow: checked en/zh-CN costs/prerequisites, licences, stopped wording and page resize hook in IMP-08; IMP-07 W12 mounts the common card and Remove dialog with unit fixtures (availability, busy, failure, update, removal, navigation; frame stubbed). No actual listing or rendered visual inspection in the authorized build/static/unit scope. Real page/frame sizing, both locales, keyboard and layout, confirmation, error precedence, enabled actions and status after reload remain unverified. No visual pass or component change claimed.

## Downstream Coverage Hints / API/E2E Work Still Required

API/E2E owns all scenario/assertion changes, fixtures, execution and evidence. **Not a run request.** References are to SR-013 § AR27-002 refreshed inventory at W landing.

- CEL:89–111/150–153/260 and SKL:84/230: verify reported node platform and switch VM gates only with safe per-platform setup and cleanup. CEL:262–283/341–353: Mac disk image and exact detach stay Mac-only; Linux uses a verified second device. Adapt download labels/counts, root bytes 65/69, vz/qemu and host ownership. CEL:372–424 and SKL:429 onward: extend exact comparisons to sources as well as targets/modes, spaces, per-container binds and negative reads. Keep CEL-03 separate. Preserve lifecycle races, distinguish stopped kept vs removed temporary records and measure API-06 timing through CEL-04/05/12.
- SKL:49–109/230–357: replace only exact uniquely identified older artifacts for the selected platform, verify checksums and substitution counts, keep the other build and image unchanged. No global rewrites. SKL:391–622: separate DEC-013 starts, restore via list actions. SKL:623–895: both lifetimes and kinds, labelled/foreign isolation, shutdown, restart, rebuild, peer control and real DS-015 client/daemon version transition on the same VM/disk with retained images, volumes and markers. Check no-op/image-only and failure/recovery cases per design.
- 808:AC-012 / DEC-013: real QEMU only, not a stand-in. Record real paths, findmnt and backing-device identity vs OS on that run. Use only owned HDD scratch `ab27/fx`, reject existing/foreign paths, ≤4 KiB per synthetic sentinel/output. First start: Read `fx/ro`, Read, write `fx/home/projects` plus writable defaults = exactly four exports. Show separate computer selections, host UID, failed guest-root write before and after remount attempt, container Read denial, host add and change each visible ≤5 s. Remove projects via owner action; **next start same machine**, exactly three exports; prove omitted project, sibling and private data isolation. No broad roots either start. Include refusals at add/use, 2/12 capacity and 11th refusal, pending, overlap, access reversal and cancellation.
- PLC/CMP/DSK/RDC/SMG/CFA: ensure all generated data and temporary homes map only to dedicated scratch. DEC-010/API-13 requires actual amd64 test node, pairing and relay to a scripted upstream after gates. Keyless only, not provider proof. CMP and DSK real-provider cases remain unrun and require separate authorization.
- Cover AC-001…007/009…013 and QR-001…004, including verified catalog/older-host v4 boundary, fresh/stopped/Running and every L13–14 update/restore/cleanup outcome with installed version, controls, cold reload, retry, retained disk and actual versions. Verify idle/quit with written data, Off/Remove and interrupted starts, same-machine retention, guest daemon change, image-only/no-op and 2 vs 12 exports. Distinguish Linux AC-012 (upgrade) from **808:AC-012** (001/003/004/005/010). Follow [requirements crosswalk](requirements-doc.md) exactly; no system fixtures, emulation, provider proof or assumed waiver.

Carry these exact lines into every milestone, ticket, handoff and release report:

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
