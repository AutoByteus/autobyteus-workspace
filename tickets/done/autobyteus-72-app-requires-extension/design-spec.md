# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-002` (after ARCH-REV-001); requirements approved by the Solution Designer within the direction, user informed (see requirements-doc.md)
- Supplements: `ui/configuration-page-mock.png`
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read (2026-12-25): `references/design-principles.md`, `DESIGN.md`
- Conflicts between principles: none

## Current-State Read

`application.json` is read by one parser per side (server, devkit); each optional list has its parser in the contracts package and is carried on `ApplicationBundle`. The configuration page reads the launch configuration view, which decides whether the application can run, and which every agent launch reads too. Extensions belong to the Extension Manager, whose item says everything about one extension; only the owner reads the list, by GraphQL. Nothing connects the two.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`: four SDK packages' sources (contracts, frontend SDK, devkit; backend SDK unchanged), one new server service with three routes, one web notice, one settings fix, one sample, documents.
- Architectural risk: `High`: a new key in the public package contract, a new public SDK method, new routes and phone permissions. The behavior itself is read-only and blocks nothing.
- Escalation trigger: any need to read extension status in a launch, to store something, or to change the extension contract or listing.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
| --- | --- | --- |
| `application-launch-configuration-service.ts` `requireRunnableConfiguration` | The view is on every launch's path | The status is its own fact with its own routes; the view stays as it is (DESIGN.md rule 3, design case 66) |
| `application-page-computers.ts` and the SDK's computers client | How a page reads a host's list | Same shape for the page's read |
| State probe | Six states cover the real manager, "needs a newer AutoByteus" apart from "no build here" | Data contract |
| `pages/applications/index.vue:243` | Where "Update AutoByteus" leads for each kind of window | The notice's link |
| `ExtensionsManager.vue` `watch(wantedState)` | No scroll for a not installed extension; scrolls to `#shared-folders` for any | The link's fix |

## Intended Change

`requiredExtensions` in `application.json`; one server service that joins the declared ids with the node's extensions; the notice on the three configuration surfaces; the page's own read; the settings link shows the wanted card.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-006; the files in the mapping below.
- Derived consumers: `ApplicationBundle` gets a field; its only consumer is the new service. The GraphQL catalog entry (`ApplicationCatalogEntry`) does not get it.
- Deliberately left alone: the launch configuration view, Enter's gate and package transitions (UC-007); `ComputerEngineRole` (its question is about a role, and it answers with refusal texts); the extension card, install and contract; the listing (FU-001); the backend SDK; the starter template.
- Follow-ups: FU-001, FU-002.

## Terminology

- **Required extension:** an extension an application names in `requiredExtensions` because a part of it needs it. New GLOSSARY entry. "Requires" does not mean that the application cannot be opened without it.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | New | — | `application.json` → devkit validator / server manifest reader → shared parser → package or refusal; server: `ApplicationBundle.requiredExtensions` | DS-001 |
| UC-002, UC-004 | New | — | Page or panel mounts → notice component → `GET /rest/applications/:id/required-extensions` → `ApplicationRequiredExtensionService.list` → bundle + `ExtensionManager.list` → notice → link → Settings card | DS-002, DS-003 |
| UC-003 | New | Enter follows readiness | Unchanged path: nothing reads extensions | — |
| UC-005 | New | — | Phone Configure → same component and route, with the phone's credential | DS-002 |
| UC-006 | New | — | Page → `applicationClient.requiredExtensions.list()` → page route (Studio) or `/_autobyteus/required-extensions` (standalone) → the same service | DS-004 |
| UC-007 | Passing through | Configuration view → readiness → Enter | Same | — |
| UC-008 | Passing through | Link → `ExtensionsManager` → settings open, Shared folders in view | Same for an installed extension | DS-003 |

## Relevant Supplemental Task Artifacts

