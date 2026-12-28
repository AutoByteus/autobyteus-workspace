# Design Spec: Tools set on a Team

Paths are under `autobyteus-server-ts/` unless they start with `autobyteus-web/`. F-n and P-n are rows of [investigation-notes.md](investigation-notes.md).

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (after ARCH-REV-001: AR-001 to AR-003)
- Approved requirements: [requirements-doc.md](requirements-doc.md) at SR-001, approved by the Solution Designer within the direction, 2026-12-26 (user informed)
- Behavior-defining supplements: None
- User approval of the design: `Not required`
- Design status: `Ready`
- Canonical investigation notes: `investigation-notes.md` in this folder
- Authorities read (2026-12-26): `references/design-principles.md`; `DESIGN.md` (repository root)
- Conflicts between project and general principles: None

## Current-State Read

A Team definition has members, handoffs, avatar and launch defaults, no tools (F-1). A run's tools come from its agent's `toolNames` plus the tools its member context gives automatically, resolved in one shared function (and a native variant with four defaults) that every runtime calls at start and on a tool change (F-5). Changes reach running runs through `ToolListUpdateService`, which already gets a signal when a Team changes (F-6). A member's context knows its Team and already carries values read live (F-8, F-9).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Rationale: about 20 server source files with small edits, and three new web components, one moved, with edits around them, inside existing owners.
- Architectural risk: `High`
- Rationale: a new field in a stored file and in GraphQL, a new personal setting, and a signature change of the tool resolution all five runtimes depend on.
- Escalation trigger: another reader of a run's tools that does not go through the shared resolution, or a runtime that cannot await it at start.

## Architecture Investigation Evidence

| Source | Observation | Design Decision Supported |
| --- | --- | --- |
| F-2, F-4 | Tolerant Team reader; list settings are generic but for a guard on the kind | Optional field, no migration; extend the settings by kind |
| F-5, P-1 | One resolution point for all runtimes | Combine there, once |
| F-6 | The signal covers Teams except application-owned saves | No change to `ToolListUpdateService`; add the missing signal |
| F-8, F-9 | One Team context builder; live reader pattern | A live Team tools reader on the member context |
| F-10 | Launch check of an application's tools | Check the Team's tools too |
| F-11 to F-13 | Form limits, picker inside the agent form, one note text | Shared picker, one part extracted from the Team form, a Team note text |
| F-15, P-4 | The generic tag input lies in `components/agents`, which already imports `components/definitions` | It moves to `components/definitions` with the picker |
| F-16 | An avatar field exists for the agent form; the Team form shows its preview twice | The avatar block stays where it is; the member card is extracted instead |
| F-17 | Who listens to the definition change signal | Named in DS-003 |

## Intended Change

A Team definition gets `toolNames`. Whenever a member's tools are resolved, the names its Team has now are added to the agent's own. The Team form and page show them with the agent's picker.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-006, UC-008. Areas: Team definition (contract, service, GraphQL), personal settings, package-edit capture, member context and tool resolution, application launch check, the Team form and page, the agent form's tool picker (moved, same behavior), the Team form's member card (moved, same behavior), docs and glossary.
- Derived consumers of the changed structures: listed in the file mapping. The generated `autobyteus-web/generated/graphql.ts` is regenerated; the demo's Team data gets the field.
- Deliberately left alone: `ToolListUpdateService` (it works as is); `process-run-supervisor.ts` (at its line limit, and nothing is needed there); extensions and skills; Org definitions; the agent's page; the phone's permissions; the avatar block of the Team form and `AgentAvatarField.vue`. `DESIGN.md`, `TESTING.md` and `RELEASE.md` are not changed.
- Follow-ups: FU-001, FU-002.

## Terminology

**Team tools** (new glossary entry): the tools set on a Team definition, given to every member of the Team's runs on top of the member's own tools.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | New | Team form → GraphQL → Team service → files or personal settings, without tools | The same path carries `toolNames` | DS-001 |
| UC-002 | New | Run start → runtime factory or bootstrapper → tool resolution (own tools) | The resolution adds the Team's | DS-002 |
| UC-003, UC-004 | New | Definition change signal → tool list pass → runtime (own tools) | The same pass; the resolution reads the Team again | DS-003 |
| UC-005 | New | Personal setting on read, save, reset and package update, for agents' tools | The same for Teams' tools | DS-001, DS-003, DS-004 |
| UC-006 | New | Each mounted or delegated Team is its own Team run with the Team's definition ID (F-8) | Unchanged; DS-002 applies | DS-002 |
| UC-007 | Passing through | Standalone builder: no Team | It states that there is no Team | DS-002 |
| UC-008 | New | Restore builds a new member context and resolves tools again | DS-002 applies | DS-002 |
| UC-009 | Passing through | Agent form with its own picker | Same picker, now shared | DS-001 |

