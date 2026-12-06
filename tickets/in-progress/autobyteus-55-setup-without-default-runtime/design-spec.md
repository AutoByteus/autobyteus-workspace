# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-004` (design revision for ARCH-REV-001: AR-001..AR-003; requirements unchanged at SR-003)
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` at SR-003, approved by the Solution Designer within the direction (Task autobyteus-55, comments 1-5); the user informed in this conversation, 2026-12-04 (`solution-revision-record.md` SR-001..SR-003).
- Behavior-defining supplements and their approval references: the UI texts TXT-* in `requirements-doc.md` § UI texts, SR-003. Ryan sees the final texts and screenshots before the merge (REQ-010, AC-014), including the screenshot of his own case (AC-021).
- User approval of the design, when the direction requires it: `Not required` (the Task asks for the texts and a screenshot before merge, not for a design approval).
- Design status: `Ready`
- Canonical investigation-notes path: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/investigation-notes.md`
- Authorities read (design reading gate; file and date): `references/architecture-design.md`, `references/design-principles.md`, `/home/autobyteus/workspace/autobyteus-55/DESIGN.md` (all 2026-12-04, read in full for this design). `references/design-examples.md`: not used.
- Project design-principle conflicts with the general principles, or discrepancies: none. DESIGN.md rule 9: `@autobyteus/application-sdk-contracts` is part of the package format's clean cut (no compatibility code; an optional field is fine). Rule 13 (contract first): applied in § Data Contract; the contract is one optional field on an existing message.

## Current-State Read

Server. `ApplicationDefinitionRuntimeReadiness.prepare()` (`application-definition-runtime-readiness.ts` l.37-110) collects per-application diagnostics from real definition checks and, at l.67-73, from every issue of a launch readiness that is not `RUNNABLE`. Any diagnostic makes `isApplicationReady` false (l.112-114); startup (`application-platform-lifecycle.ts` l.65, 98, 116) and every catalog transition (`application-catalog-transition-service.ts` l.190) then quarantine the application, so all its slot routes answer 503 (investigation BEH-001, BEH-002). The launch readiness itself already separates `INVALID_PACKAGE` (package-scope issues, `application-launch-configuration-service.ts` l.110-111) from `HOST_REQUIREMENT_MISSING` (saved override and host capability issues, l.112-126), and an `ACTIVE` application that is not runnable already behaves as required: the setup loads and saves, launches answer 409 (IC-02, investigation BEH-003). The host issues carry only `code`, `slotKey`, `memberAddress` and a server sentence (`application-launch-host-capability-validator.ts` l.33-45); nothing tells a client which runtime or provider is concerned.

Web. `ApplicationShell.vue` (528 lines) mounts `ApplicationLaunchSetupPanel.vue` (524 lines) twice (setup page l.86-92, immersive Configure section l.170-176). Each panel instance owns the slot state, creates the settings owner `useApplicationConfiguration` (l.259), computes the entry gate and emits it (`setup-state-change`, `setup-kind-change`). The shell renders the pre-entry card at the very end of the page (l.94-117) with the gate's reason. The page has two save systems: per-slot "Save setup"/"Cancel changes" (panel l.136-186) and the settings' own save/cancel (`ApplicationConfigurationSection.vue` l.29-60). The gate's reasons are raw server text for the runtime and settings problems (`applicationSetupGate.ts` l.92-111). A failed slot save reloads everything (panel l.446) and a successful one rebuilds every slot's draft (l.437-439), so unsaved edits elsewhere are lost (investigation BEH-009). The slot card shows the technical authority panel, raw issue lines, "Execution resource" and a workspace picker up front (BEH-008).

