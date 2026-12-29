# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-006 (SR-005 with AR-009 and AR-010 settled). It replaces the design of SR-002 to SR-004 (kept runtime answers) completely; nothing of that was built
- Approved requirements baseline: SR-006: SR-005, approved by the user on 2026-12-29, with AC-007 and DEC-003 decided within his direction
- Behavior-defining supplements: none
- User approval of the design: Not required
- Design status: Ready
- Investigation notes: `investigation-notes.md` (this folder)
- Authorities read (2026-12-29): `references/design-principles.md`; project `DESIGN.md`; `docs/design-cases.md`; `GLOSSARY.md`
- Conflicts with project principles: none

Paths are under `autobyteus-server-ts/src/` (server) or `autobyteus-web/` (web) unless said otherwise. `LC/` = `application-platform/launch-configuration/`.

## Current-State Read

`ApplicationLaunchConfigurationService.getApplicationLaunchConfigurationView` answers three questions in one field, `readiness`: is the package valid, is the saved choice valid, can this computer run it now. The first two come from the disk. The third asks the agent runtimes, once per team and member, one after another (`LC/application-launch-configuration-service.ts:123-131`). Every reader pays for all three; only the standalone host's start needs the third.

The third is also asked again by the thing it protects: the agent's start talks to the runtime and reports what is wrong (`evidence/start-without-check.json`).

## Task Size And Architectural Risk (Mandatory)

- Task size: Medium
- Rationale: 8 server files, 7 web files, one contract type, 2 locale files, documents and tests. Mostly removal.
- Architectural risk: High
- Rationale: what `requireRunnable` promises to every application changes (it no longer says that the runtime is ready), and an optional field leaves a shared contract. No kept state, no concurrency, no stored data any more.
- Escalation trigger: an application or a page that needs `HOST_CAPABILITY` issues from the view; a runtime whose failed start or turn does not reach the application.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
| --- | --- | --- |
| `evidence/baseline-server.json` | 4 lists, 5 processes and up to 61 s per setup read | remove the asking |
| `evidence/start-without-check.json` (built server, check taken out, real Codex and Claude programs without a login) | setup read 0.01–0.03 s; signed out: the turn fails after 3–5 s with the sentence that names Settings, for an agent and for a team member, in the application's conversation and in the run's own record | nothing has to be added for REQ-003 and REQ-004 |
| same, Codex missing | the start fails with technical text and folder names | REQ-005 |
| `probes/codex-exits-at-once.mjs` | a write to the closed stdin of a Codex process that ended ends the server (`EPIPE`, no listener) | REQ-006 |
| `runtime-management/acp/acp-agent-process.ts:35` | the other command-line runtimes already listen for this error | same guard |
| `agent-execution/domain/runtime-not-signed-in-error.ts`; `agent-execution/backends/{antigravity,grok}` | Antigravity and Grok refuse the start with the same sentence | no change |
| `run-model-selection-refusal.ts:45`; its callers `configured-agent-execution-handle.ts:433` and `standalone-agent-run-lifecycle-service.ts:271` | a team member at every start, and a single agent that was started before, are refused when the saved model is no longer offered. A single agent's first start is not checked | the team half of AC-007, no change |
| `evidence/model-not-offered.json` (check taken out, real Codex and Claude programs, a provider on this computer that refuses the model); the other four runtimes in the code (investigation notes, finding 21) | a single agent's first start: the runtime is asked for exactly the saved model and refuses it; the application's conversation and the run's record get a failure that names the model | the single agent's half of AC-007, no change |
| `standalone-application-host/start-standalone-application-host.ts`, `application-definition-runtime-readiness.ts:129-135` | the host's start is the one user of the host issues | the validator moves to it |
| Search for readers of `cause` and `HOST_CAPABILITY` | the web's notice and tests | removed together |

## Intended Change

Take the runtime question out of the launch-configuration view. The standalone host's start asks it itself. Remove what only showed its answer. Make a Codex that is not installed end in a plain sentence, and never in the server's end.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-007: `LC/application-launch-configuration-service.ts`, its composition, `application-definition-runtime-readiness.ts`, the validator and its credential adapter (only their `cause` data), the Codex client; the contract type; the web's notice, setup composable and phone Configure; locales, documents, tests.
- Deliberately left alone: the validator's rules, the start services (also a single agent's first start, which gets no model check: DEC-003), every backend, `RuntimeAccounts`, `AvailableAgentRuntimesService`, `AgentRuntimeStatusService`, the model catalogs, the entry gate, the phone's opening and list (they read `readiness`, which now says less), `ensure-ready`.
- Follow-ups: None.

