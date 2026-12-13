# Design Review Report — autobyteus-816

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` at SR-007c, commit `695ccac270` (UC-014, REQ-013..REQ-015, AC-014..AC-016, DEC-011; SR-007c turns the quoted texts into references to Words-table states)
- Upstream Investigation Notes: `investigation-notes.md` (E-1..E-19)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001..SR-007c)
- Reviewed Design Spec: `design-spec.md` at SR-007c (`a4f9b0ee7e`, `695ccac270`):
  - "SR-007: Version Numbers And Reinstall";
  - the Words table (SR-007b), the single authority for texts.
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review-sr007.md`; `follow-ups.md` (FU-001..FU-004)
- Relevant Solution Revision IDs: SR-007, SR-007a, SR-007b, SR-007c
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: 5
- Trigger: SR-007c, answering ARCH-REV-004's AR-004
- Prior Review Round Reviewed: 4 (ARCH-REV-004, Fail, Requirement Gap: AR-004)
- Latest Authoritative Round: 5
- Current-State Evidence Basis:
  - I diffed `d0c2d7e29b..695ccac270`; only ticket documents changed.
  - I searched both documents for every replaced text named in AR-004.
  - The code evidence of round 4 still applies, since the code is unchanged:
    - Reinstall transition: `file-application-bundle-provider.ts:146-153, 197`; `application-catalog-transition-service.ts:78, 119, 156-178`; `application-catalog-transition-plan.ts`;
    - `application-listing-service.ts`;
    - `application-package-command-service.ts:130-260`;
    - `windowNodeContextStore.ts:55`.

## Routing Classification Review

- `Medium` / `High`, unchanged: a new owner mutation over the update path that keeps the founder's data. Review is justified.
- Approval: within the founder's direction ("make texts concise, only keep necessary words"), by the Solution Designer. Not `Pending`.

## Prior Findings Rechecked First

| ID | Round-4 problem | SR-007c | Status |
| --- | --- | --- | --- |
| AR-004: behavior, REQ-002 | Reason in plain words on the marked app, phone included | REQ-002: label, name and installed version; "the reason (the node's message) is in Details, owner only". UC-001 and AC-001 match ("the reason in Details (owner)") | **Resolved** |
| AR-004: behavior, REQ-014 / AC-015 | "You have {current}" | REQ-014 and AC-015: the NEEDS_NEWER remedy names the offered version in the embedded-node desktop window, else the generic one (Words table). "You have" is gone | **Resolved** |
| AR-004: quoted texts | UC-001..UC-004, UC-011, UC-013, REQ-003, REQ-005, REQ-015, AC-001, AC-004, AC-005, AC-007, lines 25 and 30, the UI rows | All refer to Words-table states (for example "MADE_FOR_OLDER, listing, no runnable version", "the Words-table non-owner text", "the Words-table phone lines"). None of the replaced texts is left in a UC, REQ, AC or UI row | **Resolved** |
| AR-004: design lines | Basis "at SR-003"; Paths UC-013; Review Response; beta notes; Visual State | Basis "at SR-007c"; UC-013 rows refer to the table; beta notes say "Update needed"; "the label line … keeps full colour"; the DI-001 phone row is marked superseded by SR-007b | **Resolved** |
| Suggestions | `isEmbeddedWindow`; one rule for `updateAvailable`; version equality on the card | All three taken. `itemOfEntry.updateAvailable` derives from `availableVersionOf`; the card checks equality only, and the server keeps the ordering (`compareReleaseVersions`) | Taken |

## SR-007 Architecture Verdict (round 4, unchanged)

- **Reinstall over an INVALID copy:** safe. The same canonical id keeps the app out of `goneApplicationIds`, so its secrets and link trust stay. The new package is validated before the swap, a failure rolls back, and `withBusy` serializes actions.
- **Contract B `availableVersion`:** from the verified in-memory listing copy, with no network call on reads. Public data.
- **`reinstall` / `reinstallListedApplication`:** listing questions stay in the listing service; install state, busy and the transition stay in the command service. The mutation is owner-only.
- **The resolver composes the two services:** right. There is no domain asker for a port, and no new folder edge.
- **NEEDS_NEWER:** `isEmbeddedWindow` plus `appUpdateStore.availableVersion`, text only.

## Words Verdict (SR-007b, authority)

Pass. The Words table is complete for every state:
- MADE_FOR_OLDER by source and listing state, BUILT_IN, non-owner, pending, NEEDS_NEWER and INVALID by source;
- desktop and phone, en and zh-CN.

The requirements now point to it instead of copying it, so the texts have one owner.

## Design Walk Verdict

`Pass`. Walked again against the referenced states:
- the founder's Lead Radar (Update to 1.2.0) and Proofline (no update yet), desktop and phone;
- a non-owner window;
- a broken listing app → Reinstall, with keys kept;
- NEEDS_NEWER in the embedded window and in a remote window.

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

1. **Historical texts in the Decisions table.** DEC-008, DEC-010 and DEC-011 quote texts that were later replaced, for example DEC-011's "You have {current}.". They are decision history, and SR-007b / SR-007c record the replacement. Implementation and tests follow the Words table, as REQ-013 states. A one-line "texts superseded by SR-007b" note on DEC-011 would remove any doubt.
2. The requirements doc's "Exact approved requirements baseline" line (line 13) still says SR-001. That is metadata only.
3. A hand-renamed app folder inside a managed install would be "gone" on Reinstall. This is not product-supported.
4. FU-001..FU-004 stand as recorded. Keep `check:module-cycles --ticket` current on the final commit.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10; all categories 10.
- Prior finding AR-004: resolved.
