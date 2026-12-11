# Design Review Report — autobyteus-774

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page/requirements-doc.md` (Approved, SR-004; REQ-017 added by SR-007)
- Upstream Investigation Notes: `.../investigation-notes.md` (AF-01..AF-26)
- Upstream Solution Revision Record: `.../solution-revision-record.md` (SR-001..SR-009)
- Reviewed Design Spec: `.../design-spec.md` (SR-009); also `docs/design-cases.md` Cases 46, 47, 48
- Supplemental Task Artifacts Reviewed: Product UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-page-774/ui-ux-spec.md` (VIS-001..VIS-032); `product-design-review-record.md`; `follow-ups.md`; `code-review-report.md` (CRR-002, CR-005); API/E2E evidence `/private/tmp/api774/wt/tickets/in-progress/autobyteus-774-applications-page/` (API-06)
- Relevant Solution Revision IDs: SR-004, SR-007 (requirements), SR-005, SR-006, SR-008, SR-009 (design)
- Architecture Review Revision Record: `.../architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: SR-009 revision for ARCH-REV-003 (AR-006, AR-007), 2026-12-11
- Prior Review Round Reviewed: 3 (ARCH-REV-003, Fail)
- Latest Authoritative Round: 4
- Current-State Evidence Basis: branch `codex/autobyteus-774-applications-page` at `b710b3f65c` (the SR-006 implementation is on it). Round 3 read the code the SR-008 path runs through: `application-launch-host-capability-validator.ts`, `application-provider-credential-readiness-adapter.ts`, `agent-runtime-sign-in-reader.ts`, `runtime-availability-service.ts`, `model-catalog-service.ts`, `antigravity-cli-capability.ts`, `grok-build-capability.ts`, `create-application-orchestration-services.ts:181-187`, `launch-usability-check.ts:222-250`, `application-definition-runtime-readiness.ts:78-110`, `application-platform-lifecycle.ts:42-80`, and web `applicationLaunchReadinessNotice.ts`.

(`...` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page`)

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: yes. The change touches a published SDK contract, the REST launch-configuration surface, a persisted read rule, the package parser, and a client-wide gate removal. It spans five packages.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. User approval of the design is `Not required`, and the direction allows that.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes. The approved basis is UC-001..UC-014, REQ-001..REQ-016, AC-001..AC-018 and DEC-001..DEC-015, plus the founder-confirmed UI/UX spec.
- Relevant existing behavior and evidence confirmed: yes. I opened `application-launch-configuration-service.ts` (whole), `application-launch-override-normalizer.ts` (whole), `application-launch-override-overlay.ts` (whole), `application-launch-resource-baseline-builder.ts` (whole), `application-manifest.ts:230-489`, `application-execution-resource-resolver.ts`, `application-standalone-package-validator.ts:80-139`, `file-application-bundle-provider.ts:151-170`, `ApplicationsManager.vue`, `RunSettingsCard.vue`, `RunMembersSection.vue`, `runMemberTree.ts:177-231`, `memberOverrides.ts:1-80`, `applicationLaunchReadinessNotice.ts:40-110`, `serverSettings.ts:57-59,392-394` and `app-config-setting-policy.ts`.
- Scope guardrail confirmed: yes. In Scope, Out Of Scope (FU-001, the listing, the app page), the Preserved Behavior Boundary and the Review Authority are all clear.
- Approved change, preserved behavior, and outside scope understood: yes.
- Every prospective blocking `Design Impact` finding is traceable: `Yes`. AR-001 traces to REQ-014/REQ-013 (removal of chooser-era routes; Change Scope). AR-002 traces to REQ-010, AC-013, UC-014 and the approved UI/UX spec.
- Remaining material ambiguity: none in the requirements. AR-002 is a design rule left open, not a requirements gap: the spec states the visible behavior.
- Use cases missing from the design: none. Side paths (list unreachable, needs newer, built-in Remove, `?section=applications`, non-owner, refused credential) and the passing-through flows (UC-008, UC-011..UC-013) are all present.
- Statements about existing code, opened at their lines:
  - Wrong: AF-09 cites `build-application-platform-runtime.ts:315` as the app-backend `listAvailable` capability. That line is the **REST** contract binding (`executionResources` bundle, `:309-320`, typed by `ApplicationExecutionResourceRestContract`, `application-platform-runtime-contracts.ts:43-49`). The engine path is `application-engine-context-capability-handler.ts:61` → `orchestration.listAvailableExecutionResources`. See AR-001.
  - Wrong: the Key Tradeoffs line says "normal runs already pin (DEC-009 of run settings)", and Shape Guidance rule 4 says "Same as normal runs". `memberOverrides.ts:20-24,52-66` saves only `llmConfig` for a member on its parent's model. It pins runtime and model only for a member seeded from its own definition default (`pinnedModel`). See AR-002.
  - All other cited lines hold (AF-01, AF-04..AF-08, AF-10..AF-13, AF-17, overlay `:233-246`, store `:42-48`, bundle provider `:155-157`, validator `:93-105`).

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass (`pages/applications/index.vue`, `ApplicationsManager.vue:105-117`) | Pass (DS-001) | Confirmed | — |
| UC-002, UC-003 | Changed (moved) | Pass | Pass (`applicationListingStore`) | Pass (DS-002) | Confirmed | — |
| UC-004 | Changed (moved) | Pass | Pass (`ApplicationsManager.vue:37-49`; `isRemovable`) | Pass (DS-003) | Confirmed | — |
| UC-005, UC-006 | Changed (moved) | Pass | Pass (`ApplicationSelfInstallPanel.vue:83-138`) | Pass (DS-004) | Confirmed | — |
| UC-007 | Changed | Pass | Pass (`ApplicationsManager.vue:33-35,105-107`) | Pass (DS-001) | Confirmed | — |
| UC-008 | Passing through | Pass | Pass (`mobileFeatureGates.ts`; nav `useShellPrimaryNavigation.ts:130`) | Pass | Confirmed | — |
| UC-009 | Changed | Pass | Pass (`app-config-setting-policy.ts:13-19`; the only remaining source reader is `application-capability/domain/models.ts:1`) | Pass (DS-005) | Confirmed | — |
| UC-010 | Removed / Changed | Pass | Pass | Pass (DS-006) | Confirmed | — |
| UC-011 | Passing through | Pass | Pass (`applicationHostStore.ts:172-179,380-398`; `ApplicationFullModeHost.vue:140-180`) | Pass (DS-009) | Confirmed | — |
| UC-012 | Passing through | Pass | Pass | Pass (DS-001) | Confirmed | — |
| UC-013 | Passing through | Pass | Pass (rebinding watch) | Pass (DS-001) | Confirmed | — |
| UC-014 | New | Pass (W1–W6 cover the agent, team and member scopes; SR-006) | Pass | Pass (DS-007..DS-011; walks a–c) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Internally Complete? | Consistent With Core Artifacts? | Status / Approval Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UI/UX spec `applications-page-774` | Pass | Pass | Pass | Fail on one point. The spec says "Members follow the team when it changes" (l.190) and "Choosing a team model sets it for every member that has none of its own" (l.248). Rule 2 of the design's web saving rules, applied to members, contradicts both | Pass | AR-002 |
| `product-design-review-record.md` | Pass | Pass | Pass | Pass | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |
| `mock/` | Pass (superseded) | Pass | N/A | N/A | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Design spec, Task Design Health Assessment | — |
| Root cause explicit | Pass | Legacy/compatibility pressure (chooser-era contract) plus duplicated policy (editors, Settings): AF-01..AF-17 | — |
| Refactor decision explicit | Pass | Refactor now | — |
| Refactor decision supported | Pass | The removal plan and the file mapping follow it | — |

