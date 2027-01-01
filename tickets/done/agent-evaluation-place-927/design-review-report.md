# Design Review Report

**Part 3, the page Agent Builder, round 2: Pass, overall 9.95/10.** All five findings of round 1 are resolved. The two history reads now tell the web store which conversations are the page's. The state of the page has a small store of its own. Every rule for editing a draft gets the draft it is for. I ran the check for import circles again with the corrected plan and with the edges its stub files left out: no circle grows. One Low is left, a missing row in the table of dependencies (AR-024). Implementation can start.

This report replaces the one of part 1, which passed as ARCH-REV-006 and is delivered. Its history is in the [revision record](architecture-review-revision-record.md).

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md), part 3, SR-084, approved by the user on 2026-12-31 (DEC-064)
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md), E-59 to E-70
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec-part-3.md](design-spec-part-3.md)
- Supplemental Task Artifacts Reviewed: [handoff-architecture-review-part-3.md](handoff-architecture-review-part-3.md); the UI spec `autobyteus-web-design/tickets/done/evaluations-927/ui-ux-spec.md`; `evidence/part-3/contract-probe.test.ts.txt`; `evidence/part-3/planned-imports-2.sh`; `docs/design-cases.md`, Case 102
- Relevant Solution Revision IDs: SR-085, SR-086
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-008`
- Current Review Round: 2 for this design (the ticket's eighth)
- Trigger: the design corrected after ARCH-REV-007
- Prior Review Round Reviewed: ARCH-REV-007 (`Fail`)
- Latest Authoritative Round: 8 (ARCH-REV-008)
- Current-State Evidence Basis: design at `40fd33cc48`; the product code is that of round 1. Read again in full: `chatDraftStore.ts`, `chatLaunchService.ts`, both load actions, the Team rows and their patches, and every writer of history rows. The planned imports were tried twice as stub files with the project's checker. From round 1 still valid: server run creation, both history services, both hosts, right side, left panel. No product build, test suite, live vendor call, phone, Linux or Windows run. The pictures of the UI spec were not compared.

Web paths are relative to `autobyteus-web`, server paths to `autobyteus-server-ts/src`.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`
- Classification rationale reviewed: yes. A new stored file, new API fields, and a refactor of the path on which every New chat starts
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The user approved requirements and UI and was not asked to approve the technical design, so nothing is pending

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: REQ-001, 004, 009, 010, 014, 015, 018 to 022, 024, 026; AC-001, 003, 007, 008, 011, 014 to 016, 019, 021, 022; the UI spec
- Relevant existing behavior and evidence confirmed: titles (E-59), rows and limits, launch and its ways back, stop and delete, right side, folder rule
- Scope guardrail confirmed: yes. The builder's own work, the phone and evaluation instances are outside
- Approved change, preserved behavior, and outside scope understood: yes. New chat keeps its behavior
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: hold; the two wrong ones of round 1 are corrected

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Spines And Target Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | - |
| UC-002, UC-003 | New | Pass | Pass | Pass | Confirmed | - |
| UC-004, UC-007 | New | Pass | Pass | Pass | Confirmed | - |
| UC-009 | New | Pass | Pass | Pass | Confirmed | - |
| UC-011 | New | Pass | Pass | Pass | Confirmed | - |
| UC-016 | New | Pass | Pass | Pass | Confirmed | - |
| UC-012 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-005, 006, 008, 010, 015 | New (builder) | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UI spec | Pass | Pass | Pass | Pass | Pass | The address `/agent-builder/<id>` is replaced, with a reason the user can't see |
| Contract probe | Pass | Pass | Pass | Pass | Pass | - |
| `investigation-notes.md` | Pass | Pass | Pass | Pass | Pass | - |
| `planned-imports-2.sh` | Pass | Pass | Pass | Pass | Pass | Result repeated in this review |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | Design, Current-State Read | - |
| Root cause is explicit and backed | Pass | New chat's store and launch serve one page only; read and confirmed | - |
| Refactor decision is explicit | Pass | Yes, now, as its own first step (Guidance 2) | - |
| Refactor decision is supported | Pass | Ownership Map and Interfaces | - |

## Data Contract Verdict

