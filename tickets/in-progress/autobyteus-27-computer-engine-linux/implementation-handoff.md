# Implementation Handoff — autobyteus-27 / Mac -800 · Linux x64

**IR-002 in progress · 2026-12-13 · workspace-only checkpoint. Not ready for review, validation or release.**
**PTM hold: Mac -792 Part A** (corrected prerequisite, not -819). SD verified and rebased E, but reports that `computer-engine/server/index.mjs:233` treats an incomplete v4 record without an image as disposable 770 setup. The rebase is **not clearance**. No port, shared edits, builds, installs, checks, probes, fixtures, keyless or queued runs by Implementation. SD owns PTM’s isolated non-VM investigation. No Linux v4 result. Do not follow the superseded IR-001 run or routing instructions.

## Upstream Artifact Package

- [Requirements](requirements-doc.md) SR-012 approved for Linux x64, [investigation](investigation-notes.md) L10–18, [solution history](solution-revision-record.md) including the SR-013 review receipt, [design](design-spec.md) SR-013 and [architecture handoff](handoff-architecture-review.md).
- [Architecture review](design-review-report.md) and [round record](architecture-review-revision-record.md): ARCH-REV-005 Pass on `6e7e8e07fb`, not execution authority. AR27-004…006 resolved in design. SD corrected the two AR27-007 citations in `769bf454d7`.
- Merged 808 [Linux handoff](../../done/autobyteus-808-share-any-folder/linux-handoff-note.md) and [design](../../done/autobyteus-808-share-any-folder/design-spec.md) SR-027, v4 C-C/D, C-J, CR-6, DS-015 including the SR-025 marker. Apply SD’s corrected Mac -792 Part A reference to the stamp and download dependency; do not fork the common reader.
- Prior implementation and source review are historical. See [IR-001 delta](ir-001-delta-for-808.md); the prior handoff including IMP-01…06 remains in W at `769bf454d7:tickets/in-progress/autobyteus-27-computer-engine-linux/implementation-handoff.md`.

## Current Implementation Summary

Rework after landing 808, [IR-002](implementation-revision-record.md) open. SR-012/013, ARCH-REV-004 → ARCH-REV-005; no new implementation finding. CRR, API-REV and DR: N/A this round. CRR-001 covered the pre-808 code only.

| Repository | Active branch and base | Current work |
| --- | --- | --- |
| W `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux` | `design/autobyteus-27-computer-engine-linux`, personal `631ac539d6` (code `e57ac88c86`) | SD rebased six clean gates, then design and review receipt. Static docs, focused units and platform plumbing `71f7cdc9c0` (16 files, +196/−80). No product source changed. |
| E `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions` | `feat/autobyteus-27-computer-engine-linux`, main `d46741823de5342f2dc45d77b7072347654e91a3` verified and rebased by SD | **Port paused.** No E work by Implementation in this checkpoint. No Linux package or integrated build. |

The W documents describe the **intended integrated behavior**, not a claim about E today. Both `backup/autobyteus-27-pre-808` refs (W `2e77051eda`, E `4230519`) are for comparison only. Never replay incompatible files. Skills main `a3a68369a0` verified by SD, unchanged here.

## Routing Classification

- `task_size=Medium`, `architectural_risk=High` per design § Task size and architectural risk. Unchanged: bounded platform delta, but isolation, retained data, shutdown and update cross owners. Confirm again after integration.
- Independent Code Review required **after** full implementation and self-checks. Direct-route self-review not applicable. No forward now. No new design impact in the static W changes.
- Wait for Mac ownership and resolution of the stamp ambiguity, reconciliation against L12 and DS-007 on the verified landing, and explicit PTM clearance through SD before any E work. Confirm execution authority separately. No stale jobs.

## Reviewed Behavior Implementation Trace

