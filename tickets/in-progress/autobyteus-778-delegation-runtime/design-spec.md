# Design Spec — delegate_task takes a runtime choice (autobyteus-778)

## Solution And Approval Basis

- Current solution revision ID: `SR-004` (design).
- Approved requirements baseline: [requirements-doc.md](requirements-doc.md) at SR-003. Approved by: the Solution Designer within the direction. Reference: the founder was informed in this conversation on 2026-12-12.
- Behavior-defining supplements: none.
- User approval of the design: **Not required before review.** The founder's standing rule is that an architecture-review Pass counts as design approval. The Task says "the founder reads this Task's design with the Solution Designer; he decides open points there". This design has no open point that needs him; the contract summary goes to him with the handoff.
- Design status: `Ready`.
- Canonical investigation notes: [investigation-notes.md](investigation-notes.md). E1–E12 and P1/P2 are the requirements evidence; A1–A16 are the architecture evidence, in the "SR-004" section.
- Authorities read (design reading gate, 2026-12-12):
  - `references/design-principles.md` (all of it);
  - `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime/DESIGN.md` (all of it; rules 7, 9 and 13 apply);
  - `references/design-examples.md` (contents list only; no example's shape is close to this task);
  - the solution-designer lessons file.
- Conflicts or discrepancies: none.

## Current-State Read

**How a delegation picks launches today**

1. `delegate_task` goes to `TaskDelegationToolService` (A1).
2. `TaskDelegation.toNewRun` asks the sender's root for a placement inside the root gate (`resolvePlacement(work, folder)`). There is one closure per root: team, standalone and org (A2).
3. `resolveDelegationPlacement` takes the run's in-run configured placement first; that is a snapshot with origin `configured` (A3). Otherwise it takes a catalog definition: `CollaboratorAdmission.sourceFromBase` builds a plan, and `CollaboratorLaunchResolver.resolve` picks each agent's launch (A4).

**The resolver's order**

For each agent, the first usable layer wins, as one unit:

1. its own default;
2. the team's default;
3. the Model Router (while Model Routing is on);
4. history, then the node fallback, after an exhausted skip;
5. the inherited launch;
6. otherwise, a refusal.

Usability belongs to `LaunchUsabilityCheck`. It checks that the runtime is available and signed in, that the model is offered and that the settings are valid. It checks "blocked by a used-up limit" only when the node's facts are given, which today is only when routing is on. Its validator silently drops unknown settings (P2).

**Records and display**

- The chosen launch is stored per agent and per member as `RecordedMemberLaunch {launchConfiguration, followsTeam, launchSource?}`. The source vocabulary is `LaunchConfigurationSource` (A5). It is stored in run files, sent to the web as `CollaborationLaunchConfigurationSourceDto` (A6), and recorded in routing decisions (`DecisionLaunchSource`, A7).
- The tool result has run IDs and, sometimes, `launch_notes`, but no launches (A8). The conversation card shows no launch (A9).

**Constraints the design keeps**

- A refusal of the placement step that is not COLLABORATION_TARGET_NOT_FOUND is thrown, not turned into a refusal (A2). A `CollaboratorAddError` from the catalog is turned into not-found, and the next fallback then tries the delegator's catalog (A3). A runtime-choice refusal must reach the agent as a refusal and must never fall through to another target.
- `prepareWork` refuses unknown keys in `SpawnTaskInput` (A2). The choice must not be added to that object.
- `task-delegation.ts` is 516 lines, already over the 500-line limit (A2).

There is no structural defect in the area. The change is a new top layer with its own refusal rule, a new source value and new reads.

## Task Size And Architectural Risk (Mandatory)

- **Task size: `Large`.**
  - About 45 files: server, the shared contracts package and web.
  - It adds a tool input, a shared DTO union member and a persisted source value, and extends two read tools and a conversation view.
- **Architectural risk: `High`.**
  - It changes the launch resolution order: a new layer above every existing one, with refuse-not-fallback semantics.
  - It changes a stored record union (`LaunchConfigurationSource`) and the wire DTO that is shared with peers and the web.
  - It changes the strict result schema of a tool on two transports.
  - It touches a file already over the size limit.
- **Escalation triggers:**
  - The choice can't be carried to a root's placement without a broader port change.
  - A member that starts later or is restored does not take the stored chosen launch.
  - A transport cannot carry the nested `runtime_choice` object (Codex or Claude MCP schema rejection).
  - The resolver goes over 480 lines.
  - Any of these goes back to the Solution Designer.

## Architecture Investigation Evidence

All of these are recorded in investigation-notes.md, section "SR-004".

| Source | Path | Observation | Design decision supported | Uncertainty |
| --- | --- | --- | --- | --- |
| A1 | `agent-tools/task-delegation/task-delegation-tool-service.ts:20-31`; `task-delegation-tool-input-parsers.ts:54-74` | The parser picks the subject by its keys; a `node` call goes to `RemoteDelegation`; zod strict objects. | Parse and refuse `runtime_choice` here. The choice travels beside `spawn`, not inside it. | — |
| A2 | `agent-collaboration/execution/task/task-delegation.ts:226-333, 475-503` (516 lines) | The order of `toNewRun`. Only not-found is caught around `resolvePlacement`. `prepareWork` refuses extra spawn keys. | Catch `RuntimeChoiceError` as a refusal. Split the file. | — |
| A3 | `agent-collaboration/collaborators/catalog-delegation.ts:89-127` | The in-run branch comes first. The catalog `CollaboratorAddError` becomes not-found. | `RuntimeChoiceError` is not a `CollaboratorAddError`, so it passes through. A choice on the in-run branch is applied to the snapshot. | — |
| A4 | `collaborators/collaborator-launch-resolver.ts` (403 lines); `collaborator-admission.ts:128-166` | The layer order, the `checkConfigured` batch, the router asked for uncovered slots, `teamLevel`, followers. | A new slot kind `chosen`, above `planSlot`. Its candidates are not checked as configured, and it is not sent to the router. | — |
| A5 | `agent-collaboration/domain/launch-configuration-source.ts`; `run-history/store/launch-configuration-source-schema.ts:21-45` | The origin union and its validated store parser. The `model_router` variant carries extra fields. | Add the variant `{origin:"delegator", fallbacks:[], chooser}`. | — |
| A6 | `autobyteus-collaboration-stream-contracts/src/launch-source-dtos.ts`; `agent-collaboration/delegation/run-tree-records.ts:50-56` | A zod DTO union; `launchSourceDtoOf` maps it. | Add the DTO union member with `chooser`. | — |
| A7 | `model-routing/domain/model-routing-types.ts:43-48,109`; `model-routing/stores/routing-decision-log.ts:12` | `RoutingCoveredAgent.source` is "agent_default" or "team_default". `DecisionLaunchSource` is a closed set. | Add "delegator" to both. | — |
| A8 | `agent-team-execution/task-delegation/task-delegation-result-contract.ts`; `task-delegation-tool-serialization.ts` | A strict union result; `launch_notes` is optional. | Add `launches`. | — |
| A9 | `autobyteus-web/utils/toolCardPresentation.ts` (134 lines); `utils/computerToolResult.ts`; `components/conversation/ToolCallIndicator.vue` (218 lines) | A result-driven card `action` precedent. Results are parsed across native, MCP and history-text shapes. | A delegation result parser and a launch list on the card. | — |
| A10 | `launch-preferences/launch-usability-check.ts` | The one owner of usability. It takes `candidates`, `facts`, `exhaustion` and returns canonical launches. | `RuntimeChoiceCheck` reuses it, always with facts. | — |
| A11 | `available-agent-runtimes/available-agent-runtimes-service.ts:161-236` | `read`, `readWithSignIn`, and `readRuntime(kind)` for external runtimes only. Models have no settings. | A new `readOne(kind)` that covers AutoByteus and gives models their settings. | — |
| A12 | `llm-management/services/model-config-schema-validation.ts:35-55,121-143` | The private `normalizeSchema`; the canonical config drops undeclared keys. | Export a settings view built from the same normalizer. Strictness is enforced by comparing keys. | — |
| A13 | `agent-tools/model-routing/submit-launch-choices-contract.ts`; `model-routing-sessions.ts:126-174` | A precedent: an array-of-object tool input, with per-entry refusal lines and "Not accepted; nothing was changed". | The same input and refusal style. | — |
| A14 | `agent-tools/agent-discovery/list-available-agents-contract.ts`; `collaborators/collaborator-candidate-policy.ts:113-139` | One owner of the list (`listEligible`), per root through `MemberCollaborationContext`. | The team read, using the same list and `CollaboratorEntryBuilder`. | — |
| A15 | `collaborators/collaborator-entry-builder.ts:23-37,110-137` | Team plan members have `address`, `name` (the definition name, which may repeat), `agentDefault`, and the plan has `teamDefault`. | A member's name is its address relative to the team (unique). Its configured runtime is its own default, else the team default. | Nested team addresses are flattened paths; the relative path covers them. |
| A16 | `evidence/contract-prototype.mjs` / `.log` | The contract was checked against the real validator. | See Data Contract Validation. | — |

## Intended Change

1. `delegate_task` gains one optional object, `runtime_choice`.
2. It is parsed at the tool edge and carried beside the work to the sender root's placement.
3. It is matched to the target's agents: member, then swap on the configured runtime, then whole team.
4. It is checked as one batch by a new `RuntimeChoiceCheck`, built on `LaunchUsabilityCheck`, with facts always read for the chosen runtimes and settings checked strictly.
5. It is applied as the top launch layer, with the new source `delegator`. It refuses instead of falling back.
6. Every successful delegation returns a `launches` list, which the conversation card shows.
7. Two reads support choosing: `list_available_agent_runtimes` with `runtime` (one runtime, with model settings), and `list_available_agents` with `team` (members with their configured runtime and model).

## Change Scope (Mandatory)

- **In scope:** UC-001..013 as listed in the requirements Scope Guardrail. The areas:
  - the `delegate_task` contract and parser;
  - delegation placement (catalog and in-run);
  - the launch resolver;
  - the launch source vocabulary in store, DTO and routing decisions;
  - the two read tools;
  - the runtime availability read;
  - the settings schema view;
  - the web tool card and source labels;
  - tool texts and docs.
- **Derived consumers of changed shared structures (Principle 14):**
  - `LaunchConfigurationSource`:
    - the store parser: extend;
    - frozen migration copies that import `LAUNCH_CONFIGURATION_ORIGINS`: they only widen what they accept, keep;
    - `launchSourceDtoOf`: extend;
    - `launch-configuration-notes` `ORIGIN_LABEL`: extend;
    - `routing-decision-draft`: extend;
    - `runtime-selection-rule.ts`: it builds router sources only, unchanged.
  - The DTO union: the web `RecordedSource`, `RunMemberLaunchSource`, `SOURCE_LABEL_KEY` and the zh-CN/en labels: extend. The peer start answer uses the same DTO: it widens; peers never send `delegator`.
  - `DecisionLaunchSource`:
    - the decision log `SOURCES`, the web `types/modelRouting.ts` and the Decisions view label: extend;
    - the "router" filter: `delegator` counts as not router, unchanged.
  - `DelegateTaskResultSchema` (the MCP outputSchema): extend; the MCP docs are updated.
  - `AvailableModel`: `settings` appears only in `readOne`. The full `read()`, the Agent Runtimes page and the Model Router's facts are unchanged.
- **Deliberately left alone:**
  - Model Router policy and prompts. The router only sees "delegator" as a covered agent's source.
  - Peer protocol (FU-002).
  - Definitions and Settings pages.
  - Running copies (autobyteus-777).
  - `toExistingRun`'s behavior, apart from the parser refusal.
  - DESIGN.md, TESTING.md and RELEASE.md.
- **Follow-ups:** FU-001 (API spend cap, autobyteus-314) and FU-002 (runtime choice for peers). Nothing new was found during design.

## Terminology

- **Runtime choice:** the delegator's `runtime_choice` input. Its top-level `runtime/model/settings` is the *whole choice* (for an agent, the agent's choice). `swaps[]` are *swap rules*. `members[]` are *member choices*.
- **Configured runtime** (DEC-005): a member's own default runtime, else its team's default runtime. For an in-run configured placement, it is the member's recorded launch runtime in the snapshot.
- **Member name:** a member's address relative to the team's address, for example `code_reviewer`. It is unique within a team, unlike the definition name.
- **Chosen launch:** a checked, canonical `AgentLaunchConfiguration` that came from the runtime choice.
- **Chooser:** the delegating agent's name, as the basename of its member address. Routing decisions already use the same rule for `delegatingAgentName` (`task-delegation.ts:509`).

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path (evidence) | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `list_available_agent_runtimes` → `service.read()` (A11) | `runtime` given → `service.readOne(kind)` → one entry, with each model's `settings`; unknown name → refusal with the known names. Without `runtime`: unchanged. | DS-005 |
| UC-002 | Changed | `list_available_agents` → `lister()` (A14) | `team` given → the root's `listTeamMembers(address)` → the policy finds the team entry → entry builder → members. Not a listed team → refusal. | DS-006 |
| UC-003 | Passing through | A1–A4 | Unchanged; the outcome adds `launches` (DS-004). | DS-001, DS-004 |
| UC-004..007 | New | — | Parser → `toNewRun(runtimeChoice)` → root `resolvePlacement(…, choice)` → catalog: `sourceFromBase` → resolver: match → check → chosen slots → plan. In-run: `chooseInRun(snapshot)`. → starter (stores launches) → result. | DS-001, DS-002, DS-003 |
| UC-008 | New | — | Parser refusals; match refusals; check refusals → `RuntimeChoiceError` → `toNewRun` returns `{delegated:false, message}` before the starter, the Task link or files. | DS-001 (refusal branch) |
| UC-009 | Changed | Result without launches (A8); the card has no launches (A9) | `delegatedLaunchList(placement \| peer launches)` → `launches` → web parser → `DelegatedLaunchList` on the card. | DS-004, DS-007 |
| UC-010 | Changed | `node` → `RemoteDelegation` (A1) | With a choice: parser refusal. Without one: `toPeerRun` launches → `launches`. | DS-001, DS-004 |
| UC-011 | Changed (refusal only) | `parseExistingDelegatedRunInput` (A1) | `runtime_choice` with a run ID → its own refusal text. | DS-001 |
| UC-012 | Passing through | The stored member launch is used for later starts and restores (E9) | Unchanged. The chosen launch is stored as the member launch, so later starts and restores take it. | — |
| UC-013 | New | — | As UC-004..007. The chooser is the delegating agent. | DS-001..004 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `evidence/contract-prototype.mjs` / `.log` | Validates the input contract, matching and strict settings against the real validator | REQ-002..004, AC-004/005 | Contract evidence (A16); the implementation re-creates the logic in owned files | Disposable probe; kept as evidence |
| `evidence/requirements-probe.mjs` / `.log` | Usage parsers (P1) and the validator dropping unknown keys (P2) | REQ-004/005 | Premise for the strict check and the usage rules | Evidence |

