# Applications Module - Frontend

## Scope

Shows Applications as a first-class top-level module, resolves whether the module is available from a backend-owned per-node runtime capability, launches the generic application shell without creating a platform-owned execution, hosts bundled application UIs inside the iframe surface, and lets each application backend own its own runtime orchestration.

## Main Files

- `pages/applications/index.vue`
- `pages/applications/[id].vue`
- `stores/applicationsCapabilityStore.ts`
- `stores/capabilities/createBoundNodeCapabilityStore.ts`
- `stores/applicationStore.ts`
- `stores/applicationHostStore.ts`
- `middleware/feature-flags.global.ts`
- `components/applications/ApplicationCard.vue`
- `components/applications/ApplicationShell.vue`
- `components/applications/ApplicationSurface.vue`
- `components/applications/ApplicationIframeHost.vue`
- `components/applications/ApplicationImmersiveControlPanel.vue`
- `components/applications/setup/ApplicationExecutionResourceSlotEditor.vue`
- `components/applications/setup/ApplicationAgentLaunchProfileEditor.vue`
- `components/applications/setup/ApplicationTeamLaunchProfileEditor.vue`
- `components/applications/setup/ApplicationWorkspaceRootSelector.vue`
- `components/applications/setup/ApplicationConfigurationSection.vue`
- `components/applications/setup/ApplicationConfigurationFieldInput.vue`
- `composables/useApplicationConfiguration.ts`
- `utils/application/applicationRestClient.ts`
- `utils/application/applicationAssetUrl.ts`
- `utils/application/applicationHostTransport.ts`
- `utils/application/applicationLaunchDescriptor.ts`
- `utils/application/applicationLaunchProfile.ts`
- `utils/application/applicationSetupGate.ts`
- `utils/teamLaunchReadinessCore.ts`
- `docs/application-bundle-iframe-contract.md`
- `../../autobyteus-application-sdk-contracts/src/application-iframe-contract.ts`

## Runtime Availability And Gating

Applications availability is resolved from a backend-owned per-node capability.

- `applicationsCapabilityStore` resolves whether Applications are enabled for the currently bound node. It is a thin instance of the shared `createBoundNodeCapabilityStore` factory (store id `applicationsCapability`, public API unchanged); resolution, binding-revision invalidation, and set-with-restore-on-failure live in that factory. See `settings.md` › Server Settings: Feature Capability Toggles.
- navigation surfaces show or hide the Applications module from that store.
- `middleware/feature-flags.global.ts` redirects away from `/applications` when the bound node says Applications is unavailable. The middleware is table-driven (`CAPABILITY_GATED_ROUTES`); the same table gates `/projects` (see `projects.md`).
- Settings › Server Settings › Basics renders `ApplicationsFeatureToggleCard`, a thin wrapper over the shared `FeatureCapabilityToggleCard`. An Advanced-table edit of `ENABLE_APPLICATIONS` refreshes this store through the `CAPABILITY_STORE_BY_SETTING_KEY` table in `stores/serverSettings.ts`.
- `applicationStore` clears cached catalog state when capability resolution changes or the bound node changes.

This means two windows bound to different nodes can legitimately show different Applications visibility at the same time.

## Catalog Model

`applicationStore` owns the fetched application catalog and keeps the default catalog projection intentionally presentation-safe.

Each catalog entry carries only:

- stable application id
- the `packageId` of the package it came from (Settings → Applications finds an installed package's application by it; it is not rendered there)
- name and description
- transport-neutral `iconAssetPath`
- manifest-declared setup requirements exposed as `executionResourceSlots[]`

The detail fetch extends that catalog record with `technicalDetails`, which contains:

- local application id
- `writable` source metadata
- bundled execution resources exposed as `bundleResources[]`

That split is intentional: internal bootstrap/package identifiers remain available for iframe bootstrap and diagnostics, but the normal catalog/setup path should not casually render them.

The generic host no longer treats one singular bundle resource as the required launch-time runtime target. The catalog exposes what the bundle contains; application backends decide if and when to use those resources.

`ApplicationCard.vue` uses the same authoritative `executionResourceSlots[]` contract to summarize host-managed setup requirements on the primary `/applications` surface. The catalog should describe required setup work in business-facing language (for example, required setup-item counts) instead of leaking raw execution-resource ids as the primary card message.

The store also owns stale-response protection for node switches: late catalog or detail responses from the old bound node are discarded instead of repopulating stale application state after `bindingRevision` changes.

## Two-Phase Route Flow

`pages/applications/[id].vue` stays intentionally thin and delegates page behavior to `ApplicationShell.vue`.

On route load, the shell always starts in a setup-focused phase:

1. fetches the application entry if needed,
2. clears any stale host-launch state for that route visit,
3. renders the authoritative `ApplicationLaunchSetupPanel`,
4. blocks entry until the saved setup is launch-ready for every required slot, and
5. only starts a fresh host launch when the user explicitly clicks `Enter application`.

Once the user commits to entry, the route switches into an immersive phase:

1. `ApplicationShell.vue` requests `appLayoutStore.setHostShellPresentation('application_immersive')`,
2. `applicationHostStore.startLaunch(applicationId)` creates a fresh host launch generation for that route visit,
3. the shell shows immersive loading/error canvas states until an `iframeLaunchId` exists, and
4. `ApplicationSurface.vue` owns the iframe/bootstrap lifecycle once the fresh `iframeLaunchId` is ready.

`applicationHostStore` is the authoritative owner for the generic host-side launch state:

- `idle`
- `preparing`
- `ready`
- `failed`

The host launch is intentionally narrow. It does **not** create an agent run or team run. It only ensures the application backend is ready and produces one ephemeral `iframeLaunchId` for iframe bootstrap correlation.

## Host Launch Lifetime Contract

The application route now uses a route-visit-scoped, setup-agnostic host-launch contract:

- `Enter application` always creates a fresh host launch for the current route visit.
- `Reload application` is the only in-route action that intentionally replaces the current host launch with a fresh one.
- `Exit application` and route leave both call `applicationHostStore.clearLaunchState(applicationId)` and restore the standard host shell presentation.
- Post-entry setup saves do **not** relaunch and do **not** clear host-launch state. If the user wants a fresh iframe/app-shell bootstrap after saving setup, they must use explicit `Reload application`.

This keeps host-launch identity tied to route visit and explicit reload/exit semantics instead of mixing setup fingerprints into `applicationHostStore`.

## Pre-Entry Launch Setup Gate

`ApplicationShell.vue` is also the owner for the pre-entry gate shown on `/applications/:id`.

That gate:

- loads the application's declared `executionResourceSlots[]` contract,
  bundle-owned package baselines, and any current Studio overrides,
- keeps technical metadata hidden behind an explicit toggle by default,
- lets the user save required execution-resource and launch-profile selections before entry,
- keeps `Enter application` disabled while setup is loading, saving, dirty, or missing required saved state, and
- only allows host launch after the setup panel reports `launch-ready`.

Studio consumes `ApplicationLaunchConfigurationService` through the host API
and shares one server-owned `ApplicationPlatformRuntime` across installed
applications. The browser does not traverse definitions or start agent/team
runs while loading setup; a run begins only when application business behavior
requests execution after entry.

`ApplicationLaunchSetupPanel.vue` owns the overall setup orchestration UI. It
keeps `packageBaseline`, no-write `selectedResourceBaseline`, sparse
`savedOverride`, and `effectiveConfiguration` distinct; owns
refresh/preview/save/reset actions; and surfaces:

- required vs optional slots, and
- bundled vs shared execution-resource choices,
- configuration-view issues such as invalid saved topology or unsupported persisted profile fields, and
- the host-managed note that automatic tool execution remains enabled for this application flow.

`ApplicationExecutionResourceSlotEditor.vue` owns the slot-local editor choice:

- `ApplicationAgentLaunchProfileEditor.vue` edits the agent-shaped override fields (`runtimeKind`, `llmModelIdentifier`, `workspaceRootPath`) only when the selected slot declares them under `supportedLaunchConfig.AGENT`.
- `ApplicationTeamLaunchProfileEditor.vue` edits the team-shaped override: shared defaults plus the current member override rows for runtime/model when the slot declares them under `supportedLaunchConfig.AGENT_TEAM`.
- `ApplicationWorkspaceRootSelector.vue` keeps workspace-root path selection consistent across the agent and team editors.

Editor writes use a sparse `launchOverride`, not a copied full launch profile.
Changing the selected resource requests a no-write preview before save. A saved
override that becomes invalid stays visible with issue detail and cannot launch;
the server does not silently repair or delete it. Explicit reset deletes only
the Studio override, revealing the package baseline again.

### Application settings (autobyteus-37)

An application may declare its own configuration fields (`configurationFields[]` in `application.json`). The panel shows them in a
"Settings" section (`ApplicationConfigurationSection.vue` and `ApplicationConfigurationFieldInput.vue`), after the slots, in both
the pre-entry page and the in-app Configure panel (`presentation: 'page' | 'panel'`). An application with settings but no slots shows only
that section; an application with neither keeps the "no host-managed launch setup" empty state and an unchanged gate.

- `useApplicationConfiguration.ts` loads the value-free view from `GET /rest/applications/:id/configuration`, keeps one draft per field
  (text, number, boolean, choice, multi-choice, secret), turns edits into sparse `changes[]` (`SET_VALUE`, `SET_SECRET`, `CLEAR`), validates
  them with the shared `validateApplicationConfigurationValue` before saving (the server stays authoritative), saves with one `PUT`, and
  adopts the returned view. Its `gateInput` feeds `buildLaunchSetupGateState`.
- A secret is shown only as `Set`, `Not set` or `Vault unavailable`, with Set/Replace and Remove. The typed value lives only in the
  field's draft (a password input), is sent only in the `PUT` body, and is dropped when the save succeeds or the user cancels. It is never
  prefilled, never kept in a store or in browser storage, and never returned by the server.
- Entry is blocked (reason shown) while the configuration loads or saves, while settings edits are unsaved, while the load or save failed,
  and while the saved configuration is not ready (a required field without a valid value, an invalid saved value after a package
  update, a required secret that is not set or cannot be read). Slot readiness gates as before.
- `applicationRestClient.ts` holds the authorized JSON request helper that the panel and the composable share.

#### Setup wording follows what the application declares (autobyteus-39)

The page must not say "launch setup" for an application that only has settings. `utils/application/applicationSetupHeader.ts`
decides one **setup kind** from what the application declares and is the only owner of the wording: `slots` (execution-resource
slots only, and an application with neither, which keeps today's texts), `settings` (settings only), `both`, and `loading` (until
the slots and the settings have both loaded). `ApplicationLaunchSetupPanel.vue` builds its header (pill, heading, description) from
the kind, on the setup page and in the in-app Configure panel, and reports the kind to `ApplicationShell.vue`
(`setup-kind-change`), which takes **the application card's pill and the entry gate's title and description** from it on the setup
page. A slots-only application reads exactly as before everywhere. While loading, the pills read "App setup" and the gate title is
the neutral "both" title, so the page never claims "launch setup" before it knows what the application declares (a slots-only
application then changes to its own, unchanged texts once loaded). The texts are in
the `applications` message catalogs for English and Chinese (`localization/messages/en|zh-CN/applications.ts`, keys
`…ApplicationLaunchSetupPanel.titleAppSetup`, `heading*`, `description*` and `…ApplicationShell.preEntryGateTitle*`,
`preEntryGateDescription*`); `test:e2e:application-setup-header` renders all three kinds in both languages.

The launch-configuration editors do not expose a skill-access selector; runtime
skill exposure remains the configured skills on the selected agent definition,
or each selected team member's definition. The frontend draft helpers in
`applicationLaunchProfile.ts` and `applicationSetupGate.ts` keep the route gate
aligned with the kind-aware configuration contract.

Model choices in Agent and Team Launch Setup come from the backend's normalized
offered catalog. An inherited or saved exact Claude `default` is instead a
current-only value: the editors request its exact descriptor/schema from the
backend and do not add it to new choices or rewrite it to the recommended
sibling. Server readiness resolves that exact effective ID separately from
offered membership, so an existing valid saved override remains `VALID` and
`RUNNABLE` when `default` is filtered from new offers. `applicationLaunchProfile.ts`
unwraps reactive `llmConfig` before cloning sparse saved Agent, Team-default,
and member overrides into drafts; reopening a saved setup in a new page must
not pass a Vue Proxy to `structuredClone` or lose the saved selection/config.

## Immersive Control Panel

After entry, the default visible state is immersive and app-first. The outer host shell is suppressed through the existing `appLayoutStore -> layouts/default.vue` boundary, while a light top-right in-app host trigger remains available.

`ApplicationImmersiveControlPanel.vue` owns that focused immersive chrome. It:

- exposes the light top-right trigger,
- opens a resizable right-side panel that narrows the application canvas instead of restoring the old stacked host page,
- keeps the embedded setup controls usable even at narrower panel widths,
- expands `Details` and `Configure` inline inside that same panel, with technical details still hidden until explicitly opened, and
- emits explicit route-level actions such as `Reload application` and `Exit application`.

The configure disclosure reuses `ApplicationLaunchSetupPanel.vue` through a presentation variant, so setup semantics stay authoritative in one owner across both route phases.

This means the authoritative user journey is now:

`Applications card -> setup-first route -> launch setup save -> Enter application -> immersive shell -> iframe bootstrap -> app-owned run creation`.

## Application Surface Ownership

`ApplicationSurface.vue` is the authoritative host launch owner once `applicationHostStore` returns a ready launch.

It owns:

- the immutable iframe launch descriptor for the current app + iframe bootstrap id
- ready timeout / retry / remount logic
- acceptance of the matching child ready signal
- delivery of the bootstrap envelope into the iframe
- the host-side reveal boundary, which still completes on bootstrap delivery

`ApplicationIframeHost.vue` is an internal bridge only. It renders the iframe, validates the raw ready message against the current iframe window/origin/application/iframe launch identity, and posts the supplied bootstrap envelope back to the iframe.

Inside the bundle, `startApplication(...)` from `@autobyteus/application-frontend-sdk` becomes the authoritative bundle-local startup owner. It owns:

- launch-hint parsing
- unsupported raw-entry behavior
- ready emission
- bootstrap payload validation
- local startup while runtime context is created
- startup failure containment until the business mount callback completes successfully

Direct/raw bundle entry without valid host launch context is intentionally unsupported by that startup boundary rather than left to app-authored placeholder UI.

## Iframe Bootstrap v4

Before it commits a launch, `ApplicationSurface` asks the node where the application's page lives: `GET /rest/applications/:applicationId/page` returns `{ pagePath, entryAssetPath }` (autobyteus-39). The host resolves `entryAssetPath` against the bound REST base, appends the versioned iframe launch hints, and loads it in a sandboxed iframe (`sandbox="allow-scripts allow-forms allow-modals"`, `allow="clipboard-write"`), so the page runs in an opaque origin. `ApplicationIframeHost` accepts the ready event only from the iframe's own window with origin `"null"`, only for the current `iframeLaunchId` while the launch waits for it, and posts the bootstrap once per launch with target origin `*`. The bootstrap transport is built from `pagePath` (`buildApplicationHostTransport`). Neither component logs the iframe src or the transport, which hold the page token. If the descriptor cannot be fetched, the surface shows its failure state with Retry. See the [iframe contract](application-bundle-iframe-contract.md#isolation-of-the-application-page) and the node's [application page rule](../../autobyteus-server-ts/docs/design/node_access_model.md#application-pages).

The shared contract definitions live in `@autobyteus/application-sdk-contracts`.

The v4 query contract uses:

- `autobyteusContractVersion=4`
- `autobyteusApplicationId`
- `autobyteusIframeLaunchId`
- `autobyteusHostOrigin`

The v4 bootstrap payload contains:

- `host.origin`
- `application { applicationId, localApplicationId, packageId, name }`
- top-level `iframeLaunchId`
- `requestContext { applicationId }`
- exact `transport` fields for backend request/response, backend notifications, optional custom backend WebSockets, and standard application-agent communication

The payload intentionally does **not** contain a platform-owned execution id, session id, app instance id, or prelaunched runtime summary. The iframe launch id is only an ephemeral bootstrap correlation id.

## Backend API Gateway And SDK Boundary

Bundled UIs should usually sit on top of `@autobyteus/application-frontend-sdk`, not on raw `postMessage` payloads alone.

The public author-facing surface is:

- `@autobyteus/application-sdk-contracts` for shared manifest, request-context, storage, `agentExecution`, `agentResources`, and `publishedArtifacts` capability types, plus execution-event types
- `@autobyteus/application-frontend-sdk` for framework-owned startup plus app UI query/command/GraphQL/notification helpers
- `@autobyteus/application-backend-sdk` for backend definition typing
- `application-bundle-iframe-contract.md` plus the shared `application-iframe-contract.ts` contract owner for the host bootstrap envelope itself

App UIs use `applicationClient.backend` for backend request/response and optional custom WebSockets, `applicationClient.notifications.subscribe(listener)` for one-way backend notifications, and `applicationClient.agentCommunication.connect(address)` for the separate standard direct connection to a bound agent/team target. Standard agent communication does not traverse the backend API gateway, application engine, or worker. All three capabilities derive their fixed desktop endpoints from the strict v4 bootstrap transport, which exposes no application authentication field.

## Ownership Boundary

The generic host owns:

- catalog fetch
- capability gating
- app-backend ensure-ready
- iframe bootstrap delivery
- host launch retries

The application backend owns:

- business identifiers and pending launch requests
- when to start runs
- which configured execution resource slot to use after the host saves setup
- how runtime outputs project into app-owned state

This separation is the core architectural change: the Applications page launches applications, not platform-owned application executions.

## Settings → Applications

`components/settings/ApplicationsManager.vue` (Settings → **Applications**, `pages/settings.vue` section `applications`;
autobyteus-46) is where the owner of a node installs applications. It replaces the old Application Packages box: there is
no GitHub link field any more. Server side: [`application_listing.md`](../../autobyteus-server-ts/docs/modules/application_listing.md).

- **Cards of the signed listing** (`applications/ApplicationListingCard.vue`): icon, name, version, publisher and
  description in the app's language (`types/applicationListing.ts`, `applicationListingTextOf`: the listing's
  translation for the resolved locale, else the entry's own text), a state pill and the actions of that state:
  *Not installed* → **Install**; *Installed* → **Open** and **Remove**; *Update available* (`1.1.0 available`) →
  **Update to 1.1.0** beside **Open** (a narrow window shows the Update button under the description); *Needs a newer
  AutoByteus* → no action and a sentence. **Open** goes to `/applications/<id>` of the application the installed package
  holds (`applicationStore.applicationIdOfPackage`), also while the listing cannot be reached or no longer holds it; it
  waits while the card works or the catalog does not hold the application yet, and the section reads the catalog when it
  opens, so an install made in another window shows;
  working (*Installing…*, *Updating…*, *Removing…*, or *Working…* when the node says another window holds the application);
  *Failed* → the node's reason beside the card, and for an installed application that the installed version still works.
- **Banners:** a listing that cannot be reached, or does not verify, shows a banner with **Try again**, no Install and
  no Update; the installed applications stay with their Remove. An empty verified listing says there is nothing to offer yet.
- **Install it yourself** (`applications/ApplicationSelfInstallPanel.vue`): *From a folder* (a path on the node; rows of a
  folder install have **Reload** and **Remove**; the folder is never changed) and *From a file* (a `.tar.gz` chosen on the
  computer; a warning that AutoByteus has not checked it, then Install; a second file of the same application asks to
  **Replace**; the node's reason is shown when a file is refused). The file goes to the node whatever node the window uses:
  `services/applications/applicationPackageFileClient.ts` posts it to `POST /rest/application-package-files`.
- **Remove** always asks (`applications/ApplicationRemoveDialog.vue`): the secrets saved for the application are removed,
  its data is kept (and a folder install says its folder is not changed).
- **Owner only.** When the window's node still needs connecting, the section sends nothing and shows the owner note
  ("This AutoByteus does not control this node yet. Connect this node in Nodes…"); a node that refuses a request as
  not-owner (`utils/ownerRefusal.ts` recognises `NODE_ROUTE_NOT_PERMITTED`) gets the same note. When Applications is off
  on the node, a note says so and its link opens Server Settings → Basics.
- **State:** `stores/applicationListingStore.ts` (the listing view, per-card pending action and failure reason; it polls
  the listing once a second while a card is busy) and `stores/applicationPackagesStore.ts` (the packages of the node; folder
  and file installs, reload, remove). Text: `localization/messages/{en,zh-CN}/applicationsSettings.ts`.
- **Browser probe:** `pnpm -C autobyteus-web test:e2e:application-listing -- --output-dir=<new folder>` drives every state
  above on a probe-owned node, a loopback signed listing and real package files.

## Package Refresh Behavior

`applicationPackagesStore` invalidates and reloads Applications, Agents, and Agent Teams together after an application-package import, install, update, reload or removal (the listing store asks it to after Install, Update and Remove) so bundle-owned apps and definitions refresh in the same session without a manual reload.

## Related Docs

- `application-bundle-iframe-contract.md`
- `agent_management.md`
- `agent_teams.md`
- `settings.md`
- `../../autobyteus-server-ts/docs/modules/application_capability.md`
- `../../autobyteus-server-ts/docs/modules/applications.md`
- `../../autobyteus-server-ts/docs/modules/application_listing.md`
- `../../autobyteus-server-ts/docs/modules/application_backend_api_gateway.md`
- `../../autobyteus-server-ts/docs/modules/application_engine.md`
- `../../autobyteus-server-ts/docs/modules/application_storage.md`
- `../../autobyteus-application-sdk-contracts/README.md`
- `../../autobyteus-application-frontend-sdk/README.md`
- `../../autobyteus-application-backend-sdk/README.md`
