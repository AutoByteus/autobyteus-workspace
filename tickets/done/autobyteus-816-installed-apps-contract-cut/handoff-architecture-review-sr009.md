# Architecture Review Handoff: autobyteus-816, SR-009 (round 6)

- Classification: Architecture Design Complete. Medium / High.
- What it is: one consolidated design replacing the SR-001…SR-008i amendments, at the founder's request ("Do proper design and send to architecture review … implement correctly in this ticket").
- Requirements: at SR-009, approved within the direction. The UI was approved through `ui-consistency-checklist.md` on the founder's standing word.
- UI authority: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/refused-app-look-816/` (`personal` @ `d2386979`).

## What is new since your Pass (ARCH-REV-005)

1. **Contract C:** an optional listing field `minimumAutoByteus`.
   - The reader is lenient: a malformed value reads null and the entry is kept.
   - `ApplicationListingItem` and GraphQL gain the field.
   - The listing repository's entries and `check-listing.mjs` change in the release PR.
2. **The refused card's decision table (rows 1–9).** A button appears only when its click acts:
   - Update {version};
   - Reinstall from the listing;
   - Reinstall from a file, which opens the existing Install-from-file dialog (Replace keeps the package id);
   - Reinstall from a folder, which runs the existing `reload(packageId)`;
   - Update AutoByteus [{minimum}+], which navigates to Settings → Updates (embedded) or Nodes (remote).
   An info popover holds the reason, the reason there is no button, and `detail` for the owner only.
3. **Withdrawn:** Contract B `availableVersion` (SR-007), along with the NEEDS_NEWER version texts from `appUpdateStore`.
4. **Pulled in:** the ⋯ trigger contrast on all Applications cards (REQ-018).
5. **Removal:** the interim UI (label line, Details, remedy texts, filled buttons) and its localization keys.

## Points worth your check

- Folder and file Reinstall reuse the existing reload and Replace paths over a REFUSED package. Do both keep the invalid app's secrets? The catalog transition's `oldInvalidApplicationIds` is the same mechanism as Update (E-18, E-19). AC proof is planned.
- Contract C's lenient reading versus the listing checker's strict format check.
- The card's single decision function as the one owner of "which button".

## Documents

`design-spec.md` (the whole document), `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `follow-ups.md`, `ui-consistency-checklist.md`.
