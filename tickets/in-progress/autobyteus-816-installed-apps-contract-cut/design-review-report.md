# Design Review Report — autobyteus-816

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-002: REQ-012 and AC-013 added; DEC-006 decided: release on the beta channel under the founder's standing delegation; DEC-001 stays the founder's)
- Upstream Investigation Notes: `investigation-notes.md` (E-1..E-15)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001, SR-002)
- Reviewed Design Spec: `design-spec.md` (**SR-002**, commit `12ed124a25`). SR-002 differs from SR-001 only by the "Release Plan" and the risk note. App behavior is unchanged, so the findings below, made against SR-001's app design, apply to SR-002 as they stand.
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review.md`; `semantic-global/founder-rule-release-decision-delegated.md` (the delegation DEC-006 cites)
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Solution Designer handoff, 2026-12-13 (urgent: the founder's installed apps vanished on beta.9)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - Worktree `autobyteus-816-installed-apps-contract-cut` at `12ed124a25` (SR-002; app design as at `2a09b6b7b4`), base `fea66302fa`, 0 behind `origin/personal`.
  - Proofline clone at `c61d41b`.
  - Code opened at every cited line and beyond (listed below).
  - The founder's real manifests read: Lead Radar `v1.1.0` and Proofline `c61d41b`.
  - Load was 35–43, so I did not run `check:module-cycles`; the edges are reasoned from the imports.

## Routing Classification Review

- `Medium` / `High` (new GraphQL read, the founder's data on the update path, a release). Review is justified.
- Approval: the founder's standing rule; not `Pending`.

## Review Order And Weight

1. Use cases, against the founder's real state.
2. The data contract (refusal kind, `UnavailableApplication`).
3. The owners of "which source a package is" and "what Remove removes".
4. The update and remove paths over a refused package.
5. Dependencies.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`.
- Verified premises:
  - **The founder's two apps reach the contract check, so they will read `MADE_FOR_OLDER_AUTOBYTEUS`, not `INVALID`.** The parser rejects unknown and legacy fields before the version checks (`application-manifest.ts:200-227`). The real manifests (Lead Radar 1.1.0, Proofline 0.2.2) have exactly the allowed top-level, `ui` and `backend` keys, `manifestVersion` 5 and `ui.frontendSdkContractVersion` 6. So the first refusal is the frontend-contract one.
  - **Update over a refused package needs nothing from the catalog.** `updateListedPackage` checks only the package record (`application-package-command-service.ts:150-158`). The listing view is built from records (`application-listing-service.ts:53-63, 103-121`), so a refused install has `installedPackageId`, `installedVersion` and `updateAvailable`. The transition counts the package's invalid applications (`application-catalog-transition-plan.ts:12-22, 32`).
  - **Remove of a refused package works.** The candidate holds nothing, so the invalid application is "gone", and its data goes as for any removed app.
  - **The phone can read it.** `listApplications` has no owner check (`application.ts:58-60`). `requireOwner` is the only owner gate (`owner-access.ts`), and a non-throwing sibling is a small addition.
  - **Mixed node versions:** the single combined query is fine. DESIGN.md rule 9 says not to design for version skew.

| UC ID | Status | Design Alignment | Current-State Evidence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass (owner window) | Pass | Needs Correction | AR-002 (non-owner window) |
| UC-002 | New | Pass | Pass | Confirmed | — |
| UC-003 | New | Pass | Pass (`MobileApplicationsScreen.vue:28` empty state) | Confirmed | — |
| UC-004 | New | Fail for a folder root without a package record | `application-package-registry-service.ts:52-69` | Needs Correction | AR-001 |
| UC-005 | New | Fail for the same roots (source BUILT_IN has no Words row) | same | Needs Correction | AR-001 |
| UC-006 | New | Fail for a multi-app folder package | `applicationsPageStore.ts:120-131` | Needs Correction | AR-003 |
| UC-007, UC-008 | New (proof) | Pass | E-8, E-9 confirmed | Confirmed | — |
| UC-009, UC-010 | New | Pass | E-13 | Confirmed | — |
| UC-011 | New | Pass | — | Confirmed | — |
| UC-012 | Passing through | Pass | Catalog cards and the Available filter unchanged | Confirmed | — |

## Data Contract Verdict

| Record | Verdict | Notes |
| --- | --- | --- |
| A. `refusal`, `name` on the diagnostic | Pass | Set at the parser's own mismatch checks; the numeric compare decides older or newer |
| B. `UnavailableApplication` | Fail | `source` is derived from record presence ("no record → BUILT_IN"), which is wrong for configured folder roots. The GraphQL enum is left "existing if present, else new", although `ApplicationPackageSourceKind` exists (`api/graphql/types/application-packages.ts:26-38`). See AR-001 |