## Terminology

- **Runtime question**: asking an agent runtime whether it is there, is signed in and offers a model.

## Use Cases And Production Paths (Mandatory)

| UC | Path (target) | Outcome |
| --- | --- | --- |
| UC-001 | `useMobileApplicationOpening.open` → `readApplicationLaunchReadiness` → GET setup view (disk) → `host.enter` → `ensure-ready` → page | opens |
| UC-002 | `ApplicationLaunchSetupPanel` → `useApplicationLaunchSetup.load` → GET setup view (disk) → `buildLaunchSetupGateState` → Enter | on at once |
| UC-003 | `MobileApplicationsScreen.load` → the same reading per stopped application | mark from the saved setup |
| UC-004 | application backend → `requireRunnable` → `requireRunnableConfiguration` (disk) → `startAgent` / `startAgentTeam` → run machinery → backend | runs, or its own error |
| UC-005 | failed turn → run record and `TURN_FAILED` → application stream `ERROR` / conversation `TURN_FAILURE`, and the agents area's failure segment → the person signs in → next message | answers |
| UC-006 | PUT/DELETE → `upsertOverride` / `removeOverride` → view (disk) | saved |
| UC-007 | `ApplicationDefinitionRuntimeReadiness.prepare()` without selected applications → view (disk) + definition checks | ready or quarantined |
| UC-008 | the same `prepare()` with selected applications → view + validator per runnable slot → `ApplicationSetupRequiredError` | as today |
| UC-009 | unchanged | page |

## Relevant Supplemental Task Artifacts

`probes/open-timing.mts` and `slow-codex.mjs` (before/after), `probes/start-without-check.mts`, `probes/codex-exits-at-once.mjs`, `evidence/*.json`.

## Task Design Health Assessment (Mandatory)

- Posture: behavior change with removal. Root cause: a pre-check that repeats what the start does, placed in a view that needs only the disk. Refactor needed: No, the removal is the repair. Case 92 in `docs/design-cases.md` records it.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

`ApplicationLaunchConfigurationView` keeps its shape. Meanings after the change:

| Field | Meaning |
| --- | --- |
| `readiness.status` `RUNNABLE` | the package and every saved choice are valid. It says nothing about a runtime |
| `INVALID_PACKAGE` | as today |
| `HOST_REQUIREMENT_MISSING` | in the view: a saved choice is invalid. As the refusal of Save: also an AutoByteus model that cannot be used, as today |
| `slots[].issues` | scopes `PACKAGE`, `HOST_OVERRIDE` |
| issue scope `HOST_CAPABILITY` | only in Save's refusal and inside the standalone host's start |
| `ApplicationLaunchIssue.cause`, type `ApplicationLaunchIssueCause` | removed |

Validation: each use case above needs only these. `requireRunnable` returns the effective configuration as today; its JSDoc in the contract says: "The entry's saved configuration. Refused when the package or a saved choice is not valid. It asks no agent runtime: a runtime that cannot run it fails the start or the turn with its reason."

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

`Not Affected`: nothing stored is read or written differently.

## Data-Flow Spine Inventory

| ID | Scope | Start → End |
| --- | --- | --- |
| DS-001 | Primary | person opens → setup view from disk → page |
| DS-002 | Primary | backend asks for the entry → start → backend of the runtime |
| DS-003 | Return | failed start or turn → sentence in the chat and the agents area |
| DS-004 | Primary | standalone start → runtime question → start or refusal |

## Primary Execution Spine(s)

- DS-001: `Phone or desktop opening → setup reading → ApplicationLaunchConfigurationService → saved setup → entry gate → page`
- DS-002: `Application backend → ApplicationOrchestrationHostService → ApplicationLaunchConfigurationService → launch service → AgentRunManager → runtime backend`
- DS-004: `Standalone host start → ApplicationDefinitionRuntimeReadiness → ApplicationLaunchHostCapabilityValidator → runtimes`

## Return Or Event Spine(s) (If Applicable)

