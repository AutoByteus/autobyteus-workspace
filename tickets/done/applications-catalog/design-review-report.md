# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/requirements-doc.md` (Approved, SR-004)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/investigation-notes.md`
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/design-spec.md` (Ready, SR-005)
- Supplemental Task Artifacts Reviewed: `probes/listing-contract-prototype.mjs`, `probes/listing-contract-prototype-output.txt`, `follow-ups.md`, `handoff.md`; branch diff of `DESIGN.md` (rule 9 third exception) and `GLOSSARY.md`
- Relevant Solution Revision IDs: SR-002 (requirements), SR-003 (design), SR-004 (requirements amendment and design revision after ARCH-REV-001), SR-005 (single owners after ARCH-REV-003)
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: Architecture Design Complete, revised (SR-005, commit `5cd07e9c64`), from `/solution_designer` after ARCH-REV-003 (AR-006..AR-009). Requirements unchanged (SR-004).
- Prior Review Round Reviewed: 3 (ARCH-REV-003, Fail: AR-006, AR-007 Medium; AR-008, AR-009 Low)
- Latest Authoritative Round: 4
- Current-State Evidence Basis: round 2 at `14870dcc4f` (diff `693e9811ab..14870dcc4f`: requirements-doc, design-spec, SR record, investigation notes; no source change). Round 1: worktree `/home/autobyteus/workspace/.codex/worktrees/applications-catalog` at `693e9811ab` (base `origin/personal` `5dd41fbd33`). Opened: `application-catalog-transition-service.ts` 23–130; `application-package-command-service.ts` 1–218; `application-package-registry-service.ts` 48–180; `application-package-registry-store.ts` 23–176; `application-package-registry-entry-utils.ts` 56–70; `file-application-bundle-provider.ts` 443–456; `extension-catalog.ts` 1–115; `extension-package-installer.ts` 1–122; `extension-manager.ts` (catalog uses); `api/graphql/types/extensions.ts` 59, `private-network.ts` 101, `remote-collaboration-settings.ts` 113; `node-route-permissions.ts` 65–109; `api/rest/extensions.ts` 40–80; web `services/extensions/extensionActionClient.ts` (exists).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: three subsystems (server application packages, extensions via extraction, web Settings), new internet code-install path, new cross-version contract, new persisted record kinds, owner-access changes, external repository and signing key.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. Design approval `Not required` (recorded), not `Pending`.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed` (round 2: REQ-003/DEC-018 amended and REQ-002/DEC-012 renamed in SR-004, within the Solution Designer's approval authority under Ryan's direction, Ryan informed; requirements and design now agree).
- Approved requirements / intended behavior understood: Yes. Settings → Applications with three install ways (signed listing; folder; file), GitHub link install removed, every install/update/reload/remove owner-only, data and configuration kept across update and file replace, today's removal rule.
- Relevant existing behavior and evidence confirmed: Yes. Every cited current-state statement I opened matches the code (transition sequence and rollback 82–130; only `remove` reads `kind` at 125; canonical ID from package ID; three `requireOwner` copies; `isOwnerAction` route table; `ExtensionCatalog` behavior; extension installer download/unpack/swap; registry snapshot joining settings roots and records).
- Scope guardrail confirmed: Yes (UC-001..UC-008; out of scope: manifest/SDK/devkit, Extensions behavior, data deletion on Remove, marketplace features).
- Approved change, preserved behavior, and outside scope understood: Yes (BEH-002..005 preserved, BEH-001 folder behavior preserved, REQ-012).
- Every prospective blocking `Design Impact` finding is traceable: Yes.
- Remaining material ambiguity: None.
- Statements about existing code opened at their cited lines: all opened ones hold. One design statement about the effect of the change on existing data is inaccurate (AR-004, non-blocking).

