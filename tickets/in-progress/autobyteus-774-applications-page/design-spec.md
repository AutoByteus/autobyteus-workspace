# Design Spec — autobyteus-774

## Solution And Approval Basis

- Current solution revision ID: SR-009 (SR-006: revision after ARCH-REV-001; SR-008: revision after CRR-002 CR-005, credential readiness for Antigravity and Grok; SR-009: revision after ARCH-REV-003, a signed-out runtime is reported as signed out)
- Approved requirements baseline: `requirements-doc.md` at SR-004 (UC-001..UC-014, REQ-001..REQ-016, AC-001..AC-018, DEC-001..DEC-015). Approved by the Solution Designer within the founder's direction, 2026-12-11; every `Needs user` decision answered by the founder (requirements-doc.md, Document Status).
- Behavior-defining supplements: Product UI/UX spec `applications-page-774` (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-page-774/ui-ux-spec.md`, VIS-001..VIS-032; design repository `personal` = `6e65ef26`, final design commit `4196021b`), confirmed by the founder 2026-12-11.
- User approval of the design: `Not required`. The Task does not ask for design approval. The data contract below needs no user decision: no migration, and nothing is deleted that the founder has not already accepted as lost (Data Continuity).
- Design status: `Ready`
- Canonical investigation notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page/investigation-notes.md`. Architecture findings are AF-01..AF-26 (AF-09 corrected and AF-20..AF-24 added in SR-006; AF-25 in SR-008; AF-26 in SR-009).
- Authorities read (design reading gate, all on 2026-12-11):
  - `.claude/skills/solution-designer/references/design-principles.md` (in full);
  - project `DESIGN.md` (in full; rules 7, 9 with exceptions 3 and 4, 10, 11, 13 apply);
  - `references/design-examples.md`, Example 4 (schema contraction, no migration);
  - `templates/design-spec-template.md`;
  - `autobyteus-server-ts/docs/design/data_migration_guideline.md` (persisted-data decision).
- Conflicts between the project's design principles and the general principles: none.
- Discrepancy noted, not acted on: the manifest parser rejects unknown top-level keys (`application-manifest.ts:432`), while DESIGN.md rule 9's fourth exception says "a reader ignores fields it does not know" for the package file a listing points at. This ticket makes only the agent/team entries tolerant, because those entries are what this ticket changes. Making the top-level keys tolerant would change the whole package format and is outside this ticket. This is not raised as a follow-up: no package needs it today.

## Current-State Read

- **Applications switch.** One node setting, `ENABLE_APPLICATIONS`, gates applications only in the web client:
  - the navigation entry;
  - the `/applications` route (middleware);
  - the catalog and host stores, which also gate the running-apps socket;
  - full mode;
  - Settings → Applications.

  On the server, the setting has a GraphQL query/mutation pair served by `application-capability/`. Its first read stores `true` or `false`, depending on whether any application is discoverable (`application-capability-service.ts:67-69`). The server's application lifecycle does not read the setting (requirements UC-012 evidence).
- **Installing.** All installing lives in `components/settings/ApplicationsManager.vue` (AF-17). It decides who is the owner, loads the packages, the signed list and the catalog, re-opens on a rebind, and lays out:
  - `ApplicationListingCard` (list apps);
  - `ApplicationSelfInstallPanel` (folder or file);
  - `ApplicationRemoveDialog`.

  The stores it uses already hold every operation and state (`applicationListingStore`, `applicationPackagesStore`, `applicationStore`). The Applications page (`pages/applications/index.vue`, 80 lines) lists installed apps only.
- **Configure panel (UC-014).** It is built on the 732 "slot" contract.
  - A manifest entry declares a job name and description, allowed kinds and sources, `required`, `supportedLaunchConfig` and an optional default (AF-01).
  - The node computes a package baseline. It also computes a "selected resource" baseline for a saved other resource (AF-05), refuses fields the entry does not allow (AF-07), and refuses a saved team whose members changed (AF-07).
  - The web has its own editors (AF-16). They show Runtime and Model only, and two of them are over 500 lines. Two REST routes exist only for the chooser era: the selection preview and the list of available resources (AF-08).
  - Every real package lists exactly one entry of one kind, `required: true`, naming its own bundled agent or team (AF-02, AF-03).
- **Constraints.**
  - The owner rule is unchanged (QR-002).
  - Installed packages on disk are saved data and must still be read (DESIGN.md rule 9, last sentence; rule 7). The listing package file is frozen (rule 9, fourth exception).
  - The devkit's engine entry is frozen. `configureStandaloneApplication` does not touch agent/team entries (AF-19).
  - Files stay at most 500 effective lines (code-reviewer standard; lesson L12).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale:
  - Five packages change: server, web, SDK contracts, devkit tests and docs, and three in-repo apps' `application.json`.
  - About 30 production files are modified, added or removed in the web, and about 15 in the server (file mapping below).
  - The work spans three subsystems: application capability removal, the Applications page and Settings, and the launch-configuration contract.
- Architectural risk: `High`
- Risk rationale:
  - It changes a published SDK contract (`ApplicationExecutionResourceSlotDeclaration`, `ApplicationExecutionResourceOverride`, `ApplicationLaunchSlotView`, issue codes).
  - It changes the node's REST launch-configuration surface (two routes removed, PUT body changed).
  - It changes a persisted-data read rule: `resource_ref_json` is ignored, and saved member settings are realigned.
  - The package parser becomes tolerant inside entries, which keeps Lead Radar installable.
  - The client-wide feature gate is removed.
  - The Configure panel is rewritten onto a shared component family that normal runs also use.
- Escalation trigger:
  - Implementation finds a published or installed package, or a stored row, that the new contract cannot read.
  - Or the run settings components need more than the two additions this design takes from the Product spec (approval-less member summary; no avatar indent below 640 px).
  - Or an app backend in or outside the repo reads `selectedResourceBaseline`, `savedOverride.executionResourceRef`, or an issue code being removed.
  - In any of these cases, return to the Solution Designer as `Design Impact`.

## Architecture Investigation Evidence

| Source | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Read | AF-01 `application-manifest.ts:323-406` | Strict entry parser; `name` required; default optional | Tolerant entry reader; default required and bundle-owned | None |
| Read (installed data) | AF-02 Lead Radar `application.json` | Carries every retired key | The parser must ignore them | Other publishers: none today (DEC-010) |
| Read | AF-03 in-repo manifests | One entry each, required, bundle default | Every entry required; manifests cut to `{slotKey, defaultExecutionResourceRef}` | None |
| Read | AF-04, AF-05 `application-launch-configuration-service.ts` | `required` filter; selection preview; other-resource evaluation | Removed | None |
| Read | AF-06 store and reader | `resource_ref_json` beside the profile | Ignored on read; written NULL | None |
| Read | AF-07 normalizer | `assertSupported`, `assertCurrentTopology` | Replaced by no restriction and realignment | None |
| Read | AF-08 REST routes | Preview and available lists are read only by the Configure panel | Routes removed | None |
| Read | AF-09 engine capability (`application-engine-context-capability-handler.ts:61`) | `agentResources.listAvailable` is a separate SDK capability | Kept; FU-002 | Whether outside apps use it |
| Read | AF-20 REST contract `application-platform-runtime-contracts.ts:43-49`, binding `build-application-platform-runtime.ts:309-320`, host-service preview `:164-171` | The two removed routes are served through this contract and binding | Both entries removed from contract and binding; host-service preview removed | None |
| Read | AF-21 baseline layering | Team default wins over member agent defaults; team scope must have a model; `llmConfig` layers are atomic with their model | No "Each member's own" state; the web member rule ties settings to their model like the baseline does | None |
| Read (stored data, reviewer) | AF-22 saved rows and `registry.json` | Current-shape rows, `resource_ref_json` NULL; member agent IDs stable across listing updates | Directly Usable; realignment keeps members after UC-003 | None |
| Read | AF-23 `memberOverrides.ts`, `chatDraftStore.ts` | Normal runs save member `llmConfig` alone; run drafts are used once | Member rule (deliberately different, reasoned) | None |
| Read | AF-10 GraphQL `executionResourceSlots { slotKey required }` | The web maps it into the catalog entry, and no web code reads it after that (grep: no reader outside `applicationStore.ts`) | Field and type removed (dead after this change) | None |
| Read | AF-11 resolver; builder `:162-180` resolves the same resource | Owner of resource names | The service resolves each entry's resource once and passes it to the builder; `resourceName` comes from that one resolution | None |
| Read | AF-13 overlay | Settings without a model apply to the inherited model | The web saves model settings with their model | Rows saved by the old web (residual, R-003) |
| Read | AF-14, AF-15 run settings | Normal-run behavior and card | Reused; two of the spec's three additions (the third, `emptyModelLabel`, has no producer: AF-21) | None |
| Read | AF-17 `ApplicationsManager.vue` | Owner rule and loading sequence | Moved to the page store | None |
| Read | `file-application-bundle-provider.ts:151-170, 236-245, 343-370` | Validates that a bundle default's `localId` exists. An invalid package becomes a catalog diagnostic; other packages are unaffected | A package without a bundle default is refused or diagnosed at the parser (rule 7 holds) | None |
| Read | `application-launch-override-overlay.ts:40,52,234` | A member absent from `memberProfiles` follows the team | Realignment only filters; nothing is added | None |
| Read | `app-config-setting-policy.ts:13-19`, `app-config.ts:528,546` | Retired settings: removed from `.env` at start; writes refused | `ENABLE_APPLICATIONS` added | None |
| Read | `autobyteus-server-ts/tests/architecture/web-generated-graphql-current.test.ts` | Generated web GraphQL types must match the schema | Regenerate after the GraphQL removals | None |

## Intended Change

1. Remove the Applications switch from client and node; retire the stored line.
2. Merge Settings → Applications into the Applications page, following the approved UI/UX spec.
3. Rebuild the Configure panel on the run settings card.
4. Cut the agent/team entry and the launch-configuration contract to what is used: the app's own agent or team, always used, unrestricted, shown by its own name. Saved member settings follow a changed team.

## Change Scope (Mandatory)

- **In scope.** UC-001..UC-007, UC-009, UC-010 and UC-014. UC-008 and UC-011..UC-013 keep working without the switch. The areas:
  - **Server.** Application capability removal; retired setting; manifest entry parser; launch configuration (service, baseline builder, normalizer, stored reader, standalone validator, bundle provider default check); REST launch-configuration routes with their platform-runtime contract and binding; GraphQL application type.
  - **SDK contracts.** `manifests.ts`, `execution-resources.ts` and the README.
  - **Devkit.** Tests and README only.
  - **In-repo apps.** `application.json` entries; README mentions.
  - **Web.** Capability store, middleware, gates and Settings section removal; the Applications page, its cards, dialogs and page store; the "Show application runs" card; the Configure panel and its editors and helpers; two run-settings additions; localization.
  - **Docs.** Every doc and text that names the switch, Settings → Applications or the retired entry keys (AC-011).
  - **Design cases.** `docs/design-cases.md` gains Cases 46 and 47 (from ARCH-REV-001; already written in the worktree by the Solution Designer).
- **Derived consumers** of the changed entry and view (Principle 14):
  - Readiness: every entry counts.
  - Web readiness notices use `resourceName`; `slotLetsUserChoose` goes (AF-24).
  - The standalone validator: every entry is required, so its `required` branch goes.
  - GraphQL `executionResourceSlots`: removed.
  - Brief Studio and Socratic Math Teacher backends (`requireRunnable(slotKey)` then `executionResourceRef`): unchanged; the ref is now always the bundle default.
  - Effective configuration: unchanged shape.
  - The baseline: `SELECTED_RESOURCE_*` provenance removed.
- **Deliberately left alone:**
  - the signed list, its fetch and its signature;
  - the app page `/applications/<id>`, full mode and agent activity (UC-011);
  - the app-backend capability `agentResources.listAvailable` and the `shared` ref form used by `startAgent`/`startAgentTeam` (AF-09; FU-002);
  - definition forms (FU-001);
  - the top-level manifest key strictness (see the discrepancy above);
  - the `launch_defaults_json` legacy column handling;
  - `APPLICATION_MANIFEST_VERSION` (stays `"5"`: old packages stay valid; new packages may omit keys);
  - the phone.
- **Follow-ups:** FU-001 (definition forms) and FU-002 (the app-backend resource listing and `shared` refs, unused in-repo).

## Terminology

- **Entry** (code: execution resource slot): one item of `application.json` `executionResourceSlots`. It names one agent or team the app owns. After this change it holds `slotKey` and `defaultExecutionResourceRef` only. The UI never names it; the UI shows the agent's or team's own name (REQ-016).
- **Saved settings** (code: saved launch override): the owner's Configure choices for one entry, one row in `__autobyteus_resource_configurations`.
- **Realign:** keep a saved member's settings only while a member with the same address and the same agent is still in the app's team.
- The code identifiers `slotKey` and `executionResourceSlots` are kept. They are frozen names of the package format (rule 9, fourth exception) and of app backends' `requireRunnable(slotKey)`. Renaming them would break installed packages. This is a deliberate naming deviation, listed in the health assessment.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `pages/applications/index.vue` → catalog only. The list is in Settings (`ApplicationsManager` → `applicationListingStore.open`) (AF-17) | `pages/applications/index.vue` → `applicationsPageStore.open` → catalog (all windows), listing and packages (owner) → Installed and Available sections | DS-001 |
| UC-002 | Changed (moved) | `ApplicationListingCard` → `listing.install` | `ApplicationAvailableCard` → `applicationsPageStore.install` → `listing.install` → catalog and packages refresh → "Installed" mark | DS-002 |
| UC-003 | Changed (moved) | `ApplicationListingCard` → `listing.update` | `ApplicationCard` Update → `applicationsPageStore.update` → `listing.update` → refresh | DS-002 |
| UC-004 | Changed (moved) | `ApplicationsManager.askRemove` → `ApplicationRemoveDialog` → `listing.remove` / `packages.removeApplicationPackage` | `ApplicationCardMenu` → `applicationsPageStore.askRemove` → `ApplicationRemoveDialog` → `confirmRemove` → the same store calls; data kept (node unchanged) | DS-003 |
| UC-005, UC-006 | Changed (moved) | `ApplicationSelfInstallPanel` → `packages.installFile` / `importApplicationPackage`; Reload in its rows | `ApplicationInstallDialog` → `packages.installFile` / `importApplicationPackage` → refresh → mark. Reload: `ApplicationCardMenu` → `applicationsPageStore.reload` | DS-004 |
| UC-007 | Changed | Settings: owner note; page: installed apps | Page: installed cards without owner controls, plus the owner note. No owner-only request from a `needs_connecting` window | DS-001 |
| UC-008 | Passing through | `mobileFeatureGates.ts` | Same: the navigation entry stays gated by `isFeatureAvailableInRuntime('applicationIframe')` | — |
| UC-009 | Changed | `ApplicationCapabilityService` reads and writes `ENABLE_APPLICATIONS` | `AppConfig` drops the retired line at start and refuses writes (`retiredSettingNames`); no reader | DS-005 |
| UC-010 | Removed / Changed | `pages/settings.vue` Applications section; `ApplicationsFeatureToggleCard` | No section; `ApplicationRunsCard` in Server Settings → Basics | DS-006 |
| UC-011 | Passing through | Host store, full mode, strip and rows, gated by the capability | The same components, no gate; the running-apps socket always connects on the desktop (DEC-006) | DS-009 |
| UC-012 | Passing through | Nothing at start; list fetched when Settings opens | The list is fetched when an owner opens the page or installs or updates | DS-001 |
| UC-013 | Passing through | `ApplicationsManager` rebinding watch | Page rebinding watch → `applicationsPageStore.open` | DS-001 |
| UC-014 | New | `ApplicationLaunchSetupPanel` → GET view, POST preview, GET available → slot, agent and team editors → PUT {ref, override} → service (preview, other resource, restriction, stale refusal) | Panel → GET view → `ApplicationExecutionResourceSlotEditor` (`resourceName`) → agent or team editor on `RunSettingsCard` and `RunMembersSection` → PUT {launchOverride} → service (own resource only, no restriction, realign) | DS-007, DS-008, DS-010 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-page-774/ui-ux-spec.md` and `visual-references/VIS-001..VIS-032` | Normative UI | REQ-001..REQ-016 | Every visible detail; the Implementation Fidelity Boundary binds the reuse of `RunSettingsCard`, `RunMembersSection` and `RunMemberRow` | Approved (founder 2026-12-11) |
| Design repository `personal` `6e65ef26`, runbook `/Users/normy/autobyteus_org/autobyteus-web-design/ui-reference-runbook.md` | Runnable reference | same | Reference for layout and states. Its Pinia store, world, 4 s timer and `applicationRunSettings.ts` are not prescriptive. Its repository base differs from ours, so copy behavior, not files | Approved |
| `product-design-review-record.md` | Solution Designer review of rounds 10–11 | REQ-015, REQ-016 | The prototype's hidden job-name uses are not normative | Pass |
| `mock/` | Early sketch | DEC-001 | None (superseded) | Not normative |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement` (feature, plus behavior change, plus cleanup)
- Current design issue found: `Yes`
- Structural triggers that fire:
  - **One feature split across two owners.** Settings → Applications and the page both present apps. Response: one page composition plus one page store. The Settings section is removed.
  - **A capability list that became a lock.** `supportedLaunchConfig` (investigation notes, History). Response: removed from contract, parser, normalizer and UI.
  - **Unused contract breadth.** Optional entries, allowed kinds and sources, chooser-era routes, other-resource evaluation, job name (AF-01..AF-08). Response: a clean cut to the used shape.
  - **Duplicated UI policy.** The app editors re-implement run settings (AF-16 vs AF-15). Response: reuse the shared card family, with two of the spec's three additions (AF-21 rules out the third).
  - **Files over 500 lines.** `ApplicationTeamLaunchProfileEditor.vue` (515) and `application-launch-configuration-service.ts` (519 lines). Response: both shrink through removal. Implementation counts their effective lines at the end.
  - **A refusal state the user must repair.** `SAVED_MEMBER_TOPOLOGY_STALE`. Response: realignment.
- Deliberate deviations:
  - **Naming (Principle 9).** `slotKey`, `executionResourceSlots` and `defaultExecutionResourceRef` keep their code names, although the concept is now simply "the app's agent or team". Reason: they are names in published and installed package files and in app backends' `requireRunnable(slotKey)`. A rename would require reading two names forever, which rule 10 forbids, or breaking installed packages, which rule 9 and rule 7 forbid.
  - **Tolerant reader inside entries (Principle 16, clean cut).** The node ignores unknown keys inside an entry. Reason: installed packages are saved data, and the listing package is frozen. This is version-agnostic reading, not a dual path: no retired key has any meaning anywhere.
- Root cause classification: `Legacy Or Compatibility Pressure` (the chooser-era contract), plus `Duplicated Policy Or Coordination` (editors and Settings).
- Refactor needed now: `Yes`
- Evidence: AF-01..AF-17.
- Design response: as in Intended Change. The removals are in the Removal Plan.
- Refactor rationale: the Configure panel is rebuilt in this ticket (REQ-010). Building it on the old contract would need the chooser-era machinery that REQ-013/014/016 remove.
- Intentional deferrals: FU-001 and FU-002. R-003 (old llmConfig-only rows) is accepted, see Risks.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. The SDK types in `autobyteus-application-sdk-contracts/src/{manifests,execution-resources}.ts` are the code form.
- Shown to the user: carried in the result message to the founder after this design. No decision of his is needed: there is no migration, and the losses were already accepted in Data Continuity.

| Record / Message | Stored Where / Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Agent/team entry | `application.json` `executionResourceSlots[]` (package file; frozen) | `slotKey` (required, non-empty) | The app's handle for this agent or team | App author | Manifest parser; app backend `requireRunnable(slotKey)`; saved-settings row key |
| | | `defaultExecutionResourceRef` (required) `{source:"bundle", kind:"AGENT"\|"AGENT_TEAM", localId}` | The app's own agent or team; always used | App author | Parser (shape); bundle provider (localId exists); baseline builder |
| | | any other key (`name`, `description`, `required`, `allowedExecutionResourceKinds`, `allowedExecutionResourceSources`, `supportedLaunchConfig`, …) | None; ignored | Old packages | Nobody |
| Configuration view, per entry | REST GET `/applications/:id/execution-resource-configurations` → `slots[]` | `slot` `{slotKey, defaultExecutionResourceRef}` | The entry | Service | Web panel |
| | | `resourceName` (new) | The agent's or team's own name (resolver), or the ref's `localId` when it cannot be resolved | Service via resolver | Panel heading; readiness notices |
| | | `packageBaseline` | The app's own values (unchanged shape, minus `SELECTED_RESOURCE_*` provenance) | Baseline builder | Panel (inherited values) |
| | | `savedOverride` `{slotKey, launchOverride}` (`executionResourceRef` removed) | The owner's saved settings, realigned | Service | Panel draft |
| | | `savedOverrideState`, `effectiveConfiguration`, `issues`, `canResetToPackageDefaults`, `updatedAt` | Unchanged | Service | Panel; app backend (`effectiveConfiguration`) |
| | | `selectedResourceBaseline` | Removed | — | — |
| Save request | REST PUT `/applications/:id/execution-resource-configurations/:slotKey` | body `{launchOverride: ApplicationLaunchOverride \| null}` (`executionResourceRef` removed) | Replace the saved settings | Web panel | Service → normalizer → store |
| Launch override (unchanged shape) | inside the view, the PUT body and the stored row | AGENT `{kind, runtimeKind?, llmModelIdentifier?, llmConfig?, workspaceRootPath?}`; AGENT_TEAM `{kind, defaults{…}, memberProfiles[{memberAddress, displayName, agentDefinitionId, runtimeKind?, llmModelIdentifier?, llmConfig?}]}` | Fields present = owner's own value; absent = the app's value (a member: the team's). Web writing rule (Shape Guidance, rules W1–W6): an `llmConfig` is always saved in the same scope as the `runtimeKind` and `llmModelIdentifier` it was chosen for, so it never lands on a model it was not chosen for | Web panel | Normalizer, overlay |
| Saved-settings row | SQLite `__autobyteus_resource_configurations` (per app) | `slot_key`, `launch_profile_json`, `updated_at` used. `resource_ref_json` not read, written NULL. `launch_defaults_json` unchanged | One row per entry | Store | Stored reader |
| Issue | inside the view | codes removed: `SAVED_RESOURCE_UNAVAILABLE`, `SAVED_RESOURCE_NOT_ALLOWED`, `SAVED_MEMBER_TOPOLOGY_STALE`, `PACKAGE_RESOURCE_NOT_ALLOWED`, `PACKAGE_DEFAULT_MISSING`; field `staleMembers` removed | Remaining codes unchanged | Service | Web notices |
| Removed messages | REST | `POST …/:slotKey/selection-preview`; `GET /applications/:id/available-execution-resources`; SDK types `ApplicationLaunchSelectionPreview`, `ApplicationLaunchSelectionIssue` | — | — | — |
| Retired setting | node data folder `.env` | `ENABLE_APPLICATIONS` | None; the line is removed at start, and writes are refused | Old nodes | `AppConfig` retirement only |
| Removed GraphQL | `/graphql` | `applicationsCapability`, `setApplicationsEnabled`; `Application.executionResourceSlots` and its summary type | — | — | — |

- **Identities and relationships.**
  - An entry is identified by `(applicationId, slotKey)`. A saved-settings row has the key `slot_key` inside the app's own database, one row per entry or none.
  - The entry refers to one bundle resource by `localId`.
  - A team's `memberProfiles[i]` refers to a current team member by `memberAddress`, and holds the agent it was saved for (`agentDefinitionId`).
- **Invariants and lifecycle.**
  - Every entry has a bundle default whose `localId` exists. If not, the package is refused at install, import or devkit validate, and diagnosed at discovery. Other apps are unaffected (rule 7).
  - A row is created by PUT and removed by DELETE ("Reset to the app's settings") or when the app is removed. Remove keeps data (DEC-008), and rows live in app data.
  - When read, a row is realigned: duplicate addresses are still `SAVED_OVERRIDE_MALFORMED`. A member whose address is gone, or whose agent differs, is dropped. A current member without an entry follows the team. The same rule applies on PUT.
- **Examples.**
  - New-shape entry: `{"slotKey":"draftingTeam","defaultExecutionResourceRef":{"source":"bundle","kind":"AGENT_TEAM","localId":"brief-studio-team"}}`
  - Old entry (Lead Radar), read as `{"slotKey":"leadFinder","defaultExecutionResourceRef":{"source":"bundle","kind":"AGENT","localId":"lead-radar"}}`: `{"slotKey":"leadFinder","name":"Lead Finder","allowedExecutionResourceKinds":["AGENT"],"allowedExecutionResourceSources":["bundle","shared"],"required":true,"supportedLaunchConfig":{…},"defaultExecutionResourceRef":{"source":"bundle","kind":"AGENT","localId":"lead-radar"}}`
  - Refused: an entry without `defaultExecutionResourceRef`, or with `source:"shared"`. Message: `executionResourceSlots[0].defaultExecutionResourceRef must name the application's own agent or team (source "bundle").`
  - PUT body, team, Thinking changed on the inherited model: `{"launchOverride":{"kind":"AGENT_TEAM","defaults":{"runtimeKind":"codex_app_server","llmModelIdentifier":"gpt-5.6-luna","llmConfig":{"reasoning_effort":"high"}},"memberProfiles":[]}}`
  - Stored row from an old shared-team choice: `resource_ref_json={"source":"shared","kind":"AGENT_TEAM","definitionId":"t-9"}`, `launch_profile_json={"kind":"AGENT_TEAM","defaults":{"llmModelIdentifier":"m1"},"memberProfiles":[{"memberAddress":"/x","agentDefinitionId":"a-x",…}]}`. Read as: the app's own team, team model `m1`, member `/x` dropped unless the own team has `/x` with agent `a-x`.

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-014 | Install Lead Radar (old keys) | entry `slotKey`, `defaultExecutionResourceRef` | registry | Yes (tolerant entry reader) |
| UC-014 | Install a package with a `shared` default, or without a default | entry | — | Yes: refused with the parser's message |
| UC-014 | Open Configure | view: `resourceName`, `packageBaseline`, `savedOverride`, `issues` | — | Yes (`resourceName` added so a heading exists even when the baseline fails) |
| UC-014 | Change Model, Thinking, Folder; members | draft → PUT `{launchOverride}` | row `launch_profile_json`; `resource_ref_json` NULL | Yes |
| UC-014 | Thinking on the inherited model, then the app update changes its model | saved override with its own model | — | Yes: settings stay with the model they were chosen for (the web writing rule). Without the rule: No (AF-13) |
| UC-014 | Member Thinking, then team Model change in the same session (walk a) | draft member and team values | PUT: member without own fields; team with the new model | Yes (W5: the member follows; its Thinking is dropped with the old model) |
| UC-014 | Saved member Thinking, reopen, team Model change (walk b) | saved `memberProfiles[i]` `{runtimeKind, llmModelIdentifier, llmConfig}` equal to the team's model → shown as following | same as walk a | Yes (W4 display, W5 follow) |
| UC-014 | App update changes the team's own model while a member's Thinking is saved (walk c) | saved member values; new team baseline | — | Yes: the member keeps the model its Thinking was chosen for and shows "Customized ·" with Reset; other members follow the new model |
| UC-014 | App team changes (AC-017) | saved `memberProfiles` vs the current leaves | — | Yes (realign on read) |
| UC-014 | Old row chose another team (AC-016) | `launch_profile_json` only | — | Yes: the own team; matching members kept; team values kept |
| UC-014 | Reset | DELETE | row removed | Yes |
| UC-011 | App backend `requireRunnable(slotKey)` | `effectiveConfiguration` (ref = default) | — | Yes, unchanged |
| UC-009 | Node start with `ENABLE_APPLICATIONS=false` | `.env` | line removed | Yes |

- Checks run against existing data (read-only, 2026-12-11):
  - Lead Radar's installed `application.json` (AF-02) carries every retired key, and its default is bundle-owned. The new reader keeps it.
  - All three in-repo manifests (AF-03) satisfy the new shape after their retired keys are removed.
  - The overlay looks up members by address and falls back to the team (`application-launch-override-overlay.ts:40,52,234`), so realignment by filtering is enough.
  - The store's columns are nullable except `updated_at` (`application-launch-override-store.ts:42-48`), so writing NULL to `resource_ref_json` is valid.
- Stored rows (AF-22, read-only check run by the architecture reviewer in ARCH-REV-001 on this node, adopted here):
  - lead-radar `leadFinder` and brief-studio `draftingTeam` rows have `resource_ref_json` NULL and current-shape profiles;
  - brief-studio's `memberProfiles` list every member with identity fields only, which realignment keeps and the overlay treats as following the team;
  - proofline has no table.
  - Listing installs keep a version-free root, and the bundle-local `agentDefinitionId` encodes it, so member agent IDs stay stable across a listing update (UC-003) and realignment keeps their settings. A folder install moved to another path changes every member's agent ID; its saved member settings are dropped (REQ-015's accepted loss).
- Contract changes the validation caused:
  - `resourceName` added: the baseline cannot name the resource when it fails.
  - The web writing rule for `llmConfig` added (the app-update case), and in SR-006 extended to team members (walks a–c).
  - `PACKAGE_DEFAULT_MISSING` and `PACKAGE_RESOURCE_NOT_ALLOWED` moved from view-time issues to parse-time refusal, so the package's shape has one owner.

## Applications List Model (documented for reuse, e.g. by autobyteus-781)

This section only documents: it adds no design. It describes how the page composes what an installed or installable application is from three existing node reads. The server shapes are unchanged by this ticket, except the catalog entry's `executionResourceSlots` field, which is removed.

| Source (web store) | Node read | Owner-only? | Record and fields the page uses |
| --- | --- | --- | --- |
| Catalog (`applicationStore`) | GraphQL applications catalog | No: every window, including a non-owner one | **Installed application:** `id`, `packageId`, `name`, `description`, `iconAssetPath`. Running state comes from `applicationHostStore` (the running-apps socket) |
| Signed list (`applicationListingStore`) | GraphQL `applicationListing(refresh)`; fetched only when an owner opens the page, and at Install/Update | Yes | `status`: `VERIFIED` / `UNVERIFIED` / `UNREACHABLE`. **Listed application** (`ApplicationListingItem`): `listingId`, `name`, `description`, `publisher`, `version` (null when the verified list no longer holds an installed one), `icon`, `translations`, `needsNewerAutoByteus`, `installedPackageId`, `installedVersion`, `updateAvailable`, `busy`; plus the store's per-item `pending` and `failures` |
| Installs (`applicationPackagesStore`) | GraphQL application packages | Yes | **Install** (`ApplicationPackageListItem`): `packageId`, `displayName`, `sourceKind` (`BUILT_IN` / `LOCAL_PATH` / `LISTING` / `FILE`), `sourceSummary` (folder), `fileName` (file), `applicationCount`, `isPlatformOwned`, `isRemovable` |

**Joins.** Both use the package ID:
- catalog `packageId` ↔ install `packageId`;
- catalog `packageId` ↔ listing item `installedPackageId`.

**What the page derives:**
- **Installed card:** one per catalog entry.
  - Source: the install's `sourceKind`.
  - Update: offered when the joined listing item has `updateAvailable` (and not `needsNewerAutoByteus`).
  - Remove: offered when `isRemovable`.
  - Reload: offered for `LOCAL_PATH`.
  - Info: Version and Publisher, for list installs only.
  - Running: from the host store.
  - Page-only marks and failures: `applicationsPageStore`.
- **Available card:** one per listing item with `installedPackageId = null`. Install is offered unless `needsNewerAutoByteus`, and the item is busy or failed according to the listing store.
- **Page states:** the list's banner follows `status`. A window without the owner credential (`needs_connecting`, or an owner refusal) reads the catalog only: it gets installed cards without owner controls, plus the owner note.

A phone client that only lists and opens installed applications needs the catalog (and the running state) alone. The list and the installs are owner-only reads.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

Three stored subjects are affected.

### 1. `ENABLE_APPLICATIONS` line in a node's `.env`

- What and where: one line per node.
- Decision: `Discard or Rebuild`. The line is removed at start by the existing retired-setting mechanism; there is nothing to rebuild.
- Rationale: its meaning is gone (REQ-006). The mechanism is the existing precedent (`ENABLE_SKILL_IMPROVEMENT`).

### 2. Saved-settings rows (`__autobyteus_resource_configurations`)

- What and where: one row per configured entry per app, in the app's platform database. Low volume: at most one row per entry.
- Code-model change: `resource_ref_json` loses its meaning. `launch_profile_json` keeps its shape.
- Decision: `Directly Usable — No Migration` (design-examples Example 4).
- Rationale:
  - The reader ignores the obsolete column. The profile keeps its meaning against the app's own resource.
  - Members that no longer fit are dropped at read, and the next save writes the current shape.
  - A migration would rewrite rows only to drop a value nobody reads.
  - The losses are those the requirements accept (Data Continuity): an other-team choice, and settings of members that are gone.
  - Malformed rows keep today's per-app containment (`SAVED_OVERRIDE_MALFORMED`, rule 7).
- Supports AC-016 and AC-017.

### 3. Installed package manifests (`<data>/application-packages/...`)

- Decision: `Directly Usable — No Migration`.
- Rationale: the tolerant entry reader keeps every installed package valid when it has a bundle default. All known installed packages have one (AF-02, AF-03).

No migration plan is needed.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-007, UC-012, UC-013 | - | Route `/applications` | Installed and Available sections rendered | `applicationsPageStore` | One page, owner-correct loading |
| DS-002 | Primary End-to-End | UC-002, UC-003 | - | Install or Update click | Card shows the result | `applicationsPageStore` → `applicationListingStore` | Moved list actions |
| DS-003 | Primary End-to-End | UC-004 | - | ⋯ → Remove | App gone, data kept | `applicationsPageStore` | Confirmation and both sources |
| DS-004 | Primary End-to-End | UC-005, UC-006 | - | Install from a file or folder; Reload | Installed, replaced or reloaded mark | `ApplicationInstallDialog` → `applicationPackagesStore` | "Just like skills" |
| DS-005 | Primary End-to-End | UC-009 | - | Node start | `.env` without the line | `AppConfig` | Retirement |
| DS-006 | Bounded Local | UC-010 | DS-001 at the shell (Settings route) | Settings open | Sections and Basics cards | `pages/settings.vue` | Section removal |
| DS-007 | Primary End-to-End | UC-014 | - | Configure opens | Panel shows each agent or team with values | `ApplicationLaunchConfigurationService` (node), `ApplicationLaunchSetupPanel` (web) | Contract read |
| DS-008 | Primary End-to-End | UC-014 | - | Save | Row written, view returned | `ApplicationLaunchConfigurationService` | Contract write |
| DS-009 | Primary End-to-End | UC-011, UC-014 | - | App backend `requireRunnable(slotKey)` | Run started with the effective configuration | `ApplicationLaunchConfigurationService` | The app uses its own resource and the saved settings |
| DS-010 | Bounded Local | UC-014 | DS-007, DS-009 at manifest load (bundle provider) | Package read | Entry `{slotKey, default}` | `application-manifest.ts` | Frozen package, tolerant entries |
| DS-011 | Return-Event | UC-014 | DS-007 at the stored reader | Stored row | Realigned override | `application-launch-override-normalizer.ts` | REQ-015 |

**Area:**

- **Web.**
  - `pages/applications/index.vue`;
  - `stores/applicationsPageStore.ts`;
  - `stores/{applicationListingStore,applicationPackagesStore,applicationStore,applicationHostStore,nodeAccessStore,windowNodeContextStore,nodeStore,serverSettings}.ts`;
  - `components/applications/*` (cards, dialogs, menu, launch setup panel, `setup/*`);
  - `components/run-settings/{RunSettingsCard,RunMembersSection,RunMemberRow}.vue`;
  - `utils/application/*`;
  - `composables/useShellPrimaryNavigation.ts`;
  - `middleware/feature-flags.global.ts`;
  - `pages/settings.vue`;
  - `components/settings/{ApplicationsManager,ApplicationsFeatureToggleCard,FeatureCapabilityToggleCard,ServerSettingsBasicsPanel,ApplicationRunsCard}.vue`.
- **Server.**
  - `application-capability/*`;
  - `api/graphql/{schema,studio-application-api-services}.ts`, `api/graphql/types/{application-capability,application}.ts`;
  - `compositions/build-studio-server.ts`;
  - `services/server-settings-service.ts`;
  - `config/app-config-setting-policy.ts`;
  - `application-bundles/{utils/application-manifest,providers/file-application-bundle-provider,services/application-bundle-service}.ts`;
  - `application-platform/launch-configuration/*`;
  - `application-orchestration/{stores/application-launch-override-store,services/application-execution-resource-resolver,services/application-orchestration-host-service}.ts`;
  - `application-platform/runtime/{create-application-orchestration-services,application-platform-runtime-contracts,build-application-platform-runtime}.ts`;
  - `api/rest/application-execution-resources.ts`.
- **SDK, devkit and apps.** SDK `manifests.ts` and `execution-resources.ts`; devkit tests; app manifests.

## Primary Execution Spine(s)

- **DS-001.** `Route /applications -> pages/applications/index.vue -> applicationsPageStore.open() -> applicationStore.fetchApplications(true) [every window] -> nodeAccessStore.initialize() -> (owner window) applicationListingStore.open() + applicationPackagesStore.fetchApplicationPackages() -> page sections (ApplicationCard per catalog entry; ApplicationAvailableCard per listing item without installedPackageId)`
- **DS-002.** `ApplicationAvailableCard Install / ApplicationCard Update -> applicationsPageStore.install|update(listingId) -> applicationListingStore.install|update -> GraphQL listing mutation -> node listing service -> (success) applicationStore.fetchApplications(true) + packages fetch -> mark`
- **DS-003.** `ApplicationCardMenu Remove -> applicationsPageStore.askRemove(entry, package, listingItem) -> ApplicationRemoveDialog -> applicationsPageStore.confirmRemove() -> applicationListingStore.remove(item) | applicationPackagesStore.removeApplicationPackage(packageId) -> refresh`
- **DS-004.** `Page toolbar "Install from a file or folder" -> ApplicationInstallDialog -> applicationPackagesStore.installFile(file, replace) | importApplicationPackage(path) -> applicationsPageStore.afterInstall(packageId, mark)`. Reload: `ApplicationCardMenu Reload -> applicationsPageStore.reload(packageId) -> applicationPackagesStore.reloadApplicationPackage`
- **DS-005.** `server start -> AppConfig load -> retiredSettingNames contains ENABLE_APPLICATIONS -> line removed from .env; later write -> refused`
- **DS-007.** `ApplicationLaunchSetupPanel mount -> GET configurations -> ApplicationLaunchConfigurationService.getApplicationLaunchConfigurationView -> getDeclaredSlots (bundle) -> per entry: resolver name -> baselineBuilder.buildPackageBaseline(default ref) -> stored reader (launch profile) -> normalizer (DS-011) -> overlay -> host capability validator -> view -> panel -> ApplicationExecutionResourceSlotEditor (resourceName) -> Agent|Team editor -> RunSettingsCard (+ ApplicationFolderRow, RunMembersSection)`
- **DS-008.** `RunSettingsCard change -> editor -> applicationRunSettings.applyRunChange -> draft -> panel Save -> PUT {launchOverride} -> REST route -> service.upsertOverride -> normalizer (no restriction; realign) -> overrideStore.upsert (resource_ref_json NULL) -> view`
- **DS-009.** `app backend context.agentResources.requireRunnable(slotKey) -> engine capability handler -> orchestration host service -> service.requireRunnableConfiguration -> same evaluation as DS-007 -> effectiveConfiguration -> startAgent|startAgentTeam`

## Return Or Event Spine(s) (If Applicable)

- **DS-011,** attached to DS-007 and DS-008 at the normalizer: `stored memberProfiles + current team leaves -> realignMembers -> kept members (same address and agent) -> overlay`. It emits nothing else: no issue and no stale list.

## Bounded Local / Internal Spines (If Applicable)

- **DS-010,** attached to DS-007 and DS-009 at the bundle provider's manifest load: `executionResourceSlots[i] -> require slotKey -> require defaultExecutionResourceRef {source "bundle", kind, localId} -> ignore other keys -> duplicate slotKey check -> provider: localId exists`. It matters because this is the only place the package shape is decided.
- **DS-006,** attached to DS-001 at the shell (Settings route): `pages/settings.vue sections (no applications) -> unknown ?section → default section`; `ServerSettingsBasicsPanel -> ApplicationRunsCard -> serverSettings AUTOBYTEUS_SHOW_APPLICATION_RUNS`.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The page shows installed apps at once from the catalog. An owner window then reads the signed list (fresh fetch) and the installs. The page joins them by package ID: installed cards get their source and Update; list apps without an install become Available cards. A window the node does not treat as the owner gets the owner note and no owner controls | catalog entry, listing item, package | `applicationsPageStore` | owner predicate; list banners; rebind |
| DS-002 | Install and Update run through the listing store as before. On success the page refreshes the catalog and installs and marks the card | listing item | `applicationsPageStore` | listing poll while busy (existing) |
| DS-003 | Remove always asks first. The dialog text depends on the source (list, file, folder, folder with several apps). Data is kept by the node | package | `applicationsPageStore` | failure reasons beside the card |
| DS-004 | The dialog offers a file (warning, then Replace if the same app exists) and a folder path. Reload re-reads a folder in place | package | dialog plus `applicationPackagesStore` | busy states |
| DS-007 | The node builds, per entry, the app's own baseline. It reads the saved profile alone, realigns it, overlays it, and checks the host. It names the resource by its own name. The web shows each agent or team once, with Model, Thinking (and option rows), Folder and, for a team, Members, using the run settings card | entry, baseline, saved override | service (node), panel (web) | readiness notices; runtime sign-in fix |
| DS-008 | A card change becomes profile fields. Model settings are saved with their model. Save PUTs the profile; the node accepts every field and realigns members | launch override | service | — |
| DS-009 | App backends start runs with the effective configuration of their own resource, unchanged | effective configuration | service | host capability |

## Spine Actors / Main-Line Nodes

- **Web:**
  - `pages/applications/index.vue`;
  - `applicationsPageStore`;
  - `applicationListingStore`, `applicationPackagesStore`, `applicationStore`;
  - `ApplicationLaunchSetupPanel`, `ApplicationExecutionResourceSlotEditor`, `ApplicationAgentLaunchProfileEditor`, `ApplicationTeamLaunchProfileEditor`;
  - `RunSettingsCard`, `RunMembersSection`.
- **Node:**
  - REST `application-execution-resources.ts`;
  - `ApplicationLaunchConfigurationService`;
  - `ApplicationLaunchResourceBaselineBuilder`;
  - the normalizer, overlay and store;
  - `application-manifest.ts`;
  - `AppConfig`.

## Ownership Map

```text
applicationsPageStore (autobyteus-web/stores/applicationsPageStore.ts; planned)
- Decides: whether this window acts as owner on the page (isOwner: not needs_connecting and no owner refusal from listing/packages, the rule moved from ApplicationsManager.vue:35-37); which source kind a Remove targets
- Holds or writes: page-only state: pending reload/remove per packageId, failures per packageId, card marks (installed/replaced/reloaded), the Remove target, opened flag
- Creates: none. Starts: the page's reads (open/refresh), the 4 s "Reloaded" mark timer (a design detail the spec allows; not prescribed)
- Publishes to: page components (reactive state)
- Used by: DS-001..DS-004
- Does not own: listing items, busy and failures of list actions (applicationListingStore); packages and their operations (applicationPackagesStore); the catalog (applicationStore); node access (nodeAccessStore)

pages/applications/index.vue (existing, modified)
- Decides: layout (sections, banners, empty states, owner note). Holds: dialog open flags. Starts: applicationsPageStore.open on mount and on windowNode.bindingRevision change; close on unmount
- Does not own: data joins beyond simple computed filters; any GraphQL

ApplicationInstallDialog (components/applications/ApplicationInstallDialog.vue; planned; replaces ApplicationSelfInstallPanel)
- Decides: file vs folder flow, warning, Replace prompt. Writes: through applicationPackagesStore. Does not own: package list

ApplicationCard / ApplicationAvailableCard / ApplicationCardMenu / ApplicationInfoDialog / ApplicationRemoveDialog (components/applications/; modified, planned, planned, planned, moved)
- Present one card or dialog; emit intents to applicationsPageStore. Info shows Version and Publisher for list installs only (DEC-009/010)

ApplicationRunsCard (components/settings/ApplicationRunsCard.vue; planned)
- Decides: nothing new; the "Show application runs" toggle moved out of ApplicationsFeatureToggleCard (same setting key and save path)

AppConfig retirement (autobyteus-server-ts/src/config/app-config-setting-policy.ts; existing, modified)
- Holds: retiredSettingNames (+ ENABLE_APPLICATIONS). Used by: DS-005

Manifest parser (application-bundles/utils/application-manifest.ts; existing, modified)
- Now: strict entry keys, name required, default optional, supportedLaunchConfig parsed
- After: entry = {slotKey, defaultExecutionResourceRef (bundle)}; other entry keys ignored; duplicate slotKey refused
- Does not own: localId existence (bundle provider)

ApplicationLaunchConfigurationService (application-platform/launch-configuration/application-launch-configuration-service.ts; existing, modified)
- Now: view with selectedResourceBaseline; preview; other-resource evaluation; required filter
- After: per entry, resolves the app's own resource once (resolver) and passes it to the builder; a resolve failure becomes the existing package issue `PACKAGE_RESOURCE_UNAVAILABLE` (the mapping moves here from the builder, `builder.ts:170-180`), with `resourceName` = the ref's `localId`; view per entry with resourceName (the resolved name, or the ref's localId when unresolvable); every entry counts toward readiness; stored row evaluated against the package baseline only; upsert takes {launchOverride}
- Does not own: names (resolver), overlay math (overlay), realign rule (normalizer), row I/O (store)

Normalizer (application-launch-override-normalizer.ts; existing, modified)
- Now: assertSupported per declaration; assertCurrentTopology throws SAVED_MEMBER_TOPOLOGY_STALE
- After: shape validation only (kinds, keys, types, duplicates → SAVED_OVERRIDE_MALFORMED); realignMembers keeps same-address-same-agent members

Baseline builder (application-launch-resource-baseline-builder.ts; existing, modified)
- After: builds from the resolved resource it receives; no resolver dependency; no allowed-kind/source checks; no SELECTED_RESOURCE provenance

Stored reader and store (application-launch-stored-override-reader.ts, application-orchestration/stores/application-launch-override-store.ts; modified)
- After: reader returns the launch profile cell only; store writes resource_ref_json = NULL and its write type has no executionResourceRef

Resolver (application-orchestration/services/application-execution-resource-resolver.ts; existing, reused)
- Owns resource names; listAvailableExecutionResources stays for the app-backend capability (AF-09)

Web launch helpers (utils/application/applicationRunSettings.ts planned; applicationLaunchProfile.ts modified; applicationLaunchReadinessNotice.ts modified)
- applicationRunSettings: card change/reset ↔ profile fields for agent, team and member scopes (W1–W6: settings saved with their model; values equal to the parent's read as following; members follow team model changes)
- applicationLaunchProfile: draft types, build-from-view, build-profile, unsaved-change check (resource-ref helpers removed)
```

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| REST `application-execution-resources.ts` | `ApplicationLaunchConfigurationService` | Transport, plus the owner check (`requireOwner`, unchanged) | Contract rules |
| `ApplicationFolderRow.vue` | `ApplicationWorkspaceRootSelector` | Lays the folder choice out as a run-settings row (spec) | Folder logic |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| Owner predicate | DS-001..DS-004 | page store | No owner-only request from a `needs_connecting` window; owner note | NA-7, QR-002 | Leaks owner controls |
| Listing poll while busy | DS-002 | listing store | Existing | — | — |
| Readiness notices | DS-007 | panel | Group issues by cause, named by `resourceName` | REQ-016 | — |
| Runtime catalogs and model schemas | DS-007, DS-008 | run settings card | Existing `useRunSettingsPresentation` | — | Duplicating it caused AF-16 |
| Host capability validation | DS-007, DS-009 | service | Existing | — | — |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places Searched | Existing Holder(s) | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| List, packages and catalog operations | install, listing, packages | `stores/` | `applicationListingStore.ts`, `applicationPackagesStore.ts`, `applicationStore.ts` | Reuse | — |
| Page-only action state | pending, marks, owner note | `stores/`, `components/settings/ApplicationsManager.vue` | ApplicationsManager component state (removed with it) | Create New `applicationsPageStore` | Cards, menu and dialogs share it; a component-local state would need props through three levels |
| Run settings UI | RunSettingsCard, members | `components/run-settings` | AF-15 | Reuse plus two additions | — |
| Profile ↔ card mapping | memberOverrides, applyModelOption | `utils/runSettings` | `memberOverrides.ts` works on `AgentConfigOverride` with tool approval and pins | Create New `utils/application/applicationRunSettings.ts`, reusing `modelOptions.ts` and `teamRunConfigUtils.modelConfigsEqual` | Different stored shape (app profile: no approval, blank = app value) |
| Resource name | name, summary | server resolver, baseline builder | `application-execution-resource-resolver.ts:41-101` | Reuse | — |
| Retired setting | retired | `app-config-setting-policy.ts` | `retiredSettingNames` | Extend | — |
| "Show application runs" | SHOW_APPLICATION_RUNS | web settings | `ApplicationsFeatureToggleCard.vue:57-86` | Move to `ApplicationRunsCard.vue` | Its card held the removed switch |
| Member realign | stale, topology | normalizer, overlay | `assertCurrentTopology` (refuses) | Replace in place | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| The app's agent or team | code `slot` / `executionResourceSlots` | No (chooser-era) | Yes in code | Medium | Kept (frozen; deviation recorded). Never shown in UI. New code says `resourceName`, "agent or team" |
| Resource name | `resourceName` | Yes | Yes | Low | — |
| Page store | `applicationsPageStore` | Yes | Yes | Low | — |
| Install dialog | `ApplicationInstallDialog` | Yes | Yes | Low | — |
| Runs card | `ApplicationRunsCard` | Yes | Matches the setting `AUTOBYTEUS_SHOW_APPLICATION_RUNS` | Low | — |
| Realign | `realignSavedMembers` | Yes | Glossary: add "Saved settings follow the team" under Applications if the glossary has a Configure entry | Low | Implementation checks GLOSSARY.md |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Who is the owner (page) | `ApplicationsManager.vue:35-37`; prototype `applicationsPageStore.isOwner` | One owner | `applicationsPageStore` | Manager removed |
| 1 | Busy and failure of list actions | `applicationListingStore` (pending, failures); page store | One owner | Listing store; page store holds only package reload/remove | — |
| 1 | Package shape (default present, bundle-owned) | parser; service `buildPackageBaseline` (`:278-302`); standalone validator (`:93-105`) | One owner | Parser (localId existence stays in the provider, which knows the bundle) | Service and validator checks removed |
| 1 | Resource name | resolver; baseline leaves `displayName`; manifest `name` | One owner | Resolver; manifest `name` ignored | `resourceName` from the resolver |
| 1 | Saved-member validity | normalizer `assertCurrentTopology`; web stale box | One owner | Normalizer (realign); web shows what it gets | Web stale handling removed |
| 1 | Run settings editing | app editors; run-settings card | One owner | Run-settings card | App editors become thin adapters |
| 2 | Inherited vs own values | overlay (node); `applicationRunSettings` (web) | Separate owners | The node applies saved fields; the web decides which fields to save. Different moments, and a requirement change touches one side only | — |
| 2 | `.env` line meaning | capability service; `AppConfig` | One owner | `AppConfig` (retirement) | Service removed |

Pass 3 found nothing new.

## Ownership Boundaries

- **Owner-only actions.** The node's `requireOwner` stays the authority. The page store only avoids sending requests a window cannot make.
- **Launch configuration.** The REST route is transport only. The service is the boundary for view, save and reset. The parser alone decides the package shape.
- **Run settings.** The app editors pass values and fields to the run-settings components and translate their events with `applicationRunSettings`. They do not re-implement menus, schemas or catalogs.

## Boundary Encapsulation Map

| Boundary | Internal Mechanisms | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `ApplicationLaunchConfigurationService` | baseline builder, stored reader, normalizer, overlay, validator, store | REST route, orchestration host service | REST or engine code reading the store or normalizer directly | Add a service method |
| `application-manifest.ts` | entry normalization | bundle provider | Other code reading raw manifest JSON | — |
| `applicationsPageStore` | joins the three stores' actions | page components | Cards calling the listing or packages stores for remove or reload directly | Add a store action |
| `RunSettingsCard` family | presentation, catalogs | app editors | App editors importing `ChatModelMenu` and similar directly | Card prop (as the spec's additions) |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `pages/applications/index.vue` | `stores/applicationsPageStore.ts`, the three app stores (read), `components/applications/*` | DS-001 | Allowed |
| `components/applications/{ApplicationCard,ApplicationAvailableCard,ApplicationCardMenu,ApplicationInstallDialog,ApplicationRemoveDialog,ApplicationInfoDialog}.vue` | `applicationsPageStore`, `applicationPackagesStore` (dialog), `applicationListingStore` (read state) | DS-002..DS-004 | Allowed |
| `components/applications/*` | `components/settings/*` | — | Forbidden (the moved files leave `settings/applications`) |
| `stores/applicationsPageStore.ts` | listing, packages and catalog stores, `nodeAccessStore`, `windowNodeContextStore` | DS-001..DS-004 | Allowed |
| `pages/applications/index.vue` | `stores/nodeStore.ts` (the node's name in the owner note, as `ApplicationsManager.vue:31` did) | DS-001 owner note | Allowed |
| any web file | `applicationsCapabilityStore`, capability GraphQL documents | — | Forbidden (removed) |
| `components/applications/setup/*Editor.vue` | `components/run-settings/{RunSettingsCard,RunMembersSection}.vue`, `utils/application/applicationRunSettings.ts`, `utils/runSettings/runMemberTree.ts` | DS-007, DS-008 | Allowed |
| `components/applications/setup/*` | `components/chat/ChatModelMenu.vue` and similar | — | Forbidden (use the card) |
| `components/run-settings/*` | `components/applications/*`, `utils/application/*` | — | Forbidden (shared stays app-agnostic) |
| REST `application-execution-resources.ts` | `ApplicationLaunchConfigurationService` (via the host service as today) | DS-007, DS-008 | Allowed |
| `application-launch-configuration-service.ts` | `ApplicationExecutionResourceResolver` (new constructor dependency, given by `create-application-orchestration-services.ts`) | DS-007 resolve the entry's resource and name | Allowed |
| `application-launch-resource-baseline-builder.ts` | `ApplicationExecutionResourceResolver` | — | Removed (the service resolves once) |
| `application-platform-runtime-contracts.ts` / `build-application-platform-runtime.ts` | host service `previewSelectedApplicationResource`, `listAvailableExecutionResources` | — | Removed (no REST spine uses them) |
| `application-launch-configuration-service.ts` | `application-launch-stored-override-reader.ts` `parseStoredExecutionResourceRef` | — | Forbidden (removed) |
| server code | `application-capability/*` | — | Forbidden (removed) |

Runtime contracts between files:

| Contract | Owner: Path | Files That Import It | Spine |
| --- | --- | --- | --- |
| `ApplicationLaunchConfigurationView` / `ApplicationLaunchSlotView` | SDK `execution-resources.ts` | server service, web panel and helpers, backend SDK re-export | DS-007 |
| `ApplicationExecutionResourceSlotDeclaration` | SDK `manifests.ts` | parser, provider, service, builder, web | DS-010 |

Collaborators: the service receives the resolver through its constructor from `create-application-orchestration-services.ts`, which already builds it (today for the builder, which no longer takes it). No new singleton. The move also answers the reviewer's suggestion: one resolver scan per entry per view, not two.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `GET /applications/:id/execution-resource-configurations` | app's entries | view | `applicationId` | shape per Data Contract |
| `PUT /applications/:id/execution-resource-configurations/:slotKey` | one entry's saved settings | replace | `(applicationId, slotKey)` | body `{launchOverride}` |
| `DELETE …/:slotKey` | same | reset | same | unchanged |
| `applicationsPageStore.open/refresh/install/update/askRemove/confirmRemove/reload/close` | page | actions | `listingId` / `packageId` | — |
| `applyRunChange/applyRunReset/profileValues` | one profile | card ↔ profile | profile plus parent values | `applicationRunSettings.ts` |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguity | Action |
| --- | --- | --- | --- | --- |
| REST configurations | Yes | Yes | Low | — |
| Page store actions | Yes | Yes (listing vs package IDs named per action) | Low | — |
| `applicationRunSettings` | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| Web applications page | page, cards, dialogs, page store | DS-001..DS-004 | Extend |
| Web settings | Settings sections, Basics cards | DS-006 | Modify |
| Web launch setup | Configure panel, editors, helpers | DS-007, DS-008 | Extend (rewrite on shared card) |
| Web run settings | shared card family | DS-007 | Extend (2 additions) |
| Server application bundles | manifest parser, provider | DS-010 | Modify |
| Server launch configuration | service, builder, normalizer, overlay, reader, store | DS-007..DS-009, DS-011 | Modify |
| Server config | retired settings | DS-005 | Extend |
| Server capability | `application-capability/` | — | Remove |
| SDK contracts | types | all | Modify |

## Draft File Responsibility Mapping

Settled. See the final mapping and the target table.

## Reusable Owned Structures Check

| Repeated Structure | Shared File | Owner | Why | Redundant Attrs Removed? | Overlaps Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Entry declaration | SDK `manifests.ts` | SDK | One type for node and web | Yes | Yes | A place for UI text |
| Card ↔ profile mapping (agent, team, member) | `utils/application/applicationRunSettings.ts` | web launch setup | Three editors share it | Yes | Yes | A copy of `memberOverrides.ts` |

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| `ApplicationExecutionResourceSlotDeclaration` | Yes | Yes (name, description, kinds, sources, required, supported) | Low | — |
| `ApplicationLaunchSlotView` | Yes | Yes (selectedResourceBaseline) | Low | `resourceName` is the only name |
| `ApplicationExecutionResourceOverride` | Yes | Yes (executionResourceRef) | Low | — |

## Final File Responsibility Mapping

See Target Subsystem / Folder / File Mapping. Each file has one concern, named in that table.

## Applied Patterns (If Any)

- **Tolerant reader** for agent/team entries (DS-010), confined to `application-manifest.ts`.
- **Adapter:** the app editors adapt the app profile shape to the shared run-settings card.

## Target Subsystem / Folder / File Mapping

Paths are relative to the worktree root. Unchanged files in the area are `Keep`.

### Server (`autobyteus-server-ts/src/…`)

| Path | Change | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- |
| `application-capability/domain/models.ts`, `application-capability/services/application-capability-service.ts` | Remove | — | — | nothing (always on) |
| `api/graphql/types/application-capability.ts` | Remove | — | — | — |
| `api/graphql/schema.ts` | Modify | drop `ApplicationCapabilityResolver` | — | — |
| `api/graphql/studio-application-api-services.ts` | Modify | drop `capabilityService` and its getter | — | — |
| `compositions/build-studio-server.ts` (417 lines) | Modify | drop the capability service wiring (`:24, :312`) | — | — |
| `services/server-settings-service.ts` | Modify | drop the `ENABLE_APPLICATIONS` registration (`:12, :166`); keep `SHOW_APPLICATION_RUNS` | — | — |
| `config/app-config-setting-policy.ts` | Modify | add `ENABLE_APPLICATIONS` to `retiredSettingNames`, with a comment naming the removed switch | — | — |
| `application-bundles/services/application-bundle-service.ts` | Modify | remove `hasDiscoverableApplications` (dead: its only caller is removed) | — | — |
| `application-bundles/utils/application-manifest.ts` | Modify | entry = `slotKey` and a required bundle `defaultExecutionResourceRef`; ignore other entry keys; remove `normalizeSupportedLaunchConfig`, the legacy-field rejection for entries, and the kinds/sources/required parsing | UI text, restrictions | — |
| `application-bundles/providers/file-application-bundle-provider.ts` | Modify | the default check no longer skips a missing or non-bundle default (`:155-157`): the parser guarantees it | — | — |
| `application-platform/launch-configuration/application-launch-configuration-service.ts` (519) | Modify | view with `resourceName`; remove `previewSelectedResourceBaseline`, `selectedResourceBaseline`, other-resource evaluation, the `required` filter, `PACKAGE_DEFAULT_MISSING` and `PACKAGE_RESOURCE_NOT_ALLOWED` issues; upsert `{launchOverride}`; new dependency on the resolver. Ends under 500 effective lines | ref selection | — |
| `…/application-launch-resource-baseline-builder.ts` | Modify | build from the entry's resource, which the service resolved and passes in (the builder no longer calls the resolver: one resolution per entry); remove the allowed-kind/source checks (`:227-236`), `SELECTED_RESOURCE_*` and the `provenance` input | — | — |
| `…/application-launch-override-normalizer.ts` | Modify | remove `assertSupported` and the declaration lookups; replace `assertCurrentTopology` with `realignSavedMembers` (returns kept members; duplicates are still malformed); the same rule on PUT | restriction | — |
| `…/application-launch-stored-override-reader.ts` | Modify | remove `parseStoredExecutionResourceRef` | — | — |
| `…/application-standalone-package-validator.ts` | Modify | remove the `required` branch (`:93-105`): every entry has a default by parse. It is the builder's second caller (`:83-104`): it resolves each entry's resource with its own resolver and passes it to `build`, as the service does. `validateStandaloneApplicationPackage`'s inputs and result stay unchanged (DESIGN rule 9, third exception) | — | — |
| `…/application-execution-resource-ref.ts` | Remove | — | — | nothing: its only callers (`application-launch-configuration-service.ts:144, :409`) are removed |
| `…/application-launch-override-overlay.ts`, `…-diagnostics.ts`, the current-model files, the portable files | Keep (the overlay's `SELECTED_RESOURCE` provenance references go if present) | — | — | — |
| `…/application-launch-host-capability-validator.ts` | Modify (SR-009, AF-26) | In the availability branch (`:86-97`): when `availability.signedOut`, push `RUNTIME_AUTHENTICATION_UNAVAILABLE` with the runtime's reason and cause `{ kind: "SIGN_IN_REQUIRED", runtimeKind }`, then `continue`; otherwise unchanged (`RUNTIME_UNAVAILABLE` + `RUNTIME_NOT_AVAILABLE`). This applies the existing launch rule "a signed-out runtime is never unavailable" (`launch-usability-check.ts:222-228`) to apps. Unit test: availability `{enabled:false, signedOut:true}` → sign-in issue with cause; `{enabled:false}` → not-available issue as today | Its own sign-in reads | — |
| `…/application-provider-credential-readiness-adapter.ts` | Modify (SR-008, AF-25) | The authority `claude_process` becomes `runtime_sign_in { runtimeKind: CLAUDE_AGENT_SDK \| ANTIGRAVITY_CLI \| GROK_BUILD }`: the runtime's own login, read by `signInReader.read(runtimeKind, { cwd: process.cwd() })`, `signedOut` → missing `SIGN_IN`, labelled by `agentRuntimeName(runtimeKind)`; cache key `[kind, runtimeKind]`. `ANTIGRAVITY_CLI` and `GROK_BUILD` no longer resolve to `unsupported`. `unsupported` stays for an AutoByteus model whose runtime has no credential owner. Codex (`codex_workspace`, per workspace) and DeepSeek (`deepseek_harness_key`, key missing) are unchanged. Unit test: both runtimes signed in → configured; signed out → `SIGN_IN` missing (the web notice shows `agy` / `grok login --oauth`, `applicationLaunchReadinessNotice.ts:12-17`); unknown → not configured, no cause; relayed node → the reader's relayed reading (Antigravity: cannot run relayed) | Its own sign-in reads (the reader owns them) | — |
| `application-orchestration/stores/application-launch-override-store.ts` | Modify | the write type has no `executionResourceRef`; `resource_ref_json` is written NULL; the hydrated record has no `executionResourceRef` | — | — |
| `application-platform/runtime/create-application-orchestration-services.ts` | Modify | pass the resolver to the service; the builder no longer receives it | — | — |
| `application-platform/runtime/application-platform-runtime-contracts.ts` | Modify | `ApplicationExecutionResourceRestContract` (`:43-49`) drops `previewSelectedApplicationResource` and `listAvailableExecutionResources` | — | — |
| `application-platform/runtime/build-application-platform-runtime.ts` (384) | Modify | the `executionResources` binding (`:309-320`) drops the same two entries | — | — |
| `api/rest/application-execution-resources.ts` (71) | Modify | remove the `selection-preview` and `available-execution-resources` routes; PUT reads `launchOverride` | — | — |
| `application-orchestration/services/application-orchestration-host-service.ts` | Modify | remove `previewSelectedApplicationResource` (`:164-171`); `upsertApplicationLaunchOverride` takes `{launchOverride}`; keep `listAvailableExecutionResources` for the engine capability (AF-09, FU-002) | — | — |
| `api/graphql/types/application.ts` | Modify | remove the `executionResourceSlots` field and its summary type | — | — |
| `application-engine/*`, `application-orchestration/services/application-execution-resource-resolver.ts` | Keep | — | — | — |
| `tests/unit/node-access/node-route-permissions.test.ts:84-85` (the routes are listed in this test only; `src/node-access` does not name them) | Modify | remove the two routes from the test's route list | — | — |

### SDK, devkit and apps

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/manifests.ts` | Modify | `ApplicationExecutionResourceSlotDeclaration = { slotKey: string; defaultExecutionResourceRef: ApplicationBundleExecutionResourceRef }`; remove the `ApplicationSupported*Declaration` types |
| `autobyteus-application-sdk-contracts/src/execution-resources.ts` | Modify | add `ApplicationBundleExecutionResourceRef` (= the bundle members of the ref union); override without `executionResourceRef`; view per Data Contract; remove the selection types, the removed codes, `staleMembers`, `SELECTED_RESOURCE_*`. Keep `ApplicationExecutionResourceRef` (with `shared`), the summary and `listAvailable` (FU-002) |
| `autobyteus-application-sdk-contracts/README.md`, `autobyteus-application-backend-sdk/README.md` (and `src/index.ts` re-exports of removed types) | Modify | — |
| `autobyteus-application-devkit/tests/application-devkit.test.mjs`, README | Modify | fixtures and text in the new shape; source unchanged (AF-18) |
| `applications/{brief-studio,computer-desk,socratic-math-teacher}/application.json` | Modify | entries `{slotKey, defaultExecutionResourceRef}` |
| `applications/brief-studio/README.md`, `applications/socratic-math-teacher/README.md` | Modify | text |
| `autobyteus-server-ts/tests/fixtures/application-configuration/application.json`, `build-package.mjs` fixtures | Modify | new shape. Keep one old-shape fixture for AC-016 (parser test) |

### Web (`autobyteus-web/…`)

| Path | Change | Responsibility | Replaced By |
| --- | --- | --- | --- |
| `stores/applicationsCapabilityStore.ts` | Remove | — | always on |
| `middleware/feature-flags.global.ts` | Remove | (the only gated route was `/applications`) | — |
| `graphql/queries/applicationCapabilityQueries.ts`, `graphql/mutations/applicationCapabilityMutations.ts` | Remove | — | — |
| `generated/graphql.ts` | Modify (regenerate) | — | — |
| `graphql/queries/applicationQueries.ts`, `stores/applicationStore.ts` | Modify | drop `executionResourceSlots`; drop the capability gates (`:128, :144-151, :220-227, :308-321`) | — |
| `stores/applicationHostStore.ts` | Modify | drop the gates (`:172-179, :380-398`); the socket connects on desktop always | — |
| `composables/useShellPrimaryNavigation.ts` | Modify | Applications shown when `isFeatureAvailableInRuntime('applicationIframe')` | — |
| `components/applications/fullMode/ApplicationFullModeHost.vue` | Modify | drop the capability watch (`:140-180`) | — |
| `stores/serverSettings.ts` | Modify | drop `ENABLE_APPLICATIONS` from `CAPABILITY_STORE_BY_SETTING_KEY`; if the map is then empty, remove it and its refresh (`:56-58, :392-394`) | — |
| `pages/settings.vue` (446) | Modify | remove the Applications section, its nav item and import; an unknown `section` falls to the default | — |
| `components/settings/ApplicationsManager.vue` | Remove | — | `pages/applications/index.vue` + `applicationsPageStore` |
| `components/settings/ApplicationsFeatureToggleCard.vue` | Remove | — | `ApplicationRunsCard.vue` |
| `components/settings/FeatureCapabilityToggleCard.vue` | Remove (its only user is `ApplicationsFeatureToggleCard.vue`, by grep) | — | — |
| `components/settings/ApplicationRunsCard.vue` | Add | "Show application runs", always usable | — |
| `components/settings/ServerSettingsBasicsPanel.vue` | Modify | use `ApplicationRunsCard` | — |
| `components/settings/applications/ApplicationListingCard.vue`, `ApplicationSelfInstallPanel.vue` | Remove | — | `ApplicationCard`, `ApplicationAvailableCard`, `ApplicationInstallDialog`, `ApplicationCardMenu` |
| `components/settings/applications/ApplicationRemoveDialog.vue` | Move → `components/applications/ApplicationRemoveDialog.vue` (texts per spec) | — | — |
| `pages/applications/index.vue` (80) | Modify | page composition per spec | — |
| `stores/applicationsPageStore.ts` | Add | per Ownership Map | — |
| `components/applications/ApplicationCard.vue` (135) | Modify | source line, Update, failure line, ⋯ menu (owner), marks | — |
| `components/applications/ApplicationAvailableCard.vue`, `ApplicationCardMenu.vue`, `ApplicationInfoDialog.vue`, `ApplicationInstallDialog.vue` | Add | per spec | — |
| `components/applications/ApplicationLaunchSetupPanel.vue` (502) | Modify (rewrite) | load view; one `ApplicationExecutionResourceSlotEditor` per entry; Save with PUT `{launchOverride}`, Reset with DELETE; configuration fields, links and readiness sections kept; no preview and no available-resources fetch | — |
| `components/applications/setup/ApplicationExecutionResourceSlotEditor.vue` (405) | Modify (rewrite) | heading = `view.resourceName`; agent or team editor by `view.slot.defaultExecutionResourceRef.kind`; no chooser, switch or tag | — |
| `components/applications/setup/ApplicationAgentLaunchProfileEditor.vue` (254) | Modify (rewrite) | `RunSettingsCard` fields `['model','thinking']` plus `ApplicationFolderRow` | — |
| `components/applications/setup/ApplicationTeamLaunchProfileEditor.vue` (515) | Modify (rewrite, under 500) | team `RunSettingsCard` (always the team's effective model), `ApplicationFolderRow`, `RunMembersSection`; team Model changes apply W5 to the members. Member nodes built with `runMemberTree.memberNode`. If the file nears 500 effective lines, move the member-node building into `utils/application/applicationTeamMemberNodes.ts` | — |
| `components/applications/setup/ApplicationFolderRow.vue` | Add | row layout for the folder | — |
| `components/applications/setup/ApplicationWorkspaceRootSelector.vue` | Keep | — | — |
| `components/applications/setup/ApplicationTeamMemberOverrideItem.vue` | Remove | — | `RunMembersSection` / `RunMemberRow` |
| `composables/useApplicationLaunchSelectionPreviews.ts` | Remove | — | — |
| `utils/application/applicationRunSettings.ts` | Add | card ↔ profile for agent, team and member scopes, with rules W1–W6 below | — |
| `utils/application/applicationLaunchProfile.ts` (420) | Modify | remove `MANIFEST_DEFAULT_SELECTION`, the resource-ref helpers (`isSameResourceRef`, `buildResourceRefKey`, `summaryToResourceRef`, `resourcesForSlot`, `resolveSelectedResourceRef`, `resolveEffectiveResourceRef`, `describeResourceRef`) and the selection-related draft fields; keep drafts, build-from-view, build-profile, unsaved-change and adopt | — |
| `utils/application/applicationLaunchReadinessNotice.ts` | Modify | names from `view.resourceName`; `slotNames` → `resourceNames`; remove `slotLetsUserChoose` (`:59-63`, reads `supportedLaunchConfig`; always true under REQ-013) and the branches that depend on it, keeping the "choose another runtime or model" wording as always offered | — |
| `utils/application/applicationSetupGate.ts` | Modify if it reads removed codes or fields | — | — |
| `components/run-settings/RunSettingsCard.vue` | Keep | spec addition 1 (`emptyModelLabel`) is not added: the state cannot occur on the node (AF-21; Shape Guidance) | — |
| `components/run-settings/RunMemberRow.vue`, `RunMembersSection.vue` | Modify | summary without tool approval when the approval field is not offered (addition 2); no avatar indent for an opened member below 640 px (addition 3) | — |
| `localization/messages/{en,zh-CN}/…` (`applications.ts`, `applicationsSettings.ts`, `settings.ts`, `serverSettingDescriptions.ts`, new `applicationsPage.ts`) | Modify / Add | texts per spec; remove texts of the switch, the section and the stale box | — |

### Docs (AC-011)

| Path | Change |
| --- | --- |
| `autobyteus-server-ts/docs/modules/application_capability.md` | Remove |
| `autobyteus-server-ts/docs/modules/{applications,application_listing,application_orchestration,application_backend_api_gateway}.md`, `docs/design/node_access_model.md` | Modify |
| `autobyteus-web/docs/{applications,settings}.md`, `autobyteus-web/README.md`, `docs/custom-application-development.md`, `GLOSSARY.md`, `RELEASE.md` (the stale "Settings → Applications" mentions only) | Modify |

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Note |
| --- | --- | --- | --- | --- |
| `components/applications/` | Mixed Justified | Yes | Low | Page cards and dialogs beside the existing app components; `setup/` keeps the Configure panel parts |
| `components/settings/applications/` | — | — | — | Removed (empty) |
| `application-platform/launch-configuration/` | Main-Line Domain-Control | Yes | Low | Unchanged layout |

## Derived Layering (If Useful)

N/A. The existing layers hold.

## Legacy Removal Policy (Mandatory)

- **Obsolete paths:**
  - the switch end to end;
  - Settings → Applications;
  - the selection preview and available-resources routes;
  - other-resource saved choices;
  - `supportedLaunchConfig`;
  - optional entries;
  - allowed kinds and sources;
  - the job name and description;
  - the stale-team refusal;
  - the app-specific editors' own controls.
- **Compatibility kept:** `None` beyond reading saved data, which is version-agnostic, not a dual path:
  - the tolerant entry reader (installed packages, frozen listing package);
  - ignoring `resource_ref_json`;
  - realignment, which is the new rule itself.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| Server `application-capability/*`, resolver, wiring, settings registration | REQ-006 | `retiredSettingNames` | GraphQL clean cut (DEC-003) |
| `ApplicationBundleService.hasDiscoverableApplications` | Dead: only the capability service called it | — | — |
| Web capability store, middleware, GraphQL documents, gates, nav filter, full-mode watch, settings refresh map entry | REQ-006 | — | — |
| `ApplicationsManager.vue`, `ApplicationListingCard.vue`, `ApplicationSelfInstallPanel.vue`, `ApplicationsFeatureToggleCard.vue`, `FeatureCapabilityToggleCard.vue` | REQ-001..REQ-003, REQ-007 | Page, cards, dialog, `ApplicationRunsCard` | — |
| REST `selection-preview`, `available-execution-resources`; their entries in `ApplicationExecutionResourceRestContract` and the `executionResources` binding; host-service `previewSelectedApplicationResource`; `application-execution-resource-ref.ts`; SDK selection types | Dead after REQ-014: no chooser | — | Engine `listAvailable` kept (FU-002) |
| Service `previewSelectedResourceBaseline`, other-resource evaluation, `selectedResourceBaseline`; reader `parseStoredExecutionResourceRef`; builder kind/source checks and `SELECTED_RESOURCE_*`; issue codes listed in the Data Contract | REQ-014 | Package baseline only | — |
| Normalizer `assertSupported`; SDK `ApplicationSupported*Declaration`; parser `normalizeSupportedLaunchConfig`; web `slotLetsUserChoose` | REQ-013 | — | — |
| `assertCurrentTopology`, `staleMembers`, `SAVED_MEMBER_TOPOLOGY_STALE`; the web stale box and its texts | REQ-015 | `realignSavedMembers` | — |
| Entry `name`, `description`, `required`, kinds, sources in SDK and parser; GraphQL `executionResourceSlots`; standalone validator `required` branch | REQ-014, REQ-016 | `resourceName` | — |
| Web `ApplicationTeamMemberOverrideItem.vue`, `useApplicationLaunchSelectionPreviews.ts`, resource-ref helpers in `applicationLaunchProfile.ts` | REQ-010, REQ-014 | run-settings card family | — |
| Tests and probes of removed behavior (capability store, middleware, manager, toggle card, preview, stale topology, selection; probes that stub `GetApplicationsCapability` or call `setApplicationsEnabled`) | Rule 11 | Tests of the new behavior | Remove stubs from about 10 unrelated probes |
| `autobyteus-server-ts/docs/modules/application_capability.md` | REQ-009 | — | — |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Plan |
| --- | --- | --- | --- |
| Keep the GraphQL capability query returning `true` | Old clients | Rejected | Removed (rule 9) |
| Keep `executionResourceRef` in PUT and the view, ignored | Old desktop against a new node | Rejected | Removed (rule 9) |
| Keep the preview and available routes | Same | Rejected | Removed |
| Bump `APPLICATION_MANIFEST_VERSION` and accept both versions | Package change | Rejected | No version change: the tolerant entry reader is version-agnostic; old and new packages are the same format with fewer keys |
| Migrate saved rows to drop `resource_ref_json` | Tidy data | Rejected | Ignored on read, NULL on write |
| Keep the stale-team box as fallback | Safety | Rejected | Realign |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Entry reading | `const slotKey = requiredString(entry.slotKey); const ref = requireBundleRef(entry.defaultExecutionResourceRef); return { slotKey, defaultExecutionResourceRef: ref };` (other keys untouched) | A list of retired keys checked one by one | Version-agnostic; no permanent mapping (rule 10) |
| Realign | `saved.filter(m => current.some(c => c.memberAddress === m.memberAddress && c.agentDefinitionId === m.agentDefinitionId))` | Adding entries for new members | The overlay already falls back to the team |
| Saving Thinking on the inherited model (agent, team or member) | scope `{runtimeKind, llmModelIdentifier, llmConfig}` with the parent's current model (W2) | `{llmConfig}` alone | After an app update, the settings stay with their model (AF-13); in the draft, W5 still lets members follow the team |
| Showing a saved model equal to its parent's | Following row (no Reset on Model); Thinking shows Reset if it differs (W4) | Model row shown as "own" | Matches the spec's visuals: only what the owner changed shows as changed |
| Owner-only requests | After `access.initialize()`, return before listing and packages reads when the window is `needs_connecting`; later owner actions check `isOwner` | Sending owner requests from a window known to hold no credential | No owner-only request from a window without the owner credential (NA-7) |

**Web saving and display rules** (`applicationRunSettings.ts`). They apply to three kinds of scope: the agent, the team, and a team member. A scope's *parent* is where its values come from when it sets none: for the agent and the team, the app's own values (`packageBaseline`); for a member, the team's current effective values (the team's saved values over the app's team scope). The rules:

- **W1, Model change.** Store the chosen runtime and model in the scope, and clear its `llmConfig` (the new model starts from its defaults, as a Model choice does in normal runs, AF-23). Choosing the parent's model clears all three fields (the scope follows again).
- **W2, Thinking or option change (any scope).** Store the new `llmConfig` together with the scope's current effective runtime and model in that same scope. If the new config equals the parent's and the scope's model is the parent's, clear all three instead.
- **W3, Reset.** Model or all: clear the three fields. Thinking or an option: recompute the config as the prototype does (`withoutModelOptions` / `onlyModelOptions` / `applyModelOption`), then apply W2.
- **W4, Display.** A scope whose saved runtime and model equal its parent's current values reads as following on the Model row (no "Customized" for Model, no Reset there). Its `llmConfig` shows as customized, with Reset, when it differs from the parent's. A member is "Customized ·" in the members list only when one of its rows differs from the team.
- **W5, Follow (the spec's "Members follow the team when it changes").** When the team's effective model changes in the draft (team Model choice, or team Model/all Reset), every member whose saved model equals the team's previous model, or that saves none, follows: its three fields are cleared, so its Thinking chosen for the old model goes with it. A member whose own model differs from the team's previous model keeps everything. The same applies after reopening, because W4/W5 compare values, not how they were saved.
- **W6, Saving.** `memberProfiles` holds the members with at least one own field (plus their identity fields). The agent and team scopes save their own fields in `launchOverride` / `defaults`. Folder: as today (`workspaceRootPath`).

Why this differs from normal runs (AF-23): normal runs save a member's Thinking alone, because a run draft is used once, at launch, while its parent model cannot change behind it. App settings persist, and an app update can change the app's own model. Saving the settings with their model makes the stored row mean the same thing after the update. The node's baseline already treats `llmConfig` as atomic with its model (`resolveAtomicLlmConfig`, AF-21). The visible behavior is the approved spec's: a scope whose model matches its parent reads as following (W4), and members follow team model changes (W5).

**"Each member's own" (spec addition `emptyModelLabel`).** The node cannot produce this state. A team's own default layer wins over its members' defaults, so every member of a valid package carries the team's model, and a team without a model is `PACKAGE_DEFAULT_INCOMPLETE` (AF-21). The team Model row therefore always shows the team's effective model. The panel does not need the label, and `RunSettingsCard` does not get the `emptyModelLabel` prop: a prop with no producer would be dead code. The spec lists this state as "text only; no fixture", so no reference picture depends on it.

Folder: as today (`workspaceRootPath` on the agent or team defaults).

## Change / Refactor Sequence

1. **SDK contracts:** the new types; the build fails where the code depends on removed types. That failure list is the work list.
2. **Server, package shape:** parser, provider, standalone validator; in-repo manifests and fixtures; devkit tests.
3. **Server, launch configuration:** builder, normalizer (realign), reader, store, service (`resourceName`, resolver dependency), REST routes, route permissions, GraphQL application type.
4. **Server, capability removal and retired setting.**
5. **Web, always on:** remove the store, middleware, gates, GraphQL documents; regenerate the GraphQL types.
6. **Web, page:** page store, page, cards, dialogs, moved Remove dialog; Settings section removal; `ApplicationRunsCard`.
7. **Web, Configure panel:** run-settings additions, `applicationRunSettings.ts`, editors, panel, readiness notice; remove the old helpers.
8. **Docs and localization;** `rg` check for AC-011 and for the removed identifiers (`supportedLaunchConfig`, `selectedResourceBaseline`, `SAVED_MEMBER_TOPOLOGY_STALE`, `applicationsCapability`, `ENABLE_APPLICATIONS` outside the retired list and its test).

No temporary seams.

## Key Tradeoffs

- **Moving the default checks to parse time.** Package refusal is stricter than a view issue. Every known package passes, and an invalid installed package is contained as a catalog diagnostic (rule 7). One owner for the package shape outweighs the per-view notice.
- **Keeping team values from an old other-team choice.** AC-016 requires only that the own team is used; the owner's model choice for this job is kept rather than thrown away. The requirements accept the loss but do not demand it.
- **A new page store vs component state.** Cards, menu and dialogs share action state across three levels. A store is the smallest clear owner.
- **Saving model settings with their model (W2) instead of a node-side check.** A node-side alternative would need the model each saved `llmConfig` was chosen for, which the stored profile does not carry, or schema checks in the overlay. W2 keeps the node unchanged and matches the baseline's own atomic rule (AF-21). This deliberately differs from normal runs, which save a member's Thinking alone because a run draft is used once (AF-23).

## Risks

- **R-001, R-002:** unchanged from the investigation; low.
- **R-003:** rows saved by the old web with `llmConfig` but no model keep today's overlay semantics. If an app update changes the app's model, those settings apply to the new model. Bounded: only rows saved before this change, and only until the next save. The runtime receives keys its model may not use. Accepted as low.
- **R-004:** an outside app backend that reads a removed view field or issue code. No in-repo app does (AF-09); listed apps run their own backends, and Lead Radar and Proofline read none of these (grep of the installed packages is part of the implementation checks). Escalation trigger.
- **R-006 (SR-008, corrected SR-009):** for Antigravity, each readiness check already runs `agy models` twice (availability, `runtime-availability-service.ts:110-119`, and the model catalog); the sign-in read adds a third run per check (shared within one check per authority, `application-launch-host-capability-validator.ts:167-176`), including the startup prepare before the server listens (`application-definition-runtime-readiness.ts:80`). Accepted: same command, bounded by the reader's time-outs; no cache is added. Low.
- **R-007 (SR-009, recorded from ARCH-REV-003):** on a relayed node, Antigravity's relayed reading is signed out ("cannot run on a relayed node") and maps to `SIGN_IN_REQUIRED`; normal runs report it the same way. Accepted as is.
- **R-005:** the Configure rewrite touches shared run-settings components that normal runs use. The two additions are prop-driven and default to today's behavior. The run-settings specs must stay green.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 owner, list unreachable | Pass | DS-001: catalog first, banner from the listing store, Try again = `listing.read(true)` |
| UC-002/003 incl. "needs newer", failure | Pass | Listing store states unchanged; cards render them |
| UC-004 list, file, folder, folder with several, built-in | Pass | `askRemove` kinds; built-in: no Remove in the menu (package `isRemovable`, `applicationPackagesStore.ts:38`) |
| UC-005/006 incl. Replace, bad path, Reload failure | Pass | Dialog and page store failures |
| UC-007 non-owner | Pass | A `needs_connecting` window sends no listing or packages request (`open()` returns after the access check, as in `ApplicationsManager.vue:113-115`). A window holding a credential that the node refuses gets `notOwner` from the first refusal, and the page then shows the owner note and no owner controls |
| UC-008 phone | Pass | The nav entry keeps the runtime gate |
| UC-009 `.env` false, true, none; write refused | Pass | `retiredSettingNames` |
| UC-010 incl. `?section=applications` | Pass | Default section |
| UC-011 socket always | Pass | Host store without gate |
| UC-012 no app, no page | Pass | No read at start; listing only from the page store |
| UC-013 rebind | Pass | Page watch → `open()` |
| UC-014 open, change, save, reset | Pass | DS-007, DS-008 |
| UC-014 package without a default, or shared | Pass | Parser refusal; installed one: catalog diagnostic |
| UC-014 app update changes the app's model (spec open point) | Fixed | W2 added (SR-005) |
| UC-014 walk (a): Brief Studio team on `gpt-5.6-luna`; owner sets Thinking High on member `/writer`, then chooses team Model M2, then saves | Fixed (SR-006, AR-002) | W2 stores `/writer` `{runtime, gpt-5.6-luna, {high}}`; W4 shows its Model as following and Thinking as customized. Team M2: W5 sees `/writer`'s model equal to the team's previous model, so it follows: its three fields are cleared; Thinking High goes with the old model. PUT: team defaults `{runtime, M2}` (W1, no `llmConfig`), no entry for `/writer` (W6). Spec l.190/l.248 hold |
| UC-014 walk (b): the row from walk (a) before the M2 change was saved; the owner reopens, then chooses team M2 | Fixed (SR-006) | Draft from the saved row: `/writer` saved model = team's model → W4 shows following, Thinking High customized. Team M2 → W5 clears `/writer`, as in (a). The result does not depend on whether the values were saved before |
| UC-014 walk (c): saved `/writer` `{runtime, gpt-5.6-luna, {high}}`, team values not saved; an app update changes the app's team model to M3 | Fixed (SR-006) | Node: overlay uses `/writer`'s own runtime and model with its config, so `/writer` runs `gpt-5.6-luna` with High (no foreign settings on M3). Other members run M3. Panel: `/writer`'s model differs from the team's (M3) → "Customized ·", Model Reset offered; Reset → follows M3 with M3's defaults. No warning and no repair step (REQ-015 spirit) |
| UC-014 member with its own different model, then team Model change | Pass | W5 keeps it (its model differed from the team's previous model) |
| UC-014 "Each member's own" state | Fixed (SR-006, AR-002) | The node cannot produce it (AF-21); no `emptyModelLabel` prop; the team Model row always shows the team's effective model |
| UC-014 team changes (AC-017) | Pass | DS-011 |
| UC-014 old other-team row (AC-016) | Pass | Reader ignores the ref |
| UC-014 / REQ-013: the owner sets an agent or team to Antigravity or Grok (or an app's own default is one of them), signed in, signed out, read fails | Fixed (SR-008, CRR-002 CR-005; walk corrected in SR-009, ARCH-REV-003 AR-006) | The validator's whole sequence per leaf: registered → availability → model catalog → credential. **Antigravity:** availability runs `agy models`. Signed in → enabled → catalog → credential (`runtime_sign_in`, signed in) → runnable. Signed out → availability `{enabled:false, signedOut:true}` → SR-009: `RUNTIME_AUTHENTICATION_UNAVAILABLE` + `SIGN_IN_REQUIRED` → the notice shows `agy`. Other `agy` failure → `RUNTIME_UNAVAILABLE` + `RUNTIME_NOT_AVAILABLE` (as today). **Grok:** availability is not sign-in based → catalog (its built-in list) → credential read through the reader: signed in → runnable; signed out → `SIGN_IN_REQUIRED` with `grok login --oauth`; read fails → not runnable, the runtime's reason, no cause. Before SR-008 both were refused even when signed in |
| Every check newly reached by a widened set (every entry now counts) | Fixed (SR-008, SR-009) | Walked the validator's whole sequence (registered, availability incl. `signedOut`, catalog, credential) for every `RuntimeKind` the owner can now choose: Codex, Claude, DeepSeek Harness and AutoByteus (API, OpenAI-compatible, Ollama, LM Studio) end in a read credential; Antigravity: signed out ends at availability → fixed by SR-009 to report sign-in; Antigravity and Grok credentials were `unsupported` → fixed by SR-008 |
| UC-014 package baseline fails: heading and notice names | Fixed | `resourceName` added |
| Overlap check settled | Pass | Passes 1–3 |
| Every dependency used by a spine step | Fixed (SR-006, AR-001, AR-003) | Resolver → service is the only new server edge, and builder → resolver goes; the REST contract and binding lose the two removed routes' entries; page → `nodeStore` (owner note) listed |
| Change inventory covers the area; each removal replaced | Fixed (SR-006, AR-001) | Added the platform-runtime contract and binding, the host-service preview, `application-execution-resource-ref.ts` (Remove) and `slotLetsUserChoose` |

## Guidance For Implementation

- Reproduction to start from: `None` (no bug). Start from the SDK type change (sequence step 1).
- Keep the Product spec and VIS-001..VIS-032 open while building the page and panel. Use the runnable reference for behavior, not files: its repository base differs from ours.
- Count effective lines at the end for `application-launch-configuration-service.ts`, `ApplicationTeamLaunchProfileEditor.vue`, `ApplicationLaunchSetupPanel.vue`, `pages/applications/index.vue`, `ApplicationCard.vue` and `pages/settings.vue`.
- Regenerate the web GraphQL types. `tests/architecture/web-generated-graphql-current.test.ts` pins them.
- Grep the two installed listing packages (`~/.autobyteus/server-data/application-packages/listing/**`) for the removed view fields and codes in their backends (R-004).
- Tests (rule 11; TESTING.md):
  - **Parser:** Lead Radar-shaped entry accepted; missing or shared default refused.
  - **Normalizer:** realign cases from AC-017; any field accepted (AC-015).
  - **Service:** `resourceName`, readiness of every entry, an old row with a shared ref (AC-016).
  - **App config:** `ENABLE_APPLICATIONS` retired (AC-008).
  - **Web specs:** page store (owner and non-owner), cards, dialog, Settings without the section, `ApplicationRunsCard`, `applicationRunSettings` rules W1–W6 with walks (a)–(c) as cases, editors on the card.
  - **Probes:** as in the requirements' AC verification column.
