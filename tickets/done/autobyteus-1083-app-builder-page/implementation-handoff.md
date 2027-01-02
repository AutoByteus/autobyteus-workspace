# Implementation handoff — autobyteus-1083 • IR-005

## Upstream Artifact Package

T = this ticket folder, W = autobyteus-web, S = autobyteus-server-ts. requirements-doc.md approved SR-003 with SR-006 and SR-008, investigation-notes.md, solution-revision-record.md, design-spec.md SR-010, solution-handoff.md, contract-check.mjs. Independent architecture review selected and passed, design-review-report.md and architecture-review-revision-record.md, ARCH-REV-002 and ARCH-REV-004. Approved visual package: autobyteus-web-design at 83086760, tickets/done/app-builder-page-1083/ui-ux-spec.md and visual-references. IR-004 passed CRR-003. API-REV-001 failed at 85.0%; see api-e2e-execution-coverage-report.md, api-e2e-coverage-investigation.md, api-e2e-revision-record.md and evidence/API-05-refusal.txt. Failure origin: code-review-report.md and code-review-revision-record.md CRR-004. DEC-017 in evidence-decision-DEC-017.md. SR-010 clarified DS-004/005/007, including MobileApplicationHost; existing approvals and classification stand, no new architecture review.

## Current Implementation Summary

**IR-005, source 91add45702 on 6ae3a48d65**. Two implementation-owned Local Fixes after failure-origin review. Return for independent source review, Large / High, no delivery revision.

- **CR-008 (High, API-05F):** ApplicationShell distinguishes refusal from absence with the localized installed list; a cold null detail prompts a list read. The existing error panel shows the name, useApplicationRefusalReason and only the diagnostic the node supplied (S/src/api/graphql/types/application.ts:119–124 sends null except to the owner). No setup or activity for the refused version. A repair reloads details at the same address. applicationStore keeps a newer list authoritative over a late detail response. On the phone, useMobileApplicationOpening supplies one name to the failure message, accessible heading and tile in MobileApplicationHost. No icon asset, diagnostic or readiness read for the refused app. Try again rereads the catalog.
- **CR-009 (Medium, API-05M):** runningApplicationsStore exposes a computed catalog version (node instance and revision). Only applicationsPageStore watches that value during an open visit, and only the owner requests package sources/actions and the node's in-memory listing. No second feed, no signed-list download on notice. If opening, focus or another notice already started a read, follow it with a fresh one if this visit and permission still hold. Leave or rebind releases the watch. The ordinary catalog stays live for other clients. W/docs/applications.md covers both cases.

IR-004 source 7584353503 on 5f7d379fff. CRR-003 passed this correction.

**CR-007:** When the page changes, useOpenNavRowInSight measures the last marked row with height, skipping rows leaving the accessibility tree. If a conversation or team is folded over its open member, the menu uses the button of the conversation with the current builder run ID, not the first conversation or the folded team. Otherwise the first row still counts. This corrects the choice of rectangle, not selection, disclosure, aria-current or when to follow the page. Local implementation defect in the existing owner; no refactor, dependency, data or shared component change.

Cumulative work:

- REQ-018 / AC-021: both lists use scoped builderRows.css. AgentRunTaskRows stays mounted behind v-show, with the actual collaboration flag so a conversation without delegation needs no view read. No changes to the common tree, leave CSS, Runs, Projects or Workspaces.
- REQ-019 / AC-022–024: BuilderWorkRows opens an agent's own conversation and unfolds it. When that conversation itself is open with children, it toggles and shows chat without selecting. The arrow toggles only. A Task's open-run goes straight to the opener. Keep selected for the tree, but mark the parent current only without a selected child. A same-address agent selection closes the narrow menu explicitly. Both top buttons expose disclosure state when expandable. Agent disclosure is an in-memory Set in builderRunListStore(page); no new storage or migration. Team policy stays with useRunListDisclosure and onSelectTeam.
- SR-008, REQ-002 / DEC-007: AppBuilderMain chooses improve; both languages use way.improve and way.improveText. Create remains the only heading when no apps are available. Updated W/docs/agent_builder.md. No change to continuing a run.
- IR-002 (343db5aa21) and IR-003 (13b9418378) were reviewed together. CRR-002 confirmed the six earlier fixes below.

| Local fixes | Implementation and results | Check |
| --- | --- | --- |
| CR-001 (UC-001/003/009) | Both pages let useBuilderSide acquire the tab, visibility and page state **on mount**, after the previous Nuxt page releases them. Only the matching start surface remembers a close. Ready pages switch in both directions without resetting each other's tab, stored preference or the chat panel. | IMP-06 |
| CR-002 (UC-015) | AppLeftPanel passes the actual builderRunId to useOpenNavRowInSight; follow route.path and that id only. Details and ordinary chat query changes leave a scrolled menu alone. | IMP-06 |
| CR-003 | S/src/api/graphql/types/builder-page.ts owns GraphQL registration and field metadata; agent, team and history use the same registered enum. The Team-only schema no longer depends on history. | IMP-07/09 |
| CR-004/005/006 (UC-004/008/009/015) | Open and Settings terms in English and Chinese and their tests; removed an unused generated Configure title. The desktop probes use current wording. Correct field/prop comments, GraphQL descriptions and regenerated types. W/docs/applications.md covers direct opening, settings and live updates; phone terminology preserved. Updated the two page-store and deletion comments and S's per-page file comment. | IMP-06/08/09 |

Wider units found two additional stale fixtures: the platform isolation catalog double lacked the methods the new feed requires, and AppLeftPanel.navigation assumed one builder list. The double now represents a fixed catalog and the nav assertion checks both lists under their own labels. No product behavior change for either. The new squares-plus icon was missing from the offline shell bundle. Regenerated the bundle and verified it against source. The one independent failure also present on the base is FU-004 (reported to Solution Designer).

