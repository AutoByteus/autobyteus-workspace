# Code Review Revision Record

The latest `code-review-report.md` is authoritative for its current result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-002 handoff, code `d475aff472`) | N/A | Fail | CR-001, CR-002 (Local Fix); CR-003 (Requirement Gap); OA-001 (blocker) |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2, Targeted Delta (IR-003, code `6114ffe9ae` + spec `94ca435779`; SR-006) | Fail | Blocked (OA-001 only) | CR-001, CR-002, CR-003 resolved; OA-001 open |
| CRR-003 | `code-review-report.md` | Implementation Review, round 3, Targeted Delta (IR-004, code `1c296cbb7b`, `0d5a69ced4`; head `2dc8260453`) | Blocked | Pass | OA-001 closed |
| CRR-004 | `code-review-report.md` | API/E2E Failure-Origin Review, round 4 (API-REV-001, F-1 BRW-01a, `e00f3e9d9e`) | Pass | Fail | CR-004 (Local Fix, implementation) |
| CRR-005 | `code-review-report.md` | Implementation Review, round 5, Targeted Delta (IR-005, code `3cd635773a`) | Fail | Fail | CR-004 resolved; CR-005 (Low, Local Fix) |
| CRR-006 | `code-review-report.md` | Implementation Review, round 6, Targeted Delta (IR-006, code `3c29decadd`) | Fail | Pass | CR-005 resolved |
| CRR-007 | `api-e2e-test-review-report.md` | API/E2E test-code review, round 1 (API-REV-002 Pass, `e389447f84`) | N/A | Pass | None |
| CRR-008 | `code-review-report.md` | Implementation Review, round 7, Targeted Delta (IR-007 for delivery DR-001, `65664eb1c3`) | Pass | Pass | None (DR-001 resolved) |
| CRR-009 | `api-e2e-test-review-report.md` | API/E2E test-code review, round 2 (API-REV-003 Pass on the merged state, `8e0ad67c1d`) | Pass | Pass | None |

## Revision Entries

### CRR-001 — First source review of the applications listing