## Task Design Health Assessment (Mandatory)

- **Change posture:** `Feature`.
- **Current design issue found:** `No` for the launch logic. One file is too big: `task-delegation.ts` is 516 lines.
- **Structural triggers:**
  - **File over 500 lines.** It fires: `task-delegation.ts` is 516 lines, and the change adds the choice hand-over and the launch list. The response is to extract the new-run work preparation into `new-run-work.ts` (about 55 lines: `prepareWork`, `workText`, `firstLineOf`, `ownNameRefusal`). The launch list goes into its own file. The target is ≤ 480 lines.
  - **A new layer in an ordered policy.** It fires. The response is that the resolver stays the one owner of the order. Matching and checking are their own owners, used by it, and the rules for building a member's record go in one shared file.
  - **The same rule at two entry points** (catalog and in-run). It fires. The response is one matcher, one checker and one member-record builder, used by both.
  - **Silent data loss** (the validator drops settings). It fires for the choice only. The response is a strict key comparison in the checker. Today's paths keep the dropping, which is intended for saved runs (A12 doc comment).
- **Deliberate deviations:** None.
- **Root cause classification:** `No Design Issue Found`. There is also a `File Placement Or Responsibility Drift` in `task-delegation.ts`, which is handled by the split.
- **Refactor needed now:** `Yes`, limited to the `task-delegation.ts` split.
- **Evidence:** A2, A4.
- **Design response:** see the spines and the file mapping.
- **Intentional deferrals and residual risk:**
  - The team read shows the catalog definition's configured runtimes. For an in-run configured placement, swap matching uses the snapshot's recorded runtimes, which can differ. The refusal for an unmatched swap lists each member's configured runtime, so the agent can still correct it (UC-008). Recorded as a known limitation.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- **Contract location:** this section. The founder receives it in the result message with the handoff.

