# Design Review Report: extensions bring their own tools and skills

`S/` is `autobyteus-server-ts/src/`, `W/` is `autobyteus-web/`, `X/` is the repository `autobyteus-extensions`.
"Measured" means run in this review; "read" means read in the code. Probes: `evidence/architecture-review/`.

## Review Round Meta
- Upstream Requirements Doc: `requirements-doc.md`; Investigation Notes: `investigation-notes.md`; Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (commit `7efd3c0eaa`)
- Supplemental Task Artifacts Reviewed: `screens/agent-extensions.png`, `evidence/trial/`, `docs/design-cases.md` Case 70
- Relevant Solution Revision IDs: SR-001
- Architecture Review Revision Record: `architecture-review-revision-record.md`; current revision: `ARCH-REV-001`
- Current Review Round: 1. Trigger: `Architecture Design Complete`. Prior round: none. Latest authoritative round: 1
- Current-State Evidence Basis: code at `5e77d09f71`; `autobyteus-extensions` `3fead52`; the built server of the trial (E-01)

## Result In Short
**Fail (Design Impact), 9.5/10 overall, three categories at 8.** The direction is right and the main path holds: one kit
per extension, one gateway, the applications' per-run routes, a clean removal. The part nobody had tried, skills through
install, update, off, on and remove, was tried here with the server's own classes and works. Four contained points need a
decision before code is built on them: an import that pulls the extensions into the big import cycle (AR-001), a missing
kit source that is silent (AR-002), a frozen contract that borrows a parser with other rules (AR-003), and pages that
list an agent's skills and tools without the extension's (AR-004).

## Routing Classification Review
- Task size `Large`, architectural risk `High`; rationale reviewed: three repositories, frozen contract, new route kind, stored settings.
- Independent Architecture Review required: `Yes`. User approval of the design: `Not required`, with the reason. No correction.

## Use Cases And Behavior Basis
- Overall Basis Status: `Confirmed`
- Approved intent: an extension carries its tools and skills, the user ticks an extension on an agent, only that agent gets them; AutoByteus holds nothing of a particular extension.
- Existing behavior confirmed in code: per-run route table, native composer, both live-update services, skill resolution, personal lists, lifecycle order in `extension-manager.ts`.
- Scope guardrail: clear. Out of scope stays out (single tools, other nodes, application runs).
- Every blocking finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: none that blocks. DEC-007 (go for merge and releases) is open and does not block design or build.
- Use cases missing from the design: none as a whole; UC-002 misses its other readers (AR-004).
- Statements opened: E-02 to E-09, E-11 to E-14 hold. E-10 holds: 7 is the highest contract version on every local and pushed branch (checked again after a fetch, 2026-12-25). E-15 holds, plus `S/startup/agent-tool-loader.ts`, which the removal plan has.

| UC ID | UC Status | Alignment With Intent | Trigger / Current-State Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass (DS-005) | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass (DS-001), its other readers missing | Needs Correction | AR-004 |
| UC-003 | New | Pass | Pass | Pass (DS-002) | Confirmed | None |
| UC-004 | New | Pass | Pass | Pass (DS-001) | Confirmed | None |
| UC-005 | New | Pass | Pass | Pass (DS-003, DS-004) | Confirmed | AR-002 for the false "removed" |
| UC-006 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | None |
| UC-007 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | None |
| UC-008 | Passing through | Pass | Pass | Pass (DS-002) | Confirmed | None |

