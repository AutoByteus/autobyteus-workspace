# Implementation Revision Record — autobyteus-27 Computer Engine on Linux hosts

The current code and `implementation-handoff.md` remain authoritative. This record locates each implementation round.

**2026-12-13: IR-001 is historical, not validation or routing authority for v4. IR-002 is open.** See the [current checkpoint](implementation-handoff.md) for the Mac -792 Part A hold. The original IR-001 handoff and IMP-01…06 table are preserved at W `769bf454d7:tickets/in-progress/autobyteus-27-computer-engine-linux/implementation-handoff.md`.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, ARCH-REV-002 pass (then ARCH-REV-003 pass on SR-008) | N/A | `Initial Baseline` | SR-007, SR-008; ARCH-REV-002, ARCH-REV-003 | Steps 2–4 of the design's sequence built before 808's merge; ready for code review; rebase onto 808 and Phase 2 pending |
| IR-002 (open) | Architecture reviewer, ARCH-REV-005 pass after 808 landing; SD static scope | AR27-004…006 in design; AR27-007 editorial | `Design Impact` recovery | SR-012/013; ARCH-REV-004/005; CRR/API-REV/DR N/A for this revision | W-only checkpoint; package, validation and review pending |

## Revision Entries

### IR-001 — The linux-x64 build, the host check, the live-suite Linux values and docs (before 808)

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-002 (pass), then ARCH-REV-003 (pass on SR-008).
- Triggering finding IDs: N/A. During this round implementation raised one Design Impact: the part's file size against the 500-line rule. The Solution Designer decided it as SR-008 (a recorded deviation, contract §2), and ARCH-REV-003 passed it.
- Classification: Initial Baseline.
- Prior authoritative result: N/A.
- Current authoritative result: the package's `BUILDS` table with `darwin-arm64` (unchanged values) and `linux-x64`; the host probe, `HOST_STEPS` and the linux-x64 host check; the core live suites' Linux values and gates; the Linux parts of `computers.md` and `extensions.md`. All of it is built on the base `ac4ed3d` (extensions) and `a8d348cd22` (core), because autobyteus-808 has not merged.
- Related solution revision IDs: SR-007, SR-008.
- Related architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: it is the first implementation handoff.
- Approved behavior or requirement IDs affected: REQ-001, REQ-002, REQ-003, REQ-004 (the VM side), REQ-006, REQ-007; UC-001, UC-002, UC-003, UC-005; AC-006 and AC-009 at unit level. REQ-005, AC-007 and UC-004 wait for 808.
- Implementation delta:
  - Extensions repo, branch `feat/autobyteus-27-computer-engine-linux`:
    - `c661d70` (step 2, pure refactor): `PLATFORM`, `PINS` and `UNIX_PATH_MAX` become `BUILDS['darwin-arm64']`, read through `buildFor(ctx.platform)`.
    - `4230519` (step 3): the `linux-x64` row, the host probe, `HOST_STEPS`, `checkLinuxX64Host`, downloads deduped by file, the CLI member only, `TEXT.pathTooLong` OS-neutral, the description and `platforms`, the README, and 8 new package tests.
  - Core, branch `design/autobyteus-27-computer-engine-linux`: the `computer-engine-live` Linux values (the `ENGINE_PLATFORMS` table), six suites' gates, the `test-engine-host.mjs` header, and the docs.
- Changed files or areas:
  - `computer-engine/server/index.mjs`, `computer-engine/extension.json`, `README.md`, `tests/computer-engine.test.mjs`;
  - core `autobyteus-server-ts/tests/e2e/computers/*live*.e2e.test.ts`, `tests/e2e/applications/application-computers-live.e2e.test.ts`, `tests/e2e/computers/helpers/test-engine-host.mjs`, `docs/modules/computers.md`, `docs/modules/extensions.md`.
- Local validation and result: see `implementation-handoff.md` § Checks Run (IMP-01…IMP-06).
- Next recipient or routing: `/code_reviewer` (Medium / High). Code review: Pass, CRR-001 (no findings); then to `/api_e2e_engineer`.
- Remaining limitations or risks:
  - The rebase onto 808 is pending. At the rebase:
    - `vmYaml` takes 808's `mountPointOf` call (the `9p.cache` line already follows each mount);
    - `hostFoldersOf` takes 808's shape;
    - CEL-03's expectations take 808's layout.
  - Phase 2 live suites wait for the rebase.

### IR-002 (open) — v4 workspace-only checkpoint, 2026-12-13

- Trigger: 808 changed the original contract and continuity assumptions (SR-012). [Design recovery](solution-revision-record.md) SR-013, [architecture review](design-review-report.md) ARCH-REV-004 → ARCH-REV-005 Pass. AR27-004…006 resolved in design; SD corrected AR27-007 citations in `769bf454d7`. No new Design Impact identified by this checkpoint.
- Prior: IR-001 and CRR-001 Pass were pre-808 only. Rebased W personal `631ac539d6` and E main `43c5911aff` per SD. Prior deltas preserved on backup refs, not current product code. New CRR, API-REV and DR: N/A.
- Current partial result: W `71f7cdc9c0` updates Linux module docs, focused server units and mechanical gates/adapters only. No W production edits. E untouched, still Mac only. Medium / High unchanged.
- Trace: UC-001…009, especially REQ-003…005 and AC-003/006/007/010. See [current handoff](implementation-handoff.md) for files and outstanding paths. No acceptance claim.
- Delta: W server `docs/modules/{computers,extensions}.md`, `tests/unit/computers/{computer-folder-refusals,shared-folders}.test.ts`, test platform selection, endpoint gate, real-engine adapter and host instructions under `tests/e2e/computers/helpers/`, six existing gates plus CEL and SKL. No E2E scenario/assertion or fixture changes. API/E2E owns intertwined VM cases and evidence.
- SD correction within IR-002: prerequisite is Mac -792 Part A, not -819. SD verified and rebased E to `d46741823de5342f2dc45d77b7072347654e91a3`. SD reports `computer-engine/server/index.mjs:233` classifies incomplete v4 without an image as disposable 770. PTM paused the port and shared edits pending Mac ownership and reconciliation. SD owns isolated investigation. No implementation-side E edits or runs. On authorized resume, adapt the literal `/tmp/ce-` scratch in E `tests/computer-engine.test.mjs:56` to dedicated Linux HDD storage before any run.
- Validation: none authorized or run by Implementation. Wait for reconciliation and explicit PTM clearance through SD; no execution authority here. No downstream route now. Independent source review only after full implementation and implementation checks. DEC-013 real two-start and second-device proof, Linux and Mac checks and founder release gates remain open.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