| Record / Message | Fields: meaning, writer, reader | Identity and lifecycle | Flows walked | Checked against real dependencies | Followed above | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `agent_builder_runs.json` | Pass | Pass | Pass | Pass | Pass | Pass |
| `startedInAgentBuilder` in both create inputs | Pass | Pass | Pass | Pass | Pass | Pass |
| `initialSummary` for a Team run | Pass | Pass | Pass | Pass | Pass | Pass |
| `startedInAgentBuilder` in both history items | Pass | Pass | Pass | Pass | Pass | Pass |
| Storage on this device | Pass | Pass | Pass | N/A | Pass | Pass |

The own file is right: E-60 shows what one unknown key does to the two history files. Run IDs carry a UUID, so an entry left over never meets a later run.

## Persisted-Data Transition Verdict

| Area | Decision | Evidence sufficient? | Choice proportionate? | Migration safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| The new file | `No Migration` | Pass | Pass | N/A | Pass | New data only (E-61). An older app ignores the file |

## Spine Inventory Verdict

| Spine | Readable? | Narrative? | Governing owner? | Naming? | One owner per node? | Off-spine stays off? | Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-101 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-102 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-103 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-104 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-105 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-106 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry point clear? | Internals stay internal? | Bypass controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AgentBuilderRunService` | Pass | Pass | Pass | Pass | Reached through the port only |
| `chatLaunchService` | Pass | Pass | Pass | Pass | Stays the one way from a draft to a run |
| `topLevelRunSources` | Pass | Pass | Pass | Pass | Both its callers take the set they need |

## Existing Capability / Subsystem Reuse Verdict

| Need | Existing area checked? | Decision sound? | New piece justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| "Started from a certain place" | Pass | Pass | Pass | Pass | `ProjectRunService` keeps runs per Project, with a check and a context for prompts |
| Title of a run | Pass | Pass | N/A | Pass | The app's own `summary` |
| Rows, folding, members, opening | Pass | Pass | N/A | Pass | Existing builder, disclosure and selection code; both take their stores as parameters |
| Stop and delete | Pass | Pass | Pass | Pass | Existing store actions, in a new order |

## Ownership Overlap Verdict

| Item | Owners | Design's verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Which runs are the page's | file on the node, `agentBuilderRunsStore` in the web | One owner each side | Pass | - |
| Rules for one draft | `chatDraftStore` → `runDraftEditing` | One | Pass | - |
| Field with its controls | `RunDraftComposer.vue` | One | Pass | - |
| Which run is listed at all | `ApplicationRunVisibility`, internal agents | Separate | Pass | Decided on the node; here only the place differs |
| What the page shows now | `agentBuilderPageStore`, one writer | One | Pass | - |
| Last model on this device | `chatLastModelPreference` | One, two keys | Pass | - |

## Dependency Graph Verdict

Module graph at `40fd33cc48`, checked with `scripts/module-cycles/check.mjs` and stub files:

- With `planned-imports-2.sh`: exit 0, no new pair of folders that import each other, and no web file joins a circle. On the server the new area imports only `persistence`, and only the composition imports it.
- With the edges that the script leaves out (`AgentEventMonitor` to `agentBuilderStore` and `agentBuilderRunsStore`, both workspace views, left panel, strip, `RightSideTabs` with the list of the page, `BuilderWorkRows` with the deletion): the same result.

The planned graph is explicit: `Pass`, with one row missing (AR-024).

| Common Dependency Break | Added? | Evidence | Cause and move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | Both runs above. `agentBuilderRunsStore` and `agentBuilderPageStore` import no store | - | Pass |
| Edge against a spine | No | The load actions tell the store, before the lists are built | - | Pass |
| Lower level depends on a feature | No | New chat never imports the page; the shared part never imports `chatDraftStore` | - | Pass |
| Boundary bypass | No | - | - | Pass |
| Hidden dependency | No | The port follows `run-project-context.ts`: recording throws when unbound | - | Pass |
| Unused or missing edge | Yes, on paper | `AgentEventMonitor` → `agentBuilderStore` | AR-024 | Pass |

Claims about imports: `Pass` (New chat does not know the page; `agent-builder/*` knows no run code; the two small stores are leaves).

## Interface Boundary Verdict

| Interface | Subject clear? | Singular? | Identity explicit? | Generic risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `recordAgentBuilderRunStart`, `isAgentBuilderRun` | Pass | Pass | Pass | Low | Pass |
| `createRunDraftEditing({ isKept })` | Pass | Pass | Pass | Low | Pass |
| `createRunDraft`, `markDraftStarting`, `clearDraftStarting` | Pass | Pass | Pass | Low | Pass |
| `DraftLaunchDeps` | Pass | Pass | Pass | Low | Pass |
| `agentBuilderRunsStore.noteListed`, `.noteStarted`, `.has` | Pass | Pass | Pass | Low | Pass |
| `agentBuilderPageStore.state` | Pass | Pass | N/A | Low | Pass |
| `builderOrder` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership clear? | Decision sound? | Supports the owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/agent-builder/` | Pass | Pass | Pass | Pass | A list of IDs, nothing about runs |
| `components/builder/`, `composables/builder/`, `utils/builder/` | Pass | Pass | Pass | Pass | - |

## Reusable Owned Structures Verdict

| Structure | Evaluated? | File sound? | Ownership clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Draft type, editing rules, field | Pass | Pass | Pass | Pass | One file each instead of a copy |

## Shared Structure Tightness Verdict

| Structure | One meaning per field? | No redundancy? | No overlap? | Core or variant? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Entry of the file | Pass | Pass | Pass | N/A | Pass | `subjectName` and `linkedAt` were rightly dropped |
| `config.agentBuilder` | Pass | Pass | Pass | N/A | Pass | A wish for the create call, like `projectId` |

Derived consumers: `Pass`. I searched every reader of `workspaceGroups`, of the projection and of `topLevelRunSources`; "Who Reads The Lists" covers them. Domain words: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular? | Matches owner? | Re-tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Server files | Pass | Pass | N/A | Pass | - |
| Web files | Pass | Pass | Pass | Pass | All importers of the moved types are named; compared with my own search |

## Subsystem / Folder / File Placement Verdict

| Path | Clear? | Folder matches? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All planned paths | Pass | Pass | Low | Pass | - |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement? | Scope explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The moved rules and the two marks for starting leave `chatDraftStore.ts` and `ChatNewSurface.vue` | Pass | Pass | Pass | Pass | - |
| Parts of the reference that are not taken | Pass | N/A | Pass | Pass | - |

## Legacy / Backward-Compatibility Verdict

| Area | Exists? | Clean cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Whole change | No | Pass | Pass | - |

## Change / Refactor Safety Verdict

| Area | Sequence realistic? | Seams explicit? | Cleanup explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Server, then the extraction alone, then lists, then the page | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present? | Avoided shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Stored file, create call | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Pass`. My own walk:

| Situation | Result |
| --- | --- |
| Start with an agent in the field, team as builder | Recorded, created with the title, noted, context registered, history read, first message, `/workspace` |
| The record can't be written | No run is made; the error is shown |
| Creating the Team fails | He stays on the page. The composed text went to the Team's draft, so his own words and the agent are still in the field |
| The Team exists, its first message fails | He is in the conversation and gets the whole order back (`localUserSubmission.ts`, `restoreDraft`) |
| Single agent, server not reachable | The error and the order stand in the unsent conversation. Sending again still carries mark and title, because both are in the run's config |
| Delete while it works; stop fails; delete refused | Stop, leave, delete; nothing deleted; he is on the page and the row stays |
| Seven conversations of one agent in one folder | All listed; the six others of Workspaces are not pushed out |
| "Archive all" in Workspaces | The server skips the page's runs, also when it checks for active ones |
| He leaves the page with Builder in front | `RightSideTabs` falls back to the first visible tab |
| Conversation in a folder he removed | It stays in the list, as in the Runs view |
| He unfolds a folder in Workspaces | The second read asks for the flag too and tells the store before the lists are rebuilt: none shows there |
| New chat: he leaves a draft while its defaults load; he opens another draft while one is sent | The rules and marks work on the draft they were given; `isKept` and the model choice decide whether a late answer still counts |
| An older history answer comes after a newer one | It is dropped before the store is told, as today; the mark of a run never changes, so an extra note could do no harm |
| A new Team run, its row not read again yet | No stored title: the first message names it, as today. With a stored one it stays |
| The standalone application host | Composes it, has no such file: no run has the mark |

## Material Premise Validation

### MP-007 — A draft of New chat is worked on while it is not the open one

- Related requirement: the approved scope keeps New chat as it is; REQ-001
- Relevant use case: UC-012 and every normal New chat
- Initiating basis kind: `User`
- Independent trigger: he writes a New chat to a team and clicks New chat, or a Draft row, before the members' defaults are read or while the first message is on its way
- Support evidence: the rows of kept drafts under Chat; `stores/__tests__/composer/chatDraftStore.spec.ts:527` ("keeps resolving a kept draft's default model after another chat starts"), `:474` and `:486` (a draft being sent)
- Forward path: `startForDefinition` → `seedTeamMembers` waits for definitions → he opens another draft → `drafts.value.includes(target)` (`chatDraftStore.ts:330`) still finds the first one → its members get their defaults
- Preconditions and consequence: with a rule that only knows the current draft, the kept team draft would start its members with the wrong model
- Reachability: `Reachable`
- Review consequence: AR-021, now resolved. The missing test is written first (Guidance 2)

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. Every category is at least 9.5.

## Findings

### AR-024 — One edge of the event monitor is not in the table

- Severity and category: `Low`, 6 Dependency Graph
- Protects: UC-016, "an old conversation without a builder"
- Problem: the table allows `AgentEventMonitor` only `agentBuilderRunsStore`. The sentence in place of the field also needs "is a builder there", which `agentBuilderStore` decides. `agentBuilderPageStore` can't answer it: it is `closed` while a conversation is open.
- Evidence: Narratives, "No builder"; Ownership Map; the second run of the check, in which this edge closes no circle
- Required update: none before implementation. Import `agentBuilderStore` there, and add the edge to the table when the design is next touched.

### Findings of round 1

| Finding | Status | Checked at |
| --- | --- | --- |
| AR-019 | Resolved | Narratives "Listing", DS-103, Ownership Map, both queries and both load actions in the File Mapping. No third place writes rows from the server |
| AR-020 | Resolved | `agentBuilderPageStore`, one writer, no imports; check repeated |
| AR-021 | Resolved | Every rule takes its draft, `isKept`, the marks, `chatDraftProjectChoice.ts`, the first test |
| AR-022 | Resolved | File Mapping, interface table and walk now say that both hosts compose it |
| AR-023 | Resolved | Limit 2 is gone; E-66 and the walk are corrected |

**The marks for starting** may leave `chatDraftStore`: in the product code only `chatLaunchService` calls them, and they change nothing but the draft they are given. Three test files use them: `chatDraftStore.spec.ts` (four calls), `ChatDraftRows.spec.ts` (three) and the replaced store in `chatLaunchService.spec.ts:25-26`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 9.5 | AR-024 |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 10 | - |

Overall: 9.95/10 (109.5 of 110).

## Classification

N/A, passed

## Recommended Recipient

`/implementation_engineer`, with a note to `/solution_designer`

## Residual Risks

Not findings.

- **The extraction is the riskiest step.** A late answer has two conditions today: the draft is still kept, and its model was not chosen meanwhile. Members check the draft and its target, but not the model. Keep the difference.
- **Teams in Workspaces** keep their stored title from now on too, instead of taking the open member's first message. Intended, and visible outside the page.
- **Name in the first seconds:** until the next history read, at most about five seconds, a single agent's new row shows the first words of the order. It begins with the same name.
- **Closed left panel:** the history is read while the left panel is shown. After a page reload with the panel closed, the page's icon and hand know nothing until it is opened, as the run section today.
- **Folded rows:** folding is kept while the left panel is shown, as in Workspaces.
- **Time:** two projections are built where one was. The design measures it (Risks).
- **Not tried:** real models with the finished page, the pictures, the phone, Linux, Windows.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-008)
- Material-Premise Gate: `Pass` (MP-007 is `Reachable`)
- Score: overall 9.95/10; below 10: category 6 at 9.5 (AR-024)
- Notes: requirements, data contract and main decisions are unchanged. No question to the user is open