## Data Contract Verdict

| Record / Message | Field Meaning / Writer / Reader | Identities / Lifecycle | Flows Walked With Examples | Checked Against Data / Dependencies | Layers Follow Without Mappings | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Agent/team entry (`application.json`) | Pass | Pass | Pass (Lead Radar old shape, new shape, refused shapes) | Pass. I re-read the installed Lead Radar manifest: one entry carrying every retired key, with a bundle default. No installed backend reads a removed field (grep of `application-packages/listing/**`) | Pass | Pass |
| Configuration view (`resourceName`, `savedOverride` without ref, no `selectedResourceBaseline`) | Pass | Pass | Pass | Pass | Pass | Pass |
| PUT body `{launchOverride}` | Pass | Pass | Pass | Pass | Pass | Pass |
| Launch override, plus the web writing rule ("`llmConfig` saved with its model") | Fail. For a team member, the rule is undefined or contradicts the spec (AR-002) | Pass | Fail. No walk covers a member's Thinking change followed by a team Model change (AR-002) | N/A | Pass | Fail (AR-002) |
| Saved-settings row | Pass | Pass | Pass | Pass. Checked by the reviewer: rows are in the current shape and `resource_ref_json` is NULL in both. Not recorded in the design (AR-004, Low) | Pass | Pass |
| Retired setting, removed GraphQL, removed REST messages | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient? | Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ENABLE_APPLICATIONS` `.env` line | Discard or Rebuild | Pass (`retiredSettingNames` precedent) | Pass | N/A | Pass | — |
| `__autobyteus_resource_configurations` | Directly Usable — No Migration | Pass. The reader ignores the column; the overlay falls back to the team for absent members (`overlay.ts:233-246`). Reviewer query: lead-radar and brief-studio rows are in the current shape with NULL `resource_ref_json`; proofline has no table | Pass | N/A | Pass | Listing installs keep a version-free root (`registry.json` `rootPath` `.../listing/autobyteus/<app>`). So the bundle-local `agentDefinitionId` (which encodes the package root, as the brief-studio row shows) stays stable across an update, and realignment keeps members after UC-003. Worth recording (AR-004) |
| Installed manifests | Directly Usable — No Migration | Pass | Pass | N/A | Pass | — |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main Line | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-006 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass (DS-001 at the shell) | Pass |
| DS-007 | Primary | Pass | Pass | Pass (REST route as transport) | Pass | Pass | Pass | N/A | Pass |
| DS-008 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-009 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-010 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass (DS-007, DS-009 at manifest load) | Pass |
| DS-011 | Return/event | Pass | Pass | N/A | Pass | Pass | Pass | Pass (DS-007, DS-008 at the normalizer) | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ApplicationLaunchConfigurationService` | Pass | Pass | Pass | Pass | The REST route and the engine both reach it through the host service |
| `application-manifest.ts` | Pass | Pass | Pass | Pass | The only place the package shape is decided (`PACKAGE_DEFAULT_MISSING`/`NOT_ALLOWED` moved there) |
| `applicationsPageStore` | Pass | Pass | Pass | Pass | — |
| `RunSettingsCard` family | Pass | Pass | Pass | Pass | Checked: nothing under `components/run-settings` or `utils/runSettings` imports application code |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| List/packages/catalog operations | Pass | Pass (reuse) | N/A | Pass | — |
| Page-only action state | Pass | Pass | Pass. Per-card failures and marks; `applicationPackagesStore` keeps one shared `loading`/`error` (`:53-55`) with no package key | Pass | — |
| Run settings UI | Pass | Pass | N/A | Pass | `RunSettingsCard` `member`/`resettable` props and `runMemberTree.memberNode` support the inherited/customized display |
| Profile ↔ card mapping | Pass | Pass. A separate file, because `memberOverrides.ts` works on `AgentConfigOverride` (approval, pins) | Pass | Pass | Its rules are AR-002 |
| Resource name | Pass | Pass (resolver) | N/A | Pass | Suggestion under Residual Risks |
| Retired setting | Pass | Pass | N/A | Pass | — |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Owner predicate | `ApplicationsManager.vue:33-35` → page store | One owner | Pass | — |
| Busy/failure of list actions | `applicationListingStore` | One owner | Pass | — |
| Package shape | parser; service `:278-302`; validator `:93-102` | One owner (parser) | Pass | — |
| Resource name | resolver (`resolver.ts:97-117`); builder reads it via the resolver (`builder.ts:171`) | One owner | Pass | Two callers of one owner, not two owners |
| Saved-member validity | normalizer `:242-283`; web stale box | One owner (normalizer realign) | Pass | — |
| Inherited vs own values | overlay (node); `applicationRunSettings` (web) | Separate | Pass. The node applies, the web decides what to save | — |
| `.env` line | capability service; `AppConfig` | One owner (`AppConfig`) | Pass | — |