IR-001 baseline: Both low review points handled. DR-003: no time of assignment is stored, so the highest numeric Task key with a root among open parts decides, including if its sender no longer exists. DR-005: builtAppsStore retains projectChangeFeed, useApplicationLinks reads applicationStore and uses useApplicationOpening and the running-applications feed; BuilderWorkRows and AgentWorkspaceSurface hold run trees.

## Routing Classification

task_size **Large**, architectural_risk **High**, confirmed per design-spec.md “Task Size And Architectural Risk”. The running-app feed, both history reads, two run starts, persisted page identity, deletion order and shell change together. Independent Code Review, not the direct route. SR-006–010 addressed the new requirements and design details, with no change in classification. No base merge. IMP-19 found origin/personal at 48733a5f14, merge base 6db0e7a26c. No IR-005 file overlap. For later integration, the wider branch and target both changed W/generated/graphql.ts and W/docs/chat.md; check generation, chat, mobile and agent startup where the changes meet. No publication or changes in autobyteus-agents.

## Reviewed Behavior Implementation Trace / Key Files

| UC | Outcome | Path (relative to W unless marked) | Check |
| --- | --- | --- | --- |
| 001, 002, 006, 007 | New page, package/update hint, apps in a draft, title, first request with exact folder | pages/app-builder.vue, components/{appBuilder,builder}, stores/{appBuilderStore,builderPageDraft}, composables/builder/appBuilderComposerTarget, utils/appBuilder, utils/conversation/sentUserMessage, pages/applications/index.vue | IMP-02/04/10/12 |
| 003 | Exact Project match, localized list including refused apps, open work, live state and ideas, independent of drawer | S/src/application-bundles/{providers,utils}, S/src/api/graphql/types/application, stores/builtAppsStore, utils/appBuilder/builtAppState | IMP-01/02/04 |
| 004, 008, 010 | Open directly without a start during readiness; settings, card menu, app links and phone route | components/applications, composables/useApplicationOpening, useApplicationLinks, useMarkdownSegments, MarkdownRenderer, middleware/mobileFeatureGate.global; ApplicationShell, applicationStore, useMobileApplicationOpening, MobileApplicationHost: refused targets and retry | IMP-02/17/18; real rerun pending |
| 005, 009 | Both pages retain distinct conversations, choices, drafts, tabs, histories and buttons. Phone treats them as ordinary runs. | S/src/{builder-pages,compositions,run-history,agent-execution,agent-team-execution,api/graphql}, graphql, stores/{builderRunsStore,builderRunListStore,topLevelRunSources,runHistory*}, useRightSideTabs, useShellPrimaryNavigation, AgentEventMonitor and workspace views | IMP-01/02/03/10/11 |
| 011 | Fresh read; on an overtaken answer use the authoritative list, refuse to guess on unread history; existing chat keeps its own draft and receives files | stores/{builtAppsStore,agentRunStore}, services/chat/sendDraftToRun, RunDraftComposer | IMP-02; API-06 |
| 012, 013 | Delegated rows, row and arrow click behavior, folds, hand, combined activity, stop before leaving/deleting | BuilderWorkRows, builderRows.css, stores/builderRunListStore, AgentWorkspaceSurface, stores/builderConversationStatus, useBuilderConversationDeletion; existing Task rows, Messages, member selection and closure | IMP-02/10/11; API-06 |
| 014 | Notify on catalog commits and refresh observed lists on revision or node change | S/src/application-bundles/services/application-bundle-service, S/src/application-orchestration/services/running-applications-feed, stores/{runningApplicationsStore,applicationStore,applicationsPageStore}: available entries, owner menu and source follow too | IMP-01/02/03/17/18; real latency pending |
| 015 | Show the deepest visible marked row or the open conversation by ID; stop following after user input | AppLeftPanel, composables/layout/useOpenNavRowInSight | IMP-06/09/14/15; API-06, desktop pending |

## Task Design Health Assessment / Legacy / Persisted Data

Feature, Shared Structure Looseness, Refactor Needed Now. Matched the reviewed decision, stayed within Scope Guardrail. Replaced Boolean policy with nullable builderPage, leaf page facts, shared frame and per-page lists. No parallel old path or compatibility wrapper; removed the former service/store/port, Boolean, old projections and unnecessary menu gate. No other dead code found. Generated schema output excepted, no production file over 500 effective lines or delta above 220. No principle exceptions. **Directly Usable — No Migration** (design-spec.md, persisted data): original agent-builder/agent_builder_runs.json format, reader and path unchanged, second independent app-builder/app_builder_runs.json; unit round-trip and restart. No change to stop, wake or server deletion rules.

### Module cycle dispositions

No new reciprocal pair. Six review notices accepted:
1. S file group: feed imports only the service **type** for the narrow catalog notification port; the binding is by constructor, no runtime dependency back.
2–4. S folder groups at depths 1, 2 and 3: builder-pages replaces agent-builder with the existing logging/file update utilities, run-history domain type and composition binding. No import of run-history services from the record.
5–6. W at depths 2 and 3: utils/appBuilder holds pure rules and depends on a Project type and the existing pure status predicate. Stores, composer and sent-message presentation use them, no store import in those rules.

## Environment Or Dependency Notes

macOS arm64, Node 22.23.1, pnpm 10.28.2, 2027-01-02. Frozen install without lifecycle scripts, server prepare:source and Nuxt prepare, no dependency change. Throwaway CODEX_HOME, no real provider or user node/data. High host load (one-minute regularly above 20): narrower, serial checks, single-worker web tests, generated from current source schema without running a server. SDK dist output not part of the change.

