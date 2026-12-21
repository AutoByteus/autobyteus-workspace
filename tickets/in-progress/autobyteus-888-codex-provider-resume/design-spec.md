# Design Spec — autobyteus-888: a run keeps the account it started with

## Solution And Approval Basis

- Solution revision: `SR-002`. Requirements baseline: SR-001, approved by the Solution Designer within the direction, user informed (2026-12-21).
- Behavior-defining supplement: the UI/UX spec named in the requirements.
- User approval of the design: `Not required` (no migration that changes existing data; the founder is shown the contract).
- Design status: `Needs Revision` (SR-002 withdrawn 2026-12-21: the founder wants the switch to apply to existing conversations, with a handover where needed)
- Investigation notes: `investigation-notes.md` in this folder.
- Authorities read, 2026-12-21: `references/design-principles.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, project `DESIGN.md`, `autobyteus-server-ts/docs/design/data_migration_guideline.md` (sections 1 to 4).
- Conflicts: none.

Paths below are in `autobyteus-server-ts/src/` unless they start with `autobyteus-web/`.

## Current-State Read

- Where a run's model calls go is decided by `ProviderRelayAccess.routeFor(runtimeKind)` from the server setting, each time a session or process opens. All four runtimes ask through one function, `prepareRunProviderRelay` (E-6). Nothing remembers the answer.
- Every start and restore of every run goes through `AgentRunManager.beginActivation` (E-15). It knows whether the run is new to its runtime or continues, and it is told when the agent has started.
- `isUnresumableCodexThread` compares the start of Codex's text, and the real text has a prefix (E-8, E-14).

## Task Size And Architectural Risk

- Task size: `Medium`: one new owner, one migration, about 15 changed server files, one page.
- Architectural risk: `High`: new persisted data, a data migration, and a mistake bills the user silently.
- Escalation trigger: a start path that does not go through `AgentRunManager`, or a reader of the current choice on a run's path that is not listed here.

## Intended Change

Each run stores the account it started with. The run manager decides the account at each start and gives it to the runtime with the run's configuration. Codex's refusal is recognized. The page asks before it changes the choice.

## Change Scope

- In scope: UC-001 to UC-007.
- Derived consumers of the new file: none beyond its owner. Memory sync copies it with the run folder; deletion removes it with the folder (E-16).
- Deliberately left alone: `RunKeys` and the renewal steps (autobyteus-779, 599); the relay's request path (a pass already carries its kind); usage limits and the page's `authOf`, which describe the current choice; Codex's shared app-server, which does not depend on the choice (E-17); the execution-tree and `run_metadata.json` shapes.
- Follow-ups: FU-001.

## Terminology

- **Auth choice** (`RuntimeAuthChoice`): `"sign-in"` or `"api-key"`, the existing type. The page says "Account".
- **Continues:** this start opens the runtime's saved session (`restore`, `platform_restore`). `new` also covers a runtime switch and a renewal.

## Use Cases And Production Paths

| UC ID | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `AgentRuntimeRow.chooseAuth` -> `updateServerSetting` at once | Action -> `AgentRuntimeAccountChange` -> confirm -> `updateServerSetting` -> row re-read | DS-004 |
| UC-002 | Changed | Lifecycle or member handle -> `AgentRunManager` -> runtime factory -> `prepareRunProviderRelay` -> setting | The same, with the choice decided in the manager and saved when the agent has started | DS-001, DS-002 |
| UC-003, 005 | Changed, New | The same with `platform_restore`; the setting decides | The run's record decides, else the choice noted at the update | DS-001 |
| UC-004 | Changed | `thread/resume` refused -> unknown error -> repeats | Refused -> `SavedRuntimeSessionMissingError` -> renewal (599) | DS-003 |
| UC-006 | Changed | `new` on the other runtime; the setting decides | The record of that runtime, else the setting | DS-001 |
| UC-007 | Changed | Save -> `refresh()` shows the old state | Save -> one read of this runtime's account -> `refresh()` | DS-004 |
| UC-008, 009 | Passing through | – | Same as current | DS-001 |
| UC-010 | Passing through | Renewal starts `new` with the setting | Renewal starts `new`; the record decides | DS-001, DS-003 |

## Relevant Supplemental Task Artifacts

UI/UX spec with its reference code (UC-001, UC-007); `probes/codex-provider-change-refusal-probe.mjs` (UC-004).

## Task Design Health Assessment

- Change posture: `Bug Fix` with a page change.
- Current design issue: `Yes`. Root cause: `Missing Invariant`: the owner of the start exists, but the rule "a run keeps its account" was never enforced or stored. For Codex's text: `Local Implementation Defect`.
- Triggers: *data contract* and *persisted-data transition* (below); *behavior by absence*: a run without a record is decided by an explicit rule, not by the setting it happens to find; *capability-area reuse*: per-run records are an existing pattern (E-16); *ownership overlap*: checked below.
- Deviations: none.
- Refactor needed now: `No`. The four callers already share one function.

## Data Contract

Shown to the user: with the result of this phase, before implementation. No answer needed.

| Record | Stored Where | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| D1 Account of a run | `<run's memory folder>/runtime_auth.json` | `<runtimeKind>`: `"sign-in"` or `"api-key"` | What the run calls this runtime's provider with, since it first started there. Keys: `codex_app_server`, `claude_agent_sdk`, `antigravity_cli`, `grok_build` | `RunRuntimeAuth`, once per runtime; never changed afterwards | `RunRuntimeAuth`, at each start of the run |
| D2 Choice at the update | `<memory folder>/runtime_auth_of_earlier_runs.json` | the same four fields, all present | The choice that was in force when AutoByteus was updated to this version | The migration, once | `RunRuntimeAuth`, for a run that continues and has no D1 entry |

