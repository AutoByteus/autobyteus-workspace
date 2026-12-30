# Implementation handoff — autobyteus-1016

## Upstream Artifact Package

IR-003 after IR-002 (`implementation-revision-record.md`). Basis: `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` D-1–15 (SR-016), `evidence/tool-use-measurement.md` and the approved `ui-ux-spec.md` (request-user-action-1016, web-design e7851bae; reference revision d0e4c2ab). SR-014 and SR-017 are evidence decisions; SR-017 resolves DEC-019 for API/E2E, not a design change.

IR-002 passed CRR-002. API-REV-001 then failed API-F-001 (`api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`). The phone could still send the form after an archive on the computer. Code Review round 3 superseded the pass: CRR-003, CR-005, Design Impact (`code-review-report.md`, `code-review-revision-record.md`). SR-015 addressed the missing lifecycle event; ARCH-REV-003 required the group refusal reason too. SR-016 passed round 4, ARCH-REV-004 (`design-review-report.md`, `architecture-review-revision-record.md`). DR: N/A.

## Current Implementation Summary

An automatically exposed platform tool asks for answers, a review or another action. Its result completes immediately. A shared parser defines what was asked. The node records it and publishes waiting IDs; the agent's chat holds the actual call. The user's reply is ordinary input. The node also reports the open request to a delegator. No new answer command, model prompt or application change. Source from 3569cbb876 was selected, not merged.

**IR-003 — archive, delete and Task closure (DS-008, D-15).** Compare `88f20f66b7..df04640a72`. The intervening SR-017 commits only record evidence decisions.

- UC-006/010, REQ-011, AC-009: `DelegatedWorkGuard` awaits `runsPutAway` only on success. Archive ends the run's requests and those of its local descendants, including stopped agents. The Org's nested guards cover its units. Delete ends just the deleted run's requests. Stop ends none. Studio passes the required callback through the supervisor; the standalone host supplies a no-op. The old delete notice still serves the episodic catalog and closed delegations, not the request owner.
- Closing a Task here or on the delegating node hides its branch without deleting requests. `UserActionRequestsFeed` checks `ClosedDelegations.has` up the chain and follows effective changes via `onChange`. Reopening restores the same outstanding requests. The web no longer guesses retirement from `lackedRunIds` and a separate waiting snapshot.
- UC-016, REQ-018, AC-019: `archiveStoredAgentRunGroup` still blocks the whole group on an active run. Otherwise `archiveStoredRun` guards each run. Each failed ID has its message in the same position in `failureReasons` through GraphQL, web mutation and generated types. The existing summary shows distinct reasons. No second summary policy. AR-011: corrected the Ownership Map sentence, not the guard. Refusal checks only direct delegates on open Tasks (FU-005).
- Updated `autobyteus-server-ts/docs/modules/run_history.md` and `autobyteus-web/docs/agent_execution_architecture.md`. No change to the phone probe, providers, prompts, app code or tool availability.

**Local Fix IR-002.** No new requirement or design decision. Compare `4295d2fe09..e597300efe`:

- CR-001 (UC-005 / REQ-010): `LeftSidebarStrip` excludes the selected agent only while `isWorkspacesActive` says a run is on screen. Selection and list membership stay separate.
- CR-002 (D-9, D-14): filled two gaps in IR-001's coverage. It had not tested the four senders with `draft: null` or actual card placement. The new paging test exposed an additional defect: a scroll during the automatic read stopped card placement, but `restoreAnchor` still restored the position **before** the scroll. For an open request, `AgentConversationFeed` now measures the old rows after the read, before Vue inserts the page, then applies the same correction after rendering. No change to ordinary paging without a request.
- CR-003: moved the `returnDraft` comment, documented the refusal owner and rejection behavior of `acknowledge`, and tidied the feed's import. CR-004: corrected `docs/modules/agent_tools_mcp_server.md` and `applications.md` in the server to describe automatic availability, conditional instructions and the application name exception.

## Routing Classification (Mandatory)

**Large / High confirmed → Code Review.** Same as design classification: all runtime tool inventories, persistence, live input, history, four send paths, a new credentialed feed, desktop and phone. IR-003 confirms the revised scope, including the group mutation contract and cross-device effects of archiving. No new design impact; direct-route self-review not applicable. Implementation checks below are not API/E2E sign-off.

## Reviewed Behavior Implementation Trace

