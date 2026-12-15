# Code Review Revision Record — autobyteus-27 Computer Engine on Linux hosts

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) remains authoritative for its current result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-001 | N/A | Pass, 10.0/10 | None |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 / IR-002 | Pass (historical) | Fail, 9.5/10 | CR27-001, CR27-002 |
| CRR-003 | `code-review-report.md` | Implementation Review, round 3 / IR-003 | Fail, 9.5/10 | Pass, 10.0/10 | CR27-001, CR27-002 resolved |
| CRR-004 | `code-review-report.md` | Implementation Review, round 4 / IR-004 · DI-27-boot | Pass (pre-A2 only) | Pass, 10.0/10 | None |
| CRR-005 | `code-review-report.md` | API/E2E Failure-Origin Review, round 5 / API-REV-001 | Pass (source only) | Blocked · Unclear | F27-IMAGE, F27-SUPERVISION |
| CRR-006 | `code-review-report.md` | Implementation Review, round 6 / IR-005 · DI-27-probe | Blocked (failure origin); prior source Pass | Pass, 10.0/10 (source only) | None new; F27-IMAGE, F27-SUPERVISION separate |
| CRR-007 | `code-review-report.md` | Implementation Review, round 7 / IR-006 · DI-27-pair | Pass, 10.0/10 (CRR-006, extension delta) | Fail, 9.7/10 · Design Impact | CR27-003 |
| CRR-008 | `code-review-report.md` | Implementation Review, round 8 / IR-007 · SR-037 | Fail, 9.7/10 | Pass, 10.0/10 | CR27-003 resolved |
| CRR-009 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review, round 1 / API-REV-002 | N/A (first test review) | Pass | None |
| CRR-010 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review, round 2 / API-REV-003 (SR-040/DEC-039) | Pass (CRR-009) | Pass | None |

## Revision Entries

### CRR-001 — Initial source review of the linux-x64 build, host check, live-suite Linux values and docs (before 808)

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-007, SR-008
- Relevant architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Code reviewed:
  - extensions `ac4ed3d..4230519` (`c661d70`, `4230519`);
  - core `18bfdea89d..44e7c5be51`.
- Prior authoritative result: N/A
- Current authoritative result: `Pass`. No findings; every category scores 10.
- What changed in the review result and why: this is the initial baseline.
  - The SR-008 size exception (651 effective lines) passes: the reason holds and the sections are in order.
  - The host-check texts match design § The host check's steps.
  - The two extra live-suite lines (`:545`, `:564`) are required by the change.
- Supported product scenario / material-premise basis changes: none. Candidates C-1…C-8 were rejected (report § Candidate gate).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None
- Material score or classification changes: N/A (baseline). Medium / High confirmed.
- Recommended recipient: API/E2E; informational notice to implementation.
- Remaining risks or uncertainty:
  - The 808 rebase is a code change after this review and returns for source review if it goes beyond the planned call sites.
  - The darwin CLI-member unpack is covered by the Mac's Install rerun.
  - The real probe's negative paths are scripted only.
  - R-L4.

### CRR-002 — Corrected 808 v4 Linux port and existing consumers · 2026-12-13

- [code-review-report.md](code-review-report.md) · Implementation Review round 2 · **Full Re-Audit**. Trigger /implementation_engineer [IR-002](implementation-handoff.md), after contract and persistence change, not a local patch on CRR-001.
- SR-012…016 · ARCH-REV-004→005 (AR27-004…007) · IR-002 · API-REV N/A · DR N/A. Medium / High unchanged. W 631ac539d6..9a17ec5fc7, E corrected Mac -792A 331725ecd9..9b8450be79.
- Prior CRR-001 Pass 10.0, historical only → **Fail 9.5/10 · Local Fix**. New CR27-001 (High, category 1 = 7): Linux Remove disclosure missing in both shipped locales. New CR27-002 (Medium, category 11 = 8): manifest change invalidates Mac CEL-02 before Install. All other categories 10.
- Current 808 UC-001…009 basis confirmed; MP-27-04…07 confirmed. Exact 770 vs preserved v4, C-C/D, stopped boot checks, lifecycle and recovery re-audited. Single-entry exception holds at 776/790. No new upstream gap.

#### Prior Finding Resolution