Constraints: launch refusal and definition-error quarantine unchanged; the standalone host keeps failing fast; no stored data changes; the panel, the shell and `ApplicationTeamLaunchProfileEditor.vue` (506) must not grow; one owner for sign-in (`useAgentRuntimes`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale and supporting evidence: two subsystems and a shared contract. Server: readiness split, a contract field, the validator, the credential adapter, the model-selection guard, unit and e2e tests, two module docs. Web: a new page-level setup owner (two composables), the gate rewritten into blockers with targets, six new components, changes to the shell, the panel, the slot editor, both profile editors, the settings section and field input, the header util, localization (EN, zh-CN) and the matching tests (Final File Responsibility Mapping: about 35 files).
- Architectural risk: `High`
- Risk rationale and supporting evidence: a shared contract changes (`ApplicationLaunchIssue.cause`); application availability changes (what quarantines), which touches startup and catalog transitions; web state ownership moves (the setup state goes from the panel to one page-level owner shared by two presentations) and the save sequence changes from per-part to one page save over two server resources.
- Escalation trigger if implementation or validation discovers new impact: a host issue that must still quarantine; a consumer of `ApplicationLaunchIssue` outside the paths listed in Change Scope; a need for a combined server save route; the immersive phase needing its own setup state; any file over 500 lines growing.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | `application-definition-runtime-readiness.ts` l.67-73, l.104-109 | Host issues become quarantine diagnostics; selected mode throws on any diagnostic | Split host issues out of the diagnostics; keep them for the selected-mode throw only | None |
| Code + test | `application-launch-configuration-service.ts` l.109-127; IC-02 in `tests/e2e/runtime/application-import-codex-launch.e2e.test.ts` | Readiness already splits package from host issues; an `ACTIVE` not-runnable application already serves setup and refuses launches | The fix reuses this state; no new availability state | None |
| Code | `application-orchestration-recovery-service.ts` l.67-86 | Binding recovery covers every persisted known application | Leaving the application `ACTIVE` changes no recovery | None |
| Code | validator l.33-45, l.56-176; guard l.9-49; adapter l.44-55, l.68-87, l.157-177; `codex-account-sign-in.ts` l.13 | Each host issue is decided at one branch where the runtime kind is known; the adapter knows signed out vs unknown and the provider name | The cause is set where the issue is built; one issue builder for the validator and the guard | None |
| Runtime | API-24 log (real Codex, not logged in, autobyteus-36) | "Codex App Server authentication is unavailable: no logged-in account." = `toReadiness` of a `signedOut` reading | `SIGN_IN_REQUIRED` comes from the `signedOut` reading | None |
| Code | `useApplicationConfiguration.ts` l.106-193; `application-configuration.ts` (contracts) l.99-124 | Settings changes are per field key; readiness issues carry `fieldKey` and `code`; fields carry `label` | The bar names fields by label and finds their targets without server text | None |
| Code | `ApplicationLaunchSetupPanel.vue` l.276-524; `ApplicationShell.vue` l.86-117, l.170-176, l.320-350 | Two panel instances each own state; the shell only sees an emitted gate | One page-level setup owner created by the shell | None |
| Code | `useAgentRuntimes.ts` l.58, l.66-160 | One sign-in owner with `checkOnRebind`, sign-in, polling, `signedIn` announcement, `signInBrowserAvailable` | The sign-in fix reuses it | None |
| Command | adapter and validator unit tests (investigation Source Log) | Adapter test passes; the validator test needs the Prisma client generated first | Implementation runs the server package's prepare step before these tests | None |

## Intended Change

Server: a slot that cannot run for a host reason no longer quarantines its application; each host issue says, in a structured optional field, what is missing for which runtime or provider. Web: one page-level setup owner; a plain notice that says what is missing and how to fix it; only user decisions up front; one save for the whole page; an entry bar fixed at the bottom of the page that always shows Enter, the plain reason and the save actions, and takes the user to the first thing to fix.

## Change Scope (Mandatory)

- In scope: UC-001..UC-005. Server: application readiness (what quarantines), the `ApplicationLaunchIssue` contract (`cause`), the host-capability validator, the model-selection guard, the credential readiness adapter, their tests, a new e2e case, `applications.md` and `application_orchestration.md`. Web: the application setup page (shell setup phase and the immersive Configure section), its owners, components, utils, texts and tests.
- Derived consumers, when a stored or shared structure changes: `ApplicationLaunchIssue` is read by (1) the web setup page: the notice util (new reader of `cause`), the technical details (shows `code`/`message` as today), the gate (via the notice util); (2) the launch 409 body (`ApplicationLaunchConfigurationError` → REST, application backends through the SDK): carries the new optional field unchanged, nobody needs to read it; (3) `application-launch-configuration-diagnostics.ts` builds non-capability issues: no cause, unchanged; (4) the definition readiness: reads `scope` to split (new rule, below). No view, index or stored copy is derived from it.
- Deliberately left alone: the quarantine text and red box for real definition errors (FU-001); the catalog card; the standalone host and devkit (fail fast, REQ-009); the Lead Radar, Brief Studio and Socratic packages; the settings fields themselves and their server routes; Settings → Agent Runtimes and API Keys; the launch configuration store and its rules; the immersive control panel's layout; the server's sentences in issue `message` (they stay as the technical details).
- Follow-ups: FU-001, FU-002, FU-003, FU-004, FU-005; FU-006 (added by ARCH-REV-001) (`follow-ups.md`).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / Intent And AC IDs | Approved Trigger Or Governing Contract | Relevant Existing Behavior And Evidence Reference | Approved Change Or Preserved Outcome | Target Production Path / Lifecycle And Spine ID(s) |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | REQ-001, REQ-002; AC-001, AC-010 | Server startup | Host issues quarantine (notes BEH-001) | Only definition errors quarantine | DS-001 |
| BEH-002 | User | REQ-001; AC-002 | Import, catalog install, update, reload | Same via transition (BEH-002) | Same as BEH-001 | DS-002 |
| BEH-003 | User | REQ-003..REQ-007; AC-003..AC-008, AC-012 | Opening setup of a not-runnable application | Raw status and messages (BEH-003) | Plain notice with fixes; plain reason | DS-003, DS-005 |
| BEH-004 | User | REQ-003; AC-003 | Saving another runtime/model | Save works when active (BEH-004) | Now reachable; Enter enables from the saved result | DS-004 |
| BEH-005 | System | REQ-002; AC-010 | Definition error | Quarantine (BEH-005) | Preserved | DS-001, DS-002 |
| BEH-006 | Operational | REQ-009; AC-011 | Standalone host | Fail fast (BEH-006) | Preserved | DS-001 (selected mode) |
| BEH-007 | User | DEC-006 | Settings (autobyteus-37) | Own save, own gate reason (BEH-007) | Same data; save moves to the page's one save | DS-004 |
| BEH-008 | User | REQ-012..REQ-015; AC-016..AC-020 | Opening any setup | Technical panel and workspace up front (BEH-008) | Only decisions up front | DS-003 |
| BEH-009 | User | REQ-016..REQ-021; AC-021..AC-027 | Any edit on the setup page | Two saves; reason below the fold; lost edits (BEH-009) | One save; entry bar; marks; reveal; edits kept | DS-004, DS-007 |
| — | Contract | REQ-004, REQ-005 | `ApplicationLaunchIssue` | No runtime/provider on issues | Optional `cause` | DS-003 |
| — | System | REQ-003; AC-004 | Application backend launch | 409 when not runnable | Preserved | DS-006 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Relationship To This Design | Status / Approval Applicability |
| --- | --- | --- | --- | --- |
| `requirements-doc.md` § UI texts (TXT-*) | All user-facing texts, EN and zh-CN | REQ-004..REQ-007, REQ-012..REQ-020 | The localization keys implement exactly these texts | Approved within direction (SR-003); Ryan checks before merge |
| Task context: API-24 log and screenshots | The defect as a user sees it | AC-001, AC-002, AC-009 | Reproduction and the "before" picture | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (server) plus `Behavior Change` (setup page).
- Current design issue found: `Yes`
- Structural triggers that fire, each with evidence and the response:
  - Data contract: `ApplicationLaunchIssue` gains `cause` → § Data Contract, validated by walks.
  - Behavior by absence: the quarantine follows from "any diagnostic", where host issues count as definition errors (readiness l.67-73) → an explicit rule: package-scope issues and definition checks quarantine; host-scope issues never do.
  - Responsibility overload / file over the limit: the panel (524) owns state, requests, previews, gate and view; the shell (528) owns the pre-entry card and gate plumbing → state moves to `useApplicationLaunchSetup` and `useApplicationSetup`; the panel becomes a view; the shell's card becomes `ApplicationSetupEntryBar`. Both files shrink.
  - Split sequence / one owner for coordination: the page save spans the slot owner and the settings owner → `useApplicationSetup` drives the sequence (slots in page order, then settings) and calls each owner itself.
  - Derived data: "what changed" is needed by the bar's reason, the "Save and enter" rule, the marks and the reveal target → one derivation (`applicationSetupChanges.ts`), read by all four.
  - Repeated coordination: the guard and the validator build the same HOST_CAPABILITY model issues with separate literals → one issue builder.
  - Several kinds or forms: the cause is traced per runtime family: Codex/Grok (browser sign-in), Claude/Antigravity (command line), DeepSeek Harness (key setting), AutoByteus with an API provider (provider key), AutoByteus local (no credential), Grok/Antigravity credential `unsupported` (no cause, FU-004); for agent and team slots, team scope and members.
  - Empty indirection: checked for each new piece in § Interface Boundary Mapping; none only forwards.
  - Hidden dependency: none added; the setup owner is created by the shell and passed as a prop.
- Deliberate deviations from a principle: None.
- Root cause classification: `Missing Invariant` (server: "only definition errors quarantine" was never stated, so host issues fell into the quarantine) and `Boundary Or Ownership Issue` (web: the page's setup state and entry decision are owned by a child panel, twice, and the save sequence is split between two owners with no coordinator).
- Refactor needed now: `Yes`
- Evidence: Current-State Read; investigation BEH-001, BEH-003, BEH-008, BEH-009.
- Design response: the readiness rule, the contract field, one page-level setup owner, the gate as an ordered list of blockers with targets, the view components.
- Refactor rationale: one save and an always-visible reason need one owner of the whole page's state; adding them to the two over-limit files would grow both and keep two instances of the state.
- Intentional deferrals and residual risk: FU-001 (definition-error quarantine message), FU-002 (relayed node and Claude API-key mode advice: the notice still offers "choose another" first), FU-004 (Grok/Antigravity cannot be reported runnable by the credential adapter).

## Terminology

Project glossary: `GLOSSARY.md` (runtime names). Task words, each used in one meaning:

- **Host issue**: an `ApplicationLaunchIssue` with scope `HOST_OVERRIDE` or `HOST_CAPABILITY`: something this computer or the saved choice lacks. It never quarantines.
- **Definition error**: a package-scope issue (`PACKAGE`) or a failed definition check in readiness. It quarantines, as today.
- **Cause**: the structured "what is missing, for which runtime" of a host-capability issue (`ApplicationLaunchIssue.cause`).
- **Setup owner**: `useApplicationSetup`, the one owner of a setup page's state for one application.
- **Part**: a unit the page saves with one request: a slot, or the application's settings.
- **Blocker**: one reason entry is not possible now, with its plain text and its target.
- **Target**: the place on the page a blocker or a change points to (`notice`, a slot part, a setting).
- **Entry bar**: the bar fixed at the bottom of the setup page with Enter, the reason and the save actions.

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths and files in this scope: host issues as quarantine diagnostics; the per-slot and settings save/cancel buttons and their messages; the panel's own state and its emitted gate; the pre-entry card and its per-kind texts; the amber raw readiness box; the reload-after-failed-save; the generic-host notice. All listed in the Removal Plan.
- Compatibility wrappers, dual paths, or legacy fallbacks this design keeps: `None`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section (`autobyteus-application-sdk-contracts/src/execution-resources.ts`).
- Shown to the user: the handoff result names the contract and its validation; no contract decision needs the user (an optional field, no stored data).

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `ApplicationLaunchIssue` (existing) | REST `GET/PUT/DELETE …/execution-resource-configurations[/<slot>]` → Studio; launch 409 body → application backend | `cause?: ApplicationLaunchIssueCause` (new, optional) | What is missing for the issue, in structured form; absent when the server cannot say (then the notice uses TXT-OTHER) | `hostCapabilityIssue()` in the validator module, used by the validator and the model-selection guard | `applicationLaunchReadinessNotice.ts` (notice lines, fixes, short reason) |
| `ApplicationLaunchIssueCause` (new) | inside the issue | `kind`: `RUNTIME_NOT_AVAILABLE` \| `SIGN_IN_REQUIRED` \| `API_KEY_REQUIRED` \| `MODEL_NOT_OFFERED` | Which problem: TXT-RUNTIME, TXT-SIGNIN, TXT-KEY-*, TXT-MODEL | same | notice util: line text, fix list, short reason, grouping |
| | | `runtimeKind: string` | The runtime the issue concerns, as the configuration names it (`codex_app_server`, …) | same | notice util: runtime name (`agentRuntimeName`), sign-in route and command (from `useAgentRuntimes` and the commands map), grouping key |
| | | `providerName: string \| null` (only on `API_KEY_REQUIRED`) | The provider whose key is missing (e.g. "OpenAI"); `null` when the key belongs to the runtime itself (DeepSeek Harness) | same | notice util: TXT-KEY-PROVIDER vs TXT-KEY-RUNTIME, TXT-FIX-KEY |

```ts
export type ApplicationLaunchIssueCause =
  | { kind: "RUNTIME_NOT_AVAILABLE"; runtimeKind: string }
  | { kind: "SIGN_IN_REQUIRED"; runtimeKind: string }
  | { kind: "API_KEY_REQUIRED"; runtimeKind: string; providerName: string | null }
  | { kind: "MODEL_NOT_OFFERED"; runtimeKind: string };

export type ApplicationLaunchIssue = { /* existing fields unchanged */ cause?: ApplicationLaunchIssueCause };
```

- Identities and relationships: an issue has no identity of its own; it belongs to its slot (`slotKey`) and subject (`memberAddress`). `cause` is a value inside it. The web groups issues by `cause.kind` + `runtimeKind` + `providerName` (one line per group, DEC-005).
- Invariants and lifecycle: computed on every read of the launch view, never stored. `cause` appears only on `HOST_CAPABILITY` issues. Set per branch (validator line numbers from the investigation):
  - runtime not registered (l.69-77) → `RUNTIME_NOT_AVAILABLE`, `runtimeKind` = the configured value;
  - runtime disabled (l.78-89) → `RUNTIME_NOT_AVAILABLE`;
  - current-model selection required or model unavailable (l.91-111, and the guard) → `MODEL_NOT_OFFERED`;
  - model list unreadable (l.114-128) → no cause (the reason may be sign-in, network or the CLI; the notice says TXT-OTHER and shows the server text under technical details);
  - model not offered (l.131-140) → `MODEL_NOT_OFFERED`;
  - workspace missing (l.141-149) → no cause;
  - credential not configured (l.151-174) → from the adapter's new `missing`: `SIGN_IN` → `SIGN_IN_REQUIRED`; `API_KEY` → `API_KEY_REQUIRED` with `providerName`; none → no cause.
  - Adapter `missing`: Codex or Claude reading `signedOut` → `SIGN_IN`; DeepSeek Harness reading `signedOut` → `API_KEY` (`providerName: null`); provider key not configured → `API_KEY` (`providerName: setting.provider.name`); reading `unknown`, provider read failure, `unsupported` → none.
- One example per case:

```json
{ "severity": "blocking", "scope": "HOST_CAPABILITY", "code": "RUNTIME_AUTHENTICATION_UNAVAILABLE", "slotKey": "leadFinder", "memberAddress": null,
  "message": "Codex App Server authentication is unavailable: no logged-in account.",
  "cause": { "kind": "SIGN_IN_REQUIRED", "runtimeKind": "codex_app_server" } }
{ "scope": "HOST_CAPABILITY", "code": "RUNTIME_AUTHENTICATION_UNAVAILABLE", "slotKey": "leadFinder", "message": "Provider 'OpenAI' has no configured credential.",
  "cause": { "kind": "API_KEY_REQUIRED", "runtimeKind": "autobyteus", "providerName": "OpenAI" }, "…": "…" }
{ "scope": "HOST_CAPABILITY", "code": "RUNTIME_AUTHENTICATION_UNAVAILABLE", "message": "DeepSeek Harness authentication is unavailable: …",
  "cause": { "kind": "API_KEY_REQUIRED", "runtimeKind": "deepseek_harness", "providerName": null }, "…": "…" }
{ "scope": "HOST_CAPABILITY", "code": "RUNTIME_UNAVAILABLE", "message": "…", "cause": { "kind": "RUNTIME_NOT_AVAILABLE", "runtimeKind": "claude_agent_sdk" }, "…": "…" }
{ "scope": "HOST_CAPABILITY", "code": "MODEL_UNAVAILABLE", "message": "…", "cause": { "kind": "MODEL_NOT_OFFERED", "runtimeKind": "autobyteus" }, "…": "…" }
{ "scope": "HOST_CAPABILITY", "code": "RUNTIME_AUTHENTICATION_UNAVAILABLE", "message": "Antigravity CLI … model list …", "…": "no cause → TXT-OTHER" }
{ "scope": "HOST_OVERRIDE", "code": "SAVED_MEMBER_TOPOLOGY_STALE", "message": "…", "staleMembers": [], "…": "no cause; the notice reads the code → TXT-SAVED" }
```

### Data Contract Validation

| Use Case / Scenario ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| SCN-001 (Brief Studio, Codex signed out) | Startup readiness → view GET | readiness status/scope | issues for `/`, `/researcher`, `/writer`, each `SIGN_IN_REQUIRED` `codex_app_server` | Yes: one group → one TXT-SIGNIN line; Sign in button (browser route) |
| SCN-002 (Lead Radar import, Codex signed out) | Transition readiness → view GET | same | one issue `SIGN_IN_REQUIRED` | Yes |
| SCN-003 (switch to Claude, signed in) | PUT → view | issues | `RUNNABLE`, no issues | Yes (nothing to read) |
| SCN-003 (switch to Claude, signed out) | PUT → view | issues | `SIGN_IN_REQUIRED` `claude_agent_sdk` | Yes: TXT-FIX-COMMAND `claude auth login` |
| SCN-003 (switch to an OpenAI model, no key) | PUT → view | issues | `API_KEY_REQUIRED` `autobyteus` "OpenAI" | Yes: TXT-KEY-PROVIDER, link to API Keys |
| SCN-004 (DeepSeek Harness without key) | view GET | issues | `API_KEY_REQUIRED` `deepseek_harness` null | Yes: TXT-KEY-RUNTIME |
| SCN-004 (runtime disabled) | view GET | issues | `RUNTIME_NOT_AVAILABLE` | Yes: TXT-RUNTIME, link to Agent Runtimes |
| SCN-004 (saved model gone) | view GET; PUT refused by the guard | issues; 409 body | `MODEL_NOT_OFFERED` | Yes: TXT-MODEL; a refused save shows its own text at the slot |
| SCN-007 (saved choice stale) | view GET | `code` `SAVED_*` | — | Yes (code, no cause needed): TXT-SAVED + Reset |
| SCN-005 (definition error) | readiness | scope `PACKAGE` / definition checks | quarantine | Yes: never reaches the page's notice |
| DS-006 (launch refused) | 409 body | — | readiness with causes | Yes: optional field, backends ignore it |

- Checks run against existing data or real dependencies: no stored data (computed per read). Real dependency: the API-24 run of autobyteus-36 (real Codex without a login) produced "…authentication is unavailable: no logged-in account.", which only `toReadiness` of a `signedOut` reading writes (`codex-account-sign-in.ts` l.13), so the `SIGN_IN_REQUIRED` branch is the one a real signed-out Codex takes. IC-02 (existing e2e) shows the three-member issue set. No new prototype: the field labels an outcome the validator already computes at the same branch, and the readers are in this change.
- Contract changes the validation caused: dropped a top-level `runtimeKind` on every issue (the workspace branch and the model-list branch would carry a runtime with no truthful problem, and `SAVED_*` issues need none); dropped a separate `missingCredential` field in favour of one tagged `cause`, so no combination of fields can contradict another.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Decision: `Not Affected`. Availability is in memory; launch readiness and issues are computed per read; saved slot overrides and settings keep their shape and meaning; no request body changes.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001, BEH-005, BEH-006 | Server start | Application `ACTIVE` (or quarantined for a definition error) | `ApplicationDefinitionRuntimeReadiness` | The defect at startup |
| DS-002 | Primary End-to-End | BEH-002 | Import / install / update / reload | Same | `ApplicationCatalogTransitionService` (readiness decides) | The defect at import |
| DS-003 | Primary End-to-End | BEH-003, BEH-008 | Open the setup page | Notice, slot cards, settings, bar rendered | `useApplicationSetup` | What the user sees |
| DS-004 | Primary End-to-End | BEH-004, BEH-007, BEH-009 | Save / Save and enter | Parts saved; Enter or new reason | `useApplicationSetup` | One save |
| DS-005 | Return-Event | BEH-003 | Sign in from the notice | Setup refreshed; Enter enabled | `ApplicationRuntimeSignInFix` → `useApplicationSetup` | Fix without leaving |
| DS-006 | Primary End-to-End | — | Backend launch | 409 or run | host service (unchanged) | Launch stays refused |
| DS-007 | Bounded Local | BEH-009 | Press blocked Enter | First target visible and focused | `ApplicationSetupEntryBar` | "See what to do" |

## Primary Execution Spine(s)

- DS-001: `Server start -> ApplicationPlatformLifecycle -> ApplicationDefinitionRuntimeReadiness.prepare -> LaunchConfigurationService.getView -> HostCapabilityValidator -> readiness splits definition errors from host issues -> lifecycle marks ready / quarantines definition errors only -> availability ACTIVE -> slot routes serve`
- DS-002: `Studio import / catalog install -> ApplicationCatalogTransitionService -> readiness.prepare (same split) -> reentry quarantines definition errors only -> ACTIVE`
- DS-003: `ApplicationShell -> useApplicationSetup.load -> useApplicationLaunchSetup.load (GET view + resources) ∥ useApplicationConfiguration.load (GET settings) -> REST -> LaunchConfigurationService.getView -> HostCapabilityValidator (+ credential adapter) -> issues with cause -> buildApplicationSetupGate + buildLaunchReadinessNotice -> Panel (notice, slot cards, settings) + EntryBar`
- DS-004: `EntryBar Save / Save and enter -> useApplicationSetup.save -> for each changed slot in page order: useApplicationLaunchSetup.saveSlot (PUT) -> then useApplicationConfiguration.save (PUT) -> gate recomputed -> "Saved" or the part's failure -> (Save and enter) Shell.enterApplication when the gate allows`
- DS-006: `Application backend -> host service requireRunnableExecutionResource -> LaunchConfigurationService.requireRunnableConfiguration -> 409 APPLICATION_SETUP_REQUIRED` (unchanged).

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | Readiness evaluates every application. Definition checks and package-scope launch issues still become diagnostics; host issues are kept apart. Without diagnostics the application is ready and `ACTIVE`, even if a slot cannot run. In selected-application mode the host issues still throw `ApplicationSetupRequiredError`. | application, launch readiness, diagnostic, host issue | `ApplicationDefinitionRuntimeReadiness` | issue builder, credential readiness |
| DS-002 | Same rule after any committed catalog change; reentry consumes `getSetupRequiredDetail`, which now only exists for definition errors. | same | transition service | — |
| DS-003 | The shell creates one setup owner per application id. Loading reads the launch view, resources and settings. The gate turns state into an ordered list of blockers; the notice util turns host issues into grouped plain lines and fixes. The panel and the bar render them. | setup, part, blocker, target | `useApplicationSetup` | notice util, changes util, sign-in fix |
| DS-004 | The bar's Save asks the setup owner to save; it saves each changed slot, then the settings, each with its own request, keeping other drafts. A failed part keeps its edits and shows its failure. "Save and enter" enters when the gate is clear after the save. | part, draft, saved view | `useApplicationSetup` | changes util |
| DS-005 | The sign-in fix starts Studio's own sign-in for the runtime; when `useAgentRuntimes` announces the runtime signed in, the fix asks the setup owner to load again; the new view is runnable, the notice disappears and Enter enables. | runtime, sign-in | `ApplicationRuntimeSignInFix` | `useAgentRuntimes` |
| DS-007 | Pressing Enter while blocked never enters: the bar asks the setup owner to reveal the first blocker's target; the owning component opens its disclosure; the bar scrolls to the target and focuses it. | blocker, target | `ApplicationSetupEntryBar` | `applicationSetupTarget.ts` |

## Spine Actors / Main-Line Nodes

Server: `ApplicationPlatformLifecycle`, `ApplicationCatalogTransitionService`, `ApplicationDefinitionRuntimeReadiness`, `ApplicationLaunchConfigurationService`, `ApplicationLaunchHostCapabilityValidator`. Web: `ApplicationShell`, `useApplicationSetup`, `useApplicationLaunchSetup`, `useApplicationConfiguration`, `ApplicationLaunchSetupPanel`, `ApplicationSetupEntryBar`.

## Ownership Map

- `ApplicationDefinitionRuntimeReadiness`: owns the rule "what makes an application not ready" (definition errors only) and the selected-mode fail-fast (definition errors and host issues).
- `ApplicationLaunchHostCapabilityValidator` (module): owns host-capability issues, including their `cause`; exports the one issue builder.
- `ApplicationProviderCredentialReadinessAdapter`: owns credential readiness, now including what is missing (`missing`).
- `useApplicationSetup` (new): owns one application's setup page: creates and holds the two part owners, loading both, the page save sequence, discard, the "Saved" mark, the reveal request, the gate (blockers, primary action), the page kind (header), and the one adoption rule for server responses (§ Adopting A Server Response). It takes `applicationId` as a ref (AR-002): it watches it with `immediate: true`; on every change it clears every part's state (views, drafts, previews, editor readiness, failures, the saved mark, the reveal request) and, when the id is not empty, loads. The shell passes `computed(() => application.value?.id ?? '')`, so the first load starts when the shell has loaded the application record, as the panel's mount does today (shell l.43), and a route change to another application (shell l.500-512) reloads for the new id. Created by the shell, passed by prop.
- `useApplicationLaunchSetup` (new, moved from the panel): owns the slot part: views, readiness, available resources, drafts, editor readiness, selection previews, per-slot save and reset requests and their failures. It never decides on its own which drafts a response replaces: every response it receives goes through `adopt(response, { subjectSlotKey })`, which applies the adoption rule with the "slot has unsaved edits" fact the setup owner passes in.
- `useApplicationConfiguration` (existing): owns the settings part; loses `saveMessage` and `gateInput`; `save()` reports success.
- `ApplicationLaunchSetupPanel` (view): renders header, notice, slot cards and the settings section from the setup owner; no state of its own except presentation.
- `ApplicationSetupEntryBar` (new view): renders the gate; owns the reveal sequence (DS-007) and the Save-and-enter sequence's last step (emit `enter`).
- `ApplicationShell`: creates the setup owner; renders the bar in the setup phase; uses the gate for Reload in the immersive phase; owns entering (unchanged).

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| REST routes (`application-execution-resources.ts`, `application-configuration.ts`) | launch configuration service; configuration service | transport | unchanged |

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By Which Owner / File / Structure | Notes |
| --- | --- | --- | --- |
| readiness l.67-73: every non-`RUNNABLE` issue pushed as a diagnostic | Host issues must not quarantine | package-scope issues → diagnostics; host issues → selected-mode list | REQ-001/002/009 |
| guard's own issue literal (`application-current-model-selection-guard.ts` l.32-40) | Same issue as the validator's | `hostCapabilityIssue()` | one builder |
| panel state and requests (l.245-524: refs, `loadSetup`, `saveConfiguration`, `resetPackageDefaults`, `resetDraft`, `updateDraft`, previews wiring, `gateState`, emits `setup-state-change`, `setup-kind-change`) | State moves to owners | `useApplicationLaunchSetup`, `useApplicationSetup` | panel becomes a view |
| panel per-slot Save / Cancel buttons, `saveMessages`, success texts (l.136-186) | One page save | entry bar | Reset to package defaults stays in the slot card |
| panel amber readiness box (l.65-76) | Raw status and messages | `ApplicationLaunchReadinessNotice.vue` | — |
| reload after a failed slot save (l.446) | Loses edits (REQ-021) | failure kept at the part | — |
| settings section action row (`ApplicationConfigurationSection.vue` l.29-60) | One page save | entry bar; the part failure line stays in the section | — |
| `useApplicationConfiguration` `saveMessage`, `gateInput`, `ApplicationConfigurationGateInput` type | Saved mark and gate owned by the setup owner | `useApplicationSetup`, `buildApplicationSetupGate` | — |
| shell pre-entry card (l.94-117), `applicationReadyNotice` (l.56-58), `updateSetupGateState`, `launchSetupGateState`, `createDefaultSetupGateState`, `setupKind`, `gateTexts`, `preEntryGateDescription` | Bar and owner | `ApplicationSetupEntryBar`, `useApplicationSetup` | shell shrinks |
| `applicationSetupGateTexts` and `ApplicationSetupGateTexts` (`applicationSetupHeader.ts` l.36-58) | Per-kind gate card gone | TXT-BAR-READY | — |
| `buildLaunchSetupGateState`, `ApplicationLaunchSetupGateState` | Replaced | `buildApplicationSetupGate` → `ApplicationSetupGate` | clean cut, all callers in this change |
| `hasUnsavedDraftChanges` (`applicationLaunchProfile.ts` l.357-365) | Its only caller is the old gate (`applicationSetupGate.ts` l.78; grep) | `applicationSetupChanges.ts` (per-part comparison) | `normalizeDraft` (l.348-355) moves into the changes util or stays as the one normalization it uses; no second comparison remains (AR-003) |
| slot editor raw issue box (l.3-35) and authority panel (l.37-97) in the default view | Behind details | `ApplicationSlotTechnicalDetails.vue` (moved, content unchanged) | REQ-014 |
| profile editors' workspace pickers in the default view | Behind "Change" | `ApplicationWorkspaceLine.vue` (reuses `ApplicationWorkspaceRootSelector.vue`) | REQ-013 |
| presentation classes that become unused (`slotActionRowClasses`, `primaryActionButtonClasses`, `slotSelectionCardClasses`, `currentSelectionTextClasses` if unused after the "Now:" line) | Dead after the button/summary removal | — | remove only those with no reader after the change |
| localization keys: panel `save`, `saving`, `saved`, `cancelChanges`, `saveOrResetChangesBeforeEntry`, `savingBeforeEntry`, `waitingForLoadBeforeEntry`, `currentSelection`, `title`, `heading`, `description`, `headingBoth`, `descriptionBoth`, `unableToLoad` only if replaced; settings `save`, `saving`, `saved`, `cancelChanges`, `saveOrResetBeforeEntry`; shell `applicationReadyNotice`, `preEntryGateTitle*`, `preEntryGateDescription*`; slot editor labels replaced by TXT-PAGE-* | Dead after the change | new TXT keys | EN and zh-CN together; remove every key with no reader (grep), keep those still read |
| tests asserting removed behavior (quarantine of host issues; per-slot save buttons; raw box; pre-entry card) | Behavior removed | updated tests | DESIGN.md rule 11 |

## Return Or Event Spine(s) (If Applicable)

DS-005: `useAgentRuntimes` `signedIn` announcement (runtime kind) → `ApplicationRuntimeSignInFix` → `setup.load()` → new view → notice/gate update.

## Bounded Local / Internal Spines (If Applicable)

- Parent `useApplicationSetup`, the save sequence: `save() -> saving=true -> for slot in page order with unsaved edits (from the changes derivation, AR-003) and ready editor: launchSetup.saveSlot(slot) (failure recorded, continue) -> if settings changed and valid: configuration.save() -> saving=false -> savedMark = all succeeded && something was saved`. `saveAndEnter()`: `await save(); return gate.isLaunchReady` (the bar emits `enter` on true).
- Parent `ApplicationSetupEntryBar`, DS-007: `press Enter -> gate.isLaunchReady ? emit('enter') : setup.reveal(gate.blockers[0].target) -> await nextTick() -> revealSetupTarget(target) (scrollIntoView center, focus first focusable)`. Components holding a disclosure (slot editor "More options", workspace line "Change", settings section) watch `setup.revealRequest` and open when the target is inside them.

### Adopting A Server Response (AR-001)

One rule, owned by the setup owner and applied by each part owner, for every server response the page takes in: load and "Refresh setup", the automatic refresh after sign-in (DS-005), the refresh when the immersive Configure section opens, a slot PUT, a slot DELETE ("Reset to package defaults") and the settings PUT. Read "has unsaved edits" from the changes derivation (AR-003), taken just before the response is applied.

| What | Rule |
| --- | --- |
| Launch readiness, settings readiness | Always from the latest response. |
| The response's subject slot (the slot just saved or reset) | Takes the new view; its draft is rebuilt from it; its selection preview is cleared; its editor re-emits its readiness for the new view. |
| Any other slot without unsaved edits | Same as the subject slot. |
| A slot with unsaved edits (not the subject) | Keeps its view (the baseline its edits and "Changed" marks compare against), its draft, its selection preview and its editor readiness. It takes the server's view when it is saved, reset or discarded. |
| Settings | Take the new view (field states, readiness); each field with an unsaved change keeps its draft (a typed secret included); every other field's draft is rebuilt from the new view. After a successful settings PUT nothing is unsaved (all changes were sent; inputs are disabled while saving). |
| A failed request | Adopts nothing: drafts, views and previews stay; the failure shows at its part (save, reset) or as the load error (load). No reload follows a failure. |
| "Discard changes" | Drops every draft and preview, then loads; with nothing unsaved every part takes the server state. |
| Another application id | Clears everything and loads (AR-002); unsaved edits of the previous application are not kept (as today). |

Keeping an edited slot's old view means its technical details may show the slot's issues as of the last time it was taken in; the launch readiness that drives the notice and the gate is always the latest, so nothing the user acts on is stale.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| `hostCapabilityIssue()` | DS-001, DS-003 | validator module | build a HOST_CAPABILITY issue with its cause | one builder for validator and guard | two literals drift |
| credential `missing` | DS-003 | validator | say what credential is missing | cause needs it | validator parsing reason strings |
| `applicationLaunchReadinessNotice.ts` | DS-003 | setup owner, gate, notice view | group host issues; lines, fixes, short reason; commands map | plain words from structure | texts recomputed in components |
| `applicationSetupChanges.ts` | DS-003, DS-004, DS-007 | setup owner | list changed fields (target, label) from slot views/drafts and settings changes; "slot has unsaved edits" ⇔ a change targets that slot | one derivation for the reason, marks, reveal, save-and-enter, the save sequence and the adoption rule (AR-003) | six copies of "what changed" |
| `applicationSetupTarget.ts` | DS-007 | bar, components | target type, its DOM attribute, `revealSetupTarget` | one addressing scheme | ad-hoc selectors |
| `ApplicationRuntimeSignInFix.vue` | DS-005 | notice | sign-in button / command + copy, waiting text, refresh on signed in | reuse Studio's sign-in | sign-in logic in the notice |
| `useAgentRuntimes` (existing) | DS-005 | sign-in fix | runtimes, sign-in route, start/cancel, announcement | existing owner | second sign-in owner |

## Ownership Boundaries

The server's readiness owns availability; the validator owns host issues and their cause; the web never derives a cause from `message` text. On the page, the setup owner is the only entry for loading, saving, discarding and revealing; components never call the part owners' requests directly (the panel passes the setup owner's part owners to the slot editors for draft updates only, as today's emits do). The shell owns entering.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) It Encapsulates | Upstream Callers That Must Use The Boundary | Forbidden Bypass Shape | If Boundary API Is Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `useApplicationSetup` | `useApplicationLaunchSetup`, `useApplicationConfiguration`, gate, changes | shell, panel, bar, notice, sign-in fix | the bar calling `configuration.save()` or `launchSetup.saveSlot()` itself | add the method to the setup owner |
| `ApplicationDefinitionRuntimeReadiness` | launch view, validator, definition validator | lifecycle, transition | lifecycle reading launch readiness to decide quarantine | — |

## Dependency Rules

- Server: readiness → launch configuration service → validator → credential adapter, sign-in reader (unchanged direction). The guard imports the builder from the validator module (same folder).
- Web: shell → `useApplicationSetup` → part owners and utils; panel, bar, notice, slot editor → the setup owner object (prop) and utils; utils depend on nothing in components. The notice util depends on `@autobyteus/agent-presentation-contracts` (`agentRuntimeName`, already a web dependency) and the contracts types. `ApplicationRuntimeSignInFix` depends on `useAgentRuntimes` only.
- Collaborators: `useApplicationSetup({ applicationId: Ref<string>, restBaseUrl, t })` creates its two part owners itself (they are its parts, not shared); the shell creates the setup owner once per mounted shell, passes `computed(() => application.value?.id ?? '')` and passes the owner by prop; the owner follows the id (AR-002) (Principle 16: no lookup, no after-construction wiring). Process-wide bindings added: `None`.
- Forbidden: components keeping their own copy of drafts or of "what changed"; the gate reading `message` text for decisions; the web parsing server sentences.

## Interface Boundary Mapping

| Interface / API / Query / Command / Method | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `ApplicationLaunchIssue.cause` | host issue | what is missing | — | contract |
| `ApplicationProviderCredentialReadiness` `{ configured, reason, missing }` | credential | `missing: { kind: "SIGN_IN" } \| { kind: "API_KEY"; providerName: string \| null } \| null` | authority | adds information, not forwarding |
| `hostCapabilityIssue(configuration, subject, code, message, cause?)` | host issue | build one issue | slot + subject | used by validator and guard |
| `useApplicationSetup({ applicationId: Ref<string>, restBaseUrl, t })` → `{ launchSetup, configuration, kind, loading, gate, changes, savedMark, revealRequest, load(), save(), saveAndEnter(): Promise<boolean>, discard(), reveal(target), isChanged(target), slotHasUnsavedEdits(slotKey) }` | one application's setup page | coordination of two parts; the adoption rule | application id (ref, followed) | combines two owners (not empty) |
| `useApplicationLaunchSetup({ applicationId, fetchJson, slotHasUnsavedEdits })` → `{ views, readiness, availableResources, drafts, editorReadiness, previews, saveErrors, load(), saveSlot(slotKey): Promise<boolean>, resetPackageDefaults(slotKey), clear(), updateSelection, updateLaunchProfile, updateEditorReadiness }` | slot part | state + slot requests; applies the adoption rule to each response | slot key | `slotHasUnsavedEdits` is a question the owner asks the setup owner (a narrowed function, Principle 13), not a step of another sequence |
| `useApplicationConfiguration` `load()` / `save()` | settings part | applies the adoption rule (keep the drafts of changed fields) | application id | |
| `buildApplicationSetupGate(input) → { isLaunchReady, blockers: ApplicationSetupBlocker[], primaryAction: 'ENTER' \| 'SAVE_AND_ENTER' \| 'SAVE', reason: string \| null }` | entry decision | order blockers, compose the bar reason | — | pure function |
| `ApplicationSetupBlocker = { kind, text, target }`; kinds `LOADING`, `LOAD_ERROR`, `SAVING`, `SAVE_ERROR`, `INCOMPLETE`, `INVALID`, `UNSAVED`, `SETTING`, `NOT_RUNNABLE` | blocker | REQ-018 order | — | |
| `ApplicationSetupTarget = { kind: 'setup' } \| { kind: 'notice' } \| { kind: 'slot'; slotKey; part?: 'runtime' \| 'model' \| 'folder' \| 'resource' \| 'members' \| 'modelSettings' } \| { kind: 'setting'; fieldKey } \| { kind: 'settings' }` | target | address on the page | explicit per kind | rendered as `data-setup-target` |
| `listSetupChanges({ views, drafts, configurationView, configurationChanges, slotCount, t }) → Array<{ target, label }>` | changes | page order; each slot draft compared per part (selection → `resource`, runtime, model, workspace → `folder`, member overrides → `members`, llm config → `modelSettings`) after the same normalization `hasUnsavedDraftChanges` uses today, so "the draft differs" ⇔ "some part differs" | — | one derivation |
| `buildLaunchReadinessNotice({ readiness, views, appName, t }) → { title, problems: [{ kind, text, runtimeKind?, providerName? }], effect, fixes, shortReason } \| null` | notice | grouping and texts | — | the gate takes `shortReason` |

## Interface Boundary Check

| Interface | Responsibility Is Singular? | Identity Shape Is Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `cause` | Yes | Yes (tagged) | Low | — |
| `useApplicationSetup` | Yes (one page) | Yes | Low | — |
| `ApplicationSetupTarget` | Yes | Yes (tagged) | Low | — |
| gate | Yes | N/A | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Current / Proposed Name | Natural? | Same Meaning Everywhere? | Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| issue cause | `ApplicationLaunchIssueCause` | Yes | Yes | Low | — |
| page setup owner | `useApplicationSetup` (page) vs `useApplicationLaunchSetup` (slots) | Yes | Yes: "launch setup" already means the slot part in this code (`ApplicationLaunchSetupPanel`, texts) | Medium | doc comments state the split |
| gate | `buildApplicationSetupGate` (was `buildLaunchSetupGateState`) | Yes | Yes | Low | old name removed |
| runtime names | `agentRuntimeName` | Yes | Yes (GLOSSARY) | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need / Concern | Existing Capability Area / Subsystem | Decision | Why | If New, Why Existing Areas Are Not Right |
| --- | --- | --- | --- | --- |
| sign-in | `useAgentRuntimes` | Reuse | one owner | — |
| runtime names | `@autobyteus/agent-presentation-contracts` | Reuse | glossary names | — |
| folder picker | `ApplicationWorkspaceRootSelector.vue` | Reuse | unchanged picker behind "Change" | — |
| selection previews | `useApplicationLaunchSelectionPreviews` | Reuse | moved with the slot state | — |
| settings | `useApplicationConfiguration` | Extend (narrow) | own part | — |
| page coordination | none | Create New | no owner coordinates the two parts today | the panel is a view of one presentation; the shell is over the limit |

## Subsystem / Capability-Area Allocation

| Subsystem / Capability Area | Owns Which Concerns | Related Spine ID(s) | Governing Owner(s) Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| server `application-platform/runtime` | readiness rule | DS-001, DS-002 | readiness | Extend | |
| server `application-platform/launch-configuration` | host issues, cause, credential missing | DS-003 | validator | Extend | |
| `autobyteus-application-sdk-contracts` | issue contract | DS-003 | all | Extend | optional field |
| web `composables/` | setup owners | DS-003, DS-004 | page | Create New / Extend | flat folder, as existing application composables |
| web `utils/application/` | gate, notice, changes, target | DS-003, DS-004, DS-007 | setup owner | Create New / Extend | |
| web `components/applications/setup/` | notice, sign-in fix, technical details, workspace line, changed mark, entry bar | DS-003..DS-007 | views | Create New | |

## Final File Responsibility Mapping

Change inventory: `A` add, `M` modify, `R` remove.

| File | Kind | Owner / Boundary | Concrete Concern |
| --- | --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/execution-resources.ts` | M | contract | `ApplicationLaunchIssueCause`, `cause?` |
| `autobyteus-server-ts/src/application-platform/runtime/application-definition-runtime-readiness.ts` | M | readiness | split: package issues → diagnostics; host issues → `hostSetupIssues` (selected mode throw only, same `ApplicationSetupRequiredError` text) |
| `…/launch-configuration/application-launch-host-capability-validator.ts` | M | validator | export `hostCapabilityIssue`; set `cause` per branch |
| `…/launch-configuration/application-current-model-selection-guard.ts` | M | guard | use `hostCapabilityIssue` with `MODEL_NOT_OFFERED` |
| `…/launch-configuration/application-provider-credential-readiness-adapter.ts` | M | credential | `missing` |
| server unit tests: readiness, validator, adapter, guard; lifecycle/transition tests that assert host-issue quarantine | M | tests | AC-001, AC-002, AC-008, AC-010, AC-011 |
| `autobyteus-server-ts/tests/e2e/runtime/application-import-codex-launch.e2e.test.ts` (or a sibling file in the same harness) | M/A | e2e | signed out before startup (Brief Studio, Socratic) and before import + reload: `ACTIVE`, view 200 with causes, PUT to a runnable runtime → `RUNNABLE`, launch 409 before; AC-001..AC-004, AC-019 |
| `autobyteus-server-ts/docs/modules/applications.md`, `application_orchestration.md` | M | docs | the rule (AC-015) |
| `autobyteus-web/composables/useApplicationSetup.ts` | A | setup owner | page coordination, gate, kind, saved mark, reveal |
| `autobyteus-web/composables/useApplicationLaunchSetup.ts` | A | slot part | moved state + requests; REQ-021 adoption rule |
| `autobyteus-web/composables/useApplicationConfiguration.ts` | M | settings part | remove `saveMessage`, `gateInput`; `save()` → boolean; expose `changes` |
| `autobyteus-web/utils/application/applicationSetupGate.ts` | M | gate | blockers, order, primary action, reason |
| `autobyteus-web/utils/application/applicationSetupChanges.ts` | A | changes | changed fields with labels and targets |
| `autobyteus-web/utils/application/applicationSetupTarget.ts` | A | target | type, attribute, `revealSetupTarget` |
| `autobyteus-web/utils/application/applicationLaunchReadinessNotice.ts` | A | notice | grouping, texts, fixes, short reason, commands map |
| `autobyteus-web/utils/application/applicationSetupHeader.ts` | M | header | one pill and heading; description per kind; remove gate texts |
| `autobyteus-web/utils/application/applicationLaunchProfile.ts` | M | profile | the "Now: runtime · model" summary replaces `describeCurrentSelection`'s technical text; slot-part comparison used by the changes util if needed (stays under 500) |
| `autobyteus-web/components/applications/ApplicationShell.vue` | M | shell | create setup owner; bar; immersive reload from gate; remove card and notice (net shrink) |
| `autobyteus-web/components/applications/ApplicationLaunchSetupPanel.vue` | M | view | header, notice, slot cards (summary, editor, Reset, part failure), settings section; prop `setup`, `applicationName`, `presentation`; `setup.load()` on mount in panel presentation (the adoption rule keeps edits) (net shrink) |
| `autobyteus-web/components/applications/setup/ApplicationSetupEntryBar.vue` | A | bar | page: sticky, Enter/Save and enter/Save/Discard, reason (`aria-live="polite"`), Saved mark, reveal; panel: inline Save/Discard + reason |
| `…/setup/ApplicationLaunchReadinessNotice.vue` | A | notice view | title, problems, effect, fixes, technical details toggle |
| `…/setup/ApplicationRuntimeSignInFix.vue` | A | sign-in fix | button or command + Copy, waiting, refresh on signed in |
| `…/setup/ApplicationSlotTechnicalDetails.vue` | A | details | moved authority panel + raw issues behind the toggle |
| `…/setup/ApplicationWorkspaceLine.vue` | A | workspace | TXT-WS-* line, Change, own-folder reset, selector |
| `…/setup/ApplicationChangedMark.vue` | A | mark | the "Changed" pill |
| `…/setup/ApplicationExecutionResourceSlotEditor.vue` | M | slot editor | More options (resource select, members), technical details component, marks, reveal watch, targets (net shrink) |
| `…/setup/ApplicationAgentLaunchProfileEditor.vue`, `ApplicationTeamLaunchProfileEditor.vue` | M | profile editors | plain labels, marks, workspace line, member overrides behind More options (team editor must not grow) |
| `…/setup/ApplicationConfigurationSection.vue`, `ApplicationConfigurationFieldInput.vue` | M | settings view | no action row; part failure; `changed` mark; target attribute |
| `autobyteus-web/localization/messages/en/applications.ts`, `zh-CN/applications.ts` | M | texts | TXT-* added, dead keys removed |
| web tests: gate, changes, notice, header, setup owner, launch setup, configuration, shell, panel (both specs), section, editors, new components; localization parity | M/A | tests | AC-004..AC-008, AC-012, AC-016..AC-027; setup-owner rows for the adoption rule beside AC-022: (1) type a setting (a secret) then load → draft and "Changed" kept, readiness new; (2) slot B with a changed resource, save slot A → B keeps view, draft, resolved preview, stays saveable; (3) reset slot A with slot B edited → B kept; (4) failed load → nothing adopted; (5) Discard → every part takes the server state; (6) application id change → cleared and loaded for the new id |

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| HOST_CAPABILITY issue literal | validator module `hostCapabilityIssue` | launch-configuration | validator + guard | Yes | Yes | a general issue factory for PACKAGE/HOST_OVERRIDE |
| "what changed" | `applicationSetupChanges.ts` | web application utils | reason, marks, reveal, save-and-enter | Yes | Yes | a second draft store |
| page addresses | `applicationSetupTarget.ts` | web application utils | gate, changes, components, bar | Yes | Yes | a DOM framework |

## Shared Structure Tightness Check

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Parallel / Overlapping Representation Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `ApplicationLaunchIssueCause` | Yes | Yes | Low | tagged union, `providerName` only where meaningful |
| `ApplicationSetupBlocker` | Yes | Yes | Low | text resolved once by the gate |
| credential `missing` | Yes | Yes | Low | `reason` keeps its own meaning (technical text) |

## Applied Patterns (If Any)

None beyond a pure function for the gate and a tagged union for causes and targets.

## Target Subsystem / Folder / File Mapping

As in Final File Responsibility Mapping. The web stays in its existing folders: application composables are flat in `composables/` (as `useApplicationConfiguration.ts`, `useApplicationLaunchSelectionPreviews.ts`), utils in `utils/application/`, setup components in `components/applications/setup/`.

## Folder Boundary Check

| Path / Folder | Intended Structural Depth | Ownership Boundary Is Clear? | Mixed-Layer Or Over-Split Risk | Justification / Corrective Action |
| --- | --- | --- | --- | --- |
| `components/applications/setup/` | views | Yes | Low | existing place |
| `utils/application/` | pure policy | Yes | Low | existing place |
| `composables/` | page owners | Yes | Low | existing pattern |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why The Example Matters |
| --- | --- | --- | --- |
| Readiness split | `for issue of launchView.readiness.issues: issue.scope === "PACKAGE" ? diagnostics.push(...) : hostIssues.push(...)`; selected mode throws on `diagnostics ∪ hostIssues`; `diagnosticsByApplicationId` only from `diagnostics` | `if (status === "HOST_REQUIREMENT_MISSING") skip` (a status counted as another; drops package issues if both appear) | the rule is per issue scope |
| Ryan's case (AC-021) | tick "Reddit" → `changes = [{ target: { kind: 'setting', fieldKey: 'sitesToSearch' }, label: 'Sites to search' }]` → blockers `[UNSAVED]` → reason "You changed Sites to search: save to continue." → primary `SAVE_AND_ENTER` | reason only in a card at the end of the page | the test case |
| Save and enter not offered | settings changed, slot not runnable, no slot changed → blockers `[UNSAVED, NOT_RUNNABLE]` → primary `SAVE`; reason "You changed Max leads: save to continue. Lead Radar can't run yet: Codex App Server isn't signed in. Fix it in the setup above." | "Save and enter" that saves and then cannot enter | DEC-012 |
| Save keeps edits | slot A saved → A and slots without unsaved edits take the response; slot B (resource changed) keeps its view, draft and resolved preview, so it stays saveable | `drafts = fromView(response)` and `clearSelectionPreviews()` for every slot (panel l.436-439) | REQ-021 |
| Type a setting, sign in, refresh (P-2) | Lead Radar, no Codex login, no Tavily key. The user types the key (settings draft `{ kind: 'secret', mode: 'replace' }`), then presses "Sign in to Codex App Server" → `signedIn` → `setup.load()`: launch readiness `RUNNABLE`; slot `leadFinder` has no edits → new view; settings take the new view and keep the key's draft → bar: "You changed Tavily API key: save to continue." [Save and enter] | `adopt(view)` rebuilding every draft (useApplicationConfiguration l.118-121): the key vanishes and the bar asks for it again | REQ-005, REQ-021 |
| Reset one slot | slot A "Reset to package defaults" while slot B has an unsaved model → A takes the DELETE response and its preview is cleared; B keeps everything | DELETE rebuilding every draft (panel l.465-468) | REQ-016, REQ-021 |
| Notice grouping | Brief Studio: 3 issues, same cause → one line "Brief Studio is set to use Codex App Server, which isn't signed in on this computer." | three identical lines | DEC-005 |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate Compatibility Mechanism | Why It Was Considered | Rejection Decision | Clean-Cut Replacement / Removal Plan |
| --- | --- | --- | --- |
| keep `buildLaunchSetupGateState` beside the new gate | existing tests | Rejected | tests follow the code (DESIGN.md rule 11) |
| keep per-part save buttons beside the page save | habit | Rejected | one save |
| parse `message` text on the web for older servers | version mismatch | Rejected | DESIGN.md rule 9 |
| keep the panel's own state for the immersive presentation | smaller change | Rejected | one owner, two presentations |

## Derived Layering (If Useful)

Not needed.

## Change / Refactor Sequence

1. Reproduction first (red on the base): e2e case with Codex signed out before startup → Brief Studio and Socratic 503 `QUARANTINED`; before import of a Codex-default fixture → same.
2. Contract `cause`; credential `missing`; `hostCapabilityIssue` and causes in validator and guard; unit tests.
3. Readiness split; unit tests (definition error still quarantines; selected mode still throws on host issues); the e2e turns green (view 200, PUT to runnable → `RUNNABLE`, launch 409 before).
4. Web owners: move slot state into `useApplicationLaunchSetup` (with REQ-021), create `useApplicationSetup`, narrow `useApplicationConfiguration`; gate with blockers; changes and target utils; unit tests.
5. Views: panel as view; shell creates the owner and the bar; notice, sign-in fix, technical details, workspace line, marks; settings section without its buttons; editors.
6. Texts EN/zh-CN; remove dead keys and code (Removal Plan); update tests.
7. Docs: `applications.md` l.219, `application_orchestration.md` l.141-142, l.183.
8. Screenshots for Ryan (REQ-010): the Brief Studio notice (Codex signed out, EN and zh-CN), Lead Radar's page after ticking a site (AC-021, no scrolling), the bar's ready state.

## Key Tradeoffs

- One explicit save over autosave (DEC-010): predictable for two-step slot choices and secrets; "Save and enter" keeps the common path to one click.
- Parts save independently (DEC-011): no new server route; a partial failure is visible at its part, nothing is lost.
- Shared setup state between the setup page and the immersive panel: one load and one truth; the panel presentation refreshes when it mounts (the adoption rule keeps any unsaved edit), so the Configure section still shows a fresh state as today.
- Refresh keeps unsaved edits instead of discarding them: the fix texts tell the user to "press Refresh setup" after signing in or saving a key elsewhere, and the sign-in fix refreshes by itself; dropping a half-typed key there would be lost work (REQ-021). "Discard changes" is the one action that returns to the saved state (REQ-016).
- No cause for the model-list-unreadable branch: honest "can't use its current runtime" plus "choose another" rather than a guessed sign-in instruction.

## Risks

- RSK-001 (investigation): an `ACTIVE` not-runnable application's backend can run and gets 409 on launch, as IC-02's state does today.
- RSK-002: relayed node / Claude API-key mode advice (FU-002).
- The setup owner shared by two presentations: the immersive Configure section shows the same drafts as the setup page; entering is only possible with nothing unsaved, so the first view of Configure is always saved state.
- An edited slot keeps its old view until it is saved, reset or discarded (§ Adopting A Server Response): its technical details can lag; the notice and the gate use the latest readiness.
- Sticky positioning inside the shell's scroll container: the bar must sit inside the `overflow-auto` element (shell l.5) so `sticky bottom-0` applies; the last content gets bottom padding.

## Guidance For Implementation

- Reproduction to start from: `autobyteus-server-ts/tests/e2e/runtime/application-import-codex-launch.e2e.test.ts` harness (fake Codex, `states.set("codex-account", "signedOut")` before startup/import); needs the integration prepare step (`test:integration:prepare`) and the Prisma client (the server package's prepare); red on the base (`QUARANTINED`, 503), green after step 3.
- Keep the server's issue `message` sentences unchanged (technical details and the standalone error).
- `ApplicationRuntimeSignInFix` takes a first reading (`useAgentRuntimes` `refresh()`) before it starts sign-in: `signedIn` is announced only between a running and a finished reading (useAgentRuntimes l.32-50; review note).
- The bar's reason region: `role="status"` / `aria-live="polite"`; the blocked Enter: `aria-disabled="true"` with the reason as `aria-describedby`, never the `disabled` attribute.
- File sizes: the panel, the shell and the team editor must end smaller than they start; record `wc -l` before/after in the implementation handoff.
- Validation per TESTING.md; Brief Studio, Socratic and Lead Radar 1.0.0 are the real-check applications (Task comment 3); ASM-001 for the native model.
