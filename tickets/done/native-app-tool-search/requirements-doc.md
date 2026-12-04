# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `native-app-tool-search` (Project Task `autobyteus-54`)
- Request / ticket: autobyteus-54, "Native AutoByteus runtime: let the agent discover its application's tools (search_tools finds per-run application tools and returns their schemas)". Prerequisite P-1 of autobyteus-36 (Lead Radar).
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), on behalf of Ryan (the user)
- Requirements owner: Solution Designer (`/software-engineering-team/solution-designer`)
- Date: 2026-12-04
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: this designer's conversation message of 2026-12-04 ("Requirements approved within the direction", SR-001)
- Exact approved requirements baseline / solution revision: this document at SR-001
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- **Problem:** On the native AutoByteus runtime, an agent of an application cannot learn its application's tools.
  - `search_tools` names them in its description, but a search for one answers "No searchable tool matches submit_profile".
  - When the model guesses the arguments and calls the tool through `call_tool`, the error says only "Application tool arguments do not satisfy the declared input schema." It gives neither what was wrong nor the schema.
  - So a real model never learns a tool's input shape. In API-27 (autobyteus-36), qwen3.6-35b-a3b gave up ("tools not available") and gemma-4-26b-a4b looped for 600 s.
- **Affected actors or systems:** every application whose agent runs on the native AutoByteus runtime, with any model: Nebius Token Factory (an OpenAI-compatible endpoint), other API-key models, local models. Today: Lead Radar (autobyteus-36); next: Proofline (autobyteus-50).
- **Desired outcome:** a native-runtime agent finds every tool it actually has through `search_tools`, including per-run application tools, gets each one's argument schema, and calls it through `call_tool`. When a call through `call_tool` has arguments that do not fit, the answer says what is wrong and gives the expected schema, so the model can correct itself.
- **Observable definition of success:** with a real tool-capable model on the native runtime, the agent finds an application tool through `search_tools` and an application tool call through `call_tool` succeeds (AC-005). Automated tests cover per-run tools that are not in the global tool registry.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | SCN-001 | `search_tools` searches only tools whose name is in the node's global tool registry. Application tools exist only for their run and are never registered there, so no search finds them. The "Searchable tools" list in the answer leaves them out, although the `search_tools` description names them. | `search_tools` finds every searchable tool the agent has, per-run tools included, and returns each one's full definition (description and argument schema), as it does for registered tools. | Registered tools (base, platform, MCP, collaboration tools) are found with the same definitions, ranking and answer text as today. Only tools the agent has are searchable. | Investigation notes: Source Log S-03, S-05, S-06; probe P-01 (Reproduced); API-27 logs (Reproduced by autobyteus-36). |
| BEH-002 | System | SCN-002 | A tool called through `call_tool` whose arguments do not fit fails with a message that has no schema. For an application tool it does not even say what was wrong. For a registered tool the problems are listed, but not the schema. | When a tool called through `call_tool` rejects its arguments as not fitting its argument schema, the answer names the problems and carries that tool's definition in the same form `search_tools` returns. | Errors of listed tools (their schema is in every request), errors other than argument mismatches, and the result of a successful call are unchanged. | Notes S-07, S-08; API-27 qwen/gemma exchanges. |
| BEH-003 | System | SCN-003 | With `listedToolNames: null` (the library default: every tool listed), a per-run tool that is not in the registry is left out of the request with the warning "Tool '…' not found in registry." | A per-run tool that carries its own definition is in the request like any other tool. | For registered tools, the request's tool definitions stay byte-identical to today, in both modes. | Notes S-04; probe P-01. |
| BEH-004 | Contract | SCN-001 | The Codex, Claude Agent SDK and Antigravity runtimes have their own tool search, and application tools reach them by another path. | Unchanged. | Everything on those runtimes, including the text of their application-tool errors. | Notes S-09; `autobyteus-server-ts/docs/modules/agent_tools.md` (tool search applies only to the native runtime). |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Ryan (the user) | Lead Radar works with Nebius and other API-key models, not only Codex (autobyteus-36 DEC-009) | A native-runtime application agent can find and call its tools | No owner keys (hack-day Nebius/Tavily) may be used for verification |
| Application author (Lead Radar, Proofline, …) | Declares agent tools in the application bundle | Its tools work on the native runtime without application changes | Lead Radar is not changed (Task constraint) |
| Native-runtime agent / its model | Completes its task with the run's tools | Learns each tool's schema and corrects a wrong call | Any OpenAI-compatible, Anthropic, Gemini or local model |
| autobyteus-36 Solution Designer | Resumes Lead Radar after this prerequisite | Is told the merged commit on origin/personal | Its worktree is on hold: no commits there |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | A native-runtime agent finds a searchable tool it has, including a per-run application tool, through `search_tools`, and gets its definition | SCN-001 |
| UC-002 | A native-runtime agent that called a tool through `call_tool` with arguments that do not fit gets the problems and the expected schema, then calls it again correctly | SCN-002 |
| UC-003 | A library user's agent with every tool listed (`listedToolNames: null`) sends per-run tools that carry their own definition in its requests | SCN-003 |

