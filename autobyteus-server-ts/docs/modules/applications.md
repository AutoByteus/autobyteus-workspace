# Applications

## Scope

Discovers self-contained application bundles, validates both the bundle UI contract and the bundle-owned backend contract, exposes transport-neutral catalog metadata plus bundled execution resources, and serves bundle-owned `ui/` assets for the generic frontend Applications host.

Application-owned runtime orchestration, backend transport, worker lifecycle, and storage ownership are documented separately in [`application_orchestration.md`](./application_orchestration.md), [`application_backend_api_gateway.md`](./application_backend_api_gateway.md), [`application_engine.md`](./application_engine.md), and [`application_storage.md`](./application_storage.md). Applications are always on: there is no switch for the module (autobyteus-774; `ENABLE_APPLICATIONS` is a retired setting).

## TS Source

- `src/application-bundles`
- `src/application-agent-tools`
- `src/application-orchestration/services/application-catalog-transition-service.ts`
- `src/api/graphql/types/application.ts`
- `src/api/rest/application-bundles.ts`

## Main Service

- `src/application-bundles/services/application-bundle-service.ts`
- `src/application-bundles/providers/file-application-bundle-provider.ts`
- `src/application-bundles/utils/application-manifest.ts`
- `src/application-bundles/utils/application-backend-manifest.ts`

## Bundle Contract

Each application bundle lives under `applications/<application-id>/` and must satisfy both a frontend bundle manifest and a backend bundle manifest.

### `application.json`

- `manifestVersion` must be `"5"`.
- `id` must match the bundle folder name.
- `ui.entryHtml` is required and must point to a file under `ui/`.
- `ui.frontendSdkContractVersion` must be `"7"`.
- `icon` is optional and must also stay under `ui/`.
- `backend.bundleManifest` is required and must point to a file under `backend/`.
- `agentTools[]` is optional and declares import-safe application-owned tool
  names, descriptions, and portable object input schemas. It does not load
  handler code during discovery or grant a tool to an unconfigured run.
- `configurationFields[]` is optional and declares the application's own
  settings (`text`, `number`, `boolean`, `choice`, `multiChoice`, `secret`;
  a secret cannot carry a default). Parsing and value validation live in
  `@autobyteus/application-sdk-contracts` (`parseApplicationConfigurationFields`,
  `validateApplicationConfigurationValue`), used by this module, the devkit
  validator and the web setup form; the server's result is authoritative. An
  invalid declaration quarantines the application with a diagnostic naming the
  field. The parsed list is `ApplicationBundle.configurationFields`; the
  catalog entry and GraphQL `Application` type do not carry it.
- `translations` is optional: the name and description by language tag
  (`parseApplicationTranslations` in the contracts package, used here and by the
  devkit validator). Wrong translations quarantine the application. The parsed
  object is `ApplicationBundle.translations` and goes out as `translations`
  (`null` without any) on the GraphQL types `Application` and
  `UnavailableApplication`; a refused application whose translations are the
  reason has `null`. The server sends both names and chooses none: the web shows
  the one of its language. The server's own sentences, records that keep an
  application's name, and the page's start data use the manifest's `name`.
