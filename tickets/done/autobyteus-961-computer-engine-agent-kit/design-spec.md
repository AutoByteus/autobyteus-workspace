# Design Spec: the Computer Engine brings its own agent tools and skill

## Solution And Approval Basis

- Current solution revision ID: `SR-007`
- Approved requirements baseline: `SR-001`, Solution Designer within the direction, user informed 2026-12-26. SR-003 changes no intended behavior. UC-011 of SR-004 is withdrawn (SR-006)
- Behavior-defining supplements: `contract-prototype/extension.json` (`agentTools`), approved; the skill draft, content approved, its commands to be proven (REQ-006)
- User approval of the design: `Not required`; an architecture review pass counts
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` in this folder
- Authorities read, 2026-12-26: `references/design-principles.md`; the workspace's `DESIGN.md`; `docs/design-cases.md` cases 78 and 79; `data_migration_guideline.md` sections 1 to 3; autobyteus-extensions `DESIGN.md`
- Design-principle conflicts: none

## Current-State Read

AutoByteus holds two things about computers. `src/computers/` manages them: records, lifecycle, limits, the rules for an application's run, Settings, screens, pairing. `src/agent-tools/computers/` is what an agent sees: five tool texts, parameter checks and answers, each calling `ComputerManager`. An agent gets them by naming them in `toolNames`.

Since contract version 8 an extension can bring tools and a skill. Desktop Control does it: tools declared in `extension.json`, handlers in its server part, a skill in its package, all given by one tick. The Computer Engine predates that.

Two things keep it from simply copying Desktop Control. Its tools need something only AutoByteus has, the computer manager. And applications' agents use them, while the gateway refuses every extension's tool to an application's run.

## Intended Change

1. The five tools and the skill move into the Computer Engine's package.
2. Contract version 10 gives this one role `ctx.computers`: AutoByteus creates, uses, stops, destroys and lists computers for the run that calls.
3. An application's agent gets the tools of the extension with this role, and of no other.
4. `src/agent-tools/computers/` and what registers it are removed.

## Change Scope

- **This repository:** the files in the change inventory.
- **autobyteus-extensions:** `computer-engine/` (description, server part, skill, tests), README, and its catalog at release.
- **autobyteus-agents:** Agent Package Creator's `agent-config.json`: `"extensionIds": ["computer-engine"]` added; nothing removed. The Computer Use Operator is left alone: its user ticks the extension (DEC-008).
- **Left alone on purpose:** managing computers in `src/computers/` (only texts that name tools change), Settings and the Computers tab, the public skill (FU-961-01), Desktop Control.
- **`docs/design-cases.md`:** case 80 (AR-001) and case 79 (AR-002), written with SR-003. The number is confirmed at the merge.
- **Project rule files:** `DESIGN.md`, `RELEASE.md` not changed. `TESTING.md:688` names `create_computer` in a rule that stays true: not changed.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`: two repositories with code and one with configuration, a contract version, a removed tool family, and the live suites that used it.
- Architectural risk: `High`: a frozen contract grows, ownership moves between repositories, applications' access changes, and the release has an order.
- Escalation trigger: any change to a computer's record, the engine's stamp or its machine; another role or extension needing `ctx.computers`; a second extension for applications' agents.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Tool names → `defaultToolRegistry` or the static MCP adapter | Tick → `ExtensionAgentKits` → the runtime's tools; skill through `SkillService` | DS-002 |
| UC-002 | Refactored | Runtime → `computer-tool-manifest.ts` → `ComputerManager` | Runtime → `ExtensionToolGateway` → the extension's handler → `ctx.computers` → `ComputerManager` | DS-001 |
| UC-003 | Changed | The same; the manager applies the application's rules | DS-001, let through for this role | DS-001, DS-002 |
| UC-004 | Passing through | Gateway refuses (`extension-tool-gateway.ts`) | Same | DS-001 |
| UC-005 | New | - | Engine 1.0.0 has no kit, so no tools; everything else unchanged | DS-002 |
| UC-006 | Passing through | `unavailableReason` → `newerAutoByteus` | Same | - |
| UC-007, UC-008 | Passing through | Extension Update; owner routes → `ComputerManager` | Same | DS-003 |
| UC-009 | Passing through | Web and journal recognize the names | Same; the names are in the contract | DS-004 |
| UC-010 | Changed | Names give tools | Names are skipped with a warning; an application's agent does not start (`application-runtime-definition-validator.ts:107`) | DS-002 |