### Out Of Scope

- P-2 of autobyteus-36 (an application whose default slot cannot run is quarantined at import): its own Task.
- Any change to Lead Radar (autobyteus-36) or to another application.
- The Codex, Claude Agent SDK and Antigravity runtimes, and the application-tool gateway they share (its validation and its error text stay as they are).
- How `search_tools` ranks results, its result limit, the text of its description, and the set of listed tools.
- The system prompt: whether it should mention `search_tools`/`call_tool` (API-27 showed it does not). A model-guidance question for a separate Task if wanted.
- The "not found" answer of `call_tool` for a name the agent does not have (DEC-002).

### Non-Goals

- Completing a full Lead Radar search with a local model. That is autobyteus-36's AC-008 a, re-run there after this ticket. A local model's quality (gemma looped for other reasons too) is not this ticket's to fix.
- A Nebius run. No key may be used (DEC-004).

### Preserved Behavior Boundary

- BEH-001 to BEH-004, "Intentionally Preserved Behavior" column; REQ-005; AC-006, AC-007.
- Cross-cutting invariant: for every tool that is in the global registry today, every request of a native agent carries byte-identical tool definitions, so a provider's cached prefix stays valid (the tool-search feature's QR-002 of autobyteus-515).

### Prerequisites

None. This ticket is itself prerequisite P-1 of autobyteus-36.

