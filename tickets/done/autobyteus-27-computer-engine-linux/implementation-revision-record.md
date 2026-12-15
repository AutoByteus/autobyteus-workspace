# Implementation Revision Record — autobyteus-27 Computer Engine on Linux hosts

The current code and `implementation-handoff.md` remain authoritative. This record locates each implementation round.

**2026-12-14: IR-007 (SR-037) awaits targeted source review.** No live execution, merge or release from implementation. See [current handoff](implementation-handoff.md) and the [execution gate](handoff-execution-gate.md). IR-001 is historical, not v4 authority. IR-001's original table is at W `769bf454d7:tickets/in-progress/autobyteus-27-computer-engine-linux/implementation-handoff.md`.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, ARCH-REV-002 pass (then ARCH-REV-003 pass on SR-008) | N/A | `Initial Baseline` | SR-007, SR-008; ARCH-REV-002, ARCH-REV-003 | Steps 2–4 of the design's sequence built before 808's merge; ready for code review; rebase onto 808 and Phase 2 pending |
| IR-002 | Architecture reviewer, ARCH-REV-005 Pass after 808 landing; SD/PTM clearance | AR27-004…006 in design; AR27-007 editorial; A1/A2 dependency | `Design Impact` recovery | SR-012…016; ARCH-REV-004/005; CRR/API-REV/DR N/A for this revision | Linux v4 port on corrected E main, W support and checks; independent review required; FU-27-02 FAILED/open |
| IR-003 | /code_reviewer, CRR-002 Fail on IR-002 | CR27-001 High, CR27-002 Medium | `Local Fix` | SR-012…016; ARCH-REV-004/005; CRR-002; API-REV/DR N/A | E listing and unit expectations corrected, 2/2 affected tests and packed static comparisons pass. Independent re-review required. |
| IR-004 | API-11b → SD SR-019, ARCH-REV-006 Pass, SR-020 exact A2 landing | DI-27-boot | `Design Impact` recovery | SR-012/013, SR-015…021; ARCH-REV-005/006; CRR-003 prior only; API-REV/DR N/A | A2 shared setting inherited; Linux tests and README aligned, E checks passed within scope. Renewed source review required. |
| IR-005 | API-11f → SD SR-027, ARCH-REV-007 Pass; SR-028 clearance | DI-27-probe, AR27-008 editorial | `Design Impact` recovery | SR-012/013/019/027/028; ARCH-REV-007; CRR-004/005; API-REV-001; DR N/A | Shared readiness change and scoped tests, 79 selected pass. Independent source review only. No live authority. |
| IR-006 | API-13 RLY-02 → SD SR-036; ARCH-REV-008 Fail, then /architecture_reviewer ARCH-REV-009 Pass | DI-27-pair; AR27-009…012 | `Design Impact` recovery | SR-036; ARCH-REV-008/009; CRR-006 prior; DR N/A | Computer pairing retries a transient miss and reports per-address reasons. 458 affected tests pass. Independent source review next. |
| IR-007 | /code_reviewer CRR-007 Fail → SD SR-037 → /architecture_reviewer ARCH-REV-010 Pass | CR27-003 High, C2 | `Design Impact` recovery | SR-037; ARCH-REV-010; CRR-007; DR N/A | Per-address reasons only to a grant holder; peer entry codes checked. Feature-group tests pass except one base timeout. Targeted source review next. |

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

### IR-002 — Linux x64 on the corrected 808 v4 contract, 2026-12-13

