# Design Review Report — autobyteus-940 Install an application by path

Paths: `S` = `autobyteus-server-ts`, `W` = `autobyteus-web`. Lines are at base `959f3da568`.

## Review Round Meta

- Upstream documents: `requirements-doc.md` (SR-002, approved), `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` (SR-003), all in this folder
- Supplemental artifacts reviewed: `evidence/contract-prototype.patch`, `contract-prototype-walk.ts.txt`, `contract-prototype-output.txt`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1; prior round: none; latest authoritative round: 1
- Trigger: handoff of SR-003 from `/solution_designer`, 2026-12-23
- Current-State Evidence Basis: branch head `add651ff80`, code equal to base `959f3da568`; `origin/personal` has nothing newer (fetched 2026-12-23)

## Routing Classification Review

- Task size `Medium`, architectural risk `High`. The rationale holds: the contract between web app and node changes, a route goes, and consent for unchecked code moves into the node's answer.
- Independent Architecture Review required: `Yes`. User approval of the design: `Not required`, so no approval is pending.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Intended behavior: one field takes one absolute path on the window's node, of a `.tar.gz` or of a folder. The upload, the file button and this dialog's Browse… go. Warning, Replace question, "From a file" card and folder behavior stay.
- Scope guardrail confirmed. Every blocking finding below cites an approved requirement, criterion or use case: `Yes`.
- Remaining material ambiguity: none
- Use cases missing from the design: none found. I looked for other callers of the import mutation (devkit, server and web tests, web store) and of the upload route (only the web client and tests).
- Statements about existing code: those the findings and verdicts rest on were opened at their lines and hold, except the claim that an unreadable file gets its own message before the consent question (AR-002).

| UC ID | UC Status | Alignment | Trigger And Evidence | Has Its Spines, Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | - |
| UC-002 | New | Pass | Pass | Pass | Confirmed | - |
| UC-003 | Changed | Pass | Pass | Fail for the unreadable file | Needs Correction | AR-002 |
| UC-004 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-005 | Removed | Pass | Pass | Pass | Confirmed | AR-003 (what the removal leaves over) |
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
| Refusal extensions | Pass, but the text of `APPLICATION_FILE_NOT_CHECKED` is not written down (AR-005) | Pass | Pass | Pass | Pass | Pass |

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
| 100 MiB value | One owner of the value | Pass | Its place draws a bad edge (AR-001) |
| "Must hold `applications/`" | Separate | Pass: `application-package-root-summary.ts` allows several applications, `theOneApplication` exactly one | - |
| File name in the warning and in the record | Separate | Pass | - |

## Dependency Graph Verdict

Module graph: the project's `scripts/module-cycles/check.mjs`, run on a throwaway clone of `959f3da568` with stub files that hold the planned server imports. Output: `evidence/architecture-review-module-cycles.txt`. The web side adds no folder edge.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Added Or Extended | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | Yes | `utils -> installers -> listing -> utils`. `application-packages/utils` was in no cyclic group; the new edge puts it in the server's largest one (247 -> 248 folders) | The check decides policy for the command service, but is placed in the low-level folder that everyone uses. Place it with its caller | Fail (AR-001) |
| An edge against a spine | No | - | - | Pass |
| A lower-level module depending on a higher one | Yes | The same edge: `utils/application-import-path.ts` imports the installer | As above | Fail (AR-001) |
| A boundary bypass | No | - | - | Pass |
| A hidden dependency | No | No lookup added | - | Pass |
| An unused or missing edge | No | - | - | Pass |

No new two-way folder pair, so the gate itself exits 0.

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
| Placement of `application-import-path.ts` | Counted once, under the dependency graph | AR-001 |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Upload route, web client, file button, Browse… | Pass | Pass | Pass | Pass | No other caller found |
| `isOwnerRefusal`'s REST status branch | Fail | N/A | Fail | Fail | AR-003 |
| Documents that name the upload | Pass, except `DESIGN.md:150` | Pass | Pass | Pass | AR-004 |

## Legacy / Backward-Compatibility Verdict

`Pass`. No compatibility path. The devkit's call is today's contract with today's required fields.

## Change Safety And Example Adequacy Verdicts

`Pass`. The change is one release of node and web app, and the contract has an example for the case that is hard to picture.

## Design Walk Verdict

`Fail` for one refusal of UC-003.

| Walk | Result |
| --- | --- |
| UC-001, UC-002, UC-006 | Pass |
| UC-003: missing, relative, wrong ending, too large, broken archive, folder that is no package | Pass, each has an owner and a text |
| UC-003: a file AutoByteus may not read | Fail (AR-002) |
| UC-004, UC-007 | Pass |
| UC-005 | Pass for behavior; leftover in AR-003 |

## Material Premise Validation