- `requiredExtensions[]` is optional and names the extensions the application
  needs, by id, each once (`parseApplicationRequiredExtensions` in the contracts
  package, used here and by the devkit validator). An invalid list quarantines
  the application. The parsed list is `ApplicationBundle.requiredExtensions`;
  like `configurationFields` it is not on the catalog entry or the GraphQL type.
  See [Required Extensions](#required-extensions).

There is no longer a bundle-level `runtimeTarget`. Instead, bundle-owned agents and teams are discovered from `agents/` and `agent-teams/` and kept on the node's catalog entry as `bundleResources[]`, which only the node's own services read. Applications may also declare `executionResourceSlots[]` in `application.json` to describe the app-consumable execution resources that the host setup flow must configure before entry. The generic Applications host does not auto-launch any one of them.

### Backend bundle manifest (`backend.bundleManifest`)

- `contractVersion` must be `"1"`.
- `entryModule` must stay under `backend/` and currently must be a prebuilt self-contained ESM module.
- `moduleFormat` must be `"esm"`.
- `distribution` must be `"self-contained"`.
- `targetRuntime.engine` must be `"node"` and `targetRuntime.semver` declares the supported Node range.
- `sdkCompatibility.backendDefinitionContractVersion` must be `"7"`; unsupported bundles are rejected during discovery.
- `sdkCompatibility.frontendSdkContractVersion` must be `"7"`.
- `supportedExposures` is the sole seven-flag exposure authority (`queries`, `commands`, `routes`, `graphql`, `notifications`, `eventHandlers`, `webSockets`).
- The loaded backend definition must use contract version `"7"`; its
  `agentToolHandlers` names must match the manifest declarations exactly, and
  `webSocketRoutes` are admitted only when `webSockets` is enabled.
- `migrationsDir` and `assetsDir` are optional, but when present they must also stay under `backend/`.

The platform does not install app dependencies or run app builds at import/start time. Imported application backends must ship the needed `backend/dist/**` artifacts inside the bundle.

## Install from this computer

The devkit sends one `application-install {"folder":"/absolute/package/root"}` line
on the node's local control socket (NA-5). The node links the folder or reloads its
existing package, found by the folder's path. It does not ask the Applications page's
Replace question, and it refuses a folder without `applications/`, changing nothing
(see *Installing a folder again* below). No credential is issued. An archive is not accepted. The JSON answer
has `state` (`installed` or `reloaded`) and `problem`: null when usable, otherwise the
catalog diagnostic or the blocked application's reason. The folder is live; a corrected
build can be recovered by any package reload, including Reload on the Applications page.
Before readiness the answer is `error: STARTING`; a refusal gives `error: REFUSED` and
the reason in `message`. The devkit treats `UNKNOWN_REQUEST` as an older AutoByteus.

## External Authoring Flow

New external custom applications should use the repo-level
[`custom application development guide`](../../../docs/custom-application-development.md)
and the `@autobyteus/application-devkit` CLI instead of copying the older
repo-local sample layout. That flow keeps editable source under `src/**` and
generates the importable package under `dist/importable-package/applications/<application-id>/`.
The generated package still uses this module's production bundle contract:
`application.json`, runtime `ui/` assets, and runtime `backend/` bundle files
inside each `applications/<application-id>/` package root.

### Handler errors and their stacks (autobyteus-810)

A backend error reaches the caller as its message only. Its stack goes to the application's
`logs/worker.stderr.log`, with secrets redacted, and, when the app runs in the standalone host (`autobyteus-app dev`
or `start`), to that terminal too. `dev` builds with inline source maps, so the stack names the `.ts` file and line;
a package built by `pack` or `release` has no maps unless packed with `--source-maps`. In Studio (`dev --host studio`
and installed applications) the stack is in the worker log only. Details: [Application Engine](./application_engine.md#operational-artifacts).

### The devkit runs this server as its engine

The published devkit contains no server code. For `validate` (standalone check),
`dev`, `start` and `config` it starts the AutoByteus installation's executable in Node mode
(`ELECTRON_RUN_AS_NODE=1`) as a separate process, loads `resources/server/dist/index.js`
and calls three of this package's exports: `validateStandaloneApplicationPackage`,
`startStandaloneApplicationHost` and `configureStandaloneApplication` (`src/index.ts`). Because a devkit from npm meets whatever
AutoByteus a developer has installed, these three exports, their inputs and results, the
`resources/server` location and the version in `resources/app.asar/package.json` are a
contract kept stable across versions: they grow only by optional fields, and a deliberate
break needs a new major devkit version with a raised minimum AutoByteus version
([DESIGN.md](../../../DESIGN.md) rule 9, third exception; guide:
[Choose the AutoByteus installation](../../../docs/custom-application-development.md#choose-the-autobyteus-installation)).
The package format itself (manifest, backend bundle and SDK contract versions) is not part of
that exception.

#### `configureStandaloneApplication`

The normative text of the frozen `configure` contract (autobyteus-39 SR-007, SR-008). The server
(`src/standalone-application-host/standalone-application-configuration.ts`) and the devkit
(`src/engine/engine-protocol.ts`) each declare these shapes themselves, because the devkit does not depend on the
server; the devkit's `test:engine-config` run against a built server proves they agree. Only these fields are frozen:
the manifest declarations, the SDK's `ApplicationConfigurationChange` / `ApplicationConfigurationView` and the Studio
REST view behind them stay a clean cut, and the export translates between them.

```ts
configureStandaloneApplication(input: {
  packageRoot: string;
  localApplicationId: string;
  appDataDir: string;
  changes: StandaloneConfigurationChange[]; // empty: only read
}): Promise<StandaloneConfigurationResult>;

type StandaloneConfigurationChange =
  | { key: string; action: "SET_VALUE"; value: string | number | boolean | string[] }
  | { key: string; action: "SET_SECRET"; secret: string }
  | { key: string; action: "CLEAR" };

type StandaloneConfigurationResult = {
  fields: Array<{
    key: string;
    kind: string;              // open word; today text | number | boolean | choice | multiChoice | secret
    required: boolean;
    value: string | number | boolean | string[] | null; // a non-secret field's effective value; null for none and for every secret field
    valueSource: string | null; // open word; today SAVED | DEFAULT | NONE; null for a secret field
    secretState: string | null; // open word; today SET | NOT_SET | UNAVAILABLE; null for a non-secret field
    issue: string | null;       // a value-free message built from the declaration
  }>;
  ready: boolean;
  issues: Array<{ fieldKey: string; message: string }>;
};
```

- **What one call does.** It checks every change's action, validates the package and derives the application ID as
  the host does, opens the data dir (Part 1, Part 2, Prisma, the vault), reads (`changes` empty) or saves the changes
  in one save, closes the data dir and returns the result. A field is a secret field when its `secretState` is not null.
- **Engine rule for changes.** Before anything is opened or written, the export checks every change's `action`. An
  action it does not know refuses the whole call with `This AutoByteus does not support the configuration change
  '<action>'. Update AutoByteus.`, and nothing is written. Unknown extra properties of a change are ignored.
- **Errors are value-free.** The package check's own messages (as `validateStandaloneApplicationPackage` throws them);
  the declaration-based change messages, one `<key>: <message>` line per issue; the unsupported-action line; the
  vault's read-only and unavailable messages; the busy line; for anything else `The application configuration could
  not be read or saved (<error name>).` So the devkit runner's `failed` message never carries a value.
- **Reader rule (the devkit's).** A word the devkit does not know (`kind`, `valueSource`, `secretState`) is printed as
  given, never mapped to another state and never a failure. Unknown extra properties are ignored, and a missing
  optional property is shown as `(none)`. The devkit maps only the words it knows: `SET`, `NOT_SET` and `UNAVAILABLE`
  become `Set`, `Not set` and `Vault unavailable`; `SAVED` becomes `= <value>`, `DEFAULT` becomes
  `= <value> (default)` and `NONE` becomes `(none)`; any other source word becomes `= <value> (<word>)`, or `(none)`
  when the value is null.
- **Typing a value.** `config set <key> <value>` types the value by the kind the field declares in the package's
  `application.json` (number, `true`/`false`, a comma-separated multi-choice). Text that is not of the kind's form,
  and a kind the devkit does not know, is sent as text, and the engine's validator decides.
- **Capability.** An engine without the export cannot configure: the runner reports it (`canConfigure` in its `engine`
  event) and `config` refuses with `This AutoByteus cannot configure standalone applications. Update AutoByteus.`
  before it asks for a secret; the runner checks again at `run`.
- **The secret's path.** Hidden prompt or stdin in the devkit, then the runner's private IPC channel, then this export,
  then the vault: never argv, environment, a file or output.

Examples. What crosses for `list`:

```json
{ "fields": [
    { "key": "searchRegion", "kind": "choice", "required": true, "value": "us", "valueSource": "DEFAULT", "secretState": null, "issue": null },
    { "key": "maxResults", "kind": "number", "required": false, "value": null, "valueSource": "NONE", "secretState": null, "issue": null },
    { "key": "serpApiKey", "kind": "secret", "required": false, "value": null, "valueSource": null, "secretState": "NOT_SET", "issue": null } ],
  "ready": true, "issues": [] }
```

A newer engine with an unknown member and an unknown word:

```json
{ "fields": [ { "key": "crmToken", "kind": "oauthToken", "required": true, "value": null, "valueSource": null, "secretState": "EXPIRED", "issue": "CRM token must be connected again.", "connectedAt": "2027-02-01" } ],
  "ready": false, "issues": [ { "fieldKey": "crmToken", "message": "CRM token must be connected again." } ] }
```

The devkit prints `crmToken  oauthToken, required  EXPIRED  CRM token must be connected again.` and then
`Not ready: 1 issue(s)`. It ignores `connectedAt` and exits 0 for `list`.

## Current Authoring Samples

The current in-repo teaching/sample applications live only under the shared repo-root `applications/` container:

- `../../../applications/brief-studio/`
- `../../../applications/socratic-math-teacher/`

Important paths:

- Brief Studio authoring source:
  - `../../../applications/brief-studio/`
- Brief Studio generated importable package:
  - `../../../applications/brief-studio/dist/importable-package/`
- Socratic Math Teacher authoring source:
  - `../../../applications/socratic-math-teacher/`
- Socratic Math Teacher generated importable package:
  - `../../../applications/socratic-math-teacher/dist/importable-package/`

These are authoring/sample roots, not current shipped built-ins. Future built-in applications should only appear through an explicit promotion/packaging decision, not by maintaining parallel editable source trees. Repo-local discovery uses the direct child roots under `applications/` and ignores nested packaging mirrors unless those packaging roots are explicitly provisioned/imported as separate package sources.

## Discovery And Catalog Notes

- Repo-local applications and imported package applications use the same bundle-discovery path.
- Discovery walks the managed built-in package root plus registered additional package roots and produces one catalog entry per valid bundle.
- Built-in applications are materialized from the server-owned bundled payload under `autobyteus-server-ts/application-packages/platform/applications/` into `<app-data-dir>/application-packages/platform/applications/`; that managed root is the authoritative built-in package identity for discovery and settings, even when the current built-in application set is intentionally empty.
- Repo-root `applications/` remains authoring-only and is not an implicit built-in materialization source.
- The bundled resource root is a read-only materialization source and debug detail, not a user-imported package root.
- If the same physical applications root is also presented as an additional package root, discovery skips the duplicate additional-root entry instead of minting a competing package identity.
- The protected managed built-in applications root and the bundled source root are not valid user-configured additional package roots.
- Bundle validation checks UI asset paths, backend manifest integrity, and application-owned team integrity including nested `agent-teams/<team-id>/agents/*` members before a bundle reaches the catalog.
- Application-tool declaration parsing is strict and import-safe. Every name
  registered by a platform/static Agent Tools MCP adapter is reserved from
  applications, including adapters unavailable on the current host, **except**
  `request_user_action`. Application agents get neither that platform tool nor its instructions, even if selected;
  an application may supply its own tool of that name. Other collisions
  quarantine the application rather than shadowing a platform tool.
- GraphQL exposes the transport-neutral icon asset path (`iconAssetPath`), not a host-usable absolute URL, and no launch-time runtime state. What a bundle contains (`bundleResources[]`, `executionResourceSlots[]`) stays on the node.
- An application's page is not in the catalog: Studio asks `GET /rest/applications/:applicationId/page` for its page path and entry file (`{ pagePath, entryAssetPath }`), and the node serves the page under `/rest/application-pages/<applicationId>/<pageToken>/assets/*` with the application page sandbox policy (autobyteus-39; [Node Access Model, Application pages](../design/node_access_model.md#application-pages)). `/rest/application-bundles/:applicationId/assets/*` stays for catalog icons and sends the same policy. Both send `Referrer-Policy: no-referrer`. A paired phone gets its phone page pass in the page path instead of the token (autobyteus-781; [Node Access Model, Application pages](../design/node_access_model.md#application-pages)).
- The catalog does not carry the agents and teams an application uses; the setup view (`GET …/execution-resource-configurations`) names each with `resourceName` (autobyteus-774).
- Backend exposures are not surfaced as raw public URLs in the catalog; they stay behind the platform-owned backend API gateway and iframe bootstrap transport. The standard application-bound agent connection is a separate direct host capability and does not traverse that gateway or the application worker.
- The standard application-agent target is logical and binding-owned: `{ bindingId, memberAddress: null }` selects the bound Agent or Team root, while a canonical rooted member address selects one configured Team member. Packages and SDKs never use a physical run ID as the public selector; orchestration authorization performs the sole translation to exact runtime identities.
- Bundles may expose zero or more bundled execution resources. Application backends can also choose shared agents/teams later through `context.agentResources`.
- Discovery now produces a diagnostic-aware catalog snapshot: valid bundles remain visible while invalid bundles are quarantined with per-application diagnostics instead of aborting the whole catalog refresh.
- App-scoped reload/reentry can repair one quarantined application and return it to service without restarting unrelated applications. Re-entry preserves `REENTERING` until binding recovery finishes, then returns the app to `ACTIVE` with the worker still stopped (a crashed worker is reset to stopped too), then resumes pending-event dispatch; the next `ensure-ready`, application tool call or pending event boots a fresh worker. An application with a definition error after a catalog change (a package-scope launch issue, or a failed definition check such as a missing definition, an unregistered tool or a missing skill) is quarantined with its readiness diagnostics (`Application setup is required: …`), as at startup. A saved run setting that no longer works does not quarantine: the application stays `ACTIVE`, its setup is read and saved, and its launches are refused (409 `APPLICATION_SETUP_REQUIRED`) until it is saved again or reset. No agent runtime is asked about an application in AutoByteus (autobyteus-68): a runtime that is not signed in or not installed, a missing key or a model that is no longer offered is reported by the agent's own start or message, as for every other agent. The standalone host still checks these at startup and fails on any setup issue. See [`application_orchestration.md`](./application_orchestration.md).
- When a package is removed or temporarily undiscoverable but platform state still exists, persisted-known reconciliation keeps the real canonical `applicationId` under `QUARANTINED` ownership instead of dropping admission ownership or falling back to the hashed storage-key identity.

## Required Extensions

`src/application-platform/required-extensions/` owns what an application's `requiredExtensions` are on this host
(autobyteus-72). `ApplicationRequiredExtensionService.list(applicationId)` answers in declared order, `[]` without
asking anything when none is declared. Studio's composition gives it the node's `ExtensionManager`: it reads the list in
memory and fetches the catalog once more only when a declared id is not in it. A standalone host has no extensions, so
every one is `notAvailable`. The state rule is one function there; what "ready" means is `isExtensionReady`
(`src/extensions/domain/extension-item.ts`).

It only informs. No launch, run, readiness or configuration view asks it
(`tests/architecture/others/application-required-extensions-dependency-rules.test.ts`).

| Route | For |
| --- | --- |
| `GET /rest/applications/:applicationId/required-extensions` | Studio's screens (owner and phone) |
| `GET /rest/application-pages/:applicationId/:pageToken/required-extensions` | the application's page (owner page token or a phone's page pass) |
| `GET /_autobyteus/required-extensions` | the page on a standalone host |

Each answers `200 { requiredExtensions }`, or the application routes' error.

## Application Configuration

`src/application-platform/configuration/` owns an application's own configuration (autobyteus-37):

- `ApplicationConfigurationService` is the one owner. It takes the declarations from
  `ApplicationBundleService`, builds the value-free **view** (declaration + state per field, and `readiness`:
  `REQUIRED_MISSING`, `INVALID_VALUE`, `SECRET_NOT_SET`, `SECRET_UNAVAILABLE`), applies a save (validates every change
  against the *current* declaration before writing anything; saves new secrets to the vault first; writes all rows in one
  transaction; then removes the replaced or cleared entries), serves the backend (`readForBackend`,
  `resolveSecretForBackend`) and removes the secrets of gone applications. The application ID is always the host's.
- `ApplicationConfigurationValueStore` keeps one row per saved field in the application's `platform.sqlite`
  (`__autobyteus_application_configuration_values`: `field_key`, `value_json` or `vault_secret_id`, exactly one of the
  two). It validates nothing. A row for a field that is no longer declared, or of another kind, is ignored.
- `ApplicationConfigurationSecrets` is the only code that uses the vault consumer `applicationConfiguration`
  ([Secret Management](./secret_management.md)): a new `app-config.<uuid>` reference per saved secret, state
  (`SET` / `NOT_SET` / `UNAVAILABLE`), resolution and value-free removal.
- Studio REST: `GET` and `PUT /rest/applications/:applicationId/configuration`
  (`src/api/rest/application-configuration.ts`). The view never contains a secret value; a `PUT` body carries
  `changes[]` (`SET_VALUE`, `SET_SECRET`, `CLEAR`); a refused change is `400` with the field issues, a vault that cannot
  take the secret is `409` (`VAULT_READ_ONLY`, `VAULT_UNAVAILABLE`). The setup gate on the web side reads `readiness`.
  A paired phone's `PUT` goes to `saveNonSecretChanges` (autobyteus-781): a `SET_SECRET`, or a `CLEAR` of a secret
  field, refuses the whole save with `403` `{ code: "APPLICATION_SECRET_OWNER_ONLY", message }` and nothing is saved;
  keys are set on the computer.
- Backend: the worker capability `configuration` (`read`, `resolveSecret`), see [Application Engine](./application_engine.md).
- Defaults are never stored: they come from the current declaration. After a package update an invalid saved value blocks
  entry until corrected and the backend sees `null` for it; a secret whose field is no longer declared cannot be resolved.
- Secrets of gone applications (autobyteus-39; their link trust goes with them, [Outside Links](#outside-links-autobyteus-749)): after every committed catalog transition (package import, reload or
  removal, and a single-application reload) whose readiness has succeeded, `ApplicationCatalogTransitionService` passes
  the plan's `goneApplicationIds` to `removeSecretsOfGoneApplications`, which removes every vault entry the application's
  secret rows reference and deletes those rows (through the `withExisting…` platform-state methods: the application has
  left the catalog). Value rows stay with the application's other platform state. A vault that cannot be reached does not
  fail the transition: the entry is logged value-free and stays unreferenced.
  - **Gone versus invalid.** `buildApplicationCatalogTransitionPlan` names an application gone when it was in the slice
    before (valid, or invalid with a catalog diagnostic) and the candidate has it neither as a valid application nor as a
    diagnostic. An application's folder whose `application.json` is missing or unreadable as a whole counts as gone, while
    the package folder it lay in can be read; a present but invalid manifest counts as invalid, and an invalid application
    keeps its secrets (they read `Set` again once it is fixed).
  - **A package folder that cannot be read** (autobyteus-162: gone, not allowed to be read, or without `applications/`)
    is not read as a package without applications. Both reloads ask `ApplicationBundleService.requirePackageFolder` first
    and are refused with a text that names the folder, before anything is stopped or changed, so its applications are not
    gone and work again when the folder is back. A removal does not ask: it works without the folder, and besides the
    catalog's applications of the package it counts those the node has stored, since a node started without the folder
    lists none of them.
  - **Rollback removes nothing.** The clean-up runs only after the forward commit: in a package transition after the
    `try` (never on the restoring commit's plan), in a single-application reload directly after its commit. A failure
    before the commit (staging throws) or after it (readiness fails) rolls back and removes no secret.
- Standalone: `configureStandaloneApplication` (`src/standalone-application-host/standalone-application-configuration.ts`,
  the frozen contract above) composes the same service for the operator command `autobyteus-app config`, in the devkit's
  engine process: it validates the package and derives the application ID as the host does, opens the standalone data
  dir with the host's own parts (`standalone-data-dir.ts`: Part 1 `loadStandaloneDataDirConfig`, Part 2
  `migrateStandaloneDatabase`, then Prisma and the same vault), and builds no platform runtime. A running host reads the
  rows and entries it writes on its next read. The host and the command share the data dir's database (and so its
  vault) when they run with the same `APP_ENV`, which names that database.
  Every application storage database is opened through `openApplicationDatabase`
  (`src/application-storage/utils/open-application-database.ts`), host and command alike, which waits up to
  `APPLICATION_DATABASE_BUSY_TIMEOUT_MS` (5 s, Prisma's bound for the data dir's own database) for another
  connection's lock; Node ≥ 22.16 honours that wait. An `SQLITE_BUSY` that outlasts it is the fixed, value-free
  `StandaloneDataDirBusyError`. A source guard (`tests/architecture/others/application-database-opens.test.ts`) keeps bare
  `new DatabaseSync(` out of application storage. Without configuration
  the backend sees the declared defaults and every secret `NOT_SET`; the standalone host has no entry gate.

## Package Source Presentation

- A package comes from one of four sources (`ApplicationPackageSourceKind`): `BUILT_IN` (the platform's own applications), `LOCAL_PATH` (a folder on the node a developer installs and reloads), `LISTING` (installed from the signed application listing) and `FILE` (installed from a released package file). There is no install from a repository link. See [`application_listing.md`](./application_listing.md).
- `ApplicationPackageRegistryService` owns package-root and registry-record state plus settings-facing source summaries and debug details. A registry record is one of three kinds (`LOCAL_PATH`, `LISTING`, `FILE`); a row it cannot read is skipped with `APPLICATION_PACKAGE_RECORD_NOT_READ`.
- `ApplicationPackageCommandService` owns the whole package lifecycle: folder import, listing install and update, file install and replace, reload, remove, validation, staging, managed-install cleanup, and rollback. It is the only caller of the catalog transition for packages.
- `ApplicationCatalogTransitionService` is the only live package/application
  catalog commit owner. It serializes import, update, reload, removal, and exact-app
  re-entry; closes and drains affected application-tool calls; stops affected
  workers; stages the target bundle slice and matching application-tool delta;
  commits those validated in-memory assignments together; prepares each
  current application's working folders
  (`<data>/applications/<folder name>/runtime` and `…/workspace`, through
  `ApplicationStorageLifecycleService.ensureWorkingDirectoriesPrepared`), as
  startup does, before launch readiness runs, so a runtime that is started in
  that folder (Codex: an agent's start, or the standalone host's start check)
  finds it for an application imported or reloaded while the server runs; and then reconciles, recovers, or quarantines
  only the affected applications. An `update` swaps the files of an installed listing or file package under the same
  package ID (the application keeps its identity, data and configuration) and swaps them back if the commit fails.
- **Installing a folder again** (autobyteus-162). A folder that is already an installed package's folder is not imported a
  second time. Without `replace` the command answers `APPLICATION_ALREADY_INSTALLED` with the package's ID and name and
  changes nothing. With it, the package is taken from its folder again, by the same transition as Reload, so the package
  ID, the data, the settings and the keys stay. The folder's applications are validated first: a broken one refuses the
  replacement, and the installed application stays. A failed first install removes only what it added itself.
- **Replacing a running application stops it first** (autobyteus-87). Before an `update` or `reload` is prepared, each
  application of the package that is running (or whose last Stop did not finish) is stopped exactly as the user's Stop
  does (`ApplicationRunControlService.stopBeforeReplacement`): its worker, its agents and teams. A stop that fails
  refuses the change with its reason and nothing is replaced. The application then stays stopped until the user enters
  it, also when the install fails and the old files are put back; a folder's Reload has no old files to put back, so the
  application is then unavailable with the reason. An application that was not running is not stopped or marked, and its
  open conversations are taken up on the new version (see
  [Application Orchestration](./application_orchestration.md#continuing-a-binding-reopen-and-idle-shutdown-autobyteus-789)).
- Every operation that installs, updates, reloads or removes a package is an owner action (none of them is on the phone list, `phone-permissions.ts`): installing runs code on the node.
- Default list rows hide empty platform-owned built-in packages, show non-empty built-ins as `Platform Applications`, and keep raw internal built-in paths behind explicit details.
- Linked local package rows may show the user-chosen root path directly; `LISTING` rows are named by the listing, `FILE` rows by the application and the file name; the managed folders AutoByteus owns for them (`<data>/application-packages/{listing,file}/…`) stay in details/debug-only surfaces.

## Always On

- The Applications module is always available (autobyteus-774). There is no capability query, no switch and no
  `ENABLE_APPLICATIONS` setting: it is retired (`retiredSettingNames`), an existing `.env` line is removed at start
  and never read, and a write of it is refused.

## Runtime Handoff

- The applications module owns discovery, validation, catalog metadata, app-scoped availability diagnostics, and asset serving only; it does not own live run bindings, event journals, backend request handling, worker lifecycle, or per-app storage.
- After a catalog entry is selected, the generic host loads the application's saved launch setup for declared `executionResourceSlots[]`, blocks entry until the package and every saved choice are valid and its required settings are filled in (no agent runtime is asked), and only then ensures the application backend is ready and boots the iframe.
- If the application backend later wants runtime work, it calls the named `context.agentExecution`, `context.agentResources`, or `context.publishedArtifacts` capability through the application-orchestration boundary.
- Selected application-owned tool names are resolved against the exact
  application's immutable declaration snapshot. Claude/Codex receive those
  routes through their scoped Agent Tools MCP descriptor; AutoByteus-native
  runs receive bound local projections over the same authorization, validation,
  worker, and result capability. The catalog never enters the process-global
  tool registry or the General run execution profile.
- Bundles therefore remain the durable package/distribution boundary, while orchestration, backend transport, engine startup, and storage state have separate authoritative owners.

## Running, Stopping And The Runs An Application Starts (autobyteus-732)

An entered application keeps running until the user stops it. The node keeps these records (the letters are the
design's):

| Record | Where | Owner | What it says |
| --- | --- | --- | --- |
| A, folder name | `__autobyteus_application_folders` in `_global/db/orchestration.sqlite` | `ApplicationFolderStore` | where an app's folder is: `applications/<folder name>/` with `runtime/`, `workspace/` and `memory/` (its [memory home](./agent_memory.md#memory-homes-autobyteus-978)); see [Application Storage](./application_storage.md#storage-layout) |
| C, stopped by the user | `__autobyteus_user_stopped_applications` in the same database | `ApplicationStopMarks`, written only by `ApplicationRunControlService` | Stop marks it (the user's, or the one before a replacement of its package), Enter clears it; it survives a restart |
| D, how a run ended | `ended_as` (`DONE`, `STOPPED` or `FAILED`; default `DONE`) on `__autobyteus_run_bindings` (per-app `platform.sqlite`) | `ApplicationRunBindingStore`, written once at a binding's terminal transition | `FAILED` when the binding was failed at its end; else `STOPPED` when its run was still working; else `DONE`. Agent activity shows it for an ended binding |
| L, default folder | `defaultWorkspaceRootPath` in the launch configuration view (`GET …/execution-resource-configurations`) | `ApplicationLaunchConfigurationService`, from the app's storage layout | the app's own folder for its agents and teams (`<folder name>/workspace`), shown as the Default folder whether or not a custom folder is saved |

What the node exposes:

- **K' Open and K Stop**: `POST /rest/applications/:applicationId/backend/ensure-ready` and `…/backend/stop`,
  described in [Application Backend API Gateway](./application_backend_api_gateway.md#rest). A paired phone may enter
  (autobyteus-781); Stop stays the owner's. `GET …/backend/status`
  reads the state without starting anything.
- **E Agent activity**: GraphQL `applicationAgentActivity(applicationId)` (`ApplicationAgentActivityService`): one row per
  binding, newest first, `{ runId, runKind AGENT|AGENT_TEAM, name, request, status, lastActivityAt }`. Status rule:
  binding `FAILED` → `FAILED`; `TERMINATED`/`ORPHANED` → its record D (`DONE`, `STOPPED` or `FAILED`);
  `ATTACHED`/`TERMINATING` → `WORKING` while the run observer says its run works, else `DONE`. A run whose history row is
  gone keeps its row, named by the app's resource. `request` is the run's history title: the first input the app sent
  it (a launch's `initialInput` or a later `sendInput`), recorded by the application execution scope's
  `postAgentInput` / `postTeamInput` through the run service's `recordRunTitle` once the run accepts it (SR-010); the
  catalog keeps the first non-empty text. An app run from before this has none.
- **F Running applications**: WebSocket `/ws/applications/running` (`RunningApplicationsFeed`, owner windows and, since
  autobyteus-781, paired phones). On connect and on every change it sends the whole list:
  `{ type: "RUNNING_APPLICATIONS", payload: { applications: [{ applicationId, state STARTING|RUNNING|STOPPING,
  workingAgentCount, agentActivityRevision }], stoppedApplicationIds, nodeInstanceId } }`. `nodeInstanceId`
  (autobyteus-781) is made once when the node starts; a phone that sees it change knows the node restarted and closes
  its kept page (the desktop ignores it, FU-781-02). `agentActivityRevision` (autobyteus-80) changes
  when the app's Agent activity loses a row other than by a working change (a deleted binding); it starts at 0 per node
  start, and an open Agent activity list refetches on it. Engine `stopped` and `failed` are not listed; while application
  storage is held (the folder migration not terminal) the list is empty. A window closes an app's kept page only when
  the app is in `stoppedApplicationIds`.
- **G and H Owners**: the run history's agent runs, team runs and workspace groups carry `application { applicationId
  name }` (`ApplicationRunOwners`): a run through the run lookup, which keeps an app's runs while their binding record
  exists; a folder through record A by its `<appData>/applications/<folder name>/` prefix. A removed application owns
  nothing: its runs and folders become ordinary.
- **I Show application runs**: server setting `AUTOBYTEUS_SHOW_APPLICATION_RUNS` (`true`/`false`, absent is off, read on
  each use). Off: the run list and Workspaces leave out installed applications' runs and folders; on: they are listed,
  labelled with their app (`ApplicationRunVisibility`). Deleting a run an installed application owns is refused either
  way (`This run belongs to <app>. Delete it in <app>, or remove the application to delete its runs.`).

- **Deleting an app's run (autobyteus-80).** Only the application deletes its runs: `agentExecution.delete(bindingId)`
  removes its binding with its runs, as described in
  [Application Orchestration](./application_orchestration.md#durable-binding-and-lookup-state) under "Deleting a binding".
- **Watching an app's run (autobyteus-80).** The node runs an app's runs on its one run manager, so the studio's run
  view, team view and run status feed show an app's run live: its real status and its frames. The view is read-only:
  every command on it is refused with `RUN_OWNED_BY_APPLICATION` (see
  [Agent Streaming](./agent_streaming.md#commands-and-connection)). An app's run is outside the user's collaboration: a
  user's agent or a peer node cannot message it (it answers "not running"), and it is not in the busy-run record.

Known limit: after an upgrade, app runs that ended before it are listed in the user's run list until startup recovery
(`recoverAfterListen`) has filled the run lookup.

## Outside Links (autobyteus-749)

An application's page cannot open a window. It asks AutoByteus, whose window decides and opens
([web: Applications](../../../autobyteus-web/docs/applications.md)). The node's part is only what the user chose:

- **Record T**, `__autobyteus_application_link_trust` in `_global/db/orchestration.sqlite` (`ApplicationLinkTrustStore`):
  a row means "Don't ask again" for that application. The table is created empty; no row means "ask".
- `GET` and `PUT /rest/applications/:applicationId/link-settings` (`ApplicationLinkTrustService`), owner only:
  `{ askBeforeOpening: boolean }`. An unknown application is `404`; a `PUT` body that is not exactly that is `400`.
- **Forgetting.** After every committed catalog transition, `ApplicationCatalogTransitionService` forgets the trust of
  the plan's `goneApplicationIds`, next to their secrets: a removed package, and an update or reload that drops an
  application. A failure is logged and never fails the committed transition.

## Dual-Host Servers And Application Runtime

`buildStudioServer` and `buildStandaloneApplicationServer` are the two server
assembly roots over `ApplicationPlatformRuntime`. Studio builds one application
runtime for its process and shares that connected service set across installed
applications. Standalone builds one application runtime for its process and
selects exactly one application from the configured package.

Building `ApplicationPlatformRuntime` prepares managers, services, factories,
and lifecycle owners; it starts no new agent or team run. Its outward boundary
contains exactly four immutable projections: `lifecycle`, `rest`, `realtime`,
and `hostManagement`. Application business demand creates new execution, while
the established recovery phase may restore recorded runs after the server
listens.

- Studio combines the application catalog, setup UI, iframe host, broad Studio
  APIs, and the external `/mcp/gateway` client surface on its main server. Its
  process-owned Agent Tools host starts a separate loopback-only listener for
  `/mcp/agent-tools/:sessionId`.
- Standalone selects exactly one local application or package, validates it
  before the server listens, serves its UI at `/`, and exposes same-origin
  bootstrap plus application backend/WebSocket surfaces under
  `/_autobyteus/*`. The process-owned Agent Tools host uses a separate
  loopback-only listener; standalone does not include the Studio external
  gateway.
- Standalone does not copy Studio launch overrides or platform state. A complete
  bundle-owned package baseline is sufficient to start the same package.
- Both hosts treat package bytes as immutable input; mutable storage, logs,
  credentials, and runtime state live outside the package root.
- Each process owns one `AgentToolsMcpHost`. Every application platform runtime
  creates one private `ApplicationExecutionScope` and begins a scoped Agent
  Tools session-authority assembly before constructing its run resources. The
  authority is completed only after the concrete publication capability and
  readiness assertion exist. This keeps provider construction, run cleanup,
  and run-session deactivation explicit and graph-local without deferred binding or a
  process-global application lookup. General Process execution uses a separate
  authority/supervisor. The dedicated listener's
  `/mcp/agent-tools/:sessionId` remains distinct from Studio main-server
  `/mcp/gateway`.

Server assembly and standalone-host ownership live under
`src/compositions/build-studio-server.ts`,
`src/compositions/build-standalone-application-server.ts`,
`src/standalone-application-host`, and `src/application-platform`.

## Executable Application-Framework Boundaries

`tests/architecture/others/application-framework-boundaries.test.ts` is the executable
source of truth for the contributor-facing application-framework dependency
rules below. It parses governed TypeScript, JavaScript, and Vue `<script>` /
`<script setup>` source, resolves repository imports against the owning project,
and reports the policy ID, project profile, importer/location, dependency or
missing injection path, and the required correction. The checker is test-only;
it is not loaded by Studio or standalone startup.

| Policy | Governed source | Allowed direction | Rejected direction | Correction |
| --- | --- | --- | --- | --- |
| `AFB-001` | REST, WebSocket, standalone application APIs, and standalone bootstrap | `application-platform-runtime-contracts.ts` and exact subject inputs supplied by assembly | Runtime builder/lifecycle, stores, recovery/availability state, run/session/publication, engine/queue, or shutdown internals | Depend on the exact runtime projection or have the assembly root supply the subject input. |
| `AFB-002` | Studio GraphQL and production application presentation source | GraphQL package/query/command contracts; application SDK contracts/client and presentation-local helpers | GraphQL access to private application runtime owners; Studio presentation access to server package/bundle/runtime implementation | Use the declared GraphQL contract or an application SDK/presentation-local helper. |
| `AFB-003` | Application package and bundle owners | Their own stores, readers, commands, providers, and domain contracts | API/presentation, server assembly, standalone host, or private application runtime | Keep the dependency inside the package/bundle owner. Only `ApplicationPackageCommandService` may invoke `ApplicationCatalogTransitionService`; that transition owner coordinates catalog reconciliation without exposing runtime internals to package/bundle code. |
| `AFB-004` | Application runtime construction, application MCP session scope/manager, and publish adapter | Complete application-scoped publication/run/session-provider/team-context injection | Direct process-global/default calls or omission, `null`, `undefined`, or opaque spread of a required graph-local input | Inject the named application-scoped dependency. Genuine general-process selection belongs only in `build-studio-server.ts` or `start-standalone-application-host.ts`. |
| `AFB-005` | Maintained Brief/Socratic frontend/backend source and every valid devkit template `src` tree | Project-local source, application SDKs, Node built-ins, and libraries declared by the importer's own manifest | Server/web/Electron/standalone/devkit host internals, undeclared libraries, or local/alias paths escaping the owning project | Use local/SDK source or declare a genuine library in that project's own manifest; do not borrow another project's declaration. |

### Project and manifest resolution

Every importer belongs to one closed profile: `server`, `studio-web`,
`brief-backend`, `brief-frontend`, `socratic-backend`, `socratic-frontend`, or
`devkit-template:<name>`. Server and backend profiles use their checked-in
TypeScript configuration. Studio uses deterministic Nuxt source aliases without
loading generated `.nuxt` state. Frontend and template profiles use their
checked-in application config (`autobyteus-app.config.ts` or `.mjs`, as the
devkit accepts) and explicit JavaScript/NodeNext resolution.

AFB-005 checks `dependencies`, `devDependencies`, `peerDependencies`, and
`optionalDependencies` only in the importing application's or template's own
`package.json`. Node built-ins need no declaration. Relative, absolute, Nuxt
alias, and manifest-`imports` specifiers that should name repository source fail
as `UNRESOLVED_GOVERNED_IMPORT` when they cannot be resolved; they are never
silently skipped. Checked-in application `frontend-src/generated/**` remains
governed, while package `dist/**`, `.build/**`, and generated `.nuxt/**` do not.

### AFB-004 injection families

AFB-004 keeps four graph-sensitive construction families complete:

1. **Publication/resource identity:** run session scope, file-change relay,
   memory observer, active-run reader, artifact relay, projection, and snapshot
   stores.
2. **Run ownership/persistence:** all three backend factories, active registry,
   memory recorder, definition/run/team metadata services, identity allocator,
   and run service.
3. **Session/provider scope:** application session scope and publisher,
   AutoByteus definition service, Codex bootstrapper, Claude session
   manager/bootstrapper, and provider Agent Tools session manager. Application
   construction must supply `CodexAgentRunBackendFactory` argument 1 and
   `ClaudeAgentRunBackendFactory` arguments 0 and 1; Codex thread-manager and
   cleanup positions 0 and 2 deliberately remain process-scoped.
4. **Team/context scope:** team-definition context, mixed-team factory/manager,
   team communication and file-change services, run-history manager, identity,
   metadata, and memory inputs.

Required object inputs are inline object literals with explicit non-computed,
non-null properties; a spread does not satisfy an obligation. Required
positional inputs must be present and non-null/non-`undefined`. Reusable
constructors retain their legitimate general-process defaults, but application
construction may not select them by omission. Any genuine obligation or
exception change updates this table, the executable checker and fixtures, and
the reviewed architecture together—never a compatibility wrapper or broad
allow-list.

## Integrity Rules

- Missing `ui` assets, a missing backend bundle manifest, or a missing backend entry module make the bundle invalid.
- Application-owned teams are validated during bundle scan/import so their nested team-local members cannot escape the owning team folder and nested team refs cannot point outside the same owning application bundle.
- UI and backend manifest paths must stay inside the resolved bundle root.
- Backend paths declared from `application.json` or `backend.bundleManifest` must remain under `backend/`; UI paths must remain under `ui/`.
- Built-in and imported bundles are both treated as package-owned application sources.

## Related Docs

- [`application_orchestration.md`](./application_orchestration.md)
- [`application_backend_api_gateway.md`](./application_backend_api_gateway.md)
- [`application_engine.md`](./application_engine.md)
- [`application_storage.md`](./application_storage.md)
- `../../../autobyteus-web/docs/applications.md`
- `../../../autobyteus-web/docs/application-bundle-iframe-contract.md`
- `../../../autobyteus-application-sdk-contracts/README.md`
- `../../../autobyteus-application-frontend-sdk/README.md`
- `../../../autobyteus-application-backend-sdk/README.md`
- `../../../docs/custom-application-development.md`

## App Builder and installed applications

The catalog reports the manifest's `localApplicationId` and nullable `projectFolder` for runnable
and refused applications. Only a folder install can supply a project folder. The provider looks
for the matching application project above the installed package; the web matches that exact
folder to the workspaces of Projects on the node. No database or package setting links them.

A committed catalog change increments the node's in-memory revision. The running-applications
socket carries `installedApplicationsRevision` with `nodeInstanceId`, not another copy of the
list. Windows already showing a catalog refresh it when this pair changes. This includes
terminal installs, failed versions that appear as refused, and removals.