## Test Impact Plan

### IR-005 pre-edit plan (API-REV-001, CRR-004, SR-010)

- API-05F and 05M (evidence/API-05-refusal.txt): with an app in use, its builder can install a bad version and repair it. The person follows an earlier link or keeps Settings or Applications open while this happens. A notice can arrive during opening or a focus read; its answer may predate the install. This is ordinary use, not a simultaneous-click assumption. Preserve the missing-app, failed-read and running-app cases, listing freshness on explicit Refresh, non-owner access and navigation away.
- Listed app-pages (88), phone (117), app-builder (8), app-catalog (24), app-config (16), others (59). Rule 3: searched across tests, including gated probes, for the shell, mobile opening, page and running stores, packages, listing, detail and list reads, refused apps, revision, errors and card details. No contract, selector, wording or name removed. 7584353503..6ae3a48d65 is review, tests/catalog and evidence, no product change. Previous group picks and exclusions below stand. No change to runtime readiness, shared types, server queries, setup, install actions, run state or infrastructure.
- **Add** app-pages: real catalog with ApplicationShell (UC-004/008, AC-015): refused vs absent, owner detail vs null, healthy → refused → repaired without reopening and a fresh detail. Real page with real stores (UC-014, AC-014,016): feed revisions and an old pending answer, folder source/menu and listing, denied window, closed page. **Needs Update** shell/page fixtures for the real reads. **Add / Needs Update** phone: MobileApplicationHost for a refused link and retry after repair without detail or premature readiness (UC-010, AC-009/015). First demonstrate failures on the old source.
- **Still Valid**, run reached callers: app-pages card, setup/shell, catalog, running, page and focus cases, app-catalog packages and listing, phone host and list, app-builder Opening. Type and repository gates; narrow rendered checks with controlled node boundaries. **Still Valid**, reuse unchanged work: other hits cover the node-side owner filter, server internals and unrelated not-found errors, app-config setup, offline shell, unrelated mobile views, kept launches, strip and run history, or existing whole-repo guards. A Settings detail read can itself return after a refusal notice; **Add** app-pages applicationStore case to protect the newer list from that old answer. No further crosscut. API/E2E owns reruns on a real node (05F and 05M first, two-second limit), paired phone, remaining desktop/demo checks per DEC-017; its probe edits stay intact.

- Rendered feedback: **Add** the real phone heading and neutral initials (MobileApplicationHost, approved SR-010 clarification), **Still Valid** phone language and MobileRemoteAccessShell callers; search also finds phone 781/986/789/98/1001 probes (downstream) and an unrelated Info dialog. **Add** distinct Pinia action receivers for open and close: unlike the unit environment the devtools wraps each action separately, and the first browser check found a retained subscription.

### IR-004 pre-edit plan (CRR-002, CR-007)

- 5565c7174c..5f7d379fff is the reviewer's report, index and reproduction, no source changes or merge. S-5 is ordinary use (UC-015/005, REQ-017, AC-019/024): after checking a member's work, fold the conversation or just its team to make room, look elsewhere, then Back in a short menu. No timing constraint. Preserve the selected member and fold state. The designer clarified DS-008: deepest shown open row, else the conversation found by ID, not an unmarked folded team.
- Catalog rule 3. Listed web-shell (menu scrolling), agent-builder and app-builder (both lists), composer and app-pages (draft and running app rows), workspaces, run-list, collaboration and teams (adjacent selection and delegated rows), others (whole-tree checks). Searched tests and probes across packages for useOpenNavRowInSight, data-nav-active, app-left-panel-primary-nav, AppLeftPanel, BuilderWorkRows and builder-work. No name or API retired. **Add** the real rows to useOpenNavRowInSight.spec.ts with both folds and the shown-member control; keep its manual-scroll/query test. **Still Valid:** AppLeftPanel navigation and workspaceSelectionComposition mount the caller. Run these with the sight spec; the real rows exercise disclosure. Add an isolated rendered check with real layout, including the first-row case.
- Remaining hits **Still Valid**: the separate row, primary navigation, section resize, layout, mobile, desktop probe and Agent Builder page assertions cover unchanged behavior, not which box is measured. Reuse earlier component, interaction, motion, server and architecture results. Recheck type and repository gates. No changed server, storage, generated files, CSS, shared tree, display logic, environment, providers or shared test infrastructure; other group decisions below stand. Integrated shell and permanent AC-021 browser coverage remain for API/E2E.

### IR-003 pre-edit plan (SR-006/007, ARCH-REV-004)

- Starting from ad24a755b4: diff from 343db5aa21 is documents/evidence only. No base merge. Keep prior implementation and review evidence except the builder row, list state, affected shell assertions and web source gates. No changed server, desktop process, schema, shared tree, run-list, storage format, probe infrastructure or provider behavior. The remaining groups and exclusions below stand.
- Ordinary journey (AC-021–024): someone opens the app conversation to check progress, unfolds the team and its member to see who is working on a part, returns from a member and keeps or folds the list. That member handing work on, and that work finishing, both happen in normal use. No forced timing; measure the first frame and the 200 ms close. A narrow window remounts the list when reopened. Also check the Agent Builder team path.
- Catalog rule 3. Listed agent-builder, app-builder, run-list, collaboration, workspaces, projects, run-history, teams, web-shell, others. Searched all test/probe paths for BuilderWorkRows, builderRunListStore, useBuilderRunListStore and builder-work (5 hits), plus AgentRunTaskRows, tree-row-move and tree-row-leave. No retired interface. agent-builder: extend BuilderWorkRows.spec.ts for shared disclosure, marking, Task vs row clicks and remount; membership and list specs Still Valid. app-builder: cover its choices in the same shared spec; existing start and page specs Still Valid. web-shell AppLeftPanel.navigation (event routing) and Agent Builder page probe Still Valid.
- Run-list, collaboration, workspaces, projects, teams and run-history are neighbors: keep the tree, leave, Task, selection and disclosure specs unchanged. Others: rerun web gates. Add a scoped Nuxt/Chrome rendered check using the approach of run-expand-motion, including a negative control without the fold rule. API/E2E owns permanent probes and full journeys.

