# Code Review Report: autobyteus-1083

T = this ticket folder, W = `autobyteus-web`, S = `autobyteus-server-ts/src`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (approved SR-003, SR-006 and SR-008)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-010)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; approved `ui-ux-spec.md` in `autobyteus-web-design/tickets/done/app-builder-page-1083/`, design code at `83086760`
- Relevant Solution Revision IDs: SR-003, SR-005 to SR-010
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002, ARCH-REV-004
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-005
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-005
- Current Review Round: 5
- Review Scope: `Targeted Delta Review`. IR-005 changes six product files of `W`, all in the area of CR-008 and CR-009, and adds one planned dependency; the rest is the code of round 3, whose checks and evidence are carried
- Trigger: handoff of IR-005 by the implementation engineer
- Prior Review Round Reviewed: 4 (CRR-004, failure origin, Fail); the last scored round is 3 (CRR-003)
- Latest Authoritative Round: 5
- API/E2E report reviewed as context: `api-e2e-execution-coverage-report.md` (API-REV-001); failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Two stored records, two run starts, a socket message, deletion order and the shell change together.

## Review Scope

- Changed implementation and behavior reviewed: `6ae3a48d65..91add45702`; HEAD `9cced44d04` adds evidence and the handoff only. Rounds 1 to 5 together cover `6db0e7a26c..91add45702`.
- Files / areas reviewed: `ApplicationShell.vue`, `MobileApplicationHost.vue`, `useMobileApplicationOpening.ts`, `applicationStore.ts`, `applicationsPageStore.ts`, `runningApplicationsStore.ts`, `W/docs/applications.md`, their specs, the design's new section on SR-010, evidence IMP-17 to IMP-19 with its pictures, and on the node the order of package record, catalog commit and notice.
- Explicit exclusions: the agent package (on `autobyteus-agents` main, `e2f6860536`); live provider and desktop runs, which are API/E2E's.

Checks I ran (Node 22.23.1, HEAD `9cced44d04`, `AUTOBYTEUS_TEST_VAULT` unset):

| Check | Result |
| --- | --- |
| Web: applications, mobile, app builder, builder, pages, app stores, composables, the feed's service, middleware, localization | 159 files, 1,376 passed |
| `check_secrets.sh 6ae3a48d65..HEAD`, `git diff --check`, commit identities | Pass; role identities only |
| Merge with `origin/personal` (`48733a5f14`), tried without changing anything | No conflict |

Reused: IMP-17 (the new tests fail on the old source), IMP-18 (the real components in Chrome with controlled node answers), IMP-19 (types, catalog, hygiene, module cycles), and the results of rounds 2 and 3 for code that didn't change.

### Prior findings

| Finding | Result | Evidence in the current code |
| --- | --- | --- |
| CR-008 | Resolved | Link to a refused app: the detail is null → `ApplicationShell.vue` reads the list → the app is in `unavailableApplications` → name, the card's sentence, and the detail only where the node sends it. Refused while open: the page watches the refusal and shows it. Repaired: it reads the detail again. A detail read that started before a newer list doesn't bring the old app back (`applicationStore.ts`, `appliedListRead`). Phone: name and reason; Try again reads the list again |
| CR-009 | Resolved | `applicationsPageStore.open()` watches the feed's catalog version and, in an owner's window, reads packages and AutoByteus's list (`read(false)`). On the node the package record is written before the catalog commit that sends the notice, so this read already has the new row. A read already running is followed by a fresh one. Not an owner: no such read. `close()` ends it. The feed's store knows nothing of packages |
| CR-001 to CR-007 | Resolved in CRR-002 and CRR-003 | Unchanged since |

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes
- Design spec's use cases and production paths verified against the implementation: Yes
- Design review report and round confirmed: Yes, ARCH-REV-004, Pass; SR-008 (texts), SR-009 (two details) and SR-010 (clarification for CR-008 and CR-009) needed no round
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001, 002, 006 | Confirmed | `pages/app-builder.vue` → `AppBuilderMain` → `BuilderPageFrame` → `appBuilderComposerTarget` → `chatLaunchService` → run stores with `builderPage` | none |
| UC-003 | Confirmed | `AppBuilderMain` holds `builtAppsStore.retain()`; the list joins exact folders; `builtAppState` decides the line | none |
| UC-004, 008 | Confirmed | `useApplicationOpening`: running → in; readiness read → in or settings; a failed read → settings. `/applications/<id>` of a refused app → its name and reason | none |
| UC-005, 013 | Confirmed | `builderRunsStore.pageOf` → `topLevelRunSources.forPage` → `builderRunListStore(page)` → `BuilderWorkRows`; trees held there and in `AgentWorkspaceSurface`. Row: open and unfold, or fold when it is the open one itself (`list.unfolded`, `selectedChild`); the arrow only folds | none |
| UC-007 | Confirmed | `pages/applications/index.vue`, link "Build an app" | none |
| UC-009 | Confirmed as basis | Page, record file and storage keys unchanged | none |
| UC-010 | Confirmed | `applicationLink` → `useApplicationLinks` → `useApplicationOpening`; the phone through `mobileFeatureGate.global.ts` → `MobileApplicationHost`; a refused app → "Couldn't open <name>" and the reason | none |
| UC-011 | Confirmed | See "Points the handoff asked about" | none |
| UC-012 | Confirmed | `useBuilderConversationDeletion`: conversation → each live child → leave → delete | none |
| UC-014 | Confirmed | `commitPreparedCatalogSlice` → revision → feed → `runningApplicationsStore` → `fetchApplications(true)` for every window; in an owner's open Applications page also packages and AutoByteus's list. By event; nothing new polls | none |
| UC-015 | Confirmed | `useOpenNavRowInSight`: shown marked row → open conversation by run ID → first row | none |