| UC | Preserved or intended outcome | Path and current state |
| --- | --- | --- |
| 001 | Install on Linux x64 | ExtensionManager → E install. Linux prerequisites, download and limits documented; E build, pins, manifest and actual install pending. |
| 002 | Actionable host failure before downloads | E DS-004 host check and card. Guidance documented only. |
| 003 | Both computer kinds, real guest Docker | W manager → role → E start. Platform gates and observations prepared; Linux engine, containers, pairing and screens unverified. |
| 004 | Only checked shares | W `computer-folder-refusals` → `SharedFolders` → C-C → VM and container binds. Focused policy and triple tests authored; real mounts pending. |
| 005 | Stop / Off / Update / Remove | W manager and provider lifecycle unchanged. Test process and serial selection prepared; cessation, timing and records pending. |
| 006 | Existing unavailable or unsupported refusals | W role unchanged. CEL-01 gate supports both pairs; unsupported offer and v5 rejection retained. Not executed. |
| 007 | Reconcile grants on the applicable start | W access change units and CR-6 notes; E comparison, host access loss, cancellation and consent still need validation. |
| 008 | Keep both kinds, state and control | W kept-computer owners unchanged. Real persistence and cleanup matrix pending. |
| 009 | In-place program update and safe retry | C-D lifecycle documented. Blocked on the incomplete v4 stamp case in Mac -792 Part A. Verify preservation, retry and publication only after reconciliation. |

Scope Guardrail respected. No arm64 Linux (DEC-006/AC-008), W policy, UI, installer, release or catalog changes.

## Key Files Or Areas

Relative to W `autobyteus-server-ts/`:

- `docs/modules/{computers,extensions}.md`: Linux prerequisites and limits, exact grants, 9p mmap, unchanged-running vs required boot, offline install and retained-machine update.
- `tests/unit/computers/{computer-folder-refusals,shared-folders}.test.ts`: use the actual OS policy for temporary directories (Darwin excludes /home). Simulated directory identities cover Linux never-list, aliases versus distinct devices, protected names, /opt and /tmp Read only, /mnt and /media eligibility, outside-home scratch, hidden and Applications exclusions and Mac roots. Existing list case checks Read → Read, write → Read mount points. No system fixtures.
- `tests/e2e/computers/helpers/engine-test-platform.ts`: one test-owned darwin-arm64/linux-x64 selector. `test-engine.ts` refuses unsupported or unarmed endpoints before Docker config creation. PLC, CMP, DSK, RDC, SMG and applications CFA keep their explicit live, image and applicable provider gates. DSK checks the pair before its hoisted setup. `test-engine-host.mjs`: instructions only; v4 triples unchanged.
- `helpers/engine-test-node.ts`: Linux QEMU count scoped to executable and this machine folder; Mac vz count retained. Select serial log and 9p/virtiofs; parse escaped mount targets and access, surface observation failures. CEL reuses that reader with SKL and selects the node-home Lima cache. CEL-01 uses win32-x64 for the other-platform offer. **CEL-02…13 and SKL remain Mac-gated**: the platform-specific fixtures and assertions are inseparable. See below.

## Important Assumptions and Known Risks

- This checkpoint changes no E2E scenarios, assertions or fixture implementations. Stand-ins do not prove actual grants or persistence. No old Linux result establishes the current contract.
- Escalate material landing differences, changed ownership, unmet AC, QEMU refusal of /host/r or /host/w, a different in-place Docker swap or unsafe proof immediately as **Design Impact** to Linux SD for PTM. No workaround or substitute evidence.
- No merge, tag, publication, catalog change or release without explicit founder authorization via Mac PTM, 808 and Mac gates. Notify PTM before either merge. Mac DEC-040/046 are not Linux permission.

## Task Design Health Assessment Implementation Check

Feature integration with changed behavior. Missing invariant in old basis: preserve requested authority and kept state across transitions. Refactor Needed Now by taking 808 owners. Matched in W: no second mapper, reader or lifecycle. E assessment pending. No new conflict.

## Legacy / Compatibility Removal Check

No fallback or compatibility mechanism added. Removed broad OS-only eligibility and CEL's duplicate mount parser; no dead path identified in this delta. Shared test expectations stay separate from production. No new follow-up or design deviation. Only docs and tests touched; no source file size increase. Reapply design principles when E opens: one server part, **790 nonempty lines maximum**, report base/final counts, diff and cohesion. Escalate excess or new responsibility.

## Persisted Data Transition Check

W static work: Not Affected. Design § Data contract: valid C-D including replacing markers directly usable, no migration. Only absent setup or recognized unreleased 770 pins-only shape eligible for fresh rebuild. Unreadable/invalid/unknown record must preserve state and block setup. No dual reads; do not delete or reprovision on pin changes. E proof pending.

## Environment Or Dependency Notes

