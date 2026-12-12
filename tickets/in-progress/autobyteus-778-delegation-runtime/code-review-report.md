# Code Review Report — autobyteus-778 (delegate_task runtime_model)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) at SR-007, with the 8678c1a861 clarification (REQ-008 existing-run wording)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md) (as cited by the design: A1–A24, E*, P1/P2)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md) through the 8678c1a861 clarifications
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) SR-007
- Supplemental Task Artifacts Reviewed As Context: `evidence/contract-prototype.*` (as cited), implementation evidence `evidence/IMP-*.log` index in the handoff
- Relevant Solution Revision IDs: SR-007 (SR-005, SR-006 as history)
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md) (committed version; the reviewer's two unstaged edits excluded)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-004 Pass (ARCH-REV-001..003 history)
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md) (c24b0cd400)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review` — base `origin/personal` a8d348cd22 → product/tests 2504a5f503 (HEAD c24b0cd400 differs only under `tickets/`)
- Trigger: implementation handoff IR-001 (Large / High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed — public tool input/result on two transports, shared DTO union, persisted launch-source variant, several roots and both placement paths, cross-package UI. No correction.

## Review Scope

- Changed implementation and behavior reviewed: the whole server, contracts and web diff of 2504a5f503 against a8d348cd22 (117 files; source read in full for every changed `src` file): `runtime_model` parser and schema, `RuntimeChoice*` module (matching, check, records), resolver / admission / placement (catalog + in-run), routing-draft invariant, process composition and reader, the four root bindings and the org facade, `TaskDelegation` split, launch list and result contract/serialization, the two read tools (native + MCP), `readOne` + `modelSettingsView`, store parser + DTO (src + dist), web card, Settings source label, catalogs, glossary and docs.
- Explicit exclusions: untracked `autobyteus-application-*/dist/` (prebuild output); the architecture reviewer's two unstaged edits to `design-review-report.md` / `architecture-review-revision-record.md`. Reviewed from the commits (`git show`/`git diff`), not the working tree.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes — SR-007 / DEC-010 (any `runtime_model` turns Model Routing off for the whole delegation; usage blocks still refuse), DEC-003 (local new runs only), REQ-008 clarified (existing-run result unchanged).
- Design spec's use cases and production paths verified against the implementation: yes, walk below.
- Design review report and round confirmed: ARCH-REV-004 Pass on SR-007.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| UC ID | Status | Implementation path and evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `list-available-agent-runtimes-contract.ts` `listAvailableAgentRuntimes(service, runtime)` → `service.readOne(kind)` (`available-agent-runtimes-service.ts` `readOne`/`readOnce(only)`), settings via `modelSettingsView` only on the focused read; unknown → "Unknown runtime. Known runtimes: …"; full read unchanged (`withSettings=false`). Native tool throws the text, MCP returns `isError`. |
| UC-002 | Confirmed | `list-available-agents-contract.ts` `team` branch → `MemberCollaborationContext.describeTeam` → root `describeTeam` (team: `team-run-message-delivery.ts:251`; standalone: `standalone-root-message-delivery.ts:95`) → must be an `agent_team` entry of `listAvailableAgents` → `delegationTargetAt` → shared `inRunPlacementAt` → `choiceTargetOfSnapshot`, else `admission.catalogChoiceTarget` (no resolver). Nulls dropped by `toToolResultJson` (both transports). `team`+`node` refused. |
| UC-003 | Confirmed | `choice` null: resolver `routing = choice ? null : openDelegation()` (`collaborator-launch-resolver.ts`), `chosen` empty map, `checkConfigured` unchanged; in-run returns `placed` untouched. Only `launches` added to the result. |
| UC-004 | Confirmed | parser → `toNewRun` adds chooser (`task-delegation.ts:233`) → placement; catalog: `resolve(…, choice)` → `matchRuntimeChoice` → `RuntimeChoiceCheck.check` → `planSlot` `chosen` → `chosenAgent`; in-run: `chooseOnSnapshot` (`collaborator-admission.ts:126`). Canonical launch from `LaunchUsabilityCheck` (no earlier settings carried). |
| UC-005 | Confirmed | whole choice matched for the team key and every member (`runtime-choice-matching.ts` `matchRuntimeChoice`); followers via `chosenMember` (`followsTeam: true`), team level via `chosenTeamLevel` (default + `delegator` source). |
| UC-007 | Confirmed | named > whole > configured; unknown/twice refused with member list; `checkConfigured` skips chosen keys; no router, no exhaustion, no draft (`modelRoutingOn` false). |
| UC-008 | Confirmed | parser structural refusals (`task-delegation-tool-input-parsers.ts` `RuntimeModelSchema` + `choiceIssue`), matcher/checker `RuntimeChoiceError`, caught around `resolvePlacement` and `delegatorCatalog.placementAt` (`task-delegation.ts:236-246`) before starter, Task link or files. Missing service / failed read refuse loudly. See CR-003 for the settings field naming. |
| UC-009 | Confirmed (with CR-001) | `delegatedLaunchList.local/ofPeer` → `toDelegateTaskResult` → web `delegatedLaunchesOfResult` → `toolCardPresentation.launches` → `DelegatedLaunchList.vue`. Source of a non-following configured-team member differs from Settings (CR-001). |
| UC-010 | Confirmed | parser refuses `runtime_model` + `node` before anything; peer success maps `started.launches` (`task-delegation.ts:203`). |
| UC-011 | Confirmed | parser refuses `runtime_model` + run ID; `toExistingRun` unchanged (no `launches`). |
| UC-012 | Confirmed | chosen launch is the stored record (starter unchanged); store parser reads `delegator` + `chooser` (`launch-configuration-source-schema.ts`). |
| UC-013 | Confirmed | ordinary tool path; chooser = basename of `sender.memberAddress`; tool texts and docs carry the skill example. |

DEC-010 walk (routing on, choice given): catalog — `resolve` never calls `openDelegation`, `checkConfigured` gets `routing` null (no facts, no exhaustion), `planSlot` with `routerActive=false`, `routerState` off, `modelRoutingOn=false` → no `routingDecision`; in-run — `chooseOnSnapshot` never touches the router; the only routing-module change is the `decisionSourceOf` invariant (`routing-decision-draft.ts`), unreachable with a choice. Usage blocks: `RuntimeChoiceCheck` reads `readOne` facts, refuses `blocked` with `blockedDetail`, and passes the facts to `LaunchUsabilityCheck` with `exhaustion: null`.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-009, REQ-008, AC-007 | User | A member of an Org/team run | Delegate to an address whose in-run configured placement is a team whose members run on different launches (the ticket's mixed-team case) | `delegate_task(recipient_address)` | Normal | root `inRunPlacementAt` → `configuredPlacementSource` (non-following members carry no `launchSource`, `collaborator-source-projector.ts:47`) → `delegatedLaunchList.local` | Result and card name who chose each member's launch; the run's Settings shows the same source | REQ-008 "The copy's Settings shows the same source"; SR-059 in-run placements; design DS-004 | Supported Normal Scenario | Use |
| SC-2 | UC-001/002, REQ-006, AC-001 | Contract | Package test gate | The server's unit and e2e suites stay green with the changed tool texts/schemas | `pnpm test` (unit) and the two-server e2e | Normal | `peer-discovery-tools.test.ts:82,85`; `remote-delegation-two-server.e2e.test.ts:183,3547` pin the old `list_available_agents` description/params | Suites pass | Ran the unit file: 1 failed / 91 passed with tests/architecture | Supported Normal Scenario | Use |
| SC-3 | UC-008, AC-005 | User | A delegator following a skill | Pass two settings (e.g. effort + another) with one bad value and correct it from the refusal | `runtime_model.settings` | Normal | `RuntimeChoiceCheck.check` → `LaunchUsabilityCheck` detail (`launch-usability-check.ts:78` drops `error.path`) → `runtime-choice-check.ts:83` adds the key only when one setting was given | Refusal names the member, the **field** and the fix | AC-005 wording | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate | Observation | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Result list derives a member's source by a third rule (`launchSource ?? (followsTeam ? team : undefined)`) | SC-1, REQ-008, Principle 10 | Delegation to an in-run configured team | Non-following member shows `not_recorded` / "Source not recorded" on the result and card while Settings shows "As configured in this run" (`run-tree-records.ts:101`) and the peer side uses `launchSource ?? defaultLaunchSource` (`remote-delegation-receiver.ts:32`) | `delegated-launch-list.ts:24` | Promote | This ticket | Use the existing rule; one owner — CR-001 |
| C-2 | Stale description / parameter pins | SC-2 | Package unit run | Unit suite red; two-server e2e will fail at :3547 | run log `/tmp/cr778/vitest1.log` (1 failed) | Promote | This ticket | Update the pins — CR-002 |
| C-3 | Settings refusal path omits the setting name with >1 setting | SC-3, AC-005 | Two settings, one invalid | "`members[x].settings: Its model settings are invalid: Value is not one of the supported options.`" — no field | `runtime-choice-check.ts:83`; `launch-usability-check.ts:78`; `model-config-schema-validation.ts:92` | Promote | This ticket | Name the failing key(s) — CR-003 (Low: the allowed values of every setting are listed, so the delegator can still correct) |
| C-4 | `RuntimeChoiceError.problems` public field never read | Principle 17 | — | Dead member in a new file | `git grep '\.problems\b'` → 0 hits in src and tests | Promote | This ticket | Drop `readonly` (keep a constructor param) — CR-004 |
| C-5 | `runtime-choice → collaborators` type-only edge (plan type) not in the design's Dependency Rules; `runtime-choice` joins the existing 205-folder subfolder SCC | Principle 11 | — | Top-level module graph: only the two planned new edges, SCC 76 unchanged; the edge is a type import from its owner, implied by the design's own `choiceTargetOfPlan(plan)` placement; all other new runtime-choice edges are planned | import-parser comparison (below) | Reject (not a code defect) | — | Note for the design record; no score impact |
| C-6 | Model-list read failure is refused as "does not offer 'X' … Usable models: none reported" | UC-008 | Runtime model list unreadable | Infrastructure failure | `runtime-choice-check.ts` `offeredOn` | Reject | — | Outside scope by default (Principle 2); refusal still prevents start |
| C-7 | Team-level stand-in labels a delegator-chosen coordinator as `agent_default` | DS-002 | Member-only choice, no team default, no inherited launch | Only a `defaults_only` base (peer starts, `choice` always null) has no inherited launch | `node-catalog-port.ts:16`; resolver `teamLevel` | Reject | — | Not reachable with a choice |
| C-8 | Empty / null `runtime_model` refused | UC-003 | Client sending null for absent fields | Base parser already refuses `node: null` the same way | parser `PeerNodeSchema` | Reject | — | Consistent with today's strictness |
| C-9 | Router `reason` blank would fail the strict result schema | REQ-008 | Router answers a blank reason | `submit_launch_choices` requires `reason` | `submit-launch-choices-contract.ts:24` | Reject | — | Not reachable |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC walk and DEC-010 walk above; refusals before starter/link/files; both paths give the same verdict (same matcher/checker/records); peer and existing-run results as specified. CR-001's effect is on the reported source only (scored where its cause is, category 4). | — |
| Behavior-defining supplements | 1 | N/A | none | — |
| Data contract followed | 2 | Pass | `runtime_model`, `RuntimeChoice`, `ChoiceTarget`, `delegator` variant (`fallbacks: []`, store parser rejects fallbacks), result `launches` (strict zod, `min(1)`, optional), team answer (null omitted), one-runtime `settings` — all as the contract. | — |
| Persisted-data decision | 2 | Pass | `Directly Usable — No Migration`: additive union member in domain, store parser, DTO src + tracked dist; frozen copies untouched. | — |
| Reusable owned structures | 2 | Pass | `toolResultRecord.ts` moved with no copy left; one `modelSettingsView` normalizer; one records module for both paths. | — |
| Shared-structure tightness | 2 | Pass | `DelegatedLaunch`, `ChosenLaunch`, `ChoiceTarget` minimal. | — |
| Data-flow spine preserved | 3 | Pass | DS-001..007 as designed: choice is a required argument through every root (`resolvePlacement(…, choice)`), applied after `placementInFolder`, catalog through the resolver; DS-004 at the outcome; DS-007 at the card. | — |
| Off-spine concern clarity | 3 | Pass | Facts reader off the resolver (port), refusal wording in `RuntimeChoiceError`, labels in catalogs. | — |
| Task design health | 4 | Pass | `task-delegation.ts` 498 → 459 nonempty via `new-run-work.ts`; resolver 398 (< 480). | — |
| Ownership boundary / one owner per fact | 4 | **Fail** | "A team member's effective source" now has three rules: Settings (`run-tree-records.ts:101`), peer launches (`remote-delegation-receiver.ts:32`) and the new result list (`delegated-launch-list.ts:24`), and the new one disagrees. | CR-001 |
| Capability reuse | 4 | Pass | `LaunchUsabilityCheck`, `findAvailableAgentRuntimesService`, in-run lookup extracted and reused, catalog plan reused. | — |
| Repeated coordination | 4 | Pass | One matcher, one checker, one record builder for both paths; Model Routing participation decided only in the resolver. | — |
| No unjustified duplication | 4 | Fail | see CR-001 | CR-001 |
| Empty indirection | 4 | Pass | Facade methods (`chooseOnSnapshot`, `catalogChoiceTarget`) bind the root port as the existing facades do; `ChosenRuntimesReader` is a port at the I/O/composition boundary. | — |
| Authoritative Boundary Rule | 4 | Pass | Roots call admission only; no root reaches the resolver or entry builder. | — |
| Dependency graph | 5 | Pass | Import-parser comparison (TypeScript `preProcessFile`, type-only included) of `git archive` base vs 2504a5f503 `autobyteus-server-ts/src`: new top-level module edges exactly `agent-collaboration → available-agent-runtimes` and `agent-execution → available-agent-runtimes` (the design's two, A24); module SCC sizes base [76, 2] = head [76, 2]. Subfolder level: `runtime-choice` enters the existing 205-folder SCC (→ 206) through planned edges plus the type-only `runtime-choice-matching.ts:2 → collaborators/collaborator-entry-builder` (C-5, not a defect). `runtime-choice` imports nothing from `execution/**` or `model-routing/**`. `tests/architecture` 17 files pass. | — |
| Visible dependencies | 5 | Pass — deviation recorded, reason holds | Call-time `findAvailableAgentRuntimesService()` in `process-run-supervisor.ts` reader; null → loud refusal; leaf read; recorded under Task Design Health. Check and resolver receive collaborators by constructor; `NO_MODEL_ROUTING` default parameter removed (required). | — |
| Interface clarity | 6 | Pass | `readOne(kind)`, `describeTeam(address)`, `chooseOnSnapshot({address, source, choice})`, `check({requests, chooser})` each one subject. | — |
| SoC / file responsibility | 7 | Pass | four runtime-choice files per design; launch list and work prep extracted. | — |
| File placement | 7 | Pass | as the target mapping. | — |
| Layout | 7 | Pass | — | — |
| Naming / vocabulary | 8 | Pass | `RuntimeChoice`, `ChosenLaunchRequest`, `delegator`, `chooser` per glossary; texts say "delegated run" / "task agent". | — |
| Patch-on-patch | 9 | Pass | IMP-15 corrections are fixture updates, not layered fixes. | — |
| Test scenarios clear | 11 | Pass | `runtime-choice.test.ts`, admission/resolver DEC-010 cases, parser field-path cases, MCP schema integration, web specs. | — |
| Fixtures/helpers coherent | 11 | Pass | harness signature updates only. | — |
| No stale tests | 11 | **Fail** | `peer-discovery-tools.test.ts:82` expects params `["node"]` (now `["team","node"]`) and :85 the old description; `remote-delegation-two-server.e2e.test.ts:183/3547` pins the old description. | CR-002 |
| API/E2E readiness | 11 | Fail | unit suite red until CR-002; full package typechecks still owed (handoff). | CR-002 |

## Source File Size And Structure Audit

Counting method: non-empty lines (`grep -cv '^\s*$'`) of `git show <rev>:<path>`, base a8d348cd22, head 2504a5f503; churn = numstat added+deleted.

| Source File | Before | After | `>500` | `>220` delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| agent-team-execution/domain/root-team-run.ts | 500 | 500 | Pass (not grown) | 6 | Pass | Pass | — | avoid growth |
| agent-execution/runtime/process-run-supervisor.ts | 498 | 500 | Pass (at limit) | 16 | Pass | Pass | — | avoid growth |
| agent-collaboration/execution/task/task-delegation.ts | 498 | 459 | Pass | 69 | Pass | Pass | split per design | — |
| agent-collaboration/collaborators/collaborator-launch-resolver.ts | 377 | 398 | Pass | 59 | Pass | Pass | — | — |
| available-agent-runtimes/available-agent-runtimes-service.ts | 344 | 364 | Pass | 48 | Pass | Pass | — | — |
| agent-team-execution/services/team-run-message-delivery.ts | 293 | 296 | Pass | 81 | Pass | Pass | — | — |
| agent-collaboration/collaborators/collaborator-admission.ts | 226 | 262 | Pass | 45 | Pass | Pass | — | — |
| runtime-choice/{runtime-choice,matching,check,chosen-launch-records}.ts | new | 19 / 63 / 115 / 17 (raw lines) | Pass | new | Pass | Pass | — | — |
| other changed source files | — | < 400 | Pass | < 60 | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | Old records read by the current parser; no version branches. |
| No legacy old-behavior retention | Pass | `resultRecord` moved, in-run closures moved; `resolveContainedDelegationPlacement` folded into `inRunPlacementAt` with the same refusals and order. |
| Dead code removed in touched files | Fail | CR-004 |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why | Action |
| --- | --- | --- | --- | --- |
| `RuntimeChoiceError.problems` (`runtime-choice/runtime-choice.ts:15`) | DeadCode | `git grep -nE '\.problems\b' 2504a5f503 -- autobyteus-server-ts` → 0 hits | public field only its constructor fills | Make it a plain constructor parameter |

## Docs-Impact Verdict

- Docs impact: `Yes` (done in this change)
- Why: REQ-010; docs and glossary updated (agent_tools, agent_tools_mcp_server, agent_runtimes, model_routing, remote_collaboration, collaboration_model, GLOSSARY).
- Files or areas likely affected after the fixes: `docs/modules/agent_tools.md` "the delegated run's Settings shows the source" becomes true for configured teams only with CR-001; no other doc change expected.

## Additional Material Premise Validation

None new or reclassified. The design's AR-001..AR-012 decisions hold in the code (call-time reader and refusal, offered-from-facts, required choice argument + context grouping, shared in-run lookup, two module edges, `decisionSourceOf` invariant).

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 9.5 | CR-003 |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 8 | CR-001 |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 9.5 | CR-004 |
| 11 | Tests And API/E2E Readiness | 8 | CR-002 |

Overall: 9.5 / 10 (average). Below the bar: categories 4 and 11 (Medium).

## Findings

### CR-001 — Medium — category 4 — the result list derives a member's launch source by its own rule, unlike Settings and the peer side

- Protects: UC-009, REQ-008 ("The copy's Settings shows the same source"), AC-007 / AC-008 ("the other members show their own sources"); Principle 10. Candidate C-1, scenario SC-1.
- Problem: `delegated-launch-list.ts:24` uses `member.launchSource ?? (member.followsTeam ? source.defaultLaunchSource : undefined)`. The existing owners of the same fact use `member.launchSource ?? team.defaultLaunchSource`: Settings rows (`run-tree-records.ts:101`) and the peer's launch answer (`remote-delegation-receiver.ts:32`). A configured in-run team placement records non-following members without their own source (`collaborator-source-projector.ts:43-48`), so delegating to such a team (with or without a member-only choice) returns `chosen_by: "not_recorded"` and the card shows "Source not recorded" for those members, while the started run's Settings shows "As configured in this run". A mixed configured team is the ticket's own motivating case.
- Required action: derive the entry's source with the same rule as Settings (`launchSource ?? defaultLaunchSource`), preferably from one shared helper the run-tree records and the list both use, so the result, the card and Settings cannot disagree. Add a case for a configured team with a non-following member. Proportionate: a one-line rule plus one test.
- Classification: `Local Fix` — implementation.

### CR-002 — Medium — category 11 — stale tests pin the old `list_available_agents` description and parameters

- Protects: AC-001 / REQ-006 tool texts; the package's test gates. Candidate C-2.
- Problem: `tests/unit/agent-tools/agent-discovery/peer-discovery-tools.test.ts:82` expects parameters `["node"]` and `:85` the old description; reproduced at 2504a5f503: `pnpm exec vitest run --no-watch --maxWorkers=1 tests/unit/agent-tools/agent-discovery/peer-discovery-tools.test.ts tests/architecture` → 1 failed, 91 passed (18 files; the 17 architecture files pass). `tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts:183` (`TEXT_261.listAgents`) is asserted at `:3547` and will fail the same way. The handoff's checks did not include these files.
- Required action: update both pins to the new wording (and `team` before `node` in the parameter list); add an assertion that `team` is optional. Before handing back, run the server unit suite (or at least `tests/unit/agent-tools`) and grep the tests for the other changed texts (`DELEGATE_TASK_LLM_DESCRIPTION` lines, the runtime-list description).
- Classification: `Local Fix` — implementation.

### CR-003 — Low — category 1 — an invalid setting is not named when more than one setting was given

- Protects: UC-008, AC-005 ("a text naming the member, the field and the fix"). Candidate C-3.
- Problem: `runtime-choice-check.ts:83` adds `.settings.<key>` only when the request had exactly one setting; otherwise the line is `…settings: Its model settings are invalid: Value is not one of the supported options. Allowed for …`, because `LaunchUsabilityCheck` joins only the error messages (`launch-usability-check.ts:78`) and the validator's message carries no key (`model-config-schema-validation.ts:92`). The allowed values of every setting are listed, so the delegator can still correct it, hence Low.
- Required action: name the failing setting(s), e.g. compare each requested key's value against the model's `settings` view (already in the facts) or validate per key, so the line reads `members[x].settings.effort: 'ultra' is not allowed …` as in the design's refusal example.
- Classification: `Local Fix` — implementation.

### CR-004 — Low — category 10 — unused public field `RuntimeChoiceError.problems`

- Protects: Principle 17 in a new file. Candidate C-4.
- Problem: `runtime-choice.ts:15` declares `readonly problems`; nothing in src or tests reads it.
- Required action: make it a plain constructor parameter.
- Classification: `Local Fix` — implementation.

## Follow-ups

- Follow-ups this review added: None.
- Note for the design record (not a finding, C-5): the design's Dependency Rules table does not list `runtime-choice-matching.ts → collaborators/collaborator-entry-builder.ts` (type-only `CollaboratorDefinitionPlan`), which its own `choiceTargetOfPlan(plan)` placement implies.

## Classification

`Local Fix` (implementation) for CR-001..CR-004. No Design Impact or Requirement Gap.

## Recommended Recipient

- `/implementation_engineer` (source-review Local Fix rule). After the fix: source review again (targeted: CR-001..004 plus the changed files), then API/E2E.

## Residual Risks

- Full server and web package typechecks and the full server unit/integration suites were not run by implementation (machine load) and are still required; my own run was limited to the one discovery file and `tests/architecture`.
- Real MCP clients (Codex/Claude binaries) and first-turn launch arguments are proven only by scripted SDK sessions and unit fixtures; AC-002/003/004 need API/E2E's scripted runtime evidence.
- The standalone application host refuses every `runtime_model` (no runtime report), as designed.
- `process-run-supervisor.ts` and `root-team-run.ts` sit at exactly 500 non-empty lines.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.5/10; category 1 = 9.5 (CR-003), category 4 = 8 (CR-001), category 10 = 9.5 (CR-004), category 11 = 8 (CR-002); all others 10.
- Failure Origin: N/A
- Recommended Recipient: `/implementation_engineer`
- Notes: the parser, both placement paths, DEC-010 routing bypass, strict facts/settings check, peer and existing-run results, discovery reads, persistence/DTO and the card otherwise match the design and requirements.
