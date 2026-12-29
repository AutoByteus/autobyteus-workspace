# Investigation Notes

## Investigation Meta

- Package identifier: `application-open-runtime-status-68`
- Request / ticket: Task autobyteus-68 (urgent), delegated by the Project Task Manager
- Workspace root: the task worktree `autobyteus-68-application-open-runtime-status`
- Repository mode: Git
- Task branch: `fix/autobyteus-68-application-open-runtime-status`
- Resolved base: `origin/personal` at `aae0b37b50` (AutoByteus 1.5.22-beta.4); nothing newer on 2026-12-29
- Finalization target: `personal` on origin
- Bootstrap result: worktree created, dependencies installed, server built; no blocker
- Current solution revision ID: SR-006
- Authorities read (2026-12-29): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `design-principles.md`, `project-documents.md`, `handoff.md`; project `AGENTS.md`, `DESIGN.md`, `TESTING.md` (environment sections), `GLOSSARY.md` (agent runtimes, applications), the newest design cases
- Investigation status: complete for the design; limits under Assumptions, Unknowns, And Risks

## Initial Request And Clarifications

- Original request, the user's words: "Currently opening… vertical application is extremely slow. I think the reason is that every time it will check like whether certain provider runtime is logged in or not… why do we need to just check every time… if the system provides a status for the runtime provider. And then we can reuse that." (2026-12-28) "I think once I logged in, you never logged out… there should be a cache strategy or something…" and "Do we really need to check the login status for the configured agent runtime every time?" (2026-12-29)
- User-supplied direction: do not check the runtime again on every open; keep the status and reuse it. How is the Solution Designer's to work out from the code.
- The user in the Solution Designer's conversation, 2026-12-29: a sign-in lasts "for one month or even more than two months"; then "what I can accept is that we don't even need to check it to be honest and let the system handle it… I'm not sure what is the current behavior, if it's not logged in, the platform report error is like that"; then "as long as the agent shows error… the user will just go to the settings and log in their provider… Then I don't have to check it at all to be honest". This is the direction in force
- The Project Task Manager's idea (to verify, not a decision): opening asks no runtime; the runtime is checked when an agent is used; status and model list are kept on the node, shared, refreshed on sign-in, account switch, a failed use and in the background.
- Constraints: repository rules; the repository is public, so nothing of the private applications; never use or change the user's running AutoByteus or accounts.

## Product And Domain Understanding

- Product area: applications (desktop page, phone), agent runtimes and their sign-in.
- Affected: a person who opens an application on the desktop app or the phone; an application's backend that starts agents; the standalone host.
- Terminology: *entry* or *slot*: one agent or team an application lists. *Readiness*: the node's reading of whether an application can run. *Agent runtime*: Codex App Server, Claude Agent SDK, Antigravity CLI, Grok Build, DeepSeek Harness, AutoByteus.

## Source Log

| Date | Type | Source | Why | Finding |
| --- | --- | --- | --- | --- |
| 2026-12-29 | Code | `autobyteus-server-ts/src/application-platform/launch-configuration/*` | what opening asks | one view answers three questions: is the package valid, is the saved choice valid, can this computer run it now. The third asks the runtimes |
| 2026-12-29 | Code | `application-platform/runtime/application-definition-runtime-readiness.ts` | who else reads the view | every application is read before the server listens and after each install, update or reload. Studio uses only the package issues of it; the standalone host also needs the host issues |
| 2026-12-29 | Code | `llm-management/services/{model-catalog-service,codex-model-catalog,claude-model-catalog}.ts` | is a list kept | no; each question goes to the runtime |
| 2026-12-29 | Code | `runtime-management/codex/client/codex-app-server-client-manager.ts` | cost of a question | the last release closes the app-server, so each question starts one when no Codex agent runs |
| 2026-12-29 | Code | `runtime-management/agent-runtimes/agent-runtime-status-service.ts` | existing status | Settings' status: installed, versions, sign-in per account. Filled when the page is open or an account action runs; no model list; absent in the standalone host |
| 2026-12-29 | Code | `available-agent-runtimes/available-agent-runtimes-service.ts` | existing report | stateless by design ("read fresh"), also reads usage limits (vendor calls); absent in the standalone host |
| 2026-12-29 | Code | `runtime-management/runtime-accounts/runtime-accounts.ts` | signals for a change | account in use and its sign-in revision; both change on a switch and on a sign-in here |
| 2026-12-29 | Code | `autobyteus-web`: `useMobileApplicationOpening.ts`, `MobileApplicationsScreen.vue`, `useApplicationLaunchSetup.ts`, `applicationSetupGate.ts`, `applicationLaunchReadiness.ts`, `applicationLaunchReadinessNotice.ts`, `ApplicationShell.vue` | what waits | the phone's "Opening…" and the desktop's Enter wait for that view; a not-runnable answer blocks both |
| 2026-12-29 | Search | `HOST_REQUIREMENT_MISSING`, `readiness`, `execution-resource-configurations`, `requireRunnable` in the whole repository, applications and SDK included | readers of the field that changes | readers of the view: the web client and tests only. The sample applications read only `requireRunnable`'s effective configuration |
| 2026-12-29 | Command | baseline probe, below | measure | see Runtime findings |

