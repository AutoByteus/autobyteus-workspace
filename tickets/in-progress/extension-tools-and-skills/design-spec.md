# Design Spec: extensions bring their own tools and skills

`S/` is `autobyteus-server-ts/src/`, `W/` is `autobyteus-web/`, `X/` is the repository `autobyteus-extensions`, `A/` is
`autobyteus-agents`. Evidence IDs (E-…) are in [investigation-notes.md](investigation-notes.md).

## Solution And Approval Basis
- Current solution revision ID: SR-001
- Approved requirements: [requirements-doc.md](requirements-doc.md), SR-001, the user, 2026-12-25
- Behavior-defining supplement: `screens/agent-extensions.png`, shown to the user 2026-12-25
- User approval of the design: `Not required`; he decided the pattern himself (DEC-002)
- Design status: `Ready`
- Authorities read: `references/design-principles.md`, `references/ticket-scope.md`, project `DESIGN.md` (2026-12-25)
- Conflicts with project principles: one. DESIGN.md rule 9 freezes the extension contract; removing the role
  `desktop-control` breaks that for one released package. It follows from the user's own direction (DEC-006); the
  number 7 stays supported and the role reads as none, as every unknown role does.

## Current-State Read
An application declares tools for agents; an extension cannot. An agent run has one MCP address of its own, whose route
table names each tool and who runs it (platform, configured MCP server, application). AutoByteus's own runtime gets the
same tools as objects. Desktop Control's tools are platform tools that find the extension by a role. An extension's
server part offers only actions, which its settings page can call too. Skills come from one catalog by name.

## Task Size And Architectural Risk
- Task size: `Large`. Server (extensions, tool routing, skills, agent definitions, personal settings, live updates), web
  (agent page, card), the extension and catalog scripts, the operator; about 60 files in three repositories.
- Architectural risk: `High`. The frozen extension contract grows; a new kind of tool route reaches every runtime; stored
  agent settings grow; released code that acts on the user's desktop moves to another owner.
- Escalation trigger: a need to change how a runtime connects, or the applications' tool contract.

## Intended Change
An extension's package declares agent tools and holds skills. The node keeps in memory what its installed, turned-on
extensions bring: the extension's **agent kit** (its tools and skills). An agent's definition names extensions. The two
places that already decide an agent's tools and skills add the kits of its extensions. The desktop tools leave AutoByteus.

## Change Scope
- In scope: UC-001 to UC-008; areas in the file mapping.
- Derived consumers: agent definition readers, writers, copy, GraphQL, personal settings (record, view, reset, package
  capture), the editor's "filled values"; catalog comparison (`describesSameExtension`); session clone and comparison.
- Deliberately left alone: runtime connections, applications' declarations and gateway behavior, integrations, the
  Skills page, `state.json`, the other extensions' packages, the desktop session program (`X/desktop-control/server/*.py`).
- Follow-ups: None.

## Terminology
**Agent kit** (new, GLOSSARY): the tools and skills an extension brings for agents. "Offered" already means that the
catalog lists an extension on a node, so it is not used here. **Extension tool**: a tool of an agent kit.

## Use Cases And Production Paths
| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| 001 | New | `extensions` query → card | + `agentTools`, `agentSkills` names; "Used by" from the agents the page knows | DS-005 |
| 002 | New | Form → `updateAgentDefinition` → file or personal settings → change signal → live updates | + `extensionIds` | DS-001 |
| 003 | New | Session route or native tool → owner | + route kind `extension_agent_tool` → gateway → server part | DS-002 |
| 004 | New | Names decide tools; catalog decides skills | Kits only through `extensionIds` | DS-001 |
| 005 | New | Extension Manager | + tells kits → live updates of tools and skills | DS-003 |
| 006 | Changed | Personal lists for tools and skills | + a third list | DS-001 |
| 007 | Changed | Six platform tools → role → actions `view`, `act` | DS-002 with the extension's own tools; the skill from the kit | DS-002 |
| 008 | Passing through | Refusal in `DesktopControl` | No route for application runs, refusal in the gateway | DS-002 |

## Task Design Health Assessment
- Change posture: Feature, with the removal of a wrong design.
- Current design issue found: Yes. `Boundary Or Ownership Issue`: AutoByteus owns names, texts, limits, a role and
  journal lines of one extension (E-15).