- Identity: D1 belongs to the run whose folder it is in. D2 is one per node.
- Lifecycle: D1 is created when the run's agent has started for the first time on a runtime, or at the first continuation of an earlier run. It goes with the run's folder. D2 stays as long as earlier runs exist, so it is not removed.
- Neither holds a key, a key's ID or label, or a pass (QR-001).
- Read tolerantly: unknown keys and values are ignored; a missing or unreadable file means "no entry", with one warning when it is unreadable. Written whole and atomically. No version field.
- Not stored: the key. A continued run takes the key in use, as today.

Examples:

```json
// D1: a run that started on Codex and was later moved to Claude after the choice of Claude became API key
{ "codex_app_server": "sign-in", "claude_agent_sdk": "api-key" }
// D2: updated while Claude was on API key
{ "codex_app_server": "sign-in", "claude_agent_sdk": "api-key", "antigravity_cli": "sign-in", "grok_build": "sign-in" }
```

**The rule**, for a runtime with a choice on a node that is not relayed:

| Start | D1 entry | Account |
| --- | --- | --- |
| any | yes | the entry |
| continues | no | D2, else the setting; written to D1 at once |
| `new` | no | the setting; written to D1 when the agent has started |

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-002 | First start; started | setting | D1 | Yes |
| UC-002 | First start refused, choice changed, sent again | setting, twice | D1 after the second | Yes: why D1 waits for the start |
| UC-003 | Choice changed, run continues | D1 | – | Yes |
| UC-005 | Earlier run continues; continues again after more changes | D2, then D1 | D1 | Yes |
| UC-005 + 010 | Earlier run continues, its session is lost, renewal | D2, then D1 | D1 before the restore | Yes: why this write does not wait |
| UC-006 | A to B, back to A | setting for B; D1 for A | D1 (B) | Yes: why D1 is per runtime |
| UC-006 | The move to B is refused, the user goes back to A | setting for B; D1 for A | – | Yes |
| UC-009 | Another key in use | D1 (`api-key`) | – | Yes |
| UC-008 | Relayed node, DeepSeek, native | – | – | Yes: not asked |

- Checks run: P-1 shows a Codex conversation resumes on its own provider and on no other. The real run folders on this machine hold the two sibling records (E-16), read only.
- Changes the validation caused: per runtime instead of one value; the early write for earlier runs.

## Persisted Data / State Transition Decision

