# Architecture Review Handoff: autobyteus-816, SR-004 (round 3)

- Classification: Architecture Design Complete. task_size=Medium, architectural_risk=High (unchanged).
- Requirements approval: unchanged since SR-003. SR-004 changes wording only, not behavior: Approved within the request's direction, founder informed.
- Branch: `codex/autobyteus-816-installed-apps-contract-cut`; SR-004 commits `157bc2c813` and `ed0e7c4140`.
- Trigger: the implementation engineer's design impact IR-001 DI-001 (`implementation-revision-record.md`; evidence `evidence/implementation/IMP-11-identity.log`). Implementation is paused on it.

## What changed (design-spec.md, section "Design Impact Response (IR-001 DI-001)")

1. **Data Contract B: identifiers for non-owners.** In a `LOCAL_PATH` package, the `packageId` and the canonical `applicationId` embed the escaped folder path. `listApplications` already returns them to non-owners for runnable folder apps. Decision: refused apps carry the same identifiers, under the same access. There is no second ID scheme, because Remove, the listing join and the store need the one identity. `detail` stays owner-only (free text). The ARCH-REV-002-era wording "(it may name node paths)", which suggested no path reaches a non-owner, is withdrawn. The existing exposure is follow-up FU-003, not this ticket.
2. **Words table, phone cell, "no runnable version" row.** It now reads "Update it in AutoByteus on your computer.", matching AC-005: the phone has no listing view.
3. **L-3 applied.** Remove follows `removable`. A folder without a record is removable, so the Words row and the Design Walk row are corrected.

## Also (follow-ups, outside this design)

- FU-002 is widened and sent as urgent: the AutoByteus server pins `tar` 7.5.22, which has high advisories below 8.0.2.
- FU-003 is new and not urgent.

## Documents

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md` (SR-004), `follow-ups.md`, `design-review-report.md`, `architecture-review-revision-record.md`, `implementation-revision-record.md`, all in this folder.
