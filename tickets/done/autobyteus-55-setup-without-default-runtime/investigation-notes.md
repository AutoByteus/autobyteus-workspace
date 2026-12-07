# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-55-setup-without-default-runtime`
- Request / ticket: Project Task `autobyteus-55` (project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), prerequisite P-2 of `autobyteus-36` (Lead Radar)
- Workspace root: `/home/autobyteus/workspace/autobyteus-55`
- Repository mode: `Git`
- Task worktree / branch: `/home/autobyteus/workspace/autobyteus-55`, branch `autobyteus-55-setup-without-default-runtime` (`pushRemote = no_push` until delivery)
- Resolved base remote / branch / revision: `origin/personal` at `262545ca43` (fetched 2026-12-06, SR-005 re-base; first base `cfd111ac9a`, 2026-12-04). The branch tip before the re-base, `583f32149a`, is kept as branch `autobyteus-55-before-732-base`
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created from the refreshed `origin/personal`
- Bootstrap blocker: None
- Current solution revision ID: `SR-005`
- Authorities read (requirements reading gate; file and date): `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, `references/handoff.md` (2026-12-04); project `DESIGN.md` in full (2026-12-04, needed for rule 9 on the SDK contract package before approval)
- Investigation status: Requirements investigation complete; architecture investigation below (same notes)
- Authorities read (design reading gate; file and date): `references/architecture-design.md`, `references/design-principles.md`, project `DESIGN.md` (2026-12-04, re-read in full for the SR-003 design; read in this conversation again for SR-005, 2026-12-06); `references/ticket-scope.md` (500-line rule)
- Worktree note: `git status` lists `autobyteus-web/docker-compose.yml` and two `tickets/done/**/electron-*-latest.log` files as modified with an empty `git diff` (file mode only, present before this ticket's work); they are not this ticket's and are never committed by it

## Initial Request And Clarifications

- Original request: the Task description and its three comments (Manager, 2026-12-04). The user's direction: "an application must be installable and configurable by a user who has no Codex login". Ryan's words on the screenshot: "we need to give some kind of error message, or some kind of good message, to ask the user they need to log in, something like that." On dispatch: "you know the best user experience, right? ... please delegate the task immediately" (the wording and layout are the designer's).
- Clarifications received: comment 1 (autobyteus-39 FU-001): bundled Brief Studio and Socratic are affected too; include them in tests. Comment 2: the six points for the message (plain words, how to fix in order of ease, no internal identifiers, Enter disabled with a reason and re-enabled by itself, same style for other runtimes and a missing key, English and Chinese); show Ryan the texts and a screenshot before merging. Comment 3: improve on the points where a better way exists; merge freeze lifted; script tests and `tests/architecture` before a merge that touches dependencies, docker, scripts or workflows.
- Context message from the autobyteus-36 Solution Designer (run `solution_designer_da2bebd2cbba4a6bbc734e255c71a05d`, 2026-12-04, no reply needed): the same cause; Lead Radar 1.0.0 is released (`autobyteus/lead-radar`, needs beta.10+, default slot `leadFinder` on `codex_app_server`), has a required secret setting `tavilyApiKey`; their acceptance: open Lead Radar's setup without a Codex login, switch to Claude or a native model, save, enter; their API-24 reruns afterwards.
- User-supplied facts and constraints: entering and launching stay blocked while the slot cannot run; no secret or login detail on the page; existing applications keep working; Lead Radar is not changed.
- Initial ambiguity: what is a "real definition error"; what the page shows; interaction with autobyteus-37 and autobyteus-46. Resolved below.

## Product And Domain Understanding

- Product area: AutoByteus Applications (Studio's application setup page, the server's application platform lifecycle, launch readiness and availability).
- Affected actors or systems: a Studio user without a login for the runtime an application's bundled default uses; the server's application platform at startup and at a package import/update/reload; application backends (queries/commands) and their launches.
- Existing user or operational purpose: an application declares execution-resource slots with a bundled default resource (an agent or team with a default runtime and model). The setup page lets the user pick another resource, runtime or model per slot; "Enter application" opens the application once launch readiness is `RUNNABLE`.
- Relevant terminology: *launch readiness* (`RUNNABLE` / `INVALID_PACKAGE` / `HOST_REQUIREMENT_MISSING`), *availability* (`ACTIVE` / `QUARANTINED` / `REENTERING`), *slot*, *saved override*, *agent runtime* names from `GLOSSARY.md` / `AGENT_RUNTIME_NAMES` ("Codex App Server", "Claude Agent SDK", "AutoByteus", …).

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-04 | Runtime | API-24 log (Task context `ctx_de947ee90661__API-24-no-codex-login-quarantine.txt`), autobyteus-36 API/E2E, built node with empty `CODEX_HOME` | The defect as reproduced | Import of Lead Radar → `listApplications` ok, configuration GET ok, every slot route (GET, PUT) 503 `QUARANTINED` "Application setup is required: lead-radar/slot:leadFinder: Codex App Server authentication is unavailable: no logged-in account.", backend queries and commands 503, application page 200 | Reproduced by autobyteus-36 API/E2E (not re-run here) |
| 2026-12-04 | Runtime | Screenshots `API-24-no-codex-login-app.png`, `-list.png` | What the user sees | Red box "Unable to load application setup" with the internal application ID `bundle-app__6170…` and `slot:leadFinder`; the pre-entry gate repeats it; Enter disabled; the catalog card shows nothing wrong | — |
| 2026-12-04 | Code | `autobyteus-server-ts/src/application-platform/runtime/application-definition-runtime-readiness.ts` (121 lines) | Cause | `prepare()` collects per-application diagnostics from: tool-name collisions (l.49-56), bundle resource definitions (l.57-65), launch readiness not `RUNNABLE` → every issue becomes `<app>/slot:<key>: <message>` (l.67-73), the effective configuration's resource definition and runtime kinds (l.74-93), any exception (l.94-99). Any diagnostic → `isApplicationReady=false`, `getSetupRequiredDetail` = "Application setup is required: …". In selected-application (standalone) mode it throws `ApplicationSetupRequiredError` | Read |
| 2026-12-04 | Code | `.../runtime/application-platform-lifecycle.ts` l.58-66, 85-126 | Startup path | Not-ready applications are left out of `readyApplicationIds` (no pending-event resume, no tool-call lifecycle open) and are quarantined with the setup-required detail (l.113-120) | Read |
| 2026-12-04 | Code | `autobyteus-server-ts/src/application-orchestration/services/application-catalog-transition-service.ts` l.174-199 | Import / update / reload path | After a committed catalog change, readiness runs and each not-ready application is passed to reentry, which quarantines it with the same detail | Read |
| 2026-12-04 | Code | `.../launch-configuration/application-launch-configuration-service.ts` l.61-129 | What launch readiness is | `INVALID_PACKAGE` = a package-scope issue in a slot's bundled default (default missing, not bundle-owned, resource unavailable/not allowed, incomplete default, team topology invalid, forbidden host field). `HOST_REQUIREMENT_MISSING` = required slot issues from the saved override (`SAVED_*`) or host capability (`RUNTIME_UNAVAILABLE`, `RUNTIME_AUTHENTICATION_UNAVAILABLE`, `MODEL_UNAVAILABLE`, `CURRENT_MODEL_SELECTION_REQUIRED`) or a required slot with no effective configuration. The view is computed live on every read | Read |
| 2026-12-04 | Code | `.../launch-configuration/application-launch-host-capability-validator.ts` | Host capability issues | Per subject (team scope or leaf): runtime registered → runtime enabled → model selection current → model offered → workspace → credential (sign-in or provider key). Messages are server texts such as "Codex App Server authentication is unavailable: no logged-in account." and "Provider 'X' has no configured credential." Issues carry `slotKey`, `memberAddress`, `code`, `message`; no runtime kind or provider name | Read |
| 2026-12-04 | Code | `.../launch-configuration/application-provider-credential-readiness-adapter.ts` | Credential authority | Codex → sign-in reader per workspace; Claude → sign-in reader; DeepSeek Harness → vault key; AutoByteus runtime → provider key (API / OpenAI-compatible) or no credential (Ollama, LM Studio) | Read |
| 2026-12-04 | Code | `autobyteus-server-ts/src/application-orchestration/services/application-availability-service.ts`, `application-orchestration-host-service.ts` l.129-194, `api/rest/application-execution-resources.ts`, `api/rest/application-route-error.ts` | Why the routes answer 503 | Every slot route (view, preview, available resources, PUT, DELETE), every launch and every binding read calls `requireApplicationActive`; `ApplicationUnavailableError` → 503 with the detail. The backend gateway (queries/commands) and agent tool gateway do the same | Read |
| 2026-12-04 | Code | `api/rest/application-configuration.ts` | Interaction with autobyteus-37 | The application's own configuration routes (GET/PUT, including secret settings such as Lead Radar's `tavilyApiKey`) are not availability-gated; API-24 shows configuration GET 200 while quarantined | Read + Reproduced (API-24) |
| 2026-12-04 | Code | `launch-configuration-service.requireRunnableConfiguration` l.185-195 and `application-orchestration-host-service.requireRunnableExecutionResource` | Launch block | A launch needs `RUNNABLE`, else `ApplicationLaunchConfigurationError` → REST 409 with the readiness. This holds for an `ACTIVE` application whose runtime became unavailable after startup | Read |
| 2026-12-04 | Test | `autobyteus-server-ts/tests/e2e/runtime/application-import-codex-launch.e2e.test.ts` IC-02 | Existing behavior for "active but not runnable" | Brief Studio imported while signed in, then Codex signed out: the view answers `HOST_REQUIREMENT_MISSING` with three `RUNTIME_AUTHENTICATION_UNAVAILABLE` issues (`/`, `/researcher`, `/writer`) and the same message; signing in again gives `RUNNABLE` with no reload. So the platform already supports an `ACTIVE`, not-runnable application whose setup loads | Read (existing passing test) |
| 2026-12-04 | Code | `git show --stat 6950a24e1b` (autobyteus-296) | History of the quarantine | That commit named the reason in the quarantine and made reentry/startup quarantine each not-ready application with it; the not-ready quarantine itself predates it (generic "setup is required after catalog transition"). Its purpose was repair of reloads, not a decision that a missing login must block setup. Docs: `application_orchestration.md` l.183 "after the cause is fixed (for example Codex signed in), a repair returns it to ACTIVE" | Read |
| 2026-12-04 | Code | `grep` for `backend/reload` in `autobyteus-web` | Way out of the quarantine | Studio has no control that calls the application reload/repair route; "Refresh setup" only re-reads the 503 routes. So after signing in to Codex, a quarantined application stays quarantined until a server restart or a package reload | Read |
| 2026-12-04 | Code | `autobyteus-web/components/applications/ApplicationLaunchSetupPanel.vue`, `ApplicationShell.vue`, `utils/application/applicationSetupGate.ts` | What the page shows | Load error → red box with the raw error. For a loaded, not-runnable view → amber box headed with the raw status constant (`HOST_REQUIREMENT_MISSING`) and each raw issue message (Brief Studio: three identical lines). Entry gate reason = `issues[0].message` (raw). The gate already re-enables Enter from the readiness returned by a save (PUT) or a refresh (GET) | Read |
| 2026-12-04 | Code | `components/applications/setup/ApplicationAgentLaunchProfileEditor.vue` l.3-29, l.116 | Can the user switch runtime here | The runtime and model pickers show when the slot declares `supportedLaunchConfig.<kind>.runtimeKind` / `llmModelIdentifier` | Read |
| 2026-12-04 | Data | `applications/brief-studio/application.json`, `applications/socratic-math-teacher/application.json`, `/tmp/lr-extract/applications/lead-radar/application.json` (Lead Radar 1.0.0 release) | Examples | All three default slots use Codex App Server; all declare `runtimeKind` and `llmModelIdentifier` as supported (Brief Studio and Socratic: `AGENT_TEAM` with member overrides; Lead Radar: `AGENT`, slot `leadFinder`, required) | Read |
| 2026-12-04 | Code | `autobyteus-server-ts/src/runtime-management/agent-runtimes/strategies/*.ts`, `agent-runtime-sign-in-reader.ts` | How each runtime is signed in | `signInRoute`: Codex App Server and Grok Build `browser` (Studio's own Sign in button, Settings → Agent Runtimes; `codex login`, `grok login --oauth`), Claude Agent SDK and Antigravity CLI `commandLine`, DeepSeek Harness `apiKeySetting`. The reader is stateless: each read asks the runtime, so a refresh after signing in sees it | Read |
| 2026-12-04 | Command | `claude auth --help`; `codex login --help` (this container) | Exact commands for the message | `claude auth login` ("Sign in to your Anthropic account") and `codex login` exist | Measured |
| 2026-12-04 | Code | `autobyteus-web/composables/settings/useAgentRuntimes.ts`, `components/settings/agent-runtimes/*` | Studio's sign-in owner | One composable reads runtimes (`agentRuntimes` query), starts/cancels sign-in (mutations), polls, and reports a finished sign-in (`signedIn` announcement). Settings deep link: `/settings?section=agent-runtimes`, `/settings?section=api-keys` | Read |
| 2026-12-04 | Code | `autobyteus-agent-presentation-contracts/src/agent-runtime-names.ts` | Runtime names in texts | One list: "Codex App Server", "Claude Agent SDK", "AutoByteus", "Antigravity CLI", "Grok Build", "DeepSeek Harness" | Read |
| 2026-12-04 | Code | `standalone-application-host/start-standalone-application-host.ts` l.318 | Standalone host | Runs with one selected application; readiness throws `ApplicationSetupRequiredError` at startup for any diagnostic (fail fast; no Studio setup page there) | Read |
| 2026-12-04 | Code | `application-orchestration-recovery-service.ts` l.67-86 | Binding continuity | Startup `resumeBindings` covers catalog applications **and every persisted known application**, so a not-ready application's bindings are already attached or marked `ORPHANED` today; leaving it `ACTIVE` changes nothing for binding recovery | Read |
| 2026-12-04 | User | Task comment 4 (Manager relaying Ryan, with his screenshot of Lead Radar's "Launch setup") and the Manager's message (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`) | SR-002 direction | Workspace not a setup step; technical panel behind "Show technical details"; up front: runtime and model, settings, one Enter; still correct for apps that need a folder | — |
| 2026-12-04 | Code | `launch-configuration-service.ts` l.364-369, l.472-476 (`resolveWorkspaceRootPath(applicationId)`); `application-launch-override-overlay.ts` l.147-152, l.191-200 | Is a workspace always there | Every effective configuration gets `workspaceRootPath` = the host override if saved, else the application's own runtime folder (`APPLICATION_RUNTIME`); nothing is ever required from the user | Read |
| 2026-12-04 | Code | `autobyteus-application-sdk-contracts/src/manifests.ts` l.15, l.28 | Can an app declare "needs a folder" | Only `supportedLaunchConfig.<kind>.workspaceRootPath?: boolean` (the host may override); no "required" or "reason" and no "uses no files" | Read |
| 2026-12-04 | Code | `application-launch-override-overlay.ts` l.97-115, l.161-173 | Does the team's runtime/model apply to members | Team defaults apply to every member without its own override and to the team scope, so changing the team's runtime alone changes all members | Read |
| 2026-12-04 | Code | `wc -l` on `autobyteus-web/components/applications/**` | File-size limits | `ApplicationLaunchSetupPanel.vue` 524, `ApplicationTeamLaunchProfileEditor.vue` 506, `ApplicationExecutionResourceSlotEditor.vue` 446, `ApplicationAgentLaunchProfileEditor.vue` 251, `ApplicationShell.vue` 528 | Read |
| 2026-12-04 | User | Task comment 5 (Manager relaying Ryan's real case with his screenshot of Lead Radar's Application settings) and the Manager's message | SR-003 direction | One save (or autosave with "Saved"); a sticky bottom bar with Enter and the plain reason; "Save and enter" when saving is all that is missing; changed fields marked; scroll to the first blocking field; plain reasons for all blockers. Test: change a checkbox, look without scrolling | — |
| 2026-12-04 | Code | `autobyteus-web/composables/useApplicationConfiguration.ts` (193 lines); `components/applications/setup/ApplicationConfigurationSection.vue` (94), `ApplicationConfigurationFieldInput.vue` (198) | The settings' save and what the page can name | The composable owns view, drafts, `changes` (per-field `key`), `fieldIssues` (per key), `dirty`, `canSave`, `save()` (PUT `{changes}` → new view), `reset()`, `gateInput`. Fields have `label`, `required`, `kind`; readiness issues have `fieldKey`, `code` (`REQUIRED_MISSING`, `INVALID_VALUE`, `SECRET_NOT_SET`, `SECRET_UNAVAILABLE`), `message`. So the page can name a changed or missing field by its label without server text | Read |
| 2026-12-04 | Code | `autobyteus-web/utils/application/applicationLaunchProfile.ts` l.42-56, l.357-365; `ApplicationExecutionResourceSlotEditor.vue` l.301-389; `ApplicationTeamLaunchProfileEditor.vue` l.428-464; `ApplicationAgentLaunchProfileEditor.vue` l.211 | Slot drafts and their readiness | `ApplicationSlotDraft {selection, launchProfile}`; `hasUnsavedDraftChanges` compares normalized drafts; the editors emit `{isReady, blockingReason, hasEffectiveResource}` with localized reasons (e.g. "loading members", stale override locked, model unavailable) that already gate each slot's Save | Read |
| 2026-12-04 | Code | `ApplicationShell.vue` l.86-117, l.170-176, l.320-350; `ApplicationImmersiveControlPanel.vue` l.150-190 | Who owns the setup state | The shell mounts `ApplicationLaunchSetupPanel` twice (setup page and the immersive Configure section); each instance owns its own state and emits a gate state; the shell renders the pre-entry card and, in the immersive phase, uses the gate's reason as the Reload hint | Read |
| 2026-12-04 | Code | `autobyteus-server-ts/src/application-platform/launch-configuration/application-launch-host-capability-validator.ts` l.33-45 (`issue()`), l.56-176; `application-current-model-selection-guard.ts` l.9-49; `application-provider-credential-readiness-adapter.ts` l.44-55 (`toReadiness`), l.68-87, l.120-150, l.157-177 | Where each host issue is decided, for the structured cause | The validator decides each issue at one branch: runtime not registered (l.69-77, raw `leaf.runtimeKind`), runtime disabled (l.78-89), current model selection (l.91-111), model list unreadable (l.114-128, no clear cause), model not offered (l.131-140), workspace missing (l.141-149, unreachable in practice: every configuration gets `APPLICATION_RUNTIME`), credential (l.151-174). The guard builds the same MODEL issues for save refusals with its own literal. The adapter's `toReadiness` turns `signedOut` and `unknown` alike into `configured:false`; `signedOut` for Codex is "no logged-in account." (`codex-account-sign-in.ts` l.13), the API-24 text; provider readiness knows `setting.provider.name` (l.157-177); Grok/Antigravity are `unsupported` (l.79-81) | Read |
| 2026-12-04 | Command | `npx vitest run tests/unit/application-platform/application-provider-credential-readiness-adapter.test.ts tests/unit/application-platform/application-launch-host-capability-validator.test.ts` (worktree, after `pnpm install`) | Baseline of the tests the server change extends | Adapter test 14/14 pass; the validator test file fails to load: `Cannot find module '.prisma/client/default'` (the Prisma client is not generated in this fresh worktree; the package's prepare step builds it) | Measured |
| 2026-12-04 | Review | `design-review-report.md` ARCH-REV-001 P-1 (`/tmp/ar55-probe/claude-models.mjs`, Claude CLI 2.1.335, empty `HOME`) | Does a signed-out Claude reach the credential branch | `claude auth status` → `loggedIn:false`, yet the SDK lists 5 models, so the validator reaches the credential check and the cause is `SIGN_IN_REQUIRED` | Measured (by the architecture reviewer) |
| 2026-12-04 | Review / Code | ARCH-REV-001 P-2; `ApplicationLaunchSetupPanel.vue` l.299-345 (`loadSetup` rebuilds every draft), l.436 (`clearSelectionPreviews()` for all slots on save), l.465-468 (DELETE rebuilds every draft); `useApplicationConfiguration.ts` l.118-121 (`adopt` rebuilds every field draft); `ApplicationExecutionResourceSlotEditor.vue` l.376-383 (no resolved preview → "loading", not saveable) | What a server response does to unsaved edits | Every response path other than the designed slot save replaced all drafts; a typed key is lost on the automatic refresh after sign-in | Read (design revised: § Adopting A Server Response) |
| 2026-12-04 | Doc | `DESIGN.md` rules 9, 13; `autobyteus-server-ts/docs/modules/applications.md` l.219, `application_orchestration.md` l.141-142, 183 | Contract rules and docs to sync | `application-sdk-contracts` is part of the package format clean cut (no compatibility shims; additive optional fields are fine); two module docs state the not-ready quarantine and must change | Read |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | Server startup with an application whose bundled default slot uses a runtime that is not signed in / not available / has no key on this node | readiness → `HOST_REQUIREMENT_MISSING` → diagnostic → `QUARANTINED` | Setup routes, queries, commands, launches 503; Studio red box with internal ID; Enter disabled; no way out in Studio but a restart/package reload | Code (read), API-24 (reproduced, import path) | High |
| BEH-002 | User | Import / update / reload of such a package (Settings → Applications, autobyteus-46 catalog install) | transition → readiness → reentry quarantines | Same as BEH-001 | Code (read), API-24 (reproduced) | High |
| BEH-003 | User | The runtime becomes unavailable while the server runs (sign-out, expired login) | Application stays `ACTIVE`; setup view loads with `HOST_REQUIREMENT_MISSING`; launches 409; Enter disabled with the raw first message | Setup usable; raw constant and raw messages shown | IC-02 (existing test), code | High |
| BEH-004 | User | The user saves another runtime/model for a slot | PUT validates the selection, saves, returns the live view; Enter re-enables from the returned readiness | Works for `ACTIVE` applications | Code | High |
| BEH-005 | System | A real definition error (missing agent/team definition, unregistered tool, missing or disabled skill, runtime kind with no adapter, application tool name collision, invalid package default) | readiness diagnostic → quarantine | Application not served until repaired | Code | High |
| BEH-006 | Operational | Standalone application host (devkit) with one selected application | Readiness throws at startup on any diagnostic | Fails fast with the setup-required text | Code | High |
| BEH-007 | User | The application's own configuration (autobyteus-37), e.g. Lead Radar's `tavilyApiKey` | Not availability-gated; the setup page's configuration section and its gate reason are separate | Works while quarantined | Code, API-24 | High |
| BEH-008 | User | Opening any application's setup (SR-002, Ryan's comment 4) | Slot card: raw issue box `{scope} / {code}` + message (`ApplicationExecutionResourceSlotEditor.vue` l.3-35); authority summary panel with package baseline, selected resource baseline, saved override state, effective configuration with provenance constants and `workspace: APPLICATION_RUNTIME` (l.37-97); "Execution resource" select with "Use manifest default · …" (l.99-139); profile editor with "Default runtime", "Default model", "Default workspace root" picker (Agent editor l.3-72; Team editor l.4-70 + member overrides l.91-110); app card's blue generic-host notice (`ApplicationShell.vue` l.56-58) | Everything technical is in the default view; the optional folder override looks like a step | Code (read); Ryan's screenshot description | High |
| BEH-009 | User | Changing anything on the setup page (SR-003, Ryan's comment 5: ticking a Reddit site in Lead Radar's Application settings left Enter disabled with no visible reason) | Two save systems: each slot card has "Save setup" / "Cancel changes" (`ApplicationLaunchSetupPanel.vue` l.136-186) and Application settings have their own save / cancel (`ApplicationConfigurationSection.vue` l.28-60). The gate (`applicationSetupGate.ts`) blocks entry on any unsaved slot draft (`saveOrResetChangesBeforeEntry`) or `configuration.dirty` (`saveOrResetBeforeEntry`), on raw `configuration.readiness.issues[0].message`, on raw `launchReadiness.issues[0].message` and on raw save-error text. The reason renders only in the pre-entry card at the very end of the page (`ApplicationShell.vue` l.94-117). A failed slot save calls `loadSetup()` (panel l.446), which re-reads everything and drops every unsaved edit, including the settings drafts (`configuration.load()` runs inside `loadSetup`, l.313). A successful slot save rebuilds every slot's draft from the response (l.437-439), dropping another slot's unsaved edit | The user cannot see why Enter is disabled; two saves; edits can be lost | Code (read); Ryan's real case | High |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `ApplicationDefinitionRuntimeReadiness` | Mixes definition errors and host setup issues into one diagnostic list | The cut "definition error vs not runnable" already exists in the data: `INVALID_PACKAGE` + validator diagnostics vs `HOST_REQUIREMENT_MISSING` | Keep host issues out of the availability diagnostics; decide standalone mode |
| `ApplicationLaunchIssue` (`autobyteus-application-sdk-contracts/src/execution-resources.ts` l.165-200) | Issue with `severity`, `scope`, `code`, `slotKey`, `memberAddress`, `message`, `staleMembers` | A plain-words message needs the runtime and, for a key, the provider by structure, not by parsing the server text | Add optional structured fields (contract first, design step 3) |
| `ApplicationLaunchSetupPanel.vue` (524 lines) | Loads view/resources, shows the amber box, slot editors, save/reset | Replace the amber box; the file is over 500 lines already | New notice component; do not grow the panel |
| `applicationSetupGate.ts` | Gate reason = raw first issue message | Gate reason in plain words | Same owner, new reason text |
| `useAgentRuntimes` | Owns runtime reads, sign-in start/cancel, polling, sign-in finished | "Sign in" on the setup screen can reuse it | Reuse the owner; no second sign-in implementation |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- `ApplicationLaunchConfigurationView.readiness.issues[]` (REST `GET/PUT/DELETE /applications/:id/execution-resource-configurations[/:slotKey]`), read by Studio's setup panel and gate; also returned in the 409 body of launches.
- Localization messages `autobyteus-web/localization/messages/{en,zh-CN}/applications.ts`.
- Evidence paths: above.

### Structural Surfaces

- Startup lifecycle and catalog transition (availability), launch readiness, REST slot routes, Studio setup page and entry gate.
- Existing structural surfaces that can support the approved behavior: the `ACTIVE`-but-not-runnable state (BEH-003) and the launch 409 guard.

### Potential Structural Impacts To Investigate

- API or external-contract change: additive optional fields on `ApplicationLaunchIssue` (one release with Studio; rule 9 clean cut).
- Persistence schema or invariant change: none (availability is in memory; saved overrides unchanged).
- Security or privacy boundary change: none; visible text must not show the server's sign-in detail.
- Concurrency or lifecycle change: setup-required applications join the startup "ready" set (pending-event resume, tool-call lifecycle open).
- Deployment / migration / ownership: none.
- Confirmed absent, present, or unknown: confirmed as above.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| autobyteus-36 API-24 (`node probes/explore2.mjs` against a built node with empty `HOME`/`CODEX_HOME`; Studio probe `zz-probe-no-login.test.ts`) | Import Lead Radar without a Codex login | 503 on slot GET/PUT, getSettings, startSearch; Studio red box; Enter disabled | Reproduced (by autobyteus-36 API/E2E, 2026-12-03) | BEH-001/002 | Task context file `ctx_de947ee90661__API-24-no-codex-login-quarantine.txt`; screenshots |
| `claude auth --help`, `codex login --help` | Exact sign-in commands | Both commands exist | Measured | Texts for REQ-005 | this file |

- Temporary diagnostics: None.
- Reproduction for implementation to start from: the existing e2e harness of `tests/e2e/runtime/application-import-codex-launch.e2e.test.ts` (fake Codex with `states.set("codex-account", "signedOut")`) can start signed out before startup/import; a new case there or beside it turns red on the base (`QUARANTINED`, 503) and green after the fix.

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Ryan (via Manager comments) | Installable and configurable without a Codex login; a good message asking to log in; best UX is the designer's | Direct words | REQ-001..REQ-008 | None |
| autobyteus-39 team (FU-001) | Same defect; include Brief Studio and Socratic in tests | Independent confirmation | AC-001, AC-008 | None |
| autobyteus-36 designer | Done = Lead Radar setup → Claude or native model → save → enter; API-24 reruns | Direct | AC-009 | None |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Codex CLI sign-in | installed `codex` | `codex login`; Studio's Sign in runs it with a browser | strategy + `codex login --help` | None |
| Claude Code CLI | installed `claude` | `claude auth login`; Studio does not offer claude.ai login (UD-006) | strategy + `claude auth --help` | API-key mode of Claude reports a missing key instead (FU candidate, see Risks) |
| `DESIGN.md` rule 9 | repo | SDK contracts are a clean cut; one release | DESIGN.md | None |

## Persisted Data And State Facts

- Affected stored or external subject: none. Availability state is in memory; saved slot overrides keep their shape and meaning.
- Remaining evidence gap: None.

## Product Design Request Context

- Product Design request in the current input: `Not stated` (Ryan gave the wording and layout to this team: "you know the best user experience"). No Product Team handoff.

## Product Design Findings

- N/A — not applicable.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| Task context `ctx_de947ee90661__API-24-no-codex-login-quarantine.txt`, `ctx_88623400ebce__API-24-no-codex-login-app.png`, `ctx_d444c1b559fb__API-24-no-codex-login-list.png` | autobyteus-36 API/E2E | Reproduction of the defect | BEH-001/002 | AC-001, AC-002 | Final | Evidence only |
| Task context `ctx_b94e1d7154b4__prerequisite-task-proposals-native-tools-and-setup-quarantine.md` | autobyteus-36 designer | P-2 proposal | Whole ticket | All | Final | Input only |
| `requirements-doc.md` § UI texts (TXT-*) | Solution Designer | The user-facing texts (EN, zh-CN) | REQ-004..REQ-007 | AC-003..AC-007 | Approved within the direction; Ryan sees texts and a screenshot before merge (REQ-010) | Behavior-defining |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| RSK-001 | Risk | A setup-required application is now `ACTIVE`, so its backend queries/commands answer and a pending event or tool call can start its worker; a launch from inside it answers 409 instead of 503 | Applications must handle a refused launch | Same as BEH-003 today (runtime signed out after startup); Studio's gate keeps the user out; launches stay refused by the server | Accepted (design) |
| RSK-002 | Risk | On a relayed node, or Claude in API-key mode, the sign-in "fix" text may not match the real cause | Wrong advice | The notice always offers "choose another runtime" first and keeps the server's own text under technical details; recorded as follow-up candidate | Open → FU if confirmed |
| UNK-001 | Unknown | Whether a Claude login exists on the validation host | AC-009 Claude path | API/E2E may use a native-runtime model (LM Studio fixture or a vault key) instead; Task allows "Claude or a native model" | Open (API/E2E) |

## Architecture Investigation Findings

See the design spec for target decisions. Extra facts gathered for the architecture phase:

- `ApplicationDefinitionRuntimeReadiness.prepare()` is the only place that turns launch readiness into availability diagnostics; startup (`application-platform-lifecycle.ts`) and transitions (`application-catalog-transition-service.ts`) both consume `isApplicationReady` / `getSetupRequiredDetail`. Changing what counts as a diagnostic there changes both paths at once.
- In selected-application mode (`activeApplicationIds` set; standalone host) `prepare()` throws. The standalone host has no setup page; its configuration goes through `configureStandaloneApplication` (devkit, DESIGN.md rule 9 third exception, unchanged here).
- The host capability validator knows `runtimeKind` (normalized) and, for the AutoByteus runtime with an API/OpenAI-compatible model, `model.provider_id` and the provider setting's `provider.name` (in `readProviderReadiness`).
- `ApplicationLaunchSetupPanel.vue` is 524 lines (over the 500-line limit before the change); the change must not grow it (ticket-scope rule): the notice goes into its own component.
- `useAgentRuntimes` polls every 10 s while its scope lives; the setup notice should create it only while a sign-in fix is shown.

## Requirement Implications

- The defect is that host setup issues are treated like definition errors. Splitting them restores the platform's existing "`ACTIVE` but not runnable" behavior (BEH-003) for startup and import, which already keeps setup usable and launches refused.
- The message needs structured data (runtime, provider) that the issue contract lacks today.

## Notes For Architecture Design

- Scenarios to realize: SCN-001..SCN-008 (requirements doc).
- (SR-003) The page-level save needs one owner of the whole setup state (slots + settings); today it is split between the panel (slots) and the composable it creates (settings), and the shell only sees an emitted gate state. `ApplicationShell.vue` (528) and the panel (524) are both over the 500-line limit.
- Constraints: launches stay refused (409) while not `RUNNABLE`; definition errors keep quarantining; standalone host fail-fast unchanged; no stored-data change; panel file must not grow; one owner for sign-in (reuse `useAgentRuntimes`); runtime names from `agentRuntimeName`.

## SR-005: Re-Base On `origin/personal` `262545ca43` (After autobyteus-732)

The user asked (2026-12-06) to base the work on the latest `origin/personal` and to judge what of this ticket is still needed. The branch was 56 commits behind; autobyteus-732 ("application full-mode exit", merge `a53309f6f6`, finalized `262545ca43`) rebuilt the application page this ticket's SR-002/SR-003 web design changed.

### What 732 changed that matters here (read on `origin/personal`)

| Source | Fact | Consequence for this ticket |
| --- | --- | --- |
| `tickets/done/application-full-mode-exit-732/requirements-doc.md` REQ-009, REQ-010, DEC-012 | The page shows only: header (icon, name, description, running chip, Enter, Stop, the plain reason under Enter), Agent activity, Agents, Settings. Removed: technical details, developer notices, override/effective tables, the agent swap, slot descriptions, status codes, the separate entry box, Refresh (only "Try again" after a load error). Folder: "Default folder" (path) / "Custom folder". One Save/Cancel row per part, only with unsaved changes. Founder-approved 2026-12-04 (round 3) and 2026-12-05 (round 4) | Comment 4 and the core of comment 5 are answered by a later founder-approved design; SR-002/SR-003 page changes are retired (requirements § Superseded By autobyteus-732) |
| `autobyteus-web/components/applications/ApplicationShell.vue` (166 lines) l.55-80, l.94-99 | Enter and `entryReason` (the panel's gate `blockingReason`) in the header; the panel emits `setup-state-change` | The not-runnable reason shows under Enter: it must be plain (REQ-003) |
| `ApplicationLaunchSetupPanel.vue` (465 lines) l.36-125, l.249-296, l.349-400 | The panel owns the slot state, loads views + available resources, saves per slot (PUT → adopts the response and rebuilds every draft; a failure reloads everything), resets per slot (DELETE). Agents section: heading, then one article per slot | The notice goes under the Agents heading; "Check again" needs its own re-read that keeps dirty drafts (the load function resets them) |
| `ApplicationExecutionResourceSlotEditor.vue` (406 lines) l.5-11 | An amber box with every `view.issues[].message` (raw server sentences, one per member) | Replaced by the page-level notice (REQ-004, REQ-006) |
| same, l.98-103, l.269-276, l.365 | `selectionProjectionError` = `view.issues[0].message` for a persisted choice without a baseline, or the preview's server error; it is shown next to the agent line and becomes the editor's `blockingReason` (→ reason under Enter) | Raw text, reachable once a stale saved choice no longer quarantines (REQ-022; CR-001 of the earlier implementation) |
| `ApplicationTeamLaunchProfileEditor.vue` (514 lines) l.89-90, l.448-451 | "Loading current team members…" whenever no members resolve, also when the team choice cannot be used at all | Stuck loading line for a stale team (REQ-022; CR-003) |
| `utils/application/applicationSetupGate.ts` (118 lines, unchanged by 732) l.103-110 | Not runnable → `launchReadiness.issues[0].message` | Becomes the notice's short reason (REQ-003) |
| `localization/messages/en/applications.ts` l.41, l.55, l.60, l.64 | "Try again" (load error), "Save or cancel your changes first.", "Save", "Reset to defaults" (zh-CN "恢复默认") | TXT-FIX-SAVED names "Reset to defaults" |
| `composables/settings/useAgentRuntimes.ts`, `pages/settings.vue` (`?section=api-keys`, `agent-runtimes`) | Unchanged in substance by 732 | The sign-in fix and the settings links work as designed |
| `ApplicationFullModeHost.vue` l.112 | Configure inside an entered application renders the same panel (`presentation="panel"`); 732 removed `ApplicationImmersiveControlPanel.vue` | The notice appears there too, with no extra code (AC-030) |
| `application-definition-runtime-readiness.ts` l.67-73 (unchanged); `application-platform-lifecycle.ts` l.130-132 | The quarantine defect is still present on `262545ca43` | The server fix is still needed |

### Probes on the new base

| Command | Result |
| --- | --- |
| Trial cherry-pick of the server commits `932a32162f`, `01a19a578a` onto `origin/personal` in a throw-away worktree | Clean, no conflict |
| After the re-base (`017ab39c28`, `e6af2c65d2` on the branch): `vitest run tests/unit/application-platform tests/unit/application-orchestration` (server) | 36 files, 256 tests passed |
| `vitest run` of the three server e2e files (`application-setup-without-default-runtime-import`, `-startup`, `application-reload-repair`) | 3 files, 12 tests passed |
| Viewed 732's evidence screenshots `FM-01-unsaved-change.png`, `FM-01-application-page.png` (from 732's ticket evidence) | After a settings change, the header shows "Save or cancel your changes first." under the disabled Enter; the Settings section's Save/Cancel row appears directly below its fields. Ryan's test (change a checkbox, see what to do without scrolling) is answered by the row next to the change; AC-021 checks it on Lead Radar at 1280×800 |

### Relevance judgment (DEC-015)

- Still needed: the server fix and the `cause` contract (implemented, carried over); the plain notice with fixes on 732's page; the plain reason under Enter; plain texts for a stale or refused choice and no stuck team loading line (CR-001, CR-003); "Check again" (732 removed Refresh); EN/zh-CN; tests incl. Brief Studio, Socratic, Lead Radar; docs; the API-24 rerun (AC-009); Ryan's text and screenshot check.
- Retired: the SR-002 page cleanup and the SR-003 one-save page with its sticky bar, marks and reveal (732 did it or the founder decided otherwise, later).
- Web code on `autobyteus-55-before-732-base` reusable as is or nearly: `utils/application/applicationLaunchReadinessNotice.ts` (+ spec), `components/applications/setup/ApplicationLaunchReadinessNotice.vue`, `ApplicationRuntimeSignInFix.vue` (+ specs), the TXT keys of the `ApplicationSetup` group, the CR-001 texts and the CR-003 change (two `v-if` conditions and a `choiceUnavailable` flag). Everything else there (setup owner, entry bar, changes derivation, slot parts, workspace line, technical details) is retired.
