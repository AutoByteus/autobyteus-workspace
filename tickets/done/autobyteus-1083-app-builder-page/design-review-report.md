# Design Review Report: the App Builder page (autobyteus-1083)

`T/` = this ticket folder, `W/` = `autobyteus-web/`, `S/` = `autobyteus-server-ts/src/`, in the worktree
`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1083-app-builder-page` at `6db0e7a26c`.

**Result: Pass, 10 overall. DR-006 is resolved, and so are the two Low findings DR-003 and DR-005. No finding is open.**

## Review Round Meta

- Upstream Requirements Doc: `T/requirements-doc.md` (SR-006, approved by the user 2027-01-02; before it SR-003)
- Upstream Investigation Notes: `T/investigation-notes.md`
- Upstream Solution Revision Record: `T/solution-revision-record.md`
- Reviewed Design Spec: `T/design-spec.md`
- Supplemental Task Artifacts Reviewed: the approved UI specification `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/app-builder-page-1083/ui-ux-spec.md`, the design as code there (`personal`, `5abfcb0d`), `T/contract-check.mjs`. for SR-006 the corrected design `2d228b47` (`AppBuilderWorkRows.vue`, `builderRows.css`, `ui-ux-spec.md:158-166`) and `T/design-review-3.md`
- Relevant Solution Revision IDs: `SR-007` (the answer to ARCH-REV-003), `SR-006` (REQ-018, REQ-019 and their design); before them `SR-005`, `SR-003`
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: SR-007, `/solution_designer`, 2027-01-02. Only the open findings were reviewed
- Prior Review Round Reviewed: 3 (`ARCH-REV-003`, Fail 9.6)
- Latest Authoritative Round: 4
- Current-State Evidence Basis: source read at `6db0e7a26c` (`origin/personal` has not moved); `contract-check.mjs` run again; the module-cycles check run in throwaway clones with stubs of the planned files, twice in round 1 and once more for SR-005. Round 3: the implemented rows read at `ad24a755b4`; the CSS rule of SR-006 tried in a throwaway Chrome on six row situations. Round 4: the selector as the design writes it compiled with the product's Vue compiler. Nothing was run against an AutoByteus

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`
- Classification rationale reviewed: three GraphQL contracts and a feed message change, the run lists of every user pass through the changed rule, deletion stops other runs, the entry into every application changes. All hold in the code
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: a page beside Agent Builder that lists the apps built on this node with their state, starts or continues a conversation about one, and opens an app directly, also from a message
- Relevant existing behavior and evidence confirmed: Agent Builder's stores and its mark, run lists, deletion, the running-applications feed, the app catalog, message links, the phone's app screens, and Task data were opened
- Scope guardrail confirmed: yes. Server rules for stopping, waking and deleting stay; Projects and Tasks stay; the phone has no such page but follows the link
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: all hold, among them `commitPreparedCatalogSlice` as the one commit point, `draft: null` dropping attachments (`W/stores/agentRunStore.ts`, `sendUserInputAndSubscribe`), the phone's route rule (`W/middleware/mobileFeatureGate.global.ts:18`), the delete guard counting a running, initializing or idle direct child, and `delegatedLaunchDraftStore.stop`. The reason for the order in DS-006 is corrected in SR-005

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, 002, 006 | Confirmed | Pass | Pass | Pass (DS-001) | Confirmed | none |
| UC-003 | Confirmed | Pass | Pass | Pass (DS-002 starts at the page) | Confirmed | none |
| UC-004, 008 | Confirmed | Pass | Pass | Pass (DS-004) | Confirmed | none |
| UC-005, 013 | Confirmed | Pass | Pass | Pass (DS-003) | Confirmed | none |
| UC-007 | Confirmed | Pass | Pass | Pass | Confirmed | none |
| UC-009 | Confirmed | Pass | Pass | Pass | Confirmed | none |
| UC-010 | Confirmed | Pass | Pass | Pass (DS-005) | Confirmed | none |
| UC-011 | Confirmed | Pass | Pass | Pass (DS-001b) | Confirmed | none |
| UC-012 | Confirmed | Pass | Pass | Pass (DS-006) | Confirmed | none |
| UC-014 | Confirmed | Pass | Pass | Pass (DS-007) | Confirmed | none |
| UC-015 | Confirmed | Pass | Pass | Pass (DS-008) | Confirmed | none |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `ui-ux-spec.md` and the design as code | Pass | Pass | Pass | Pass: the design says which parts are a stand-in | Pass | none |
| `contract-check.mjs` | Pass | Pass | Pass: runs, all cases ok | Pass | Pass | none |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Feature | none |
| Root-cause classification is explicit and evidence-backed | Pass | Every consumer of the mark names the one page; searched, the list is right | none |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | Needed now, step 1 of the sequence | none |
| Refactor decision is supported by the concrete design sections | Pass | `pageOf`, one table of page facts, one run list per page | none |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `projectFolder` | Pass | Pass: joined with a Project's folder, stored nowhere | Pass | Pass: two built apps, 8 made-up cases | Pass | Pass |
| `localApplicationId` on both records | Pass | Pass | Pass | Pass | Pass (see Residual Risks, 1) | Pass |
| `builderPage` in place of the Boolean | Pass | Pass: at most one page, never changes | Pass | Pass | Pass: nothing keeps the Boolean | Pass |
| `installedApplicationsRevision` | Pass | Pass: counts only together with `nodeInstanceId` | Pass | Pass: a list read after the commit sees the new catalog | Pass | Pass |
| App note | Pass | Pass: one owner composes and parses; hiding it in `presentSentUserMessage` covers the message and the run title | Pass | Pass: 12 round trips | Pass | Pass |
| App link | Pass | Pass: short id resolved on showing and on clicking, `several` is an answer | Pass | Pass: 5 cases | Pass | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `agent-builder/agent_builder_runs.json` | Directly usable | Pass: name, shape and reader stay | Pass | N/A | Pass | |
| `app-builder/app_builder_runs.json`, new | Starts empty | Pass | Pass: a file of its own keeps an older AutoByteus from listing these runs under Agent Builder | N/A | Pass | |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Governing Owner Clear? | Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Stays Off? | Secondary Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-001b | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass: the page retains, not its tab | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return-Event | Pass | Pass | Pass | Pass | Pass: the rows and the heading hold the trees | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass: the first link shown has the list read | Pass | N/A | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-007 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-008 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Risk Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `useApplicationOpening` | Pass | Pass | Pass | Pass | The remaining direct calls of `enterApplication` (`RunningApplicationRows.vue:27`, `ApplicationOwnedRunNotice.vue:41`) are for running apps; the settings page has its own rule with unsaved edits, as the design says |
| `builtAppsStore` | Pass | Pass | Pass | Pass | |
| `RunningApplicationsFeed` | Pass | Pass | Pass | Pass | |
| Port `run-history/domain/builder-page-runs.ts` | Pass | Pass | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Mark of a page's runs, run list, rows of delegated runs, stop of a child, readiness, message with `draft: null` | Pass | Pass | N/A | Pass | All exist and do what the design says |
| Tell windows of changed apps | Pass | Pass | N/A | Pass | The feed compares whole messages, so a new number is sent |
| Note in a message | Pass | Pass | Pass | Pass | |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Installed apps changed | `definitionChanges` notice; catalog | One owner: the catalog | Pass | |
| Can be entered | `ApplicationShell`; `readApplicationLaunchReadiness` | Separate | Pass: only the shell knows unsaved edits; a change to those touches it alone | |
| Team at work, working | `builtAppState`; `builderConversationStatus` | Separate | Pass: idle counts for the line only | |
| Which definitions are a page's builders | `builderPageDraft`, `builtAppsStore` | One owner: `buildersOf` | Pass | |
| An app's open conversation | DS-001b, the state table | One owner: `builtAppsStore` | Pass: the highest Task key | |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs --base 6db0e7a26c` (typescript 5.9.3, type-only imports included) in a throwaway clone with stubs of the
planned files. Round 1, SR-004 as designed: exit 1, two new pairs of web folders. Round 2, SR-005 as designed, with `buildersOf.ts` as a file of its own, the
page table read by the tabs, menu, gates and leaf stores, and `builtAppsStore` on the Project feed: **exit 0, no new pair, no group of files or folders larger.**
The server's file group stays at 454.

