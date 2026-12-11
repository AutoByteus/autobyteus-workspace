# Code Review Revision Record — autobyteus-774

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001) | N/A | Pass (9.8/10) | CR-001, CR-002, CR-003, CR-004 (all Low) |
| CRR-002 | `code-review-report.md` | API/E2E Failure-Origin Review (API-REV-001, API-06) | Pass (CRR-001) | Design Impact → Solution Designer | CR-005 (High, new) |
| CRR-003 | `code-review-report.md` | Implementation Review, round 3 (IR-002) | Design Impact (CRR-002) | Pass (10/10) | CR-001..CR-005 resolved |
| CRR-004 | `code-review-report.md` | Implementation Review, round 4 (IR-003: F-1, F-2) | Pass (CRR-003) | Pass (10/10) | none |
| CRR-005 | `api-e2e-test-review-report.md` | Test-code review after API/E2E Pass (API-REV-002) | N/A (first test review) | Pass | none |

## Revision Entries

### CRR-001 — Initial full review of IR-001: Pass with four Low findings

- Canonical review report updated: `tickets/in-progress/autobyteus-774-applications-page/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` (`f527ea0a18..01d0276b97`; code last changed at `19d767ec23`)
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-004 (requirements), SR-006 (design); QR-003 added at `01d0276b97`
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Pass, overall 9.8/10
- What changed in the review result and why: initial result. Every UC, DS spine, design walk (a)–(c) and W1–W6 rule was traced to code; the web member-parent rule was checked against the node overlay rule by rule. The dependency graph shows only planned edges and no new cycle.
- Supported product scenario / material-premise basis changes: none. Two candidates were rejected: S-06 (no material consequence) and S-07 (not reachable).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (dead parameter in the bundle provider), CR-002 (English literals on failure and readiness lines), CR-003 (`RunMemberRow` indent change not prop-driven, contrary to design R-005), CR-004 (server doc misstates the retired `.env` line). All Low.
- Material score or classification changes: N/A (initial)
- Recommended recipient: API/E2E (primary); implementation engineer (informational)
- Remaining risks or uncertainty: the web member-parent rule mirrors the node overlay (guarded by specs and the AC-013/AC-017 probes); the probe rewrites, including `projects-feature-probe.mjs`, are API/E2E work.

### CRR-002 — Failure-origin review of API-06: Design Impact (CR-005)

- Canonical review report updated: `code-review-report.md`. The new top section is "Failure-Origin Review (round 2, CRR-002)"; the round-1 result is kept as a record.
- Review entry point and round: API/E2E Failure-Origin Review, round 2
- Triggering role, report path, and finding or case IDs: API/E2E engineer, API-REV-001, case API-06. Report: `/private/tmp/api774/wt/tickets/in-progress/autobyteus-774-applications-page/api-e2e-execution-coverage-report.md`, branch `codex/autobyteus-774-api-e2e` `5ea061bc80`. AF-API-01.
- Relevant solution revision IDs: SR-004, SR-006
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-001)
- Current authoritative result: Design Impact, owner Solution Designer
- What changed in the review result and why:
  - The approved "every entry counts toward readiness" (REQ-014, design lines 112 and 439) brings under the check the fixture's `required: false` Antigravity slots, which base skipped.
  - Credential readiness answers `unsupported` for `antigravity_cli` and `grok_build` (adapter `:104-106`, unchanged since autobyteus-55), so every app on those runtimes is refused.
  - For shipped apps this was already so at base. It also defeats REQ-013 (the owner chooses any runtime).
  - Not an implementation defect, and not only a stale test.
  - Partly a review gap of CRR-001: the removed filter, the fixture and the adapter branch were all readable then.
- Supported product scenario / material-premise basis changes: REQ-013's runtime choice covers Antigravity and Grok (Supported Normal). Witness: REQ-013 and the Configure runtime menu.

#### Prior Finding Resolution

CR-001..CR-004: unchanged, still open, all Low.

