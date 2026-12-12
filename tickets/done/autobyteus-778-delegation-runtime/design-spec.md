# Design Spec — delegate_task takes a runtime choice (autobyteus-778)

## Solution And Approval Basis

- **Current solution revision:** `SR-007`. A founder-approved requirements change (DEC-010): a delegation with `runtime_model` runs as if Model Routing were off. The resolver decides that once; the checker and the in-run path no longer touch routing, and the Model Routing records and pages are no longer changed. SR-006 (passed by ARCH-REV-003) had made one owner read the routing state on both paths and corrected the dependency record. SR-005 before it was a design revision after ARCH-REV-001 (AR-001..009), plus a founder-approved requirements change: the swap rule is removed and the input is named `runtime_model` (DEC-009). The requirements are at SR-007.
- **Approved requirements:** [requirements-doc.md](requirements-doc.md) at SR-007.
  - SR-003 was approved by the Solution Designer within the direction.
  - The SR-005 and SR-007 changes were approved by the founder in this conversation on 2026-12-12; his words are quoted in the requirements' Document status.
- **Behavior-defining supplements:** none.
- **User approval of the design:** not required before review. The founder's standing rule is that an architecture-review Pass counts as design approval. He reviewed the input shape in this conversation and shaped it himself (no swap, the name `runtime_model`, member > team > today).
- **Design status:** `Ready`. ARCH-REV-003 passed SR-006 and ARCH-REV-004 passed SR-007 (both 10/10, 2026-12-12); the latest Pass is the founder's design approval under his standing rule.
- **Investigation notes:** [investigation-notes.md](investigation-notes.md): E1–E12, P1/P2, A1–A16 (SR-004), A17–A22 (SR-005), A23–A24 (SR-006).
- **Authorities read (design reading gate, 2026-12-12):**
  - `references/design-principles.md` (all of it);
  - the worktree's `DESIGN.md` (all of it; rules 7, 9 and 13 apply);
  - `GLOSSARY.md` (the header, Code Names, Model Routing);
  - the `references/design-examples.md` contents;
  - the solution-designer lessons.
- **Review trail:**
  - ARCH-REV-001 reviewed SR-004 and ARCH-REV-002 reviewed SR-005 ([design-review-report.md](design-review-report.md)). Each finding's resolution is listed in "Review Findings Resolution" at the end.
  - Sound and kept: the data contract and prototype, refusal never becoming not-found, the `delegator` source with no migration, and the launch list on the card.
- **Conflicts or discrepancies:** none.

## Current-State Read

**How a delegation picks launches today**

1. `delegate_task` goes to `TaskDelegationToolService` (A1).
2. `TaskDelegation.toNewRun` asks the sender's root for a placement inside the root gate (`resolvePlacement(work, folder)`). There is one closure per root: team (normal and contained-address variants), standalone, and org through the team root (A2).
3. `resolveDelegationPlacement` takes the in-run placement first: the root's own configured placement, else one its address step 2 reaches. That placement is a snapshot with origin `configured`, put in the delegated run's folder (`placementInFolder`). Otherwise it takes a catalog definition: `CollaboratorAdmission.sourceFromBase` builds a plan, and `CollaboratorLaunchResolver.resolve` picks each agent's launch (A3, A4).

**The resolver's order**

For each agent, the first usable layer wins:

1. its own default;
2. the team's default;
3. the Model Router (while Model Routing is on);
4. history, then the node fallback, after an exhausted skip;
5. the inherited launch;
6. otherwise, a refusal.

**Usability**

Usability belongs to `LaunchUsabilityCheck`. It checks:
- that the runtime is available and signed in;
- that the settings are valid;
- "blocked by a used-up limit", only when facts are given (today only when routing is on).

**The routing switch for a delegation** is read once, by `ModelRouterPort.openDelegation()` (model-router.ts:123-135). Off returns null. On returns `{facts, notActiveReason, route}`, where `facts` is the node's runtime report, or null when the read failed or ran past the 40 s budget (model-router.ts:157-170). The resolver reads it once per delegation (collaborator-launch-resolver.ts:113) and passes `routing?.facts` and, only when `routing` is not null, the exhaustion port to `LaunchUsabilityCheck` (:325-327). This is autobyteus-675's rule: "the delegation's one switch reading". The router port and `PROCESS_RUNTIME_EXHAUSTION` reach `createCollaboratorAdmission` today, but only the resolver holds them (collaborator-definition-catalog.ts:31-46, A23).

`LaunchUsabilityCheck` validates each candidate as the run's *current* model (`currentModelIdentifier` = the model, launch-usability-check.ts:179). So the model is found with `findExactCurrent`, not among the models offered for new runs (run-model-selection-service.ts:116-118, A17). For a configured default this is intended. For a delegator's choice it is not: Claude's hidden, redundant `default` would pass. The validator also drops unknown settings silently (P2).

**Records and display**

- Launches are stored per agent and per member as `RecordedMemberLaunch {launchConfiguration, followsTeam, launchSource?}`. The source vocabulary is `LaunchConfigurationSource` (A5). It is stored in run files, sent to the web as the shared DTO (A6), and recorded in routing decisions (`DecisionLaunchSource`, read by the decision log, the statistics and the web Overview/Decisions, A7, A21).
- The tool result has run IDs and sometimes `launch_notes`, but no launches (A8). The conversation card shows none (A9).

**Composition**

`CollaboratorAdmission` (and with it the resolver) is built inside `createProcessRunSupervisor` (process-run-supervisor.ts:130-134). Startup does this at build-studio-server.ts:237. `AvailableAgentRuntimesService` is composed later, at build-studio-server.ts:337, and the standalone application host never composes it (A18).

**Constraints kept**

- Only COLLABORATION_TARGET_NOT_FOUND around the placement leads to the delegator-catalog fallback, and a catalog `CollaboratorAddError` becomes not-found (A2, A3). A choice refusal must never fall through to another target.
- `prepareWork` refuses unknown `SpawnTaskInput` keys (A2).
- `task-delegation.ts` is 516 lines.

There is no structural defect in the launch logic.

## Task Size And Architectural Risk (Mandatory)

- **Task size: `Large`.** About 50 files: server, the contracts package (src and tracked dist), web, glossary and docs. One tool input, a shared DTO union member, a persisted source value, two read tools and a conversation view.
- **Architectural risk: `High`.**
  - A new top layer in the launch resolution order, with refuse-not-fallback semantics.
  - A stored record union and a wire DTO shared with peers and the web.
  - The strict result schema of a tool on two transports.
  - A file over the size limit.
- **Escalation triggers:**
  - Sequence step 0: either MCP client does not accept the nested `runtime_model` schema.
  - A root can't reach the in-run lookup for the team read.
  - A member that starts later or is restored doesn't take its stored launch.
  - The resolver goes over 480 lines.
  - Any of these goes back to the Solution Designer.

## Architecture Investigation Evidence

A1–A16 are recorded in investigation-notes.md under "SR-004"; A17–A22 under "SR-005".