| Record / Message | Stored where / boundary | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| `runtime_choice` (tool input) | Agent → tool (native and MCP) | `runtime`, `model` (strings, given together), `settings` (object, optional) | The whole choice: for an agent its launch, for a team every member not covered otherwise; also the copy's team default | The delegating agent | Parser → matcher |
| | | `swaps[]: {from, runtime, model, settings?}` | Members configured on `from` move to this launch | Delegating agent | Matcher |
| | | `members[]: {name, runtime, model, settings?}` | That member starts on this launch | Delegating agent | Matcher |
| `RuntimeChoice` (domain) | In process: tool service → `TaskDelegation` → root → admission → resolver | `whole: ChoiceLaunch \| null`, `swaps: readonly {from, launch}[]`, `members: readonly {name, launch}[]`, `chooser: string` | The parsed choice plus who made it | The parser (fields) and `TaskDelegation` (chooser) | Matcher, checker, member builder |
| `LaunchConfigurationSource` variant | Run files (agent copy `launchSource`; team `defaultLaunchSource`; member `launchSource`), wire DTO, web | `origin: "delegator"`, `fallbacks: []`, `chooser: string` | Launch values chosen by the delegating agent named `chooser` | Resolver / member builder | Store parser, `launchSourceDtoOf`, the web Settings rows (source label "Chosen by {chooser}"), launch notes, routing draft, the result's launch list |
| `DecisionLaunchSource` | Routing decision log | `"delegator"` | A covered agent whose launch the delegator chose (recorded when routing is on) | `routing-decision-draft` | Decision log validator, the web Decisions view |
| `RoutingCoveredAgent.source` | In process, to the Model Router request | `"delegator"` | A covered agent's source, shown to the router as context | Resolver | `routing-request-text` |
| `delegate_task` result (success) | Tool → agent (native object; MCP `structuredContent` and text) | `launches: [{name, runtime, model, settings?, chosen_by, chooser?, reason?}]` (min 1) | Per agent (each member of a team): what it started on and who chose it. `chosen_by` is one of `delegator`, `agent_default`, `team_default`, `model_router`, `agent_history`, `node_fallback`, `inherited`, `configured`, `not_recorded`. `chooser` is given with `delegator`; `reason` with `model_router`; `settings` when not null | `delegatedLaunchList` | The delegating agent; the web card parser |
| | | `launch_notes` (existing) | Also carries "usage not reported, not checked" for chosen launches (REQ-005) | Checker → placement notes | Agent, card (unchanged) |
| `list_available_agent_runtimes` input | Agent → tool | `runtime?: string` | Read one runtime | Agent | Tool |
| One-runtime answer | Tool → agent | Existing entry shape; each model also has `settings?: [{name, type, values?, minimum?, maximum?, default?, description?}]` | What the model accepts in `settings` | `modelSettingsView` (from the same normalizer as the check) | Agent |
| `list_available_agents` input | Agent → tool | `team?: string` (an address from its own list) | Read that team's members | Agent | Tool |
| Team answer | Tool → agent | `{team: {name, address, members: [{name, coordinator?: true, runtime: string \| null, model: string \| null}]}}` | Members and their configured runtime/model (`null` = not set) | The policy, through the root lister | Agent |

- **Identities and relationships:**
  - A member is identified by its name relative to the team address. The team is identified by `recipient_address`.
  - Swap rules are keyed by `from`. There is at most one rule per `from`, and at most one member choice per name.
  - The source `chooser` is a name, not a reference.
  - The result's `name` for an agent target is the target's name (the basename of its address). For a member, it is the member name.
- **Invariants:**
  - Not every part of the choice may be empty.
  - `runtime` and `model` are given together.
  - `settings` only with a model.
  - `swaps`/`members` only for a team target.
  - Every swap matches at least one member.
  - Every chosen launch passes the checker, or nothing starts.
  - A `delegator` source has no fallbacks: the choice refuses instead of skipping.
  - A member chosen by the whole choice follows the team (`followsTeam: true`, no own source). The team's `defaultLaunchSource` is `delegator`, so the member shows the team's source, as followers do today.
  - A member chosen by a swap or a member choice has its own source `delegator` (`followsTeam: false`).
- **Lifecycle:** the choice exists only during one call. Its effect is stored once, at the start, as the copy's launch records, which are written by the starter as today. Later edits change them as today (UC-012).

**Examples**

```jsonc
// agent
{"recipient_address":"/researcher","description":"…",
 "runtime_choice":{"runtime":"codex_app_server","model":"gpt-5.5","settings":{"reasoning_effort":"high"}}}
// team: all three levels
{"recipient_address":"/software_engineering_team","task_id":"autobyteus-801",
 "runtime_choice":{"runtime":"autobyteus","model":"kimi-k3",
   "swaps":[{"from":"claude_agent_sdk","runtime":"codex_app_server","model":"gpt-5.5"}],
   "members":[{"name":"code_reviewer","runtime":"claude_agent_sdk","model":"claude-opus-5-5","settings":{"effort":"max"}}]}}
// success result (team)
{"delegated":true,"target_kind":"team","target_team_run_id":"…","target_team_coordinator_agent_run_id":"…",
 "launches":[
  {"name":"solution_designer","runtime":"codex_app_server","model":"gpt-5.5","chosen_by":"delegator","chooser":"project_task_manager"},
  {"name":"code_reviewer","runtime":"claude_agent_sdk","model":"claude-opus-5-5","settings":{"effort":"max"},"chosen_by":"delegator","chooser":"project_task_manager"},
  {"name":"api_e2e_engineer","runtime":"autobyteus","model":"kimi-k3","chosen_by":"delegator","chooser":"project_task_manager"}],
 "launch_notes":["api_e2e_engineer: usage of kimi-k3 is not reported by its provider, so it was not checked."]}
// success without a choice (router on)
{"delegated":true,"target_kind":"agent","target_agent_run_id":"…",
 "launches":[{"name":"writer","runtime":"claude_agent_sdk","model":"claude-sonnet-5","chosen_by":"model_router","reason":"Writes prose."}]}
// refusal
{"delegated":false,"message":"Not started: the runtime choice can't be used. Correct it and delegate again:\n- members[code_reviewer].model: Claude does not offer 'opus-9' on this node. Usable models: claude-opus-5-5, claude-sonnet-5.\n- swaps[from claude_agent_sdk].settings.effort: 'ultra' is not allowed for gpt-5.5 (allowed: low, medium, high, xhigh).\n- runtime: Codex's model gpt-5.5 is blocked until 2026-12-14 09:00 UTC (Weekly).\nNothing was started, assigned or sent."}
// stored source
{"origin":"delegator","fallbacks":[],"chooser":"project_task_manager"}
```