## Relevant Supplemental Task Artifacts

`evidence/contract-prototype-result.json`: the tool lists of P-1. Evidence only.

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `No` on the server. Yes, small, in the web: the picker lives inside the agent form, and the Team form is at its size limit.
- Structural triggers that fire:
  - Data contract, persisted-data transition: see the two sections below.
  - Several kinds: five runtimes, and member contexts of Team members and others; one resolution and one reader serve them all.
  - Repeated coordination: "own tools plus the Team's" would repeat at every call site; it goes into the shared resolution.
  - Responsibility overload: the Team form; its member card is extracted.
  - Backward dependency: a shared picker would import from one of its users' folders; the tag input moves with it.
  - Behavior by absence: a context without a Team must say so; `teamToolNames` is a required input that is `null` for no Team.
- Deliberate deviations: None
- Root cause classification: `No Design Issue Found` (server); `File Placement Or Responsibility Drift` (web forms)
- Refactor needed now: `Yes`: the picker out of the agent form (with the tag input's move), and the member card out of the Team form.
- Evidence: F-5, F-8, F-11, F-15, F-16. Residual risk: the agent's and the Team's forms keep their two separate avatar blocks, as today; this change adds no third.

## Data Contract (Mandatory)

- Contract location: this section; the docs `agent_team_definition.md` and `personal_settings.md` are updated to it.
- Shown to the user: the message of 2026-12-26 in this run. No answer needed.

| Record / Message | Stored Where, Or Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Team definition | `team-config.json` | `toolNames: string[]`, after `handoffs` | Team tools: tool names, as in an agent's `toolNames`; order kept, no duplicates | Team save (user's own or application Team); package authors | Team definition reader → tool resolution, GraphQL, application launch check, package-edit capture |
| Personal setting `agent_team:<id>` | `personal-settings.json` | `toolsAdded`, `toolsRemoved` | The user's difference from the package's Team tools; same rules as an agent's | Team save, reset, package-edit capture | Personal settings `apply`, `personalSettingsOf` |
| GraphQL `AgentTeamDefinition` | API | `toolNames: [String!]!` | The effective Team tools | Converter | Team form, Team page |
| GraphQL create and update inputs | API | `toolNames: [String!]` | Create: absent or null means none. Update: absent or null leaves them as they are; `[]` clears | Team form | Team resolver |

- Identities and relationships: names refer to tools of the node's registry, as an agent's do. A name with no tool on this node stays saved and is left out when tools are resolved, as today for agents.
- Reading `team-config.json`: missing field → `[]`; otherwise it must be a list of non-empty trimmed strings, else the definition is invalid and the last good version is used, like the other fields. Writing always writes the field.
- Lifecycle: the effective list is the file's list with the personal difference applied, read at each use. Nothing of it is stored in a run.

Examples:

```json
// team-config.json of a user's own Team
{ "coordinatorMemberName": "w", "members": [ … ], "handoffs": [], "toolNames": ["create_project"], "avatarUrl": null, "defaultLaunchConfig": null }
// personal-settings.json, package Team
{ "agent_team:pps-crew": { "toolsAdded": ["create_project", "list_projects"] } }
// after Reset: the record is gone; the package's list applies
// a Team saved before this change: no "toolNames" → []
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Save a user's own Team | Base definition | `team-config.json` with `toolNames` | Yes (P-1) |
| UC-002 | A member starts | Agent's `toolNames`, Team's effective `toolNames` | - | Yes (P-1) |
| UC-003 | Tool added while running | The same, again | The run's seen names, as today | Yes (P-1) |
| UC-004 | Tool removed that a member has itself | The same | - | Yes: it stays (P-1) |
| UC-005 | Save on a package Team; reset | Base, record | Record only; package files unchanged | Yes (P-1) |
| UC-005 | Package update | Installed and on-disk Team | Record gets hand edits of the file | By the agents' existing rule; not probed |
| UC-006 | Org, delegated copy | The Team's effective `toolNames` | - | Yes (P-1) |
| UC-007 | Agent alone | Agent's `toolNames` | - | Yes (P-1) |

- Checks run: prototype P-1 on a real server; type check P-2.
- Contract changes the validation caused: None.

## Persisted Data / State Transition Decision

- Stored subject: Team definitions and personal settings; small JSON files.
- Decision: `Directly Usable — No Migration`
- Rationale: the reader fills a missing `toolNames` with `[]`, the same rule as for the other optional fields, with no version branch. No saved personal setting for a Team holds tools today, because the current code refuses it (F-4).
- [Data Migration Guideline](../../../autobyteus-server-ts/docs/design/data_migration_guideline.md): tolerant reader, no schema version, no reused name with a new meaning.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-005, UC-009 | - | Team form | Saved Team tools shown on the page | `AgentTeamDefinitionService` | Where the setting is kept |
| DS-002 | Primary | UC-002, UC-006, UC-007, UC-008 | - | A member's run starts or is restored | The runtime has the tool list | Tool resolution | Every member gets the tools |
| DS-003 | Return-Event | UC-003, UC-004, UC-005 | DS-001 at `AgentTeamDefinitionService` | Definition change signal | Running members have the new list and the notice | `ToolListUpdateService` | Live changes |
| DS-004 | Primary | UC-005 | - | A package update | The user's hand edits of Team tools are personal settings | `PackageEditCapture` | Nothing is lost |

**Area:** the files in the mapping below.

## Primary Execution Spine(s)

- DS-001: `AgentTeamDefinitionForm -> agentTeamDefinitionStore -> AgentTeamDefinitionResolver -> AgentTeamDefinitionService -> PersonalSettingsService (package Team) | FileAgentTeamDefinitionProvider (other) -> AgentTeamDetail`
- DS-002: `Team run -> MemberExecutionContextBuilder -> runtime factory / bootstrapper -> tool resolution -> member context's Team tools reader -> AgentTeamDefinitionService -> runtime's tool list`
- DS-004: `Package update -> PackageEditCapture -> PersonalSettingsService`

## Return Or Event Spine(s)

- DS-003: `folder reload | personal settings write | application-owned Team save -> AgentDefinitionChangeSignal -> ToolListUpdateService -> AgentRun.applyDefinitionTools -> tool resolution (as DS-002) -> runtime -> notice to the agent`
- The signal has other listeners, unchanged: the live Team runs (`agent-team-execution/membership/team-definition-change-listener.ts`), the live Orgs (`agent-org-execution/membership/org-definition-change-listener.ts`) and the skill notices. So with the new signal, saving an application-owned Team also makes a live run of it that the application did not start take changed members and handoff rules at once, as `agent_team_execution.md` already says for an app save; today that waits for the next other announcement. A run the application started keeps its members.

## Bounded Local / Internal Spines

None changed. The update service's pass loop stays as it is.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Nodes | Governing Owner | Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The form sends the full list. For a package Team the service keeps the difference as a personal setting and writes no package file; for any other Team it writes `team-config.json`. Reading applies the difference | Team form, Team service, personal settings | `AgentTeamDefinitionService` | Tool picker, personal mark |
| DS-002 | The Team builder gives a `team_member` a reader of its Team's tools. The resolution takes the agent's names, awaits the reader, and passes both to the existing builder, which removes duplicates and adds the automatic tools. No Team: nothing is added | Member context, resolution | Tool resolution | Missing tools are skipped as today |
| DS-003 | A changed Team fires the signal. The pass re-reads each run's agent and has its tools applied; the resolution reads the Team again, so nothing in the pass knows of Teams | Signal, update service, runtime | `ToolListUpdateService` | Notice text, seen names |
| DS-004 | The capture compares the Team's list in the installed revision and on disk and hands both to the personal settings, as for agents | Capture, personal settings | `PackageEditCapture` | - |

## Spine Actors / Main-Line Nodes

Team form, Team service, personal settings, member context, tool resolution, update service, runtime backends.

## Ownership Map

```text
AgentTeamDefinitionService (src/agent-team-definition/services/agent-team-definition-service.ts; existing, modified)
- Decides: Now: which saved fields are personal (avatar, launch config). After: also toolNames.
- Holds or writes: Team files through its provider; personal settings through their service
- Creates: Team definitions
- Starts: none
- Publishes to: Now: nothing itself. After: the definition change signal, only for an application-owned Team's save (its other saves are announced by the reload or the personal settings)
- Used by: DS-001, DS-002
- Does not own: how the difference is computed (PersonalSettingsService); what a run gets (tool resolution)