The planned graph is explicit: `Pass`. SR-007 lists the missing edges and the two of SR-006; all point to lower stores and close no circle

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No | Checked with stubs: no new pair | The rule over stores stands in `stores/`; the builders' rule is pure and is given the definitions | Pass |
| An edge pointing back against a spine | No | | | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No | The page table and `buildersOf` import no store; now a rule in Dependency Rules | | Pass |
| A boundary bypass | No | | | Pass |
| A hidden dependency | No | The process-wide binding of the record stays as it is: bound at composition, a start without it is refused | | Pass |
| An edge no spine step uses, or a missing one | No | | | Pass |

Claims about imports: `builderRunsStore` and `builderPageStore` stay leaves: `Pass`. `builtAppsStore` does not import `appBuilderStore`: `Pass`.
`runningApplicationsStore → applicationStore`, not back: `Pass`. `useMarkdownSegments` and `sentUserMessage` import pure files only: `Pass`.

## Interface Boundary Verdict

| Interface | Subject Clear? | Responsibility Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `recordBuilderPageStart`, `builderPageOf` | Pass | Pass | Pass | Low | Pass |
| `catalogRevision()`, `onCatalogChanged` | Pass | Pass | N/A | Low | Pass |
| `pageOf`, `useBuilderRunListStore(page)` | Pass | Pass | Pass | Low | Pass |
| `sendDraftToRun` | Pass | Pass: one sequence, in the order the code needs | Pass | Low | Pass |
| `builtAppsStore.retain()`, `readOpenConversation(applicationId)` | Pass | Pass | Pass: full app id | Low | Pass |
| `sendUserInputAndSubscribe(…, { attachmentDraftOwner })` | Pass | Pass | Pass | Low | Pass |
| `resolveApplicationLink` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear? | Decision Sound? | Supports The Right Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/builder-pages`, `S/application-bundles`, feed | Pass | Pass | Pass | Pass | |
| `W` builder, app builder, applications | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Repeated Structure | Evaluated? | Shared File Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Page facts, `BuilderStart`, `BuilderPageRunRoot` | Pass | Pass | Pass | Pass | |
| Draft of a page, page frame | Pass | Pass | Pass | Pass | |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Controlled? | Core Vs Variant Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `builderPage` | Pass | Pass | Pass | N/A | Pass | |
| `BuilderStart { page, title }` | Pass | Pass | Pass | N/A | Pass | |

Derived consumers listed with a decision for each: `Pass`. One meaning per domain word: `Pass`

## File Responsibility Mapping Verdict

Compared with every file that names Agent Builder in both packages. Source files: complete.

| File | Singular And Clear? | Matches The Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Server mapping | Pass | Pass | Pass | Pass | |
| Web mapping | Pass | Pass | Pass | Pass | `BuilderList.vue` and `pages/agent-builder.vue` stay Agent Builder's own; not listed, and that is right |
| Documents | Pass | Pass | N/A | Pass | The three missing ones are in Change Scope |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Clear? | Folder Matches? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New and moved files | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item / Area | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Boolean, its functions, per-page getters, "opens its page first", `hasMenu` | Pass | Pass | Pass | Pass | No dead code found in the touched files |

## Legacy / Backward-Compatibility Verdict

| Area | Exists? | Clean-Cut Removal Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| GraphQL, feed message | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic? | Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Step 1: one rule for two pages, no visible change | Pass: every consumer is in the mapping and the existing tests guard it | Pass: none needed | Pass | Pass |
| Steps 2 to 7 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Avoided Shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Note, feed message, folder rule, two pages, link | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass`. The walks of round 2 stand.

