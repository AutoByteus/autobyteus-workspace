# Handoff Summary — autobyteus-749 (application header and links)

## Classification

- `task_size` `Medium`, `architectural_risk` `High`, route Code Review (ARCH-REV through 006; CRR-001…006 source review; CRR-007 test-code review, Pass).
- API/E2E: round 2 Pass, final confidence 95%.

## What Changes For The User

- An entered application shows only its own header. Its controls (Full screen, Agent activity, Configure, Reload page, Stop) are in a ⋯ menu on its row under Applications, or on its strip tile.
- Full screen is the screen's own full screen, left with Esc.
- An application built with the new Application SDK can open outside web links in the user's browser. AutoByteus asks first ("Open link?"), unless the user chose "Don't ask again" for that application; Configure → Links turns asking back on.
- A paired phone can no longer start, stop, reload or configure applications.

## Integrated State

- Ticket branch `codex/autobyteus-749-application-header-and-links`.
- Validated state: API/E2E's `4a21b7f3ae` (fast-forwarded), plus the review documents (`2bbbfd3013`).
- Base: `origin/personal` @ `f40cb87d18` (autobyteus-738 and autobyteus-751), merged as `d7633505e6`. One conflict, in `docs/design-cases.md`: two cases numbered 42; this ticket's is now Case 44.
- Post-integration checks: all pass (`release-deployment-report.md`, rerun plan; logs in `evidence/delivery/`).
- Docs sync: `docs-sync-report.md`. Delivery changed documents only.

## Verification

Sufficient, from the evidence; no user check needed to finalize. One accepted unverified risk, DEC-005: the packaged desktop app's own Full screen (window full screen, Esc back with focus on ⋯, the 3 s note) was not run in a real window. FU-749-04 is the founder's check in the beta.

## Release

The founder asked for it in this ticket ("lets include release also in this ticket please"). Both are released:

- AutoByteus `v1.5.15-beta.14` (pre-release, 27 assets; one macOS Intel job rerun after GitHub gave it no runner).
- Application SDK `0.1.2` on npm (minimum AutoByteus `1.5.15-beta.14`).

Merged into `personal` as `4f65a2f5d1`; release commit `d8d546d8e2`; SDK merge `dd3ac1ea85`. `release-notes.md` holds this ticket's notes. Details are in `release-deployment-report.md`.

## Not Tested

- The packaged desktop app's own Full screen (DEC-005).
- Pressing **Open** on a plain (not new-tab) link's box. Both link kinds were caught and asked about in the browser and the desktop app; after the page they share every step.
- The desktop app's hand-off to the real default browser (a recorder stood in, as AC-003 asks).
- Lead Radar and Proofline: not rebuilt or opened (the Applications Project, FU-749-01).

## Open Follow-ups

`follow-ups.md`: FU-749-01, -03, -04, -06, -07, -08 are open and unsent. FU-749-02 moved into this ticket (REQ-008). FU-749-05 is fixed in this ticket.
