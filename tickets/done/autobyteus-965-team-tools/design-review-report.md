# Design Review Report — autobyteus-965, tools set on a Team

## Review Round Meta

- Upstream: `requirements-doc.md` (SR-001), `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` (SR-003), all in this folder
- Supplements reviewed: `evidence/contract-prototype-result.json`, `evidence/module-cycles-planned-imports.txt`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`; round 2; prior round ARCH-REV-001 (`Fail` on SR-002); this round is authoritative
- Trigger: design revision SR-003, answering ARCH-REV-001, 2026-12-26
- Current-state evidence: code at `22fb84a7f5` (`6577f62e2f` adds only this folder and `docs/design-cases.md`; `origin/personal` has not moved). Server paths are under `autobyteus-server-ts/src/`, web paths under `autobyteus-web/`
- Rechecked in this round: the web part, DS-003, dependencies, reuse, overlap, mapping, removal and the walk. The server design is unchanged since ARCH-REV-001; its verdicts are carried

## Routing Classification Review

- `task_size=Medium`, `architectural_risk=High`. Reviewed and justified: a new stored and GraphQL field, a new personal setting, and an async change of the resolution all runtimes use.
- Independent Architecture Review required by the classification: `Yes`. User approval of the design: `Not required`, stated in the design.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved behavior: a member's tools are its own plus its Team's, live and at reopen, wherever the Team runs; for a package Team the user's list is a personal setting. Only tools.
- Scope guardrail confirmed. Preserved: UC-007, UC-009, saved Teams and settings.
- Each blocking finding is traceable to an approved ID: `Yes`. Material ambiguity: none. Missing use cases: none.
- Statements about existing code, opened at their lines: F-1 to F-13 and F-15 to F-17 hold. Checked independently:
  - `toolNames` has no reader for a run outside the two resolutions; the application validator is the only other reader (F-5, F-10).
  - Every production call site sits in an async function; `exposureOf` is called from one (`autobyteus-agent-run-backend.ts:184`).
  - Claude and Codex restore contexts hold placeholders that the bootstrappers replace, so a reopen resolves again (`agent-run-restore-context-factory.ts:47`, `claude-session-bootstrapper.ts:91`).
  - Only the node reader and the update candidate build a Team definition field by field (`agent-team-definition-node-reader.ts:31`, `agent-team-definition-service.ts:115`); both are in the mapping. An Org save writes no Team file.

| UC ID | UC Status | Alignment | Trigger / Current State | Spines, Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass (DS-001) | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass (DS-002) | Confirmed | None |
| UC-003, UC-004 | New | Pass | Pass | Pass (DS-003) | Confirmed | None |
| UC-005 | New | Pass | Pass | Pass (DS-001, DS-003, DS-004) | Confirmed | None |
| UC-006 | New | Pass | Pass: a mounted or delegated Team is its own Team run; `member-instance-scope.ts` gives `team_member` with the Team's definition ID | Pass (DS-002) | Confirmed | None |
| UC-007 | Passing through | Pass | Pass: `task_agent` and `standalone_agent` get `null` | Pass (DS-002) | Confirmed | None |
| UC-008 | New | Pass | Pass | Pass (DS-002) | Confirmed | None |
| UC-009 | Passing through | Pass | Pass | Pass (DS-001) | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear | Linked | Complete | Consistent | Status Clear | Action |
| --- | --- | --- | --- | --- | --- | --- |
| `contract-prototype-result.json` | Pass | Pass | Pass | Pass: its lists match P-1 | Pass | None |
| `module-cycles-planned-imports.txt` | Pass | Pass (P-4) | Pass | Pass: the same result as my own run in round 1 | Pass | None |

## Task Design Health Assessment Verdict

| Area | Result | Evidence | Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Design, Task Design Health | None |
| Root cause explicit | Pass | F-5, F-8, F-11, F-15, F-16 | None |
| Refactor decision explicit | Pass | The picker out of the agent form, with the tag input; the member card out of the Team form | None |
| Decision supported by the design sections | Pass | The Team form has 499 non-empty lines (measured); the member card takes about 50 of them out | None |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader | Identity, Lifecycle | Walked, With Examples | Checked Against Reality | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `team-config.json` `toolNames` | Pass | Pass | Pass | Pass (P-1) | Pass | Pass |
| Personal setting `agent_team:<id>` tools | Pass | Pass | Pass | Pass (P-1; the update by the agents' rule, an acceptance criterion) | Pass | Pass |
| GraphQL output and inputs | Pass | Pass | Pass | Pass | Pass | Pass |

A save of a package Team that changes another field writes the base list to the file, not the personal one: the candidate starts from the base definition (`agent-team-definition-service.ts:328-331`).

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Team files, personal settings | Directly Usable — No Migration | Pass | Pass | N/A | Pass | The tolerant reader fills optional fields by one rule, without a version branch |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner, Call Order | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return-Event | Pass | Pass: the other listeners and their effect are named | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool resolution | Pass | Pass | Pass | Pass | No runtime reads a Team |
| `AgentTeamDefinitionService.getDefinitionById` | Pass | Pass | Pass | Pass | The reader gets the effective, last good value and does not use the instruction cache |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Combine names, personal setting, live change, live reader | Pass | Pass | N/A | Pass | |
| Tool picker | Pass | Pass | Pass | Pass | The tag input moves with it |
| Room in the Team form | Pass | Pass | Pass | Pass | No member card exists elsewhere: `AgentTeamDetail.vue` has read-only articles, `AgentTeamMemberDetailsPanel.vue` edits the selected member |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Own plus Team's tools | `runtime-agent-tool-exposure.ts`; native variant | One owner | Pass | - |
| List settings of a kind | `FIELDS_OF_KIND`; branches at `personal-settings-service.ts:156,195,237` | One owner | Pass | - |
| Announcing a Team change | Folder announce; the service for an application-owned Team | Separate | Pass | `reloadOwningFolder` returns early for such a Team; same split as `agent-definition-service.ts:343` |
| Reading the Team for a member | Instruction cache; tools reader | Separate | Pass | One is fixed at start, the other live |
| Application's tool check | Agent; Team | One owner | Pass | - |
| The user's picture in a definition form | `AgentAvatarField.vue`; the Team form's own block and canvas header | Not touched | Pass | Two owners exist today; the change adds none and does not need the picture |

## Dependency Graph Verdict

Module graph: the project's `scripts/module-cycles/check.mjs` on throwaway clones of `575bc8b47a` with the planned imports as stubs. Mine (round 1, with the tag input in `components/definitions`) and the Solution Designer's (P-4, with the member card and the server edge) agree: **0 new reciprocal pairs, exit 0**.

- Server: one new type-only edge, `agent-team-definition/services` → `agent-definition/services`, in an existing direction.
- Web: two ordinary edges inside the existing cyclic group, `components/agentTeams/form` → `components/definitions` and → `types`. The design records them as accepted. I agree: neither has a way back that the change adds.

The planned graph is explicit: `Pass`. Each new edge, the forbidden direction (`components/definitions` never imports from its users) and the collaborator wiring are listed.

| Common Dependency Break | Added Or Extended | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | The check above | The generic tag input lies with the shared picker now | Pass |
| Edge against a spine | No | - | - | Pass |
| Lower module depending on a feature | No | `components/definitions` imports only itself and a store | - | Pass |
| Boundary bypass | No | - | - | Pass |
| Hidden dependency | No | The signal is an optional notification input, as in the agent service; `teamToolNames` is required | - | Pass |
| Unused or missing edge | No | - | - | Pass |

Claims about imports: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `MemberExecutionContext.teamToolNames` | Pass | Pass | Pass | Low | Pass |
| `selectedToolNames` | Pass | Pass | Pass | Low | Pass |
| Async `resolve…Exposure`, `exposureOf` | Pass | Pass | Pass | Low | Pass |
| GraphQL field and inputs | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. The reader binds the definition ID and keeps the resolution away from the Team service.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Ownership | Decision | Right Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Team definition, personal settings, member context, resolution | Pass | Pass | Pass | Pass | |
| Web definition components | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool picker with sources and "add all" | Pass | Pass | Pass | Pass | |
| Own + Team names | Pass | Pass | Pass | Pass | |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundant Removed | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `PersonalSettingValues.toolNames` | Pass | Pass | Pass | Pass | Pass | |
| `RuntimeAgentToolExposure` | Pass | Pass | Pass | N/A | Pass | |

Derived consumers of the changed structures listed: `Pass`. Vocabulary: `Pass` ("Team tools" and the "Personal setting" entry are in the mapping).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Server files in the mapping | Pass | Pass | N/A | Pass | |
| `DefinitionToolsField.vue`, `AgentTeamToolsSection.vue`, form, detail page, note | Pass | Pass | Pass | Pass | |
| `AgentTeamMemberCard.vue` | Pass | Pass | N/A | Pass | Shows one member and emits; the rules stay in `useAgentTeamDefinitionFormState.ts`. The four props and three events cover all the markup uses (`AgentTeamDefinitionForm.vue:145-198`) |
| `GroupableTagInput.vue` (moved) | Pass | Pass | N/A | Pass | One importer, three tests and `docs/skills.md` follow; all are in the mapping |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Matches Boundary | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `components/definitions`, `components/agentTeams/form` | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Picker logic, the tag input's old place, member card markup, kind branches, note text | Pass | Pass | Pass | Pass | No dead code found in the touched files while reading them |

## Legacy / Backward-Compatibility Verdict

| Area | Retention | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Sync resolution, old files | No | Pass | Pass | No second, synchronous resolution |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Contract, resolution, web, tests | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Live reader, stored shapes, form section | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass`. My own walk over the code: save (own, package and application-owned Team), start, live add and remove, reset, package update, Org, delegated copy, agent alone, reopen, a tool missing on the node, a deleted Team. In this round also: the skills, tools and processor fields of the agent form with the moved tag input; picking, removing and switching the coordinator through the member card; an application-owned Team's save reaching the signal's other listeners. Each rule has an owner. A deleted Team gives no tools; an agent definition that is gone leaves the run as it is, as today.