### Data Contract Validation

| UC | Flow step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-004 | Agent choice → matched → checked → stored | `runtime_choice` whole | The agent's `launchConfiguration` and `launchSource` delegator | Yes (prototype: "agent choice") |
| UC-005 | Whole team | whole | Team default and source, followers | Yes ("team whole") |
| UC-006 | Swap on the configured runtime; unmatched → refused | swaps, the member's configured runtime | Member launch and own source | Yes ("team swap only", "swap matches nobody") |
| UC-007 | Member choice; unknown or twice → refused | members | Member launch and own source | Yes ("team all three", "unknown member", "member twice") |
| UC-008 | Parse refusals; settings refusals | the input; the model's schema | — | Yes ("model without runtime", "empty choice", "unknown field", "member without model", "settings bad value", "settings unknown key"). **Contract change:** the plain validator keeps `thinking` silently ("validator alone on unknown key"), so a strict comparison was added. |
| UC-009 | Result and card | placement source, peer launches | `launches` | Yes. **Contract change:** the refusal for a wrong value now lists the allowed values, because the validator's own text does not name them ("settings bad value"). |
| UC-010/011 | Choice with `node` or a run ID | input keys | — | Yes (parser) |
| UC-001 | Settings view | the model's schema | — | Yes ("settings view": name, type, values, default) |

- **Checks run:**
  - `env -i PATH="$PATH" node --experimental-transform-types tickets/in-progress/autobyteus-778-delegation-runtime/evidence/contract-prototype.mjs`, run from the worktree root.
  - It used the real `validateModelConfigSchema`, a Claude-shaped schema as `claude-sdk-model-normalizer` builds it, and zod 4.3.6.
  - It was read-only, used no keys and no node. All 20 cases behaved as the table says. The log is `evidence/contract-prototype.log`.
- **Contract changes the validation caused:** the strict key comparison, the allowed values in refusals, and the agent target refusing `swaps`/`members` with a direct text.

## Persisted Data / State Transition Decision

- **Stored subject:** launch sources in run execution-tree files and standalone run metadata, and routing decision records. Each is one small object per agent per copy.
- **Change:** an additive union variant (`delegator` + `chooser`) and an additive decision source value.
- **Readers:** the store parser rejects unknown origins, so old servers can't read new records. Per DESIGN.md rule 9, there is no cross-version promise. New servers read every old record unchanged.
- **Decision:** `Directly Usable — No Migration`. Nothing old changes meaning. The frozen migration copies import the live origin list, so they also accept the new value; it is never in old data.
- **Supports:** the requirements' "Quality and continuity" rule that no stored data is migrated.

## Data-Flow Spine Inventory

| Spine | Scope | UCs | Attached at | Start | End | Governing owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | 003–011, 013 | — | `delegate_task` call | Result to the agent | `TaskDelegation` | The delegation order; where the choice enters and refusals return |
| DS-002 | Bounded local | 004–008 | DS-001 at `CollaboratorLaunchResolver.resolve` | Plans + choice | Entry plans | `CollaboratorLaunchResolver` | The new top layer in the order |
| DS-003 | Bounded local | 004–008 | DS-001 at `resolveDelegationPlacement` (in-run branch) | Snapshot + choice | Snapshot with chosen launches | `RuntimeChoiceSnapshot` (admission) | The same choice on a configured placement |
| DS-004 | Return | 003, 009, 010 | DS-001 at `TaskDelegation` (outcome) | Placement source / peer launches | `launches` in the result | `delegatedLaunchList` | What the agent is told |
| DS-005 | Primary | 001 | — | `list_available_agent_runtimes{runtime}` | One-runtime answer | `AvailableAgentRuntimesService` | Choosing needs the models, settings and usage |
| DS-006 | Primary | 002 | — | `list_available_agents{team}` | Members answer | `CollaboratorCandidatePolicy` | A swap or member choice needs names and configured runtimes |
| DS-007 | Return | 009 | DS-001's result at the conversation card | Tool result segment | Launch list on the card | `toolCardPresentation` | What the founder sees |

**Area:** the files in the Target mapping below.

## Primary Execution Spine(s)

- **DS-001:**

  `delegate_task args → parseDelegateTaskInput (+ runtime choice) → TaskDelegationToolService → TaskDelegation.toNewRun(spawn, runtimeChoice + chooser) → prepareNewRunWork → root resolvePlacement(address, work, folder, choice) → resolveDelegationPlacement → [in-run: chooseInRun(snapshot) (DS-003)] | [catalog: collaborators.catalogTaskSource(choice) → CollaboratorAdmission.sourceFromBase → CollaboratorLaunchResolver.resolve(plans, base, work, choice) (DS-002)] → DelegatedRunStarter → Task link → work packet → markStarted → routing decisions → outcome + delegatedLaunchList (DS-004) → result`

  The refusal branch: `RuntimeChoiceError` (from the matcher or the checker) is caught in `toNewRun` around `resolvePlacement`, and also around `delegatorCatalog.placementAt`, which takes the choice too. It returns `{delegated:false, message}`.

- **DS-005:** `list_available_agent_runtimes{runtime} → listAvailableAgentRuntimes(service, runtime) → service.readOne(kind) → readExternalRuntime | readAutoByteus (with settings) → answer | refusal(known names)`
- **DS-006:** `list_available_agents{team} → listAvailableAgentsFor → context.listTeamMembers(address) → root → CollaboratorCandidatePolicy.teamMembers(port, address) → listEligible entry check → CollaboratorEntryBuilder.build (team plan) → members`

## Return Or Event Spine(s)

