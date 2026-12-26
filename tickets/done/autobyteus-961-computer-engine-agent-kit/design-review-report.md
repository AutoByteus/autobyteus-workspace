# Design Review Report

**Decision: `Pass`, 9.95/10 overall (lowest category 9.5).** The design is ready for implementation. AR-004 is resolved. AR-005 is gone, because the user withdrew its use case (SR-006). One `Low` is left: AR-006, a line in the requirements that was not updated.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001; UC-011 of SR-004 withdrawn in SR-006)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-006)
- Supplemental Task Artifacts Reviewed: `contract-prototype/` (all files), `follow-ups.md`, `solution-handoff.md`; `docs/design-cases.md` cases 79 and 80
- Relevant Solution Revision IDs: `SR-001`, `SR-003`, `SR-004`, `SR-005`, `SR-006`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: SR-005, the answer to ARCH-REV-002, and SR-006, which followed before this round was reported
- Prior Review Round Reviewed: 2
- Latest Authoritative Round: 3
- Current-State Evidence Basis: code at `a7fef927d4` (`origin/personal`), read at the cited lines; autobyteus-extensions `origin/main` `ae4dba9`; autobyteus-agents `origin/main` `021fc75`; an import graph of `autobyteus-server-ts/src` built for this review. For rounds 2 and 3 I ran `scripts/module-cycles/check.mjs` on throwaway clones; in round 3 with exactly the move and the imports the design plans. No type check or tests were run on them. I read the Solution Designer's 21-call comparison and its new disk-full case, but did not run them.