| UC | Approved outcome | Production path | Implementation result |
|---|---|---|---|
| 001 | Answer one or more questions | contracts parser → agent-tools/user-action → UserActionRequests → ToolCallSegment / UserRequestSegment → useUserActionCard → activeContextStore | Implemented; validation, optional and multiple choices, keyboard and notices checked |
| 002 | Other action, Show, Done | request-user-action.ts checks listUsable; card → useComputerFocus / mobile navigation | Checked Show binding and peer exclusion; actual computer left to API |
| 003 | Composer plus filled answers | userActionAnswersStore → filledIn / withAnswers → draftMessage / activeContextStore → existing agent, team, org and delegated senders | Partial answers tested, ReturnableDraft contains only original words and selections |
| 004 | New request replaces prior one | UserActionRequests.ask serialized write → feed → userActionRequestsStore.applyMessage | Tested; failure to store does not replace |
| 005 | Hand at own row or folded ancestor | UserActionRequestsFeed → waitingRunIds / useWaitingMarks → history, run list, projects, phone rows and buttons | Checked folding and older rows; IR-002 mounted strip exposes a waiting selection on Projects but omits it on its own chat. Full shell evidence belongs to API/E2E |
| 006 | Restart, reconnect, second window | atomic open-requests.json → load, feed.subscribe, NodeChangeFeed, useShownOpenRequest → AgentConversationFeed / useRequestInFeed | Reload, retry, two pages, top alignment, continued reading and latest arrow tested; IR-003 checks two listeners and a fresh file read after archive, not two running clients |
| 007 | Invalid call refused, no card | parseUserActionRequest, requestUserAction, native and MCP result handlers, askedUserActionOf | Parser, file/computer rejection and successful-only rendering checked |
| 008 | Writable agents get the platform tool | runtime-agent-tool-exposure, MCP registry + initialize, native listedToolNames, AGY capsule and converter | Checked availability and eager/wrapped shape, not live model behavior |
| 009 | No unnecessary requests | measured tool description and 232-byte MCP instructions | Shipped texts; live use-rate test pending |
| 010 | Visibility, archive, delete, stop | guard → UserActionRequests.runsPutAway → feed; markedRunsOf / ClosedDelegations, standing and placements | Two subscribers, subtree, Org units, remote reopen and Stop tested. Paired regression rerun required |
| 011 | Applications and system agents excluded | exposure boolean + adapter availability and applicationCollisionPolicy; readiness consumes reserved names | Same-name application routes to application; no change to applications |
| 012 | Claude and Grok native questions off | existing backend gates untouched | Preserved; existing Claude/Grok unit suites passed |
| 013 | Review files | reference validation → RequestCard file-path-action through ToolCallSegment and AIMessage; review field / Looks good | Event and change/back tested; viewer integration belongs to API/E2E |
| 014 | Peer chat | requestOpenInChat / pending tray, delegatedRunsStore; never a local feed entry | Tested inference and card shortcut omission; IR-002 exercises the peer sender with a stubbed stream, including refusal; two-node checks belong to API/E2E |
| 015 | Status contains the request | DelegatedAgentStatus.withStatusDetails → openRequestOf, not ancestor membership | Checked for agent and Team members, independent of status |
| 016 | Archive eligible runs and name the working delegate | AgentRunHistoryService → archiveStoredRun / guard → failureReasons → ArchiveStoredAgentRunGroup → runGroupArchiveSummary | Checked partial, all refused, message order, name and deduplication |

## Key Files Or Areas

Source baseline 8c1c3343e5, monitor boundary correction 0ceab1a9ea, shared readonly outgoing contract for local submission 1fba2a056c. See `git diff --name-only fedacb1883..1fba2a056c`. Documentation: glossary, case 99, test catalog, server tools/events/AGY/history/access and web execution/layout/projects/remote access. AR-008: contract C includes `request`, per D-12 rather than the contrary tradeoff sentence. AR-009: required `requestUserActionEnabled` cloned in the session registry. No-draft failure clears `submissionPending` before throwing to the card.

## Important Assumptions

An answer delivered here hides only its recorded ID; another device waits for USER_MESSAGE. Queued user message IDs at ask time are in memory only. Only a peer's loaded chat (including its pending tray) is authoritative for a peer request. The local feed never clears unseen peer drafts. Window-local answers are not persisted.

## Known Risks

The previous paired failure needs fresh validation. The six-run Workspaces window cannot distinguish an archive from an answer outside its window: another window's open older row can stay without hand or form. Runs and phone read all. A deeper working descendant can still ask later (FU-005). A peer's requests remain that peer's. Group status reads can wait on an unreachable peer per run. A normal chat message can still restart a run; this is not a new message gate. The approved peer limitation applies when a message already waited before a peer asked. A failed disk removal logs a warning, so a restart before another successful write can restore a stale entry.

## Task Design Health Assessment Implementation Check

Feature; Duplicated Policy Or Coordination / Boundary Or Ownership Issue. **Refactor Needed Now**, matched: one AGY MCP predicate, one sent-message reader, draft-aware send through the existing ports, one application name reservation decision. Approved process binding used for registry-built tools. IR-003 follows the reviewed correction: one success notification at the existing guard, one request owner, one group archive path through the same single-run operation; no second lookup of archive state. FU-001 and FU-005 unchanged.

## Legacy / Compatibility Removal Check

No compatibility branches or legacy old behavior retained in scope. Old static-name API and separate draft/mention send signatures removed. No new follow-ups. DESIGN.md revisited: no duplicate send or answer transport; wrappers read in one place; ID-only feed; card does not move the chat. Checked effective nonblank source lines (excluding tests and generated outputs): studio composition 500 → 499 → 500, supervisor 494 → 494, feed 484 → 498 → 500, native factory 493 → 492, Org store 487 → 488, Team store 498 → 488. No growth above 500. The 221-line physical card controller is a single responsibility (control behavior); draft, presentation, answer protocol, keyboard viewport and scrolling live separately. IR-003 removes the alternate request delete callback, direct group catalog bypass and waiting-dependent retirement rule. No source delta above 220 lines in IR-003.