### IR-003 additions while implementing (SR-008/009)

- SR-008: app-builder text only. Search of non-ticket sources, tests, probes and docs for appBuilder.way.continue, continueText, the old English and Chinese sentence and AppBuilderMain found the two message files, the ways list feeding BuilderPageFrame and the main-page spec. No doc or test quoted the old copy; add assertions in AppBuilderMain.spec.ts for both locales, Create alone with no apps, and refresh the rendered check. Keep existing agent and shell wording cases. Include web localization checks.
- SR-009: no additional group. Extend the earlier AC-021/023 checks through removal of all leaving rows, negative controls for move and depth rules, and the same-route drawer close. No change to menu events or shared tree/disclosure APIs.

### IR-002 pre-edit plan (CRR-001)

Diff 88eba14167..b1e1878230 is ticket documents only. Reuse unchanged IMP-01–05 and the reviewer's runs except where the fixes reach them. All four scenarios S-1–4 in code-review-report.md apply: a person switches directly between builder pages, opens an agent detail after scrolling, or reads a setup or replacement notice. A Team-only schema is built by its owner test. No unusual timing required.

- Rules 3/4: agent-builder, app-builder, web-shell, composer. rg of useBuilderPageStore/useBuilderSide/useStartSurfaceTools/useShellPrimaryNavigation/AppLeftPanel/useOpenNavRowInSight found 17 web specs. Still Valid; add a NuxtPage transition test and a path vs query plus builder-run scrolling test in their groups.
- Rules 3/5: teams, agent-runs, run-history, app-pages, app-catalog, app-config. Search for BuilderPage, inputs and types, plus noticeEffect, unavailableModelBeforeEntry, replaceStops and old EN/zh-CN phrases. Needs Update: setup notice and install-dialog expectations, old probe wording/selectors. Phone keeps its own terms. Existing isolated Team schema case Still Valid; rerun plus neighboring schema tests, typechecks and generated-output check. No change to shapes or stored data.
- Rule 3, web-shell: update the old one-list assumption in AppLeftPanel.navigation to check both pages and preserve its run routing assertion.
- Rule 1, app-runtime: update the isolated platform test’s catalog double for the revision and listener required by the feed (additional constructor caller found by the group sweep).
- Build-release: buildIconBundle.spec found the new squares-plus navigation icon missing in the offline bundle. Regenerate and check the bundle, keep the exact-source test.
- Prior cross-cutting groups still picked; use the catalog unit lists, subtract reviewer's unchanged results by folder, run outstanding units in bounded batches. Gated, integration and probe execution stay with API/E2E.

Before edits on 6db0e7a26c: listed all 83 groups via pnpm test-catalog:files. Searched all server/web specs and probes for AgentBuilder, agent-builder, startedInAgentBuilder, isAgentBuilderRun, waiting marks, run history/load/rows, runTreeStore, shell navigation, run starts, sendUserInputAndSubscribe, catalog/service/queries, running applications, readiness, cards, Markdown, sentUserMessage, Project Tasks and mobile gates. Keep (Still Valid) unless noted. Cases follow the approved journeys: someone returns to an app, adds files to the next request, follows or stops work, opens the result; a lost connection can prevent a read or a send.

- agent-builder: AC-018, all existing tests Needs Update only for names/page argument. Add app-builder for new page, status, note, continuation, recovery and deletion (001–013,020). Add two-file record coverage.
- run-history, run-list, teams, agent-runs, orgs, conversation-view, composer, run-settings, streaming, collaboration, user-action-requests, workspaces, restart-resume: run mark / navigation / hand / attachments (catalog rules 1,3–6); update fixtures, assertions and mocks of changed fields/methods, add link and attachments tests. No change to stop semantics, runtime or collaboration protocol.
- app-catalog, app-pages, app-runtime, app-config: catalog fields, revision, feed constructor, installed state, entry; update feed, catalog fixtures, menu and card tests and add projectFolderOf, applicationLink and opening tests (1,3,5,7). phone, web-shell, desktop-shell: gate, route, tabs, active item, order, localization; update ordering/gate, add route and visibility cases (3,4).
- Definitions, schema consumers and composition (1,5,6,9): agent-definitions, agent-packages, team-org-definitions, projects, nodes, migrations, server-lifecycle, remote-collaboration, user-files, context-files, all runtime groups; others and build-release (global gates, demo, codegen). Search also reaches extensions, compaction, computers, agent-runtimes-page, runtime-accounts, memory, person-profile, settings: keep unchanged consumers of the same stores. Existing probes need only changed field/selector names; independent API/E2E owns execution.
- Unpicked: other runtime/account, tools, storage, messaging, services and TS groups (no runtime, persistence mechanism or protocol change there), native wrappers (no native change), SDKs (installed catalog only); rule 7: strict feed revision requires app-shell-stub payload update, so include all web-probe groups for that fixture field, Still Valid.

### Search and coverage decisions

