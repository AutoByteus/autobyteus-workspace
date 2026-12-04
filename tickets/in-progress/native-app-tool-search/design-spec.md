# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` at SR-001, approved by the Solution Designer within the direction (no `Needs user` decision), user informed in the designer's conversation on 2026-12-04
- Behavior-defining supplements and their approval references: none
- User approval of the design, when the direction requires it: `Not required` (the Task does not ask for it)
- Design status: `Ready`
- Canonical investigation-notes path: `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/investigation-notes.md`
- Authorities read (design reading gate; 2026-12-04): `references/architecture-design.md`, `references/design-principles.md`, `references/project-documents.md`; project `DESIGN.md` (root) and `docs/design-cases.md` (headings; Cases 2, 4 and 5 apply); `autobyteus-server-ts/AGENTS.md`; `autobyteus-ts/docs/tool_schema_and_configuration.md` §4.8; `autobyteus-server-ts/docs/modules/agent_tools.md` (native tool exposure); `GLOSSARY.md` (Listed tool, Searchable tool, Tool search). `design-examples.md`: not used.
- Project design-principle conflicts with the general principles, or discrepancies: none

## Current-State Read

One `AgentToolSearch` per native agent (`agent-tool-search.ts:37-104`, created in `agent-factory.ts:127`) owns the listed/searchable split. It answers two questions by **name through the node-wide `defaultToolRegistry`**:

- the request's tool definitions: `requestToolSchemas` → `ToolSchemaProvider.buildSchema(names)` (`agent-tool-search.ts:59-66`, `tool-schema-provider.ts:20-35`);
- the search: `search()` → `defaultToolRegistry.getToolDefinition(name)` and a silent drop of names without one (`agent-tool-search.ts:79-83`).

Each tool instance the agent has is in `context.toolInstances`, keyed by its own name (`agent-tool-instances.ts:12-27`). Every tool created from the registry carries the registry's definition object (`tool-registry.ts` `createTool`: `instance.definition = def`), and each per-run platform tool assigns its registered definition itself (send_message_to `send-message-to.ts:101-108`, get_handoff_rules, the three discovery tools, get_project_task; investigation S-06). The application tool (`application-agent-tool.ts:21-72`) is the only per-run tool that has neither: its name, description and schema come from the application's declaration, and nothing registers it. So the search drops it, and so would a request that lists every tool (probe P-01).