## Persisted Data Transition Check

Not Affected (new data only), as designed. New file only; no version or migration. Missing means empty; unreadable means empty with a warning; invalid entries are skipped; read does not rewrite it. Reload and corrupt entries exercised. IR-003 changes when existing entries leave, not the shape or version of either file. A successful archive was followed by a fresh owner read. Catalog and request files are not a single transaction; interruption between writes can leave a stale entry.

## Environment Or Dependency Notes

Ticket worktree `codex/autobyteus-1016-request-user-action`. macOS 26.7.5, Node 22.23.1, pnpm 10.28.2, offline install and shared builds. Focused checks with isolated test data, no live provider calls, no user node. No base merge. Logs below use `B=autobyteus-server-ts`, `W=autobyteus-web`, `P=autobyteus-agent-presentation-contracts`.

## Test Impact Plan

**IR-003 — plan before implementing D-15, 88f20f66b7.** SR-016 (DEC-021/022), ARCH-REV-004; API-REV-001 API-F-001, CRR-003 CR-005. Reviewed the failing paired archive in `MSP-1016-10`: the phone still has the form when the archive removes its row. Leave that probe unchanged for API/E2E. Reproduce the underlying break from archive to the registered feed in a server unit test first.

Listed run-history, user-action-requests, run-list, agent-runs, teams, orgs, app-runtime, collaboration, remote-collaboration, server-lifecycle, build-release, others, phone, remote-access, projects, restart-resume, migrations, nodes, user-files, context-files, streaming and conversation-view (catalog rules 1,3–6,9). Searched tests and helpers for supervisor/guard/feed/record constructors and factories, receivedFiles inputs, runDeleted, lackedRunIds, archiveStoredAgentRunGroup, failureReasons, runGroupArchiveSummary and retired-run assertions. Other features from earlier rounds remain unchanged: no runtime exposure, provider, rendering, SDK, transport, permission or migration changes here.

| Groups | Disposition | Cases |
|---|---|---|
| user-action-requests | Needs Update / Add | Use runsPutAway in owner; test real tree, guard, request owner and feed across single, group, Team, Org and remote-close/reopen; verify committed removal, storage, stopped and refused requests. AC-009/019. |
| run-history | Needs Update | Delegated guard success and non-success; archive reasons aligned with failed IDs; newest-only window after removing lackedRunIds, web mutation contract. Existing GraphQL E2E selecting only IDs still valid. |
| remote-collaboration | Add | Effective close/open change signal only, in existing closed-delegations test. |
| run-list | Add | Workspaces agent group summary in the existing composable spec: partial success and all refused, deduplicated reason. |
| server-lifecycle, agent-runs, orgs, app-runtime | Needs Update | Supervisor factories, standalone and required-owner fixtures provide the new input; prove it is required. |
| teams, collaboration, projects, nodes, restart-resume, migrations, user-files, context-files, streaming, conversation-view, remote-access, phone, others, build-release, all other hits in selected groups | Still Valid | Keep catalog and file sequencing, tree semantics, host startup, other archive actions, transport, generated schema comparison and demo operation coverage. No new API probe here. |


**IR-002 — before rework, 4295d2fe09.** CRR-001. Re-listed web-shell, agent-runs, teams, orgs, collaboration, remote-collaboration, streaming, conversation-view, run-list and user-action-requests. No renames or removals. Searched the strip/navigation and waiting owners, four sending stores, feed/positioning, submission/admissions and server feed across tests (111 spec/test code hits). Initial plan and cross-cutting groups still apply.

| Group(s) | Disposition | Cases |
|---|---|---|
| web-shell | Add | Mount LeftSidebarStrip with a real selection retained across navigation. Reproduce CR-001 before correction. |
| agent-runs, streaming, teams, orgs, collaboration | Needs Update | Actual sender specs (standalone through the bound-stream fixture): no draft, four outcomes, untouched box and pending state. Confirm request survives a failed box send. |
| conversation-view | Needs Update | AgentConversationFeed: first placement, two earlier pages, reader input and latest arrow with a request open. While testing, reproduced a stale pending anchor during an automatic read: include its correction and neighboring history/touch checks; no changes to manual paging without a request. |
| remote-collaboration, run-list, user-action-requests, all other initial groups and search hits | Still Valid | No change to interfaces, delivery policy, membership, server behavior, box, card or mobile. Keep existing retry, listing, strip navigation, stream, sender and box checks; recheck direct neighbors. |

Before product changes, fedacb1883. Read both prototype probes: the first requires tools/list to offer request_user_action and the second opens /ws/user-action-requests. Neither name exists in production source (git grep request_user_action and route); no live/API probe in this role. The contract test failed on the missing export before implementation; it now passes.

