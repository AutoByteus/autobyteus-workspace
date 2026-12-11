# Investigation Notes — autobyteus-774

## Investigation Meta

- Package identifier: autobyteus-774 (applications page; Applications always on)
- Request / ticket: Project Task autobyteus-774, project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page`
- Repository mode: Git
- Task worktree / branch: the path above, branch `codex/autobyteus-774-applications-page`
- Resolved base remote / branch / revision: `origin/personal` at `f527ea0a18` (fetched 2026-12-11; the PM checked `0d5ff8db68`, an older tip)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created from `origin/personal`; ticket folder `tickets/in-progress/autobyteus-774-applications-page/`
- Bootstrap blocker: None
- Current solution revision ID: SR-001
- Authorities read (requirements reading gate; 2026-12-11): `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`; my lessons (`reflections/lessons.md`), global memory (founder rules)
- Investigation status: requirements investigation complete; architecture investigation follows approval

## Initial Request And Clarifications

- Original request: the Task's founder quotes (2026-12-10): the Settings → Applications page is redundant; show what is installed and what is not on the Applications page, install there and run, install your own package from the same page "just like skills"; remove the Applications on/off setting now that applications are public.
- Clarifications received: PM comment 2026-12-10, the founder on Remove: "Keep the data". PM comment 2026-12-11: a mock of the page goes to the founder BEFORE any build; no release without his word.
- User-supplied facts and constraints: keep it simple; DESIGN.md and TESTING.md apply.
- Initial ambiguity: the page's layout (two lists or one), where install-your-own goes, what a non-owner window and a phone see, what else the setting gates.

## Product And Domain Understanding

- Product area: Applications (vertical AI apps such as Proofline and Lead Radar) on a node; installed by the node's owner from AutoByteus's signed listing, from a file, or from a folder (developers).
- Two surfaces today: the **Applications page** (`/applications`, left navigation) lists the installed apps (cards: Open, or Running with Stop and Enter); **Settings → Applications** lists the signed listing with Install/Update/Remove/Open and "Install it yourself" (folder, file, rows with Reload/Remove).
- Terminology: *listing* = AutoByteus's signed list; *catalog* = the node's installed applications; *package* = one install (sourceKind `BUILT_IN`, `LISTING`, `FILE`, `LOCAL_PATH`).

## Source Log

| Date | Type | Source | Why | Finding |
| --- | --- | --- | --- | --- |
| 2026-12-11 | Code | `autobyteus-server-ts/src/application-capability/services/application-capability-service.ts`, `domain/models.ts` | The setting's owner | When `ENABLE_APPLICATIONS` is unset, the first read stores `true` only if bundles are discoverable, else `false` (confirms the PM). `setEnabled` writes it. |
| 2026-12-11 | Code | `rg ENABLE_APPLICATIONS|applicationsCapability|setApplicationsEnabled` over the repo (no node_modules/dist/tickets) | What reads the setting | Server: only `ApplicationCapabilityResolver` (query `applicationsCapability`, mutation `setApplicationsEnabled`) reads it. No server module gates application work on it. |
| 2026-12-11 | Code | `src/server-runtime.ts:239,249` | Does the server run application work regardless? | `applicationRuntime.lifecycle.prepareBeforeListen()/recoverAfterListen()` run on every start whatever the setting: removing the gate changes nothing on the server's start. |
| 2026-12-11 | Code | web: `middleware/feature-flags.global.ts` | Gate 1 | `/applications*` redirects to `/` while the capability is off or fails to resolve. Only entry in its list. |
| 2026-12-11 | Code | web: `composables/useShellPrimaryNavigation.ts:129,148` | Gate 2 | The Applications nav item shows only while enabled AND `isFeatureAvailableInRuntime('applicationIframe')`; `ensurePrimaryNavigationReady` waits only for the capability. |
| 2026-12-11 | Code | web: `stores/applicationStore.ts:127,151` | Gate 3 | `fetchApplications` returns `[]` and clears state while off. |
| 2026-12-11 | Code | web: `stores/applicationHostStore.ts:172-181,396` | Gate 4 | Launch refuses while off; kept pages are reset when the capability is not `resolved`/enabled. |
| 2026-12-11 | Code | web: `components/applications/fullMode/ApplicationFullModeHost.vue:180` | Gate 5 | The window retains the `/ws/applications/running` feed only while enabled (and not mobile). |
| 2026-12-11 | Code | web: `pages/applications/index.vue:23` | Gate 6 | "Applications are disabled…" note while off. |
| 2026-12-11 | Code | web: `components/settings/ApplicationsManager.vue` | Gate 7 + the section to move | Off note links to Server Settings; owner note; listing banners; listing cards; self-install panel; remove dialog. |
| 2026-12-11 | Code | web: `components/settings/ApplicationsFeatureToggleCard.vue`, `ServerSettingsBasicsPanel.vue` | Gate 8 | Server Settings → Basics "Applications" card = the on/off switch (shared `FeatureCapabilityToggleCard`, its only user) **plus** the "Show application runs" switch (`AUTOBYTEUS_SHOW_APPLICATION_RUNS`), disabled while Applications is off. |
| 2026-12-11 | Code | web: `stores/serverSettings.ts:58` | Gate 9 | Editing `ENABLE_APPLICATIONS` in the Advanced table refreshes the capability store. |
| 2026-12-11 | Code | web: `demo/graphql/unreachable-operations.json:96,215` | Phone demo | The two capability operations are listed as unreachable demo operations. |
| 2026-12-11 | Code | `utils/mobileFeatureGates.ts` | What a phone sees | `applicationIframe` and `desktopSettings` are not supported in the mobile runtime: a phone has no Applications entry and no Settings, before and after this change. |
| 2026-12-11 | Code | server `api/graphql/owner-access.ts`, `types/application-listing.ts`, `types/application-packages.ts`, `types/application.ts` | Owner rule | Listing read/Install/Update and every package operation call `requireOwner` (NA-7); the catalog query (`application.ts`) does not. A phone credential is never the owner. |
| 2026-12-11 | Code | server `config/app-config-setting-policy.ts`, `app-config.ts:527` | How a setting is retired | `retiredSettingNames`: deleted from the data folder's `.env` and the process at start (`discardRetiredSettings`), and refused when written. Precedent: `ENABLE_SKILL_IMPROVEMENT`. |
| 2026-12-11 | Code | server `application-bundles/services/application-bundle-service.ts:154` | Dead code after removal | `hasDiscoverableApplications()` has one caller, the capability service. |
| 2026-12-11 | Doc | `autobyteus-server-ts/docs/modules/application_listing.md:126` | When the listing is fetched | "when Settings → Applications opens, and at the start of Install and Update … Nothing is fetched at start." Default URL: GitHub release asset of `AutoByteus/autobyteus-applications`. |
| 2026-12-11 | Code | web: `components/skills/SkillsList.vue`, `SkillSourcesModal.vue` | "Just like skills" | Skills page toolbar: Search, **Sources** (a dialog: list + add a path or repository), Reload, Create skill. Install-your-own maps to a toolbar button opening a dialog. |
| 2026-12-11 | Doc | `DESIGN.md` rule 9 | API removal | No compatibility between versions: remove GraphQL fields as a clean cut. |
| 2026-12-11 | Data | Evidence screenshot `tickets/done/application-full-mode-exit-732/evidence/api-e2e/round-2/api33-list/BRW-01-applications-page.png` | Today's page look | Title, Refresh, grid of installed cards with Open. Used for the mock. |
| 2026-12-11 | Doc/Text | `rg "Settings → Applications|ENABLE_APPLICATIONS"` in docs/README/localization | Docs to update | See Payload surfaces below. |

## Existing Use Cases And Supported Product Paths

| UC ID | Current behavior path | Evidence |
| --- | --- | --- |
| UC-001 | Applications page lists installed apps only, and only while Applications is on; the listing (what can be installed) is in Settings → Applications. | `pages/applications/index.vue`, `ApplicationsManager.vue` |
| UC-002..UC-007 | Install/Update/Remove/Open from the listing, install from file/folder, Reload, banners: Settings → Applications only. | `ApplicationListingCard.vue`, `ApplicationSelfInstallPanel.vue`, `applicationListingStore.ts`, `applicationPackagesStore.ts` |
| UC-008 | Non-owner desktop window: Settings section shows only the owner note; the Applications page (when on) lists installed apps. | `ApplicationsManager.vue:9-16`, catalog query not owner-gated |
| UC-009 | Phone: no Applications, no Settings. | `mobileFeatureGates.ts` |
| UC-010 | A node whose `.env` holds `ENABLE_APPLICATIONS=false` (new nodes with no app, since first read stores false) has no Applications entry; `/applications` redirects to `/`. | capability service + middleware |
| UC-011 | Server Settings → Basics has the Applications switch and "Show application runs" (greyed while off). | `ApplicationsFeatureToggleCard.vue` |
| UC-012 | Running apps: Stop, Enter, full mode, strip tile, left panel rows; reset when Applications goes off. | `applicationHostStore.ts`, `ApplicationFullModeHost.vue` |

## Relevant Codebase And Technical Facts

| Path | Behavior | Implication |
| --- | --- | --- |
| `ApplicationListingCard.vue` (173 lines) | Listing card states and actions | Its states move to the page's cards (Installed: Update/Remove/failure/"no longer listed"; Available: Install/needs newer/progress) |
| `ApplicationSelfInstallPanel.vue` (175) | Folder, file (warning, replace), rows | Folder/file installing moves into the page dialog; Reload/Remove move to the app cards |
| `applicationListingStore.ts` (156) | listing view, pending, failures, poll while busy | Reused by the page |
| `applicationPackagesStore.ts` (164) | packages, import, file install, reload, remove | Reused; gives each installed app its source and removability via `packageId` |
| `applicationStore.ts` (348) | catalog; `applicationIdOfPackage` | Gate removed |
| `ApplicationCard.vue` (135) | installed card with Running/Stop/Enter/Open | Gains source line, Update, the ⋯ menu (owner) |
| Catalog entry `packageId` ↔ listing item `installedPackageId` ↔ package `packageId` | client-side joins already exist | No new server data needed for the merged page |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Stored: the `ENABLE_APPLICATIONS` line in a node's data-folder `.env` (written `true`/`false` by the capability service or the Advanced table).
- Docs and texts naming the switch or Settings → Applications: `autobyteus-server-ts/docs/modules/application_capability.md` (whole module), `applications.md:300`, `application_listing.md:3,126`, `docs/design/node_access_model.md:182` (NAS-60); `autobyteus-web/docs/applications.md:11,64,67,79,402-440`, `docs/settings.md:580-610`, `autobyteus-web/README.md:35`; `docs/custom-application-development.md:135,139`; `GLOSSARY.md:449`; `RELEASE.md:271,824`; localization `en`/`zh-CN` `applicationsSettings.ts`, `settings.ts` (toggle card, section name), `serverSettingDescriptions.ts` (`ENABLE_APPLICATIONS`), `applications.ts` (`applicationsDisabled`, `emptyStateHelp`); code comments citing "Settings → Applications".
- Tests and probes using the capability: server unit tests (capability service, projects schema, studio services, server settings, app-config, env lines), server e2e `projects-graphql.e2e.test.ts:271`; web specs (capability store, application store, host store, nav, middleware, settings page, toggle card, ApplicationsManager, full-mode host); browser probes under `autobyteus-web/tests/e2e/*.mjs` that stub `GetApplicationsCapability` or call `setApplicationsEnabled` (application-listing, application-links-desktop, application-header-and-links, and stubs in ~10 others).

### Structural Surfaces

- GraphQL: `applicationsCapability` query and `setApplicationsEnabled` mutation (removed).
- Server module `application-capability/` (removed) and its wiring in `build-studio-server.ts:312`, `studio-application-api-services.ts`, `schema.ts`.
- Web: capability store, route middleware, nav filter, host/full-mode gates, Settings section, Server Settings card.

### Potential Structural Impacts To Investigate (design phase)

- API change: yes (removal, clean cut per DESIGN rule 9).
- Persistence: the `.env` line retired (existing mechanism); no other stored data.
- Security/privacy: owner rule unchanged; the listing is fetched when an owner opens the Applications page (it was when Settings → Applications opened).
- Lifecycle: the running-applications socket no longer depends on the setting.
- File sizes: `build-studio-server.ts` was at 500 lines in 752 (lesson L12) — this change removes lines there.

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Evidence |
| --- | --- | --- | --- | --- |
| Static HTML mock in the app's Tailwind classes, screenshotted in the browser tool | The proposed page | M1 owner, M2 dialog, M3 new node, M4 not the owner | Measured (rendered) | `mock/applications-page-mock.html`, `mock/M1..M4*.png` |

- Temporary diagnostics: None.
- Reproduction for implementation: None needed (no bug); the mock is the visual reference.

## Persisted Data And State Facts

- Affected stored subject: the `ENABLE_APPLICATIONS=<true|false>` line of a node's data-folder `.env` (and the process environment value if a host passes one).
- Readers/writers today: capability service (read; write on first read and on toggle), Advanced settings table (generic write).
- Must preserve: everything else — installed packages (`<data>/application-packages/registry.json`), application data and storage, secrets of installed apps, "Show application runs".
- Acceptable loss: the line itself (its meaning is gone).
- Remaining evidence gap: none.

## Product Design Request Context

- Product Design request: Not stated. The Task asks the designer to show the founder a mock; done here as a static mock (supplement), not a Product Team package.

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- |
| `mock/applications-page-mock.html` + `mock/M1-owner.png`, `M2-install-from-file-or-folder.png`, `M3-new-node.png`, `M4-not-the-owner.png` | Solution Designer | The page shown to the founder before building | UC-001..UC-008, REQ-001..REQ-008, DEC-001 | Draft, shown 2026-12-11 | Needs the founder's word (DEC-001) |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution | Status |
| --- | --- | --- | --- | --- |
| R-001 | Risk | Opening the Applications page now fetches the signed listing (owner windows) more often than Settings did. Bounded 10 s, shared while one runs, from a GitHub release asset. | Accept (DEC-007); installed apps render from the catalog without waiting. | Open, low |
| R-002 | Risk | Every desktop window keeps one idle `/ws/applications/running` socket on nodes with no application. | Accept (DEC-008): event-driven, nothing runs on the node. | Open, low |

## Architecture Investigation Findings

Design phase, 2026-12-11 (worktree base `f527ea0a18`). Authorities read: `design-principles.md` (full), project `DESIGN.md` (full), `design-examples.md` Example 4, `design-spec-template.md`.

| ID | Source | Observation | Used for |
| --- | --- | --- | --- |
| AF-01 | `autobyteus-server-ts/src/application-bundles/utils/application-manifest.ts:323-406` | The slot entry parser rejects unknown keys (l.341-350), requires `name` (l.393), reads `required`, `allowedExecutionResourceKinds/Sources`, `supportedLaunchConfig` (l.248-321), makes `defaultExecutionResourceRef` optional (l.373-389), and rejects three older names (l.338-340) | Data contract (package entry) |
| AF-02 | `application-packages/listing/autobyteus/lead-radar/.../application.json` (installed on this node) | A published list package carries `name`, `description`, `allowedExecutionResourceKinds` `['AGENT']`, `allowedExecutionResourceSources` `['bundle','shared']`, `required: true`, `supportedLaunchConfig`, `defaultExecutionResourceRef` (bundle) | The node must keep reading it (DESIGN rule 9, 4th exception; rule 7) |
| AF-03 | `applications/{brief-studio,computer-desk,socratic-math-teacher}/application.json` | One entry each, one kind, `required: true`, bundle default; Proofline has no entry | REQ-014 basis; in-repo manifests to cut |
| AF-04 | `application-launch-configuration-service.ts:113,278-302` | Readiness counts only `required` slots; a slot without default is an issue only when required; a non-bundle default is `PACKAGE_RESOURCE_NOT_ALLOWED` | Every entry required; bundle-only default moves to the parser |
| AF-05 | same file `:132-180, 198-243, 354-435` | `previewSelectedResourceBaseline` (selection preview), `upsertOverride` stores `executionResourceRef`, `evaluateStoredOverride` builds a baseline for a stored other resource (`SELECTED_RESOURCE`, `SAVED_RESOURCE_*`) | Removed with REQ-014 |
| AF-06 | `application-launch-stored-override-reader.ts:17-96`; store `application-launch-override-store.ts:13-48` (table `__autobyteus_resource_configurations`: `slot_key`, `resource_ref_json`, `launch_profile_json`, `launch_defaults_json`, `updated_at`) | The stored row keeps a resource reference beside the launch profile | Persisted decision: `resource_ref_json` no longer read or written |
| AF-07 | `application-launch-override-normalizer.ts:147-156,170,290` (`assertSupported`, `supportedLaunchConfig` lookups); `:242-281` `assertCurrentTopology` throws `SAVED_MEMBER_TOPOLOGY_STALE` | The restriction and the stale-team refusal | REQ-013 removal; REQ-015 realign |
| AF-08 | `autobyteus-server-ts/src/api/rest/application-execution-resources.ts:20-41` | REST `selection-preview` (POST) and `available-execution-resources` (GET) are read only by the Configure panel (`ApplicationLaunchSetupPanel.vue:228,284`) | Removed |
| AF-09 | `application-engine-context-capability-handler.ts:61` → `application-orchestration-host-service.ts:140` (corrected in ARCH-REV-001: `build-application-platform-runtime.ts:315` is the REST binding, see AF-20) | App backends' own `listAvailableExecutionResources` capability (shared definitions included) is a separate SDK capability; no in-repo app calls it | Kept (out of scope); FU-002 |
| AF-10 | `api/graphql/types/application.ts:88-91,118-121`; web `stores/applicationStore.ts:18,67-69`, `graphql/queries/applicationQueries.ts:11-13` | GraphQL exposes `executionResourceSlots { slotKey required }` | `required` removed |
| AF-11 | `application-execution-resource-resolver.ts:41-101` | Owner of execution-resource summaries with their `name` | Reused for the entry's own name (REQ-016) |
| AF-12 | `application-standalone-package-validator.ts:93-105` | Devkit validation reads `slot.required` for a missing default | Every entry needs its default (parser) |
| AF-13 | `application-launch-override-overlay.ts:53-83,104-151` | An override `llmConfig` without a model keeps the inherited model and applies the config | App-update rule: the web saves model settings with their model |
| AF-14 | web `utils/runSettings/memberOverrides.ts:19-40`, `explicitModelConfig.ts` | Normal runs keep only fields that differ from the parent; a model's settings start from its defaults | The Configure panel's mapping follows them |
| AF-15 | web `components/run-settings/RunSettingsCard.vue` (262), `RunMemberRow.vue` (251), `RunMembersSection.vue` (73); design reference adds `emptyModelLabel`, approval-less summary, <640 px indent (design repo `personal` 6e65ef26) | Shared card to reuse | REQ-010 |
| AF-16 | web `components/applications/ApplicationLaunchSetupPanel.vue` (502), `setup/ApplicationExecutionResourceSlotEditor.vue` (405), `setup/ApplicationTeamLaunchProfileEditor.vue` (515), `setup/ApplicationAgentLaunchProfileEditor.vue` (254), `setup/ApplicationTeamMemberOverrideItem.vue` (144), `composables/useApplicationLaunchSelectionPreviews.ts` (120), `utils/application/applicationLaunchProfile.ts` (420) | Today's Configure panel; two files over the 500-line limit | Rewritten onto the run settings card |
| AF-17 | web `components/settings/ApplicationsManager.vue:35-37,58-71` | Owner note rule (`needsConnecting` or a refused owner request) and the loading sequence (packages, listing, catalog; rebinding watch) | Moves to the Applications page |
| AF-18 | devkit `src/validation/application-root-validator.ts:108`, `templates/basic/application.json` | The devkit checks only top-level keys; the template has an empty entry list | Devkit source unchanged; docs/tests updated |
| AF-19 | `standalone-application-configuration.ts` | `configureStandaloneApplication` (frozen devkit entry) concerns configuration fields only, not entries or selections | No frozen contract touched |
| AF-20 | `application-platform/runtime/application-platform-runtime-contracts.ts:43-49` (`ApplicationExecutionResourceRestContract`), `build-application-platform-runtime.ts:309-320` (binding); host service `previewSelectedApplicationResource` `:164-171` | The REST routes reach the host service through this contract and binding; `previewSelectedApplicationResource` and `listAvailableExecutionResources` are picked and bound for the two routes this design removes | Both entries leave the contract and the binding; the host-service preview is removed; the host-service listing stays for the engine (AF-09) |
| AF-21 | `application-launch-resource-baseline-builder.ts:59-66,72-90,280-325` | Layers resolve first-wins; a team's own default layer comes before each member agent's default, so every leaf of a team carries the team's runtime and model. A team scope without runtime and model is `PACKAGE_DEFAULT_INCOMPLETE` (`application-launch-configuration-service.ts:310-319`). An `llmConfig` layer applies only when its runtime/model equal the resolved ones (`resolveAtomicLlmConfig`) | In a valid package the members never differ from the team in the baseline, so "Each member's own" (spec `emptyModelLabel`) cannot occur; the node already ties model settings to their model in the baseline |
| AF-22 | Reviewer's read-only check (ARCH-REV-001, `design-review-report.md` Data Contract and Persisted-Data verdicts): this node's `__autobyteus_resource_configurations` rows of lead-radar (`leadFinder`) and brief-studio (`draftingTeam`); proofline has no table; `registry.json` `rootPath` of listing installs | `resource_ref_json` NULL in both rows; profiles in the current shape; brief-studio `memberProfiles` list every member with identity fields only. Listing installs keep a version-free root (`.../listing/autobyteus/<app>`), and the bundle-local `agentDefinitionId` encodes that root, so member agent IDs stay stable across a listing update (UC-003); a folder install moved to another path changes every member's agent ID | Directly Usable decision; realignment keeps members after an update; a moved folder install's saved member settings are dropped (accepted loss, REQ-015) |
| AF-23 | `autobyteus-web/utils/runSettings/memberOverrides.ts:20-24,52-66`; `stores/chatDraftStore.ts:405-425` | Normal runs: a member on its parent's model saves `llmConfig` only; runtime/model are pinned only for a member seeded from its own definition default. A parent Model choice applies that model's defaults to the parent. Normal-run drafts are used once, at launch | Basis for the member rule in the design (app settings persist across app updates, unlike a run draft) |
| AF-24 | `autobyteus-web/utils/application/applicationLaunchReadinessNotice.ts:59-63` | `slotLetsUserChoose` reads `supportedLaunchConfig`; always true under REQ-013 | Function and its branch removed |
| AF-25 | `application-provider-credential-readiness-adapter.ts:104-106,151-155` (unchanged since autobyteus-55, 017ab39c28); `agent-runtime-sign-in-reader.ts:28-51`; `antigravity-agent-runtime-strategy.ts:42-52` (`agy models`), `grok-agent-runtime-strategy.ts:33-41` (`grok models`); web `applicationLaunchReadinessNotice.ts:12-17`; CRR-002 (CR-005) and API-REV-001 (API-06), with a measured control (`required: false` skips the check) | App launch readiness maps `antigravity_cli` and `grok_build` to `unsupported` → never configured, so every app agent or team on these runtimes is refused ("Credential readiness is unsupported for model runtime 'antigravity_cli'"), even when signed in. The one owner of runtime sign-in (`AgentRuntimeSignInReader`, also used by Settings › Agent Runtimes) already reads both; the web notice already has their sign-in commands. At base the check reached only `required: true` entries; REQ-014 makes every entry count, and REQ-013 lets the owner pick any runtime, so the gap now blocks real use | Readiness reads Antigravity and Grok sign-in through the reader, like Claude (SR-008) |
| AF-26 | `application-launch-host-capability-validator.ts:86-97` (availability first; `!enabled` → `RUNTIME_UNAVAILABLE` + `RUNTIME_NOT_AVAILABLE`, `continue`); `runtime-availability-service.ts:18-22,110-119` (Antigravity availability runs `agy models`; a signed-out answer gives `enabled: false, signedOut: true`); `launch-preferences/launch-usability-check.ts:222-228` (normal launches read `signedOut` first: "a signed-out runtime is never unavailable", autobyteus-22 SR-004); ARCH-REV-003 AR-006, AR-007 | For apps, a signed-out Antigravity stops at the availability step as "unavailable" (the notice says to install it), and the credential step is never reached. Grok's availability is not sign-in based, so its sign-in read is reached. Antigravity's `agy models` already runs in availability and in the catalog on each check; the sign-in read adds a third run | Validator maps `availability.signedOut` to `RUNTIME_AUTHENTICATION_UNAVAILABLE` with `SIGN_IN_REQUIRED` (SR-009) |

## Requirement Implications

- The setting gates only the web client (8 places) and the GraphQL pair; removing it is a web change plus a server removal and a `.env` line retirement.
- Everything the Settings section does already exists in stores the page can reuse; the merge is a UI recomposition with no new server data.
- A phone is unaffected (no Applications in the mobile runtime).

## Notes For Architecture Design

- Reuse `applicationListingStore`, `applicationPackagesStore`, `applicationStore`; join by package ID.
- Move `components/settings/applications/*` to `components/applications/…`; delete `ApplicationsManager.vue`, `ApplicationsFeatureToggleCard.vue` (keep "Show application runs" as its own card), `FeatureCapabilityToggleCard.vue` (only user), `applicationsCapabilityStore.ts`, the middleware (only entry), the capability GraphQL documents and generated types.
- Server: delete `application-capability/`, the resolver, wiring; add `ENABLE_APPLICATIONS` to `retiredSettingNames`; delete `hasDiscoverableApplications`.
- Count effective lines of `pages/applications/index.vue` and the moved cards against 500.

## History of `supportedLaunchConfig` (2026-12-11, founder's question "why was it created")

| Date | Source | Finding |
| --- | --- | --- |
| 2026-04-20 | `tickets/done/application-owned-runtime-orchestration/design-spec.md` l.348-395 (commit 8009d88fe7) | Born as `supportedLaunchDefaults` on the first resource-slot contract: "only platform-owned launch fields that the generic host understands for this ticket". At that time the app host had only a small own editor, so each field was opt-in per slot to say which fields that editor could show. A capability list for a young host, not a product rule about locking users. |
| 2026-04-24 | `tickets/done/application-runtime-configuration-ux-cleanup/design-spec.md` l.72-105, 357 (commit b01d43a91f) | Renamed to `supportedLaunchConfig`, made per resource kind (AGENT / AGENT_TEAM); a kind without a declaration shows no editor. Same opt-in meaning. |
| 2026-07-29 | commit f86ea03c13 "enforce portable launch configuration" | `llmConfig` added to the flags (Brief Studio and others set it true); the node's normalizer refuses undeclared fields (`assertSupported`). |
| 2026-12-04 | `tickets/done/autobyteus-55-setup-without-default-runtime` | Setup offers "choose another runtime or model" only when the slot's flags allow it; FU-003 notes the folder flag is the only folder signal. |

Conclusion: an early-host mechanism that became a lock as a side effect. Every in-repo app sets the flags to true. The publisher's default runtime and model were never stored there; they come from the bundled agent's `agent-config.json` `defaultLaunchConfig`. Removing it (DEC-012, REQ-013) loses no publisher capability. FU-003's folder need is a separate, future declaration.