| Prerequisite ID | Finding And Evidence | Blocks (REQ / AC IDs) | Sent To (agent) / Task Key | Status (written down / sent / delivered) |
| --- | --- | --- | --- | --- |
| N/A | N/A | N/A | N/A | N/A |

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite (Prerequisites above).
- A downstream reviewer comment does not amend this requirements basis. The Solution Designer must update the canonical requirements and obtain renewed user approval before a scope-changing proposal can govern design or implementation.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | On the native runtime, `search_tools` searches every searchable tool the agent has at that moment, per-run tools included, and describes each with the definition of the tool the agent will actually call. | BEH-001 | Must | The defect: the tools the agent has are searched by a node-wide lookup that does not know per-run tools. | N/A (deterministic code; probe P-01 shows the cause) | Task direction; DEC-001 |
| REQ-002 | A found per-run tool is returned like any other found tool: its name, description and full argument schema, in the same form and ranking. | BEH-001 | Must | The model needs the schema to call the tool. | N/A | Task direction |
| REQ-003 | When a tool called through `call_tool` rejects its arguments because they do not fit its argument schema, the tool result names the problems and carries the tool's definition in the form `search_tools` returns. This holds for application tools and for other searchable tools. | BEH-002 | Must | Lets a model that guessed correct itself in one step; API-27 shows models call before searching. | N/A | Task direction (suggested outcome); DEC-003 |
| REQ-004 | With every tool listed (`listedToolNames: null`), a per-run tool that carries its own definition is in every request like a registered tool. | BEH-003 | Should | The same lookup defect in the same owner; leaving it would keep two rules for "the definition of an agent's tool". | N/A | DEC-001 |
| REQ-005 | Preserved: for registered tools, search results, answer texts, request tool definitions (byte-identical) and errors stay as today; listed tools' errors are unchanged; other runtimes are unchanged; only tools the agent has are searchable. One intended difference: when an MCP server is reconfigured while an agent keeps its earlier tool instance, the search describes the instance the agent will call, not the newer registration (DEC-001, investigation R-02). | BEH-001–BEH-004 | Must | Task constraint: existing agents, global tools and other runtimes behave as before. | N/A | Task constraints; DEC-001 |
| REQ-006 | Evidence with a real tool-capable model on the native runtime: the agent finds an application tool with `search_tools` and an application tool call through `call_tool` succeeds. | BEH-001, BEH-002 | Must | Task "Done when"; stubs replace the model, the part that failed. | Measured available: the LM Studio host of this environment serves qwen/qwen3.6-35b-a3b and google/gemma-4-26b-a4b (notes S-11). | Task; DEC-004 |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | BEH-001 / SCN-001 | A native agent whose tools include a per-run tool `T` that is not in the global registry (an application tool) and is not listed | `search_tools` with `T`'s exact name, or with words from its name, description or argument names, returns `T` with its description and argument schema; the "Searchable tools" list of a no-match answer names `T` | A query naming a tool the agent does not have answers "No searchable tool matches …" as today | Unit tests on the tool search with a per-run tool not in the registry; server test with a real application tool instance |
| AC-002 | REQ-001 | BEH-001 / SCN-001 | A per-run tool has the same name as a different tool definition in the global registry | The search returns the definition of the tool the agent has, not the registry's | — | Unit test |
| AC-003 | REQ-003 | BEH-002 / SCN-002 | The model calls a searchable tool through `call_tool` with arguments that do not fit (missing required property, wrong type), for an application tool and for a registered searchable tool | The tool result names the problems and carries the tool's definition (`{name, description, parameters}`) | A call with fitting arguments runs the tool and returns its result as today; any other failure (execution error, unavailable application) has today's text with no schema | Unit and server tests through the agent's tool phase |
| AC-004 | REQ-004 | BEH-003 / SCN-003 | An agent with `listedToolNames: null` has a per-run tool that carries its own definition | Every request carries that tool's definition | — | Unit test |
| AC-005 | REQ-006 | BEH-001, BEH-002 / SCN-001, SCN-002 | A node built from this branch; an application agent (Lead Radar's live script, or an in-repository application) on the native runtime with qwen/qwen3.6-35b-a3b and with google/gemma-4-26b-a4b from the LM Studio host | For at least one of the two models, the model exchange shows `search_tools` returning the application tool's schema and an application tool call through `call_tool` that succeeds; for each model the log is kept | A model that still fails after receiving the schema is recorded with its exchange, as a model-quality observation, not a platform failure, unless the exchange shows a platform defect | Live run kept in the ticket's evidence, with the logging proxy's exchange (API/E2E) |
| AC-006 | REQ-005 | BEH-001, BEH-003 | Agents with only registered tools, in both list modes | The request tool definitions are byte-identical to the base revision; search answers and errors are unchanged | — | The existing tool-search tests pass unchanged; a byte-identity test on a registered tool set |
| AC-007 | REQ-005 | BEH-004 | Codex, Claude Agent SDK and Antigravity application runs | Unchanged behavior and error texts | — | Existing server suites for the application-tool gateway and those runtimes pass unchanged |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator / Governing Contract | Coherent Goal Or Governing Event | Supported Trigger / Entry Surface | Starting Condition | Product-Level Steps Or Event Sequence | Expected Outcome | Supported Alternate / Error Behavior | Scenario Validity | Independent Evidence / Decision Reference | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | System | An application's agent on the native runtime (e.g. Lead Radar's lead finder) | Complete the application's work with its declared tools | The user starts the application's work; the user has chosen a native-runtime model on the application's setup page | The agent's searchable tools include the application's tools | The model reads `search_tools`' description, searches a tool, gets its schema, calls it through `call_tool` | The application tool runs and the application receives its result | No match for a tool the agent does not have | Supported Normal Scenario | Lead Radar DEC-009 (Nebius path); server docs `agent_tools.md` say application tools are searchable | REQ-001, REQ-002, REQ-006; AC-001, AC-002, AC-005 |
| SCN-002 | System | Same agent | Recover from a wrong first call | The model calls an application tool through `call_tool` before or without searching, with arguments that do not fit | As SCN-001 | The tool rejects the arguments; the answer names the problems and gives the schema; the model calls again | The second call fits and the tool runs | A model that keeps failing is a model-quality outcome | Supported Normal Scenario | API-27 qwen exchange (called before searching) | REQ-003; AC-003, AC-005 |
| SCN-003 | Contract | A library user of `autobyteus-ts` (`AgentConfig.listedToolNames` = null, the documented default) | Every tool's definition is in every request | Agent creation with tool instances that carry their own definition | — | Each request carries all the agent's tools | The per-run tool is callable directly | — | Supported Explicit Edge Scenario (documented library default, `tool_schema_and_configuration.md` §4.8) | Docs §4.8 | REQ-004; AC-004 |

## UI, Interaction, And Experience Requirements