| Source | Path | Observation | Design decision supported | Uncertainty |
| --- | --- | --- | --- | --- |
| A1 | `agent-tools/task-delegation/task-delegation-tool-service.ts:20-31`; `task-delegation-tool-input-parsers.ts:54-74` | The parser picks the subject by its keys; zod strict. | Parse and refuse `runtime_model` here; carry it beside `spawn` | — |
| A2 | `agent-collaboration/execution/task/task-delegation.ts:226-333, 475-516` | Only not-found is caught around the placement; `prepareWork` refuses extra keys; the delegator's name rule is at :509. | Catch `RuntimeChoiceError`; split the file; one name rule | — |
| A3 | `collaborators/catalog-delegation.ts:89-127` | The in-run branch comes first, then `placementInFolder`; a catalog `CollaboratorAddError` becomes not-found. | The required `choice` input and the application order (AR-003) | — |
| A4 | `collaborators/collaborator-launch-resolver.ts` (403 lines); `collaborator-admission.ts:128-166`; the roots' closures (team-run-message-delivery.ts:234-282, standalone-root-recipient-resolver.ts:31-49) | The layer order; `teamLevel` `ownLaunch` (:254); the in-run lookups live inside the closures. | Chosen slots form the top layer; one in-run lookup per root (AR-004) | — |
| A5 | `agent-collaboration/domain/launch-configuration-source.ts`; `run-history/store/launch-configuration-source-schema.ts:21-45` | The origin union and its store parser. | The `delegator` variant | — |
| A6 | `autobyteus-collaboration-stream-contracts/src/launch-source-dtos.ts` and tracked `dist/launch-source-dtos.*`; `delegation/run-tree-records.ts:50-56` | The DTO union; the package exports `dist`. | The DTO member; rebuild `dist` (AR-009) | — |
| A7 | `model-routing/domain/model-routing-types.ts:43-48,109`; `model-routing/stores/routing-decision-log.ts:12` | Closed source sets. | Unchanged at SR-007: a delegation with a choice records no routing decision (DEC-010) | — |
| A8 | `agent-team-execution/task-delegation/task-delegation-result-contract.ts`; serialization | The strict result union. | `launches` | — |
| A9 | `autobyteus-web/utils/toolCardPresentation.ts`, `utils/computerToolResult.ts`, `components/conversation/ToolCallIndicator.vue` | A result-driven card action; parsing across result shapes. | The card's launch list | — |
| A10 | `launch-preferences/launch-usability-check.ts:120-220` | Takes one `context` per call; canonical launches. | One call per distinct context (AR-003) | — |
| A11 | `available-agent-runtimes/available-agent-runtimes-service.ts:110-236` | `readRuntime` covers external runtimes only; models have no settings. | `readOne` | — |
| A12 | `llm-management/services/model-config-schema-validation.ts:35-55,121-143` | The private normalizer; undeclared keys are dropped. | `modelSettingsView`; strict key comparison | — |
| A13 | `agent-tools/model-routing/submit-launch-choices-contract.ts`; `model-routing-sessions.ts:126-174` | A precedent for array-of-object input, refusal lines and the facts-based "does not offer". | Input and refusal style; "offered" from the facts (AR-002) | — |
| A14 | `agent-tools/agent-discovery/list-available-agents-contract.ts`; `collaborator-candidate-policy.ts:113-139` | `listEligible` lists a definition placed in the run at its in-run address. | The team read must resolve like delegation (AR-004) | — |
| A15 | `collaborators/collaborator-entry-builder.ts:23-37,110-137` | Plan members: `address`, `name` (the definition name, may repeat), `agentDefault`; `teamDefault`. | Member name = address relative to the team | — |
| A16 | `evidence/contract-prototype.mjs` / `.log` (rerun at SR-005, 19 cases) | The contract against the real validator. | Data Contract Validation | — |
| A17 | `launch-usability-check.ts:179`; `run-model-selection-service.ts:116-118`; `claude-model-catalog.ts:18-23` | A choice validated as "unchanged" passes a model hidden from new runs. | "Offered" is owned by `RuntimeChoiceCheck` from the facts (AR-002) | — |
| A18 | `agent-execution/runtime/process-run-supervisor.ts:130-134`; `compositions/build-studio-server.ts:237,337`; `standalone-application-host/start-standalone-application-host.ts:239`; `compositions/model-routing-composition.ts:36-39` | The admission is built before the service exists; the standalone host has no service; the router's call-time lookup is the precedent. | Call-time lookup; loud refusal when absent (AR-001) | — |
| A19 | `GLOSSARY.md:1-8, 17, 948-949` | The glossary is the word authority; "Launch choice" = the router's answer; never "copy" in code or UI. | Glossary entries; the name `ChosenLaunchRequest` (AR-005) | — |
| A20 | `app-data-migrations/frozen/server/agent-collaboration/domain/launch-configuration-source.ts:34` | Frozen copies keep their own origin list. | Corrected no-migration reason (AR-007) | — |
| A21 | `model-routing/services/routing-statistics.ts:17,77`; `autobyteus-web/components/settings/model-routing/modelRoutingPresentation.ts:15-25`; `ModelRoutingOverview.vue:116` | Per-source counts, colors and labels, and a hard-coded source list. | AR-006 rows at SR-005; unchanged at SR-007 (DEC-010) | — |
| A22 | Reviewer's module graph (design-review-report.md, Dependency Graph Verdict) | One pre-existing 77-module strongly connected set; the new edges lie inside it (corrected in A24). | Dependency rules note | — |
| A23 | `model-routing/services/model-router.ts:123-135,157-170`; `collaborators/collaborator-launch-resolver.ts:113,325-327`; `collaborators/collaborator-definition-catalog.ts:31-46`; `launch-preferences/launch-fallback-ports.ts:39-41` | `openDelegation` is the delegation's one switch reading: null when off; on, it gives `facts`, which are null after a failed or timed-out read. Only the resolver holds the router and exhaustion ports today. | One routing reading per delegation, opened by the owner of each path and passed to the checker; the checker holds the exhaustion port; null facts → `readOne` (AR-010) | — |
| A24 | `rg "available-agent-runtimes" autobyteus-server-ts/src/agent-execution` → 0 files | `agent-execution → available-agent-runtimes` is a new module edge | Two new module edges, both inside the set (AR-011) | — |

## Intended Change

1. `delegate_task` gains one optional object, `runtime_model`: a whole choice (runtime, model, settings) and/or member choices by name.
2. It is parsed at the tool edge and carried beside the work, as an explicit argument, to the sender root's placement.
3. It is matched (member > whole) and checked as one batch by `RuntimeChoiceCheck`. The check owns "offered for new runs" from the runtime facts, always reads those facts, and checks settings strictly.
4. It is applied as the top launch layer, which refuses instead of falling back, on both the catalog and the in-run paths. A delegation with a choice runs as if Model Routing were off (DEC-010): the router is not asked, its exhaustion memory is not consulted, and no routing decision is recorded.
5. The new stored source is `delegator`.
6. Every successful delegation returns a `launches` list, shown on the conversation card.
7. Reads for choosing: `list_available_agent_runtimes{runtime}` (one runtime, with model settings) and `list_available_agents{team}` (members as the delegation would see them).

## Change Scope (Mandatory)

- **In scope:** UC-001, 002, 004, 005, 007..011, 013 (UC-003 and UC-012 pass through). The areas:
  - the `delegate_task` contract and parser;
  - delegation placement (catalog and in-run) and the roots' in-run lookup;
  - the launch resolver;
  - the launch source vocabulary in store and DTO;
  - the two read tools;
  - the runtime availability read;
  - the settings schema view;
  - the process composition (the facts lookup);
  - the web card and source labels;
  - the glossary, tool texts and docs.
- **Derived consumers of changed shared structures (Principle 14),** re-grepped on 2026-12-12 with `rg "DecisionLaunchSource|LAUNCH_CONFIGURATION_ORIGINS|RunMemberLaunchSource|collaborationLaunchConfigurationSourceDtoSchema"` over server and web src.
  - `LaunchConfigurationSource`:
    - the store parser: extend;
    - `launchSourceDtoOf`: extend;
    - `launch-configuration-notes` `ORIGIN_LABEL`: extend;
    - `routing-decision-draft`'s `decisionSourceOf`: a `delegator` source can't reach it, because a delegation with a choice records no routing decision (DEC-010). It throws an invariant error for `delegator` ("a delegation with runtime_model records no routing decision"), beside today's `configured`/`settings` mapping. This keeps `DecisionLaunchSource` unchanged and compiles against the wider union (raised by the implementation engineer, 2026-12-12);
    - the resolver's `teamLevel` `ownLaunch`: count `delegator`, decided below;
    - `runtime-selection-rule.ts`: builds router sources only; keep;
    - frozen migration copies: keep their own frozen list and never read `delegator` (A20); keep.
  - The DTO union (src and tracked dist): the web `RecordedSource`, `RunMemberLaunchSource`, `SOURCE_LABEL_KEY` and labels: extend. The peer start answer widens; a peer never sends `delegator`.
  - `DecisionLaunchSource`, `RoutingCoveredAgent.source` and their readers (decision log, statistics, request text, web Overview, presentation, Decisions): keep. A delegation with a choice never reaches the router or the decision log (DEC-010), so `delegator` never appears there. This drops the SR-005 changes made for AR-006.
  - `DelegateTaskResultSchema` (MCP outputSchema): extend.
  - `AvailableModel`: `settings` only in `readOne`. The full `read()`, the Agent Runtimes page and the router's facts are unchanged.
- **Deliberately left alone:**
  - Model Router policy and prompts, its decision records, statistics and pages.
  - Peer protocol (FU-002).
  - Definitions and Settings pages.
  - Running delegated runs (autobyteus-777).
  - `toExistingRun`'s behavior, apart from the parser refusal.
  - `LaunchUsabilityCheck` and the validator's lenient key handling for saved runs.
  - DESIGN.md, TESTING.md and RELEASE.md.
- **Follow-ups:** FU-001 and FU-002. None new.

## Terminology

These words are added to `GLOSSARY.md` in this change (AR-005).

- **Runtime choice:** what a delegator passes in `delegate_task`'s `runtime_model` input. The wire name is `runtime_model`; the domain type is `RuntimeChoice`.
  - Its top level (`runtime`, `model`, `settings`) is the **whole choice**: for an agent target, the agent's launch; for a team, every member not named.
  - `members[]` are **member choices**.
- **Member name:** a member's address relative to its team's address, for example `code_reviewer`. It is unique in a team, unlike the definition name.
- **Chosen launch request:** one requested runtime, model and settings (`ChosenLaunchRequest`), before the check. This name is deliberately unlike the glossary's **Launch choice** / `LaunchChoice`, which is the Model Router's answer.
- **Chooser:** the delegating agent's name, the basename of its member address (the same rule as routing decisions' `delegatingAgentName`, task-delegation.ts:509).
- **`delegator` (launch source):** launch values chosen by the delegating agent named `chooser`.
- **Delegation target:** the agent or team a delegation at an address starts: its in-run placement, else its catalog definition. The team read describes this.
- Tool texts, labels and docs say "delegated run" and "task agent", never "copy" (GLOSSARY.md:17). The requirements' "copy" is document shorthand.

## Section Fill Order

