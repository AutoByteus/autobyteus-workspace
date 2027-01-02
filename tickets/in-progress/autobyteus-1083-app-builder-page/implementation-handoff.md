# Implementation handoff — autobyteus-1083 • IR-001

## Upstream Artifact Package

T = this ticket folder, W = autobyteus-web, S = autobyteus-server-ts. requirements-doc.md approved SR-003, investigation-notes.md, solution-revision-record.md, design-spec.md SR-005, solution-handoff.md, contract-check.mjs. Independent architecture review selected and passed, design-review-report.md and architecture-review-revision-record.md, ARCH-REV-002. Approved visual package: autobyteus-web-design at 5abfcb0d, tickets/done/app-builder-page-1083/ui-ux-spec.md and visual-references. No rework report.

## Current Implementation Summary

Initial baseline IR-001, see implementation-revision-record.md. No CRR, API or delivery revisions. Both low review points handled. DR-003: no time of assignment is stored, so the highest numeric Task key with a root among open parts decides, including if its sender no longer exists. DR-005: builtAppsStore retains projectChangeFeed, useApplicationLinks reads applicationStore and uses useApplicationOpening and the running-applications feed; BuilderWorkRows and AgentWorkspaceSurface hold run trees.

## Routing Classification

task_size **Large**, architectural_risk **High**, confirmed per design-spec.md “Task Size And Architectural Risk”. The running-app feed, both history reads, two run starts, persisted page identity, deletion order and shell change together. Independent Code Review, not the direct route. No new design impact or requirement decision. No base merge. No publication or changes in autobyteus-agents.

## Reviewed Behavior Implementation Trace / Key Files

| UC | Outcome | Path (relative to W unless marked) | Check |
| --- | --- | --- | --- |
| 001, 002, 006, 007 | New page, package/update hint, apps in a draft, title, first request with exact folder | pages/app-builder.vue, components/{appBuilder,builder}, stores/{appBuilderStore,builderPageDraft}, composables/builder/appBuilderComposerTarget, utils/appBuilder, utils/conversation/sentUserMessage, pages/applications/index.vue | IMP-02/04 |
| 003 | Exact Project match, localized list including refused apps, open work, live state and ideas, independent of drawer | S/src/application-bundles/{providers,utils}, S/src/api/graphql/types/application, stores/builtAppsStore, utils/appBuilder/builtAppState | IMP-01/02/04 |
| 004, 008, 010 | Open directly without a start during readiness; settings, card menu, app links and phone route | components/applications, composables/useApplicationOpening, useApplicationLinks, useMarkdownSegments, MarkdownRenderer, middleware/mobileFeatureGate.global | IMP-02 |
| 005, 009 | Both pages retain distinct conversations, choices, drafts, tabs, histories and buttons. Phone treats them as ordinary runs. | S/src/{builder-pages,compositions,run-history,agent-execution,agent-team-execution,api/graphql}, graphql, stores/{builderRunsStore,builderRunListStore,topLevelRunSources,runHistory*}, useRightSideTabs, useShellPrimaryNavigation, AgentEventMonitor and workspace views | IMP-01/02/03 |
| 011 | Fresh read; on an overtaken answer use the authoritative list, refuse to guess on unread history; existing chat keeps its own draft and receives files | stores/{builtAppsStore,agentRunStore}, services/chat/sendDraftToRun, RunDraftComposer | IMP-02; live pending |
| 012, 013 | Delegated rows, folds, hand, combined activity, stop before leaving/deleting | BuilderWorkRows, AgentWorkspaceSurface, stores/builderConversationStatus, useBuilderConversationDeletion; existing Task rows, Messages, member selection and closure | IMP-02; live pending |
| 014 | Notify on catalog commits and refresh observed lists on revision or node change | S/src/application-bundles/services/application-bundle-service, S/src/application-orchestration/services/running-applications-feed, stores/{runningApplicationsStore,applicationStore} | IMP-01/02/03; latency pending |
| 015 | Follow route until own input | AppLeftPanel, composables/layout/useOpenNavRowInSight | typecheck, shell checks; integrated scrolling pending |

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
| app-shell-stub and other web probes | rule 7 below | Needs Update to shared payload. Other probes Still Valid outside two named above. |