- DS-003, turn: `runtime backend ERROR (RUNTIME_NOT_SIGNED_IN, key, …) → AgentRun TURN_FAILED → run record → agents area`, and from the same turn `→ ApplicationAgentStreamEventProjector ERROR / conversation TURN_FAILURE → application's chat`. Exists; unchanged.
- DS-003, start (Codex not installed, Antigravity or Grok signed out): `backend factory rejects → requireAcceptedInput / start result → application's backend → its page`. There is no turn, so the message is in the application; for a team member's first input it is the input's answer. Exists; for Codex the text changes.

## Spine Narratives (Mandatory)

Opening reads the disk and enters. The application asks for its entry's configuration, gets it from the disk, and starts the agent. The runtime's backend is the one that knows whether it can run; it answers with a sentence that names the place to fix it, and the run machinery brings that to both places a person looks at.

## Ownership Map

| Owner | Owns |
| --- | --- |
| `ApplicationLaunchConfigurationService` | what is saved for an application's entries, and whether that is valid. No runtime |
| the run machinery and each backend | whether a runtime can run an agent now, and the sentence when not |
| `CodexAppServerClient` | how its process ended, and the error its callers get for that |
| `ApplicationDefinitionRuntimeReadiness` | what makes an application ready at start; for selected applications (standalone host) also the host requirements |
| `ApplicationLaunchHostCapabilityValidator` | the runtime question of the standalone host's start |

## Ownership Overlap Check (Mandatory)

"Can this runtime run it now" had two owners, the view and the start. It keeps one in AutoByteus: the start. The standalone host's start asks beforehand on purpose (DEC-006).

## Dependency Rules

- New edge: `application-platform/runtime/application-definition-runtime-readiness.ts` → `LC/application-launch-host-capability-validator.ts` (the file already depends on this folder; the composition builds the validator today).
- New edge: `runtime-management/codex/client` → package `@autobyteus/agent-presentation-contracts` (`agentRuntimeName`), as `LC/` and `agent-execution` use it.
- Removed edge: `LC/application-launch-configuration-service.ts` → the validator. No application-opening code may ask a runtime.

## Interface Boundary Mapping

| Interface | After |
| --- | --- |
| `new ApplicationLaunchConfigurationService({…})` | without `hostCapabilityValidator` |
| `evaluateApplicationReadiness` | removed (no caller) |
| `new ApplicationDefinitionRuntimeReadiness({…, hostCapabilityValidator})` | `Pick<ApplicationLaunchHostCapabilityValidator, "validate">`, required |
| `hostCapabilityIssue(configuration, subject, code, message)` | without `cause` |
| `ApplicationProviderCredentialReadiness` | without `missing` (its only reader was `cause`) |
| `useApplicationLaunchSetup()` | without `checkAgain`, `checking`, `checkFailed` |

## Off-Spine Concerns Around The Spine

**The standalone host's question.** In `prepare()`, when `activeApplicationIds` is set, after the view is read: for each slot with an `effectiveConfiguration` and no issue, `validate(...)`; its messages join the host issues in the form used today (`<local id>/slot:<slot>: <message>`). Without `activeApplicationIds` host issues are not collected at all: today they are collected and never read.

**Codex that is not installed** (`runtime-management/codex/client/codex-app-server-client.ts`):

- `child.stdin.on("error", …)` right after the spawn: log a warning, nothing else. The process's `close` follows and rejects what is pending. This is REQ-006.
- `child.on("error")`: `ENOENT` while `options.cwd` exists means that the program is missing: the error is "Codex App Server isn't installed on this node. Install it in Settings → Agent Runtimes." (name from `agentRuntimeName`). Any other error keeps today's text. The diagnostic with command, folder and descriptors still goes to the log.
- `child.on("close")` that we did not cause, with exit code 127 and no answer received from the process yet: the same sentence. 127 is the shell's "command not found", and what AutoByteus's own placeholder returns (`runtime-management/agent-runtime-installs/runtime-shim.ts:17`). Any other code keeps "Codex app server process closed unexpectedly (…)" (a test reads it).
- The client remembers the error it ended with. `ensureStarted` and `writeFrame` look at the remembered error first, before they look at the process, and throw it when there is one. The process may be gone before the first request, a race today, which ends in "Codex app server client is not started."; and between `error` and `close` the process object is still there, so a request made then would wait for its time limit. A client starts one process in its life, so nothing has to clear it.