- Structural triggers: two callers of one declaration format (applications and extensions) → one neutral home for the
  declaration, its checks and its projections, instead of extension code importing application-named modules.
- Deliberate deviations: None.
- Refactor needed now: Yes: that neutral home; removal of the desktop code.

## Data Contract
Shown to the user: the picture and "the agent stores only which extensions are ticked"; the fields below are told to him
in the message that reports this design.

| Record | Boundary | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| `extension.json`, contract **8** | Package, signed catalog | `agentTools` (optional) | Array of `{ name, description, inputSchema }`, exactly the format of an application's `agentTools` | Extension | Node |
| | | `needsThisComputer` (optional, boolean) | It needs the computer itself: a node in a container answers `notAvailableHere`, reason `container` | Extension | Node |
| Package, contract 8 | Files | `skills/<folder>/SKILL.md` and its files (optional) | One skill per folder; the name is `SKILL.md`'s | Extension | Node |
| `server/index.mjs`, contract 8 | Node → part | `agentTools: { [name]: (ctx, { run: { id, agentName }, arguments }) => Promise<result> }` | Runs one declared tool. `result` is the applications' tool result: `{ content, structuredContent?, isError? }`, at most 1 MiB. `agentName` is `null` when it cannot be read | Extension | Node |
| Agent definition (`agent-config.json`) | Disk | `extensionIds: string[]` | The ticked extensions, in the order ticked. Ids of extensions that are not there are kept | Form, package author | Tool and skill resolution |
| Personal setting record | Disk | `extensionsAdded`, `extensionsRemoved` | As the lists for tools and skills; setting `EXTENSIONS` | Personal settings | Same |
| GraphQL | Page → node | `AgentDefinition.extensionIds`, create and update inputs, `PersonalSetting.EXTENSIONS`; `ExtensionItem.agentTools`, `agentSkills`: names | | | |

- Below contract 8 all these fields read as absent. `agentTools` is parsed only when this AutoByteus supports the entry's
  contract version (E-07); then an invalid value makes the description invalid. A part of a package that declares a tool
  without a handler of its name does not load, so Install fails and names it.
- `describesSameExtension` compares `agentTools` and `needsThisComputer`.
- `notAvailableReason: container` keeps its text.

```json
{ "id": "desktop-control", "version": "2.0.0", "contractVersion": 8, "needsThisComputer": true, "agentTools": [
  { "name": "click_on_desktop", "description": "Click on the user's own screen at x, y …",
    "inputSchema": { "type": "object", "required": ["x", "y"], "properties": {
      "x": { "type": "integer", "minimum": 0, "description": "Pixels from the left edge of the picture." },
      "y": { "type": "integer", "minimum": 0, "description": "Pixels from the top edge of the picture." },
      "button": { "type": "string", "enum": ["left", "right", "middle"], "description": "Which button (default left)." },
      "count": { "type": "integer", "minimum": 1, "maximum": 3, "description": "1 (default), 2 double, 3 triple." } } } } ] }
```
```json
{ "toolNames": ["read_file"], "extensionIds": ["desktop-control"], "skillNames": ["web-ui-automation"] }
```
Refusal: `{ "isError": true, "content": [{ "type": "text", "text": "The user stopped Desktop Control. …" }], "structuredContent": { "reason": "stopped" } }`

### Data Contract Validation
| UC | Step | Served? |
| --- | --- | --- |
| 001 | Card before Install: catalog entry has the tools; skills are known only from the package, so the "Gives agents" line shows for installed extensions only | Yes |
| 002 | Off, or not installed: id stays in `extensionIds`; the list shows the item, or the id when nothing names it | Yes |
| 003 | Which run asks, under which name | Yes; both are given today |
| 005 | Update changes tools: nothing about tools is stored on the agent | Yes |
| 006 | Package adds an extension later, user had removed another | Yes, added and removed lists |
| 007 | Picture larger than 1 MiB | Yes: the tool returns the picture's path, as today |
| 009 (REQ) | Beta.9 reads an entry of contract 8 | Yes: unsupported version, fields ignored |

Check run: E-01, declaration, storage, both routes. Contract change it caused: a handler export instead of `actions` (E-09).

## Persisted Data / State Transition Decision
- Subject: `agent-config.json`, `personal-settings.json`. Decision: `Directly Usable — No Migration`. The new fields are
  optional and absent reads as none. The six old names in an agent's `toolNames` are ignored as every unknown name is
  today; only the operator had them, for one day (requirements, Data Continuity).

