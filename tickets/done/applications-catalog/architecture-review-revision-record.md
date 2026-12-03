# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (autobyteus-46) | SR-002, SR-003 | N/A | Fail | not scored (before the scorecard) | AR-001, AR-002, AR-003, AR-004, AR-005 |
| ARCH-REV-002 | Round 2 / revised package SR-004 | SR-002, SR-003, SR-004 | Fail | Pass | not scored (before the scorecard) | AR-001..AR-005 (all resolved) |
| ARCH-REV-003 | Round 3 / reviewer re-review: skill update and the user's ownership instruction | SR-004 | Pass | Fail | 9.5; 8 (categories 4, 6) | AR-006, AR-007 (Medium); AR-008, AR-009 (Low) |
| ARCH-REV-004 | Round 4 / revised package SR-005 | SR-005 | Fail | Pass | 9.9; 9 (category 4) | AR-006..AR-009 resolved; AR-010 (Low) |

## Revision Entries

### ARCH-REV-001 — Initial review of the applications listing design

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/design-review-report.md`
- Review round and trigger: round 1; `/solution_designer` handoff, design SR-003 (Large / High).
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; N/A.
- Relevant solution revision IDs: SR-002, SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`
- What changed in the review result or what baseline was established: baseline. Architecture confirmed sound against the code (transition hooks, registry, owner gate, Extensions catalog/installer). Blocking: the design drops REQ-003's approved format version under a "deviation" label while SR-003 says no requirements impact (AR-001); approved names `catalog` vs design `listing` (AR-002); file-install sequence unspecified and LS-1 does not fit it (AR-003). Non-blocking text corrections: GitHub-row and downgrade outcomes (AR-004); no new size limit for Extensions (AR-005).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001, AR-002, AR-003 (blocking); AR-004, AR-005 (non-blocking)
- Material classification changes: none; Large / High confirmed.
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: RSK-003 (OA-001 timing); awaited 5-minute mutations (accepted tradeoff).

### ARCH-REV-002 — Re-review after SR-004

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/design-review-report.md`
- Review round and trigger: round 2; `/solution_designer` revised package SR-004 (commit `14870dcc4f`).
- Triggering role, report path, and finding IDs: Architecture Reviewer, `design-review-report.md` round 1; AR-001..AR-005.
- Relevant solution revision IDs: SR-002, SR-003, SR-004
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result: the requirements amendment and design revision were checked against the `693e9811ab..14870dcc4f` diff. Basis now `Confirmed`. SP-5 and LS-1 pass. The Persisted-Data and shared-structure notes are corrected.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (blocking) | Resolved | SR-004 | requirements-doc REQ-003, DEC-018; design-spec Approval Basis, deviations (withdrawn), validation note; approval within direction recorded, Ryan informed |
| AR-002 | Open (blocking) | Resolved | SR-004 | REQ-002, DEC-012, vocabulary note, external-contract row; grep finds no applications `catalog` release or `…_CATALOG_…` env left |
| AR-003 | Open (blocking) | Resolved | SR-004 | design-spec LS-1, "Install from the listing", "Install from a file: order" (7 steps), busy set, tests |
| AR-004 | Open (non-blocking) | Resolved | SR-004 | Persisted Data, §2 (4), RSK-001; investigation-notes evidence row; matches store 63, registry service 66–73, entry utils 56–60, command service 126/170 |
| AR-005 | Open (non-blocking) | Resolved | SR-004 | Shared Structure section: `maxBytes?`, Extensions none, wording kept; test listed |

- New or remaining finding IDs: None
- Material classification changes: none (Large / High)
- Recommended recipient: `/implementation_engineer`; informational notice to `/solution_designer`
- Remaining risks or uncertainty: RSK-003 (OA-001 timing before code review); awaited install/update mutations (accepted tradeoff); an interrupted swap is not recovered (outside scope by default).

### ARCH-REV-003 — Ownership re-review of SR-004: two decisions with two owners

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/design-review-report.md`
- Review round and trigger: round 3, started by the reviewer. The architecture-reviewer skill was updated (Review Scorecard; a `Medium` finding fails), and the user asked for very good ownership with nothing duplicated. Same artifacts as round 2 (commit `14870dcc4f`).
- Triggering role, report path, and finding IDs: Architecture Reviewer, this record; AR-006..AR-009.
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: `Pass` (ARCH-REV-002)
- Current authoritative decision: `Fail`
- What changed in the review result: round 2's Pass is withdrawn on evidence it did not examine. (1) The listing service and the command service both decide install state; for files only the command service decides it, under busy (design-spec 77, 233, 249, 289). (2) The developer-override source rule is kept as a copy in `extension-catalog-source.ts` (33–37) and a new `application-listing-source.ts`, although REQ-013 defines it as the Extensions rule. Two Low statement and interface gaps were also found. First scorecard recorded.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001..AR-005 | Resolved (ARCH-REV-002) | Still resolved | SR-004 | Same artifacts; no change since round 2 |