| Picked catalog groups | Reason | Catalog rule |
|---|---|---|
| autobyteus-runtime, claude-runtime, codex-runtime, acp-runtime, grok-runtime, deepseek-runtime, antigravity-runtime, agent-tools, mcp-and-tool-lists, running-agent-updates, skills (AGY capsule fixture), app-runtime, app-config | New automatic tool; registry, sessions, name collisions, instructions and eager form | 1–3 |
| agent-runs, teams, orgs, collaboration, remote-collaboration, run-history, run-list, restart-resume, projects, streaming, conversation-view, composer | Input, admission and its failure, reading and displaying the answer; delegated status, list limit and activation | 1–4,6 |
| server-lifecycle, migrations, nodes, node-access, remote-access, phone, computers, context-files, user-files, web-shell, work-journal, stream-contracts, build-release, others | New file and socket, platform binding, permissions and viewers, cross-layer type, icons, app shell and always-on checks | 6,9 |
| user-action-requests (new) | Feature-specific lifecycle, cards, text, hands and send | — |

Other groups: no changes to providers, auth/sign-ins, settings, runtime installation/switching, definitions, memory, costs, task management, file storage, native shells, SDKs, extensions or other tool behavior. No system prompt, schema for GraphQL, release or migrations change.

Search: pnpm test-catalog:files for groups above, rg across packages (including gated tests) for [sS]taticAdapterToolNames, RuntimeAgentToolExposure, [aA]gentRunHistoryService, DelegatedAgentStatus, AgyRunCapsule, materializeAgy, ApplicationDefinitionRuntimeReadiness, call_mcp_tool, toolInstances, enabledTools, tools/list, requestedToolNames, presentSentUserMessage, beginLocalUserSubmission, failLocalSubmission, ReturnableDraft, AgentInteractionPort, sendMessageAwaitingAdmission, AgentStreamSendAdmissions, useRunHistorySectionLoad, sendUserInput, sendUserMessage, sendRequirement; inspect direct send callers as signatures change.

| Cases | Groups | Decision | AC | Reason |
|---|---|---|---|---|
| user-action-request.test.mjs; owner / feed / waiting-runs / tool tests; card, marks, text, stores, feed positioning | stream-contracts, user-action-requests | Add | 1–11,15–18 | No existing coverage. Real sequences: ask, answer or replace, reopen while waiting, page back to a card, navigate to the waiting worker; one failed send preserves answers. |
| history constructors (incl. e2e helpers), node-route-permissions, agent-tool-loader, platform-tool-converters, delegated-agent-tools | run-history, projects, node-access, server-lifecycle, collaboration, work-journal, app-runtime, agent-runs | Needs Update | 8–11,13,18 | New required inputs and exact inventories |
| exposure constructors and exact name sets, session catalog, readiness, runtime backend factories / capsule / event converter | runtimes above, agent-tools, mcp-and-tool-lists, running-agent-updates, skills (AGY capsule fixture), app-runtime, collaboration, projects | Needs Update | 11–14 | Full config not member context; automatic for chat only. Keep other assertions (incl. disabled tools) |
| sender/store and launch specs, admission, collaboratorMentionText, history loading, layout/row specs | composer, streaming, agent-runs, teams, orgs, remote-collaboration, conversation-view, run-list, web-shell, phone | Needs Update | 1–9,16,17 | Replace call shape, move parser/poller, retain current box guarantees |
| remaining group files / search hits including viewer, phone, boot, order, gated runtime and API tests not pinning changed surfaces | all picked | Still Valid | 1–18 | No change to their contracts; broader executions, new multi-device, CLI, real server, restart and live cases with API/E2E |

Other catalog groups, by reason:

- No native shell, installer or service change: agent-runtimes-page, android-app, desktop-shell, ios-app, runtime-accounts, runtime-availability, runtime-installs, runtime-switch, updates.
- No configuration, identity, definition or application page change: agent-definitions, agent-packages, app-catalog, app-pages, app-sdks, evaluation-instances, github-connection, person-profile, run-settings, secrets, settings, team-org-definitions, workspaces.
- Existing commands, tools, viewers and libraries only: background-tasks, compaction, embeddings, extensions, file-explorer, file-shares, integrations, llm-providers, media-tools, memory, memory-sync, message-gateway, model-routing, terminal, token-usage, ts-agent, ts-llm, ts-memory, ts-other, ts-tools.

Initial cross-package search: 176 candidate paths; direct send and fixture searches continued as interfaces changed. Added skills for the existing ALL_INSTALLED capsule caller. Changed test groups below counted with `pnpm --silent test-catalog:files <groups>` before and after (skills: same catalog files, one fixture change). Selected checks IMP-01–14.

### Group Evaluation

IR-003: all 22 selected listings identical before and after the edits (IMP-29); the eight groups with modified tests follow. No new file or move. No acceptance probe changed.

| Group | Files before → after | Still one feature? |
|---|---|---|
| user-action-requests | 8 → 8 | Yes. The lifecycle tests follow one stored request through a change in its visibility or lifetime. |
| run-history | 94 → 94 | Yes. Guard, mutation, group reasons and read windows all concern which runs remain in history. |
| run-list | 57 → 57 | Yes. The group heading owns the archive confirmation and result. |
| remote-collaboration | 49 → 49 | Yes. Local observation of the remote delegator's close and reopen belongs with that record. |
| server-lifecycle | 51 → 51 | Yes. Required-host input checks cover start-up binding. |
| agent-runs | 128 → 128 | Yes. The supervisor ownership fixture constructs the agent run service. |
| orgs | 50 → 50 | Yes. Only the Org unit renewal fixture's supervisor input changed. |
| app-runtime | 119 → 119 | Yes. The standalone host and application scope still exercise startup and session renewal. |