| Behavior ID | Kind | Design Alignment With Approved Intent | Trigger / Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 (folder, GitHub removal) | User | Pass | Pass | Pass | Confirmed | — |
| BEH-002 (installed app shows with setup) | User | Pass | Pass | Pass | Confirmed | — |
| BEH-003 (remove: secrets removed, data kept) | User | Pass | Pass (transition 125–127) | Pass | Confirmed | — |
| BEH-004 (Extensions unchanged) | User | Pass | Pass | Pass (S1 guarded by existing tests; see AR-005 note) | Confirmed | — |
| BEH-005 (nothing runs at install) | System | Pass | Pass | Pass | Confirmed | — |
| BEH-006 (signed listing) | User | Pass (SR-004) | Pass | Pass | Confirmed | — (AR-001, AR-002 resolved) |
| BEH-007 (install from a file) | User | Pass | N/A (new) | Pass ("Install from a file: order", LS-1) | Confirmed | — (AR-003 resolved) |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Internally Complete? | Consistent With Core Artifacts? | Status / Approval Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/listing-contract-prototype.mjs` + output | Pass | Pass | Pass | Pass | Pass | — |
| `DESIGN.md` rule 9 third exception (branch) | Pass | Pass | Pass | Pass (consistent with amended REQ-003) | Pass | — |
| `GLOSSARY.md` Applications terms (branch) | Pass | Pass | Pass | Pass (REQ-002/DEC-012 now use listing vocabulary) | Pass | — |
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
| C-1 listing file | Pass | Pass (listing ID; first wins on duplicate; unknown fields ignored; unknown `requires` key → needs newer) | Pass (SCN-001..008) | Pass (prototype: real Ed25519, tamper, `requires`) | Pass | Pass (REQ-003 amended, SR-004) |
| C-2 package file | Pass | Pass | Pass | Pass (real `tar` 7.5.9, symlink refused) | Pass | Pass |
| C-3 registry record | Pass | Pass (one record per `packageId`; version never in the ID; kind-owned roots) | Pass | Pass (store reader/writer read; prototype storage keys) | Pass | Pass (AR-004 text corrected) |
| C-4 GraphQL / REST | Pass | Pass (listing ID only at listing boundary; package ID elsewhere) | Pass | Pass (route table, body-parser precedent `api/rest/extensions.ts`) | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SP-1 | List | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| SP-2 | Install from listing | Pass | Pass (listing decides whether, command service how) | Pass | Pass | Pass | Pass | Pass |
| SP-3 | Update | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| SP-4 | Remove | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| SP-5 | Install from file | Pass (unique staging → id → package ID → busy → record/409 → moveToPending → validate → transition → release; discard on every refusal) | Pass | Pass | Pass | Pass | Pass | Pass |
| SP-6 | Install from folder | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| SP-7 | Listing release | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| LS-1 | Stage archive | Pass (unique `.staging/<random>/` on the roots' filesystem; `moveToPending`, `discard`) | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ApplicationListingService` | Pass | Pass | Pass | Pass | Listing decisions only (verified → listed → runnable → higher version → command); install state no longer decided here (AR-006 resolved, SR-005) |
| `ApplicationPackageCommandService` | Pass | Pass | Pass | Pass | Only caller of the transition; sole owner of install state (busy / already installed / not installed) under the lock for every kind (SR-005) |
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
| `unpackPackageArchive(bytes, targetDir)` | Pass | Pass (owns the temporary archive file) | Pass | Low | Pass (AR-009 resolved) |
| `readSignedListSource(env, { url, publicKeyPem, urlVariable, publicKeyVariable })` | Pass | Pass | Pass | Low | Pass |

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
| Developer-override source reading (built-in URL/key, env override read once) | Pass | Pass (`src/distribution/signed-list-source.ts`) | Pass | Pass | AR-007 resolved: both source files keep constants only |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field | Redundant Removed | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| C-3 record union | Pass | Pass (`source`, `normalizedSource`, `managedInstallPath` dropped) | Pass | Pass (per-kind union) | Pass | — |
| `downloadChecked` input | Pass | Pass | Pass | N/A | Pass | `maxBytes?` optional, Extensions pass none (AR-005 resolved) |

