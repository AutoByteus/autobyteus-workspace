# Implementation handoff — autobyteus-1047

## Upstream artifact package

- Branch `codex/autobyteus-1047-closed-request-card`; initial implementation `36a4cf866b` after `ac5d771386`, local fix `a8c6d1ba56` after `5358fac3aa`. The initial implementation commit includes the architecture reviewer's two reports. Evidence commit `5e4834f8d4`. Target `personal`; no merge.
- [Requirements](requirements-doc.md) approved at SR-031, [investigation](investigation-notes.md), [solution history](solution-revision-record.md), [design](design-spec.md) SR-033. The earlier solution-to-implementation handoff is withdrawn.
- [Tool text](tool-text.md) is binding. Product Team UI specification, revision 4: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/closed-request-card-1047/ui-ux-spec.md`. [Real calls](evidence/real-calls.md) are context, not a validation run.
- Independent architecture review required and passed: [report](design-review-report.md), [record](architecture-review-revision-record.md), ARCH-REV-003, AR-001–006 resolved. Rework triggered by [source review](code-review-report.md) and [CRR-001](code-review-revision-record.md), CR-001 and CR-002.

## Current implementation summary

Rework, [IR-002](implementation-revision-record.md#ir-002--explicit-picks-and-desktop-restore), SR-033 / ARCH-REV-003 / CRR-001. API-REV and DR: N/A. Delta for CR-001/002: `git diff 5358fac3aa a8c6d1ba56`. Only `useUserActionCard.ts` and `card.spec.ts` changed.
An agent can ask only where its definition or Team selects the tool and it has a user chat. Review takes links or files or both. The composer, form and Activity distinguish the request, suggestions and the person's own words. Only one request can stand as a form. Other calls use the ordinary card. The phone shows call details over the mounted chat.

## Routing classification

**Large / High confirmed → Code Review.** See design “Task Size And Architectural Risk”. The same shared contract reaches multiple runtimes and saved requests. List updates, chat rows, local answers and delivery meet across two shells. No new design impact. Direct-route self-review: not applicable.

## Reviewed behavior implementation trace

Paths are relative to the relevant package; results are implementation checks, not release acceptance.

| UC | Path and outcome | Evidence |
| --- | --- | --- |
| 001 | `UserRequestSegment` chooses `RequestCard` or `ToolCallIndicator`. `userActionFormStore` waits for a successful row, coalesces first arrivals, holds a sending draft and swaps directly. `useRequestInFeed` moves focus and keeps the previous top; `AgentUserInputTextArea` preserves the selection relative to the end. The serialized server write reports replacement. | 02, 03, 07 |
| 002 | `answerMessage` reads the ordinary message suffix including `(no answer)`. `UserMessage` uses answer positions, not question text; omissions beside other words are hidden. Existing blocks still parse. | 03, 07 |
| 003 | `ToolCallIndicator` → `useMobileNavigation` → `MobileRunTargetView` → `MobileActivityDetail`. The history entry retains the run and call ID; Back after direct entry restores the chat. A missing activity has its normal missing state. | 03, 07 |
| 004 | `ActivityFeed` reveals an initial highlight on mount and aligns tall calls at the top. `ToolActivityItem` expands on highlight. | 03, 07 |
| 005 | The existing phone Activity list keeps its own Back destination. Both details use `AskedRequest`; the short raw arguments stay folded when a request can be read. | 03, 07 |
| 006 | `useUserActionCard` still submits with no composer draft; `activeContextStore.deliver` owns the in-flight tag and outcome. A read-only interval keeps answers editable but disables submission, including Enter. | 03 |
| 007 | `parseUserActionRequest` validates review arguments before `requestUserAction` checks files. Journal and summary use links then paths. `AddressText` uses the external link opener; files still emit the normal file action. | 01–03, 07 |
| 008 | `useAddressReach` checks loopback against peer, phone session and embedded window, including the Windows own-node route. A remote address is explained, not clickable. | 03, 07 |
| 009 | Optional description for review or other, limited to 300 code points; act buttons follow it. | 01, 03, 07 |
| 010 | `buildRuntimeAgentToolExposure` uses selected agent/Team names and chat eligibility. Native resolution checks the same flag as MCP, instructions and eager listing. App-owned names remain separate. Read the note and examples in the actual contract, not the old handoff. | 01, 02; live outcomes outstanding |
| 011 | `requestAnswers` derives untouched recommendations without copying them into `userActionAnswersStore`. Only Send includes untouched values. Clicking the preselected choice explicitly counts as a pick beside a chat message. Restore removes the edit and returns the desktop caret to the end of the field without refocusing the phone field. The details keep the recommendation, not the person's answer. | 01–03, 07, 10–11; live rate outstanding |

Scope Guardrail and Change Scope respected. No application, editor, unrelated prompt, provider question tool, deployment or release changed. The beta is for delivery; stable is separate (FU-004).

## Key areas, assumptions and risks

- Contract source and built distribution; server user-action tool, exposure, instructions, storage and journal; web request state and shared views; glossary, server/web module docs and catalog. Exact paths: `git diff --name-only ac5d771386 36a4cf866b`.
- One form entry is made at the time the form ID is assigned. Missing entries then mean the draft has ended. A waiting row can still be running, but it cannot take the form yet. A peer has no local list; the message after the old row distinguishes delivery from replacement. A late list on reload may cost the approved half second.
- Model choices, actual time between calls, native keyboards, external browser handoff, Windows relay and assistive technology remain outside these checks. The fixed omission marker has the meaning in contract C.

## Task design health, legacy and persistence

Behavior Change. Ownership Overlap for finished calls; otherwise No Design Issue Found. Bounded Refactor Needed Now implemented: the second closed presentation, its copy and the automatic tool grant are gone. No design challenge or deviation. Reapplied DESIGN.md and the shared design principles. Shared rendering does not import either shell; no combined catch-all shape, fallback or compatibility switch. Removed obsolete code in scope; no new out-of-scope dead code found (existing FU-005 remains separate). No changed implementation source exceeds 500 nonblank lines or a 220-line delta. The largest is `AgentConversationFeed.vue` at 496; keep swap logic in its composable.

**Directly Usable — No Migration**, per design “Persisted Data / State Transition Decision”. No file rewrite or compatibility reader. Valid requests survive restart independently of later tool selection. Obsolete `review_files` is invalid, so storage's existing skip-and-warn rule applies; the old call remains an ordinary card and old message blocks still read. No changes to the store file format or transport. See IMP-01–03 for parser, persistence and history-reader checks.

## Environment and dependencies

macOS 26.7.5 arm64, Node 22.23.1, pnpm 10.28.2, isolated HOME and CI, no live credentials or user instance. Frozen offline install; `pnpm -C autobyteus-server-ts prepare:source` and `pnpm -C autobyteus-web exec nuxt prepare`. No lockfile or baseline change. Generated untracked application SDK dist outputs moved out of the tree after checks; prepare regenerates them. No GraphQL/codegen change.

## Test Impact Plan

IR-002 before edits, `5358fac3aa`: CRR-001 affects only UC-011. `pnpm --silent test-catalog:files user-action-requests`: 12 files. `rg -n 'useUserActionCard|partsToSend\(' autobyteus-web -g '*spec.ts'` plus the mounted form in `card.spec.ts`: add a direct click followed by the composer's own-parts read; update the restore test to activate the button with focus and verify the desktop caret. Rerun this group's web specs and inspect desktop and touch restore. Earlier results for other paths stand: only ticket documents changed between `36a4cf866b` and this review. No new group, contract or GraphQL scope.

Before changes, ac5d771386. SR-033 / ARCH-REV-003 (Large / High), no failing reproduction supplied. Catalog rules 2, 3 and 6; `pnpm --silent test-catalog:files autobyteus-runtime codex-runtime claude-runtime antigravity-runtime acp-runtime grok-runtime deepseek-runtime app-runtime agent-tools mcp-and-tool-lists running-agent-updates collaboration projects run-history user-files context-files phone migrations agent-runs teams orgs streaming conversation-view composer work-journal user-action-requests run-list computers remote-collaboration nodes node-access remote-access web-shell build-release server-lifecycle others restart-resume skills app-config agent-definitions team-org-definitions stream-contracts ts-agent ts-tools memory compaction runtime-availability model-routing token-usage workspaces person-profile background-tasks file-explorer`. Searched across tests, helpers and gated probes for request names, old action, refusal, closed-line labels, selectors, ask, draft and answer APIs, tool list assertions and exposure, activity/navigation, composer and active target owners (166 initial candidate paths including fixtures). Recheck references as names change.

| Groups | Decision and reason |
|---|---|
| user-action-requests, stream-contracts, contract package | Needs Update / Add: change shapes, instructions and results, drafts, open vs shown timing, choices, marker, address reach, message and swap scenarios. Live and paired probes need updated actions, agent tools and closed assertions (API/E2E). |
| autobyteus-runtime, antigravity-runtime, agent-tools, mcp-and-tool-lists, app-runtime, agent-runs, collaboration, work-journal | Needs Update / Add: opt-in at agent and Team, application exclusion, native list and resolution, MCP instructions, AGY, delegated status, journal, sender and reconnect. Keep unrelated exact list checks. |
| phone, conversation-view, composer, remote-access | Needs Update / Add: form/indicator, summaries, details, Activity, Back, answer rendering, focus, feed, cursor. Replace old gray-line and quoted-question assertions. |
| codex-runtime, claude-runtime, grok-runtime, acp-runtime, deepseek-runtime, running-agent-updates, skills, runtime-availability, model-routing, memory, server-lifecycle, app-config, agent-definitions, team-org-definitions, ts-agent, ts-tools | Still Valid unless pinning the previously automatic tool: unchanged transports, registry, tools other than this one, Team and editor selection. Exact list hits checked separately. |
| teams, orgs, streaming, run-history, run-list, restart-resume, remote-collaboration, nodes, node-access, migrations, context-files, user-files, projects, computers | Still Valid: identity, storage, older history, delivery, permissions and file / computer routes unchanged; exercise neighbors. |
| web-shell, build-release, others, compaction, token-usage, workspaces, person-profile, background-tasks, file-explorer | Still Valid: guard checks and consumer mocks, no change to unrelated active-context APIs. |
| Other hits and validation fixtures | Still Valid except usages of the replaced interface. Broader executable proof owned by API/E2E. |

Not picked: agent-runtimes-page, runtime-accounts, runtime-installs, runtime-switch, run-settings, memory-sync, agent-packages, media-tools, file-shares, terminal, app-catalog, app-pages, app-sdks, evaluation-instances, secrets, extensions, integrations, github-connection, llm-providers, embeddings, settings, updates, ios-app, android-app, desktop-shell, message-gateway, ts-llm, ts-memory, ts-other. None owns a changed tool policy, renderer, navigation, storage reader or sender; no platform or packaging change.

### Search and final coverage decisions

`rg -l 'request_user_action|review_files|userRequest\.|user-request-(closed|ask)|askedUserActionOf|openRequestId|draftOf\(' autobyteus-web autobyteus-server-ts/tests autobyteus-agent-presentation-contracts/tests` plus owner and tool-list searches. Same-name unrelated composer and settings helpers stay valid. Re-listed the same groups after the changes: three additions, no moves or removals. Lists and search results in local scratch `/tmp/ua1047.OCdE/{pre,post,hits}`. All changed tests are in the pick.

- **Needs Update / Add (implemented):** the files below. AC-001–006 and AC-011: old line and answer assertions, navigation, rows and drafts; AC-007, 008, 010, 014: link reach, description, recommendations; AC-012, 013: tool lists, instructions, results and refusals.
- **Needs Update (API/E2E):** the live and phone cases below still encode old assumptions. They are not passing evidence for this change. All remaining hits still valid. No stale unit assertion retained.
- Selected implementation checks: IMP-01–09 initially, IMP-10–12 for IR-002. The team role boundary assigns E2E edits as well as running them to API/E2E; the design's executable cases are downstream work, not a waiver.

### Group evaluation

IR-002: `user-action-requests` 12 → 12 (identical paths). Still one feature: the two assertions in the existing `card.spec.ts` exercise the same form lifecycle. No other owner or group changed. Initial evaluation below.

| Group | Files before → after | Evaluation | Changed tests |
| --- | --- | --- | --- |
| stream-contracts | 24 → 24 | Still one feature: Validated presentation payloads including the request. | user-action-request.test.mjs |
| work-journal | 27 → 27 | Still one feature: Platform request entries in the journal. | platform-tool-converters.test.ts |
| antigravity-runtime | 63 → 63 | Still one feature: Eager tool exposure for this runtime. | agy-run-capsule.test.ts |
| autobyteus-runtime | 27 → 27 | Still one feature: Native materialization, listing and run start. | autobyteus-agent-run-backend-factory.test.ts, autobyteus-agent-tool-resolver.test.ts, autobyteus-runtime-tool-exposure.test.ts |
| agent-runs | 128 → 128 | Still one feature: Selection at run creation and delivery to the active chat. | runtime-agent-tool-exposure.test.ts, activeContextStore.spec.ts |
| teams | 84 → 84 | Still one feature: Team instruction parity. | member-collaboration-instruction-provider-parity.test.ts |
| collaboration | 159 → 159 | Still one feature: Status reported by a delegated agent. | delegated-agent-tools.test.ts |
| agent-tools | 21 → 21 | Still one feature: Agent Tools MCP catalog and host. | agent-tool-mcp-catalog.test.ts, agent-tools-mcp-host.test.ts |
| user-action-requests | 9 → 12 | Still one feature: One request lifecycle, including its addresses, visible form and swap. Added addresses, form and swap. | request-user-action.test.ts, tool-visibility.test.ts, addresses.spec.ts, card.spec.ts, form.spec.ts, requests.spec.ts, swap.spec.ts |
| composer | 33 → 33 | Still one feature: Caret position on external text changes. | AgentUserInputTextArea.spec.ts |
| conversation-view | 56 → 56 | Still one feature: Cards, messages, Activity and their summaries. | ToolCallIndicator.spec.ts, UserMessage.spec.ts, ActivityFeed.spec.ts, toolCardPresentation.spec.ts |
| phone | 113 → 113 | Still one feature: Mobile navigation and the details over run or Activity. | MobileRunScreen.spec.ts, MobileActivityDetail.spec.ts, useMobileNavigation.spec.ts |

## Checks run

Date/environment as above, 2026-12-31. The commit identifies the code exercised; precommit checks used the same files on the worktree, except the earlier iterations explicitly listed in IMP-08. Full local logs in `/tmp/ua1047.OCdE` (keys below); committed excerpts and screenshots in [evidence](evidence/). Commands were run at lowered priority with a clean environment. Each command in a multi-command row is also in the evidence.

| ID | Command / steps | Commit | Code and criteria | Result and evidence |
| --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-agent-presentation-contracts test`, compare binding text and parsed refusals | 36a4cf866b | Input A, AC-007/010/013/014 | Pass, [37 tests and exact match](evidence/IMP-01-contract.txt) (ct2, words) |
| IMP-02 | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/user-action-requests tests/unit/agent-tools/mcp/agent-tool-mcp-catalog.test.ts tests/unit/agent-tools/mcp/agent-tools-mcp-host.test.ts tests/unit/agent-tools/delegated-agents/delegated-agent-tools.test.ts tests/unit/agent-team-execution/teams/member-collaboration-instruction-provider-parity.test.ts tests/unit/agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.test.ts tests/unit/agent-execution/backends/autobyteus/autobyteus-agent-tool-resolver.test.ts tests/unit/agent-execution/backends/autobyteus/autobyteus-runtime-tool-exposure.test.ts tests/unit/agent-execution/backends/antigravity/agy-run-capsule.test.ts tests/unit/agent-execution/shared/agent-runs/runtime-agent-tool-exposure.test.ts tests/agent-work-journal/rendering/work-journal/platform-tool-converters.test.ts --no-watch` | 36a4cf866b | Tool, runtime selection, persistence, status and journal; AC-005/007/010–014 | Pass, [189 tests in 14 files](evidence/IMP-02-server.txt) (b3) |
| IMP-03 | `pnpm -C autobyteus-web test:nuxt stores/__tests__/user-action-requests stores/__tests__/agent-runs/activeContextStore.spec.ts ToolCallIndicator.spec.ts UserMessage.spec.ts toolCardPresentation.spec.ts MobileActivityDetail.spec.ts MobileRunScreen.spec.ts useMobileNavigation.spec.ts AgentUserInputTextArea.spec.ts ActivityFeed.spec.ts ToolActivityItem.spec.ts AgentConversationFeed.spec.ts AgentEventMonitor.spec.ts --run --maxWorkers=2` and `pnpm -C autobyteus-web test:nuxt AgentEventMonitor. UserMessageMobileAttachments UserMessageFirstSubmission UserMessageHistoryFiles UserMessageStoredUploadNames ToolCallSegmentDelegationCard useMobileSubjectRestore toolDisplaySummary.spec.ts useRequestInFeed --run --maxWorkers=2` | 36a4cf866b | Chat and phone components, drafts, delivery, navigation, neighbors; AC-001–008/010/011/014 | Pass, [273 and 90](evidence/IMP-03-web.txt) (w4, w5; AgentEventMonitor.spec.ts overlaps) |
| IMP-04 | `env GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 NODE_OPTIONS=--v8-pool-size=1 pnpm -C <package> typecheck` for server and web | 36a4cf866b | Both projects including tests | Pass, [zero production errors; test baselines 711 and 84 unchanged](evidence/IMP-04-types.txt) (st2, wt2) |
| IMP-05 | Web package `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `icons:check` via pnpm; root `pnpm check:test-catalog` | 36a4cf866b | Shell separation, localization, icons and catalog | Pass, [zero unresolved, bundle current, 3808 test files](evidence/IMP-05-boundaries.txt) (guard) |
| IMP-06 | `pnpm check:module-cycles --ticket`, `pnpm check:contract-dist`, `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py`, `git diff --check ac5d771386` | 36a4cf866b | Committed imports, dist and repository | Pass, [0 new reciprocal pairs, exit 0; three dist packages match](evidence/IMP-06-gates.txt) (checks) |
| IMP-07 | Isolated Vite/Chrome component preview, `node /tmp/ua1047.OCdE/view/inspect.mjs` from web package | 36a4cf866b | AC-001–004/007/008/010/011/014 visible states | Pass, [computer OK 1080 540; phone OK 390 748](evidence/IMP-07-preview.txt) (v5) |
| IMP-08 | Setup and earlier runs of the checks above | ac5d771386 + work in progress | Build, test harness, new fixtures, UI polish | [Initial failures and corrections](evidence/IMP-08-setup-and-iterations.txt), superseded by passes above (install, prep, nprep, ct, b1, b2, w1–3, st, wt, v1–4) |
| IMP-09 | `scripts/check_secrets.sh` and `python3 scripts/check_repository_artifact_hygiene.py` | 5e4834f8d4 | Evidence and ticket commits | Pass, [no secrets found, hygiene passed](evidence/IMP-09-scan.txt) (scan) |
| IMP-10 | Web `test:nuxt stores/__tests__/user-action-requests/card.spec.ts --run --maxWorkers=2` before the fix, then `pnpm -C autobyteus-web test:nuxt stores/__tests__/user-action-requests --run --maxWorkers=2` | 5358fac3aa + tests → a8c6d1ba56 | CR-001/002, AC-014 | [Two failures reproduced, then 40 passed across five files](evidence/IMP-10-recommendations.txt) (red2, green) |
| IMP-11 | `node /tmp/ua1047.OCdE/view/check-restore.mjs` from web package | a8c6d1ba56 | UC-011, TR-018/019 | Pass, [only explicit choice counted, desktop caret 32/32, no phone refocus](evidence/IMP-11-restore.txt) (r2preview) |
| IMP-12 | Both IMP-04 typecheck commands, `pnpm check:test-catalog` and IMP-06 gates excluding unchanged contract dist, diff from `5358fac3aa` | a8c6d1ba56 | Repository gates for TypeScript delta | Pass, [zero production errors, baselines unchanged, no new pairs](evidence/IMP-12-delta-gates.txt) (r2wt, r2st, r2gates) |