- Canonical review report updated: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-001 + IR-002)
- Relevant solution revision IDs: SR-004, SR-005
- Relevant architecture-review revision IDs: ARCH-REV-001…ARCH-REV-004
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: `Fail`
- What changed in the review result and why: first result. The SR-005 ownership (install state only in the command service, one source rule, size at the edges, temp archive in `unpackPackageArchive`) is confirmed in code; Extensions unchanged. Two Low local fixes (a web branch that never matches the gate's refusal; test-only composition parameters, DESIGN.md rule 11), one Low requirement inconsistency (row version), and the design's own gate (OA-001, empty built-in key).
- Supported product scenario / material-premise basis changes: SCN-009 (row content) and contracts CON-001…003 recorded; C-05…C-07, C-09, C-10 rejected.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001, CR-002, CR-003; OA-001 (blocker)
- Material score or classification changes: first scorecard: 9.4 overall; API/E2E Readiness 9.0, Runtime Correctness 9.3, Cleanup 9.2
- Recommended recipient: `/implementation_engineer` (CR-001, CR-002); `/solution_designer` (CR-003, OA-001)
- Remaining risks or uncertainty: real listing and key unexercised until OA-001; FU-006 added (pre-existing optional collaborator).

### CRR-002 — Local fixes verified; blocked only on the listing key

- Canonical review report updated: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` (10 files, all inside CR-001 and CR-002; no spine, interface or data shape changed)
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-003); Solution Designer, SR-006 (CR-003)
- Relevant solution revision IDs: SR-005, SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-001)
- Current authoritative result: `Blocked` (OA-001 only)
- What changed in the review result and why: the file client keeps the HTTP status and `isOwnerRefusal` reads it, so a gate refusal of the upload sets `notOwner`. Other callers pass GraphQL errors and are unaffected, and the upload route never answers 401/403 itself. The composition takes required inputs, and `composeNodeApplicationPackages` supplies the node's. SR-006 corrected the row list. Checks IMP-19…IMP-30 cover the reached code, and the reuse line is sound; no rerun by me.
- Supported product scenario / material-premise basis changes: SCN-009 updated to SR-006.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Low, Local Fix) | Resolved | IR-003, `6114ffe9ae` | `applicationPackageFileClient.ts` keeps `status`; `ownerRefusal.ts` reads `networkError.statusCode ?? status`; `applicationPackagesStore.ts` l.136 `isOwnerRefusal(err)`; specs feed real gate bodies; MUT-10…12 (IMP-26) |
| CR-002 | Open (Low, Local Fix) | Resolved | IR-003, `6114ffe9ae` | `application-packages-composition.ts` required `listingSource`/`fetch`; `composeNodeApplicationPackages` called by `build-studio-server.ts` l.158; MUT-13 |
| CR-003 | Open (Low, Requirement Gap) | Resolved | SR-006, `f13ce93855` | requirements row list without version matches `ApplicationSelfInstallPanel.vue` |
| OA-001 | Open (blocker) | Still open | — | `APPLICATIONS_LISTING_PUBLIC_KEY_PEM = ""` |

- New or remaining finding IDs: OA-001
- Material score or classification changes: 9.6 overall; Runtime Correctness 9.3 → 9.6, Cleanup 9.2 → 9.6; API/E2E Readiness 9.0 (OA-001)
- Recommended recipient: `/implementation_engineer` (key and test when it arrives); `/solution_designer` informed
- Remaining risks or uncertainty: real listing and key unexercised until OA-001.

### CRR-003 — The listing key is built in; Pass

- Canonical review report updated: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/code-review-report.md`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review` (key constant and comment, one test case, `.gitleaks.toml`, the ticket-folder setup script and probe)
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-004); OA-001
- Relevant solution revision IDs: SR-005, SR-006 (and the OA-001/OA-002 delegation in `solution-revision-record.md`)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Blocked` (CRR-002)
- Current authoritative result: `Pass`
- What changed in the review result and why: I verified the key myself: Ed25519, fingerprint `691c15d1…6d30bd36`, byte-identical to the published `listing-public-key.pem`. The GitHub signing-key check passed (IMP-37). The new test pins type and fingerprint and rules out the Extensions key. The gitleaks allowlists are limited to one rule each, with exact commits and paths or the exact value. No private key is in the history. Nothing else in the product changed, so the round-2 suites stand.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| OA-001 | Open (blocker) | Closed | IR-004, `1c296cbb7b`, `0d5a69ced4` | constant = published pem (HTTP 200, byte-identical); `ed25519`; fingerprint test; GitHub run "Check the signing key" success (IMP-37); gate PASS (IMP-38) |

- New or remaining finding IDs: None
- Material score or classification changes: API/E2E Readiness 9.0 → 9.5; decision Blocked → Pass
- Recommended recipient: `/api_e2e_engineer`; informational to `/implementation_engineer`
- Remaining risks or uncertainty: first real-listing verification after OA-002; the base merge (six files changed on both sides) at delivery.

### CRR-004 — F-1: the installed card has no Open

- Canonical review report updated: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 4
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`, F-1 / BRW-01a
- Relevant solution revision IDs: SR-004 (REQ-001, SCN-001), SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-003)
- Current authoritative result: `Fail`
- What changed in the review result and why: REQ-001 lists Open among the card actions, and SCN-001 ends "installed → Open/setup". The card has no Open, and the handoff wrongly says it has. The design is silent ("actions"), no contract change is needed (the web catalog holds `id`/`packageId`), so the origin is an implementation defect. My CRR-001 missed it: I did not compare the card's actions with REQ-001's list.
- Supported product scenario / material-premise basis changes: SCN-001 confirmed through Open.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-003, OA-001 | Resolved / Closed | Unchanged | CRR-002, CRR-003 | source unchanged since `2dc8260453` |

- New or remaining finding IDs: CR-004 (Medium)
- Material score or classification changes: Runtime Correctness read below the bar until CR-004 is fixed (review gap acknowledged)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: DSK-02 and the post-OA-002 listing check, as API/E2E planned.

### CRR-005 — Open works; the generated GraphQL types were not regenerated

- Canonical review report updated: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/code-review-report.md`
- Review entry point and round: Implementation Review, round 5
- Review scope: `Targeted Delta Review` (14 web files, all inside CR-004)
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-005); CR-004
- Relevant solution revision IDs: SR-004, SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-004)
- Current authoritative result: `Fail`
- What changed in the review result and why: Open is on every installed card, waits while the card works or the catalog lacks the application, and goes to `/applications/<id>`. The lookup is unambiguous because a listing or file package holds exactly one application. Specs pass (45/45) and the real-node probe IMP-43 shows Open. My round-4 premise that catalog entries already carried `packageId` was wrong; moving it from the detail fragment to the catalog fragment is the right fix. That fragment change left the committed `generated/graphql.ts` stale, and the architecture test `web-generated-graphql-current.test.ts` fails (CR-005).
- Supported product scenario / material-premise basis changes: SCN-001 confirmed through Open; round-4 premise corrected.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-004 | Open (Medium, Local Fix) | Resolved | IR-005, `3cd635773a` | card source; specs 45/45 (`evidence/CRR-005-review/touched-web-specs.log`); IMP-43 BRW-01a Pass with `["Open","Remove"]` and the click step; LST-08 viewed |

