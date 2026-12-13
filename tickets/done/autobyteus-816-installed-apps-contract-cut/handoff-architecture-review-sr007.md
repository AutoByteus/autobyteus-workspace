# Architecture Review Handoff: autobyteus-816, SR-007 (round 4)

- Classification: Architecture Design Complete. task_size=Medium, architectural_risk=High: a new owner mutation over the data-keeping update path.
- Requirements: DEC-011 comes from the founder's direction, given in the conversation on 2026-12-13. The Solution Designer approved it within that direction and the founder is informed. SR-005 (styling) and SR-006 (words, now superseded) were Small/Low deltas.
- Branch `codex/autobyteus-816-installed-apps-contract-cut` @ `84070ec84b`.

## Changes

1. **Contract B gains `availableVersion`.** It comes from the listing's in-memory verified copy, through `ApplicationListingService.availableVersionOf`, and the resolver composes it, so there is no `application-bundles` → `listing` import. It is public listing data. Words: "Needs an update to {version}." on the desktop and the phone (REQ-013, AC-014).
2. **Reinstall.**
   - `ApplicationListingService.reinstall(listingId)` checks: a verified listing, a runnable entry, an existing record, and an equal version. It then calls the existing `updateListedPackage`, an in-place replace under the same package id that keeps data, configuration and secrets.
   - GraphQL `reinstallListedApplication`, owner-only.
   - The card offers it for INVALID.
   - Never Remove plus install: Remove deletes secrets (E-18).
   - REQ-015, UC-014, AC-016.
3. **NEEDS_NEWER words.** They name the current and the offered AutoByteus version where the desktop knows them (`appUpdateStore`); the exact minimum is FU-004 (E-17). REQ-014, AC-015.
4. **INVALID label.** "This app is broken.", replacing SR-006's "Its files have a problem." Remedies by source are in the Words table.

## Points worth your check

- Reinstall reuses `updateListedPackage` for an equal version. Is the update transition safe when the old copy is INVALID, and not only MADE_FOR_OLDER? Both are diagnostics with `oldInvalidApplicationIds`; AC-016 proves it on a node.
- The resolver composing two services, versus a narrow port.

## Documents

`requirements-doc.md`, `investigation-notes.md` (E-16..E-19), `design-spec.md` ("SR-007: Version Numbers And Reinstall", Words), `solution-revision-record.md`, `follow-ups.md` (FU-004).