## Supplemental Artifact Coherence Verdict
| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `screens/agent-extensions.png` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/trial/` | Pass | Pass | Pass | Pass | Pass | None; it says plainly what it did not try |
| `docs/design-cases.md` Case 70 | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict
| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Feature with removal of a wrong design | None |
| Root cause explicit and backed | Pass | Boundary or ownership issue, E-15 | None |
| Refactor decision explicit | Pass | Neutral home for declarations; removal | None |
| Decision supported by the design | Pass | File mapping, removal plan | None |

## Data Contract Verdict
| Record / Message | Meaning, Writer, Reader | Identity And Lifecycle | Flows Walked | Checked Against Reality | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `extension.json` `agentTools` | Pass | **Fail**: whose versioning rule applies (AR-003) | Pass | Pass (E-01; `entry-probe.txt`) | Pass | Fail |
| `needsThisComputer` | Pass | Pass | Pass | Pass | Pass | Pass |
| `skills/<folder>/SKILL.md` | Pass | Pass | Pass | Pass (`skills-probe.txt`) | Pass | Pass |
| Server part `agentTools` export | Pass | Pass | Pass | Pass (E-01, E-09) | Pass | Pass |
| `extensionIds`, `extensionsAdded`/`Removed` | Pass | Pass | Pass | Pass | Pass | Pass |
| GraphQL `ExtensionItem.agentTools`, `agentSkills` (names) | Pass | Pass | see AR-004: the chat menu also shows a description | N/A | Pass | Pass |

Every kind of parameter the contract's parser accepts became a native schema in the 11 forms tried, and numbers and
booleans sent as text are converted (`schema-probe.txt`), so E-08's decision holds.

## Persisted-Data Transition Verdict
| Subject | Decision | Evidence Sufficient? | Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `agent-config.json`, `personal-settings.json` | Directly usable | Pass | Pass | N/A | Pass | Tolerant readers read; unknown tool names are ignored today |

## Spine Inventory Verdict
| Spine | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine Off | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict
| Boundary | Entry Point | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Extension Tool Gateway | Pass | Pass | Pass | Pass | Only way from a run into a tool handler; actions stay for the page |
| Agent Kits | Pass | Pass | Pass | Pass | Copy for synchronous reading; the call asks the state again |
| Extension Manager | Pass | Pass | Pass | Pass | Still the only writer of the state |

## Existing Capability / Subsystem Reuse Verdict
| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Declaration, checks, projection | Pass | Pass | Pass | Pass | Its versioning is AR-003 |
| Native tool | Pass | Pass | Pass | Pass | Type conversion measured |
| Live updates | Pass | Pass | N/A | Pass | Skills measured |
| Skill loading | Pass | Pass (reuse) | N/A | Pass | Where it is called from is AR-001 |

## Ownership Overlap Verdict
| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Payload checks | `application-agent-tool-payload-validator.ts`, new gateway | One owner | Pass | None |
| Two gateways | `application-agent-tool-gateway.ts:31`, new | Separate | Pass | The application one checks producer, fingerprint, worker; none applies here |
| "Is it on" | `extension-calls.ts` `usablePart`, kits | Separate | Pass | A late copy can only refuse |
| Desktop limits | core parser, extension | One | Pass | None |
| "Not in a container" | `extension-availability.ts` | One rule | Pass | None |

## Dependency Graph Verdict
Module graph of `5e77d09f71`, type-only imports included, with a TypeScript parser (`module-graph.mjs`, `module-graph.txt`):
62 module pairs import each other; the cyclic groups have 79 and 2 modules. `extensions` is in no cycle: it imports only
`distribution`. With the design's end state the large group has 80 modules, and `extensions` is the new one.

The planned graph is explicit: `Pass` for the listed edges; collaborators and bindings: `Fail` (AR-002).

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | Yes | `S/extensions` → `S/skills/loader`; back: `skills > services > computers > extensions` | AR-001 | Fail |
| An edge back against a spine | No | | | Pass |
| A shared module depending on a feature | No | `declared-agent-tools` imports only the SDK contracts by plan | | Pass |
| A boundary bypass | No | Forbidden rows in the design | | Pass |
| A hidden dependency | Yes | "unbound … no kits", "unbound gives none" | AR-002 | Fail |
| An unused or a missing edge | No | | | Pass |

Claims about imports: the walk's "Dependency direction: Fixed" does not hold (AR-001): `Fail`.

## Interface Boundary Verdict
| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `agentKitOf(id)`, `onAgentKitMayHaveChanged` | Pass | Pass | Pass | Low | Pass |
| `callAgentTool` (calls, server part) | Pass | Pass | Pass | Low | Pass |
| `toolsFor`, `skillsFor`, `tool`, `subscribe` | Pass | Pass | Pass | Low | Pass |
| `ExtensionToolGateway.invoke` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict
| Area | Ownership Clear | Decision Sound | Right Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/extensions/agent-kits` | Pass | Pass | Pass | Pass | |
| `S/declared-agent-tools` | Pass | Pass | Pass | Pass | |
| `S/skills` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict
| Structure | Evaluated | File Choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Declared tool, payload checks, native schema | Pass | Pass | Pass | Pass | Counted under data contract: AR-003 |