None. CRR-001 had no open findings. Its C-7 referred to a different pre-808 CEL/manifest pair; verified the new mismatch against the current files.

- Recipient: /implementation_engineer. Correct package copy/unit expectations, recheck affected package and return for review. No API/E2E start. FU-27-02 remains failed/open with Mac -822; no workaround or waiver.
- No review scratch, VM, build or tests. IR 18 min + CRR-002 11 min reserved = 29 min cumulative, ≤3 h 31 min left less other use. Preserve SR-016, DEC-013/014/015, immediate stop/report, real paired and upgrade evidence and founder/808/Mac gates.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

### CRR-003 — Corrected Remove disclosure and Mac CEL-02 precondition · 2026-12-13

- [code-review-report.md](code-review-report.md) · Implementation Review round 3 · **Targeted Delta Review**. /implementation_engineer [IR-003](implementation-handoff.md) addresses CRR-002. SR-012…016 · ARCH-REV-004→005 · IR-003 · API-REV N/A · DR N/A.
- W 9a17ec5fc7 → af68dbbd48, only implementation records and evidence. E 9b8450be79 → 93885237a9, descriptions and corresponding unit assertions only. UC-001/005 confirmed; no other behavior, scenario, material premise or contract changed. Medium / High unchanged.
- Prior Fail 9.5 → **Pass 10.0/10** after verifying both resolutions. Categories 2–10 carried from CRR-002. No new or remaining findings.

#### Prior Finding Resolution

| Finding | Prior status | Current status | Related revisions | Verification evidence |
| --- | --- | --- | --- | --- |
| CR27-001 | High, category 1 = 7 | Resolved, 10 | CRR-002, IR-003 | E extension.json:4,16 + tests/computer-engine.test.mjs:157–159, W manager:311–318 and extensionTextOf:47–50 → card:29,148,200. Both packed locales name retained QEMU and separate distribution-managed removal. |
| CR27-002 | Medium, category 11 = 8 | Resolved, 10 | CRR-002, IR-003 | E extension.json:4 + unit:149 → W engine-test-node.ts:274–291 → existing CEL-02:332. Exact case and cost order verified. [IMP-10](evidence/IR-003/IMP-10-listing.txt) all three comparisons false → true; focused checks 2/2 and new packed bytes verified. |

- Next /api_e2e_engineer. Source pass only. No live or rendered proof. FU-27-02 typecheck FAILED/open, no waiver. Preserve SR-016, DEC-013/014/015, immediate stop/report, Mac, 808 and founder gates. IR-003 cumulative 33 min + 3 min static review reserve through 05:03:31 UTC = 36 min; ≤3 h 24 min left less any other active use. No review scratch, jobs or VM.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

### CRR-004 — Mac -792 A2 × Linux x64 boot descriptions · 2026-12-13

- [code-review-report.md](code-review-report.md), Implementation Review round 4 · **Full Re-Audit**: /implementation_engineer [IR-004](implementation-handoff.md), DI-27-boot after API-11/11b. SR-012…021 · ARCH-REV-005→006 · IR-004 · Linux API-REV and DR N/A. Medium / High unchanged. Earlier CRR-003 Pass applies only to IR-003.
- W 631ac539d6..8e3612b0ed: unchanged production. API-owned live tests are context, their test-code review pending. E c279b6aa56..92ba78f9c1: compared A2, 93885237a9, replay 612257306e and actual candidate. Shared derived YAML changed on DS-001/002/007 so previous pass not carried forward. One root string outside mounts, both containerd flags false; retained grants, original image, stop, wait and stamp rules intact. MP-27-04…10 confirmed; not proof of corrected guest behavior.
- Current **Pass 10.0/10**, no findings or classification change. [IMP-12](evidence/IR-004/IMP-12-engine.txt) 75 selected tests only, deliberate stop-timeout omitted, old result only for unchanged stop. [IMP-13](evidence/IR-004/IMP-13-pack-validate.txt) pack f0605f53…41da3 and four Linux 2.3.1 inputs accepted. No VM, build, tests or scratch by review.

#### Prior Finding Resolution

No unresolved prior findings. CR27-001/002 remain resolved (manifest unchanged, IMP-13 E08 proofs vs both locales and current CEL:340). DI-27-boot is the upstream design recovery, not a prior CRR finding.

