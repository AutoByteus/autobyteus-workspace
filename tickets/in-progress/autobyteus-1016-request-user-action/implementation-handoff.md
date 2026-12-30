# Implementation handoff — autobyteus-1016

## Upstream Artifact Package

Initial cycle IR-001 (`implementation-revision-record.md`). Requirements, investigation and decisions: `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md` (SR-013). Implementation follows `design-spec.md` D-1–14, `evidence/tool-use-measurement.md` and the approved `ui-ux-spec.md` (request-user-action-1016, web-design e7851bae; reference revision d0e4c2ab). Independent architecture pass: `design-review-report.md`, `architecture-review-revision-record.md` ARCH-REV-002. No triggering rework, CRR, API-REV or DR.

## Current Implementation Summary

An automatically exposed platform tool asks for answers, a review or another action. Its result completes immediately. A shared parser defines what was asked. The node records it and publishes waiting IDs; the agent's chat holds the actual call. The user's reply is ordinary input. The node also reports the open request to a delegator. No new answer command, model prompt or application change. Source from 3569cbb876 was selected, not merged.

## Routing Classification (Mandatory)

**Large / High confirmed → Code Review.** Same as design classification: all runtime tool inventories, persistence, live input, history, four send paths, a new credentialed feed, desktop and phone. No new design impact, no scope change, direct-route self-review not applicable. Implementation checks below are not API/E2E sign-off.

## Reviewed Behavior Implementation Trace

| UC | Approved outcome | Production path | Implementation result |
|---|---|---|---|
| 001 | Answer one or more questions | contracts parser → agent-tools/user-action → UserActionRequests → ToolCallSegment / UserRequestSegment → useUserActionCard → activeContextStore | Implemented; validation, optional and multiple choices, keyboard and notices checked |
| 002 | Other action, Show, Done | request-user-action.ts checks listUsable; card → useComputerFocus / mobile navigation | Checked Show binding and peer exclusion; actual computer left to API |
| 003 | Composer plus filled answers | userActionAnswersStore → filledIn / withAnswers → draftMessage / activeContextStore → existing agent, team, org and delegated senders | Partial answers tested, ReturnableDraft contains only original words and selections |
| 004 | New request replaces prior one | UserActionRequests.ask serialized write → feed → userActionRequestsStore.applyMessage | Tested; failure to store does not replace |
| 005 | Hand at own row or folded ancestor | UserActionRequestsFeed → waitingRunIds / useWaitingMarks → history, run list, projects, phone rows and buttons | Checked folding, older rows, exception for visible agent; full tree on devices pending |
| 006 | Restart, reconnect, second window | atomic open-requests.json → load, feed.subscribe, NodeChangeFeed, useShownOpenRequest → AgentConversationFeed / useRequestInFeed | Reload and page seek tests; second node client and process restart pending |
| 007 | Invalid call refused, no card | parseUserActionRequest, requestUserAction, native and MCP result handlers, askedUserActionOf | Parser, file/computer rejection and successful-only rendering checked |
| 008 | Writable agents get the platform tool | runtime-agent-tool-exposure, MCP registry + initialize, native listedToolNames, AGY capsule and converter | Checked availability and eager/wrapped shape, not live model behavior |
| 009 | No unnecessary requests | measured tool description and 232-byte MCP instructions | Shipped texts; live use-rate test pending |
| 010 | Visibility, delete, stop | markedRunsOf / standing and placements, list projection, committed runDeleted and runReleased | Feed tests; stopping does not delete |
| 011 | Applications and system agents excluded | exposure boolean + adapter availability and applicationCollisionPolicy; readiness consumes reserved names | Same-name application routes to application; no change to applications |
| 012 | Claude and Grok native questions off | existing backend gates untouched | Preserved; existing Claude/Grok unit suites passed |
| 013 | Review files | reference validation → RequestCard file-path-action through ToolCallSegment and AIMessage; review field / Looks good | Event and change/back tested; viewer integration pending |
| 014 | Peer chat | requestOpenInChat / pending tray, delegatedRunsStore; never a local feed entry | Tested inference, card shortcut omission and peer transport; two nodes pending |
| 015 | Status contains the request | DelegatedAgentStatus.withStatusDetails → openRequestOf, not ancestor membership | Checked for agent and Team members, independent of status |

## Key Files Or Areas

Source baseline 8c1c3343e5, monitor boundary correction 0ceab1a9ea, shared readonly outgoing contract for local submission 1fba2a056c. See `git diff --name-only fedacb1883..1fba2a056c`. Documentation: glossary, case 99, test catalog, server tools/events/AGY/history/access and web execution/layout/projects/remote access. AR-008: contract C includes `request`, per D-12 rather than the contrary tradeoff sentence. AR-009: required `requestUserActionEnabled` cloned in the session registry. No-draft failure clears `submissionPending` before throwing to the card.

## Important Assumptions

An answer delivered here hides only its recorded ID; another device waits for USER_MESSAGE. Queued user message IDs at ask time are in memory only. Only a peer's loaded chat (including its pending tray) is authoritative for a peer request. The local feed never clears unseen peer drafts. Window-local answers are not persisted.

## Known Risks

Real CLI selection, cross-device timing, peer restart, full paired-phone shell and actual file/computer viewers have not been independently validated here. The approved peer limitation applies when a message already waited before a peer asked. A failed disk removal logs a warning, so a restart before another successful write can restore a stale entry.

## Task Design Health Assessment Implementation Check

Feature; Duplicated Policy Or Coordination / Boundary Or Ownership Issue. **Refactor Needed Now**, matched: one AGY MCP predicate, one sent-message reader, draft-aware send through the existing ports, one application name reservation decision. No design escalation. Approved process binding used for registry-built tools. Existing FU-001 unchanged.

