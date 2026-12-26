# Implementation Handoff — autobyteus-965

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium / High); **Pass**, ARCH-REV-002, on design SR-003.
- Requirements doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/requirements-doc.md` (SR-001)
- Investigation notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/investigation-notes.md`
- Solution revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/solution-revision-record.md`
- Design spec: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/design-spec.md` (SR-003)
- Supplemental task artifacts: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/evidence/contract-prototype-result.json`, `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/evidence/module-cycles-planned-imports.txt`
- Design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/design-review-report.md`
- Architecture review revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/architecture-review-revision-record.md`
- Triggering rework report: `N/A`

## Current Implementation Summary

A Team definition has `toolNames`. Every member of a Team run gets them on top of its own, wherever the Team runs: on its own, in an Org, as a delegated copy, in an application. They are read from the Team at each tool resolution, never stored in a run, and no agent definition is changed. The Team form has a Tools section with the agent's picker (moved to `components/definitions`), and the Team page a Tools card. A package Team's edit is a personal setting (`toolsAdded`/`toolsRemoved`).

- Implementation cycle: `Initial`
- Implementation revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Code commit: `fe7d8846ac`, on `codex/autobyteus-965-team-tools`. The ticket documents and evidence are in the commit after it.
- Related solution revision IDs: `SR-001`, `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: design spec, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the changes stay inside the owners the design names; a stored field, a GraphQL field, a personal setting and the now-async tool resolution of all runtimes.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. Every reader of a run's tools goes through the shared resolution, and every runtime can await it at start.

## Reviewed Behavior Implementation Trace

