# Implementation Handoff — autobyteus-1029

## Upstream Artifact Package

Ticket: `tickets/in-progress/autobyteus-1029-sdk-parts-language/`. Solution Designer approved the requirements within the user's direction (2026-12-29); design ready, no additional approval pending. Basis: [requirements](requirements-doc.md), [investigation](investigation-notes.md), [solution history](solution-revision-record.md), [design](design-spec.md) and [handoff](handoff.md). No UI supplement. High risk selected independent architecture review: [report](design-review-report.md) and [history](architecture-review-revision-record.md), ARCH-REV-002 Pass on SR-002. Reviewer documents committed in db6af3aa8c as requested. No rework trigger.

## Current Implementation Summary

Initial, [IR-001](implementation-revision-record.md); SR-002 / ARCH-REV-002. CRR, API-REV, DR and triggering findings: N/A. Implemented the resolved AR-001–003 design. Code 360194bc33, tests 806b9f45b6 with fixture corrections d7942f15f9 and 2c44e7fe3e, developer docs de7120ec4f.

## Routing Classification

- Task size **Medium**; architectural risk **High**, confirmed against design “Task Size And Architectural Risk”. One frontend SDK, but additions to published interfaces and a new representation across all chat states.
- **Code Review**. Direct-route self-review N/A. No design escalation: no change to web or node code, conversation contract, application manifests or releases.

## Reviewed Behavior Implementation Trace

Production paths are under `autobyteus-application-frontend-sdk/src/`.

| UC | Outcome | Path / notes |
| --- | --- | --- |
| 001 | Chat words, screen-reader names, dates, SDK failures and refusals follow the language | `agent-chat/agent-chat.ts` → view, switch, picker and voice draw from `agent-chat-texts.ts`. Model keeps calls, notices, error facts and the user's already-presented message. `conversation-actions.ts` owns switch outcomes, including working. |
| 002 | Viewer control, status and end messages | `computer-viewer/computer-viewer.ts` draw, with its own table including hidden retry, title and accessible names. |
| 003 | Startup before and after the provider, including a failed mount | `application-startup/application-startup-coordinator.ts` passes the tag for each state and draws failure before disposal. The default screen uses `startup-screen-texts.ts`, escaping details as before. No subscription that might overwrite the app. |
| 004 | Switch in place | Both mounts subscribe until dispose. The view's `drawTexts` measures the first visible log child before the change, then compensates for its displacement or follows a pinned end. Same box, active voice and picker state; viewer redraw doesn't open a screen. Built-node Settings journey pending. |
| 005 | Independent application language | Startup offers language beside the client before handoff. `application-language.ts` selects override, client, browser in that order. Only the chosen source gets a listener. |
| 006 | Change the app's chat texts without remounting | Public `AgentChatTexts`, `setTexts`; omission keeps, undefined resets (except name). Step/error callbacks use the current conversation and current words. A stop failure never calls the app presenter. |
| 007 | Standalone/host without language | Browser tag at startup. `shown-language.ts` selects Simplified Chinese or English and uses a matching regional date locale. |
| 008 | Preserved English behavior | English table holds original labels. Existing SDK tests still cover connections, drafts, Continue, dictation and switching. Browser and integrated regression checks remain with API/E2E. |

Scope Guardrail: **Yes**. Key boundary: `sdk-failure.ts` holds the original sentences and identifies actual SDK-created errors by object identity. `application-agent-connection.ts` shares its transport error factory with `create-application-backend-mount-transport.ts`; the conversation client marks its own unavailable error. Public codes, classes and messages remain unchanged. Sent text isn't translated by guessing from a code or matching a sentence. See the [application guide](../../../docs/custom-application-development.md#your-page-in-the-users-language), SDK README and glossary for AC-011.

## Important Assumptions And Known Risks

- The application passes the startup client and keeps its presenters pure. It owns application-specific texts and notes; listeners can run in either order. The guide explains when to call `setTexts({})`.
- FU-001 stands: the node's finished notice sentence remains as sent. No provider, real microphone, remote computer or desktop app was used for implementation checks.

## Task Design Health Assessment Implementation Check

Feature / Shared Structure Looseness / **Refactor Needed Now**, matched: yes. No challenge or escalation. Keeping labels on items would have frozen the first translation and mixing error codes with provenance would have overwritten node reasons. Outcomes no longer import a switch view or a text table.

## Legacy / Compatibility Removal Check

- No compatibility wrappers, dual paths or in-scope old behavior. The browser default is part of UC-007. Removed the scattered word constants, old copy and default error functions, unused activity-open fact, string refusals and duplicated DOM builders. The panel now shares the existing small element helpers and keeps its icons beside the switch icons.
- Shared structures tight; per-part word tables, discriminated reasons, outcomes and current-step facts. No dead code left identified here or elsewhere. Shared principles reapplied; no deviations.
- All changed production files within 500 nonempty lines (max 496, view); no changed-line total over 220 (max 177, chat words). No test limit applied.