Derived consumers of the changed record listed with a decision each: `Pass`.

One vocabulary: `Pass` (listing vs catalog; requirements now use the same words, SR-004 vocabulary note).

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
| `registry.json` | Directly Usable — No Migration | Pass | Pass | N/A | Pass | AR-004 resolved: GitHub-row rediscovery and RSK-001 downgrade scope now stated accurately (checked against store 63, registry service 66–73, entry utils 56–60, command service 126/170) |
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
| File-install sequence | Yes | Pass | N/A | Pass | 7-step order in the spec |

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
| REQ-003 / DEC-018 "format version" vs design without one | Approved basis and design disagreed | AR-001: REQ-003/DEC-018 amended in SR-004 | Resolved |

## Review Decision

`Pass` (round 4).

## Findings

AR-001..AR-005 stay resolved (ARCH-REV-002). AR-006..AR-009 are resolved in SR-005, checked against the `14870dcc4f..5cd07e9c64` design-spec diff (see ARCH-REV-004). One new `Low` finding:

### AR-010 — Design Impact — Low (category 4) — one sentence says too much about the listing service's record reads

- Problem, wording only: SP-2 (and the busy-set text) says the listing service reads records "only to build the view, never to allow or refuse an action". But its Update decision "listed version higher than the installed one" refuses using the `LISTING` record's `version`. Version comparison is rightly the listing service's (it is not install state), so the design is correct; only the sentence is too broad.
- Required update: none before implementation. In the next spec edit, say that the listing service reads records for the view and for the Update version comparison, and never for install state. The implementation engineer is told.
- Does not block (Low).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 (carried from ARCH-REV-003) | — |
| 2 | Data Contract And Persisted-Data Transition | 10 (carried from ARCH-REV-003) | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 9 | AR-010 (Low) |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 (carried from ARCH-REV-003) | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 (carried from ARCH-REV-003) | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — |

- Overall: 9.9 / 10. No category below 9; no open `Medium` or `High`.
- Checked and not findings: as ARCH-REV-003 (application swap vs extension `swapIn`; the `LISTING` record's `name` snapshot; GraphQL gate vs REST route table; web store reloads).

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`); informational pass notice to the Solution Designer.

## Residual Risks

- RSK-003: implementation cannot pass code review until Ryan runs OA-001; plan the request early in S6.
- Awaited install/update mutations hold an HTTP request up to the 5-minute download bound; accepted tradeoff, recorded.
- Suggestion (not a finding): `installListedPackage` could take a narrow input (`{ listingId, name, version, packageUrl, sha256 }`) defined in `services/` to avoid the type-only back-reference from `services` to `listing/`.
- Startup removal of leftover `.staging/` folders (SR-004) is proportionate: quitting the desktop app during an install is a supported user action; it covers staging only. An interrupted swap (`<root>.old` / `<root>.new`) is not recovered; interrupted execution stays outside scope by default, and `moveToPending` clears a stale `<root>.new` on the next install.
- Swap by directory rename on Windows needs the drained worker's handles closed; the Extensions installer already swaps the same way, so no new risk.

## Latest Authoritative Result

- Review Decision: `Pass` (round 4)
- Material-Premise Gate: `Pass`
- Score: overall 9.9/10; no category below 9 (category 4 at 9 for AR-010, Low)
- Notes: every package decision now has one owner. The listing service owns listing questions. The command service owns install state under its lock. `src/distribution/` owns the trust mechanics, including the source rule and the temporary archive file. Large / High unchanged. The branch already holds implementation work done after round 2; the code must now follow SR-005 (AR-006 order, `readSignedListSource`, `unpackPackageArchive(bytes, targetDir)`). Code review owns checking that.
