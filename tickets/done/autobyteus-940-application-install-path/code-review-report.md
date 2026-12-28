# Code Review Report — autobyteus-940 Install an application by one absolute path

`S` = `autobyteus-server-ts`, `W` = `autobyteus-web`. Lines are those of head `0d61a5635f`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002, approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-004)
- Supplemental Task Artifacts Reviewed As Context: `evidence/contract-prototype.patch`, `evidence/contract-prototype-output.txt`
- Relevant Solution Revision IDs: `SR-004`
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-002`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation complete, Medium / High
- Prior Review Round Reviewed: None
- Latest Authoritative Round: 1
- API/E2E, delivery and failing-case fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. A contract between the web app and the node changes, a route is removed, and consent becomes the node's answer. No stored record changes.

## Review Scope

- Changed implementation and behavior reviewed: the import mutation and its path check, the two questions, the refusal extension, the dialog and its store, removal of the upload route and its client.
- Files / areas reviewed: the whole diff `959f3da568..0d61a5635f`: source, tests, documents, localization, icon bundle.
- Explicit exclusions: `evidence/contract-prototype.patch` as code (a sketch).

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes, REQ-001 to REQ-008.
- Design spec's use cases and production paths verified against the implementation: yes, DS-001 and DS-002.
- Design review report and round confirmed: ARCH-REV-002, Pass, no open finding.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or New Behavior |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `ApplicationInstallDialog.vue:137` `install` → `applicationPackagesStore.ts:130` → mutation → `application-package-command-service.ts:63` path check → without `acceptUncheckedFile`, `APPLICATION_FILE_NOT_CHECKED` before the file is read → the dialog's warning → the same request with the answer → `readFile` (line 74) → `installPackageFile` (line 179) → the card is marked | — |
| UC-002 | Confirmed | `installPackageFile` finds the record under the busy lock and refuses with `application { packageId, name }` → the Replace panel → `replace: true` → the existing in-place `update` transition. "Replaced" goes by `application.packageId`. Cancel (`dialog:134`) changes nothing | — |
| UC-003 | Confirmed | Path check rows 1 to 6 in the design's order, opening last; the folder's `applications/` check; the installer for a broken file. `dialog:161-165` returns to the field, which keeps the path, with the reason | — |
| UC-004 | Confirmed | `command-service:65` → `importFolderPackage`; both answers ignored | — |
| UC-005 | Confirmed | Route, registration, client, file button and Browse… are gone; no reference outside the tickets | — |
| UC-006 | Confirmed | `dialog:184` focuses the field when opened by Reinstall; pending and failure state on the card | — |
| UC-007 | Confirmed | Missing answers mean `false`; a folder path never reads them. The devkit's request is unchanged | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

The review relies on the use cases above, all `Supported Normal Scenario` or, for the reasons of UC-003, `Supported Explicit Edge Scenario`, with the evidence in the requirements doc's table. Two more contracts are used:

| Scenario ID | Related IDs | Kind | Initiator | Goal / Event | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-005, REQ-007, Core Principle 17 | Contract | Any later reader or developer | A removed feature leaves no code or description behind | Source and documents | Normal | Reads the module document, `TESTING.md` or the devkit source | No mention of an upload the node no longer takes | Design spec, Legacy Removal | Supported Normal Scenario | Use |
| SC-2 | AC-006 | Contract | A paired phone | An import is refused | GraphQL | Explicit edge | Node gate before the resolver | Refused | Requirements | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario / Contract | Reality Check | Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Three texts still describe the removed upload | SC-1 | N/A, a text reads wrong to everyone who opens it | A reader looks for an upload that is gone | `S/docs/modules/application_listing.md:69`; `TESTING.md:548`; `autobyteus-application-devkit/src/release/package-file-writer.ts:6` | Promote | This ticket | CR-001 |
| C-2 | `installPath` keeps a third parameter, `headers`, that no caller passes | SC-1 | N/A, structural | An unused option in one test helper | `S/tests/e2e/applications/helpers/listing-harness.ts:297`; callers at line 307 and `application-listing.e2e.test.ts:186,189,226` | Promote | This ticket | CR-002 |
| C-3 | The store returns `ApplicationImportQuestion \| null`, where the design wrote three `status` values | Design, Ownership Map | N/A, structural | None: the same three outcomes, the same owner, a question still leaves `error` empty | `W/stores/applicationPackagesStore.ts:130` | Reject | — | Simpler form of the same contract, stated in the handoff |
| C-4 | A question also reaches `uiErrorStore` through the Apollo error link | UC-001 | The panel shows only with `SHOW_DEBUG_ERROR_PANEL=true`; an owner does not see it | None for a user | Handoff, Known Risks | Reject | — | No product consequence |
| C-5 | The file could change between the check, the question and the read | UC-001 | Someone would have to swap the file during a few seconds of their own install | — | — | Reject | — | Contrived; the archive is checked from the bytes that were read |
| C-6 | A broken archive's reason carries the unpacker's words ("TAR_BAD_ARCHIVE…") | UC-003 | A real case, a damaged download | The reason is shown and nothing is installed | Design, Path Check, last bullet | Reject | — | The design keeps the installer's existing message |
| C-7 | The dialog splits the path on `\` too, "the node may run Windows" | UC-001 | — | None | `dialog:130` | Reject | — | Display only; the web app's usual convention |

No High or Medium candidate was found.

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass | Behavior table above. Failure paths traced too: a refusal after either question returns to the field with the reason; staging is discarded in `finally` | None |
| Matches approved supplemental artifacts | 1 | N/A | The prototype is a sketch | None |
| Data contract followed | 2 | Pass | Both optional fields and `application { packageId, name }` are written and read as the contract says; `applicationName` is gone; `generated/graphql.ts` regenerated (IMP-03) | None |
| Persisted-data decision followed | 2 | Pass | `Not Affected`: the existing `FILE` record, written by `upsertFilePackage` | None |
| Reusable owned structures | 2 | Pass | Limit and error type reused | None |
| Shared-structure tightness | 2 | Pass | `ApplicationImportPath` and `ApplicationImportQuestion` hold only what is read | None |
| Data-flow spine preserved | 3 | Pass | DS-001 and DS-002 run through the owners in the design's order | None |
| Off-spine concern clarity | 3 | Pass | Focus and card state stay in the dialog and page store | None |
| Task design health assessment preserved | 4 | Pass | The command service already owned both installs | None |
| Ownership boundaries | 4 | Pass | Folder or file is decided only in `application-import-path.ts`; the web does not look at the path's ending | None |
| Existing capability reuse | 4 | Pass | Installer, transition, busy lock and registry reused | None |
| Repeated coordination ownership | 4 | Pass | Consent and replace are asked by the node only | None |
| No unjustified duplication | 4 | Pass | The path rules left `application-package-root-summary.ts` for the new owner; no copy remains | None |
| Empty indirection | 4 | Pass | The new file decides and has one caller; it forwards nothing | None |
| Authoritative Boundary Rule | 4 | Pass | The dialog uses the store only; it reads no GraphQL error shape | None |
| Dependency graph | 5 | Pass | Rerun of `pnpm check:module-cycles --ticket`: "no new reciprocal folder pair (exit 0)", "review: no finding". The real imports of the path check are the two the design allows | None |
| Visible dependencies | 5 | Pass | Nothing new is looked up; `registerRestRoutes` loses a dependency | None |
| Interface clarity | 6 | Pass | One mutation, one subject; `installPackageFile` is private | None |
| Separation of concerns | 7 | Pass | — | None |
| File placement | 7 | Pass | The path check sits in `services/`, as designed; in `utils/` it would close a cycle | None |
| Flat-vs-over-split layout | 7 | Pass | One new source file of 53 lines | None |
| Naming | 8 | Pass | Names say what they decide; "file", "folder" and "package file" keep one meaning | None |
| Patch-on-patch control | 9 | Pass | The dialog was rewritten around one field and at most one question | None |
| Test scenarios and assertions clear | 11 | Pass | One case per row of the path check, an unreadable folder, consent before reading, Replace, busy; each through the public entry | None |
| Fixtures and helpers reusable | 11 | Pass, one Low | `saveFile`, `installPath`, `installFile`; unused parameter, CR-002 | CR-002 |
| No stale or compatibility-only tests | 11 | Pass | Route and client tests, the REST `status` cases and the folder-dialog row are gone | None |
| Test plan: changes outside the picked groups | 11 | Pass | None. The two additions found during the work are recorded in the plan | None |
| Test plan: folder and name | 11 | Pass | `S/tests/unit/application-packages/application-import-path.test.ts`: folder right, name right | None |
| Test plan: catalog | 11 | Pass | The removed folder's line went; rerun of `pnpm check:test-catalog` is OK (3718 files, 65 groups) | None |
| API/E2E readiness | 11 | Pass | IMP-01 to IMP-15 pass; what was not run is named | None |

## Source File Size And Structure Audit (If Applicable)

Effective non-empty lines.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S/src/application-packages/services/application-import-path.ts` | — | 53 | Pass | Pass | Pass | Pass | — | None |
| `S/src/application-packages/services/application-package-command-service.ts` | 309 | 322 | Pass | Pass | Pass | Pass | — | None |
| `S/src/application-packages/application-package-error.ts` | 20 | 21 | Pass | Pass | Pass | Pass | — | None |
| `S/src/application-packages/utils/application-package-root-summary.ts` | 58 | 44 | Pass | Pass | Pass | Pass | — | None |
| `S/src/application-packages/types.ts` | 74 | 79 | Pass | Pass | Pass | Pass | — | None |
| `S/src/application-packages/listing/application-listing-service.ts` | 165 | 165 | Pass | Pass | Pass | Pass | — | None |
| `S/src/application-packages/installers/application-package-archive-installer.ts` | 153 | 153 | Pass | Pass | Pass | Pass | — | None |
| `S/src/api/graphql/application-package-refusals.ts` | 15 | 17 | Pass | Pass | Pass | Pass | — | None |
| `S/src/api/graphql/types/application-packages.ts` | 162 | 168 | Pass | Pass | Pass | Pass | — | None |
| `S/src/api/rest/index.ts` | 112 | 107 | Pass | Pass | Pass | Pass | — | None |
| `S/src/compositions/build-studio-server.ts` | 473 | 473 | Pass | Pass | Pass | Pass | — | None |
| `W/components/applications/ApplicationInstallDialog.vue` | 257 | 177 | Pass | +90 / −174, over 220: a rewrite that shrinks the file | Pass | Pass | — | None |
| `W/stores/applicationPackagesStore.ts` | 145 | 144 | Pass | Pass | Pass | Pass | — | None |
| `W/utils/ownerRefusal.ts` | 14 | 13 | Pass | Pass | Pass | Pass | — | None |
| `W/pages/applications/index.vue` | 245 | 246 | Pass | Pass | Pass | Pass | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The devkit's call is today's contract |
| No legacy old-behavior retention in changed scope | Pass | Route, client and `status` branch removed |
| Dead code removed in the touched files and modules | Pass, one Low | No unused import, local or parameter in the touched server source (`tsc --noUnusedLocals --noUnusedParameters`). An unused optional parameter in a test helper: CR-002 |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `S/tests/e2e/applications/helpers/listing-harness.ts:297`, parameter `headers` of `installPath`, and its use at line 301 | `UnusedHelper` | No caller passes it; the phone case calls `graphqlRaw` itself | It was needed by `uploadFile`, which is gone | CR-002 |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the module, node-access, web and custom-application documents, the glossary and the devkit READMEs are updated and match the code. Three texts still name the upload (CR-001).
- Files or areas likely affected: the three lines of CR-001.