## Existing Use Cases And Supported Product Paths

| UC ID | Current path | Current outcome | Evidence |
| --- | --- | --- | --- |
| UC-001 | Phone: Applications → tap a stopped application → "Opening X…" → the view → `ensure-ready` ("Starting…") → page | waits for the runtime; not runnable → "X isn’t set up yet" replaces the application | `useMobileApplicationOpening.ts` `open()` |
| UC-002 | Desktop: application page → the view → Enter on or off, notice when not runnable → Enter → `ensure-ready` → page | Enter is off until the view has answered and says RUNNABLE | `ApplicationShell.vue` `canEnter`, `applicationSetupGate.ts` |
| UC-003 | Phone list: reads the view of every stopped application at once, marks "Not set up" | N applications ask their runtimes before he taps one | `MobileApplicationsScreen.vue` `load()` |
| UC-004 | An application's backend calls `agentResources.requireRunnable(slot)`, then `startAgent` / `startAgentTeam` | the whole view is computed for one slot; refusal 409 `APPLICATION_SETUP_REQUIRED` | `requireRunnableConfiguration` |
| UC-005 | Notice "X can't run yet" with fixes and "Check again" (desktop page and Configure, phone Configure) | Check again reads the view | `useApplicationLaunchSetup.ts` |
| UC-006 | Save or Reset in Configure; a model picked in a chat | the answer computes the view again | `application-launch-save-service.ts` |
| UC-007 | Server start; install, update, reload | all applications' runtimes are asked, one after another | `prepareBeforeListen`, `commitAndRecover` |
| UC-008 | Standalone host start | a missing runtime or sign-in ends the start with the reason | `ApplicationDefinitionRuntimeReadiness.prepare()`, selected mode |

## Runtime, Probe, Or Reproduction Findings

Unchanged built server, scripted `codex` program (`probes/slow-codex.mjs` holds its model list back), 2 applications, each with one team of 3 members on Codex. The request limit was set to 15 s; the product's is 120 s. The computer's load was 10–19, so seconds are rough; the counts are exact. `evidence/baseline-server.json`.

| Scenario | Seconds | Model lists asked | Codex processes started | Established |
| --- | --- | --- | --- | --- |
| Setup read, first and second | 1.09 / 1.06 | 4 / 4 | 5 / 5 | Measured |
| Setup read, the list answers after 1 s | 5.11 / 5.23 | 4 / 4 | 5 / 5 | Measured |
| Setup read, the list never answers | 60.95 / 61.03, then "not runnable" | 4 / 4 | 4 / 4 | Measured |
| Import application 1 / 2 | 2.49 / 2.54 | 4 / 8 | 5 / 10 | Measured |
| Server start with 2 applications | (noisy, not used) | 8 | 10 | Measured (counts) |
| Start the application's program (`ensure-ready`) | 4.01 | 0 | 0 | Measured, first start under load |

Earlier evidence attached to the Task (AutoByteus 1.5.21-beta.2, real Codex, phone): Codex answering, check 1.9 s, open after 3.2 s; Codex not answering, "Opening…" 30.7 s, then "isn’t set up yet".

**Cause (Reproduced):** the time grows with the number of agents, because the team and each member ask the same runtime the same question one after another; a second read repeats all of it; and both ways of opening wait for the answer.

- Temporary diagnostics: none in product code.
- Reproduction to start from: `probes/open-timing.mts`, run from `autobyteus-server-ts` with Node 22 in a clean environment: `env -i PATH=<node 22 bin>:/usr/bin:/bin HOME=<temp> TMPDIR=<temp>/tmp node ../tickets/in-progress/application-open-runtime-status-68/probes/open-timing.mts <out.json>` after `pnpm -C autobyteus-server-ts build`.

## Persisted Data And State Facts

No stored data is involved.

## Product Design

