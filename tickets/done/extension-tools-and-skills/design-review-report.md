# Design Review Report: extensions bring their own tools and skills

`S/` is `autobyteus-server-ts/src/`, `W/` is `autobyteus-web/`, `X/` is the repository `autobyteus-extensions`.
"Measured" means run in this review; "read" means read in the code. Probes: `evidence/architecture-review/`.

## Review Round Meta
- Upstream Requirements Doc: `requirements-doc.md`; Investigation Notes: `investigation-notes.md`; Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (commit `4868f96177`)
- Supplemental Task Artifacts Reviewed: `screens/agent-extensions.png`, `evidence/trial/`, `docs/design-cases.md` Cases 70 and 71, `evidence/module-graph-sr002.*`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`; current revision: `ARCH-REV-002`
- Current Review Round: 2. Trigger: SR-002, the answer to ARCH-REV-001. Prior round: 1 (`Fail`). Latest authoritative round: 2
- Current-State Evidence Basis: code at `5e77d09f71`; `autobyteus-extensions` `3fead52`; the built server of the trial (E-01)

## Result In Short
**Pass, 9.9/10.** All four findings of round 1 are resolved, each checked again in the code or by a probe. The extensions
stay outside every import cycle; a missing source of the kits is an error on both hosts; the extension contract owns the
form of a tool; every page that shows an agent's tools and skills has a decision. The skills were tried again in the new
form, where the kits name folders and `SkillService` reads them, and work through install, update, off, on and remove.
Two `Low` points about wording go to implementation: when the kits tell their subscribers (AR-005), and one keyword in
the contract's table (AR-006).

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
- Use cases missing from the design: none. AC-013 and DEC-008 are new, within UC-002, and need no new approval: they keep a promise the `/` menu already makes.
- Statements opened in round 2: E-17, E-19, E-20 and E-21 hold. A GraphQL operation that is not on the phones' list is for the owner only (`graphql-operation-permissions.ts`), so the new query is too.
- Statements opened in round 1: E-02 to E-09, E-11 to E-14 hold. E-10 holds: 7 is the highest contract version on every local and pushed branch (checked again after a fetch in round 2, 2026-12-25; `origin/personal` is still `5e77d09f71`). E-15 holds, plus `S/startup/agent-tool-loader.ts`, which the removal plan has.

| UC ID | UC Status | Alignment With Intent | Trigger / Current-State Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass (DS-005) | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass (DS-001) | Confirmed | None |
| UC-003 | New | Pass | Pass | Pass (DS-002) | Confirmed | None |
| UC-004 | New | Pass | Pass | Pass (DS-001) | Confirmed | None |
| UC-005 | New | Pass | Pass | Pass (DS-003, DS-004) | Confirmed | AR-005 (`Low`) |
| UC-006 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | None |
| UC-007 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | None |
| UC-008 | Passing through | Pass | Pass | Pass (DS-002) | Confirmed | None |

## Supplemental Artifact Coherence Verdict
| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `screens/agent-extensions.png` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/trial/` | Pass | Pass | Pass | Pass | Pass | None; it says plainly what it did not try |
| `docs/design-cases.md` Cases 70, 71 | Pass | Pass | Pass | Pass | Pass | None |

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
| `extension.json` `agentTools` | Pass | Pass: the extension contract owns the form, with its own rule to grow | Pass | Pass (E-01; the parser read, and 5 forms tried on it) | Pass | Pass, AR-006 (`Low`) |
| `needsThisComputer` | Pass | Pass | Pass | Pass | Pass | Pass |
| `skills/<name>/SKILL.md` | Pass | Pass | Pass | Pass (`skills-probe-sr002.txt`) | Pass | Pass |
| Server part `agentTools` export | Pass | Pass | Pass | Pass (E-01, E-09) | Pass | Pass |
| `extensionIds`, `extensionsAdded`/`Removed` | Pass | Pass | Pass | Pass | Pass | Pass |
| GraphQL `ExtensionItem.agentTools`, `agentSkills` (names) | Pass | Pass | Pass | N/A | Pass | Pass |
| GraphQL `agentExtensionSkills` (name, description) | Pass | Pass | Pass (the `/` menu) | Pass (owner only) | Pass | Pass |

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
| Declaration, checks, projection | Pass | Pass | Pass | Pass | The versioning is the contract's own now |
| Native tool | Pass | Pass | Pass | Pass | Type conversion measured |
| Live updates | Pass | Pass | N/A | Pass | Skills measured |
| Skill loading | Pass | Pass (reuse) | N/A | Pass | Only `S/skills` opens a `SKILL.md` |