- New or remaining finding IDs: CR-005 (Low, Local Fix)
- Material score or classification changes: API/E2E Readiness below the bar until CR-005 is fixed
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: MUT-20 (list query without `packageId`) is caught only on a real node; API/E2E's click step covers it. Open stays disabled without explanation while the catalog lacks the application (recorded by implementation).

### CRR-006 — Generated types regenerated; Pass

- Canonical review report updated: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/code-review-report.md`
- Review entry point and round: Implementation Review, round 6
- Review scope: `Targeted Delta Review` (`autobyteus-web/generated/graphql.ts`, 6 lines)
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-006); CR-005
- Relevant solution revision IDs: SR-004, SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-005)
- Current authoritative result: `Pass`
- What changed in the review result and why: the committed generated types are byte-identical to what the current schema generates. The architecture test passes when I rerun it, and no other source changed since round 5.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-005 | Open (Low, Local Fix) | Resolved | IR-006, `3c29decadd` | `cmp` against my generated file; `evidence/CRR-005-review/arch-web-generated-graphql-current-r6.log` (1/1 passed); IMP-46, IMP-47 |

- New or remaining finding IDs: None
- Material score or classification changes: 9.6 overall; Runtime Correctness 9.5, API/E2E Readiness 9.5; decision Fail → Pass
- Recommended recipient: `/api_e2e_engineer`; informational to `/implementation_engineer`
- Remaining risks or uncertainty: DSK-02 and the first real-listing check after OA-002; the TESTING.md `codegen:check` line for API/E2E to add.

### CRR-007 — Proportional review of the API/E2E test code: Pass

- Canonical review report updated: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E test-code review, round 1
- Review scope: the six durable paths API/E2E added or changed (the lifecycle E2E, the listing harness, the journey E2E, the Extensions signed-catalog E2E, the browser probe, TESTING.md)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-002 Pass)
- Relevant solution revision IDs: SR-004, SR-005, SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A (first test-code review)
- Current authoritative result: `Pass`
- What changed in the review result and why: the cases assert contract-level outcomes on built nodes and enter through real triggers. Each case has its own node; the busy case uses no sleeps. The harness extraction removes duplication instead of copying it. API-46-19's registry rows match the base version's record shape. The TESTING.md additions are accurate.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None (no test-review findings before).

- New or remaining finding IDs: None
- Material score or classification changes: none (test review has no scorecard)
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: as the API/E2E report lists: post-OA-002 real listing, origin/personal merge, gitleaks on a machine that has it, DOC-01 wording; not tested on macOS, Windows, x64 or Docker.

### CRR-008 — DR-001: the harness on the base's test-runtime API; Pass

- Canonical review report updated: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/code-review-report.md`
- Review entry point and round: Implementation Review, round 7
- Review scope: `Targeted Delta Review` (4 test or probe files; no product source)
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-007); Delivery Engineer, `delivery-revision-record.md` DR-001 (DEL-02, DEL-12…14)
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: `Pass` (CRR-006 source; CRR-007 tests)
- Current authoritative result: `Pass`
- What changed in the review result and why: the base merge removed the test-runtime database API the ticket's harness used. The fix uses `testRuntimeDatabase(runtimeRoot)` and no override, as the base's own E2E files and its `a28445e787` probe change do. The vault read now goes to the node's own database, and IMP-51's vault assertions pass. Typecheck is at baseline and the three E2E files and the probe pass (IMP-50…54). Nothing outside the ticket still uses the removed API.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| DR-001 (delivery) | Blocked | Resolved | IR-007, `65664eb1c3` | diff against `test-runtime-bootstrap.mjs` l.149/389; IMP-50…54 |

- New or remaining finding IDs: None
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer`; informational to `/implementation_engineer`
- Remaining risks or uncertainty: MUT-01, REL-01, DSK-01 and DSK-02 not yet rerun on the merged state; the test-code review needs an update for the harness and probe changes after that.

### CRR-009 — Test-code review after the merged-state run: Pass

- Canonical review report updated: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E test-code review, round 2
- Review scope: `listing-harness.ts` and `application-listing-probe.mjs` (changed by `65664eb1c3`); the ticket probes are evidence
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-003 Pass)
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: `Pass` (CRR-007)
- Current authoritative result: `Pass`
- What changed in the review result and why: the harness and probe now use the base's test-runtime API in the base's own pattern; no assertion, case, trigger or fixture changed. MUT-01 shows the cases still catch their mutations through the new harness.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None (no open test-review findings).

- New or remaining finding IDs: None
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: as the API/E2E round-3 report lists (OA-002 listing check, base refresh replan, RELEASE.md's sentence about a run that hasn't happened yet).