- Existing runs: `Directly Usable — No Migration` of the runs themselves. None is read, changed or listed.
- One new fact only the old state can supply (what was chosen before the user can change it again): D2, written by a registered migration.
- Rejected: writing D1 into every existing run (many folders, no benefit); treating "no entry" as sign-in (wrong for users who had Claude on an API key, E-18); treating it as the current setting (the promise would not hold for the whole history).

### Migration Plan

- `NoteRuntimeAuthOfEarlierRunsMigration`, id `20261221_note_runtime_auth_of_earlier_runs`, folder `app-data-migrations/migrations/note-runtime-auth-of-earlier-runs/`, last in the registry. `prerequisiteMigrationIds: ["20261220_label_saved_keys"]`, which moves Claude's old mode into its setting. `STARTUP_ONLY`; its other flags as its neighbours.
- Input: the four settings, read through the registry's setting port (`read` only). Output: D2. Setting names, values and the file name are literals inside the migration (sealed area).
- A setting that is missing or not `api-key` is `sign-in`, as the current reader treats it.
- If D2 exists, it is kept (`SKIPPED`). A failure leaves no file; the app starts, and the next start tries again. Until then an earlier run uses the setting, as today.
- Checklist: no history is scanned; the cost is one small file; no run is gated; no source shape is interpreted except the four settings. Backup and rollback: not needed, nothing existing changes.
- A new installation writes D2 too; no run ever reads it there.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-002, 003, 005, 006, 008, 010 | - | A message to a run that is not live | The provider call with the run's account | `AgentRunManager` | Billing |
| DS-002 | Return-Event | UC-002, 006 | DS-001 at `AgentRunManager` | The agent has started | D1 written | `AgentRunManager` | A refused start fixes nothing |
| DS-003 | Return-Event | UC-004, 010 | DS-001 at the Codex thread manager | Codex's refusal | Fresh session, history kept | The run's lifecycle (standalone) or member handle | No repeated error |
| DS-004 | Primary End-to-End | UC-001, 007 | - | The action in the Account cell | The row with the new choice and its state | The page; the server's settings and runtime status | The cause of the incident |

**Area:** the files in the mapping below.

## Primary Execution Spines

- DS-001: `Message -> run lifecycle or member handle (saved-model check) -> AgentRunManager.beginActivation -> RunRuntimeAuth.atStart -> runtime backend -> prepareRunProviderRelay(…, auth) -> ProviderRelayAccess -> runtime process -> provider`
- DS-004: `Account cell -> AgentRuntimeAccountChange -> updateServerSetting -> readAgentRuntimeAccount -> AgentRuntimeStatusService -> AgentRuntimeSignInReader -> row`

## Return Or Event Spines

- DS-002: `candidate published -> AgentRunManager.onPublished -> RunRuntimeAuth.started -> D1`
- DS-003: `thread/resume refused -> isUnresumableCodexThread -> SavedRuntimeSessionMissingError -> renewLostSession / beginMemberSessionRenewal -> beginActivation(new)`; the second start reads D1, so the renewal stays on the run's account.

## Spine Narratives

**DS-001.** The manager asks `RunRuntimeAuth` for the run's account before it builds the runtime, and puts it into the run's configuration (`runtimeAuth`). The backends read it there and pass it on, so a live run that opens its process again (Claude after an exit, an ACP reopen) keeps the same value without asking again. `ProviderRelayAccess` stays the only owner of what an account means: which relay, which kind of credential, which key.

**DS-004.** The page saves the setting only from the question. Then it asks the node to read this one runtime's account again; the row says "Checking…" until the answer is there.

## Ownership Map