On a wrong call, `ApplicationAgentTool` bypasses `BaseTool`'s generic argument check (`application-agent-tool.ts:46-61`); the shared gateway validates (`application-agent-tool-gateway.ts:54`) and throws `ApplicationAgentToolError("APPLICATION_TOOL_INVALID_INPUT", "Application tool arguments do not satisfy the declared input schema.", {cause})` with the AJV text only in `cause` (`application-agent-tool-payload-validator.ts:196-218`). Registered tools fail in `BaseTool.prepareArguments` with a plain `Error("Invalid arguments for tool 'x': …")` (`base-tool.ts:300-311`). The tool phase turns either into the tool result text (`tool-phase.ts` prepare catch ~l.241, execute catch ~l.209) and knows `toolInvocation.calledThrough` (`tool-invocation.ts:18,44`). Nothing tells "the arguments do not fit" apart from other failures.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale and supporting evidence: two packages, seven source files (in `autobyteus-ts` five modified: `agent-tool-search.ts`, `search-tools-tool.ts`, `llm-phase.ts`, `tool-phase.ts`, `base-tool.ts`, one added: `tool-arguments-error.ts`, and the `tools/index.ts` export line; in the server one modified: `application-agent-tool.ts`), their tests and two docs. Every change stays inside an existing owner.
- Architectural risk: `Low`
- Risk rationale and supporting evidence: no persisted data, no API/wire/route change, no security boundary (the search stays limited to the agent's own tools), no concurrency or deployment change. The library change is additive (one exported error class) plus two method signatures with two production callers each (`search-tools-tool.ts:48`, `llm-phase.ts:149`). Request bytes for registered tools stay identical (the same definition objects go through the same formatter; QR-001). Other runtimes do not use these files (AF-06).
- Escalation trigger if implementation or validation discovers new impact: a registered tool's request definition changes bytes; any change needed in the shared gateway or another runtime; a tool kind found whose instance carries a definition that differs from what it executes; the real-model run showing a platform defect beyond lookup and error text.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code read | `agent-tool-search.ts:59-66, 79-83` | Both lookups by name through the registry | One resolver from the instance | — |
| Code read | `tool-registry.ts` `createTool`; S-06 | Registry-created and bound tools carry the registered object as `definition` | Instance-first keeps their output identical | R-02 (MCP reconfiguration) |
| Probe P-01 | investigation notes | Per-run tool with its own definition: not found; not in null-listed request | AC-001, AC-004 tests start from this | — |
| Code read | `application-agent-tool.ts`; sdk-contracts `application-agent-tools.ts:352-366` | Declaration name pattern-checked, description required non-empty, no reserved names | `ToolDefinition` constructible from the declaration; name collision possible → AC-002 | — |
| Code read | `application-agent-tool-gateway.ts:30-66`, payload validator `196-218` | INVALID_INPUT thrown before the worker runs; detail in `cause` | Native adapter maps it to the typed error | — |
| Code read | `base-tool.ts:300-311`; tests asserting "Invalid arguments for tool" (`base-tool.test.ts:125,141,202`, `write-file.test.ts:70,73`, `read-file.test.ts:91`) | Message text relied on | Keep the text; only the class changes | — |
| Code read | `memory-native-tools.ts:15-20`, `project-task-native-tools.ts:15-21`, `sandbox-native-tools.ts:15` | Domain parsers refuse input with their own JSON error before `BaseTool` validation | Left as they are (Change Scope) | — |
| Command | `curl $LMSTUDIO_HOSTS/v1/models` | Two tool-capable models available | AC-005 evidence | Host availability |

## Intended Change

Make "the definition of a tool this agent has" come from the agent's own tool instance (the registry only when the instance carries none), give the application tool its own definition, and mark "arguments do not fit the schema" with a typed error so the tool phase can add the tool's definition to the answer of a call made through `call_tool`.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-003. Areas: `autobyteus-ts` tool search (`agent/tool-search/`), the LLM and tool phases of the agent loop (two call sites), `BaseTool`'s argument check (error class only), a new `tools/tool-arguments-error.ts`; the server's native application tool adapter; docs §4.8 and the server's agent-tools module doc.
- Derived consumers, when a stored or shared structure changes: `BaseTool.definition` is not changed in shape; its new writer (the application tool) adds readers: `AgentToolSearch` (search, request), `mcp-server-prewarming-step.ts:24` (reads `category === MCP`; the application tool's category is `Application` → not prewarmed, correct). No view, stream or store reads tool definitions of instances.
- Deliberately left alone:
  - the shared application-tool gateway and validator, and the Codex/Claude/Antigravity paths (AC-007);
  - domain input refusals of `search_memory`, the project-task tools and the sandbox tools (their own structured JSON errors, raised before the generic check; they already explain the refusal);
  - `search_tools`' description text, ranking, result limit, listed set; `call_tool`'s malformed-call and unknown-name answers (DEC-002);
  - the native system prompt (FU-001);
  - tools with neither an own nor a registered definition (a library user's bare instance): skipped with the existing kind of warning, as today.
- Follow-ups: FU-001.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC IDs | Approved Trigger Or Governing Contract | Relevant Existing Behavior And Evidence Reference | Approved Change Or Preserved Outcome | Target Production Path / Spine ID(s) |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | REQ-001, REQ-002; AC-001, AC-002, AC-005, AC-006 | Model calls `search_tools` | Registry lookup drops per-run tools (S-02, P-01) | Definitions from the agent's instances | DS-001 |
| BEH-002 | System | REQ-003; AC-003, AC-005 | Model calls a searchable tool through `call_tool` with arguments that do not fit | Generic text, no schema (S-07, S-08) | Problems + the tool's definition | DS-002 |
| BEH-003 | Contract | REQ-004; AC-004, AC-006 | Library agent with `listedToolNames: null` | Per-run tool left out of request (P-01) | Request carries it; registered tools byte-identical | DS-003 |
| BEH-004 | Contract | REQ-005; AC-007 | Other runtimes | Own search (S-09) | Unchanged | — |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Relationship To This Design | Status / Approval Applicability |
| --- | --- | --- | --- | --- |
| `evidence/API-27-*.log` | Real-model symptom | REQ-001, REQ-003, REQ-006 | Before-state for AC-005's comparison | Evidence only |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes`
- Structural triggers that fire:
  - *Behavior by absence* (Principle 13; design case 4): today a tool is dropped from search because a registry lookup finds nothing. Response: an explicit rule. The definition of an agent's tool is its instance's `definition`; the registry by name serves only an instance that carries none (a library user's directly constructed registered tool); a tool with neither stays out of the search and the request with a logged warning (unchanged existing rule for that case, now stated in one place).
  - *Hidden dependency* (Principle 16): `AgentToolSearch` reaches the process-wide `defaultToolRegistry` for facts the agent already holds. Response: the agent's tool instances are passed in as a call argument (`search(query, tools)`, `requestToolSchemas(tools, provider)`); the registry remains only as the fallback for instances without a definition, the same registry `ToolRegistry.createTool` filled, set before any agent exists (tools register at startup), and a missing entry is logged, not silent.
  - *Several kinds or forms* (Principle 1; design case 2): the search serves registry-created tools, bound platform tools, MCP tools, application tools; the mismatch answer serves two forms (generic `BaseTool` check in prepare; application tool's gateway check in execute). Each traced in Behavior Map / spines and tested (AC-001, AC-003).
  - *Data contract*: the model-facing texts change (search answer gains entries; mismatch answer gains a definition). Contract below.
  - Ruled out: *Empty indirection* (the new error class is a type marker, not a layer); *Repeated coordination* (one resolver, one hint owner); *Persisted-data transition* (no stored shape changes; S-13, Data Continuity).
- Deliberate deviations from a principle: none
- Root cause classification: `Boundary Or Ownership Issue`: the facts "which tools this agent has and what they look like" belong to the agent's tool set, but were looked up in the node-wide registry.
- Refactor needed now: `Yes` (small): the two registry lookups in `AgentToolSearch` are replaced by one resolver over the agent's instances.
- Evidence: S-02, S-03, S-06, P-01.
- Design response: see spines and file mapping.
- Refactor rationale: patching only `search()` would leave `requestToolSchemas` with the same bug and two rules for one fact (Principle 11).
- Intentional deferrals and residual risk: R-02 (accepted: search describes the instance the agent will call).

## Terminology

- *Per-run tool*: a tool instance built for one run rather than created from the registry by name (application tools; also the bound platform tools, which carry a registered definition).
- *Own definition*: `BaseTool.definition` set on an instance. No new glossary word; `GLOSSARY.md` *Searchable tool* already says the result holds the tool's full definition.

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths and files in this scope: the name-only registry lookups in `AgentToolSearch` (`search` l.80-82; `requestToolSchemas` via `buildSchema`).
- Compatibility wrappers, dual paths, or legacy fallbacks this design keeps: `None`. The registry fallback is not a compatibility path: it is how a directly constructed registered tool (without `definition`) is described, a supported library use (`autobyteus-ts` tests and examples construct tools directly).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; the model-facing forms are documented in `autobyteus-ts/docs/tool_schema_and_configuration.md` §4.8 (updated by this change).
- Shown to the user: summarized in the designer's approval message of 2026-12-04; no user decision needed.

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `search_tools` result (unchanged form) | Tool result text → model | `Found N tools…` line, then one JSON `{name, description, parameters}` per tool | Definitions of the matching searchable tools the agent has | `AgentToolSearch.search` | The model |
| `search_tools` no-match result (unchanged form) | same | `No searchable tool matches "<q>". Searchable tools: <names>.` | Now names per-run tools too | same | The model |
| Mismatch answer of a tool called through `call_tool` (new tail) | Tool result error text → model; run history records the text | existing first line `Error preparing tool '<t>' (ID: <id>): Error: Invalid arguments for tool '<t>': <problems>` or `Error executing tool '<t>' (ID: <id>): Error: Invalid arguments for tool '<t>': <problems>`, then a new line: `The argument schema of '<t>': <JSON {name, description, parameters}>. Call it again through call_tool with arguments that match it.` | What was wrong, and the expected schema | Tool phase (composition), `AgentToolSearch` (the definition JSON and the sentence) | The model |
| `ToolArgumentsError` (new, in-process) | Thrown by a tool, caught by the tool phase | `message` | Same text as today's argument errors: `Invalid arguments for tool '<t>': <problems>` | `BaseTool.prepareArguments`; server `ApplicationAgentTool` | Tool phase |
| `ApplicationAgentTool.definition` (new writer of an existing field) | In-process | `ToolDefinition(name = declaration.name, description = declaration.description, origin LOCAL, category 'Application', argumentSchema = the projected schema)` | The application tool as the model sees it | `ApplicationAgentTool` constructor | `AgentToolSearch` |

- Identities and relationships: a tool is identified within one agent by its instance name (key of `toolInstances`); the definition is attached to that instance, one per instance.
- Invariants and lifecycle: the definition lives and dies with the instance (`Agent.replaceTools` keeps or replaces instances by name, S-13). The search never returns a tool the agent does not have.
- One example per case:
  - SCN-001 search: query `submit_profile` → `Found 1 tool. Call one with call_tool: {"name": "<tool name>", "arguments": {<its arguments>}}.` then `{"name":"submit_profile","description":"…","parameters":{"type":"object","properties":{"productName":{…}},"required":["productName",…]}}`.
  - SCN-002 application tool: `Error executing tool 'submit_profile' (ID: 3557): Error: Invalid arguments for tool 'submit_profile': data must have required property 'productName'` + `\nThe argument schema of 'submit_profile': {"name":"submit_profile",…}. Call it again through call_tool with arguments that match it.`
  - SCN-002 registered tool (e.g. `create_task` called through `call_tool` without `title`): `Error preparing tool 'create_task' (ID: 77): Error: Invalid arguments for tool 'create_task': Required parameter 'title' is missing.` + the same schema line. (When a tool's own domain parser refuses first, as project-task tools do, its own JSON error stays, without the line.)
  - Listed tool (e.g. `write_file` without `content`): today's text, no schema line.
  - SCN-003: null-listed request includes `submit_profile`'s function definition among the others.

### Data Contract Validation

| Use Case / Scenario ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-001 / SCN-001 | search by exact name | instances' definitions | search result | Yes |
| UC-001 / SCN-001 | search by words (name, argument names, description) | same; scoring unchanged | search result | Yes |
| UC-001 / SCN-001 | no match | names of describable searchable tools | no-match text | Yes |
| UC-001 / AC-002 | per-run tool shadows a registered name | instance's own definition first | search result shows the instance's | Yes |
| UC-002 / SCN-002 | app tool, wrong args | gateway → INVALID_INPUT → adapter → `ToolArgumentsError` | error + schema line | Yes |
| UC-002 / SCN-002 | registered searchable tool, wrong args | `BaseTool` check → `ToolArgumentsError` | error + schema line | Yes |
| UC-002 | listed tool, wrong args | `calledThrough === null` | unchanged text | Yes (no line) |
| UC-002 | other failure (execution error, unavailable app, stale route) | not `ToolArgumentsError` | unchanged text | Yes |
| UC-003 / SCN-003 | null-listed request | instances' definitions | request tools | Yes |

- Checks run against real dependencies: probe P-01 against the real `AgentToolSearch` (read-only; reproduced the drop). `String(new (class extends Error {})('m'))` is `"Error: m"` in Node (standard `Error.prototype.name`), so a subclass that does not set `name` keeps today's text. The real-model check is AC-005 (validation).
- Contract changes the validation caused: the schema line is added only for `calledThrough === 'call_tool'` (listed tools already have the schema; QR-002).

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Decision: `Not Affected`. No stored shape changes; run history stores tool results as text, as before (only the content of a mismatch answer is longer).

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001 | Model's `search_tools` call | Model receives definitions | `AgentToolSearch` | The defect |
| DS-002 | Primary End-to-End | BEH-002 | Model's `call_tool` call with wrong arguments | Model receives problems + schema | `ToolPhase` (sequence), `AgentToolSearch` (definition text) | Self-correction |
| DS-003 | Primary End-to-End | BEH-003, QR-001 | LLM phase builds a request | Provider receives tool definitions | `AgentToolSearch` | Same resolver; byte identity |
| DS-004 | Bounded Local | BEH-001, BEH-003 | tool name | its definition | `AgentToolSearch` (private resolver) | One rule for "definition of an agent's tool" |

## Primary Execution Spine(s)

- DS-001: `Model → LLM stream (search_tools call) → ToolPhase → SearchToolsTool._execute(context) → AgentToolSearch.search(query, context.toolInstances) → resolver (instance.definition ?? registry) → rank → ToolSchemaProvider.formatDefinitions → tool result → model`
- DS-002: `Model → LLM stream (call_tool {name, arguments}) → toCalledToolInvocation (calledThrough='call_tool') → ToolPhase → tool.prepareExecution / tool.execute → throws ToolArgumentsError (BaseTool check, or ApplicationAgentTool mapping the gateway's INVALID_INPUT) → ToolPhase catch → AgentToolSearch.argumentsMismatchHelp(name, context.toolInstances) → error text + schema line → model`
- DS-003: `LlmPhase.prepareCall → AgentToolSearch.requestToolSchemas(context.toolInstances, provider) → resolver → ToolSchemaProvider.formatDefinitions → LLM request`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The search reads the agent's current tool instances, describes each searchable one by its own definition, ranks and answers as before | searchable tool, definition | `AgentToolSearch` | formatter (`ToolSchemaProvider`) |
| DS-002 | A tool that finds its arguments do not fit throws the typed error; the tool phase, seeing the call came through `call_tool`, asks the tool search for that tool's definition text and appends it | invocation, argument error, definition | `ToolPhase` | `AgentToolSearch` text |
| DS-003 | The request's tool definitions come from the same resolver | request tool set | `AgentToolSearch` | formatter |

## Spine Actors / Main-Line Nodes

`SearchToolsTool`, `AgentToolSearch`, `LlmPhase`, `ToolPhase`, the tool (`BaseTool` subclass / `ApplicationAgentTool`).

## Ownership Map

- `AgentToolSearch`: owns the listed/searchable split, the request tool set, the search answer, and now the one rule "definition of an agent's tool" (private resolver) and the text of the schema line.
- `ToolPhase`: owns tool execution sequencing and error-to-result composition; decides *when* the schema line is added (call through `call_tool` + `ToolArgumentsError`).
- `BaseTool`: owns the generic argument check; now signals its failure with `ToolArgumentsError`.
- `ApplicationAgentTool` (server, native only): owns translating an application tool for the native runtime: its definition, and the gateway's INVALID_INPUT into `ToolArgumentsError` with the validation detail.
- Shared gateway/validator: unchanged owner of validation for all runtimes.

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `SearchToolsTool` | `AgentToolSearch` | The model-facing tool | Any lookup or formatting |

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By Which Owner / File / Structure | Notes |
| --- | --- | --- | --- |
| `defaultToolRegistry.getToolDefinition(name)` map in `AgentToolSearch.search` | Replaced by the resolver over instances | private resolver in `agent-tool-search.ts` | — |
| `schemaProvider.buildSchema(names)` calls in `requestToolSchemas` | Same | resolver + `formatDefinitions` | `ToolSchemaProvider.buildSchema` itself stays: after this change no production code in the repository calls it (`grep -rn "buildSchema(" autobyteus-ts/src autobyteus-server-ts/src`: only these two calls), but it is public API of the library (`autobyteus-ts/src/tools/index.ts:16` exports `ToolSchemaProvider`; the package is not `private`), the formatter of a registered tool by name, used by ten library test files. Principle 7 counts public API as reached. |
| Temporary probe `autobyteus-ts/tests/unit/agent/tool-search/probe-per-run-tool.test.ts` | Investigation only | AC-001/AC-004 tests | Removed by the designer before handoff; never committed |

## Return Or Event Spine(s) (If Applicable)

N/A: results return synchronously as tool results (DS-001, DS-002 end at the model).

## Bounded Local / Internal Spines (If Applicable)

- DS-004, parent `AgentToolSearch`: `name → tools[name]?.definition → else defaultToolRegistry.getToolDefinition(name) → else warn and skip`. It matters because every answer the search gives and every request goes through it.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| `ToolSchemaProvider.formatDefinitions` | DS-001, DS-003 | `AgentToolSearch` | Per-provider formatting (reused) | One formatter for search and request | — |
| `ToolArgumentsError` | DS-002 | `ToolPhase` | Marks "arguments do not fit the schema" | Lets the tool phase tell it from other failures without text matching | Text matching would break on any wording change |

## Ownership Boundaries

`AgentToolSearch` is the authority for tool definitions the agent's model sees; `LlmPhase`, `ToolPhase` and `SearchToolsTool` ask it and never read definitions or the registry themselves. The server's `ApplicationAgentTool` is the native boundary of the application-tool capability; it may read `ApplicationAgentToolError.code` and its `cause` message (the gateway's own error contract), and must not call the validator itself.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) It Encapsulates | Upstream Callers That Must Use The Boundary | Forbidden Bypass Shape | If Boundary API Is Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `AgentToolSearch` | resolver, ranking, formatting | `LlmPhase`, `ToolPhase`, `SearchToolsTool` | A caller resolving `tool.definition` or the registry itself | Add a method on `AgentToolSearch` |
| `ApplicationAgentToolCapability` / gateway | validator | `ApplicationAgentTool` | The adapter validating input itself | — |

## Dependency Rules

- `autobyteus-ts/agent/loop/*` → `agent/tool-search/agent-tool-search.ts` (via `context.toolSearch`) and `tools/tool-arguments-error.ts`.
- `autobyteus-ts/tools/base-tool.ts` → `tools/tool-arguments-error.ts`.
- Server `application-agent-tool.ts` → `autobyteus-ts/tools/tool-arguments-error.js`, `autobyteus-ts/tools/registry/tool-definition.js`, `autobyteus-ts/tools/tool-origin.js` (all already a dependency direction server → library).
- Forbidden: the library knowing application tools; the tool phase matching error text; any change to the shared gateway for this.
- Collaborators: `AgentToolSearch` receives the agent's tools as a call argument (from `context.toolInstances`, owned by the agent's runtime state); the process-wide `defaultToolRegistry` is still read as the fallback. Principle 16: it is filled at startup before any agent exists, its absence for a name is logged (not silent), and it hides no cycle. `ToolPhase` reaches `AgentToolSearch` through `context.toolSearch` (existing; the getter throws when missing, `agent-context.ts:122-127`).

## Interface Boundary Mapping

| Interface / API / Query / Command / Method | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `AgentToolSearch.search(query: string, tools: Readonly<Record<string, BaseTool>>): string` | the agent's searchable tools | search answer | tool name keys | was `(query, toolNames)` |
| `AgentToolSearch.requestToolSchemas(tools: Readonly<Record<string, BaseTool>>, provider): Array<Record<string, unknown>>` | request tool set | definitions in the request | same | was `(toolNames, provider)` |
| `AgentToolSearch.argumentsMismatchHelp(toolName: string, tools: Readonly<Record<string, BaseTool>>): string \| null` | one tool's definition text | the schema line (`The argument schema of '<t>': <json>. Call it again through call_tool with arguments that match it.`), `null` when the tool cannot be described | tool name | new |
| `class ToolArgumentsError extends Error` | argument mismatch | type marker; message = today's text; does not set `name` | — | new, `tools/tool-arguments-error.ts` |
| `SearchToolsTool` context type `{ toolInstances: Record<string, BaseTool> }` | — | passes instances | — | was names via `Object.keys` |

- `ToolArgumentsError` adds a meaning the tool phase needs (not forwarding); `argumentsMismatchHelp` keeps the definition text with the owner of the search answer format (one JSON form for both).

## Interface Boundary Check

| Interface | Responsibility Is Singular? | Identity Shape Is Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `search` | Yes | Yes | Low | — |
| `requestToolSchemas` | Yes | Yes | Low | — |
| `argumentsMismatchHelp` | Yes | Yes | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Current / Proposed Name | Name Is Natural And Self-Descriptive? | Same Meaning And Name Everywhere, Per The Glossary? | Naming Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| argument mismatch error | `ToolArgumentsError` | Yes | Yes ("arguments" as in `call_tool`'s `arguments` and `ToolInvocation.arguments`) | Low | — |
| schema line method | `argumentsMismatchHelp` | Yes | Yes | Low | — |
| application tool category | `'Application'`, a constant in the server's `application-agent-tool.ts` (`ToolDefinition.category` is a plain string) | Yes | Yes (GLOSSARY "application") | Low | Not added to the library's `ToolCategory` enum: the library does not know application tools (Dependency Rules) |

## Existing Capability / Subsystem Reuse Check

| Need / Concern | Existing Capability Area / Subsystem | Decision | Why | If New, Why Existing Areas Are Not Right |
| --- | --- | --- | --- | --- |
| Carry a tool's definition per instance | `BaseTool.definition` | Reuse | Already the carrier for bound tools | — |
| Format definitions for a provider | `ToolSchemaProvider.formatDefinitions` | Reuse | Byte identity | — |
| Mark an argument mismatch | none | Create New (`ToolArgumentsError`) | No typed error exists (S-08) | — |

## Subsystem / Capability-Area Allocation

| Subsystem / Capability Area | Owns Which Concerns | Related Spine ID(s) | Governing Owner(s) Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-ts` tool search | resolver, search, request set, schema line | DS-001–004 | `AgentToolSearch` | Extend | — |
| `autobyteus-ts` agent loop | when to add the schema line; pass instances | DS-002, DS-003 | `ToolPhase`, `LlmPhase` | Extend | — |
| `autobyteus-ts` tools | `ToolArgumentsError`; `BaseTool` throws it | DS-002 | `BaseTool` | Extend | — |
| server native backend | application tool definition and error mapping | DS-001, DS-002 | `ApplicationAgentTool` | Extend | — |

## Draft File Responsibility Mapping

See Final mapping (no shared structure extracted).

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Definition → JSON `{name, description, parameters}` | stays inside `agent-tool-search.ts` (used by search and the schema line) | tool search | one form for both answers | Yes | Yes | a second formatter |

## Shared Structure Tightness Check

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Parallel / Overlapping Representation Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `ToolDefinition` of an application tool | Yes | Yes | Low: `ApplicationAgentTool`'s instance `getName/getDescription/getArgumentSchema` and its `definition` come from the same route fields at construction | Build the definition from the same values the instance methods return |

## Final File Responsibility Mapping

| File | Owning Subsystem / Capability Area | Owner / Boundary | Concrete Concern | Why This Is One File | Reuses Shared Structure? |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/src/agent/tool-search/agent-tool-search.ts` (Modify) | tool search | `AgentToolSearch` | resolver from instances; `search`, `requestToolSchemas` take instances; new `argumentsMismatchHelp` | Same owner and concern | `formatDefinitions` |
| `autobyteus-ts/src/agent/tool-search/search-tools-tool.ts` (Modify) | tool search | `SearchToolsTool` | pass `context.toolInstances` | — | — |
| `autobyteus-ts/src/agent/loop/llm-phase.ts` (Modify, ~l.147-150) | agent loop | `LlmPhase` | pass `context.toolInstances` | — | — |
| `autobyteus-ts/src/agent/loop/tool-phase.ts` (Modify, two catch sites) | agent loop | `ToolPhase` | append the schema line for `calledThrough === CALL_TOOL_NAME && error instanceof ToolArgumentsError` | — | — |
| `autobyteus-ts/src/tools/tool-arguments-error.ts` (Add) | tools | — | the error class | One concept | — |
| `autobyteus-ts/src/tools/base-tool.ts` (Modify, l.308-310) | tools | `BaseTool` | throw `ToolArgumentsError` (same message) | — | — |
| `autobyteus-ts/src/tools/index.ts` (Modify, if it lists the tool exports) | tools | — | export `ToolArgumentsError` | — | — |
| `autobyteus-server-ts/src/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.ts` (Modify) | server native backend | `ApplicationAgentTool` | set `definition`; map INVALID_INPUT to `ToolArgumentsError("Invalid arguments for tool '<t>': <cause message>")` | — | — |

## Applied Patterns (If Any)

None beyond the existing Registry (now a fallback lookup) and Adapter (`ApplicationAgentTool`).

## Target Subsystem / Folder / File Mapping

As in the final file mapping; no folder changes. `tool-arguments-error.ts` sits in `autobyteus-ts/src/tools/` next to `base-tool.ts`, its main thrower.

## Folder Boundary Check

| Path / Folder | Intended Structural Depth | Ownership Boundary Is Clear? | Mixed-Layer Or Over-Split Risk | Justification / Corrective Action |
| --- | --- | --- | --- | --- |
| `autobyteus-ts/src/tools/` | Off-Spine Concern | Yes | Low | Error belongs to the tool contract |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why The Example Matters |
| --- | --- | --- | --- |
| Resolver | `const definitionOf = (name, tools) => tools[name]?.definition ?? defaultToolRegistry.getToolDefinition(name)` used by `search`, `requestToolSchemas` and `argumentsMismatchHelp` | Registering application tools in `defaultToolRegistry` at run start (leaks across runs and applications; collisions) | DEC-001 |
| Mismatch detection | `if (invocation.calledThrough === CALL_TOOL_NAME && error instanceof ToolArgumentsError)` | `String(error).includes('Invalid arguments')` or `includes('declared input schema')` | Typed, not text matching |
| Application tool mapping | `catch (error) { if (error instanceof ApplicationAgentToolError && error.code === 'APPLICATION_TOOL_INVALID_INPUT') throw new ToolArgumentsError(\`Invalid arguments for tool '${name}': ${causeMessage}\`, { cause: error }); throw error; }` | Changing the gateway's message for every runtime | AC-007 |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate Compatibility Mechanism | Why It Was Considered | Rejection Decision | Clean-Cut Replacement / Removal Plan |
| --- | --- | --- | --- |
| Keep `search(query, toolNames)` alongside a new instance-based form | Callers and tests use names | Rejected | Both production callers and the tests change to pass instances |
| Registry-first lookup with instance fallback | Would keep R-02's case identical | Rejected | Instance-first answers "the tool the agent will call" and handles name collisions (AC-002) |

## Derived Layering (If Useful)

N/A.

## Change / Refactor Sequence

1. Start from the failing tests: AC-001 (per-run tool with own definition, not registered, searched by name and words, listed in no-match text), AC-002 (collision), AC-004 (null-listed request). P-01's setup.
2. `tool-arguments-error.ts`; `BaseTool` throws it (message unchanged; existing tests asserting the text stay green).
3. `AgentToolSearch`: private resolver; change `search`/`requestToolSchemas` signatures; add `argumentsMismatchHelp`; update `SearchToolsTool` and `LlmPhase` callers; update existing tool-search tests to pass instance maps (registered test tools created through the helper; their instances have no `definition`, so they exercise the registry fallback; add one case where instances come from `defaultToolRegistry.createTool` to exercise `definition`).
4. `ToolPhase`: the two catch sites (AC-003, both forms), with tests through the tool phase for: through `call_tool` + `ToolArgumentsError` (line added), listed tool (no line), other error (no line).
5. Server `ApplicationAgentTool`: definition + mapping; server unit test: composer-built application tool instance is found by a real `AgentToolSearch` and a gateway INVALID_INPUT becomes `ToolArgumentsError` with the AJV detail; existing application-tool suites unchanged (AC-007).
6. AC-006: byte-identity test: for registered tools in both list modes, `JSON.stringify(requestToolSchemas(...))` equals the base revision's `buildSchema` output for the same names.
7. Docs: §4.8 (definitions come from the agent's instances; the mismatch answer), server `agent_tools.md` (application tools carry their own definition; schema on mismatch).
8. Remove nothing else (`ToolSchemaProvider.buildSchema` stays, Removal plan).

## Key Tradeoffs

- Instance-first vs registry-first (rejection log): instance-first is correct for collisions and reconfiguration; cost R-02.
- Schema line for every searchable tool vs application tools only: one rule; slightly longer error answers for registered searchable tools' mismatches only.
- Mismatch detail for application tools exposed only on the native runtime: keeps other runtimes unchanged (constraint) at the price of different texts per runtime (they already differ).

## Risks

- R-01: a local model may still fail the larger workflow (AC-005 alternate).
- R-02: accepted.
- AJV `errorsText` can be long for many errors (`allErrors: true`); bounded by the schema size, and it is the model's own input; acceptable.

## Guidance For Implementation

- Reproduction to start from: P-01's setup as AC-001's test in `autobyteus-ts/tests/unit/agent/tool-search/agent-tool-search.test.ts` (a `BaseTool` subclass instance with `definition = new ToolDefinition('submit_profile', …)`, not registered; `search('submit_profile', {run_bash, submit_profile})` must return its definition). It answers "There are no searchable tools." on the base revision. Command: `corepack pnpm -C autobyteus-ts exec vitest run tests/unit/agent/tool-search` (pnpm is reached through corepack in this environment).
- Real-model check (API/E2E, AC-005): Lead Radar live script as in the investigation notes (needs a built node from this worktree and an extracted Lead Radar release; the autobyteus-36 designer named both); keep the proxy exchange. No owner keys.
- Do not commit in `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application` (on hold). Commit only own paths (`git add -- <paths>`; `git commit --only -m "… [<role>]: …" -- <paths>`) until autobyteus-56 lands.
