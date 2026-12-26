# Code Review Report — autobyteus-965

`TF` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools`. Server paths below are under `autobyteus-server-ts/src/`, web paths under `autobyteus-web/`, unless a longer path is given. Lines are those of commit `fe7d8846ac`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `TF/requirements-doc.md` (approved, SR-001)
- Investigation Notes Reviewed As Context: `TF/investigation-notes.md`
- Solution Revision Record Reviewed As Context: `TF/solution-revision-record.md`
- Design Spec Reviewed As Context: `TF/design-spec.md` (SR-003)
- Supplemental Task Artifacts Reviewed As Context: `TF/evidence/`, `TF/follow-ups.md`
- Relevant Solution Revision IDs: `SR-001`, `SR-003`
- Design Review Report Reviewed As Context: `TF/design-review-report.md` (Pass)
- Architecture Review Revision Record Reviewed As Context: `TF/architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-002`
- Implementation Handoff Reviewed As Context: `TF/implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `TF/implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `TF/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: Implementation Engineer, IR-001
- Prior Review Round Reviewed: None
- Latest Authoritative Round: 1
- API/E2E, delivery and failure-origin fields: `N/A`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The change touches the tool resolution shared by all runtimes and a stored definition shape.

## Review Scope

- Changed implementation and behavior reviewed: `22fb84a7f5..fe7d8846ac`: a Team's `toolNames`, their union into each member's tools, live change, package personal setting, application launch check, Team form and Team page, the shared tool picker.
- Files / areas reviewed: every changed server and web source file, the changed tests, the docs, the two shipped application Team files.
- Base drift: `origin/personal` (`402992cdf6`) is two commits ahead, ticket documents of autobyteus-94 only. The trial merge is clean.
- Explicit exclusions: autobyteus-961 (not on the base); behavior on the real Claude, Codex, ACP and native runtimes.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. A Team's tools go to every member on top of its own, wherever the Team runs; nobody else gets them.
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: ARCH-REV-002, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: None
- Remaining material ambiguity: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `components/agentTeams/AgentTeamDefinitionForm.vue:184` (section), `:456` (submit), `:482` (fill) → GraphQL `api/graphql/types/agent-team-definition.ts:372`, `:410` → `agent-team-definition/services/agent-team-definition-service.ts:133` → config writer `agent-team-definition/providers/agent-team-definition-config.ts:193`. The page reads it back at `components/agentTeams/AgentTeamDetail.vue:62`. A failed save uses the form's existing error path. | |
| UC-002 | Confirmed | `agent-team-execution/services/member-team-context-builder.ts:101` gives a member a reader → `agent-execution/shared/runtime-agent-tool-exposure.ts:82` adds the Team's names after the agent's own; the builder removes duplicates. Every factory and bootstrapper awaits it (Antigravity, ACP, Claude, Codex; native through `autobyteus-runtime-tool-exposure.ts:29`). An unknown name is skipped by the catalogs, as an agent's own is. | |
| UC-003 | Confirmed | Save → folder reload → change signal → `tool-list-updates/services/tool-list-update-service.ts:245` → each backend's `applyDefinitionTools` resolves again with the member context. The reader never uses the summary cache (`member-team-context-builder.ts:120`). The notice is the existing one. | |
| UC-004 | Confirmed | Same path; the union is recomputed from both lists, so a member's own tool stays. | |
| UC-005 | Confirmed | `agent-team-definition-service.ts:336` keeps the file's list, `:357` stores the difference; `personal-settings/services/personal-settings-service.ts:65` maps the two fields for agents and Teams; `agent-packages/services/package-edit-capture.ts:58` carries hand edits over an update. | |
| UC-006 | Confirmed | The same builder serves a Team on its own, in an Org and as a delegated copy. An application-owned Team has no folder reload, so its save fires the signal itself (`agent-team-definition-service.ts:351`). | |
| UC-007 | Confirmed | `standalone-agent-run-root/services/standalone-run-agent-context-builder.ts:61` passes `null`; a task agent also gets `null` (`member-team-context-builder.ts:101`). | |
| UC-008 | Confirmed | A restored member gets a new context from the same builder, in-process or after a restart, so the reader reads the current Team. | |
| UC-009 | Confirmed | `components/agents/AgentDefinitionForm.vue` uses `components/definitions/DefinitionToolsField.vue`, whose logic is the removed code. One deliberate difference: C-1 below. | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, UC-009 | User | User editing a Team or agent | Rename it and save with Enter | Name field of the form | Normal | Enter presses the form's first submit button | The form saves; tools do not change | `evidence/IMP-02-enter-before-fix.png`, `evidence/IMP-02-ui-flows.log` | Supported Normal Scenario | Use |
| S-2 | UC-003, UC-004 | User | User | Change a Team's tools while members work | Team form | Normal | See UC-003 | Members take the change, with a notice | `evidence/IMP-01-team-tools-probe.json` | Supported Normal Scenario | Use |
| S-3 | REQ-009 | Contract | - | A shipped Team file has the full authoring shape | Repository test on shipped files | Normal | Strict parser | The file lists every field | `tests/unit/collaboration-definition-admission/definition-authoring.test.ts` | Supported Normal Scenario | Use |
| S-4 | DESIGN.md documentation contract | Contract | Developer | Learn which tools an agent gets | Module docs | Normal | - | The doc matches the code | Docs named in CR-001 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The shared picker changed: "Add All" is `type="button"`, the search box ignores Enter. The agent form changes too, though the design says the picker moves unchanged | S-1 | A user types a name and presses Enter; no coincidence needed | Without it, Enter in the Team's name field would add a whole tool group to every member instead of saving | `components/definitions/GroupableTagInput.vue:34`, `:45`; handoff, "where the result differs" | Reject | | Accepted deviation, reason recorded. UC-001 needs it, the cause is in the shared component, and a switch per form would keep a defect on the agent form |
| C-2 | `"toolNames": []` in two shipped application Team files, not in the design's file mapping | S-3 | - | Without it the authoring-shape test fails | `applications/brief-studio/agent-teams/brief-studio-team/team-config.json:8`, `applications/socratic-math-teacher/agent-teams/socratic-math-team/team-config.json:7` | Reject | | Required by the contract; an empty list changes nothing |
| C-3 | A Team file naming a tool twice is refused, while an agent's file tolerates it | REQ-009 | Only a hand-written file does it; the picker cannot | The Team is listed as unreadable with a clear message | `agent-team-definition-config.ts:111` | Reject | | The design's contract says "no duplicates", and the doc says so |
| C-4 | The new `await` before a run's tools are replaced: the run could stop in between | S-2 | Needs a stop inside one file read | The apply throws, is caught and logged per run | `tool-list-update-service.ts:245` | Reject | | Handled by existing code; passes are serialized per run |
| C-5 | Two new web edges inside an existing cyclic group | Design, Dependency Rules | - | No new reciprocal pair | `evidence/IMP-10-repository-gates.log` | Reject | | Planned and accepted by the design and its review |
| C-6 | Three doc sentences still say only the agent's own definition gives a tool | S-4 | A developer reads the module doc | Wrong for a Team member since this change | See CR-001 | Promote | This ticket | `Low`: correct the sentences |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Use-case table; IMP-01 and IMP-02 confirm the traces | None |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | N/A | No separate Product design; section place, help line and empty text match the requirements | None |
| Data contract followed | 2 | Pass | One field `toolNames` in file, domain, GraphQL and web; the union is computed at resolution and never stored | None |
| Approved persisted-data transition decision followed | 2 | Pass | Tolerant reader, no migration, no version branch (`agent-team-definition-config.ts:165`) | None |
| Reusable owned structures check | 2 | Pass | `personal-settings-service.ts` uses one list table instead of three `kind === "agent"` branches | None |
| Shared-structure/data-model tightness check | 2 | Pass | `teamToolNames` is a reader or `null`; its absence is refused (`member-execution-context.ts:110`) | None |
| Data-flow spine preserved | 3 | Pass | Definition → member context → `selectedToolNames` → exposure → runtime, as designed; the live change enters at the existing signal | None |
| Off-spine concern clarity | 3 | Pass | Personal settings, edit capture and application validation stay at their owners | None |
| Task design health assessment preserved | 4 | Pass | Handoff matches the design's assessment | None |
| Ownership boundary preservation and clarity | 4 | Pass | The union is decided only in `selectedToolNames`; no other reader of a run's tools goes around it (searched all `toolNames` readers) | None |
| Existing capability/subsystem reuse check | 4 | Pass | Tool-list update service, personal settings and picker reused | None |
| Repeated coordination ownership check | 4 | Pass | All runtimes call the shared resolution | None |
| No unjustified duplication | 4 | Pass | The picker logic moved out of the agent form; one `validateToolNames` for agents and Teams | None |
| Empty indirection check | 4 | Pass | `DefinitionToolsField` owns loading, groups and add-all; `AgentTeamToolsSection` owns layout, mark and texts | None |
| Authoritative Boundary Rule check | 4 | Pass | The reader calls the Team definition service, not its store | None |
| Dependency graph check | 5 | Pass | `check:module-cycles`: 0 new reciprocal pairs; two in-group edges, both in the plan (IMP-10) | None |
| Visible dependencies check | 5 | Pass — deviation recorded, reason holds | `changeSignal?` is optional on the Team service as on the agent service (design); production passes it (`create-bundle-backed-definition-services.ts:55`) | None |
| Interface clarity | 6 | Pass | GraphQL: absent or null keeps, a list replaces, `[]` clears | None |
| Separation of concerns and file responsibility | 7 | Pass | Form shrinks from 499 to 471 lines through two owned components | None |
| File placement check | 7 | Pass | Shared picker in `components/definitions`, Team parts in `components/agentTeams/form` | None |
| Flat-vs-over-split layout judgment | 7 | Pass | Three small components, each with one job | None |
| Naming quality | 8 | Pass | "Team tools" is defined in `GLOSSARY.md` and used the same way in code, docs and UI | None |
| Patch-on-patch complexity control | 9 | Pass | None added | None |
| Relevant test scenarios and assertions | 11 | Pass | Each runtime has a unit case with Team tools; union, order, removal, reset, capture and the task-agent `null` are asserted | None |
| Test fixtures/helpers reusable | 11 | Pass | `testMemberExecutionContext` gains one optional input; other edits are `await` | None |
| No stale, duplicated, or compatibility-only tests | 11 | Pass | The old "Team has no tools setting" refusals moved to kinds that have none | None |
| Test Plan And Placement: outside the picked groups | 11 | Pass | None. Tests in `projects`, `remote-collaboration` and `token-usage` are named search hits | None |
| Test Plan And Placement: folder and name | 11 | Pass | `tests/unit/application-platform/application-runtime-definition-validator.test.ts`, `components/definitions/__tests__/{DefinitionToolsField,GroupableTagInput}.spec.ts`: right folder, clear names | None |
| Test Plan And Placement: catalog | 11 | Pass | No new group or line needed; the check passes (IMP-10) | None |
| API/E2E readiness | 11 | Pass | A real-run probe source is ready to reuse; open cases are listed under Residual Risks | None |