- **DS-004** (attached at DS-001's outcome in `TaskDelegation`):
  - local: `placement.source → delegatedLaunchList(source, address) → outcome.launches`;
  - peer: `started.launches → delegatedLaunchList.ofPeer → outcome.launches`;
  - both then `→ toDelegateTaskResult → launches`.
- **DS-007** (attached at the stream segment of the tool result): `segment.result → delegatedLaunchesOfResult (native / MCP / history text) → buildToolCardPresentation.launches → ToolCallIndicator → DelegatedLaunchList`.

## Bounded Local / Internal Spines

**DS-002** (attached at DS-001 at `CollaboratorLaunchResolver.resolve`; owner: the resolver)

`resolve(plans, base, work, choice)`
→ `matchRuntimeChoice(targetOf(plan), choice)` gives the chosen requests per slot key, plus the whole choice.
→ `RuntimeChoiceCheck.check(requests, context, routingOn, routing?.facts)` gives canonical launches and notes, or throws `RuntimeChoiceError`.
→ `checkConfigured`: only candidates of slots that were not chosen, and the team default only when the whole choice is absent.
→ `planSlot`: chosen keys become `{kind:"chosen"}`.
→ The router request lists only uncovered slots, with chosen ones in `covered`, source "delegator".
→ Members: chosen ones go through `chosenMember(layout, chosen)`, the rest as today.
→ `teamLevel`: when there is a whole choice, `chosenTeamLevel(whole)`.

Why it matters: covered members are never routed, are never given fallbacks, and the order stays in one owner.

**DS-003** (attached at DS-001 at `resolveDelegationPlacement`'s in-run branch; owner: `CollaboratorAdmission.chooseOnSnapshot`)

`snapshot source → targetOfSnapshot (member names, configured runtime = recorded launch runtime) → matchRuntimeChoice → RuntimeChoiceCheck.check (context = each member's own workspace and auto-approve) → applyChosenToSnapshot using chosenMember / chosenTeamLevel → placement with the new source and notes`.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The parser makes the raw choice into `RuntimeChoice` and refuses it with `node` or a run ID. `TaskDelegation` adds the chooser and hands the choice, with the work, to the sender root's placement. The placement applies it on either branch. The starter stores the launches it is given. The outcome lists the launches. A choice refusal returns before anything is created. | parser, TaskDelegation, root placement, admission, resolver, starter | TaskDelegation | Runtime facts read, settings view, refusal wording |
| DS-002 | The resolver asks the matcher which slots are chosen, has them checked as one batch, and then treats them as covered by a layer above every configured one. The rest of the order is unchanged for the other slots. | matcher, checker, resolver | Resolver | `LaunchUsabilityCheck`, runtime facts reader |
| DS-003 | The in-run snapshot is matched on its recorded runtimes, checked with the same checker, and rewritten with the same member rules. | admission, matcher, checker, member builder | CollaboratorAdmission | — |
| DS-004 | One function turns a started source (or the peer launches) into the result's launch list. | delegatedLaunchList | — | — |
| DS-005 | One runtime is read with the same steps as the full read; its models get their settings view. | service | AvailableAgentRuntimesService | `modelSettingsView` |
| DS-006 | The team must be in the caller's list. Its plan gives the member names, the coordinator, and the configured runtime and model. | policy, entry builder | CollaboratorCandidatePolicy | — |
| DS-007 | The card parses the result's launches and shows one line, or a folded team list. | parser, presentation, component | toolCardPresentation | i18n labels |

## Spine Actors / Main-Line Nodes

`parseDelegateTaskInput`, `TaskDelegationToolService`, `TaskDelegation`, the root placement (`TeamRunMessageDelivery.resolveDelegationPlacement`, `StandaloneRootRecipientResolver.resolveDelegationPlacement`, both through `resolveDelegationPlacement`), `CollaboratorAdmission`, `CollaboratorLaunchResolver`, `DelegatedRunStarter` (unchanged).

## Ownership Map

```text
RuntimeChoice + RuntimeChoiceError (agent-collaboration/runtime-choice/runtime-choice.ts; planned)
- Decides: nothing. It is the domain shape, and the refusal's wording, built from problem lines.
- Holds: whole / swaps / members / chooser. The error holds its problem lines.
- Used by: the parser (builds it), the matcher, the checker, TaskDelegation (catches the error).
- Does not own: matching (matcher), usability (checker).

matchRuntimeChoice (runtime-choice/runtime-choice-matching.ts; planned)
- Decides: which request applies to each agent (member > swap on the configured runtime > whole); the structural refusals (swaps/members for an agent, an unknown or repeated member, a repeated swap, an unmatched swap with the members' configured runtimes listed).
- Holds: nothing (pure).
- Used by: the resolver (DS-002), CollaboratorAdmission.chooseOnSnapshot (DS-003).
- Does not own: the configured runtime's derivation. Its callers pass a target; the derivation is in `choiceTargetOfPlan` / `choiceTargetOfSnapshot`, which live beside it.

RuntimeChoiceCheck (runtime-choice/runtime-choice-check.ts; planned)
- Decides: whether each chosen launch can run now. It uses LaunchUsabilityCheck with facts always given, exhaustion memory only while routing is on, a strict settings key comparison, and the usage-unknown notes. It also decides the fix text (usable model IDs from the facts, allowed setting values from the settings view).
- Holds: nothing between calls.
- Reads: the runtime facts, from a `ChosenRuntimesReader` port (the facts already read by routing when it is on, else service.readOne per distinct chosen runtime).
- Used by: the resolver, chooseOnSnapshot.
- Does not own: availability, model offer and settings validity rules (LaunchUsabilityCheck, the validator), blocked rules (the facts).

chosen-launch-records (runtime-choice/chosen-launch-records.ts; planned)
- Decides: the record shape of a chosen member (whole → follower; swap/member → own source `delegator`), a chosen agent, and a team with a whole choice (default = whole, source delegator).
- Used by: the resolver, chooseOnSnapshot.

CollaboratorLaunchResolver (collaborators/collaborator-launch-resolver.ts; existing, modified)
- Now: the layer order for catalog plans.
- After: the same order with the chosen layer on top: chosen slots skip their configured checks and the router; the router request lists them as covered with source "delegator".
- Does not own: matching, checking, the chosen record shapes.

CollaboratorAdmission (collaborators/collaborator-admission.ts; existing, modified)
- Now: the catalog source and its notes / decision draft.
- After: passes the choice to the resolver. New: `chooseOnSnapshot(source, choice)` for in-run placements (DS-003). The check's notes become the placement's launch notes.

resolveDelegationPlacement (collaborators/catalog-delegation.ts; existing, modified)
- After: its input has `chooseInRun?: (placement) => Promise<placement>`, which callers pass when there is a choice. The catalog closure carries the choice. A RuntimeChoiceError passes through and is never converted to not-found.

TaskDelegation (execution/task/task-delegation.ts; existing, modified; split)
- After: `toNewRun` takes `runtimeChoice: RuntimeChoiceInput | null`, adds the chooser, passes it to `resolvePlacement` and `delegatorCatalog.placementAt`, and catches RuntimeChoiceError as a refusal. The outcome carries `launches`, for local starts and for peer starts.
- Work preparation moves to new-run-work.ts (no behavior change).

delegatedLaunchList (execution/task/delegated-launch-list.ts; planned)
- Decides: the result's launch entries from a local source (agent: its launch; team: each member, a follower taking the team's source) or from the peer's launches.

AvailableAgentRuntimesService (existing, modified)
- New `readOne(kind)`: covers external runtimes and AutoByteus, and returns a `NodeRuntimesReading` with one entry whose models carry `settings`. It returns null when the runtime is unknown, and an empty report when it is not installed or signed out (`signedOutRuntimes` then says so). `read()`, `readWithSignIn()` and `readRuntime()` are unchanged.

modelSettingsView (llm-management/services/model-config-schema-validation.ts; existing, extended)
- Decides: the agent-facing settings list, from the same `normalizeSchema` the validation uses. This keeps one normalizer.

CollaboratorCandidatePolicy (existing, modified)
- New `teamMembers(port, address)`: the team only when listEligible lists it at that address. The members come from the entry builder (relative name, coordinator, configured runtime/model).

Web: delegationToolResult.ts (planned) parses results; toolCardPresentation (modified) adds `launches`; DelegatedLaunchList.vue (planned) renders them; ToolCallIndicator (modified) mounts it.
```

## Thin Entry Facades / Public Wrappers

| Facade | Owner behind it | Why | Must not own |
| --- | --- | --- | --- |
| `TeamRunCollaborators` / `StandaloneRootCollaborators` / `AgentOrgRunCollaborators` `.catalogTaskSource`, `.chooseOnSnapshot` | CollaboratorAdmission | They bind the root port (existing pattern) | Matching or checking |
| Root `resolvePlacement` closures (root-team-run.ts, standalone-agent-run-root.ts, standalone-root-message-delivery.ts) | resolveDelegationPlacement | Root gate and local placement (existing) | Any choice logic |
| `TaskDelegationToolService` | TaskDelegation / RemoteDelegation | Tool edge | Choice validation beyond the parse |

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk if on the main line |
| --- | --- | --- | --- | --- | --- |
| Runtime facts for chosen runtimes | DS-002/003 | RuntimeChoiceCheck | Read only the chosen runtimes (or reuse routing facts) | Blocked/sign-in checks with routing off | The resolver gains I/O policy |
| Settings view | DS-005, checker fix text | service, checker | One derivation of names, values and defaults | The agent and the refusals say the same | Two normalizers drift |
| Refusal wording | DS-001 | RuntimeChoiceError | One text format | UC-008 | Scattered texts |
| Localization labels | DS-007 | web | "Chosen by {name}" and the existing source labels | REQ-009 | — |

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places searched | Found | Decision | Why new, if new |
| --- | --- | --- | --- | --- | --- |
| Usability of a launch | usable, validateMany, blocked | launch-preferences, model-routing | `LaunchUsabilityCheck` (A10) | Reuse | — |
| Choice validation per agent | submit, choices, launchProblem | model-routing-sessions.ts:126-174 (A13) | The router's per-choice check, facts-only, no settings | Reuse the style only. Its check is router-session-bound and has no settings or availability checks. | RuntimeChoiceCheck wraps LaunchUsabilityCheck instead |
| Strict settings | validateModelConfigSchema, unknown setting | model-config-schema-validation.ts:121 (A12) | Drops undeclared keys by design | Extend with a key comparison in the checker (the validator's contract is kept for saved runs) | — |
| One-runtime read | readRuntime | service:184 (A11) | External only, no settings, no sign-in set | Extend with `readOne` | `readRuntime` keeps its 646 callers' shape |
| Settings view | normalizeSchema, config_schema | validation file:35 | Private normalizer | Extend (export the view) | — |
| Team members | listEligible, entry builder | policy:113, entry-builder:110 (A14, A15) | Both exist | Reuse | — |
| Result parsing in the web | computerToolResult | utils (A9) | `resultRecord` shape logic | Extend: move `resultRecord` to a shared `toolResultRecord.ts` used by both | — |
| Source labels | SOURCE_LABEL_KEY | useRunMemberFacts.ts | Existing keys | Reuse + extend | — |
| Agent name of the delegator | delegatingAgentName | task-delegation.ts:509 | `getAgentTeamAddressBasename(sender.memberAddress)` | Reuse | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| Tool input | `runtime_choice` | Yes | Yes (snake_case at the edge, `RuntimeChoice` inside) | Low | — |
| Source origin | `delegator`, with `chooser` | Yes | Yes (store, DTO, decisions, result `chosen_by`) | Low | — |
| Result list | `launches` | Yes | Same word as peer `launches` | Low | — |
| Member name | relative path name | Yes | Used in input, team read and result | Medium (definition names differ) | The tool texts say "the name list_available_agents shows" |

## Ownership Overlap Check (Mandatory)

**Pass 1**

| Item | Owners | Verdict | Owner chosen | What changes |
| --- | --- | --- | --- | --- |
| Is this launch usable | LaunchUsabilityCheck; router sessions' `launchProblem`; new checker | One owner | LaunchUsabilityCheck. The checker composes it; the router's facts-only check stays router-session scoped (a different subject: a router answer) | The checker never re-implements availability, offer or settings |
| Which members a choice covers | matcher; resolver; snapshot path | One owner | matcher | The resolver and snapshot path call it |
| The record shape of a chosen member | resolver; snapshot path | One owner | chosen-launch-records | Both call it |
| The settings normalization | validator; settings view | One owner | `normalizeSchema` | The view is built from it |
| The delegator's name | routing decision recorder; the new chooser | One owner | `getAgentTeamAddressBasename(sender.memberAddress)` | Same call |
| The launch notes for a placement | `entryPlanLaunchNotes`; checker notes | Separate owners. One explains skipped layers, the other explains unchecked usage. Both go into `launchNotes`. | — | Concatenated in admission |

**Pass 2:** the results list (`delegatedLaunchList`) and `entryPlanLaunchNotes` both read sources, but they produce different subjects (structured list vs prose), so they stay separate. No new overlap.

## Ownership Boundaries

- The tool edge owns the input shape and its structural refusals.
- `TaskDelegation` owns the order and turns refusals into outcomes.
- The roots own the gate and the placement only.
- Admission and the resolver own launch selection.
- The checker owns the choice's runnability.
- The service owns runtime reads.
- Nothing below `TaskDelegation` builds result text.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden bypass | Fix if too thin |
| --- | --- | --- | --- | --- |
| `RuntimeChoiceCheck.check` | LaunchUsabilityCheck, facts reader, strict settings, fix texts | resolver, admission | Calling LaunchUsabilityCheck directly for a choice | Extend the check's input |
| `matchRuntimeChoice` | the order of member > swap > whole | resolver, admission | Inline matching in a root | — |
| `CollaboratorAdmission` | resolver, chooseOnSnapshot | collaborators facades | Roots calling the resolver | — |
| `AvailableAgentRuntimesService.readOne` | runtime steps and caps | tool, facts reader | Tools calling strategies | — |

## Dependency Rules

| From | To | Used by | Rule |
| --- | --- | --- | --- |
| agent-tools/task-delegation (parser) | agent-collaboration/runtime-choice/runtime-choice.ts | DS-001 parse | Allowed |
| execution/task/task-delegation.ts | runtime-choice/runtime-choice.ts (error type) | DS-001 refusal | Allowed |
| collaborators/collaborator-launch-resolver.ts | runtime-choice/{matching, check (type), chosen-launch-records} | DS-002 | Allowed |
| collaborators/collaborator-admission.ts | runtime-choice/{matching, check, chosen-launch-records} | DS-003 | Allowed |
| runtime-choice/runtime-choice-check.ts | launch-preferences/launch-usability-check.ts; available-agent-runtimes (types); llm-management model-config-schema-validation (`modelSettingsView`) | checker | Allowed |
| runtime-choice/* | agent-collaboration/execution/** | — | Forbidden (back edge) |
| runtime-choice/* | model-routing/services/** | — | Forbidden (the facts come in as an argument or port) |
| agent-tools/agent-runtimes | available-agent-runtimes-service | DS-005 | Allowed (existing) |
| web components/conversation/DelegatedLaunchList.vue | utils/delegationToolResult.ts, localization | DS-007 | Allowed |
| web utils/toolCardPresentation.ts | utils/delegationToolResult.ts | DS-007 | Allowed |

- **Runtime pattern contracts:** None.
- **Collaborator injection:**
  - `RuntimeChoiceCheck` is constructed in the composition root that builds `CollaboratorLaunchResolver` and `CollaboratorAdmission`, with `usability` (the same LaunchUsabilityCheck instance) and a `ChosenRuntimesReader` (bound to the AvailableAgentRuntimesService). It is passed by constructor.
  - The resolver receives it as a new constructor dependency; admission does too.
  - No new process-wide binding. `findAvailableAgentRuntimesService()` remains the tool's lookup, as today.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `delegate_task.runtime_choice` | runtime choice | input | team address + member name / from-runtime | nested object; strict |
| `matchRuntimeChoice(target, choice)` | covered agents | pure mapping | `ChoiceTarget {kind, name, members:[{key, name, configuredRuntime}]}` | Returns `{chosen: Map<key, request>, whole}`, or throws |
| `RuntimeChoiceCheck.check({requests, context(key), routingOn, facts})` | runnability | batch check | request keys | Returns `Map<key, AgentLaunchConfiguration>` + notes, or throws. Adds strictness and facts reading to LaunchUsabilityCheck (not a forwarder). |
| `ChosenRuntimesReader.read(kinds)` | facts | read only these runtimes | runtime kinds | Port: in production, the service's `readOne`, merged. Exists so the checker does not import the service and tests can give recorded facts. |
| `CollaboratorAdmission.chooseOnSnapshot(source, choice, folder)` | in-run snapshot | apply | source | — |
| `resolveDelegationPlacement({…, chooseInRun?})` | placement | as before | address | — |
| `TaskDelegation.toNewRun({…, runtimeChoice})` | delegation | as before | — | `runtimeChoice` beside `spawn` |
| `AvailableAgentRuntimesService.readOne(kind)` | one runtime | read | kind | — |
| `CollaboratorCandidatePolicy.teamMembers(port, address)` | team members | read | address from the list | — |
| `MemberCollaborationContext.listTeamMembers(address)` | team members | per-root binding | address | Added beside `listAvailableAgents` in team-root-materializer.ts:114 and standalone-run-agent-context-builder.ts:68 |

## Interface Boundary Check

Every interface has a single responsibility and an explicit identity. Selector risk is Low for all of them. The member name is explicit; the swap is keyed by the from-runtime.

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `agent-tools/task-delegation` | input parse and schema, result | DS-001/004 | Extend |
| `agent-collaboration/runtime-choice` (new folder) | choice shape, matching, check, chosen records | DS-002/003 | Create New |
| `agent-collaboration/collaborators` | order, admission, placement | DS-001..003 | Extend |
| `agent-collaboration/execution/task` | delegation order, result list | DS-001/004 | Extend + split |
| `available-agent-runtimes`, `llm-management` | reads, settings view | DS-005 | Extend |
| `agent-tools/agent-runtimes`, `agent-tools/agent-discovery` | read tools | DS-005/006 | Extend |
| launch source vocabulary (domain, store, DTO, routing decisions) | `delegator` | DS-002 | Extend |
| web conversation | card launches | DS-007 | Extend |

## Draft File Responsibility Mapping

The final mapping is below. Pass 1 put matching and records inside the resolver. Pass 2 moved them out, because the snapshot path needs them too and the resolver would go over 450 lines.

## Reusable Owned Structures Check

| Repeated logic | Shared file | Owner | Why | Redundancy removed? | Overlap removed? | Must not become |
| --- | --- | --- | --- | --- | --- | --- |
| Chosen member/team records | runtime-choice/chosen-launch-records.ts | runtime-choice | Two paths | Yes | Yes | a second resolver |
| Tool result record extraction (web) | utils/toolResultRecord.ts | web utils | computer + delegation | Yes | Yes | a tool registry |
| Settings view | model-config-schema-validation.ts | llm-management | tool + checker | Yes | Yes | — |

## Shared Structure Tightness Check

| Structure | One meaning per field? | Redundant removed? | Overlap risk | Action |
| --- | --- | --- | --- | --- |
| `RuntimeChoice` | Yes | Yes | Low | — |
| `launches` entry | Yes. `chooser` only with `delegator`, `reason` only with `model_router` | Yes | Low | Strict zod discriminated by `chosen_by` |
| source `delegator` variant | Yes | Yes (`fallbacks` is always empty, kept for union uniformity) | Low | — |

## Final File Responsibility Mapping

See the Target mapping. Each new file holds one concern.

## Applied Patterns

- **Layered policy with a top override.** The resolver's existing order gets one more layer, with refuse semantics.
- **Port for I/O.** `ChosenRuntimesReader`.

## Target Subsystem / Folder / File Mapping

Paths are under `autobyteus-server-ts/src/` unless they are prefixed.

| Path | Kind | Change | Owner | Responsibility | Must not contain |
| --- | --- | --- | --- | --- | --- |
| `agent-collaboration/runtime-choice/runtime-choice.ts` | File | Add | domain | `RuntimeChoice`, `ChoiceLaunch`, `RuntimeChoiceError` (problem lines → message) | I/O |
| `agent-collaboration/runtime-choice/runtime-choice-matching.ts` | File | Add | matcher | `ChoiceTarget`, `choiceTargetOfPlan`, `choiceTargetOfSnapshot`, `matchRuntimeChoice` | checks |
| `agent-collaboration/runtime-choice/runtime-choice-check.ts` | File | Add | checker | `RuntimeChoiceCheck`, `ChosenRuntimesReader` port | record shapes |
| `agent-collaboration/runtime-choice/chosen-launch-records.ts` | File | Add | records | `chosenAgent`, `chosenMember`, `chosenTeamLevel`, `delegatorSource` | matching |
| `agent-collaboration/collaborators/collaborator-launch-resolver.ts` | File | Modify | resolver | chosen slot kind; skips; covered source | matching logic |
| `agent-collaboration/collaborators/collaborator-admission.ts` | File | Modify | admission | pass the choice; `chooseOnSnapshot`; merge notes | — |
| `agent-collaboration/collaborators/catalog-delegation.ts` | File | Modify | placement | `chooseInRun` hook | conversion of RuntimeChoiceError |
| `agent-collaboration/collaborators/collaborator-candidate-policy.ts` | File | Modify | policy | `teamMembers` | — |
| `agent-collaboration/collaborators/launch-configuration-notes.ts` | File | Modify | notes | `ORIGIN_LABEL.delegator` | — |
| `agent-collaboration/collaborators/routing-decision-draft.ts` | File | Modify | draft | `delegator` source | — |
| `agent-collaboration/domain/launch-configuration-source.ts` | File | Modify | vocabulary | origin + variant | — |
| `agent-collaboration/domain/agent-team-collaboration-llm-contract.ts` | File | Modify | tool texts | `runtime_choice` description, delegate_task text addition | — |
| `agent-collaboration/delegation/run-tree-records.ts` | File | Modify | DTO map | chooser | — |
| `agent-collaboration/execution/task/task-delegation.ts` | File | Modify (split) | delegation | choice hand-over, refusal, launches | work prep (moved) |
| `agent-collaboration/execution/task/new-run-work.ts` | File | Add | delegation | moved `prepareWork` + helpers + `ownNameRefusal` | new behavior |
| `agent-collaboration/execution/task/delegated-launch-list.ts` | File | Add | result list | from source / peer launches | wording |
| `agent-collaboration/execution/task/task-delegation-command.ts` | File | Modify | outcome | `launches` on the outcome; `DelegatedLaunch` type | — |
| `agent-collaboration/execution/task/delegator-catalog.ts` | File | Modify | fallback | passes the choice | — |
| `agent-collaboration/execution/task/member-task-capability.ts` | File | Modify | port | `resolvePlacement(…, choice)` | — |
| `agent-collaboration/execution/domain/member-execution-context.ts` | File | Modify | context | `listTeamMembers` | — |
| `agent-team-execution/services/team-run-message-delivery.ts` | File | Modify | root | pass the choice (2 calls) | — |
| `agent-team-execution/services/team-run-collaborators.ts` | File | Modify | facade | choice param; `chooseOnSnapshot`; `teamMembers` | — |
| `agent-team-execution/services/team-root-materializer.ts` | File | Modify | root | bind `listTeamMembers` | — |
| `agent-team-execution/domain/root-team-run.ts` | File | Modify | root | closure param; `listTeamMembers` | — |
| `agent-team-execution/task-delegation/task-delegation-result-contract.ts` | File | Modify | result | `launches` schema | — |
| `standalone-agent-run-root/services/{standalone-root-recipient-resolver,standalone-root-collaborators,standalone-root-message-delivery,standalone-run-agent-context-builder}.ts`, `standalone-agent-run-root/domain/standalone-agent-run-root.ts` | Files | Modify | root | the same threading and binding | — |
| `agent-org-execution/services/agent-org-run-collaborators.ts` | File | Modify | facade | choice param; `chooseOnSnapshot`; `teamMembers` | — |
| `remote-collaboration/inbound/remote-delegation-receiver.ts` | File | Modify | peer inbound | passes `null` choice | — |
| `agent-tools/task-delegation/task-delegation-tool-input-parsers.ts` | File | Modify | parser | the zod schema, refusals, `runtimeChoice` | — |
| `agent-tools/task-delegation/task-delegation-tool-parameter-schemas.ts` | File | Modify | schema | the `runtime_choice` OBJECT with nested arrays | — |
| `agent-tools/task-delegation/task-delegation-tool-service.ts` | File | Modify | edge | pass the choice | — |
| `agent-tools/task-delegation/task-delegation-tool-serialization.ts` | File | Modify | edge | `launches` | — |
| `agent-tools/agent-runtimes/list-available-agent-runtimes-contract.ts` (+ tool, MCP provider as needed) | File | Modify | tool | the `runtime` parameter, refusal, description | — |
| `agent-tools/agent-discovery/list-available-agents-contract.ts` (+ tool) | File | Modify | tool | the `team` parameter, answer, refusal (`team` with `node` → refused) | — |
| `available-agent-runtimes/available-agent-runtimes-service.ts`, `available-agent-runtimes-report.ts` | Files | Modify | service | `readOne`; `AvailableModel.settings?` | — |
| `llm-management/services/model-config-schema-validation.ts` | File | Modify | validation | export `modelSettingsView` | — |
| `model-routing/domain/model-routing-types.ts`, `model-routing/stores/routing-decision-log.ts`, `model-routing/services/routing-request-text.ts` | Files | Modify | routing vocab | "delegator" | — |
| `run-history/store/launch-configuration-source-schema.ts` | File | Modify | store | parse `chooser` | — |
| `agent-collaboration/collaborators/collaborator-definition-catalog.ts` (builds `CollaboratorLaunchResolver`) | File | Modify | composition | build `RuntimeChoiceCheck` + reader | — |
| `autobyteus-collaboration-stream-contracts/src/launch-source-dtos.ts` | File | Modify | DTO | union member | — |
| `autobyteus-web/utils/toolResultRecord.ts` | File | Add | web | the shared result record (moved from computerToolResult) | — |
| `autobyteus-web/utils/computerToolResult.ts` | File | Modify | web | use the shared record | — |
| `autobyteus-web/utils/delegationToolResult.ts` | File | Add | web | `delegatedLaunchesOfResult` | — |
| `autobyteus-web/utils/toolCardPresentation.ts` | File | Modify | web | `launches` + witness values | — |
| `autobyteus-web/components/conversation/DelegatedLaunchList.vue` | File | Add | web | one line / folded team list (a disclosure button with `aria-expanded`, folded when > 3 members, 44 px touch rows on phone) | data parsing |
| `autobyteus-web/components/conversation/ToolCallIndicator.vue` | File | Modify | web | mount the list | — |
| `autobyteus-web/utils/runSettings/runMemberTree.ts`, `delegatedLaunchRows.ts`, `components/run-settings/useRunMemberFacts.ts`, `types/modelRouting.ts`, `components/settings/model-routing/ModelRoutingDecisions.vue` | Files | Modify | web | `delegator` source + `chooser` label | — |
| `autobyteus-web/localization/messages/{en,zh-CN}/{runSettings,modelRoutingSettings,workspace}.ts` (+ generated) | Files | Modify | i18n | labels | — |
| `autobyteus-server-ts/docs/modules/agent_tools.md`, `agent_tools_mcp_server.md`, `agent_runtimes.md`, `model_routing.md`, `remote_collaboration.md`; `docs/design/collaboration_model.md` | Files | Modify | docs | REQ-010 | — |
| `launch-preferences/launch-usability-check.ts` | File | Keep | — | reused unchanged | — |
| `agent-collaboration/execution/delegation/delegated-run-starter.ts` | File | Keep | — | stores the source it is given | — |

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `agent-collaboration/runtime-choice/` | Off-spine concern of launch selection | Yes | Low | Four files, one subject. Kept beside `collaborators/` instead of inside it, because `collaborators/` already holds 13 files. |

## Derived Layering

Tool edge → delegation order → root placement → admission/resolver → runtime-choice (pure + checker) → launch-preferences / available-agent-runtimes.

## Legacy Removal Policy (Mandatory)

- **Obsolete paths:** none. The feature is additive. `computerToolResult`'s private `resultRecord` moves to the shared file, with no copy left.
- **Compatibility wrappers kept:** None.

## Removal / Decommission Plan (Mandatory)

| Item | Why unnecessary | Replaced by | Notes |
| --- | --- | --- | --- |
| `resultRecord` / `parseJsonRecord` in `computerToolResult.ts` | Shared with the delegation parser | `toolResultRecord.ts` | Move |
| `prepareWork` and helpers inside `task-delegation.ts` | Moved | `new-run-work.ts` | No behavior change |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why considered | Decision | Plan |
| --- | --- | --- | --- |
| Accept and ignore `runtime_choice` on peer / existing-run calls | Softer | Rejected | Refuse (DEC-003) |
| Keep dropping unknown settings for choices | Matches today's validator | Rejected | Strict comparison |
| Old servers reading the `delegator` source | Mixed versions | N/A | DESIGN.md rule 9 |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Where the choice applies | A top layer in the resolver; chosen slots are never routed | Override the launch after placement | Router calls, decision records and notes would be wrong for covered members |
| Refusal flow | `RuntimeChoiceError` passes through `resolveDelegationPlacement` | A `CollaboratorAddError` subclass | It would become not-found, and the delegator-catalog fallback would try another target |
| Carrying the choice | A parameter beside `work` | A field in `DelegationWork` | `DelegationWork` crosses to peers and the router |

## Change / Refactor Sequence

1. Extract `new-run-work.ts`, with no behavior change; the existing tests pass.
2. Vocabulary: domain origin, store parser, DTO package, notes, draft, routing types and log. Then web types and labels.
3. Settings view and `readOne`. Then the `runtime` parameter of `list_available_agent_runtimes`.
4. The runtime-choice folder: domain, matcher, checker, records, with unit tests (the prototype's cases plus facts and usage cases).
5. The resolver and admission (DS-002/003), and the placement hook.
6. Threading through the roots and facades; the tool parser, schema, service, result; `TaskDelegation` refusal and `launches`.
7. Team read.
8. Web parser, presentation and component.
9. Tool texts and docs.

## Key Tradeoffs

- **The settings check is strict for choices only.** Saved runs keep today's lenient dropping. This avoids breaking restores of runs whose settings a model no longer offers.
- **The team read shows catalog values.** In-run snapshots can differ; the refusal lists the actual configured runtimes. This saves adding a per-root snapshot read for a rare path.
- **The facts are read per chosen runtime, not for the whole node.** This makes it faster and starts no unrelated runtime clients. When routing is on, the facts it already read are reused.

## Risks

- MCP clients may reject a free-form `settings` object inside nested arrays. An early executable check of both transports' tool listing is needed. This is an escalation trigger.
- Reading a runtime's facts adds latency to a delegation with a choice: up to the service's step caps.
- The resolver's size, which has a target.

## Design Walk (Mandatory)

| Walk | Result | What failed and changed |
| --- | --- | --- |
| UC-001 | Pass | — |
| UC-002 | Fixed | The first pass had members on every list entry, which grows every listing. Changed to a `team` parameter and a per-root binding. |
| UC-003 | Pass | Without a choice the resolver takes no new branch; `launches` is added from the same source. |
| UC-004 | Pass | — |
| UC-005 | Fixed | The first pass gave whole-chosen members their own source. Changed them to followers, so the team default and the display match today's follower rule (`delegatedLaunchRows.ts` "ownNotes false"). |
| UC-006 | Pass | The configured runtime is taken before the checks (DEC-005). The prototype's swap cases pass. |
| UC-007 | Fixed | Definition names can repeat in a team (A15). Changed to member names relative to the team address. |
| UC-008 | Fixed | In the first pass the choice was a `SpawnTaskInput` key, which `prepareWork` refuses generically (A2). Changed it to a separate argument. The not-found conversion was checked: `RuntimeChoiceError` passes through. |
| UC-009 | Pass | Old calls have no `launches`, and the parser returns none. |
| UC-010/011 | Pass | Parser refusals happen before `RemoteDelegation` and `toExistingRun`. |
| UC-012 | Pass | — |
| UC-013 | Pass | — |
| Overlap check settled | Pass | — |
| Dependencies used by spine steps | Pass | — |
| Inventory covers the area | Pass | — |

## Guidance For Implementation

- Reproduction to start from: `evidence/contract-prototype.mjs`. Its cases become unit tests of the matcher and the checker.
- Keep `LaunchUsabilityCheck` unchanged. Call it once per choice batch with `facts` set.
- Tests follow TESTING.md:
  - scripted runtime CLIs and recorded usage fixtures (P1) for the blocked, paid-credit and unknown cases;
  - both tool transports;
  - no founder node or real account.
- AC-002/003 need a scripted runtime that records its launch arguments.