## Task Design Health Assessment (Mandatory)

- Change posture: `Refactor`, with a small feature (applications)
- Current design issue found: `Yes`. Root cause: `Boundary Or Ownership Issue`: AutoByteus holds names, texts and limits that make sense only with one extension (design case 78)
- Structural triggers:
  - *Data contract:* the extension contract grows. Written and proven first, below.
  - *Several kinds:* a run of the user and of an application; native tools and Agent Tools MCP. Both kinds pass the one gateway. The MCP adapter stays as it is; the native one stops handing the same JSON to the model twice (SR-007).
  - *Hidden dependency:* `getProcessComputerManager()` is removed. `ctx.computers` is a function given to the extension host at composition and read when used, like `ownNodes`. Nothing can call it earlier (no run starts before the node listens), and it throws when it is not set.
  - *Empty indirection:* the adapter behind `ctx.computers` is a real boundary: a frozen contract on one side, `ComputerManager`'s own types on the other. It turns a run's id into the manager's caller.
- Deliberate deviations: AutoByteus still recognizes the five names in the chat and the journal. The reason is in DEC-006; the names become part of the role's contract, so they have one owner.
- Refactor needed now: `Yes`; it is the ticket.

## Data Contract: extension contract version 10

- Contract location: `docs/modules/extensions.md`: the version paragraph, part 4 (`ctx`) and "The role `computer-engine`".
- Shown to the user: in the message that reports this design.

**Version 10** is version 9 plus, for the role `computer-engine`, `ctx.computers`. An AutoByteus at 9 would show the engine as on while each of its tools failed, so it says "Needs a newer AutoByteus" and keeps the version it has. A Computer Engine of contract 4 keeps working on the new AutoByteus: the role still starts at version 4.

```ts
/** Only for `provides: "computer-engine"`, version 10. Every call is for the run that called the tool (`run.id`). */
ctx.computers: {
  create(runId: string, input: {
    name: string | null;                                  // null: temporary. A name: it stays, and autobyteus is null
    sharedFolders: { name: string; path?: string }[];
    autobyteus: { agentPackages: string[] } | null;
  }): Promise<CreatedComputer>;
  runIn(runId: string, computer: { computerId: string } | { computerName: string },
    argv: string[], timeoutSeconds: number | null): Promise<ComputerCommandResult>;   // null: 60 seconds
  stop(runId: string, computer: { computerId: string } | { computerName: string }): Promise<UsableComputer>;
  destroy(runId: string, computerId: string): Promise<{ removed: true; foldersKept: true }>;
  list(runId: string): Promise<{ computers: UsableComputer[] }>;
}

type CreatedComputer = {
  computerId: string;
  name: string | null;                                    // null: temporary
  workspaceFolder: string;                                // the path on the user's computer
  sharedFolders: { name: string; pathInComputer: string; access: "read" | "read, write" }[];
  node: {                                                 // null: a plain computer
    peerName: string; runMemoryFolder: string;
    agents: { name: string; address: string }[]; teams: { name: string; address: string }[];
  } | null;
};
type UsableComputer = {
  computerId: string;
  name: string | null;                                    // null: temporary
  kind: "plain" | "autobyteus";
  state: "starting" | "running" | "stopped";
  temporary: boolean;
  folders: string[];                                      // names on the Shared folders list
};
type ComputerCommandResult = {
  exitCode: number | null;                                // null: stopped at its time limit
  timedOut: boolean; stdout: string; stderr: string; truncated: boolean;
};
```