## Material Premise Validation

None: no finding rests on an assumed scenario.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

None open. Resolved in SR-003, each checked in the current design and code:

- AR-001 (was `Medium`): `GroupableTagInput.vue` and its test move to `components/definitions`; the edges are listed; the cycle check passes.
- AR-002 (was `Medium`): `AgentTeamAvatarField.vue` is gone from every section; the avatar block and the canvas header stay as they are; the member card is extracted instead.
- AR-003 (was `Low`): DS-003 names the live Team runs, the live Orgs and the skill notices, and the visible effect. It agrees with `agent_team_execution.md`, "Membership Follows The Definition".

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 (carried from ARCH-REV-001) | - |
| 2 | `Data Contract And Persisted Data` | 10 (carried from ARCH-REV-001) | - |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 (carried from ARCH-REV-001) | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 (carried from ARCH-REV-001) | - |
| 8 | `Shared Structures` | 10 (carried from ARCH-REV-001) | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 10 | - |

Overall: 10/10. Pass bar 9.5 in every category: met. The score means no open finding in the design; it does not say the behavior is proven.

## Classification

`N/A` (Pass)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- Suggestion for implementation, not a condition: the literal audit covers `components/agents/` but not `components/definitions/` (`localization/audit/migrationScopes.ts`), so the moved tag input and the new picker would no longer be audited. Add `components/definitions/` to a scope, for example M-010. I tried it with the tag input moved: the audit passes. `AgentTeamMemberCard.vue` likewise leaves the strict scope M-014, which names the Team form by file; add the new file there.
- Await the resolution before `assertAccepting()` in the Antigravity and ACP factories; it is in the design's Guidance For Implementation.
- Not proven yet, and rightly acceptance criteria: a configured MCP server's tool on a Team, a reopened run, the other runtimes, the package update, the UI.
- A small merge with autobyteus-961 in the validator (R-1).

## Latest Authoritative Result

- Review Decision: `Pass`, ARCH-REV-002 on SR-003
- Material-Premise Gate: `Pass`
- Score: 10/10; no category below 10
