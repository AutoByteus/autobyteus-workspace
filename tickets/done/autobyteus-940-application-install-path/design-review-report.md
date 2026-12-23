# Design Review Report — autobyteus-940 Install an application by path

Paths: `S` = `autobyteus-server-ts`, `W` = `autobyteus-web`. Lines are at base `959f3da568`.

## Review Round Meta

- Upstream documents: `requirements-doc.md` (SR-002, approved), `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` (SR-004), all in this folder
- Supplemental artifacts reviewed: `evidence/contract-prototype.patch`, `contract-prototype-walk.ts.txt`, `contract-prototype-output.txt`; `docs/design-cases.md` (Cases 48, 56, 60)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2; prior round: ARCH-REV-001 (Fail, 9.4); latest authoritative round: 2
- Trigger: SR-004 from `/solution_designer`, 2026-12-23, answering ARCH-REV-001
- Current-State Evidence Basis: branch head `35b2907988`, source code equal to base `959f3da568`; `origin/personal` has nothing newer (fetched 2026-12-23)

## Routing Classification Review

- Task size `Medium`, architectural risk `High`. The rationale holds: the contract between web app and node changes, a route goes, and consent for unchecked code moves into the node's answer.
- Independent Architecture Review required: `Yes`. User approval of the design: `Not required`, so no approval is pending.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Intended behavior: one field takes one absolute path on the window's node, of a `.tar.gz` or of a folder. The upload, the file button and this dialog's Browse… go. Warning, Replace question, "From a file" card and folder behavior stay.
- Scope guardrail confirmed. Every blocking finding below cites an approved requirement, criterion or use case: `Yes`.
- Remaining material ambiguity: none
- Use cases missing from the design: none found. I looked for other callers of the import mutation (devkit, server and web tests, web store) and of the upload route (only the web client and tests).
- Statements about existing code: those the findings and verdicts rest on were opened at their lines and hold. New in this round: `stat` succeeds and opening fails with `EACCES` for a file and a folder with mode 000 (I repeated the measurement).

| UC ID | UC Status | Alignment | Trigger And Evidence | Has Its Spines, Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | - |
| UC-002 | New | Pass | Pass | Pass | Confirmed | - |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-004 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-005 | Removed | Pass | Pass | Pass | Confirmed | - |
| UC-006 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-007 | Passing through | Pass | Pass | Pass: same required fields, same folder branch | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear | Linked | Complete | Consistent | Status Clear | Action |
| --- | --- | --- | --- | --- | --- | --- |
| The three prototype files | Pass | Pass | Pass | Pass. They show the consent and replace contract; they do not hold the new path check, and the design says so | Pass | - |

## Task Design Health Assessment Verdict

`Pass`: feature posture, `No Design Issue Found`, no refactor now. The command service already owns both installs, as the design says (`application-package-command-service.ts:167`, `:281`).

## Data Contract Verdict