## Dependency Graph Verdict

Module graph of the current code: I used a TypeScript `ts.preProcessFile` reachability script over `autobyteus-server-ts/src` at `f527ea0a18`, type-only imports included (`/tmp/ar774/reach.cjs`).
- The design's one new server edge is `application-launch-configuration-service.ts → application-execution-resource-resolver.ts`, typed by the constructor.
- At module level, `application-platform ↔ application-orchestration` already import each other. The builder imports the same resolver (`builder.ts:17`), the service imports the orchestration store (`service.ts:17-20`), and the host service imports the service. So the edge creates no new module cycle and grows none.
- At file level, the resolver already reaches the service through 22 pre-existing edges (bundle service → package root settings → server settings → … → engine launcher → host service). That is the known server-wide strongly connected set; the change only keeps it.
- Web edges were checked by import scan:
  - the page store's imports (listing, packages, catalog, node access, window node) have no edge back to it;
  - `components/run-settings/*` and `utils/runSettings/*` import nothing from applications;
  - `utils/application/applicationRunSettings.ts` → `utils/runSettings/modelOptions.ts`, `utils/teamRunConfigUtils.ts` adds no back edge.
- `tests/architecture/application-framework-boundaries.test.ts` AFB rules do not forbid a launch-configuration → resolver edge.

