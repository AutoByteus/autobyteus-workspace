# Architecture Review Handoff: autobyteus-816, SR-009a (round 7)

- Classification: Architecture Design Complete. Medium / High.
- Answers ARCH-REV-006 (Fail: AR-005, L-5).

## AR-005
- New design section C2: `runnabilityHere(entry)` in `application-listing-entry.ts`, beside `isRunnableHere`, using `SUPPORTED_REQUIREMENTS`. It returns RUNNABLE, NEEDS_NEWER_AUTOBYTEUS or MADE_FOR_OLDER_AUTOBYTEUS.
  - An unknown key, or a higher number → newer; a lower number → older.
  - Mixed higher and lower → newer.
  - A non-numeric difference → newer (today's meaning; the checker refuses such values).
- It does not import the bundle-side helper, so the existing pair does not grow.
- Item fields:
  - `needsNewerAutoByteus` means newer only;
  - new `madeForOlderAutoByteus`;
  - `minimumAutoByteus` only when the entry needs a newer AutoByteus;
  - the refused card's row 4 reads runnability from both fields.
- `requireRunnableEntry` refuses an older entry with "{name} {version} was made for an older AutoByteus." (`APPLICATION_PACKAGE_REFUSED`).
- Added: a walk row and unit tests ("a new node, an old entry carrying the field"; mixed; non-numeric).
- **Scope:** you advised recording the older entry's wording as a follow-up. The founder said UI work must be done in this ticket, not in follow-ups, so I decided it here as requirements owner: the Available card reads "Made for an older AutoByteus" (the approved reason words), with no button. This is REQ-019 / AC-020, and `ui-consistency-checklist.md` has an SR-009a addition.

## L-5
- The basis line reads SR-009a.
- DEC-017's superseded parts are marked: no disabled buttons, the phone row is name + reason, and the "Update (checks…)" button is history.

## Documents
`design-spec.md` (C2, The Available Card, Words, Ownership, Tests, Walk, Change Scope), `requirements-doc.md`, `solution-revision-record.md` (SR-009a), `ui-consistency-checklist.md`.
