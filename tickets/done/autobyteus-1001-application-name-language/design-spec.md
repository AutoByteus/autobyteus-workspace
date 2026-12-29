# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (answers ARCH-REV-001: AR-001 to AR-004, and ARCH-REV-002: AR-005); requirements approved by the Solution Designer within the direction, user informed (requirements-doc.md)
- Supplements: the probes (evidence)
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read (2026-12-29): `references/design-principles.md`, `DESIGN.md`
- Conflicts between principles: none

## Current-State Read

`application.json` has one `name` and `description`. The server parses it into the application bundle and sends both by GraphQL. The web's application store holds the list, and every Applications screen and the phone read it. Some other records carry a copy of the name beside the application's id: run owners, computer owners, definition owners, Key Vault secrets, the replace question. Listed applications already carry `translations`, with a web function that picks the text.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`: contracts package, devkit, a server field, the web's application store and about ten places that show a recorded name, documents.
- Architectural risk: `High`: a new key in the public package contract and a changed GraphQL shape. Nothing is stored and no run depends on it.
- Escalation trigger: any need to store a translation, to put translations into other records, or to give the page a language.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
| --- | --- | --- |
| Contract probe | Today's server and devkit refuse the key; the listing reader reads the shape | New optional key, one shape for package and listing |
| `applicationStore.ts` and its readers | One store feeds every Applications screen | The store shows names in the window's language; its readers do not change |
| Records with a copied name | Each holds the application's id (the replace question: its package id) | Resolve on the web by id; no server record changes |
| `ApplicationFullModeHost.vue:186` | The list is loaded only when an application runs or is shown | Load it when the window's node answers, and again for an application it does not hold |
| `RunningApplicationRows.vue`; list-load probe | A row without a name is dropped. Today the first running application causes the read, so it is in it; an earlier read alone would lose the row of one installed later in another window | The second read (AR-001) |
| `ApplicationSurface.vue`, `ApplicationKeptPage.vue` | An open page depends on ids only | A switch does not reload it |

## Intended Change

`translations` in `application.json`; the node's two application lists send it; the application store turns records into shown applications in the window's language; places with a recorded name ask the store by id; `release` copies it into the listing entry.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-007; the files in the mapping below.
- Derived consumers: `ApplicationBundle` and `ApplicationCatalogDiagnostic` get a field, read only by the two GraphQL lists. Test fixtures and mocked `ListApplications` answers in the web's e2e probes need it.
- Deliberately left alone: run owner, computer, definition and Key Vault records and routes; the page's start data and SDK (autobyteus-1003); the server's own English sentences; the standalone host, which has no Studio screens; the listing contract and its reader; samples and the starter template; `DESIGN.md`, `TESTING.md`, `RELEASE.md`; SDK version numbers and the version tables (written at the SDK release).
- Already changed with the design: `docs/design-cases.md` (case 92).
- Follow-ups: none.

## Terminology

- **Manifest name:** `name` in `application.json`; the default text. **Shown name:** the name in AutoByteus's language, else the manifest name. In the web store, `name` is always the shown name.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | New | Unknown key refused | `application.json` → devkit validator / server manifest parser → shared parser → package or refusal; `release` → listing entry | DS-001 |
| UC-002, UC-007 | New | Manifest name → store → screens | Bundle → GraphQL → store records → shown applications → screens | DS-002 |
| UC-003 | New | — | `resolvedLocale` → the store's computed lists → screens | DS-002 |
| UC-004, UC-005 | New | Record's name → screen | Record's id and name → `applicationStore.nameOf` → screen, search | DS-003 |
| UC-006 | New | `readApplicationManifestName` → diagnostic → card | Lenient reader of name and translations → diagnostic → store → card, row | DS-002 |
| UC-008 | Passing through | Whole path | Same: `translations` is `null` | — |
| UC-009 | Passing through | Detail record → page's start data | Same value, now `manifestName` | — |

## Relevant Supplemental Task Artifacts

The probes, `probes/list-load-rule.diff.txt` and `evidence/translations-contract-probe.txt`.

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`, small: the rule "text of this locale, else the default" is written for listed applications only, and the replace question's name lookup would be a second copy of `namesOfInstall`.
- Structural triggers: repeated structure → one text function, used by both. No other fires.
- Deliberate deviations: `None`. Root cause classification: `No Design Issue Found`.
- Refactor needed now: `Yes`, local: `applicationListingTextOf` moves and becomes `applicationTextOf`.
- Residual risk: none.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section, then `docs/custom-application-development.md`.
- Shown to the user: in the conversation, with SR-001.

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `application.json` | Package | `translations` (optional; absent, `null` or `{}` = none) | The application's texts in other languages, by language tag | Application developer | Devkit, server manifest parser |
| 〃 | 〃 | `translations.<tag>.name` (optional) | The name in that language | 〃 | 〃 |
| 〃 | 〃 | `translations.<tag>.description` (optional) | The description in that language | 〃 | 〃 |
| `Application`, `UnavailableApplication` | GraphQL | `translations` (`GraphQLJSON`, nullable) | The same object; `null` = none | Server | Application store |
| Listing entry written by `release` | Listing | `translations` (existing optional field) | The same object | Devkit | Unchanged reader |