- Trigger: 808 changed the original contract and continuity assumptions (SR-012). [Design recovery](solution-revision-record.md) SR-013, /architecture_reviewer [report](design-review-report.md) ARCH-REV-004 → ARCH-REV-005 Pass. AR27-004…006 addressed by design; SD corrected AR27-007 citations in `769bf454d7`. Classification: Design Impact recovery; no new design impact. CRR, API-REV and DR: N/A this round.
- Prior: IR-001 and CRR-001 Pass were pre-808 only. SD rebased W on personal `631ac539d6`, E on `43c5911aff`, then Mac -792 A (not -819). SR-014 held `d46741823d` (incomplete v4 without image mistaken for 770). No E port while held. SR-015 verified corrected `331725ecd9`, A1/A2 31/31; SR-016 PTM clearance and [current execution gate](handoff-execution-gate.md) supersede earlier holds, scratch exceptions and caps.
- Current: W `71f7cdc9c0` server module docs, folder-refusal and shared-folder units, mechanical platform gates and helpers for CEL/SKL, PLC/CMP/DSK/RDC/SMG/CFA. `a3709b7187` precise 770 record docs and evidence. No W production edits; API/E2E owns intertwined live fixtures and assertions. E `9b8450be79e47c868fa4099b100bf27521b61adb` modifies `computer-engine/server/index.mjs`, `computer-engine/extension.json`, `README.md`, `tests/computer-engine.test.mjs`. Build selection, host checks, exact 9p grants, deduplicated transfers and separate placements, stopped/boot guards and lifecycle cancellation on the shared C-D/CR-6 mechanism. 586 → 776 nonempty lines under approved 790 exception.
- Trace: REQ-001…009, UC-001…009, AC-001…007/009…013; [handoff](implementation-handoff.md) for files and exact boundaries. No arm64 or acceptance claim. Linux test temp files use dedicated HDD through os.tmpdir().
- Checks: IMP-07 W build, GraphQL, contracts, hygiene, cycles, web typecheck and guards, 163 server and 14 component units passed. IMP-08 E 75 passed, pack and bytes verified. **IMP-06 server typecheck FAILED** same TS2307 on W and base. [FU-27-02](follow-ups.md) Mac -822, SD allows unaffected review only; no clean-install proof, baseline edit or bypass. IMP-09 17m11s (charge 18 min), 10,625,433,600 bytes max observed aggregate. Removed exact ir002 scratch. No VM or live check.
- Next: **Medium / High confirmed**, independent Code Review required, then API/E2E after gates. DEC-013 exact paired real starts and second-device proof, guest swap/retention, UI, Linux and Mac validation, shared gate repair, founder and release gates still open. DEC-014 supersedes DEC-011, ab27-only including clones, no overlaps. DEC-015 keyless, one heavy job/VM, 4 active hours total including retries and ≤25,000,000,000 aggregate bytes. Stop immediately and alert Linux SD on any new I/O error or timeout, no auto retry. No host changes/elevation, providers, merge or publication. See [execution gate](handoff-execution-gate.md) for mandatory separate reports and constraints.

### IR-003 — Linux QEMU ownership on Remove and Mac CEL-02 precondition, 2026-12-13

- /code_reviewer [review](code-review-report.md), [CRR-002](code-review-revision-record.md), Implementation Review round 2, **Fail**, CR27-001 High, CR27-002 Medium → implementation Local Fix. SR-012…016, ARCH-REV-004/005 unchanged; API-REV/DR N/A.
- Prior: IR-002 W `9a17ec5fc7`, E `9b8450be79`. Both locales missed separate QEMU package removal and Mac's English case-sensitive CEL-02 matcher failed statically. UC-001/005, REQ-006, AC-001/009/013.
- Current: E `93885237a9f73903c4d157bf39d2ecdfb72a0612` (+6/−3), `computer-engine/extension.json` explains QEMU stays installed and users manage removal via the distribution’s package manager in en and zh-CN. Restored “No administrator password is needed on Mac.” after costs. `tests/computer-engine.test.mjs` asserts both disclosures and Mac wording. No runtime, common UI, W consumer, E2E, gate, version or policy change.
- [IMP-10](evidence/IR-003/IMP-10-listing.txt) reproduced all three mismatches on the original. Two focused units pass. All three comparisons true on the new v4 tar, including exact CEL-02 expression; no live collection or execution. Reuse unchanged IR-002 evidence, not the old digest. [IMP-11](evidence/IR-003/IMP-11-budget.txt) removed exact ir003 scratch, no VM or clone, 33 min cumulative reserved, ≤3h27 left less other use.
- **Medium / High confirmed**, return to independent source review. No visual or live pass. FU-27-02 remains FAILED/open. All [execution gates](handoff-execution-gate.md), DEC-013/014/015, immediate stop/report, Mac, 808 and founder conditions stand.

### IR-004 — Ubuntu early network-online wait, 2026-12-13