## Legacy / Compatibility Removal Check

No compatibility branches or legacy old behavior retained in scope. Old static-name API and separate draft/mention send signatures removed. No new follow-ups. DESIGN.md revisited: no duplicate send or answer transport; wrappers read in one place; ID-only feed; card does not move the chat. Checked effective nonblank source lines (excluding tests and generated outputs): studio composition 500 → 499, feed 484 → 498, native factory 493 → 492, Org store 487 → 488, Team store 498 → 488. No growth above 500. The 221-line physical card controller is a single responsibility (control behavior); draft, presentation, answer protocol, keyboard viewport and scrolling live separately. No additional deviations.

## Persisted Data Transition Check

Not Affected (new data only), as designed. New file only; no version or migration. Missing means empty; unreadable means empty with a warning; invalid entries are skipped; read does not rewrite it. Reload and corrupt entries exercised.

## Environment Or Dependency Notes

Ticket worktree `codex/autobyteus-1016-request-user-action`. macOS 26.7.5, Node 22.23.1, pnpm 10.28.2, offline install and shared builds. Focused checks with isolated test data, no live provider calls, no user node. No base merge. Logs below use `B=autobyteus-server-ts`, `W=autobyteus-web`, `P=autobyteus-agent-presentation-contracts`.

## Test Impact Plan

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

2026-12-30. M = macOS 26.7.5 arm64, Node 22.23.1, pnpm 10.28.2, worktree. WIP = fedacb1883 plus implementation as it was built before 8c1c3343e5. Each numbered file under `evidence/` has the command with exact test paths, counts and any failing case before correction. Full temporary console logs at `/tmp/ua1016.e1fh` on the implementation machine (b1–7, w1–8, bt/wt variants and the named gates); use committed excerpts after cleanup. Counts overlap on targeted reruns.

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

Earlier typecheck diagnostics fixed: the outgoing attachment array is readonly throughout submission; listUsable needs a run discriminant; AGY fixture now uses the wire name, web includes the extracted polling owner and migrated mobile, Team and mention-discovery fixtures. Test doubles updated, not production compatibility paths. No change to either baseline. The CI-like checks used an isolated HOME and a minimal environment; Nuxt warnings about duplicate imports are not new test failures.

**Cycle dispositions (IMP-10).** First run caught the active store importing a composable that itself reads stores. Fixed: active owns the current open ID; only the monitor uses `useShownOpenRequest` to find that row. No reciprocal pair added at any depth. Six nonblocking scope changes reviewed:

1. Server file group 451 → 454: the two AGY native readers use transcript-step which now depends on the existing MCP projector for one recognition policy (D-5). The other edge is a type-only Pick from AgentRunConfig. Retain: no second runtime lookup or new launch ownership.
2. Server depth 1: owner reads execution identities, run lifecycle and atomic writer, injected at composition. No reader import back from run history.
3. Server depth 2: user-action tools and request owner added; binding's owner reference is type-only. No application import in the owner.
4. Server depth 3: same feature boundaries, static MCP provider routes into the tool; composition injects narrow status and list readers. No new inverse pair.
5. Web depth 2: shell/controller composables, feed service and value helpers join existing folder group. Stores do not import the feature composables; pure helpers do not read stores.
6. Web depth 3: adds the card components above those layers; the feed takes an open-request prop and does not import stores. Reviewed and retained.

## Frontend Rendered-Result Check

Inspected the approved web-design specification and reference components alongside the composer, message rows, tool calls and side panels. IMP-08: local Vite build of the actual UserRequestSegment, RequestCard, notice, WaitingMark, card controller, stores, icon bundle, English messages and Tailwind stylesheet, rendered by headless Chrome via playwright-core. Fresh browser context at 640×620 and 375×620; temporary fixture supplies the active target / outcomes, localization lookup, phone detection and file, tab and computer boundaries. No desktop or node connections. Browser errors, overflow, incorrect emitted data and unexpected DOM states fail the fixture.

Submitted empty required fields, picked Tuesday then Monday, typed and used Shift+Enter and Enter (advance on desktop, newline on phone), checked failure text and preserved answers, then retried. Checked ordered outgoing message, closed line as button vs plain text, desktop Activity action, file click, change field, Back and Looks good, Show for this node and its absence for a peer. Inspected legibility, spacing, focus border and phone button fit. Fixture setup corrected Pinia initialization and a cancelled-transition wait; final runs have no console errors. No visual correction needed after inspection. Additional fixes during unit checks: avoid an empty badge's list projection and localize the phone return label. Preview was not a device pairing, full shell, actual viewer, actual keyboard overlay or server delivery test.

## Downstream Coverage Hints / Suggested Scenarios

- Use the supplied ask and contract probes as starting points in an isolated worktree deployment. Real Codex, Claude and Gemini cases with the exact shipped texts (AC-012); verify eager AGY projection live and after restore, and that defaults do not enable Claude/Grok native question tools.
- Two clients, older request outside initial history, earlier-page error/retry and jump arrow; check visuals with the full desktop and paired phone, including actual files, computer and IME. Exercise an answer queued behind an already queued message and a replacement while delivery is pending.
- Verify every sender on refusal, not sent, unknown and recovery with a nonempty composer including tags, mentions and files. Include delegated peer, multi-level Team/Org, app-owned same-name tool and archived or closed Task. Reload and restart; check failure reason alongside waiting_for_user.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Implementation checks only. API/E2E owns full executable coverage including integration and E2E callers mechanically updated here, gated live / two-node checks and acceptance evidence. Follow TESTING.md for vault-only live access, clean isolated starts, conversation order / related cross-cutting checks, demo build, and fresh-checkout and packaging gates as applicable; delivery owns release decisions. No launch of the user's running installation. No release without the user's word.
