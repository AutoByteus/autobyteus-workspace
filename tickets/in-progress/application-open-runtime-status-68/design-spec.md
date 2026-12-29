# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-004 (SR-003 resolved architecture review ARCH-REV-001 round 1; SR-004: a good answer is kept for a day, on the user's word)
- Approved requirements baseline: SR-004, approved by the Solution Designer within the direction; the user was informed in the Solution Designer's conversation on 2026-12-29
- Behavior-defining supplements: none
- User approval of the design: Not required
- Design status: Ready
- Investigation notes: `investigation-notes.md` (this folder)
- Authorities read (2026-12-29): `references/design-principles.md`; project `DESIGN.md`; `docs/design-cases.md` (cases 1, 2, 53–60, 89–91); `GLOSSARY.md`
- Conflicts with project principles: none

Paths below are under `autobyteus-server-ts/src/` (server) or `autobyteus-web/` (web) unless said otherwise. `LC/` = `application-platform/launch-configuration/`.

## Current-State Read

One view, `ApplicationLaunchConfigurationService.getApplicationLaunchConfigurationView`, answers three questions in one field, `readiness`: is the package valid, is the saved choice valid, and can this computer run it now. The third asks the agent runtimes, once per team and member, one after another, and keeps nothing (`LC/application-launch-host-capability-validator.ts:63-200`). Every reader pays for all three:

| Reader | Needs the package and the saved choice | Needs the runtimes' answers |
| --- | --- | --- |
| Phone opening, desktop Enter | yes | no; it only shows a notice |
| Phone list | yes | for the mark, if known |
| Agent start (`requireRunnableConfiguration`) | yes | for the asked entry |
| Save, Reset, a pick (`application-launch-save-service.ts:65`) | yes | for the notice |
| Server start, install, reload in Studio (`application-definition-runtime-readiness.ts:78`) | package only | no |
| Standalone host start | yes | yes |

## Task Size And Architectural Risk (Mandatory)

- Task size: Medium
- Rationale: about 10 server files, 8 web files, one contract type, documents and tests; no new subsystem.
- Architectural risk: High
- Rationale: a shared contract field changes its meaning; a new kept state with invalidation and concurrent readers; the rule for when an agent's start is refused.
- Escalation trigger: a reader of `readiness` not listed here; a runtime whose start on an outdated good answer does not end in a clear error; a need to change `RuntimeAccounts` or the Codex client manager.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
| --- | --- | --- |
| Baseline probe (`evidence/baseline-server.json`) | 4 lists and 5 processes per read; 61 s when unanswered with a 15 s limit | separate the questions; ask once |
| `runtime-accounts.ts` `activeEnvironment`, `signInEnded`, `recordIdentity` | account in use and sign-in revision change on a switch and a sign-in | part of a kept answer's identity; no listener needed |
| `available-agent-runtimes-service.ts:155-165` | "Stateless: every read asks again"; reads usage limits; Studio only | not the holder of kept answers |
| `agent-runtime-status-service.ts` | filled only by its page or an account action; Studio only; no models | not the holder either |
| `codex-agent-runtime-strategy.ts:69` `holdClient` | one app-server for several questions | one Codex process per ask |
| `useAgentRuntimes.ts:82` | the pages follow a running check by reads every 2 s | same way here |
| `codex-sign-in-failure.ts`, `claude-session-output-events.ts:117`, `agy-agent-run-backend-factory.ts:237` | a signed-out runtime ends a turn or a start with a clear error | a good kept answer may be used at a start |
| The runtimes' own limits (table under DS-005); `claude-sdk-control-query.ts:25-29`; `ollama-provider.ts`, `lmstudio-provider.ts` | Claude's model list and the local model servers' lists have no end of their own | the reader gives these two one |
| `evidence/design-revision-checks.txt` | the server's own Claude query ends at a given deadline and its program is gone; with the rule for following reads, two silent runtimes are asked once each and `DONE` comes after the slowest | the end of a question; following reads |
| `agent-run-execution-profile.ts`, `agent-run-manager.ts:132-160` | every start of an application's agent (agent, team member at its first input, also one from a teammate, continued run) goes through the Application profile's backend factory of its runtime | the one place that sees a failed start |
| `configured-agent-execution-handle.ts:189-216` | a team member that could not start answers its input with `AGENT_RUN_ACTIVATION_FAILED`; the team's start itself starts no member | the launch service is the wrong place |
| Repository search for readers of the view | pages and tests only | the field can change with a clean cut |

## Intended Change

Split "what is saved" from "what the runtimes say". Opening reads the first. The second is kept on the node per runtime, renewed without anybody waiting, and shown beside it.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-007 and UC-010: the launch-configuration boundary, its composition, its two REST-facing readers, the agent start, the application readiness at start, the Application execution profile (it reports a failed start), and the web's setup reading, gate, notice, phone opening and phone list; the documents and the glossary.
- Derived consumers of the changed view: listed under Data Contract, each with its decision.
- Deliberately left alone: `AvailableAgentRuntimesService`, `AgentRuntimeStatusService`, normal launches (`launch-usability-check.ts`), the model catalogs, the Codex client manager and the runtimes' own limits, the Claude client, the run machinery (`AgentRunManager`, the backend factories, the Team handles), `RuntimeAccounts`, `ensure-ready`, the pickers in Configure, phone permissions (no new route).
- Follow-ups: None.

## Terminology

- **Runtime answer** (kept): what one agent runtime said when it was asked: is it there, is it signed in, which models does it offer; or, for the AutoByteus runtime, whether one model can be used.
- **Runtime problem**: a `HOST_CAPABILITY` issue, i.e. why an agent cannot start on this computer.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | tap → view (asks runtimes) → `ensure-ready` | tap → view (disk and memory) → `ensure-ready` | DS-001 |
| UC-002 | Changed | page → view (asks) → Enter | page → view → Enter on; notice follows by following reads | DS-001, DS-003 |
| UC-003 | Changed | list → one asking view per application | list → one view per application, none waits | DS-001 |
| UC-004 | Changed | `requireRunnable` → whole view | saved setup → the asked entry's runtimes: kept answer, or one ask | DS-002 |
| UC-005 | Changed | Check again → view | Check again → view with `runtimes=again` → following reads (`runtimes=follow`) until done | DS-003 |
| UC-006 | Changed | write → view (asks) | write → view | DS-001 |
| UC-007 | Changed | `prepare()` → view per application | `prepare()` → saved setup per application | DS-004 |
| UC-008 | Passing through | `prepare()` → view → host issues end the start | `prepare()` → saved setup, then asks the runtimes and waits | DS-004 |
| UC-009 | Passing through | no view read before entering | same | — |
| UC-010 | Changed | asked anew | the kept answer's account and revision no longer match → treated as unknown → asked | DS-001, DS-003 |

