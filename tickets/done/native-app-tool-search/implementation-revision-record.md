# Implementation Revision Record

Package `native-app-tool-search` (Project Task `autobyteus-54`). Worktree `/home/autobyteus/workspace/autobyteus-54`, branch `autobyteus-54-native-app-tool-search`. The current code and `implementation-handoff.md` remain authoritative; this record locates the delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff-solution-design.md` (design `Ready`, Medium / Low, direct route) | N/A | `Initial Baseline` | `SR-001`; `ARCH-REV-*` N/A; `CRR-*` N/A; `API-REV-*` N/A; `DR-*` N/A | Implemented as designed; classification confirmed; ready for direct API/E2E |

## Revision Entries

### IR-001 — Native tool search describes the agent's own tools; schema on a `call_tool` mismatch

- Triggering role, report path, and round: Solution Designer, `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/handoff-solution-design.md`, initial round
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: production commit `2a07accdb8`; test-only commits `628fbd2e53`, `83f00682e7`, `59190665fe`; this record, the handoff and the evidence are in the commit after them. Task size `Medium`, architectural risk `Low`, confirmed.
- Related solution revision IDs: `SR-001`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: the first implementation of the approved design (requirements SR-001, `design-spec.md`).
- Approved behavior or requirement IDs affected: BEH-001, BEH-002, BEH-003 (implemented); BEH-004 (preserved); REQ-001–REQ-005; AC-001–AC-004, AC-006, AC-007 (AC-005 is API/E2E's); QR-001, QR-002; SCN-001–SCN-003.
- Implementation delta:
  - `AgentToolSearch`: a private resolver over the agent's tool instances (`tools[name]?.definition`, else the registry's definition of that name, else warn and skip) replaces the two name-only registry lookups; `search(query, tools)` and `requestToolSchemas(tools, provider)` take the instances; new `argumentsMismatchHelp(toolName, tools)` returns the schema line (`null` when the agent does not have the tool).
  - `SearchToolsTool` and `LlmPhase` pass `context.toolInstances` (their only two callers).
  - New `ToolArgumentsError` (`autobyteus-ts/src/tools/tool-arguments-error.ts`, exported from `tools/index.ts`), thrown by `BaseTool.prepareArguments` with the unchanged message.
  - `ToolPhase.withArgumentsHelp`, used at the prepare and the execute catch sites: for `calledThrough === 'call_tool'` and a `ToolArgumentsError`, appends `argumentsMismatchHelp` to the result's error text.
  - Server `ApplicationAgentTool`: sets its own `ToolDefinition` (category `"Application"`, origin `LOCAL`, `customFactory: () => this`); maps the gateway's `APPLICATION_TOOL_INVALID_INPUT` to `ToolArgumentsError("Invalid arguments for tool '<t>': <cause message>")`. The shared gateway and validator are untouched.
  - Tests: new AC-001/002/004/006 and mismatch-help blocks and the instance-map signatures in `agent-tool-search.test.ts`; new `tool-phase-arguments-mismatch.test.ts`; `base-tool.test.ts` case; server `application-agent-tool.test.ts` (definition, composer-built tool found by a real `AgentToolSearch`, mapping, through the real `ToolPhase`; one existing assertion moved from `code` to `cause.code`); helpers `instancesOf`, `perRunTool`.
  - Docs: `autobyteus-ts/docs/tool_schema_and_configuration.md` §4.4 and §4.8; `autobyteus-server-ts/docs/modules/agent_tools.md`.
- Changed files or areas: see `implementation-handoff.md`, "Key Files Or Areas".
- Local validation and result: red on the base (IMP-01: `There are no searchable tools.`, `Tests  28 failed | 30 passed (58)`); targeted and whole library suites, server application-tool and runtime suites, both typechecks, the native tool-search server E2E, the secrets and licensing gates, base-versus-HEAD request-byte identity and nine mutation checks (one gap found and closed). Eight whole-suite failures are not this change's (five fail on the base, three pass alone, one timeout passes alone). Results and evidence files: the handoff's Checks Run table, IMP-01–IMP-18.
- Next recipient or routing: `api_e2e_engineer` (direct route; the recipient is taken from `get_handoff_rules`).
- Remaining limitations or risks: AC-005 (real model) not run; R-01 (a local model's workflow quality); R-02 (accepted MCP reconfiguration difference); the warning for a tool with neither definition now also appears on every search and mismatch answer.