- /api_e2e_engineer next. API-11b STOP superseded only for changed-build plan/preflight and one monitored attempt per SR-020/021. DEC-019 spent. Report to SD for PTM. First-boot evidence, useful networking, second-device isolation, retention, actual upgrade and Mac/founder gates remain. FU-27-02 FAILED/open; no waiver. [IMP-14](evidence/IR-004/IMP-14-budget.txt) carry 104 min + CRR-004 4 min through 06:49:04 UTC = 108/240, ≤132 min left less other active use.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### CRR-005 — first API/E2E failure-origin review · 2026-12-13

- /api_e2e_engineer [API-REV-001](api-e2e-revision-record.md), [cases and AC proof](api-e2e-execution-coverage-report.md) → [code-review-report.md](code-review-report.md). Round 5, Medium / High unchanged. Scope N/A for source scoring; Read only under DEC-022 STOP. SR-012/013, SR-015…022 incl. SR-019 ARCH-REV-005→006, IR-004, DR N/A.
- W 631ac539d6 → 8e3612b0ed + Linux companion a94955ac…d59488 (evidence ac49d63508 incl. 30f3d643c5); E c279b6aa56 → 92ba78f9c1. No production delta since CRR-004. Approved plain desktop creation via normal tool and pinned guest pull confirmed. Source Pass remains historical; **Blocked** on material evidence, no rescoring. API-REV-001 remains Fail 47.1%.
- **F27-IMAGE — Unclear.** [API-11c](evidence/API-linux/API-11c-results.txt) L2 failed before desktop readiness during manifest HEAD. Public reason reaches the 300-character limit; no underlying cause shown. Not reasonably detectable by source review. AC-002 failure; AC-003/007 and all five 808:AC-012 rows unproven, not failed grant checks.
- **F27-SUPERVISION — API/E2E Local Fix if cleared.** [API-11d](evidence/API-linux/API-11d-method.txt) L2 blocked, API-16 monitor continuity lost, wrapper 143 with no proven child cause. Guest API 200 was stream start. [Abort](evidence/API-linux/API-11d-results.txt) followed [safety stop](evidence/API-linux/API-11d-stop.txt); neither reproduction nor resolution. Exact first-boot skip remains unproven.

#### Prior Finding Resolution

No open prior source findings. CR27-001/002 stay closed. Both API IDs above are new this round. FU-27-02 and FU-27-03 separate; no waiver.

- /solution_designer owns the primary evidence decision. Require continuous monitoring and safe stop despite wrapper loss before any newly authorized attempt. DEC-020/022 spent. No retry, investigation, merge or release. 164/240 carried + 5 min reserved for CRR-005 including handoff (07:39:38–07:44:38 UTC) = **169/240 min**, ≤71 min less any other active use. No reviewer scratch, tests, VM or job. Peak 10,625,433,600 B; 963,764,224 pre-existing B retained.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### CRR-006 — IR-005 · shared private readiness · 2026-12-13

- /implementation_engineer [handoff](implementation-handoff.md) → [code-review-report.md](code-review-report.md), Implementation Review round 6, **Full Re-Audit**: DS-001/002/007 shared cross-process request changes on both platforms. SR-012/013/015/019…028, DI-27-probe after API-11f, ARCH-REV-007 Pass (AR27-008 corrected), IR-005, API-REV-001, DR N/A. Medium / High unchanged.
- W de78c96233 → a0fc218fc5 (evidence 4e76241b9e; no new W runtime), E c279b6aa56 → 92ba78f9c1 → d63353133069c0f6256da309d08c3618c7a91551. Prior CRR-004 source Pass and CRR-005 failure-origin Blocked. Current **source Pass 10.0/10**, all eleven 10, no new source finding. No API pass. Reviewed P:430–448 and callers; same private pipes and guest identity, built-in server request, usable result + success + no abort. MP-27-11…13 established independently of refused process identity.
- Read [IMP-15…19](evidence/IR-005/): old vector rejected before scripted spawn, 79 selected pass (three excluded), local v4 archive 8e2708aa…800d9, server a9144f01…307e4. AST: 20 → 21 edges; only test → node:module, server 783/790. Bare node lookup 127 before execution, SD notified and explicitly cleared listed absolute parser only. No product loads, scratch, tests, VM or job by review.