As in the template; the sections follow.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `list_available_agent_runtimes` → `service.read()` | `runtime` given → `service.readOne(kind)` → one entry, with each model's `settings`; unknown name → refusal with the known names; without `runtime`, unchanged | DS-005 |
| UC-002 | Changed | `list_available_agents` → `lister()` | `team` given → `MemberCollaborationContext.describeTeam(address)` → the root's `delegationTargetAt(address)` (its in-run lookup, else the admission's catalog plan, never the resolver) → `choiceTargetOf…` → members. Not a listed team → refusal. | DS-006 |
| UC-003 | Passing through | A1–A4 | Unchanged (`choice` = null takes no new branch); the outcome adds `launches` | DS-001, DS-004 |
| UC-004, 005, 007 | New | — | Parser → `toNewRun({…, runtimeChoice})` → root `resolvePlacement(address, work, folder, choice)` → `resolveDelegationPlacement({…, choice, chooseOnSnapshot})`. In-run: lookup → `placementInFolder` → `chooseOnSnapshot` (DS-003). Catalog: `catalogSource(folder, choice)` → resolver (DS-002). → starter (stores launches) → result. | DS-001..003 |
| UC-006 | Removed (SR-005) | — | — | — |
| UC-008 | New | — | Parser, matcher and checker refusals → `RuntimeChoiceError` → `{delegated:false, message}` before the starter, the Task link or files. Facts service missing → refusal. | DS-001 |
| UC-009 | Changed | No launches in the result or on the card | `delegatedLaunchList` → `launches` → web parser → `DelegatedLaunchList` | DS-004, DS-007 |
| UC-010 | Changed | `node` → `RemoteDelegation` | With a choice: parser refusal. Without: peer launches → `launches`. | DS-001, DS-004 |
| UC-011 | Changed (refusal only) | Run-ID parser | `runtime_model` with a run ID → its own refusal | DS-001 |
| UC-012 | Passing through | The stored member launch is used for later starts and restores | Unchanged; the chosen launch is the stored launch | — |
| UC-013 | New | — | As UC-004/005/007; the chooser is the delegating agent | DS-001..004 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `evidence/contract-prototype.mjs` / `.log` | Validates the input, matching and strict settings against the real validator (rerun at SR-005 without swaps) | REQ-002..004, AC-004/005 | Contract evidence (A16); the cases become unit tests | Evidence |
| `evidence/requirements-probe.*` | P1 usage parsers, P2 validator | REQ-004/005 | Premises | Evidence |
| `design-review-report.md`, `architecture-review-revision-record.md` | ARCH-REV-001 | — | Findings resolved below | Reviewer-owned |

## Task Design Health Assessment (Mandatory)

- **Change posture:** `Feature`.
- **Current design issue found:** `No` in the launch logic. `task-delegation.ts` is 516 lines.
- **Structural triggers that fire:**
  - **File over 500 lines.** `new-run-work.ts` takes `prepareWork`, `workText`, `firstLineOf` and `ownNameRefusal` (about 55 lines). The launch list gets its own file. Target ≤ 480 lines.
  - **A new layer in an ordered policy.** The resolver stays the one owner of the order. Matching, checking and record shapes are separate owners it uses.
  - **The same rule at two entry points** (catalog and in-run). One matcher, one checker and one record builder serve both. The choice is a required argument, so no root can drop it (AR-003).
  - **The same fact read at two places.** "What a member at address A is configured with" is needed by the team read and by delegation. One target owner, `choiceTargetOf…`, is fed by one per-root lookup (AR-004).
  - **Silent data loss.** For a choice only, the checker compares keys strictly (P2).
  - **One state read on two paths** (AR-010, simplified by DEC-010). A delegation with a choice runs with Model Routing off, so there is no routing state to read for it. The resolver, which already owns the one reading per delegation, skips `openDelegation()` when a choice is given. `chooseOnSnapshot` never opens routing, and the checker takes no routing reading and holds no exhaustion port. So a choice gets the same verdict on both paths by construction.
  - **A process-wide binding reached at call time** (AR-001). The `ChosenRuntimesReader` looks up `findAvailableAgentRuntimesService()` when a choice is checked, as the Model Router does (model-routing-composition.ts:36-39). Principle 13's conditions:
    1. The binding is set during startup (build-studio-server.ts:337). A choice checked before it exists, or on a host that never binds it (the standalone application host), finds `null`, and the choice is refused with "the runtime report is not available on this server; delegate without runtime_model". It is never checked without facts.
    2. A missing service fails loudly, as that refusal.
    3. The lookup is a leaf read with no callback into collaboration, so it hides no loop.
- **Deliberate deviations:** None.
- **Root cause:** `No Design Issue Found`, plus a `File Placement Or Responsibility Drift` in `task-delegation.ts`, handled by the split.
- **Refactor needed now:** `Yes`, limited to that split.
- **Evidence:** A2, A4, A17, A18.
- **Design response:** see the spines, the ownership and the file mapping.
- **Deferrals and residual risk:** none for the team read: AR-004 is resolved, not deferred.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- **Contract location:** this section. The founder saw and shaped the input in this conversation (2026-12-12).

| Record / Message | Stored where / boundary | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| `runtime_model` (tool input) | Agent → tool (native and MCP) | `runtime`, `model` (given together), `settings` (object, optional) | The whole choice: an agent's launch, or every unnamed team member's; for a team, also the delegated run's team default | The delegating agent | Parser → matcher |
| | | `members[]: {name, runtime, model, settings?}` | That member starts on this launch. Only for a team target. | Delegating agent | Matcher |
| `RuntimeChoice` (domain) | In process: tool service → TaskDelegation → root → admission → resolver | `whole: ChosenLaunchRequest \| null`, `members: readonly {name, request: ChosenLaunchRequest}[]`, `chooser: string` | The parsed choice plus who made it | Parser (fields), TaskDelegation (chooser) | Matcher, checker, record builder |
| `ChoiceTarget` (domain) | In process | `kind`, `name`, `members: [{key, name, coordinator, configured: {runtime, model} \| null}]` | A delegation target as the matcher and the team read see it | `choiceTargetOfPlan` / `choiceTargetOfSnapshot` | Matcher (names), team read (all) |
| `LaunchConfigurationSource` variant | Run files, wire DTO, web | `origin: "delegator"`, `fallbacks: []`, `chooser: string` | Launch values chosen by the delegating agent | Record builder | Store parser, `launchSourceDtoOf`, web Settings rows ("Chosen by {chooser}"), notes, routing draft, result list |
| `delegate_task` result (success) | Tool → agent | `launches: [{name, runtime, model, settings?, chosen_by, chooser?, reason?}]` (min 1; optional in the schema: present on every result that started a new run, absent on a delegation to an existing run, whose result stays exactly as today, with no new field) | Per agent or member: what it started on and who chose it. `chosen_by` is one of `delegator`, `agent_default`, `team_default`, `model_router`, `agent_history`, `node_fallback`, `inherited`, `configured`, `not_recorded`. | `delegatedLaunchList` | Agent; web card |
| | | `launch_notes` (existing) | Also "usage not reported, not checked" for chosen launches | Checker → placement notes | Agent, card |
| `list_available_agent_runtimes` input | Agent → tool | `runtime?: string` | Read one runtime | Agent | Tool |
| One-runtime answer | Tool → agent | Existing entry; models add `settings?: [{name, type, values?, minimum?, maximum?, default?, description?}]` | What a model accepts | `modelSettingsView` | Agent |
| `list_available_agents` input | Agent → tool | `team?: string` (an address from its own list) | Read that team's members | Agent | Tool |
| Team answer | Tool → agent | `{team: {name, address, members: [{name, coordinator?: true, runtime?: string, model?: string}]}}` | Members, and what each would start on as configured for that target. The domain keeps `null`; the tools' compact-result rule omits null fields on both transports, so an omitted `runtime`/`model` means "not set", as the tool description and docs say | `choiceTargetOf…` via the root | Agent |

- **Identities:**
  - A member is identified by its name relative to the team address; the team by `recipient_address`.
  - At most one member choice per name.
  - `chooser` is a name, not a reference.
  - The result's `name`: the target's basename for an agent, the member name for a member.
- **Invariants:**
  - Not both parts empty.
  - `runtime` and `model` together.
  - `settings` only with a model.
  - `members` only for a team.
  - Every chosen launch passes the checker, or nothing starts.
  - A `delegator` source has no fallbacks.
  - A member taking the whole choice follows the team (`followsTeam: true`, no own source); the team's `defaultLaunchSource` is `delegator`, shown for followers as today.
  - A named member has its own source `delegator` (`followsTeam: false`).
- **Configured values in the team read:**
  - in-run placement: each member's recorded launch;
  - catalog: the member's own default, else the team default.
- **Lifecycle:** the choice lives for one call. Its effect is stored once, at the start, as the delegated run's launch records (the starter, as today). Later edits behave as today.

**Examples**

```jsonc
// agent
{"recipient_address":"/researcher","description":"…",
 "runtime_model":{"runtime":"codex_app_server","model":"gpt-5.5","settings":{"reasoning_effort":"high"}}}
// team: whole team plus one named member
{"recipient_address":"/software_engineering_team","task_id":"autobyteus-801",
 "runtime_model":{"runtime":"claude_agent_sdk","model":"opus","settings":{"effort":"high"},
   "members":[{"name":"code_reviewer","runtime":"codex_app_server","model":"gpt-5.5","settings":{"reasoning_effort":"xhigh"}}]}}
// team: only named members (the rest as configured)
{"recipient_address":"/software_engineering_team","description":"…",
 "runtime_model":{"members":[{"name":"implementation_engineer","runtime":"claude_agent_sdk","model":"opus"}]}}
// team read
{"team":"/software_engineering_team"}
→ {"team":{"name":"software_engineering_team","address":"/software_engineering_team","members":[
   {"name":"solution_designer","coordinator":true,"runtime":"claude_agent_sdk","model":"opus"},
   {"name":"implementation_engineer","runtime":"codex_app_server","model":"gpt-5.5"},
   {"name":"api_e2e_engineer"}]}}   // runtime and model omitted = not set
// success result (team, whole + member)
{"delegated":true,"target_kind":"team","target_team_run_id":"…","target_team_coordinator_agent_run_id":"…",
 "launches":[
  {"name":"solution_designer","runtime":"claude_agent_sdk","model":"opus","settings":{"effort":"high"},"chosen_by":"delegator","chooser":"project_task_manager"},
  {"name":"code_reviewer","runtime":"codex_app_server","model":"gpt-5.5","settings":{"reasoning_effort":"xhigh"},"chosen_by":"delegator","chooser":"project_task_manager"}]}
// success without a choice (router on)
{"delegated":true,"target_kind":"agent","target_agent_run_id":"…",
 "launches":[{"name":"writer","runtime":"claude_agent_sdk","model":"sonnet","chosen_by":"model_router","reason":"Writes prose."}]}
// refusal
{"delegated":false,"message":"Not started: runtime_model can't be used. Correct it and delegate again:\n- members[code_reviewer].model: Codex does not offer 'gpt-9' for new runs on this node. Usable models: gpt-5.5, gpt-5.4-mini.\n- settings.effort: 'ultra' is not allowed for opus (allowed: low, medium, high, xhigh, max).\n- runtime: Claude's model opus is blocked until 2026-12-14 09:00 UTC (Weekly).\nNothing was started, assigned or sent."}
// stored source
{"origin":"delegator","fallbacks":[],"chooser":"project_task_manager"}
```

