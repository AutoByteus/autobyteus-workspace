# Code Review Revision Record — autobyteus-770

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) is authoritative for its current result. This record indexes every completed review result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001, T-1) | N/A | Fail (9.7; category 1 = 7, category 11 = 9.5) | F-1, F-2, F-3 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (IR-002, SR-007, T-1) | Fail | Pass (9.95; category 11 = 9.5) | F-1, F-2, F-3 resolved; F-4 (Low) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review (API-REV-001, AC-007) | Pass (CRR-002) | FO-1 Design Impact; FO-2 Unclear | FO-1, FO-2 (C-4 confirmed); F-4 still open |
| CRR-004 | `code-review-report.md` | Implementation Review, round 3 (IR-003, SR-008/009) | FO-1 Design Impact; FO-2 Unclear | Pass (10) | FO-1, FO-2, F-4 resolved; none new |
| CRR-005 | `api-e2e-test-review-report.md` | Test-code review after API-REV-002 Pass (durable tests of both API/E2E rounds) | N/A (first test review) | Fail (two comment-only Local Fixes) | TF-1, TF-2 |
| CRR-006 | `api-e2e-test-review-report.md` | Test-code re-review after API-REV-003 (TF-1, TF-2 fixes) | Fail | Pass | TF-1, TF-2 resolved |

## Revision Entries

### CRR-001 — T-1 implementation review: structure sound, the package fails long account names and omits the disk figure

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail. Reviewed superrepo `ceed7e2364` (base `526161cb80`), extensions `b6a52ca`/`3c198f0`, skills `6145f6a`.
- What changed in the review result and why: initial result. madge (`evidence/code-review/CR-01-madge-graph.txt`) shows no forbidden edge and no new or grown cycle; the four recorded deviations hold. F-1 and F-2 break UC-001 (REQ-001, REQ-004/AC-001); F-3 corrects a handoff risk statement.
- Supported product scenario / material-premise basis changes: S-1 (long account name) and S-2 (card cost) promoted; S-3 (Remove during an engine start) held as Unclear for the Solution Designer.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: F-1 (High, cat. 1), F-2 (High, cat. 1), F-3 (Low, cat. 11)
- Material score or classification changes: N/A (initial)
- Recommended recipient: `/implementation_engineer` (Local Fix)
- Remaining risks or uncertainty: C-4/S-3 Remove during an engine start (Residual Risks); R-F and the live criteria with API/E2E; base not merged.