### The rows (SR-006 to SR-009)

- **Row and arrow (AC-022):** as the design's table, in code and tests. "Show Task" opens without folding, because it doesn't go through the row's click.
- **What is unfolded (AC-023):** kept per page in `builderRunListStore`, so it outlives the menu in a narrow window, but not a restart. Only a click sets it.
- **The narrow menu:** closed by `BuilderWorkRows` only when an agent's selection keeps the address; otherwise the page change closes it. Folding sends no selection, so it stays open.
- **Motion (AC-021):** the rule "deeper than the folded row" is right: Vue removes hidden rows one by one, and IMP-11 shows the 26 px it prevents. The shared tree and its CSS are unchanged.
- **Reads:** a conversation that delegated nothing asks for nothing.
- **Marked row (AC-024):** right in the rows, and the menu finds the conversation when the marked member is folded away.

- **Only the team folded over the open member:** the conversation's row comes into sight, not the team's. The Solution Designer decided this (design spec, "In sight after a page change"); AC-019 holds.

The points of the first handoff (send into a conversation, deletion, feed, direct opening) are carried from CRR-001, the rest of this section from CRR-002; that code is unchanged.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-6 | UC-004, 008, 010, 014; AC-014 to AC-016 | User | Owner whose App Builder is changing an installed app | Follows the link from an earlier answer, or keeps the app's page or Applications open | Link in the chat; the Applications page; the same link on the phone | Normal | The App Builder installs a broken version → the node refuses it and sends the notice → later it repairs the app | The page names the app and says why, then works again; the card has its source and actions | UI spec and REQ-016; seen on a real node in API-05F and API-05M | Supported Normal Scenario | Use |
| S-5 | UC-005, 015; AC-019, AC-022 to AC-024 | User | Person whose App Builder conversation has a working team | Looks at a member, folds the rows away, goes on elsewhere and comes back | Left menu, then the browser's Back; or "open" on the Task's worker in Projects, while the conversation is still folded | Normal | Member open → arrow folds → another page → Back to `/chat?id=…` with the member still open | The open conversation's row is in sight | UI spec, "The open page's row comes into sight": "when one of the rows below it is open, that one"; "Without a click a conversation is folded" (AC-023) | Supported Normal Scenario | Use |

S-1 to S-4 of round 1 belong to resolved findings (see CRR-001).

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Reality Check | Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-15 | The read after a notice shares `loading` and `error` of `applicationPackagesStore` with the owner's own actions | S-6, during an own install | N/A | Would matter if a failed action lost its message | The install dialog shows the thrown error; reload and remove read `error` directly in their catch; nothing reads `loading` | Reject | | No message is lost |
| C-16 | An app removed elsewhere and installed again while its own page stays open keeps "Application not found" until it is opened again | UC-008 | Needs a removal and a new install elsewhere while someone stays on that one page | Stale page | `ApplicationShell.vue`, the watch on id and refusal | Reject | | Contrived; the approved behavior is refused and repaired, which works |