IR-002 reuses IMP-01/02 and unaffected IMP-03/05/07 results. No merge, contract or GraphQL change. No new import in production. IMP-12 ticket comparison at `a8c6d1ba56`: target and base recorded in its evidence; the same two web group advisories retain the dispositions below. Live and device coverage remains with API/E2E.

No merge. Initial ticket comparison: origin/personal `92f0f92b86`, unique base `f942368f1d`, candidate `36a4cf866b`. Both advisory cyclic groups accepted as in design “Dependency Rules”: at depth 2 the shared `components/userAction` joins the existing web group (98 → 99) so chat, mobile and Activity use the same presentation; at depth 3 (115 → 116) the run view opens the existing mobile detail and the request segment uses the existing indicator. Shared parts depend on localization, reach and utilities, not the shells. Neither adds a reciprocal pair. No integrated gate claimed. Nonblocking runner warnings included duplicated Nuxt auto-imports, test-only injection warnings, KaTeX document mode and Node module detection during localization audit.

## Frontend rendered-result check

Against UI revision 4, using the existing indicator, form, user message, phone bar, details, Activity item, Tailwind and phone conversation styles. Local component preview, not a paired node: synthetic messages and injected send, routing, external link and activity boundaries. Real selection and delivery state, router history, focus/scroll and reconnect are separately exercised in unit/component tests; the screenshots do not prove physical-device behavior. The first render showed the mark crowding the text. Made its space explicit, constrained the grid and checked again with the phone stylesheet. Exercised touch/click, clear and restore, Send, tap to open and Back, review change and swap, English and Chinese and a long answer. No document overflow or preview console errors.