#### Prior Finding Resolution

| IDs | Current disposition and evidence |
| --- | --- |
| CR27-001/002 | Remain resolved. IMP-18 confirms both QEMU disclosures and unchanged Mac CEL phrase on packed listing. |
| F27-IMAGE | Open, Unclear. Prior API-11c manifest failure; no fresh desktop request in 11e/f. Not corrected or explained by E5. |
| F27-SUPERVISION | API/E2E execution issue. Dual intervention and terminal receipts in 11f, but no complete guarded changed-build journey. Earlier loss remains recorded, no implied acceptance. |

- Proceed on source route to /api_e2e_engineer **with live HOLD** pending separate Linux SD decision. Report hashes/time for PTM. DEC-026 spent. API-REV-001 Fail and CRR-005 Blocked not superseded for validation. FU-27-02 FAILED/open. No merge or release. 248/300 min carried + 5 min for CRR-006 including overlap, lookup pause, review records and routing (10:35:53–10:40:53 UTC) = **253/300**, ≤47 min left less other active use. Preserve ≥23 for preparation, supervision and disposal; no new run authority.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### CRR-007 — IR-006 · computer pairing retry and per-address reasons · 2026-12-14

- /implementation_engineer [handoff](implementation-handoff.md) → [code-review-report.md](code-review-report.md), Implementation Review round 7, **Full Review of the SR-036 delta**. This area (server pairing) was not covered by earlier rounds, and the change alters a shared error shape and an unauthenticated route's answer. SR-012 (AC-002), SR-036, L49–51, ARCH-REV-008 Fail → ARCH-REV-009 Pass (AR27-009…012), IR-006, API-REV N/A, DR N/A. Medium / High unchanged.
- W source `8e471b5504..ba5ed1d174`. Reviewed at HEAD `4ca30ba325` and rechecked at `391af6096d` (base merge of origin/personal `0de9c32a7c`; the four source files are unchanged, later commits touch only the web probe and notes). E untouched.
- Result: **Fail 9.7/10**, category 1 = 7. New **CR27-003 (High, Design Impact)**: on the request-ID branch, the exempt `/rest/remote/pair` (`node-route-permissions.ts:61–65`, `remote.ts:136–141`) returns the per-address probe outcomes (`peer-pairing.ts:297–302`, `peer-client.ts:146–151,367–388`) to any caller. That lets an unauthenticated party classify addresses (closed, filtered, HTTP, unresolvable name) on the node's loopback and LAN. Design Change 1 asks for this "on every path". Suggested response: give the reasons only to an asker with a valid grant (:291–296); the request-ID form keeps the fixed text. All other categories 10. The retry, grant reuse, abortable pause, kept Stop and the asking side's validation are correct.
- Implementer's questions: all-or-nothing `addresses`, message-only truncation and logging of non-retried failures are accepted readings. The unchecked cast of a received entry's `code` (C2) is rejected as a finding because nothing reads it; the SD revision should settle its type.
- Checks: read IMP-20…27 and the SD merge checks (typecheck at baseline, 10804 unit tests, test catalog OK); no rerun needed (the merge does not reach these four files). Reviewer ran only a read-only TypeScript import parse of the four files: base vs HEAD added exactly the two planned edges (AR27-011). IMP-25 shows 0 new reciprocal pairs. No product run, test, build, VM or scratch.

#### Prior Finding Resolution

| IDs | Current disposition |
| --- | --- |
| CR27-001/002 | Remain resolved (extension unchanged this round). |
| F27-IMAGE / F27-SUPERVISION | Unchanged from CRR-005/006; not touched by SR-036. |

- Recipient: /solution_designer (Design Impact). After the revision: implementation, then a targeted source review of CR27-003, then API/E2E. No API/E2E start, live run, merge or release.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### CRR-008 — IR-007 · pairing reasons only for a grant holder · 2026-12-14

