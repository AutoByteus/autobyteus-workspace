# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/requirements-doc.md` (Approved, SR-002)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/investigation-notes.md`
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/design-spec.md` (Ready, SR-003)
- Supplemental Task Artifacts Reviewed: `probes/listing-contract-prototype.mjs`, `probes/listing-contract-prototype-output.txt`, `follow-ups.md`, `handoff.md`; branch diff of `DESIGN.md` (rule 9 third exception) and `GLOSSARY.md`
- Relevant Solution Revision IDs: SR-002 (requirements), SR-003 (design)
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete from `/solution_designer` (Task autobyteus-46)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree `/home/autobyteus/workspace/.codex/worktrees/applications-catalog` at `693e9811ab` (base `origin/personal` `5dd41fbd33`). Opened: `application-catalog-transition-service.ts` 23–130; `application-package-command-service.ts` 1–218; `application-package-registry-service.ts` 48–180; `application-package-registry-store.ts` 23–176; `application-package-registry-entry-utils.ts` 56–70; `file-application-bundle-provider.ts` 443–456; `extension-catalog.ts` 1–115; `extension-package-installer.ts` 1–122; `extension-manager.ts` (catalog uses); `api/graphql/types/extensions.ts` 59, `private-network.ts` 101, `remote-collaboration-settings.ts` 113; `node-route-permissions.ts` 65–109; `api/rest/extensions.ts` 40–80; web `services/extensions/extensionActionClient.ts` (exists).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: three subsystems (server application packages, extensions via extraction, web Settings), new internet code-install path, new cross-version contract, new persisted record kinds, owner-access changes, external repository and signing key.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. Design approval `Not required` (recorded), not `Pending`.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Contradicted` (one approved requirement contradicted; see AR-001, AR-002). Everything else confirmed.
- Approved requirements / intended behavior understood: Yes. Settings → Applications with three install ways (signed listing; folder; file), GitHub link install removed, every install/update/reload/remove owner-only, data and configuration kept across update and file replace, today's removal rule.
- Relevant existing behavior and evidence confirmed: Yes. Every cited current-state statement I opened matches the code (transition sequence and rollback 82–130; only `remove` reads `kind` at 125; canonical ID from package ID; three `requireOwner` copies; `isOwnerAction` route table; `ExtensionCatalog` behavior; extension installer download/unpack/swap; registry snapshot joining settings roots and records).
- Scope guardrail confirmed: Yes (UC-001..UC-008; out of scope: manifest/SDK/devkit, Extensions behavior, data deletion on Remove, marketplace features).
- Approved change, preserved behavior, and outside scope understood: Yes (BEH-002..005 preserved, BEH-001 folder behavior preserved, REQ-012).
- Every prospective blocking `Design Impact` finding is traceable: Yes.
- Remaining material ambiguity: the listing file's format version (AR-001).
- Statements about existing code opened at their cited lines: all opened ones hold. One design statement about the effect of the change on existing data is inaccurate (AR-004, non-blocking).

