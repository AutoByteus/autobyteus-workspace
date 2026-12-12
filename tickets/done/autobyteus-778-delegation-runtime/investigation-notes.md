# Investigation — autobyteus-778
## Investigation meta
- Git workspace /Users/normy/autobyteus_org/autobyteus-workspace-superrepo; ticket /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime/tickets/in-progress/autobyteus-778-delegation-runtime; worktree /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime branch codex/autobyteus-778-delegation-runtime.
- 2026-12-12: git worktree list, git branch -a --list '*778*', checked tickets/in-progress & done (no prior package), git fetch --quiet origin personal, git rev-parse origin/personal → a8d348cd22fc932225b11786ef79da0436d18fee. git worktree add -q -b codex/autobyteus-778-delegation-runtime --no-track /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime origin/personal; git status -sb clean. No blocker. Target origin/personal; no release. Shared checkout changes left alone.
- Authorities read 2026-12-12: solution-designer SKILL, references/{requirements-engineering,ticket-scope,finding-the-cause,project-documents,handoff}.md; requirements, investigation and revision templates; root and web/server AGENTS.md; TESTING.md. Requirements investigation open; revision N/A.
## Initial request and clarifications
Project project_a1377344-25db-482a-97cc-ecfdb0fb495a / autobyteus-778; get_project_task including comments after runtime handover (work_journal_000001.md, solution_designer_9832f6cf84fb4d118ecee634dc303d00). Founder wants an explicit runtime/model/settings per delegation, including members, only on request, and transparent outcomes. PM proposes whole team, swap and named member. Verify available choices, quota limits, ordering and other paths. No live node, secrets or release.

## Product and domain understanding / stakeholder evidence

A Task and the run carrying it are different. An address asks for a fresh run (a "copy"); an existing run ID asks for continued work. A team delegates through a coordinator but has a launch for each member. The founder's 10–12 Dec examples are about **initial choices** when a subscription is running out, not changing other people's defaults. The PM's proposed mechanics and account observations are leads, not approval of a new permission, provider policy or peer protocol.

## Source log and relevant codebase facts (Read, 2026-12-12)
Paths relative to autobyteus-server-ts/src unless stated. Queries from there: `rg -l 'delegate_task|list_available_agent_runtimes|submit_launch_choices' .`, `rg -n 'launchNotes|routingDecision:' --glob '!app-data-migrations/**'`, `rg -n 'usage_limit_reached|blockedModels|[fF]able|specified API usage' run-events runtime-management/agent-runtimes llm-management`, `rg -n 'projectNewRunLlmConfig|isApplicationBound' agent-{execution,collaboration,team-execution} application-platform`; read named files below. D = ../docs/modules; W = ../../autobyteus-web; T = ../../tickets/done.