## Additional Material Premise Validation (When Required)

None. The design review recorded no material premise, and this review adds none.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | — |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 9.5 | CR-001 |
| 11 | `Tests And API/E2E Readiness` | 9.5 | CR-002 |

Overall: 9.9 / 10.

## Findings

### CR-001 — Three texts still describe the removed upload

- Severity and category: `Low`, category 10. One finding, because one search for the removed upload missed all three.
- Protects: UC-005, REQ-007; candidate C-1.
- Problem: each text sends its reader to an upload the node no longer takes.
  - `S/docs/modules/application_listing.md:69`: "At most 100 MiB (download and upload)".
  - `TESTING.md:548`: the harness offers "the file-upload call". It is now `installPath` / `installFile`.
  - `autobyteus-application-devkit/src/release/package-file-writer.ts:6`: "what AutoByteus downloads and uploads".
- Required action: correct the words; no rule or code changes. The design leaves `TESTING.md` and the devkit's code alone as to rules and behavior, which this keeps.
- Classification and owner: does not block. API/E2E, when it next edits `TESTING.md` or the tests, or Delivery in its documentation sync. It must be done before the ticket is finalized.

### CR-002 — `installPath` keeps a parameter nobody passes

- Severity and category: `Low`, category 11. It is an unused option of one test helper: nothing builds on it and no test proves less because of it, so it is not the `Medium` of dead code that later work builds on.
- Protects: Core Principle 17; candidate C-2.
- Problem: `S/tests/e2e/applications/helpers/listing-harness.ts:297` takes `headers`, left from `uploadFile`'s phone cases. The phone case now uses `graphqlRaw`.
- Required action: remove the parameter and its pass-through at line 301, or use it in the phone case.
- Classification and owner: does not block. API/E2E, if it edits this harness.

## Follow-ups

- Follow-ups this review added: None

## Classification

N/A — the review passes.

## Recommended Recipient

- `/api_e2e_engineer`, then an informational notice to `/implementation_engineer`.

## Residual Risks

- AC-005, a node in a Linux container with the file only there, has not been run. Use a throwaway container built from this branch, never one of Ryan's nodes. As root the node may read everything, so the "not allowed to read" reason cannot be produced there.
- AC-008 has been seen in headless Chrome only, not in the desktop app's own window or in a connected node's window.
- UC-007 has been traced, but `autobyteus-app dev` was not run against this branch.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`, round 1, `CRR-001`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9 / 10; category 10: 9.5 (CR-001); category 11: 9.5 (CR-002)
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: checks run by this review: module cycles, test catalog, unused-code check on the touched server source, secret scan of the branch's commits (no finding), and target drift (`origin/personal` still `959f3da568`). The implementer's IMP-01 to IMP-15 were read and not rerun.