Not requested. The visible change is Enter being on, the phone opening the application, and a notice that loses its runtime part.

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Status |
| --- | --- | --- | --- |
| `probes/open-timing.mts`, `probes/slow-codex.mjs` | Solution Designer | the server-side before/after measurement | current |
| `evidence/baseline-server.json` | Solution Designer | the "before" numbers | current |
| `probes/start-without-check.mts`, `evidence/start-without-check.json`, `evidence/model-not-offered.json` | Solution Designer | SR-005, SR-006: what an application’s agent reports when nothing checked its runtime, and when its saved model is gone | current |
| `probes/codex-exits-at-once.mjs` | Solution Designer | SR-005: a `codex` that ends at once ends the server | current |
| `evidence/architecture-review/` | Architecture Reviewer | the review's own probes for the design of SR-002 and SR-003 | history |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| U-1 | Unknown | How much of the slowness the user sees is this check. The application's own program start (about 1.3 s in the earlier phone evidence, 4 s here under load) is separate | AC-009 measures both parts before and after; reported as they are |
| U-2 | Unknown | "Before" numbers on phone and desktop views in this version | API/E2E measures them on the base commit (AC-009) |
| U-3 | Unknown | Timing with Claude, Antigravity and Grok | not needed: the fix is the same for every runtime; scripted programs prove it |

## Architecture Investigation Findings

1. `ApplicationLaunchHostCapabilityValidator.validate` runs, per team and member, availability → model list → credential, sequentially. Only the credential is reused, within one call.
2. For Codex the sign-in is read in the application's own work folder and the model list in the server's folder: two app-server processes. Every other reader of the sign-in uses the home folder (`available-agent-runtimes-service.ts`, `runtime-account-readings.ts`).
3. `strategy.holdClient` keeps one Codex app-server open over several questions (`codex-agent-runtime-strategy.ts:69`).
4. The AutoByteus runtime needs no program. Its static models are in memory; a model of Ollama, LM Studio or a custom endpoint may load its provider's list over the network the first time (`ModelAvailabilityService.ensureModelAvailable`), so it can wait too.
5. A turn on a runtime that turns out signed out already ends with a clear error (`RUNTIME_NOT_SIGNED_IN` in the Codex and Claude backends; Antigravity refuses the start).
6. `evaluateApplicationReadiness` has no caller in the repository: dead.
7. Browsers allow about six connections to one server on HTTP/1.1. A waiting request per application would block the opening itself, so no request of the pages may wait for a runtime. Settings → Agent Runtimes already works by short reads every 2 s (`useAgentRuntimes.ts`).

8. `pnpm check:module-cycles` with stubs of the planned imports, in a throwaway worktree: exit 0, no new reciprocal folder pair; the existing cyclic group grows from 451 to 453 files (the two new ones).

### After architecture review round 1 (SR-003)

Findings 9 to 15 belong to the dropped design (kept answers); 11 and 12 still hold for every start.

9. Claude's model list has no limit when no deadline is given (`claude-sdk-control-query.ts:25-29`; the reviewer's probe: still waiting after 300 s). Run with the server's own query function and a 3 s deadline: it ends after 3.0 s with the deadline's error, and the program is gone; a second ask behaves the same.
10. The limits of the others, read in the code: Codex 120 s per request (`codex-app-server-launch-config.ts:16`); Antigravity 10 s and 30 s (`antigravity-cli-capability.ts:12-13`); Grok 10 s per probe and 90 s for the handshake, its sign-in 15 s (`grok-build-capability.ts:15`, `acp-discovery-handshake.ts:13`, `grok-agent-runtime-strategy.ts:17`); DeepSeek Harness its version command and the same handshake; Claude's sign-in 10 s; a custom endpoint 15 s (`openai-compatible-endpoint-discovery.ts:3`). Ollama's and LM Studio's list requests carry no limit (`ollama-provider.ts:100-177`, `lmstudio-provider.ts:50-52`).
11. A team's start starts no member. A member starts at its first input, from the application or a teammate, and answers `AGENT_RUN_ACTIVATION_FAILED` when it cannot (`configured-agent-execution-handle.ts:189-216`). A single agent starts in `createAgentRun`; a continued one at its next input. Every one of these goes through `AgentRunManager.beginActivation` → `profile.backendFactories[runtimeKind].beginPreparation(…).prepare()`, and an application's run always has the Application profile (`agent-run-manager.ts:132-160`). All five backend factories build their preparation with `createBackendPreparation`, a plain object.
12. Before that, every start of a team member (`configured-agent-execution-handle.ts:433`) and every start of a single agent after its first one (`standalone-agent-run-lifecycle-service.ts:271`) check that the saved model is still offered (`run-model-selection-refusal.ts:45`). A single agent's first start does not (corrected in SR-006; it said "both start paths"). This refusal does not pass the factory.
13. An unreadable account file makes `accountForRead` throw (`runtime-accounts-file.ts:68`).
14. The notice's own sign-in emits the same `check-again` as its button (`ApplicationLaunchReadinessNotice.vue:20`).
15. The import check was run again with stubs of the revised plan: exit 0, no new reciprocal folder pair, the same cyclic group 451 → 453 files.