IR-002: listed each selected group again after the test changes. Only the new strip spec changes a file count. No split, move or API changes needed.

| Group | Files before → after | Still one feature? |
|---|---|---|
| web-shell | 62 → 63 | Yes. A mounted navigation strip and its accessible label belong next to the existing strip spec. |
| agent-runs | 128 → 128 | Yes. The active target owns closing a request on a box send. |
| streaming | 63 → 63 | Yes. The standalone agent spec drives the real send and its acknowledgement over a fake socket. |
| teams | 84 → 84 | Yes. The working member sends through the Team root. |
| orgs | 50 → 50 | Yes. The retained target sends through the Org stream. |
| collaboration | 159 → 159 | Yes. The delegated peer target owns its distinct sender. |
| conversation-view | 56 → 56 | Yes. The same scrolling surface owns positioning, paging and the arrow. |

IR-001:

| Group | Files before → after | Answer | Reason |
|---|---|---|---|
| autobyteus-runtime | 27 → 27 | Still one feature | Native list and fixture inputs stay with backend tests. |
| claude-runtime | 62 → 62 | Still one feature | Same tool gate, new run exposure. |
| antigravity-runtime | 63 → 63 | Still one feature | Capsule and transcript changes are AGY-specific. |
| agent-tools | 21 → 21 | Still one feature | Readiness, static catalog and registry inventory are one MCP boundary. |
| collaboration | 159 → 159 | Still one feature | Status and delegation tests follow their existing commands. |
| projects | 114 → 114 | Still one feature | Same project history owners and limits. |
| app-runtime | 119 → 119 | Still one feature | Covers reserved names and application isolation. |
| agent-runs | 128 → 128 | Still one feature | Same active context and standalone run workflows. |
| teams | 84 → 84 | Still one feature | Same member sends, including retained stream recovery. |
| orgs | 50 → 50 | Still one feature | Same Org retained input test and acknowledgement. |
| run-history | 94 → 94 | Still one feature | Constructor fixtures still exercise reads, archives and deletion. |
| streaming | 63 → 63 | Still one feature | Same stream, acknowledgements and recovery. |
| run-list | 57 → 57 | Still one feature | Waiting is another input to the existing list rules. |
| conversation-view | 56 → 56 | Still one feature | Earlier paging, messages and presentation are conversation behavior. |
| phone | 113 → 113 | Still one feature | Mobile row, selection and restore stay together. |
| server-lifecycle | 51 → 51 | Still one feature | Same required-tool registration test. |
| composer | 33 → 33 | Still one feature | Same composer launch and mention workflows. |
| work-journal | 27 → 27 | Still one feature | Same platform converter catalog. |
| restart-resume | 28 → 28 | Still one feature | Same retained run recovery behavior. |
| node-access | 29 → 29 | Still one feature | Same central permission inventory. |
| stream-contracts | 23 → 24 | Still one feature | New parser test belongs to the existing shared-contract group. |
| user-action-requests | 0 → 6 | New group | New lifecycle across server, chat and list; separate from individual tool infrastructure. |
| skills | 43 → 43 | Still one feature | Same skill scope; AGY fixture now supplies its eager tools. |

## Checks Run

2026-12-30. M = macOS 26.7.5 arm64, Node 22.23.1, pnpm 10.28.2, worktree. WIP = fedacb1883 plus implementation as it was built before 8c1c3343e5. Each numbered file under `evidence/` has the command with exact test paths, counts and any failing case before correction. Full temporary console logs at `/tmp/ua1016.e1fh` on the implementation machine (b1–7, w1–8, bt/wt variants and the named gates); use committed excerpts after cleanup. Counts overlap on targeted reruns. R2 = 4295d2fe09 with local changes committed as e597300efe. Full IR-002 logs under the same scratch path (`r2*`). No base refresh.

IR-003 reuse: the parser, tool exposure, same-name handling, status content, senders, card interactions and pagination are unchanged; reuse IMP-01–21 for unaffected behavior, including the unchanged contract package gate. Recheck request lifetime, feed visibility, host wiring, history, group handling, schema and demo operation coverage. IMP-22–29 below supersede earlier results for these paths. No base refresh. No broad suite or API/E2E execution here.

IR-002 reuse: IR-001 checks of the contracts, runtime behavior, application route collision, request persistence/listing and delivery rules, card and phone presentation remain valid (only an import tidied on the server and comments changed in the sender implementation). Reran the affected strip, feed and send paths plus neighboring history, touch and stream checks. No change to GraphQL or shared packages. Rechecked whole-tree cheap gates and web guards. The new checks cover implementation boundaries, not all permutations with live transports.

