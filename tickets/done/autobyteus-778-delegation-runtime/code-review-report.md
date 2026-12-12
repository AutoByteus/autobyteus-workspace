# Code Review Report — autobyteus-778 (delegate_task runtime_model)

## Review Round Meta

- Review Entry Point: `Implementation Review` (round 10, CRR-011, targeted on the DR-001 base merge, IR-006); round 9 was `API/E2E Failure-Origin Review` (CRR-009, API-F04); round 8 was `Implementation Review` (CRR-008, targeted on CR-007); round 7 was `API/E2E Failure-Origin Review` (CRR-007, API-F03); round 6 was `Implementation Review` (CRR-006, targeted on CR-006); round 5 was `API/E2E Failure-Origin Review` (CRR-005, API-F02); round 4 was `Implementation Review` (CRR-004, targeted on CR-005); round 3 was `API/E2E Failure-Origin Review` (CRR-003, API-F01); rounds 1–2 `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) at SR-007, with the 8678c1a861 clarification (REQ-008 existing-run wording)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md) (as cited by the design: A1–A24, E*, P1/P2)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md) through the 8678c1a861 clarifications
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) SR-007
- Supplemental Task Artifacts Reviewed As Context: `evidence/contract-prototype.*` (as cited), implementation evidence `evidence/IMP-*.log` index in the handoff
- Relevant Solution Revision IDs: SR-007 (SR-005, SR-006 as history)
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md) (committed version; the reviewer's two unstaged edits excluded)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-004 Pass (ARCH-REV-001..003 history)
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md) (round 1: c24b0cd400; round 2: 9882231ed5)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-011`
- Current Review Round: 10
- Round 10 scope: `Targeted Delta Review` of the integration. Merge bfaeb3a7cc (parents 2bfccf8753 and origin/personal 441b6f8666; 7 overlapping paths, 2 hand-resolved), the matcher type narrowing ddab42d541, evidence 0c96ccafd5 (IMP-35..45) and handoff 5ca330336c (IR-006). SR-008 (58d83880f2) changes ticket documents only.
- Round 9 failure context: API-REV-004, API-F04. The whole phone gate `pnpm -C autobyteus-web test:e2e:mobile-shell` (API-08-r4): 148 of 150 journeys green. MSP-83-5 was a harness ordering issue, fixed by API/E2E in cbddc6aef7 (left for the test-code review). MSP-28 (separate node: send PNG/PDF/notes, expect the sent thumbnail and viewer) timed out after a draft `GET` 500 ENOENT. Timing reproduction API-08T2-r4: finalize renames the draft between the lookup and the read; finalize POST 200; no final image fetch. API-08T-r4 hit the same through an early viewer tap; API-08R-r4 passed both orders. Product 0c4216d01b; evidence c0bddd9118, ee4428fb58.
- Round 8 scope: `Targeted Delta Review` — f2549f7b7b → 0c4216d01b, only `autobyteus-web/assets/icons/phone-icon-bundle.json` (IR-005; evidence 6ec63dfd5c IMP-31..34, handoff 0cc1b0a5ff).
- Round 7 failure context: API-REV-003 Fail, API-F03. The whole web suite (`pnpm -C autobyteus-web test:nuxt --run --maxWorkers=2`, API-05NR-r3: 7034 passed, 2 assertions failed at `scripts/__tests__/buildIconBundle.spec.ts:19,34`) and `pnpm -C autobyteus-web icons:check` (API-05IC-r3: exit 1) both fail. Probe API-05IX-r3: removing the one missing entry makes the generated bundle byte-equal to the committed one. Product 528da999bf; tests through f6831b5a41; evidence 7e176f8956.
- Round 6 scope: `Targeted Delta Review` — a0f40cf609 → 528da999bf, only `autobyteus-server-ts/typecheck-baseline.json` (IR-004; evidence f0b3ce4b49 IMP-27..29, handoff 37a5e41c1c). Nothing else outside `tickets/` changed since b1b62956c6.
- Round 5 failure context: API-REV-002 Fail, API-F02 (API-10B/10C). This is a scoped server typecheck baseline comparison (TS 5.9.3; the project's `compareWithBaseline` over the 14 touched test files that have baseline entries, inputs taken from git). Base a8d348cd22: no difference. Reviewed head 20b453b631: 0 added, 0 higher, 5 lower (12 fewer diagnostics). Evidence `evidence/API-10C-r2.log`, `evidence/API-10B-r2.log`. Product 89bbac4d37; tests ac3cf237fb; reports 407c633a5a. Not a full package typecheck.
- Round 4 scope: `Targeted Delta Review` — 23f3cd52d6 → 89bbac4d37 (`autobyteus-web/utils/toolResultRecord.ts` and two utils specs; evidence ba51fafad0 IMP-23..26, handoff bb0aa5322f, IR-003). Only CR-005's owner changed; no server, delegation parser, status gate or API test change.
- Round 3 failure context: API-REV-001 Fail, case API-08W (`autobyteus-web` `ToolCallIndicator.spec.ts:274`, "shows the AGY delegation receipt …": expected three launch rows, got zero); evidence `evidence/API-08W.log`, `evidence/API-08S.log`; API report `api-e2e-execution-coverage-report.md` (API-F01). Product unchanged at d954513e5a; tests f5b0a8853d; report 1af67f589d.
- Review Scope: round 2 `Targeted Delta Review` — fc9e88a1e3 → d954513e5a (13 files, +77/−15; evidence f29d520ce5, handoff 9882231ed5). Round 1 was `Full Review` a8d348cd22 → 2504a5f503.
- Scope evidence: every changed file belongs to CR-001..CR-004 (three source-rule call sites + the domain helper; checker + validator owner; error class; four test files) plus the delegate-text vocabulary/SHA correction found by CR-002's grep. No spine, shared interface or data shape changed; the one new export (`explainSettingErrors`) sits in the existing settings-validation owner over an existing module edge.
- Trigger: implementation handoff IR-002 (Large / High, unchanged)
- Prior Review Round Reviewed: 1 (CRR-001)
- Latest Authoritative Round: 10

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed — public tool input/result on two transports, shared DTO union, persisted launch-source variant, several roots and both placement paths, cross-package UI. No correction.

## Review Scope

- Changed implementation and behavior reviewed: the whole server, contracts and web diff of 2504a5f503 against a8d348cd22 (117 files; source read in full for every changed `src` file): `runtime_model` parser and schema, `RuntimeChoice*` module (matching, check, records), resolver / admission / placement (catalog + in-run), routing-draft invariant, process composition and reader, the four root bindings and the org facade, `TaskDelegation` split, launch list and result contract/serialization, the two read tools (native + MCP), `readOne` + `modelSettingsView`, store parser + DTO (src + dist), web card, Settings source label, catalogs, glossary and docs.
- Round 2: the 13-file delta above, the three other projections of a member's effective source (`git grep defaultLaunchSource -- src`), `validateValue` and `modelSettingsView`, and the recorded checks IMP-17..22.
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
| UC-008 | Confirmed | parser structural refusals (`task-delegation-tool-input-parsers.ts` `RuntimeModelSchema` + `choiceIssue`), matcher/checker `RuntimeChoiceError`, caught around `resolvePlacement` and `delegatorCatalog.placementAt` (`task-delegation.ts:236-246`) before starter, Task link or files. Missing service / failed read refuse loudly. Round 2: an invalid setting is named per key (CR-003 resolved). |
| UC-009 | Confirmed (CR-001 resolved in round 2) | `delegatedLaunchList.local/ofPeer` → `toDelegateTaskResult` → web `delegatedLaunchesOfResult` → `toolCardPresentation.launches` → `DelegatedLaunchList.vue`. Round 2: entry source from `effectiveMemberLaunchSource(member, source)` (`launch-configuration-source.ts:64`), the same helper Settings (`run-tree-records.ts:101`) and the peer side (`remote-delegation-receiver.ts:33`) now call. |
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
| C-10 (r2) | CR-003's else branch names every requested key (valid siblings too) when the public settings view finds no issue | SC-3, AC-005 | A setting rejected for a constraint the public view omits (pattern, nested schema) | Refusal still names the fields and lists allowed values; never weaker than round 1 | `runtime-choice-check.ts:88-91`; `explainSettingErrors` checks a subset of the same schema's constraints, so it cannot flag a value the validator accepts | Reject | — | Proportionate fallback for a known gap in the public view |
| C-11 (r2) | `routing-decision-draft.ts:39` keeps `launchSource ?? defaultLaunchSource` inline instead of the new helper | Principle 10 | — | Same rule, same result; routing-only draft | present at base (line 37) | Reject | — | Pre-existing and agrees; no disagreement left |
| C-12 (r2) | `DELEGATE_TASK_LLM_DESCRIPTION` runtime_model line reworded ("run id", "each model's exact id, not its display name") | REQ-006 tool texts | — | Meaning kept; satisfies the existing agent-vocabulary test (AC-007 wording rule) | design/requirements do not pin this line's exact text; SHA pin updated | Reject | — | Not a defect |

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
| Ownership boundary / one owner per fact | 4 | Pass (round 2) | Round 1 Fail (CR-001). Now one domain rule `effectiveMemberLaunchSource` (`domain/launch-configuration-source.ts`) used by the result list, Settings rows and the peer launch answer. `routing-decision-draft.ts:39` keeps the same expression inline; it predates this ticket (base line 37) and agrees, so no finding. | — |
| Capability reuse | 4 | Pass | `LaunchUsabilityCheck`, `findAvailableAgentRuntimesService`, in-run lookup extracted and reused, catalog plan reused. | — |
| Repeated coordination | 4 | Pass | One matcher, one checker, one record builder for both paths; Model Routing participation decided only in the resolver. | — |
| No unjustified duplication | 4 | Pass (round 2) | CR-001 resolved | — |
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
| No stale tests | 11 | Pass (round 2) — round 1 Fail: | `peer-discovery-tools.test.ts:82` expects params `["node"]` (now `["team","node"]`) and :85 the old description; `remote-delegation-two-server.e2e.test.ts:183/3547` pins the old description. Round 2: both pins match the declared text (IMP-22 exact comparison); the parameter order is `["team","node"]` with `team` optional asserted; the wider grep also found the delegate-text vocabulary rule ("run ID" → "run id") and SHA, corrected without relaxing the rule (`agent-team-collaboration-llm-contract.test.ts`). | — |
| API/E2E readiness | 11 | Pass (round 2) | IMP-17 reproduces the five red cases at the fix; IMP-18 54/54, IMP-19 `tests/unit/agent-tools` 434/434, IMP-20 116/116, IMP-21 57/57 at d954513e5a; IMP-22 type diagnostics of the changed server files within baseline. Full package typechecks and the full server suite still not run (load); the two-server e2e pin compared statically, not executed. | — |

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
| Round 2: llm-management/services/model-config-schema-validation.ts | 148 | 167 | Pass | 20 | Pass | Pass (owner of `validateValue`/`modelSettingsView`) | — | — |
| Round 2: runtime-choice-check.ts / launch-configuration-source.ts / remote-delegation-receiver.ts / run-tree-records.ts / delegated-launch-list.ts | 108 / 67 / 99 / 117 / — | 115 / 72 / 100 / 117 / ±0 | Pass | < 15 | Pass | Pass | — | — |
| other changed source files | — | < 400 | Pass | < 60 | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | Old records read by the current parser; no version branches. |
| No legacy old-behavior retention | Pass | `resultRecord` moved, in-run closures moved; `resolveContainedDelegationPlacement` folded into `inRunPlacementAt` with the same refusals and order. |
| Dead code removed in touched files | Pass (round 2) | CR-004 resolved: `problems` is a constructor parameter only. |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why | Action |
| --- | --- | --- | --- | --- |
| `RuntimeChoiceError.problems` (`runtime-choice/runtime-choice.ts:15`) | DeadCode | `git grep -nE '\.problems\b' 2504a5f503 -- autobyteus-server-ts` → 0 hits | public field only its constructor fills | Done in round 2 (d954513e5a) |

## Docs-Impact Verdict

- Docs impact: `Yes` (done in this change)
- Why: REQ-010; docs and glossary updated (agent_tools, agent_tools_mcp_server, agent_runtimes, model_routing, remote_collaboration, collaboration_model, GLOSSARY).
- Round 2: with CR-001 fixed, `docs/modules/agent_tools.md` "the delegated run's Settings shows the source" holds for configured teams too; no doc change needed.

## Additional Material Premise Validation

None new or reclassified. The design's AR-001..AR-012 decisions hold in the code (call-time reader and refusal, offered-from-facts, required choice argument + context grouping, shared in-run lookup, two module edges, `decisionSourceOf` invariant).

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — (CR-003, CR-005, CR-007 resolved) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — (CR-001 resolved) |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — (CR-004 resolved) |
| 11 | Tests And API/E2E Readiness | 10 | — (CR-002, CR-006 resolved) |

Round 10: 10 / 10, no finding. Round 9 (failure-origin): no change; 10 / 10. API-F04 is pre-existing and unrelated (follow-up FU-005), not a finding of this ticket. Round 8: 10 / 10, every category 10, no open finding. Round 7 (failure-origin): 9.8 with category 1 at 8 (CR-007). Round 6: 10 / 10. Round 5 (failure-origin): 9.8 with category 11 at 8 (CR-006). Round 4: 10 / 10. Round 3 (failure-origin): 9.8 with category 1 at 8 (CR-005). Round 2 was 10 / 10; round 1 was 9.5 with categories 4 and 11 at 8.

## Findings

All four round-1 findings are resolved in round 2 (d954513e5a); each keeps its ID and gets a Round 2 line.

### CR-001 — Medium — category 4 — the result list derives a member's launch source by its own rule, unlike Settings and the peer side

- Protects: UC-009, REQ-008 ("The copy's Settings shows the same source"), AC-007 / AC-008 ("the other members show their own sources"); Principle 10. Candidate C-1, scenario SC-1.
- Problem: `delegated-launch-list.ts:24` uses `member.launchSource ?? (member.followsTeam ? source.defaultLaunchSource : undefined)`. The existing owners of the same fact use `member.launchSource ?? team.defaultLaunchSource`: Settings rows (`run-tree-records.ts:101`) and the peer's launch answer (`remote-delegation-receiver.ts:32`). A configured in-run team placement records non-following members without their own source (`collaborator-source-projector.ts:43-48`), so delegating to such a team (with or without a member-only choice) returns `chosen_by: "not_recorded"` and the card shows "Source not recorded" for those members, while the started run's Settings shows "As configured in this run". A mixed configured team is the ticket's own motivating case.
- Required action: derive the entry's source with the same rule as Settings (`launchSource ?? defaultLaunchSource`), preferably from one shared helper the run-tree records and the list both use, so the result, the card and Settings cannot disagree. Add a case for a configured team with a non-following member. Proportionate: a one-line rule plus one test.
- Classification: `Local Fix` — implementation.
- Round 2: **Resolved.** `effectiveMemberLaunchSource(member, team) = member.launchSource ?? team.defaultLaunchSource` in `domain/launch-configuration-source.ts`, used by `delegated-launch-list.ts:24`, `run-tree-records.ts:101` and `remote-delegation-receiver.ts:33` (the peer keeps its own `agent_default` stand-in after it, as before). The stored record's own documentation already named this rule (`run-history/domain/run-execution-tree-shared-records.ts:39`, present at base), so the helper restores the documented owner rather than adding a new one. Regression: `task-delegation.test.ts` "reports a non-following member's configured origin from the team when there is no own source" → `chosen_by: "configured"`; red at IMP-17, green at IMP-18. A whole choice still reaches every member as a follower and a named choice carries its own `delegator` source, so the shared rule gives the right chooser in every choice case.

### CR-002 — Medium — category 11 — stale tests pin the old `list_available_agents` description and parameters

- Protects: AC-001 / REQ-006 tool texts; the package's test gates. Candidate C-2.
- Problem: `tests/unit/agent-tools/agent-discovery/peer-discovery-tools.test.ts:82` expects parameters `["node"]` and `:85` the old description; reproduced at 2504a5f503: `pnpm exec vitest run --no-watch --maxWorkers=1 tests/unit/agent-tools/agent-discovery/peer-discovery-tools.test.ts tests/architecture` → 1 failed, 91 passed (18 files; the 17 architecture files pass). `tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts:183` (`TEXT_261.listAgents`) is asserted at `:3547` and will fail the same way. The handoff's checks did not include these files.
- Required action: update both pins to the new wording (and `team` before `node` in the parameter list); add an assertion that `team` is optional. Before handing back, run the server unit suite (or at least `tests/unit/agent-tools`) and grep the tests for the other changed texts (`DELEGATE_TASK_LLM_DESCRIPTION` lines, the runtime-list description).
- Classification: `Local Fix` — implementation.
- Round 2: **Resolved.** `peer-discovery-tools.test.ts` expects `["team","node"]`, `team` and `node` optional and the new description; `TEXT_261.listAgents` in the two-server e2e equals the declared text (IMP-22 exact comparison; e2e not executed). The wider grep found the delegate-text SHA and an uppercase "ID" the vocabulary test forbids; the text was corrected and the SHA updated, the rule unchanged. `tests/unit/agent-tools` 434/434 (IMP-19).

### CR-003 — Low — category 1 — an invalid setting is not named when more than one setting was given

- Protects: UC-008, AC-005 ("a text naming the member, the field and the fix"). Candidate C-3.
- Problem: `runtime-choice-check.ts:83` adds `.settings.<key>` only when the request had exactly one setting; otherwise the line is `…settings: Its model settings are invalid: Value is not one of the supported options. Allowed for …`, because `LaunchUsabilityCheck` joins only the error messages (`launch-usability-check.ts:78`) and the validator's message carries no key (`model-config-schema-validation.ts:92`). The allowed values of every setting are listed, so the delegator can still correct it, hence Low.
- Required action: name the failing setting(s), e.g. compare each requested key's value against the model's `settings` view (already in the facts) or validate per key, so the line reads `members[x].settings.effort: 'ultra' is not allowed …` as in the design's refusal example.
- Classification: `Local Fix` — implementation.
- Round 2: **Resolved.** On `model_settings_invalid`, `explainSettingErrors(model.settings, request.settings)` (new, in the validation owner, reusing `validateValue` over the public view's type/enum/min/max) yields one line per failing key: `members[worker].settings.effort: Value is not one of the supported options. Allowed for …`. A valid sibling is not named; an unknown key alongside an invalid one is named "not supported". No extra usability call. If the view finds nothing (constraints it omits), every requested key is named (C-10). Regression in `runtime-choice.test.ts` (one invalid of two; two invalid).

### CR-004 — Low — category 10 — unused public field `RuntimeChoiceError.problems`

- Protects: Principle 17 in a new file. Candidate C-4.
- Problem: `runtime-choice.ts:15` declares `readonly problems`; nothing in src or tests reads it.
- Required action: make it a plain constructor parameter.
- Classification: `Local Fix` — implementation.
- Round 2: **Resolved.** `constructor(problems: readonly string[])`.

### CR-005 — Medium — category 1 — an Antigravity (AGY) delegator's successful `delegate_task` result shows no launches on the card (round 3, API-F01)

- Protects: UC-009 / UC-013, REQ-009 ("the conversation shows REQ-008's launches at the `delegate_task` call itself"), AC-008, DS-007. REQ-009 does not limit the delegator's runtime, and AGY is a supported runtime for agents that delegate through Agent Tools MCP.
- Scenario (independent of the test): an agent running on `antigravity_cli` calls `delegate_task` and starts a new run. The AGY converter emits a successful tool result as `{ provider_state: "DONE", output: <receipt> }` (`agy-stream-event-converter.ts:258-265`, at base). API-08S captured exactly that shape from a real scoped MCP call, both live and from stored history.
- Path: `toolLifecycleParsers.ts:185` and `toolLifecycleHandler.ts:391` keep `payload.result` as is → `toolCardPresentation.ts:123` → `delegatedLaunchesOfResult` → `toolResultRecord` (`utils/toolResultRecord.ts:13-24`). That function knows a JSON string, `structuredContent`, `content[]` text and a bare record, but not the AGY wrapper. It returns the wrapper itself, which has no `delegated: true`, so `delegationToolResult.ts:23` returns null and the card shows no launch list.
- Test validity: the failing case mounts the converter's real shape. Its controls hold: the bare receipt renders three rows, and the wrapped old result without `launches` renders none. The test is valid; the cause is in the product.
- Why I missed it in rounds 1–2 (review gap): I traced DS-007 through the three result shapes the design lists ("native / MCP / history text") and did not check every delegator runtime's success shape against `toolResultRecord`. The AGY wrapper was already in the AGY backend at base, so a source trace could reasonably have caught it.
- Required action: teach the single result-shape owner, `toolResultRecord`, to unwrap a successful provider wrapper (`provider_state === "DONE"` with `output`) and run `output` through the same rules (record, JSON text, `structuredContent`, `content[]`). Do not put a second shape reader in `delegationToolResult.ts`. Leave the parser's rules as they are: no launches inferred for old, failed or unrelated results. Keep the existing `computerToolResult` tests green: the same owner serves `computerIdOfCreateResult`, which also benefits (FU-004). Proportionate: a few lines and the failing spec plus a unit case for the wrapper; no server change.
- Classification: `Local Fix` — implementation. Not a Design Impact: DS-007 already names `toolResultRecord` as the owner of result shapes; the design's list of shapes simply missed AGY's.
- Round 4: **Resolved** (89bbac4d37). `toolResultRecord` reads the value as a record (object or JSON text). When it carries `provider_state`, it returns null unless that is `DONE`, and otherwise replaces it with `output` read the same way, before the existing `structuredContent` / `content[]` rules. `delegationToolResult` and the success-status gate are unchanged. The two consumers (`delegationToolResult`, `computerToolResult`) are the only readers. Only AGY's converter sets `provider_state` on a tool result, so no other runtime's result changes. Dropping `.trim()` is harmless: `JSON.parse` ignores surrounding whitespace. Tests: wrapped native, JSON, `structuredContent`, `content[]`, each live and stored, match the bare result; ERROR, RUNNING, unmarked, malformed and launch-less wrapped results, an error-status card and another tool's card show no launches; the AGY `create_computer` ID is read only from DONE (FU-004). IMP-23: the original case was red at the base of the fix (0/3 rows); IMP-24: 43/43 across `ToolCallIndicator.spec.ts`, `toolCardPresentation.spec.ts` and `computerToolResult.spec.ts`; IMP-25 renders 3 rows for live and stored shapes; IMP-26: web guards and Volar check clean. I ran nothing: the recorded runs are at this code.

### CR-006 — Medium — category 11 — the change lowers test-file type errors without shrinking `typecheck-baseline.json`, so the mandatory server typecheck fails (round 5, API-F02)

- Protects: the TESTING.md server typecheck gate ("A lower count also fails until `pnpm -C autobyteus-server-ts typecheck:update-baseline` shrinks the baseline"), which applies to every AC. Its pass condition is `scripts/typecheck-gate/run-typecheck-gate.mjs:136-139`.
- Evidence: API-10C-r2 is the project's own comparison over git inputs. Base matches the baseline. The reviewed head is lower in five files that this ticket changes: `collaborator-admission.test.ts` 4→1, `standalone-root-collaborator-port.test.ts` 3→1, `standalone-run-roots-fixture.ts` 1→0, `collaborator-admission-launch-defaults.test.ts` 5→0, `remote-team-run-starter.test.ts` 1→0. Each appears in `git diff --name-only a8d348cd22 89bbac4d37`, and `typecheck-baseline.json` is unchanged on the branch. The lower counts come from the ticket's own test updates; nothing points to hidden errors.
- Cause: IMP-22 checked only "Over baseline: {}" (added or higher). It did not apply the gate's lower-count rule, and no full `typecheck` ran because of host load. Not a source defect.
- Why I missed it in rounds 1–4 (minor review gap): I accepted "within type baseline" as the type evidence and listed the full typecheck only as a residual risk. I didn't notice that "within" is not the gate's pass condition.
- Required action: when TESTING.md's load rule allows (DEC-011), run `pnpm -C autobyteus-server-ts typecheck:update-baseline` on the whole package. Commit the shrunk `typecheck-baseline.json`, then run `pnpm -C autobyteus-server-ts typecheck` to PASS. Don't hand-edit counts from the scoped run: the full run is the authority, and other files may move too. The update refuses growth, so any new or higher error has to be fixed, not absorbed.
- Classification: `Local Fix` — implementation (gate and packaging).
- Round 6: **Resolved** (528da999bf). The baseline diff is exactly the five reported files, generated by `typecheck:update-baseline`: three entries removed (1, 5, 1 → 0) and two lowered (4 → 1, 3 → 1). Nothing was added or raised, and no other file changed. Totals went from 869 in 283 files to 857 in 280. IMP-29 ran the full `pnpm -C autobyteus-server-ts typecheck` at 528da999bf: production errors 0, test-file errors 857 in 280 files equal to the baseline, `[typecheck] PASS`, exit 0. I ran nothing: the full gate log is at this exact code.

### CR-007 — Medium — category 1 — the expanded team list uses an icon the local icon bundle lacks (round 7, API-F03)

- Protects: UC-009, REQ-009 / AC-008 (the folded team list on desktop and phone), DS-007; the local-icons contract of autobyteus-279. That contract is `plugins/01.localIcons.client.ts` (the Iconify API is off in every build; an icon the bundle lacks renders nothing and logs a console error) and `autobyteus-web/docs/remote_access.md:220` ("after adding an icon, run `pnpm -C autobyteus-web icons:build`").
- Evidence: `DelegatedLaunchList.vue:12` renders `heroicons:chevron-up` when a team is expanded and `heroicons:chevron-down` when folded. The committed `assets/icons/phone-icon-bundle.json` has `chevron-down` but not `chevron-up`; no base source used the plain `chevron-up`, only `chevron-up-20-solid`. `icons:check` exits 1. `buildIconBundle.spec.ts` "has every icon name the source holds" and "is exactly what the source needs" fail. API-05IX-r3 shows this one name is the whole difference.
- Consequence: on every build, an expanded team list shows no up-chevron (a console error instead), and the whole web suite and `icons:check` are red. The toggle's text, state and keyboard/touch behavior are unaffected (the icon is `aria-hidden`). Medium because the mandatory web suite fails and the expanded state loses its visual cue.
- Cause: implementation added a new icon name without regenerating the bundle, and the whole web suite was not run because of load. Implementation defect.
- Review gap (minor): I reviewed `DelegatedLaunchList.vue` without checking new icon names against the bundle. The rule is in the web docs and the plugin, but not in TESTING.md or DESIGN.md. Suggestion for TESTING.md's owner: name `icons:check` as the check for a change that adds an icon name.
- Required action: run `pnpm -C autobyteus-web icons:build`. Review the asset diff: it should add only `heroicons:chevron-up`. Then `pnpm -C autobyteus-web icons:check` and `scripts/__tests__/buildIconBundle.spec.ts` must pass. Don't hand-edit the bundle and don't swap the icon to dodge the check, unless the implementer prefers an already-bundled pair (for example `chevron-up-20-solid` / `chevron-down-20-solid`, as `MobileActivityDetail.vue` uses); in that case regenerate the bundle anyway so it stays exact.
- Classification: `Local Fix` — implementation.
- Round 8: **Resolved** (0c4216d01b). I compared the parsed bundle before and after myself (every collection's icons, aliases and other keys): one addition, `heroicons:chevron-up`; nothing removed or changed. It was generated by `icons:build`. IMP-32 `icons:check` exit 0 and IMP-33 `buildIconBundle.spec.ts` + `ToolCallIndicator.spec.ts` 25/25 ran at 0c4216d01b. IMP-34 rendered the card through the real local-icons plugin: up/down icons visible, no network requests or errors.

## Round 9 — API-F04 failure origin (MSP-28)

- Scenario still approved? MSP-28 is an existing phone attachment journey (send a PNG from the composer, see its thumbnail). It is not a 778 behavior. No 778 acceptance criterion depends on it; AC-008's phone and desktop checks passed (API-08 MSP-778-1, API-08D).
- Code on the failing path, unchanged by this ticket: `git diff a8d348cd22 0c4216d01b` is empty for `autobyteus-server-ts/src/api/rest/context-files.ts` (the draft `GET` resolves the path, then reads it: lines 157-163), `project-task-context-files.ts`, `autobyteus-web/components/conversation/UserMessage.vue` (remembers a failed image by ID) and `utils/contextFiles/contextAttachmentModel.ts` (keeps the draft `storedFilename` at finalize). No changed web file is on the composer, attachment or pending-send path: they are the delegation card, run-settings rows, labels, the result parsers and the icon bundle. No changed server file is in the file routes or finalization.
- Mechanism: the trace shows a race between finalization's rename and the pending message's draft read. The race lies wholly in the unchanged code and depends on timing; high host load (75–88 during the runs) makes it more likely. API/E2E did not claim a base run. I didn't run one either: the code-path evidence settles the origin, and it does not depend on reproducing on base.
- Classification: pre-existing problem unrelated to this change → follow-up FU-005, already recorded as urgent in `follow-ups.md` and sent (723904be94). It does not fail this review, lower the score or reopen implementation. API/E2E records MSP-28 as out of scope.

## Round 10 — base merge (DR-001 / IR-006)

| Check | Result | Evidence |
| --- | --- | --- |
| Conflict: `phone-icon-bundle.json` | Pass | Regenerated, not hand-merged. My parsed comparison: the merged bundle holds every icon of both parents with unchanged bodies; vs origin/personal it adds only `heroicons:chevron-up` (181 = 180 + 1). `icons:check` exit 0 (IMP-38). |
| Conflict: `mobile-turn-failure-cases.mjs` (MSP-83-5) | Pass | `--remerge-diff`: upstream had fixed the same race independently with a per-phone `holdContinue` handle. The resolution keeps upstream's gate and adds this branch's guarantees: the frame filter is scoped to this run's socket and failure turn, and before releasing either phone, the test waits until both phones hold exactly one command and A's is Continue, B's is Switch. Original frames are released unchanged in the case's order and the gate is restored in `finally`. IMP-39 exercises the gate in a VM for both orders; the phone run is downstream. |
| Auto-merged roots | Pass | `root-team-run.ts` and `process-run-supervisor.ts`: this branch's hunks appear unchanged on top of origin/personal (`git diff a8d348cd22 2bfccf8753` = `git diff 441b6f8666 HEAD` for both files). Both stay at 500 non-empty lines (not over). |
| Other overlaps | Pass | GLOSSARY entries coexist; the typecheck baseline keeps both sides' reductions (server tests 848 in 275, IMP-41 PASS exact); probe registration sits beside the incoming Configure cases. |
| Matcher type boundary (ddab42d541) | Pass | `choiceTargetOfPlan` takes a local read-only `ChoicePlan` (kind, name, coordinator, team default, members' address and default) instead of importing `CollaboratorDefinitionPlan`. No JS change; the plan object still serves as the key. This removes the reverse `runtime-choice → collaborators` edge I noted as C-5 in round 1. |
| Dependency gate (IMP-37) | Pass | Integrated strict `check:module-cycles`: 0 new reciprocal pairs. The four review items match my round-1 import-graph result. File SCC 400→403 (the extracted `new-run-work` and `delegated-launch-list` and the checker, by planned edges). Depth 1 has 77 members unchanged, with exactly the two approved `available-agent-runtimes` edges. At depths 2 and 3 (241→242, 274→275), `runtime-choice` joins through planned consumer edges and its planned dependencies, and nothing points back to collaborators or routing. Dispositions accepted. |
| Integrated gates | Pass | Recorded at ddab42d541/58d83880f2 with loads: build, server and web typechecks (0 production errors), 586 server tests across own, reached and incoming seams, 68 web tests, contract dist, licensing and hygiene (IMP-35..45). |
| Rerun plan (four meeting places) | Pass | Covers integrated gates, both conflicts, this branch's paths reached by incoming changes, and incoming paths that exercise this work. Phone MSP-778-1, MSP-83-5 (both orders), MSP-781-6, MSP-789-1/2; the six own server E2E files and the reached incoming startup, application and listing cases. Premerge results are not blanket-repeated, and FU-005 stays separate. |

## Follow-ups

- Follow-ups this review added: FU-004 (round 3) — before this ticket, the AGY wrapper also hid `computerId` from `create_computer` cards on AGY runs (autobyteus-739); the CR-005 fix in `toolResultRecord` is expected to resolve it.
- Round 9: confirmed FU-005 (added by API/E2E) as the owner of API-F04 / MSP-28.
- Note for the design record (not a finding, C-5): the design's Dependency Rules table does not list `runtime-choice-matching.ts → collaborators/collaborator-entry-builder.ts` (type-only `CollaboratorDefinitionPlan`), which its own `choiceTargetOfPlan(plan)` placement implies.

## Classification

Round 10: `Pass` — the integration adds no finding. Round 9 (API-F04): pre-existing unrelated problem → follow-up FU-005; no finding for this ticket, implementation review stays `Pass`. Round 8: `Pass` — CR-007 resolved, no open finding. Round 7 (API-F03): `Local Fix` — implementation, for CR-007. Failure origin: implementation defect (icon bundle not regenerated), with a minor review gap. Round 6: `Pass` — CR-006 resolved, no open finding. Round 5 (API-F02): `Local Fix` — implementation, for CR-006. Failure origin: an implementation packaging/gate defect, with a minor gap in my review of the evidence. Round 4: `Pass` — CR-005 resolved, no open finding. Round 3 (API-F01): `Local Fix` — implementation, for CR-005; failure origin: implementation defect, with an earlier review gap. Round 2: `Pass` — no open finding. (Round 1: `Local Fix` (implementation) for CR-001..CR-004.) No Design Impact or Requirement Gap; Large / High unchanged.

## Recommended Recipient

- Round 10: API/E2E (primary pass rule: the IR-006 integrated rerun plan), informational note to `/implementation_engineer`.
- Round 9: API/E2E: record MSP-28 as out of scope under FU-005 and finish API-REV-004. The successful-test review of the API/E2E test changes, including cbddc6aef7, follows.
- Round 8: API/E2E (primary pass rule: icon verification, then the DEC-011 fresh unsigned package and packaged desktop and phone live/reopen), informational note to `/implementation_engineer`.
- Round 7: `/implementation_engineer`. After the fix: targeted review of CR-007 (asset diff + icons:check + spec), then API/E2E for icon verification, the fresh unsigned package and packaged desktop and whole phone live/reopen (DEC-011).
- Round 6: API/E2E (primary pass rule: rerun API-10B/10C, continue DEC-011 as amended at a0f40cf609), informational note to `/implementation_engineer`.
- Round 5: `/implementation_engineer`. After the baseline update: targeted source review of CR-006 (baseline diff + full typecheck log), then API/E2E reruns API-10B/10C and the DEC-011 gates.
- Round 4: API/E2E (primary pass rule: rerun API-08W, then the DEC-011 heavy checks), informational note to `/implementation_engineer`.
- Round 3: `/implementation_engineer` (failure-origin: implementation defect). After the fix: targeted source review of CR-005, then API/E2E reruns API-08W and continues under DEC-011. (Round 2: API/E2E; round 1: `/implementation_engineer`.)

## Residual Risks

- Full server and web package typechecks and the full server unit/integration suites were still not run (host load 28 at IR-002; 23 at this review, so I reran nothing: IMP-17..22 cover the delta at d954513e5a). API/E2E should run them.
- The two-server e2e (`TEXT_261.listAgents`) was compared statically only; API/E2E executes it.
- Real MCP clients (Codex/Claude binaries) and first-turn launch arguments are proven only by scripted SDK sessions and unit fixtures; AC-002/003/004 need API/E2E's scripted runtime evidence.
- The standalone application host refuses every `runtime_model` (no runtime report), as designed.
- `process-run-supervisor.ts` and `root-team-run.ts` sit at exactly 500 non-empty lines.

## Latest Authoritative Result

- Review Decision: `Pass` (round 10, CRR-011, integrated merge). Round 9 (CRR-009): API-F04 pre-existing (FU-005)
- Review Entry Point: `Implementation Review` (targeted, post-merge)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10/10, every category 10 (unchanged in rounds 9–10). Round 7: 9.8; round 6: 10; round 5: 9.8; round 4: 10; round 3: 9.8; round 2: 10; round 1: 9.5.
- Failure Origin (round 9, API-F04): pre-existing problem unrelated to this change (draft-rename race in the unchanged attachment paths), follow-up FU-005. Round 7 (API-F03): implementation defect: new icon name not in the local bundle (CR-007), with a minor review gap. Round 5 (API-F02): implementation gate/packaging defect: baseline not shrunk after lower counts (CR-006), with a minor review gap. Round 3 (API-F01): CR-005, fixed in round 4
- Recommended Recipient: `/api_e2e_engineer` (integrated rerun plan); informational to `/implementation_engineer`
- Notes: the parser, both placement paths, DEC-010 routing bypass, strict facts/settings check, peer and existing-run results, discovery reads, persistence/DTO and the card match the design and requirements; the result list, the card and Settings now share one source rule; settings refusals name the failing field.