- /implementation_engineer [handoff](implementation-handoff.md) → [code-review-report.md](code-review-report.md), Implementation Review round 8, **Targeted Delta Review**. `3df6e4fab7..f7b6777596` touches only `peer-pairing.ts` (+17/−5) and its test (+55/−4), the file and behavior of CR27-003 and C2; HEAD `663b65e549` adds documents and evidence only. SR-012 AC-002, SR-036 + SR-037, ARCH-REV-010 Pass, IR-007, API-REV N/A, DR N/A. Medium / High package; Small round.
- Result: **Pass 10.0/10**, every category 10, no findings or Lows. Categories 3 and 6 carried from CRR-007; the others rechecked on the delta.
- Read only, no reviewer execution; IMP-28…38 still hold for `f7b6777596`. FU-27-08/09/10, added by implementation, also fail on the base's source and run no changed line, so they do not block. FU-27-02 no longer reproduces (IMP-32).

#### Prior Finding Resolution

| Finding | Prior status | Current status | Related revisions | Verification evidence |
| --- | --- | --- | --- | --- |
| CR27-003 | High, cat 1 = 7 | Resolved, 10 | CRR-007, SR-037, ARCH-REV-010, IR-007 | `peer-pairing.ts:298–304` checks the grant before probing; :311–313 give reasons only with a grant, and the request-ID form gets the fixed pre-SR-036 409. IMP-28: 4 new or changed cases fail on the CRR-007 source; IMP-29: they pass. |
| C2 (rejected observation) | Unchecked cast | Settled | SR-037 | `ERROR_CODES` is `Record<RemoteCollaborationSettingsErrorCode, true>` (:41–46), so the typecheck forces it to match the union; `isErrorCode` (:127–128); cast removed (:142). |

- Next: /api_e2e_engineer under the execution gate (rebuilt node images, RLY-02 ×5 or more, RLY-03…07, item 5; include the server e2e `pairing-requests-real-servers` and `node-access-model`, which touch this route), then /implementation_engineer informational. Mac parity is required before merge. No live run, merge or release authorized by review.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### CRR-009 — proportional test-code review after API-REV-002 Pass · 2026-12-14

- /api_e2e_engineer API-REV-002 Pass (RLY-01…07, attempt 4, 93.3%) → [api-e2e-test-review-report.md](api-e2e-test-review-report.md). Source basis CRR-008 Pass 10.0. SR-036/037, DEC-038/SR-039, IR-006/007, DR N/A. Medium / High unchanged.
- Reviewed W `e7f46ae865..3c707db871` test commits `320809e0aa`, `d63fe6cdb8`, `d38c2fc624`, `21589b6642`. The files are `tests/e2e/computers/computer-engine-relay-keyless-live.e2e.test.ts` and `helpers/engine-test-node.ts`, both in the computers catalog group. The changes: RLY-02's five creations with a valid `agentPackages`; RLY-06's restart on the same port (opt-in `samePort`, reusing the bootstrap's `port`) with an address-equality assertion; RLY-07 also waits for the peer removal before its unchanged strict end-state assertion.
- Result **Pass**, no findings, no follow-ups added. Read only; nothing rerun.

#### Prior Finding Resolution

None (first test-code review). Source findings CR27-001/002/003 remain resolved.

- Next: /delivery_engineer. Mac parity check required before merge; no release decision by review.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### CRR-010 — proportional test-code review after API-REV-003 · 2026-12-14

- /api_e2e_engineer API-REV-003 (SR-040/DEC-039, rerun at the merged base `f5f9e4695e`). Round result: Fail, solely QR-001 as measured (DEC-040 pending with the Solution Designer and the founder); every other in-scope AC is Proven (x64). → [api-e2e-test-review-report.md](api-e2e-test-review-report.md), round 2.
- Reviewed only that round's test commits. `3666fa94c4`: an observation-only runtime-install sample in RLY-06 of `computer-engine-relay-keyless-live.e2e.test.ts`. `dc9a0fcbaf`: `ExtensionDialogs.spec.ts` and `ExtensionCard.spec.ts`, plus the new `EngineRestartDialog.spec.ts`, which together cover the AC-005 Remove Cancel, AC-010 restart card and AC-012 Update card clicks.
- Ran `node scripts/test-catalog/check.mjs` at `c3d4a134ee`: OK (3610 files, 65 groups). I reused the API/E2E record for everything else, nothing else rerun.
- Result **Pass**, no findings, no follow-ups added. QR-001/DEC-040 is not a test-code matter and stays outside this review.

#### Prior Finding Resolution

None open.

- Next: /delivery_engineer. The Mac parity check is still required before merge. Review makes no release decision.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