## Data-Flow Spine Inventory
| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | 002, 004, 006 | - | Save on the agent page | Agent has tools and skills | Agent definition service; tool catalog and skill service for the result | Only ticked agents |
| DS-002 | Primary | 003, 007, 008 | - | Tool call of a run | Answer to the model | Extension Tool Gateway | One checked way into extension code |
| DS-003 | Primary | 005 | - | Install, On, Off, Update, Remove | Running agents have and hear the change | Extension Manager, then Agent Kits | No restart |
| DS-004 | Bounded local | 005 | DS-003 at Agent Kits | Node start | Kits in memory before the first run | Agent Kits | No false "removed" (E-04) |
| DS-005 | Primary | 001 | - | Extensions page | Card | Extension Manager | |

- DS-001: Form → GraphQL → `AgentDefinitionService` → definition file or `PersonalSettingsService` → change signal →
  `ToolListUpdateService` / `SkillUpdateNoticeService` → exposure with `extensionIds` → route table or native tools, skill bindings.
- DS-002: MCP session route, or `ExtensionAgentTool` → `ExtensionToolGateway` → `ExtensionManager.calls.callAgentTool` → server part.
- DS-003: `ExtensionManager` (state written) → `ExtensionAgentKits.reload(id)` → subscribers → the two live update services.

| Spine | Narrative | Off-spine |
| --- | --- | --- |
| DS-001 | The definition carries ids, never tool names. When tools are resolved, the agent's own come first, then those of each named extension's kit whose name is still free. Skills the same way, after the skill scope. Application runs skip the tools | Name clash log |
| DS-002 | The gateway refuses an application's run; takes the tool from the kits as they are now (so a route from before an update cannot reach a tool that is gone); checks the arguments against it; names the agent; calls the part, which must be installed, on and not busy; checks the result. Every failure is a message for the model | Agent name lookup |
| DS-003 | The manager writes the state, then awaits the reload of that one extension's kit, then goes on: with Off the tools are gone before the part stops. Subscribers are told and not awaited | |
| DS-005 | The item's names come from the installed description and package | |

## Ownership Map
**Agent Kits** (`ExtensionAgentKits`)
- Decides: which kits exist now: installed, readable, on. Order and name clashes when an agent's list is built (`toolsFor(ids, taken)`, `skillsFor(ids, taken)`).
- Holds: one frozen kit per extension id. Reads all at start, then one id per change, one reload after another, so another
  extension's swap in progress is never seen as a removal.
- Publishes to: its subscribers, when a kit changed.
- Does not own: extension state (Extension Manager), who has a tick (agent definition).

**Extension Tool Gateway** (`ExtensionToolGateway`)
- Decides: whether a run may call (application runs never), whether arguments and result are valid, the error text.
- Creates: the call's `run` identity. Does not own: whether the extension is usable (`ExtensionCalls`), the work.

**Extension Manager**: unchanged owner of the lifecycle; new: `agentKitOf(id)` and `onAgentKitMayHaveChanged(listener)`, awaited.
**Declared agent tools** (`S/declared-agent-tools/`): the format shared by applications and extensions: parse, freeze,
fingerprint, check arguments and result. Knows neither.
**Desktop Control** (extension): its tools' names, texts, limits, defaults, results and refusals; its skill.

## Thin Entry Facades
`ExtensionAgentTool` (native) and `createExtensionAgentToolMcpAdapter` translate a call and its answer between the
runtime's shape and the gateway. They decide nothing.

## Existing Capability / Subsystem Reuse Check
| Need | Holder found | Decision |
| --- | --- | --- |
| Declaration format, parse | `autobyteus-application-sdk-contracts/src/application-agent-tools.ts` | Reuse; one import in `S/declared-agent-tools` under a neutral name. The published names do not change |
| Snapshot, fingerprint, checks | `S/application-agent-tools/{domain/…declaration-snapshot,services/…payload-validator}.ts` | Move to `S/declared-agent-tools`; both use it |
| Native schema | `…/application-agent-tool-native-schema-projector.ts` | Move beside, neutral name |
| Native tool | `ApplicationAgentTool` | Create New `ExtensionAgentTool`: it keeps `BaseTool`'s conversion of argument types (E-08), which applications bypass on purpose |
| Tool list of a run | Session route table, native composer | Extend |
| Live updates | `ToolListUpdateService`, `SkillUpdateNoticeService` | Reuse, one more trigger |
| Skills | `SkillLoader`, `SkillService` | Reuse, extend resolution |
| Reaching extension code | `ExtensionCalls`, `ServerPartHost` | Extend with one method each |
| Personal lists | `PersonalSettingsService.LISTS` | Extend by a row |

