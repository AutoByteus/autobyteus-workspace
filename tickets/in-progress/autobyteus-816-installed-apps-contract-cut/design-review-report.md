# Design Review Report — autobyteus-816

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` at SR-007b, commit `d0c2d7e29b` (UC-014, REQ-013..REQ-015, AC-014..AC-016, DEC-011; SR-007b rewords UC-005, REQ-004, REQ-013, REQ-015, AC-006, AC-014, AC-016 and the UI desktop row)
- Upstream Investigation Notes: `investigation-notes.md` (E-1..E-19; E-16..E-19 new)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001..SR-007a)
- Reviewed Design Spec: `design-spec.md`
  - SR-007 at `84070ec84b` (handoff `5c1e0f9ede`): "SR-007: Version Numbers And Reinstall", Words.
  - SR-007a at `cc2c70f32d`: the Words table rewritten short, at the founder's request.
  - **SR-007b** at `e962e15f05` / `d0c2d7e29b`: replaces SR-007a. Only the necessary words; the Words table is declared the single authority for texts.
  - SR-005 and SR-006 (Small / Low deltas, routed direct) were read for context.
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review-sr007.md`; `follow-ups.md` (FU-004)
- Relevant Solution Revision IDs: SR-005, SR-006, SR-007, SR-007a, SR-007b
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: SR-007 (DEC-011: version numbers, Reinstall); SR-007a, then SR-007b, joined the same round.
- Prior Review Round Reviewed: 3 (ARCH-REV-003, Pass, nothing open)
- Latest Authoritative Round: 4
- Current-State Evidence Basis (code on the branch, read at the cited lines):
  - `application-listing-service.ts` (whole file: `view`, `update`, `requireRunnableEntry`, `itemOfEntry`);
  - `application-package-command-service.ts:130-260` (`updateListedPackage`, `installListed`, `installStaged`, `withBusy`);
  - `application-catalog-transition-service.ts:42-46, 78, 119, 156-178` and `application-catalog-transition-plan.ts`;
  - `file-application-bundle-provider.ts:146-153, 189-200` (diagnostic id; the folder name must equal the manifest id);
  - web `appUpdateStore.ts` and `windowNodeContextStore.ts:55` (`isEmbeddedWindow`).

## Routing Classification Review

- `Medium` / `High`: a new owner mutation over the update path that keeps the founder's data. Review is justified.
- SR-007a and SR-007b are words-only amendments and join the same round.

## The Solution Designer's Two Questions

### 1. Is the update transition safe when the old copy is INVALID?

**Yes, for the supported trigger.** Traced:
- An INVALID diagnostic's `applicationId` is `buildCanonicalApplicationId(packageId, <folder name>)` (`file-application-bundle-provider.ts:146-153`).
- A valid application must have `manifest.id === <folder name>` (`:197`).
- Reinstall keeps the package id (`updateListedPackage` → `installListed("update", …, packageId, existing)`). The listed package has the same folder, so the reinstalled valid app has the **same** canonical id as the old invalid one.
- The transition puts the package's invalid ids into `oldInvalidApplicationIds` (`application-catalog-transition-service.ts:78, 119`). The plan's `goneApplicationIds` excludes ids present in the candidate (`application-catalog-transition-plan.ts`), so the app is not gone. Its secrets and link trust stay (`:156-178`). This is the same mechanism MADE_FOR_OLDER → Update already relies on (E-9).
- The new package is validated before the swap (`installStaged` → `validatePackageRoot`). A rollback restores the files and the record. `withBusy` stops Reinstall and Update from running together.
- Not reachable, so not a finding: a broken copy whose app folder was renamed by hand inside the managed install root would make the old id "gone". Only manual tampering with a folder AutoByteus manages gets there.
- AC-016 proves the supported case on a node. That is the right proof.

### 2. Should the resolver compose two services, or use a narrow port?

**The resolver should compose them.**
- Nothing in the domain asks the question. The API layer joins two reads for one response, which is a composition, not a dependency.
- A port would need an asker in `application-bundles`, and there is none (Case 45: a port lives with its asker).
- The API layer already imports both `application-bundles` and `application-packages/listing` (`application-listing.ts`). So no folder edge is new, and `application-bundles` does not import `listing`.

## SR-007 Architecture Verdict

| Item | Verdict | Notes |
| --- | --- | --- |
| Contract B `availableVersion` | Pass | Public listing data, from the verified in-memory copy (`SignedList.current()`), with no network call on a phone read. The rule is "runs here and is higher" |
| `availableVersionOf` ownership | Pass | It sits in the listing service, beside `itemOfEntry`. Suggestion: make `itemOfEntry`'s `updateAvailable` use the same helper, so the rule is in one place, as the design says |
| `reinstall(listingId)` | Pass | It mirrors `update`: listing questions in the listing service; install state, busy and the transition in the command service. Refusals are named |
| `reinstallListedApplication` | Pass | Owner-only, beside `updateListedApplication`, with the same return |
| Web `reinstall` and card condition | Pass | Suggestion: the card compares the version strings, and the server uses `compareReleaseVersions`. Both strings come from the same listing entry (the record copies `entry.version`), so they agree in practice |
| NEEDS_NEWER versions | Pass | "The desktop window of its own embedded node" exists as `windowNodeContextStore.isEmbeddedWindow`; implementation should use it. SR-007b makes it text only ("Update AutoByteus to {available}" / "Update AutoByteus"), with no link |
| Dependencies | Pass | No new folder edge. Keep `check:module-cycles --ticket` current |
| FU-004 (exact minimum) | Accepted | An app's own manifest cannot carry it without the same break (E-17) |