### Data Contract Validation

| UC | Flow step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-004 | Agent choice | whole | The agent's launch and `delegator` source | Yes ("agent choice") |
| UC-005 | Whole team | whole | Team default and source, followers | Yes ("team whole") |
| UC-007 | Named members; unknown or twice → refused; members for an agent → refused | members | Member launch and own source | Yes ("team members only", "team whole and members", "unknown member", "member twice", "agent with members") |
| UC-008 | Parse and settings refusals | input; model schema | — | Yes ("model without runtime", "empty choice", "unknown field", "member without model", "swaps are not part of the contract", "settings bad value", "settings unknown key"). Contract changes from SR-004 kept: strict keys; allowed values in refusals. |
| UC-008 | "Offered for new runs" | facts' model list for the runtime | — | Yes by design (AR-002). The facts are built from `offeredModels`, so a hidden `default` is refused with the usable IDs. Unit-tested with the claude catalog fixture. |
| UC-002 | Team read | in-run snapshot or catalog plan | — | Yes, through `choiceTargetOf…` (AR-004) |
| UC-009 | Result and card | placement source, peer launches | `launches` | Yes |
| UC-010/011 | Choice with `node` or a run ID | input keys | — | Yes (parser) |
| UC-001 | Settings view | model schema | — | Yes ("settings view") |

- **Checks run:** `env -i PATH="$PATH" node --experimental-transform-types tickets/in-progress/autobyteus-778-delegation-runtime/evidence/contract-prototype.mjs`, from the worktree root, rerun at SR-005. It used the real `validateModelConfigSchema` and zod 4.3.6. Read-only, no keys, no node. All 19 cases behaved as intended. The log is `evidence/contract-prototype.log`.
- **Contract changes caused by validation:**
  - SR-004: strict keys, allowed values in refusals, and the direct refusal of members for an agent.
  - SR-005: the swap rule is removed (founder) and the input is named `runtime_model`.

## Persisted Data / State Transition Decision

- **Stored subject:** launch sources in execution-tree files and standalone run metadata. Routing decision records are not changed (DEC-010). Each is one small object per agent per delegated run.
- **Change:** an additive union variant (`delegator` + `chooser`).
- **Readers:** the live store parser rejects unknown origins, so old servers can't read new records. Per DESIGN.md rule 9, there is no cross-version promise. New servers read every old record unchanged. The frozen migration copies keep their own frozen origin list (A20); old data never holds `delegator`, as it never held `model_router`.
- **Decision:** `Directly Usable — No Migration`.
- **Supports:** the requirements' "Quality and continuity" rule.

## Data-Flow Spine Inventory

| Spine | Scope | UCs | Attached at | Start | End | Governing owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | 003–005, 007–011, 013 | — | `delegate_task` call | Result to the agent | `TaskDelegation` | The order: where the choice enters and refusals return |
| DS-002 | Bounded local | 004, 005, 007, 008 | DS-001 at `CollaboratorLaunchResolver.resolve` | Plans + choice | Entry plans | `CollaboratorLaunchResolver` | The top layer |
| DS-003 | Bounded local | 004, 005, 007, 008 | DS-001 at `resolveDelegationPlacement` (in-run branch) | Snapshot in its folder + choice | Snapshot with chosen launches | `CollaboratorAdmission.chooseOnSnapshot` | The same choice on an in-run placement |
| DS-004 | Return | 003, 009, 010 | DS-001 at `TaskDelegation` (outcome) | Placement source / peer launches | `launches` | `delegatedLaunchList` | What the agent is told |
| DS-005 | Primary | 001 | — | `list_available_agent_runtimes{runtime}` | One-runtime answer | `AvailableAgentRuntimesService` | Models, settings and usage for choosing |
| DS-006 | Primary | 002 | — | `list_available_agents{team}` | Members answer | The root's `delegationTargetAt` + `choiceTargetOf…` | Member names and configured runtimes, as delegation sees them |
| DS-007 | Return | 009 | DS-001's result at the card | Tool result segment | Launch list on the card | `toolCardPresentation` | What the founder sees |

**Area:** the files in the Target mapping.

## Primary Execution Spine(s)

- **DS-001:**

  `delegate_task args → parseDelegateTaskInput (+ runtime_model → RuntimeChoice; refusals) → TaskDelegationToolService → TaskDelegation.toNewRun({sender, senderRun, spawn, runtimeChoice}) [chooser added] → prepareNewRunWork → root resolvePlacement(address, work, folder, choice) → resolveDelegationPlacement({…, choice, chooseOnSnapshot, catalogSource}) → (in-run: lookup → placementInFolder → choice ? chooseOnSnapshot : as is) | (catalog: catalogSource(folder, choice) → CollaboratorAdmission.sourceFromBase → CollaboratorLaunchResolver.resolve(plans, base, work, choice)) → DelegatedRunStarter → Task link → work packet → markStarted → routing decisions → outcome + delegatedLaunchList → result`

  `RuntimeChoiceError` is caught in `toNewRun` around `resolvePlacement` and around `delegatorCatalog.placementAt` (which also takes the choice). It returns `{delegated:false, message}`.

- **DS-005:** `list_available_agent_runtimes{runtime} → listAvailableAgentRuntimes(service, runtime) → service.readOne(kind) → readExternalRuntime | readAutoByteus (models with settings) → answer | refusal(known names)`
- **DS-006:** `list_available_agents{team} → listAvailableAgentsFor → context.describeTeam(address) → root.describeTeam(sender, address): address must be an agent_team entry of listAvailable() → root.delegationTargetAt(sender, address) → in-run lookup (the same private method the delegation closure uses) → choiceTargetOfSnapshot | admission.catalogChoiceTarget(port, address) (catalogDefinitionAt + buildPlan, no resolver) → choiceTargetOfPlan → members answer`

## Return Or Event Spine(s)