| ID | Command / steps | Commit | Env | Exercised | AC | Result | Evidence | Look for |
|---|---|---|---|---|---|---|---|---|
| IMP-01 | pnpm -C P test | WIP | M | request parser / contracts | 11 | Pass | IMP-01.txt | 35 pass; export missing before implementation |
| IMP-02 | B exec vitest run, owner/feed, exposure, converters, native factory, catalog | WIP | M | DS-001/2; availability | 7–13 | Pass | IMP-02.txt | 17 and 53 passed |
| IMP-03 | B exec vitest run, 22 caller files; repeat failing files | WIP | M | history, registration, status, runtime fixtures | 8–14,18 | Fail → Pass | IMP-03.txt | 223 passed + 2 stale inventory expectations; corrected automatic tool / unreserved name, then 4 passed |
| IMP-04 | B exec vitest run, AGY, owner/visibility, native call | WIP | M | arguments and eager config, native accepted / refused | 7,10–13 | Pass | IMP-04.txt | 64 and 5 passed |
| IMP-05 | W test:nuxt focused sends and text, then store / feed tests | WIP | M | box, agents, Team, Org, peer, admission | 1,5,6,16,17 | Fail → Pass | IMP-05.txt | 58 passed + stale draft fixture; 150 and 82 passed after explicit draft |
| IMP-06 | W test:nuxt layouts, history, mobile, demo operations and icons, card | WIP | M | marks, retirement, focus and delivery | 1–9,15–17 | Fail → Pass | IMP-06.txt | 140 passed + 1 strip fixture exposed needless empty-list read; lazy read, then 110, 60 and 2 passed |
| IMP-07 | W test:nuxt active, monitor, feed, card, marks, strip, local submission; B exec vitest run MCP catalog | 0ceab1a9ea | M | cycle correction and application routing | 1,5–8,13,16,17 | Pass | IMP-07.txt | 114 and 16 passed |
| IMP-08 | Isolated Vite preview + Chrome DOM actions below | 0ceab1a9ea | M | card and hand | 1–4,6,15,16 (component scope) | Pass | IMP-08.txt and IMP-08-*.png | PASS 640, PASS 375; ordered picks, amber refusal and file field |
| IMP-09 | W icons:build (WIP), icons:check, guard:web-boundary, guard:localization-boundary, audit:localization-literals | 0ceab1a9ea | M | UI / English and Chinese catalogs | 1–4,8 | Pass | IMP-09.txt | bundle current; zero unresolved findings |
| IMP-10 | pnpm check:module-cycles --ticket | 8c1c3343e5 → 0ceab1a9ea | M | import boundaries | all | Fail → Pass | IMP-10.txt | 2 pairs → 0 new; six review notes below |
| IMP-11 | pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py | 8c1c3343e5 | M | catalog / tracked files | all | Pass | IMP-11.txt | 3799 files, licensing consistent, hygiene passed |
| IMP-12 | pnpm check:contract-dist | 0ceab1a9ea | M | shared packages | 11,13,18 | Pass | IMP-12.txt | 3 match; pre-commit gate required tracking new dist first |
| IMP-13 | pnpm -C W typecheck and pnpm -C B typecheck | 1fba2a056c | M | production and fixture types | all | Pass | IMP-13.txt | zero production errors, baseline unchanged |
| IMP-14 | B exec vitest run for native question gates, MCP session and scoped authority | 1fba2a056c | M | provider gating / immutable sessions | 13–14 | Pass | IMP-14.txt | 4 files / 47 tests passed |

**IR-002 checks** (pre-commit sources as committed except where a failing baseline is noted):

| ID | Command / steps | Commit | Env | Exercised | AC | Result | Evidence | Look for |
|---|---|---|---|---|---|---|---|---|
| IMP-15 | W test:nuxt strip, navigation and run list | 4295d2fe09 → R2 | M | CR-001, real strip and Pinia stores with simulated route | 8 | Fail → Pass | IMP-15.txt | “Workspaces” instead of “Workspaces · Needs you” before fix; 30 passed after |
| IMP-16 | W test:nuxt agentStreamSendDelivery, activeContextStore, agentTeamRunStore, agentOrgRetainedRecovery, delegatedRunsStore | R2 | M | CR-002; real standalone stream with fake socket, three store senders with stubbed admissions | 5,6,16,17 | Pass | IMP-16.txt | 124 passed, including 16 no-draft outcomes and a failed box send leaving the answers open |
| IMP-17 | W test:nuxt conversation feed, touch, monitor and earlier history | 4295d2fe09 → R2 | M | CR-002: seek, retry, placement once, wheel and arrow | 8 | Fail → Pass | IMP-17.txt | After correcting fixture identity, 900 instead of 710 on a late page; fixed, 56 passed |
| IMP-18 | Vite + Chrome component actions, below | e597300efe | M | D-8 and D-14 | 8 | Pass | IMP-18.txt, IMP-18-badge.png, IMP-18-feed.png | 16px hand; card offset 0; row y=403 before and after prepend |
| IMP-19 | W guard:web-boundary, guard:localization-boundary, audit:localization-literals and icons:check | R2 | M | Strip, feed, localization and icons | 8 | Pass | IMP-19.txt | zero unresolved findings; bundle current |
| IMP-20 | W and B typecheck (one at a time, reduced thread pools and priority) | R2 / e597300efe | M | Production and test types | all | Pass | IMP-20.txt | zero production errors; test baselines unchanged, 84 and 711 |
| IMP-21 | pnpm check:module-cycles --ticket, check:test-catalog, group listings, licensing, hygiene and scripts/check_secrets.sh | e597300efe | M | Clean ticket tree | all | Pass | IMP-21.txt | no new reciprocal pair, same six notes as IMP-10; 3800 files in 82 groups, no secrets found |