| ID | Exact evidence | Finding / implication |
| --- | --- | --- |
| E1 | D/{agent_tools,projects,agent_tools_mcp_server}.md (delegation modes), ../docs/design/collaboration_model.md CM-1..14; agent-tools/task-delegation/{delegate-task,task-delegation-tool-{manifest,parameter-schemas,input-parsers,service,serialization}}.ts and agent-tools/mcp/providers/task-delegation-tools-mcp-adapter-provider.ts | Native and MCP share a manifest and strict parser; described and saved work take an address, assignment an existing copy ID. Optional node; no override. Result validated by agent-team-execution/task-delegation/task-delegation-result-contract.ts, IDs, peer/files and created Task ID as applicable. Tool errors differ from business refusals. |
| E2 | agent-collaboration/execution/task/{task-delegation,delegator-catalog}.ts (prepareWork, toNewRun, toExistingRun, placementAt), collaborators/{catalog-delegation,collaborator-source-projector,collaborator-admission}.ts under agent-collaboration; agent-team-execution/services/team-run-collaborators.ts | Second strict work-key check. Resolves project folder, in-run configured placement snapshot before fresh catalog, one-hop delegator catalog on not-found. Own team/self refused. Resolution precedes run creation, link, delivery, started; errors late in delivery can mark failed. Existing ID path adds an assignment and delivers into existing conversation, possibly restored, not a launch choice. Selection failure must not look like address-not-found and try a different target. |
| E3 | agent-collaboration/collaborators/{collaborator-entry-builder,collaborator-launch-resolver,routing-decision-draft,launch-configuration-notes}.ts; agent-team-definition/services/flat-team-definition-resolver.ts; launch-preferences/launch-usability-check.ts; model-routing/domain/model-routing-types.ts; D/{model_routing,agent_communication}.md; ../tests/e2e/model-routing/model-routing-delegation.e2e.test.ts MR-01..06 | Flat team member name is unique even ignoring case; mounted address suffix is memberName, not necessarily agent definition display name. Catalog: first usable own, then team, router if active for missing choices (can complete runtime-only), exhaustion-specific history, local run-root inheritance, conditional node fallback or refusal. Routing off bypasses quota and exhaustion for defaults. Inherited launch is not necessarily the sending member's. Configured placements do not run this selection. Notes today already include router choices/reasons and skips, not all launches. Decisions recorded on successful routed-mode catalog starts only, even when a default won. |
| E4 | D/remote_collaboration.md Discovery + In the roots; agent-collaboration/execution/remote/remote-delegation.ts; remote-collaboration/{inbound/remote-delegation-receiver,channel/peer-client}.ts; agent-collaboration/execution/task/task-delegation.ts:161–219 | Peer's catalog discovery deliberately excludes members/settings. Peer owns credentials, chooses locally, no caller inheritance. Uploads precede peer start. Its accepted start already gives caller per-agent address, runtime, model and source; tool today reduces to notes. No equivalent permission to enumerate usage/balances or direct provider spend there. |
| E5 | D/agent_tools.md:245–321; agent-execution/shared/runtime-agent-tool-exposure.ts; agent-tools/{agent-runtimes/list-available-agent-runtimes-{contract,tool},agent-discovery/list-available-agents-contract,model-routing/submit-launch-choices-contract}.ts; agent-collaboration/collaborators/{available-collaborator-entry,collaborator-candidate-policy}.ts; T/available-agent-runtimes-tool/requirements-doc.md REQ-001; `rg -n 'list_available_agent_runtimes' built-in-agents/templates/*/agent-config.json` | Delegation automatic for collaboration members; both discovery tools opt-in. Only Model Router among two built-in templates lists runtime tool. PM's personal setup not inspected. Agent list has name/kind/address/description only, no members. Application roots not general catalogs. Router's answer requires address, runtime, model, task kind and reason but cannot express model settings. Router is not a general delegation tool. |
| E6 | available-agent-runtimes/{available-agent-runtimes-{service,report},usage-limit-model-matching}.ts; runtime-management/agent-runtimes/{agent-runtime-sign-in-reader,usage-limits/{codex,claude,antigravity}-usage-limits}.ts; llm-management/provider-usage/{provider-usage-readers,anthropic-provider-usage}.ts; ../tests/fixtures/usage-limits/README.md; T/available-agent-runtimes-tool/{investigation-notes.md P-01..05,api-e2e-execution-coverage-report.md API-08..10} | Fresh shared reads with caps; full tool report includes balances when reported, names, IDs, optional contexts and blocks; no config schema or mapping for non-exhausted limits. Excludes signed out, notes unknown sign-in; supports not-required and relays. External read uses home as cwd; catalog may differ in project folder. Bucket coverage can be inferred or conservatively widened. Percent floors; credits can allow use at 0%. Archived direct comparison vs product and real exhausted recordings, not evidence of today's quotas. PM estimated 10 KB; not remeasured on a live node. |
| E7 | T/autobyteus-770-computers-without-docker/{follow-ups.md FU-770-02,solution-revision-record.md,investigation-notes.md P-1b}; run-events/{detectors/usage-limit-detector,listeners/{runtime-exhaustion-view,usage-limit-switch-listener}}.ts; T/one-model-routing-switch/requirements-doc.md DEC-001,002,007 | A real test completion hit a specified API usage ceiling with a Jan 1 reset; that key was replaced. PM observation on another node is NOT proof it used the same key. Native Anthropic reader checks count_tokens, classifies 400 credit balance only, not the quoted spend error; 200 supplies no quota. Runtime report doesn't consult the separate exhaustion log. Detector remembers classified usage-limit events only with routing ON; readRuntime checks external strategies, not API providers; one reset shared by all blocked models in an event, 1 h if unknown. Can't guarantee hidden quotas. Extending memory or changing OFF alters prior policy; 314 adjacent. |
| E8 | llm-management/services/{run-model-selection-service,model-config-schema-validation,new-run-llm-config-projection,claude-model-catalog}.ts; agent-execution/backends/{codex/codex-app-server-model-normalizer,claude/session/claude-session-config,antigravity/backend/agy-agent-run-backend-factory}.ts; runtime-management/claude/client/claude-sdk-model-normalizer.ts; ../../autobyteus-ts/src/llm/{anthropic-supported-model-definitions,api/anthropic-llm}.ts; W/utils/{llmThinkingConfigAdapter,runSettings/startModelDefaults}.ts; T/model-settings-reality/api-e2e-execution-coverage-report.md API-02,09,10 | Explicit new choices need offered IDs (Claude may hide redundant 'default' from new options but allow as current). Config supplied in different schema forms; existing validation silently drops unknown keys. Claude SDK uses effort, Codex effort and service tier, AGY no separate setting and forces auto-approval. Native Anthropic Off suppresses effort. Ordinary web root start may take first model; not a universal runtime-selected default, nor evidence of cost order. Historical real Claude launches and request tests demonstrate settings feasibility, not this new feature. |
| E9 | agent-collaboration/{execution/delegation/delegated-run-starter,delegation/run-tree-records,domain/launch-configuration-source}.ts; agent-team-execution/{services/team-run-service,membership/team-membership-planner}.ts; D/agent_communication.md launch configuration; D/model_routing.md Decision records | Ordinary run files hold resolved model and provenance; a member may use team source. Start converts mounted addresses to team space, checks topology, creates inert run, first packet activates coordinator. Membership can change after launch on definition copies; configured copies don't follow. Initial assignment is not proof every member ran or a turn succeeded. |
| E10 | `rg -l 'delegate_task\|launch_notes\|target_team_run_id' components services utils stores localization composables` in W (no production-specific card/translation found); W/components/{conversation/{AIMessage,segments/ToolCallSegment,ToolCallIndicator},mobile/views/{MobileRunActivityItem,MobileActivityDetail},settings/model-routing/ModelRoutingDecisions}.vue; W/{utils/{toolCardPresentation,computerToolResult},services/agentStreaming/handlers/toolLifecycleHandler,components/run-settings/useRunMemberFacts}.ts | Generic card summary uses arguments, not launch result. Success can carry result in activity; result shapes vary native/MCP/text. There is precedent for result-driven card action; no delegation-specific rows. Settings reads current launch source; Decisions conditional. Work journal (agent-work-journal/rendering/platform/message-tool-converters.ts) separate from conversation. Read only; retained-result fidelity through all runtime and history paths still to verify. |