| Behavior ID | Kind | Design Alignment With Approved Intent | Trigger / Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 (folder, GitHub removal) | User | Pass | Pass | Pass | Confirmed | — |
| BEH-002 (installed app shows with setup) | User | Pass | Pass | Pass | Confirmed | — |
| BEH-003 (remove: secrets removed, data kept) | User | Pass | Pass (transition 125–127) | Pass | Confirmed | — |
| BEH-004 (Extensions unchanged) | User | Pass | Pass | Pass (S1 guarded by existing tests; see AR-005 note) | Confirmed | — |
| BEH-005 (nothing runs at install) | System | Pass | Pass | Pass | Confirmed | — |
| BEH-006 (signed listing) | User | Fail (REQ-003 format version; REQ-002/DEC-012 names) | Pass | Pass | Needs Correction | AR-001, AR-002 |
| BEH-007 (install from a file) | User | Pass | N/A (new) | Unclear for the staging/busy order (AR-003) | Needs Correction | AR-003 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Internally Complete? | Consistent With Core Artifacts? | Status / Approval Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/listing-contract-prototype.mjs` + output | Pass | Pass | Pass | Pass | Pass | — |
| `DESIGN.md` rule 9 third exception (branch) | Pass | Pass | Pass | Pass with the design; consistent with REQ-003 only after AR-001 is settled | Pass | AR-001 |
| `GLOSSARY.md` Applications terms (branch) | Pass | Pass | Pass | Fail against REQ-002/DEC-012 wording (`catalog` release, `…_CATALOG_…` env) | Pass | AR-002 |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Design spec "Task Design Health Assessment" | — |
| Root-cause classification is explicit and evidence-backed | Pass | Owner gate only on Extensions resolvers (verified); trust code would be copied | — |
| Refactor needed now decision is explicit | Pass | Yes: `src/distribution/` extraction, one `requireOwner` | — |
| Refactor decision is supported by concrete design sections | Pass | File mapping, removal plan, S1/S2 | — |

## Data Contract Verdict

| Record / Message | Field Meaning, Writer, Reader | Identities, Relationships, Lifecycle | Flows Walked With Examples | Checked Against Existing Data / Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 listing file | Pass | Pass (listing ID; first wins on duplicate; unknown fields ignored; unknown `requires` key → needs newer) | Pass (SCN-001..008) | Pass (prototype: real Ed25519, tamper, `requires`) | Pass | Fail only against REQ-003 (AR-001); technically sound |
| C-2 package file | Pass | Pass | Pass | Pass (real `tar` 7.5.9, symlink refused) | Pass | Pass |
| C-3 registry record | Pass | Pass (one record per `packageId`; version never in the ID; kind-owned roots) | Pass | Pass (store reader/writer read; prototype storage keys) | Pass | Pass (AR-004 corrects one statement about old rows) |
| C-4 GraphQL / REST | Pass | Pass (listing ID only at listing boundary; package ID elsewhere) | Pass | Pass (route table, body-parser precedent `api/rest/extensions.ts`) | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SP-1 | List | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| SP-2 | Install from listing | Pass | Pass (listing decides whether, command service how) | Pass | Pass | Pass | Pass | Pass |
| SP-3 | Update | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| SP-4 | Remove | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| SP-5 | Install from file | Fail (LS-1 cannot be applied as written: the root and package ID are known only after unpack) | Pass | Pass | Pass | Pass | Fail (busy acquisition order unstated) | Fail — AR-003 |
| SP-6 | Install from folder | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| SP-7 | Listing release | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| LS-1 | Stage archive | Pass for SP-2/3 | Pass | N/A | Pass | Pass | Pass | Pass for listing; see AR-003 for file |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ApplicationListingService` | Pass | Pass | Pass | Pass | Never stages or runs transitions |
| `ApplicationPackageCommandService` | Pass | Pass | Pass | Pass | Only caller of the transition (AFB-003 kept) |
| `SignedList` | Pass | Pass | Pass | Pass | — |
| `ApplicationCatalogTransitionService` | Pass | Pass | Pass | Pass | Swap lives in apply/rollback/finalize hooks it already has |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Clear | Forbidden Explicit | Coherent | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `distribution` | Pass | Pass | Pass | Pass | No domain imports |
| `application-packages/listing` → `services` | Pass | Pass | Pass | Pass | Command service takes `ApplicationListingEntry` (type from `listing/`): a type-only back-reference; suggestion in Residual Risks |
| api → listing/services | Pass | Pass | Pass | Pass | — |

Owners receive their collaborators from the composition root; no new lookup; the existing `installer ?? new …` default disappears with the GitHub installer: `Pass`

## Interface Boundary Verdict

