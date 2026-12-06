# Requirements Document — autobyteus-741

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `tool-list-vanished-tools`
- Request / ticket: autobyteus-741, "A running agent was told its configured tools (droplet_ssh_*) are 'No longer available' although its definition still lists them"
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer (`solution_designer_8dc321539e5e490ea700d6e7f58d14ff`)
- Date: 2026-12-06
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the Solution Designer's report to the user in this conversation on 2026-12-06 (the findings, the decisions DEC-001…DEC-004 and the route), sent with the handoff
- Exact approved requirements baseline / solution revision: this document at SR-001
- Behavior-defining supplements and their approved versions: None

## Problem And Desired Outcome

- Problem: after an app restart, a restored run activates its tools before the app has registered the tools of configured MCP servers. The run then lacks those tools for the rest of its life, and with its next input it is told they are "No longer available", although its definition still lists them. Nothing ever gives them back or announces their return. The same happens, without a notice, to any run that starts while configured MCP tools are being registered or re-registered.
- Affected actors or systems: every running agent (all runtimes) whose definition lists a tool of a configured MCP server; the person who works with that agent.
- Desired outcome: a running agent has every configured tool its definition lists as soon as the tool is available, is told when such a tool comes (back), and is never told a tool is gone while the app is still registering configured tools.
- Observable definition of success: after a restart, a restored agent whose definition lists `droplet_ssh_*` can call them once the MCP server is registered, and gets no "No longer available" notice for them; an agent that lacked them hears "Now available" when they arrive.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | SCN-001 | A run restored before configured MCP tools are registered lacks them permanently | It gets them as soon as they are registered | Restart resume does not wait for MCP registration | E-01, E-04, E-09, E-10 |
| BEH-002 | System | SCN-001, SCN-002 | Its next input announces "No longer available" for tools that are only not registered yet, and the record forgets them | No removal is announced or recorded while configured tools are being registered; the outcome is decided once they are | A removal confirmed after registration is announced as today | E-02, E-03, E-13 |
| BEH-003 | System | SCN-002, SCN-003 | Tools registered (or re-registered) after a run activated never reach it | Every running agent's tools are resolved again when configured MCP tools change; an agent that gains tools hears "Now available" | Notice wording and delivery (busy now / idle with next input / reopen at turn start) as autobyteus-324 | E-07, E-11, E-14 |
| BEH-004 | User | SCN-004 | A definition change gives running agents the new tools with a notice | Unchanged | All of it | autobyteus-324 |
| BEH-005 | System | SCN-005 | A configured MCP server disabled or deleted: its tools stay listed for running agents until a definition change | Running agents lose them and are told, as soon as the removal happens | — | E-07, E-11 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| A person working with a running agent | The agent can use the tools its definition lists | The agent has them and is told the truth about them | Without restarting the run |
| Running agent | Plan with the tools it can call | Its list and its notices match what it can call | A notice is one platform message per input (autobyteus-585) |
| App at startup | Resume runs quickly after an update | Resume does not wait for MCP servers | MCP registration stays in the background |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | A run restored at startup gets the configured MCP tools its definition lists once they are registered, without a false removal notice | SCN-001 |
| UC-002 | A running agent gets the configured MCP tools that become available after it started (startup registration, the user's re-discovery of a server, a server enabled, imported or its secrets moved), and hears "Now available" when its list grows | SCN-002, SCN-003 |
| UC-003 | A running agent loses, and is told about, the tools of a configured MCP server the user disabled or deleted | SCN-005 |
| UC-004 | Definition changes keep working as today | SCN-004 |

### Out Of Scope

- The browser-tool notices seen on 11-10, 11-21, 12-03 and 12-04 (another cause, not established): FU-001.
- A call to a configured MCP tool that fails during a re-registration window: FU-003.
- Making MCP registration faster or parallel, or changing its timeouts.
- Changing restart resume or the running-run restorer.
- The founder's running runs, MCP configuration and personal settings (not touched); no release; no rule-file change.

### Non-Goals

- Announcing the correction for runs already affected before the fix ships: the founder's affected run gets the tools back and hears "Now available" only once it runs on a build with the fix and a pass reaches it (any configured-MCP change or definition change, or its restore after the next restart).
- A notice about a configured MCP server's tools whose names did not change (for example a schema change on re-discovery).

### Preserved Behavior Boundary

- BEH-004 fully; REQ-006; the notice texts and delivery rules of autobyteus-324 (AC-007).
- A restored run whose record differs for a confirmed reason still hears it with its first input after the configured tools settle.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | When the tools of configured MCP servers change (registered, re-registered or removed), every running agent, on every runtime (Claude, Codex, Grok and DeepSeek harness through ACP, Antigravity, AutoByteus native), gets the tools its definition lists that are available now: at once where its runtime takes a new list at once, otherwise at its next turn start. | BEH-001, BEH-003, BEH-005 | Must | Today nothing reaches a running agent after its activation (E-11, E-14) | N/A | Task TO DO (3); DEC-001 |
| REQ-002 | A run restored at startup gets the configured MCP tools its definition lists as soon as the startup registration has registered them, without waiting for an input or a definition change. | BEH-001 | Must | The founder's case | `evidence/repro-741.test.ts` shows `replaceForRun` resolves them once registered | Task TO DO (3) |
| REQ-003 | While configured MCP tools are not settled (from server start until the startup registration has finished, and during any operation that replaces a configured server's tools), the platform does not announce a tool as removed and does not record it as removed in the run's seen record. Once settled, the difference is announced as usual. | BEH-002 | Must | "Must not announce or apply a removal it cannot confirm" | N/A | Task TO DO (3); DEC-002, DEC-003 |
| REQ-004 | When a running agent's tool list grows because configured tools became available, it is told "Now available: …" as today's tool-list notice does; when it ends up with the same names it was last told about, it is told nothing. | BEH-003 | Must | "Announce the return of tools"; a restored run that never really lost them hears nothing | N/A | Task TO DO (3) |
| REQ-005 | When the user disables or deletes a configured MCP server, running agents whose definitions list its tools lose them and are told "No longer available" (a confirmed removal). | BEH-005 | Should | Same mechanism; the notice must stay true in both directions | N/A | DEC-004 |
| REQ-006 | A pass in which neither the definition nor the available tools changed changes nothing for the run: no new tool list given to its runtime, no notice. | BEH-004 | Must | Preserves autobyteus-324's "a save without tool changes yields nothing" | N/A | autobyteus-324 |
| REQ-007 | Restart resume and the running-run restorer do not wait for configured MCP registration. | BEH-001 | Must | Registration is sequential and each server may take up to the MCP timeouts (E-06) | N/A | DEC-001 |
| REQ-008 | Each fix is proven by a test that fails on the base commit and passes with the fix (red first), per TESTING.md, and by the suites TESTING.md requires for a change to "the tools a run gets". | all | Must | Task TO DO (4) | N/A | Task TO DO (4) |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | BEH-001, SCN-001 | A run whose definition lists a configured MCP tool is activated (restored) before the tool is registered; the tool is then registered by the startup load | The run's tool list (Agent Tools session `enabledTools` for Claude/Codex/ACP/AGY; tool instances for native) includes the tool after the load ends, without an input or a definition change | — | Server unit/integration tests per runtime family, red on the base |
| AC-002 | REQ-001 | BEH-003, SCN-003 | A running agent; the user re-discovers a configured server whose tools the definition lists | After the re-discovery, the agent has the tools (again) | A server that fails to connect: its tools are gone and, once settled, announced as removed | Integration test through `McpConfigService.discoverAndRegisterToolsForServer` with a fake registrar |
| AC-003 | REQ-003 | BEH-002, SCN-001 | A restored run whose record lists a configured tool that is not registered yet; its first input arrives before the startup load ends | No "No longer available" for that tool in the notice; the seen record still lists it | A removal caused by a definition change during the same window is announced once settled | `ToolListUpdateService` integration test, red on the base |
| AC-004 | REQ-003, REQ-004 | BEH-002, SCN-001 | Same run; the load ends and registers the tool | No notice about the tool (the run has the names it was last told about) | If the server failed to register: once settled, "No longer available: …" is announced and recorded | Integration test |
| AC-005 | REQ-004 | BEH-003, SCN-002 | A new run created before the startup load ends, lacking the tool | When the load ends it gets the tool and hears "Now available: …" (busy: now; idle: with its next input; Codex/ACP: with the turn start that reopens it) | — | Integration test |
| AC-006 | REQ-005 | BEH-005, SCN-005 | A running agent; the user disables or deletes a configured server whose tools it lists | It loses the tools and hears "No longer available: …" | — | Integration test through `McpConfigService` |
| AC-007 | REQ-006 | BEH-004, SCN-004 | A definition saved without tool changes; or a configured-tool change that does not affect a run | No new tool list given to the runtime (no `tools/list_changed` to its Agent Tools session; a native agent keeps the same tool instances), no notice; definition changes behave as before | — | Existing autobyteus-324 tests stay green; a unit test for the no-op |
| AC-008 | REQ-007 | SCN-001 | Server start with running runs and a slow MCP server | Runs are resumed/restored as before, not after the registration | — | Code-level: startup order unchanged; reviewed |
| AC-009 | REQ-008 | all | — | The new tests fail on `262545ca43` and pass on the fix; the server unit suite, `test:integration` and the server E2E suite pass, plus the search of gated suites TESTING.md names | — | Implementation and API/E2E reports |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator / Governing Contract | Coherent Goal Or Governing Event | Supported Trigger / Entry Surface | Starting Condition | Product-Level Steps Or Event Sequence | Expected Outcome | Supported Alternate / Error Behavior | Scenario Validity | Independent Evidence / Decision Reference | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | System | App update or restart | Bring running runs back after a restart | Update restart (autobyteus-285), running-run restore (autobyteus-638) | Runs whose definitions list configured MCP tools were running | Restart → runs come back → configured MCP tools get registered in the background → the run's next input | Runs have the tools once registered; no false removal notice | A server that fails: confirmed removal announced after settling | Supported Normal Scenario | E-01…E-04, E-16 (seven occurrences) | REQ-001…REQ-004, REQ-007; AC-001, AC-003, AC-004, AC-008 |
| SCN-002 | System | App start | A run started (by a person or a delegation) while configured tools are being registered | New run in the first seconds/minutes after start | Startup registration in progress | Run starts without them → registration ends | It gets them and hears "Now available" | — | Supported Normal Scenario | E-04, E-05 | REQ-001, REQ-004; AC-005 |
| SCN-003 | User | Person on the Tools page / MCP form | Refresh a server's tools | Re-discovery (`discoverAndRegisterToolsForServer`), enable + discover, import, move secrets to the vault | Running agents use the server's tools | Unregister → rediscover → register | Running agents have the tools after it | Server fails: removal announced once settled | Supported Normal Scenario | PM evidence 1 (11:04:24 re-discovery on 12-06); E-07 | REQ-001, REQ-003; AC-002 |
| SCN-004 | User | Person editing an agent definition | Change an agent's tools | Definition save / package reload | Running agents of that definition | As autobyteus-324 | Unchanged | — | Supported Normal Scenario | autobyteus-324 | REQ-006; AC-007 |
| SCN-005 | User | Person in Settings → MCP | Disable or delete a server | Save as disabled / delete | Running agents list its tools | Tools unregistered | Agents lose them and are told | — | Supported Normal Scenario | E-07 | REQ-005; AC-006 |
| SCN-006 | System | — | A run's input arriving exactly while the user re-discovers a server | — | — | — | Covered by REQ-003 without extra machinery (the same "not settled" state) | — | Technically Possible but Unsupported/Contrived as a workflow of its own; no extra design for it | Principle 6 (two supported actions do not make a concurrent workflow) | — |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. N/A — not applicable for all Product design fields. The notice texts are the existing tool-list notice texts.

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-006, AC-007 | Performance | A pass that changes nothing sends no `tools/list_changed`, and a native agent keeps its existing tool instances | Every runtime | Unit tests |
| QR-002 | REQ-007, AC-008 | Reliability | Startup order of restart resume is unchanged | Studio server | Review |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No` (the seen record's shape and readers are unchanged; only the moment it is written changes).
- Data or state that must be preserved: existing seen records.
- Loss acceptable: none.
- Unknowns: none.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| MCP SDK request timeout | Bounds how long configured tools stay "not settled" per server | E-06 | RSK-001 |
| Runtimes' tool re-listing (autobyteus-324) | Claude/AGY take a new list at once; Codex/ACP at the next turn start | autobyteus-324 design | None new |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `evidence/repro-741.test.ts` | Reproduction | AC-001, AC-002 | Current | Evidence only |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The Studio is the only host that registers configured MCP tools; the standalone application host registers none | Decides which host starts "not settled" | Read: `start-standalone-application-host.ts` has no MCP loader; design records it | Confirmed (Read) |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Fix by waiting for MCP registration before restoring runs, or by re-resolving running agents when configured tools change? | Decides whether startup slows and whether other windows are fixed | (a) wait: resume may wait minutes (sequential, 60 s timeouts, E-06) and re-discovery/enable/import stay broken; (b) re-resolve on change: fixes every window, startup unchanged | (b): it fixes the cause (nothing ever re-resolves) in one place and keeps resume fast | Solution Designer | Decided |
| DEC-002 | When is a removal "confirmed"? | REQ-003 | Configured tools are settled when the startup load has finished and no replace operation is in progress; a removal seen then is real (definition no longer lists it, or the server failed, was disabled or deleted) | Hold any notice with a removal while not settled; deliver after settling. A slow server delays such notices by at most its timeouts (RSK-001), which is acceptable for a notice | Solution Designer | Decided |
| DEC-003 | "Not apply a removal it cannot confirm": must the runtime keep a tool that is not registered? | A tool that is not registered cannot be called in any case | Keeping it listed would offer a tool that fails; the runtime's list follows what is callable, and REQ-001/REQ-002 bring it back as soon as it is registered | "Apply" is read as: not recorded and not announced; the runtime's list shows what is callable and is completed automatically. The founder's concern (tools lost until restart) is fixed by REQ-001/REQ-002 | Solution Designer | Decided |
| DEC-004 | Include disabled/deleted servers (REQ-005)? | Same mechanism, opposite direction | Without it, a disabled server's tools stay listed and fail when called | Include: the notice must stay true in both directions; no extra machinery | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002, UC-003 | BEH-001, BEH-003, BEH-005 | AC-001, AC-002 | SCN-001, SCN-002, SCN-003 | repro-741 |
| REQ-002 | UC-001 | BEH-001 | AC-001 | SCN-001 | repro-741 |
| REQ-003 | UC-001, UC-002 | BEH-002 | AC-003, AC-004 | SCN-001, SCN-003 | — |
| REQ-004 | UC-002 | BEH-003 | AC-004, AC-005 | SCN-002 | — |
| REQ-005 | UC-003 | BEH-005 | AC-006 | SCN-005 | — |
| REQ-006 | UC-004 | BEH-004 | AC-007 | SCN-004 | — |
| REQ-007 | UC-001 | BEH-001 | AC-008 | SCN-001 | — |
| REQ-008 | all | all | AC-009 | all | — |

## Architecture Phase Input

- Approved scenario IDs: SCN-001 … SCN-005.
- Constraints: startup order unchanged; no change to stored data shapes; definition-change behavior preserved.
- Decisions deferred to architecture: the owner and shape of the "configured tools changed / settled" signal; where "did the resolved tools change" is decided.
- Technical facts to verify: done (investigation notes, Architecture Investigation Findings).
- Known risks: RSK-001, RSK-002.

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
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; user informed)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