CR-003/004 manual cross-check at e597300efe: `returnDraft` owns notice and restoration policy; `acknowledge` returns the refusal owner. Matched server references to `runtime-agent-tool-exposure.ts`, `agent-tools-mcp-instructions.ts` and `request-user-action-mcp-adapter-provider.ts`. See the commit diff; no behavior change in those sources. No design, API, permission or provider changes in IR-002.

**IR-003 checks.** R3 = worktree changes on `88f20f66b7` as committed at `df04640a72`. SR-017 evidence-only commits `1cfb393f5a` and `722e6c1abb` landed during the checks without changing code or tests. Logs in `/tmp/ua1016.e1fh/r3*`, permanent excerpts and captures under `evidence/`. DEC-020: serialized, low priority, at most two web workers, isolated HOME. Counts exclude reruns: **239 passing tests in 25 files**.

| ID | Command / steps | Commit | Env | Exercised | AC | Result | Evidence | Look for |
|---|---|---|---|---|---|---|---|---|
| IMP-22 | B vitest request owner/feed, history guard, services, closed delegations | 88f20f66b7 → R3 | M | Real tree, guard, services, owner, file, two listeners; simulated catalog, status and runs | 9,10,19 | Fail → Pass | IMP-22.txt | Before: `expected { solo: [ 'solo' ] } to deeply equal {}` after a successful archive. After: 68 passed, including 13 feed tests |
| IMP-23 | B vitest supervisor, composition, Org and standalone host | R3 | M | Required host input, lifecycle and renewal | 9,13 | Fixture corrected → Pass | IMP-23.txt | 25 in six files plus 16 on lifecycle rerun; exact mock now expects the callback |
| IMP-24 | W test:nuxt history, group heading, projections and request store | R3 | M | Limited vs complete reads, mutation selection, success-only removal, distinct refusal messages | 8,9,19 | Pass | IMP-24.txt | 120 passed in eight files |
| IMP-25 | W codegen:local, codegen:check, mobileBuildChecks.spec.ts and iOS prepare-demo-web.sh --build | R3 | M | Source-built schema, mutation field, source and compiled demo operations | 9,19 | Pass | IMP-25.txt | generated/graphql.ts is current; 10 passed; demo covers all 285 compiled operations |
| IMP-26 | Vite + headless Chrome, interactions below | R3 | M | Request removal and archive summary | 9,19 | Pass | IMP-26.txt and IMP-26-{before,after,partial,all}.png | No Send on closed paragraph at 375px; working agent in both desktop outcomes |
| IMP-27 | W boundary, localization and icon guards | R3 | M | Shell and UI policies | 8,9,19 | Pass | IMP-27.txt | zero unresolved findings; bundle current |
| IMP-28 | W then B typecheck | R3 | M | Production and test inputs including cross-package | all | Pass | IMP-28.txt | Restart interrupted first web check. Complete rerun and server: zero production errors; 84 and 711 baseline test errors unchanged |
| IMP-29 | Ticket cycles, group listings, catalog, licensing, artifact hygiene, secret scan | df04640a72 | M | Clean ticket commit | all | Pass | IMP-29.txt | no new reciprocal pair; 3802 test files in 82 groups; no secrets found |

IMP-29: the six group notices match IMP-21. Keep the six dispositions below. The new guard callback is injected; the feed reads the closed set through its narrow input, not a remote-collaboration implementation import. Target `28b6700cb9`, base `e34ade4fb5`, ticket mode only. No test baseline changed. The new delete test on the old code used the proposed callback instead of the old delete wiring; its initial failure is **not** a production delete regression. The archive reproduction was independent of that path. No product test was rerun for two subsequent comment clarifications.

Earlier typecheck diagnostics fixed: the outgoing attachment array is readonly throughout submission; listUsable needs a run discriminant; AGY fixture now uses the wire name, web includes the extracted polling owner and migrated mobile, Team and mention-discovery fixtures. Test doubles updated, not production compatibility paths. No change to either baseline. The CI-like checks used an isolated HOME and a minimal environment; Nuxt warnings about duplicate imports are not new test failures.

**Cycle dispositions (IMP-10).** First run caught the active store importing a composable that itself reads stores. Fixed: active owns the current open ID; only the monitor uses `useShownOpenRequest` to find that row. No reciprocal pair added at any depth. Six nonblocking scope changes reviewed:

1. Server file group 451 → 454: the two AGY native readers use transcript-step which now depends on the existing MCP projector for one recognition policy (D-5). The other edge is a type-only Pick from AgentRunConfig. Retain: no second runtime lookup or new launch ownership.
2. Server depth 1: owner reads execution identities, run lifecycle and atomic writer, injected at composition. No reader import back from run history.
3. Server depth 2: user-action tools and request owner added; binding's owner reference is type-only. No application import in the owner.
4. Server depth 3: same feature boundaries, static MCP provider routes into the tool; composition injects narrow status and list readers. No new inverse pair.
5. Web depth 2: shell/controller composables, feed service and value helpers join existing folder group. Stores do not import the feature composables; pure helpers do not read stores.
6. Web depth 3: adds the card components above those layers; the feed takes an open-request prop and does not import stores. Reviewed and retained.