Server paths are under `autobyteus-server-ts/src/`, web paths under `autobyteus-web/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Set a Team's tools on create and edit; the Team page shows them or "None configured." | `components/agentTeams/form/AgentTeamToolsSection.vue` → `components/definitions/DefinitionToolsField.vue` → `useAgentTeamDefinitionFormState.ts` → GraphQL → `agent-team-definition/services/agent-team-definition-service.ts` → `providers/agent-team-definition-config.ts`; `AgentTeamDetail.vue` | Tried in the browser (IMP-02, IMP-03) |
| UC-002 | Every member starts with its own tools and the Team's | `agent-team-execution/services/member-team-context-builder.ts` (`teamToolNamesReader`) → `MemberExecutionContext.teamToolNames` → `agent-execution/shared/runtime-agent-tool-exposure.ts` (`selectedToolNames`) and `backends/autobyteus/autobyteus-runtime-tool-exposure.ts` → each factory or bootstrapper | Real run on Antigravity with an MCP tool call (IMP-01); other runtimes by unit tests only (IMP-06) |
| UC-003, UC-004 | A change reaches running members with the notice; a removed tool stays with a member that has it itself | Definition change signal → `ToolListUpdateService` (unchanged) → the same resolution; application-owned Team saves now fire the signal (`agent-team-definition-service.ts`, `create-bundle-backed-definition-services.ts`) | IMP-01 (AC-003, AC-004) |
| UC-005 | A package Team's tools are the user's setting; Reset returns the package's | `personal-settings/domain/personal-setting-record.ts`, `services/personal-settings-service.ts`, `agent-packages/services/package-edit-capture.ts`; the form's mark and Reset | Save and Reset: IMP-01, IMP-02 (package file untouched). A real package **update** was not run; capture is unit-tested |
| UC-006 | Members get them in an Org, as a delegated copy, in an application | The same builder for each of these Team runs; `application-platform/runtime/application-runtime-definition-validator.ts` checks a Team's tool names at launch | Org and delegated copy: IMP-01. Application: validator unit test only |
| UC-007 | An agent outside the Team gets nothing | `standalone-agent-run-root/services/standalone-run-agent-context-builder.ts` sets `teamToolNames: null` | IMP-01 (AC-007) |
| UC-008 | A reopened run has the Team's current tools | A restored member gets a new context, so the reader reads again | IMP-01 (AC-008), reopened in the same server process |
| UC-009 | The agent's Tools section works as before | `components/agents/AgentDefinitionForm.vue` → `DefinitionToolsField.vue` | IMP-02, IMP-08. **One deliberate change**, below |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

**For review: where the result differs from the design's file mapping**

1. `components/definitions/GroupableTagInput.vue`: "Add All" got `type="button"` and the search box `@keydown.enter.prevent`. Without it, pressing Enter in the **Team's name field** (which saved the Team before this change) added every tool of the first group, to every member. The agent form already did this (older), so its behavior on Enter changes too: the design says the picker moves with the same behavior. Screenshot: `IMP-02-enter-before-fix.png`.
2. The two shipped application Team files (`brief-studio-team`, `socratic-math-team`) got `"toolNames": []`: the repository's strict authoring-shape test requires it.
3. From the review's suggestions: `components/definitions/` is in localization audit scope M-010 and `AgentTeamMemberCard.vue` in M-014; the Antigravity and ACP factories await the resolution before `assertAccepting()`.

## Key Files Or Areas

The trace above; new: `DefinitionToolsField.vue`, `AgentTeamToolsSection.vue`, `AgentTeamMemberCard.vue`. Docs: server `docs/modules/agent_team_definition.md` ("Team Tools") and the modules that mention tool resolution, web `docs/agent_teams.md`, `GLOSSARY.md` ("Team tools").

## Important Assumptions

- A Team tool that this node does not have is left out, as an agent's own is (REQ-002); the Team still saves and opens.

## Known Risks

- Merge with autobyteus-961 in `application-runtime-definition-validator.ts` is likely once that lands; it is not on the base yet.
- Negligible: a Team save interrupted on the previous version and recovered by this one would check a staged file without `toolNames` against the strict shape.
- Codex and Grok take a changed tool list at their next turn, as for an agent's own tools.
- A member removed from the Team that is finishing its last turn keeps the Team's tools until it stops (design tradeoff).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `No Design Issue Found` (server); `File Placement Or Responsibility Drift` (web forms)
- Reviewed refactor decision: `Refactor Needed Now`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence: the picker left the agent form and the member card left the Team form.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source files within size guardrails: `Yes` (largest: `autobyteus-agent-run-backend-factory.ts` 490 lines with 2 changed, `AgentTeamDefinitionForm.vue` 471; no delta above 220)
- Notes: follow-ups FU-001 to FU-003 are in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/follow-ups.md`.

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows it without a migration or version-specific fallback: `Yes`
- Direct-use evidence: a `team-config.json` without `toolNames` reads as no tools (config unit test; the existing suites' older fixtures).
- Deviation: `None`

## Environment Or Dependency Notes

- `test:e2e:agent-team-detail` stays red until FU-003 is done, for a reason older than this ticket.
- Application backend suites need `pnpm -C autobyteus-server-ts test:integration:prepare` first.
- The web typecheck rebuilds the shared packages' `dist`, so it must not run beside the server typecheck.
- `origin/personal` is at `402992cdf6`, two commits past the base `22fb84a7f5`; both change ticket documents only, so nothing was merged or rerun.

## Test Impact Plan

Updated after implementation (rows marked *added*).

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `teams` | Team definition gets `toolNames`; Team form and Team page; member context builder | 5 (shared GraphQL type) |
| `agent-definitions` | Tool picker moves out of the agent form; tag input moves | — |
| `agent-packages` | Package update captures a package Team's hand-edited tools | 5 |
| `settings` | Personal setting of a Team gains `toolsAdded`/`toolsRemoved` | 3 (field shape) |
| `orgs` | `PersonalSettingsNote` kind and text; `GetAgentOrgReferencedTeam` reads `toolNames`; Team tools in an Org run | 5 |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | The tools a run gets; the shared resolution becomes async | 2 |
| `agent-tools`, `mcp-and-tool-lists`, `collaboration`, `app-runtime` | Same; application validator checks Team tools | 2 |
| `agent-runs` | Shared exposure tests live here; standalone member context | 2 |
| `restart-resume` | A reopened run reads the Team's current tools (AC-008) | 2 |
| `web-shell` | Localization messages and audit scopes | — |
| `build-release` | Demo operation coverage (changed GraphQL operations) | 5 |
| `others` | Always | — |

Unaffected areas: the groups not picked, gathered under one reason each.

- The change adds nothing to run state, streams or run history: `streaming`, `conversation-view`, `composer`, `run-settings`, `run-history`, `compaction`, `memory`, `memory-sync`, `work-journal`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `file-shares`, `terminal`.
- No runtime availability, model, launch setting or switch change: `runtime-management`, `runtime-switch`, `llm-providers`.
- No skill, project, node or remote behavior: `skills`, `projects`, `computers`, `node-access`, `remote-access`, `remote-collaboration`, `extensions`, `message-gateway`.
- No application package, page, SDK or configuration shape change: `app-catalog`, `app-config`, `app-pages`, `app-sdks`.
- No start-up, migration, update, native app, desktop shell, `autobyteus-ts` or stream contract change: `migrations`, `server-lifecycle`, `updates`, `android-app`, `ios-app`, `desktop-shell`, `phone`, `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`, `stream-contracts`.
- `background-tasks`, `token-usage`, `projects`, `remote-collaboration`: only the single search hits listed below, not the group.

Search: every name the change removes or renames, and every owner it changes. A test found is a candidate whatever its group.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `resolveRuntimeAgentToolExposure`, `resolveAutoByteusRuntimeAgentToolExposure` (become async) | `git grep -lE '<name>' -- '*.test.ts' '*.spec.ts' 'autobyteus-server-ts/tests'` | 11 server files (groups `agent-runs`, `agent-tools`, `autobyteus-runtime`, `mcp-and-tool-lists`, `projects`, `teams`) |
| `new MemberExecutionContext(` (new required input `teamToolNames`) | same | 16 files (`agent-runs`, `agent-tools`, `antigravity-runtime`, `codex-runtime`, `collaboration`, `projects`, `remote-collaboration`, `token-usage`, `tests/fixtures/current-team-run-fixtures.ts`) |
| `GroupableTagInput` (moves) | same | 3 web specs (`agent-definitions`) |
| `personalSettings.note.collaboration`, `PersonalSettingsNote` kind | same | `AgentTeamDefinitionForm.spec.ts`, `AgentOrgPersonalSettings.spec.ts`, `AgentDefinitionForm.personalSettings.spec.ts` |
| `agent_team` personal fields (`not personal for a`, `settingsOfKind(`) | same | `tests/unit/personal-settings/{personal-setting-record,personal-settings-service,personal-settings-write-forms}.test.ts` |
| `team-config.json` (new field, tolerant reader) | `git grep -lE 'team-config\.json' -- ...` | many fixtures that write it; they stay valid because a file without the field reads as no tools (AC-009) |
| `MemberTeamContextBuilder`, `AgentTeamDefinitionService` | same | builder and service tests (`teams`), admission tests, app-runtime helpers |
| `add_tools`, `handleAddAllTools` (move with the picker) | same | none |
| *added:* the Team page's section headings (a new card) | `git grep -l "'Instructions', 'Handoffs'"` | `tests/e2e/teams/agent-team-detail-probe.mjs`; the first plan missed it, because the probe pins headings and no removed name |
| *added:* exact tool lists (TESTING.md rule for the shared exposure code) | `grep -rlE 'toolInstances\|enabledTools\|tools/list\|requestedToolNames' tests` | 48 server test files; all run in IMP-06 |
| *added:* shipped repository Team files (strict authoring shape) | `tests/unit/collaboration-definition-admission/definition-authoring.test.ts` | `applications/{brief-studio,socratic-math-teacher}/agent-teams/*/team-config.json` |

Coverage decisions: the picked groups' tests and the search's hits. A new test goes into its group's folder. Server paths are under `autobyteus-server-ts/`, web paths under `autobyteus-web/`.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/unit/agent-team-definition/agent-team-definition-config.test.ts` | teams | Needs Update | REQ-001, AC-009 | Exact keys gain `toolNames`; tolerant reading, refusal of bad lists |
| `tests/unit/agent-team-definition/agent-team-definition-service.test.ts` | teams | Needs Update | REQ-001, REQ-004, REQ-005 | Create/update keep and clear; package Team save is personal; application-owned save signals |
| `tests/unit/personal-settings/personal-setting-record.test.ts`, `personal-settings-service.test.ts` | settings | Needs Update | REQ-005, AC-005 | `agent_team` now takes tool changes; the refusal cases move to a kind that has none |
| `tests/unit/personal-settings/personal-settings-write-forms.test.ts` | settings | Still Valid | — | Uses `settingsOfKind` for other fields; confirm by run |
| `tests/unit/agent-packages/package-edit-capture.test.ts` | agent-packages | Needs Update | AC-005 | A hand-edited package Team's tools carry over |
| `tests/unit/agent-execution/shared/agent-runs/runtime-agent-tool-exposure.test.ts` | agent-runs | Needs Update | REQ-002, AC-002, AC-007 | Await; union once each, missing reader, Team deleted |
| `tests/unit/agent-execution/backends/autobyteus/autobyteus-runtime-tool-exposure.test.ts` | autobyteus-runtime | Needs Update | AC-002 | Await; Team tools after default tools |
| `tests/unit/agent-team-execution/teams/member-team-context-builder.test.ts` | teams | Needs Update | REQ-002, REQ-006 | Which members read which Team's tools, at read time |
| Backend tests of Claude, Codex, Antigravity, ACP, native (one case each: the factory or bootstrapper passes Team tools) | claude-/codex-/antigravity-/acp-/autobyteus-runtime | Add | AC-002 | Design asks each runtime be covered at least by a unit or integration test |
| Application definition validator with an unregistered Team tool | app-runtime | Add | REQ-009 | No direct test of the validator exists |
| 16 `new MemberExecutionContext(` files and 11 await call sites | several | Needs Update | — | New required input; async resolution |
| `tests/integration/tool-list-updates/tool-list-update-service.integration.test.ts` | mcp-and-tool-lists | Needs Update | AC-003, AC-004 | Await; live change path |
| `components/agentTeams/__tests__/AgentTeamDefinitionForm.spec.ts`, `AgentTeamDetail.spec.ts` | teams | Needs Update | AC-001, AC-005 | Section, payload, reset of `TOOLS`, note text, Team page card |
| New spec for `DefinitionToolsField` behavior if the agent form specs do not already prove it | agent-definitions | Add | AC-001, AC-009 | Groups, MCP loading, add all |
| `components/agents/__tests__/AgentDefinitionForm*.spec.ts`, `GroupableTagInput.spec.ts` | agent-definitions | Needs Update | AC-009 | Import path; the spec moves to `components/definitions/__tests__/` |
| `components/agentOrgs/__tests__/AgentOrgPersonalSettings.spec.ts` | orgs | Needs Update | — | Note text key |
| `stores/__tests__/teams/*`, `tests/integration/teams/agent-team-definition.integration.test.ts` | teams | Still Valid | — | Optional field; confirm by run |
| `tests/unit/collaboration-definition-admission/*`, team-config fixtures | teams and others | Still Valid | AC-009 | Files without the field read as no tools; confirm by run |
| Real server run with a scripted AGY CLI (temporary probe, not committed as a test) | antigravity-runtime | Add (implementation check only) | AC-002 to AC-008 | Joins definition, resolution and runtime on a live server; durable E2E is API/E2E's |
| *added:* `components/definitions/__tests__/GroupableTagInput.spec.ts` (two Enter cases) | agent-definitions | Add | AC-001, AC-009 | A host form's Enter pressed the first "Add All" (found in the UI check) |
| *added:* `tests/unit/collaboration-definition-admission/definition-authoring.test.ts` and the two shipped application Team files | collaboration | Needs Update | AC-009 | The strict authoring shape now includes `toolNames` |
| *added:* `tests/e2e/teams/agent-team-detail-probe.mjs` and `tests/e2e/fixtures/agent-team-detail.page.vue` | teams | Needs Update | AC-001 | Headings gain `Tools`; the card's names and empty text are asserted |

- Selected to run: IMP-01 to IMP-11.

## Checks Run

Environment unless stated: macOS 26 (Darwin 25.6.0), Node 22 toolchain of the workspace, no model or provider. "Commit Tested" is the code commit's source tree: IMP-10's cycle check ran on the commit, the rest on the same source before it was committed. After the picker fix (web template only), IMP-05 and the reached folders of IMP-08 were rerun; IMP-03 and IMP-09 do not exercise the picker.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Temporary real-run probe plus `tests/e2e/personal-settings`, scripted AGY CLI and a stdio MCP server (command in the source copy) | `fe7d8846ac` | macOS 26 | server: definition, personal settings, tool resolution, live change, on a running server | AC-001 (server part), AC-002 to AC-009 | Pass | `evidence/IMP-01-team-tools-probe.json`, `evidence/IMP-01-team-tools-probe-source.ts.txt` | "10 probe cases passed, with 14 existing personal-settings E2E cases (24 passed)" |
| IMP-02 | Driven browser check of the Team and agent forms and the Team page against a test-owned node | `fe7d8846ac` | macOS 26, Google Chrome | web forms, picker, Team page | AC-001, AC-005 (form), AC-009 | Pass | `evidence/IMP-02-ui-flows.log`, `evidence/IMP-02-*.png` | `browserErrors []`; `package file tools ["list_projects"]`; `team: Enter in name field saves ["cmr_echo"]` |
| IMP-03 | `pnpm -C autobyteus-web test:e2e:agent-team-detail`, from a temporary copy with two added stubs (FU-003) | `fe7d8846ac` | macOS 26 | Team page | AC-001 | Pass (red without the stubs) | `evidence/IMP-03-team-detail-probe.txt`, `evidence/IMP-03-team-detail-1440.png` | B01, B02, B03 `Pass` |
| IMP-04 | `node ./scripts/typecheck.mjs` (server) | `fe7d8846ac` | macOS 26 | server source and tests | — | Pass | `evidence/IMP-04-server-typecheck.log` | "production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)" |
| IMP-05 | `pnpm -C autobyteus-web typecheck` | `fe7d8846ac` | macOS 26 | web source and tests | — | Pass | `evidence/IMP-05-web-typecheck.log` | "production errors: 0; test-file errors: 84 in 34 files (baseline 84 in 34 files)" |
| IMP-06 | Server vitest: every test file that pins a tool list, and every server test file this change edits or adds (71) | `fe7d8846ac` | macOS 26 | tool resolution and its consumers; definition, settings, capture | AC-002, AC-004, AC-005, AC-007, AC-009 | Pass | `evidence/IMP-06-server-affected-tests.log` | "Test Files 65 passed \| 6 skipped (71)", "Tests 921 passed \| 80 skipped (1001)" |
| IMP-07 | Server vitest: application-backend and admission suites, after `test:integration:prepare` | `fe7d8846ac` | macOS 26 | application definitions, strict authoring shape | AC-009 | Pass | `evidence/IMP-07-server-application-tests.log` | "26 passed (26)", "140 passed (140)" |
| IMP-08 | Web vitest: component, store, localization and demo folders; after the picker fix, definitions, agents and agentTeams again | `fe7d8846ac` | macOS 26 | web | AC-001, AC-009 | Pass | `evidence/IMP-08-web-tests.log` | after the fix "18 passed (18)", "114 passed (114)" |
| IMP-09 | Generated-GraphQL check, demo operation coverage, demo build | `fe7d8846ac` | macOS 26 | GraphQL operations, demo node | — | Pass | `evidence/IMP-09-codegen-demo.log` | "The demo answers all 285 compiled operations" |
| IMP-10 | Catalog, licensing, hygiene, web boundary and localization guards, icons, `check:module-cycles --ticket` | `fe7d8846ac` | macOS 26 | repository gates | — | Pass | `evidence/IMP-10-repository-gates.log` | "result: no new reciprocal folder pair (exit 0)" |
| IMP-11 | `search-memory-default-tool-live.e2e.test.ts` with `SEARCH_MEMORY_LIVE_E2E=agy` (no model) | `fe7d8846ac` | macOS 26 | platform-given tool list on a real run | preserved behavior | Pass | `evidence/IMP-11-search-memory-scripted.log` | "Tests 4 passed (4)" |

- Module-cycle review item, disposition: two new edges inside the web's existing cyclic group (`components/agentTeams/form` → `components/definitions` and → `types`) are the planned reuse of the shared picker and the settings type; no new reciprocal pair, as the design's planned check (P-4) showed.
- Base merged this round: `No`
- Not run, and why:
  - Live Claude, Codex, ACP (Grok, DeepSeek) and native runs with a model: provider-gated; unit tests only.
  - A real package update of a Team with user tools (AC-005, second half): left to API/E2E.
  - An application-owned Team on a real server (REQ-006): left to API/E2E.
  - A server restart before reopening a run: IMP-01 reopened in the same process.
  - The fresh-start build of RELEASE.md: assigned to API/E2E before the merge.
  - The packaged desktop app.

## Frontend Rendered-Result Check

- Affected surfaces: Team create and edit form, Team page, the agent form's tool picker.
- References: requirements "UI, Interaction, And Experience Requirements" (no separate Product design).
- Reused: the agent's picker, `PersonalSettingMark`, `PersonalSettingsNote`, the Team page's card style.
- Surface used: `nuxt dev` against a test-owned node built from the worktree (TESTING.md § Browser probes), Google Chrome.
- Inspected: empty, picked, add one, add all of a group, an MCP server's group, remove, Clear All, Cancel, save, reload, saved empty, search, Enter in both picker inputs and the name field; package Team before save, personal, Reset; 1440 and 600 px; English and Chinese.
- Found and corrected: the Enter defect above.
- Unverified: the loading state of the picker (too short to see on this node), a failed save (the form's existing error path), dark mode (the app's definition pages have none), the packaged app.

## Downstream Coverage Hints / Suggested Scenarios

- AC-002 on each runtime the release matters for, a configured MCP server's tool included: only Antigravity was run for real, and each runtime passes the list on its own way.
- AC-005 with a real package update, including tools the package author writes by hand into the Team file.
- AC-008 after a server restart (`tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts` is the pattern).
- An application Team with a Team tool: the member gets it; an unregistered name is refused at launch.
- A ready pattern for the real-run cases: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/evidence/IMP-01-team-tools-probe-source.ts.txt`.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. No durable E2E case for Team tools is committed: IMP-01 was a temporary probe.
