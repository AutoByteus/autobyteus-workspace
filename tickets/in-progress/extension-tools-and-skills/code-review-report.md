# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md`, only through the evidence IDs the requirements and design cite
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`, by the IDs in the handoff
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `screens/agent-extensions.png`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`, by ID
- Relevant Architecture Review Revision IDs: ARCH-REV-002 (Pass, 9.9)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: source review request of the implementation engineer, IR-001
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: `N/A`

Paths: `S` = `autobyteus-server-ts/src`, `W` = `autobyteus-web`, `X` = the extensions repository, `A` = the agents
repository, `T` = this folder.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Three repositories, a new version of a frozen contract, tools on every runtime.

## Review Scope

- Changed implementation and behavior reviewed: extension contract 8 (declared tools, skills in the package), agent kits
  and tool gateway, both tool routes, live updates and notices, personal settings, the web pages, the removal of
  Desktop Control from AutoByteus, Desktop Control 2.0.0, the Computer Use Operator.
- Files / areas reviewed: all changed production files of core `5e77d09f71..6e3e7c96ec`, `X` `3fead52..899aae1`,
  `A` `48ab026..da1411d`; changed documents and tests.
- Explicit exclusions: no recorded check was run again. The 41 newer commits on `origin/personal` are not merged and
  not reviewed.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. An extension brings its own tools and skills; only an agent that ticks it gets them.
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: ARCH-REV-002
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `ExtensionManager` tells the kits after Install, On/Off, Update and Remove; `ExtensionAgentKits` reads that extension again and tells its listeners. Extension card: `ExtensionKitUse.vue` | — |
| UC-002 | Confirmed, with CR-001 | Editor → `extensionIds` → definition change signal → tool and skill passes over running agents. MCP routes are compared by content, so a kit change with unchanged ticks takes effect | — |
| UC-003 | Confirmed | Native tool or MCP route → `ExtensionToolGateway` → kit, argument check, `ExtensionCalls` → handler; the answer is checked; refusals reach the model as text | — |
| UC-004 | Confirmed | No tick, no `extensionIds`: neither route adds a tool and `SkillService` adds no skill, also with "all installed skills". With a tick the skills come after the agent's own, read-only; they grant no integration and are in no installed list | — |
| UC-005 | Confirmed | Kits load before runs are restored, so a restart announces no false removal; the tick stays | — |
| UC-006 | Confirmed | `EXTENSIONS` as a third list of personal settings, with reset and package-edit capture | — |
| UC-007 | Confirmed | Names, descriptions, limits and defaults of the six tools compared between the removed core contract and `X/desktop-control/extension.json`: equal. The operator ticks the extension | — |
| UC-008 | Confirmed, with CR-002 | MCP catalog (`agent-tool-mcp-catalog.ts:173`) and native composer add none for an application run; the gateway refuses by the run lookup | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal Or Event | Entry Surface | Shape | Forward Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-002, AC-011 | User | The user | Sees or edits an agent that has an extension ticked | Agent detail page, agent editor | Normal | Page mounts → `extensionsStore.readList()` → rows | The page says what the extension gives, or why it cannot be used | requirements UC-002, AC-011 | Supported Normal Scenario | Use |
| SC-2 | UC-008, REQ-007, AC-008 | User | A user of an application whose binding runs a shared agent that has a tick | The application works; it never reaches the desktop | Application run | Normal | Exposure with `extensionIds` → catalog or composer; call → gateway | Neither listed nor callable | requirements REQ-007; design tradeoff on shared agents | Supported Normal Scenario | Use |
| SC-3 | DS-001, contract 8 | Contract | An extension author | Installs a package whose module lacks a declared handler | Install | Explicit Edge | `ServerPartHost.load` | Install fails and names the handler | design spec, line 102; `extensions.md` | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Reality Check | Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-A | "Not installed. Install it…" is shown while the list of extensions is not read, or could not be read | SC-1 | One page opened; no coincidence. It lasts until the answer, which waits for each part's status (up to 5 s for a slow part), and stays when the read fails | The page states something false and tells the user to install what is installed. The tick is safe | `W/utils/extensionKit.ts:12-13`, callers below | Promote | This ticket | CR-001 |
| C-B | Three rules of this change have no test | SC-2, SC-3 | Real rules, see the scenarios | A later change can open the desktop tools to applications, or let a broken package install, with all tests green | See CR-002 | Promote | This ticket | CR-002 |
| C-C | Implementer's question 1: type, range and choice refusals have new words | UC-003, REQ-008 | An agent sends a wrong argument | The limits are equal; each refusal still names the argument and the limit. The desktop's own refusals are unchanged | Design DS-002 and Ownership Map put this check in the node | Reject | — | Accepted: follows the approved design, and the agent can act on the text. An explicit `null` for an optional argument is now refused too, also with a usable text |
| C-D | Question 2: `X/desktop-control/server/index.mjs` grew 601 → 643 | Engineering contract | — | — | The node loads a part's `index.mjs` fresh; its other modules stay cached. `X/DESIGN.md`: "It stays one module" | Reject | — | Recorded deviation, the reason holds; FU-001 owns the remedy |
| C-E | Question 3: file cycle 433 → 434 | Principle 11 | — | One new file imports as its sibling `application-agent-tool.ts` does; no new two-way pair of files or modules | `evidence/code-review/module-graph.txt` | Reject | — | Accepted: no new cycle and no new edge direction |
| C-F | A running agent keeps the earlier tool object when a tick moves between two extensions with one tool name | UC-005 | Needs two extensions with the same tool name; one extension has tools | — | — | Reject | — | Contrived |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | All paths traced; CR-001 on the agent pages | CR-001 |
| Matches approved supplemental artifacts | 1 | Pass | Card and editor compared with `screens/agent-extensions.png` and IMP-11 | — |
| Data contract followed | 2 | Pass | `extension.json` `agentTools`, `needsThisComputer`; `extensionIds`; `extensionsAdded/Removed` as designed; nothing read below contract 8 | — |
| Persisted-data transition | 2 | Pass | No migration; an absent field reads as none | — |
| Reusable owned structures | 2 | Pass | `S/declared-agent-tools/` serves applications and extensions; error codes and texts of applications unchanged | — |
| Shared-structure tightness | 2 | Pass | The kit holds tools and skill folders only | — |
| Spine preserved | 3 | Pass | Definition → exposure → route → gateway → part, in the design's order | — |
| Off-spine concerns | 3 | Pass | Notices subscribe to the kits at the designed point | — |
| Design health assessment preserved | 4 | Pass | Core holds no name, text or role of Desktop Control. One history comment stays in `extension-description.ts:23` | — |
| Ownership boundary | 4 | Pass | The Manager owns state, the kits what agents get, the gateway who may call | — |
| Capability reuse | 4 | Pass | Existing exposure, MCP routes, skill service and notices extended | — |
| Repeated coordination | 4 | Pass | "Agent's own first, then order ticked" lives in the kits for tools, in the skill service for skills | — |
| No duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | `NO_EXTENSION_AGENT_KITS` stands for a host without extensions | — |
| Authoritative Boundary Rule | 4 | Pass | No caller reaches past the kits or the gateway | — |
| Dependency graph | 5 | Pass | Module cycles 79 and 2 before and after; two-way module pairs 62 and 62; `extensions` imports only `declared-agent-tools` and `distribution` | — |
| Visible dependencies | 5 | Pass | Process bindings throw when unset; the composition sets them before the first use | — |
| Interface clarity | 6 | Pass | `agentKitOf(id)`, `toolsFor(ids, taken)`, `agentExtensionSkills(agentDefinitionId)` | — |
| Separation of concerns | 7 | Pass | — | — |
| File placement | 7 | Pass | — | — |
| Layout | 7 | Pass | — | — |
| Naming | 8 | Pass | "Agent kit" and "tick" defined in `GLOSSARY.md` and used alike | — |
| Patch-on-patch | 9 | Pass | — | — |
| Tests requirement-aligned | 11 | Fail | CR-002 | CR-002 |
| Fixtures reusable | 11 | Pass | `extension-packages.ts` extended; contract-8 files with a README that says when not to edit them | — |
| No stale tests kept | 11 | Pass | — | — |
| Tests outside the picked groups | 11 | Pass | None | — |
| Test placement and names | 11 | Pass | New files are in the folders of their groups | — |
| Test catalog | 11 | Pass | Group `desktop-control` removed, one folder added; check in IMP-16 | — |
| API/E2E readiness | 11 | Pass | IMP-05, IMP-14 and IMP-15 show the journey on a built server and a real desktop | — |