## Relevant Supplemental Task Artifacts

`probes/open-timing.mts` with `probes/slow-codex.mjs` (AC-001, AC-005, AC-008, AC-009): evidence and the start of the after-measurement. No approval needed.

## Task Design Health Assessment (Mandatory)

- Change posture: Performance and Behavior Change
- Current design issue found: Yes
- Structural triggers: one field with two meanings (`readiness` = "may be entered" and "can run now"), evidence: the table in Current-State Read; repeated coordination (the same questions per member), evidence: baseline counts. Response: two fields, one owner of kept answers.
- Deliberate deviations: None
- Root cause classification: Shared Structure Looseness
- Refactor needed now: Yes, inside the launch-configuration boundary only
- Evidence: Current-State Read; baseline
- Design response: DS-001 to DS-004
- Why a kept answer at all, when opening no longer needs one (`DESIGN.md`: remove unnecessary work before adding caches): the unnecessary work goes first (opening, Studio start, install, per-member repeats). What is left asks a runtime on purpose: the notice at every opening and every agent start. The user asked for these to reuse the status. Measured cost of one ask: about 1 s and one or two processes with a scripted program, 1.9 s with real Codex. Lifecycle, invalidation, concurrency, staleness and recovery are stated under DS-005.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Location: `autobyteus-application-sdk-contracts/src/execution-resources.ts`. Told to the user in plain words in the approval message.

| Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `ApplicationLaunchConfigurationView` (GET, PUT, DELETE answers) | node → pages | `readiness` (type unchanged) | whether the package and the saved choice allow a launch. In this view it holds `PACKAGE` and `HOST_OVERRIDE` issues only | configuration service | entry gate, notice, phone opening |
| same | same | `runtimeProblems: ApplicationLaunchIssue[]` (new) | the runtime problems the node knows, for the entries whose configuration is usable; scope `HOST_CAPABILITY` only. `[]` means none known, not "all good": see `runtimeCheck` | host-capability validator | notice, phone list mark |
| same | same | `runtimeCheck: "DONE" \| "RUNNING"` (new) | `RUNNING`: the node is asking a runtime now; read again. `DONE`: `runtimeProblems` is what the runtimes said | host-capability validator | setup composable |
| same | same | `slots[].issues` | the entry's own `PACKAGE` and `HOST_OVERRIDE` issues (runtime problems no longer in it) | configuration service | no page reads it (searched); tests |
| `GET …/execution-resource-configurations?runtimes=again\|follow` | page → node | query `runtimes` | none: an opening; the node asks what it has no good answer for. `follow`: the page follows a check that is running; the node asks only where it keeps nothing. `again`: ask this application's runtimes anew. Another value: 400. The answer has the same shape and never waits | setup composable, the phone's reading | REST route |
| `ApplicationLaunchConfigurationError.readiness` (409 `APPLICATION_SETUP_REQUIRED`) | node → application backend | unchanged | a refused start: `HOST_REQUIREMENT_MISSING` with the runtime problems, causes included, as today | configuration service | application backends, `application-route-error.ts` |

- Identity: a problem names its entry (`slotKey`) and agent or team (`memberAddress`), as today.
- Invariant: `INVALID_PACKAGE` or no usable entry → `runtimeProblems: []`, `runtimeCheck: "DONE"`; nothing is asked.
- Examples:

```json
{ "readiness": { "status": "RUNNABLE", "issues": [] }, "runtimeProblems": [], "runtimeCheck": "RUNNING" }
{ "readiness": { "status": "RUNNABLE", "issues": [] }, "runtimeCheck": "DONE",
  "runtimeProblems": [{ "severity": "blocking", "scope": "HOST_CAPABILITY", "code": "RUNTIME_AUTHENTICATION_UNAVAILABLE",
    "slotKey": "writers", "memberAddress": "/editor", "message": "…", "cause": { "kind": "SIGN_IN_REQUIRED", "runtimeKind": "codex_app_server" } }] }
{ "readiness": { "status": "HOST_REQUIREMENT_MISSING", "issues": [{ "scope": "HOST_OVERRIDE", "code": "SAVED_OVERRIDE_MALFORMED", "…": "…" }] },
  "runtimeProblems": [], "runtimeCheck": "DONE" }
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Served? |
| --- | --- | --- | --- |
| UC-001 | open or not | `readiness`, the configuration view | Yes |
| UC-002 | Enter; notice; first time unknown | `readiness`; `runtimeProblems`, `runtimeCheck` | Yes |
| UC-003 | mark | `readiness`, `runtimeProblems` with a `cause` | Yes |
| UC-005 | still checking, done, failed | `runtimeCheck`; the request's own failure | Yes |
| UC-002, UC-005 | the read after 2 s must not start a check for a problem already told | `runtimes=follow` | Yes |
| UC-004 | refusal | the error's `readiness` | Yes, unchanged |
| UC-010 | switched account | `runtimeProblems` empty and `RUNNING`, never the old account's | Yes |

- Checks run: the repository-wide reader search (investigation notes). Versions: desktop, web and server of different versions are a clean cut (`DESIGN.md` rule 9), so no reader tolerates a missing field.

## Persisted Data / State Transition Decision

Not Affected: kept answers are in memory; the saved overrides are read and written as before.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Cases | Attached At | Start | End | Governing Owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, 002, 003, 006, 010 | - | a page reads the setup | the application opens or shows why not | configuration service | the opening |
| DS-002 | Primary End-to-End | UC-004 | - | an application's backend asks for its entry | configuration or 409 | configuration service | the agent start |
| DS-003 | Return-Event | UC-002, 005, 006, 010 | DS-001 at the setup composable | `runtimeCheck: RUNNING` | notice up to date | setup composable | follows a check |
| DS-004 | Primary End-to-End | UC-007, 008 | - | server start, install, reload | application ready, or quarantined, or start ended | `ApplicationDefinitionRuntimeReadiness` | start asks nothing |
| DS-005 | Bounded Local | all of the above | DS-001, DS-002, DS-004 at the validator | a question | an answer kept | `ApplicationRuntimeAnswers` | the kept state |

## Primary Execution Spine(s)

- DS-001: `Page → REST route → OrchestrationHostService → ConfigurationService (saved setup) → HostCapabilityValidator.known → ApplicationRuntimeAnswers (memory) → view → gate / opening / list mark`
- DS-002: `Application backend → OrchestrationHostService → ConfigurationService.requireRunnableConfiguration (saved setup) → HostCapabilityValidator.check(asked entry) → ApplicationRuntimeAnswers → configuration or 409`
- DS-004: `start / install / reload → ApplicationDefinitionRuntimeReadiness.prepare → ConfigurationService.getSavedLaunchSetup → package issues`; standalone host only: `→ HostCapabilityValidator.check(each entry) → host issues`

## Return Or Event Spine(s)

DS-003 at the setup composable: `view (RUNNING) → 2 s → following read → runtimeProblems, runtimeCheck adopted → again until DONE, the page closes, another application is shown, or a third read in a row fails`. Every adopted view (first read, Check again, Save, Reset) starts it when it says `RUNNING`; an adopted view replaces the reads that were under way, and their late answers are dropped.

It ends by itself: a following read never starts a question for an answer that is kept, and every question ends (DS-005).

**What the person sees** (all in `useApplicationLaunchSetup`):

| Situation | Checking | Notice |
| --- | --- | --- |
| First read, or a following read without Check again | not shown | follows each read |
| Check again, or the notice's own sign-in finished (it asks the same way) | "Checking…", button off, from the press until `DONE` | the notice of before stays until `DONE`, then it is replaced or goes. So it neither returns as "still not fixed" while the node asks, nor disappears and comes back after a sign-in |
| Save or Reset during it | ends: the Save's view is the newer one | the new view's, followed quietly |
| The Check again request fails | ends | stays; "Couldn't check again" |
| A following read fails | goes on; read again after 2 s | stays; after the third failure in a row the following ends, and a check the person started says "Couldn't check again" |
| The page closes, or another application is shown | ends, timer cleared | — |

## Bounded Local / Internal Spines

DS-005 at the validator, inside `ApplicationRuntimeAnswers`: `question → same question already asked? join : ApplicationRuntimeReader.read → keep, if the account in use and its revision are still the asked ones → answer`.

Rules of the kept state:

- **Lifecycle:** created by the first question, replaced by the next answer, gone when the process ends. One per runtime kind; for the AutoByteus runtime one per model.
- **Identity:** runtime kind + account in use + its sign-in revision (`accountForRead(kind)`). `kept()` returns nothing when they differ from now. An answer that arrives after a change is given to those who waited and is not kept. (An ask whose own sign-in reading finds a new identity raises the revision once; the next read asks once more, and that answer is kept.)
- **Account file unreadable:** `accountForRead` throws. The question then has a fixed identity of its own ("account unreadable"), and its answer is "could not be read" with the accounts' own message, without asking the runtime. It is kept like any other, so the check is `DONE` and the notice shows it. Once the file can be read the identity is the account's again: nothing kept, asked.
- **Concurrency:** one question in progress per identity; later callers join it.
- **Who begins a question** (the validator's rule):

| Caller | Begins a question when | Waits |
| --- | --- | --- |
| an opening (`known`, `"opening"`): a page's first read, the phone's list, the view after a Save | nothing kept; outdated; older than a day; shows a problem for the configuration at hand; or an AutoByteus model | never |
| a following read (`known`, `"following"`) | nothing kept, e.g. after an account switch | never |
| Check again (`known`, `"again"`) | always, or joins the one in progress | never |
| a start (`check`) | as an opening | for every question it began or joined, except behind a good answer that is only older than a day |

  Only an opening, a start and Check again react to age or to a problem. So reads in a row cannot ask in a circle, with any number of runtimes, and no minimum age is needed. An AutoByteus model is asked at each opening and start because nothing outside AutoByteus is asked for a built-in one, so it stays as fresh as today.
- **Every question ends; the reader owns that.** The ends, for one runtime that never answers:

| Runtime | Is it there | Model list | Sign-in | Whose limit |
| --- | --- | --- | --- | --- |
| Codex | 3 s | 120 s per request | 120 s per request | its client |
| Claude | 3 s | **120 s** | 10 s | list: **the reader's** (the client has none); the rest: its own |
| Antigravity | 10 s + 30 s | 10 s + 30 s | 10 s + 30 s | its commands |
| Grok | 10 s per probe | 10 s per probe, then 90 s | 15 s | its commands and handshake |
| DeepSeek Harness | 10 s | 10 s, then 90 s | the vault, local | its commands and handshake |
| AutoByteus model, list loaded on demand (Ollama, LM Studio, a custom endpoint) | — | **120 s** | the vault, local | **the reader's** for the whole question (a custom endpoint ends after 15 s itself; the two local servers have no limit of their own) |

  The reader holds this as one total record, `Record<RuntimeKind, "own" | number>`, so a new runtime kind does not compile without its end. A number becomes a `ReadDeadline`: passed to `runtimeModelSelectionCatalog(kind, home, { deadline })` for Claude, raced around the question for an AutoByteus model. 120 s is Codex's limit, so these two get as long as Codex gets. The existing limits are not touched.
- **Recovery:** a failure, an ended question included, is an answer too ("could not be read", without a `cause`) and counts as a problem, so the next opening and every start ask again.
- **Failed start:** when the runtime of an application's agent could not be started, the answer of that runtime is marked outdated (`markOutdated(runtimeKind)` sets a time; an answer asked for before it counts as outdated). It is seen where the start really happens: the Application execution profile wraps its backend factories, and a rejected `prepare()` reports the runtime kind. That covers a single agent, each team member at its first input (from the application or from a teammate), and a continued run, without a change to the run machinery or to the 527-line host service.
  - Not a failed start: whatever is refused before a runtime is started (a wrong input, a missing definition or work folder, and the run's own check that its saved model is still offered; that refusal already says what is wrong, and the kept list is renewed within a day).
  - A start that was cancelled marks too. It costs one more ask.
- **Not signed in during a turn (Codex, Claude):** these two start while signed out and say it in the first turn, as the run's `ERROR` event with the code `RUNTIME_NOT_SIGNED_IN`. The profile's lifecycle observer hears every published run of an application (`runPublished`); one more source there listens to the run's events, reports the runtime kind on this code through the same function, and stops listening at `runReleased`. No text is read, only the code. Since a good answer is kept for a day, this event, not its age, is what brings the notice back.

## Spine Narratives (Mandatory)

| Spine ID | Narrative | Subjects | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | The page reads the setup. The service builds the package values and the saved choice from disk. The validator looks up the kept answers, turns them into problems for these agents, starts what must be asked again without waiting, and says whether something is being asked. The page decides on `readiness` alone. | saved setup, runtime answer | configuration service | notice texts |
| DS-002 | A backend asks for an entry. The saved setup must be valid (for all entries, as today). Then only this entry's runtimes count: good kept answers are used, the others are asked together, once each. Problems refuse the start with today's error. | entry, runtime answer | configuration service | — |
| DS-003 | While the node asks, the page reads again every 2 s, says that it only follows, and changes only the notice. Drafts, saved views and Enter are not touched by it. | setup page | composable | — |
| DS-004 | The start checks definitions and package values. The standalone host has no setup page, so it also asks its one application's runtimes and waits, as today. | application | readiness | — |

## Spine Actors / Main-Line Nodes

REST route, `ApplicationOrchestrationHostService`, `ApplicationLaunchConfigurationService`, `ApplicationLaunchHostCapabilityValidator`, `ApplicationRuntimeAnswers`, `useApplicationLaunchSetup`, `useMobileApplicationOpening`.

## Ownership Map

```text
ApplicationLaunchConfigurationService (LC/application-launch-configuration-service.ts; existing, modified)
- Decides: Now: readiness of package, saved choice and computer. After: readiness of package and saved choice;
  for a start, whether the asked entry may start