None needed. The unreadable file of AR-002 is named by UC-003 itself.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

All are `Design Impact`, `Within Approved Scope`, change no approved behavior, and go to the Solution Designer.

### AR-001 — `Medium`, category 6: the path check's place closes a module cycle

- Protects: UC-001 to UC-004 (step "path check" of DS-001)
- Problem: `utils/application-import-path.ts` is to import `APPLICATION_PACKAGE_MAX_BYTES` from `installers/`. `installers/` imports `listing/`, and `listing/application-listing-service.ts:7` imports `utils/`. So the change makes a cycle `utils -> installers -> listing -> utils`. Today `application-packages/utils` is in no cycle; afterwards it is part of the server's largest cyclic group. The project's checker reports it as a finding that needs a recorded disposition, and the design has none.
- Cause: the check is a rule of the import command, not a general helper.
- Required update: place the file where that edge already exists and name it so in the Ownership Map, Dependency Rules and Change Inventory. I ran the checker on both options below: neither gives any finding.
  - `S/src/application-packages/services/application-import-path.ts`, beside its only caller (the simplest)
  - `S/src/application-packages/installers/application-import-path.ts`
- Proportionate: one path changes, no code shape.

### AR-002 — `Medium`, category 11: nobody decides "a file AutoByteus may not read"

- Protects: UC-003, REQ-003, AC-004
- Problem: the design contradicts itself. Row 3 of the path check covers "any other `stat` or read failure", and the text says everything in the table runs before the consent question. But the Ownership Map says the path check does not read the file, and the command service reads it only after consent. `stat` succeeds on a file without read permission. As written, the owner is asked to accept the file first, and only then learns that it cannot be read, with a raw `EACCES` text no owner is told to rewrite.
- Evidence: I ran it on a file with mode 000: `stat` answers "a file"; `readFile` fails with `EACCES`; `fs.access(path, R_OK)` also fails with `EACCES`, without reading.
- Required update: say which owner finds it and when. The small answer is that the path check asks for read permission right after `stat` (`fs.access` with `R_OK`), so row 3 holds as written. Then correct the "Does not own" line and the row's wording to match.
- The same step also covers an unreadable folder, which today would be told it "has no 'applications' folder" (tried: `existsSync` inside such a folder answers `false`). UC-003 names only the file, so this part is a suggestion.

### AR-003 — `Medium`, category 10: the removal leaves dead code in `ownerRefusal.ts`

- Protects: REQ-007, UC-005
- Problem: `W/utils/ownerRefusal.ts` reads `shape?.status` for "the `status` of an error from a REST client". Only the upload client's `ApplicationPackageFileError` ever carried one into it: the branch came with that client (`6114ffe9ae`), and the three stores that call `isOwnerRefusal` send only GraphQL requests once `installFile` is gone. After this change nothing reaches the branch except its own tests.
- Required update: add `W/utils/ownerRefusal.ts` (the `status` branch and its comment) and `W/utils/__tests__/node-access/ownerRefusal.spec.ts` (its REST cases) to the Change Inventory.

### AR-004 — `Low`, category 10: `DESIGN.md` will name an upload that no longer exists

- Protects: REQ-007
- `DESIGN.md:150` lists "the package file upload" as part of the node's own API, and the design leaves `DESIGN.md` alone. Required update: list the removal of those words. No rule changes, so the scope guardrail's "rule files: not changed" still holds in meaning; say so in one line.

### AR-005 — `Low`, category 2: one refusal has no text

- Protects: REQ-002
- Every refusal carries a message, and the contract gives none for `APPLICATION_FILE_NOT_CHECKED` (the prototype used "not checked"). The dialog shows its own words, so no user sees it. Required update: write the sentence down.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | - |
| 2 | Data Contract And Persisted Data | 9.5 | AR-005 |
| 3 | Data-Flow Spines | 10 | - |
| 4 | Boundary Encapsulation | 10 | - |
| 5 | Ownership Overlap And Reuse | 10 | - |
| 6 | Dependency Graph | 8 | AR-001 |
| 7 | Interface Boundaries | 10 | - |
| 8 | Shared Structures | 10 | - |
| 9 | Owner-To-File Mapping | 10 | - |
| 10 | Removal And Legacy | 8 | AR-003, AR-004 |
| 11 | Design Walk | 8 | AR-002 |

Overall: 9.4. The pass bar is 9.5 in every category.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- The dialog and a node in a Linux container have not been run (stated in the handoff; AC-005 and AC-008 cover them at validation).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.4; category 2 at 9.5 (AR-005), 6 at 8 (AR-001), 10 at 8 (AR-003, AR-004), 11 at 8 (AR-002)
- Notes: the contract, the single owner of "file or folder", the route's removal and the devkit's unchanged call hold. The corrections are small and local.