Used rg -l on S and W tests (*.test.ts, *.spec.ts, probes and fixtures), names/owners above. 346 candidate paths before implementation, 345 catalog tests plus the shared app-shell-stub. Follow-up rg on agentBuilderRunsStore, useAgentBuilderRunListStore, agentBuilderPageStore, isAgentBuilderRun, startedInAgentBuilder, AgentBuilderRunService, AgentBuilderRunRoot and AgentBuilderRunStore found no retired names in tests or probes. No tests removed or replaced. The IMP-01/02 lists give paths for the selections executed. Tests not using a changed contract stay valid even if they exercise a caller of the changed owner.

| Cases | Groups | Decision and reason |
| --- | --- | --- |
| Agent Builder record, start, membership, list, page, drawer, conversation, child rows, built server and page probe | agent-builder | Needs Update: AC-018, page mark / names rather than former Boolean, same flows. Add second record and restart to unit proof. |
| Starts, history, run and workspace surfaces, list exclusions, sender, standalone error/stop probe | agent-runs, teams, run-history, workspaces, collaboration, conversation-view | Needs Update: builder mark, selectors and mocks, AC-003/004/010/013/018. Add sending attachments with no replacement of the run's own draft. |
| AppBuilderMain, builtAppsStore, builtAppState, AppBuilderSend, AppBuilderDeletion, ApplicationLinks, Opening | app-builder | Add: AC-004/006–012/015/020, isolated decision paths, unread lists, overtaken reply, selected app disappears, link redraw and refused stop. |
| Catalog and refused apps, host fixtures, running feed and controls | app-catalog, app-pages, app-runtime | Needs Update: folder, ID and revision fields, Settings first and direct opening, AC-006/014–017. Add project folder proof. |
| Navigation, tabs, waiting, gates, phone app fixtures | phone, web-shell | Needs Update: order/selection, routes, live app fields; AC-001/009/013/018/019. |
| app-shell-stub and other web probes | rule 7 below | Needs Update to shared payload. IR-002 updates the listing, configuration and required-extensions probes for Open and Settings. Other probes Still Valid outside the field and selector updates. |

Rule 7 also picks the probe consumers in background-tasks, embeddings, file-explorer, github-connection, integrations, llm-providers, model-routing, running-agent-updates, runtime-availability, runtime-switch, skills, token-usage. The runtime groups picked for common types are autobyteus-runtime, acp-runtime, antigravity-runtime, claude-runtime, codex-runtime, deepseek-runtime and grok-runtime. No changed tool exposure, runtime system prompt or runtime readiness (rules 2, 8, 10).

To make the exclusions precise: no install/tool wiring (runtime-installs, agent-tools, mcp-and-tool-lists); no memory or utility feature changes (memory-sync, work-journal, media-tools, file-shares, terminal); no device or access changes (evaluation-instances, node-access, secrets, remote-access, updates, ios-app, android-app); no SDK, library, chat stream contract or gateway behavior changed (app-sdks, ts-llm, ts-tools, ts-agent, ts-memory, ts-other, stream-contracts, message-gateway).

### Group Evaluation

Listed via pnpm test-catalog:files for all groups before and after. Counts are test files, not cases. A shared probe fixture is not itself a test file.

| Group | Before → after | Answer | Reason |
| --- | ---: | --- | --- |
| agent-builder | 11 → 11 | Still one feature | Original builder's runs and page |
| app-builder | 0 → 7 → 8 | New group, still one feature | Page and its app selection, sending, opening, deletion and switching pages in Nuxt |
| agent-runs | 128 → 128 | Still one feature | Prepare, send, stop and work with one agent |
| conversation-view | 56 → 56 | Still one feature | Display conversations, including their links |
| teams | 84 → 84 | Still one feature | Team starts and team view |
| collaboration | 159 → 159 | Still one feature | Delegated runs, not top-level entries |
| run-history | 94 → 94 | Still one feature | History reads include page ownership |
| workspaces | 38 → 38 | Still one feature | Workspace surface behavior |
| app-catalog | 23 → 24 | Still one feature | Where an installed app came from |
| app-runtime | 119 → 119 | Still one feature | Availability, feed and worker hosts |
| app-pages | 88 → 88 → 88 | Still one feature | Application pages and controls, including refused targets, catalog ordering and page-scoped refresh |
| phone | 117 → 117 → 117 | Still one feature | Phone access and entry, including failed opening, heading and retry |
| web-shell | 64 → 64 → 65 → 65 | Still one feature | Navigation, both sets of menu rows, auto-scroll (including a hidden member in IR-004) and side tools |
| app-config | 16 → 16 | Still one feature | Settings selectors in the two setup probes |

## Checks Run

### IR-005 results and reuse

Source **91add45702** on 6ae3a48d65, 2027-01-02. Disposable homes, no credentials or user instance. Re-listed the six groups above; paths and counts identical. Reuse earlier results except the affected web paths and new gates below. API-01 covered the formerly unbuilt SDK/Brief Studio fixtures. API-02 added durable REM-09. API-04o whole-tree checks and unchanged server, run, motion, composer, language/boundary guards and schema results still apply. No changes to GraphQL documents, dependencies, storage or shared infrastructure. No base merge.

| ID | Command / steps | Code and criteria | Result and evidence under evidence/ |
| --- | --- | --- | --- |
| IMP-17 | pnpm -C autobyteus-web test:nuxt (paths in evidence) --run --maxWorkers=1 | AC-009/014–016, affected owners and direct callers; controlled I/O | Pass. IMP-17-catalog-tests.txt: 6 reproductions and 1 stale-detail failure before; 241 passing checks across 25 distinct files after, taking the latest result per file. |
| IMP-18 | Temporary Nuxt route, fresh Chrome 159, controlled node responses, real pages, components and stores | Shell feedback, AC-009/014–016; no real node timing claim | Pass. IMP-18-catalog-ui.txt; IMP-18-menu.png (folder and three actions), IMP-18-desktop.png (name and diagnostic), IMP-18-zh.png (narrow owner page), IMP-18-phone.png (RR, reason, Try again). No unanswered requests or browser errors. |
| IMP-19 | Both type gates, catalog, licensing, artifact hygiene, module cycles (commands in evidence) | Typed callers and repository | Pass. IMP-19-gates.txt: zero production errors, unchanged test baselines (W 84, S 711); catalog 3,851 in 84 groups. Zero new reciprocal pairs, same six notices as IMP-16. |