Paths below are under `autobyteus-server-ts/` unless they say otherwise.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a frozen contract grows, ownership moves between repositories, applications' access changes, the release has an order
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. Design approval is `Not required`; an architecture review pass counts

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: the five tools and their skill come with the Computer Engine by one tick; managing computers stays in AutoByteus; answers, limits and codes stay; an application's agent gets this extension's kit and no other's
- Relevant existing behavior and evidence confirmed: yes, see the statements below
- Scope guardrail confirmed: yes. In scope UC-001, 002, 003, 005, 010; UC-011 withdrawn by the user; preserved UC-002, 004, 006 to 009
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none. One line names the earlier baseline (AR-006); `requirements-doc.md:13` has the right one
- Use cases missing from the design: none. UC-004 now walks all three forms of an application's agent, and a definition that changes during the run
- Statements about existing code, opened: the gateway refuses an application's run (`src/extensions/agent-kits/extension-tool-gateway.ts`); the MCP catalog and the native composer's two branches (`src/agent-tools/mcp/agent-tool-mcp-catalog.ts:171-177`, `application-agent-tool-composer.ts`); the application's reader drops `extensionIds` (`src/agent-definition/providers/application-owned-agent-source.ts`); names in the web and journal are their own strings; `ExtensionCalls` holds no lock (`extension-calls.ts`). All true. New in SR-003 and also true: `profileKindOf` is the existing rule for a run's kind; the table of `SkillService`'s callers is complete (searched); an extension's skill never grants an integration; `IntegrationAccessRule.allowsCall` looks only at the agent's own skills

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-002 | Refactored | Pass | Pass | Pass | Confirmed | None |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-004 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-005 | New | Pass | Pass | Pass | Confirmed | None |
| UC-006, UC-007, UC-008 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-010 | Changed | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Internally Complete? | Consistent? | Status And Approval Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `contract-prototype/extension.json` | Pass | Pass | Pass | Pass | Pass | None |
| `contract-prototype/server/index.mjs` | Pass | Pass | Pass | Pass | Pass | None |
| `contract-prototype/skills/…/SKILL.md` | Pass | Pass | Pass (a draft, REQ-006 says what is to be proven) | Pass | Pass | None |
| `core-prototype.patch`, `proto-961.test.ts.txt` | Pass | Pass | Pass | Pass | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | None |
| `docs/design-cases.md`, cases 79 and 80 | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Refactor with a small feature | None |
| Root-cause classification is explicit and evidence-backed | Pass | Boundary or ownership issue: AutoByteus holds texts and limits of one extension | None |
| Refactor decision is explicit | Pass | It is the ticket | None |
| Refactor decision is supported | Pass | Change inventory; design case 78 | None |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader? | Identities And Lifecycle Explicit? | Flows Walked, With Examples? | Checked Against Existing Data And Dependencies? | Layers Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ctx.computers`, the five calls and their inputs | Pass | Pass (`run.id`; ID or name, never one ambiguous text) | Pass | Pass | Pass | Pass |
| The five answers | Pass: every field written out; compared with `computer-calls.ts` and `computer-views.ts`, equal | Pass | Pass | Pass | Pass: the host types them as `unknown`, so it neither imports nor repeats them | Pass |
| Errors of `ctx.computers` | Pass: every error has a `code` | Pass | Pass: a full disk is walked | Pass: `computers.md:133` | Pass: only the adapter sets `COMPUTER_TOOL_FAILED` | Pass |
| Tool answer | Pass | Pass | Pass | Pass: the JSON is needed in the text (`extension-agent-tool.ts`, `failureTextOf`) | Pass | Pass |
| Tool names, quoted limits | Pass | Pass | Pass | Pass | Pass | Pass |

The 1 MiB limit for an answer holds in real use. Both outputs full at 64 KiB, counted twice (text and `structuredContent`), make 0.25 MiB of plain text, 0.49 of JSON, 0.48 of colored output and 0.61 of random bytes.

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Proportionate? | Migration Safety? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Computers, Shared folders, the engine's stamp and machine | Not Affected | Pass | Pass | N/A | Pass | No file that writes them changes its form |
| `toolNames`, `extensionIds`, personal settings | Directly usable | Pass | Pass | N/A | Pass | Unknown names are skipped |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner? | Naming? | One Owner Per Node, In Call Order? | Off-Spine Stays Off? | Secondary Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Return-Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Risk Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ctx.computers` → `ComputerManager` | Pass | Pass | Pass | Pass | Given to the role only; the extension passes the run on and cannot widen its rights |
| `ExtensionToolGateway` | Pass | Pass | Pass | Pass | Both tool routes use it |
| `ExtensionAgentKits` | Pass | Pass | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tools and skill of an extension; a role-only `ctx` field | Pass | Pass | N/A | Pass | Contract 8; the form of `ownNodes` |
| JSON text as a list or object | Pass | Pass | N/A | Pass | `valueOrJsonText`; the native path already does it in `BaseTool`, so the gateway mainly serves MCP |
| Rules for an application's run | Pass | Pass | N/A | Pass | They stay in `ComputerManager` |
| Whether a run is an application's | Pass | Pass | N/A | Pass | The existing `profileKindOf`; moved beside the config it reads |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes |
| --- | --- | --- | --- | --- |
| Which extensions serve applications | `ExtensionAgentKits` | One owner | Pass | - |
| Whether this agent is an application's | The run, for tools and skills | One owner | Pass | - |
| Code of an error that is no refusal | The adapter | One owner | Pass | - |
| Range of `timeoutSeconds`, non-empty `argv` | Declaration; `src/computers/computer-manager.ts:138-145` | Separate owners | Pass | - |
| May the run have the tool / which computers | Gateway; `ComputerManager` | Separate owners | Pass | - |
| Tool texts; names; quoted limits | The extension; the role's contract; `COMPUTER_LIMITS` | One owner each | Pass | - |

## Dependency Graph Verdict

Module graph of the current code: carried from `ARCH-REV-001` (the base is unchanged): 2526 files, type-only imports included, commit `a7fef927d4`. `extensions → computers` has no edge, `computers → extensions` has 4, and no edge of SR-002 closes a cycle.

The imports of `profileKindOf`, run through the project's check (`check.mjs --base`):

| `profileKindOf` in | Exit | New folder pairs that import each other |
| --- | --- | --- |
| `agent-execution/runtime/` (SR-003) | 1 | `agent-execution/backends ↔ agent-execution/runtime`; `agent-execution/runtime ↔ agent-tools/mcp` |
| `agent-execution/domain/agent-run-config.ts` (SR-005 and SR-006: the move, the five other importers changed, the imports in the catalog, the notices and the backends, and `ComputersContext` in `computer-composition.ts`) | 0 | None. Two of today's pairs go: `agent-execution/domain ↔ agent-execution/runtime` and `agent-execution/runtime ↔ services/published-artifacts`. No cyclic group gains a member |

The planned graph is explicit: `Pass`. The forbidden edges are listed: `extensions → computers`, `skills → agent-execution`, and the new importers to `agent-run-execution-profile.ts`.

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | The table above, second row | - | Pass |
| An edge pointing back against a spine | No | - | - | Pass |
| A lower-level module depending on a feature | No | - | - | Pass |
| A boundary bypass | No | - | - | Pass |
| A hidden dependency | No; one is removed (`computer-process-binding.ts`) | - | - | Pass |
| An unused or missing edge | No | - | - | Pass |