**Errors.** Every error of a `ctx.computers` call has a `code` and a `message` for the agent. A refusal has its own code (`computers.md`). Any other error, for example a full disk while a computer is recorded, has the code `COMPUTER_TOOL_FAILED` and its own message, as today. AutoByteus sets it, in the adapter behind `ctx.computers`, because only AutoByteus knows what a refusal is. The extension hands on `code` and `message` and decides nothing.

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| The five answers | Extension host | The types above. They are today's; fields may be added, none changes or goes | Today's tool results | `ComputerManager` | The extension's handlers, then the agent; the chat reads `computerId` |
| An error | Extension host | `code`, `message` of the thrown `Error` | A refusal's code, or `COMPUTER_TOOL_FAILED` | `ComputerManager` (`ComputerRefusal`); the adapter for any other error | The handlers |
| Tool answer | Gateway | `structuredContent` and the same as JSON text; a refusal `{ "error": { "code", "message" } }` with `isError: true` | What the agent reads. The JSON is in the text too, because the native runtime hands on only the text of a refusal | The handlers | Agent, chat, journal |
| `agentTools` | `extension.json` | The five declarations | `contract-prototype/extension.json` | The extension | Agent Kits, gateway |
| Tool names | The role | `create_computer`, `run_in_computer`, `stop_computer`, `destroy_computer`, `list_computers` | AutoByteus shows calls of these names specially (Open computer, the Computers tab's refresh, journal lines) | The extension | `computerToolResult.ts`, `computer-tool-converters.ts` |
| Limits the texts quote | The role | 4 running, 8 that stay, 30 minutes without use, 1 to 600 seconds, 64 KiB each | Facts of `COMPUTER_LIMITS` and the manager, written in the contract so that a change of one is seen there | AutoByteus | The extension's texts |

- **Who decides what:** the extension checks what the declaration cannot say (unknown arguments, exactly one of ID and name, no empty text, no name together with `autobyteus`). AutoByteus decides everything about computers, the application's rules included. The extension cannot widen them: it only passes the run on.
- **Lifecycle:** no new state. A call goes through while the engine is on. The manager starts the engine as today by calling its `start` action.
- **Growth:** optional fields only.
- **Types in the host:** `ComputersContext` types what goes in, and each answer as `Promise<unknown>`, as `OwnNodesContext.ask` does: the host only hands answers on. So the host neither imports the types of `src/computers/` (that would close a cycle) nor repeats them. A test compares the answers' fields with the contract.

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-002 | Create, list, run, stop, destroy; 11 refusals | `run.id`, arguments | - | Yes, 21 of 21 equal to today |
| UC-002 | The disk is full while a computer is recorded | - | - | No at first: the draft let `ENOSPC` through as the code. Changed: the adapter sets `COMPUTER_TOOL_FAILED`; now equal to today |
| UC-002 | `"name": null` or `"autobyteus": null` in `create_computer` | Declaration's types | - | Refused at the gateway ("data/name must be string"); today both count as left out. A choice (REQ-002): the other optional arguments refuse `null` today too. The contract test names it |
| UC-002 | Arguments as JSON text | Declaration's types | - | No at first: the gateway refused them. Changed: the gateway reads them (below) |
| UC-003 | An application's run creates and lists; a name and a user's computer are refused | `run.id` | - | Yes, with the gateway letting this role through |
| UC-005 | Engine 1.0.0 on the new AutoByteus | No `agentTools` | - | Yes: `bringsAgentKit` is false below 8 |
| UC-006 | The new engine on contract 9 or lower | `contractVersion` | - | Yes: `unavailableReason` |
| UC-009 | The chat's card from an extension's answer | `structuredContent.computerId` | - | Yes, read in `toolResultRecord.ts` |

- Checks run: see the investigation notes, Runtime Findings.

## Persisted Data / State Transition Decision (Mandatory)

- `Not Affected` for computers, the Shared folders list, the engine's stamp and machine.
- `Directly Usable — No Migration` for agent definitions and personal settings. `toolNames` may keep the old names; readers skip a name nothing registers (`autobyteus-agent-tool-resolver.ts:152`). A rewrite could keep such an agent's tools (DEC-003 says why not).

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-002, UC-003, UC-004 | - | An agent calls a computer tool | The agent reads the answer | `ExtensionToolGateway`, then `ComputerManager` | The tool path that moves |
| DS-002 | Primary | UC-001, UC-003, UC-005, UC-010 | - | An agent's tick | The run's tools and skill | `ExtensionAgentKits` | Who gets the tools |
| DS-003 | Primary | UC-007, UC-008 | - | Update, or a user's action | Computer kept and shown | `ComputerManager` | Must not change |
| DS-004 | Return-Event | UC-009 | DS-001 at the agent runtime | The tool's answer | Card, tab, journal line | Web and journal readers | Reads by name |

- **DS-001:** Agent runtime (`ExtensionAgentTool` or the Agent Tools MCP adapter) → `ExtensionToolGateway` (may this run call; arguments read and checked) → `ExtensionCalls` (installed, on, not busy) → `ServerPartHost` → the engine's Tools section → `ctx.computers` → `ComputerManager` → computer. A `create` may go on: `ComputerEngine` → `ComputerEngineRole` → the engine's `start` action → virtual machine. Neither call holds a lock the other needs.
- **DS-002:** Agent definition (`extensionIds`) → the runtime's exposure → `ExtensionAgentKits.toolsFor` and, through `SkillService`, `skillFoldersFor` → the run's tools and skills. Both are told whether the run is an application's. The run's own config says so (`profileKindOf(config)`), never the agent's definition.
- **DS-003:** unchanged.

## Ownership Map

```text
Computer Engine package, section "Tools" and skills/ (autobyteus-extensions; existing, modified)
- Decides: tool names, texts, parameters, what an argument may be, how an answer reads, what the skill teaches
- Holds or writes: none new
- Used by: DS-001, DS-002
- Does not own: what a run may do with a computer, limits, records (ComputerManager)

ComputerManager (src/computers/computer-manager.ts; existing)
- Decides: as now, l.121-235 and 480-500, the application's rules included
- After: its refusals say what to do without naming a tool

ExtensionAgentKits (src/extensions/agent-kits/extension-agent-kits.ts; existing, modified)
- Now:   Decides: which tools and skill folders a list of extensions gives, and who wins a name
- After: also: which of them an application's agent gets

ExtensionToolGateway (existing, modified)
- Now:   Decides: an application's run is refused; arguments fit the declaration
- After: an application's run is refused unless its kit serves applications; list and object arguments
         written as JSON text are read as such first

ServerPartHost (existing, modified)
- After: gives ctx.computers to the role, as it gives the other role fields

computers context (src/compositions/computer-composition.ts; planned function)
- Decides: nothing about computers; turns a run's id into the manager's caller, and gives an error that is
  no refusal the code COMPUTER_TOOL_FAILED

SkillService (src/skills/services/skill-service.ts; existing, modified)
- Now:   Decides: which skills a definition gives, those of its ticked extensions included
- After: is told by its caller whether the run is an application's and hands that to the kits; it never works it
         out from the definition
```

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Existing Holder | Decision |
| --- | --- | --- | --- |
| Tools and skill of an extension | `agentTools`, `skills/` | Contract 8, `src/extensions/agent-kits/` | Reuse |
| A role-only field of `ctx` | `bind`, `ownNodes`, `privateNetwork` | `server-part-host.ts` | Extend |
| JSON text as a list or object | `valueOrJsonText` | `autobyteus-ts/src/tools/tool-argument-json-text.ts` | Reuse, in the gateway, for every extension |
| A property of a role | `ROLES_NEEDING_THIS_COMPUTER` | `extension-availability.ts:12` | The same form, in `extension-agent-kit.ts` |
| Rules for an application's run | `isApplicationRun` | `ComputerManager` | Reuse |
| Whether a run's config is an application's | `applicationExecutionContext` | `profileKindOf`, moved to `agent-execution/domain/agent-run-config.ts` beside the config it reads: "the one rule", `general` or `application`, set for every member of an application's team | Reuse; no second rule |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Tool texts and parameters | `computer-tool-contract.ts`, the extension | One owner | Extension | Core's files removed |
| 1 | Range of `timeoutSeconds`, non-empty `argv` | Declaration, `ComputerManager.runIn` | Separate owners | The declaration tells the model; the manager guards the command for any caller (`computer-manager.ts:138-145`). A new caller changes only the manager | - |
| 1 | "Is this an application's run" at the gateway and in the manager | Gateway, `ComputerManager` | Separate owners | One asks whether the run may have the tool, the other which computers. Letting another role in changes only the kits; letting applications use a user's computer changes only the manager | - |
| 1 | Which extensions serve applications | Gateway, MCP catalog, native composer, skills | One owner | `ExtensionAgentKits`, from the kit's `servesApplications` | The two `!applicationExecutionContext` checks and the gateway's refusal read the kits |
| 1 | Whether this agent is an application's | Tools: the run. Skills (SR-002): the definition's owner | One owner | The run. An application's agent has three forms: its own agent, a member of its own team (`team_local`), a user's agent its backend starts (`shared`). The definition tells only the first | Skills ask as the tools do. While a run is prepared, `profileKindOf(config)` answers; for a call that has only a run's id, the application run lookup, which holds the same runs, team members included (`application-run-binding-launch-service.ts:46-49`) |
| 1 | Names of the tools | Extension, chat, journal | One owner | The role's contract | Written there |
| 2 | Code of an error that is no refusal | The adapter; the extension's handlers | One owner | The adapter | The handlers have no code of their own for it |
| 2 | Limits quoted in texts | `COMPUTER_LIMITS`, the extension's texts | One owner | AutoByteus; the contract lists them | A test in this repository compares the contract's numbers with the constants |

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `src/compositions/build-studio-server.ts` | `composeNodeExtensions` given a function to the computers' context | DS-001 | Allowed; the file has 500 lines, the limit: extend existing lines |
| `src/compositions/computer-composition.ts` | `src/computers/`, type `ComputersContext` from `server-part-host.ts` | DS-001 | Allowed |
| `src/extensions/**` | `src/computers/**` | - | Forbidden: the host gets a function |
| `src/computers/**` | the extension's tool names | - | Forbidden |
| `src/agent-tools/mcp/`, `src/agent-execution/`, `src/skills/` | `ExtensionAgentKitSource` | DS-002 | Allowed, as now |
| `src/agent-tools/mcp/agent-tool-mcp-catalog.ts`, `src/skill-update-notices/skill-update-notices.ts`, the runtime backends | `profileKindOf` in `src/agent-execution/domain/agent-run-config.ts` | DS-002 | Allowed. `check:module-cycles` with this move and these imports: exit 0, no new folder pair, two old ones gone |
| The same files | `src/agent-execution/runtime/agent-run-execution-profile.ts` | - | Forbidden: it imports their folders for the factories and sessions, so the check would refuse it |
| `src/skills/` | `src/agent-execution/` | - | Forbidden: the caller passes the answer |
| The extension | `ctx.computers` only | DS-001 | Allowed; it never reads AutoByteus's records |

Contract shared at runtime: `ComputersContext`, owner `src/extensions/server-parts/server-part-host.ts`, imported by `computer-composition.ts`.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `ctx.computers.*` | A computer, for one run | Five operations | `runId`; `{ computerId }` or `{ computerName }`, never one ambiguous text | Role only |
| `ExtensionAgentKit.servesApplications: boolean` | A kit | True when the description's role is `computer-engine` | extension id | Set in `extensionAgentKit()` from `provides`; `agentKitOf` passes the description's role |
| `toolsFor(extensionIds, taken, run)`, `skillFoldersFor(extensionIds, run)` with `run: "general" \| "application"` | Kits | Leaves out kits that do not serve applications | - | A required argument, so no caller forgets it. The words are those of `profileKindOf`, whose answer fits as it is |
| `SkillService.resolveConfiguredSkillsForAgent`, `resolveConfiguredSkillBindingsForAgent`, `resolveExtensionSkillsForAgent`, `hasEffectiveSkills`: `(definition, run)` | A definition's skills, for one kind of run | Hands `run` to `skillFoldersFor` | - | Required; the callers are below |
| `SkillService.resolveOwnSkillBindings(definition)` | The skills a definition itself names or takes | Without the extensions' | - | Today private; made public for `IntegrationAccessRule` |
| `servesApplications(extensionId): boolean` | A kit | For the gateway | extension id | The gateway's refusal text stays |

### Who tells `SkillService` which run it is

| Caller | Passes | Why |
| --- | --- | --- |
| The five runtime backends, when a run is prepared or restored: ACP and Antigravity factories, Claude and Codex bootstrappers, AutoByteus factory | `profileKindOf(config)` | They hold the run's config |
| Antigravity, a definition changed during a run (`agy-agent-run-backend.ts:261`) | `profileKindOf(this.context.config)` | Same run |
| `RunWorkspaceSkills.addFrom` | Its new constructor value `runKind`. `createRunWorkspaceSkills(runId, config)` and the ACP factory give it from the request: `config` of a new run, `context.config` of a restored one | It holds one run, whose kind never changes. A definition changed later cannot bring the skill back |
| Skill notices: `RunSkillResolution.resolveSkills(run, definition)`, called at `run-skill-tracker.ts:156, 183, 216` | `profileKindOf(run.config)` | The tracker holds the run beside its definition. Without it the agent would be told of a skill it does not have |
| The agent's page (`api/graphql/types/skills.ts:213`) | `"general"` | It shows what the user's runs of this agent get |
| An application's definition check (`application-runtime-definition-validator.ts:118`) | `"application"` | It checks agents an application will run |
| `IntegrationAccessRule` (l.47) | Nothing: it asks `resolveOwnSkillBindings` | It has no run and needs none. An integration's folder lies in an imported skill source; an extension's skill comes from its package and never matches it. The answer stays the same, and `allowsCall` below it already looks only at the agent's own skills |

## Target File Mapping (change inventory)

**autobyteus-server-ts**

| Path | Change | Responsibility / What Changes | Replaced By |
| --- | --- | --- | --- |
| `src/agent-tools/computers/` (3 files) | Remove | - | The extension's Tools section |
| `src/agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts` | Remove | - | The extension tool adapter |
| `src/agent-tools/mcp/providers/default-agent-tool-mcp-adapter-providers.ts`, `src/startup/agent-tool-loader.ts` | Modify | Without the computer tools | - |
| `src/computers/computer-process-binding.ts` | Remove | - | The context function |
| `src/extensions/domain/extension-description.ts` | Modify | Supports version 10; its comment | - |
| `src/extensions/domain/extension-agent-kit.ts` | Modify | `servesApplications`, and the one list of roles that have it | - |
| `src/extensions/services/extension-manager.ts` | Modify | `agentKitOf` passes the role | - |
| `src/extensions/agent-kits/extension-agent-kits.ts` | Modify | `run` in `toolsFor` and `skillFoldersFor`; `servesApplications(id)`, also in `NO_EXTENSION_AGENT_KITS` | - |
| `src/extensions/agent-kits/extension-tool-gateway.ts` | Modify | Application check through the kits; JSON text for top-level list and object parameters, before the check and handed on | - |
| `src/extensions/server-parts/server-part-host.ts` | Modify | `ComputersContext`, its answers `unknown`; `ctx.computers` for the role | - |
| `src/compositions/extensions-composition.ts`, `computer-composition.ts`, `build-studio-server.ts` | Modify | The context function with its error rule; the process binding goes | - |
| `src/agent-tools/mcp/agent-tool-mcp-catalog.ts` | Modify | Asks the kits also for an application's run; the application's own tool names stay first | - |
| `src/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool-composer.ts`, `extension-agent-tool.ts` | Modify | The same, in both branches | - |
| `src/agent-execution/backends/autobyteus/extension-agent-tool.ts` | Modify | A successful answer whose `content` is exactly one text block, and that text is the JSON of its `structuredContent` (equal as values), is handed to the model as that text alone, once, as the platform's tools did. Every other answer (images, more blocks, text that says something else, no `structuredContent`) goes on whole. For every extension; no rule by tool name | - |
| `src/skills/services/skill-service.ts` | Modify | The required `run`, handed to the kits; `resolveOwnSkillBindings` public | - |
| `src/agent-execution/backends/`: `acp/backend/acp-agent-run-backend-factory.ts`, `antigravity/backend/agy-agent-run-backend-factory.ts` and `agy-agent-run-backend.ts`, `claude/backend/claude-session-bootstrapper.ts` and `claude-agent-run-backend-factory.ts`, `codex/backend/codex-thread-bootstrapper.ts` and `codex-agent-run-backend-factory.ts`, `autobyteus/autobyteus-agent-run-backend-factory.ts`, `shared/run-workspace-skills.ts` | Modify | Pass the run's kind (table above) | - |
| `src/agent-execution/domain/agent-run-config.ts` | Modify | Gets `profileKindOf` and `AgentRunExecutionProfileKind` with their comments | - |
| `src/agent-execution/runtime/agent-run-execution-profile.ts` | Modify | Loses both, with no second export; imports the type | - |
| `src/agent-execution/domain/agent-run.ts`, `services/agent-run-manager.ts`, `runtime/process-run-supervisor.ts`, `src/agent-collaboration/running/running-agents.ts`, `src/services/published-artifacts/published-artifact-publication-service.ts` | Modify | Import from the new place. So do `tests/fixtures/agent-run-execution-profile-fixtures.ts`, `tests/unit/agent-collaboration/running/running-agents.test.ts` and `tests/unit/agent-execution/agent-runs/agent-run-manager.test.ts` | - |
| `src/skill-update-notices/skill-update-notices.ts`, `services/run-skill-tracker.ts` | Modify | `resolveSkills(run, definition)` | - |
| `src/api/graphql/types/skills.ts`, `src/application-platform/runtime/application-runtime-definition-validator.ts` | Modify | `"general"`; `"application"` | - |
| `src/credential-proxy/integration-access-rule.ts` | Modify | Asks for the agent's own skills | - |
| `src/agent-definition/providers/application-owned-agent-source.ts` | Modify | Reads `extensionIds` | - |
| `src/computers/computer-manager.ts` (l.172, 510), `computer-kept.ts` (l.128), `computer-refusal.ts` (l.33) | Modify | Refusals without tool names, for example "destroy it when you are done", "Stop one that is no longer needed, or destroy a temporary one of yours" | - |
| `src/computers/computer-calls.ts`, `computer-engine-role.ts`, `computer-views.ts` | Modify | Comments: "what `ctx.computers` answers" | - |
| `src/agent-work-journal/rendering/platform/computer-tool-converters.ts` | Modify | Comment: names of the role's contract | - |
| `docs/modules/extensions.md`, `computers.md`, `agent_tools.md`, `GLOSSARY.md` (Computer Engine) | Modify | Contract 10; where the tools live; JSON text now also for extensions' tools | - |

**The rest of this repository**

| Path | Change | What Changes |
| --- | --- | --- |
| `applications/computer-desk/src/agents/computer-desk-agent/agent-config.json`, its `README.md` | Modify | `"toolNames": []`, `"extensionIds": ["computer-engine"]` |
| `docs/custom-application-development.md` 845-905 | Modify | The same; an application's agent gets this extension's tools and no other's; a standalone application has no computers |
| `autobyteus-web/utils/computerToolResult.ts`, `docs/settings.md`, `docs/workspace_layout.md` | Modify | Comments and texts only |
| `autobyteus-web/utils/toolCardPresentation.ts`, `ComputersPanel.vue`, `useComputerFocus.ts` | Keep | - |

**autobyteus-extensions**

| Path | Change | What Changes |
| --- | --- | --- |
| `computer-engine/extension.json` | Modify | `contractVersion: 10`; the five `agentTools`; `description` says that it brings the tools and skill (also zh-CN); a new major version, set at release |
| `computer-engine/server/index.mjs` | Modify | A new last section "Tools" before the contract object, from the prototype; `agentTools` in the object; the header |
| `computer-engine/skills/autobyteus-computers/SKILL.md` | Add | From the draft |
| `tests/computer-engine.test.mjs` | Modify | The tools against a scripted `ctx.computers` |
| `README.md` | Modify | The table row and the section, as Desktop Control's |

**autobyteus-agents**

| Path | Change | What Changes |
| --- | --- | --- |
| `agents/agent-package-creator/agent-config.json` | Modify | The tick |

A user can tick the Computer Engine beside Desktop Control on any agent: the two extensions share no tool or skill name. The Computer Engine's skill says which screen is meant (draft, "Computers").

**Tests that move:** `tests/unit/agent-tools/computers/computer-tool-contract.test.ts` goes; its cases go to the extension's tests (arguments) and to the gateway's tests (JSON text). The live computer suites and `tests/fixtures/application-computers/build-package.mjs` give their agents the tick, with the extension from a test catalog or package (`tests/fixtures/extension-packages.ts`). A new fixture `tests/fixtures/extensions/contract-10/` freezes what version 10 reads, as `contract-8/` does. `tests/unit/startup/server-lifecycle/agent-tool-loader.test.ts` loses the unit.

- `tests/e2e/agent-collaboration/agent-tools-mcp-json-text-lists.e2e.test.ts`: its part for `run_in_computer` moves to an extension's tool; it is AC-004's check over MCP.
- `tests/architecture/others/application-framework-boundaries.test.ts:1707`: without the loader's `computers` entry.
- `tests/unit/computers/computer-agent-kept.test.ts:19, 107, 310`: the refusals' new words.
- Tests and fakes of `SkillService`'s callers get the required argument; the type check finds them.

**New checks for the application's three forms (AC-006):** `skill-service-extension-skills.test.ts` for both kinds of run; the MCP catalog and the native composer the same; one E2E in which an application starts an agent of its own, a team with a member of its own, and one of the user's agents, each with another extension ticked: no tool, no skill, also after that agent's definition changes during the run.

## Removal And Backward Compatibility

- Removed: the tool family in AutoByteus, its registration, its process binding.
- Compatibility paths kept: `None` in AutoByteus. Not kept as a fallback for engine 1.0.0: two owners of the same five names, for the time until one click.
- Agent Package Creator keeps the old names beside the tick, because the package serves two published versions of the app; each ignores what it does not know (FU-961-01 removes them).

## Change Sequence

1. This repository: contract document, `ctx.computers`, version 10, kits and gateway, application reader. The old tools still work.
2. autobyteus-extensions: tools, skill, tests, on the branch.
3. This repository: remove the old tools; the sample application; tests to the tick; texts and documents.
4. Live checks with both branches together, on Mac; then Linux.
5. autobyteus-agents: the tick.

**Release order** (delivery, on the user's word): the extension's release checks pass on the release job's own Node version → AutoByteus released → Computer Engine package → catalog → Agent Package Creator. The catalog comes only when the app is there, so that no user is offered an engine that no version can run. Before the catalog, ask the user about DEC-007. The notes carry REQ-008.

## Concrete Example

An agent with the tick calls `run_in_computer { "computerName": "Books", "argv": "[\"ls\"]" }`. The gateway finds the kit, reads `argv` as a list, checks it, and calls the engine's handler with `{ run: { id, agentName }, arguments }`. The handler checks "exactly one of", and calls `ctx.computers.runIn(run.id, { computerName: "Books" }, ["ls"], null)`. The manager finds the user's computer, starts it if needed, runs the command and answers. In an application's run the same call ends in the manager with `COMPUTER_NOT_YOURS`, and the handler answers `{ "error": { "code": "COMPUTER_NOT_YOURS", "message": … } }` with `isError: true`.

Not like this: a handler that asks whether the run is an application's, or AutoByteus reading a tool's arguments.

## Risks

- **R-01 Linux** and **R-02 the browser without its skill:** investigation notes.
- **Between the app's update and the engine's update, agents have no computer tools.** Accepted (UC-005); the notes and the card tell the user.
- **An agent whose engine is off no longer has a tool that could say so.** Before, the tool refused with "install it in Settings". Now the agent has no tool, as with Desktop Control. An application is covered by `requiredExtensions`.

## Design Walk

| Walk | Result |
| --- | --- |
| UC-001, on each runtime | DS-002; every runtime uses the MCP catalog or the native composer |
| UC-001, the user adds the tick to an agent of a package, also beside Desktop Control | Saved as his personal setting and added to the package's own ticks; both kits are given. Engine off: no computer tools, as for every extension |
| UC-002, 21 calls and a full disk | Prototype; it changed the gateway (JSON text) and the error rule (the adapter) |
| UC-003 | It showed three gaps, now in the inventory: the application's reader drops `extensionIds`, the native composer has two branches, the skill lookup does not know the run. All three forms of an application's agent that tick the engine get its tools and skill |
| UC-004, the application's own agent (`application_owned`) | Its run has `applicationExecutionContext`, so tools and skills ask as `application`. Desktop Control's kit does not serve applications: no tool, no skill; a direct call is refused |
| UC-004, a member of the application's own team (`team_local`) | The same: every member's run gets the context (`flat-team-agent-execution-handle.ts:184`), whatever its definition says |
| UC-004, a user's agent the application starts (`shared`) | The same for this run. In the user's own run of that agent, tools and skill are there |
| UC-004, the definition or the kit changes during such a run | The runtime and the notices ask again for the same run: still nothing, and no notice of a new skill |
| UC-005, UC-006 | Contract validation above |
| UC-007, UC-008 | No file of the records, routes or machine changes |
| UC-009 | Names unchanged; the answer's form is read by `toolResultRecord.ts` |
| UC-010 | Skipped with a warning; an application's agent is told which tool is missing |

## Guidance For Implementation

- `pnpm check:module-cycles --ticket` on clean commits, exit 0.
- Start from `contract-prototype/`. Its `extension.json` texts are final.
- `run_in_computer` can take longer than 10 minutes with a computer's start; the bounds are the runtimes', as before (`agent-tools-call-bound.ts`). Prove one long command on an external runtime.
- Prove the skill's commands in a real computer, then shorten the skill where a sentence was not needed.
- Real keys only as `AGENTS.md` says. The repositories are public: no real addresses, computer names or accounts.
- A test never uses the user's node, engine or computers: its own app data folder, engine and short folder.