The planned graph is explicit: `Pass`. One edge is missing from the table: the page or page store → `stores/nodeStore.ts` for the owner note's node name (AR-003, Low).

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No (kept: the existing server strongly connected set) | service → resolver lies inside the existing platform ↔ orchestration pair | — | Pass |
| Back edge against a spine | No | — | — | Pass |
| Shared/core depending on a feature | No | run-settings stay app-agnostic (scan) | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | The resolver comes through the constructor from `create-application-orchestration-services.ts:154-169`, the only composition | — | Pass |
| Edge no spine uses / missing edge | Yes, kept by omission | `ApplicationExecutionResourceRestContract` keeps `listAvailableExecutionResources` and `previewSelectedApplicationResource` (`application-platform-runtime-contracts.ts:43-49`; bound at `build-application-platform-runtime.ts:313-316`). After the two routes go, no REST spine uses them, and the design does not list either file | The REST contract is the transport's own `Pick`; it must shrink with the routes | Fail → AR-001 (scored in category 10) |

Claims about imports ("the only new edge"): `Pass`, as above.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| GET/PUT/DELETE configurations | Pass | Pass | Pass (`applicationId`, `slotKey`) | Low | Pass |
| Page store actions | Pass | Pass | Pass (listing vs package IDs) | Low | Pass |
| `applyRunChange/applyRunReset/profileValues` | Pass | Pass | Pass | Low | Pass (their rules: AR-002) |