Claims about imports: `Pass`. "Exit 0, no new folder pair, two old ones gone" is what my own run shows.

## Interface Boundary Verdict

| Interface | Subject Clear? | Responsibility Singular? | Identity Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `ctx.computers.*` | Pass | Pass | Pass | Low | Pass |
| `toolsFor` / `skillFoldersFor` with a required `run` | Pass | Pass | Pass | Low | Pass |
| `servesApplications(extensionId)` | Pass | Pass | Pass | Low | Pass |
| `SkillService` lookups with a required `run`; `resolveOwnSkillBindings` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. The adapter turns a run's id into the manager's caller and stands between a frozen contract and internal types.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear? | Decision Sound? | Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `extensions/`, `computers/`, `compositions/`, the extension's package | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Evaluated? | Shared File Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ComputersContext` | Pass | Pass | Pass | Pass | Answers are `unknown` in the host |
| Roles that serve applications | Pass | Pass | Pass | Pass | One list, in `extension-agent-kit.ts` |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | Redundancy Removed? | Overlap Controlled? | Core Vs Variant Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ExtensionAgentKit.servesApplications` | Pass | Pass | Pass | N/A | Pass | `NO_EXTENSION_AGENT_KITS` has the new method in the inventory |

Derived consumers listed: `Pass`. Words keep one meaning: `Pass`; `general` and `application` are the words the code already uses for a run's kind.

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Files of the change inventory | Pass | Pass | N/A | Pass | `build-studio-server.ts` has exactly 500 lines; the design says so |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Clear? | Folder Matches? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Section "Tools" in the engine's one server module | Pass | Pass | Low | Pass | The rule of autobyteus-extensions' `DESIGN.md` |

## Removal / Decommission Completeness Verdict

| Item / Area | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/agent-tools/computers/`, MCP provider, loader entry, process binding | Pass | Pass | Pass | Pass | The graph shows no other importer |
| Tests that use the removed tools | Pass | Pass | Pass | Pass | The three files are named |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path Exists? | Clean-Cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Tools for engine 1.0.0 | No | Pass | Pass | UC-005 and DEC-003 say what the user sees |
| The five names in chat and journal | No: a contract, not a leftover | Pass | Pass | DEC-006's reason holds: saved conversations carry the names |
| Agent Package Creator's old names | Yes, in another repository | Pass | Pass | Serves two published versions; FU-961-01 ends it |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1 to 5 and the release order | Pass | Pass | Pass | Pass |