- **DS-004** (at DS-001's outcome): `placement.source → delegatedLaunchList → outcome.launches`, or `started.launches (peer) → delegatedLaunchList.ofPeer → outcome.launches`; then `→ toDelegateTaskResult`.
- **DS-007** (at the tool-result segment): `segment.result → delegatedLaunchesOfResult (native / MCP / history text, via toolResultRecord) → buildToolCardPresentation.launches → ToolCallIndicator → DelegatedLaunchList`.

## Bounded Local / Internal Spines

**DS-002** (attached at DS-001 at `CollaboratorLaunchResolver.resolve`; owner: the resolver)

`resolve(plans, base, work, choice)`
→ `routing = choice ? null : router.openDelegation()` (DEC-010: with a choice the delegation runs as if Model Routing were off; without one, today's one reading).
→ `matchRuntimeChoice(choiceTargetOfPlan(plan), choice)` gives requests per slot key, plus the whole request.
→ `RuntimeChoiceCheck.check({requests with contexts})` gives canonical launches and notes, or throws.
→ `checkConfigured`: only slots that were not chosen, and the team default only without a whole choice; with `routing` null, as with routing off today (no facts, no exhaustion).
→ `planSlot`: chosen slots become `{kind:"chosen"}`. Unchosen slots follow today's routing-off order: configured defaults, then inherited, then refusal. With routing null there is no router request and no exhausted skip, so no history or node-fallback layer.
→ Members: chosen ones use `chosenMember`.
→ `teamLevel`: a whole choice uses `chosenTeamLevel`; `ownLaunch` counts `delegator`, so a team where every member is named records no team-level "default skipped" note.

**DS-003** (attached at DS-001 at `resolveDelegationPlacement`'s in-run branch, after `placementInFolder`; owner: `CollaboratorAdmission.chooseOnSnapshot`)

`chooseOnSnapshot({address, source, choice})`
→ `choiceTargetOfSnapshot(address, source)`
→ `matchRuntimeChoice`
→ `RuntimeChoiceCheck.check({requests})`, each request with its member's context (workspace and auto-approve from the snapshot launch in the delegated run's folder)
→ `chosenAgent` / `chosenMember` / `chosenTeamLevel`
→ `{source, launchNotes}`.

**Model Routing for a delegation with a choice (DEC-010; replaces SR-006's checker routing rule):**

| Case | Router asked | Facts for the check | Exhaustion memory | Routing decision recorded |
| --- | --- | --- | --- | --- |
| No `runtime_model`, either path | As today | As today | As today | As today (catalog path, routing on) |
| `runtime_model`, catalog path | No (`routing` = null) | `readOne` for each distinct chosen runtime | Not consulted | No (`modelRoutingOn` = false) |
| `runtime_model`, in-run path | No (never opened) | `readOne` for each distinct chosen runtime | Not consulted | No (as today for in-run placements) |
| `readOne` unavailable (no runtime service) or it throws | — | — | — | Refusal: "the runtime report is not available on this server; delegate without runtime_model" (service absent), or "this node's runtimes could not be read (reason); try again or delegate without runtime_model" |

"Blocked by a used-up limit" is still refused for a chosen launch: it comes from the runtime's own usage report, which `readOne` reads. Only the Model Router's remembered exhaustion (autobyteus-646, consulted only with routing on, autobyteus-675) is not used.

**Checker context rule (AR-003):** `LaunchUsabilityCheck.check` takes one context per call. The checker groups requests by distinct `(workspaceRootPath, autoExecuteTools)` and calls it once per group.
- On the catalog path every request shares the delegated run's base context (one call).
- On the in-run path, after `placementInFolder` with a folder, all members share it. Without a folder, members keep their recorded contexts.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The parser makes `runtime_model` into a `RuntimeChoice` and refuses it with `node` or a run ID. `TaskDelegation` adds the chooser and passes the choice to the root's placement as a required argument. The placement applies it on whichever branch answers, in the delegated run's folder. The starter stores the launches. The outcome lists them. Any choice refusal returns before anything is created. | parser, TaskDelegation, root placement, admission, resolver, starter | TaskDelegation | facts lookup, settings view, refusal wording |
| DS-002 | The resolver asks the matcher which slots are chosen, has them checked as a batch, and treats them as covered above every configured layer. Other slots follow today's order. | matcher, checker, resolver | Resolver | `LaunchUsabilityCheck`, facts reader |
| DS-003 | The in-run snapshot, already in its folder, is matched on member names and checked with the same checker, with no routing involved (DEC-010). The snapshot is rewritten with the same record rules. | admission, matcher, checker, records | `CollaboratorAdmission.chooseOnSnapshot` | — |
| DS-004 | One function turns the started source, or the peer's launches, into the list. | `delegatedLaunchList` | — | — |
| DS-005 | One runtime is read with the full read's steps; its models get the settings view. | service | Service | `modelSettingsView` |
| DS-006 | The team must be in the caller's list. The root finds the target as delegation would, and the same target functions give names, the coordinator and configured values. | root, admission, target functions | Root's `delegationTargetAt` | — |
| DS-007 | The card parses the result's launches and shows one line, or a folded team list. | parser, presentation, component | toolCardPresentation | labels |

## Spine Actors / Main-Line Nodes

`parseDelegateTaskInput`, `TaskDelegationToolService`, `TaskDelegation`, the root placement (`TeamRunMessageDelivery.resolveDelegationPlacement` and its contained variant, `StandaloneRootRecipientResolver.resolveDelegationPlacement`), `resolveDelegationPlacement`, `CollaboratorAdmission`, `CollaboratorLaunchResolver`, `DelegatedRunStarter` (unchanged).

## Ownership Map

```text
RuntimeChoice, ChosenLaunchRequest, RuntimeChoiceError (agent-collaboration/runtime-choice/runtime-choice.ts; planned)
- Decides: the refusal wording from problem lines ("Not started: runtime_model can't be used … Nothing was started, assigned or sent.").
- Holds: whole, members, chooser; the error holds its lines.
- Used by: the parser, matcher, checker, TaskDelegation.
- Does not own: matching, usability.

choice targets and matching (runtime-choice/runtime-choice-matching.ts; planned)
- Decides:
  - `choiceTargetOfPlan(plan)` and `choiceTargetOfSnapshot(address, source)`: member names, coordinator, and configured runtime/model per kind of target. This is the one owner of "what a member at this target is configured with".
  - `matchRuntimeChoice(target, choice)`: member > whole; refuses members for an agent, unknown names (listing the members) and repeated names.
- Used by: the resolver (DS-002), chooseOnSnapshot (DS-003), the team read (DS-006).

RuntimeChoiceCheck (runtime-choice/runtime-choice-check.ts; planned)
- Decides, for each chosen launch request:
  - the runtime is in the facts (else "not available on this node", or "signed out" from `signedOutRuntimes`);
  - the model is in the facts' model list for that runtime, which is the offered-for-new-runs list (AR-002), else refused with the usable, unblocked IDs;
  - not blocked (facts), with the reset time;
  - LaunchUsabilityCheck's verdict, grouped by context, for availability and settings validity, giving the canonical launch;
  - strict settings: every requested key is in the canonical config, else refused with the model's setting names; an invalid value is refused with its allowed values;
  - usage-unknown notes.
- Holds by constructor: `LaunchUsabilityCheck` and the `ChosenRuntimesReader` port.
- Reads: `readOne` per distinct chosen runtime through the reader, merged, and passes them to `LaunchUsabilityCheck` as `facts` with `exhaustion: null`. With no service: RuntimeChoiceError "the runtime report is not available on this server; delegate without runtime_model". A failed read: RuntimeChoiceError naming the reason.
- Does not own: Model Routing (it never reads the switch), availability, settings validation, blocked derivation.

chosen launch records (runtime-choice/chosen-launch-records.ts; planned)
- Decides: `chosenAgent`, `chosenMember` (named → own `delegator` source; whole → follower) and `chosenTeamLevel` (default = whole, source `delegator`).

CollaboratorLaunchResolver (existing, modified): as DS-002. Owns the rule that a delegation with a choice opens no routing (DEC-010). Does not own matching, checks or record shapes.

CollaboratorAdmission (existing, modified)
- Passes the choice to the resolver.
- Holds the `RuntimeChoiceCheck`.
- New `chooseOnSnapshot({address, source, choice}) → {source, launchNotes}` (DS-003). It never opens routing.
- New `catalogChoiceTarget(port, address) → ChoiceTarget | null`: catalogDefinitionAt + buildPlan + choiceTargetOfPlan, no launch resolution.
- Merges the check's notes into the placement's launch notes.

resolveDelegationPlacement (catalog-delegation.ts; existing, modified)
- Input adds the required `choice: RuntimeChoice | null` and `chooseOnSnapshot(input) → Promise<{source, launchNotes}>`. `catalogSource(workspaceRootPath, choice)` takes the choice as an argument.
- Order: refusals (self, own team) → in-run lookup → `placementInFolder` → (choice ? `chooseOnSnapshot` : as is) | catalog with the choice.
- `RuntimeChoiceError` passes through and is never converted.

Roots (team-run-message-delivery.ts, standalone-root-recipient-resolver.ts; existing, modified)
- Each root's in-run lookup moves out of the closure into one private `inRunPlacementAt(sender, address)`, used by delegation and by the new `delegationTargetAt(sender, address)`. The team root keeps its contained-address variant inside the same method.
- `resolveDelegationPlacement(…, choice)` passes the choice and `collaborators.chooseOnSnapshot`.

CollaboratorCandidatePolicy: unchanged. The team read checks the address against `listAvailable()` in the root.

TaskDelegation (existing, modified; split)
- `toNewRun` takes `runtimeChoice`, adds the chooser, passes the choice on, catches `RuntimeChoiceError`, and puts `launches` in the outcome (local and peer).

delegatedLaunchList (execution/task/delegated-launch-list.ts; planned)
- Builds the result entries.

AvailableAgentRuntimesService (existing, modified)
- `readOne(kind)`: covers external runtimes and AutoByteus. It returns a one-entry `NodeRuntimesReading` with model `settings`, built from `offeredModels`. It returns null for an unknown kind.

modelSettingsView (model-config-schema-validation.ts; existing, extended)
- One normalizer for the view and the check.

ProcessRunSupervisor (agent-execution/runtime/process-run-supervisor.ts; existing, modified)
- `createCollaboratorAdmission(…)` also gets the `ChosenRuntimesReader`, built as the call-time lookup.

createCollaboratorAdmission (collaborator-definition-catalog.ts; existing, modified)
- Builds one `RuntimeChoiceCheck` from the same `LaunchUsabilityCheck` and the reader.
- Gives the check to the resolver and to the admission. The router port stays the resolver's only, as today.

Web: toolResultRecord.ts (shared), delegationToolResult.ts, toolCardPresentation.launches, DelegatedLaunchList.vue, ToolCallIndicator; run-settings source labels.
```

## Thin Entry Facades / Public Wrappers

| Facade | Owner behind it | Why | Must not own |
| --- | --- | --- | --- |
| `TeamRunCollaborators`, `StandaloneRootCollaborators`, `AgentOrgRunCollaborators` (`catalogTaskSource(…, choice)`, `chooseOnSnapshot`, `catalogChoiceTarget`) | CollaboratorAdmission | They bind the root port | Matching or checking |
| The root `resolvePlacement` closures (root-team-run.ts, standalone-agent-run-root.ts, standalone-root-message-delivery.ts) | Root placement | Gate, local placement | Choice logic |
| `MemberCollaborationContext.describeTeam` | The root's `describeTeam` | Per-root binding, like `listAvailableAgents` | Target logic |
| `TaskDelegationToolService` | TaskDelegation / RemoteDelegation | Tool edge | Validation beyond the parse |

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk if on the main line |
| --- | --- | --- | --- | --- | --- |
| Runtime facts for chosen runtimes | DS-002/003 | RuntimeChoiceCheck | `readOne` for the chosen runtimes; refuse when absent or failed | Blocked, sign-in and offered checks with routing off | The resolver gains I/O and composition order |
| Settings view | DS-005, checker | Service, checker | One derivation | Agent and refusals agree | Two normalizers |
| Refusal wording | DS-001 | RuntimeChoiceError | One format | UC-008 | Scattered texts |
| Labels | DS-007, Overview | Web | "Chosen by {name}", "Delegating agent" | REQ-008/009 | — |

## Existing Capability / Subsystem Reuse Check

| Need | Found | Decision | Why new, if new |
| --- | --- | --- | --- |
| Usability (availability, settings) | `LaunchUsabilityCheck` (A10) | Reuse for availability and settings | — |
| Offered for new runs | Validator's `offeredModels` branch (A17); router sessions' facts check (A13) | The checker owns it from the facts (built from `offeredModels`) | LaunchUsabilityCheck validates as "unchanged" by design for defaults |
| Strict settings | Validator drops keys (A12) | Key comparison in the checker | — |
| One-runtime read | `readRuntime` (A11) | Extend with `readOne` | Keeps 646's callers' shape |
| Service lookup | `findAvailableAgentRuntimesService` + the router precedent (A18) | Reuse | — |
| In-run lookup for the read | The roots' `resolveInRun` closures (A4) | Extract a private method, reuse | — |
| Catalog plan for the read | `catalogDefinitionAt` + `buildPlan` (admission) | Reuse | — |
| Web result record | `computerToolResult.resultRecord` | Move to `toolResultRecord.ts` | — |
| Delegator's name | task-delegation.ts:509 | Reuse | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| Tool input | `runtime_model` (wire) / runtime choice (domain word, `RuntimeChoice`) | Yes | Yes, through the glossary entry | Low | Glossary |
| One requested launch | `ChosenLaunchRequest` | Yes | Yes | Low (unlike `LaunchChoice`) | Renamed from `ChoiceLaunch` |
| Source | `delegator` + `chooser` | Yes | Yes | Low | Glossary |
| Result list | `launches` | Yes | Same as peer launches | Low | — |
| Member name | relative path | Yes | Input, read, result | Medium | Tool texts: "the name list_available_agents shows" |
| New run | "delegated run" / "task agent" in texts | Yes | Per the glossary | Low | No "copy" in texts or labels |

## Ownership Overlap Check (Mandatory)

**Pass 1**

| Item | Owners | Verdict | Owner chosen | What changes |
| --- | --- | --- | --- | --- |
| Availability and settings validity | LaunchUsabilityCheck; checker | One owner | LaunchUsabilityCheck | The checker composes it |
| Offered for new runs, for a choice | LaunchUsabilityCheck ("unchanged" path); checker via facts | One owner | RuntimeChoiceCheck, from facts built from `offeredModels` | Stated; tested with the claude `default` case |
| Which members a choice covers | matcher | One owner | matcher | — |
| A target's member names and configured values | team read; matcher | One owner | `choiceTargetOf…`, fed by the root's one in-run lookup | The team read and delegation use the same lookup and functions |
| The in-run placement at an address | delegation closure; team read | One owner | The root's `inRunPlacementAt` | Extracted |
| Chosen member records | resolver; snapshot path | One owner | chosen-launch-records | — |
| Settings normalization | validator; view | One owner | `normalizeSchema` | — |
| Delegator's name | decisions; chooser | One owner | `getAgentTeamAddressBasename(sender.memberAddress)` | — |
| Launch notes | `entryPlanLaunchNotes`; checker notes | Separate owners (skipped layers vs unchecked usage) | — | Concatenated in admission |
| Domain words | glossary; design | One owner | GLOSSARY.md | Entries added |
| Whether Model Routing takes part in a delegation | resolver | One owner | The resolver: `openDelegation()` only without a choice (DEC-010) | The checker and `chooseOnSnapshot` never touch routing |

**Pass 2:** the results list and `entryPlanLaunchNotes` produce different subjects. The facts reader and the router's `readNodeRuntimes` both look up the same service, but serve different readers (a choice vs the router), so they stay separate. No new overlap.

## Ownership Boundaries

- The tool edge owns the input shape and its structural refusals.
- `TaskDelegation` owns the order and turns refusals into outcomes.
- The roots own the gate, their in-run lookup, and their binding.
- Admission and the resolver own launch selection.
- The checker owns a choice's runnability.
- The service owns runtime reads.
- Nothing below `TaskDelegation` builds result text.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden bypass | Fix if too thin |
| --- | --- | --- | --- | --- |
| `RuntimeChoiceCheck.check` | LaunchUsabilityCheck, facts reader, offered/strict rules, fix texts | Resolver, admission | Calling LaunchUsabilityCheck for a choice | Extend the input |
| `matchRuntimeChoice` / `choiceTargetOf…` | member > whole; target facts | Resolver, admission, root team read | Inline name matching or configured-value derivation elsewhere | — |
| `CollaboratorAdmission` | resolver, chooseOnSnapshot, catalogChoiceTarget | Facades | Roots calling the resolver or the entry builder | — |
| A root's `inRunPlacementAt` | Its in-run rules (contained, step 2) | Its delegation and team read | A second lookup | — |
| `AvailableAgentRuntimesService.readOne` | Runtime steps and caps | Tool, facts reader | Strategies from tools | — |

## Dependency Rules

| From | To | Used by | Rule |
| --- | --- | --- | --- |
| agent-tools/task-delegation (parser) | agent-collaboration/runtime-choice/runtime-choice.ts | Parse | Allowed |
| execution/task/task-delegation.ts | runtime-choice/runtime-choice.ts | Refusal | Allowed |
| collaborators/collaborator-launch-resolver.ts | runtime-choice/{matching, check (type), chosen-launch-records} | DS-002 | Allowed |
| collaborators/collaborator-admission.ts | runtime-choice/{matching, check, chosen-launch-records} | DS-003, read | Allowed |
| runtime-choice/runtime-choice-check.ts | launch-preferences/launch-usability-check.ts; available-agent-runtimes (types only); llm-management `modelSettingsView` | Checker | Allowed |
| agent-execution/runtime/process-run-supervisor.ts | available-agent-runtimes `findAvailableAgentRuntimesService` (lookup at call time) | Reader composition | Allowed (a new module edge, A24) |
| runtime-choice/* | agent-collaboration/execution/**, model-routing/**, available-agent-runtimes service value | — | Forbidden (back edge or hidden I/O; facts come through the port) |
| agent-tools/agent-runtimes, agent-discovery | service / member context | DS-005/006 | Allowed |
| web DelegatedLaunchList.vue | utils/delegationToolResult.ts, localization | DS-007 | Allowed |

- **Module cycles:** `autobyteus-server-ts/src` already forms one strongly connected set of all 77 top folders (A22). Two module edges are new:
  - `agent-collaboration → available-agent-runtimes` (type-only);
  - `agent-execution → available-agent-runtimes` (the supervisor's call-time lookup; no file under `agent-execution/` imports it today, A24).
  Both lie inside that set, so no cycle is created or grown.
- **Runtime pattern contracts:** None.
- **Injection:**
  - `RuntimeChoiceCheck` is built in `ProcessRunSupervisor` beside `createCollaboratorAdmission`, from the same `LaunchUsabilityCheck` inputs, and a `ChosenRuntimesReader` that looks the service up at call time.
  - The resolver and admission receive the check by constructor.
  - The process-wide binding used is the existing `findAvailableAgentRuntimesService()`; Principle 13's conditions are under Task Design Health.
  - The standalone application host gets the same supervisor code. It has no service, so a choice is refused there.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `delegate_task.runtime_model` | runtime choice | Input | Team address + member name | Nested object; strict |
| `choiceTargetOfPlan(plan)` / `choiceTargetOfSnapshot(address, source)` | target | Members and configured values | Plan / snapshot | Pure |
| `matchRuntimeChoice(target, choice)` | covered agents | Mapping | `ChoiceTarget` | Pure; throws |
| `RuntimeChoiceCheck.check({requests: [{key, request, context}]})` | runnability | Batch check | Request keys | Returns `Map<key, AgentLaunchConfiguration>` + notes, or throws. Never reads Model Routing. |
| `new RuntimeChoiceCheck({usability, reader})` | composition | Ports | — | — |
| `ChosenRuntimesReader.read(kinds)` | facts | Read only those runtimes | Kinds | Returns null when the service is absent; throws when a read fails |
| `ModelRouterPort.openDelegation()` (existing) | routing reading | One per delegation | — | Called only by the resolver, and only when the delegation has no choice (DEC-010) |
| `CollaboratorAdmission.chooseOnSnapshot({address, source, choice}) → {source, launchNotes}` | in-run snapshot | Apply | address + source | One signature everywhere |
| `CollaboratorAdmission.catalogChoiceTarget(port, address)` | catalog target | Describe | address | No resolution |
| `resolveDelegationPlacement({…, choice, chooseOnSnapshot, catalogSource(folder, choice)})` | placement | Required choice | address | — |
| `TaskDelegation.toNewRun({…, runtimeChoice})` | delegation | Beside spawn | — | — |
| `AvailableAgentRuntimesService.readOne(kind)` | one runtime | Read | kind | — |
| `MemberCollaborationContext.describeTeam(address)`, root `describeTeam` / `delegationTargetAt` | team members | Read | address from the list | Bound in team-root-materializer.ts:114 and standalone-run-agent-context-builder.ts:68 |

## Interface Boundary Check

Every interface has a single responsibility and an explicit identity, and its selector risk is Low. No interface has optional behavior selected by whether a callback is present: the choice is a required argument, and the snapshot applier is a required collaborator.

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `agent-tools/task-delegation` | Parse, schema, result | DS-001/004 | Extend |
| `agent-collaboration/runtime-choice` (new) | Shape, targets, matching, check, records | DS-002/003/006 | Create New |
| `agent-collaboration/collaborators` | Order, admission, placement | DS-001..003 | Extend |
| `agent-collaboration/execution/task` | Delegation order, result list | DS-001/004 | Extend + split |
| Team and standalone roots | In-run lookup, read binding | DS-001/006 | Extend |
| `available-agent-runtimes`, `llm-management` | Reads, settings view | DS-005 | Extend |
| `agent-execution/runtime` | Composition | — | Extend |
| Source vocabulary (domain, store, DTO) | `delegator` | DS-002 | Extend |
| Web conversation and run settings | Card, labels | DS-007 | Extend |
| Glossary and docs | Words, texts | — | Extend |

## Draft File Responsibility Mapping

The final mapping is below. Pass 1 put matching inside the resolver; it moved out because the snapshot path and the team read need it.

## Reusable Owned Structures Check

| Logic | Shared file | Owner | Why | Redundancy removed? | Overlap removed? | Must not become |
| --- | --- | --- | --- | --- | --- | --- |
| Targets + matching | runtime-choice-matching.ts | runtime-choice | Resolver, snapshot, read | Yes | Yes | A second resolver |
| Chosen records | chosen-launch-records.ts | runtime-choice | Two paths | Yes | Yes | — |
| Result record (web) | toolResultRecord.ts | Web utils | Computer + delegation | Yes | Yes | A tool registry |
| Settings view | model-config-schema-validation.ts | llm-management | Tool + checker | Yes | Yes | — |

## Shared Structure Tightness Check

| Structure | One meaning per field? | Redundant removed? | Overlap risk | Action |
| --- | --- | --- | --- | --- |
| `RuntimeChoice` | Yes | Yes | Low | — |
| `ChoiceTarget` | Yes | Yes | Low | `configured` null = not set |
| `launches` entry | Yes | Yes | Low | Strict zod by `chosen_by` |
| `delegator` variant | Yes | Yes | Low | — |

## Final File Responsibility Mapping

See the Target mapping.

## Applied Patterns

- A layered policy with a top override.
- A port for I/O (`ChosenRuntimesReader`), with the binding looked up at call time.

## Target Subsystem / Folder / File Mapping

Paths are under `autobyteus-server-ts/src/` unless they are prefixed.

| Path | Kind | Change | Owner | Responsibility | Must not contain |
| --- | --- | --- | --- | --- | --- |
| `agent-collaboration/runtime-choice/runtime-choice.ts` | File | Add | domain | `RuntimeChoice`, `ChosenLaunchRequest`, `RuntimeChoiceError` | I/O |
| `agent-collaboration/runtime-choice/runtime-choice-matching.ts` | File | Add | targets, matcher | `ChoiceTarget`, `choiceTargetOfPlan`, `choiceTargetOfSnapshot`, `matchRuntimeChoice` | Checks |
| `agent-collaboration/runtime-choice/runtime-choice-check.ts` | File | Add | checker | `RuntimeChoiceCheck`, `ChosenRuntimesReader` | Record shapes |
| `agent-collaboration/runtime-choice/chosen-launch-records.ts` | File | Add | records | `chosenAgent`, `chosenMember`, `chosenTeamLevel`, `delegatorSource` | Matching |
| `agent-collaboration/collaborators/collaborator-launch-resolver.ts` | File | Modify | resolver | Chosen slots; skips; covered source; `ownLaunch` | Matching |
| `agent-collaboration/collaborators/collaborator-admission.ts` | File | Modify | admission | Choice to the resolver; `chooseOnSnapshot`; `catalogChoiceTarget`; notes | — |
| `agent-collaboration/collaborators/collaborator-definition-catalog.ts` | File | Modify | composition helper | `createCollaboratorAdmission` takes the reader, builds the one `RuntimeChoiceCheck` with `PROCESS_RUNTIME_EXHAUSTION`, and gives the check and the router port to the resolver and the admission | — |
| `agent-collaboration/collaborators/catalog-delegation.ts` | File | Modify | placement | Required choice; order; applier | Error conversion |
| `agent-collaboration/collaborators/launch-configuration-notes.ts` | File | Modify | notes | `ORIGIN_LABEL.delegator` | — |
| `agent-collaboration/collaborators/routing-decision-draft.ts` | File | Modify | draft | `decisionSourceOf` throws an invariant error for `delegator` (DEC-010) | A `delegator` decision source |
| `agent-collaboration/domain/launch-configuration-source.ts` | File | Modify | vocabulary | Origin + variant | — |
| `agent-collaboration/domain/agent-team-collaboration-llm-contract.ts` | File | Modify | tool texts | `runtime_model` text ("delegated run", "task agent") | "copy" |
| `agent-collaboration/delegation/run-tree-records.ts` | File | Modify | DTO map | `chooser` | — |
| `agent-collaboration/execution/task/task-delegation.ts` | File | Modify (split) | delegation | Choice hand-over, refusal, launches | Work prep |
| `agent-collaboration/execution/task/new-run-work.ts` | File | Add | delegation | Moved work preparation | New behavior |
| `agent-collaboration/execution/task/delegated-launch-list.ts` | File | Add | result list | Entries | Wording |
| `agent-collaboration/execution/task/task-delegation-command.ts` | File | Modify | outcome | `launches`, `DelegatedLaunch` | — |
| `agent-collaboration/execution/task/delegator-catalog.ts` | File | Modify | fallback | Passes the choice | — |
| `agent-collaboration/execution/task/member-task-capability.ts` | File | Modify | port | `resolvePlacement(…, choice)` | — |
| `agent-collaboration/execution/domain/member-execution-context.ts` | File | Modify | context | `describeTeam` | — |
| `agent-execution/runtime/process-run-supervisor.ts` | File | Modify | composition | Builds `RuntimeChoiceCheck` with the call-time reader | — |
| `agent-team-execution/services/team-run-message-delivery.ts` | File | Modify | root | `inRunPlacementAt`; choice (both variants); `describeTeam` / `delegationTargetAt` | — |
| `agent-team-execution/services/team-run-collaborators.ts`, `team-root-materializer.ts`, `team-flat-execution-callbacks.ts`, `member-team-context-builder.ts` (the existing callback forwarding for `describeTeam`), `agent-team-execution/domain/root-team-run.ts` | Files | Modify | root | Threading, facades, binding | — |
| `agent-team-execution/task-delegation/task-delegation-result-contract.ts` | File | Modify | result | `launches` | — |
| `standalone-agent-run-root/services/{standalone-root-recipient-resolver,standalone-root-collaborators,standalone-root-message-delivery,standalone-run-agent-context-builder}.ts`, `standalone-agent-run-root/domain/standalone-agent-run-root.ts` | Files | Modify | root | The same | — |
| `agent-org-execution/services/agent-org-run-collaborators.ts` | File | Modify | facade | Choice; `chooseOnSnapshot`; `catalogChoiceTarget` | — |
| `remote-collaboration/inbound/remote-delegation-receiver.ts` | File | Modify | peer inbound | `null` choice | — |
| `agent-tools/task-delegation/{task-delegation-tool-input-parsers,task-delegation-tool-parameter-schemas,task-delegation-tool-service,task-delegation-tool-serialization}.ts` | Files | Modify | edge | Parse, schema, service, result | — |
| `agent-tools/agent-runtimes/list-available-agent-runtimes-contract.ts` (+ tool, MCP provider) | Files | Modify | tool | `runtime` | — |
| `agent-tools/agent-discovery/list-available-agents-contract.ts` (+ tool) | Files | Modify | tool | `team`; `team` with `node` refused | — |
| `available-agent-runtimes/available-agent-runtimes-service.ts`, `available-agent-runtimes-report.ts` | Files | Modify | service | `readOne`; `AvailableModel.settings?` | — |
| `llm-management/services/model-config-schema-validation.ts` | File | Modify | validation | `modelSettingsView` | — |
| `run-history/store/launch-configuration-source-schema.ts` | File | Modify | store | `chooser` | — |
| `autobyteus-collaboration-stream-contracts/src/launch-source-dtos.ts` and tracked `dist/launch-source-dtos.{js,d.ts,js.map,d.ts.map}` | Files | Modify / rebuild | DTO | Union member | — |
| `autobyteus-web/utils/toolResultRecord.ts` | File | Add | web | Shared result record | — |
| `autobyteus-web/utils/computerToolResult.ts` | File | Modify | web | Uses the shared record | — |
| `autobyteus-web/utils/delegationToolResult.ts` | File | Add | web | `delegatedLaunchesOfResult` | — |
| `autobyteus-web/utils/toolCardPresentation.ts` | File | Modify | web | `launches` + witness values | — |
| `autobyteus-web/components/conversation/DelegatedLaunchList.vue` | File | Add | web | One line, or a folded team list (disclosure button with `aria-expanded`, folded above 3 members, 44 px touch rows) | Parsing |
| `autobyteus-web/components/conversation/ToolCallIndicator.vue` | File | Modify | web | Mount | — |
| `autobyteus-web/utils/runSettings/{runMemberTree,delegatedLaunchRows}.ts`, `components/run-settings/useRunMemberFacts.ts` | Files | Modify | web | `delegator` + `chooser` label | — |
| `autobyteus-web/localization/messages/{en,zh-CN}/{runSettings,workspace}.ts` (+ generated) | Files | Modify | i18n | Labels | "copy" |
| `GLOSSARY.md` | File | Modify | words | The Terminology entries | — |
| `autobyteus-server-ts/docs/modules/{agent_tools,agent_tools_mcp_server,agent_runtimes,model_routing,remote_collaboration}.md`, `autobyteus-server-ts/docs/design/collaboration_model.md` | Files | Modify | docs | REQ-010 | — |
| `launch-preferences/launch-usability-check.ts`, `agent-collaboration/execution/delegation/delegated-run-starter.ts`, `collaborators/collaborator-candidate-policy.ts`, frozen migration copies | Files | Keep | — | Reused unchanged | — |

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `agent-collaboration/runtime-choice/` | Off-spine concern of launch selection | Yes | Low | Four files, one subject, beside the 13-file `collaborators/` |

## Derived Layering

Tool edge → delegation order → root placement → admission/resolver → runtime-choice → launch-preferences / available-agent-runtimes.

## Legacy Removal Policy (Mandatory)

- **Obsolete paths:** none. `computerToolResult`'s `resultRecord` moves to the shared file, with no copy left.
- **Compatibility wrappers:** None.

## Removal / Decommission Plan (Mandatory)

| Item | Why unnecessary | Replaced by | Notes |
| --- | --- | --- | --- |
| `resultRecord` / `parseJsonRecord` in `computerToolResult.ts` | Shared | `toolResultRecord.ts` | Move |
| `prepareWork` and helpers in `task-delegation.ts` | Moved | `new-run-work.ts` | No behavior change |
| The in-run lookups inside the roots' closures | Moved | `inRunPlacementAt` per root | No behavior change |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why considered | Decision | Plan |
| --- | --- | --- | --- |
| Accept and ignore `runtime_model` on peer or existing-run calls | Softer | Rejected | Refuse (DEC-003) |
| Lenient settings for choices | Matches today | Rejected | Strict comparison |
| Check a choice without facts when the service is absent | Keeps choices working on the standalone host | Rejected | Loud refusal |
| Old servers reading `delegator` | Mixed versions | N/A | DESIGN.md rule 9 |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Where the choice applies | The top layer in the resolver, with routing not opened for that delegation | Overriding after placement; mixing a choice with router choices for other members | Router calls, decisions and notes would be wrong; a mix brings back the opacity the founder wanted to avoid |
| Refusal flow | `RuntimeChoiceError` passes through placement | A `CollaboratorAddError` subclass | It would become not-found and try another target |
| Carrying the choice | A required argument beside `work` | A field in `DelegationWork`; an optional hook | `DelegationWork` crosses to peers; an optional hook can be dropped silently |
| Team read | The same lookup and target functions as delegation | Catalog-only read | Org placements would answer wrong values |

## Change / Refactor Sequence

0. **Transport check first.** Add the `runtime_model` parameter schema, then list and call `delegate_task` through Agent Tools MCP from scripted Codex and Claude clients, and natively, with the nested `members[].settings`. If either client rejects it, escalate before anything else.
1. Extract `new-run-work.ts`, and each root's `inRunPlacementAt`, with no behavior change. The existing tests pass.
2. Vocabulary: domain, store, DTO src + dist rebuild, notes; web run-settings labels; glossary. No Model Routing file changes.
3. Settings view, `readOne`, the `runtime` parameter.
4. The runtime-choice folder with unit tests: the prototype's cases, the claude `default` case, facts (blocked, signed out, missing service), usage notes, contexts, and a failed `readOne` (refusal).
   Plus resolver and admission tests for DEC-010, with Model Routing on (a scripted router): with a choice, on both paths, the router port's `openDelegation()` is never called, no routing decision draft is made, unnamed members take their configured defaults or the inherited launch, and a model held as used up only in the exhaustion memory is not refused while one the usage report marks blocked is. Without a choice, today's routing tests pass unchanged.
5. Process composition: the reader and the check into admission and resolver.
6. Resolver and admission (DS-002/003), placement order, root threading, `TaskDelegation` refusal and `launches`, parser, serialization.
7. Team read (DS-006).
8. Web parser, presentation and component.
9. Tool texts and docs.

## Key Tradeoffs

- **Strict settings and "offered" for choices only.** Saved runs keep today's lenient path, so restores don't break.
- **Facts per chosen runtime.** Faster, and starts no unrelated runtime clients.
- **A refusal where no runtime report exists** (the standalone host). A choice can't be honored safely there.

## Risks

- MCP clients and nested free-form `settings`: checked first (step 0).
- Delegation latency from the facts read, bounded by the service's step caps.
- The resolver's size (target ≤ 480).
- The standalone application host refuses every `runtime_model`, because it has no runtime report. The refusal is loud and removes nothing; the requirements do not mention that host.

## Design Walk (Mandatory)

| Walk | Result | What failed and changed |
| --- | --- | --- |
| UC-001 | Pass | — |
| UC-002 (catalog team) | Pass | — |
| UC-002 (Org-placed team, MP-001) | Fixed (AR-004) | The read used catalog values; now the same lookup and target functions as delegation |
| UC-003 | Pass | No choice: no new branch; `launches` added |
| UC-004 (Claude `default`) | Fixed (AR-002) | Was accepted through the "unchanged" path; now refused from the facts' offered list with the usable IDs |
| UC-004/005/007 (in-run) | Fixed (AR-003) | The choice is required; applied after `placementInFolder`; one check call per distinct context |
| UC-005 | Pass | Followers of the whole choice show the team's `delegator` source |
| UC-006 | Removed | SR-005 |
| UC-007 | Pass | Member names relative to the team |
| UC-008 | Pass | Includes the missing-service refusal (AR-001) |
| UC-009 | Pass | Old calls show no launches |
| UC-010/011 | Pass | Parser refusals |
| UC-012, UC-013 | Pass | — |
| Routing on, choice given, catalog team | Fixed (DEC-010) | No router request and no routing decision; unnamed members take their configured defaults, else inherited; chosen launches checked with `readOne` facts. The SR-005 statistics/Overview changes (AR-006) are no longer needed. |
| Routing on, choice given, Org-placed team (MP-003) | Pass (DEC-010) | Same verdict as the catalog path by construction: neither path reads routing or the exhaustion memory |
| Routing on, a model the usage report marks blocked | Pass | Refused with the reset time on both paths (`readOne` facts) |
| Routing on, no choice | Pass | Unchanged: today's routing, decisions and statistics |
| Routing off, choice given, either path | Pass | `readOne` facts; no exhaustion check, as autobyteus-675 |
| Overlap check settled | Pass | — |
| Dependencies used by spine steps; cycle note | Pass | — |
| Inventory covers the area (dist, glossary, composition) | Fixed (AR-001, 005, 009) | — |

## Review Findings Resolution (ARCH-REV-001)

At SR-007, DEC-010 withdrew the AR-006 changes; see "Requirement Change Impact" below.

| Finding | Resolution | Where |
| --- | --- | --- |
| AR-001 | Call-time lookup of the service, with Principle 13's conditions; loud refusal when absent (including the standalone host); `process-run-supervisor.ts` added; cycle note | Task Design Health; Dependency Rules; Ownership Map; mapping |
| AR-002 | `RuntimeChoiceCheck` owns "offered for new runs" from the facts built from `offeredModels`; Current-State Read corrected | Current-State Read; Ownership Map; Overlap Check; Walk |
| AR-003 | `choice` is a required input of `resolveDelegationPlacement`, with a required `chooseOnSnapshot`; order lookup → `placementInFolder` → apply; one check call per distinct context; one signature | DS-001/003; Interface mapping |
| AR-004 | The team read uses the root's same in-run lookup and the matcher's target functions; no limitation remains | DS-006; Ownership Map; Overlap Check |
| AR-005 | GLOSSARY.md entries; `ChoiceLaunch` renamed `ChosenLaunchRequest`; "delegated run" / "task agent" in texts | Terminology; mapping |
| AR-006 | `routing-statistics.ts`, `modelRoutingPresentation.ts` and `ModelRoutingOverview.vue` listed with decisions; consumers re-grepped | Change Scope; mapping |
| AR-007 | Frozen copies keep their own list; decision unchanged | Persisted Data |
| AR-008 | One name: `CollaboratorAdmission.chooseOnSnapshot` | Spines |
| AR-009 | Tracked `dist/` in the inventory; transport check is step 0 | Mapping; Sequence |
| Suggestion (teamLevel) | `ownLaunch` counts `delegator` | DS-002 |

## Review Findings Resolution (ARCH-REV-002)

This is the SR-006 resolution as passed by ARCH-REV-003. At SR-007, DEC-010 simplified AR-010; see "Requirement Change Impact" below.

| Finding | Resolution | Where |
| --- | --- | --- |
| AR-010 | One owner of the routing state per delegation: `ModelRouterPort.openDelegation()`, opened by the resolver on the catalog path and by `chooseOnSnapshot` on the in-run path (after matching), and passed to the checker. The checker takes `routing: DelegationRouting \| null`, holds `PROCESS_RUNTIME_EXHAUSTION` by constructor, and uses it only when the reading is not null. Null facts with routing on lead to `readOne`; a failed read is a refusal. Composition and interface rows added; the walk and step 4's tests cover both paths and the null-facts case. | Current-State Read; Task Design Health; DS-002/003 and the checker routing rule; Ownership Map; Interface mapping; Overlap Check; Walk; Sequence step 4 |
| AR-011 | Two new module edges are recorded (`agent-collaboration → available-agent-runtimes`, `agent-execution → available-agent-runtimes`), both inside the pre-existing strongly connected set | Dependency Rules; A24 |
| Residual (standalone host refuses every `runtime_model`) | No action, as the reviewer says; stated under Risks | Risks |

## Guidance For Implementation

- Start from `evidence/contract-prototype.mjs`; its cases become matcher and checker tests.
- Keep `LaunchUsabilityCheck` unchanged. Call it once per distinct context, with `facts` set.
- Tests follow TESTING.md: scripted runtime CLIs, recorded usage fixtures (P1), both tool transports, no founder node or real account.
- AC-002/003 need a scripted runtime that records its launch arguments.

## Requirement Change Impact (SR-007, after ARCH-REV-003)

| Item | Change |
| --- | --- |
| DEC-010 | A delegation with `runtime_model` runs as if Model Routing were off. The resolver skips `openDelegation()` when a choice is given; unnamed members follow today's routing-off order; no routing decision is recorded. |
| AR-010 resolution | Simplified: the checker takes no routing reading and holds no exhaustion port; `chooseOnSnapshot` never opens routing; the admission holds no router port. Both paths give the same verdict by construction. |
| AR-006 resolution | Withdrawn: `DecisionLaunchSource`, `RoutingCoveredAgent.source`, the decision log, statistics, request text and the web routing files are no longer changed. The decision draft only gains an invariant error for `delegator` so it compiles against the wider union. |
| Kept from SR-006 | `readOne` facts for chosen runtimes, the call-time reader and its refusals (AR-001), "offered for new runs" (AR-002), the required placement input and context grouping (AR-003), the team read (AR-004), the two new module edges (AR-011). |