## Persisted Data Transition Check

**Not Affected** (design Data Contract; requirements Data Continuity). Implementation conforms; no stored shape, transport, migration, historical read or version-specific fallback introduced.

## Environment Or Dependency Notes

Ticket worktree `codex/autobyteus-1029-sdk-parts-language` targeting `origin/personal`. Local Mac, macOS 26.7.5 arm64, Node 22.23.1, pnpm 10.28.2. Frozen lockfile; no dependencies changed. Installation warned about devkit bin links before the devkit is built; not used in these checks. Heavy runs serialized, node tests capped at two and only one Chromium page at a time; load logged, no load-based deferral. No live credentials.

## Test Impact Plan

Before source edits, after taking origin/personal f348a5a549: TESTING.md, TEST-CATALOG.md and `pnpm --silent test-catalog:files <group>` for each below. No nested testing rules. Only catalog cross-cut 3 applies: different in-memory presentation facts; no new run lifecycle, runtime stop/failure report, provider, server startup, storage or protocol.

| Group (before) | Why | Cross-cut |
| --- | --- | --- |
| app-sdks (48) | Frontend SDK runtime, declaration and client behavior, sample consumers | 3, model facts and defaults |
| app-pages (88) | Ready-made parts in a page, message box, viewer, switching in Settings | 3, default language |
| phone (113) | Same parts on a narrow phone, application probes | — |
| app-runtime (119) | Consumers in application-agent communication and mount transport integration tests | — |
| build-release (86) | Package test command, packed SDK guards | — |
| others (59) | Always; architecture and catalog checks | — |

Unaffected groups (all other catalog entries):
- No change to runs, tools, provider behavior or the host's own chat: *-runtime except app-runtime, runtime-*, agent-runtimes-page, agent-runs, streaming, conversation-view, composer, run-settings, background-tasks, compaction, token-usage, agent-tools, mcp-and-tool-lists, running-agent-updates, skills, memory, memory-sync, work-journal, agent-definitions, agent-packages, team-org-definitions, teams, orgs, collaboration, run-history, run-list, restart-resume, llm-providers, model-routing, embeddings, stream-contracts, ts-*.
- No changes to server data/access, desktop streams or integrations: context-files, user-files, media-tools, file-explorer, workspaces, file-shares, terminal, projects, app-catalog, app-config, computers, node-access, secrets, remote-access, nodes, remote-collaboration, extensions, integrations, github-connection, person-profile, updates, migrations, server-lifecycle, message-gateway.
- The host and settings still supply the same tags: settings, ios-app, android-app, desktop-shell, web-shell.

Search across tests, including gated and fixture files: `rg -l -g '!tickets/**' -g '**/tests/**' -g '**/__tests__/**' -g '*test*' -g '*.spec.*' -g '!*.md'` with:

| Names / owners | Hits |
| --- | --- |
| AgentChat, agent-chat, createSwitching, drawPicker, model-picker, conversation-actions, switch-controls, historyToItems, defaultErrorDescription, BUTTON_NAMES, SLOW_NOTE, STATUS_TEXTS, PickerState, AgentChatHandle, imports from chat modules (T, Outcome), readCopy, ENDS, ComputerViewer, computer-viewer | Only application-agent-conversations reads removed model exports; controller, voice, fake DOM, host viewer and type tests, app-pages/phone probes, one sample test. No outside constructor or import requiring the old private shape. |
| ApplicationLanguage, application-language, ApplicationStartup, application-startup, startApplication, ApplicationAgentConversation/Connection, application-agent-conversation-client/connection, createApplicationBackendMountTransport and its filename; searched service, connection, rejected input, loading, refusal and working sentences too | SDK startup, language, connections, required extensions, computers, agent conversations, typed backend, contracts, starter fixture, server agent/transport and web page/phone tests. Generic matches (e.g. refusal, other startup methods, own TurnFailureSegment/chat launch and history tests) do not call the changed internals. |

| Cases | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| tests/application-agent-conversations.test.mjs | app-sdks | Needs Update | 001,010 | Assert facts instead of stored words |
| tests/agent-chat-controller.test.mjs, agent-chat-voice.test.mjs, agent-chat-fake-dom.mjs, application-startup.test.mjs and .type-test.ts | app-sdks | Needs Update | 001,003–010 | Redraw, reset and override; actual startup handoff and public API |
| tests/shown-language.test.mjs and agent-chat-language.test.mjs | app-sdks | Add | 001,006–010 | Locale selection and screen/accessible texts, including real SDK failures versus node-sent text |
| Browser cases for message box, viewer and language switch in Settings | app-pages | Add (API/E2E) | 001–006,010 | Wrapping, narrow controls, connection and page continuity need layout |
| Remaining picked files and search hits, including existing app-pages and phone journeys | all above | Still Valid | 004,005,008,010 | English expectations, protocol, phone host and packed consumers stay valid. Other owners' similarly named concepts are independent. |