| Computer | Phone |
| --- | --- |
| [Open](evidence/IMP-07-computer-open.png) · [closed and Activity](evidence/IMP-07-computer-detail.png) · [review](evidence/IMP-07-computer-review.png) | [Open](evidence/IMP-07-phone-open.png) · [Chinese](evidence/IMP-07-phone-open-zh.png) · [wrap](evidence/IMP-07-phone-long.png) · [cleared](evidence/IMP-07-phone-clear.png) · [closed](evidence/IMP-07-phone-closed.png) · [details](evidence/IMP-07-phone-detail.png) · [review](evidence/IMP-07-phone-review.png) · [replacement](evidence/IMP-07-phone-swap.png) |

IR-002: [desktop restore](evidence/IMP-11-computer-restored.png) and [phone restore](evidence/IMP-11-phone-restored.png). In the same Chrome fixture, clicking or tapping the already selected choice contributed just that answer to the composer. Restoring with Enter brought back desktop focus at the end of the field; typing appended and Enter advanced. Restoring by touch after leaving the phone field did not focus it. This checks DOM focus, not a native keyboard.

## Downstream coverage and executable validation still required

Not run here: API, E2E, live providers, packaged devices and release. API/E2E should make its independent pick, then include:

1. `tests/e2e/user-action-requests/request-user-action-live.e2e.test.ts` (server): select the tool explicitly, add the unselected counterpart, replace the old review name, test AC-009/014 on signed-in Codex, Claude and Antigravity and measure call spacing. Use TESTING.md live gates and test vault only. AC-012 also needs editor and Team add/remove, new chats and runtime visibility. `tests/e2e/runtime/teams/team-tools-real-runtimes.e2e.test.ts` lines 287, 336–339 still expect automatic exposure without selecting it.
2. `tests/e2e/user-action-requests/mobile-request-cases.mjs` (web): replace the closed-line selector and assertions, old review name, missing-answer expectations, account for settling and opt the asking fixtures in. Check `tests/e2e/phone/mobile-computers-996-cases.mjs` and its asking agent too. Exercise desktop and phone, second device, restore, link/file openings, long detail, Back and reload, a replaced form during typing and the delivery race.
3. Check keyboard continuity on clear and keyboard dismissal on a swap, and screen reader behavior as far as the available simulator or emulator permits. Report gaps rather than asking the user to test.
