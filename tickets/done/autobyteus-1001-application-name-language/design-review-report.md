# Design Review Report

## Review Round Meta

- Upstream documents, all in this folder: `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`
- Supplements reviewed: `probes/translations-contract-probe.test.ts.txt`, `probes/name-language-store-probe.spec.ts.txt`, `probes/list-load-probe.spec.ts.txt`, `probes/list-load-rule.diff.txt`, `probes/review-failed-read-probe.spec.ts.txt`, `evidence/translations-contract-probe.txt`; `docs/design-cases.md` case 92
- Relevant solution revision: `SR-003`
- Architecture review revision record: `architecture-review-revision-record.md`, `ARCH-REV-003`
- Current round: 3. Trigger: SR-003, the answer to ARCH-REV-002 (`Fail`)
- Current-state evidence: the code at `66bd842686` (source unchanged since base `1b88350f44`), and runs in a throwaway clone of it. `origin/personal` had nothing newer when fetched on 2026-12-29

## Routing Classification Review

- Task size `Medium`, architectural risk `High`. The rationale holds: a new key in the public package manifest and a changed GraphQL shape
- Independent review required: `Yes`. User approval of the design: `Not required`, so no approval is pending

## Use Cases And Behavior Basis

- Overall status: `Confirmed`
- Intended behavior: an application may give its name and description in other languages. AutoByteus shows them in its own language wherever its screens name the application, at once after a switch. Without translations nothing changes
- Scope guardrail: understood. Application pages, the phone's own texts, server-written sentences and releases are out
- Every blocking finding cites an approved requirement or use case: `Yes`
- Missing use cases: none as a user goal. UC-008 ("unchanged") covers the running rows, also after a failed read of the list; the walk now has it

Statements about existing code, opened at their lines:

| Statement | Result |
| --- | --- |
| Server and devkit refuse unknown keys (`application-manifest.ts:211`, `application-root-validator.ts:109`) | True |
| The page's start data takes `application.name` (`ApplicationSurface.vue:313`), the only reader that must keep the manifest name | True: the surface's template and the iframe's title show no application name |
| An open page is loaded again only for a new application id, launch id or binding | True: the watch in `ApplicationSurface.vue` reads these three, and `ApplicationKeptPage.vue` holds its record in a `shallowRef` |
| The list is loaded only when an application runs or is shown (`ApplicationFullModeHost.vue:186`) | True, besides the Applications page. Today each application that runs also retries a failed read; DS-003 keeps this |
| The host is mounted for the window's whole life | True for `layouts/default.vue`. The phone (`pages/mobile.vue`, no layout) loads the list itself and shows no recorded application name: `MobileRunTargetView.vue` passes no owner to the run's notice |
| Both package stores empty the list and read it again | True (`applicationPackagesStore.ts:76`, `agentPackagesStore.ts:105`) |
| Places with a recorded name | Searched again in web and server: run owner, folder owner, computer owner, definition owner, Key Vault, replace question. None is missing from the mapping |

| UC ID | UC Status | Design Alignment | Trigger And Current Evidence | Spines, Path, Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | — |
| UC-002 | New | Pass | Pass | Pass | Confirmed | — |
| UC-003 | New | Pass | Pass | Pass | Confirmed | — |
| UC-004 | New | Pass | Pass | Pass | Confirmed | — |
| UC-005 | New | Pass | Pass | Pass | Confirmed | — |
| UC-006 | New | Pass | Pass | Pass | Confirmed | — |
| UC-007 | New | Pass | Pass | Pass | Confirmed | — |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| The contract and store probes, the evidence file | Pass | Pass | Pass | Pass | Pass | None |
| `probes/list-load-probe.spec.ts.txt`, `probes/list-load-rule.diff.txt` | Pass | Pass | Pass | Pass: the rule as tried is DS-003's | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present, classified, refactor decided and supported | Pass | One text function moves and serves both kinds of application; `namesOfInstall` is reused | None |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader | Identities, Lifecycle | Flows Walked, Examples | Checked Against Real Readers | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `application.json` `translations` | Pass | Pass | Pass | Pass (probe) | Pass | Pass |
| `Application`, `UnavailableApplication` `translations` | Pass | Pass | Pass | Pass | Pass | Pass |
| Listing entry `translations` | Pass | Pass | Pass | Pass: `application-listing-entry.ts` `readTranslations` reads this shape | Pass | Pass |

- The rule for older versions follows autobyteus-72 and DESIGN.md rule 9. The listing contract does not change.

## Persisted-Data Transition Verdict

- `Not Affected` holds: the manifest is read at each scan, and no record stores a translation. `Pass`

## Spine Inventory Verdict

| Spine | Scope | Readable | Narrative | Facade / Owner | Naming | One Owner Per Node | Off-Spine Off | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | DS-002 | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `applicationStore` | Pass | Pass | Pass | Pass | The records are not returned (AR-003 resolved) |
| `parseApplicationTranslations` | Pass | Pass | Pass | Pass | Both strict readers call it |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Shape, text by language, names of an install, readiness signal | Pass | Pass | Pass | Pass | — |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Text by locale | Listing card, application store | One owner | Pass | — |
| Reading translations | `application-listing-entry.ts:61` (skips what it cannot use), the manifest parser (refuses) | Separate | Pass: a rule for a developer's mistakes would change only the parser | — |
| An application's shown name | Records' copies, the store | One owner for what is shown | Pass | — |
| Words "manifest name" and "shown name" | `GLOSSARY.md`, in the mapping | One owner | Pass | — |

## Dependency Graph Verdict