Selected implementation checks: SDK tests and declaration checks, narrow rendered preview, catalog, dependency cycles, web and server typechecks and guards. Broader groups and permanent browser cases go to API/E2E.

### Group Evaluation

| Group | Files before → after | Answer | Reason |
| --- | --- | --- | --- |
| app-sdks | 48 → 50 (frontend package 16 → 18) | Still one feature | Listed the entire group before and after with `pnpm --silent test-catalog:files app-sdks`. The two additions test how the application SDK and its public language contract work for a developer. No moves or changes to the devkit, contracts, starter, samples or backend tests. Page journeys stay in app-pages. |

## Checks Run

Environment M = the Mac and toolchain above. All evidence paths relative to `evidence/`; commands, commit, OS and load in the logs. These are implementation checks only. Logs are excerpts; full local compiler and TAP output at `/private/tmp/ab1029-impl-cGBLAs/IMP-*.txt` on this Mac while needed.

| ID | Command / steps | Commit tested | Environment | Code exercised | AC | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-install / IMP-build | `pnpm install --frozen-lockfile --child-concurrency=2`; `pnpm --filter "@autobyteus/application-frontend-sdk..." --workspace-concurrency=2 run build` | 9fc515071f / 360194bc33 | M | Workspace, SDK and contracts | 001–010 | Pass | IMP-setup.txt | Both build steps Done |
| IMP-types | `pnpm -C autobyteus-server-ts typecheck` | 360194bc33 | M | Server production and tests importing SDK source | 008,010 | Pass | IMP-types.txt | 0 production; test baseline 712 in 242 |
| IMP-types / IMP-web | `pnpm -C autobyteus-web typecheck` in worktree | 360194bc33 / 806b9f45b6 | M | Nuxt, Electron, scripts, cross-package | 010 | Fail (environment); retry stopped | IMP-types.txt | SIGABRT; retry 143 |
| IMP-clean | `git clone --quiet --depth 1 --single-branch --no-local "$PWD" <scratch>/clean`, frozen install as above, `pnpm -C autobyteus-web typecheck` | d7942f15f9 | M, outside outer workspace | Same unchanged web gate | 010 | **Pass**, authoritative | IMP-clean.txt | 0 production; test baseline 84 in 34 |
| IMP-test1 / IMP-test2 | Package test with worker cap first via NODE_OPTIONS, then directly on node (command below) | 806b9f45b6 | M | SDK test command, then builds and SDK runtime tests | 001,009 | Fail, resolved | IMP-setup.txt | Unsupported flag; 2 fixture expectations |
| IMP-sdk | Frontend package's `test` script with `--test-concurrency=2` on node (exact command line 2 of log) | d7942f15f9 | M | Dependency build → frontend build → named SDK files → tsc --noEmit type tests | 001,003,004,006–010, viewer option types | **Pass** | IMP-sdk.txt | 145 pass, 0 skipped, exit 0 including declarations |
| IMP-locale1 → IMP-locale | `LC_ALL=zh_CN.UTF-8 LANG=zh_CN.UTF-8 node --test --test-concurrency=2 tests/agent-chat-controller.test.mjs tests/agent-chat-voice.test.mjs tests/agent-chat-language.test.mjs` in frontend package | de7120ec4f → 2c44e7fe3e | M, Chinese system locale | Every fake DOM consumer; changed English fixtures | 001,004,006–010 | Fail → **Pass** | IMP-locale.txt | 13 old English assumptions → 51/51 |
| IMP-preview | Bundle SDK dist in a scratch page; Playwright Chromium, steps below | de7120ec4f | M, Chromium 145.0.7632.6 | Actual components with invented history and mock screen/voice | 001–006,009,010 | **Pass** | IMP-preview.txt, IMP-preview-*.png | Reader offset drift ≤0.125 px, overflow [], 1 open, page errors [] |
| IMP-guards | `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py`, `pnpm check:test-catalog`, `pnpm -C autobyteus-web` with `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | de7120ec4f | M | Repository, test membership and host boundaries | 010 | Pass | IMP-guards.txt | 3782 tests, 80 groups; zero unresolved findings |
| IMP-docs | Read guide, README and glossary against public types and three tables | de7120ec4f | M | Developer usage and limitations | 011 | Pass | IMP-docs.txt | Option, setTexts, listener order, notes and sent reasons |
| IMP-cycles | `pnpm check:module-cycles --ticket`, then `pnpm check:module-cycles` | 503c1fd143 | M | All production scopes, ticket and strict against origin/personal f348a5a549 (also the merge base) | 010 | Pass | IMP-cycles.txt | 0 new pairs, no warnings or findings in either mode |
| IMP-imports | TypeScript preProcessFile and DFS on SDK relative imports (script in log) | 503c1fd143 | M | SDK file edges including type imports | 001,010 | Pass | IMP-imports.txt | 51 files including declarations; cycles: 0 |

**Failure analysis and reuse:**

- autobyteus-1018: only the Nuxt compiler hit its fixed heap limit. A second worktree invocation had begun when Solution Designer instructed me to stop and test an isolated clone as for 1003. The generated tsconfig excluded `../../../../node_modules` here vs `../../node_modules` in the clean clone. Same committed source, unmodified gate/baselines. The clean result governs; clone removed. Use this method for later web gates while the worktree is under an outer workspace.
- Node 22 rejects this test concurrency option in NODE_OPTIONS, so the script ran with the cap directly on node. A custom socket factory's thrown error was correctly left alone: changed the test to trigger the SDK's own missing-endpoint failure. Corrected the date assertion: if Chinese is explicitly shown in a zh-TW browser the two bases match, even though zh-TW by default selects English. Package gate completed including type tests (initial script stopped before tsc). This package-level gate covers cross-entry startup/client changes. Subsequent Chinese-environment check exposed 13 English expectations relying on machine locale; made those tests explicitly use an English browser and reran only the three affected files. No product change after 360194bc33. Other evidence stands.
- Base merged this round: f348a5a549 into db6af3aa8c → 9fc515071f, before implementation. Prior validation ARCH-REV-002 on f5ecf29a01. From 9e637a8631 both sides had only ticket records (incoming 1020, 827 and 1002). Group 1: whole-tree gates above and cycles below. Group 2: no manual resolutions. Group 3: no own tests affected by incoming changes. Group 4: no incoming tests. Architecture evidence stands; new implementation tested on refreshed base. No changed GraphQL or contract package for codegen or contract-dist.

## Frontend Rendered-Result Check

IMP-preview (AC-001–006, 009–010): no new product design; used SR-002 “The Words” and guidance, the existing chat/viewer styles and the web's Simplified Chinese turn failure, settings and voice terms. Used the SDK page pattern from TESTING.md and the app-pages message-box/viewer probes: one isolated browser, esbuild bundle of the compiled SDK and local page, no node service. Injected invented history with five completed tool calls and 40 agent messages, mock dictation and a mock screen with picture/mode/end callbacks. Switched via the language offered beside the client, not Settings. Checked the actual DOM and interacted, then inspected screenshots.

- 1280×800 docked and 320×800 phone sheet. Entered a draft, opened all five step lists, scrolled to record 8 partway through its line, focused the box. English → Chinese → English: the step label heights changed from 75 to 19 px (94 to 19 narrow); the entry's top stayed within 0.125 px despite 282 and 376 px changes in scrollTop. Same focus, box and draft. Latest returned to the end; a switch held the end.
- Opened a failed-turn picker, chose Thinking On and switched both ways. Same focus key and selection; no button/header/log horizontal overflow. Inspected both narrow picker images, wide Chinese panel, voice status, draft and failed-turn actions. Button texts fit; changing language during recording retained Stop recording. The page's and node's texts stayed as given.
- Inspected connecting/view/maximize/restore with Escape, took control and switched twice: 1 mock screen open. Checked four end reasons, retry, own-language override and disposal. At 320 the startup and failure headings wrap within the existing card; words remain visible. No in-scope clipping or interaction defect required a layout change. Zero page errors. Evidence in 503c1fd143, including narrow images of picker, voice, control, end and failure.
- Limits: browser at phone size, not a physical phone. Mocked screen, voice and history; no RFB transport, built node, actual Settings navigation or packaged desktop. No API/E2E verdict.

## Downstream Coverage Hints / Suggested Scenarios

- In the built-node application language journey, keep a draft and identify the first visible log item before leaving for Settings. Exercise wrapping above it: short steps alone do not prove AC-004. Assert no reload and the same conversation on return.
- Extend the existing app-pages message-box and viewer journeys for the picker choice, running dictation and a real browser screen connection during switches. Check 320 px and desktop; include a distinct application override and an ended screen. Verify English regression paths. Expect runtime/model names and the node's own reasons unchanged even when their codes coincide with an SDK failure.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E owns independent group selection, permanent browser cases from the design, broader catalog execution (including others), integrated surfaces and applicable fresh-start SDK workflow checks under TESTING.md. These were not run here: the implementation role covers the SDK build, unit and type tests and narrow preview only. In particular IMP-clean is not packed-package verification. No CI dispatch, merge into personal, deployment or release. No SDK version or version-table edits. Use invented application data only.