- New or remaining finding IDs: CR-005 (High, Design Impact); CR-001..CR-004 (Low).
- Material score or classification changes: the round-1 Pass is superseded. CR-005 would put category 1 below the bar.
- Recommended recipient: Solution Designer.
  - It decides the behavior: (a) read Antigravity and Grok sign-in with the existing strategies (recommended), or (b) let "cannot tell" not block.
  - It decides the scope: this ticket (my reading) or a prerequisite.
  - With (a), API/E2E must make the scripted Antigravity read as signed in under a clean HOME.
- Remaining risks or uncertainty: after the fix, the standalone host's sign-in refusal of the scripted Antigravity still needs a fixture answer.

### CRR-003 — Round 3 review of IR-002: Pass, all findings resolved

- Canonical review report updated: `code-review-report.md`. The new top section is "Implementation Review (round 3, CRR-003)"; rounds 1 and 2 are kept below it.
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review` (`b710b3f65c..bfa2dfe0d6`). Every changed source file belongs to a prior finding's files or behavior. No shared contract or persisted data changes.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-002); CR-001..CR-005
- Relevant solution revision IDs: SR-008, SR-009 (and SR-007, REQ-017 release, delivery-only)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Design Impact (CRR-002)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: CR-005 is built as SR-008 and SR-009 design it.
  - Claude, Antigravity and Grok are read through the one sign-in reader.
  - A signed-out availability now reports a sign-in issue, not "unavailable".
  - CR-001..CR-004 are fixed; each fix was verified in the code at `bfa2dfe0d6`.
- Supported product scenario / material-premise basis changes: none. One candidate was rejected: the "once per process" wording, which describes scope, not a cache.

#### Prior Finding Resolution

| Finding | Status |
| --- | --- |
| CR-001 | Resolved (dead parameter and map removed) |
| CR-002 | Resolved (three localized keys, en and zh-CN) |
| CR-003 | Resolved (`narrowFullWidth`, default off = the base class; only the app team editor sets it) |
| CR-004 | Resolved (applications doc corrected; the runtime docs updated) |
| CR-005 | Resolved (adapter `runtime_sign_in`; validator signed-out branch; unit tests with a reverted-source control in IMP-14) |

- New or remaining finding IDs: none
- Material score or classification changes: categories 1, 6 and 10 return to 10; overall 10/10
- Recommended recipient: API/E2E (primary); implementation engineer (informational)
- Remaining risks or uncertainty:
  - R-006 and R-007 are accepted.
  - The API-06 rerun needs the scripted Antigravity to answer `agy models` as signed in under a clean HOME.

### CRR-004 — Round 4 review of IR-003: Pass

- Canonical review report updated: `code-review-report.md`, top section "Implementation Review (round 4, CRR-004)"
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review` (`8702f3694a..cef56b449e`; code `2183723713`, 4 web files)
- Triggering role, report path, and finding or case IDs: API/E2E (API-REV-002, product findings F-1 and F-2), fixed by implementation in IR-003
- Relevant solution revision IDs: SR-009
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-003)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why:
  - F-1: Replace now marks its card by the node's `packageId` instead of matching a name.
  - F-2: focus returns to the install dialog when its file part swaps content, so Esc closes it.
  - Both were verified in the code. API-02 P08 after the fix proves them in a browser.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: none
- Material score or classification changes: none (10/10)
- Recommended recipient: delivery. API/E2E round 2 already validated this code, and the test-code review (CRR-005) passed.
- Remaining risks or uncertainty: none new

### CRR-005 — Test-code review after API/E2E round 2: Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: Successful API/E2E test-code review, round 1
- Review scope: the seven durable test files in `cef56b449e..b1a5a5a52f` (branch `codex/autobyteus-774-api-e2e`)
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-002, Pass, 96%)
- Relevant solution revision IDs: SR-009
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Pass
- What changed in the review result and why: first test-code review. Each case enters through its real trigger and asserts what the product records. The child environment is allowlisted (QR-003). No stale or disabled tests remain.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: delivery engineer
- Remaining risks or uncertainty, as the API/E2E report states:
  - Antigravity and Grok were proven with scripted CLIs only.
  - FU-005 and FU-006 were sent as Task autobyteus-784.
  - macOS signing is not tested.
  - The API-08 `verify-packed` substitute stands because of FU-752-04.
