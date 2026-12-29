# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-002
- Approved requirements baseline: SR-001, approved by the Solution Designer within the direction; the user was informed in the Solution Designer's conversation on 2026-12-29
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
| `useAgentRuntimes.ts:82` | the pages follow a running check by short reads every 2 s | same way here |
| `codex-sign-in-failure.ts`, `claude-session-output-events.ts:117`, `agy-agent-run-backend-factory.ts:237` | a signed-out runtime ends a turn or a start with a clear error | a good kept answer may be used at a start |
| Repository search for readers of the view | pages and tests only | the field can change with a clean cut |

## Intended Change

Split "what is saved" from "what the runtimes say". Opening reads the first. The second is kept on the node per runtime, renewed without anybody waiting, and shown beside it.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-007 and UC-010: the launch-configuration boundary, its composition, its two REST-facing readers, the agent start, the application readiness at start, and the web's setup reading, gate, notice, phone opening and phone list; the documents and the glossary.
- Derived consumers of the changed view: listed under Data Contract, each with its decision.
- Deliberately left alone: `AvailableAgentRuntimesService`, `AgentRuntimeStatusService`, normal launches (`launch-usability-check.ts`), the model catalogs, the Codex client manager and the runtimes' own limits, `RuntimeAccounts`, `ensure-ready`, the pickers in Configure, phone permissions (no new route).
- Follow-ups: None.

## Terminology

- **Runtime answer** (kept): what one agent runtime said when it was asked: is it there, is it signed in, which models does it offer; or, for the AutoByteus runtime, whether one model can be used.
- **Runtime problem**: a `HOST_CAPABILITY` issue, i.e. why an agent cannot start on this computer.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | tap → view (asks runtimes) → `ensure-ready` | tap → view (disk and memory) → `ensure-ready` | DS-001 |
| UC-002 | Changed | page → view (asks) → Enter | page → view → Enter on; notice follows by short reads | DS-001, DS-003 |
| UC-003 | Changed | list → one asking view per application | list → one view per application, none waits | DS-001 |
| UC-004 | Changed | `requireRunnable` → whole view | saved setup → the asked entry's runtimes: kept answer, or one ask | DS-002 |
| UC-005 | Changed | Check again → view | Check again → view with `runtimes=again` → short reads until done | DS-003 |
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
| `GET …/execution-resource-configurations?runtimes=again` | page → node | query `runtimes` | `again`: ask this application's runtimes anew. Any other value or none: the plain read. The answer has the same shape and never waits | setup composable (Check again) | REST route |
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
| DS-003 | Return-Event | UC-002, 005, 010 | DS-001 at the setup composable | `runtimeCheck: RUNNING` | notice up to date | setup composable | follows a check |
| DS-004 | Primary End-to-End | UC-007, 008 | - | server start, install, reload | application ready, or quarantined, or start ended | `ApplicationDefinitionRuntimeReadiness` | start asks nothing |
| DS-005 | Bounded Local | all of the above | DS-001, DS-002, DS-004 at the validator | a question | an answer kept | `ApplicationRuntimeAnswers` | the kept state |

## Primary Execution Spine(s)

- DS-001: `Page → REST route → OrchestrationHostService → ConfigurationService (saved setup) → HostCapabilityValidator.known → ApplicationRuntimeAnswers (memory) → view → gate / opening / list mark`
- DS-002: `Application backend → OrchestrationHostService → ConfigurationService.requireRunnableConfiguration (saved setup) → HostCapabilityValidator.check(asked entry) → ApplicationRuntimeAnswers → configuration or 409`
- DS-004: `start / install / reload → ApplicationDefinitionRuntimeReadiness.prepare → ConfigurationService.getSavedLaunchSetup → package issues`; standalone host only: `→ HostCapabilityValidator.check(each entry) → host issues`

## Return Or Event Spine(s)

DS-003 at the setup composable: `view (RUNNING) → 2 s → plain read → runtimeProblems, runtimeCheck adopted → again until DONE, the page closes, or another view is adopted`.

## Bounded Local / Internal Spines

DS-005 at the validator, inside `ApplicationRuntimeAnswers`: `question → same question already asked? join : ApplicationRuntimeReader.read → keep, if the account in use and its revision are still the asked ones → answer`.

Rules of the kept state:

- **Lifecycle:** created by the first question, replaced by the next answer, gone when the process ends. One per runtime kind; for the AutoByteus runtime one per model.
- **Identity:** runtime kind + account in use + its sign-in revision (`accountForRead(kind)`). `kept()` returns nothing when they differ from now. An answer that arrives after a change is given to those who waited and is not kept.
- **Concurrency:** one question in progress per identity; later callers join it.
- **When to ask again** (the validator's rule, one function `needsAsking(kept, hasProblem)`): nothing kept; marked outdated; older than 5 minutes; or older than 10 seconds when it shows a problem for the configuration at hand or is an AutoByteus model's. The 10 seconds only keep a page's short reads from asking in a circle.
- **Who waits:** `known()` never. `check()` waits only for questions without a kept answer, marked outdated, with a problem, or of an AutoByteus model (nothing outside AutoByteus is asked for a built-in model, so it stays as fresh as today).
- **Recovery:** a failure is an answer too ("could not be read") and counts as a problem, so the next opening and every start ask again.
- **Failed start:** `markOutdated(kinds)` sets a time; an answer asked for before that time counts as outdated.

## Spine Narratives (Mandatory)

| Spine ID | Narrative | Subjects | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | The page reads the setup. The service builds the package values and the saved choice from disk. The validator looks up the kept answers, turns them into problems for these agents, starts what must be asked again without waiting, and says whether something is being asked. The page decides on `readiness` alone. | saved setup, runtime answer | configuration service | notice texts |
| DS-002 | A backend asks for an entry. The saved setup must be valid (for all entries, as today). Then only this entry's runtimes count: good kept answers are used, the others are asked together, once each. Problems refuse the start with today's error. | entry, runtime answer | configuration service | — |
| DS-003 | While the node asks, the page reads again every 2 s and changes only the notice. Drafts, saved views and Enter are not touched by it. | setup page | composable | — |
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
  Now: asks one by one. After: when a kept answer must be asked again (needsAsking), and who waits
- Holds or writes: none
- Creates: HOST_CAPABILITY issues (hostCapabilityIssue, unchanged)
- Starts: questions, through ApplicationRuntimeAnswers
- Publishes to: none
- Used by: DS-001 (known), DS-002 and DS-004 standalone (check), Check again (askAgain)
- Does not own: the kept answers; how a runtime is asked

ApplicationRuntimeAnswers (LC/application-runtime-answers.ts; planned)
- Decides: whether a kept answer still belongs to the account in use and its sign-in
- Holds or writes: the kept answers, the questions in progress, the outdated marks (memory)
- Creates: none
- Starts: ApplicationRuntimeReader.read, once per identity at a time
- Publishes to: none
- Used by: DS-005; ApplicationRunBindingLaunchService (markOutdated after a failed start)
- Does not own: what an answer means for an agent; ages (validator)

ApplicationRuntimeReader (LC/application-runtime-reader.ts; planned)
- Decides: the order of one runtime's questions: is it there; then its models and its sign-in together, on one held
  client; for an AutoByteus model: current selection, model, provider key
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

ApplicationDefinitionRuntimeReadiness (application-platform/runtime/…; existing, modified)
- Decides: which application is ready. Now: from the view. After: from the saved setup; asks runtimes in selected mode only
- Used by: DS-004

useApplicationLaunchSetup (web composables/; existing, modified)
- Decides: when the page reads again; drafts and saves as today
- Holds: the views, runtimeProblems, runtimeCheck, the timer (cleared with its scope)
- Used by: desktop panel, Configure, phone Configure
```

## Thin Entry Facades / Public Wrappers

`ApplicationOrchestrationHostService.getApplicationLaunchConfigurationView(applicationId, options)`: waits for the platform's start and checks that the application is active; passes the option on. The REST route turns the query into the option. Neither owns a rule.

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Risk If On The Main Line |
| --- | --- | --- | --- | --- |
| Notice model (`applicationLaunchReadinessNotice.ts`) | DS-001, DS-003 | pages | groups issues into problems, fixes and texts | pages would word issues themselves |
| Asking a runtime | DS-005 | answers | one ask | the opening would wait again |

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Existing Holders | Decision | Why |
| --- | --- | --- | --- | --- |
| Kept runtime status | `runtime-management`, `available-agent-runtimes`, `llm-management`, `application-platform` for status, reading, catalog, cache | `AgentRuntimeStatusService` (page rows), `AvailableAgentRuntimesService` (stateless), `DynamicModelSourceLifecycle` (AutoByteus's discovered providers) | Create New | the first is filled by its page and lacks models; the second promises fresh answers to its callers and also reads usage limits from the vendor; neither exists in the standalone host, which needs the same answers. A cache inside `ModelCatalogService` would change every other reader (pickers, launches) |
| Sign-in | same | `AgentRuntimeSignInReader` | Reuse | — |
| One Codex process for several questions | `holdClient` | strategies | Reuse | — |
| Account in use, revision | `accountForRead` | `RuntimeAccounts` | Reuse | — |
| Follow a running check in a page | `useAgentRuntimes.ts` | its own timer | Reuse the way (2 s) | its reads are another subject |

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
| 1 | "may it be entered" | configuration service (`readiness`), web gate (adds drafts, saves, own settings) | One owner per part | as today | the gate no longer sees runtime problems |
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
| `application-runtime-reader.ts` | `runtime-availability-service`, `model-catalog-service`, credential adapter, current-model policy, `agent-runtime-strategy` (type), the three runtimes' diagnostic mappers, `run-model-selection-refusal` | one ask | Allowed (the validator's imports today, moved) |
| `application-run-binding-launch-service.ts` | `Pick<ApplicationRuntimeAnswers, "markOutdated">` (type) | failed start | Allowed; this folder already imports launch configuration |
| `application-runtime-reader.ts` | validator | — | Forbidden (back edge) |
| any launch-configuration file | `available-agent-runtimes`, `agent-runtime-status-service` | — | Forbidden |

Collaborators come through constructors from `create-application-orchestration-services.ts`, which already builds the strategies and the sign-in reader; the same strategies are passed to the reader for `holdClient`. No new singleton.

`pnpm check:module-cycles` was run with stub files that hold these imports: no new reciprocal folder pair (exit 0), one finding. The two new files join the server's existing cyclic group of 451 files. Disposition: accepted; they take over imports of the validator, which is in that group already, and add no edge that closes a new cycle. Taking the group apart is not this ticket.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `getSavedLaunchSetup(applicationId)` → `{ slots, readiness, defaultWorkspaceRootPath }` | saved setup | package and saved choice; asks nothing | application ID | used by the view, the start, `prepare`, `savePick` |
| `getApplicationLaunchConfigurationView(applicationId, { askAgain?: boolean })` | the pages' view | saved setup + `known()`; never waits for a runtime | application ID | |
| `requireRunnableConfiguration(applicationId, slotKey)` | one entry's start | as DS-002 | application ID + slot key | signature unchanged |
| `checkRuntimeProblems(applicationId)` | one application | waits; every entry | application ID | standalone start only |
| validator `known(configurations)` → `{ problems, checking }`, `check(configurations)` → problems, `askAgain(configurations)` | effective configurations | see DS-005 | | |
| answers `kept(question)`, `ask(question)`, `isAsking(question)`, `markOutdated(runtimeKinds)` | one question | see DS-005 | `{ runtimeKind }` or `{ runtimeKind: autobyteus, llmModelIdentifier }` | |
| reader `read(question, account)` | one question | see Ownership Map | same | |

## Interface Boundary Check

All singular with explicit identity; ambiguity risk Low. A question is a discriminated type, so an AutoByteus question cannot lack its model.

## Subsystem / Capability-Area Allocation

| Area | Owns | Decision |
| --- | --- | --- |
| `application-platform/launch-configuration` | saved setup, runtime answers, problems | Extend |
| `application-orchestration/services` | start, save, REST-facing host | Extend |
| web `utils/application`, `composables` | gate, notice, following a check | Extend |

## Draft And Final File Responsibility Mapping

One pass was enough: two new files, because keeping (state, concurrency, identity) and asking (order of a runtime's questions, error wording) change for different reasons, and the validator would pass 400 lines with both. The table below is final.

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
| `LC/application-runtime-reader.ts` | Add | one ask; question and answer types | Must not keep anything |
| `LC/application-runtime-answers.ts` | Add | kept answers | Must not judge problems or ages |
| `LC/application-launch-host-capability-validator.ts` | Modify | questions of a configuration, problems of an answer, `needsAsking`, `known`, `check`, `askAgain`; `hostCapabilityIssue` stays | the asking moves out |
| `LC/application-provider-credential-readiness-adapter.ts` | Modify | Codex joins `runtime_sign_in`, read from the home folder; `codex_workspace` and `getAuthorityCacheKey` go | |
| `LC/application-launch-configuration-service.ts` | Modify | `getSavedLaunchSetup`; view = saved setup + `known`; start = saved setup + `check`; `checkRuntimeProblems` | |
| `application-platform/runtime/application-definition-runtime-readiness.ts` | Modify | `getSavedLaunchSetup`; in selected mode also `checkRuntimeProblems` | |
| `application-platform/runtime/create-application-orchestration-services.ts` | Modify | builds reader and answers; passes `markOutdated` to the launch service | |
| `application-orchestration/services/application-orchestration-host-service.ts` | Modify | passes the option on | |
| `application-orchestration/services/application-launch-save-service.ts` | Modify | `savePick` reads `getSavedLaunchSetup` | |
| `application-orchestration/services/application-run-binding-launch-service.ts` | Modify | after a failed `startAgent` / `startTeam`: `markOutdated` for the launch's runtimes, then the same error | |
| `api/rest/application-execution-resources.ts` | Modify | query `runtimes=again` | |
| `composables/useApplicationLaunchSetup.ts` | Modify | `runtimeProblems`, `runtimeCheck`, the 2 s reads, Check again | |
| `utils/application/applicationLaunchReadinessNotice.ts` | Modify | issues from `readiness` and `runtimeProblems`; the two titles and effects; `entryReason` only when it cannot be entered | |
| `utils/application/applicationLaunchReadiness.ts` | Modify | the reading adds `agentsCannotStart` (a runtime problem with a `cause`) | |
| `components/mobile/applications/MobileApplicationsScreen.vue` | Modify | mark = not enterable, or `agentsCannotStart` | |
| `utils/application/applicationSetupGate.ts`, `composables/mobile/useMobileApplicationOpening.ts`, `ApplicationShell.vue`, `ApplicationLaunchSetupPanel.vue`, `MobileApplicationConfigure.vue`, `MobileApplicationRow.vue`, `ApplicationLaunchReadinessNotice.vue` | Keep | they follow `readiness` and the notice; comments that say "can run" where "can be entered" is meant are corrected | |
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
// validator: the one rule for asking again
const needsAsking = (kept: KeptAnswer | null, askedWithin: number): boolean =>
  !kept || kept.outdated || Date.now() - kept.answeredAt > askedWithin;
// askedWithin: 5 min for a good runtime answer; 10 s for one with a problem, or an AutoByteus model

known(configurations) {
  const questions = this.questionsOf(configurations);              // one per runtime, one per AutoByteus model
  for (const q of questions) if (needsAsking(...)) void this.answers.ask(q);   // ask never rejects
  return { problems: this.problemsOf(configurations, (q) => this.answers.kept(q)),
    checking: questions.some((q) => this.answers.isAsking(q)) };
}
```

Order of an answer's problems for one agent: runtime not registered; signed out (from the availability, then from the sign-in); not available; key missing; list unreadable; model not offered; no work folder; sign-in could not be read. Texts, codes and causes stay those of today. The sign-in now comes before the list, as in the normal launches' rule: a signed-out runtime with an unreadable list is reported as signed out.

| Avoided Shape | Why |
| --- | --- |
| A page request that waits for the runtime | about six connections per server in a browser: waiting reads of several applications would block the opening |
| `readiness: "UNKNOWN"` | three values would be read as two; the two questions stay two fields |
| A timer on the server that asks runtimes while nobody uses an application | work nobody needs |

## Change / Refactor Sequence

1. Contract type. 2. Reader, answers, validator, adapter with their unit tests. 3. Configuration service, readiness, save, start, composition, REST. 4. Web composable, notice, reading, list, texts. 5. Tests, documents, glossary. No temporary seams.

## Key Tradeoffs

- A good kept answer is used at a start: faster and as the user asked, but a sign-out done in a terminal is noticed by the agent's own error for up to 5 minutes (DEC-005).
- After AutoByteus starts, the first list on the phone may show no mark and the first page shows its notice a moment later, because nothing is known yet.
- Codex's sign-in is read in the home folder, no longer in the application's work folder (the requirements' rejected scenario).

## Risks

| Risk | Handling |
| --- | --- |
| A reader of `readiness` overlooked | the reader search; type check of all packages; `runtimeProblems` is required in the type |
| Short reads never end | the 10 s rule; test: a runtime that keeps failing gives `DONE` after each ask |
| A late answer of the former account is kept | identity checked again when keeping; test |

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001 first opening after a start of AutoByteus, runtime silent | Pass | nothing kept → asked in the background; `readiness` RUNNABLE → opens |
| UC-001 the list first, then a tap, several applications, runtime silent | Fixed | a first version had a waiting read for the list and the notice; it would have used up the browser's connections. Now no page request waits |
| UC-002 page open, the runtime fails after 120 s | Fixed | "ask again when there is a problem" made the page's reads ask in a circle; the 10 s rule ends it: `DONE` with the problem |
| UC-002 unsaved changes while the check finishes | Pass | the short reads change only the notice |
| UC-002 Save during a running check | Pass | a read that started before another view was adopted is dropped; the Save's view has its own `runtimeCheck` |
| UC-003 mark | Pass | only a problem with a `cause`: "could not be read" marks nothing |
| UC-004 good answer | Pass | no wait; older than 5 minutes: asked behind |
| UC-004 kept: signed out; signed in meanwhile in a terminal | Pass | a problem is asked again before refusing |
| UC-004 kept: good; signed out meanwhile | Pass | the start or the turn ends with the runtime's sign-in error (evidence row 7); a failed start marks the answer outdated |
| UC-004 a model chosen that the kept list does not have | Pass | a problem → asked again |
| UC-004 runtime silent | Pass | refused after the runtime's own limit, one ask instead of one per agent |
| UC-004 application with two entries, the other's runtime signed out | Pass | only the asked entry counts (REQ-006); the saved setup is still judged for all |
| UC-005 key saved in Settings, Check again | Pass | AutoByteus models and problems are asked anew; unsaved changes stay |
| UC-005 signed in with the notice's button | Pass | the revision changed → another identity → asked, not joined to the old question |
| UC-005 the request itself fails | Pass | "Couldn't check again", as today; a failed background read is tried again after 2 s |
| UC-006 Save with another model on a known runtime | Pass | judged from the kept list at once |
| UC-006 pick in a chat | Pass | the pick reads the saved setup; its write's view may ask behind |
| UC-007 | Pass | saved setup only |
| UC-008 | Pass | `checkRuntimeProblems` waits; problems and invalid saved choices end the start |
| UC-010 switch to a signed-out account | Pass | the switch itself is refused by Settings; an account signed out later shows after the next ask |
| UC-010 account file unreadable | Fixed | `accountForRead` throws; the answer is then "could not be read", not a failed opening |
| Relayed node | Pass | `accountForRead` gives its fixed identity; the sign-in reader answers from the relay |
| Server stops during a question | Pass | the answer is dropped with the process; `ask` never rejects |
| Overlap check, dependencies, inventory, removals | Pass | the import check was run with stubs (Dependency Rules) |

## Guidance For Implementation

- Reproduction to start from: `probes/open-timing.mts` (command in the investigation notes). After the change its setup reads must ask nothing they wait for: the silent-runtime rows drop from 61 s to well under 1 s, and the model lists are asked once for both applications. The probe reads `readiness`; let it also print `runtimeProblems` and `runtimeCheck`.
- Tests that hold today's rule and change with it: server `application-launch-host-capability-validator`, `application-launch-configuration-service`, `application-provider-credential-readiness-adapter`, `application-definition-runtime-readiness`, `application-launch-save-service`, `application-picked-model-save`, `application-backends-execution-resource-configurations` (unit); `application-launch-settings` (LS-06), `application-import-codex-launch`, `application-setup-without-default-runtime-checks`, `application-account-switch` (e2e); web `useApplicationLaunchSetup`, `ApplicationLaunchSetupPanel*`, `ApplicationLaunchReadinessNotice`, `applicationLaunchReadinessNotice`, `applicationSetupGate`, `MobileApplicationHost`, `MobileApplicationsScreen`, and the phone cases 781 and 986. An e2e test that expects a runtime problem reads until `runtimeCheck` is `DONE`.
- New tests: the DS-005 rules (join, identity, late answer, outdated mark, 5 minutes and 10 seconds with a fake clock); `known` returns while a question is open; counts of AC-005 and AC-008; the composable's reads start, end, stop with the scope and keep drafts.
- `ask` must not reject: every reader error becomes part of the answer; map model-list errors exactly as the validator does today, so no raw vendor text gets out.
- `spawnSync` in the availability check blocks the server for its duration, as today; it now runs once per ask.
- Nothing of private applications in tests or documents; the scripted programs and the probe packages are enough.