- Tool: `node scripts/module-cycles/check.mjs --base 4366bc76a9`, type-only imports included. The planned imports of contracts, devkit, server and web were committed as stubs in a throwaway clone.
- Result: new reciprocal folder pairs 0, exit 0. Pairs that exist already: 75, 217 and 248 at depths 1, 2 and 3, unchanged.
- Carried from round 1: the base is unchanged, and SR-002 and SR-003 add no import between folders that the stubs did not have.
- The planned graph is explicit: `Pass`. No lookup or connection after construction is added.

| Common Break | Added Or Extended | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | The check above | — | Pass |
| Edge back against a spine | No | `utils/definitionOwnership.ts` and `agentDefinitionOriginGroups.ts` get `nameOf` as an argument: a question they ask, not a step they take over | — | Pass |
| Shared module depending on a feature | No | `utils/application/applicationText.ts` needs only the contracts package's type | — | Pass |
| Boundary bypass | No | The records cannot be reached | — | Pass |
| Hidden dependency | No | — | — | Pass |
| Unused or missing edge | No | — | — | Pass |

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `parseApplicationTranslations`, `readApplicationManifestTexts` | Pass | Pass | Pass | Low | Pass |
| `applicationTextOf`, `applicationStore.nameOf` | Pass | Pass | Pass | Low | Pass |
| `formatApplicationOwnershipName/Label(provenance, nameOf)`, `buildAgentDefinitionOriginSections(definitions, nameOf, locale)` | Pass | Pass | Pass | Low | Pass |

- Empty indirection check: `Pass`, nothing only forwards.

## Subsystem, Structures, Files And Placement

| Check | Verdict | Notes |
| --- | --- | --- |
| Capability-area allocation | Pass | All four areas are extended, none is new |
| Reusable structures | Pass | One type from the contracts package replaces the web's own |
| Tightness; derived consumers listed | Pass | `manifestName` is only on the detail record, with one reader |
| One meaning per word | Pass | — |
| File responsibility and placement | Pass | `file-application-bundle-provider.ts` has 490 lines and gets about three: under the limit of 500 |

## Removal And Legacy Verdict

| Item | Named | Replacement | Explicit | Verdict |
| --- | --- | --- | --- | --- |
| `applicationListingTextOf`, `ApplicationListingTranslations`, `readApplicationManifestName` | Pass | Pass | Pass | Pass |

- No compatibility path, no dual shape. `Pass`

## Change Safety And Examples

- Sequence (contracts, server, web, documents), tests that assign the lists, and probes that answer `ListApplications`: `Pass`
- The code example and the avoided shapes are clear: `Pass`

## Design Walk Verdict

`Pass`. Every walk reaches its outcome. The walks of the list's load rule were run with the rule applied, a failed read included: 50 of 50 tests in `components/applications/fullMode` pass (the host's 10, the designer's 3 cases, the review's 1 and 4, and the folder's other 32).

## Material Premise Validation

### MP-001 — An application starts to run that this window's list does not hold

- Accepted in round 1 (`User`, `Reachable`): one node in two windows, installed and entered in the other one. The design serves it.

### MP-002 — The window's first read of the list fails, and later an application starts to run

- Related use cases: UC-008; AC-005 names "the list unreadable"
- Initiating basis: `User`, with one network failure. He works in a window on a node that he reaches over a network. One request fails as the window starts, and later he enters an application in another window of that node
- Support: `fetchApplications` handles this failure: it waits up to 10 seconds for the node, stores the error and leaves `hasFetched` false. Today's watch then reads again with the next application that runs
- Path: first running list → read fails → an application runs → `/ws/applications/running` → `RunningApplicationRows` asks `getCatalogEntryById`
- Reality check: he enters the application because he wants to use it. One coincidence, the failed request; hours may lie between, so no timing is needed
- Reachability: `Reachable`. How often a first read fails was not measured
- The design serves it since SR-003

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. AR-005 is resolved, and no finding is open. The design is ready for implementation.

## Findings

None open.

### Resolved

| Finding | Verified in the current documents |
| --- | --- |
| AR-001 (High) | DS-003, mapping, walks and AC-012 have the second read. With the rule applied, both list-load probes (3 and 1) and the host's 10 tests pass. Its failure case was AR-005 |
| AR-002 (Medium) | DS-002 and two mapping rows decide both orders; `buildAgentDefinitionOriginSections` gets the locale. The vault's first choice reads the sorted list |
| AR-003 (Medium) | The three records are not returned; Ownership Boundaries, Dependency Rules and Risks agree |
| AR-004 (Low) | `GLOSSARY.md` is in the mapping with both words |
| AR-005 (Medium) | DS-003 has one watch, on `running.received` and the missing ids, which count whether or not the list was fetched. The walk, the mapping row, AC-012, the rule's diff and the tests to keep agree. The four failure-probe cases pass |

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

Overall 10. Pass bar: 9.5 in every category, met.

## Classification

`N/A` (`Pass`)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- An application installed in another window that does not run yet keeps its recorded name here until the list is read again. Today's lists age the same way.
- `zh` and `zh-Hans` are canonical tags, so they pass the check and are never shown. DEC-002 and AC-001 accept this, and the developer document will say so.
- That a switch does not load an open page again was read in the code by both of us. AC-004 runs it.
- When a package is installed or removed while an application runs, the package store and the host each read the list: one extra local query. It changes nothing the user sees.

## Latest Authoritative Result

- Review Decision: `Pass`, `ARCH-REV-003`, for `SR-003`
- Material-Premise Gate: `Pass`
- Score: 10 overall, 10 in every category