### IR-004 results and reuse

Source **7584353503** (5f7d379fff + the two W files), 2027-01-02, macOS arm64, Node 22.23.1 / pnpm 10.28.2, disposable homes. No base merge. IMP-06's menu callers rechecked; otherwise IMP-01–13 and CRR-002 checks stand except for the project gates below. No new server or generated contracts, no change to motion, tree rendering, chat, release inputs or probes. No broad suite or live run.

| ID | Command / steps | Code and criteria | Result and evidence under evidence/ |
| --- | --- | --- | --- |
| IMP-14 | pnpm -C autobyteus-web test:nuxt (paths in evidence) --run --maxWorkers=1 | DS-008, CR-007, AC-019/024: simulated geometry, real rows; AppLeftPanel navigation and workspace selection | Pass. IMP-14-menu-tests.txt: before, 390 px and 126 px instead of 96; after, 4/4 sight cases, 22 passed across three files. |
| IMP-15 | Isolated Nuxt dev and fresh Chrome 159, AppLeftPanel with both real builder lists and controlled data | AC-019 and AC-024: actual layout after Back, both folds, unfolded, main page, wheel and query | Pass. IMP-15-menu-browser.txt: 3 × 5 checks, no browser errors. IMP-15-menu-870.png and IMP-15-menu-1100.png: Reading Group, the fourth conversation, fully in view with 4 px below. |
| IMP-16 | Both type gates, catalog, licensing, artifact hygiene, module cycles (commands in evidence) | Typed owner and callers, tests and dependency graph | Pass. IMP-16-gates.txt: no production errors, test baselines unchanged (W 84, S 711). Catalog 3,851 files in 84 groups. Zero new reciprocal pairs, same six notices as IMP-13. |

### IR-003 results and reuse

Source **13b9418378**, incremental on ad24a755b4, macOS arm64, Node 22.23.1 / pnpm 10.28.2, 2027-01-02. No merge. Only docs and evidence changed between the previous validated source 343db5aa21 and ad24a755b4. IR-003 touches the web rows, page text, tests and docs. IMP-01–09 still apply except the row/list, page heading and web gates rechecked below. Prior previews with old wording are historical. The failure also present on base (FU-004) and the 43 unbuilt worker checks noted in CRR-001 remain separate. No large-suite rerun or live gate.

| ID | Command / steps | Code and criteria | Result and evidence under evidence/ |
| --- | --- | --- | --- |
| IMP-10 | pnpm -C autobyteus-web test:nuxt (paths in evidence) --run --maxWorkers=1 or 2 | AC-022–024: row, arrow and Task actions, page state, late and subsequent parts, restart, same-route return, marking, disclosure, plus SR-008 in AppBuilderMain | Pass. IMP-10-builder-tests.txt: 5 failures before edits, same-route drawer assertion fails without its close. 37 passed / 8 files by latest result. |
| IMP-11 | Isolated single-page Nuxt fixture and headless Chrome 159 with the real components, on the pattern of the Runs view's frame check | AC-021, parts of AC-022: measure every visible row and Task from first frame to final removal. Native Enter on each top button. | Pass. IMP-11-frames.txt: 37 actions / 818 frames. Fold/unfold delta 0 px. N+1 failed on both pages; without depth rule 90 px team / 30 px member, without move override 301 px first reveal. Finishes retained a 200 ms fade. IMP-11-rows.png shows both lists, including the designer below the member. |
| IMP-12 | Same Chrome session, localized BuilderInfo; compare to the main-page mount in IMP-10 | SR-008, Create / Improve EN and zh-CN | Pass. IMP-12-copy.txt: overflow=false at 736 and 408 px; IMP-12-en.png and IMP-12-zh.png show the second heading alongside and stacked. |
| IMP-13 | Type check after Nuxt prepare, web guards, icons, catalog, hygiene, licensing, module cycles (commands in evidence) | Web source and tests, group accounting and new imports | Pass. IMP-13-gates.txt: no production errors, no new test errors vs baseline (84 W), zero unresolved literals, current icons, 3,851 files in 84 groups, no new reciprocal folder pairs. Six notices as before. |

### IR-002 rework and reuse

Changes compared with 88eba14167: two builder page lifecycles, panel and scroll hooks, localized messages, GraphQL registration and field descriptions (generated change is comments only), offline icon bundle, documentation, mocks and focused tests. No change to app data, storage, app routing or model prompts. **No base merge**.

- IMP-01: application resolvers and history inputs rerun with the schema work; record, feed and start results still valid. CRR-001 unaffected architecture and neighboring server results stand except the Team-only failure (reproduced, then retested). Built integrations still pending.
- IMP-02: panel, navigation, localized setup and callers rerun, including the two new specs. Other list, launch, deletion, link and feed results stand. No change to the phone's own wording. Probe execution belongs to API/E2E.
- IMP-03: recheck both type gates, generated code, guards, catalog, licensing, artifact hygiene and module cycles. IMP-04 component layout images and IMP-05 agent package contract stand (App Builder content markup and the note/link formats unchanged).
- IR-002 uses the same Node/pnpm and OS, a throwaway HOME and CODEX_HOME, no test-vault gate. Narrow serial selections on a busy machine, server file parallelism off, at most two Nuxt workers.