Rules, in one parser (`parseApplicationTranslations`):

- The key is a language tag in its canonical form (`zh-CN`, `fr`). Another form of a valid tag is refused with the right one.
- Each language has a name, a description or both, each a non-empty text (stored trimmed); no other key.
- Any language is accepted. AutoByteus shows the texts of the language it is set to: exactly `zh-CN` for Chinese.
- `name` and `description` stay required and optional as today, and are the default for every language without its own text, English included.

```json
"name": "Garden Planner",
"description": "Plan your beds.",
"translations": { "zh-CN": { "name": "花园规划", "description": "规划你的花圃。" } }
```

Refusal texts: "translations has the key 'zh-cn': use the language tag 'zh-CN'."; "translations has the key 'zh_CN': use a language tag such as 'zh-CN'."; "translations.zh-CN must have a name or a description."; "translations.zh-CN contains unsupported key 'nmae'."; "translations.zh-CN.name must be a non-empty text."

- Not in the contract, because nothing reads it: the language of the default texts; a list of languages.
- `UnavailableApplication` has no description today; its translations are sent whole and only the name is read.
- Manifest version stays `5` and the page and backend contract versions do not change, as with `requiredExtensions`. An AutoByteus or devkit without the key refuses the package.

### Data Contract Validation

| UC ID | Flow Step | Reads | Served By The Contract? |
| --- | --- | --- | --- |
| UC-001 | Valid, partial, absent, wrong | Whole field | Yes (probe) |
| UC-002, UC-003, UC-006, UC-007 | Text in `zh-CN`, in `en`, missing text, language not offered | `translations[locale].name/description`, else default | Yes (probe) |
| UC-004, UC-005 | Name by application id | List's `id`, `packageId`, `name`, `translations` | Yes: every record has one of the ids |
| UC-001 | `release` → listing → card | Same shape | Yes (probe) |

- Changes the validation caused: canonical tags are checked, because `zh_CN` and `zh-cn` would have been accepted and never shown.

## Persisted Data / State Transition Decision

- `Not Affected`: nothing is stored; existing packages have no such key.

## Data-Flow Spine Inventory

| Spine | Scope | Use Case(s) | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 | - | `application.json` | Bundle, refusal or listing entry | `parseApplicationTranslations` |
| DS-002 | Primary | UC-002, UC-003, UC-006, UC-007 | - | Bundle or diagnostic; language switch | Screen shows the name | `applicationStore` |
| DS-003 | Primary | UC-004, UC-005 | DS-002 | A record with an application id | Screen shows the name | `applicationStore.nameOf` |

## Primary Execution Spine(s)

- DS-001: `application.json → parseApplicationTranslations → ParsedManifest → ValidatedApplicationBundle → ApplicationBundle`; `packed application.json → buildListingEntry → listing-entry.json`
- DS-002: `ApplicationBundle.translations → GraphQL Application → store records → applicationTextOf(record, locale) → applications / unavailableApplications / applicationDetails → screens`
- DS-003: `record { applicationId, name } → applicationStore.nameOf(id, name) → screen`

## Spine Narratives (Mandatory)

- **DS-001.** Both readers call the parser. A wrong value throws an error that names the language and field; the devkit reports `INVALID_MANIFEST` at `translations`, the server refuses the application, exactly as for `requiredExtensions`. `release` reads a package that already passed validation and copies the object; without translations it writes no key.
- **DS-002.** The store keeps what the node sent as records (`applicationRecords`, `unavailableApplicationRecords`, `applicationDetailRecords`, not returned). `applications`, `unavailableApplications` and `applicationDetails` become computed from them and `localizationRuntime.resolvedLocale`, with the shown name and description, sorted by shown name in that locale. A switch recomputes them. Every other list sorted by application name uses the same locale: the Applications page, the names of one install, the applications in Key Vault → Others (today in the server's order by manifest name) and the application and team groups on the Agents page (today in the browser's locale). For a refused application the server reads name and translations leniently: broken translations give `null`.
- **DS-003.** `nameOf(applicationId, recordedName)` answers the shown name from the runnable or refused applications, else the recorded name. `ApplicationFullModeHost` has one watch, on `running.received` and the **missing ids**: the running or shown applications the store does not hold, whether or not the list was fetched. At each change of either it reads the list when the node's first list of running applications is here and the application list is not fetched, or when an id is missing; forced only when the list was fetched. So the names are there without a visit to Applications, and again after a change of node; an application installed in another window of this node is found when it runs; and an application the list never holds causes one read, not a loop. After a failed read the recorded names stay, and the next application that runs or is shown, or the Applications page, reads again, as today.