- New or remaining finding IDs: AR-006, AR-007 (Medium, blocking); AR-008, AR-009 (Low)
- Material classification changes: none (Large / High)
- Score change and the resolved or new findings behind it: first scored round: 9.5 overall; category 4 = 8 (AR-006), category 6 = 8 (AR-007), category 5 = 9 (AR-009)
- Recommended recipient: Solution Designer; implementation engineer told that the round 2 Pass is withdrawn
- Remaining risks or uncertainty: as round 2

### ARCH-REV-004 — Single owners confirmed (SR-005)

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/design-review-report.md`
- Review round and trigger: round 4; `/solution_designer` revised package SR-005 (commit `5cd07e9c64`).
- Triggering role, report path, and finding IDs: Architecture Reviewer, `design-review-report.md` round 3; AR-006..AR-009.
- Relevant solution revision IDs: SR-004 (requirements, unchanged), SR-005
- Prior authoritative decision: `Fail` (ARCH-REV-003)
- Current authoritative decision: `Pass`
- What changed in the review result: checked against the `14870dcc4f..5cd07e9c64` design-spec diff. Install state now has one owner, under the lock. The listing service keeps listing decisions in a stated order. The source rule, the temporary archive and the size limits each have one owner. SP-2 was redrawn in call order: `Card Install → listing store → GraphQL installListedApplication [requireOwner] → ApplicationListingService.install (fetch verified → listed → isRunnableHere) → ApplicationPackageCommandService.installListedPackage (busy → record check → download → stage → moveToPending → validate → transition → release)`.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-006 | Open (Medium) | Resolved | SR-005 | design-spec SP-2 narrative, "Install from the listing", file step 4, busy set, ownership boundaries, owner table, tests |
| AR-007 | Open (Medium) | Resolved | SR-005 | owner table `readSignedListSource`; file mapping `distribution/signed-list-source.ts` Add, `extension-catalog-source.ts` Modify, listing source constants only; S1 |
| AR-008 | Open (Low) | Resolved | SR-005 | owner table: entry file owns `requires`; LS-1 and step 1: size owned by `maxBytes` / `bodyLimit` |
| AR-009 | Open (Low) | Resolved | SR-005 | owner table and LS-1: `unpackPackageArchive(bytes, targetDir)` owns the temporary archive |
| AR-001..AR-005 | Resolved | Still resolved | SR-004 | unchanged |

- New or remaining finding IDs: AR-010 (Low, wording; non-blocking)
- Material classification changes: none (Large / High)
- Score change and the resolved or new findings behind it: 9.5 → 9.9. Category 4: 8 → 9 (AR-006 resolved; AR-010 Low). Category 6: 8 → 10 (AR-007). Category 5: 9 → 10 (AR-009).
- Recommended recipient: `/implementation_engineer`; informational notice to `/solution_designer`
- Remaining risks or uncertainty: RSK-003 (OA-001 before code review); implementation already on the branch must be brought to SR-005
