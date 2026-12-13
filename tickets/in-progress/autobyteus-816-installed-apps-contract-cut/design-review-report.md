# Design Review Report — autobyteus-816

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-004 status line; requirements unchanged since SR-003; DEC-006 decided: beta under the founder's delegation; DEC-001 stays the founder's)
- Upstream Investigation Notes: `investigation-notes.md` (E-1..E-15)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001..SR-004)
- Reviewed Design Spec: `design-spec.md` (**SR-004**, commits `157bc2c813` and `ed0e7c4140`; handoff at `d2a7848866`), section "Design Impact Response (IR-001 DI-001)"
- Supplemental Task Artifacts Reviewed:
  - `handoff-architecture-review-sr004.md`;
  - `implementation-revision-record.md` (IR-001, DI-001);
  - `evidence/implementation/IMP-11-identity.log`;
  - `follow-ups.md` (FU-001..FU-003).
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003, SR-004
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: the implementation engineer's design impact DI-001 (IR-001), answered by the Solution Designer as SR-004
- Prior Review Round Reviewed: 2 (ARCH-REV-002, Pass, with L-3)
- Latest Authoritative Round: 3
- Current-State Evidence Basis:
  - I diffed the design documents `54818c0d4a..d2a7848866`.
  - Code checked at base `fea66302fa`:
    - `buildLocalApplicationPackageId` (`application-package-root-summary.ts:61-62`, `application-local:` + the encoded absolute path);
    - `Application.packageId` and `id` returned by `listApplications`, which has no owner check (`api/graphql/types/application.ts:26-34, 58-63`);
    - the IMP-11 reproduction (the same `packageId` for owner and phone; `detail` null for the phone).
  - The implementation code on the branch was not reviewed here; that is code review.

## Routing Classification Review

- `Medium` / `High`, unchanged. Review is justified.
- Approval: SR-004 changes wording only; requirements approval is unchanged. Not `Pending`.

## Prior Findings Rechecked First

| ID | Round-2 state | SR-004 | Status |
| --- | --- | --- | --- |
| L-3 | "No Remove" for a record-less folder contradicted `removable` | The Words row and the Design Walk row say Remove follows `removable`, which the registry entry sets for this folder | **Resolved** |
| AR-001..AR-003, L-1, L-2 | Resolved in round 2 | Unchanged | Resolved |

## DI-001 — Folder paths in identifiers for non-owners

- **The problem was in my own round-2 verdict.** ARCH-REV-002's Data Contract B said "No folder path reaches a non-owner". That was wrong. I checked only the `source`, `listingId` and `fileName` fields. A `LOCAL_PATH` package's id is `application-local:<encoded absolute path>`, and the canonical application id is built from it. IMP-11 shows the phone receives it. The implementation engineer was right to stop on the contradiction.
- **The SR-004 decision holds.**
  - `listApplications` has returned the same `packageId` and `id` to every caller since before this ticket (`application.ts:58-63`, no owner check). So refused apps carrying the same identifiers add no new kind of exposure; they extend an existing contract to more rows of the same kind.
  - One identity per app is right (Principle 10). The card, Remove, the listing join and the store all key on it. A second, display-only ID for non-owners would split identity for one read.
  - Making folder ids opaque to non-owners would be a new security posture for the whole identity contract. In review that is a requirement question, not a design correction, and it belongs outside this ticket. FU-003 records it with evidence; not urgent is a fair call, since the exposure is on the node's own clients and predates the ticket.
  - `detail` stays owner-only, and the design now gives the right reason: it is free text (file names, parse errors).
- Verdict: **Pass**. The corrected wording in Data Contract B ("Identifiers and non-owners") is accurate against the code.

## Phone "No Runnable Version" Cell

- The cell is now "Update it in AutoByteus on your computer.". That matches AC-005 and REQ-005 ("where an update is the remedy").
- The phone has no listing view (the listing is owner-only), so it cannot know whether a version is out. The desktop says that.
- Pass.

## Use Cases, Data Contract, Spines, Ownership, Dependencies, Interfaces, Files, Removal

Unchanged from ARCH-REV-002, all Pass:
- UC-001..UC-013 confirmed.
- The source and removability come from the registry snapshot entry.
- `RemovableApplication`; "removed together" over both lists.
- No new folder edge.
- Nothing removed.

SR-004 touches only the contract's comment and rationale, one Words cell, and the L-3 rows.

## Release Plan Verdict

Pass, unchanged. FU-002 (`tar` 7.5.22 high advisories in the server and devkit) is correctly a separate, urgent follow-up. This ticket does not change the extraction path, and the upgrade needs its own tests and an SDK release.

## Design Walk Verdict

`Pass`. My walks:
- **Non-owner phone over a refused folder app.** Row with the label and the computer remedy; `packageId` / `applicationId` are as for a runnable folder app; `detail` is null. This is consistent with the stated contract.
- **Owner, record-less folder.** Folder remedy and Remove… (`removable` true) → `removeApplicationPackage` drops the root from the setting.
- **Phone, listing with no runnable version.** The computer remedy line.

## Material Premise Validation

None needed: no new finding rests on an assumed scenario. DI-001's trigger is reproduced (IMP-11).

## Review Decision

**`Pass`.** No open findings.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 10 / 10. No known finding is open; this does not mean nothing could be missing.

## Residual Risks And Suggestions (not findings)

1. FU-003: folder paths in ids for non-owners. This is an existing contract, and the decision belongs to the founder or a later ticket.
2. FU-002: the `tar` upgrade, urgent, separate.
3. Version-first parsing is left to DEC-001; FU-001 (a package yielding nothing) is accepted.
4. Implementation resumes from IR-001. Recheck both identities and owner operations, as its record says, and run `check:module-cycles --ticket` (IMP-04 exists; keep it current).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10; all categories 10.
- Low findings: none open. L-3 is resolved.
- Correction of record: ARCH-REV-002's "no folder path reaches a non-owner" is withdrawn. The design's SR-004 wording is the authority.
