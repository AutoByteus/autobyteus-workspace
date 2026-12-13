# Architecture Review Revision Record — autobyteus-816

Canonical report: `design-review-report.md` (this folder).

## ARCH-REV-001

- Date: 2026-12-13
- Round: 1
- Trigger: Solution Designer handoff (Architecture Design Complete, Medium / High), marked urgent. The subject is SR-002 (commit `12ed124a25`), which the Solution Designer sent mid-review. It adds only the Release Plan (REQ-012, AC-013, DEC-006 decided: beta under the founder's delegation); the SR-001 app design is unchanged.
- Prior decision: N/A
- Base: `fea66302fa`, 0 behind `origin/personal`; Proofline `c61d41b`. Load 35–43, so the module-cycle check was not run; edges were reasoned from the imports.
- Decision: **`Fail`**, `Design Impact`.
- Score: overall 9.45. Categories below 10:
  - 1 = 8 (AR-002)
  - 5 = 8 (AR-001)
  - 11 = 8 (AR-003)
- Verified:
  - The founder's real manifests reach the contract check.
  - The update and remove paths over a refused package need no catalog entry.
  - The phone's read access; no new folder edge.
- New findings:

| ID | Severity | Category | Summary |
| --- | --- | --- | --- |
| AR-001 | Medium | 5 | `source` derived from record presence ("no record → BUILT_IN"); configured folder roots have no record. Take `sourceKind` from the registry snapshot entry (`mapPackageRecordEntry`); reuse the `ApplicationPackageSourceKind` enum; Words rows for BUILT_IN / record-less folder |
| AR-002 | Medium | 1 | The non-owner Applications window (supported mode) has no listing view; no Words row applies. Decide its words; hide Remove there |
| AR-003 | Medium | 11 | `askRemove` counts catalog apps only, so the dialog omits refused apps of the same package and mislabels the kind. Name the input; count unavailable apps in "removed together" |

- Low findings:
  - L-1: the release decision still reads "Needs user" / "only on the founder's word" in the requirements status, REQ-010 and AC-010, and the design basis line cites SR-001.
  - L-2: the beta notes say Proofline 0.3.0 "is out with this release", but it is released after the beta.
- Release Plan: Pass (delegation verified; order; the beta.9 statement holds).
- Prior-finding resolution: None (first round).
- Residual suggestions: version fields first in the parser; packages yielding nothing stay invisible; Update pending state on the card.

## ARCH-REV-002

- Date: 2026-12-13
- Round: 2
- Trigger: Solution Designer, revised package SR-003 (commit `54818c0d4a`), answering ARCH-REV-001.
- Prior decision: Fail (`Design Impact`), ARCH-REV-001.
- Base: unchanged (`fea66302fa`). Only ticket documents changed since round 1, so the round-1 graph and evidence are reused.
- Decision: **`Pass`**.
- Score: overall 9.95. Category 11 = 9.5 (L-3, wording); all others 10.
- Prior-finding resolution:
  - AR-001: resolved. Source, listing id / file name and removable come from the registry snapshot entry; the existing enum is reused.
  - AR-002: resolved (UC-013).
  - AR-003: resolved (`RemovableApplication`; "together" counted over both lists).
  - L-1 and L-2: resolved.
- New findings:
  - L-3 (Low, wording): the Words and Design Walk rows say "no Remove" for a record-less folder. The design's own `removable` field (`isRemovable`) is true there, and removing it works today (the root is dropped from the setting). Remove follows `removable`.
- Residual:
  - version-first parsing is left to DEC-001;
  - FU-001 is accepted;
  - the module-cycle check is to run in implementation.

## ARCH-REV-003

- Date: 2026-12-13
- Round: 3
- Trigger: implementation DI-001 (IR-001: folder paths in `packageId` / `applicationId` reach the phone), answered as SR-004 (`157bc2c813`, `ed0e7c4140`; handoff `d2a7848866`).
- Prior decision: Pass (ARCH-REV-002, with L-3).
- Decision: **`Pass`**.
- Score: overall 10; all categories 10.
- Prior-finding resolution: L-3 resolved (Remove follows `removable`).
- DI-001 assessment:
  - ARCH-REV-002's claim "no folder path reaches a non-owner" was my error: I checked only the `source` fields, not the id format (`buildLocalApplicationPackageId`).
  - The SR-004 decision holds. The ids are the same ones `listApplications` already gives every caller; one identity per app is kept. Opaque ids for non-owners would be a new security posture, recorded as FU-003.
  - `detail` stays owner-only, for the right reason.
- Phone "no runnable version" cell: matches AC-005. Pass.
- New findings: none.

## ARCH-REV-004

- Date: 2026-12-13
- Round: 4
- Trigger: SR-007 (DEC-011: `availableVersion`, Reinstall, NEEDS_NEWER versions; handoff `5c1e0f9ede`) and the words-only amendment SR-007a (`cc2c70f32d`), reviewed together.
- Prior decision: Pass (ARCH-REV-003).
- Decision: **`Fail`**, `Requirement Gap`.
- Score: overall 9.8. Category 1 = 8 (AR-004); all others 10.
- The Solution Designer's questions:
  - Reinstall over an INVALID copy is safe: the diagnostic id is the canonical id of the same folder, which a valid manifest must match, so the app is not gone and its secrets stay.
  - Resolver composition: right; no port is needed, and there is no new edge.
- New finding AR-004 (Medium, category 1): SR-007a's words contradict the approved requirements and ACs:
  - REQ-002, UC-001, AC-001: the reason in plain words now moves to Details; where and for whom is undecided;
  - REQ-005, UC-003, AC-005 and the UI section: the phone words;
  - UC-005, REQ-004, AC-006: "Its files have a problem";
  - REQ-015 folder words;
  - UC-013, AC-007 and the design's Paths row vs "Only the node's owner can fix this.";
  - the design basis line "at SR-003".
  - Also open: whether NEEDS_NEWER's "button-styled link or text" is a link, and its target.
- Suggestions:
  - `isEmbeddedWindow`;
  - `itemOfEntry` should use `availableVersionOf`;
  - the card's version equality vs `compareReleaseVersions`.
- Same round, SR-007b (`e962e15f05`, `d0c2d7e29b`) replaces SR-007a. The Words table is now the single authority, and it settles both open decisions: the reason is in Details, owner only; NEEDS_NEWER is text only, with no "You have". AR-004 stays open, narrowed:
  - REQ-002 (Must, reason in plain words, phone in scope) and REQ-014 / AC-015 ("You have {current}") contradict the decided behavior;
  - AC-001, AC-004, AC-005, AC-007, UC-001..UC-004, UC-011, UC-013, REQ-003, REQ-005 and REQ-015 still quote replaced texts;
  - in the design: the basis line, the Paths and Review Response rows for UC-013, the beta notes and the Visual State reason line.
  - Fix: reference the Words-table states instead of quoting them; reword REQ-002 and REQ-014 / AC-015.
- Final for round 4: **Fail**, `Requirement Gap`, overall 9.8, category 1 = 8 (AR-004).

## ARCH-REV-005

- Date: 2026-12-13
- Round: 5
- Trigger: SR-007c (`a4f9b0ee7e`, `695ccac270`), answering ARCH-REV-004 AR-004.
- Prior decision: Fail (`Requirement Gap`), ARCH-REV-004.
- Decision: **`Pass`**.
- Score: overall 10; all categories 10.
- Prior-finding resolution, AR-004: resolved.
  - REQ-002: the reason is in Details, owner only.
  - REQ-014 / AC-015: no "You have".
  - Every listed UC, REQ, AC and UI row, and the design lines, refer to Words-table states. A search finds no replaced text outside the Decisions history.
- Suggestions taken: `isEmbeddedWindow`; `updateAvailable` derived from `availableVersionOf`; equality only on the card.
- Residual:
  - DEC-008, DEC-010 and DEC-011 quote replaced texts as history (suggest a "superseded by SR-007b" note on DEC-011);
  - the line-13 baseline metadata says SR-001.

## ARCH-REV-006

- Date: 2026-12-13
- Round: 6
- Trigger: SR-009 (`8fbe86862e`, `6948da6e9e`), one consolidated design: Contract C `minimumAutoByteus`, the refused-card decision table (rows 1–9), `availableVersion` withdrawn, ⋯ contrast pulled in, interim UI removed.
- Prior decision: Pass (ARCH-REV-005).
- Decision: **`Fail`**, `Design Impact`.
- Score: overall 9.77. Category 11 = 8 (AR-005); category 1 = 9.5 (L-5); all others 10.
- The Solution Designer's questions:
  - folder reload and file Replace both run the package transition with `oldInvalidApplicationIds`, so secrets are kept;
  - a lenient reader with a strict checker is right;
  - one decision function is the right owner.
- New findings:
  - AR-005 (Medium, category 11): `needsNewerAutoByteus` = not runnable (exact match) is true for older entries too, so after the next contract cut an entry carrying `minimumAutoByteus` shows "Needs AutoByteus {minimum}+" on a newer node, on the Available card and in row 2. Fix: the listing entry module decides direction (unknown key or a higher required value) and gives the minimum only then; no new folder edge. The older-entry text is a follow-up.
  - L-5 (Low): the design basis line says SR-008i; DEC-017's "disabled for non-owners" and phone "on your computer" are not marked superseded.

## ARCH-REV-007

- Date: 2026-12-13
- Round: 7
- Trigger: SR-009a (`287144fa76`), answering ARCH-REV-006.
- Prior decision: Fail (`Design Impact`), ARCH-REV-006.
- Decision: **`Pass`**.
- Score: overall 10; all categories 10.
- Prior-finding resolution:
  - AR-005: resolved. C2 `runnabilityHere` in the listing entry module (no new import); `needsNewerAutoByteus` means newer only; `madeForOlderAutoByteus` added; the minimum only for newer; all consumers named (Available card, `updateNeedsNewer`, row 4, `requireRunnableEntry`). I checked the consumers by search.
  - L-5: resolved.
- Scope note: REQ-019 (the older entry's words) was decided in this ticket by the requirements owner, on the founder's "UI work in this ticket" rule, instead of the follow-up I had suggested. Accepted.
- Residual: the numeric direction rule exists in two folders by necessity (both unit-tested); module-cycle check at the end.
