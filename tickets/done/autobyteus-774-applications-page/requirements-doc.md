# Requirements Document — autobyteus-774

## Document Status

- Status: `Approved` (2026-12-11, SR-004; REQ-017 added at SR-007 on the founder's word)
- Current solution revision ID: SR-009 (REQ-017 release added at SR-007; SR-005, SR-006, SR-008, SR-009 were design rounds)
- Package identifier: autobyteus-774
- Request / ticket: Project Task autobyteus-774 (project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's word
- Requirements owner: Solution Designer
- Date: 2026-12-11
- Approved by and reference: Solution Designer within the founder's direction, 2026-12-11, after every `Needs user` decision was answered by the founder in this conversation (DEC-009..DEC-012, DEC-015 his own words; DEC-013, DEC-014 decided within his direction "there's some design in the past which are not really needed and they should be simplified" and told to him) and after his confirmation of the Product result: "I think we're finally back to the one we're familiar with. You know, that's how we configure." The founder was informed in the conversation message that reported the approval.
- Exact approved requirements baseline / solution revision: this document at SR-004 (UC-001..UC-014, REQ-001..REQ-016, AC-001..AC-018, DEC-001..DEC-015)
- Behavior-defining supplements and their approved versions: Product UI/UX spec `applications-page-774`, design repository `personal` = `6e65ef26` (final design commit `4196021b`; first approval `9c0b7ec9` for rounds 1–8, Result Correction rounds 9–11 confirmed by the founder 2026-12-11); `mock/` is superseded and non-normative

## Problem And Desired Outcome

- Problem: installing applications lives in Settings → Applications, separate from the Applications page where they are opened; and an on/off node setting (`ENABLE_APPLICATIONS`, stored `false` on every node that had no application at its first read) hides Applications on new nodes. Applications are now public, so the trial-phase switch has no purpose.
- Affected actors: the node owner on the desktop app (or a desktop window bound to another node); non-owner desktop windows; phones (unchanged).
- Desired outcome: one Applications page, on every node, that shows what is installed and what can still be installed, installs there (from the signed list, a file or a folder) and then opens the app; Settings → Applications and the on/off setting are gone.
- Observable success: on a node whose `.env` had `ENABLE_APPLICATIONS=false`, the Applications entry shows and the page offers Install; Settings has no Applications entry and Server Settings has no Applications switch.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Node owner (desktop) | See, install, update, remove, open apps in one place | All of it on the Applications page | Owner-only operations stay owner-only |
| Desktop window without the owner credential | Use the node's installed apps | Sees and opens installed apps; is told installing is for the owner | No install/update/remove |
| Phone (mobile runtime) | — | No Applications, as today | Unchanged |
| Founder | Simplicity; a release of this work | Sees the page design before it is built; the work is released, step by step | The release follows RELEASE.md step by step (REQ-017) |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner opens Applications | Sees the installed apps and the apps of the signed list not installed yet, in one page | List unreachable / not verified / empty: said in the page, installed apps still shown and usable | Changed | Page shows installed only; list in Settings (`pages/applications/index.vue`, `ApplicationsManager.vue`) | One page with both | Supported Normal (founder's request) |
| UC-002 | User | Owner clicks Install on an available app | Installing → the app is installed and can be opened from the page | Needs a newer AutoByteus: no Install, a sentence; failure: the node's reason beside the app | Changed (moved) | Settings listing card | On the page | Supported Normal |
| UC-003 | User | Owner updates an installed list app | Update to x.y → updated; failure keeps the installed version working and says so | Update needs a newer AutoByteus: said | Changed (moved) | Settings listing card | On the page | Supported Normal |
| UC-004 | User | Owner removes an installed app (list, file or folder) | Asks first; app leaves the node, its secrets removed, **its data kept** (founder 2026-12-10), a folder is not changed | Built-in apps cannot be removed; failure reason shown | Changed (moved) | Settings card / rows + `ApplicationRemoveDialog` | On the page | Supported Normal |
| UC-005 | User | Owner installs a file someone sent (.tar.gz) | Warning that AutoByteus has not checked it → Install; same app again → asks to Replace (data and configuration kept) | Refused file: the node's reason | Changed (moved) | Settings "Install it yourself" | On the Applications page, the way Skills offers its sources | Supported Normal |
| UC-006 | User | Developer installs a built folder on the node; later Reloads it | Folder used in place; Reload reads it again | Bad path/package: the node's reason | Changed (moved) | Settings "Install it yourself" | On the Applications page | Supported Normal |
| UC-007 | User | Desktop window without the owner credential opens Applications | Sees and opens installed apps; a note says installing/updating/removing is for the owner, with the way to connect the node | — | Changed | Settings: owner note only; page: installed apps | Both on the page | Supported Normal (NA-7) |
| UC-008 | User | A phone | No Applications entry, no Settings | — | Passing through | `mobileFeatureGates.ts` | Same as current | Supported Normal |
| UC-009 | System | A node starts whose `.env` has `ENABLE_APPLICATIONS` (true or false) or none | Applications shows in every window; the line is removed from `.env`; writing the setting is refused | — | Changed | First read stores true/false; false hides Applications | Setting has no effect and is retired | Supported Normal (Task "Done when") |
| UC-010 | User | Owner opens Settings / Server Settings | No Applications entry in Settings; no Applications switch in Server Settings → Basics; "Show application runs" still there and always usable | Old link `/settings?section=applications`: opens Settings' default section | Removed / Changed | `pages/settings.vue`, `ApplicationsFeatureToggleCard.vue` | As stated | Supported Normal |
| UC-011 | User | Owner runs, enters, stops apps; full mode, strip tile, left-panel rows | As today, no longer depending on the setting | — | Passing through | 732 behavior | Same as current | Supported Normal |
| UC-012 | System | A node with no application installed | Runs no application process and fetches nothing at start; the list is fetched only when an owner opens the Applications page (and at Install/Update) | — | Passing through | `application_listing.md:126`; app lifecycle runs regardless of the setting (`server-runtime.ts:239,249`) | Same as current, with "Settings → Applications opens" read as "the Applications page opens" | Supported Normal (Task) |
| UC-014 | User | Owner configures an application's agent or team (Configure panel / app setup) and picks a model | Each agent or team appears once by its own name; its Model (runtime and model together), the model's own settings (Thinking and option rows) and Folder, and for a team its Members, with the run settings card of normal runs; every row always offered; saved with the app's setup and used when the app starts its runs. After the app's team changes, saved member settings follow it (REQ-015) | A model without such settings shows "Not available for this model"; changing the model clears settings the new model does not have | New (added by the founder 2026-12-11; refined REQ-010..REQ-016) | Read: `ApplicationAgentLaunchProfileEditor.vue` / `ApplicationTeamLaunchProfileEditor.vue` / `ApplicationTeamMemberOverrideItem.vue` show Runtime and Model only; they keep `llmConfig` in the draft but render no fields for it. App manifests declare `llmConfig: true` (`applications/*/application.json`); the server overlays and passes `llmConfig` into the launch (`application-run-binding-launch-service.ts:121,233`). Elsewhere `components/launch-config/RuntimeModelConfigFields.vue` renders these settings | Same model settings as agent/team run configuration | Supported Normal (founder 2026-12-11: "the application runtime configuration … doesn't have the model … parameter … some model has a thinking … if you look at the setting area … there's actually model thinking") |
| UC-013 | System | The window binds another node | The page shows that node's apps and list | — | Passing through | `ApplicationsManager` rebinding watch | Same as current | Supported Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Turning Applications off per node | Unsupported | The founder asked to remove the switch | Task |
| Deleting an app's data on Remove | Unsupported | Founder: "Keep the data" | Task comment 2026-12-10 |
| Installing from a phone | Unsupported | Owner action; the mobile runtime has no Applications | NA-7, `mobileFeatureGates.ts` |

## Scope Guardrail (Mandatory)

### In Scope

UC-001..UC-007, UC-009, UC-010, UC-014 (added by the founder 2026-12-11) (and keeping UC-011, UC-012, UC-013 working without the setting); docs and texts that name the switch or Settings → Applications. For UC-014 also the application package format's agent/team entry (REQ-013, REQ-014, REQ-016: SDK contracts, devkit, the node's manifest reading, the in-repo applications' `application.json` and docs) and the node's handling of saved team member settings (REQ-015). The release after the merge: an AutoByteus beta, then the application SDK packages on npm (REQ-017).

### Out Of Scope

- What the signed list contains, how it is signed, fetched or verified; the package checks; the owner rule.
- The app page `/applications/<id>`, full mode, agent activity (UC-011 passes through); in configuration only UC-014 changes.
- Definition forms (agent/team definition launch preferences) moving to the run settings card: follow-up FU-001.
- Changing published listing packages (Lead Radar, Proofline): they keep installing unchanged (the node ignores the retired declarations).
- The phone app.
- "Show application runs" behavior (only its card loses the Applications switch).
- Project rule files: DESIGN.md, TESTING.md, RELEASE.md are not changed except stale mentions of "Settings → Applications" in RELEASE.md text (a fact, not a rule).

### Non-Goals

- No search, categories or ratings for applications.
- No stable release: the release is a beta (DEC-016); a stable release is the founder's call.

### Preserved Behavior Boundary

UC-008, UC-011, UC-012, UC-013; Remove keeps data; every operation of Settings → Applications (install, update, remove, reload, open, file warning and replace, list banners and Try again, failure reasons, busy states, which node / owner note).

### Prerequisites

None.

### Review Authority

As the template: blocking findings cite a UC/REQ/AC; new behavior is a Requirement Gap.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The Applications page shows the node's installed applications and the signed list's applications not yet installed, in one page | UC-001 | Must | Founder | N/A | Task |
| REQ-002 | From the page the owner installs, updates and removes list applications, and opens installed ones, with every state and message Settings → Applications has today | UC-002..UC-004 | Must | Keep what Settings does | N/A | Task |
| REQ-003 | From the page the owner installs from a file (warning, replace) and from a folder (Reload), the way the Skills page offers its own sources | UC-005, UC-006 | Must | "Just like skills" | N/A | Task |
| REQ-004 | Remove keeps the application's data (and a folder install's folder) and always asks first | UC-004 | Must | Founder | N/A | Task comment |
| REQ-005 | A window without the owner credential sees and opens installed apps and is told installing is for the owner, naming the node | UC-007 | Must | NA-7 | N/A | Code |
| REQ-006 | Applications shows on every node and in every desktop window; no setting hides it; a stored `ENABLE_APPLICATIONS` has no effect, is removed at start and cannot be written | UC-009 | Must | Task | N/A | Task |
| REQ-007 | Settings has no Applications entry; Server Settings has no Applications switch; "Show application runs" stays and is always usable | UC-010 | Must | Task | N/A | Task |
| REQ-008 | A node with no application runs nothing extra: no application process and no listing fetch at start | UC-012 | Must | Task | N/A | Code + doc |
| REQ-010 | An application's Configure panel configures its agent, team and team members with the same run settings as a normal agent or team run (the run settings card: one Model menu choosing runtime and model together, Thinking and the model's other option rows, member rows that follow the team or set their own with Reset), not its own editors. App-specific: the app's own agent/team line, the app's Folder, every row always offered (REQ-013), no tool-approval row (app profiles have no such field), and "the app's own value" shown as the inherited value with Reset | UC-014 | Must | Founder 2026-12-11: "It just should be the same"; then "I think it's just the same because it's just agent and agent team setting … functionality wise, I think it should be the same" | N/A (Read: same fields `runtimeKind`, `llmModelIdentifier`, `llmConfig`) | Founder 2026-12-11 |
| REQ-011 | In an app's Configure panel the agent/team line shows only its name: no "comes with the app" tag and, with REQ-014, no other tag, chooser or switch | UC-014 | Must | Founder 2026-12-11: "comes with the app, why there is such information? does the user really care where this agent comes from?" — the app always uses its own agent (no chooser since 732), so the tag says nothing | N/A | Founder 2026-12-11 |
| REQ-012 | (Superseded by REQ-016 on 2026-12-11: no slot-name heading.) No "Agents" title and no "Agent"/"Team" field label | UC-014 | Should | From the Product UI/UX Designer's founder review (design commit 68042d99, section D); confirmed by the consistency check below | N/A | Product review 2026-12-11 |
| REQ-013 | The owner can always change runtime, model, model settings and folder of every application's agent, team and team members; an application cannot restrict it. The `supportedLaunchConfig` block of `application.json` no longer restricts anything: the node accepts existing packages that carry it and ignores it; the SDK and devkit no longer offer it. The app's default runtime/model stay where they are (its bundled agent/team `defaultLaunchConfig`) | UC-014 | Must | Founder 2026-12-11: "Let's remove this restriction. Yeah, removing it will make us also simpler"; product strategy: users power apps with their own subscriptions or local models | N/A | Founder 2026-12-11 |
| REQ-014 | Every agent or team an application lists is the application's own and is always used. No on/off (an app cannot mark one optional), no "choose an agent" (an app must name its own), no other agent or team in its place (an app's earlier saved choice of another team goes back to the app's own), no entry that may be either an agent or a team. The node accepts existing packages that still carry the old declarations (`required`, `allowedExecutionResourceSources`, `allowedExecutionResourceKinds`) and ignores them; the SDK and devkit no longer offer them | UC-014 | Must | Founder 2026-12-11 on the green switch: "if one application declares … use a agent team or use agents of course then why do we still not need that … there's some design in the past which are not really needed and they should be simplified". Read: every app (Lead Radar, Brief Studio, Socratic Math Teacher, Computer Desk; Proofline has none) lists exactly one, of one kind, `required: true`, naming its own bundled agent/team; no chooser since 732 | N/A | Founder 2026-12-11 (DEC-011, DEC-013) |
| REQ-015 | When an application's team changes (e.g. an update adds, removes or swaps a member), the saved settings follow it by themselves: a member still there with the same agent keeps its own settings; settings of a member that is gone or now a different agent are dropped; a new member follows the team. The app is never blocked and the owner never has to repair a "stale" team | UC-014 | Must | Founder direction 2026-12-11 (simplify; no states the user must repair); Read: today the node refuses the whole saved team (`SAVED_MEMBER_TOPOLOGY_STALE`, `application-launch-override-normalizer.ts:242-281`) and the web shows an amber "This saved team topology is stale…" box that locks the fields; design round 10 removed the box | N/A | DEC-014 |
| REQ-016 | In an app's Configure panel each agent or team is shown once, by its own name (e.g. "Lead Radar", "Brief Studio Team"), followed by its Model, Thinking, Folder and, for a team, Members rows. The app's job name for it (the `application.json` entry's `name`, e.g. "Lead Finder", "Drafting Team") is not shown, here or in the app's readiness notices (which name the agent or team). The node accepts packages that carry the job name and description and ignores them; the SDK and devkit no longer ask for them | UC-014 | Must | Founder 2026-12-11 on "Drafting agent" over "Documentation Writer": "it's just about a configuration of agent, just list the agent name, and that's it … I feel like it's redundant". Read: the two names exist from the chooser era (the job, and who does it); since REQ-014 they always name the same thing | N/A | DEC-015 |
| REQ-009 | Docs and in-app texts no longer mention the switch or Settings → Applications | all | Must | Task "Done when" | N/A | Task |
| REQ-017 | After this work is merged into `personal`, it is released: an AutoByteus **beta** (the next free `vX.Y.Z-beta.N`), then the application SDK packages on npm at the next breaking version (from `application-sdk-v0.1.4`; RELEASE.md: a new minor while `0.x`, so `0.2.0`), because this ticket changes the SDK contracts. Each step of RELEASE.md is followed in order, with its checks recorded: the checks before tagging (including the applications listing check), cutting the release, watching the rollout, then the SDK steps 1–5 | all | Must | Founder 2026-12-11: "By the way this ticket includes a release step by step okay it's very important" | N/A | Founder 2026-12-11 (DEC-016) |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected | Alternate | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Owner opens Applications on a node with Lead Radar installed and Proofline listed | Lead Radar under installed, Proofline offered with Install | List unreachable: banner + Try again, installed still shown | Browser probe on a probe node with a loopback signed list |
| AC-002 | REQ-002 | UC-002 | Install Proofline | Installing… then installed, openable from the page | Failure: reason beside it | Probe |
| AC-003 | REQ-002 | UC-003 | Update available | Update to x.y; after, the new version | Failure: still-installed line | Probe |
| AC-004 | REQ-002, REQ-004 | UC-004 | Remove an app | Confirmation saying data is kept; app gone; data folder still there | Built-in: no Remove | Probe + server check of the data folder |
| AC-005 | REQ-003 | UC-005 | Install a file | Warning → installed; same app → Replace | Refused file: reason | Probe |
| AC-006 | REQ-003 | UC-006 | Install a folder; Reload | Installed; reloaded | Bad path: reason | Probe |
| AC-007 | REQ-005 | UC-007 | Non-owner window | Installed apps openable; owner note with the node name; no install controls | — | Probe with a non-owner credential |
| AC-008 | REQ-006 | UC-009 | Node started with `ENABLE_APPLICATIONS=false` in `.env` | Applications in the navigation; `/applications` opens; the line is gone from `.env`; writing it is refused | Same with `true` and with none | Server unit + probe |
| AC-009 | REQ-007 | UC-010 | Open Settings | No Applications entry; Basics has no Applications switch; Show application runs toggles | `?section=applications` → default section | Web spec + probe |
| AC-010 | REQ-008 | UC-012 | Start a node with no application; open no page | No application process; no listing request | Opening the page as owner: one listing fetch | Server log/probe |
| AC-011 | REQ-009 | all | Search docs and localization | No mention of the switch or Settings → Applications | — | `rg` |
| AC-013 | REQ-010 | UC-014 | Owner opens Configure of an app whose slot declares `llmConfig` and picks, in the run settings Model menu, a model with Thinking | The same Model menu and Thinking/option rows as a normal run; saved; the app's next run starts with them; a team with members on mixed runtimes has no locked Model | A model without Thinking: "Not available for this model"; Reset returns a field to the app's own value | Web spec + probe reading the launched run's config |
| AC-014 | REQ-011 | UC-014 | Owner opens Configure of any app | Each agent/team line shows its name only: no tag, chooser or switch | — | Web spec (`ApplicationExecutionResourceSlotEditor`) |
| AC-016 | REQ-014 | UC-014 | A node has an app whose saved configuration chose another (shared) team, and a package whose `application.json` still declares `required`, `allowedExecutionResourceSources`, `allowedExecutionResourceKinds` | The package installs; the app uses its own team; its next run starts with that team | Every shipped app: unchanged behavior | Server unit (manifest parser, configuration read) + probe |
| AC-015 | REQ-013 | UC-014 | An installed app whose `application.json` declares `supportedLaunchConfig` with `runtimeKind: false` (or no block) | It installs; Configure offers runtime, model, settings and folder; a saved change is accepted and used by the app's next run | Existing apps (all flags true): unchanged | Server unit (normalizer) + web spec + probe |
| AC-017 | REQ-015 | UC-014 | An app's saved team settings name members A (own model) and B; the app's team now has A, C (B removed, C added) | Configure shows A with its own model, C following the team, no B, no warning; the app's next run starts with that | A's agent changed: A follows the team | Server unit (normalizer) + web spec + probe |
| AC-018 | REQ-016 | UC-014 | Owner opens Configure of Lead Radar, and of an app with an agent and a team | Each shows one name per agent or team, its own ("Lead Radar"; "Documentation Writer", "Product Review Team"), no job-name heading; a readiness notice names the agent or team | — | Web spec + probe |
| AC-012 | — | UC-008 | Phone | No Applications entry | — | Existing mobile gate spec |
| AC-019 | REQ-017 | all | Delivery after the merge into `personal` | A GitHub pre-release `vX.Y.Z-beta.N` with its rollout watched to green; then `application-sdk-v0.2.0` published (the four packages, `verify-packed --registry` passed); each RELEASE.md step and check recorded in the release report | A failed step stops the release, as RELEASE.md Recovery says | Delivery's release report |

## UI, Interaction, And Experience Requirements

- Applicable: Yes
- Linked UI/UX specification (Product-owned, Approved): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-page-774/ui-ux-spec.md`
- Final visual references: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-page-774/visual-references/` VIS-001..VIS-032 (VIS-028..VIS-032 = the Configure panel, rounds 9–11; inventory in the spec)
- Runnable UI reference: design repository `/Users/normy/autobyteus_org/autobyteus-web-design` (`personal` = `origin/personal` = `6e65ef26`; final design commit `4196021b`; first approval `9c0b7ec9`); runbook `/Users/normy/autobyteus_org/autobyteus-web-design/ui-reference-runbook.md` first section; `corepack pnpm dev --port <port>`, `/applications`, `/applications/sample-app`, `/applications/signal-desk`
- Product ticket record: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-page-774/product-ticket.md` (rounds 1–11)
- Solution Designer review of the Result Correction: `product-design-review-record.md` (round 10 Fail → re-review Pass 96f0edcf; round 11 Pass 6648a57b)
- Source pin of the design: `origin/personal@f527ea0a18` (same as this ticket's base)
- UI/UX user-confirmation reference: rounds 1–8: the founder 2026-12-11, "ask solution designer to validate the logic if everything consistent then its automatic approval"; Solution Designer answered "Consistent" (see Product Design Consistency Check). Rounds 9–11 (Configure panel): the founder 2026-12-11, "I think we're finally back to the one we're familiar with. You know, that's how we configure. Yeah, that's how you see in the setting … for individual agents."
- Mocked boundaries (from the Product result): slot Save kept in memory; `utils/application/applicationRunSettings.ts` is a design mapping, not production; fixture models `mock/gpt-prototype` / `mock/reasoning-prototype`; "Members' own models differ" and "Team changed" are text-only states. Shared run settings additions (spec Implementation Fidelity Boundary): `emptyModelLabel`, a member summary without tool approval, no avatar indent for an opened member below 640 px. Known limit: at 390 px an opened member's model name truncates. The prototype's hidden uses of the job name (team node name, agent fallback name) are not normative: REQ-016 applies everywhere.
- Normative details: every visible detail and label in the spec and VIS-001..VIS-031, except the spec's illustrative fixture content (names, versions, publishers, descriptions, paths, node name, model ids, reasons). One text-only state: "All applications are installed." (The former locked team model state is gone: REQ-010/REQ-013.)
- Fidelity boundary: the spec's Implementation Fidelity Boundary (the prototype's Pinia store, world, seeds and the 4 s timer do not prescribe production; the shared run settings card `RunSettingsCard` and its member rows must be used, not a copy; design round 9).
- Open product decisions: none.

## Quality And Non-Functional Requirements

| QR | Related | Area | Requirement | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-008 | Operability | No new start-up work; the listing is fetched only when an owner opens the page and at Install/Update (bounded 10 s, shared) | Probe |
| QR-002 | REQ-005 | Security | Owner-only operations unchanged (server `requireOwner`) | Existing server tests |
| QR-003 | all | Test safety (TESTING Rule 2; PM 2026-12-11, FU-003 → autobyteus-783) | Every probe or self-check node of this ticket starts with the inherited `AUTOBYTEUS_*`, `DB_NAME`, `ENABLE_*` and provider-key variables removed and a probe-owned `HOME`; no probe runs against the founder's live nodes | The handoffs of implementation, API/E2E and delivery state how each run's environment was built |

## Data Continuity And Acceptable Loss

- Persisted data affected: Yes — the `ENABLE_APPLICATIONS` line of a node's data-folder `.env`.
- Must be preserved: installed packages, application data and storage, app configuration, "Show application runs".
- Acceptable loss: the `ENABLE_APPLICATIONS` line; an app's saved choice of another (shared) agent or team and that choice's settings (REQ-014: the app goes back to its own); saved settings of a team member that is gone or now a different agent (REQ-015).

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| GraphQL `applicationsCapability`, `setApplicationsEnabled` | Removed as a clean cut | DESIGN.md rule 9 | None (no mixed-version promise) |
| Signed listing (GitHub release asset) | Unchanged | `application_listing.md` | R-001 (more page opens → more fetches; bounded) |
| `application.json` agent/team entry (`executionResourceSlots`) | Published packages are frozen across versions: the node keeps accepting entries that carry `required`, `allowedExecutionResourceSources`, `allowedExecutionResourceKinds`, `supportedLaunchConfig`, `name`, `description`, and ignores them; new packages need not carry them (REQ-013, REQ-014, REQ-016) | Lead Radar package (`application-packages/listing/autobyteus/lead-radar/.../application.json`) carries all of them | A stricter parser would refuse installed list apps |

## Supplemental Artifacts

| Path | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| `mock/` | Starting sketch | DEC-001 | Draft | Not normative |
| `product-design-request.md` | Brief to the Product Team | DEC-001 | Sent 2026-12-11 | — |

## Assumptions

| ID | Assumption | Status |
| --- | --- | --- |
| ASM-001 | Phone and its shell stay without Applications | Verified in code |

## Decisions

| ID | Question | Why | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | What does the merged page look like (layout, where Update/Remove/Reload sit, install-your-own entry, empty/non-owner states) | Visible product behavior the founder wants to see first | Starting sketch in `mock/`: "Installed" and "Available to install" sections; a toolbar button "Install from a file or folder" opening a dialog like Skills → Sources; Update on the card, Reload/Remove in a ⋯ menu | Design by the Product Team per the founder's instruction; the founder confirms its result | Founder (via Product Team result) | Decided 2026-12-11 (Product result confirmed) |
| DEC-002 | What happens to a stored `ENABLE_APPLICATIONS` | Must have no effect | Ignore it / retire it with the existing `retiredSettingNames` (removed from `.env` at start, writes refused; precedent `ENABLE_SKILL_IMPROVEMENT`) | Retire: no meaningless line left, same mechanism as before; only that line goes | Solution Designer | Decided |
| DEC-003 | The GraphQL capability query/mutation | No caller after the change | Keep returning true / remove | Remove (DESIGN.md rule 9 clean cut) | Solution Designer | Decided |
| DEC-004 | Where "Show application runs" goes | Its card held the removed switch | Keep in Server Settings → Basics as its own card, always usable | Keep it where people find it today | Solution Designer | Decided |
| DEC-005 | What a phone sees | Installing is an owner action | Mobile runtime has no Applications today | Unchanged: no Applications on the phone | Solution Designer | Decided |
| DEC-006 | Running-applications connection per desktop window | It was opened only while Applications was on | Always (one idle, event-driven socket; nothing runs on the node) / only when an app exists (needs an extra catalog read at start) | Always: simpler and no start-up read; R-002 | Solution Designer | Decided |
| DEC-007 | When the list is fetched | Privacy/cost (lesson L2) | As Settings: when an owner opens the page, and at Install/Update | Keep that rule with the page in place of Settings; installed apps show without waiting | Solution Designer | Decided |
| DEC-009 | What the founder's "Info" item (installed app ⋯ menu, asked in Product review 2026-12-11) shows | The Product UI/UX Designer asked what the node has | Node facts (Read): description (catalog, every app); version only for list installs (registry `version`, listing `installedVersion`/`version`/`updateAvailable`); the application manifest has no version field (`application-manifest.ts:432` rejects unknown fields), so file, folder and built-in installs have none; source kind, file name, folder path, removability, other apps in the same package (packages, owner-only); publisher only for list entries; install date exists only in the registry (`createdAt`/`updatedAt`), not exposed | Show: description; Version for list installs (with "x available"), no version line otherwise; Installed from (the list / the file's name / the folder's path / comes with AutoByteus); the other apps of the same folder. No Publisher row (the list source says it; every app is ours today); no install date or application id (no reader; would add a field). Info only where the ⋯ menu is (owner windows: source facts are owner-only) | Founder (via Product result); recommendation by Solution Designer | Decided by the founder 2026-12-11: no "Installed from" row ("we dont need to have installed from its werid"). Then (founder, 2026-12-11): "Ask the product UI designer to add the publisher version. Currently, we only have a version publisher in the info." Reading sent to the Product UI/UX Designer: Info = Version and Publisher from the signed list; whether Info is offered on file/folder/built-in apps (recommended: list apps only) is confirmed in the Product review. |
| DEC-010 | Founder 2026-12-11: "do you think we could add a publisher … a publisher attribute in the application json or something?" | Publisher in Info | (a) List apps: the signed list already carries `publisher` (checked by AutoByteus's signature): show it, no format change. (b) A `publisher` (and `version`) in `application.json`: the manifest parser rejects unknown fields and the package file is frozen across versions, so it needs a new `manifestVersion`, SDK/devkit/validator, listing-repo check and app re-releases; and for a file or folder it is only what the sender wrote (could say "AutoByteus") | Recommend (a) in this ticket; (b) as its own follow-up Task, shown for file/folder apps as stated by the app, not checked, and for list apps required to equal the list's publisher | Founder | (a) Decided 2026-12-11 (founder kept Publisher, asked only to drop "Installed from"); (b) not now: other publishers come through the list (`<publisher>/<app>` IDs, reviewed and signed) |
| DEC-011 | The founder 2026-12-11 on the Configure panel's optional-slot switch (screenshot "Review team / Product Review Team" with an unlabelled green switch): "why there is a toggle so strange" | It is the only control on the line without words | The switch is for a slot an app declares `required: false` (732: off reads "not used" and hides its fields). No real app declares one: Lead Radar, Proofline (installed packages, read-only), Brief Studio, Socratic Math Teacher, Computer Desk all `required: true`; the screenshot is the design's fixture. Options: (1) label it ("Use this team" on / "Not used" off); (2) remove the switch (an optional slot is always used) | First recommended (1); after the history (declared optional since the April 2026 slot contract with no recorded user need; never used) recommended (2) | Founder | Decided 2026-12-11: (2) remove — "if one application declares … use a agent team or use agents of course then why do we still not need that" |
| DEC-013 | Which other past app-slot options have no use and go, under the founder's direction "there's some design in the past which are not really needed and they should be simplified" | Same Configure panel; same kind of leftover as DEC-011/DEC-012 | Read (all shipped and installed apps): each lists one agent or team, of one kind, naming its own. Leftovers: (a) "choose an agent" when an app names none; (b) another (shared) team in place of the app's own — no chooser since 732, only old saved choices with "your earlier choice" / "Use the app's team" / "isn't available any more"; (c) an entry that may be either agent or team (mixed-kind logic) | Remove (a), (b), (c) with REQ-014; old packages still install (declarations ignored); an old saved other-team choice goes back to the app's own | Solution Designer within the founder's direction | Decided 2026-12-11; founder informed, may reverse |
| DEC-012 | Should an app be able to stop users from changing runtime/model/settings (`supportedLaunchConfig`) | Product strategy (bring your own runtime) | Read: `manifests.ts` flags `boolean|null`, only `true` allows; UI hides, node refuses (`application-launch-override-normalizer.ts:147-156`). The publisher's default is elsewhere: the bundled agent's `agent-config.json` `defaultLaunchConfig` (Lead Radar: `codex_app_server`, `gpt-5.6-luna`) | Remove the restriction, in this ticket (the Configure panel is rebuilt here; building flag handling only to remove it later is waste). Package format frozen across versions: existing packages with the block keep installing (ignored) | Founder | Decided 2026-12-11 ("Let's remove this restriction"); confirmed after its history was shown (investigation-notes, "History of supportedLaunchConfig"): "Let's remove it ... Now we can simplify" |
| DEC-014 | What happens to saved member settings when an app's team changes | Round 10 removed the stale-team box assuming the node realigns; the node refuses today | (a) keep the amber box with a repair button; (b) the node realigns by member (keep / drop / follow the team) | (b): no state the user must repair; the settings that still fit are kept | Solution Designer within the founder's direction | Decided 2026-12-11 (REQ-015) |
| DEC-015 | Job name (slot `name`) heading and the agent/team's own name both shown | Founder: duplicated | (1) job name only; (2) the agent/team's own name only | Founder chose (2): "just list the agent name, and that's it" | Founder | Decided 2026-12-11 (REQ-016; supersedes REQ-012's slot-name heading) |
| DEC-008 | Remove keeps data | Founder decision | — | As today | Founder | Decided (2026-12-10) |
| DEC-017 | Keep the app pre-start sign-in check with the SR-008/SR-009 fix, or drop the check and rely on run errors | The founder: "as long as the error shows clearly … the user just goes to configure … is it really worth it if we added a lot of quirky logic" | The fix is two small mappings on the existing sign-in reader; removing the check would change the entry gate and notices of every app and needs a check of each app's error display | Keep the fix now; evaluate the removal as follow-up FU-004 | Founder | Decided 2026-12-11: "Yeah if it's a small changes then that's fine then we keep it" |
| DEC-016 | Which release the founder's "this ticket includes a release step by step" means | He asked for a release without naming its kind | Read: RELEASE.md Release Decision (no release / beta / stable); latest tags `v1.5.16-beta.3`, stable `v1.5.15`, `application-sdk-v0.1.4`. The founder's standing rule (global memory, 2026-12-09: "You decide release you are solution designer"): the Solution Designer decides the release kind; a stable release he has not asked for stays his. This ticket changes the SDK contracts, which ship on npm only after an AutoByteus release carries them | A beta (pre-release, offered to installs with beta updates on), then SDK `0.2.0` on npm; "step by step" = every RELEASE.md step in order, with its checks recorded. No user action is needed in the notes (the switch simply disappears; nothing to do) | Solution Designer under the founder's standing delegation; founder informed, may ask for stable | Decided 2026-12-11 |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001 |
| REQ-002 | UC-002..004 | AC-002..004 |
| REQ-003 | UC-005, UC-006 | AC-005, AC-006 |
| REQ-004 | UC-004 | AC-004 |
| REQ-005 | UC-007 | AC-007 |
| REQ-006 | UC-009 | AC-008 |
| REQ-007 | UC-010 | AC-009 |
| REQ-008 | UC-012 | AC-010 |
| REQ-009 | all | AC-011 |
| REQ-010 | UC-014 | AC-013 |
| REQ-011 | UC-014 | AC-014 |
| REQ-012 | UC-014 | (in the Product UI/UX spec) |
| REQ-013 | UC-014 | AC-015 |
| REQ-014 | UC-014 | AC-014, AC-016 |
| REQ-015 | UC-014 | AC-017 |
| REQ-016 | UC-014 | AC-018 |
| REQ-017 | all | AC-019 |

## Architecture Phase Input

- Use cases: above. Constraints: owner rule, DESIGN.md rule 9, retired-setting mechanism, 500-line limit.
- Deferred to design: component moves, store reuse, removal list (see investigation notes, Notes For Architecture Design).

## Readiness Check

- Readiness gate (requirements-engineering.md) passed 2026-12-11: every use case listed with status and evidence; REQ/AC linked (traceability); Product result confirmed by the founder with spec, final references and runnable reference agreeing (Solution Designer review record); persisted-data loss explicit (Data Continuity); no open decision.
- Content ready for approval: Yes. Approved basis ready for design: Yes (SR-004).
- DEC-001 (the page design): decided by the founder through the Product result (rounds 1–8 consistency rule; rounds 9–11 his confirmation).

## Product Design Consistency Check (2026-12-11)

- The founder's rule, relayed by the Product UI/UX Designer: "ask solution designer to validate the logic if everything consistent then its automatic approval".
- Checked: design commit `68042d99` (`/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/applications-page-774`, branch `design/applications-page-774`), sections A–E, against UC-001..UC-014, REQ-001..REQ-011, DEC-001..DEC-010, AC-001..AC-014.
- Result: **Consistent** (no inconsistency). Answers: (a) `llmConfig` over the inherited model is valid (Read: `application-launch-override-overlay.ts`); the UI shows the inherited model's settings via `seedModelIdentifier`; the app-update-changes-model case is settled in the design spec. (b) Team Model locked until a runtime is known is the existing rule (`canSelectTeamModel`); keep the reason visible. (c) No required text conflicts; optional: Replace says data and settings are kept.
- To be stated in the spec: a non-owner window sends no owner-only request; section D's heading change recorded as REQ-012.