## SR-007b Words Verdict

`Fail` (AR-004, narrowed).
- The Words table (SR-007b) is complete and clear. It also settles the two decisions I would have raised against SR-007a:
  - the reason ("made for an older AutoByteus") is in Details, owner only;
  - NEEDS_NEWER is text only, and "You have {current}" is dropped.
- Declaring the Words table the single authority for texts is the right structure.
- But the approved requirements and ACs still state the replaced texts in many places, and in two places they state replaced behavior. Implementation and API/E2E test against those ACs.

## Findings

### AR-004 — The requirements and ACs still state words and behavior that SR-007b replaced (Medium; category 1; Requirement Gap)

- Protects: UC-001..UC-004, UC-011, UC-013; REQ-002, REQ-003, REQ-005, REQ-014, REQ-015; AC-001, AC-004, AC-005, AC-007, AC-015.
- **Behavior contradictions** (not only wording):
  1. **REQ-002 (Must)**, UC-001, AC-001 and the persona row (line 38) require the reason in plain words on the marked app. REQ-002's scope includes UC-003, the phone. SR-007b puts the reason in Details, owner only, so the phone and non-owner windows show no reason. Reword REQ-002 to the decided behavior: the reason in Details, for the owner.
  2. **REQ-014 and AC-015** still require "You have {current}.", which SR-007b drops. AC-015 is a test criterion that would now fail against the design.
- **Quoted texts that are superseded** (requirements-doc at `d0c2d7e29b`):
  - "Needs an update" in lines 25 and 30, UC-001..UC-004, UC-011, UC-013, REQ-002, AC-001, AC-004 and AC-005;
  - "A newer version is not out yet" in UC-002, REQ-003 and AC-004;
  - "Update it in AutoByteus on your computer" in UC-003, REQ-005, AC-005 and the UI phone row;
  - "Install a newer version of its file" in UC-004;
  - "The node's owner can update it." in UC-013 and AC-007;
  - REQ-015's "Install its file again." and "Fix its folder. See why below." vs the table's "Reinstall its file" and "Fix its folder".
- **In the design spec:**
  - the basis line still says requirements "at SR-003";
  - the Paths row UC-013 (line 83) and the Review Response row (line 201) still say "The node's owner can update it.";
  - the beta notes (Release Plan, line 163) say "marked Needs an update";
  - the Visual State section's "The reason line ('Needs an update…')" (line 240).
- Proportionate fix: replace the quoted texts in UC, REQ and AC rows with the Words-table state they refer to (for example "the 'update available' label and button of the Words table"), so one place holds the words. Reword REQ-002 and REQ-014 / AC-015 to the decided behavior.
- Why Medium: AC-015 and REQ-002 contradict the design on behavior, and AC-001, AC-004, AC-005 and AC-007 assert texts the table replaced. A sentence in the revision record saying the table supersedes them does not change the ACs themselves.
- Classification: `Requirement Gap`. The fix is in the requirements, within the founder's direction, so the Solution Designer can approve it. No architecture change is needed.

## Use Cases And Behavior Basis

| UC ID | Review Status | Notes |
| --- | --- | --- |
| UC-001..UC-004, UC-011, UC-013 | Needs Correction | AR-004 (stale texts; REQ-002's reason) |
| UC-005 | Needs Correction | AR-004 (REQ-014 / AC-015 "You have {current}") |
| UC-014 (Reinstall) | Confirmed | Transition traced above |
| UC-002, UC-004, UC-006..UC-012 | Confirmed | Unchanged |

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 8 | AR-004 |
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

Overall: 9.8 / 10. Category 1 is below the 9.5 bar.

## Residual Risks And Suggestions (not findings)

1. Use `windowNodeContextStore.isEmbeddedWindow` for "its own embedded node".
2. Derive `itemOfEntry.updateAvailable` from `availableVersionOf`.
3. A hand-renamed app folder inside a managed install would be "gone" on Reinstall. This is not product-supported.
4. FU-001..FU-004 stand as recorded.

## Latest Authoritative Result

- Review Decision: **`Fail`**, `Requirement Gap`.
- SR-007's architecture (Reinstall, `availableVersion`, the composition) passes. SR-007b's Words table passes.
- AR-004 concerns only the requirements and ACs that still state replaced words, plus two replaced behaviors: REQ-002's visible reason, and REQ-014 / AC-015's "You have {current}".
- Score: overall 9.8. Category 1 = 8 (AR-004); all others 10.