### What the platform says without the check (SR-005)

16. The built server with the check taken out of the setup view, the probe application with one agent and one team, the real Codex and Claude programs with an empty home (`evidence/start-without-check.json`). The setup is read in 0.01 to 0.03 s and says `RUNNABLE`; the application opens. Then:

| The runtime | What the application gets | Agents area |
| --- | --- | --- |
| Codex signed out | the message fails after 3 to 5 s: "Codex App Server isn't signed in on the node this agent runs on. Sign in to Codex App Server in Settings → Agent Runtimes for that node." | the same failure is in the run's own record, for the agent and for the team member |
| Claude signed out | the same sentence for Claude, after 3 to 4 s | the same |
| Claude not installed | "CLAUDE_PROCESS_EXITED: Claude Code native binary not found at claude. Please ensure Claude Code is installed…" | the same |
| No API key (AutoByteus runtime) | "The OpenAI key can't be used. The owner of this AutoByteus can fix it in Settings → Key Vault." | the same |
| Codex not installed | the start fails at once with technical text: "Codex app server process error: Error: spawn … ENOENT …" with folder names | no turn, so nothing |
| Codex never answers | the start fails after 120 s: "Codex app server request timed out: initialize" | no turn, so nothing |

17. **Reproduced: a `codex` that ends at once can end the AutoByteus server.** `CodexAppServerClient` writes to the process's stdin and nobody listens for that stream's error; after the process has gone the write raises `EPIPE`, which ends Node. On the test server the start's request was cut off; at the client directly it happened in 1 of 3 runs (`probes/codex-exits-at-once.mjs`), a race. AutoByteus itself writes such a program for a runtime that is not installed on a node (`runtime-shim.ts:17`: message, exit 127). It exists today for every Codex agent. The ACP runtimes have the listener (`acp-agent-process.ts:35`).
18. The view's `cause` and the credential adapter's `missing` have one reader, the web's notice.
19. The three sample applications call `requireRunnable` and use only the returned configuration.
20. Nothing on `origin/personal` after the base touches these files (2026-12-29, 10 commits of autobyteus-998).
21. **A saved model that is no longer offered, a single agent's first start, without the check (SR-006).** Real Codex and Claude programs with an empty home, and a provider on this computer that refuses the model (`probes/start-without-check.mts`, `ONLY="model gone"`; `evidence/model-not-offered.json`). Codex's refusal is the text its provider uses for this, taken from public reports; Claude's sentence is the program's own. The other four runtimes read in the code and in earlier tickets, not run:

| Runtime | What happens | How established |
| --- | --- | --- |
| Codex | asks the provider for exactly the saved model; the first message fails: "The '…' model is not supported when using Codex with a ChatGPT account." | run |
| Claude | the same; the first message fails: "There's an issue with the selected model (…). It may not exist or you may not have access to it." | run |
| Antigravity | the start is refused, `AGY_MODEL_UNAVAILABLE: …`; if the program took another model, `AGY_MODEL_MISMATCH` | `agy-agent-run-backend-factory.ts:196`, `assertAvailable`; `agy-unoffered-model-user-view.e2e.test.ts` UV-1 |
| Grok | the start fails with Grok's "unknown model id" | `grok-build-session-profile.ts:98`; `grok-build-real-versions.e2e.test.ts:389`; `docs/modules/grok_build_runtime.md:149` |
| DeepSeek Harness | the model is sent as it is, so that the program refuses it with its own words | `deepseek-harness-session-profile.ts:16-28` |
| AutoByteus | refused before the start by `requireCurrentSelection` | `application-run-binding-launch-service.ts:104`, `application-current-model-selection-policy.ts:33-57` |

A team member is refused before anything is asked of the provider, for Codex and for Claude: "probe can't start: its saved model '…' is not offered by {runtime} now. Stop it, then choose a runtime and model for probe in Settings."

## Requirement Implications

Opening needs the package, the saved choice and the application's own required settings, all on this computer's disk. What a runtime says matters when an agent runs, and there the runtime says it itself, in the two places a person looks at.
