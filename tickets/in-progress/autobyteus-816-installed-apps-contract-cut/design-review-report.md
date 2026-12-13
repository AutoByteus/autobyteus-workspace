# Design Review Report — autobyteus-816

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-003: UC-013 added; REQ-006, REQ-010, AC-007, AC-010 revised; DEC-006 decided: release on the beta channel under the founder's standing delegation; DEC-001 stays the founder's)
- Upstream Investigation Notes: `investigation-notes.md` (E-1..E-15)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001, SR-002, SR-003)
- Reviewed Design Spec: `design-spec.md` (**SR-003**, commit `54818c0d4a`), with its "Review Response (ARCH-REV-001)"
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review.md`; `follow-ups.md` (FU-001); `semantic-global/founder-rule-release-decision-delegated.md`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer, round 2 (Architecture Design Complete, revised SR-003)
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail: AR-001..AR-003 Medium; L-1, L-2 Low)
- Latest Authoritative Round: 2
- Current-State Evidence Basis:
  - Worktree at `54818c0d4a`, the same code base as round 1 (`fea66302fa`), so the round-1 graph and evidence are reused.
  - I diffed `12ed124a25..54818c0d4a`. Only ticket documents changed.
  - Code reopened for the corrections: `application-package-registry-entry-utils.ts` (all mappers), `application-package-registry-snapshot.ts`, `application-package-registry-service.ts:46-120`, `application-package-root-settings-store.ts`, `application-package-command-service.ts:89-107`, `application-bundle-service.ts` (snapshot use), and the web `applicationsPageStore.ts:100-155` and `pages/applications/index.vue`.

## Routing Classification Review

- `Medium` / `High`, unchanged. Review is justified.
- Approval: the founder's standing rule. UC-013 is a consistency detail within the direction; it is not `Pending`.

## Prior Findings Rechecked First

| ID | Round-1 problem | SR-003 answer | Verified against code | Status |
| --- | --- | --- | --- | --- |
| AR-001 | `source` re-derived from record presence | `sourceKind`, `source` (listing id / file name) and `removable` are taken from the registry snapshot entry; `installedVersion` comes from the LISTING record; the existing `ApplicationPackageSourceKind` enum is reused; Words rows are added for BUILT_IN and a folder without a record | The snapshot entries carry `sourceKind`, `source`, `displayName` and `isRemovable` (`application-package-registry-snapshot.ts`), decided by `mapBuiltInPackageEntry` / `mapPackageRecordEntry`. The catalog is populated from the same snapshot (`application-bundle-service.ts:116`), so diagnostic package ids match entry ids. A folder path (LOCAL_PATH `source`) is not exposed: `listingId` and `fileName` only for LISTING and FILE | **Resolved** (one wording slip, L-3) |
| AR-002 | Non-owner window undecided | UC-013: label plus "The node's owner can update it."; no Update, no Remove, `detail` null | The page's non-owner mode (`index.vue:10, 43-48`, `owner = page.isOwner`) shows installed apps only. The new rule needs no listing data | **Resolved** |
| AR-003 | Remove counts catalog apps only | `askRemove(target: RemovableApplication, pkg, listingItem)` with `RemovableApplication = { id, name, packageId }`. "Removed together" counts catalog and unavailable apps of the package; `folderMany` is counted over both | `askRemove` (`applicationsPageStore.ts:120-131`) uses only `packageId` and `name` of its first argument, so the narrower type fits both entry kinds. The kind stays from `pkg.sourceKind`; the page's `packageOf` finds record-less folders too (`listApplicationPackages` lists them) | **Resolved** |
| L-1 | Release wording contradictions | Status line, REQ-010, AC-010 and the basis line now agree with DEC-006 / REQ-012 / AC-013 | Read in the current documents | **Resolved** |
| L-2 | Beta notes claimed Proofline 0.3.0 | Notes reworded; delivery adds "Proofline 0.3.0 is now listed." after the listing step | Release Plan step 1 and step 3 | **Resolved** |

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. The round-1 premises still hold: the code is unchanged, and the founder's manifests reach the contract check and become `MADE_FOR_OLDER`.

| UC ID | Status | Design Alignment | Review Status |
| --- | --- | --- | --- |
| UC-001 | New | Pass (owner window); non-owner window by UC-013 | Confirmed |
| UC-002 | New | Pass | Confirmed |
| UC-003 | New | Pass | Confirmed |
| UC-004 | New | Pass: the source comes from the registry entry | Confirmed |
| UC-005 | New | Pass: BUILT_IN and record-less folder Words rows | Confirmed (L-3 wording) |
| UC-006 | New | Pass: `RemovableApplication`; "together" over both lists | Confirmed |
| UC-007, UC-008 | New (proof) | Pass | Confirmed |
| UC-009, UC-010 | New | Pass | Confirmed |
| UC-011 | New | Pass | Confirmed |
| UC-012 | Passing through | Pass | Confirmed |
| UC-013 | New | Pass | Confirmed |

## Data Contract Verdict

| Record | Verdict | Notes |
| --- | --- | --- |
| A. `refusal`, `name` on the diagnostic | Pass | Unchanged |
| B. `UnavailableApplication` | Pass | `sourceKind` uses the existing enum; `removable` comes from `isRemovable`; `listingId` / `fileName` come from the entry's `source` per kind; `detail` is owner-only. No folder path reaches a non-owner |

## Persisted-Data Transition Verdict

N/A: the change is read-only (unchanged from round 1).

## Spine Inventory Verdict

- Server read: Pass. Resolver → `ApplicationBundleService.listUnavailableApplications()` → catalog diagnostics joined with registry snapshot entries (+ LISTING record version) → entries.
- Page and phone merge: Pass.
- Update: Pass. The pending state reuses the listing item's pending.
- Remove: Pass.

## Ownership Overlap Verdict

| Item | Owner | Verdict |
| --- | --- | --- |
| Which source a package is, and whether it can be removed | Registry snapshot (`mapPackageRecordEntry` / `mapBuiltInPackageEntry`); the bundle service only joins | Pass |
| Refusal kind | Parser | Pass |
| Update / Remove actions | Page store (existing) | Pass |
| "Removed together" | `askRemove`, over both store lists | Pass |
| Card / row words | New card / row | Pass |

## Dependency Graph Verdict

Pass, unchanged. `ApplicationBundleService` already depends on the registry service (`Pick<…, "getRegistrySnapshot">`). Adding `findPackageRecord` to the `Pick` widens an existing edge and adds no folder edge. The design asks for `check:module-cycles --ticket` on the clean commit.

## Interface / Shared Structures / File Mapping / Removal

Pass. `RemovableApplication` is a narrow, named input. The enum is reused, not copied. Nothing is removed.

## Release Plan Verdict

Pass. L-1 and L-2 are resolved. The delegation, the order and the beta.9 statement hold as in round 1.

## Design Walk Verdict

`Pass`. My walks:

- Founder's Lead Radar and Proofline, owner window: Pass (unchanged).
- Non-owner window: label + "The node's owner can update it."; no button, no ⋯, no `detail`. Pass.
- Phone: Pass.
- Folder package with a runnable and a refused app → Remove: the dialog names both; the kind is `folderMany`; `removeApplicationPackage` removes the root. Pass.
- Refused app in a configured folder root with no record: entry `LOCAL_PATH`, folder remedy. Pass. The Remove wording slip is L-3.
- Refused BUILT_IN app: "Update AutoByteus.", no Remove (`isRemovable: false`). Pass.
- Update clicked twice: the listing item's pending state disables the button, and the command service refuses a second action as busy. Pass.

## Review Decision

**`Pass`.** All Medium findings are resolved and verified against the code. One Low wording item (L-3) is for implementation to fix in passing.

## Findings

### L-3 (Low, wording) — "No Remove" for a record-less folder contradicts the `removable` field the design defines

- Protects UC-005 and UC-006 (REQ-006).
- In SR-003, the Words row "MADE_FOR_OLDER, folder without a record" and the Design Walk row "Refused app in an env-root folder" both say "no Remove: not removable".
- The design's own contract sets `removable` from the registry entry's `isRemovable`. For a record-less configured root that is `true` (`mapLocalPackageEntry`, `application-package-registry-entry-utils.ts:43-58`). Removing it works today: `removeApplicationPackage` drops the root from `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` (`application-package-command-service.ts:94-107`, `removeAdditionalRootPath`), as the packages list already offers.
- Authoritative reading for implementation: the ⋯ Remove follows `removable` (owner window), so it shows for a record-less folder. Do not hard-code "no Remove" for that row; that would re-derive the registry's decision, which is what AR-001 removed.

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
| 11 | Design Walk | 9.5 | L-3 (wording) |

Overall: 9.95 / 10. Every category meets the 9.5 bar.

## Residual Risks And Suggestions (not findings)

1. **Version checks run after shape checks** (round 1). The design leaves this to DEC-001, which is accepted: the founder's apps are unaffected today.
2. **A package that yields neither an app nor a diagnostic** is recorded as FU-001, which is accepted.
3. **Non-owner wording for NEEDS_NEWER / INVALID.** "The node's owner can update it." reads a little loosely for "Can't be opened". It is acceptable under the label; implementation may keep the one sentence.
4. The module-cycle check was not run in either round because of machine load. Implementation runs `check:module-cycles --ticket` as the design states.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95. Category 11 = 9.5 (L-3, wording); all others 10.
- Low finding to fix in passing: L-3 (Remove follows `removable`; it shows for a record-less folder).
- Prior findings: AR-001, AR-002, AR-003, L-1 and L-2 are resolved.