| Message | Fields: Meaning, Writer, Reader | Identities, Lifecycle | Flows Walked, Examples | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ImportApplicationPackageInput` | Pass | Pass | Pass | Pass (real built node) | Pass | Pass |
| Refusal extensions | Pass; the text of `APPLICATION_FILE_NOT_CHECKED` is now written down | Pass | Pass | Pass | Pass | Pass |

Both question codes are read by one reader, the store, and `application.packageId` serves the "Replaced" mark that needs it today (`applicationsPageStore.ts` `markNewInstalls`).

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict |
| --- | --- | --- | --- | --- | --- |
| `registry.json`, `FILE` record | Not Affected | Pass: `upsertFilePackage` writes the same fields | Pass | N/A | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node, Call Order | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass (command service) | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict |
| --- | --- | --- | --- | --- |
| `ApplicationPackageCommandService` | Pass | Pass: `installPackageFile` becomes private | Pass | Pass |
| `applicationPackagesStore` | Pass | Pass: the dialog does not see GraphQL error shapes | Pass | Pass |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict |
| --- | --- | --- | --- | --- |
| Staging, replace, rollback | Pass | Pass: reused | N/A | Pass |
| Path check | Pass: `validateApplicationPackageRoot` is the only existing one, with one caller | Pass | Pass | Pass |

## Ownership Overlap Verdict

| Item | Design's Verdict | Holds Against The Code | Problem |
| --- | --- | --- | --- |
| File or folder | One owner, the path check | Pass | - |
| 100 MiB value | One owner of the value | Pass | - |
| "Must hold `applications/`" | Separate | Pass: `application-package-root-summary.ts` allows several applications, `theOneApplication` exactly one | - |
| File name in the warning and in the record | Separate | Pass | - |

## Dependency Graph Verdict

Module graph: carried from ARCH-REV-001, the base is unchanged. That run held the same planned server imports with the path check in `services/`: no new two-way folder pair and no review finding (`evidence/architecture-review-module-cycles.txt`, last part). The web side adds no folder edge.

The planned graph is explicit: `Pass`. `application-packages/utils/*` importing `installers/` or `services/` is now listed as forbidden.

| Common Dependency Break | Added Or Extended | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | `services -> installers` exists today | - | Pass |
| An edge against a spine | No | - | - | Pass |
| A lower-level module depending on a higher one | No | - | - | Pass |
| A boundary bypass | No | - | - | Pass |
| A hidden dependency | No | No lookup added | - | Pass |
| An unused or missing edge | No | - | - | Pass |

## Interface Boundary Verdict

| Interface | Subject | Responsibility | Identity Shape | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `importApplicationPackage` | Pass | Pass | Pass: always a path on the node; what lies there is found by looking, not guessed from the text | Low | Pass |
| Store `importApplicationPackage` outcome | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A`, nothing of the kind is added.

## Subsystem, Structures, Files And Placement Verdicts

| Item | Verdict | Notes |
| --- | --- | --- |
| Subsystem allocation | Pass | All within existing owners |
| Reusable structures, tightness | Pass | `application { packageId, name }` replaces a name that most refusals passed and nobody read |
| Derived consumers listed | Pass | Generated types, catalog, cards |
| Vocabulary | Pass | "Unchecked file" matches the dialog's existing wording; `GLOSSARY.md` is in the inventory |
| File responsibility | Pass | One concern per file |
| Placement of `services/application-import-path.ts` | Pass | Beside its only caller |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Upload route, web client, file button, Browse… | Pass | Pass | Pass | Pass | No other caller found |
| `isOwnerRefusal`'s REST status branch and its test cases | Pass | N/A | Pass | Pass | Now in the inventory |
| Documents that name the upload, `DESIGN.md:150` included | Pass | Pass | Pass | Pass | - |

## Legacy / Backward-Compatibility Verdict

`Pass`. No compatibility path. The devkit's call is today's contract with today's required fields.

## Change Safety And Example Adequacy Verdicts

`Pass`. The change is one release of node and web app, and the contract has an example for the case that is hard to picture.

## Design Walk Verdict

`Pass`

| Walk | Result |
| --- | --- |
| UC-001, UC-002, UC-006 | Pass |
| UC-003: missing, relative, wrong ending, too large, broken archive, folder that is no package | Pass, each has an owner and a text |
| UC-003: a file AutoByteus may not read | Pass: the path check opens it before the consent question and answers with row 5. An unreadable folder gets the same answer |
| UC-004, UC-007 | Pass |
| UC-005 | Pass |

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

None open. AR-001 to AR-005 are resolved; the revision record lists how each was verified.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | - |
| 2 | Data Contract And Persisted Data | 10 | - |
| 3 | Data-Flow Spines | 10 | - |
| 4 | Boundary Encapsulation | 10 | - |
| 5 | Ownership Overlap And Reuse | 10 | - |
| 6 | Dependency Graph | 10 | - |
| 7 | Interface Boundaries | 10 | - |
| 8 | Shared Structures | 10 | - |
| 9 | Owner-To-File Mapping | 10 | - |
| 10 | Removal And Legacy | 10 | - |
| 11 | Design Walk | 10 | - |

Overall: 10. Categories 2, 6, 10 and 11 were scored again after their corrections; 1, 3, 4, 5, 7, 8 and 9 are carried from ARCH-REV-001. The pass bar is 9.5 in every category.

## Classification

None, the review passes.

## Recommended Recipient

`/implementation_engineer`, then a short notice to `/solution_designer`

## Residual Risks

- The new path check, the dialog and a node in a Linux container have not been run (stated in the handoff; AC-005 and AC-008 cover them at validation).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10; no category below 10
- Notes: the contract, the single owner of "file or folder", the route's removal and the devkit's unchanged call hold. The five corrections are in the current design.
