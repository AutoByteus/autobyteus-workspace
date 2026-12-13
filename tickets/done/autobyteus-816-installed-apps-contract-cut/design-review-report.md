# Design Review Report — autobyteus-816

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` at SR-009a (REQ-019 / AC-020 new; DEC-017's superseded parts marked)
- Upstream Investigation Notes: `investigation-notes.md` (E-1..E-19)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001..SR-009a)
- Reviewed Design Spec: `design-spec.md` at **SR-009a** (`287144fa76`). This is the SR-009 consolidated design plus C2 ("Which way a listed entry differs from this node"), the Available card, Words, Ownership, Tests and the Walk row.
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review-sr009a.md`; `ui-consistency-checklist.md` (SR-009a addition, referenced)
- Relevant Solution Revision IDs: SR-009, SR-009a
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-007`
- Current Review Round: 7
- Trigger: SR-009a, answering ARCH-REV-006 (AR-005, L-5)
- Prior Review Round Reviewed: 6 (ARCH-REV-006, Fail, Design Impact)
- Latest Authoritative Round: 7
- Current-State Evidence Basis:
  - the round-6 evidence (code unchanged apart from `64580edf06`, the reinstall implementation, which is not reviewed here);
  - `application-listing-entry.ts` (`SUPPORTED_REQUIREMENTS`, `isRunnableHere`);
  - every consumer of `needsNewerAutoByteus` / `isRunnableHere` on the branch, found by search:
    - server: `application-listing-service.ts:130, 137, 146, 164`, `api/graphql/types/application-listing.ts:32`;
    - web: `ApplicationUnavailableCard.vue:137`, `ApplicationAvailableCard.vue:46`, `ApplicationCard.vue:232`, `types/applicationListing.ts`, `graphql/applicationListing.ts`.
    - The extensions module's own `needsNewerAutoByteus` is a separate enum and is not affected.

## Prior Findings Rechecked First

| ID | Round-6 problem | SR-009a | Status |
| --- | --- | --- | --- |
| AR-005 | `needsNewerAutoByteus = !runnable` is true for older entries, so "Needs AutoByteus {minimum}+" and row 2 point backwards after the next cut | C2: `runnabilityHere(entry)` beside `isRunnableHere` in `application-listing-entry.ts`, from `SUPPORTED_REQUIREMENTS`. An unknown key or a higher number is newer; a lower number is older; mixed is newer; non-numeric is newer (today's meaning). There is no import of the bundle-side helper, so the existing pair does not grow. `needsNewerAutoByteus` now means newer only; `madeForOlderAutoByteus` is new; `minimumAutoByteus` is given only for newer. Every consumer is named: the Available card, `ApplicationCard.updateNeedsNewer`, row 4 (runnable = both false), `requireRunnableEntry` (refuses an older entry). Walk row and unit tests added | **Resolved** |
| L-5 | Basis "SR-008i"; DEC-017 superseded parts | Basis says SR-009a; DEC-017 marked superseded in part (non-owner disabled, phone words, "Update (checks…)") | **Resolved** |

## Scope Of REQ-019

- My round-6 advice was a follow-up for the older entry's wording. The Solution Designer instead decided it in this ticket, citing the founder's ruling that UI work is done here, not in follow-ups. That is the requirements owner's call, within the founder's direction.
- The words reuse the approved reason sentence ("Made for an older AutoByteus"), with no button. That matches REQ-017's rule: a button only when its click acts.
- Contract-wise it adds one Boolean field to an existing owner-only listing item. No new owner, no new edge.

## Routing Classification Review

- `Medium` / `High` (a new read and owner mutation; Reinstall on the data-keeping path; an additive signed-listing field; releases). Review is justified.
- Approval: requirements at SR-009a, within the direction. The UI was approved through the consistency checklist (SR-009a addition). Not `Pending`.

## The Solution Designer's Three Questions (round 6; still valid)

### 1. Do folder and file Reinstall keep the invalid app's secrets?

**Yes.**
- **Folder (row 9):** `reloadApplicationPackage` → `runPackageTransition({ kind: "reload" })` → `runPackageTransitionExclusive`. That computes `oldInvalidApplicationIds` from the live diagnostics of the package for every kind (`application-catalog-transition-service.ts:111-118`). A folder fixed on disk yields the same canonical id (folder name = manifest id, `:197`). A folder still refused yields the same diagnostic id. Either way the app is not gone, and its secrets and link trust stay.
- **File (row 8):** `installPackageFile({ replace: true })` → `installStaged({ kind: "update" })` under `application-file:<application id>`. The same package id goes through the same transition, so the result is the same. A file of a different application is a different package. It installs beside the refused one and touches nothing of it.
- The planned AC proofs (API/E2E items 4–5) are the right evidence.

### 2. Lenient reader vs strict checker for `minimumAutoByteus`

**Right split.**
- The node must never drop an entry for a display hint, so it reads leniently: a malformed value becomes null and the entry is kept (already in `readApplicationListingEntry`).
- The listing repository's checker is the publication gate, so it is strict. Both use the same pattern.
- Older nodes ignore the field (E-17).

### 3. One decision function as the owner of "which button"

**Right.**
- One pure function over (viewer, refusal, source, listing item, listing status) returns the row. It is tested by table, and the card only renders and emits. The page keeps the actions it already owns. There is no GraphQL in the component.
- Rows are ordered so the first match wins. Every row's click maps to an existing action.
- I checked that both navigation targets exist: Settings section `updates` (`settings.vue:187-248`) and `/nodes`.

## Use Cases And Behavior Basis

| UC ID | Review Status | Notes |
| --- | --- | --- |
| UC-001, UC-002, UC-007..UC-010 | Confirmed | Rows 3 and 7; the update path is unchanged |
| UC-003 | Confirmed | Phone: name + reason |
| UC-004, UC-014 | Confirmed | Rows 4, 8 and 9; keys kept (above) |
| UC-005 | Confirmed | C2: the minimum only for a newer entry; an older entry reads "Made for an older AutoByteus" (REQ-019) |
| UC-006, UC-013 | Confirmed | ⋯ Remove (owner, `removable`); row 1 |
| UC-011 | Confirmed | Release notes |

## Data Contract Verdict

| Record | Verdict | Notes |
| --- | --- | --- |
| A. `refusal`, `name` | Pass | Unchanged |
| B. `UnavailableApplication` | Pass | `availableVersion` is withdrawn cleanly: nothing reads it, and the desktop takes versions from the owner-only listing view |
| C. `minimumAutoByteus` | Pass | Given only for a newer entry (C2) |
| C2. `runnabilityHere`, `needsNewerAutoByteus` (newer only), `madeForOlderAutoByteus` | Pass | One owner of direction for listed entries, inside the listing module. Every consumer was updated; the web reads runnability as both flags false |
| D. `reinstall` / `reinstallListedApplication` | Pass | Unchanged from ARCH-REV-005 |

## Ownership, Dependencies, Interfaces, Files, Removal

- **Ownership:** Pass. Each fact has one owner: the refusal kind (parser), the join (bundle service), listing policy and the version rule (listing service), "which button" (the card's decision function), and the actions (page store).
- **Dependencies:** Pass. `application-bundles` must not import `application-packages/listing`; the API layer composes. C2 stays inside `application-packages/listing` and imports nothing new. The existing `application-bundles` ↔ `application-packages` pair does not grow.
- **The numeric rule exists twice** (the bundle parser for installed manifests, the listing entry for listed requirements). They answer the same question over different inputs, in folders that must not import each other. Each is small and unit-tested. Accepted, not a finding. A shared home would be the contracts package; that is not needed now.
- **Removal:** Pass. The interim UI and its keys are removed, and the page watcher is adjusted.

## Design Walk Verdict

`Pass`. Round 6's walks, plus:
- **New node (the next cut), an old listed entry carrying the minimum:** `MADE_FOR_OLDER_AUTOBYTEUS`, so no minimum. The Available card reads "Made for an older AutoByteus" with no Install. An installed refused app of it falls to row 7, "No new version yet". Install is refused as older.
- **A newer entry:** unchanged. "Needs AutoByteus {minimum}+", and row 2 uses the minimum.
- **A working card whose listed version is older-contract:** `updateNeedsNewer` is false, so no backwards line. `updateAvailable` is false (not runnable), so no Update.
- **Row 4 for an older item:** not offered (runnable = both flags false). The card falls to row 7.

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

1. Row 2 takes the minimum from the listing item (the listed version). That is acceptable when the listing moved forward.
2. Reloading a folder that is unchanged on disk gives the same refusal again (DEC-014, approved).
3. The numeric direction rule exists in two folders (bundle parser, listing entry) by necessity. Keep both unit-tested.
4. AC-020 may need an evidence decision where a second contract value cannot be built on a node (stated in the AC).
5. Run `check:module-cycles --ticket` at the end. The `application-bundles` ↔ `application-packages` pair must not grow.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10; all categories 10.
- Prior findings AR-005 and L-5: resolved.
