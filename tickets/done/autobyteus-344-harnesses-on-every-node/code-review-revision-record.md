# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-001 | N/A | Fail (Local Fix) | CR-001 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 / IR-002 (CR-001 fix) | Fail (Local Fix) | Pass | CR-001 |
| CRR-003 | `code-review-report.md` | API/E2E failure-origin review / API-REV-001 (API-10, NI-02) | Pass (CRR-002) | Fail — Local Fix (implementation) | CR-002 |
| CRR-004 | `code-review-report.md` | Implementation Review, round 4 / IR-003 (CR-002 fix) | Fail (CRR-003) | Pass | CR-002 |
| CRR-005 | `api-e2e-test-review-report.md` | Post-API/E2E test-code review, round 1 / API-REV-003 | Pass (CRR-004) | Pass | — |

## Revision Entries

### CRR-001 — Initial implementation review of node installs (IR-001)

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001); UC-001…UC-013
- Relevant solution revision IDs: SR-003, SR-004
- Relevant architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail — `Local Fix` owned by implementation
- What changed in the review result and why: first result. Every use case traced as Confirmed and every structural check passes. One Medium in Cleanup Completeness: `setAgentRuntimeNodeFactsForTests` is a production export only tests call (`DESIGN.md` rule 11, Principle 17). The module-cycle growth was checked and rejected as folder aggregation with no file-level cycle (C-01). The start-time and npm-cache races and the unreadable image version were rejected with probes (C-02, C-03, C-05).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001
- Material score or classification changes: overall 9.8; category 10 at 8 (CR-001); all others 10
- Recommended recipient: implementation engineer; then targeted delta review, then API/E2E
- Remaining risks or uncertainty: API/E2E's image, WSL, computer, upgrade and pwsh cases; FU-005 recorded

### CRR-002 — CR-001 fix verified (IR-002)

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. The delta `0252c3b306..9eb7b53e5b` touches only the policy file, its two consumers' inputs, two lines of the composition root, and three tests.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-002); CR-001
- Relevant solution revision IDs: SR-003, SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (Local Fix, CR-001)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The test-only setter is removed. The policy's rules are pure functions that the production readers call.
  - The composition root passes `installMode` and `checksAgentRuntimes` to their consumers, and the tests pass them directly.
  - Behavior is unchanged.
  - IMP-20…IMP-23 are green.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Medium, category 10) | Resolved | IR-002, `3260c9deb0` | Diff of `agent-runtime-node-policy.ts`; no `…ForTests` in `agent-runtime-installs/`; the pure rules have production callers; IMP-20…IMP-23 |

- New or remaining finding IDs: None
- Material score or classification changes: category 10 from 8 to 10; overall from 9.8 to 10
- Recommended recipient: API/E2E engineer; informational notice to the implementation engineer
- Remaining risks or uncertainty: unchanged (API/E2E's image, WSL, computer, upgrade and pwsh cases; FU-005)

### CRR-003 — Failure origin of API-10 and NI-02: concurrent installs share and delete one npm cache

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E failure-origin review, round 3
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-001); API-10, API-05 NI-02; AC-001, AC-004
- Relevant solution revision IDs: SR-003, SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-002 (code under test `3260c9deb0`)
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail — `Local Fix` owned by implementation (CR-002, High, category 1)
- What changed in the review result and why:
  - The failure is confirmed. Installs of different commands run at once by design. Each install deletes the shared `<store>/.npm-cache` when it finishes (`agent-runtime-node-installs.ts:246`).
  - That throws `ENOTEMPTY` (operation fails, staging left), breaks the other npm (`ENOENT` on rename), or leaves a damaged copy whose pre-switch check fails, wrongly skipping a good version.
- Review gap: CRR-001 rejected this as candidate C-03. My probe deleted the cache under one npm install and saw npm recover. It did not test our own `rmSync` racing another writer, nor npm's rename into a deleted folder. The concurrency was established by the design (per-command queues, DS-009 not awaited), so this was detectable in source review.
- Supported product scenario / material-premise basis changes: C-03 reclassified from Reject to Promote.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved (CRR-002) | Resolved | IR-002 | unchanged |

- New or remaining finding IDs: CR-002
- Material score or classification changes: category 1 from 10 to 7
- Recommended recipient: implementation engineer; then a targeted source review, then API/E2E (NI-02, API-10 first)
- Remaining risks or uncertainty: none new. API/E2E's durable test `agent-runtime-node-installs-container.e2e.test.ts` gets its test-code review after a passing run.

### CRR-004 — CR-002 fix verified (IR-003)

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review`. The delta `fbcb691ea7..101dad6637`: fix `6405ebe65a` in CR-002's three source files, their tests and the module doc; evidence in `101dad6637`.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-003); CR-002
- Relevant solution revision IDs: SR-003, SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-003, CR-002)
- Current authoritative result: Pass
- What changed in the review result and why:
  - Each npm install owns its cache beside its staging folder and removes it in a `finally`; no shared cache remains.
  - Staging is removed on every failure path.
  - A leftover cache from a killed server goes with the command's staging leftovers at the next start.
  - Overlap tests prove it; they were red on the old source (IMP-25). IMP-24, 26, 27 and 28 are green.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-002 | Open (High, category 1) | Resolved | IR-003, `6405ebe65a` | Diff; grep shows no shared `.npm-cache`; `finally` cleanup; overlap and throw tests; IMP-24…IMP-28 |
| CR-001 | Resolved (CRR-002) | Resolved | IR-002 | unchanged |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 from 7 to 10; overall 10
- Recommended recipient: API/E2E engineer (NI-02 and API-10 first, on a rebuilt server package); informational notice to the implementation engineer
- Remaining risks or uncertainty: the end-to-end proof is API/E2E's rerun; no real concurrent run was repeated in implementation (machine load)

### CRR-005 — Test-code review of the API/E2E suites (API-REV-003)

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: post-API/E2E test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-003); API-05 NI-01…NI-06, API-12 CMP-01/CMP-09
- Relevant solution revision IDs: SR-003, SR-004
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-003 (code unchanged since `6405ebe65a`)
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004, implementation review)
- Current authoritative result: Pass
- What changed in the review result and why: reviewed the added container suite, the updated computer-live suite (CMP-01 assertions, CMP-09) and the `TEST-CATALOG.md` text. The assertions prove AC-003, AC-005…AC-007, T-1 and C-10 (incl. the CR-002 regression). The entry points are real, and the tests isolate and clean up after themselves.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None (no prior test-review finding).

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: delivery engineer
- Remaining risks or uncertainty: WSL on a real Windows PC and the desktop window covered only by the plan's stated evidence (API/E2E); the container suite needs an image older than the vendors' newest versions