## Ownership Map

```text
parseApplicationTranslations, ApplicationTranslations (autobyteus-application-sdk-contracts/src/application-translations.ts; planned)
- Decides: what valid translations are; the shape
- Does not own: which languages AutoByteus shows

applicationTextOf (autobyteus-web/utils/application/applicationText.ts; planned, moved from types/applicationListing.ts)
- Decides: which text of a record is shown in a language
- Used by: the application store, ApplicationAvailableCard

applicationStore (autobyteus-web; existing, modified)
- Decides: an application's shown name everywhere in the web, by application id
- Holds: the node's records, inside the store; it returns only shown applications
- Does not own: recorded names; it only prefers its own
```

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| Loading the list | DS-003 | `applicationStore` | `ApplicationFullModeHost`, which is mounted for the window's whole life: the watch of DS-003 |

## Existing Capability / Subsystem Reuse Check

| Need | Places Searched | Found | Decision |
| --- | --- | --- | --- |
| Shape of translations | Listing, extensions | Listing `{ tag: { name?, description? } }`; `nameTranslations` `{ tag: name }` | The listing's: a listed application is the same application |
| Text by language | web types, utils | `applicationListingTextOf` | Move and use for both |
| A node is ready to be asked | web stores | `runningApplicationsStore.received`; false again after a change of node | Use as the trigger |
| Names of an install | `applicationsPageStore.namesOfInstall` | Reads the store, refused ones included | Use for the replace question |

## Main Domain Subject Naming Check

`translations` in the manifest, bundle, GraphQL and listing: natural, the same everywhere.

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | Change |
| --- | --- | --- | --- | --- | --- |
| 1 | Text by locale | Listing card, application store | One owner | Same rule | `applicationTextOf` |
| 1 | Reading translations | Listing reader (lenient), manifest parser (strict) | Separate owners | A foreign list skips what it cannot use; a package tells its developer. A refused application uses the strict parser and takes `null` for its error | — |
| 1 | An application's name | Copied into five records; the application list | One owner for what is shown | The list knows the application now; the copy serves when it is gone | `nameOf` |
| 2 | — | — | — | Nothing new | — |

## Ownership Boundaries

Screens read shown applications or `nameOf`; only the store and the listing card see `translations`. The three record refs stay inside the store and are not returned (DESIGN.md rule 11): nothing in production needs them, and a screen that read one would stay English unnoticed. The one manifest name that leaves the store is `manifestName` on the detail record. Tests fill the store through the node's mocked answer and `fetchApplications` or `fetchApplicationById`.

## Dependency Rules

| From | To | Rule |
| --- | --- | --- |
| `applicationStore` | `localizationRuntime`, `applicationTextOf` | Allowed |
| `utils/definitionOwnership.ts`, `utils/catalog/agentDefinitionOriginGroups.ts` | A store | Forbidden: callers pass `nameOf` as an argument |
| Screens | `translations` | Forbidden; the records cannot be reached |

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `parseApplicationTranslations(value: unknown, fieldName = "translations"): ApplicationTranslations \| null` | A manifest's translations | Throws `ApplicationTranslationsParseError` | — |
| `readApplicationManifestTexts(bundleRootPath): { name: string \| null; translations: ApplicationTranslations \| null }` (was `readApplicationManifestName`) | A refused application's texts | Never throws | Package folder |
| `applicationTextOf(record: { name; description; translations }, locale): { name; description; lang }` | Text shown | As today for listed ones | — |
| `applicationStore.nameOf(applicationId: string \| null \| undefined, recordedName: string): string` | Shown name | Recorded name when unknown | Application id |
| `formatApplicationOwnershipName(provenance, nameOf)`, `formatApplicationOwnershipLabel(provenance, nameOf)` | A definition's owner | Shown name when the provenance has an id and a name; else its present order of ids | Application id |