## Existing Capability / Subsystem Reuse Check

Reused: the error paths of every agent, the stdin guard's shape of the ACP process, the validator as it is. Nothing new is created.

## Subsystem / Capability-Area Allocation

Application platform (launch configuration, readiness), Codex runtime client, web applications area. One new file, split off the Codex client; no new folder.

## Final File Responsibility Mapping

| File | Change |
| --- | --- |
| `LC/application-launch-configuration-service.ts` | Modify: the asking loop, the dependency and `evaluateApplicationReadiness` go; readiness from the slots' own issues |
| `LC/application-launch-host-capability-validator.ts` | Modify: no `cause`; its comment names the standalone host |
| `LC/application-current-model-selection-guard.ts` | Modify: no `cause` |
| `LC/application-provider-credential-readiness-adapter.ts` | Modify: no `missing` |
| `application-platform/runtime/application-definition-runtime-readiness.ts` | Modify: asks the validator in selected mode |
| `application-platform/runtime/create-application-orchestration-services.ts` | Modify: gives the validator to the readiness, not to the configuration service |
| `runtime-management/codex/client/codex-app-server-client.ts` | Modify: as above |
| `runtime-management/codex/client/codex-app-server-process-failure.ts` | Add: what an ended or unstartable process is called: `describeCodexAppServerSpawnFailure` with its helpers (moved from the client, which has 490 lines and may not pass 500) and the error for a spawn failure or an exit code |
| `autobyteus-application-sdk-contracts/src/{execution-resources,index}.ts` | Modify: `cause` and its type go; JSDoc of `requireRunnable` |
| web `utils/application/applicationLaunchReadinessNotice.ts` | Modify: problem kinds `SAVED` and `OTHER`; fix kind `SAVED`; no commands, links, "choose" |
| web `components/applications/setup/ApplicationLaunchReadinessNotice.vue` | Modify: shows the notice; no emits, `checking`, `checkFailed` |
| web `components/applications/setup/ApplicationRuntimeSignInFix.vue` and its spec | Remove; replaced by Settings → Agent Runtimes, which the agent's error names |
| web `composables/useApplicationLaunchSetup.ts`, `components/applications/ApplicationLaunchSetupPanel.vue` | Modify: no "Check again" |
| web `utils/application/applicationLaunchProfile.ts` and `…adoptCheckedLaunchView.spec.ts` | Modify / Remove: `adoptCheckedLaunchView` goes (only "Check again" used it) |
| web `components/mobile/applications/MobileApplicationConfigure.vue` | Modify: no "choose" lines, no "Check again" |
| web `localization/messages/{en,zh-CN}/applications.ts` | Modify: texts without a reader go. `checking`, `checkAgain` and `checkFailed` stay: the extensions notice uses them |
| `applicationSetupGate.ts`, `applicationLaunchReadiness.ts`, `useMobileApplicationOpening.ts`, `MobileApplicationsScreen.vue` | Keep |