## Existing use cases and supported product paths
| IDs | Trigger and lifecycle now | Basis / confidence |
| --- | --- | --- |
| UC-001, UC-002 | Agent requests local usage or available targets. Opt-in broad read only; no focused schema or roster. | E5–6, archived reads and P1; high |
| UC-003 | Agent starts a new copy by address without preferences; receives IDs and sometimes notes. | E1–3, E9; high |
| UC-004..007 | No current supported behavior for explicit local selection, team default, swap, or member exceptions. Proposed by founder/PM in 778; normal target forms exist. | E1–3, E8; feasibility P2; approval pending |
| UC-008 | Bad explicit launch is not expressible; unknown extra input rejected generically. | E1–3, E6–8; high |
| UC-009 | Read delegation result and conversation; no guaranteed per-member attribution. | E3–4, E9–10; UI read, not observed |
| UC-010 | New peer run uses that node's choices and returns IDs plus optional notes. | E4; high |
| UC-011 | Saved follow-up reaches existing run, no new choices. | E1–2, E4; high |
| UC-012 | Later turns, membership, edits and restores use the run's current settings; routing may change a runtime after a limit. | E7, E9; high |

## Runtime, probe or reproduction findings (2026-12-12)
Node v22.23.1, from worktree root: `env -i PATH="$PATH" node --experimental-transform-types tickets/in-progress/autobyteus-778-delegation-runtime/evidence/requirements-probe.mjs`. Initial strip-only flag could not load TS parameter properties, reran with transform. No server, vendor, vault, live node, test-data edits or production instrumentation. This is a feasibility probe, not product validation.