## Frontend Rendered-Result Check

IR-003 / IMP-26: local Vite + headless Chrome as for IMP-18, plus the real group archive composable, confirmation modal, toast container and English strings. Synthetic shell, route, selection, rows, group outcomes and snapshots; no socket or pairing. On Projects the waiting snapshot added the hand and the empty one cleared it and restored the Workspaces label. At 920×680 I confirmed with Enter and dismissed the toast for partial success, then for two identical refusals. The count appeared only for partial success. Both messages named /editor once and wrapped without clipping the close control.

At 375×660 I chose Monday on the older card. Applying the empty request snapshot to the Pinia store cleared the draft and replaced all controls with a quiet “Asked 1 question” paragraph. No send, horizontal overflow or browser errors. Inspected both states and both desktop crops. No visual correction needed. This checks how a retired request renders, not whether a paired client receives the snapshot.

IR-002 / IMP-18: revisited UXJ-005, UIS-007 and VIS-026. Isolated Vue/Vite and headless Chrome with the real strip, primary navigation composable, waiting marks, badge, request stores, conversation feed, user request segment and card. Real English catalog, icon bundle and Tailwind. A small harness supplies the route and selected target, list, workspace/shell boundaries and synthetic fixed-height history rows around the real card; no network to a node or external sites. Scope: component behavior, not a mounted application.

Clicked Projects, delivered the request with the old selection retained, hovered Workspaces, returned to the agent, loaded two earlier pages and clicked the latest arrow. Repeated with real wheel input during page two. At 720×700 the 16px hand and white ring sit on the tree icon, the name and tooltip include “Needs you”, and the selected chat loses the badge. The card sits flush with the top of the feed, no cropped text or controls. The arrow reaches the bottom without dropping the card; the same line stayed at y=403 after the page arrived. Also checked keyboard focus and the badge at 720×540 (bottom at 432px). No further visual correction needed.

Inspected the approved web-design specification and reference components alongside the composer, message rows, tool calls and side panels. IMP-08: local Vite build of the actual UserRequestSegment, RequestCard, notice, WaitingMark, card controller, stores, icon bundle, English messages and Tailwind stylesheet, rendered by headless Chrome via playwright-core. Fresh browser context at 640×620 and 375×620; temporary fixture supplies the active target / outcomes, localization lookup, phone detection and file, tab and computer boundaries. No desktop or node connections. Browser errors, overflow, incorrect emitted data and unexpected DOM states fail the fixture.

Submitted empty required fields, picked Tuesday then Monday, typed and used Shift+Enter and Enter (advance on desktop, newline on phone), checked failure text and preserved answers, then retried. Checked ordered outgoing message, closed line as button vs plain text, desktop Activity action, file click, change field, Back and Looks good, Show for this node and its absence for a peer. Inspected legibility, spacing, focus border and phone button fit. Fixture setup corrected Pinia initialization and a cancelled-transition wait; final runs have no console errors. No visual correction needed after inspection. Additional fixes during unit checks: avoid an empty badge's list projection and localize the phone return label. Preview was not a device pairing, full shell, actual viewer, actual keyboard overlay or server delivery test.

## Downstream Coverage Hints / Suggested Scenarios

- After source review, rerun **MSP-1016-10 unchanged** on the corrected build. Also archive a Team with a waiting member and a run with a stopped delegate waiting in its chat on the paired phone. Check the form and hand, not just the row. Exercise a group refusal through the actual mutation, including the working agent's name, and verify only successful rows leave. Check remote closure/reopen and absence of an archived request after restart. See D-15 and the Tests table.

- Use the supplied ask and contract probes as starting points in an isolated worktree deployment. Real Codex, Claude and Gemini cases with the exact shipped texts (AC-012); verify eager AGY projection live and after restore, and that defaults do not enable Claude/Grok native question tools.
- Two clients, older request outside initial history, earlier-page error/retry and jump arrow; check visuals with the full desktop and paired phone, including actual files, computer and IME. Exercise an answer queued behind an already queued message and a replacement while delivery is pending.
- Verify every sender on refusal, not sent, unknown and recovery with a nonempty composer including tags, mentions and files. Include delegated peer, multi-level Team/Org, app-owned same-name tool and archived or closed Task. Reload and restart; check failure reason alongside waiting_for_user.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Implementation checks only. API/E2E owns full executable coverage including integration and E2E callers mechanically updated here, gated live / two-node checks and acceptance evidence. Follow `TESTING.md` and SR-017 (`handoffs/evidence-decision-019.md`) for the approved signed-in runtime tests after review; no such tests or credential access in IR-003. Keep isolated starts, conversation order / related cross-cutting checks and fresh-checkout and packaging gates as applicable; delivery owns release decisions. No launch of the user's running installation. No release without the user's word.
