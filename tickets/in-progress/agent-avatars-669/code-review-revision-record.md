# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001) | N/A | Pass | None |
| CRR-002 | `code-review-report.md` | API/E2E Failure-Origin Review, round 2 (API-REV-001 F-1) | Pass | Fail: implementation Local Fix | CR-001 (new) |
| CRR-003 | `code-review-report.md` | Implementation Review, round 3 (IR-002), Targeted Delta | Fail | Pass | CR-001 (resolved) |
| CRR-004 | `api-e2e-test-review-report.md` | API/E2E test-code review (API-REV-002 Pass) | Pass (CRR-003) | Pass | None |
| CRR-005 | `api-e2e-test-review-report.md` | Test-code review, round 2 (IR-003, delivery DR-002's Local Fix) | Pass (CRR-004) | Pass | None |

## Revision Entries

### CRR-001: initial implementation review of IR-001 (Pass)

- Canonical review report updated: `tickets/in-progress/agent-avatars-669/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` of `ea787a37b1..950061c296`
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-001, Large / High)
- Relevant solution revision IDs: SR-001, SR-002
- Relevant architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Pass, 9.3 / 10
- What changed in the review result and why:
  - The route's path comes only from the definition's folder and the fixed name, and it re-validates with a regular-file check, `O_NOFOLLOW`, the size limit and magic bytes.
  - The order and the user-picture rules each have one owner, and every input path refuses a package address.
  - One renderer and one reference-counted object-URL cache (a header, not the address, on the phone).
  - The five deviations hold.
  - My re-run: server 439 and web 597 tests passed.
- Supported product scenario / material-premise basis changes: S-1…S-4 established. C-1 and C-2 rejected after checks; C-3 held; C-4 noted.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: C-3 (a transient phone failure shows fallbacks for the session); C-4 (forms at the size limit).

### CRR-002: failure-origin review of API-REV-001 F-1 (a replaced picture keeps its version)

- Canonical review report updated: `tickets/in-progress/agent-avatars-669/code-review-report.md` ("Round 2 Failure-Origin Finding"); `follow-ups.md` (FU-002 added)
- Review entry point and round: API/E2E Failure-Origin Review, round 2
- Review scope: `N/A` (failure-origin). Read: `definition-avatar-file.ts` (`contentByPath`), `user-file-reply.ts:27`, and the F-1 evidence.
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` (commit `befbfcd154`): F-1 (AV-02)
- Relevant solution revision IDs: SR-002
- Relevant architecture-review revision IDs: ARCH-REV-002 (N-3)
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-001)
- Current authoritative result: Fail. The origin is implementation: CR-001, `Local Fix`.
- What changed in the review result and why:
  - The cache's change signal (size and mtime) misses a replacement with the same size in the same whole second, which tar produces, so `?v=` stays old and AC-001 fails for that input.
  - Adding `ctimeMs` and `ino` keeps N-3's purpose (no re-hash of an unchanged file) and fixes it, so this is not a design change. The pinning unit spec is rewritten to the purpose.
  - The shared user-file ETag has the same weakness: FU-002.
- **Review gap I own:** CRR-001 did not test N-3's signal against time-preserving replacements.
- Supported product scenario / material-premise basis changes: S-1 now includes package updates made by time-preserving tools.

#### Prior Finding Resolution

None (CRR-001 had no findings).

- New or remaining finding IDs: CR-001
- Material score or classification changes: runtime correctness is below 9.2 until CR-001 is fixed.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty:
  - FU-002 (the shared ETag);
  - C-3, measured by API/E2E (P-002, P-003) as held.

### CRR-003: targeted delta review of IR-002 (Pass)

- Canonical review report updated: `tickets/in-progress/agent-avatars-669/code-review-report.md` ("Round 3 Delta Verification")
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review` of `15ce70a640..fd7cf43cea` (`definition-avatar-file.ts` and its unit spec)
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-002); CR-001
- Relevant solution revision IDs: SR-002
- Relevant architecture-review revision IDs: ARCH-REV-002 (N-3)
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-002)
- Current authoritative result: Pass, 9.3 / 10
- What changed in the review result and why:
  - The cache identity is size, mtime, ctime and inode from one `lstat`.
  - The N-3 spec now states the purpose (untouched: not read again; replaced with the same size and time: read again), red on IR-001 and green now.
  - AV-02 with the pinned time is green (IMP-004).
  - My re-run: 154 tests passed.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (CRR-002) | Resolved | IR-002 `da2500e220` | IMP-004 (the unit case 1/17 red on IR-001, 17/17 green; AV-02 pinned 2/2 green in 3 runs); my re-run, 154 passed |

- New or remaining finding IDs: None
- Material score or classification changes: runtime correctness back to 9.3.
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty:
  - FU-002 (the shared ETag);
  - C-3 (measured);
  - C-4 (forms at the size limit).

### CRR-004: proportional review of the API/E2E test code (Pass)

- Canonical review report updated: `tickets/in-progress/agent-avatars-669/api-e2e-test-review-report.md` (new)
- Review entry point and round: API/E2E test-code review, round 1
- Review scope: `N/A` (test review) of `befbfcd154` and `1dd884ba3f`:
  - the server e2e spec;
  - D-002, D-003, P-002, P-003 and R-001 in `definition-avatars-probe.mjs`;
  - MSP-121 and its registration.
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-002 Pass, 95%)
- Relevant solution revision IDs: SR-002
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-003)
- Current authoritative result: Pass (test code)
- What changed in the review result and why:
  - The cases use the real pipelines and triggers and assert the requirements' properties.
  - R-001 and AV-02 are red on IR-001.
  - The schema `vi.mock` only memoizes, following an existing precedent.
  - P-002 and P-003 do not lock in the held C-3 limitation.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - FU-001 and FU-002;
  - C-3 (measured);
  - C-4 (forms at the size limit);
  - E-001 not rerun (the installed app bundles a pre-fix server; that case checks only the load source).

### CRR-005: test-code review of IR-003 (Pass)

- Canonical review report updated: `tickets/in-progress/agent-avatars-669/api-e2e-test-review-report.md` ("Round 2")
- Review entry point and round: test-code review, round 2
- Review scope: `N/A` (test review) of `893fd31d9c` (`org-container-stored.integration.test.ts`, case F-1)
- Triggering role, report path, and finding or scenario IDs: implementation engineer (IR-003, on delivery DR-002's request); IMP-005
- Relevant solution revision IDs: SR-002
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: DR-001, DR-002
- Prior authoritative result: Pass (CRR-004)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The integration case's expected shape follows S-4, with the real fixture IDs; its intent (the leaving tag; the row shows only while the unit runs) is unchanged.
  - The whole integration suite is green (IMP-005); I re-ran the file, 9/9.
  - No API/E2E rerun is needed.
- **Review gap I own:** CRR-001 did not grep the integration tests that pin the changed record shape.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer` (DR-003)
- Remaining risks or uncertainty: as in CRR-004.