- P1 **Measured** using real recorded, sanitized runtime answers from autobyteus-server-ts/tests/fixtures/usage-limits and current parsers/coverage. Codex weekly 0%, exhausted, reset 2026-10-30 19:57:53 UTC; 2/2 sample models covered. Same answer with synthetic credits: 0%, NOT exhausted, paid-credit note. Claude 13/78/100% (5-hour/weekly/Fable); simulated exhausted Fable covers only Fable when matched, conservatively all if unmatched. Antigravity exhausted weekly group covers Claude Sonnet and GPT-OSS, not Flash or Argon. E6 unit fixtures supply example names. Historical data, not a fresh balance, and not a test of provider billing.
- P2 **Reproduced** actual model validator and Claude session builder against synthetic enum schema: high reaches effort, bad enum rejected, unknown thinking:high accepted as null, low plus extra silently reduced to low. Do not equate validation success with honoring all settings. For explicit inputs require rejection instead; preserve historical behavior for omitted input. No completion requested.

## Structural and payload surfaces / continuity
Tool input and validated output (native and MCP), runtime/model discovery, launch source and readback, conversation and retained tool activity, decisions and documentation affected. E1–10. Peer starts already carry launches. Stored subjects: run_metadata.json per agent, team_run_execution_tree.json per team (one launch per member plus root), Task entries, conversation history, conditional model-routing/decisions_active.jsonl (4 MB rotation). Current result strict, source vocabulary finite; old history may have no launch data. No volume estimate from personal data. Preserve all records, no loss, no downtime required; no new account/secret data. Unknown schema/older-reader, history limits, activation and race implications to check in design, no migration assumed.

## Product design / supplement inventory
No Product request, visual or normative supplement. Evidence only: evidence/requirements-probe.mjs and evidence/requirements-probe.log by Solution Designer, P1/P2 above, REQ-002/004/006, complete, not behavior-defining; follow-ups.md tracks provider signal. No other supplements.

## Requirement implications, assumptions and architecture questions
Use supported addresses and real sources, not guesses from defaults or later Settings. Local read permissions, model ambiguity and remote authority require decisions. Unknown spend != free or available. Tool instructions can govern when to ask; no proof of natural-language intent from a tool call. After approval check each UC against real native and MCP schemas (including nested settings), authorization at actual tool entry, hidden versus offered models, validation in target folder, launch config readback, lazy member activation, before/after updates, refusal atomicity, alternate catalogs, time bounds, retained conversation results across runtimes and compact/history paths. No architecture decision yet.

## SR-002 — standing routing instructions (2026-12-12)
- Founder in this conversation: PM can use a model knowledge/routing skill to learn preferences, consult available information or apply the user's advice (e.g. which model and thinking level to use for Solution Designer). Founder supplies skill, tool must support it. This supersedes the narrower trigger in the saved Task, re-read unchanged.
- E11 **Read**: autobyteus-server-ts/docs/modules/{agent_definition.md:73–78,skills.md:271–320}, src/agent-definition/domain/models.ts (toolNames vs skillNames), src/skills/services/skill-service.ts:273–299 and E5. Query: rg -n 'skillNames|toolNames|skillScope' in definition docs and domain. Skills are instructions available through the runtime, not tool grants. Installing a skill is not evidence that it ran, or that its instructions should override every request. Read access to runtime data and any knowledge source must be configured separately. No personal PM config, private database or live node inspected.
- UC-013 current path: PM may consult skills and authorized discovery; no supported way to supply that choice to a new copy today (E1). The measurable outcome is accepting the selected model and settings at delegation, not guaranteeing what the skill learns. Attribution must distinguish PM choice from user-specified or built-in routing. Same surfaces as SR-001, no new learning store or supplement. Current revision SR-002, requirements ready for approval.