```text
RunRuntimeAuth (agent-execution/runtime-auth/run-runtime-auth.ts; planned)
- Decides: the account of a run on a runtime at a start (the rule table)
- Holds or writes: D1. Reads D2 and, through runtimeAuthChoice, the setting
- Creates, Starts, Publishes to: none
- Used by: DS-001, DS-002; the saved-model check
- Does not own: what an account means (ProviderRelayAccess); the setting (server settings); keys (RunKeys)

AgentRunManager (agent-execution/services/agent-run-manager.ts; modified)
- Now: starts every run; tells the lifecycle observer that a run is published
- After: also asks for the account before it creates the preparation, gives it to the run's configuration, and reports the start
- Does not own: the rule

prepareRunProviderRelay (agent-execution/backends/shared/run-provider-relay.ts; modified)
- Now: asks access.routeFor(runtimeKind)
- After: takes the run's `auth` and asks access.routeForRun(runtimeKind, auth). A runtime with a choice on a node that is not
  relayed, but without `auth`, is a programming error and throws. `api-key` without an access throws PROVIDER_RELAY_UNAVAILABLE.

ProviderRelayAccess (credential-proxy/provider-relays/provider-relay-access.ts; modified)
- Now: routeFor, prepareForRun and prepareForNode each read the setting
- After: one private rule `route(runtimeKind, auth)`. routeFor (page, status) uses the setting; routeForRun, prepareForRun and
  prepareForNode use the account they are given

AgentRuntimeStatusService (runtime-management/agent-runtimes/agent-runtime-status-service.ts; modified)
- After: readAccount(kind): sets the row's account to "checking" and reads it; the latest read of a row wins, also over a check
```

## Off-Spine Concerns

| Concern | Spine | Serves | Responsibility | Risk If Misplaced |
| --- | --- | --- | --- | --- |
| Antigravity's model list at a start | DS-001 | `AgyAgentRunBackendFactory` | Read `agy models` with the run's account | A run is refused because of the other account's state (E-17) |
| Saved-model check | DS-001 | Lifecycle, member handle | Skipped when the run's account is not the chosen one: the list in hand is the other account's | REQ-008 |
| D2 | DS-001 | `RunRuntimeAuth` | The migration | Old shapes in current code |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Found | Decision |
| --- | --- | --- | --- |
| Remember a fact per run | `seen_`, `_FILE_NAME`, `run_metadata`, `RunProviderBinding` | `SeenToolNamesStore`, `SeenSkillVersionsStore`; the saved session in `run_metadata.json` and in the Team, Org and delegated trees | New file by the pattern of the first two. Not beside the saved session: three stored shapes with strict readers and frozen copies would change for one value |
| A run's account in memory | `RunKeys`, `routeFor`, `authChoice` | `RunKeys` holds keys until the run stops | The run's configuration carries it; no second in-memory map |
| Hand-over to a fresh session | `renewLostSession` | autobyteus-599 | Reuse unchanged |
| Read one runtime's account | `readSignIn`, `checkAll` | Private in the status service | Extend |

## Naming Check

`runtime auth` is the existing word in code (`RuntimeAuthChoice`, `runtime-auth-setting.ts`), "Account" the existing word on the page. No new domain word. `GLOSSARY.md`: no entry needed.

## Ownership Overlap Check

| Pass | Item | Owners | Verdict | Reason / Change |
| --- | --- | --- | --- | --- |
| 1 | "Which account does this start use" | `RunRuntimeAuth`; `ProviderRelayAccess.routeFor` (`provider-relay-access.ts`); `processNodeRelayAccess` | Separate owners | The first answers for a run, the others for the node now (page, model lists). "Existing runs may be moved" would touch only the first |
| 1 | "What does an account mean" | `routeFor`, `prepareForRun` through `kindFor`, `processNodeRelayAccess:33` | One owner | `ProviderRelayAccess.route`. `processNodeRelayAccess` keeps only "sign-in needs no relay", for a process without an access |
| 1 | "Is the choice offered at all" (relayed, DeepSeek) | `hasRuntimeAuthChoice` + `relayedNodeSettings` in several readers | One owner | `RunRuntimeAuth` answers `null` by these two existing functions |
| 2 | – | – | Settled | – |

## Boundaries And Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `AgentRunManager` | `RunRuntimeAuth` | DS-001, 002 | Allowed; a required constructor input from `ProcessRunSupervisor` |
| `RunRuntimeAuth` | `runtime-auth-setting.ts`, `provider-relay-settings.ts` | the rule | Allowed |
| `run-model-selection-refusal.ts` | `RunRuntimeAuth`, narrowed to `usesChosenAccount` | off-spine | Allowed; through `StoredModelStartChecks` |
| Backends | `RunRuntimeAuth`, `runtimeAuthChoice` | – | Forbidden: they read `config.runtimeAuth` |
| Migration | any current code | – | Forbidden |