Walked for SR-006, against `BuilderWorkRows.vue`, `AgentRunTaskRows.vue`, `useRunListDisclosure`, `useWorkspaceHistorySelectionActions` and `agentRunCollaborationStore`:

| Case | Result |
| --- | --- |
| Row's click: conversation not open; its team or member open; open itself; without rows; Enter | Pass. `onOpenAgentRun` returns from a member to the conversation itself; `selectedChild` is null again once a finished part's row is gone, so the next click folds |
| The user is on another page (Projects) and clicks the row of the conversation he had open | Pass. `builderRunId` is null there, so it opens and unfolds |
| Settings are open in the center, click on the open row | Pass. The toggle shows the chat itself, because nothing is selected |
| Narrow window: open, fold, close and open the menu | Pass. The state is in the store; only opening emits `run-selected` |
| Task line located from a page without a right panel | Pass. `open-run` opens, doesn't fold |
| Next part's team; conversation begun; message from the page; restart | Pass |
| Unfold for the first time and again; rows hidden before | Pass. The rule reaches the clone Vue measures on, so no row is moved |
| Fold the conversation by its arrow or row | Pass. `v-show`, no row leaves |
| Fold the team's own arrow, no member has handed work on | Pass: gone at once |
| Fold the team's own arrow, a member has handed work on; fold that member's arrow | Pass since SR-007: gone at once (DR-006) |
| A part is finished; handed-on work is finished | Pass: fades |

## Material Premise Validation

### `MP-1` — the App Builder page shows, while its tab Apps does not

- Related approved requirement: REQ-004, REQ-013; AC-007, AC-010; the specification's "Right side not in sight"
- Relevant use cases: UC-003, UC-011
- Initiating basis kind: `User`
- Trigger: in a narrow window he opens the drawer, clicks an app, and the drawer closes by design; or he closed the right side before
- Support evidence: specification lines 114 and 255 to 269 (VIS-011, 012, 025); AC-020 names 870x738
- Forward path: `AppBuilderApps` `choose` closes the drawer, the tab's content is unmounted, the field with the app stays on the page
- Consequence: what only the list kept fresh is no longer kept; the field decides from it between "continue" and "new conversation"
- Reachability: `Reachable`
- Review consequence: DR-001, resolved in SR-005