- Applicable: `No`
- All Product design fields: N/A — not applicable (backend runtime behavior; no UI change).

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-005; AC-006 | Performance / Compatibility | The request's tool set stays the same for the whole run and byte-identical for registered tools, so the provider's cached prefix stays valid | Native runtime, both list modes | Existing byte-identity tests plus AC-006 |
| QR-002 | REQ-003; AC-003 | Other (model context) | The mismatch answer carries only the one tool's definition, never the whole tool set | Calls through `call_tool` | Unit test asserts the content |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`
- Data or state that must be preserved: run history and memory traces keep recording the real tool and `called_through` as today.
- Loss, reset, rebuild, or regeneration that is acceptable: N/A
- Retention, privacy, compliance, volume, downtime, or operational constraints: none
- Unknowns requiring downstream investigation: none

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Model providers' function-calling (OpenAI-compatible incl. LM Studio and Nebius, Anthropic, Gemini) | Tool definitions formatted by the existing per-provider formatter | `ToolSchemaProvider` | None new |
| Application tool declarations (`@autobyteus/application-sdk-contracts`) | The JSON input schema the application declares is the authority for its arguments | Server application-agent-tools module | None new |
| LM Studio host of this environment | Serves two tool-capable models for AC-005 | Notes S-11 | Host availability at validation time |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `evidence/API-27-*.log`, `evidence/prerequisite-task-proposals.md` | Copies of autobyteus-36's evidence and proposal (its worktree will be removed) | REQ-001, REQ-003 | Final | Evidence only |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Nebius Token Factory reaches the native runtime as an OpenAI-compatible endpoint (`OpenAICompatibleEndpointLLM`), the same `OpenAICompatibleLLM` base and tool formatter as LM Studio | Lets a local LM Studio model stand in for Nebius in AC-005 | Read: no Nebius-specific provider exists in `autobyteus-ts` or the server (notes S-10) | Confirmed by reading |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Where does a searchable tool's definition come from: the global registry, or the agent's own tool set? (open in the Task) | Decides whether per-run tools can ever be found, and what a name collision returns | (a) register each application tool in the global registry; (b) the agent's own tool instance, the registry only when the instance has none | (a) cannot work: the registry is node-wide, application tools are per run and per application, two applications may declare the same name with different schemas, and registrations would leak across runs. (b) answers "the tools the running agent actually has" by construction; every per-run platform tool (send_message_to, discovery tools, get_project_task) already carries its definition on its instance, and registry-created tools carry the registry's own object, so their results do not change. Decided: (b). Also used for the request's tool definitions (REQ-004), so there is one rule. | Solution Designer | Decided |
| DEC-002 | What does the lookup return for a tool the agent does not have? (open in the Task) | Search must not reveal or offer tools outside the run | Today: search covers only the agent's tools; `call_tool` with an unknown name answers "Tool '…' not found or configured for agent" | Keep both. Only the agent's tools are searchable; this ticket only makes the per-run ones among them findable. | Solution Designer | Decided |
| DEC-003 | Which mismatches carry the schema, and how much? | The suggested outcome asks for it; context size | Options: all tool errors; argument mismatches of tools called through `call_tool`; also listed tools | Only argument mismatches of tools called through `call_tool`: their schema is not in the request, so only there is it missing. Listed tools already have it in every request. Only that one tool's definition (QR-002). Applies to every searchable tool, not only application tools, for one consistent rule. On the native runtime, an application tool's answer also names the validation problems; the shared gateway's own message stays, so other runtimes are unchanged (AC-007). | Solution Designer | Decided |
| DEC-004 | Evidence for "a real tool-capable model" without keys | The Nebius path cannot be run: owner keys are forbidden (autobyteus-36) | LM Studio models on this environment (qwen, gemma); Nebius with a key | Use the LM Studio models: Nebius uses the same OpenAI-compatible request and tool-format path (ASM-001), and the fix is provider-independent. Untested scope: a Nebius model's own tool-use quality; the Nebius run remains autobyteus-36's DEC-018 when Ryan assigns a key. Low and bounded risk. | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001, AC-002 | SCN-001 | API-27 logs |
| REQ-002 | UC-001 | BEH-001 | AC-001 | SCN-001 | — |
| REQ-003 | UC-002 | BEH-002 | AC-003 | SCN-002 | API-27 logs |
| REQ-004 | UC-003 | BEH-003 | AC-004 | SCN-003 | — |
| REQ-005 | UC-001–UC-003 | BEH-001–BEH-004 | AC-006, AC-007 | SCN-001–SCN-003 | — |
| REQ-006 | UC-001, UC-002 | BEH-001, BEH-002 | AC-005 | SCN-001, SCN-002 | — |

## Architecture Phase Input

- Approved scenario IDs and product-level behavior paths architecture must map: SCN-001, SCN-002, SCN-003.
- Product and system constraints architecture must preserve: QR-001 (byte-identical requests for registered tools); other runtimes unchanged; Lead Radar unchanged.
- Decisions intentionally deferred to architecture design: how an application tool instance carries its definition; how a tool signals "arguments do not fit" so the tool phase can add the schema only then; where the definition lookup lives.
- Technical facts architecture should verify: the per-run platform tools all set `tool.definition`; `ApplicationAgentTool` bypasses `BaseTool` argument validation and validates in the shared gateway; the place where the tool phase formats tool errors.
- Known feasibility or integration risks: none beyond the LM Studio host's availability.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded (the user's, or yours within the direction with the user informed): `Yes`
- Exact requirements and supplement approval basis recorded: `Yes` (SR-001)
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