- Holds or writes: the saved overrides (through the override store)
- Creates: the view; ApplicationLaunchConfigurationError
- Starts: none
- Publishes to: none
- Used by: DS-001, DS-002, DS-004
- Does not own: what a runtime said, or when it is asked (validator, answers)

ApplicationLaunchHostCapabilityValidator (LC/application-launch-host-capability-validator.ts; existing, modified)
- Decides: which questions a configuration needs; which problems an answer means for each team and agent;
  Now: asks one by one. After: who begins a question, and who waits (the table in DS-005)
- Holds or writes: none
- Creates: HOST_CAPABILITY issues (hostCapabilityIssue, unchanged)
- Starts: questions, through ApplicationRuntimeAnswers
- Publishes to: none
- Used by: DS-001 and DS-003 (known), DS-002 and DS-004 standalone (check)
- Does not own: the kept answers; how a runtime is asked

ApplicationRuntimeAnswers (LC/application-runtime-answers.ts; planned)
- Decides: whether a kept answer still belongs to the account in use and its sign-in (or to an unreadable account file)
- Holds or writes: the kept answers, the questions in progress, the outdated marks (memory)
- Creates: none
- Starts: ApplicationRuntimeReader.read, once per identity at a time
- Publishes to: none
- Used by: DS-005; the Application execution profile, as a function (markOutdated after a failed start)
- Does not own: what an answer means for an agent; ages (validator)

ApplicationRuntimeReader (LC/application-runtime-reader.ts; planned)
- Decides: the order of one runtime's questions: is it there; then its models and its sign-in together, on one held
  client; for an AutoByteus model: current selection, model, provider key. And the end of every question (DS-005):
  a runtime's own limit where it has one, its own 120 s where it has none
- The folder: hold, model list and sign-in all use the home folder, as available-agent-runtimes-service.ts does. The
  list's default would be the server's folder, and the Codex client manager keeps one process per folder and account
- Holds or writes: none
- Creates: one ApplicationRuntimeAnswer; never throws, a failure is part of the answer
- Starts: the existing readers (availability, model catalog, credential adapter, current-model policy)
- Publishes to: none
- Used by: DS-005
- Does not own: sign-in and model reading themselves (AgentRuntimeSignInReader, ModelCatalogService)

ApplicationProviderCredentialReadinessAdapter (LC/…-adapter.ts; existing, modified)
- Decides: which credential a runtime or model needs, and its reading as configured or missing
- Now: Codex per work folder, with cache keys. After: every signed-in runtime by its kind, read from the home folder; no keys
- Holds, creates, starts, publishes: none
- Used by: ApplicationRuntimeReader

buildApplicationExecutionProfile (application-platform/execution/application-execution-profile-builder.ts; existing, modified)
- Decides: the rules an application's runs run with; After: also that a start its runtime rejected is reported
- Starts: calls `onStartFailed(runtimeKind)`, then rejects as before
- Used by: every start of an application's agent
- Does not own: what follows from it (answers)

ApplicationDefinitionRuntimeReadiness (application-platform/runtime/…; existing, modified)
- Decides: which application is ready. Now: from the view. After: from the saved setup; asks runtimes in selected mode only
- Used by: DS-004

useApplicationLaunchSetup (web composables/; existing, modified)
- Decides: when the page reads again and with which `runtimes` value; how long "Checking…" lasts (DS-003); drafts and
  saves as today
- Holds: the views, runtimeProblems, runtimeCheck, the timer (cleared with its scope)
- Used by: desktop panel, Configure, phone Configure

savedSetupAllowsEntry (web utils/application/applicationSetupGate.ts; planned function)
- Decides: whether what is saved lets the application be entered: `readiness` is RUNNABLE and the application's own
  configuration has been read and is complete