## Subsystem / Capability-Area Allocation

Contracts package (shape, parser), devkit (validation, release), server `application-bundles` and its GraphQL type (carry), web application store (show). All extended; none new.

## Reusable Owned Structures Check

`ApplicationTranslations` from the contracts package is the one type in the server bundle, the devkit and the web; it replaces the web's `ApplicationListingTranslations`.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/application-translations.ts`; `src/{manifests,index}.ts`; `tests/application-translations.test.mjs`; `package.json` (`test` script) | Add; Modify | Type, parser, error; optional manifest key; export; test |
| `autobyteus-application-devkit/src/validation/application-root-validator.ts` | Modify | Known key, parser call, diagnostic at `translations` |
| `autobyteus-application-devkit/src/release/listing-entry.ts` | Modify | `translations` in the entry when the manifest has some |
| `autobyteus-server-ts/src/application-bundles/utils/application-manifest.ts` | Modify | Known key, parser call; `readApplicationManifestTexts` |
| `autobyteus-server-ts/src/application-bundles/{domain/models,domain/application-catalog-snapshot,domain/unavailable-application,providers/file-application-bundle-provider,services/application-bundle-service}.ts` | Modify | Carry `translations`. The provider has 490 lines; it gets about three |
| `autobyteus-server-ts/src/api/graphql/types/application.ts` | Modify | The field on both types, in the three queries |
| `autobyteus-web/graphql/queries/applicationQueries.ts`, `generated/graphql.ts` (codegen) | Modify | Field in all three selections |
| `autobyteus-web/utils/application/applicationText.ts`; `types/applicationListing.ts`; `components/applications/ApplicationAvailableCard.vue`; the test moves too | Add; Modify | `applicationTextOf` |
| `autobyteus-web/stores/applicationStore.ts` | Modify | Records inside, computed shown lists returned, `nameOf`, `manifestName` on the detail record, sort by locale. `upsertApplicationSummary` writes records |
| `autobyteus-web/stores/applicationsPageStore.ts`, `pages/applications/index.vue` | Modify | Sort by the locale |
| `autobyteus-web/components/applications/ApplicationSurface.vue` | Modify | Start data's `name` from `manifestName` |
| `autobyteus-web/components/applications/fullMode/ApplicationFullModeHost.vue` | Modify | The one watch of DS-003, replacing today's |
| `autobyteus-web/components/applications/{ApplicationOwnedRunNotice,ApplicationInstallDialog}.vue`, `components/workspace/history/WorkspaceHistoryWorkspaceSection.vue`, `components/settings/sharedFolders/{ComputerRow,EngineRestartDialog}.vue` | Modify | `nameOf`; the dialog: `namesOfInstall(packageId)[0]`, else the question's name |
| `autobyteus-web/components/settings/vault/VaultOtherSecretsTab.vue` | Modify | One computed list of owners: applications with their shown name, sorted by it in AutoByteus's locale, the other kinds in their present order. Groups, the first choice, the details and notices read that |
| `autobyteus-web/utils/{definitionOwnership,catalog/agentDefinitionOriginGroups}.ts`; `components/agents/{AgentCard,AgentDetail,AgentEdit,AgentList}.vue`, `components/agentTeams/{AgentTeamCard,AgentTeamList,TeamLocalAgentMemberDetails}.vue` | Modify | Pass `nameOf`; search matches the shown and the recorded name. `buildAgentDefinitionOriginSections(definitions, nameOf, locale)`: `compareGroups` sorts by the label in that locale; the order of agents inside a group stays |
| `docs/custom-application-development.md` (section "Name and description in other languages", with **Versions** as for required extensions), contracts and devkit READMEs, `autobyteus-server-ts/docs/modules/{applications,application_listing}.md`, `autobyteus-web/docs/applications.md`, `GLOSSARY.md` | Modify | Documents. `GLOSSARY.md`: **Manifest name** and **Shown name** beside **Application catalog**. The developer document says that Chinese is exactly `zh-CN`, so `zh` or `zh-Hans` passes the check and is not shown. No version number of a release that does not exist |
| Card, tile, info, shell, menus, dialogs, running rows, sidebar strip, the phone's screens | Keep | They read the store |

Folder boundary check: clear.

## Legacy Removal Policy (Mandatory)

- Compatibility wrappers, dual paths or fallbacks: `None`. A text's default is behavior, not compatibility.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `applicationListingTextOf`, `ApplicationListingTranslations` | One rule and shape for listed and installed | `applicationTextOf`, `ApplicationTranslations` |
| `readApplicationManifestName` | It reads one more fact | `readApplicationManifestTexts` |

