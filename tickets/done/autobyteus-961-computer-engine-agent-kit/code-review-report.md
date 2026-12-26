# Code Review Report: autobyteus-961

Paths without a prefix are under `autobyteus-server-ts/src/`. "E" is the autobyteus-extensions worktree, "A" the autobyteus-agents worktree.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `contract-prototype/`, `follow-ups.md`, `docs/design-cases.md` cases 79 and 80
- Relevant Solution Revision IDs: `SR-006`, `SR-007`
- Design Review Report Reviewed As Context: `design-review-report.md` (Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-003`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`, `IR-002`
- Delivery Revision Record And Trigger Reviewed As Context: `DR-001`, `release-deployment-report.md`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`. The ticket's own change is the same before and after the merges, except for the hand resolutions (see [Round 2](#round-2-the-merge-of-personal-ir-002))
- Trigger: `/implementation_engineer`, IR-002: delivery's Local Fix, `personal` merged into the server branch
- Prior Review Round Reviewed: 1 (CRR-001, corrected by CRR-002)
- Latest Authoritative Round: 2

The failure-origin fields do not apply. Sections without a round are round 1's and still hold. Delivery rewrote the author of some commits, so commit IDs named in them may be old ones; `evidence/DEL-commit-id-map.txt` maps them.

## Round 2: The Merge Of `personal` (IR-002)

Reviewed: server `474f4fbf20` (with `611f31392b`) and `bef6cb0365` (with `3fb004b0a4`). `47e775456c` and `81594dc556` change ticket files only. The other two repositories have no new implementation commit.

| Check | Result |
| --- | --- |
| Hand resolutions (`git show --remerge-diff`) | Right in all six files. Both bootstrappers keep `profileKindOf(runContext.config)` and `await`, so AC-006 holds; the composer test keeps this ticket's rule and awaits each call; no conflict marker is left |
| The ticket's own change, compared line by line before and after the merges (server source, documents, web, sample app, tests) | The same, except the resolutions: one comment, the case number 84, and `await` in one test |
| Skill and kit lookups in the merged source and tests | None is without the run's kind |
| `application-runtime-definition-validator.ts`, merged by Git | Right: autobyteus-965's `validateToolNames` for agents and Teams, and this ticket's `"application"` for the skills |
| Contract 10 and autobyteus-94's `requires` | They fit: `requires` is read at every contract version, and the Computer Engine declares none |
| File size, non-empty lines | `build-studio-server.ts` 497, `agent-run.ts` 496, `process-run-supervisor.ts` and `extension-manager.ts` 494. The ticket takes no file over 500 |
| Dependencies (IMP-30) | No new folder pair in both directions, four removed. The three review findings are those of IMP-11, accepted in round 1 |
| The rerun plan | It covers the four places where the sides meet; IMP-29 to IMP-37 support it. I ran no test again |
| The one red, D-19 (IMP-37) | Not from this ticket: the same assertion fails with `personal`'s server source, and it is filed as autobyteus-834 `FU-834-05` |
| `origin/personal` now (`5712e96675`) | Two commits further, ticket files of autobyteus-97 only |

Prior finding: CR-001 is still open, as planned; delivery corrects it.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. A frozen contract grows (version 10), an ownership boundary moves, and three repositories change

## Review Scope

- Changed implementation and behavior reviewed: the five computer tools and their skill leave AutoByteus and come with the Computer Engine extension; `ctx.computers`; the rule for an application's run; how the native runtime hands on a repeated answer
- Commits reviewed: server `a7fef927d4..02177bdb9c` (source up to `a59c485884`), E `ae4dba9..fa44233`, A `021fc75..650d4a4`
- Files / areas reviewed: the whole source diff of the three repositories, the changed tests and fixtures, the changed documents, and the evidence of the runs this review relies on
- Explicit exclusions: untracked `dist/` folders in the server worktree (build output, not part of the change)
- Base drift, checked at the end: `origin/personal` and A's `origin/main` have no newer commit. E's `origin/main` has moved by 7 commits (autobyteus-935); see [What I Ran](#what-i-ran)

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. One tick gives an agent the tools and the skill; managing computers stays in AutoByteus; results, limits and codes stay; an application's agent gets this extension's kit and no other's
- Design spec's use cases and production paths verified against the implementation: yes, each path below was traced in the code
- Design review report and round confirmed: `ARCH-REV-003`, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none beyond SR-007, which its record explains
- Remaining material ambiguity: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | The tick is in `extensionIds`. `ExtensionAgentKits.toolsFor` and `skillFoldersFor` give the kit through the MCP catalog (`agent-tools/mcp/agent-tool-mcp-catalog.ts:176`), the native composer and `SkillService`. Untick takes them from the next turn (IMP-20 `UPD-03`) |
| UC-002 | Confirmed | Runtime adapter → `ExtensionToolGateway.invoke` → E `computer-engine/server/index.mjs:877` → `ctx.computers` (`server-part-host.ts:286-293`) → `computersContextOf` → `ComputerManager`. I compared the old parsers, results and refusals with the new handlers line by line; only the differences REQ-002 allows remain |
| UC-003 | Confirmed | `application-owned-agent-source.ts:83` reads `extensionIds`; the gateway lets an application's run through for this role only (`extension-tool-gateway.ts:68`); the manager's rules for applications are unchanged |
| UC-004 | Confirmed | `kitsFor` (`extension-agent-kits.ts:135-139`) leaves out every other extension for an application's run, for tools and skills alike. The run decides (`profileKindOf`), so an application's own agent, a member of its team and a user's agent it starts get the same |
| UC-005 | Confirmed | Role support still starts at contract 4, so engine 1.0.0 keeps running computers and gives agents nothing (IMP-20 `UPD-01`) |
| UC-006, UC-007, UC-008 | Confirmed | No changed owner on these paths. Update with a kept computer: same container, file and login (IMP-20 `UPD-02`) |
| UC-009 | Confirmed | The web reads the five names and either `structuredContent` or JSON text (`autobyteus-web/utils/toolResultRecord.ts:22`); the journal keeps its converters |
| UC-010 | Confirmed | An unknown name in `toolNames` is skipped with a warning; an application's agent that still names one does not start, as the requirement says. `docs/custom-application-development.md` tells authors |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | UC-001, UC-002 | User | User with an agent | Let the agent use a computer | The tick under Extensions | Normal | As traced above | Five tools and the skill | Requirements; Desktop Control ships this way | Supported Normal Scenario | Use |
| S-02 | UC-003, UC-004 | Contract | An application's backend | Its agents use computers | `extensionIds` in `agent-config.json`; `startAgent` with a shared resource | Normal | Application run context → `profileKindOf` → kits | Engine's kit, nothing else | autobyteus-752; design review MP-001 | Supported Normal Scenario | Use |
| S-03 | UC-005 | System | App update | The app is updated before the engine | The update order | Normal | Engine 1.0.0 on a node that supports version 10 | Computers work, agents have no tools | UC-005 | Supported Normal Scenario | Use |
| S-04 | UC-002 | System | Full disk | `create` fails with an error that is no refusal | Images fill the disk | Explicit Edge | `coded` in `computer-composition.ts` | `COMPUTER_TOOL_FAILED` with the message | Design review MP-002 | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check: Who Does This Whole Sequence, And Why; Coincidences It Needs | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | `readOnce` applies to every extension, so Desktop Control's answers change on the native runtime | SR-007 | Any native agent with that tick; ordinary use | Only an answer with one text block equal to its `structuredContent` as values becomes text. Images, several blocks, other text and failures go on as before. Chat and journal read JSON text | `extension-agent-tool.ts:32-40`; `extension-agent-tool.test.ts`; EAK-12 | Reject | - | Nothing is lost, only the second copy. No live Desktop Control call was made; listed for API/E2E |
| C-02 | JSON text as a list or object now works for every extension | REQ-003 | A model writes a list as text; it happens (autobyteus-88) | Only top-level arguments declared as list or object; a declared text stays text; anything else is refused by the check | `extension-tool-gateway.ts:47-54`; gateway tests | Reject | - | It accepts what was refused before and changes no accepted call |
| C-03 | An application's direct call to a tool of an extension that is not installed hears "not available" instead of the application refusal | UC-004 | Nobody: the tool is not offered to that run | The call is refused either way | `extension-tool-gateway.ts:66-70` | Reject | - | Contrived; no consequence |
| C-04 | On the native runtime wrong arguments are now refused when the tool runs, not while the call is prepared | REQ-002 | A model sends a wrong type | Still a `ToolArgumentsError` the model can act on | `extension-agent-tool.ts:85` | Reject | - | REQ-002 allows the extension path's words |
| C-05 | An answer over 1 MiB is refused on this path | REQ-002 | Both output streams full of control characters | Both at 64 KiB and counted twice stay under the limit for plain, JSON, colored and random output | Design review, Data Contract Verdict (0.25 to 0.61 MiB) | Reject | - | Contrived input |
| C-06 | An agent with the installed public skill keeps the older text by name | REQ-006 | A user who installed that skill earlier | Its text is older, not harmful | DEC-004, R-03 | Reject | - | Accepted decision; `FU-961-01` ends it |
| C-07 | `computer-engine/server/index.mjs` grows from 783 to 856 non-empty lines | Engineering contract (size) | - | - | E `DESIGN.md`, "One server file, organized by owner" | Reject | - | Deviation recorded in the handoff; the reason holds: the package may have one server module. The new code is one section with a header |

## What I Ran

I ran no check again that the handoff records. `a59c485884` differs from `d3ad6cc557` by one type-only edit, so the runs on `d3ad6cc557` stand.

| Check | Result |
| --- | --- |
| E merged with its new `origin/main` (`86347b6`, autobyteus-935), in a throwaway clone, Node 22.23.1 | Merges without conflict. Both sides changed `computer-engine/server/index.mjs` and its test, in different sections (the command runner; the tools). `npm test`: 265 passed, 1 skipped, 0 failed. `computer-engine.test.mjs`: 91 of 91, four runs of four |
| The test that failed in IMP-09 | It passes on the merged tree in all five runs; autobyteus-935 fixed it |
| `git merge-tree` of the server branch with `origin/personal` | Clean; nothing new on the base |
| Contract version 10 on any other local or remote branch of the server repository | None |
| `scripts/check_secrets.sh origin/personal..HEAD` | Pass |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | The table above; refusals and `COMPUTER_TOOL_FAILED` traced through `coded` and `refused` | None |
| Implementation matches approved supplemental artifacts | 1 | Pass | `extension.json` has the approved texts and parameters; the extension's test compares them with the released ones | None |
| Data contract followed | 2 | Pass | `ComputersContext` as in the design; the host types the answers as `unknown`, so it holds no second copy | None |
| Persisted-data transition decision followed | 2 | Pass | Not affected / directly usable; no migration, no fallback | None |
| Reusable owned structures | 2 | Pass | One `AgentKitRunKind`, one list of roles that serve applications | None |
| Shared-structure tightness | 2 | Pass | `servesApplications` has one meaning; only the kits read the field, and the gateway asks the kits | None |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-004 run through the design's owners in its order | None |
| Off-spine concern clarity | 3 | Pass | Reading JSON text belongs to the gateway | None |
| Task design health assessment preserved | 4 | Pass | AutoByteus holds no text, limit or name list of the extension's tools beyond the role's contract | None |
| Ownership boundary preservation | 4 | Pass | Who is an application's run is asked in one place (`profileKindOf`; the run lookup at call time); the manager still decides about computers | None |
| Existing capability reuse | 4 | Pass | `valueOrJsonText`, the kits and the role-only `ctx` pattern are reused | None |
| Repeated coordination ownership | 4 | Pass | One `kitsFor` for tools and skills | None |
| No unjustified duplication | 4 | Pass | Range of `timeoutSeconds` stands in the declaration and the manager; the design's reason holds | None |
| Empty indirection check | 4 | Pass | `computersContextOf` turns a run's ID into the caller, narrows the manager and gives errors their code | None |
| Authoritative Boundary Rule | 4 | Pass | Both tool routes use the gateway; the extension reaches only `ctx.computers` | None |
| Dependency graph | 5 | Pass | IMP-11: no new reciprocal folder pair, 4 gone, no folder group gained a member. One file (`run-workspace-skills.ts`) joins the existing file group through a type import the design planned; reason recorded | None |
| Visible dependencies | 5 | Pass | `computer-process-binding.ts` is gone. `ctx.computers` is read at each call; `build-studio-server.ts` creates the computers before the kits load and the node listens | None |
| Interface clarity | 6 | Pass | `run` is required on every kit and skill lookup, so no caller can forget it; `resolveOwnSkillBindings` names the integration rule's narrower question | None |
| Separation of concerns | 7 | Pass | See the size audit | None |
| File placement | 7 | Pass | `profileKindOf` stands beside the config it reads | None |
| Flat-vs-over-split layout | 7 | Pass | No new source file | None |
| Naming | 8 | Pass | `general` / `application` are the words the code already used; `GLOSSARY.md` is updated | None |
| Patch-on-patch complexity | 9 | Pass | None | None |
| Test scenarios clear and requirement-aligned | 11 | Pass | The application-run E2E starts all three forms through the application's own routes, also after a definition change and a restart | None |
| Fixtures reusable | 11 | Pass | `loaded-extension-agent-kits.ts` runs the real kits instead of a stub that repeats the rule | None |
| No stale tests retained | 11 | Pass | `computer-tool-contract.test.ts` is removed; its cases moved to the gateway and the extension | None |
| Tests outside the picked groups | 11 | Pass | None: each of the 35 changed test files is in the plan | None |
| Added tests in their group's folder, well named | 11 | Pass | `extension-agent-tool`, `computer-context`, `extension-contract-10`, `extension-agent-kit-application-runs`: folder and name right | None |
| Test catalog | 11 | Pass | IMP-02: OK; no new group or folder needed | None |
| API/E2E readiness | 11 | Pass | What is left to run is listed in the handoff with its reason | None |

## Source File Size And Structure Audit

Files with more than 220 non-empty lines whose size changed or that are near the limit. All other changed files are smaller.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E `computer-engine/server/index.mjs` | 783 | 856 | Pass — deviation recorded, reason holds (C-07) | +81/-3 lines, one section and its line in the contract object | Pass | Pass | None | None |
| `extensions/server-parts/server-part-host.ts` | 316 | 348 | Pass | +35 lines | Pass | Pass | None | None |
| `skills/services/skill-service.ts` | 416 | 418 | Pass | Small | Pass | Pass | None | None |
| `agent-tools/mcp/agent-tool-mcp-catalog.ts` | 364 | 368 | Pass | Small | Pass | Pass | None | None |
| `agent-execution/runtime/process-run-supervisor.ts` | 500 | 500 | Pass, exactly at the limit | None | Pass | Pass | None | None |
| `compositions/build-studio-server.ts`, `extensions/services/extension-manager.ts` | 495 | 495 | Pass | None | Pass | Pass | None | None |
| `agent-execution/domain/agent-run.ts` | 496 | 496 | Pass | None | Pass | Pass | None | None |
| `agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.ts` | 490 | 491 | Pass | Small | Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | No tools for engine 1.0.0. The old names in Agent Package Creator serve the published stable version by decision (DEC-005) and end with `FU-961-01` |
| No legacy old-behavior retention in changed scope | Pass | The five names in chat and journal are the role's contract (DEC-006) |
| Dead code removed in the touched files and modules | Pass | A search for the removed modules, functions and binding finds nothing outside `tickets/` |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the branch except five lines (CR-001)
- Why: a contract version, a new `ctx` field and a new way for applications to get the tools
- Files read: `docs/modules/{extensions,computers,agent_tools,agent_definition,skills}.md`, `docs/custom-application-development.md`, `GLOSSARY.md`, `docs/design-cases.md`, `autobyteus-web/docs/settings.md`, Computer Desk's README, E `README.md`. Corrected in CRR-002: I had written that none still describes the old way
- Left for delivery: CR-001; the two steps of REQ-008 in the release notes (AC-013)

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | Confirmed | The run decides; EAA-01 to EAA-04 |
| MP-002 | Confirmed | `coded`; `computer-context.test.ts` |
| MP-003 | Confirmed | Residual risk, no requirement since SR-006 |

New or reclassified premises: `None`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | - |
| 2 | `Data Contract And Data-Model Tightness` | 10 | - |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | - |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | - |
| 5 | `Dependency Graph And Direction` | 10 | - |
| 6 | `API / Interface / Query / Command Clarity` | 10 | - |
| 7 | `Separation Of Concerns And File Placement` | 10 | - |
| 8 | `Naming Quality And Local Readability` | 10 | - |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | - |
| 10 | `Cleanup Completeness` | 9.5 | CR-001 |
| 11 | `Tests And API/E2E Readiness` | 10 | - |

Overall: 9.95/10. The pass bar of 9.2 is met in every category. Category 10 was corrected in CRR-002.

## Findings

### CR-001 — Five document lines still show the skill lookups without the run's kind

- Severity and category: `Low`, category 10 (`Cleanup Completeness`). Found after CRR-001, recorded in CRR-002
- Protects: REQ-004 (what an application's agent gets), through the design's required `run` argument on every lookup (`design-spec.md`); a document in agreement with the code
- Problem: `autobyteus-server-ts/docs/modules/agent_execution.md:114, 116` and `docs/modules/skills.md:278, 283, 309` write `resolveConfiguredSkillsForAgent(agentDefinition)`, `resolveConfiguredSkillBindingsForAgent(agentDefinition)` and `hasEffectiveSkills(agentDefinition)`. The second argument is required now. `skills.md:293` says so in words. The compiler catches a call written from these lines, so nothing breaks
- Required action: write `(agentDefinition, run)` in the five places
- Owner: delivery's documentation sync; no implementation round

## Follow-ups

- Follow-ups this review added: None. I confirmed that the two older failures are filed: autobyteus-945 `FU-004` (fixed by autobyteus-935) and autobyteus-953 `FU-004` (`test:conversation-order`, the same 8 cases on the base)

## Classification

N/A (`Pass`)

## Recommended Recipient

- `/api_e2e_engineer`, for the merged state; then `/implementation_engineer` for information

## Residual Risks

These are round 1's. API/E2E has since covered Mac, the desktop app, the released stable app and Computer Desk (API-REV-001). Open after round 2: no run has used the merged server with a real engine; Linux x86_64 (DEC-010); a live Claude turn.

- **The package that ships is not the one the live runs used.** E's `origin/main` has the autobyteus-935 change in the command runner that every engine start and stop uses. The merged tree passes its own tests, but no live run has used it.
- **Not run by anyone yet:** Linux; the isolated desktop app and its screens; the released stable app with the new catalog; Computer Desk live; a real Claude turn (the vault's key is used up until 2027-01-01); Antigravity, ACP, Grok and DeepSeek live with the engine's tools; a live Desktop Control call after SR-007.
- **`CMP-05` failed on its expected text** (IMP-22): the call was refused and nothing was left, but the message lacks `RELAY_PEER_UNAVAILABLE`, which the test looks for. The handoff says that OpenAI's error text omits the code and Anthropic's carries it; Claude could not run. I did not trace this further: the change does not touch the relay.
- **MP-003:** an agent with both extensions knows nothing of computers while the Computer Engine is off or not updated, and could do a computer's task on the user's desktop. No approved requirement covers it.
- **DEC-007:** when the catalog lists the new engine is the user's decision at release. From then on, users of the stable app cannot newly install it.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; category 10: 9.5 (CR-001, `Low`)
- Recommended Recipient: `/api_e2e_engineer`
- Notes: round 2, CRR-003. A pass of the source, not of the running product
