# Code Review Revision Record

The latest `code-review-report.md` is authoritative for its current result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-002 handoff, code `d475aff472`) | N/A | Fail | CR-001, CR-002 (Local Fix); CR-003 (Requirement Gap); OA-001 (blocker) |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2, Targeted Delta (IR-003, code `6114ffe9ae` + spec `94ca435779`; SR-006) | Fail | Blocked (OA-001 only) | CR-001, CR-002, CR-003 resolved; OA-001 open |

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