| Interface | Subject Clear | Singular | Identity Explicit | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `applicationListing(refresh)` / `installListedApplication(listingId)` / `updateListedApplication(listingId)` | Pass | Pass | Pass | Low | Pass |
| `importApplicationPackage(input { sourceKind: LOCAL_PATH, source })` | Pass | Pass | Pass | Low | Pass — deviation recorded, reason holds (the devkit, an external caller outside this ticket's scope, sends this field; removing it breaks it) |
| `POST /rest/application-package-files?fileName&replace` | Pass | Pass | Pass | Low | Pass |
| `ApplicationPackageCommandService.installListedPackage / updateListedPackage / installPackageFile / isBusy` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass` (`SignedList` replaces `ExtensionCatalog`, no wrapper; resolvers and route are framework entries).

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Signed list, checked download, safe unpack, version compare | Pass | Pass (extract once) | Pass | Pass | — |
| Commit / rollback / secrets removal | Pass | Pass (reuse transition) | N/A | Pass | — |
| Owner gate | Pass | Pass (one helper + route table) | Pass | Pass | — |
| Upload body parser | Pass | Pass (per-scope parser with `bodyLimit`, as `api/rest/extensions.ts`) | Pass | Pass | — |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear | Decision Sound | Supports Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/distribution/` | Pass | Pass | Pass | Pass | Two consumers, no domain imports |
| `src/application-packages/listing/` | Pass | Pass | Pass | Pass | — |
| `src/application-packages/installers/` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Trust mechanics | Pass | Pass | Pass | Pass | — |
| `requireOwner` | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field | Redundant Removed | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| C-3 record union | Pass | Pass (`source`, `normalizedSource`, `managedInstallPath` dropped) | Pass | Pass (per-kind union) | Pass | — |
| `downloadChecked` input | Pass | Pass | Pass | N/A | Pass | AR-005 note on `maxBytes` for Extensions |

Derived consumers of the changed record listed with a decision each: `Pass`.

One vocabulary: `Pass` inside the design (listing vs catalog is a good split); `Fail` across artifacts until the approved requirements use the same words (AR-002).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| server files in the mapping | Pass | Pass | Pass | Pass | — |
| web files in the mapping | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Matches Boundary | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/distribution/*` (flat) | Pass | Pass | Low | Pass | — |
| `application-packages/listing/*` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| GitHub import (installer, util, types, ids, registry methods, diagnostics, enum values, UI, docs, tests) | Pass | Pass | Pass | Pass | `restorePackageRecord`'s GitHub branch (registry service 174–179) goes with it; the restore must handle `LISTING`/`FILE` |
| `ExtensionCatalog`, extension download/unpack, `compareExtensionVersions` | Pass | Pass | Pass | Pass | — |
| Three `requireOwner` copies | Pass | Pass | Pass | Pass | — |
| `ApplicationPackagesManager.vue` and GitHub UI | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Retention Exists | Clean-Cut Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| GitHub import | No | Pass | Pass | — |
| Import mutation `sourceKind` | No (live external caller, not legacy) | Pass | Pass | Deviation reason holds |
| Registry reader skipping unknown kinds | No (generic reader policy) | Pass | Pass | — |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `registry.json` | Directly Usable — No Migration | Pass | Pass | N/A | Pass | AR-004: the stated outcome for a GitHub row and the downgrade scope are inaccurate; the decision stands |
| `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` | Unchanged | Pass | Pass | N/A | Pass | FU-003 |
| App data under `<data>/applications/<storageKey>` | Unchanged; ID version-independent | Pass (prototype) | Pass | N/A | Pass | — |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| S1 extraction guarded by unchanged extension tests | Pass | Pass | Pass | Pass |
| S2–S5 | Pass | Pass | Pass | Pass |
| S6 with OA-001 before code review | Pass | Pass (tests via override; built-in key until then reads as unverified) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Listing / record / API shapes | Yes | Pass | Pass | Pass | — |
| File-install sequence | Yes | Fail | N/A | Fail | AR-003 |

## Material Premise Validation

### MP-001 — Two installs of the same application from files run at once

- Related requirement: REQ-014 (one lifecycle action per application), REQ-016.
- Behavior: BEH-007.
- Initiating basis kind: `User`.
- Trigger: Settings → Applications → Install from a file; the owner picks a file and confirms. A second pick while the first upload/install runs needs the UI to allow it (not specified) — two individually supported actions do not establish a concurrent workflow.
- Forward path: `installPackageFile` → stage → identify app id → transition. Concurrent same-app is `Unclear`/not established.
- Consequence: not used to drive AR-003. AR-003 rests on the sequential path: LS-1 as written stages into `<root>.new` before the root exists for a file install, and the design states the busy set is "held from before staging", which cannot hold for a file. The finding asks for the order to be written down, not for concurrency machinery.
- Reachability: `Unclear` for concurrency; the sequential gap is reachable (every file install).
- Review consequence: AR-003 limited to specifying the order.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| REQ-003 / DEC-018 "format version" vs design without one | Approved basis and design disagree; downstream validation reads REQ-003 | AR-001 | Open |

## Review Decision

`Fail`.

## Findings

### AR-001 — Requirement Gap — the design drops the listing format version that approved REQ-003 requires

- Severity: Blocking (cheap to resolve).
- Protects: REQ-003 ("The list file carries a format version"), DEC-018 ("format version" listed in the marketplace-ready shape).
- Scope status: `Requirement Gap — User Approval Required` (or whatever approval the Solution Designer judges REQ-003's approved text needs).
- Changes approved behavior: Yes, either way the approved text and the design must be made to agree.
- Problem: the design spec records the missing format version as a "deliberate deviation" and SR-003 says "Requirements impact: none", but a deviation with a reason applies to design practices, not to an approved requirement. As it stands, the approved basis says the file carries a format version and C-1, DESIGN.md rule 9 and the planned docs say it does not; code review and API/E2E check against REQ-003 and would find the gap after implementation.
- Evidence: requirements-doc.md REQ-003 and DEC-018; design-spec.md "Deliberate deviations (2)", C-1 example (no version field), "Contract changes the validation caused"; solution-revision-record.md SR-003.
- Technical note (non-authoritative): the design's reasoning holds technically: a file-level version with no reader that changes behavior would be a field nothing reads (Principle 17), and per-entry `requires` with the unknown-key rule covers the growth case the prototype shows. So either outcome is technically workable; the choice belongs to the requirement owner.
- Required update: settle REQ-003 (and DEC-018) and the design together: amend REQ-003 with the needed approval and record it as a requirements revision, or add the version field to C-1 with its reader and rule. Then make the design spec, DESIGN.md rule 9 text and SR entry agree.
- Proportionate: one requirement sentence or one field.
- Recipient: Solution Designer.

### AR-002 — Requirement Gap (wording) — approved names `catalog` differ from the design's `listing`

- Severity: Blocking with AR-001 (same revision; no behavior change).
- Protects: REQ-002 (release `catalog`), REQ-013 / DEC-012 (env names `AUTOBYTEUS_APPLICATIONS_CATALOG_URL`, `AUTOBYTEUS_APPLICATIONS_CATALOG_PUBLIC_KEY`), AC-012.
- Scope status: `Within Approved Scope` for the intent; wording of approved text.
- Changes approved behavior: No (names only), but the approved text names concrete operational identifiers a developer uses (REQ-013) and the release tag the nodes fetch.
- Problem: the design renames to release `listing` and `AUTOBYTEUS_APPLICATIONS_LISTING_URL`/`…_PUBLIC_KEY` for a good reason (Principle 15: "catalog" already means installed applications), and GLOSSARY follows, but the approved requirements still name the old identifiers. AC-012 tests and docs would pick one or the other.
- Evidence: requirements-doc.md REQ-002, DEC-012; design-spec.md C-1 URL, file mapping `application-listing-source.ts`; GLOSSARY diff; SR-003 mentions only the tag.
- Required update: update the requirements text (REQ-002, REQ-003 wording "list", DEC-012) to the listing vocabulary in the same revision as AR-001.
- Recipient: Solution Designer.

### AR-003 — Design Impact — the file-install sequence (staging location, identity, busy) is not specified and LS-1 does not fit it

- Severity: Blocking, small.
- Protects: REQ-016, REQ-014, AC-015, AC-013; QR-004.
- Scope status: `Within Approved Scope`. Changes approved behavior: No.
- Problem: LS-1 is `clear <root>.new → write archive → unpack → …`, and the off-spine section says the busy set is held "from before staging". For a file install the root `<data>/application-packages/file/<id>` and the package ID `application-file:<id>` are known only after unpacking, so neither statement can be applied; the implementer has to invent where an upload is staged, when the package ID is fixed, when busy is taken, when the `409` existence check runs relative to staging, and what is removed on refusal. A fixed shared staging folder would let two file installs (of different applications) overwrite each other's staging; the `409` path also needs its staged files removed so a refused upload leaves nothing behind (AC-015 "refused, nothing installed").
- Evidence: design-spec.md LS-1, "Off-Spine Concerns" busy set, SP-5, Interface `stage(bytes|download, expectedAppId?)`.
- Required update: write SP-5's order in the spec, owned by `ApplicationPackageCommandService`: e.g. stage into a unique folder under the file-install area (same filesystem as the roots, so the later rename works) → read the one application id → package ID → take busy (refuse `APPLICATION_BUSY`) → existing `FILE` record and `replace` → `409` (discard staging) or move the staged root to `<root>.new` → validate → transition `import`/`update` → release busy; on any refusal discard the staging folder. Adjust LS-1 to say its staging location for files.
- Proportionate: a few spec lines; no new component.
- Recipient: Solution Designer.

### AR-004 — Design Impact (non-blocking) — the persisted-data section misstates what happens to a GitHub row and on downgrade

- Severity: Non-blocking; correct the text.
- Protects: Data Continuity section of the requirements (acceptable loss), accuracy of the §2 answer.
- Problem: the spec says a GitHub row "would be left out of the list with a logged warning naming its package ID, and its folder left on disk". In the code, the GitHub install's root is also in `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` (command service 170); when the store no longer reads the row, `getRegistrySnapshot` maps that configured root with no record through `mapLocalPackageEntry` (registry service 66–73, entry utils 56–60), so the folder is still discovered, as a folder install under a new package ID `application-local:<path>` (new canonical IDs, a "configured but no registry record" diagnostic). This stays within the approved acceptable loss (DEC-015), so no machinery is needed; the statement should say what really happens. Likewise RSK-001: an older AutoByteus's reader requires `normalizedSource` (store 63), so after the first write by the new code it also drops `LOCAL_PATH` rows (their roots stay in settings and are rediscovered with no record).
- Required update: correct the two statements in "Persisted Data / State Transition Decision" and RSK-001.
- Recipient: Solution Designer.

### AR-005 — Design Impact (non-blocking) — the shared download must not add a size limit to Extensions

- Severity: Non-blocking; one line of guidance.
- Protects: REQ-012 / AC-010.
- Problem: today's extension download has no size limit (`extension-package-installer.ts` 200–214); `downloadChecked` takes `maxBytes` and C-2 sets 100 MiB for applications. If the extracted function makes the limit mandatory, Extensions gain a refusal they do not have today. The extracted messages also need the extension wording kept (`label`).
- Required update: state that Extensions pass no limit (or `maxBytes` is optional) and keep their messages.
- Recipient: Solution Designer (can be folded into implementation guidance).

## Classification

`Requirement Gap` (AR-001, AR-002) with `Design Impact` (AR-003; AR-004 and AR-005 non-blocking).

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- RSK-003: implementation cannot pass code review until Ryan runs OA-001; plan the request early in S6.
- Awaited install/update mutations hold an HTTP request up to the 5-minute download bound; accepted tradeoff, recorded.
- Suggestion (not a finding): `installListedPackage` could take a narrow input (`{ listingId, name, version, packageUrl, sha256 }`) defined in `services/` to avoid the type-only back-reference from `services` to `listing/`.
- Suggestion: the requirements' UI line asks for the "file version" in file rows; C-3 has only `fileName`, which stands in for it. Worth one word in the requirements revision.
- Swap by directory rename on Windows needs the drained worker's handles closed; the Extensions installer already swaps the same way, so no new risk.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 not used to drive machinery)
- Notes: the architecture itself is sound: data contract validated with a real prototype, clean ownership (listing decides whether, command service decides how, one transition owner), proper extraction, explicit removal, evidence-backed `Directly Usable` decision, sound `sourceKind` deviation. A re-review needs only AR-001..AR-003 checked (and AR-004/005 text).