### IR-002 results

Source **343db5aa21**, tested incrementally on b1e1878230 + the IR-002 edits. Environment as above, 2027-01-02. Evidence paths relative to evidence/. No provider, user node, user data or user CLI settings used.

| Check | Command / steps | Code and criteria | Result and evidence |
| --- | --- | --- | --- |
| IMP-06 | pnpm -C autobyteus-web test:nuxt `<spec paths in evidence>` --run --maxWorkers=2 | CR-001/002/004; both builder pages, tab state, shell, scroll, wording. AC-017–019 | Pass. IMP-06-navigation.txt: before “expected 'closed' to be 'ready'”, query “expected 24 to be +0”; 63 files, 492 passed (the 9-case notice test subsequently passed 10/10 in IMP-08). |
| IMP-07 | pnpm -C autobyteus-server-ts exec vitest run `<picked units minus reuse>` --no-watch | CR-003/005, schema and server neighbors, AC-003/006/014/018 | Pass on macOS. IMP-07-server.txt: 674 files, 6,362 passed, 1 Windows-only case skipped. Team input 3/3, catalog double corrected then 2/2. |
| IMP-08 | pnpm -C autobyteus-web test:nuxt / test:electron, catalog units excluding reuse, --run --maxWorkers=2 | Other callers, catalog, conversations, phone, shared shell and desktop unit groups | IMP-08-units.txt: 63 Electron files, 558 passed. Across IMP-06/08, 637 Nuxt files, 5,116 passed, 10 skipped, 1 failure reproduced on base (FU-004; IMP-08-base.txt). Offline icon rerun 3/3 after regeneration. |
| IMP-09 | Source schema → codegen → architecture currency test, both type gates, guards, syntax check of updated probes, catalog, licensing, artifact hygiene, module cycles (commands in evidence) | CR-003–006, generated output, AC-017, release-independent project checks | Pass. IMP-09-gates.txt: schema currency 1/1, 0 production errors; test baselines unchanged (711 S, 84 W). Zero unresolved literals, bundle current, catalog 3,851 files in 84 groups, no new reciprocal folder pairs. |

The picked groups have 1,159 server-unit paths (674 here and 485 reused), 913 Nuxt paths (637 here and 276 reused), and 63 Electron paths (all here). Counts by latest result per path; the unchanged results from IR-001 and CRR-001 are not added into the IR-002 totals. The separate schema check and temporary schema writer are not part of the unit count. No live gate enabled.

### IR-001 results

IR-001 = 6db0e7a26c plus incremental work committed as **88eba14167**. Environment as above, 2027-01-02. Results per last run of each path, not a simultaneous full-suite run. Evidence under evidence/. **No base merge**. Direct-route self-review not applicable.

| ID | Command / steps | Commit / environment | Code and behavior | Result | Evidence and what to look for |
| --- | --- | --- | --- | --- | --- |
| IMP-01 | pnpm -C autobyteus-server-ts exec vitest run <paths in evidence> --no-watch | IR-001, Mac | Page files/restart, agent/team starts and history, catalog, resolver, availability and feed; AC-003/006/014/018 | Pass | IMP-01-server.txt: 96 tests in 13 files; stale refused-list expectation fixed, 4/4 rerun |
| IMP-02 | pnpm -C autobyteus-web test:nuxt <paths in evidence by batch> --run --maxWorkers=1 | IR-001, Mac | All 50 changed web specs plus 9 neighbors; shared frame, starts, selection, delegated stop order, links, cards, phone, tabs and shell; AC-001–004/006–018 parts | Pass | IMP-02-web.txt: 607 tests, 59 files. Test doubles log some missing router routes and failed mocked reads, including deliberate failures. |
| IMP-03 | Source schema → codegen:local → web-generated-graphql-current, server/web typecheck scripts, web and localization guards and audit, catalog, licensing, repository hygiene, module cycles (commands in evidence) | IR-001, Mac | Contract across S/W, generated output, production and test typing, module edges, AC-003/006/014/017/018 | Pass | IMP-03-gates.txt: 1/1 schema currency including stale negative; production errors 0 on both, no new test errors vs baselines (711 S, 84 W); zero unresolved literals, 3,849 test files/84 groups, 0 new pairs, notices above |
| IMP-04 | Mount AppBuilderMain + Apps + composer using Nuxt/Vitest, interact, render mounted DOM with app styles in local headless Chrome | IR-001, Mac | App Builder content, AC-004/007/010/020 parts | Pass (content only) | IMP-04-main.png: four app states, no Open for Word Cards. IMP-04-chip.png: continuing, no start choices. IMP-04-refused.png: repair idea. IMP-04-zh.png: compact choose link. |
| IMP-05 | Node --experimental-strip-types; direct contract check with package skill and Brief Studio source manifest | 88eba14167, Mac; autobyteus-agents main e2f6860536, agents/app-builder tree 1e31101af8f2 | AC-004/005/008 data formats | Pass (offline only) | IMP-05-package.txt: “PASS category; app manifest to project folder; note/strip; documented short link resolves by ID despite duplicate name, then gone” |

## Frontend Rendered-Result Check

IR-005: warmed a temporary layout-free Nuxt development route. Applications initially offered a listing. With the window still open, fed an install and checked its source, Available and the menu with Enter/Escape. A refusal then showed a distinct name, readable explanation and separate monospaced owner detail on the desktop at 1024×690 and in Chinese at 540×560. Removal showed not found; reinstallation restored the reason. Back returned to Applications. The first run exposed reads after closing: in development Pinia may give each action a new proxy. Changed the visit key to stable Pinia state; checked both the requests and a focused regression. The phone at 390×744 initially showed generic AP and an empty hidden heading. Confirmed the fix with the designer: use the same name for the tile, heading and message. RR and Reading Room now match; no diagnostic. Try again repeats the list read. No horizontal overflow observed. The browser used a memory router, no package, paired device, terminal or model. Positive repair and non-owner behavior checked in components. Probe and development server stopped; temporary route removed.