- Trigger: [API/E2E report](api-e2e-execution-coverage-report.md) round 1 API-11/11b on pre-A2 guest, failed network-online service. Linux SD [DI-27-boot](solution-revision-record.md), SR-019 → /architecture_reviewer [ARCH-REV-006 Pass](design-review-report.md), SR-020 [A2 clearance](handoff-implementation-a2-clearance.md). **Design Impact** recovery. SR-012 approved, SR-013/015…018 preserved except as superseded. No new architecture finding. CRR-003 Pass applied to IR-003 only. Linux API-REV and DR N/A.
- Prior: E `93885237a9` selected the pinned image without its Ubuntu template setting. Two live failures, DEC-019 spent. No upgrade or boot proof. UC-001/003/004/007/009, REQ-001/003/004/005/008/009, AC-001/003/007/010/012, QR-003 and 808:AC-012. No authority change.
- Current E: SD verified main `c279b6aa56a791280c6424fb7d74684b047e7d0b` (Mac -792 A2) and rebased to `612257306e`. Integrated E `92ba78f9c1dff018d72c59878776ee9d3b5502fd` keeps the single inherited root quoted string in server/index.mjs:321–322 with no second edit. README and tests/computer-engine.test.mjs only (+40/−16): check exact Linux setup, grants, changed Running list and retained empty maintenance after populated shares, including unchanged/image-only no rewrite. Mac test untouched, server 776/790 nonempty. No W source changes by Implementation this round.
- W evidence `8b50576f6f` [IMP-12](evidence/IR-004/IMP-12-engine.txt), [IMP-13](evidence/IR-004/IMP-13-pack-validate.txt), [IMP-14](evidence/IR-004/IMP-14-budget.txt). E 75 selected pass, deliberate timeout #25 not run per SD, reuse unchanged old path only; v4 pack and four Linux 2.3.1 validator inputs pass. No VM. Removed verified ir004, 104/240 active minutes reserved, cumulative observed high 10,625,433,600 B.
- **Medium / High confirmed**, fresh independent Code Review required; reviewer to report outcome to Linux SD for PTM. FU-27-02 FAILED/open. [Execution gate](handoff-execution-gate.md) fully applies incl. immediate stops, three milestone reports, HDD isolation and 25,000,000,000 B cap. API/E2E only after gates, plan update and preflight: one DEC-020 changed-build attempt; DEC-021 / SR-021 requires direct first-boot optional flag and condition skip, readiness and separate boot/Install timing. No old retry. Before later upgrade verify older checksums and retained-image 2.3.0 parser, no retrieval here. Guest networking, paired folders, upgrade, Mac and founder gates remain. No release authority.

### IR-005 — Private guest server readiness, 2026-12-13

- Trigger: [API-11f](evidence/API-linux/API-11f-stop.txt) stopped on an unidentified process. No attribution. [L36](investigation-notes.md) independently establishes plugin discovery in the old command. Linux SD [SR-027](design-spec.md) DI-27-probe, **Design Impact** recovery, /architecture_reviewer [ARCH-REV-007 Pass](design-review-report.md); AR27-008 editorial clarification ce2f337461. [SR-028 clearance](handoff-implementation-sr028.md) W 072a7eeac4. SR-012 approved, SR-013/019 retained. CRR-004 prior only. [API-REV-001 Fail](api-e2e-revision-record.md), [CRR-005 Blocked](code-review-revision-record.md), FU-27-02 FAILED/open; DR N/A.
- Prior: E 92ba78f9c1, an unchecked zero exit from the CLI info command. Current: E `d63353133069c0f6256da309d08c3618c7a91551` on c279b6aa56. Only server/index.mjs waitForDocker (+11/−4, 783/790 nonempty) and tests/computer-engine.test.mjs (+97/−6). Same guest socket, strict piped server version, abort before success, same bounds. UC-001/003/004/005/007/008/009, DS-001/002/007; UC-002/006 refusals and C-D marker/retention unchanged. Shared Linux and Darwin path; Install/Update separate from queued Start. No W source change by implementation.
- W `4e76241b9e` [plan](evidence/IR-005/IMP-15-plan.txt), [expected strict fake rejection before spawn](evidence/IR-005/IMP-16-before.txt), [79 selected passed](evidence/IR-005/IMP-17-engine.txt) including first bad replies, late cancellation, fresh/reuse, changed mounts and retained replacement. Excluded two pgrep and one deliberate timeout case. [V4 byte comparison](evidence/IR-005/IMP-18-pack.txt) archive SHA-256 `8e2708aa27016ce9d91f8ebd70d36b21330729352049d1c591c4828b249800d9`. [Exact cleanup](evidence/IR-005/IMP-19-budget.txt); cumulative observed high unchanged. 239 carried + 9 reserved for IR-005 including routing (10:28:28–10:37:28 UTC) = **248/300 active minutes**, ≤52 left less other use; preserve ≥23 after independent review for preparation, supervision and disposal. No reset or speculative retry.
- **Medium / High confirmed**, fresh independent source review; report outcome, time and hashes to SD for PTM. [Gate](handoff-execution-gate.md) remains mandatory: only API/E2E after separate SD decision, no earlier attempt or weakened observer. No desktop or shared-folder proof, no actual Mac result or waiver. No merge or release.

### IR-006 — Computer pairing survives a transient miss and says why, 2026-12-14

