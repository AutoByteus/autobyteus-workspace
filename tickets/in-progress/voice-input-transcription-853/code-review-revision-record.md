# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-001 handoff | N/A | Pass (10.0/10) | None |
| CRR-002 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-001 Fail (API-11, API-03) | Pass | Fail: implementation Local Fix ×2 | CR-853-01, CR-853-02 |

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