## Ownership Overlap Check
| Item | Owners | Verdict | What changes |
| --- | --- | --- | --- |
| Checks of a declared tool's payload | Application gateway, extension gateway | One owner | Moved to `declared-agent-tools` |
| Two gateways | `ApplicationAgentToolGateway`, `ExtensionToolGateway` | Separate owners: producer ownership, fingerprint and worker process there; run rule and lifecycle here | Each translates the shared check's failure into its own error |
| "Is this extension on" | `ExtensionCalls`, Agent Kits | Separate: the kits are a copy for synchronous reading; the call asks the state again | A copy that is behind can only lead to a refusal |
| Desktop limits and defaults | Core parser and the extension | One owner | The extension |
| "Not in a container" | Roles list, `needsHostNetwork`, `needsThisComputer` | One rule, `unavailableReason` | One condition more |

## Boundary Encapsulation And Dependency Rules
| From | To | Rule |
| --- | --- | --- |
| Tool catalog, native composer, adapters | Kits and gateway through the process binding | Allowed |
| Same | `ExtensionManager`, `ExtensionCalls` | Forbidden |
| `S/skills` | `S/extensions` | Forbidden: `SkillService` takes a function `(ids, takenNames) => Skill[]`, bound by the composition; unbound gives none |
| `S/extensions` | `S/skills/loader`, `Skill` | Allowed |
| `S/declared-agent-tools` | applications, extensions | Forbidden |
| Any core file | A particular extension's tool names or texts | Forbidden (AC-009) |

## Interface Boundary Mapping
| Interface | Subject | Identity | Notes |
| --- | --- | --- | --- |
| `ExtensionManager.agentKitOf(id)` → kit or `null` | One extension | id | `null` when off, not installed or unreadable |
| `ExtensionManager.onAgentKitMayHaveChanged((id) => Promise<void>)` | Lifecycle | id | After Install, On, Off, Update (also a failed one), Remove |
| `ExtensionCalls.callAgentTool(id, name, { run, arguments })` | One call | id + tool name | Same gate as actions |
| `LoadedServerPart.callAgentTool(name, input)` | Server part | tool name | Own keys only, as `actions` |
| `ExtensionAgentKits.toolsFor(ids, taken)`, `skillsFor(ids, taken)`, `tool(id, name)`, `subscribe` | Kits | ids | Synchronous |
| `ExtensionToolGateway.invoke({ extensionId, toolName, runId, arguments })` | One call | id + name + run | Throws `ExtensionToolError` with a message for the model |

An answer with `isError` becomes an MCP result with `isError`, and in the native tool a thrown error with its text, so
both show and record a failed call.

## Shared Structure Tightness Check
`RuntimeAgentToolExposure` gets `extensionIds: string[]` (always present): what the definition asks for, beside
`requestedToolNames`. The route is `{ kind: "extension_agent_tool", extensionId, tool: DeclaredAgentToolSnapshot }`,
compared by id and fingerprint. No list of resolved extension tools is stored anywhere.