## Shared Structure Tightness Verdict
| Structure | One Meaning | No Redundancy | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `RuntimeAgentToolExposure.extensionIds` | Pass | Pass | Pass | N/A | Pass | |
| Route `extension_agent_tool` | Pass | Pass | Pass | Pass | Pass | |

Derived consumers of a changed structure listed with a decision for each: `Fail` (AR-004).
Domain words: `Pass` ("agent kit" is new and in the glossary plan).

## File Responsibility Mapping Verdict
| File | Singular | Right Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files of the mapping | Pass | Pass | Pass | Pass | `packaged-skills.ts` changes with AR-001 |
| `extension-manager.ts` (502 lines) | Pass | Pass | N/A | Pass | Two members and their calls only |

## Subsystem / Folder / File Placement Verdict
| Path | Clear | Folder Matches | Mixed Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All new paths | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict
| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tools, `S/desktop-control`, composition, provider, loader entry, journal lines, role, docs, tests | Pass | Pass | Pass | Pass | Matches my own search of the repository |
| `X` actions `view`, `act` | Pass | Pass | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict
| Area | Retention Exists? | Clean Cut Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Role `desktop-control`, six tool names | No | Pass | Pass | The break of the frozen contract is recorded with the user's direction (DEC-006) |

## Change / Refactor Safety Verdict
| Area | Sequence | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Seven steps | Pass | Pass (1.0.0 does nothing until its update) | Pass | Pass |

## Example Adequacy Verdict
| Topic | Needed | Clear | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Declaration, agent file, refusal | Yes | Pass | N/A | Pass | |

## Design Walk Verdict
My own walk: `Pass` for the behavior; what it found is counted where it belongs (AR-001 to AR-004).

| Walk | Result |
| --- | --- |
| Tick while not installed, then Install | Notice and working skill link (measured) |
| Update with the same text, with new text, with the reload 3 s after the swap | No notice; one notice; one notice. No false "removed" (measured) |
| Off, On, Remove, Install again on a running agent | Each told once; the link works again after Install (measured) |
| Remove, then the run ends; a new run while not installed | The link is removed; nothing is left (measured) |
| Off: order in `setEnabled` | The state is written, the kit goes, then the part stops (read) |
| Failed Update and failed Remove | The kit found by the reload is the same (read) |
| Node start | Kits can be loaded where the extensions are composed, before restart resume (read; E-01 did it) |
| A node on beta.9 reads the contract-8 entry | Unknown fields ignored, version not supported, "Needs a newer AutoByteus" (read) |
| An application that requires the extension (autobyteus-72) | It asks by id; the removed role does not matter (read) |
| A shared agent run by an application | No tools, the skill text may be there; recorded as a tradeoff |

## Material Premise Validation
### MP-1: a tool declaration gets one more optional field
- Related contract: `DESIGN.md` rule 9, second exception; `docs/modules/extensions.md:15`: the extension contract "grow[s] only by optional fields". REQ-009.
- Use cases: UC-001, UC-005. Initiating basis: `Contract`. Trigger: a later AutoByteus or extension release uses the growth the contract promises.
- Forward path: catalog fetch → `readExtensionCatalogEntry` → `parseApplicationAgentToolDeclarations` → `assertAllowedKeys` throws → `signed-list.ts:88` skips the entry.
- Consequence: the extension is missing from the list on nodes with contract 8, with no word to the user; an installed package with it reads as unreadable (`installed-extension.ts`).
- Reachability: `Reachable`. Consequence for the review: AR-003.

