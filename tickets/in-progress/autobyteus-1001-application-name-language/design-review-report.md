# Design Review Report

## Review Round Meta

- Upstream documents, all in this folder: `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`
- Supplements reviewed: `probes/translations-contract-probe.test.ts.txt`, `probes/name-language-store-probe.spec.ts.txt`, `evidence/translations-contract-probe.txt`
- Relevant solution revision: `SR-001`
- Architecture review revision record: `architecture-review-revision-record.md`, `ARCH-REV-001`
- Current round: 1. Trigger: the Solution Designer's request. Prior round: none
- Current-state evidence: the code at `4366bc76a9` (base `1b88350f44`), and runs in a throwaway clone of it. `origin/personal` had nothing newer when fetched on 2026-12-29

## Routing Classification Review

- Task size `Medium`, architectural risk `High`. The rationale holds: a new key in the public package manifest and a changed GraphQL shape
- Independent review required: `Yes`. User approval of the design: `Not required`, so no approval is pending

## Use Cases And Behavior Basis

- Overall status: `Confirmed`, with one passing-through behavior not walked (AR-001)
- Intended behavior: an application may give its name and description in other languages. AutoByteus shows them in its own language wherever its screens name the application, at once after a switch. Without translations nothing changes
- Scope guardrail: understood. Application pages, the phone's own texts, server-written sentences and releases are out
- Every blocking finding cites an approved requirement or use case: `Yes`
- Missing use cases: none as a user goal. UC-008 ("unchanged") covers the running rows in a second window; the design's walk of it misses them (AR-001)

Statements about existing code, opened at their lines:

| Statement | Result |
| --- | --- |
| Server and devkit refuse unknown keys (`application-manifest.ts:211`, `application-root-validator.ts:109`) | True |
| The page's start data takes `application.name` (`ApplicationSurface.vue:313`), the only reader that must keep the manifest name | True: the surface's template and the iframe's title show no application name |
| An open page is loaded again only for a new application id, launch id or binding | True: the watch in `ApplicationSurface.vue` reads these three, and `ApplicationKeptPage.vue` holds its record in a `shallowRef` |
| The list is loaded only when an application runs or is shown (`ApplicationFullModeHost.vue:186`) | True, besides the Applications page. The consequence of loading it earlier is missing (AR-001) |
| The host is mounted for the window's whole life | True for `layouts/default.vue`. The phone (`pages/mobile.vue`, no layout) loads the list itself and shows no recorded application name: `MobileRunTargetView.vue` passes no owner to the run's notice |
| Both package stores empty the list and read it again | True (`applicationPackagesStore.ts:76`, `agentPackagesStore.ts:105`) |
| Places with a recorded name | Searched again in web and server: run owner, folder owner, computer owner, definition owner, Key Vault, replace question. None is missing from the mapping |

| UC ID | UC Status | Design Alignment | Trigger And Current Evidence | Spines, Path, Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | — |
| UC-002 | New | Pass | Pass | Fail: two lists keep another order | Needs Correction | AR-002 |
| UC-003 | New | Pass | Pass | Pass | Confirmed | — |
| UC-004 | New | Pass | Pass | Fail: the list is not read again for a new application | Needs Correction | AR-001 |
| UC-005 | New | Pass | Pass | Pass | Confirmed | — |
| UC-006 | New | Pass | Pass | Pass | Confirmed | — |
| UC-007 | New | Pass | Pass | Pass | Confirmed | — |
| UC-008 | Passing through | Pass | Pass | Fail: a running row disappears | Needs Correction | AR-001 |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| The two probes and the evidence file | Pass | Pass | Pass | Pass | Pass | None |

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
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | DS-002 | Pass; its load rule is judged in the walk (AR-001) |

## Boundary Encapsulation Verdict

| Boundary | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `applicationStore` | Pass | Fail | Fail | Fail | AR-003: the records are published for tests |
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
| Words "manifest name" and "shown name" | Design spec only | — | Fail | AR-004: `GLOSSARY.md` is the owner of domain words |