No new process-wide binding.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `RunRuntimeAuth.atStart({ memoryDir, runtimeKind, continues })` -> `RuntimeAuthChoice \| null` | A run on a runtime | The rule; writes D1 for an earlier run | The run's folder | `null`: no choice for this runtime or node. Synchronous: `beginActivation` is, and the files are tiny |
| `RunRuntimeAuth.started({ memoryDir, runtimeKind, auth })` | the same | Writes D1 when there is no entry | the same | A failed write is logged with the run's folder and does not stop the run |
| `RunRuntimeAuth.usesChosenAccount({ memoryDir, runtimeKind, continues })` -> boolean | the same | Whether the run's account is the one chosen now. Writes nothing | the same | `true` where there is no choice |
| `AgentRunConfig.runtimeAuth` | The run's configuration | Carries the account | – | Set only by the manager (`withRuntimeAuth`); `null` until then |
| `ProviderRelayAccess.routeForRun(kind, auth)`, `prepareForRun(run, relayId, kind, auth)`, `prepareForNode(relayId, kind, auth)` | A route | The given account's route | – | `auth` `null` for a runtime without a choice |
| `processNodeRelayAccess(relayId, kind, auth?)` | The node, or a run's short process | Default: the setting | – | Antigravity's start passes the run's |
| GraphQL `readAgentRuntimeAccount(runtimeKind): Boolean` | One runtime | Starts one read of its account | `runtimeKind` | Web and server are one release |

`memoryDir` is `null` for a run without a memory folder: then nothing is stored, a `new` start uses the setting, a continued one D2 or the setting.

## Target File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `agent-execution/runtime-auth/run-runtime-auth.ts` | Add | The rule, D1 and the read of D2 |
| `agent-execution/services/agent-run-manager.ts` | Modify | Ask, carry, report the start |
| `agent-execution/domain/agent-run-config.ts` | Modify | `runtimeAuth`, `withRuntimeAuth` |
| `agent-execution/runtime/process-run-supervisor.ts` | Modify | Create `RunRuntimeAuth` once; give it to the manager and the saved-model check |
| `agent-execution/backends/shared/run-provider-relay.ts` | Modify | Takes `auth` |
| `agent-execution/backends/claude/session/claude-session-query-options.ts`, `backends/codex/backend/codex-thread-bootstrapper.ts`, `backends/acp/session/acp-session-launcher.ts` | Modify | Pass `config.runtimeAuth` |
| `agent-execution/backends/antigravity/backend/agy-agent-run-backend-factory.ts`, `runtime-management/antigravity-cli-capability.ts` | Modify | The same; the model list by the run's account |
| `agent-execution/backends/codex/thread/codex-unresumable-thread.ts` | Modify | Look for the refusal anywhere in the text; the comment names the two real answers |
| `credential-proxy/provider-relays/provider-relay-access.ts`, `provider-relay-process-access.ts` | Modify | One rule with a given account |
| `credential-proxy/provider-relays/runtime-auth-setting.ts` | Modify | Texts: "New runs use it; a run keeps the account it started with." |
| `agent-execution/backends/autobyteus/available-llm-construction.ts` | Modify | Passes `null` |
| `llm-management/services/run-model-selection-refusal.ts` | Modify | No refusal when the run is not on the chosen account |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts`, `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | Modify | Tell that check the folder and whether the start continues |
| `app-data-migrations/migrations/note-runtime-auth-of-earlier-runs/…`, `app-data-migration-registry.ts` | Add, Modify | D2 |
| `runtime-management/agent-runtimes/agent-runtime-status-service.ts`, `api/graphql/types/agent-runtimes.ts` (the file of `AgentRuntimesResolver`) | Modify | `readAccount` |
| `runtime-management/agent-runtimes/agent-runtime-sign-in-reader.ts`, `secret-management/run-keys.ts`, `agent-collaboration/execution/backends/configured-agent-{activation-planner,session-renewal}.ts` | Keep | On the spines, unchanged |
| `autobyteus-web/components/settings/agent-runtimes/AgentRuntimeAccountChange.vue` | Add | The question, from the reference |
| `autobyteus-web/components/settings/agent-runtimes/{AgentRuntimeRow,AgentRuntimesManager}.vue`, `autobyteus-web/composables/settings/useAgentRuntimes.ts` (+ its GraphQL document), `autobyteus-web/localization/messages/{en,zh-CN}/agentRuntimesSettings.ts` | Modify | As the UI/UX spec; `readAccount` after a save |
| `docs/modules/agent_runtimes.md` ("Runtime authentication"), `docs/modules/credential_proxy.md`, `docs/modules/codex_integration.md` | Modify | The rule, D1, D2, the refusal |