`ui/configuration-page-mock.png` (layout, texts); the probe (evidence).

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`, small: the rule "installed, on and ready" is written for Voice Input only, and the settings link scrolls to another extension's panel.
- Structural triggers: repeated structure → the rule is moved to `extension-item.ts` and used by both; no other fires (one new owner with one question; no state).
- Deliberate deviations: `None`
- Root cause classification: `No Design Issue Found`
- Refactor needed now: `Yes`, three local ones: that rule; `joinApplicationNames` becomes `joinNames` (it joins any names; the notice joins extension names); the target of "Update AutoByteus" moves out of the Applications page, since the notice needs it too.
- Residual risk: none.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section, then `docs/custom-application-development.md`.
- Shown to the user: with SR-001, in the conversation; the sixth state with SR-002.

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `application.json` | Package | `requiredExtensions` (optional; absent or `null` = none) | Ids of the extensions a part of the application needs, in the order to show them; non-empty texts, each once | Application developer | Devkit, server manifest reader |
| `ApplicationRequiredExtension` in `200 { requiredExtensions: [...] }` | Studio routes, standalone route, SDK | `id` | The declared id | `ApplicationRequiredExtensionService` | Notice (link), application page |
| 〃 | 〃 | `name` | The extension's English name; the id when the node does not know the extension | 〃 | Notice, application page |
| 〃 | 〃 | `nameTranslations` | The name in other languages by locale, or `null` | 〃 | Notice in Chinese, application page |
| 〃 | 〃 | `state` | What the user has to do about it, see below | 〃 | Notice, application page |

| `state` | When (from the extension's item) |
| --- | --- |
| `ready` | Installed, on and ready |
| `notInstalled` | `notInstalled`; or no item while the catalog could not be read |
| `off` | Installed and turned off |
| `notReady` | Installed and on but not ready (starting, set-up or a system part missing); installing; updating; failed |
| `needsNewerAutoByteus` | `notAvailableHere` because of `newerAutoByteus`: solved by updating |
| `notAvailable` | `notAvailableHere` for any other reason (no build, container); or no item with a verified catalog; always in the standalone host |

- Identity: an extension id, as the catalog and Settings use it. The declaration is stored in the package; the status is computed at each read and stored nowhere.
- Examples:

```json
"requiredExtensions": ["computer-engine"]
```
```json
{ "requiredExtensions": [
  { "id": "computer-engine", "name": "Computer Engine", "nameTranslations": { "zh-CN": "计算机引擎" }, "state": "notInstalled" } ] }