- Used by: the entry gate, as its last step, and the notice's callers, who pass the result on as `canBeEntered`
- Does not own: drafts, saves in progress (the gate); texts (the notice)
```

## Thin Entry Facades / Public Wrappers

`ApplicationOrchestrationHostService.getApplicationLaunchConfigurationView(applicationId, options)`: waits for the platform's start and checks that the application is active; passes the option on. The REST route turns the query into the option. Neither owns a rule.

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Risk If On The Main Line |
| --- | --- | --- | --- | --- |
| Notice model (`applicationLaunchReadinessNotice.ts`) | DS-001, DS-003 | pages | groups issues into problems, fixes and texts; takes `canBeEntered` for title and effect | pages would word issues themselves |
| Asking a runtime | DS-005 | answers | one ask | the opening would wait again |

**Notice and gate, without a loop.** `savedSetupAllowsEntry` reads only the two saved views, neither the notice nor the drafts. Order: `savedSetupAllowsEntry → notice (title, effect, entryReason) → gate (reason under Enter)`. The gate still takes `notRunnableReason` from the notice, which is set only when `readiness` itself is not RUNNABLE.

| What is saved | Title and effect | Under Enter |
| --- | --- | --- |
| can be entered, runtime problem | "{app}'s agents can't start yet"; "You can enter {app} …" | Enter is on |
| a required setting missing, runtime problem | today's title and effect | the missing setting, as today |
| package or saved choice invalid | today's | today's |
| the application's own configuration not read yet | a runtime problem waits for it, so the title does not change after a moment | "waiting", as today |
| its reading failed | today's | the error, as today |

Unsaved changes do not change title or effect: they speak of what is saved. While there are some, Enter is off with its own reason under it ("Save or reset…"), as today; so choosing another model in the notice's fix does not make the notice say that the application cannot run. The desktop panel, Configure and the phone's Configure all get it from `useApplicationLaunchSetup`; the phone's opening and list from `buildApplicationLaunchReadinessReading`, with the same function.

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Existing Holders | Decision | Why |
| --- | --- | --- | --- | --- |
| Kept runtime status | `runtime-management`, `available-agent-runtimes`, `llm-management`, `application-platform` for status, reading, catalog, cache | `AgentRuntimeStatusService` (page rows), `AvailableAgentRuntimesService` (stateless), `DynamicModelSourceLifecycle` (AutoByteus's discovered providers) | Create New | the first is filled by its page and lacks models; the second promises fresh answers to its callers and also reads usage limits from the vendor; neither exists in the standalone host, which needs the same answers. A cache inside `ModelCatalogService` would change every other reader (pickers, launches) |
| Sign-in | same | `AgentRuntimeSignInReader` | Reuse | — |
| One Codex process for several questions | `holdClient` | strategies | Reuse | — |
| Account in use, revision | `accountForRead` | `RuntimeAccounts` | Reuse | — |
| The end of a question | `runtime-management/read-deadline.ts`; the clients' own limits | `ReadDeadline`, `raceDeadline`; the model catalog and the Claude client take it already | Reuse | nothing changes in the clients |
| Seeing a failed start | `AgentRunLifecycleObserver`, the Team handles, the application's input path, the profile's backend factories | the observer hears published and released runs only; the handles and the lifecycle service are shared by all runs | Extend the Application profile | every start passes it with its runtime kind, and normal runs are not touched |
| Follow a running check in a page | `useAgentRuntimes.ts` | its own timer | Reuse the way (`BUSY_POLL_MS`, 2 s) | its reads are another subject |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Action |
| --- | --- | --- | --- | --- |
| What a runtime said, kept | `ApplicationRuntimeAnswer(s)` | Yes | new | `GLOSSARY.md`, under Applications: "Runtime answer (of an application's agents)" |
| Why an agent cannot start | `runtimeProblems` | Yes | the notice already says "problems" | — |
| Package and saved choice | saved setup: `getSavedLaunchSetup` | Yes | the phone already says "saved setup" | — |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "is this runtime signed in" | `AgentRuntimeSignInReader` asks; status rows keep it for Settings; answers keep it for applications | Separate owners | Settings shows every account and what its page found at its own check; applications need the account in use plus models, also without that page and in the standalone host. A change to Settings' check (e.g. all accounts, versions) touches only the first | none |
| 1 | "is this model offered" | catalogs ask; answers keep | One owner each | asking and keeping are different jobs | none |
| 1 | when to ask again | validator | One owner | the answers only say age, mark and identity | the rule is not repeated in answers, service or web |
| 1 | "may it be entered" | `savedSetupAllowsEntry` (all that is saved); the gate (adds drafts and saves in progress) | One owner per question | the notice speaks of what is saved, the gate of this moment; the gate uses the function, so the two cannot differ about the saved part | the check of the configuration and of `readiness` moves from the gate's last two steps into the function; their reasons stay |
| 1 | the end of a question | the reader; the runtimes' clients for their own requests | One owner | the reader says for each kind who ends it | none |
| 1 | the wording of issues | validator (server text), notice (page text) | Separate owners | as today | none |
| 2 | nothing new | — | — | — | — |

## Ownership Boundaries

`ApplicationLaunchConfigurationService` is the one entrance for pages and backends. `ApplicationRuntimeAnswers` is internal to launch configuration, except `markOutdated`.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| Configuration service | validator, saved setup | host service, save service, readiness | asking a runtime for an application's launch elsewhere | extend the service |
| Validator | answers, reader | configuration service | the service reading answers itself | extend `known` / `check` |

## Dependency Rules

| From | To | Used By | |
| --- | --- | --- | --- |
| configuration service | validator | DS-001, DS-002 | Allowed (exists) |
| validator | `application-runtime-answers.ts` | DS-005 | Allowed |
| validator | current-model policy (`normalizeRuntimeKind`) | DS-005 | Allowed (exists) |
| `application-runtime-answers.ts` | `application-runtime-reader.ts` | DS-005 | Allowed |
| `application-runtime-answers.ts` | `runtime-management/agent-runtimes/runtime-read-account.ts` | identity | Allowed |
| `application-runtime-reader.ts` | `read-deadline`, `runtime-availability-service`, `model-catalog-service`, credential adapter, current-model policy, `agent-runtime-strategy` (type), the three runtimes' diagnostic mappers, `run-model-selection-refusal` | one ask | Allowed (the validator's imports today, moved) |
| `create-application-runtime-answers.ts` | answers, reader, credential adapter, current-model policy, strategies, sign-in reader | builds them once | Allowed; the composition's imports today, moved |
| `build-application-platform-runtime.ts` | `create-application-runtime-answers.ts` | the answers exist before the execution scope and the orchestration services | Allowed |
| `create-application-orchestration-services.ts` | answers (type) | the validator | Allowed |
| `application-execution-profile-builder.ts` | launch configuration | — | Forbidden: it gets a function `onStartFailed` |
| `application-runtime-reader.ts` | validator | — | Forbidden (back edge) |
| any launch-configuration file | `available-agent-runtimes`, `agent-runtime-status-service` | — | Forbidden |

The execution scope is built before the orchestration services, and both need the answers. So `build-application-platform-runtime.ts` builds them first, through `createApplicationRuntimeAnswers`, and passes `markOutdated` to the scope's profile and the answers with the current-model policy to the orchestration services. The strategies and the sign-in reader move there with them; the same strategies serve the reader's `holdClient`. No new singleton.

`pnpm check:module-cycles` was run again for this revision with stub files that hold these imports: no new reciprocal folder pair (exit 0), one finding. The two new files join the server's existing cyclic group of 451 files. Disposition: accepted; they take over imports of the validator, which is in that group already, and add no edge that closes a new cycle. Taking the group apart is not this ticket.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `getSavedLaunchSetup(applicationId)` → `{ slots, readiness, defaultWorkspaceRootPath }` | saved setup | package and saved choice; asks nothing | application ID | used by the view, the start, `prepare`, `savePick` |
| `getApplicationLaunchConfigurationView(applicationId, reading: "opening" \| "following" \| "again" = "opening")` | the pages' view | saved setup + `known()`; never waits for a runtime | application ID | |
| `requireRunnableConfiguration(applicationId, slotKey)` | one entry's start | as DS-002 | application ID + slot key | signature unchanged |
| `checkRuntimeProblems(applicationId)` | one application | waits; every entry | application ID | standalone start only |
| validator `known(configurations, reading)` → `{ problems, checking }`, `check(configurations)` → problems | effective configurations | see DS-005 | | |
| answers `kept(question)`, `ask(question)`, `isAsking(question)`, `markOutdated(runtimeKind)` | one question | see DS-005 | `{ runtimeKind }` or `{ runtimeKind: autobyteus, llmModelIdentifier }` | |
| reader `read(question, account \| null)` | one question | see Ownership Map; `null`: the account file cannot be read | same | |
| profile input `onStartFailed(runtimeKind)` | one failed start | DS-005 | runtime kind | must not throw |

## Interface Boundary Check

All singular with explicit identity; ambiguity risk Low. A question is a discriminated type, so an AutoByteus question cannot lack its model.

## Subsystem / Capability-Area Allocation

| Area | Owns | Decision |
| --- | --- | --- |
| `application-platform/launch-configuration` | saved setup, runtime answers, problems | Extend |
| `application-orchestration/services` | start, save, REST-facing host | Extend |
| web `utils/application`, `composables` | gate, notice, following a check | Extend |

## Draft And Final File Responsibility Mapping

One pass was enough: two new files of behavior, because keeping (state, concurrency, identity) and asking (order of a runtime's questions, error wording) change for different reasons, and the validator would pass 400 lines with both. The table below is final.

## Reusable Owned Structures Check

`ApplicationRuntimeQuestion` and `ApplicationRuntimeAnswer` are used by reader, answers and validator. They are declared in `application-runtime-reader.ts`, the lowest of the three (design case 60).

```ts
type ApplicationRuntimeQuestion =
  | Readonly<{ kind: "runtime"; runtimeKind: AgentRuntimeKind }>          // every runtime but AutoByteus
  | Readonly<{ kind: "autobyteus_model"; llmModelIdentifier: string }>;