Rule 7 also picks the probe consumers in background-tasks, embeddings, file-explorer, github-connection, integrations, llm-providers, model-routing, running-agent-updates, runtime-availability, runtime-switch, skills, token-usage. The runtime groups picked for common types are autobyteus-runtime, acp-runtime, antigravity-runtime, claude-runtime, codex-runtime, deepseek-runtime and grok-runtime. No changed tool exposure, runtime system prompt or runtime readiness (rules 2, 8, 10).

To make the exclusions precise: no install/tool wiring (runtime-installs, agent-tools, mcp-and-tool-lists); no memory or utility feature changes (memory-sync, work-journal, media-tools, file-shares, terminal); no device or access changes (evaluation-instances, node-access, secrets, remote-access, updates, ios-app, android-app); no SDK, library, chat stream contract or gateway behavior changed (app-sdks, ts-llm, ts-tools, ts-agent, ts-memory, ts-other, stream-contracts, message-gateway).

### Group Evaluation

Listed via pnpm test-catalog:files for all groups before and after. Counts are test files, not cases. A shared probe fixture is not itself a test file.

| Group | Before → after | Answer | Reason |
| --- | ---: | --- | --- |
| agent-builder | 11 → 11 | Still one feature | Original builder's runs and page |
| app-builder | 0 → 7 | New group | New page and its app selection, sending, opening and deletion |
| agent-runs | 128 → 128 | Still one feature | Prepare, send, stop and work with one agent |
| conversation-view | 56 → 56 | Still one feature | Display conversations, including their links |
| teams | 84 → 84 | Still one feature | Team starts and team view |
| collaboration | 159 → 159 | Still one feature | Delegated runs, not top-level entries |
| run-history | 94 → 94 | Still one feature | History reads include page ownership |
| workspaces | 38 → 38 | Still one feature | Workspace surface behavior |
| app-catalog | 23 → 24 | Still one feature | Where an installed app came from |
| app-runtime | 119 → 119 | Still one feature | Availability, feed and worker hosts |
| app-pages | 88 → 88 | Still one feature | Application pages and controls |
| phone | 117 → 117 | Still one feature | Phone access and entry |
| web-shell | 64 → 64 | Still one feature | Navigation, side tools, indicators |

## Checks Run

IR-001 = 6db0e7a26c plus incremental work committed as **88eba14167**. Environment as above, 2027-01-02. Results per last run of each path, not a simultaneous full-suite run. Evidence under evidence/. **No base merge**. Direct-route self-review not applicable.

| ID | Command / steps | Commit / environment | Code and behavior | Result | Evidence and what to look for |
| --- | --- | --- | --- | --- | --- |
| IMP-01 | pnpm -C autobyteus-server-ts exec vitest run <paths in evidence> --no-watch | IR-001, Mac | Page files/restart, agent/team starts and history, catalog, resolver, availability and feed; AC-003/006/014/018 | Pass | IMP-01-server.txt: 96 tests in 13 files; stale refused-list expectation fixed, 4/4 rerun |
| IMP-02 | pnpm -C autobyteus-web test:nuxt <paths in evidence by batch> --run --maxWorkers=1 | IR-001, Mac | All 50 changed web specs plus 9 neighbors; shared frame, starts, selection, delegated stop order, links, cards, phone, tabs and shell; AC-001–004/006–018 parts | Pass | IMP-02-web.txt: 607 tests, 59 files. Test doubles log some missing router routes and failed mocked reads, including deliberate failures. |
| IMP-03 | Source schema → codegen:local → web-generated-graphql-current, server/web typecheck scripts, web and localization guards and audit, catalog, licensing, repository hygiene, module cycles (commands in evidence) | IR-001, Mac | Contract across S/W, generated output, production and test typing, module edges, AC-003/006/014/017/018 | Pass | IMP-03-gates.txt: 1/1 schema currency including stale negative; production errors 0 on both, no new test errors vs baselines (711 S, 84 W); zero unresolved literals, 3,849 test files/84 groups, 0 new pairs, notices above |
| IMP-04 | Mount AppBuilderMain + Apps + composer using Nuxt/Vitest, interact, render mounted DOM with app styles in local headless Chrome | IR-001, Mac | App Builder content, AC-004/007/010/020 parts | Pass (content only) | IMP-04-main.png: four app states, no Open for Word Cards. IMP-04-chip.png: continuing, no start choices. IMP-04-refused.png: repair idea. IMP-04-zh.png: compact choose link. |
| IMP-05 | Node --experimental-strip-types; direct contract check with package skill and Brief Studio source manifest | 88eba14167, Mac; autobyteus-agents main e2f6860536, agents/app-builder tree 1e31101af8f2 | AC-004/005/008 data formats | Pass (offline only) | IMP-05-package.txt: “PASS category; app manifest to project folder; note/strip; documented short link resolves by ID despite duplicate name, then gone” |