C-1 to C-14 of rounds 1 to 3 are settled (see CRR-001 to CRR-003).

## Structural / Design Checks

| Check | Cat. | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | CR-008 and CR-009 resolved, this time followed to the last step on the screen; the other paths carried | none |
| Matches approved supplemental artifacts | 1 | Pass | UI spec, "The open page's row comes into sight", as clarified for folds; the refused app's page as in SR-010 and IMP-18's pictures | none |
| Data contract followed | 2 | Pass | `builderPage` replaces the Boolean everywhere; `projectFolder`, `localApplicationId` on both catalog types; the revision is a strict integer | none |
| Persisted-data decision followed | 2 | Pass | The Agent Builder file, path and format are unchanged; a second file beside it; no migration, no dual read | none |
| Reusable owned structures | 2 | Pass | `builderPages.ts` is the one table of page facts | none |
| Shared-structure tightness | 2 | Pass | `BuilderStart { page, title }`; no parallel shape | none |
| Spines preserved | 3 | Pass | DS-001 to DS-008 run through the designed owners | none |
| Off-spine concerns | 3 | Pass | Note, sentences, link rules are pure files | none |
| Design health preserved | 4 | Pass | Refactor as decided; no old path left | none |
| Ownership boundaries | 4 | Pass | `builderConversationStatus` is the one owner of "works"; `buildersOf` of a page's builders | none |
| Capability reuse | 4 | Pass | Existing feeds, run tree, stop, run opening | none |
| Repeated coordination | 4 | Pass | Both pages share frame and draft | none |
| No unjustified duplication | 4 | Pass | The two page files differ only where the pages do | none |
| Empty indirection | 4 | Pass | none found | none |
| Authoritative Boundary Rule | 4 | Pass | Card, list and links call `useApplicationOpening`, never `enterApplication` | none |
| Dependency graph | 5 | Pass | IMP-19: 0 new reciprocal pairs, the same six notices. `applicationsPageStore` → `runningApplicationsStore` is planned in SR-010, and nothing goes back | none |
| Visible dependencies | 5 | Pass | The enum has its own module; `BuilderWorkRows` uses the three stores the design allows | none |
| Interface clarity | 6 | Pass | `readOpenConversation`, `sendDraftToRun`, `resolveApplicationLink` have one subject each; `catalogVersion` is read-only | none |
| Separation of concerns | 7 | Pass | | none |
| File placement | 7 | Pass | As in the design's file mapping | none |
| Flat vs over-split | 7 | Pass | | none |
| Naming | 8 | Pass | "Open", "Settings" and "Improve" everywhere on the desktop | none |
| Patch-on-patch | 9 | Pass | | none |
| Scenarios and assertions clear | 11 | Pass | The send, the deletion order, the unread lists and the link redraw are proved at their decision points; the refusal, the repair, and with real stores the owner, not-owner and closed page and an overtaken read | none |
| Fixtures and helpers | 11 | Pass | `applicationCatalogFixture`, `agentBuilderHistoryFixtures` reused | none |
| No stale tests | 11 | Pass | No retired name left in tests | none |
| Tests outside the picked groups | 11 | Pass | None | none |
| Group folder and name | 11 | Pass | Seven specs in `app-builder`, `application-project-folder.test.ts` in `app-catalog` | none |
| Catalog entries | 11 | Pass | New group and folder lines; check OK (IMP-03, IMP-19) | none |
| Group Evaluation borne out | 11 | Pass | Answers fit the groups' files | none |
| API/E2E readiness | 11 | Pass | Required runs listed in the handoff | none |

## Source File Size And Structure Audit

No changed source file is over 500 effective lines, and none grew by more than 220. The largest and the new ones:

| Source File | Before | After | `>500` | `>220` | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `W/stores/agentTeamRunStore.ts` | 490 | 491 | Pass | Pass | Pass | Pass | none | none |
| `W/stores/runHistoryLoadActions.ts` | 451 | 454 | Pass | Pass | Pass | Pass | none | none |
| `S/application-bundles/providers/file-application-bundle-provider.ts` | 449 | 452 | Pass | Pass | Pass | Pass | none | none |
| `W/stores/agentRunStore.ts` | 439 | 442 | Pass | Pass | Pass | Pass | none | none |
| `S/application-bundles/services/application-bundle-service.ts` | 368 | 381 | Pass | Pass | Pass | Pass | none | none |
| `W/stores/applicationStore.ts` | 285 | 313 | Pass | Pass | Pass | Pass | none | none |
| `W/components/conversation/segments/renderer/MarkdownRenderer.vue` | 270 | 306 | Pass | Pass | Pass | Pass | none | none |
| `W/stores/applicationsPageStore.ts` | 186 | 213 | Pass | Pass | Pass | Pass | none | none |
| `W/composables/mobile/useMobileApplicationOpening.ts` | 167 | 183 | Pass | Pass | Pass | Pass | none | none |
| `W/components/builder/BuilderWorkRows.vue` | 171 | 226 | Pass | Pass | Pass | Pass | none | none |
| `W/stores/builderPageDraft.ts` | 0 | 158 | Pass | Pass | Pass | Pass | none | none |
| `W/components/builder/BuilderPageFrame.vue` | 0 | 134 | Pass | Pass | Pass | Pass | none | none |
| `W/stores/builtAppsStore.ts` | 0 | 93 | Pass | Pass | Pass | Pass | none | none |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The Boolean is gone from schema, stores and tests |
| No legacy old-behavior retention in changed scope | Pass | |
| Dead code removed in the touched files and modules | Pass | |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: App Builder, builder page record, direct opening, catalog revision
- Files or areas likely affected: updated are both module docs, `agent_builder.md`, `chat.md`, `workspace_layout.md`, the glossary, the catalog and `W/docs/applications.md`. Nothing missing.

## Additional Material Premise Validation

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-1 | Confirmed (resolved: `AppBuilderMain` retains the store) | |
| MP-2 | Confirmed (resolved: the link reads the list itself and holds the feed) | |
| MP-3 | Confirmed (Not Reachable) | |

New premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 (7 after CRR-004) | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 10 / 10. Every category is at or above the bar. Category 1 returns to 10 because both findings are resolved in the current code. Categories 3 to 7 and 11 were looked at again for the changed files; 2 and 8 to 10 are carried.

## Findings

None open. CR-008 and CR-009 are resolved; their text is in the version of this report at `6ae3a48d65`.

## Follow-ups

- Follow-ups this review added: None. FU-001 to FU-006 stand as recorded; FU-004 (the one red test) was sent on

## Classification

`Pass`.

## Recommended Recipient

`/api_e2e_engineer`; afterwards a note for information to `/implementation_engineer`.

## Residual Risks

For API/E2E, first the two failed cases on a real node; the fix was checked only with controlled node answers:
- API-05F: the link to a refused app; then the same page kept open while the app is refused and repaired; a window without the owner's rights (no detail); the link on the phone.
- API-05M: the whole card, with source and menu, within 2 seconds, without leaving the window; an app from AutoByteus's list changed by another window.

Then what was still open after API-REV-001: the paired phone (AC-001, AC-009), a finished part back to Ready (AC-007), the desktop walk and the production demo build on this source (DEC-017). Other passed results stand where IR-005 didn't touch them. Carried from round 3, if not done yet:
- Switch between the two builder pages in the real window, both ways.
- The case of CR-007 in the real window at 870x738 and 1100x640, with both folds, and opened from a Task in Projects. IMP-15 had the real panel, but alone and with controlled data.
- Folding in the whole menu: narrow menu, keyboard, a part finishing beside a folded one. The frame check of AC-021 ran with temporary scripts; nothing in the repository would notice if `builderRows.css` stopped working. The design's guidance builds such a check on `tests/e2e/run-list/run-expand-motion-probe.mjs`.
- The three changed application probes were only checked for syntax.
- `origin/personal` is now `48733a5f14`. The branch merges without conflict, but both sides changed `W/generated/graphql.ts` and `W/docs/chat.md`; delivery checks these.
- Use `autobyteus-agents` main for real-app checks. No merge is left there.

## Latest Authoritative Result

- Review Decision: **Pass**
- Findings: none open. CR-001 to CR-009 are resolved.
- Score: 10 overall, every category 10
- Notes: next are the executable checks named above.