```
```json
{ "requiredExtensions": [] }
```

- Refusals: an unknown application: 404 `{ detail }`; page routes as every page route (wrong token 404).
- Not in the contract, because nothing reads it: a version, why it is not available, the extension's message, the item's own state.
- Manifest version stays `5`, the frontend SDK contract version stays `7`: optional additions, as `configurationFields` was. An AutoByteus without the key refuses the package; the minimum version the devkit writes says so first.

### Data Contract Validation

| UC ID | Flow Step | Reads | Served By The Contract? |
| --- | --- | --- | --- |
| UC-001 | Valid, invalid, absent | `requiredExtensions` | Yes |
| UC-002, UC-004, UC-005 | Title, line, link, nothing when ready | `name`, `nameTranslations`, `state`, `id` | Yes |
| UC-002 | Needs a newer AutoByteus; no build here; offline; unknown id | `state`, `name` | Yes: `name` falls back to the id |
| UC-006 | The page asks before it starts the part | `state`, `name` | Yes |

- Checks run: the probe on the real manager with the real catalog and with a test extension (investigation notes), each of the six states reached.
- Changes the validation caused: installing, updating and failed became one state (`notReady`); "needs a newer AutoByteus" became its own (AR-001); the id pattern was dropped (it finds no typo and would copy the extension's own rule).

## Persisted Data / State Transition Decision

- `Not Affected`: nothing is stored; existing packages have no such key.

## Data-Flow Spine Inventory

| Spine | Scope | Use Case(s) | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 | - | `application.json` | Bundle or refusal | Manifest reader (server), root validator (devkit) |
| DS-002 | Primary | UC-002, UC-004, UC-005 | - | Configuration surface mounts | Notice shown or nothing | `ApplicationRequiredExtensionService` (answer), notice component (screen) |
| DS-003 | Primary | UC-002, UC-008 | - | Link clicked | The wanted card in view | `ExtensionsManager.vue` |
| DS-004 | Primary | UC-006 | - | Page calls `list()` | Array or rejection | `ApplicationRequiredExtensionService` |

## Primary Execution Spine(s)

- DS-001: `application.json → parseApplicationRequiredExtensions → ParsedManifest → ValidatedApplicationBundle → ApplicationBundle`
- DS-002: `ApplicationRequiredExtensionsNotice → useApplicationRequiredExtensions → GET /rest/applications/:id/required-extensions → ApplicationRequiredExtensionService.list → ApplicationBundleService.getApplicationById + ExtensionManager.list → states → notice`
- DS-003: `NuxtLink → /settings?section=extensions&extension=<id> → ExtensionsManager → store.open() → item known → card scrolled into view (installed: its settings open too)`
- DS-004: `applicationClient.requiredExtensions.list() → transport → page route → ApplicationRequiredExtensionService.list → array`

## Spine Narratives (Mandatory)

- **DS-001.** Both readers call the same parser. A wrong value throws an error naming `requiredExtensions`; the devkit reports `INVALID_MANIFEST`, the server refuses the application, exactly as for `configurationFields`.
- **DS-002.** The notice component reads the status itself when it appears and when its application changes. The service finds the application (else "was not found" → 404), returns `[]` without asking anything when nothing is declared, and in the standalone host answers `notAvailable` for each. In Studio it lists the node's extensions from memory; only when a declared id has no item it lists once more with a fresh catalog. Then it answers in the declared order. The component keeps those not `ready`; with none it renders nothing. Its words say "this computer", or the node's name when `nodeName` is given; `linksToSettings` alone decides about links. A failed first read renders nothing. **Check again** reads once more; when that fails the notice stays and says so.
- **DS-003.** When the wanted extension's item is known, the page brings it into view: for Computer Engine its Shared folders when they are on the page (as today), otherwise the extension's card. An installed extension's settings open first, as today; when the wanted one becomes installed later its settings open and it comes into view again, as today (the first start on Windows uses this). Between the two, a poll of the list does not scroll.
- **DS-004.** The SDK reads the page route and gives the array back; anything but a valid `200` rejects with an `Error` "The required extensions could not be read."

## Ownership Map

```text
parseApplicationRequiredExtensions, ApplicationRequiredExtension (autobyteus-application-sdk-contracts/src/application-required-extensions.ts; planned)
- Decides: what a valid declaration is; the status shape
- Used by: DS-001 (both readers), DS-002, DS-004 (types)
- Does not own: which extensions exist (catalog)

ApplicationRequiredExtensionService (autobyteus-server-ts/src/application-platform/required-extensions/application-required-extension-service.ts; planned)
- Decides: the state of each declared extension for an application on this host
- Holds or writes: nothing
- Used by: DS-002, DS-004
- Does not own: extension items (ExtensionManager), the declaration (bundle)

ExtensionManager (autobyteus-server-ts/src/extensions/services/extension-manager.ts; existing, unchanged)
- Decides: each extension's item

isExtensionReady (autobyteus-server-ts/src/extensions/domain/extension-item.ts; existing file, modified)
- Now: the rule is inside isVoiceInputAvailable. After: here; both use it

ApplicationRequiredExtensionsNotice.vue + useApplicationRequiredExtensions (autobyteus-web; planned)
- Decides: when and with which words the user sees it
- Used by: the desktop panel (page and in-application) and the phone's Configure
- Does not own: Enter's gate, the readiness notice