type ApplicationRuntimeAnswer =
  | Readonly<{ kind: "runtime"; availability: RuntimeAvailability;
      /** Both null when the runtime is not available. */
      signIn: ApplicationProviderCredentialReadiness | null;
      models: Readonly<{ state: "read"; catalog: RuntimeModelSelectionCatalog }>
            | Readonly<{ state: "unreadable"; message: string }> | null }>
  /** `problem` null: this model can be used now. */
  | Readonly<{ kind: "autobyteus_model"; problem: Pick<ApplicationLaunchIssue, "code" | "message" | "cause"> | null }>;
```

## Shared Structure Tightness Check

One meaning per field; no attribute repeats another. `models: null` is only "not asked, because the runtime is not available"; an unreadable list says so (design cases 80 and 82).

## Applied Patterns

Single-flight with a kept last answer, in `ApplicationRuntimeAnswers`. It serves the pages and the start.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility | Notes |
| --- | --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/execution-resources.ts` | Modify | the two new view fields, their comments, and `readiness`'s in the view | its `dist` is build output, not committed |
| `LC/application-runtime-reader.ts` | Add | one ask and its end; question and answer types | Must not keep anything |
| `LC/application-runtime-answers.ts` | Add | kept answers | Must not judge problems or ages |
| `LC/application-launch-host-capability-validator.ts` | Modify | questions of a configuration, problems of an answer, who begins a question, `known`, `check`; `hostCapabilityIssue` stays | the asking moves out |
| `LC/application-provider-credential-readiness-adapter.ts` | Modify | Codex joins `runtime_sign_in`, read from the home folder; `codex_workspace` and `getAuthorityCacheKey` go | |
| `LC/application-launch-configuration-service.ts` | Modify | `getSavedLaunchSetup`; view = saved setup + `known`; start = saved setup + `check`; `checkRuntimeProblems` | |
| `application-platform/runtime/application-definition-runtime-readiness.ts` | Modify | `getSavedLaunchSetup`; in selected mode also `checkRuntimeProblems` | |
| `application-platform/runtime/create-application-runtime-answers.ts` | Add | builds the current-model policy, reader and answers | composition only |
| `application-platform/runtime/build-application-platform-runtime.ts` | Modify | calls it before the scope; passes the results on | 418 lines today |
| `application-platform/runtime/create-application-orchestration-services.ts` | Modify | takes answers and policy; builds the validator with them | gets shorter |
| `application-platform/execution/application-execution-profile-builder.ts`, `application-execution-scope-contracts.ts` (its build input) | Modify | `onStartFailed`: the wrapped backend factories, and the lifecycle source for `RUNTIME_NOT_SIGNED_IN` | |
| `application-orchestration/services/application-orchestration-host-service.ts` | Modify | passes `reading` on, on the lines that exist | 527 lines today: must not grow |
| `application-orchestration/services/application-launch-save-service.ts` | Modify | `savePick` reads `getSavedLaunchSetup` | |
| `api/rest/application-execution-resources.ts` | Modify | query `runtimes` → `reading`; another value 400 | |
| `composables/useApplicationLaunchSetup.ts` | Modify | `runtimeProblems`, `runtimeCheck`, the following reads, Check again and `checking` (DS-003), `canBeEntered` for the notice | |
| `utils/application/applicationLaunchReadinessNotice.ts` | Modify | issues from `readiness` and `runtimeProblems`; input `canBeEntered` chooses title and effect; `entryReason` is `null` when `readiness` is RUNNABLE | |
| `utils/application/applicationLaunchReadiness.ts` | Modify | the reading adds `agentsCannotStart` (a runtime problem with a `cause`); passes `canBeEntered` | |
| `components/mobile/applications/MobileApplicationsScreen.vue` | Modify | mark = not enterable, or `agentsCannotStart` | |
| `utils/application/applicationSetupGate.ts` | Modify | `savedSetupAllowsEntry`, used by the gate's last step; the gate's results stay | |
| `composables/mobile/useMobileApplicationOpening.ts`, `ApplicationShell.vue`, `ApplicationLaunchSetupPanel.vue`, `MobileApplicationConfigure.vue`, `MobileApplicationRow.vue`, `ApplicationLaunchReadinessNotice.vue` | Keep | they follow `readiness` and the notice; comments that say "can run" where "can be entered" is meant are corrected | |
| `localization/messages/{en,zh-CN}/applications.ts` | Modify | two texts | |
| `LC/application-current-model-selection-{policy,guard}.ts`, `api/security/phone-permissions.ts` | Keep | Save's check; no new route | |
| Tests and fixtures: `autobyteus-web/test-support/applicationSetupFixtures.ts`, the server and web tests listed under Guidance | Modify | the new contract | |
| `autobyteus-server-ts/docs/modules/application_orchestration.md`, `agent_runtimes.md` ("Application Launch Readiness"), `autobyteus-web/docs/applications.md`, `GLOSSARY.md`, `docs/design-cases.md` | Modify | the new behavior; the case is written with this design | |