## Target File Mapping
| Path | Change | Responsibility |
| --- | --- | --- |
| `S/declared-agent-tools/declared-agent-tool.ts` | Move (from the application snapshot) | Type, `readDeclaredAgentTools`, snapshot, fingerprint |
| `S/declared-agent-tools/declared-agent-tool-payload.ts` | Move (from the application validator) | Argument and result checks; throws `DeclaredAgentToolPayloadError` (`input` or `result`, problems) |
| `S/agent-execution/backends/autobyteus/declared-agent-tool-native-schema.ts` | Move (projector) | Native parameter schema |
| `S/application-agent-tools/**`, `S/application-engine/worker/application-backend-host.ts`, `…/application-agent-tools/*` | Modify | Use the moved parts; same error codes and texts |
| `S/extensions/domain/extension-description.ts` | Modify | Contract 8, the two fields; role `desktop-control` removed |
| `S/extensions/domain/extension-availability.ts` | Modify | `needsThisComputer`; role removed |
| `S/extensions/domain/extension-agent-kit.ts` | Add | `ExtensionAgentKit { extensionId, tools, skills }` |
| `S/extensions/storage/packaged-skills.ts` | Add | Reads `package/skills/*`; a skill that cannot be read is left out and written to the extension's log |
| `S/extensions/agent-kits/extension-agent-kits.ts` | Add | Agent Kits |
| `S/extensions/agent-kits/extension-tool-gateway.ts` | Add | Gateway and its error |
| `S/extensions/agent-kits/extension-agent-kits-process-binding.ts` | Add | Both, for code built before the studio; unbound (standalone application host, tests): no kits |
| `S/extensions/services/{extension-manager,extension-calls}.ts`, `server-parts/server-part-host.ts`, `domain/extension-item.ts` | Modify | As in the interfaces; item's two name lists |
| `S/compositions/extension-agent-kits-composition.ts` | Add (replaces `desktop-control-composition.ts`) | Builds kits and gateway, loads the kits **before any run can start**, binds the skill source, releases |
| `S/compositions/build-studio-server.ts` | Modify | Calls it where the extensions are composed |
| `S/agent-tools/mcp/{agent-tool-mcp-catalog,agent-tool-mcp-tool-route,agent-tool-mcp-session-registry}.ts` | Modify | Route kind |
| `S/agent-tools/mcp/extension-agent-tool-mcp-adapter.ts` | Add | MCP translation |
| `S/agent-execution/backends/autobyteus/extension-agent-tool.ts` | Add | Native translation |
| `S/agent-execution/backends/autobyteus/{autobyteus-runtime-tool-exposure.ts,application-agent-tools/application-agent-tool-composer.ts}` | Modify | Kits' tools for runs that are not an application's |
| `S/agent-execution/shared/runtime-agent-tool-exposure.ts` | Modify | `extensionIds`, compared too |
| `S/skills/services/skill-service.ts` | Modify | Kits' skills in `resolveConfiguredSkillBindingsForAgent` and `hasEffectiveSkills`, for both scopes |
| `S/tool-list-updates/**`, `S/skill-update-notices/skill-update-notices.ts` | Modify | Subscribe to the kits. Tools: `onConfiguredToolsChanged`, renamed `onAvailableToolsChanged`. Skills: `onDefinitionsChanged`, then `onSkillFoldersChanged` with the folders of the changed kit (E-12) |
| `S/agent-definition/**` | Modify | Model, update type, `agent-definition-config.ts`, `agent-definition-node-reader.ts`, `agent-definition-edits.ts`, service. Not `application-owned-agent-source.ts` |
| `S/personal-settings/**`, `S/agent-packages/services/package-edit-capture.ts` | Modify | Third list |
| `S/api/graphql/**` (agent definition type and converter, personal settings, extensions) | Modify | Contract |
| `W/components/agents/AgentExtensionsField.vue` | Add | The Extensions section of the picture: rows, expand, states |
| `W/components/agents/{AgentDefinitionForm,AgentDefinitionDetailSections}.vue` | Modify | Section above Skills with the personal mark; shown on the detail page |
| `W/components/settings/extensions/ExtensionCard.vue` | Modify | "Gives agents", "Used by" (from the agent definition store) |
| `W/types/{extensions,personalSettings}.ts`, queries, mutations, `generated/graphql.ts`, demo data, `localization/messages/{en,zh-CN}` | Modify | Contract and texts |
| Docs: `docs/modules/{extensions,personal_settings,agent_definition}.md`, tool and skill docs, `W/docs/{settings,agent_management,skills,tools_and_mcp}.md`, `GLOSSARY.md`, `TEST-CATALOG.md` | Modify | Contract 8 beside 7's history; "Extension or integration?": an extension can bring skills and tools |
| `docs/design-cases.md` | Modify | Case 70 (written) |
| `X/desktop-control/{extension.json,server/index.mjs}` | Modify | Version 2.0.0, contract 8, no role; section "Tools": the handlers over `Control` |
| `X/desktop-control/skills/desktop-control/SKILL.md` | Add | How to use the tools: the operator's section "Linux with Wayland" |
| `X/scripts/lib/extension-package.mjs`, tests, `README.md`, `DESIGN.md` | Modify | The two fields, `skills/**` from contract 8, `SKILL.md` checked; one design rule: tools and skill live with the extension |
| `A/agents/computer-use-operator/agent-config.json`, its skill `computer-use-operation` | Modify | `extensionIds` instead of six names; the section becomes a pointer: use the desktop tools and their skill, or tell the user what to turn on |