Four of the server files already have more than 500 lines (`standalone-agent-run-lifecycle-service`, `configured-agent-execution-handle`, `process-run-supervisor`, `agent-runtime-status-service`). The rule lives in the new file, so they only pass values on. They must not grow: make room in the touched lines, or move `readAccount` with the row's account reading to its own file.

## Legacy Removal Policy And Removal Plan

| Item | Why | Replaced By |
| --- | --- | --- |
| The two-part control, `chooseAuth`, `savingAuth`, `authFailed` in `AgentRuntimeRow.vue` | Saves without a question | `AgentRuntimeAccountChange.vue` |
| Texts `account.sign-in`, `account.api-key`, `account.choice` | Belong to the control | `account.useKey`, `account.useSignIn`, `account.change.*` |
| `kindFor` reading the setting for a run | A second decision | `route(kind, auth)` |
| The bare refusal text as a test's fixture (`codex-thread-manager.test.ts:472`) | Not what Codex says | The two exact answers of P-1 |

Compatibility mechanisms kept: none. Rejected: a fallback to the other account; a mapping from old runs' sessions to an account.

## Concrete Examples

| Topic | Good | Avoided |
| --- | --- | --- |
| Who decides | `manager: auth = runRuntimeAuth.atStart(…)`, `config.withRuntimeAuth(auth)` | Each backend reads a file or the setting |
| Codex's refusal | `rpcMessage?.includes("Cannot change this thread's model provider")` with the full recorded text in the test | A test with a shortened text |

## Change Sequence

1. Failing tests first: the recorded Codex answers (AC-009), and Claude's silent change (AC-001).
2. Codex's refusal.
3. `RunRuntimeAuth`, the configuration, the manager, the backends, the relay's rule.
4. The migration.
5. The model checks.
6. The page and `readAccount`.
7. Docs.

## Key Tradeoffs And Risks

- A run on a key stays on it after the user goes back to sign-in. This is the approved promise and the page says it. The user starts a new conversation to change it.
- The migration notes the choice of one moment. A run that beta.5 opened under another choice gets that moment's choice (DEC-005).
- If D1 cannot be written (a full disk), the run can later follow D2 or the setting. It is logged.
- Codex may change its text again. Its answer to a resume is still checked (`assertCodexConversationProvider`), so a wrong account is never used; at worst the error is shown.

## Design Walk

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-002, start and refused start | Pass | – |
| UC-003 per runtime, both directions | Fixed | Antigravity's model list and the saved-model check read the other account |
| UC-003, only Claude's process closed | Pass | The live run's configuration still holds the account |
| UC-004, UC-010 | Fixed | An earlier run writes D1 before its restore, so its renewal cannot follow the setting |
| UC-005 | Fixed | "No record" as sign-in was wrong for Claude's old API-key mode; D2 added |
| UC-006, also a refused move | Fixed | One value became one per runtime |
| UC-001, UC-007 | Pass | – |
| UC-008, UC-009 | Pass | `null`, nothing stored |
| Members and delegated runs | Pass | The same manager (E-15) |
| Overlap, dependencies, inventory | Pass | – |

## Guidance For Implementation

- Reproduction to start from: `probes/codex-provider-change-refusal-probe.mjs` (`node <file>`; Codex 0.179.0; no key, no paid call).
- For Claude, a fake CLI process with the setting changed between two processes is enough.
- No live data or settings of this machine, no paid calls. The founder's running app is not to be stopped or restarted.
- Take the page from the design reference, but only what the 888 spec describes: the files also hold unshipped parts of 498.