- Triggering role, report path, and round: `/architecture_reviewer`, [design-review-report.md](design-review-report.md), ARCH-REV-009 Pass (round 9) on [design](design-spec.md) § SR-036 "Revision for ARCH-REV-008" at W `9006a4e090`. Origin: API-13 RLY-02 failed once with `PAIR_ADDRESS_UNREACHABLE` ([progress](api-e2e-test-progress.md)); SD [SR-036](solution-revision-record.md).
- Triggering finding IDs: DI-27-pair; AR27-009 (signal), AR27-010 (closed per-address contract), AR27-011 (import edges), AR27-012 (file count in the design; already fixed by SD in `323ac4ec8c`).
- Classification: Design Impact recovery. SR-036 is Small inside the Medium / High package; **Medium / High confirmed**.
- Prior authoritative result: IR-005, CRR-006 source Pass.
- Current authoritative result: W `ba5ed1d174751c56c3a90f2bacd1be52e4f89029`; extensions repository untouched.
- Related solution revision IDs: SR-036 (SR-012 approval unchanged).
- Related architecture-review revision IDs: ARCH-REV-008, ARCH-REV-009.
- Related code-review revision IDs: CRR-006 (prior).
- Related API/E2E revision IDs: API-REV-001 (historical); later progress rows API-13 and DEC-034/035 evidence.
- Related delivery revision IDs: N/A.
- Why recorded: the shared pairing path changed after the last source review.
- Approved behavior or requirement IDs affected: UC-003, UC-008; AC-002. No intended behavior change.
- Implementation delta: the answering node reports one failure per offered address; the asking node keeps the refusal code and validated failures; computer pairing tries at most 3 times, 2 s apart, only for `PAIR_ADDRESS_UNREACHABLE`, with the same grant, and logs each failed attempt; the kept start passes its cancel signal. The single miss's cause stays unknown.
- Changed files or areas (`autobyteus-server-ts/`): `remote-collaboration-settings-error.ts`, `peer-pairing.ts`, `computer-pairing.ts`, `computer-kept.ts`; six unit-test files. +118/−23 source, +248/−6 tests.
- Local validation and result: IMP-20…27 ([evidence](evidence/IR-006)). Two intended failures (old source; kept start without the signal). Affected tests 47 files / 458 pass. Web typecheck, module cycles, licensing and hygiene pass. Server typecheck fails on FU-27-02 and passes with the frontend SDK built. One integration case hit the 5 s default timeout once; its file passed 7/7 alone. Licensing and hygiene rerun after the evidence commit: pass.
- Next recipient or routing: `/code_reviewer` (High risk), then API/E2E under the execution gate.
- Remaining limitations or risks: no real run yet; node images need rebuilding for reasons to appear; Mac parity check before merge; two module docs need the delivery docs sync; early runs used `/tmp` against the gate's scratch rule (disclosed in the handoff). The six "Unproven on real Linux" lines below still apply.

### IR-007 — Pairing reasons only for a grant holder, 2026-12-14

- Triggering role, report path, and round: `/code_reviewer`, [code-review-report.md](code-review-report.md), CRR-007 Fail on IR-006; then SD [SR-037](design-spec.md) and `/architecture_reviewer` [ARCH-REV-010 Pass](design-review-report.md) (round 10).
- Triggering finding IDs: CR27-003 (High), C2.
- Classification: Design Impact recovery. This round Small, High risk; package **Medium / High confirmed**.
- Prior authoritative result: IR-006, CRR-007 Fail.
- Current authoritative result: W `f7b6777596` on `3df6e4fab7`; extensions repository untouched.
- Related solution revision IDs: SR-036, SR-037.
- Related architecture-review revision IDs: ARCH-REV-010.
- Related code-review revision IDs: CRR-007.
- Related API/E2E revision IDs: N/A this round.
- Related delivery revision IDs: N/A.
- Why recorded: the answer of an unauthenticated route changed after review.
- Approved behavior or requirement IDs affected: none beyond CR27-003; AC-002 unchanged.
- Implementation delta: `receivePair` answers a miss with per-address reasons only on the grant form and with the pre-SR-036 fixed text on the request-ID form; the asking side accepts an entry `code` only from a complete record of the error codes.
- Changed files or areas: `peer-pairing.ts` (+17/−5) and its test (+55/−4).
- Local validation and result: IMP-28…38 ([evidence](evidence/IR-007)). New cases fail on the old source and pass after. Picked groups: 760 pass, 1 skipped, 1 timeout that also happens on the base (FU-27-08). Both typechecks, test catalog, module cycles, licensing and hygiene pass (gates rerun after the document commit). Two `others` harnesses fail the same way on the base (FU-27-09, FU-27-10). Test Impact Plan written before the change. The base had been merged since IR-006; the rerun plan is in the handoff.
- Next recipient or routing: `/code_reviewer` (targeted on CR27-003 and C2), then the API/E2E retest.
- Remaining limitations or risks: no real run; node images need rebuilding; Mac parity check before merge; `peer-pairing.ts` at 491 of 500 lines; module docs need the delivery docs sync. The six "Unproven on real Linux" lines below still apply.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