## Unresolved Approved-Behavior Or Current-State Gaps
None that blocks.

## Review Decision
`Fail`: categories 2, 6 and 8 are below 9.5.

## Findings

### AR-001 (Medium, category 6): the extensions join the large import cycle
- Type: `Design Impact`. Protects REQ-001, REQ-002. Scope: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: `S/extensions` imports only `S/distribution` today and is in no cycle. The design lets it import `S/skills/loader` and `Skill`. `S/skills` already reaches the extensions (`skills > services > computers > extensions`), so the edge closes a cycle and the large group grows from 79 to 80 modules. The walk records the direction as fixed because it looked only at the opposite edge. Single files form no loop today: `skills/loader.ts` imports only its model.
- Evidence: measured, `module-graph.txt`, "END STATE" with and without the edge.
- Ownership cause: the kit is asked to hold a finished `Skill`. Reading a `SKILL.md` belongs to the skills; what the extension's package knows is where its skill folders are.
- Required update: decide the ownership so that `extensions` stays out of the cycle, and correct the rules table and the walk. Two answers fit: the kit holds the skill folders, and the skills' side loads them (the card's names then need a source); or the reader of a `SKILL.md` with its model becomes a small module of its own that both import. The choice is yours.
- Proportionate: one edge and one file change; the module every extension change touches stays free of the cycle.
- Recipient: `/solution_designer`

### AR-002 (Medium, category 6): a missing kit source is silent
- Type: `Design Impact`. Protects REQ-002, REQ-004 (AC-004). Scope: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: the process binding is "unbound … no kits" and the skill function is "unbound gives none". So a forgotten or late binding is not an error: ticked agents run without tools and skills, and a restored agent is told that they were removed, which is the case E-04 and AC-004 exist to prevent. `DESIGN.md` records this as an anti-pattern ("A second instance of a service told apart by what it was not given") with the standalone application host as its example, and Principle 13 asks a missing collaborator to fail loudly. The binding it replaces does (`desktop-control-process-binding.ts`: "A tool call with none refuses loudly").
- Evidence: design-spec.md, file mapping and dependency rules; `SkillService` has more than one instance (`build-application-platform-runtime.ts:209`, `skill-workspace.ts:23`), and the design does not say which one is bound.
- Required update: each host says what its kits are. The Studio gives its kits; a host without extensions gives a named empty source, as it does for MCP tools (`NO_CONFIGURED_MCP_TOOL_CHANGES`, `start-standalone-application-host.ts:258`). Being asked before anything was given is an error. Say which `SkillService` instance gets the source and why the others need none. Whether it is passed in or bound late is your choice.
- Proportionate: one constant and one throw; it turns a wrong start order into a failed test instead of a silent loss.
- Recipient: `/solution_designer`

### AR-003 (Medium, category 2): the frozen contract borrows a parser with other rules
- Type: `Design Impact`. Protects REQ-009, REQ-001. Scope: `Within Approved Scope`. Changes approved behavior: `No`. Premise: MP-1.
- Problem: `extension.json` is frozen and grows by optional fields; its reader ignores what it does not know. The applications' declaration format is a clean cut (`DESIGN.md` rule 9) and its parser refuses every unknown key. With "exactly the format of an application's `agentTools`" and that parser, two things follow. One more optional field on a tool makes the whole catalog entry disappear on a node with contract 8, instead of being ignored or shown as "Needs a newer AutoByteus". And a permitted change of the application format can make released extension packages unreadable.
- Evidence: measured, `entry-probe.txt`: an unknown field on the extension is read, on a tool it is refused; read: `application-agent-tools.ts` `assertAllowedKeys`, `signed-list.ts:88`.
- Required update: write into the contract who owns the form of a tool declaration in contract 8 and how it may grow: either unknown keys are ignored as everywhere else in the description, or every addition is a new contract version and the text of part 1 says so. And decide what keeps an application-side change from altering what contract 8 reads, for example a fixed contract-8 description in the server's tests.
- Proportionate: a rule and a test; the shared code can stay shared.
- Recipient: `/solution_designer`