DEC-007/011: isolated test-owned node and VM, clean Node 22 environment, test data and temporary HOME under `/home/ryan-ai/hdd_drive/ab27/` only, short clone `/home/ryan-ai/hdd_drive/w` only if authorized, free and dedicated. Check capacity/load before any authorized run; ≤25 GiB peak, one heavy run, exact ID/path cleanup. No host Docker, borrowed sockets, founder nodes (29695, docker-8001/8002), real user data, sudo, system fixtures or extra mounts. Leave existing SDK dist files alone; they are not gate evidence.

## Checks Run

**None.** Static editing and diff inspection only. No IMP result for this revision; no checks, builds, dependency installation, test collection, probes, keyless, live jobs or generated evidence. SD rebased both before this checkpoint. Prior evidence is historical and not reused as a pass.

**Before any future E unit run:** SD reports `tests/computer-engine.test.mjs:56` hardcodes `/tmp/ce-`; setting TMPDIR alone cannot redirect it. Once edits are authorized, route Linux test scratch to the dedicated HDD via the platform adapter, preserving Mac behavior and exact cleanup. Do not run that suite as-is.

After clearance, reconciliation and permission: follow design § Change and verification sequence and TESTING.md. Check fresh frozen dependencies and gate-owned prepare:source (no borrowed SDK dist), affected typechecks, units including the two above, E tests and pack, licensing, artifact hygiene, applicable codegen and contract gates, live-suite collection and module cycles on clean commits. Record tested SHAs, target/base, mode, warnings and evidence. Full module cycles on refreshed integration at delivery. Cover changes on both sides of 808 and their crossings.

## Frontend Rendered-Result Check

Not applicable to this W-only checkpoint. No UI touched or rendered. Integrated listing copy and recovery still require isolated en/zh-CN card/page inspection including consent, status, failure precedence and frame sizing (AC-013).

## Downstream Coverage Hints / API/E2E Work Still Required

API/E2E owns all scenario/assertion changes, fixtures, execution and evidence. **Not a run request.** References are to SR-013 § AR27-002 refreshed inventory at W landing.

- CEL:89–111/150–153/260 and SKL:84/230: verify reported node platform and switch VM gates only with safe per-platform setup and cleanup. CEL:262–283/341–353: Mac disk image and exact detach stay Mac-only; Linux uses a verified second device. Adapt download labels/counts, root bytes 65/69, vz/qemu and host ownership. CEL:372–424 and SKL:429 onward: extend exact comparisons to sources as well as targets/modes, spaces, per-container binds and negative reads. Keep CEL-03 separate. Preserve lifecycle races, distinguish stopped kept vs removed temporary records and measure API-06 timing through CEL-04/05/12.
- SKL:49–109/230–357: replace only exact uniquely identified older artifacts for the selected platform, verify checksums and substitution counts, keep the other build and image unchanged. No global rewrites. SKL:391–622: separate DEC-013 starts, restore via list actions. SKL:623–895: both lifetimes and kinds, labelled/foreign isolation, shutdown, restart, rebuild, peer control and real DS-015 client/daemon version transition on the same VM/disk with retained images, volumes and markers. Check no-op/image-only and failure/recovery cases per design.
- 808:AC-012 / DEC-013: real QEMU only, not a stand-in. Confirm backing device vs OS on that run. Use only owned HDD scratch `ab27/fx`, reject existing/foreign paths, ≤4 KiB per synthetic sentinel/output. First start: Read `fx/ro`, Read, write `fx/home/projects` plus writable defaults = exactly four exports. Show separate computer selections, host UID, failed guest-root write before and after remount attempt, container Read denial, host add and change each visible ≤5 s. Remove projects via owner action; **next start same machine**, exactly three exports; prove omitted project, sibling and private data isolation. No broad roots either start. Include refusals at add/use, 2/12 capacity and 11th refusal, pending, overlap, access reversal and cancellation.
- PLC/CMP/DSK/RDC/SMG/CFA: ensure all generated data and temporary homes map only to dedicated scratch. DEC-010/API-13 gated keyless pairing/relay only after gates, never provider proof. Real CMP and DSK provider cases only if authorized with `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`, `pnpm test-vault status` and live gates. Never read credentials from environment or .env.

Carry these exact lines into every handoff and release report:

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