## Source File Size And Structure Audit (If Applicable)

Changed source files above 440 non-empty lines; every other one is below. No file grew by more than 220 lines.

| Source File | Before | After | `>500` | `>220` | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S/compositions/build-studio-server.ts` | 490 | 495 | Pass | Pass | Pass | Pass | — | — |
| `S/extensions/services/extension-manager.ts` | 464 | 495 | Pass | Pass | Pass | Pass | — | Next addition needs a split |
| `X/desktop-control/server/index.mjs` | 601 | 643 | Pass — deviation recorded, reason holds (C-D) | Pass | Pass | Pass | — | FU-001 |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Contract versions gate what is read, as the frozen contract requires |
| No legacy old-behavior retention in changed scope | Pass | The role is removed (DEC-006) |
| Dead code removed in the touched files and modules | Pass | — |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the change.
- Note, not a finding: `W/docs/agent_management.md` says twice that the list's search finds an agent by the names of its
  extensions' tools. It also finds it by the names of the extensions and their skills (`AgentList.vue:224-228`). Correct
  the two sentences with the fixes below.

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Reason |
| --- | --- | --- |
| MP-1 (a tool declaration gets one more optional field) | Confirmed | Unknown tool fields are ignored; contract-8 fixtures hold it |

New or reclassified: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 8 | CR-001 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 8 | CR-002 |

Overall 9.6. Pass bar 9.2 in every category: not met in 1 and 11.

## Findings

### CR-001 — The agent pages say "Not installed" when the extensions have not been read

- Severity and category: `Medium`, category 1. It is a wrong statement on a normal path, so not `Low`. It is not
  `High`: nothing is lost, the agent keeps working, and it corrects itself when the list arrives.
- Protects: UC-002, AC-011; candidate C-A.
- Problem: `extensionUnusableText(t, null)` answers "Not installed. Install it in Settings → Extensions."
  (`W/utils/extensionKit.ts:12-13`). Its callers pass `null` also while `store.list` is `null`:
  `W/components/agents/AgentExtensionsField.vue:121-123` and `W/components/agents/AgentDefinitionDetailSections.vue:114`.
  So a page opened before the list is read shows it for an extension that is installed and on, until the answer comes.
  When the read fails or is refused (`error`, `notOwner`), it stays.
- Required action: say "Not installed" only when a list that was read does not have the extension. Until then show the
  ticked row without that text; after a failed read, too. One test for each of the two pages with `store.list = null`.
- Classification and owner: `Local Fix`, implementation.

### CR-002 — Three rules of this change have no test, one of them guards the desktop from applications

- Severity and category: `Medium`, category 11. The Test Impact Plan names tests for these rules that do not prove them.
- Protects: REQ-007 / AC-008 ("neither lists nor can call the tool", checked by server tests) and the contract-8 rule
  that a part without a declared handler does not load; candidate C-B. The code is right in all three places.
- Problem:
  1. **Listing.** No test gives an application run an agent with a tick. Removing `!applicationExecutionContext`
     (`S/agent-tools/mcp/agent-tool-mcp-catalog.ts:173`) or the same guard in
     `S/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool-composer.ts:39-42` fails no
     test: the test files that set `extensionIds` reach neither place with an application context.
  2. **Calling.** `extension-tool-gateway.test.ts` replaces `isApplicationRun` with a stand-in. The removed
     `desktop-control-composition.integration.test.ts` proved the refusal through the real run lookup store. The plan
     removed it because "behavior is in `X/tests`", but this rule stays in the node:
     `S/compositions/extension-agent-kits-composition.ts` has no test.
  3. **Missing handler.** The plan says `extension-parts.test.ts` covers "handlers"; its change only adds
     `agentTools: []` to existing calls. Nothing tests `S/extensions/server-parts/server-part-host.ts:234`.
- Required action: one case for each route in 1; one for 2 through `composeExtensionAgentKits` and the real lookup
  store, with a user's run that passes, as the removed test had; one for 3. Correct the two plan rows.
- Classification and owner: `Local Fix`, implementation: tests of the change's own new behavior.

## Follow-ups

- Follow-ups this review added: None. FU-001 and FU-002 confirmed as follow-ups.

## Classification

`Local Fix`, implementation-owned (CR-001, CR-002).

## Recommended Recipient

- `/implementation_engineer`; then source review again, limited to these changes.

## Residual Risks

- For API/E2E: AC-002 with the real Claude and Codex, which no check has touched. AC-004 with an extension that is on
  over the restart: the new journey restarts the node only while it is off.
- For API/E2E and delivery: the changed words of argument refusals (C-C); AC-012 with the published beta; macOS,
  Windows and the packaged app were not tried.
- The base moved by 41 commits. A trial merge conflicts only in `docs/design-cases.md`.
- DEC-007 stays: release the AutoByteus beta and Desktop Control with the operator, in REQ-010's order, once all
  validation has passed, without asking again.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.6/10`; below `10`: category 1 at 8 (CR-001), category 11 at 8 (CR-002)
- Failure Origin: `N/A`
- Recommended Recipient: `/implementation_engineer`
- Notes: the design holds in the code and the implementer's three questions are accepted (C-C, C-D, C-E). Both fixes are small.