## SR-003 — the caller is one agent (2026-12-12)
- Founder in this conversation, after SR-002: "I don't have to name … eventually it's the project task manager who is calling this tool … even though I name it the project task manager is one agent." Read as: the runtime choice is a plain input of `delegate_task` for any delegating agent; the tool records the delegating agent as the chooser (DEC-008); no PM-specific behavior.
- Runtime handover: this run moved from Codex App Server to the Claude Agent SDK at 14:15 UTC; the new runtime read the whole journal (work_journal_000002.md), the Task again (unchanged, 7 comments), requirements-engineering.md and the reflections lessons (L15, L19, L20 apply: decide technical mechanisms within the direction, keep the tool simple, no finer control than asked).
- E12 **Read** `autobyteus-server-ts/src/agent-collaboration/domain/launch-configuration-source.ts`: origins `agent_default | team_default | model_router | agent_history | node_fallback | inherited | configured | settings`; a delegator's choice needs a new origin. `agent-tools/task-delegation/task-delegation-tool-parameter-schemas.ts`: seven flat parameters today, no nested object yet.
- Old DEC-001..004 decided by the Solution Designer within the direction (requirements doc DEC-001..004); peers moved to FU-002.

## SR-004 — architecture investigation (2026-12-12)
Read gate: design-principles.md, the worktree's DESIGN.md (rules 7, 9, 13 apply), the design-examples contents. All entries below were established by reading the code, except A16, which was run. Paths are under `autobyteus-server-ts/src/` unless prefixed.

- **A1** `agent-tools/task-delegation/task-delegation-tool-service.ts:20-31`, `task-delegation-tool-input-parsers.ts:54-74`:
  - The parser picks the subject by its keys; zod strict.
  - A `node` call goes to `RemoteDelegation`; run-ID calls go to `toExistingRun`.
- **A2** `agent-collaboration/execution/task/task-delegation.ts` (516 lines):
  - `toNewRun` catches only COLLABORATION_TARGET_NOT_FOUND around `resolvePlacement` (else `delegatorCatalog.placementAt`).
  - `prepareWork` (475-503) refuses any `SpawnTaskInput` key outside its allowed list, so the choice must travel beside `spawn`.
  - The delegator's name rule is already `getAgentTeamAddressBasename(sender.memberAddress)` (509).
- **A3** `collaborators/catalog-delegation.ts:89-127`:
  - The in-run placement comes first.
  - A catalog `CollaboratorAddError` becomes COLLABORATION_TARGET_NOT_FOUND.
  - Other errors pass through.
- **A4** `collaborators/collaborator-launch-resolver.ts` (403 lines), `collaborator-admission.ts:128-166`:
  - The layer order, with the `checkConfigured` batch, `planSlot`, one router request for uncovered slots, `teamLevel`.
  - Followers of the team default have no own source.
  - There are six `resolvePlacement` and `catalogTaskSource` call sites across the team, standalone and org roots, the delegator catalog and the peer receiver (found with `rg "resolveDelegationPlacement\(|catalogTaskSource\(|resolvePlacement\("`).
- **A5** `agent-collaboration/domain/launch-configuration-source.ts`, `run-history/store/launch-configuration-source-schema.ts:21-45`:
  - The store parser validates origins against `LAUNCH_CONFIGURATION_ORIGINS`.
  - The `model_router` variant requires extra keys. A new variant with `chooser` fits the same pattern.
- **A6** `autobyteus-collaboration-stream-contracts/src/launch-source-dtos.ts`; `agent-collaboration/delegation/run-tree-records.ts:50-56`:
  - The zod DTO union is a workspace package used by the server and the web.
  - The web shows a follower with its team's source (`autobyteus-web/utils/runSettings/delegatedLaunchRows.ts` `factsOf`, "ownNotes false").
- **A7** `model-routing/domain/model-routing-types.ts:43-48,109`, `model-routing/stores/routing-decision-log.ts:12`:
  - `RoutingCoveredAgent.source` and `DecisionLaunchSource` are closed sets.
- **A8** `agent-team-execution/task-delegation/task-delegation-result-contract.ts`, `agent-tools/task-delegation/task-delegation-tool-serialization.ts`:
  - The strict result union; `launch_notes` is optional.
  - Peer starts return `launches` (`RemoteAgentLaunch`), which the root reduces to notes.
- **A9** `autobyteus-web/utils/toolCardPresentation.ts` (134), `utils/computerToolResult.ts`, `components/conversation/ToolCallIndicator.vue` (218):
  - A card `action` driven by the result.
  - Results are parsed across native, MCP `structuredContent` and history JSON text.
- **A10** `launch-preferences/launch-usability-check.ts`:
  - `check({candidates, context, inherited, facts, exhaustion})` returns verdicts with the canonical launch.
  - The facts (sign-in, blocked) apply only when given; today they are given only when routing is on.