## Ownership Overlap Verdict
| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Payload checks | `application-agent-tool-payload-validator.ts`, new gateway | One owner | Pass | None |
| Two gateways | `application-agent-tool-gateway.ts:31`, new | Separate | Pass | The application one checks producer, fingerprint, worker; none applies here |
| "Is it on" | `extension-calls.ts` `usablePart`, kits | Separate | Pass | A late copy can only refuse |
| Desktop limits | core parser, extension | One | Pass | None |
| "Not in a container" | `extension-availability.ts` | One rule | Pass | None |

## Dependency Graph Verdict
Module graph of `5e77d09f71`, type-only imports included, with a TypeScript parser: 62 module pairs import each other; the
cyclic groups have 79 and 2 modules; `extensions` is in none and imports only `distribution`, which imports no module.
With SR-002's edges, and with those of both hosts, `api` and `agent-definition` added by me, all of this stays the same
(`module-graph-round2.txt`). The files that move to `declared-agent-tools` import only `ajv`, `node:crypto`, the SDK
contracts and the application's error class, which the design replaces.

The planned graph is explicit: `Pass`, collaborators and process sources included.

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Measured: groups and pairs as today | | Pass |
| An edge back against a spine | No | | | Pass |
| A shared module depending on a feature | No | `declared-agent-tools` imports only the SDK contracts by plan | | Pass |
| A boundary bypass | No | Forbidden rows in the design | | Pass |
| A hidden dependency | No | Both process sources throw when they were not set; each host names what it has | | Pass |
| An unused or a missing edge | No | | | Pass |

Claims about imports: `Pass`; the design's own measurement was repeated.

## Interface Boundary Verdict
| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `agentKitOf(id)`, `onAgentKitMayHaveChanged` | Pass | Pass | Pass | Low | Pass |
| `callAgentTool` (calls, server part) | Pass | Pass | Pass | Low | Pass |
| `toolsFor`, `skillFoldersFor`, `tool` | Pass | Pass | Pass | Low | Pass |
| `subscribe` | Pass | Pass | Pass | Low | Pass, AR-005 (`Low`) |
| `load(manager)` | Pass | Pass | Pass | Low | Pass |
| `SkillService.resolveExtensionSkillsForAgent(definition)`, `agentExtensionSkills(agentDefinitionId)` | Pass | Pass | Pass | Low | Pass |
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
| Declared tool, payload checks, native schema | Pass | Pass | Pass | Pass | |

## Shared Structure Tightness Verdict
| Structure | One Meaning | No Redundancy | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `RuntimeAgentToolExposure.extensionIds` | Pass | Pass | Pass | N/A | Pass | |
| Route `extension_agent_tool` | Pass | Pass | Pass | Pass | Pass | |

Derived consumers of a changed structure listed with a decision for each: `Pass`. My own search of `W/` finds no further reader: sent messages show the picked skill from the message text, and the open chat uses the same composable.
Domain words: `Pass` ("agent kit" is new and in the glossary plan).

## File Responsibility Mapping Verdict
| File | Singular | Right Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files of the mapping | Pass | Pass | Pass | Pass | `packaged-skill-folders.ts` opens no skill |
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
`Pass`. Measured with the server's own skill, link, watch and notice classes (`skills-probe-sr002.txt`, `publish-probe.txt`),
in the new form: the stand-in for the kits holds folders, the skill service reads them at every resolve.

| Walk | Result |
| --- | --- |
| Tick while not installed, then Install | One notice, working skill link (measured) |
| Update with the same text, with new text, with the reload 3 s after the swap | No notice; one notice; one notice. No false "removed" (measured) |
| Off, On, Remove, Install again on a running agent | Each told once; the link works again after Install (measured) |
| A package that breaks the folder rule, then one that keeps it | The skill is left out and the agent told; it comes back (measured) |
| Another change resolves the skills between the two renames of an update's swap | The agent hears "no longer available" and, with the publish after the update's reload, "now available". See AR-005 and Residual Risks (measured) |
| Remove, then the run ends; a new run while not installed | The link is removed; nothing is left (measured) |
| Studio start | Between the notice sources (`build-studio-server.ts:247`) and the load after line 313 no run is tracked, so nothing resolves a skill or tool; the node access, the application platform and the restart resume come later (read) |
| Standalone application host start | The empty kits are named before the notice sources and the application's validator (read; `start-standalone-application-host.ts`) |
| Off: order in `setEnabled`; failed Update; failed Remove | The state is written, the kit goes, then the part stops; after a failure the reload finds the same kit (read) |
| Picking the skill in a chat | New chat, open chat, a team (no menu, as today), an agent without ticks (no query), a refused query (the others stay) (read) |
| A node on beta.9 reads the contract-8 entry | Unknown fields ignored, version not supported, "Needs a newer AutoByteus" (read) |
| A shared agent run by an application | No tools, the skill text may be there; recorded as a tradeoff |