## Folder Boundary Check

`launch-configuration` stays one folder: domain control with its off-spine readers, as today. Risk Low.

## Derived Layering

pages → REST → host service → configuration service → validator → answers → reader → existing runtime readers.

## Legacy Removal Policy (Mandatory)

- Obsolete: the asking inside the validator, per-call credential map, Codex's per-folder sign-in, authority cache keys.
- Compatibility kept: None.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| Asking loop and `credentialByAuthority` in the validator | asked per member | reader and answers |
| `codex_workspace` authority, `getAuthorityCacheKey` | one sign-in per runtime; the answers are the only keeping | `runtime_sign_in` |
| `evaluateApplicationReadiness` | Dead: no caller in the repository | — |
| `hostIssues` from `readiness` in `prepare()` for Studio | never used there | selected mode asks explicitly |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision | Replacement |
| --- | --- | --- |
| Keep runtime problems in `readiness` too | Rejected | one field, one meaning; all readers change in this ticket |
| Pages accept a view without the new fields (older node) | Rejected | rule 9 |

## Concrete Examples / Shape Guidance

```ts
// validator: the one rule for beginning a question
const mustAsk = (kept: KeptAnswer | null, reading: "opening" | "following" | "again", hasProblem: boolean): boolean =>
  !kept || reading === "again"
  || (reading === "opening" && (kept.outdated || hasProblem || kept.question.kind === "autobyteus_model"
    || Date.now() - kept.answeredAt > GOOD_ANSWER_MS)); // a day

known(configurations, reading) {
  const questions = this.questionsOf(configurations);              // one per runtime, one per AutoByteus model
  for (const q of questions) if (mustAsk(...)) void this.answers.ask(q);   // joins one in progress; never rejects
  return { problems: this.problemsOf(configurations, (q) => this.answers.kept(q)),
    checking: questions.some((q) => this.answers.isAsking(q)) };
}

// reader: who ends a model question of this kind
const MODEL_READ_END: Readonly<Record<RuntimeKind, "own" | number>> = {
  codex_app_server: "own", antigravity_cli: "own", grok_build: "own", deepseek_harness: "own",
  claude_agent_sdk: 120_000, autobyteus: 120_000,
};

// execution profile: the one place every start of an application's agent passes
const reportingFailedStarts = (kind: RuntimeKind, factory: AgentRunBackendFactory, onStartFailed): AgentRunBackendFactory => ({
  beginPreparation: (request) => {
    const preparation = factory.beginPreparation(request);
    return { ...preparation, prepare: () => preparation.prepare().catch((error) => { onStartFailed(kind); throw error; }) };
  },
});
```

Order of an answer's problems for one agent: runtime not registered; signed out (from the availability, then from the sign-in); not available; key missing; list unreadable; model not offered; no work folder; sign-in could not be read. Texts, codes and causes stay those of today. The sign-in now comes before the list, as in the normal launches' rule: a signed-out runtime with an unreadable list is reported as signed out.

| Avoided Shape | Why |
| --- | --- |
| A page request that waits for the runtime | about six connections per server in a browser: waiting reads of several applications would block the opening |
| `readiness: "UNKNOWN"` | three values would be read as two; the two questions stay two fields |
| A timer on the server that asks runtimes while nobody uses an application | work nobody needs |

## Change / Refactor Sequence

1. Contract type. 2. Reader, answers, validator, adapter with their unit tests. 3. Composition (`createApplicationRuntimeAnswers`), execution profile, configuration service, readiness, save, REST.  4. Web composable, notice, reading, list, texts. 5. Tests, documents, glossary. No temporary seams.

## Key Tradeoffs

