# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-001 handoff | N/A | Pass (10.0/10) | None |
| CRR-002 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-001 Fail (API-11, API-03) | Pass | Fail: implementation Local Fix ×2 | CR-853-01, CR-853-02 |
| CRR-003 | `code-review-report.md` | Implementation Review (Targeted Delta) / IR-002 handoff | Fail (CRR-002) | Pass (10.0/10) | CR-853-01, CR-853-02 resolved |
| CRR-004 | `code-review-report.md` | Implementation Review (Targeted Delta) / IR-003 (SR-007, DEC-014 copy) | Pass (CRR-003) | Pass (10.0/10) | None |
| CRR-005 | `api-e2e-test-review-report.md` | Test-code review / API-REV-002 Pass (W `577003baa6`) | N/A (first test review) | Pass | None |

## Revision Entries

### CRR-001 — IR-001 full source review: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IMP-01–08)
- Relevant solution revision IDs: SR-001 to SR-006
- Relevant architecture-review revision IDs: ARCH-REV-001 to ARCH-REV-004
- Relevant implementation revision IDs: IR-001 (W `835a3afe3a`; X `13a43e8`, `d143a2f`; R `f110fd8`, `4c984bb`)
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Pass, every category 10
- What changed in the review result and why: the initial result. These match the approved design and the data contract:
  - the work and server-life tokens;
  - the stop bound (SIGTERM, then SIGKILL at 4 s);
  - the prepare guard;
  - the secret and origin rules;
  - the C-7 order;
  - the C-4 single status source;
  - the REQ-019 desk ownership.

  The runtime and web import graphs, built with parsers, match the Dependency Rules.
- Supported product scenario / material-premise basis changes: None. Candidates C-01 to C-06 were rejected (design-accepted residuals, pre-existing code, or an unsupported concurrent workflow).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: the real Update, container (ASM-001/002), non-MLX and Windows, shared and third-party network paths, and ASM-003 are API/E2E's to prove.

### CRR-002 — Failure-origin review of API-REV-001: two runtime Local Fixes

- Canonical review report updated: `code-review-report.md` (the new "Latest Round" section and Latest Authoritative Result)
- Review entry point and round: API/E2E Failure-Origin Review, round 2
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; F-853-02 (API-11), F-853-01 (API-03)
- Relevant solution revision IDs: N/A
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: API-REV-001 (evidence commit `991220b172`)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-001)
- Current authoritative result: Fail; failure origin is implementation (R `transcription_server.py`)
- What changed in the review result and why:
  - **CR-853-01 (High, category 1):** on Windows, `watch_parent`'s pending `os.read(0,1)` blocks numpy's module load under faster_whisper until stdin ends (stacks and an A/B run in `API-11-windows.log`). The required invariant: no pending synchronous stdin read while the backend loads, at the first load and the idle reload; the lifeline is kept. Not reasonably detectable in source review.
  - **CR-853-02 (High, category 1):** the 401 sent before the announced body is read closes the connection with unread data, so the client gets EPIPE and X reports "cannot be reached" (`API-03-rotation.log:32`). The required invariant: within 25 MB, the early answer reaches the client. This was a CRR-001 review gap: the contract's F-2 note described this effect.
- Supported product scenario / material-premise basis changes: None. API-11 (UC-003/AC-011) and API-03 (UC-013/AC-005) are supported normal scenarios.

#### Prior Finding Resolution

None. CRR-001 had no findings.

- New or remaining finding IDs: CR-853-01, CR-853-02
- Material score or classification changes: CRR-001's category 1 score of 10 is superseded (two Highs). Classification: Local Fix ×2, owned by implementation.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: whether the idle reload on Windows loads new native libraries (the fix must hold either way); ASM-003 sizes stay with API/E2E.

### CRR-003 — IR-002 re-review: both runtime fixes resolved, Pass

- Canonical review report updated: `code-review-report.md` (the "Latest Round" section and Latest Authoritative Result)
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review` (R `4c984bb..b017a89`: `transcription_server.py` and its test only; W and X unchanged)
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IMP-09–11), CR-853-01, CR-853-02
- Relevant solution revision IDs: N/A
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-002)
- Current authoritative result: Pass
- What changed in the review result and why: the Windows watcher polls `PeekNamedPipe` with no pending read, for the process's whole life, and a stop during load prevents binding. Refused in-limit uploads are drained before the answer, and the key is still checked before any parse. Regression tests were added; the runtime suite passes (25 tests).
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-853-01 | Open (High, category 1) | Resolved in the source; Windows proof pending at API/E2E | IR-002, R `b017a89` | `transcription_server.py:146-160, 176-177`; `test_import_can_inspect_stdin_on_first_load_and_idle_reload` (effective on win32), `test_pipe_eof_during_and_after_warm_up` |
| CR-853-02 | Open (High, category 1) | Resolved | IR-002, R `b017a89` | `transcription_server.py:66-74, 83`; `test_refused_upload_gets_http_error_not_connection_reset`; IMP-11: 20/20 HTTP 401 on the real bundle |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 back to 10; overall 10.0
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: the Windows behavior is proven only by API/E2E's DEC-013 run (launcher, idle reload, lifeline).

### CRR-004 — IR-003 re-review: the size wording "up to 1.8 GB", Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review` (X `2af1da8..58bf77b`, six strings)
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IMP-12, IMP-13)
- Relevant solution revision IDs: SR-007 (DEC-014)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why: the six strings match the design and contract text exactly; no old wording remains, and no behavior changed. `npm test` passes 133/133 at `58bf77b`.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: None
- Material score or classification changes: None
- Recommended recipient: `/api_e2e_engineer` (six strings only); informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: none added. The Windows and API-03 proofs from CRR-003 are still API/E2E's.

### CRR-005 — Proportional test-code review of API-REV-002: Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: Successful API/E2E test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (API-REV-002, 96.7%)
- Relevant solution revision IDs: SR-007, SR-008
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-001–IR-003
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for test review (source review Pass, CRR-004)
- Current authoritative result: Pass
- What changed in the review result and why: the two updated durable tests (the real-release test and the extensions page probe) assert the approved 2.0.0 outcomes. These are an unconfigured install, preparation only after selection, the in-flight refusal with the cause's message and one upload, N-1 tracking within the 5 s bound, the draft kept, and the Update kept or the old version kept after a failed Update. Their recorded runs pass, and the test-catalog check is OK.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: the Windows file ACL (accepted, DEC-013). SR-008 delivery items (AC-017 policy, REQ-021/AC-021 beta order, DEC-015 version).