## Persisted-Data Transition Verdict

N/A for this change. It is read-only; the existing update path writes, and UC-007/008 prove it.

## Spine Inventory Verdict

- Server read: Pass.
- Page and phone merge: Pass.
- Update: Pass.
- Remove: Fail (AR-003).

## Ownership Overlap Verdict

| Item | Owners | Holds | Notes |
| --- | --- | --- | --- |
| Which source a package is | `mapPackageRecordEntry` in the registry snapshot (`application-package-registry-entry-utils.ts:91-103`), which the catalog already reads; the planned service rule "no record → BUILT_IN" | Fail | AR-001 |
| Refusal kind | Parser | Pass | — |
| Update / Remove actions | Page store (existing) | Pass; Remove's "together" set: AR-003 | — |
| Card / row words | New card / row | Pass | — |

## Dependency Graph Verdict

Pass.
- No new folder edge:
  - `application-bundles` already imports `application-packages` (`application-bundle-service.ts:10-14`);
  - the GraphQL type files already import `owner-access.ts` (`application-listing.ts`);
  - web components already read stores.
- The design asks for `check:module-cycles --ticket` on the clean commit, which is the right gate.

## Interface / Shared Structures / File Mapping / Removal

Pass, apart from AR-001's enum. Nothing is removed. The page watcher's adjustment is named.

## Release Plan Verdict (SR-002)

Pass, with two Low wording items.
- The delegation holds. The founder's rule ("You decide release you are solution designer") covers an AutoByteus beta; a stable release stays his. DEC-006 records the quote's source.
- The order is sound: beta with the fix → Proofline 0.3.0 GitHub release (Linux build, members checked for AppleDouble) → listing PR → signed list. Each step follows its RELEASE.md, and the SDK is not republished because its source does not change.
- The design's statement about beta.9 holds against the code. A node still on beta.9 sees Proofline 0.3.0 as listed, but its refused 0.2.2 has a record, so Install answers "already installed" (`application-package-command-service.ts:139-141`) and no card offers Update. Lead Radar has the proven manual path (AC-003).
- AC-013 makes done observable: a live-listing check on an isolated node of the new beta.

### L-1 (Low, wording) — The release decision still reads "Needs user" / "only on the founder's word" in places

- Requirements "Document Status" still says DEC-006 is `Needs user`.
- REQ-010 says "Published only on the founder's word", and AC-010 says "nothing published". Under SR-002 both now contradict REQ-012 and AC-013.
- The design spec's basis line still cites the requirements "at SR-001".
- Align them with DEC-006 (decided, beta, delegation).

### L-2 (Low, wording) — The beta notes claim Proofline 0.3.0 "is out with this release", but it is released after the beta

- The plan publishes the beta first, so at that moment Proofline 0.3.0 is not out yet. If its release slips, the notes are wrong.
- Word it so it holds at publication time (for example "Proofline 0.3.0 follows in the listing"), or add the Proofline line to the release notes after step 3.

## Design Walk Verdict

`Fail`. My walks:

- **Founder's Lead Radar, owner window.** Diagnostic `MADE_FOR_OLDER` → card → listing item `updateAvailable` → Update → `updateListedPackage` → same package id → catalog refresh → normal card. Pass.
- **Founder's Proofline (only 0.2.2 listed).** "A newer version is not out yet." Pass.
- **Phone.** Rows; the empty state only when both lists are empty. Pass.
- **A non-owner desktop window** (supported: `index.vue:10`, "A window without the owner credential: installed applications only"). It has no listing view, so no Words row applies. The design gives no rule (AR-002).
- **A folder root from the `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` setting** (`application-package-root-settings-store.ts:18, 55`), whose app is refused. Such roots enter the registry snapshot with no record (`application-package-registry-service.ts:63-69`), so the design calls it `BUILT_IN`. The Words table has no BUILT_IN row (AR-001).
- **Remove of a folder package holding a runnable app and a refused app.** `askRemove` computes the dialog's kind and its "removed together" list from the catalog only (`applicationsPageStore.ts:121-123`). The refused app, which is removed with the package, is not named. A package whose only catalog app is gone reads as a single-app folder (AR-003).

## Material Premise Validation

| Finding | Trigger | Supported? | Forward path |
| --- | --- | --- | --- |
| AR-001 | A refused app in a folder root configured by `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` | Yes: a documented node setting, read by the root settings store | Snapshot entry with no record → `findPackageRecord` null → design's `BUILT_IN` → no Words row; remedy wrong or undefined |
| AR-002 | The owner opens Applications in a desktop window without the owner credential | Yes: the page's stated mode (`index.vue:10`, `page.isOwner`) | No listing view → the Words table's rows all key on listing data → undefined text |
| AR-003 | Remove on a multi-app folder package with one app refused | Yes: UC-006 plus multi-app folders (the existing `folderMany` dialog) | `askRemove` counts catalog apps only → the dialog omits an app it removes |