IR-004: used the real AppLeftPanel in a temporary Nuxt page with a memory router, five conversations per builder, mocked history and network boundaries. Warmed up, opened the fourth conversation's team at its coordinator, folded by each arrow, navigated to Agents and Back. The visible member won with neither folded. At 870×738 and 1100×640 both the App Builder heading and Reading Group fit with either fold. No clipped label or row, no false current marker. Dragging the divider to 146 px left room for the lower row but not both; Agent Builder's conversation came fully into view. Wheeling up and changing only a detail query kept the scroll position. Same virtual #app-manifest startup error as IMP-11; successful warm-up and measured load. Browser, temporary page and dev process removed. This measures the actual panel in Chrome, not an installed app, an Electron window or a live run.

IR-003: used the approved row table, product menu styles, the two real tree components and a temporary Nuxt fixture modeled on run-expand-motion. Tried the top buttons, both arrows, nested delegation and completion. The first member's removal exposed a deeper leaving row and made the next team jump (25.94 px in both lists). After the SR-009 adjustment, the first frame and every later frame matched the final positions on every fold and reveal. The title and Task lines remain legible, with a guide at each level, and the next row stays in place. Rendered both new headings and checked stacking. No browser errors or unanswered fixture calls. Nuxt logged a pre-transform error for the virtual #app-manifest five times on startup; both warm-up and measured page loaded. Browser, dev process and temporary route removed.

Limits: these were component surfaces, not an installed app. History, run tree data and network answers were controlled; the browser fixture recorded selections instead of navigating. The component spec checked current vs member, Task emission, drawer state and remount. Full keyboard/focus, real drawer, locator, navigation and communication with a working team remain for API/E2E.

IR-002: reproduced CR-001 with the real NuxtPage and both actual routes' page components. Checked switching both ways (chat initially closed, chat initially open, Apps deliberately kept closed) and returning to chat. Verified the pinned-tab list, active tab, visibility, persisted preferences and what the stubbed shell with the real preference watcher displays. CR-002 uses a mounted menu with the real router, wheel events and fixed row geometry to check what restarts following. The install dialog and notice tests exercise updated wording. These checks cover behavior, not full-window styling: desktop drawer, scroll positioning with real rows and EN/zh-CN integration are for API/E2E.

IR-001:

Compared the approved ui-ux-spec.md, VIS-001 and companion views with Agent Builder, the shared New chat composer, app icon tile and side tools. Kept the shared heading/ideas layout and composer. Checked the page before selection, Open independent of selecting, choosing in Apps then closing the drawer, typing via an idea, retaining the selected chip, removal, renaming and return of the settings row when no longer continuing. Fixed an absent start-tools option selecting the wrong shell default and verified the Agent Builder shell case. No clipping or overlap seen in the rendered content. The tall layout places headings at about y=94, App Builder at 293 and field at 364; app states remain legible on separate lines.

Used the TESTING.md Nuxt component lane, with controlled project, provider, definition, routing and drawer dependencies. Also rendered EN and zh-CN snapshots of those mounted states at the available content sizes for 1512×862 (1189×862 with a 451px Apps panel), 870×738 (820×738) and 1100×640 (1050×640), no overflow measured in the sampled areas. Browser inspection here is of the component output with Tailwind and component styles, **not** of a live shell. Some shared mock controls fall back to English; app copy was localized. The full window, physical drawer movement, interaction with the menu and live conversations are not signed off. No disruption to any user-running instance.

## Important Assumptions / Known Risks

Exact equality is intended; symlink spellings may not match. A New chat run outside the newest six per agent/folder may not be in history, so a new conversation can start. Closing the window between stop and delete may leave a stopped row. Projects can have different names: join on exact folder and use the catalog's app name. A reassignment CANCELLED → TODO can briefly change the state line (accepted). Retain the independent review and executable validation gates. No change to release scope.

## Package for API/E2E and delivery

Use **autobyteus-agents main** for the isolated real-app checks. PR 254 already merged there at e2f6860536 by user decision. **Nothing in the agents repository remains to merge with the page.** This supersedes the earlier coordination note. IMP-05 passed against main (unchanged App Builder tree); this is an offline contract check, not model behavior.

## Downstream Coverage Hints / API/E2E Executable Validation Still Required

After independent source review, **start with API-05F and API-05M** on the corrected branch. Observe the link and button after refusal, repair without navigation and true removal. Check the owner menu, source and signed listing through install, update and removal within two seconds, absent owner calls in a reader and no page-only calls after leaving. Check relevant settings and language paths. Preserve the API-REV-001 tests and reuse its unaffected results: API-06 covered DS-001b/006, API-02 includes lasting frame coverage. API-REV-001 is still Fail until independent validation.

Also open: paired phone (AC-001/009, include refusal and retry), a DONE part producing Ready (AC-007), desktop walk and production demo on corrected source (API-04d/04m). Follow DEC-017 for limits and ordering; no packaging here. Use only a disposable isolated node, HOME and CODEX_HOME, never the user's AutoByteus, data or settings. Invented public data only. Name the isolated data directory explicitly (--autobyteus-data) for all terminal installs and Studio sessions. Codex weekly allowance low until 8 January; temporary-computer runs cost money. Follow TESTING.md for vault and live gating. No merge, push or release by implementation.