- **A11** `available-agent-runtimes/available-agent-runtimes-service.ts:110-236`:
  - `toAvailableModel` maps id, name and context only.
  - `readRuntime(kind)` covers external runtimes only and returns the entry without the signed-out set.
  - AutoByteus is read privately.
- **A12** `llm-management/services/model-config-schema-validation.ts:35-55,121-143`:
  - `normalizeSchema` is private.
  - The canonical config drops undeclared keys on purpose (saved runs).
  - Model schemas are JSON Schema with `enum`, `default`, `minimum` and `maximum` (`autobyteus-ts/src/utils/parameter-schema.ts:132-175`; `ModelInfo.config_schema` = `toJsonSchemaDict()`, `autobyteus-ts/src/llm/models.ts:213`).
- **A13** `agent-tools/model-routing/submit-launch-choices-contract.ts`, `model-routing/services/model-routing-sessions.ts:126-174`:
  - A precedent for an array-of-object tool input (also `computer-tool-contract.ts:42`, `publish-artifacts-tool.ts:113`, `project-task-tool-contract.ts:37`).
  - Per-entry refusal lines.
- **A14** `agent-tools/agent-discovery/list-available-agents-contract.ts`, `collaborators/collaborator-candidate-policy.ts:113-139`:
  - `listEligible` is the one owner of the list.
  - It is bound per root through `MemberCollaborationContext.listAvailableAgents` (`agent-team-execution/services/team-root-materializer.ts:114`, `standalone-agent-run-root/services/standalone-run-agent-context-builder.ts:68`).
- **A15** `collaborators/collaborator-entry-builder.ts:23-37,110-137`:
  - A team plan member has `address` (the absolute path in the team), `name` (the agent definition name, which can repeat within a team), `agentDefault`; the plan has `teamDefault`.
- **A16** **Run**:
  - Command: `env -i PATH="$PATH" node --experimental-transform-types tickets/in-progress/autobyteus-778-delegation-runtime/evidence/contract-prototype.mjs`, from the worktree root.
  - It used the real `validateModelConfigSchema`, zod 4.3.6 from the main checkout's install, and a Claude-shaped settings schema. No keys, no node, read-only.
  - All 20 cases behaved as intended: parse refusals, member > swap > whole matching, unmatched/duplicate refusals, strict settings.
  - The validator alone keeps `{effort:"high"}` and silently drops `thinking`, which confirms P2 and the need for the key comparison.
  - The log is `evidence/contract-prototype.log`.
  - The first run failed because the `.js` → `.ts` resolve hook also rewrote zod's own imports; the hook was then limited to repository sources.
- **Unknowns left to implementation:**
  - whether both MCP clients accept a free-form `settings` object inside nested arrays (an escalation trigger in the design);
  - the delegation latency added by the per-runtime facts read.
- **Supplement inventory addition:** `evidence/contract-prototype.mjs` and `.log`, by the Solution Designer. Contract evidence for REQ-002..004; not behavior-defining.

## SR-005 — review findings and the founder's change (2026-12-12)

- **Triggers:**
  - ARCH-REV-001 (Fail, Design Impact, AR-001..009), in [design-review-report.md](design-review-report.md).
  - The founder's change in this conversation: no swap rule; the input is named `runtime_model`; member > whole team > today; a passed value wins over the configured defaults (DEC-009).
- Each reviewer claim below was checked in the code before the design was revised.
- **A17** (AR-002): `launch-preferences/launch-usability-check.ts:179` validates a candidate with `currentModelIdentifier` = its model. `llm-management/services/run-model-selection-service.ts:116-118` then takes the "unchanged" branch, which uses `findExactCurrent` instead of the offered list. `claude-model-catalog.ts:18-23` keeps a hidden, redundant `default` that is not offered for new runs, yet passes this path. Conclusion: a delegator's model must be checked against the offered list, and the runtime facts' model list (built from `offeredModels`) gives that.
- **A18** (AR-001):
  - The admission is built in `createProcessRunSupervisor` (`agent-execution/runtime/process-run-supervisor.ts:130-134`), called at `compositions/build-studio-server.ts:237`.
  - The runtime service is bound later (`build-studio-server.ts:337`, `composeAgentRuntimeStatus`).
  - `standalone-application-host/start-standalone-application-host.ts:239` never binds it.
  - The precedent is the Model Router's call-time `findAvailableAgentRuntimesService()` lookup (`compositions/model-routing-composition.ts:36-39`), which fails with "the runtime report is not composed on this server".