### `MP-2` — a phone shows an app link and never opened Applications

- Related approved requirement: REQ-005, AC-009
- Relevant use case: UC-010
- Initiating basis kind: `User`
- Trigger: on the phone he opens the conversation in which the App Builder wrote the link, and taps it
- Support evidence: UC-010, approved
- Forward path: only `MobileApplicationsScreen.vue:83` and `useMobileApplicationOpening.ts:84` read the app list on the phone, both after Applications or an app was opened; DS-007 skips a list that was never read; the phone's address needs the full id, the link has the short one
- Consequence: the short id cannot be turned into an app
- Reachability: `Reachable`
- Review consequence: DR-001, resolved in SR-005

### `MP-3` — stopping the team makes the conversation hand the part out again

- Related requirement: REQ-014
- Use case: UC-012
- Initiating basis kind: `System`
- Trigger claimed: the team's stop
- Support evidence: a stop only announces a status (`TaskWorkerStatusNotice.stopped()`); no message goes to the delegating run
- Forward path: none from the stop alone; a message of the team already on its way is a coincidence of its own
- Reachability: `Not Reachable` from the stop itself
- Review consequence: no finding. The design adds no mechanism for it, only an order that is right in any case

### `MP-4` — a member of the building team has handed work on, and the user folds the team

- Related approved requirement: REQ-018, AC-021, DEC-016
- Relevant use cases: UC-005, UC-009, UC-013
- Initiating basis kind: `User`
- Trigger: a part is being built, its team is unfolded, he clicks the team's own arrow. AC-021 names this click
- Support evidence: the App Builder gives every part to `/software_engineering_team` (its skill `app-building`, "Worker"). Its members have `delegate_task` and use it for work outside
  the team; its Solution Designer involves another team that way when asked (its `agent.md:23-25`), as for the corrected design of this ticket (`solution-revision-record.md`, the new Product Team). The tree shows handed-on work under the member (`runTreeDisplayRows.ts`, `visit`)
- Forward path: fold -> the members and the handed-on row leave the same tree -> that row has `data-delegated-run-kind` `task_team` or `task_agent` -> the rule takes it for a finished part
- Consequence: nothing is hidden at once; every row fades and closes in 200 ms and the rows below slide up
- Reachability: `Reachable`. One condition beyond the named click, and it lasts as long as the handed-on work
- Review consequence: DR-006, resolved in SR-007

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`: every category is 10, no finding is open, and the design is ready for implementation.

## Findings

None open. Resolved: DR-001, DR-002, DR-004 (`ARCH-REV-002`), DR-003, DR-005, DR-006 (`ARCH-REV-004`). The evidence is in `architecture-review-revision-record.md`.

DR-006 was: work that a member handed on was taken for a finished part when the team or the member was folded, so all rows faded (REQ-018, AC-021, DEC-016). What the rule has to do,
for the browser check:

| What leaves | Wanted |
| --- | --- |
| Team folded, with or without handed-on work of a member | gone at once |
| Member's own arrow folded | gone at once |
| Part finished; handed-on work finished; part finished beside a folded part | fades in 200 ms |

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | |
| 2 | `Data Contract And Persisted Data` | 10 (carried from ARCH-REV-001) | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 (carried from ARCH-REV-001) | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 (carried from ARCH-REV-001) | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 (carried from ARCH-REV-001) | |
| 11 | `Design Walk` | 10 | |

- Overall: `10` (110 / 11). Categories 1 to 4 and 7 to 10 are carried from ARCH-REV-002; SR-006 and SR-007 were checked against them and change none

## Classification

None. No requirement is open.

## Recommended Recipient

`/implementation_engineer`; a short note to `/solution_designer`

## Residual Risks

None of these is a finding.

1. `readOpenConversation` must not take an empty answer for "no open part": `projectTaskStore.fetchTasks` and `refreshTasks` return `[]` when a later read or a write overtook them
   (`W/stores/projectTaskStore.ts`, `read`). Decide from the list the store holds after the read, or read again.
2. The same decision needs the run history. When its first read is still under way or failed, wait for it or treat it like Tasks that can't be read; otherwise a second conversation starts.
3. New chat conversations outside the newest six (the design's own risk): accepted. It needs six newer chats with the App Builder in the same folder while the older one still has open work.
4. A home folder behind a symbolic link (the design's own risk): accepted; to be seen with a real app.
5. DS-001b and DS-006 were read, by the designer and by me, and not run. The design asks for both in the real run.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10/10`, no category below 10
- Notes: the folding rule is proven on rows with the product's attributes, not in the built page. AC-021's browser check, with a member that has handed work on, covers that.