## Material Premise Validation
### MP-1: a tool declaration gets one more optional field
- Related contract: `DESIGN.md` rule 9, second exception; `docs/modules/extensions.md:15`: the extension contract "grow[s] only by optional fields". REQ-009.
- Use cases: UC-001, UC-005. Initiating basis: `Contract`. Trigger: a later AutoByteus or extension release uses the growth the contract promises.
- Forward path: catalog fetch → `readExtensionCatalogEntry` → `parseApplicationAgentToolDeclarations` → `assertAllowedKeys` throws → `signed-list.ts:88` skips the entry.
- Consequence: the extension is missing from the list on nodes with contract 8, with no word to the user; an installed package with it reads as unreadable (`installed-extension.ts`).
- Reachability: `Reachable`. Consequence for the review: AR-003, resolved in SR-002.

## Unresolved Approved-Behavior Or Current-State Gaps
None that blocks.

## Review Decision
`Pass`: no open finding is Medium or High, and no category has more than one `Low`.

## Findings

### AR-005 (Low, category 7): "when a kit changed" can be read as "when the kit is not equal"
- Type: `Design Impact`, wording. Protects UC-005, AC-003. Scope: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: DS-003 says that after a reload the subscribers are told, and E-12 says that the extension's change itself must trigger the skill check. The ownership map says "Publishes to: its subscribers, when a kit changed". Since SR-002 a kit holds folder names and paths, not what is in the skills, so an update that changes only a skill's text leaves an equal kit. Someone who compares the two kits would then tell nobody.
- Evidence: measured, `publish-probe.txt`. With such a comparison a text-only update still reached the agent on this Linux computer, but only through the folder watch, which E-12 does not trust. And an agent that heard "no longer available" in the middle of a swap was not told that the skill is back, 28 seconds and one further update long, until another change came.
- Required update: the kits tell their subscribers after **every** reload, also when the kit is equal. A subscriber that finds nothing new stays silent already ("update, same content": no notice, measured).
- Recipient: `/implementation_engineer`, in passing; the design's sentence with the next revision, if there is one.

### AR-006 (Low, category 2): the contract's list allows a description where the reader refuses it
- Type: `Design Impact`, wording. Protects REQ-001. Scope: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: the list of types says "each with `description`". The reader refuses a `description` on `inputSchema` itself (the outermost object) and takes it on everything inside. Written like that into part 1 and into the package script, a package could pass the script and be missing from every node's list.
- Evidence: measured with the shared parser: outermost object refused, "contains unsupported key 'description'"; nested object, array and items accepted.
- Required update: in part 1, in the fixture's refused descriptions and in the package script: the outermost `inputSchema` has only `type`, `properties` and `required`.
- Recipient: `/implementation_engineer`, in passing.

Resolved in this round: AR-001, AR-002, AR-003, AR-004 (see `ARCH-REV-002`).

## Review Scorecard
| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 9.5 | AR-006 |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 | |
| 7 | Interface Boundaries | 9.5 | AR-005 |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 10 | |

Overall 9.9 (109/11). Pass bar 9.5 in every category: met. Scored again: 2, 3, 6, 7, 8, 9 and 11; carried from ARCH-REV-001: 1, 4, 5 and 10,
after a check that SR-002 did not change what they rest on.

## Classification
`N/A` (Pass)

## Recommended Recipient
`/implementation_engineer`

## Residual Risks
Suggestions and risks; none blocks.
- **An update's swap and another change at the same moment.** Between the two renames of the swap the package folder is missing for about a millisecond (longest measured: 1.2 ms). Because the skill is now read at each resolve, a change of any agent in that moment makes a busy agent hear "no longer available" and at once "now available". It heals by the publish of AR-005 and needs no further machinery. The design's walk row "Update of A while B is turned off: Fixed" is true for the kits, not for this moment.
- **Closing the Studio.** `closeProcessResources` releases today's desktop binding before the runs end. If the kits are released there, a notice pass still running logs one failed resolve. Releasing them after `closeStudioProcessResources` avoids it.
- **Typed text in the work journal (DEC-005).** The document now names the consequence that `search_memory` can find it; the Solution Designer tells the user.
- **Real Claude and Codex** with an extension's tool and skill are still untried (U-01, AC-002); AC-003 on the built server remains.
- **Contract version 8** is free on every branch today; the check before the merge stays necessary.
- DEC-007, the user's go for the merge and the releases, is open. It does not hold up the build.

## What Was Not Checked
The real Claude and Codex programs; the rendered pages; Desktop Control itself. The probes used the server's real skill,
link, watch and notice classes, with stand-ins for the run, the kits and the file shares. The built server is the trial's
build. The skill probes ran on Linux only. Nothing was done on the user's desktop.

## Latest Authoritative Result
- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 9.9/10; category 2: 9.5 (AR-006), category 7: 9.5 (AR-005)
- Notes: both `Low` findings can be fixed in passing during implementation.
