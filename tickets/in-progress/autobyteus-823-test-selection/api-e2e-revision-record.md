# API/E2E Revision Record: autobyteus-823

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md`, round 1 | SR-009, ARCH-REV-005, IR-002, CRR-002 | N/A | Fail / 88% |
| API-REV-002 | Code reviewer, `code-review-report.md`, round 2 | SR-011, ARCH-REV-007, IR-003, CRR-004 | Fail / 88% | Pass / 94% |

## Revision Entries

### API-REV-001 — Baseline: the reorganization holds; 18 files have a key whose command does not run them

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (CRR-002 Pass), round 1.
- Triggering finding or case IDs: none (first round).
- Related revision IDs: SR-007, SR-008, SR-009; ARCH-REV-005; IR-001, IR-002; CRR-001, CRR-002.
- Why recorded: first completed API/E2E result.
- Coverage decisions or durable test paths changed: none. One durable case is planned after the repair of F-1 (key pinned to command).
- Cases: API-00 to API-23.
- Commands, environment, broader validation: own clone at `ebd6b9df3a`; fresh-start mac arm64 build; live phone and desktop probe runs; librarian journeys; trial merges of four unmerged branches. IMP-07, 08, 12, 16, 17, 18 reused.

#### Prior Failure Resolution

None.

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/api-e2e/`, `follow-ups.md` (FU-010).
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 88%
- New failure IDs: F-1 (API-05, API-06; REQ-005, UC-006), F-2 (API-08; REQ-001)
- Recommended owner: Solution Designer for F-1 (`Design Impact`, preliminary); implementation engineer for F-2 (`Local Fix`)
- Remaining risks and untested scope: live provider suites (FU-008); iOS, Android and Linux Go test runs; `release:test` (delivery).
- Cleanup: scratch folder `/private/tmp/api823.vk9A3Q` deleted after the evidence was copied; no process left running.

### API-REV-002 — Every key's command now reaches its files; both round 1 failures resolved

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (CRR-004 Pass), round 2.
- Triggering finding or case IDs: F-1 (API-05, API-06), F-2 (API-08).
- Related revision IDs: SR-010, SR-011; ARCH-REV-006, ARCH-REV-007; IR-003; CRR-003, CRR-004.
- Why recorded: second completed API/E2E result.
- Coverage decisions or durable test paths changed: none. The durable case planned in round 1 is covered by the
  implementation's `catalog.test.mjs` cases, because the key is now derived from imports and scripts.
- Cases: reran API-01, 04 (part), 05, 06, 07, 08, 10 (part), 14, 15 (part); new API-24 (edits are comments only) and
  API-25 (13 desktop modules live); reused API-02, 03, 09, 11–13, 16–21.
- Commands, environment, broader validation: own clones of `240a5b098d` and `0c5c22e231`; 13 desktop modules under
  their key commands; one phone case per module; packed starter verification; trial merges with `origin/personal`
  `fba99dbaf6` and four branches.

#### Prior Failure Resolution

| Failure | Cases | Now | Proof |
| --- | --- | --- | --- |
| F-1: a key's command did not run 18 files | API-05, API-06, API-25 | Resolved | 13 desktop modules ran under their keys; phone key only on modules the probe imports; `test:engine-config` 33/33; packed starter runs its test |
| F-2: 7 `Code:` paths did not exist | API-08 | Resolved | 294 locations, 0 missing |
| O-1: plain `rm` passed the check | API-07 J6 | Resolved | exit 1 |
| O-2: 29 stale comment paths | API-04 | Resolved | 0 stale |

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`,
  `api-e2e-test-progress.md`, `evidence/api-e2e/`, `follow-ups.md` (FU-011 renumbered; FU-012 to FU-016 added).
- Prior result and confidence: `Fail`, 88%
- Current result and confidence: `Pass`, 94%
- New failure IDs: none in scope. Older failures met on the way: SSR-002 (FU-012) and SW-dirty (FU-013) fail on the
  base too; MSP-789-1 fails after MSP-781-1 only, on the base too (FU-016).
- Recommended owner: none
- Remaining risks and untested scope: live provider suites and the phone live-order cases; iOS, Android and Linux Go
  test runs; `release:test` (delivery); the merge notes for `context-file-cases-708` and
  `autobyteus-792-windows-computer-engine`.
- Cleanup: scratch folder `/private/tmp/api823r2.ZBaUUM` and one leftover probe folder deleted; no process left.