`extension-manager.ts` has 502 lines: only the two members and their calls go there; kit reading stays in `packaged-skills.ts` and the description.

## Removal Plan
| Remove | Replaced by |
| --- | --- |
| `S/agent-tools/desktop-control/` (3 files), `S/agent-tools/mcp/providers/desktop-control-tools-mcp-adapter-provider.ts` and its registration, `S/startup/agent-tool-loader.ts` entry | The extension's declaration and handlers |
| `S/desktop-control/` (3 files), `S/compositions/desktop-control-composition.ts` | Gateway and kits |
| `S/agent-work-journal/rendering/platform/desktop-control-tool-converters.ts` and its row | The generic tool line (DEC-005) |
| Role `desktop-control` in description, availability, `W/types/extensions.ts` | `needsThisComputer` |
| `X` actions `view` and `act` | Tool handlers; the page can no longer call them |
| `docs/modules/desktop-control.md`, README row, role section in `extensions.md` | One section in `extensions.md` on what an extension gives agents; Desktop Control's specifics in `X/README.md` |
| Tests of the removed code, the six names in the architecture test | Same journeys through the test extension and in `X/tests` |

## Backward-Compatibility Rejection Log
| Mechanism | Why considered | Decision |
| --- | --- | --- |
| Keep the role so 1.0.0 works on the new AutoByteus | Contract is frozen | Rejected (DEC-006) |
| Turn the six names in `toolNames` into a tick | Agents that list them | Rejected: one agent, updated with the release |
| Keep the journal lines for journals of earlier runs | Names as recorded | Rejected: the generic line shows them |

## Change Sequence
1. Move the shared declaration parts; application tests stay green.
2. Contract 8, kits, gateway, server part host; routes and native tool; definition field.
3. Skills, live updates, personal settings.
4. Web.
5. Desktop Control 2.0.0 and the operator, tried against the build of step 4.
6. Remove the desktop code, docs, tests, catalog.
7. Release: AutoByteus beta → package → catalog entry → operator. Before the merge check that contract 8 is still free.

## Key Tradeoffs
- An extension's tools run in the node's process, as its actions do today. Extensions come only from the signed catalog.
- A native run keeps the earlier description of a tool whose name stays after an update, until it is restarted; its
  arguments are checked against the new one. Configured MCP tools behave the same.
- A shared agent that an application runs may list the extension's skill without having its tools; the skill says that it needs them.

## Risks
| Risk | Answer |
| --- | --- |
| Skill link of a running agent into a removed or replaced package folder | AC-003; the folder's path stays the same over an update |
| Claude or Codex treat the new tools differently | Same list as every tool (E-02); AC-002 with the real programs |
| A slow handler | As for actions: the extension bounds its own work; Desktop Control does |

## Design Walk
| Walk | Result | What changed |
| --- | --- | --- |
| UC-001, UC-002 | Fixed | An extension that is off must still show its tools: names come from the installed package, not from the kits |
| UC-003 | Fixed | Numbers sent as text would have been refused: the native tool keeps the type conversion |
| UC-004 | Pass | Kits never enter the skill catalog |
| UC-005 Off, On, Remove, failed Remove | Pass | A failed Remove changes no state, so the reload finds the same kit |
| UC-005 Update of A while B is turned off | Fixed | A full reload would have read A's folder in mid-swap: reload per id |
| UC-005 restart of the node | Pass | Kits load before runs come back |
| UC-006 | Pass | |
| UC-007 | Pass | `Control` keeps all rules; 1.0.0 between the two releases gives no tools (DEC-006) |
| UC-008 | Pass | No route and a refusal |
| Older AutoByteus, newer contract | Fixed | Tools are parsed only for supported versions |
| Dependency direction | Fixed | `skills` importing `extensions` would have made a circle: function given by the composition |

## Guidance For Implementation
- The trial patch shows the places, not the code to keep.
- Tests: a test extension with one tool and one skill, through a test-signed catalog, as the old
  `desktop-control-tools-built-server.e2e.test.ts` did; reuse its scripted model and AGY program.
- Nothing is tried on the user's desktop. `X/tests/desktop-control-live` runs in its container (TESTING.md of `X`).
- `autobyteus-application-*-sdk/dist/` in this worktree are build products: do not commit them.