Empty indirection check: `Pass`. `ApplicationFolderRow` lays out a row and owns that layout, so it is not a forwarding layer.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear | Decision Sound | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Web applications page | Pass | Pass | Pass | Pass | — |
| Web launch setup / run settings | Pass | Pass | Pass | Pass | — |
| Server bundles / launch configuration | Pass | Pass | Pass | Pass | — |
| Server platform runtime (REST contracts) | Fail | — | — | Fail | Not listed in the area (AR-001) |
| Server capability removal | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Need Evaluated | Shared File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Entry declaration (SDK) | Pass | Pass | Pass | Pass | — |
| Card ↔ profile mapping | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundant Removed | Overlap Controlled | Core/Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ApplicationExecutionResourceSlotDeclaration` | Pass | Pass | Pass | N/A | Pass | — |
| `ApplicationLaunchSlotView` | Pass | Pass | Pass | N/A | Pass | — |
| `ApplicationExecutionResourceOverride` | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers listed with a decision for each: `Pass`. I grepped every importer of the changed SDK types. Readiness notice `slotLetsUserChoose` (`applicationLaunchReadinessNotice.ts:59-63`) reads `supportedLaunchConfig` and is not named; under REQ-013 it is always true (AR-003, Low).

Vocabulary: `Pass — deviation recorded, reason holds`. `slotKey` and `executionResourceSlots` are frozen package-format names, and the UI never shows them.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Server launch-configuration files | Pass | Pass | Pass | Pass | — |
| `application-platform-runtime-contracts.ts`, `build-application-platform-runtime.ts` | — | — | — | Fail | Missing from the inventory (AR-001) |
| `application-execution-resource-ref.ts` | — | — | — | Fail | "Modify, or Remove if …". Both callers (`service.ts:144`, `:409`) go with this change, so it is a Remove (AR-001) |
| `application-orchestration-host-service.ts` | Pass | Pass | Pass | Pass | "if any": the preview pass-through exists (`:164-171`) and goes (AR-001 wording) |
| Web page, cards, dialogs, page store, editors, helpers | Pass | Pass | Pass | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `components/applications/*` (moved Remove dialog, new cards and dialogs) | Pass | Pass | Low | Pass | — |
| `utils/application/applicationRunSettings.ts` | Pass | Pass | Low | Pass | — |
| `components/settings/ApplicationRunsCard.vue` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Capability end to end (server, web, GraphQL, probes) | Pass | Pass | Pass | Pass | `createBoundNodeCapabilityStore` stays: `updateChecksCapabilityStore.ts` still uses it |
| Chooser-era REST routes | Pass for the routes. Fail for their REST contract and binding | Pass | Fail | Fail | AR-001 |
| Ref helper `application-execution-resource-ref.ts` | Fail (conditional) | N/A | Fail | Fail | AR-001 |
| Normalizer restriction and stale topology; builder kind/source checks; reader ref parse | Pass | Pass | Pass | Pass | — |
| Web Configure leftovers | Pass | Pass | Pass | Pass | — |
| Docs (AC-011) | Pass | N/A | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Retained? | Clean Cut Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Tolerant entry reader | No (version-agnostic reader of frozen package files, DESIGN rule 9 fourth exception) | Pass | Pass | — |
| `resource_ref_json` ignored | No | Pass | Pass | — |
| REST/GraphQL removals | No | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| SDK → server → web → docs | Pass | Pass (none) | Pass, except AR-001 | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Entry reading, realign, saving Thinking, owner-only requests | Yes | Pass | Pass | Pass | — |
| Member Thinking and a team Model change | Yes | Fail | N/A | Fail | AR-002 |

## Design Walk Verdict

`Pass` (round 4). I re-walked the validator's whole sequence per leaf (`application-launch-host-capability-validator.ts`: registered `:74-84` → availability `:86-97` → model selection → catalog `:126` → credential `:163-189`) against SR-009's rows (design-spec l.645, l.855-856):

1. **Antigravity signed out.** Availability runs `agy models` → `{enabled:false, signedOut:true}` (`runtime-availability-service.ts:110-119`). SR-009 makes the availability branch push `RUNTIME_AUTHENTICATION_UNAVAILABLE` with cause `SIGN_IN_REQUIRED` and `continue`. The notice groups it as SIGN_IN and shows `agy` (`applicationLaunchReadinessNotice.ts:12-17,46`). This matches the launch rule in `launch-usability-check.ts:222-228`.
2. **Antigravity, other `agy` failure.** `enabled:false` without `signedOut` → `RUNTIME_UNAVAILABLE` + `RUNTIME_NOT_AVAILABLE`, as today.
3. **Antigravity signed in.** Availability → catalog → `runtime_sign_in` read (signed in) → runnable.
4. **Grok.** Availability is a version probe → catalog (built-in list when the sign-in has expired, `grok-build-capability.ts:116-119`) → sign-in read: signed in → runnable; signed out → `SIGN_IN_REQUIRED` + `grok login --oauth`; unknown → not runnable, no cause.
5. **Codex, Claude, DeepSeek, AutoByteus.** They reach the credential step unchanged.
6. **Relayed node + Antigravity.** Recorded as R-007; consistent with normal runs.

Round 2 walks (a)–(c) and W1–W6 still pass (unchanged).

Round 3 account, kept for history: `Fail` (AR-006). For a signed-out Antigravity, availability answered "unavailable" before the adapter was reached, and walk l.853 claimed a sign-in prompt.

## Material Premise Validation

None needed beyond round 3's trace. The signed-out runtime is an ordinary state on approved paths (REQ-013, REQ-014).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (ARCH-REV-004). The behavior basis is confirmed, every category is at 10, and no finding is open.

## Findings

Round 4 rechecked the prior findings first. Both are resolved, verified in the SR-009 artifacts against the code:

- **AR-006 (Medium) — Resolved.**
  - The validator has its own file-mapping row (design-spec l.645): `availability.signedOut` → `RUNTIME_AUTHENTICATION_UNAVAILABLE` + `{SIGN_IN_REQUIRED, runtimeKind}`, otherwise unchanged. Its unit test covers both branches. It was taken out of the Keep row (l.644).
  - Walk rows l.855-856 follow the whole sequence per runtime.
  - AF-26 cites `validator.ts:86-97`, `runtime-availability-service.ts:18-22,110-119` and `launch-usability-check.ts:222-228`. I checked each.
  - Case 48's "Notice it by" now names the whole sequence and the agreement with existing rules (`docs/design-cases.md:650`).
- **AR-007 (Low) — Resolved.** R-006 (l.826) counts the two existing `agy models` runs, the third from the sign-in read and the startup prepare. No mechanism is added. R-007 records the relayed-node note.

No new findings.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — (no contract change: `RUNTIME_AUTHENTICATION_UNAVAILABLE` and `SIGN_IN_REQUIRED` exist) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (reuses `availability.signedOut` and `AgentRuntimeSignInReader`; no new read) |
| 6 | Dependency Graph | 10 | — (no new edge) |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (AR-006, AR-007 resolved) |

- Overall: 10/10. The pass bar is met in every category.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary). The Solution Designer gets an informational notice.

## Residual Risks

- R-006: up to three `agy` model reads per Antigravity check, including the startup prepare. These are bounded by time-outs and accepted.
- R-007: on a relayed node, Antigravity is reported as signed out. A cause of its own for "cannot run relayed" would be a possible follow-up if the founder wants one.
- R-001..R-005 as the design states. The server's existing strongly connected module set is kept, not grown.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-004, SR-009)
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category at 10.
- Notes:
  - Implementation scope for this round:
    - the validator's availability-branch change and its unit test (design-spec l.645);
    - the adapter's `runtime_sign_in` authority and its unit tests (l.646).
    - The API/E2E fixture note from SR-008 stands: the scripted Antigravity answers `agy models` as signed in under a clean HOME.
  - Earlier findings AR-001..AR-007 are all resolved.