ExtensionsManager.vue (autobyteus-web; existing, modified)
- Decides: what a link with extension= shows
```

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| Phone permissions | DS-002, DS-004 | Node access gate | The host route and the page route on the phone list |
| Joining names | DS-002 | Notice | `joinNames` |

## Existing Capability / Subsystem Reuse Check

| Need | Places Searched | Found | Decision |
| --- | --- | --- | --- |
| Is an extension usable | `extensions/`, `computers/`, web store | `isVoiceInputAvailable`, `ComputerEngineRole.unavailable` | Extract the item rule; the role's own texts stay |
| Notice on the configuration page | `components/applications/setup` | `ApplicationLaunchReadinessNotice` | New component: that one means "can't run", carries runtime fixes and gates Enter. Same look |
| Page reads a host list | SDK, page routes | `computers.list()` | Same pattern |
| Where "Update AutoByteus" leads | web pages | `updateAutoByteus` in `pages/applications/index.vue` | Extract `autobyteusUpdateLink(isEmbeddedWindow)`, both use it |
| The window's node name | `ExtensionsManager.vue`, `nodeStore` | `nodeStore.getEntryById(windowNode.entryId)?.name` | Same source in the panel |
| Join names | web utils | `joinApplicationNames` | Reuse, renamed `joinNames` |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same Everywhere | Action |
| --- | --- | --- | --- | --- |
| What an application needs from the node | required extension; `requiredExtensions` in manifest, bundle, routes, SDK | Yes | Yes | GLOSSARY entry |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | Change |
| --- | --- | --- | --- | --- | --- |
| 1 | "installed, on and ready" | `voice-input-availability.ts`, new service | One owner | Same rule | `isExtensionReady` in `extension-item.ts` |
| 1 | "list in memory, else one fetch; no item with a verified catalog = not offered" | `ComputerEngineRole.unavailable`, new service | Separate owners | One looks for the provider of a role and first checks the container and a provider that is on; the other looks for ids. A change of the role's refusals touches only the first | — |
| 1 | What is missing for an application | Launch readiness, new service | Separate owners | Readiness decides whether agents can run; this only informs (DEC-001) | — |
| 1 | Where "Update AutoByteus" leads | `pages/applications/index.vue`, the notice | One owner | Same question | `autobyteusUpdateLink` |
| 2 | — | — | — | Nothing new | — |

## Ownership Boundaries

Everything above the service sees `ApplicationRequiredExtension`, never an `ExtensionItem`. REST routes reach the service through `application-platform-runtime-contracts.ts`, as the boundary tests require.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass |
| --- | --- | --- | --- |
| `ApplicationRequiredExtensionService.list(applicationId)` | Bundle lookup, extension list, state rule | Three routes | A route, or the web, joining extensions itself (phones and pages may not read the extension list) |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `application-platform/required-extensions` | `application-bundles` service, `extensions/domain/extension-item` and `ExtensionManager` (type), contracts package | DS-002, DS-004 | Allowed |
| `application-platform/runtime` (builder, contracts) | `application-platform/required-extensions` | Composition | Allowed |
| `api/rest`, `standalone-application-host/api` | runtime contracts only | Routes | Allowed |
| `extensions/**` | any `application-*` module | — | Forbidden |
| `application-platform/launch-configuration/**`, `application-orchestration/**` | `required-extensions` or `extensions/**` | — | Forbidden: no launch depends on it |

- Collaborators come in by constructor. `buildApplicationPlatformRuntime` gets one new required input, `extensions: ApplicationExtensionsHost`, passed by both composition roots; Studio's root hands over `nodeExtensions` (already built before the application services). No global binding.
- The new forbidden edges get a small architecture test beside `application-computers-dependency-rules.test.ts`. It checks direct imports: launch code reaches `extensions/` already through long existing chains.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `type ApplicationExtensionsHost = { kind: "studio"; extensions: Pick<ExtensionManager, "list"> } \| { kind: "standalone" }` | The host's extensions | Names the difference between the two hosts, as `ApplicationComputersHost` does | — |
| `ApplicationRequiredExtensionService.list(applicationId): Promise<ApplicationRequiredExtension[]>` | An application's required extensions | See DS-002 | Application id |
| `GET /rest/applications/:applicationId/required-extensions` | Same, for Studio's screens | Owner and phone | Application id |
| `GET /rest/application-pages/:applicationId/:pageToken/required-extensions` | Same, for the page | Owner's page and phone page pass; waits for the lifecycle as the page's other reads | Application id and page token |
| `GET /_autobyteus/required-extensions` | Same, standalone host | — | The selected application |
| `applicationClient.requiredExtensions.list()` | Same, SDK | Transport method `listRequiredExtensions?`, optional like `listComputers?` | — |

All singular, explicit identity, ambiguous selector risk Low.

## Subsystem / Capability-Area Allocation

| Area | Owns | Decision |
| --- | --- | --- |
| Contracts package | Declaration parser, status type | Extend |
| Server `application-platform` | The service | Extend (new folder `required-extensions`) |
| Server `extensions` | The ready rule | Extend |
| Web applications | Notice | Extend |
| Web settings | The link's target | Extend |

## Reusable Owned Structures Check

`ApplicationRequiredExtension` is the one status shape for all three routes, the web and the SDK; no second representation. `isExtensionReady` and `joinNames` as above.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/application-required-extensions.ts` | Add | Type, the six states, parser and its error |
| `…/src/manifests.ts`, `…/src/index.ts` | Modify | Optional key; export |
| `autobyteus-application-devkit/src/validation/application-root-validator.ts` | Modify | Known key; parser call with a diagnostic at `requiredExtensions` |
| `autobyteus-application-frontend-sdk/src/application-required-extensions-client.ts` | Add | Read and check the route's answer |
| `…/src/{application-page-base-urls,application-client-transport,application-client,create-application-backend-mount-transport,index}.ts` | Modify | URL, transport method, `requiredExtensions.list()`, exports |
| `autobyteus-server-ts/src/application-bundles/{utils/application-manifest,domain/models,providers/file-application-bundle-provider}.ts` | Modify | Parse and carry the list |
| `autobyteus-server-ts/src/application-platform/required-extensions/application-required-extension-service.ts` | Add | The service, `ApplicationExtensionsHost`, the state rule |
| `autobyteus-server-ts/src/application-platform/runtime/{build-application-platform-runtime,application-platform-runtime-contracts}.ts` | Modify | Build it; `rest.requiredExtensions` |
| `autobyteus-server-ts/src/compositions/{build-studio-server,studio-application-services,build-standalone-application-server}.ts`, `standalone-application-host/start-standalone-application-host.ts` | Modify | Hand over the host's extensions and the contract |
| `autobyteus-server-ts/src/extensions/domain/{extension-item,voice-input-availability}.ts` | Modify | `isExtensionReady` |
| `autobyteus-server-ts/src/api/rest/application-required-extensions.ts` | Add | One sender, the host route and the page route's registration |
| `autobyteus-server-ts/src/api/rest/{index,application-pages}.ts`, `standalone-application-host/api/register-standalone-application-rest.ts` | Modify | Register them |
| `autobyteus-server-ts/src/api/security/phone-permissions.ts` | Modify | The two Studio routes |
| `autobyteus-web/composables/useApplicationRequiredExtensions.ts` | Add | Read, Check again, a late answer for another application is dropped |
| `autobyteus-web/utils/application/applicationRequiredExtensionsNotice.ts` | Add | Words, names in the shown language, links |
| `autobyteus-web/components/applications/setup/ApplicationRequiredExtensionsNotice.vue` | Add | The notice; props `applicationId`, `appName`, `nodeName: string \| null` (`null` = this computer), `linksToSettings: boolean` |
| `autobyteus-web/components/applications/ApplicationLaunchSetupPanel.vue`, `components/mobile/applications/MobileApplicationConfigure.vue` | Modify | The notice first, outside the loading and error branches. Panel: `linksToSettings` true, `nodeName` = the window's node name when `!isEmbeddedWindow`, else `null`. Phone: its `nodeName`, `linksToSettings` false |
| `autobyteus-web/utils/autobyteusUpdateLink.ts`; `pages/applications/index.vue` | Add; Modify | `/settings?section=updates` in this computer's window, else `/nodes`; the page's `updateAutoByteus` uses it |
| `autobyteus-web/components/settings/ExtensionsManager.vue` | Modify | DS-003 |
| `autobyteus-web/utils/joinNames.ts` | Rename from `utils/application/applicationNameList.ts` | `joinNames`; callers `ApplicationCardMenu.vue`, `ApplicationRemoveDialog.vue` |
| `autobyteus-web/localization/messages/{en,zh-CN}/applications.ts` | Modify | Texts below |
| `applications/computer-desk/{application.json,src/frontend/app.ts,README.md}` | Modify | Declares `computer-engine`; reads the list when the user presses Send in "Ask the agent" and says there when it is not ready, instead of asking the agent |
| `docs/custom-application-development.md`, `autobyteus-server-ts/docs/modules/{applications,extensions}.md`, `autobyteus-server-ts/docs/design/node_access_model.md`, `autobyteus-server-ts/docs/features/remote_access.md`, `autobyteus-web/docs/{applications,settings}.md`, contracts, frontend SDK and devkit READMEs, `GLOSSARY.md` | Modify | The contract (developer document: read the list when the part is used, not once at the page's start, because an open application's page stays while the user is in Settings), the routes and their scenario (phone and page), the notice, the term |
| Launch configuration view, `applicationSetupGate.ts`, `ApplicationShell.vue`, `ExtensionCard.vue`, `ComputerEngineRole` | Keep | — |

Folder boundary check: clear, no mixed layers.

## Legacy Removal Policy (Mandatory)

- Compatibility wrappers, dual paths or fallbacks: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `utils/application/applicationNameList.ts` `joinApplicationNames` | It joins any names | `utils/joinNames.ts` `joinNames` |
| The rule's copy in `isVoiceInputAvailable` | One owner | `isExtensionReady` |

## Backward-Compatibility Rejection Log (Mandatory)

| Mechanism | Why Considered | Decision |
| --- | --- | --- |
| Old AutoByteus ignores the unknown key | An application with it could still run there | Rejected: the package format is a clean cut (DESIGN.md rule 9); the minimum version covers it |
| Fallback in the web for a node without the route | A desktop window may show an older node | N/A: a failed read shows nothing (REQ-006), no special case |

## Concrete Examples / Shape Guidance

Texts (English; `{{extensions}}` = the names joined in the shown language; Chinese in the same meaning):

| `state` | Sentence: this computer | Sentence: `nodeName` given | Link (`linksToSettings`) | Without links |
| --- | --- | --- | --- | --- |
| `notInstalled` | {{extension}} isn't installed on this computer. | {{extension}} isn't installed on {{node}}. | Install it in Settings → Extensions | Install it there in Settings → Extensions. |
| `off` | {{extension}} is turned off. | {{extension}} is turned off on {{node}}. | Turn it on in Settings → Extensions | Turn it on there in Settings → Extensions. |
| `notReady` | {{extension}} isn't ready yet. | {{extension}} isn't ready yet on {{node}}. | See it in Settings → Extensions | — |
| `needsNewerAutoByteus` | {{extension}} needs a newer AutoByteus. | {{extension}} needs a newer AutoByteus on {{node}}. | Update AutoByteus | Update AutoByteus there first. |
| `notAvailable` | {{extension}} isn't available on this computer. | {{extension}} isn't available on {{node}}. | — | — |

Title "{{app}} needs {{extensions}}", last line "You can still use the rest of {{app}}." everywhere.

The link is `/settings?section=extensions&extension=<id>` (encoded); for `needsNewerAutoByteus` it is `autobyteusUpdateLink`. Check again is hidden only when every line is `notAvailable`. The rule for each state:

```ts
const stateOf = (item: ExtensionItem | undefined, list: ExtensionList): ApplicationRequiredExtensionState => {
  if (!item) return list.catalog === "verified" ? "notAvailable" : "notInstalled";
  if (item.state === "notAvailableHere") return item.notAvailableReason === "newerAutoByteus" ? "needsNewerAutoByteus" : "notAvailable";
  if (item.state === "notInstalled") return "notInstalled";
  if (item.state === "installed" && !item.enabled) return "off";
  return isExtensionReady(item) ? "ready" : "notReady";
};
```

In the application's page:

```ts
const missing = (await applicationClient.requiredExtensions.list()).filter((extension) => extension.state !== "ready");
```

Avoided: a field in the launch configuration view; an issue kind in the readiness notice; `extensions?:` left out by the standalone host.

## Change / Refactor Sequence

1. Contracts (type, parser) and devkit. 2. Server: bundle field, `isExtensionReady`, service, composition, routes, permissions. 3. Frontend SDK. 4. Web: notice, texts, settings link, `joinNames`. 5. Sample and documents. The contracts package is built before the server and web tests read it.

## Key Tradeoffs

- Two Studio routes for one answer: Studio's screens have no page token and a page may use only its own path. The code is one sender over one service.
- The page API is part of this ticket although the notice alone would satisfy the user's sentence: without it an application that stays usable cannot say at its button why a part does not work yet.

## Risks

- The six states are public in the SDK: adding one later changes what pages must handle. They follow the item's own complete list of states and reasons.
- `list()` asks every installed extension for its status (RISK-001): delays the notice only.
- Release order: an AutoByteus beta first, then the SDK packages (contracts, frontend SDK, devkit changed; all four share one version).

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Fixed | An id pattern copied the extension's rule and found no typo: dropped (DEC-005) |
| UC-002: not installed → Settings → install → back | Fixed | The link did nothing for a not installed extension: DS-003 |
| UC-002: off | Pass | Shared folders are not on the page while the engine is off, so the card comes into view |
| UC-002: installed, but another extension than Computer Engine wanted | Fixed | The page would scroll to Computer Engine's Shared folders: only for that extension now |
| UC-002: offline at first start; older node; failed read | Pass | Id as name; no notice |
| UC-002, UC-005, UC-006: the catalog's version needs a newer AutoByteus | Fixed (AR-001) | It said "isn't available": own state, words and link |
| UC-002, UC-004: desktop window of another node | Fixed (AR-002) | `nodeName` decided words and links together: two props |
| UC-006: the page read at its start, user installs, comes back | Fixed | Documents and sample read when the part is used |
| UC-003 | Pass | No path reads extensions |
| UC-004 | Fixed | "You can still enter" is wrong inside the application: "You can still use the rest of {{app}}" |
| UC-005 | Pass | Both routes on the phone list; no link |
| UC-006: none declared, standalone, phone page | Fixed | A missing collaborator would have told the hosts apart: a named host kind |
| UC-007: launch while an extension is updated | Pass | Launch code never asks |
| UC-008 | Pass | Installed: unchanged; Windows' own card keeps its Shared folders |
| Overlaps, dependencies, inventory, removals | Pass | — |

## Guidance For Implementation

- Reproduction to start from: `None`; the state probe is a ready base for the service's test.
- Keep the changes free of any private application's name; the sample is Computer Desk.
- Rendered check: the notice in both languages, page, in-application panel, phone width and a window of a second node; the settings link with the wanted card below the first screen; the way back (ASM-001).