**Checks I ran** (macOS 26, commit `c76bbe8ddb`, no source difference to `fe7d8846ac`), because the handoff did not record them: `tests/architecture`, and the unit and integration folders that use Team definitions (Team, Org, package and agent definitions, API, collaboration, application platform and bundles, personal settings, tool-list updates). All files in those folders pass. 99 of them first failed to load because `@autobyteus/application-sdk-contracts` was not built in this worktree; after building it they passed, and I removed the build. `scripts/check_secrets.sh origin/personal..HEAD` passes. Six application-backend files need the built Brief Studio package and were not judged here; IMP-07 records them as passed.

## Source File Size And Structure Audit

No changed source file is over 500 lines, and no change is over 220 lines. All rows: SoC `Pass`, placement `Pass`, no action.

| Source File | Before | After | `>500` | `>220` Delta |
| --- | --- | --- | --- | --- |
| `agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.ts` | 490 | 490 | Pass | Pass (1/1) |
| `agent-execution/backends/autobyteus/autobyteus-agent-run-backend.ts` | 393 | 394 | Pass | Pass (3/2) |
| `api/graphql/types/agent-team-definition.ts` | 377 | 386 | Pass | Pass (14/2) |
| `agent-team-definition/services/agent-team-definition-service.ts` | 371 | 380 | Pass | Pass (14/5) |
| Antigravity, Codex, ACP and Claude backends, factories and bootstrappers (8 files) | 148–361 | unchanged | Pass | Pass (1–2 lines each) |
| `personal-settings/services/personal-settings-service.ts` | 252 | 250 | Pass | Pass (25/26) |
| `agent-packages/services/package-edit-capture.ts` | 199 | 201 | Pass | Pass (4/2) |
| `agent-team-definition/providers/agent-team-definition-config.ts` | 177 | 189 | Pass | Pass (14/1) |
| `agent-team-definition/domain/agent-team-definition.ts` | 133 | 141 | Pass | Pass (8/0) |
| `application-platform/runtime/application-runtime-definition-validator.ts` | 124 | 134 | Pass | Pass (21/10) |
| `agent-execution/shared/runtime-agent-tool-exposure.ts` | 117 | 129 | Pass | Pass (16/3) |
| `agent-collaboration/execution/domain/member-execution-context.ts` | 120 | 127 | Pass | Pass (8/0) |
| `agent-team-execution/services/member-team-context-builder.ts` | 118 | 125 | Pass | Pass (8/0) |
| Other server files (7) | 28–126 | 29–126 | Pass | Pass (8 lines or fewer) |
| `components/agentTeams/AgentTeamDefinitionForm.vue` | 499 | 471 | Pass | Pass (24/55) |
| `components/agents/AgentDefinitionForm.vue` | 422 | 371 | Pass | Pass (6/59) |
| `stores/agentTeamDefinitionStore.ts` | 341 | 345 | Pass | Pass (4/0) |
| `components/definitions/GroupableTagInput.vue` (moved) | 149 | 149 | Pass | Pass (2 lines) |
| `components/agentTeams/AgentTeamDetail.vue` | 139 | 146 | Pass | Pass (8/0) |
| `components/agentTeams/form/AgentTeamMemberCard.vue` | 0 | 61 | Pass | Pass (65/0) |
| `components/definitions/DefinitionToolsField.vue` | 0 | 53 | Pass | Pass (59/0) |
| `components/agentTeams/form/AgentTeamToolsSection.vue` | 0 | 28 | Pass | Pass (30/0) |
| Other web files (4) | 28–148 | 29–150 | Pass | Pass (4 lines or fewer) |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | A missing field reads as none: a tolerant reader, not a version branch |
| No legacy old-behavior retention in changed scope | Pass | The `collaboration` note kind and its texts are gone; no reference to the picker's old path remains in source |
| Dead code removed in the touched files and modules | Pass | The agent form's tool source, loading and add-all code were removed |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: most docs are already updated in this change; three sentences are not (CR-001).
- Files or areas likely affected: `autobyteus-server-ts/docs/modules/agent_tools.md:260`, `:324`; `docs/custom-application-development.md:418`.