PersonalSettingsService and personal-setting-record.ts (existing, modified)
- Decides: which settings each kind has (FIELDS_OF_KIND). After: agent_team has tools
- Holds or writes: personal-settings.json
- Creates: none   - Starts: none   - Publishes to: the definitions' announce function
- Used by: DS-001, DS-003, DS-004
- Does not own: the base value (the definition's files)

MemberExecutionContextBuilder (src/agent-team-execution/services/member-team-context-builder.ts; existing, modified)
- Decides: a member's role and scope (through its scope owner). After: whose tools the reader reads: the Team definition of a `team_member`, else null
- Holds or writes: the instruction cache (Team tools never go through it)
- Creates: member contexts   - Starts: none   - Publishes to: none
- Used by: DS-002
- Does not own: combining tools

Tool resolution (src/agent-execution/shared/runtime-agent-tool-exposure.ts, and the native variant; existing, modified)
- Decides: Now: own + automatic + platform tools, each once. After: own + Team's + automatic + platform
- Holds or writes: none   - Creates: the exposure   - Starts: none   - Publishes to: none
- Used by: DS-002, DS-003
- Does not own: reading definitions (the reader does), whether a tool exists (tool catalogs and registries)

ToolListUpdateService (existing, unchanged)
- Decides: when a run is re-resolved and what the agent is told
- Used by: DS-003   - Does not own: which tools a run gets

PackageEditCapture (existing, modified): reads a Team's tools too; DS-004
ApplicationRuntimeDefinitionValidator (existing, modified): refuses an application whose Team names a tool that is not registered, with the rule it has for agents
```

## Thin Entry Facades / Public Wrappers

`AgentTeamDefinitionResolver` (GraphQL): maps input and output only.

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Risk If On Main Line |
| --- | --- | --- | --- | --- |
| Tool picker (`DefinitionToolsField.vue`) | DS-001 | Team and agent forms | Tool groups, loading, add all, remove | Copied into two forms |
| Personal mark and note | DS-001 | The forms | Says what is personal; Reset | - |
| Launch check | DS-002 | Application launch | Names a missing tool before a run starts | - |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places Searched | Existing Holder | Decision |
| --- | --- | --- | --- | --- |
| Combine tool names | `toolNames`, `ToolExposure` | server `src` | `runtime-agent-tool-exposure.ts` | Extend |
| Keep the user's choice | `toolsAdded`, personal settings | server `src` | `personal-settings` | Extend |
| Live change | `notifyChanged`, `applyDefinitionTools` | server `src` | `tool-list-updates` | Reuse |
| Live value on a member | `outgoingHandoffs` | server `src` | `MemberExecutionContext` | Extend |
| Tool picker | `GroupableTagInput`, `toolSource` | `autobyteus-web` | Inside `AgentDefinitionForm.vue`; its tag input is `components/agents/GroupableTagInput.vue` | Extract and reuse; move the tag input with it |
| Room in the Team form | `AvatarField`, `MemberCard`, `member-card`, the form's blocks | `autobyteus-web/components` | The avatar: `components/agents/AgentAvatarField.vue`. A Team member's card: none | Extract the member card; leave the avatar |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| The Team's tools in files, GraphQL and code | `toolNames` | Yes | Yes: the agent's word for the same thing | Low | None |
| The member context's reader | `teamToolNames` | Yes | Yes | Low | None |
| The concept | Team tools | Yes | New glossary entry | Low | Add to `GLOSSARY.md` |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason Or Owner | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "Own plus Team's tools" | Shared resolution; native variant | One owner | One exported function gives own + Team names; the native variant calls it and only adds its defaults | New function in `runtime-agent-tool-exposure.ts` |
| 1 | Which list settings a kind has | `FIELDS_OF_KIND`; three `kind === "agent"` branches | One owner | `FIELDS_OF_KIND`; the service asks it | The branches go |
| 1 | Announcing a Team change | Reload and personal settings announce; the Team service's new signal | Separate owners | The announce covers folder definitions; an application-owned Team has no folder reload (`reloadOwningFolder` returns early for it). A change of folder watching would touch only the first | - |
| 1 | Reading the Team for a member | Instruction cache; the tools reader | Separate owners | The instruction is fixed when a member starts (`member-team-context-builder.ts:117`); tools must follow a live change | - |
| 1 | Checking tools of an application | Agent check; Team check | One owner | One method for a list of names | Extracted in the validator |
| 1 | Tool picker | Agent form; Team form | One owner | `DefinitionToolsField.vue` | Agent form uses it |
| 2 | The user's picture in a definition form | `components/agents/AgentAvatarField.vue`; the Team form's own block and canvas header | Not touched | Two owners exist today. The change neither adds one nor needs the picture; sharing it would restyle or parametrize a form part nobody asked about | - |
| 3 | All of the above again | - | Settled | Nothing new | - |

## Ownership Boundaries

- Runtimes ask the resolution; they never read a Team or combine names themselves.
- The resolution asks the member context; it never reaches the Team definition service.
- `ToolListUpdateService` does not know about Teams.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass |
| --- | --- | --- | --- |
| Tool resolution | Union, duplicates, automatic tools | All runtime backends and factories | A backend that adds Team tools itself |
| `AgentTeamDefinitionService.getDefinitionById` | Files, personal difference, last good version | The Team builder's reader | Reading `team-config.json` or the personal record for a run |

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `agent-execution/shared/runtime-agent-tool-exposure.ts` | `agent-collaboration/execution/domain/member-execution-context.ts` | DS-002 | Allowed (exists) |
| `agent-execution/**` (resolution, backends) | `agent-team-definition/**` | - | Forbidden for this change |
| `agent-team-execution/services/member-team-context-builder.ts` | `agent-team-definition/services` | DS-002 | Allowed (exists) |
| `tool-list-updates/**` | `agent-team-definition/**` | - | Forbidden |
| `agent-team-definition/services` | `agent-definition/services/agent-definition-change-signal.ts` | DS-003 | Allowed (new, type-only; the service already depends on `AgentDefinitionService`) |
| `components/agentTeams/form/AgentTeamToolsSection.vue` | `components/definitions` (`DefinitionToolsField.vue`, `PersonalSettingMark.vue`) | DS-001 | Allowed (new; an ordinary edge inside the web's existing cyclic group, listed by the check) |
| `components/agentTeams/form/AgentTeamToolsSection.vue` | `types/personalSettings.ts` | DS-001 | Allowed (new, type-only; as above) |
| `components/agents/AgentDefinitionForm.vue` | `components/definitions` (`DefinitionToolsField.vue`, `GroupableTagInput.vue`) | DS-001 | Allowed (the folder edge exists) |
| `components/definitions/DefinitionToolsField.vue` | `components/definitions/GroupableTagInput.vue`, `stores/toolManagementStore.ts` | DS-001 | Allowed (new) |
| `components/definitions/**` | `components/agents/**`, `components/agentTeams/**`, `components/agentOrgs/**` | - | Forbidden: a shared folder never imports from its users |

| Contract | Owner | Files That Import It | Spine And Step |
| --- | --- | --- | --- |
| `MemberTeamToolNamesReader` | `member-execution-context.ts` | Team builder, resolution | DS-002 |

`pnpm check:module-cycles` on this plan, with the moves done and the new files as stubs: 0 new reciprocal pairs, exit 0 (P-4). It lists the two new edges above for a disposition: accepted, both follow the direction the folders already have.

Collaborators: the Team service gets the change signal as a constructor option, wired in `create-bundle-backed-definition-services.ts`, exactly as the agent service does; it is a notification, so nothing depends on it being there. No new lookup, registry or setter.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `MemberExecutionContext.teamToolNames: (() => Promise<readonly string[]>) \| null` | The member's Team | The Team's tools now | Bound to the Team definition ID when built | Required constructor input; `null`: the agent is no member of a Team. Not wrapping: it binds the definition ID so that the resolution needs no Team service |
| `selectedToolNames(ownToolNames, memberExecutionContext): Promise<string[]>` | A run's selected tools | Own names, then the Team's | - | Used by both resolutions |
| `resolveRuntimeAgentToolExposure(...)`, `resolveAutoByteusRuntimeAgentToolExposure(...)` | A run | As today, now `Promise<RuntimeAgentToolExposure>` | - | The compiler finds a call that does not await |
| `AutoByteusRunTools.exposureOf` | A native run | As today, now a promise | - | - |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Selector Risk | Action |
| --- | --- | --- | --- | --- |
| `teamToolNames` | Yes | Yes | Low | None |
| `selectedToolNames` | Yes | Yes | Low | None |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spine | Decision |
| --- | --- | --- | --- |
| Team definition | Field, save, GraphQL | DS-001 | Extend |
| Personal settings | The user's difference | DS-001, DS-004 | Extend |
| Member context, tool resolution | What a member gets | DS-002, DS-003 | Extend |
| Web definitions components | Shared picker | DS-001 | Extend |

## Draft File Responsibility Mapping

Same as the final mapping; no second pass was needed.

## Reusable Owned Structures Check

| Repeated Logic | Shared File | Why Shared | Must Not Become |
| --- | --- | --- | --- |
| Tool picker with its sources and "add all" | `autobyteus-web/components/definitions/DefinitionToolsField.vue` | One tool list, two forms | A generic field for skills or extensions |
| Own + Team names | `runtime-agent-tool-exposure.ts` | Two resolutions | A reader of definitions |

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| `PersonalSettingValues.toolNames` | Yes: agents and Teams | Yes | Low | Comment updated |
| `RuntimeAgentToolExposure` | Yes, unchanged: `requestedToolNames` holds the union; where a name came from is not kept, as nothing reads it | Yes | Low | None |

## Final File Responsibility Mapping / Target Folder And File Mapping

Server (`src/`):

| Path | Change | Responsibility | Must Not Contain |
| --- | --- | --- | --- |
| `agent-team-definition/domain/agent-team-definition.ts` | Modify | `toolNames: string[]`; in the update, absent means unchanged | - |
| `agent-team-definition/providers/agent-team-definition-config.ts` | Modify | Parse, tolerant default `[]`, write | A version branch |
| `agent-team-definition/providers/agent-team-definition-node-reader.ts` | Modify | Pass the field on | - |
| `agent-team-definition/providers/file-agent-team-definition-provider.ts` | Keep | Writes what the config builder gives | - |
| `agent-team-definition/services/agent-team-definition-service.ts` | Modify | `toolNames` in the update candidate; personal for package Teams; signal after an application-owned Team's save | - |
| `application-platform/definitions/create-bundle-backed-definition-services.ts` | Modify | Pass the signal to the Team service | - |
| `personal-settings/domain/personal-setting-record.ts` | Modify | Teams have the two tool fields | - |
| `personal-settings/services/personal-settings-service.ts` | Modify | List logic for the lists the kind has, instead of `kind === "agent"` | - |
| `agent-packages/services/package-edit-capture.ts` | Modify | A Team's values include its tools | - |
| `api/graphql/types/agent-team-definition.ts`, `api/graphql/converters/agent-team-definition-converter.ts` | Modify | The API field | - |
| `agent-collaboration/execution/domain/member-execution-context.ts` | Modify | `teamToolNames` | Definition reads |
| `agent-team-execution/services/member-team-context-builder.ts` | Modify | The live reader for a `team_member` | The instruction cache for tools |
| `standalone-agent-run-root/services/standalone-run-agent-context-builder.ts` | Modify | `teamToolNames: null` | - |
| `agent-execution/shared/runtime-agent-tool-exposure.ts`, `agent-execution/backends/autobyteus/autobyteus-runtime-tool-exposure.ts` | Modify | The union; async | - |
| The call sites of F-5 in the Claude, Codex, Antigravity, ACP and native backends | Modify | `await` only | Team knowledge |
| `application-platform/runtime/application-runtime-definition-validator.ts` | Modify | The registered-tool rule for the Team's list | - |
| `tool-list-updates/services/tool-list-update-service.ts`, `agent-execution/services/agent-run-restore-context-factory.ts`, `agent-execution/runtime/process-run-supervisor.ts` | Keep | - | - |

Web (`autobyteus-web/`):

| Path | Change | Responsibility |
| --- | --- | --- |
| `components/definitions/DefinitionToolsField.vue` | Add | The picker: groups of local and MCP tools, loading them, add all, `v-model` of names |
| `components/agentTeams/form/AgentTeamToolsSection.vue` | Add | The Team form's section: heading, help line, personal mark and Reset, the picker |
| `components/definitions/GroupableTagInput.vue` and `__tests__/GroupableTagInput.spec.ts` | Move from `components/agents/` | The generic tag input and its source types, unchanged. Its texts keep their keys (`agents.components.agents.GroupableTagInput.…`), as other moved components do; its importer `AgentDefinitionForm.vue`, that form's two tests (`AgentDefinitionForm.spec.ts`, `AgentDefinitionForm.personalSettings.spec.ts`) and `autobyteus-web/docs/skills.md` follow |
| `components/agentTeams/form/AgentTeamMemberCard.vue` | Add | One member in the form's canvas (`AgentTeamDefinitionForm.vue:145-198`, 51 lines), markup and texts unchanged. Props: `memberName`, `sourceName`, `selected`, `coordinator`. Emits: `select`, `toggle-coordinator`, `remove`. It holds no state; the form's state keeps every rule. This makes room under the 500-line limit |
| `components/agentTeams/AgentTeamDefinitionForm.vue` | Modify | Uses both; sends and fills `toolNames`; `TOOLS` in the reset handler; the list in `filledValuesOf` (F-12) |
| `components/agentTeams/form/useAgentTeamDefinitionFormState.ts` | Modify | `toolNames` in the form data |
| `components/agentTeams/AgentTeamDetail.vue` | Modify | The Tools card, after the members |
| `components/agents/AgentDefinitionForm.vue` | Modify | Uses the shared picker; its own copy goes |
| `components/definitions/PersonalSettingsNote.vue`, its two other users | Modify | `kind`: `agent`, `agent_team`, `agent_org` |
| `stores/agentTeamDefinitionStore.ts`, `graphql/queries/agentTeamDefinitionQueries.ts`, `graphql/queries/agentOrgDefinitionQueries.ts` (`GetAgentOrgReferencedTeam`), `graphql/mutations/agentTeamDefinitionMutations.ts`, `demo/graphql/definitions.ts`, `types/personalSettings.ts` | Modify | The field |
| `generated/graphql.ts` | Modify | Regenerated |
| `localization/messages/{en,zh-CN}/…` | Modify | Section, card and note texts |

Docs: `docs/modules/agent_team_definition.md`, `agent_team_execution.md`, `agent_tools.md`, `personal_settings.md`, `tool_list_updates.md`, `agent_definition.md:259`, `autobyteus-web/docs/agent_teams.md`, `autobyteus-web/docs/agent_management.md:240`, `docs/design-cases.md` (Case 44, written with this revision), `GLOSSARY.md` (Team tools; "Personal setting").

## Applied Patterns

None new.

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `autobyteus-web/components/definitions` | Off-spine concern | Yes | Low | Already holds what the definition forms share |
| `autobyteus-web/components/agentTeams/form` | Main-line UI | Yes | Low | Already holds the Team form's parts |

## Derived Layering

N/A: no new layer.

## Legacy Removal Policy (Mandatory)

- Obsolete paths in scope: the ones in the plan below.
- Compatibility wrappers kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By |
| --- | --- | --- |
| Tool sources, "add all" and tool loading in `AgentDefinitionForm.vue` | Shared | `DefinitionToolsField.vue` |
| `components/agents/GroupableTagInput.vue` and its test at that place | Moved | `components/definitions/` |
| The member card's markup in `AgentTeamDefinitionForm.vue` | Moved | `AgentTeamMemberCard.vue` |
| `kind === "agent"` list branches in `personal-settings-service.ts` | The kind's fields say it | `FIELDS_OF_KIND` |
| Text `personalSettings.note.collaboration.package` | Teams and Orgs now differ | One text for Teams, one for Orgs |

No dead code was found in the touched server files while reading them; the implementer checks the web files it moves code out of.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep a synchronous resolution beside the async one | About 30 tests call it without `await` (P-3) | Rejected: two ways, one of which forgets the Team | Tests await it (`DESIGN.md` rule 11) |
| Copy the Team's tools into each member's definition on save | No run-time change | Rejected: it changes the agent everywhere it runs (REQ-007), and nobody could tell which tools to take away again (REQ-004) | The union when tools are resolved |
| Merge the tools into the definition before the runtimes see it, in the update service and each factory | Keeps the resolution synchronous | Rejected: the rule in many places | The shared resolution |

## Concrete Examples / Shape Guidance

```ts
// Good: member-team-context-builder.ts: read on each call
teamToolNames: scope.role === "team_member" && scope.instructionDefinition
  ? async () => (await this.teamDefinitionService.getDefinitionById(teamDefinitionId))?.toolNames ?? []
  : null,
// Avoid: resolveSummary(...).toolNames: the cache would freeze the first list for the whole process
```

`?? []` is the answer for a Team whose definition was deleted: no Team, no Team tools.

Team form section (after Handoffs, before the launch defaults), in the form's card style:

```text
Tools                                            [Personal · Reset to the package's setting]
Every member gets these tools, on top of its own.
[ create_task x ] [ aliyun_ssh_exec x ]  Add tools…
```

Team page card: heading "Tools", the names as on the agent's page, or "None configured."

## Change / Refactor Sequence

1. Contract: domain, config, reader, service, personal settings, capture, GraphQL.
2. Member context and resolution, call sites, validator, signal.
3. Web: move the tag input, extract the picker and the member card with no change of behavior, then add the section, the card and the texts; regenerate GraphQL.
4. Tests and docs.

No temporary seams.

## Key Tradeoffs

- The resolution becomes async so that it always reads the Team as it is now. The cost is one in-memory read per resolution, and about 30 test calls that need `await`.
- A member that was removed from the Team and is finishing its last turn keeps the Team's tools until it stops. Taking them away in the middle of its turn helps nobody.

## Risks

- A merge with autobyteus-961 in the validator (F-14).
- Low: Codex and Grok take a changed list at their next turn, as they do today for an agent's own tools.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Pass | - |
| UC-002 on each runtime | Pass | All call sites checked to be able to await (F-5) |
| UC-003, UC-004 | Fixed | An application-owned Team's save fired no signal: added |
| UC-005: save, reset, update | Fixed | The form's reset handler would have put a tools reset into the launch config, and a tools change would not have refreshed the form (F-12); the capture ignored a Team's tools (F-4) |
| UC-006 | Fixed | An application's Team could name an unregistered tool unnoticed: the launch check covers it |
| UC-007 | Pass | - |
| UC-008 | Pass | A restored member gets a new context and resolution |
| UC-009 | Pass | The picker moves; same store calls. The skills field of the agent form keeps using the tag input from its new place |
| UC-001, the rest of the Team form | Pass | Picking, naming, removing a member and the coordinator switch stay with the form's state; the card only shows and emits. The avatar and the canvas header are untouched |
| Missing tool on this node | Pass | Skipped by the catalogs, as an agent's own |
| Broken `team-config.json` | Pass | Last good version |
| Overlap, dependencies, inventory, claims | Fixed (SR-003) | The picker's import from `components/agents` closed a cycle (AR-001): the tag input moves. A second avatar field was planned beside the existing one (AR-002): dropped. The signal's other listeners are named (AR-003). The cycle check passes on the plan (P-4) |

## Guidance For Implementation

- Reproduction to start from: `None`
- A ready pattern for the real-run test: `tests/e2e/personal-settings/personal-tools-in-runs.e2e.test.ts` (package Team, delegated copy, Org, live change; the scripted AGY CLI lists a run's real tools). For a configured MCP tool and a reopened run: `tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts`.
- Existing expectations that change on purpose: `personal-setting-record.test.ts:65` and `personal-settings-service.test.ts:155` say a Team has no tools setting. Keep the refusal with a kind that still has none (an Org).
- In the Antigravity and ACP factories, await the resolution before `assertAccepting()` (`agy-agent-run-backend-factory.ts:102-104,129-131`, `acp-agent-run-backend-factory.ts:175-177`), so that nothing asynchronous comes between that check and opening the MCP session.
- Fourteen test files build a `MemberExecutionContext` and need the new input.