## Frontend Rendered-Result Check

Compared the approved ui-ux-spec.md, VIS-001 and companion views with Agent Builder, the shared New chat composer, app icon tile and side tools. Kept the shared heading/ideas layout and composer. Checked the page before selection, Open independent of selecting, choosing in Apps then closing the drawer, typing via an idea, retaining the selected chip, removal, renaming and return of the settings row when no longer continuing. Fixed an absent start-tools option selecting the wrong shell default and verified the Agent Builder shell case. No clipping or overlap seen in the rendered content. The tall layout places headings at about y=94, App Builder at 293 and field at 364; app states remain legible on separate lines.

Used the TESTING.md Nuxt component lane, with controlled project, provider, definition, routing and drawer dependencies. Also rendered EN and zh-CN snapshots of those mounted states at the available content sizes for 1512×862 (1189×862 with a 451px Apps panel), 870×738 (820×738) and 1100×640 (1050×640), no overflow measured in the sampled areas. Browser inspection here is of the component output with Tailwind and component styles, **not** of a live shell. Some shared mock controls fall back to English; app copy was localized. The full window, physical drawer movement, interaction with the menu and live conversations are not signed off. No disruption to any user-running instance.

## Important Assumptions / Known Risks

Exact equality is intended; symlink spellings may not match. A New chat run outside the newest six per agent/folder may not be in history, so a new conversation can start. Closing the window between stop and delete may leave a stopped row. Projects can have different names: join on exact folder and use the catalog's app name. A reassignment CANCELLED → TODO can briefly change the state line (accepted). Retain the independent review and executable validation gates. No change to release scope.

## Package for API/E2E and delivery

Use **autobyteus-agents main** for the isolated real-app checks. PR 254 already merged there at e2f6860536 by user decision. **Nothing in the agents repository remains to merge with the page.** This supersedes the earlier coordination note. IMP-05 passed against main (unchanged App Builder tree); this is an offline contract check, not model behavior.

## Downstream Coverage Hints / API/E2E Executable Validation Still Required

Not run here: built server and integration suites (including the three application-backend worker fixtures), E2E/probes, full desktop/mobile, physical installs and live provider or team flows. These need independent environments and validation; this is implementation evidence only. Use only a disposable isolated node, HOME and CODEX_HOME, never the user's AutoByteus, data or settings. Invented public data only. Name the isolated data directory explicitly (--autobyteus-data) for all terminal installs and Studio sessions. Codex weekly allowance low until 8 January; temporary-computer runs cost money. Combine the live flows where possible. Follow TESTING.md for vault and live gating; coordinate with Solution Designer if safe evidence is unavailable. Also pending: browser probes, the demo web build, and server architecture paths affected by source moves.

1. With the actual agent package, distinguish two same-named apps by folder and open a real authored link (AC-005/008). Also check older/missing package and ordinary chat on the phone without visiting Applications first.
2. **Real DS-001b:** continue with files, leave pre-existing unsent words in the destination, confirm the received attachments, refusal retains the source, deleted/non-builder sender falls back to new and a failed read does not (AC-010/011). Mocks do not establish upload/admission.
3. **Real DS-006:** team working, title in question, stop parent then children, delete and verify no wake, app and Project intact. Also follow the working team, raised hand, messages, member selection and closure (AC-012/013). Mocks establish only order/refusal.
4. **AC-014:** terminal install, new version, broken version and removal while watching the list, Applications and message link. Measure the 2s limit. Exercise ready/running/missing setup, Settings when not allowed to install and upward menu placement.
5. Built-server restart with both page files, earlier Agent Builder runs and ordinary chat. Check desktop menu order, low-window automatic scroll then manual override and folded heading; drawer open/close at 870×738; full EN/zh-CN desktop sizes and mobile gating. These cover integration, not visible in the isolated content preview.