## Review Decision

**`Fail`.** Classification: `Design Impact`. Small, bounded corrections; the main path for the founder's two apps passes.

## Findings

### AR-001 — `source` is re-derived from record presence instead of taken from the registry's owner (Medium; category 5)

- Protects UC-004 and UC-005 (REQ-004: the right remedy per source).
- Problem:
  - The design sets `source` from `findPackageRecord(packageId)`: no record means `BUILT_IN`.
  - The registry snapshot already decides each package's source (`mapPackageRecordEntry`): a configured folder root with no record is `LOCAL_PATH`, and only the built-in root is `BUILT_IN`. The catalog is already built from that snapshot (`application-bundle-service.ts`, `populateCacheFromRegistrySnapshot`).
  - Re-deriving the source mislabels configured folder roots as `BUILT_IN`, which has no Words row.
  - The design also leaves the GraphQL enum open, although `ApplicationPackageSourceKind` exists.
- Required update:
  - `listUnavailableApplications` takes `sourceKind` from the registry snapshot entry of the package, and `listingId`, `version` and `fileName` from its record when it has one.
  - Reuse the existing `ApplicationPackageSourceKind` enum.
  - Add the Words rows for `BUILT_IN` and for a `LOCAL_PATH` without a record (the folder remedy), or state that they share the folder row.

### AR-002 — The card's state in a window without the owner credential is not decided (Medium; category 1)

- Protects UC-001 and UC-002 (REQ-001/REQ-002: listed and marked in every view of the Applications page).
- Problem:
  - The Applications page has a supported non-owner mode (installed apps only). The listing view is owner-only (`application-listing.ts:65`), so the card there has no listing item.
  - Every Words row for a listing app keys on that item: update available, no runnable version, or listing unreachable.
  - A non-owner window would show "Can't check for a newer version right now", which is wrong, or something left to implementation.
- Required update:
  - Add the non-owner window to the use-case walk, with its words. For example, the phone's "Update it in AutoByteus on <the node>'s own window" and no Update.
  - State that the ⋯ Remove is hidden there, as on runnable cards.

### AR-003 — Remove from a refused card does not name what it removes (Medium; category 11)

- Protects UC-006 (REQ-006: "today's Remove dialog").
- Problem:
  - `askRemove(application, pkg, listingItem)` takes a catalog entry.
  - It computes the dialog's kind (`folder` / `folderMany`) and its `applications` list from `useApplicationStore().applications` only (`applicationsPageStore.ts:120-131`). The page's `togetherOf` does the same.
  - For a folder package holding runnable and refused apps, the dialog omits the refused ones it removes. A package whose only catalog app is refused counts as a single-app folder.
  - The design passes `{ id: applicationId, name, packageId }` to a function typed for `ApplicationCatalogEntry`.
- Required update:
  - Name the Remove input the page store needs (id, name, packageId).
  - Make "removed together" count the package's unavailable applications too, for both kinds of card.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 8 | AR-002 |
| 2 | Data Contract And Persisted Data | 10 | — (the source field is scored under AR-001) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 8 | AR-001 |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 8 | AR-003 |

Overall: 9.5 (9.45) / 10. Three categories are below the 9.5 bar.

## Residual Risks And Suggestions (not findings)

1. **Version checks run after shape checks.** The parser rejects unknown and legacy fields before it reads `manifestVersion` and the contract versions. A future cut that removes or adds a manifest field would make older or newer apps read `INVALID` ("Can't be opened") instead of "Needs an update". This does not affect the founder's apps today. Suggestion: read the two version fields first. It also matters for DEC-001.
2. **An installed package that yields neither an app nor a diagnostic stays invisible.** Examples: an unreadable `applications/` folder, or an app folder without `application.json`, both skipped by `scanBundleRoot`. This premise is not product-supported today; I note it for "never vanish silently".
3. **Update progress.** The card should show the same pending state as a normal card during Update (`listingPendingOf`). Implementation can reuse it.

## Latest Authoritative Result

- Review Decision: `Fail` (`Design Impact`)
- Material-Premise Gate: `Pass`
- Score: overall 9.45. Categories below 10:
  - 1 = 8 (AR-002)
  - 5 = 8 (AR-001)
  - 11 = 8 (AR-003)
- Low findings to fix in passing: L-1 and L-2 (release wording).
- Notes:
  - The founder's path (refused Lead Radar and Proofline → visible → Update keeps data) is sound and verified against the code.
  - The SR-002 Release Plan passes.
  - The three Medium corrections are small decisions the design must state.