### CRR-002 — T-1 round 2: F-1…F-3 resolved through SR-007's short folder; Pass with one Low

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Full Re-Audit` of the round-2 changes (SR-007 changes `ServerPartHost.load`, `ExtensionStateStore` and the part context); the unchanged computers side carried from CRR-001
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-002), CRR-001 F-1…F-3
- Relevant solution revision IDs: SR-006, SR-007
- Relevant architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass. Reviewed superrepo `c8481d8492` (base `526161cb80`; `a1a4c76355` documents only), extensions `2950057`/`c41988b`, skills `6145f6a`.
- What changed in the review result and why: SR-007's `ctx.shortDir` (`<app data>/vm/<6 hex>`, engine role only, kept on Update, deleted before `<id>/` on Remove and in the sweep) and the package's checks resolve F-1; the card text resolves F-2; Known Risks resolves F-3's Remove case. madge rerun (`evidence/code-review/CR-02-madge-graph-r2.txt`): one edge more than CR-01, `extension-install-sweep → installed-extension`, no forbidden edge, no new or grown cycle. New F-4: the Update bullet of Known Risks is wrong (the old module's queued stop still stops the VM once its start ends); my CRR-001 F-3 text had the same error.
- Supported product scenario / material-premise basis changes: S-1 and S-2 now pass; S-5 (handoff contract) added for F-4; S-3/C-4 still held as Unclear.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| F-1 | Open, High, cat. 1 | Resolved | `server-part-host.ts:138`; `extension-state-store.ts:35`; `index.mjs:82-90`, 106-116, 400, 435; package tests at the 103/104-byte boundary and through a symlink; arithmetic 69 + n < 104 |
| F-2 | Open, High, cat. 1 | Resolved | `extension.json:4`, 15; package description test (en, zh-CN); README; design C-1 l.40 |
| F-3 | Open, Low, cat. 11 | Resolved | handoff Known Risks l.145-148 (Remove case right) |

- New or remaining finding IDs: F-4 (Low, cat. 11)
- Material score or classification changes: category 1 7 → 10; category 11 stays 9.5 (F-3 resolved, F-4 opened); overall 9.7 → 9.95
- Recommended recipient: `/api_e2e_engineer` (primary), then `/implementation_engineer` (informational, F-4)
- Remaining risks or uncertainty: C-4/S-3 Remove during an engine start; the 65-byte app data bound (test nodes, note 5); the real VM install, R-F and the live criteria with API/E2E; base not merged.

### CRR-003 — Failure-origin review of API-REV-001's two AC-007 failures: the provider's stop reaches core after Docker is gone

- Canonical review report updated: `code-review-report.md` (section "Latest Result: CRR-003" at the top)
- Review entry point and round: API/E2E Failure-Origin Review, API/E2E round 1
- Review scope: the failing cases CEL-11 and the CEL-10 probe, their evidence, and the smallest code paths (`extension-manager.ts` Off/unload/remove, `computer-manager.ts` create cleanup/`removeClaimed`/`engineStopped`, `computer-engine.ts`, the package queue); no general re-audit
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-001), CEL-11, CEL-10 probe
- Relevant solution revision IDs: SR-006, SR-007
- Relevant architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-002 Pass (source review)
- Current authoritative result: FO-1 `Design Impact`, FO-2 `Unclear`; both to the Solution Designer. Established by reading the code against API/E2E's live reproduction (branch `codex/autobyteus-770-api-e2e` `b9630189d6`; source = `c8481d8492`).
- What changed in the review result and why: FO-1: DS-004 tells listeners only after the part's stop, so on Off (and Update/Remove) the VM dies before `forget`; a starting computer's own cleanup claims the record, calls `docker rm` on the dead engine, and leaves it `removing`, which `engineStopped` skips. DS-004 step 3's stated mechanism does not hold. FO-2: Remove during the VM's boot deletes the short folder under the running `limactl`, fails `fs.rm(<id>/)` with ENOTEMPTY (state entry kept, folder left, item `notInstalled`), and leaves the hostagent running. Review gap recorded for FO-1 (the `starting` path of DS-004 step 3 was traceable in CRR-001/002) and partly for FO-2.
- Supported product scenario / material-premise basis changes: FO-1 Supported Explicit Edge (AC-007, DS-004 step 3). S-3/C-4 now evidenced; its supportedness stays Unclear for the Solution Designer.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| F-4 | Open, Low, cat. 11 | Still open (not in this review's scope) | — |
| C-4 (held) | Hold for Evidence | Evidenced → FO-2 (Unclear) | CEL-10-probe.json, process-samples.log |

- New or remaining finding IDs: FO-1 (Design Impact), FO-2 (Unclear); F-4 (Low) carried
- Material score or classification changes: CRR-002's category 1 rationale for UC-007 is corrected (no rescoring at this entry point)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the same ordering applies to Update and Remove with a starting computer (not run live); FU-770-05 and FU-770-06 as API/E2E recorded.

### CRR-004 — T-1 round 3: core lets go of the engine before its provider stops; Pass

- Canonical review report updated: `code-review-report.md` (rewritten for this result; CRR-001…003 stay here)
- Review entry point and round: Implementation Review, round 3
- Review scope: `Full Re-Audit` of the round-3 changes (DS-004's spine, `onStopping`, `release`/epoch, `unload`'s result, the package's action queue); the unchanged parts carried from CRR-002
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-003); CRR-003 FO-1, FO-2; CRR-002 F-4
- Relevant solution revision IDs: SR-008, SR-009
- Relevant architecture-review revision IDs: ARCH-REV-004, ARCH-REV-005
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-003 (FO-1 Design Impact, FO-2 Unclear)
- Current authoritative result: Pass, 10 in every category. Reviewed superrepo `5c8e5f0a48` (base `526161cb80`; `45d22ebd5f` documents only), extensions `ac4ed3d`, skills `6145f6a`. CRR-003 cherry-picked onto this branch as `311268268f`.
- What changed in the review result and why: SR-008/009 implemented as designed. Off, Update and Remove mark the extension, await the stopping listeners, then stop the part. `engineStopping` releases the engine at once, so every removal skips Docker without the engine queue. An older-epoch start never connects. Remove and Update go on only after a finished stop, else `EXTENSION_STOP_FAILED`. The package's stops cancel a start (the group is killed, the Docker wait ended, the instance forced), and the lifecycle stop waits behind nothing. madge (`evidence/code-review/CR-03-madge-graph-r3.txt`): three edges more than CR-02, all from the new `extension-stopping-listeners.ts` inside `extensions/`; no forbidden edge, no new cycle.
- Supported product scenario / material-premise basis changes: S-3 now Supported Explicit Edge (SR-008); C-15 (host agent under a cancel on a real VM) held for API/E2E's CEL-10 case.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| FO-1 | Design Impact | Resolved in code (live rerun: API/E2E CEL-11) | `extension-manager.ts:191-192`, 521-529; `computer-engine.ts:72-73`, 96-100; `computer-manager.ts:302-304`; manager test "FO-1: stopping while a computer's container starts…" |
| FO-2 | Unclear | Decided supported (SR-008); resolved in code (live: API/E2E CEL-10 durable case) | `extension-manager.ts:152-160`; `EXT/…/index.mjs:473-516`; package tests on cancel and bound |
| F-4 | Open, Low, cat. 11 | Resolved | handoff Known Risks "A stop during the engine's start (IR-003…)" |

- New or remaining finding IDs: none
- Material score or classification changes: category 11 9.5 → 10 (F-4 resolved); overall 10
- Recommended recipient: `/api_e2e_engineer` (primary), then `/implementation_engineer` (informational)
- Remaining risks or uncertainty: C-15 on a real VM; the API/E2E branch predates IR-003 (a comment naming `engineStopped` in `computer-engine-live.e2e.test.ts`, and the `forget` stub in `run-binding-deletion-computers.integration.test.ts` that IR-003 also changed); the 65-byte app data bound; base not merged.

### CRR-005 — Test-code review of API/E2E rounds 1 and 2: sound tests, two stale comments

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: the ten durable test paths changed in API-REV-001 and API-REV-002 (`git diff 188e13049a 23b69d0496 -- autobyteus-server-ts/tests`); no live rerun
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-002 Pass, 95%)
- Relevant solution revision IDs: SR-008, SR-009
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for test review (source review CRR-004 Pass)
- Current authoritative result: Fail, two comment-only `Local Fix` findings for API/E2E. Branch `codex/autobyteus-770-api-e2e` `23b69d0496`.
- What changed in the review result and why: the tests enter through real triggers (built nodes, real tool calls, the Extensions mutations, the shipped package, the real VM), assert product outcomes, share `helpers/test-engine.ts`, and clean up by exact names. The fixture's `callTool` fix matches `@modelcontextprotocol/client` 2.3.1. No assertion was weakened (CFA-08 and CMP-07 still assert the container gone, now at the engine's next start, per DS-006). TF-1: `computer-engine-live.e2e.test.ts`'s index and `describe` title stop before round 2 (CEL-10, 12, 13 missing; CEL-11's ending wrong; the order not stated). TF-2: `computer-desktop-live.e2e.test.ts`'s header says a stand-in provider where the code mocks `ComputerEngineRole`.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None (first test review).

- New or remaining finding IDs: TF-1, TF-2
- Material score or classification changes: N/A (no scorecard for this entry point)
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: C-15's millisecond window (not reachable through real use; named for delivery by API/E2E); AC-001 on a clean macOS account (user); AC-010 (T-2). Record note: the R-B follow-up my CRR-003 entry calls FU-770-05 is now FU-770-07, after API/E2E's renumbering.

### CRR-006 — Test-code re-review: TF-1 and TF-2 resolved; Pass

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E Test-Code Review, round 2
- Review scope: `git diff 6472f0cf1a a69d192b9c`: comments in `computer-engine-live.e2e.test.ts` and `computer-desktop-live.e2e.test.ts`, and CEL-11's `finally` cleanup
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-003), CRR-005 TF-1, TF-2
- Relevant solution revision IDs: SR-008, SR-009
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-005)
- Current authoritative result: Pass. Branch `codex/autobyteus-770-api-e2e`, test commit `a69d192b9c`, record `91a00d4ac9`.
- What changed in the review result and why: the engine suite's index lists every case with its run order and matches the case bodies; the desktop suite's header says it mocks `ComputerEngineRole` and where the real role is proven; CEL-11's `finally` no longer asserts, so it cannot hide the case's own failure. Typecheck at baseline (API/E2E, fresh clone).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| TF-1 | Local Fix (API/E2E) | Resolved | `computer-engine-live.e2e.test.ts` l.8-51 (index and gate), l.368 (`describe`) at `a69d192b9c` |
| TF-2 | Local Fix (API/E2E) | Resolved | `computer-desktop-live.e2e.test.ts` l.4-9 (header), l.74 (comment above `vi.mock`) at `a69d192b9c` |

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: as API-REV-002/003 record. C-15's millisecond window between the host agent's launch and its pid file; AC-001 on a clean macOS account (user); AC-010 (T-2); FU-770-06 (urgent, sent); FU-770-07 (R-B); the base is not merged.