## Dependency Graph Verdict

- Tool: `node scripts/module-cycles/check.mjs --base 4366bc76a9`, type-only imports included. The planned imports of contracts, devkit, server and web were committed as stubs in a throwaway clone.
- Result: new reciprocal folder pairs 0, exit 0. Pairs that exist already: 75, 217 and 248 at depths 1, 2 and 3, unchanged.
- The planned graph is explicit: `Pass`. No lookup or connection after construction is added.

| Common Break | Added Or Extended | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | The check above | — | Pass |
| Edge back against a spine | No | `utils/definitionOwnership.ts` and `agentDefinitionOriginGroups.ts` get `nameOf` as an argument: a question they ask, not a step they take over | — | Pass |
| Shared module depending on a feature | No | `utils/application/applicationText.ts` needs only the contracts package's type | — | Pass |
| Boundary bypass | No planned edge | The open door is AR-003 | — | Pass |
| Hidden dependency | No | — | — | Pass |
| Unused or missing edge | No | — | — | Pass |

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `parseApplicationTranslations`, `readApplicationManifestTexts` | Pass | Pass | Pass | Low | Pass |
| `applicationTextOf`, `applicationStore.nameOf` | Pass | Pass | Pass | Low | Pass |
| `formatApplicationOwnershipName/Label(provenance, nameOf)` | Pass | Pass | Pass | Low | Pass |

- Empty indirection check: `Pass`, nothing only forwards.

## Subsystem, Structures, Files And Placement

| Check | Verdict | Notes |
| --- | --- | --- |
| Capability-area allocation | Pass | All four areas are extended, none is new |
| Reusable structures | Pass | One type from the contracts package replaces the web's own |
| Tightness; derived consumers listed | Pass | `manifestName` is only on the detail record, with one reader |
| One meaning per word | Pass, one Low | AR-004 |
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

`Fail`: AR-001 and AR-002. Every other walk reaches its outcome.

## Material Premise Validation

### MP-001 — An application starts to run that this window's list does not hold