- A good kept answer is used at a start: faster and as the user asked, but a sign-out done in a terminal is noticed only when an agent says so (DEC-005).
- A model that the runtime stops offering is missing from the notice for up to a day. A start with it is refused by the run's own check, which names it.
- After AutoByteus starts, the first list on the phone may show no mark and the first page shows its notice a moment later, because nothing is known yet.
- A Claude, Ollama or LM Studio that needs more than 120 s for its model list is now told as "could not be read"; today it was waited for without end.
- While a check the person started runs, the notice shows the state of before, marked "Checking…". With one silent runtime among several, a problem already fixed stays in it until the slowest has ended; entering and starting agents do not wait for it.
- Codex's sign-in is read in the home folder, no longer in the application's work folder (the requirements' rejected scenario).

## Risks

| Risk | Handling |
| --- | --- |
| A reader of `readiness` overlooked | the reader search; type check of all packages; `runtimeProblems` is required in the type |
| Following reads never end | they begin no question for a kept answer, and every question ends; simulated for two and three silent runtimes (`evidence/design-revision-checks.txt`); tests |
| A new runtime kind without a limit | the total record in the reader does not compile without it |
| Something else that starts an agent past the profile | every backend factory of the profile is wrapped in one place; test over all runtime kinds |
| A late answer of the former account is kept | identity checked again when keeping; test |

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001 first opening after a start of AutoByteus, runtime silent | Pass | nothing kept → asked in the background; `readiness` RUNNABLE → opens |
| UC-001 the list first, then a tap, several applications, runtime silent | Fixed | a first version had a waiting read for the list and the notice; it would have used up the browser's connections. Now no page request waits |
| UC-002 page open, the runtime fails after 120 s | Fixed (AR-002) | the following reads begin nothing; `DONE` with the problem after 120 s, one ask |
| UC-002, UC-005 two runtimes with a problem, one or both silent | Fixed (AR-002) | the first version asked the finished one again while the other ran: 15 minutes until `DONE`. Now one ask each, `DONE` with the slowest |
| UC-002 a required setting missing and the runtime signed out | Fixed (AR-003) | today's title and effect, and the missing setting under Enter; with the setting saved, the title changes to "agents can't start yet" and Enter is on |
| UC-002 the person chooses another model in the fix, not saved yet | Pass (AR-003) | title and effect stay; Enter is off with "Save or reset…" |
| UC-002 unsaved changes while the check finishes | Pass | the following reads change only the notice |
| UC-002 Save during a running check | Pass | a read that started before another view was adopted is dropped; the Save's view has its own `runtimeCheck` |
| UC-003 mark | Pass | only a problem with a `cause`: "could not be read" marks nothing |
| UC-004 good answer | Pass | no wait; older than a day: asked behind |
| UC-004 kept: signed out; signed in meanwhile in a terminal | Pass | a problem is asked again before refusing |
| UC-004 kept: good; signed out meanwhile in a terminal | Pass | Antigravity, Grok: the start is refused; Codex, Claude: the first turn says "not signed in". Both mark the answer, also for a team member at its first input (AR-004); the next opening shows the notice, the next start asks |
| UC-001 signed in weeks ago, opened many times a day | Pass (SR-004) | at most one ask a day per runtime, and nobody waits for it |
| UC-004 a team: the application starts it, sends the first input, the member's runtime refuses | Fixed (AR-004) | the team's start starts no member, so a mark there never came; the profile's factory sees the member's start |
| UC-004 a member started by a teammate's message, its runtime refuses | Pass | same place |
| UC-004 a continued run whose runtime refuses | Pass | same place |
| UC-004 a model chosen that the kept list does not have | Pass | a problem → asked again |
| UC-004 runtime silent (Codex) | Pass | refused after its own 120 s, one ask instead of one per agent |
| UC-004 Claude, or a local model server, silent | Fixed (AR-001) | without an end, every later start would have joined the same question for ever. The reader ends it after 120 s: this start is refused with "could not be read", the next start asks anew, and works when the runtime answers again |
| UC-004 application with two entries, the other's runtime signed out | Pass | only the asked entry counts (REQ-006); the saved setup is still judged for all |
| UC-005 key saved in Settings, Check again | Pass | AutoByteus models and problems are asked anew; unsaved changes stay |
| UC-005 Check again with a slow runtime | Fixed (AR-005) | "Checking…" until `DONE`, not only for the request's few milliseconds |
| UC-005 signed in with the notice's button | Fixed (AR-005) | the revision changed → another identity → asked, not joined to the old question. The notice stays, "Checking…", and goes or changes with the answer; before, it would have vanished and could have come back |
| UC-005 the connection is lost during a check | Fixed (AR-005) | three failed reads, then "Couldn't check again" |
| UC-005 the request itself fails | Pass | "Couldn't check again", as today |
| UC-006 Save while a check the person started runs | Pass | the Save's view is adopted, "Checking…" ends, and its own check is followed quietly |
| UC-006 Save with another model on a known runtime | Pass | judged from the kept list at once |
| UC-006 pick in a chat | Pass | the pick reads the saved setup; its write's view may ask behind |
| UC-007 | Pass | saved setup only |
| UC-008 | Pass | `checkRuntimeProblems` waits; problems and invalid saved choices end the start |
| UC-010 switch to a signed-out account | Pass | the switch itself is refused by Settings; an account signed out later shows after the next ask |
| UC-010 account file unreadable | Fixed (AR-002) | kept under its own identity: `DONE` with "could not be read"; the opening does not fail. Before, nothing was kept and the page asked for ever |
| Relayed node | Pass | `accountForRead` gives its fixed identity; the sign-in reader answers from the relay |
| Codex: hold, list and sign-in | Fixed (AR-006) | all in the home folder: one process |
| Server stops during a question | Pass | the answer is dropped with the process; `ask` never rejects |
| Overlap check, dependencies, inventory, removals | Pass | the import check was run with stubs (Dependency Rules) |

## Guidance For Implementation

- Reproduction to start from: `probes/open-timing.mts` (command in the investigation notes). After the change its setup reads must ask nothing they wait for: the silent-runtime rows drop from 61 s to well under 1 s, and the model lists are asked once for both applications. The probe reads `readiness`; let it also print `runtimeProblems` and `runtimeCheck`.
- Tests that hold today's rule and change with it: server `application-launch-host-capability-validator`, `application-launch-configuration-service`, `application-provider-credential-readiness-adapter`, `application-definition-runtime-readiness`, `application-execution-profile-builder`, `application-launch-save-service`, `application-picked-model-save`, `application-backends-execution-resource-configurations` (unit); `application-launch-settings` (LS-06), `application-import-codex-launch`, `application-setup-without-default-runtime-checks`, `application-account-switch` (e2e); web `useApplicationLaunchSetup`, `ApplicationLaunchSetupPanel*`, `ApplicationLaunchReadinessNotice`, `applicationLaunchReadinessNotice`, `applicationSetupGate`, `MobileApplicationHost`, `MobileApplicationsScreen`, and the phone cases 781 and 986. An e2e test that expects a runtime problem reads with `runtimes=follow` until `runtimeCheck` is `DONE`.
- New tests, server: the DS-005 rules (join, identity, late answer, outdated mark, a day with a fake clock); each row of "who begins a question"; `known` returns while a question is open; counts of AC-005 and AC-008; two runtimes with a problem, read as the page does: one ask each, then `DONE`; an unreadable account file: `DONE` with the problem.
- New test for AR-001: a scripted `claude` that never answers (as in `probes/silent-claude-with-end.mjs`), the reader's limit shortened through its constructor: the first start is refused, no program is left, the next start asks anew and goes on once it answers. The same for a local model server that accepts and does not answer.
- New test for AR-004: a team whose member's runtime refuses to start at the first input, and a single agent: after each, the next reading asks that runtime again. One test wraps every runtime kind of the profile. And a turn that ends with `RUNTIME_NOT_SIGNED_IN`: the next opening asks and shows the notice; another error of a turn asks nothing.
- New tests, web: the table "What the person sees" (`checking` until `DONE`; the notice stays through a sign-in; Save ends it; three failed reads; stops with the scope; drafts kept), and the table "Notice and gate", first of all a missing required setting together with a signed-out runtime, on the desktop and the phone.
- `ask` must not reject: every reader error becomes part of the answer; map model-list errors exactly as the validator does today, so no raw vendor text gets out.
- `spawnSync` in the availability check blocks the server for its duration, as today; it now runs once per ask.
- Nothing of private applications in tests or documents; the scripted programs and the probe packages are enough.