Documents: server `docs/modules/application_orchestration.md` (readiness, issues, `cause`, the 409), `docs/modules/applications.md` ("a slot that cannot run for a host reason"), `docs/modules/agent_runtimes.md` ("Application Launch Readiness": now the standalone host's start); web `docs/applications.md` ("When an application cannot run yet", "Not set up"); `docs/design-cases.md` Case 92 (written with this design).

## Legacy Removal Policy (Mandatory)

Clean cut: no switch, no kept check, no empty `cause`.

## Removal / Decommission Plan (Mandatory)

| Removed | Replaced by |
| --- | --- |
| the runtime question in the view | the agent's start and turn |
| `cause`, `missing`, `evaluateApplicationReadiness` | nothing; no reader |
| `ApplicationRuntimeSignInFix.vue`, notice kinds `SIGN_IN`, `KEY_*`, `RUNTIME`, `MODEL`, fix kinds `CHOOSE`, `SIGN_IN`, `API_KEY`, `INSTALL` | the agent's own error, which names the Settings page |
| "Check again" of the setup and `adoptCheckedLaunchView` | nothing: what the view says changes only by Save or Reset on the same page |

## Backward-Compatibility Rejection Log (Mandatory)

An application written for the old promise of `requireRunnable` goes on working: it gets the failure from the start or the turn, a path every application has. No compatibility code.

## Concrete Examples / Shape Guidance (Mandatory When Needed)

```ts
// LC/application-launch-configuration-service.ts, after the package is valid
const issues = views.flatMap((view) => view.issues);
readiness = issues.length > 0 || views.some((view) => !view.effectiveConfiguration)
  ? { status: "HOST_REQUIREMENT_MISSING", issues }
  : { status: "RUNNABLE", issues: [] };
```

Bad shape: a flag `checkRuntimes` on the view. It keeps two meanings in one field.

## Change / Refactor Sequence

1. Codex client (REQ-005, REQ-006) with its unit tests. 2. Readiness asks the validator; the view stops asking; composition. 3. Contract, validator, guard and adapter without `cause`/`missing`. 4. Web removal and locales. 5. Documents and tests.

## Key Tradeoffs

- A person learns of a signed-out runtime at the first message, not before entering. The user chose this.
- A runtime that does not answer now takes its own time at the agent's start (Codex 120 s), while the application stays usable. Before, the same wait stood before the application.

## Risks

| Risk | Handling |
| --- | --- |
| An application that starts agents without a chat shows a start failure poorly | it gets the sentence as the start's error, as it gets every other start failure; the agents area shows failed turns |
| Exit code 127 for another reason (a broken wrapper script) | the sentence would say "isn't installed"; the log has the process's own text. Only before the process has answered anything |

## Design Walk (Mandatory)

| UC | Walk | Result |
| --- | --- | --- |
| UC-001, UC-002, UC-003 | view from disk; `RUNNABLE`; the gate and the notice read the same field | passes; saved choice invalid → `SAVED` notice, gate off, phone "isn’t set up yet"; settings missing → the configuration's reason |
| UC-004 signed out | `requireRunnable` answers; start; the turn fails; both places | measured |
| UC-004 Codex missing / ends at once | start rejects with the REQ-005 sentence whichever comes first of `error`, `close` or the first write | found by the walk: the first request can come after the end, so the remembered error is needed |
| UC-004 key missing, silent | key: turn's sentence (measured); silent: the request's time limit (measured) | passes, no change |
| UC-004 model not offered | single agent, first start: `requireCurrentSelection` refuses an AutoByteus model; Antigravity, Grok and DeepSeek Harness refuse the start; Codex and Claude fail the first message (measured). Later starts, and every start of a team member: `RUN_MODEL_NOT_OFFERED` (measured) | passes, no change; no path takes another model |
| UC-005 | nothing is kept, so the next message starts or asks anew | passes; AC-003 proves it |
| UC-006 | Save's model check stays before the write; the view after it reads the disk | passes |
| UC-007 | `prepare()` without selection reads definitions and the disk | passes |
| UC-008 | validator from `prepare()`; the same texts. An agent's start in the running standalone host is no longer checked before, as in AutoByteus | passes |
| UC-009 | untouched | passes |

Dependencies: each new edge is used by one step (DS-004; DS-003 start). Every removed file has its replacement above.

## Guidance For Implementation

- Tests that hold today's rule and change: server unit `application-launch-configuration-service.test.ts` (:207 becomes "a runtime is never asked"), `application-definition-runtime-readiness.test.ts`, `application-launch-host-capability-validator.test.ts` and `application-provider-credential-readiness-adapter.test.ts` (their `cause`/`missing` parts go), `application-current-model-selection-guard.test.ts`, `application-picked-model-save.test.ts`, `codex-app-server-client.test.ts`; e2e `application-launch-settings`, `application-import-codex-launch`, `application-setup-without-default-runtime-{startup,import}` with `application-setup-without-default-runtime-checks.ts`, `agent-runtimes-running-agents`, `application-reload-repair`; web specs of the notice, the panel (`notRunnable`), the gate, the phone Configure, the fixture `applicationSetupFixtures.ts` and the probe `application-setup-without-default-runtime-probe.mjs`.
- A test that proved a refusal before the start now proves the error after it: keep the scenario, change the expectation.
- AC-007's server test uses the scripted Codex: a single agent, whose turn is sent with the saved model and fails with the provider's words, and a team member, refused with `RUN_MODEL_NOT_OFFERED`.
- The web package's tests need the rebuilt contracts package.
- `probes/start-without-check.mts` takes the check out of the built server where it finds it; on the finished branch it runs unchanged as the "after" run.