## Backward-Compatibility Rejection Log (Mandatory)

| Mechanism | Why Considered | Decision |
| --- | --- | --- |
| Older AutoByteus ignores the key | The package could run there | Rejected: clean cut (DESIGN.md rule 9), as autobyteus-72 |
| The web asks an older node without the field | A window can show a remote node | Rejected: rule 9; the same as each earlier field of this query |

## Concrete Examples / Shape Guidance

```ts
const locale = computed(() => String(localizationRuntime.resolvedLocale.value))
const applications = computed(() => applicationRecords.value.map((record) => {
  const { name, description } = applicationTextOf(record, locale.value)
  return { id: record.id, packageId: record.packageId, iconAssetPath: record.iconAssetPath, name, description }
}).sort(byName(locale.value)))
const nameOf = computed(() => (id: string | null | undefined, recordedName: string) =>
  [...applications.value, ...unavailableApplications.value].find((entry) => entry.id === id)?.name ?? recordedName)
```

Avoided: `nameTranslations` beside every recorded name in five server records; a `useApplicationName` composable that each screen must remember to call; a translated `name` from the server by a language header (the server does not know a window's language, and a switch would need a new read).

## Change / Refactor Sequence

1. Contracts, devkit. 2. Server. 3. Web: text function, store, then the places with recorded names, then loading. 4. Documents. Build the contracts package before server and web tests.

## Key Tradeoffs

- The window now reads the application list at its start, and once more for a running application it does not know. It is one small local query from the node's in-memory catalog, and it makes the names right on the first screen.
- In the store `name` means the shown name. The one reader of the manifest name has its own field; the opposite choice would need a change in some twenty screens, and a forgotten one would stay English.

## Risks

- A place that names an application and is not in the mapping stays English: AC-005 opens each.
- `applications` can no longer be assigned. Tests that did so (`applicationStore`, `applicationsPageStore`, `ApplicationInstallDialog`, `applications-recovery`) fill the store with the node's answer.
- Release order when the user decides one: an AutoByteus with this change first, then the SDK packages, whose devkit then requires that AutoByteus.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001: valid, each mistake, `release` | Fixed | `zh_CN` was accepted and never shown: canonical tags |
| UC-002: card, info, order | Pass | — |
| UC-003: switch while a page is open | Pass | The surface's reload depends on ids; the kept record keeps the manifest name |
| UC-004: first screen after start, Applications never opened | Fixed | The list was not loaded: trigger on `received` |
| UC-004: slow node at start | Fixed | A load at mount could time out and never repeat: `received` comes only from a node that answers |
| UC-004, UC-008: installed and entered in another window of this node | Fixed (AR-001) | Reading once at the start lost its running row, tile and names: read again for an unknown running or shown id |
| UC-008: a running application the list never holds | Pass | One read for each change of the missing ids (probe) |
| UC-008: the first read fails, then an application runs; one runs and its read fails, then a second runs | Fixed (AR-005) | Two watches, one asking for "not fetched" and one for "fetched", never read again: one watch on the missing ids (probe) |
| UC-004: an application is shown before the node's first running list | Pass | Reads as today (probe) |
| UC-002, UC-004: Key Vault → Others and the Agents page's groups in Chinese | Fixed (AR-002) | They kept the server's and the browser's order: AutoByteus's locale |
| UC-004: window changes to another node | Pass | `received` becomes false, the store empties, then both come again |
| UC-004: application removed, its runs stay | Pass | Recorded name |
| UC-004: install replaces an application | Pass | Both package stores empty the list and read it again; names fall back meanwhile |
| UC-005 | Pass | Both names are searched |
| UC-006: broken translations are the reason of the refusal | Pass | `null`, manifest name |
| UC-007: phone | Pass | It loads the list itself; no new permission |
| UC-008 | Pass | `null` gives today's texts; order in English unchanged |
| UC-009 | Fixed | The store's `name` is now translated, so the page would have received it: `manifestName` |

## Guidance For Implementation

- `probes/list-load-rule.diff.txt` is the watch as tried. Keep as tests of the host the three cases of `probes/list-load-probe.spec.ts.txt` and the four of `probes/review-failed-read-probe.spec.ts.txt` (its first is the one of the reviewer's first probe).
- Tests with invented applications only. A rendered check in both languages needs a package whose manifest has `translations`: make it in the test's own folder.
- `autobyteus-web/tests/e2e` probes that answer `ListApplications` themselves need `translations` (`null`) in their answers; find them by the query's name.