Between steps 1 and 3 both sets of tools exist. An agent's own tool keeps its name (`toolsFor`), so nothing breaks.

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A call of the user's run and of an application's | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass` for all use cases.

What I walked beside the design's own walk:

- **An agent with both extensions, by the user's own tick (round 3).** The tick is added to the package's own (`personal-settings-service.ts:69-73, 162`). No tool or skill name is in both, checked in the two `extension.json` files. Desktop Control's texts already say "not a computer from `create_computer`", and the three new sentences in the Computer Engine's skill say the same from its side. In an application's run the agent gets the Computer Engine's kit only.
- **`create` calls the engine while the engine runs the tool.** `ExtensionCalls` checks that the extension is not busy and holds no lock, and the tool runs outside the engine's action queue. No deadlock.
- **The engine is turned off during a call.** The listener stops the computers first, and the call ends with today's codes.
- **A list or an object as JSON text.** The gateway covers the same top-level arguments as today's parsers.
- **An application's own tool with one of the five names.** It stays first on both routes.
- **A definition that changes during an application's run (round 2).** Every way back to the skills has the run: `RunWorkspaceSkills` keeps its kind from its creation, Antigravity reads its own config, and the notices' tracker holds the run at all three calls.
- **The chat's `/` menu (round 2).** `agentExtensionSkills` also feeds it and answers for the user's runs. That is right: an application's run is read-only in Studio (`autobyteus-web/docs/applications.md:361`), so it has no message box.

## Material Premise Validation

### `MP-001` — an application runs an agent whose definition is not `application_owned`

- Related approved requirement or established contract: REQ-004, AC-006; the application SDK's `executionResourceRef`
- Relevant use case(s): UC-004
- Initiating basis kind: `Contract`
- Independent trigger: (a) an application's own team has members of its own; (b) an application's backend starts one of the user's agents
- Support evidence: (a) Brief Studio and Socratic Math Teacher ship such teams (`refScope: "team_local"` in their `team-config.json`). (b) `docs/modules/applications.md:231`: "Application backends can also choose shared agents/teams"; `application_orchestration.md:70, 79`
- Forward path: the launch service starts the agent or team → every member's run has `applicationExecutionContext` (`flat-team-agent-execution-handle.ts:184`) → the runtime asks `SkillService` with the definition only
- Consequence: `ownershipScope` is `team_local` (`team-local-agent-discovery.ts:162`) or `shared`, so the skill lookup would ask as for the user's run. Another extension's skill is given to an application's agent, without its tools
- Reachability: `Reachable`
- Review consequence: AR-001, resolved in SR-003

### `MP-002` — `ComputerManager` throws an error that is not a refusal

- Related approved requirement or established contract: REQ-002; `docs/modules/computers.md:133`
- Relevant use case(s): UC-002
- Initiating basis kind: `System`
- Independent trigger: the disk is full when an agent creates a computer. Computers' images grow the engine's machine to 100 GB at most, so this happens in normal use
- Support evidence: the engine's own `description` states the 100 GB
- Forward path: `create` → the record step writes the records file, or `add` makes the folders (`computer-kept.ts`, `catch … throw error`); neither is turned into a refusal
- Consequence: the error arrives with `code: "ENOSPC"`. Today the agent reads `COMPUTER_TOOL_FAILED`; the prototype's handler answers `ENOSPC`
- Reachability: `Reachable`
- Review consequence: AR-002, second part, resolved in SR-003

### `MP-003` — the user names a computer, and an agent with Desktop Control has no computer tools

- Related approved requirement or established contract: none since SR-006 (before: REQ-010, AC-014)
- Relevant use case(s): UC-001, UC-005
- Initiating basis kind: `User`
- Independent trigger: the user ticked both extensions on an agent and asks "do this in the Books computer" while the Computer Engine is off or not updated yet
- Support evidence: UC-005 calls the time between the two updates normal
- Forward path: the engine's kit is empty → the agent has neither its tools nor its skill, but it has the desktop tools
- Consequence: it could do the task on the user's own desktop
- Reachability: `Reachable`
- Review consequence: AR-005 is gone, because the user withdrew UC-011 and leaves the agent's package as it is. Kept as a residual risk

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`: the design is ready for implementation. AR-006 does not block.

## Findings

### AR-006 — The requirements' Readiness Check still names the withdrawn baseline

- Type: `Design Impact`, wording only
- Severity and category: `Low`, category 1 (`Use Cases And Behavior Basis`)
- Protects: the approved baseline
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- **Problem:** the Readiness Check at the end of `requirements-doc.md` says "baseline `SR-001` with `SR-004`". SR-004 was withdrawn; line 13 of the same document says so.
- **Required update:** "baseline `SR-001`"
- Recommended recipient: Solution Designer, the document's owner. Implementation does not wait for it

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-006 |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 10 | - |

Overall: 9.95/10 (average); the pass bar of 9.5 is met in every category. Category 6 was scored again after AR-004 was resolved, category 11 after UC-011 was withdrawn, and category 1 for SR-006. The others are carried from `ARCH-REV-002`.

## Classification

N/A (`Pass`)

## Recommended Recipient

`/implementation_engineer`; `/solution_designer` for information

## Residual Risks

- **The `run` argument of `SkillService`** was traced in the code, not run. The planned E2E covers all three forms, also after a change of the definition.
- **An agent with both extensions while the Computer Engine is off or not updated** (`MP-003`) knows nothing of computers and could do a task meant for one on the user's desktop. The Computer Engine's skill cannot help, because it is off too. No approved requirement covers this.
- **Suggestion for the skill, not a finding.** "If you have both, work on the desktop … unless the user asks for a computer" means work on a screen. Read strictly, it also covers trying an agent package in a fresh node, which the same skill recommends. "For work on a screen" would make that clear when the skill gets its final words.
- **Linux (R-01), a real engine, a real model and the skill's commands (R-02)** have not been run. The design says so and places each check.
- **The catalog's date (DEC-007)** is the user's decision at release. Once the catalog lists the new engine, users of the stable app cannot newly install it until a stable release supports version 10.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (all three premises are reachable; the design answers two, the third is a residual risk)
- Score: overall 9.95/10; category 1: 9.5 (AR-006)
- Notes: a pass of the design, not of the running product. What has not been run is under Residual Risks.
