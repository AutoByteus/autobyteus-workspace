# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001) | N/A | Pass | None |
| CRR-002 | `code-review-report.md` | API/E2E Failure-Origin Review, round 2 (API-REV-001 F-1) | Pass | Fail: implementation Local Fix | CR-001 (new) |
| CRR-003 | `code-review-report.md` | Implementation Review, Targeted Delta, round 3 (IR-002) | Fail | Pass | CR-001 (resolved) |
| CRR-004 | `api-e2e-test-review-report.md` | API/E2E Test Review, round 1 (API-REV-002) | N/A | Pass | None |

## Revision Entries

### CRR-001: initial implementation review of IR-001 (Pass)

- Canonical review report updated: `tickets/in-progress/message-sender-677/code-review-report.md`; `follow-ups.md` (FU-002 added)
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` of `a6fbab07eb..4e8f1d9fbf`
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-001, Large / High)
- Relevant solution revision IDs: SR-001…SR-003
- Relevant architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Pass, 9.4 / 10
- What changed in the review result and why:
  - The delegation packet is a present-as-notice input published once forwarded, through the run's own path, on every run kind, with the model's input unchanged.
  - The peer mark is set only from the authenticated peer.
  - The migration is safe for the founder's data: it runs before any run, matches full frozen shapes only, keeps untouched lines' text, follows backup → atomic rewrite → verify → delete, restores on failure, is idempotent on retry, and leaves unparseable files untouched.
  - The deviations hold. Deviation 3 follows the design's "runs of this node", so the peer-run label is FU-002.
  - My re-run: server 2,435, autobyteus-ts 32 and web 612 tests passed.
- Supported product scenario / material-premise basis changes: S-1…S-4 established (S-4 leads to the follow-up).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: C-2 (a UTF-8 re-encode note), C-3 (whole-file reads; largest measured 42 MB).

### CRR-002: failure-origin review of API-REV-001 F-1 (the golden snapshots)

- Canonical review report updated: `tickets/in-progress/message-sender-677/code-review-report.md` ("Round 2 Failure-Origin Finding")
- Review entry point and round: API/E2E Failure-Origin Review, round 2
- Review scope: `N/A` (failure-origin). Read: `memory-ingest-input-processor.ts:50-66` and the F-1 diff.
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` (commits `f05efb973a`, `ddfbcdad91`): F-1
- Relevant solution revision IDs: SR-003
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-001)
- Current authoritative result: Fail. The origin is implementation: CR-001, `Local Fix`.
- What changed in the review result and why:
  - `peerOwnerNode: null` reaches `ingestUserMessage` for an ordinary message, where its siblings are `undefined`. That changes the pinned options from `{}`, so the golden event sequences are red.
  - The fix is `?? undefined`; the goldens stay as they are.
- **Review gap I own:** I didn't run autobyteus-ts's integration tests.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None (CRR-001 had no findings).

- New or remaining finding IDs: CR-001
- Material score or classification changes: cleanup completeness is below 9.2 until CR-001 is fixed (a red suite).
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: FU-001 and FU-002; the held notes C-2 and C-3.

### CRR-003: targeted delta review of IR-002 (Pass)

- Canonical review report updated: `tickets/in-progress/message-sender-677/code-review-report.md` ("Round 3 Targeted Delta Review"); evidence in `evidence/code-review/CRR-003/`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta` of `ff9d725104` (one source line, two unit expectations)
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-002, IMP-08): CR-001
- Relevant solution revision IDs: SR-003
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-002)
- Current authoritative result: Pass, 9.4 / 10
- What changed in the review result and why:
  - `?? undefined` makes the key absent for this node's person; the goldens pass unchanged.
  - The unit expectations that had pinned `null` are reverted.
  - I ran the whole autobyteus-ts script: the only failures are live LM Studio tests. Three of them fail identically on the base. The fourth passes alone on the branch (it timed out under the parallel run).
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| CR-001 | Resolved | `ff9d725104`; the goldens 12/12 unchanged; IMP-08; `evidence/code-review/CRR-003/branch-isolated.log` |

- New or remaining finding IDs: None
- Material score or classification changes: cleanup completeness restored (≥ 9.3); overall 9.4.
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty:
  - C-2 and C-3 (notes); FU-001 and FU-002.
  - The live LM Studio tests that fail on the base are an environment condition outside this ticket.

### CRR-004: API/E2E test-code review after API-REV-002 (Pass)

- Canonical review report updated: `tickets/in-progress/message-sender-677/api-e2e-test-review-report.md` (new); evidence in `evidence/code-review/CRR-004/`
- Review entry point and round: API/E2E Test Review, round 1
- Review scope: the durable test code from `f05efb973a`: `message-sender-upgrade.e2e.test.ts` (added) and `message-sender-probe.mjs` (updated)
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-002, `c70c65247f`): UP-001, UP-002, O-001, O-002, D-004, P-001 rows
- Relevant solution revision IDs: SR-003
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A (first test review)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The upgrade E2E proves AC-004 on data the released build wrote through its real paths, line by line, with negative controls, failure and retry, and idempotence. I re-ran it against the released base build: 2/2.
  - The probe additions prove the Org and pending-peer rows through real turns.
  - Notes N-1 and N-2 only.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None (no prior test-review findings).

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - FU-001 and FU-002; C-2 and C-3.
  - The pre-existing Org-root e2e failures and the live LM Studio tests (environment conditions).