- Related use cases: UC-008, UC-004
- Initiating basis: `User`. One node is open in two windows, for example the desktop app at home and a browser at work. He installs an application in one and enters it there
- Support: GLOSSARY.md:518 and `docs/applications.md`: the node's running list is the source of the running rows in every window; Applications → Install is a product surface
- Path: install and Enter in window B → `/ws/applications/running` → window A's `runningApplicationsStore` → `RunningApplicationRows` asks `getCatalogEntryById`
- Reality check: he wants the application and uses it. Window A only has to be open since before; no coincidence and no timing is needed
- Reachability: `Reachable`
- Consequence: AR-001

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`, `Design Impact`. The contract, the two meanings of the name, resolving by id, and the imports hold. The rule that loads the list, two list orders and the published records need a revision.

## Findings

### AR-001 — With the list read at the window's start, an application installed later in another window has no running row

- Type `Design Impact`; severity `High`; category 11 (Design Walk)
- Protects: REQ-008 / UC-008 (nothing changes without translations), and UC-004
- Scope: `Within Approved Scope`. The update changes approved behavior: `No`
- Problem: the design loads the list "when `running.received` and not fetched, beside today's trigger". Today's trigger also asks `!hasFetched`. So after the start nothing reads the list again, and `RunningApplicationRows.vue` drops a row whose name it does not know (`.filter((row) => row.name)`). Until the user opens Applications, the sidebar does not show the running application, and its run folder shows the recorded name.
- Today the first application that runs causes the read, so the new one is in it. (Today's window already misses it when another application ran before; the design makes that the case in every window.)
- Evidence: MP-001; `probes/review-list-load-probe.spec.ts.txt`, with the real store, host and rows. Base: 1 query, the row is there. Design's trigger: 1 query at the start, none later, no row.
- Required update: `ApplicationFullModeHost` drives both reads, in this order. First, when the node's first running list is there and the list was not fetched. Then again, forced, when a running or shown application's id is not in the list. One read for each change of the missing ids, so an application the list never holds causes no loop. Put it in DS-003, the mapping row and the walks of UC-004 and UC-008, with a test.
- Proportionate: one watch in the file the design already changes. As tried, the probe and the host's 10 existing tests pass.
- Recipient: `/solution_designer`

### AR-002 — Two lists sorted by application name keep an order the user cannot see

- Type `Design Impact`; severity `Medium`; category 11 (Design Walk)
- Protects: REQ-005 (lists sorted by application name follow the shown name), UC-002, UC-004
- Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem and evidence:
  - Key Vault → Others: the applications come in the server's order by manifest name (`application-bundle-service.ts` `listApplications`, through `other-secrets.ts`), and the tab does not sort. The design gives them the shown name and names no order, so in Chinese the list looks random. Its first entry is also the one chosen when the tab opens.
  - Agents page, application groups: `agentDefinitionOriginGroups.ts` `compareGroups` calls `localeCompare` without a locale. The investigation decided "AutoByteus's locale, not the browser's", but the mapping says only "Pass `nameOf`". Run on an English system with five invented names: `Brief Todo 备忘录 日历 花园规划`; the store's order in Chinese is `备忘录 花园规划 日历 Brief Todo`.
- Required update: decide the order in both places. Sort the vault's applications by shown name in AutoByteus's locale. For the groups, either pass the locale as well or say why they keep the browser's.
- Proportionate: one sort and one argument.
- Recipient: `/solution_designer`

### AR-003 — The store publishes the node's records only for its tests

- Type `Design Impact`; severity `Medium`; category 4 (Boundary Encapsulation)
- Protects: REQ-003 (the shown name everywhere)
- Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: "Records are exposed by the store for its own tests, not for screens." DESIGN.md rule 11 forbids production members that only tests use. It also leaves `applicationRecords`, whose `name` is the manifest name, beside `applications` on the same store. A screen that reads it compiles and stays English, which is the mistake this design wants to make impossible.
- Evidence: design-spec.md, Ownership Boundaries, Dependency Rules (last row) and Risks. `applicationStore.spec.ts` already fills the store through a mocked node answer and `fetchApplications`; the other tests can do the same.
- Required update: keep the three record refs inside the store and return only the shown lists. Tests fill the store with the node's answer. If a production reason needs the records returned, name it.
- Proportionate: three names fewer in the store's result, and test set-up.
- Recipient: `/solution_designer`

### AR-004 — "Manifest name" and "shown name" are not in the glossary

- Type `Design Impact`; severity `Low`; category 5 (Ownership Overlap And Reuse)
- Protects: REQ-009 (documented). Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: `GLOSSARY.md` asks a design that introduces a word to add it there in the same change. The design defines both words and names a field after one (`manifestName`), but its mapping has no `GLOSSARY.md`.
- Required update: add `GLOSSARY.md` to the mapping, beside **Application catalog**.
- Recipient: `/solution_designer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 8 | AR-003 |
| 5 | Ownership Overlap And Reuse | 9.5 | AR-004 |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 7 | AR-001, AR-002 |

Overall 9.5. Pass bar: 9.5 in every category, missed in 4 and 11.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- An application installed in another window that does not run yet keeps its recorded name here until the list is read again. Today's lists age the same way.
- `zh` and `zh-Hans` are canonical tags, so they pass the check and are never shown. DEC-002 and AC-001 accept this. Suggestion: the developer document says in one sentence that Chinese is exactly `zh-CN`.
- That a switch does not load an open page again was read in the code by both of us. AC-004 runs it.

## Latest Authoritative Result

- Review Decision: `Fail` (`Design Impact`), `ARCH-REV-001`, for `SR-001`
- Material-Premise Gate: `Pass`
- Score: 9.5 overall; category 4: 8 (AR-003); category 5: 9.5 (AR-004); category 11: 7 (AR-001, AR-002)