## Additional Material Premise Validation

Upstream decisions: all `Confirmed`, unchanged. New or reclassified premises: None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 9.5 | CR-001 |
| 11 | `Tests And API/E2E Readiness` | 10 | |

- Pass bar `9.2` in every category: met. Overall: 9.95, rounded `10.0`.

## Findings

### CR-001 — Three doc sentences still say only an agent's own definition gives a tool

- Severity: `Low`, category 10
- Protects: REQ-002 as documented; candidate C-6
- Problem: since this change a member also gets the tools set on its Team.
  - `autobyteus-server-ts/docs/modules/agent_tools.md:260`: "an agent gets one only when its definition's `toolNames` select it"
  - `autobyteus-server-ts/docs/modules/agent_tools.md:324`: "an agent gets it only when its definition's `toolNames` list it"
  - `docs/custom-application-development.md:418`: "the relevant Agent or Team member must select the name through its normal `toolNames` configuration"
- Required action: say that the agent's definition or its Team's selects it. Proportionate: three sentences, no code. It does not block; the documentation sync in delivery can do it, or implementation if it touches the ticket again.
- Classification and owner: documentation correction; Delivery Engineer (docs sync)

## Follow-ups

None added. FU-001 to FU-003 were already recorded by earlier stages.

## Classification

`Pass`: no failure classification.

## Recommended Recipient

- `/api_e2e_engineer`, then an informational note to `/implementation_engineer`.

## Residual Risks

Not tested yet on a real server; each is an ordinary use of the feature:

- AC-002 on Claude, Codex, ACP and native: each runtime passes the list on in its own way, and only Antigravity ran for real. The other four have unit cases.
- AC-005 with a real package update, hand-written Team tools included.
- REQ-006 for an application-owned Team, its save while it runs included: this path has its own signal.
- AC-008 after a server restart: users close the app between runs.
- No durable E2E case for Team tools exists yet; IMP-01 was temporary.
- The fresh-start build of `RELEASE.md` is still to be done before the merge.
- A merge conflict with autobyteus-961 in `application-runtime-definition-validator.ts` is likely when that lands.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10.0/10` (9.95); below 10: category 10 at 9.5 (CR-001)
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: the user's rule for this Task: no release without the user's word.
