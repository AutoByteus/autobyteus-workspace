# Code Review Revision Record — autobyteus-127 `anthropic-many-image-limit`

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) is authoritative for its current result. This record is the concise history.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001) | N/A | Fail — Local Fix, 9.8/10 (category 10 = 8) | CR-001 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2, Targeted Delta Review (IR-002) | Fail (CRR-001) | Pass, 10/10 | CR-001 (resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review, round 3 (API-REV-001, API-F01) | Pass (CRR-002) | Fail — Local Fix (implementation), review gap recorded | CR-002 (new, High) |
| CRR-004 | `code-review-report.md` | Implementation Review, round 4, Targeted Delta Review (IR-003) | Fail (CRR-003) | Pass, 10/10 | CR-002 (resolved) |
| CRR-005 | `api-e2e-test-review-report.md` | Proportional test-code review after API-REV-002 Pass | Pass (CRR-004) | Not Applicable (no durable test changed) | None |

## Revision Entries

### CRR-001 — Initial source review of Claude outbound image preparation

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001, HEAD 6bec9a1ae7)
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail (Local Fix). Runtime correctness, data contract, spines, ownership, dependencies (module-cycles: no new pair), interfaces, files, naming and tests pass with code evidence; category 10 fails on CR-001.
- What changed in the review result and why: initial baseline.
- Supported product scenario / material-premise basis changes: none; S-1..S-4 confirmed from the requirements, S-5 is DESIGN.md rule 11.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (Medium, category 10): omission reasons that no production code reads — new `FitResult`/`PreparedImage.reason`, and pre-existing `MediaInputDiagnostic.mediaType`/`.reason` in the touched sanitizer.
- Material score or classification changes: N/A (baseline). Categories 1–9 and 11 = 10; category 10 = 8.
- Recommended recipient: implementation engineer; then Targeted Delta Review, then API/E2E.
- Remaining risks or uncertainty: R-001..R-006 as accepted by the design; live, platform and built-server checks remain API/E2E scope.

### CRR-002 — CR-001 resolved: omission results carry only what production reads

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` — `git diff c1f45ab961..0e43ee51ba -- autobyteus-ts` stays within CR-001's files (worker, fitter, sanitizer, assembler log line, their tests); 7abdd4e1ff is docs only.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-002, HEAD 7abdd4e1ff), CR-001
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: CR-001 verified resolved in the code; category 10 back to 10; other categories carried from CRR-001.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Medium, category 10) | Resolved | IR-002, 0e43ee51ba | Refusals `{ ok: false }` at every site; diagnostics `string[]`; removed types have no references (grep src, server); messages byte-identical; worker-failure warning kept; exact-string tests plus one assembler warning test; IMP-20 39 passed, IMP-21 0 errors, IMP-25 no new pair |

- New or remaining finding IDs: none.
- Material score or classification changes: category 10 from 8 to 10; overall 9.8 to 10. No classification change (Medium / High).
- Recommended recipient: API/E2E engineer; informational note to implementation engineer.
- Remaining risks or uncertainty: unchanged from CRR-001 (R-001..R-006; live, platform and built-server checks are API/E2E scope). Design-spec fit-result rows need a Solution Designer sync (flagged in the handoff).

### CRR-003 — API-F01: Vite rejects the image worker URL

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`, API-03 / API-F01 (AC-009, AC-010); evidence `evidence/API-03.log`, `evidence/API-03V.log`
- Relevant solution revision IDs: SR-004, SR-005 (wording only)
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-002 (source 0e43ee51ba)
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail — Local Fix, implementation engineer
- What changed in the review result and why: `pnpm test:conversation-order` (a suite TESTING.md requires) cannot collect, because Vite's `vite:worker-import-meta-url` rejects `new Worker(new URL(`./image-fit-worker${ext}`, import.meta.url))` at `image-fitter.ts:132`. The reviewer reproduced it with the plugin directly: source and dist FAIL, the `embedding-model-runner.ts` precedent (URL built in `workerUrl()`) OK. Origin: implementation defect introduced by this change, plus a review gap: CRR-001 called the precedent "the same pattern" without comparing the lines, and nobody selected the Vite-collected importer.
- Supported product scenario / material-premise basis changes: none. The basis is the governing contract (AC-009 plus the TESTING.md suite).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved (CRR-002) | Resolved (unchanged) | IR-002 | Source unchanged since 0e43ee51ba |

- New or remaining finding IDs: CR-002 (High, category 1).
- Material score or classification changes: category 1 falls to 7 while CR-002 is open (score rationale only; no scorecard in a failure-origin round). Classification stays Medium / High.
- Recommended recipient: implementation engineer. Stage-gap check for TESTING.md (API/E2E-owned), to be added in this ticket.
- Remaining risks or uncertainty: API-03's NAS-80 and native-input-history failures are pre-existing (FU-004, FU-005), already forwarded; outside this ticket.

### CRR-004 — CR-002 resolved: worker URL built before the Worker constructor

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review` — the only change outside `tickets/` since e5cc76c864 is `image-fitter.ts` +3/−1 (e2c3b93e87)
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-003, HEAD 096a265a9f), CR-002 / API-F01
- Relevant solution revision IDs: SR-004, SR-005
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-003)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: CR-002 verified resolved. The reviewer's Vite transform rerun passes on source and rebuilt dist. Conversation-order passes 85/85 (IMP-29); worker suites (IMP-30) and fresh packaged deploy digests (IMP-33) are unchanged from IMP-09.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-002 | Open (High, category 1) | Resolved | IR-003, e2c3b93e87 | `/tmp/cr127/ab.mjs` OK on source and dist; IMP-26 red → IMP-28 green; IMP-29 85 passed; IMP-30 27 passed; IMP-33 same digests, 0 `.node` files |
| CR-001 | Resolved | Resolved (unchanged) | IR-002 | No change in its files |

- New or remaining finding IDs: none.
- Material score or classification changes: category 1 back to 10; overall 10. Classification unchanged (Medium / High).
- Recommended recipient: API/E2E engineer (rerun API-03, run API-05..10, add the TESTING.md stage-gap rule in this ticket); informational note to implementation engineer.
- Remaining risks or uncertainty: R-001..R-006 as before; FU-004/FU-005 are pre-existing and outside this ticket.

### CRR-005 — Test-code review after API-REV-002: no durable test changed

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/api-e2e-test-review-report.md`
- Review entry point and round: proportional test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-002 Pass, evidence commit b664e03906)
- Relevant solution revision IDs: SR-007
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004, source review)
- Current authoritative result: Not Applicable. No durable test file was added, updated or removed (`git diff --stat 5ae20e14f3..b664e03906` outside `tickets/` lists only `TESTING.md`). The TESTING.md stage-gap rule (6c8ca14ac4) was checked and is correct.
- What changed in the review result and why: first test review.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None (no prior test-review finding; CR-001 and CR-002 stay resolved, and the source has not changed since e2c3b93e87).

- New or remaining finding IDs: none.
- Material score or classification changes: none.
- Recommended recipient: delivery engineer.
- Remaining risks or uncertainty: as reported by API/E2E. One cache restart and one thinking retry on first send; latency of the first reduction and of Stop; EXIF orientation; an oversized GIF becomes its first frame; validated on the Linux arm64 host only. FU-004 and FU-005 are pre-existing.
