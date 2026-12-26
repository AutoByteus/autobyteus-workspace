# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-965-team-tools`; ticket autobyteus-965
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools`
- Branch: `codex/autobyteus-965-team-tools`; base `origin/personal` at `22fb84a7f5` (2026-12-26)
- Finalization target: `origin/personal`
- Bootstrap: worktree created, `pnpm install --frozen-lockfile` done; no blocker
- Current solution revision ID: `SR-003`
- Authorities read (2026-12-26): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `design-principles.md`, `project-documents.md`, `handoff.md`; `DESIGN.md`, `TESTING.md` (setup and layers), `GLOSSARY.md` (definition and personal setting entries)
- Investigation status: complete

## Initial Request

The Task's text (the user's direction, the PM's three proposals, what to settle). No later clarification. No ambiguity left; decisions are in the requirements doc.

## Evidence Of The Need

The user's own `~/.autobyteus/server-data/agent-packages/personal-settings.json` (read only): the same four `aliyun_ssh_*` tools were added to four members of one Team, one agent at a time, and `droplet_ssh_*` to two members of the Software Engineering Team. Both Teams come from an imported package.

## Findings (code read at `22fb84a7f5`; paths under `autobyteus-server-ts/` unless named)

| ID | Finding | Source |
| --- | --- | --- |
| F-1 | A Team definition has no tools | `src/agent-team-definition/domain/agent-team-definition.ts:28,102` |
| F-2 | `team-config.json` is written with a strict parser (exact keys) and read with a tolerant one that keeps known keys and fills missing optional ones. All readers build the definition in one function, application-owned Teams included | `src/agent-team-definition/providers/agent-team-definition-config.ts:107,151,171`; `agent-team-definition-node-reader.ts` `buildAgentTeamDefinitionFromFiles` |
| F-3 | A Team save: package Team → avatar and launch config to the personal settings, the rest to files; other Teams → files. A Team owned by an Org cannot be updated on its own | `src/agent-team-definition/services/agent-team-definition-service.ts:112,328-355`; `providers/file-agent-team-definition-provider.ts` |
| F-4 | Personal settings hold tools, skills and extensions for agents only. The list logic is guarded by `kind === "agent"` in three places; the package-edit capture returns only avatar and launch config for a Team | `src/personal-settings/domain/personal-setting-record.ts:53`; `services/personal-settings-service.ts:156,195,237`; `src/agent-packages/services/package-edit-capture.ts:57` |
| F-5 | A run's tools are resolved from the agent's `toolNames` plus the member context's automatic tools in one shared function, and one native variant that adds four defaults. Every runtime calls one of them, at start and when tools change. All call sites sit in async functions, except the native backend's `exposureOf`, which an async method calls. No other code reads `toolNames` for a run | `src/agent-execution/shared/runtime-agent-tool-exposure.ts`; `backends/autobyteus/autobyteus-runtime-tool-exposure.ts`; `claude-session-bootstrapper.ts:91`, `claude-agent-run-backend.ts:199`, `codex-thread-bootstrapper.ts:212`, `codex-agent-run-backend.ts:261`, `agy-agent-run-backend-factory.ts:103,130`, `agy-agent-run-backend.ts:242`, `acp-agent-run-backend-factory.ts:176`, `acp-agent-run-backend.ts:236`, `autobyteus-agent-run-backend-factory.ts:321,504`, `autobyteus-agent-run-backend.ts:81,184` |
| F-6 | A running run takes tool changes through `ToolListUpdateService`: on the definition change signal it re-reads the run's agent and calls `run.applyDefinitionTools`. The signal already fires for Team changes from package folders and personal settings (one announce function, whatever the kind). It does not fire for a save of an application-owned Team; for an application-owned agent the agent service fires it itself | `src/tool-list-updates/services/tool-list-update-service.ts:225`; `src/compositions/agent-package-definition-feed-composition.ts:44`; `src/agent-definition/services/agent-definition-service.ts:343` |
| F-7 | The phone may read `agentTeamDefinitions` but not change a Team; no mobile or native component shows a Team's definition | `src/api/security/phone-permissions.ts:101`; search of `autobyteus-web`, `autobyteus-ios`, `autobyteus-android` |
| F-8 | Only two places build a member context: the Team builder (every Team run: standalone, mounted in an Org, delegated) and the standalone-run builder (an agent alone, a delegated agent, an Org's direct agent). The Team builder knows the member's Team definition and role; the Org's and task agents are not `team_member` there. It caches the Team's instruction for the process, so tools must not go through that cache | `src/agent-team-execution/services/member-team-context-builder.ts:30,56-105,117`; `src/standalone-agent-run-root/services/standalone-run-agent-context-builder.ts:53`; `src/agent-collaboration/execution/domain/member-instance-scope.ts` |
| F-9 | The member context already carries live readers (`outgoingHandoffs`) that read the current value on each call | `src/agent-collaboration/execution/domain/member-execution-context.ts` |
| F-10 | An application's launch check refuses an agent whose tool is not registered; it reads the Team too, but has no tools to check there | `src/application-platform/runtime/application-runtime-definition-validator.ts:56-78,108` |
| F-11 | The Team form is at 499 non-empty lines (limit 500). The agent form's Tools section (picker, sources, add all, loading) lives inside the agent form | `autobyteus-web/components/agentTeams/AgentTeamDefinitionForm.vue`; `components/agents/AgentDefinitionForm.vue:117-140,243-286,405-420` |
| F-12 | The Team form's "keep unsaved edits" check compares a list of loaded values, and its reset handler treats everything but the avatar as the launch config | `AgentTeamDefinitionForm.vue` `filledValuesOf`, `resetPersonal` |
| F-13 | The note under the form's title is one text for Teams and Orgs: "Avatar and runtime/model are your personal settings…" | `autobyteus-web/components/definitions/PersonalSettingsNote.vue`; `localization/messages/{en,zh-CN}/personalSettings.ts:7` |
| F-14 | autobyteus-961 (branch `codex/autobyteus-961-computer-engine-agent-kit`, not merged) changes `application-runtime-definition-validator.ts` (2 lines) and `process-run-supervisor.ts` (which is at 500 lines); not the tool resolution | `git diff --stat origin/personal...HEAD` in its worktree |
| F-15 | `GroupableTagInput.vue` and its source types have one importer, `AgentDefinitionForm.vue` (skills, tools and processor fields). `components/agents` imports `components/definitions`, not the other way | `autobyteus-web/components/agents/AgentDefinitionForm.vue:108,128,173,212-220` |
| F-16 | `AgentAvatarField.vue` is the agent form's avatar field. The Team form has its own block and shows the same preview and initials again in the canvas header. The member card in the canvas has no counterpart elsewhere | `components/agents/AgentAvatarField.vue`; `AgentTeamDefinitionForm.vue:10-52,133-139,145-198` |
| F-17 | The definition change signal is heard by the tool list service, the skill notices, the live Team runs and the live Orgs. A Team run bound to an application does not follow its definition's members | `src/agent-execution/runtime/process-run-supervisor.ts:254,273`; `src/skill-update-notices/skill-update-notices.ts:67`; `src/tool-list-updates/tool-list-updates.ts:35`; `docs/modules/agent_team_execution.md:752-762` |

## Runtime, Probe, Or Reproduction Findings

| ID | Method | Observation | Established | Evidence |
| --- | --- | --- | --- | --- |
| P-1 | A throwaway prototype of the contract (config field, personal setting, GraphQL, the async tool resolution with a live Team reader), run through the real Studio server, GraphQL, WebSocket, delegation and each run's Agent Tools MCP with the scripted AGY CLI (`LIST_TOOLS` shows a run's real list). Package Team "PPS Crew": lead (own: `list_projects`), worker (own: `list_projects`, `list_project_tasks`) | Team tools `create_project`, `list_projects` set: both members list `create_project`, `list_projects` once each. Record: `agent_team:pps-crew: { toolsAdded: [...] }`; the package checkout stays clean. Live change to `create_project`, `create_task`: both have `create_task`, and keep `list_projects`, which is their own. Reset: record gone, both back to their own tools. Worker alone: no Team tool. Delegated Team: lead has it. Org: `/crew/lead` and `/crew/worker` have it, the Org's own `/worker` has not. A user's own Team: `toolNames` in its `team-config.json` | Measured | `evidence/contract-prototype-result.json` |
| P-2 | `tsc -p tsconfig.build.json --noEmit` with the prototype | No errors | Measured | - |
| P-3 | The unit, architecture and tool-list suites around it with the prototype (3,564 tests) | 55 failures in 15 files. The names show: tests that call the resolution without `await`; expectations that Teams have no tools setting; the exact Team config shape; the generated web GraphQL file. I did not read each failure | Measured; causes read from the names | - |
| P-4 | `scripts/module-cycles/check.mjs --base HEAD~1` in a throwaway clone of `575bc8b47a`, with the tag input moved, the new web files as stubs with their planned imports, and the server's new type import | 0 new reciprocal pairs, exit 0. Two new edges inside the web's existing cyclic group, listed for a disposition | Measured | `evidence/module-cycles-planned-imports.txt` |

- Not probed: a configured MCP server's tool on a Team, a restart of a Team run, the other runtimes, the UI. They use the same resolution (F-5) and are acceptance criteria.
- Temporary diagnostics: the prototype and its probe test; removed (`git status` shows only this ticket's folder).
- Reproduction for implementation to start from: None (new behavior).

## Persisted Data And State Facts

- `team-config.json` of every Team; `<app-data>/agent-packages/personal-settings.json`. Small files, read as JSON.
- A `team-config.json` without the field reads as no Team tools (F-2; the prototype's package Team had none).
- A personal settings record with `toolsAdded` under `agent_team:` is skipped with a warning by the current reader and kept valid by the new one.

## Structural And Payload Surface Inventory

- Payload surfaces: none.
- Structural surfaces: the Team definition's stored and GraphQL contract; the personal settings contract; the member context; the shared tool resolution used by five runtimes; two web forms and the Team page.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- |
| `evidence/contract-prototype-result.json` | Solution Designer | Tool lists measured by P-1 | REQ-002 to REQ-007 | Final | Evidence only |
| `evidence/module-cycles-planned-imports.txt` | Solution Designer | The import cycle check on the planned imports (P-4) | REQ-001 | Final | Evidence only |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| R-1 | Risk | A merge with autobyteus-961 in the validator | Small; whoever merges second resolves it (F-14) |