### AR-004 (Medium, category 8): other places that show an agent's tools and skills are not decided
- Type: `Design Impact`. Protects UC-002, REQ-002. Scope: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: the chat's `/` menu lists "the addressed agent's effective skills … the same catalog the runtime receives" (`W/composables/chat/useChatComposerOptions.ts`). It reads `skillNames` and the skill catalog, and an extension's skill is in neither. So the agent has the skill, but the user cannot pick it, and the menu's own promise is broken. The agent card and detail page count tools and skills from the same fields (`AgentCard.vue:117`, `AgentDetail.vue:60`), and the list searches them (`AgentList.vue:217`): after the change the Computer Use Operator shows six tools fewer. The design's derived consumers name none of these.
- Evidence: read, at the lines above. The menu shows a description, and `ExtensionItem.agentSkills` carries names only, so the contract may be touched.
- Required update: list the readers of an agent's tools and skills in the web app with a decision for each. For the `/` menu decide where name and description of an on extension's skill come from. For the counts and the search, either include the kits or say that the Extensions section is where they show.
- Proportionate: a list with four decisions and possibly one field.
- Recipient: `/solution_designer`

## Review Scorecard
| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 8 | AR-003 |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 8 | AR-001, AR-002 |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 8 | AR-004 |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 10 | |

Overall 9.5 (104/11). Pass bar 9.5 in every category: not met in 2, 6 and 8.

## Classification
`Design Impact`

## Recommended Recipient
`/solution_designer`

## Residual Risks
Suggestions and risks; none blocks.
- **Typed text in the work journal (DEC-005).** The general rule writes the text an agent typed into its journal; only long text is shortened, from 40 lines or 400 characters in a line (`generic-tool-line.ts`, `output-shortener.ts`). The journals of a node's runs are what `search_memory` searches for every agent on that node, so the text can also be found by other agents. The code removed here kept it out because "it can be private". The decision stands in the approved document; when the user is told, he should hear this consequence too.
- **A skill that moves to another folder in an update** while keeping its name: the running agent is told the new path, but its link in the workspace stays on the old one and is broken until the run is started again (measured). A rule for the package, folder name equals skill name, would exclude it; `X/scripts` checks `SKILL.md` anyway.
- **A reload that fails.** The manager awaits it between writing "off" and stopping the part. Its neighbor `ExtensionStoppingListeners` contains and logs a failing listener so that the stop goes on; the same is sensible here.
- **Unknown arguments** pass both checks of a declared tool (measured for the native one: `other: 1` is kept). The desktop tools refuse them today; Desktop Control's handlers have to keep that, with the limits the schema cannot express, such as 10,000 characters.
- **Real Claude and Codex** with an extension's tool and skill are still untried (U-01, AC-002). U-02 is largely answered by `skills-probe.txt`; AC-003 on the built server remains.
- **Contract version 8** is free on every branch today; the check before the merge stays necessary.

## What Was Not Checked
The real Claude and Codex programs; the rendered pages; Desktop Control itself. The probes used the server's real skill,
link, watch and notice classes, with stand-ins for the run, the kits and the file shares. The built server is the trial's
build. Nothing was done on the user's desktop.

## Latest Authoritative Result
- Review Decision: `Fail`, `Design Impact`
- Material-Premise Gate: `Pass`
- Score: 9.5/10; category 2: 8 (AR-003), category 6: 8 (AR-001, AR-002), category 8: 8 (AR-004)
- Notes: nothing here reopens the user's decisions or the direction of the design.