- **A19** (AR-005): `GLOSSARY.md:1-8` makes the glossary the word authority. "Launch choice" is the Model Router's answer (`LaunchChoice`). Line 17 and lines 948-949 say a delegated run is never called a "copy" in code or UI.
- **A20** (AR-007): `app-data-migrations/frozen/server/agent-collaboration/domain/launch-configuration-source.ts:34` has its own frozen origin list, so migrations never read the live union.
- **A21** (AR-006): Three readers have a closed source list:
  - `model-routing/services/routing-statistics.ts:17,77` (the `sources` record literal);
  - `autobyteus-web/components/settings/model-routing/modelRoutingPresentation.ts:15-25` (`SOURCE_COLORS`, `SOURCE_KEY`);
  - `ModelRoutingOverview.vue:116` (a hard-coded list).
  Statistics reach the web through the JSON-like GraphQL type in `api/graphql/types/model-routing.ts`, so extending the literal is enough.
- **A22** (dependency note): The reviewer's module graph shows one pre-existing strongly connected set of all 77 top folders. The new `agent-collaboration → available-agent-runtimes` edge (type-only) lies inside it.
- **In-run lookups** (AR-003/004):
  - The team root's lookup is inside its closures, in two variants (normal and contained address): `agent-team-execution/services/team-run-message-delivery.ts:234-282`.
  - The standalone root's lookup: `standalone-agent-run-root/services/standalone-root-recipient-resolver.ts:31-49`.
  - Extracting one private method per root serves both delegation and the team read.
- **Resolver** (suggestion): `teamLevel`'s `ownLaunch` (`collaborator-launch-resolver.ts:254`) must count `delegator`.
- **Contracts package:** `autobyteus-collaboration-stream-contracts` exports its tracked `dist/launch-source-dtos.{js,d.ts,js.map,d.ts.map}`, so they must be rebuilt with the src (AR-009).
- **Prototype rerun** (A16 updated):
  - Swaps were removed from the prototype; the schema is a strict object of `runtime`, `model`, `settings`, `members`; messages say `runtime_model`.
  - Same command as A16. All 19 cases behaved as intended, including "swaps are not part of the contract" (refused as an unrecognized key) and "team whole and members" (the named member gets its choice, the others the whole choice).
  - The log `evidence/contract-prototype.log` was overwritten with this run.
- **Unknowns left:** the same two as SR-004 (nested `settings` on both MCP clients, now sequence step 0; the facts-read latency).

## SR-006 — ARCH-REV-002 findings (2026-12-12)

- **Trigger:** ARCH-REV-002 returned Fail with Design Impact (AR-010 Medium, AR-011 Low); score 9.8. AR-001..009 were confirmed resolved.
- **A23** (AR-010), checked in code:
  - `ModelRouter.openDelegation()` (`model-routing/services/model-router.ts:123-135`) is the delegation's one switch reading: null when Model Routing is off; when on, `{facts, notActiveReason, route}`.
  - `facts` is null when the read throws or passes the 40 s budget (`readFacts`, :157-170).
  - The resolver opens it once (`collaborator-launch-resolver.ts:113`) and passes `routing?.facts` and, only when `routing` is not null, the exhaustion port to `LaunchUsabilityCheck` (:325-327).
  - `createCollaboratorAdmission` (`collaborator-definition-catalog.ts:31-46`) receives the router (`PROCESS_MODEL_ROUTING` from the supervisor, process-run-supervisor.ts:130-134) and gives it, with `PROCESS_RUNTIME_EXHAUSTION` (`launch-preferences/launch-fallback-ports.ts:39-41`), to the resolver only.
  - Routing decision drafts are made only on the catalog path (`collaborator-admission.ts:164-169`).
  - Conclusion: as designed in SR-005, the in-run path had no source for the routing reading or the exhaustion port, so a used-up model could pass there and be refused on the catalog path.
- **A24** (AR-011): `rg "available-agent-runtimes" autobyteus-server-ts/src/agent-execution` finds no file, so the supervisor's lookup is a new module edge. There are two new module edges, both inside the pre-existing strongly connected set.
