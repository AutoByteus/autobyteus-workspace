# Implementation Handoff — autobyteus-789 (Lead Radar chat, order and dates; framework chat; phone Configure)

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar/tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/` (below: `<ticket>`).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large/High, so independent architecture review was selected. ARCH-REV-004 round 4 passed (10/10) on design SR-009; under the founder's standing rule that Pass is his design approval. (Rounds before: ARCH-REV-002 for IR-001/IR-002.)
- Requirements doc: `<ticket>/requirements-doc.md` (SR-007 plus DEC-015..DEC-017).
- Investigation notes: `<ticket>/investigation-notes.md`.
- Solution revision record: `<ticket>/solution-revision-record.md`.
- Design spec: `<ticket>/design-spec.md` (SR-009).
- Supplemental task artifacts:
  - Lead Radar UI/UX spec `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md` (VIS-L01..L29);
  - AutoByteus phone UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md` (VIS-W01..W10);
  - `<ticket>/mock-consistency-check.md`;
  - `<ticket>/evidence/prototype/`.
- Design review report: `<ticket>/design-review-report.md`.
- Architecture review revision record: `<ticket>/architecture-review-revision-record.md`.
- Triggering rework reports:
  - IR-003: `<ticket>/code-review-report.md` (CRR-003, failure-origin review of API/E2E round 1: Local Fix CR-003, CR-004; Design Impact CR-005, CR-006, answered by SR-008/SR-009) and `<ticket>/design-review-report.md` (ARCH-REV-004 Pass; AR-009 from ARCH-REV-003 answered in SR-009).
  - IR-002: CRR-001 (Local Fix CR-001, CR-002).
  - IR-006: `<ticket>/code-review-report.md` CRR-010, the failure-origin review of API-REV-005 F-7 (delivery DR-003): Fail, Local Fix CR-010 (High) in the frontend SDK chat panel. Evidence: `<ticket>/evidence/api-e2e/logs/API-07-r5-delay.log:46-52`.
  - IR-005: delivery DR-001 (strict `pnpm check:module-cycles` on the integrated commit `22179edc85`: 4 new reciprocal folder pairs, `<ticket>/evidence/delivery/dr-001/check-module-cycles.log`), answered by design SR-013 (`design-spec.md` "Delivery Response (DR-001): Folder Cycles"), ARCH-REV-005 Pass (`<ticket>/design-review-report.md`).
  - IR-004: `<ticket>/code-review-report.md` CRR-005 (Fail, Local Fix CR-008) and its supplement, the base update SR-012 (`<ticket>/solution-revision-record.md`): merge `origin/personal` `c76435dee5` (autobyteus-810, AutoByteus v1.5.16-beta.6, SDK 0.3.0) and run 810's Step 0 rerun plan, item 3 (`tickets/done/autobyteus-810-applications-typescript/implementation-handoff.md`, "Step 0").

## Current Implementation Summary

Two code bases on two branches.

**AutoByteus** (`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar`)
- Branch `codex/autobyteus-789-lead-radar-chat-order-phone`, base `a8d348cd22`.
- `7d93860e72`, framework, server and contracts:
  - Contract 7 with tool activity events (`TOOL_STARTED`, `TOOL_FINISHED`).
  - Conversation read (page `{address, entries, earlier, working, ended}`, entries `USER_MESSAGE`, `AGENT_TEXT`, `TOOL_CALL`, `TURN_FAILURE`).
  - `agentExecution.reopen` and `agentExecution.shutDownIfIdle` (reason `idle_shutdown`), and page `interrupt`.
  - The per-binding operation queue and the continuation service.
  - The observer's `awaitInitialAttached` option.
  - The owner's idle shutdown on the agent and team run services, and the team root's split (`tryPrepareShutdownIfQuiet` plus finish).
  - Page routes for Studio and standalone, worker protocol, `GLOSSARY.md`, and contract 7 across the built-in apps, devkit and fixtures.
- `cf6643c5eb`, frontend SDK and docs:
  - Conversation client: `readConversation`, `reopen`, `interrupt`.
  - Validator for contract 7.
  - The `@autobyteus/application-frontend-sdk/agent-chat` entry: `mountAgentChat`, model, view and `agent-chat-styles.ts`.
  - Developer docs.
- `e8a808f297`, phone Configure for every app:
  - `MobileSettingRowShell`, `MobileTextSheet` (text, number, decimal), `MobileMultiChoiceSheet` and `MobileModelSettingRows` on `useModelConfigEditing`, which was extracted from `ModelConfigSection.vue`.
  - The rows are used in Configure, New run and Run settings, with the save bar.
- `8ab279b82b`: a panel fix found by the render check (a note arriving while the reply streams no longer cuts the reply in two). The type test now covers the tool events.
- `c7bb93bcc9`: test fixes found by the checks. Two integration tests now give the host its new required `queue` and `continuation`, and `MobileSettingRows.spec.ts` type-checks.
- The IR-001 documents commit: this handoff, the revision record and the evidence.
- `10ee21e974`: the Solution Designer's and Architecture Reviewer's documents for SR-008/SR-009 and ARCH-REV-003/004, committed as found.
- `42c2c678ee` (IR-003), the design revision SR-008/SR-009:
  - **One app turn end per turn (AR-009 / CR-006).** The app's `ERROR` is projected from the run's `TURN_FAILED` (agent; team member: the same event, now a `TeamAgentEvent` variant) and is the failed turn's end on every runtime; raw runtime `ERROR`s are no longer projected. Each stream subscription keeps one end per turn (`application-agent-turn-end-filter.ts`, per producer run): after an `ERROR` of turn T it drops the next `TURN_COMPLETED` / `TURN_INTERRUPTED` of T or without a turn ID (native's trailing end), until the next `TURN_STARTED`, and it drops a repeated failure of a turn it reported (the last 32 failed turns per producer). The panel settles on `ERROR`.
  - **Native restore takes the current system prompt (CR-005 / DEC-017).** `WorkingContextSnapshotBootstrapper` calls `MemoryManager.replaceWorkingContextSystemMessage(prompt)` after installing the snapshot and before the tool-protocol repair and the persist: the leading system message's content is replaced (provenance kept), or one is put first; an empty prompt keeps the stored one.
  - **Conversation cursor (CR-003).** `toCursor` names the page's first turn by its turn ID (`turnIdOfReplayTurnGroup`), as the history window expects; a page whose first rows have no turn has no earlier page.
  - Docs: `docs/custom-application-development.md` ("Turn ends"; `shutDownIfIdle` on FAILED), `autobyteus-ts/docs/agent_memory_design.md` (restore).
- `9615304e19` (IR-004, SR-012): merge of `origin/personal` `c76435dee5` (autobyteus-810, typed `ApplicationClient<D>`, devkit typecheck/release, SDK 0.3.0) into this branch (on `72c653382b`, which carries the API/E2E branch `913d8f5f18`). A merge, not a rewrite of history: the reviewed commits keep their IDs. Conflicts and how they were resolved:
  - frontend SDK `src/application-client.ts`: 810's written-out `ApplicationClient<D extends ApplicationBackendCalls>` is kept (810's Step 0 item 1); this ticket's members are added to its `agentCommunication`: `readConversation(address, readOptions?) → Promise<ApplicationAgentConversationPage>`, `reopen` and `interrupt` (typed as `ApplicationAgentConversationClient["reopen"]` / `["interrupt"]`), each calling the existing `conversations()` helper. The client object is built as `const client: ApplicationClient = {…}`, as in 810.
  - frontend SDK `src/index.ts`: both type export lists (this ticket's conversation types; 810's `ApplicationBackendCalls`, `JsonSerialized`).
  - frontend SDK `package.json`: 810's `test` script; it runs this ticket's `application-agent-conversations.test.mjs` and the type tests.
  - devkit `tests/application-config-terminal.test.mjs`: both sides had fixed the same empty-send PTY case; the base's version is taken.
  - Contracts `src/index.ts` merged without a conflict.
- Edits where the two sides meet (in the merge commit):
  - `tests/typed-backend-calls.type-test.ts` (810's Step 0 item 2): `mountAgentChat({ client: typedClient, … })` accepts the typed client as it is (the panel takes `ApplicationClient`, to which the typed client is assignable, so no generic was needed), and `readConversation` / `reopen` / `interrupt` keep their types on the typed client.
  - Contract 7 on 810's new fixtures: the devkit's `tests/fixtures/starter-0.2.0/application.json` and the worker stack-report integration fixture declared frontend contract "6". Both now declare "7" (this ticket's clean cut, Known Risks 4). The AC-008 starter test keeps its meaning (the 0.2.0 starter's source, unchanged, builds and validates); a comment says the contract version is the fixture's one change. The three apps' `application.json` and the devkit template were already at "7".

- IR-005 (SR-013, DR-001), on the API/E2E branch `codex/autobyteus-789-api-e2e` (worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e`; it carries this branch, API/E2E's commits and delivery's merge `22179edc85` of `origin/personal` `ef4ec629c4`):
  - `6eba0899d3`: the architecture reviewer's ARCH-REV-005 documents, committed as found.
  - `4718ef655c`: the two folder cycles removed, no behavior change.
    - Frontend SDK: the entry `src/agent-chat.ts` moves to `src/agent-chat/index.ts` (its re-exports now `./agent-chat.js`, `./agent-chat-model.js`); `package.json` `exports["./agent-chat"]` → `./dist/agent-chat/index.js` and `.d.ts`, so `@autobyteus/application-frontend-sdk/agent-chat` is unchanged; `tests/typed-backend-calls.type-test.ts` imports `../dist/agent-chat/index.js`. No package-root file imports `agent-chat/`.
    - Server: the port `ApplicationAgentConversationHistory` (`agentRunHistory`, `teamMemberHistory`, same signatures) is declared in `application-agent-communication/domain/application-agent-conversation-history.ts`; `ApplicationExecutionHistory` and its `history-window` import are gone from `application-execution-scope-contracts.ts`. The conversation service imports the port from `../domain/`; the execution scope's `history` (still over `ApplicationRunAccess.runViews`, AFB-004 unchanged) and the orchestration services' `history` input are typed with it. `application-agent-communication` imports nothing from `application-platform`.

- IR-006 (CRR-010 CR-010), same branch, on `067fe5d0e3`: `5520d355c8`, the chat panel settles from the stored page on any connection close.
  - The defect: after a custom `send`, the panel set Working and connected. When the node refused the attach (a fast failed turn plus Lead Radar's idle shutdown had ended the binding), `ready` rejected and `onClose` came with `ESTABLISHMENT_FAILED`; `onClose` settled only on `BINDING_ENDED`, so the panel stayed Working and never read the stored `TURN_FAILURE`. The same held for the load path and for a close after READY (`TRANSPORT_FAILED`, `BACKPRESSURE_LIMIT`, `PROTOCOL_ERROR`).
  - The fix, in one place (`src/agent-chat/agent-chat.ts`, `connect`'s `onClose`): every close of the panel's current connection now runs `settle(true)`, one read of the newest page; with no connection, `settle` takes the page's `working` and ends the turn when it is not working. `BINDING_ENDED` keeps its own steps (ended, running steps failed, the Stopped line) before the same read. No reconnect, no resend, no timer. The panel's own `disconnect()` releases its listeners first, so a close the panel makes itself does not settle. The default send is unchanged: a connect failure rejects `defaultSend`, and `sendText` shows the send's error box and puts the text back; the later catch-up read keeps that local error.
  - Tests: `tests/agent-chat-controller.test.mjs` drives `mountAgentChat` with a fake `agentCommunication` and a scripted connection over a minimal fake DOM (`tests/agent-chat-fake-dom.mjs`, only what the view touches): (1) custom send, refused attach, `ESTABLISHMENT_FAILED`: the stored failure shows, Working off, `send` called once, one catch-up read; (2) READY, then `TRANSPORT_FAILED`: the same, no reconnect; (3) the default send's refused attach: the send's error box, the text back in the box. (1) and (2) failed on the unfixed panel (IMP-40). Added to the package's `test` script.
  - Panel API and contract 7 unchanged. The SDK version stays 0.4.0 on this branch: the patch (0.4.1) is the release step's `pnpm application-sdk:version` after an AutoByteus release carries this source (RELEASE.md); 0.4.0 is not overwritten. Lead Radar's source needs no change; its dependency moves to the fixed SDK before its v1.2.0 tag (delivery).

**Lead Radar** (`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-app`)
- Branch `codex/autobyteus-789-chat-order-phone`, base `bbf2ced`, version 1.2.0. Commits:
  - `d091a1f`: the feature;
  - `8ae4532`: the migration test extended to the design's 1.1.0 free-text dates;
  - `7f027b8` (IR-002): the agent selects `rank_leads` and `rewrite_drafts` (CR-001), with a test that the agent's `toolNames` equal the declared tools, and `TAVILY_TIME_RANGES` removed (CR-002);
  - `ca6e1a3` (IR-003): launch order `startAgent` (no input) → watch → `sendInput` in the per-search queue, a refused first message fails the launch and ends the run (CR-004); the monitor maps each of the three turn ends to one `turnEnded` with no pairing state, and `watchSearchRun` resolves whether it follows the run (a subscribe failure queues `followFailed` instead of awaiting it, so launch and chat, which run in the per-search queue, no longer deadlock; neither sends when it fails); RUN_FAILED runs `shutDownIfIdle` after its writes and unwatches only when it shut down; worker start terminates ATTACHED and FAILED bindings (AR-009).
  - IR-004 (CRR-005 CR-008), on top of the API/E2E branch's `9ba0f15`: the two 1.1.0 texts that forbade acting after the first search now end only the first search's turn. The first `submit_drafts` reply is "N drafts saved. The first search is complete: end this turn now and write nothing more in it. When the user writes in the chat later, use the tools as the chat asks." (`FIRST_SEARCH_COMPLETE`). `agent.md` step 5: "This ends the first search: write nothing more in this turn. When the user writes to you in the chat later, that is new work: use the tools as "The chat" below describes." `tests/agent-instructions.test.ts` pins that neither text forbids tools for the rest of the run; `search-result-service.test.ts` pins the reply. No behavior changed: `searches.complete`, the chat reply "N drafts added." and the refusal texts are as before.
- Migration 002 (`target`→`request`, `chat_work_since`).
- The `canWork` gate; add semantics for `submit_leads` and `submit_drafts`; new `rank_leads` and `rewrite_drafts`; `ORDER BY position`.
- Monitor `turnEnded`, the run-end rule table and the per-search queue; the chat service (chat work → reopen → watch → send).
- Tavily dates and `timeRange`; the launch request ("The user's request: …"); agent instructions.
- Page: request box, chat panel, step words, change notes with Show, dates, Working and Stopped pills.
- README and DESIGN.md.
- It builds from locally packed SDK tarballs (`.local-sdk/`, gitignored) until publication.

**Revision IDs**
- Implementation cycle: `Rework` (IR-006 after CRR-010; IR-005 after delivery DR-001 and design SR-013; IR-004 after CRR-005; IR-003 after CRR-003 and the design revision SR-008/SR-009; IR-002 after CRR-001; IR-001 was the initial round).
- Implementation revision record: `<ticket>/implementation-revision-record.md`.
- Current implementation revision ID: `IR-006` (AutoByteus only: the chat panel fix `5520d355c8`; Lead Radar unchanged at API/E2E's `2bab84a`). Before it: IR-005 (the DR-001 folder-cycle repair `4718ef655c`); IR-004 (Lead Radar CR-008; AutoByteus base merge `9615304e19`).
- Related solution revision IDs: SR-008, SR-009 (requirements SR-007, DEC-015..DEC-017); SR-012 (base update); SR-013 (DR-001 folder cycles).
- Related architecture-review revision IDs: ARCH-REV-003 (AR-009), ARCH-REV-004 (Pass), ARCH-REV-005 (Pass of SR-013).
- Related code-review revision IDs: CRR-003, CRR-004 (Pass of IR-003), CRR-005 (Fail, Local Fix CR-008), CRR-006 (Pass of IR-004; Low CR-009 open, Lead Radar readability, for a later Lead Radar round), CRR-007 (API/E2E test code), CRR-008 (Pass of IR-005), CRR-010 (Fail, Local Fix CR-010). Delivery: DR-001, DR-003.
- Related API/E2E revision IDs: API/E2E round 1 (the failures CRR-003 classified); API-REV-002 (F-6, classified by CRR-005); API-REV-003 (Pass); API-REV-005 (F-7, classified by CRR-010). Delivery: DR-001 (IR-005), DR-003 (IR-006).
- Triggering finding IDs: IR-006: CR-010 (Local Fix, High; F-7, DR-003). IR-005: DR-001 (four new reciprocal folder pairs), SR-013. IR-004: CR-008 (Local Fix) and the CRR-005 supplement (SR-012 base merge). IR-003: CR-003, CR-004 (Local Fix), CR-005, CR-006 (Design Impact, now designed), AR-009.

## Routing Classification (Mandatory)

- Task size: `Large`.
- Architecture risk: `High`.
- Design classification section: `design-spec.md` "Task Size And Architectural Risk".
- Classification confirmed or changed: `Confirmed`.
- Evidence:
  - The change spans three code bases.
  - It adds new public SDK surface (contract 7, `agent-chat`, reopen and idle shutdown).
  - A binding can now go TERMINATED → ATTACHED.
  - Lead Radar gets a data migration.
  - None of the design's escalation triggers fired in implementation:
    - The team root's quiescent preparation split cleanly. `shutDownIfQuiet` is rewritten on it and the delegated team idle tests stay green.
    - Tool names are projected as the app declared them, Codex's MCP-qualified name included (unit test).
  - The two runtime triggers, AC-011 (a restored 1.1.0 run) and a long-ended Codex or Claude restore, can only be judged on a real node. They are API/E2E's. AC-011's native case fired in API/E2E round 1 (CR-005) and is now designed (DEC-017) and implemented in IR-003; its Codex case (`baseInstructions` on `thread/resume`) stays API/E2E's.
  - IR-006 adds no escalation trigger: one panel handler follows DS-F4 as designed (`design-spec.md:528-534`); no API, contract or design change.
  - IR-005 adds no escalation trigger: two moves the design names, no behavior change.
  - IR-004 adds no escalation trigger: CR-008 changes two texts; the base merge keeps both sides' designs (810's typed client gains this ticket's members; the only cross-ticket decision is the contract-7 fixtures).
  - IR-003 adds no new escalation trigger: the turn-end rule, the restore replacement and the launch order are the design's, in the files the design names, plus one helper the subscription owns (`application-agent-turn-end-filter.ts`).
- Selected route: `Code Review`.
- Lightweight self-review for the direct route: `Not Applicable` (Large/High).
- New design impact or escalation trigger: `None`. Known Risks below carries the reviewer's residual risks.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Free sentence, ≤ 1,000 characters; target website from the sentence or else the profile; launch message "The user's request: …" | Lead Radar `search-launch-service.ts` (`MAX_REQUEST_LENGTH`, `websiteIn`; IR-003: in `runInSearchQueue`, `startAgent` without input → `watchSearchRun` → `sendInput(buildLaunchMessage)`; a refused send → `failLaunch` with the node's text, `terminate`, unwatch), `domain/launch-message.ts`, `index.html` / `app.ts` (`#request`, `fitRequestBox`, Enter submits), `lead-radar-renderer.ts` ("You asked") | Done. Refusal text "That is N characters. Keep it to 1,000." (UI spec). A first turn that ends at once is seen and handled after the launch (unit, CR-004) |
| UC-002 | List in the agent's order; age from an ISO date or "Date unknown" | `lead-repository.ts` (`ORDER BY position`, `appendForSearch`, `setOrder`), `search-read-service.ts`, `results-renderer.ts`, `post-age.ts` | Done. Older than 182 days shows amber |
| UC-003 | Tavily `include_published_date`, `publishedDate` per result, optional `timeRange`; 12- and 6-month rules in the instructions | `tavily-client.ts`, `tavily-search-service.ts`, `agent-tools/search-tavily.ts`, `agents/lead-radar/agent.md` | Done. Whether the model follows the rules is AC-004 (live) |
| UC-004 | Page mounts the framework panel for the selected search's binding | `app.ts` (`mountAgentChat` once, `showSearchInChat` → `setConversation` keyed by binding), `search-chat.ts` (`searchConversation`) | Done (render check) |
| UC-005 | Message → `sendChatMessage` → reopen if needed → watch → send; refusals shown; a failed turn shows once and ends the turn | Lead Radar `search-chat-service.ts` (inside `runInSearchQueue`); framework `ApplicationRunBindingContinuationService.reopen` (`restoreAgentRun` / `restoreForInput` first, then `attachBinding({awaitInitialAttached})`; refusal `RUN_NOT_RESTORED` with the node's text); panel `presentUserMessage` drops the launch prefix. IR-003: `TURN_FAILED` → projector `ERROR` → subscription's `ApplicationAgentTurnEndFilter` (one end per turn) → panel model `apply` returns `turn_ended` on `ERROR` → settle | Done. Unit tests on refusal, order, the projector, the filter, the subscription and the panel model; the app WS integration test runs raw ERROR + TURN_FAILED + trailing TURN_COMPLETED through the real stream. Real restore and live failed turns are API/E2E's |
| UC-006 | `submit_leads` and `submit_drafts` add; each accepted call notifies; page redraws and adds a note with Show | `search-result-service.ts`, `tool-call.ts` (`countOf`), `change-notes.ts`, `app.ts` (`showInPage`) | Done. Unit and render check |
| UC-007 | `rewrite_drafts` replaces the text and resets the decision to pending | `agent-tools/rewrite-drafts.ts`, `draft-repository.ts`, `search-result-service.ts`; the agent selects the tool in `agents/lead-radar/agent-config.json` (IR-002) | Done. Unit; `manifest.test.ts` pins the selection |
| UC-008 | A message while the agent works is queued by the run; idle shutdown does nothing while input waits | Lead Radar turn end → `shutDownIfIdle` → write only when `shutDown`; framework `prepareIdleShutdownAsOwner` over `tryPrepareAgentRunTerminationIfQuiescent`, serialized with send by `ApplicationBindingOperationQueue` | Done. Unit (framework and Lead Radar). See Known Risks 1 |
| UC-009 | Stop: the first search fails "stopped" and terminates; in chat work, the chat work is cleared and the run terminated; the chat stays usable | `search-lifecycle-service.ts` (`stop`), `search-chat.ts` (stop → `stopSearch`), `lead-radar-renderer.ts` (Stopped pill, no failure alert) | Done |
| UC-010 | Panel reads history; a new message reopens and continues; earlier pages on scroll | Framework `ApplicationAgentConversationService` and mapper (`application-agent-communication/services/`; IR-003: `toCursor` unwraps the replay group with `turnIdOfReplayTurnGroup`), routes `GET …/agent-conversations/:bindingId`, `POST …/reopen`, `POST …/interrupt` (Studio and standalone); SDK `application-agent-conversation-client.ts`, panel model settle | Done. Read → earlier page → first page through the real `readHistoryByTurns` (unit, CR-003). Real restart is AC-010 |
| UC-011 | A 1.1.0 binding reopens with its memory and works by the current instructions | Same as UC-010; `requestOfLaunchMessage` also reads the 1.1.0 prefix "Find leads for this target: " so the old first message shows as the request. IR-003 (DEC-017): native restore `WorkingContextSnapshotBootstrapper.bootstrap` → `MemoryManager.replaceWorkingContextSystemMessage(processed prompt)` → `MemoryManagerWorkingContextController.replaceSystemMessage` → tool-protocol repair → persist | Code path done; unit tests (replace, put first, empty keeps). AC-011 on native and Codex live is API/E2E's |
| UC-012 | `rank_leads` | `agent-tools/rank-leads.ts`, `search-result-service.ts` (exact URL match), `lead-repository.setOrder`; the agent selects the tool in `agent-config.json` (IR-002) | Done. Unit; `manifest.test.ts` pins the selection |
| UC-013 | Delete removes the one binding and its rows | Unchanged path; `search-deletion` tests updated | Done |
| UC-014 | Phone Configure: rows open sheets, help under the rows, Save bar after a change, refusal at the setting | `MobileSettingRowShell.vue`, `MobileTextSheet.vue`, `MobileMultiChoiceSheet.vue`, `MobileChoiceSheet.vue`, `MobileApplicationSettingRow.vue`, `MobileApplicationConfigure.vue` | Done. Component tests and render check IMP-12 |
| UC-015 | `mountAgentChat` + `readConversation` + `reopen` + `interrupt` + activity events; backend `reopen` and `shutDownIfIdle` | SDK `agent-chat/` (model, view, styles, `agent-chat.ts`), `application-client.ts`; backend SDK types; worker protocol (`application-handler-context-factory.ts`, `application-worker-host-bridge-client.ts`, `application-engine-context-capability-handler.ts`); docs `docs/custom-application-development.md`, SDK READMEs | Done. Used by Lead Radar |
| UC-016 | Existing Lead Radar flows unchanged except the approved changes; the failure kinds per cause stay those of today | Lead Radar run-end rule table (`search-lifecycle-service.ts` `onTurnEnded` / `onClosed` / `onFollowFailed` / `onRunEnded`, `on-run-ended.ts`). IR-003: monitor `turnEnded` from each of the three ends (no pairing); RUN_FAILED → writes → `shutDownIfIdle` → unwatch only when `shutDown: true`; `recoverOnStart` terminates ATTACHED and FAILED bindings; `terminateBinding` (Stop, closed, followFailed, worker start) ends a FAILED binding's run too | Done. `search-lifecycle-service.test.ts` walks the table, including a failed turn (`ERROR` alone → `run_failed`), RUN_FAILED quiet and busy |
| UC-017 | New run and Run settings use the same rows over the same rules; a live run's rows are disabled | `MobileRuntimeModelRows.vue` → `MobileModelSettingRows.vue`; `useModelConfigEditing.ts`; desktop `ModelConfigSection.vue` now uses the composable | Done. Desktop config tests green |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`.

## Key Files Or Areas

**AutoByteus server**
- `src/application-orchestration/services/application-run-binding-continuation-service.ts`: reopen and idle shutdown. The order is prepare → detach → finish → transition. Before `finish`, a failure cancels and re-attaches; after it, the owner's Stop runs.
- `application-binding-operation-queue.ts` and `application-orchestration-host-service.ts`: the entries.
- `application-run-observer-service.ts`: `awaitInitialAttached`.
- `src/agent-execution/domain/run-idle-shutdown-preparation.ts`, `services/agent-run-service.ts` and `src/agent-team-execution/services/team-run-service.ts`: `prepareIdleShutdownAsOwner`.
- `src/agent-team-execution/domain/root-team-run.ts`: `tryPrepareShutdownIfQuiet`; `shutDownIfQuiet` is rewritten on it.
- `src/application-agent-streaming/`: the projector and `application-agent-tool-call-fields.ts` (one size function for arguments in events and history). IR-003: the projector maps `TURN_FAILED` (agent and team) to `ERROR` and no longer maps raw `ERROR`; the mapper carries the source turn ID (internal); `services/application-agent-turn-end-filter.ts` (new, owned by the subscription) and `application-agent-stream-subscription.ts` keep one end per turn.
- `src/agent-team-execution/domain/team-agent-event.ts`: the `TURN_FAILED` variant (the presentation adapter already published it).
- `src/application-agent-communication/services/`: the conversation service and mapper (IR-003: the cursor's turn ID).

**autobyteus-ts (IR-003)**
- `src/memory/restore/working-context-snapshot-bootstrapper.ts`, `src/memory/memory-manager.ts` (`replaceWorkingContextSystemMessage`), `src/memory/memory-manager-working-context-controller.ts` (`replaceSystemMessage`), `docs/agent_memory_design.md` (`agent_memory_design_nodejs.md` only points to it and needed no change).
- `src/api/rest/application-page-agent-conversations.ts` and `src/standalone-application-host/api/register-standalone-application-rest.ts`.
- `src/application-platform/` (scope, run access, runtime contracts, compositions) and `src/application-engine/` (protocol, worker bridge, capability handler).

**Contracts and SDKs**
- `autobyteus-application-sdk-contracts/src/application-agent-{events,communication,bindings}.ts` and `manifests.ts` (contract "7").
- `autobyteus-application-frontend-sdk/src/agent-chat/*`, `agent-chat.ts`, `application-agent-conversation-client.ts`, `application-agent-event-validator.ts`.
- `autobyteus-application-backend-sdk/src/index.ts`.

**Web (phone)**
- `components/mobile/MobileSettingRowShell.vue`.
- `components/mobile/newRun/MobileTextSheet.vue`, `MobileMultiChoiceSheet.vue`, `MobileModelSettingRows.vue`, `MobileRuntimeModelRows.vue`, `MobileChoiceSheet.vue`, `MobileRunSetup.vue`.
- `components/mobile/applications/MobileApplicationConfigure.vue` and `MobileApplicationSettingRow.vue`.
- `composables/useModelConfigEditing.ts` and `components/workspace/config/ModelConfigSection.vue`.

**Lead Radar**
- `src/backend/migrations/002_chat_and_request.sql`.
- `src/backend/services/` (`search-chat-service.ts`, `search-work-queue.ts`, `search-lifecycle-service.ts`, `search-run-monitor.ts`, `search-result-service.ts`, `search-launch-service.ts`, `search-read-service.ts`, `tavily-*.ts`, `tool-call.ts`).
- `src/backend/agent-tools/{rank-leads,rewrite-drafts,search-tavily}.ts`, `src/agents/lead-radar/agent.md` and `agent-config.json` (the tools the agent selects).
- `src/frontend/{app,search-chat,change-notes,post-age,lead-radar-renderer,results-renderer}.ts`.

## Important Assumptions

- Lead Radar starts the idle shutdown itself at each turn end, as the design says (no framework timer; FU-003).
- `presentUserMessage` drops the launch prefix only on the conversation's first user message. A user can never type that prefix as a first message, because the first message is always the launch.
- An `idle_shutdown` end is recognized by the RUN_TERMINATED payload `reason` (contract C). Lead Radar ignores it, and ignores any end of a run whose binding is ATTACHED again, since such an end belongs to an earlier period of the conversation.
- The node gives no source of "what the agent is doing right now" beyond the tool events. So the page has no extra progress activity line: the panel's step lines are the activity (the UI spec marks step wording illustrative).

## Known Risks

1. **`shutDownIfIdle` can answer `false` with no input queued** (reviewer's residual risk 1).
   - Causes: a background task still running (Claude, AGY, native), a pending command, or an interrupt reservation.
   - Lead Radar re-checks only at the next turn end, so a search can stay "Working" until a later turn ends.
   - Not validated here: it needs a Claude-runtime turn that leaves a background task running, on a real node with test-vault keys. That is API/E2E's real-runtime environment; the load (30–65) did not allow it either.
   - API/E2E: run one such turn. If no turn follows the task's end and the work stays open, return it to the Solution Designer. No timer was added.
2. **Team restore refusal text** (`unrestorableRoot`) is general ("saved state cannot be read") whatever the cause. FU-004 records it; Lead Radar's binding is a single agent.
3. **The team root split** touches the delegated team idle path. `delegated-team-idle-shutdown-rules` and `root-team-run-termination` tests are green. The idle shutdown cancels its preparation (restoring the run's lifecycle) when a step before `finish` fails.
4. **Contract 7 is a clean cut.** Lead Radar 1.1.0 (contract 6) stops loading on a node with this change until 1.2.0 is installed, as accepted in Key Tradeoffs. The release order is the release owner's.
5. **AC-011:** on native, a restored run now takes the current prompt (IR-003, unit-tested); on Codex it depends on `baseInstructions` being honoured on `thread/resume`, which only a live Codex run shows (API/E2E).
6. **A failed turn's panel line right after the settle** (reviewer's suggestion 1, not done in this round). The panel settles at the live `ERROR` and reads the newest page at once; on native the run's memory recorder writes the turn's `turn_failure` record asynchronously. If the read wins that race, the page lacks the `TURN_FAILURE` entry and the live error line is replaced by nothing until the next settle (a reload or the next turn). Awaiting `whenPersisted` before the newest-page read would close it, but the recorder is not reachable from the application execution scope: it would mean passing it through `ApplicationRunAccess`, the scope and the compositions (constructed owners outside the design's file mapping). Recorded instead: API/E2E checks a native failed turn's panel after the settle; if the line can vanish there, it goes back to the Solution Designer. IR-006's catch-up read after a refused attach has the same race: if it wins, Working still ends (the page is not working), but the failure line shows only at the next read.
7. **The `not_quiet` background-task case** (CRR C-09; Known Risks 1) and **the team `unrestorableRoot` text** (risk 2) are carried unchanged.
8. **A dropped connection during a turn that is still working** (IR-006): the catch-up read says working, so the panel stays Working with no live connection until its next read (a send or a reload). CR-010 bounds the fix to one read, no reconnect and no timer; a reconnect would be a design change.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Larger Requirement`.
- Reviewed root-cause classification: `Boundary Or Ownership Issue`.
- Reviewed refactor decision: `Refactor Needed Now` (bounded: `canWork`, order by position, `target`→`request`).
- Implementation matched the reviewed assessment: `Yes`.
- If challenged, routed as `Design Impact`: `N/A`.
- Evidence and notes:
  - History, activity and continuation are behind `agentExecution` and `agentCommunication`; one panel sits on top.
  - Reopen reuses the observer's ATTACHED transition; idle shutdown reuses the run's quiescent preparation.
  - Lead Radar has one gate, `canWork`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`.
  - `requestOfLaunchMessage` reads the 1.1.0 first message ("Find leads for this target: …") so that a 1.1.0 conversation's first message shows as the request (UC-011). This is a reader of stored history, not a dual write. The design's walk for UC-011 ("first message shown as the request") needs it.
- Legacy old-behavior retained in scope: `No`.
  - Removed in IR-003: the projector's raw `ERROR` case with `isDiagnostic` / `requiredErrorMessage` (agent and team); the monitor's per-turn `lastError` pairing (`endTurn`); the launch's `initialInput`; the bootstrapper's ignored `_systemPrompt`.
  - Removed: `replaceForSearch`; score ordering; the "Find leads for this target" launch; `MAX_TARGET_LENGTH`; `failureForSignal` / `onStreamSignal`'s fail-then-end rule (`onStreamSignal` is now only the queue entry for the new rule table); the monitor's `turnCompleted` / `turnInterrupted` / `error` signals; the `NOT_RUNNING` gate; the phone's inline inputs and native selects; contract "6".
- Dead code in the touched files and modules removed: `Yes`.
- Dead code found elsewhere, added to `follow-ups.md`: None.
- Shared structures remain tight: `Yes`.
  - Conversation entries are a discriminated union.
  - `ApplicationConfigurationDraft` kinds are unchanged.
  - `MobileTextSheet`'s `kind` is `text | number | decimal`, one sheet for the typed-value rows.
- Canonical shared design guidance reapplied during implementation: `Yes`.
- Deviations from a design principle: `None`. Deviations from the design spec's details are listed under Environment Or Dependency Notes, each with its reason.
- Changed source files within size guardrails: `Yes`.
  - No changed file goes over 500 effective lines.
  - `root-team-run.ts` stays at 500 (it was 500); `process-run-supervisor.ts` stays at 498 (it was 498).
  - IR-003: `memory-manager.ts` 488 → 494 effective lines (a six-line delegate; the logic is in the 100-line controller); every other IR-003 change is small.
  - Over 220 changed lines:
    - new files: `agent-chat-view.ts` (370), `agent-chat.ts` (278), `agent-chat-model.ts` (194; the mock's panel ported and split into model, view and styles);
    - `application-orchestration-host-service.ts` (451 lines, 206 changed; the continuation logic went to its own service and queue);
    - Lead Radar `search-result-service.ts` (237 lines, 286 changed; add, rank and rewrite rules, with the shared checks kept in `tool-call.ts`, `draft-rules.ts` and `quote-matcher.ts`).
- Notes: none.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Migration Required` (Lead Radar only).
- Design-spec decision reference: "Persisted Data / State Transition Decision" and "Migration Plan".
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`.
- Direct-use evidence or discard/rebuild result: N/A.
- Migration implementation and focused checks:
  - `src/backend/migrations/002_chat_and_request.sql` (`RENAME COLUMN target TO request`; `ADD COLUMN chat_work_since TEXT`) runs through the framework's numbered migrations.
  - `tests/migration.test.ts` (Lead Radar `8ae4532`) builds a 1.1.0 database (001 only, a `target` row and a lead with `posted_at = 'last week'`), applies 002 and reads it through the repositories:
    - `request` holds the old target and `chat_work_since` is NULL;
    - the list item is neither working nor stopped;
    - the lead keeps "last week", and `postAge` gives no age for it, so the page shows "Date unknown".
  - The repositories are current-schema only.
  - AutoByteus bindings need no migration.
- Deviation from the reviewed transition decision: `None`.

## Environment Or Dependency Notes

- **SDK versions: 0.3.0 after the merge (810's published version); 0.4.0 and its compatibility row are left to the release step. This departs from the CRR-005 supplement's relay, which asked to make them 0.4.0 and add the row now.** Reason:
  - RELEASE.md, "Application SDK", Steps 1–2: on the finalize branch, `pnpm application-sdk:version 0.4.0` sets the four versions, the starter's ranges and the devkit's `MINIMUM_AUTOBYTEUS_VERSION` together, and refuses, writing nothing, while no `v*` AutoByteus release carries the SDK sources. The row's contract versions and minimum come from that step. The design (item 7, "Release order") puts 0.4.0 there too.
  - Done by hand on this branch, the four versions would say 0.4.0 while the starter's ranges and the devkit's minimum still say 0.3.0 / 1.5.16-beta.6. The devkit would then accept a node that cannot run contract 7. And the row's minimum ("this ticket's release") is not known before that release exists.
  - What the release step does: 0.4.0 (a contract change is a new minor while `0.x`), row `0.4.0 | 5 | 7 | 7 | 1 | <the AutoByteus release carrying this ticket>`, published only on the founder's word. If the founder wants the bump on this branch anyway, it is one command after that release.
  - The contract stays "7" as the relay says (`autobyteus-application-sdk-contracts`).
- Lead Radar's local SDK tarballs:
  - Lead Radar depends on `file:.local-sdk/autobyteus-application-{backend,frontend,devkit}-sdk-0.2.0.tgz`, with an `overrides` entry for the contracts tarball. These are packed from this branch.
  - The publication step replaces them with the published versions (R-001).
  - Lead Radar's own `.local-sdk` tarballs are still this branch's pre-merge SDK (gitignored; its lock is unchanged). 810 changed the backend SDK's types that Lead Radar compiles against (`defineApplication` refuses undeclared agent tools; the handler contexts are generic over the declared manifest), so Lead Radar was checked on a temporary copy against the merged SDK (IMP-29). Its switch to the published 0.4.0 belongs to the release (R-001).
  - The README's minimum AutoByteus version and the versions table are left for the release.
- **Untracked `dist/`** in contracts, backend SDK, frontend SDK and devkit: build output, not committed.
- **Deviations from the design spec's details**, with reasons:
  1. The page conversation routes allow `owner` and `phone`, like the page's other backend routes, not owner-only like the computers routes. REQ-006 asks for the chat on desktop and phone. `node-route-permissions.test.ts` pins this.
  2. `ApplicationAgentTargetError`'s new codes (`RUN_NOT_RESTORED` and others) sit in `application-agent-bindings.ts` beside the binding types, where the existing target error lives.
  3. Panel options added beyond the mock's API: `emptyTitle`, `emptyText` and `conversation.describeError`. Lead Radar needs its own empty text and its own refusal words; the mock's names are kept.
  4. A tool call's error text that the app receives (`TOOL_FINISHED.error`, history `TOOL_CALL.error`) is cut to the event text limit by `toApplicationToolError`. The arguments use the same limit (`null` when larger). This is the design's "one shared size function", applied to the error too.
  5. A team conversation read needs a `member`. A team binding has one conversation per member (Terminology).
  6. Phone: the node refuses the settings' save as a whole, so its reason shows under the first changed setting (DC-P04, "at the setting").
  7. `MobileTextSheet` has a `decimal` kind for the model's number settings (temperature), beside `text` and `number`.
  8. Lead Radar ignores a stale RUN_TERMINATED after a reopen: an end whose binding is ATTACHED again (`onRunEnded`). The rule table's "ignored" rows cover the idle shutdown echoes; this guard covers the same echo arriving after the next reopen.
  9. Stopped pill: the list's `SearchListItem` gains `stopped` (derived from `failure_kind = 'stopped'`); a stopped search shows no failure alert.
  10. In chat, a Tavily key refusal reaches the agent as "The search has stopped: …" and the agent says it in the chat (AC-006 error column).
  11. `rank_leads` matches leads by exact URL.
  12. (IR-003) The turn-end rule lives in a small class owned by the subscription (`application-agent-turn-end-filter.ts`), one per subscription and keyed by the producer run (team members kept apart, the reviewer's suggestion 2), not in the shared mapper (one instance for every stream).
  13. (IR-003) Lead Radar's `terminateBinding` ends FAILED bindings as well as ATTACHED ones (worker start per the design; Stop, `closed` and `followFailed` share the helper, and a FAILED binding's run may still be live). The framework's `terminate` accepts FAILED.
  14. (IR-003) The monitor keeps the stream's own error (`onError`) for a `closed` signal's message (renamed `streamError`); turn failures no longer go through it.
  15. (IR-003, found by IMP-18) `watchSearchRun` returns `Promise<boolean>` and no longer awaits `followFailed`: its callers run in the per-search queue and the signal is queued behind them. A chat send whose watch fails rejects with "Lead Radar could not follow the run." (`FOLLOW_FAILED`) and ends chat work; the queued signal then ends the run. The design's rule for `followFailed` is unchanged.
- **No length limit on chat messages** in the framework or Lead Radar; the design names none. The request box's 1,000-character limit applies only to the search's sentence.

## Checks Run

Loads were read in their own command before each heavy run. Load at each run is noted; runs above 20 are marked.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-web typecheck` | `8ab279b82b` + the `MobileSettingRows.spec.ts` type fix (committed as `c7bb93bcc9`) | macOS, node 22, load 19 | web app, Electron main, build scripts, cross-package tests (server `src`) | all TS | Pass | `<ticket>/evidence/implementation/web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` / `PASS`. The first run failed on 7 type errors in the new spec, now fixed |
| IMP-02 | `pnpm -C autobyteus-server-ts typecheck` | `8ab279b82b` | load 14 | server `src` and tests, shared packages | all TS | Pass | IMP-05's log replaced this run's (same result) | `production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)` / `PASS` |
| IMP-03 | `pnpm -C autobyteus-server-ts test:unit --maxWorkers=2` (the whole unit suite: `tests/unit`, `app-data-migrations`, `architecture`, `agent-work-journal`) | `8ab279b82b` | load 15 at the start, rose to about 50 during the run (other work on the machine) | all server code; the host, continuation, queue, observer, run services, team root, projector, conversation, routes, engine and worker; architecture boundary tests | UC-005, UC-008..UC-010, UC-015; AR-001..AR-008 | Pass | `<ticket>/evidence/implementation/server-unit.log` | `Test Files  1238 passed \| 5 skipped (1243)`, `Tests  10635 passed \| 9 skipped`. The one `APP_DATA_STARTUP_GATE_FAILED` JSON line comes from a startup-gate test that expects it |
| IMP-04 | `pnpm -C autobyteus-server-ts test:integration:prepare`, then the whole `test:integration --maxWorkers=2` under `env -i PATH HOME=<temp> TMPDIR` | `c7bb93bcc9` | load 15; server, devkit and Brief Studio rebuilt from this branch (Brief Studio packed at contract "7") | in-process integration of the application backend, orchestration, computers, run history and the rest | UC-015 and the contract 7 clean cut | Pass | `<ticket>/evidence/implementation/server-integration.log`, `server-integration-prepare.log` | `Test Files  102 passed \| 21 skipped (123)`, `Tests  600 passed \| 72 skipped`. The first run at `8ab279b82b` failed 6 tests in two files that construct the host without its new required `queue` and `continuation` (TESTING.md: a required input of an owner that tests construct). Fixed in `c7bb93bcc9`; the two files then passed 8/8 and the whole suite passed |
| IMP-05 | `pnpm -C autobyteus-server-ts typecheck` again after IMP-04's test fix | `c7bb93bcc9` | load 57 at the start (not re-read before starting; a short typecheck) | as IMP-02 | all TS | Pass | `<ticket>/evidence/implementation/server-typecheck.log` (overwritten; this run) | `test-file errors: 869 in 283 files (baseline 869 in 283 files)` / `PASS` |
| IMP-06 | `pnpm -C <pkg> test` for `autobyteus-application-sdk-contracts`, `-backend-sdk` and `-frontend-sdk` | `8ab279b82b` | load about 30 (light, seconds) | contracts; backend SDK types; frontend SDK client, conversation client, validator, `agent-chat` model and connection, type tests | UC-015, AC-014 | Pass | `<ticket>/evidence/implementation/autobyteus-application-{sdk-contracts,backend-sdk,frontend-sdk}-test.log` | `# pass 15`, `Tests  10 passed (10)`, `# pass 43` and the type tests |
| IMP-07 | `NUXT_TEST=true pnpm exec vitest run --maxWorkers=2 components/mobile components/workspace/config composables/__tests__` (in `autobyteus-web`) | `8ab279b82b` + the spec type fix (as in `c7bb93bcc9`) | load 14 | phone rows and sheets, Configure, New run, Run settings, desktop `ModelConfigSection` over `useModelConfigEditing` | UC-014, UC-017, AC-013, AC-015 | Pass | `<ticket>/evidence/implementation/web-affected-tests.log` | `Test Files  73 passed (73)`, `Tests  683 passed (683)` |
| IMP-08 | `node scripts/build-icon-bundle.mjs --check` (in `autobyteus-web`) | `8ab279b82b` | light | the offline icon bundle (new icons for the rows) | UC-014 | Pass | `<ticket>/evidence/implementation/web-icon-bundle-check.log` | `[icons] the bundle is current.` |
| IMP-09 | Lead Radar: `npm run typecheck`, `npx vitest run --no-watch --maxWorkers=2`, `npm run build`, `scripts/check_secrets.sh`, against the packed SDK tarballs of this branch | content of `d091a1f` (run on the working tree just before that commit) | load 18 | the whole Lead Radar backend and page logic | UC-001..UC-013, UC-016 | Pass | `<ticket>/evidence/implementation/lead-radar-checks.log` | `Test Files  15 passed \| 3 skipped (18)`, `Tests  248 passed \| 28 skipped`, `No secret-like value in 98 files.` The 3 skipped files are the gated E2E suites (stale, see below) |
| IMP-10 | Lead Radar `npx vitest run --no-watch tests/migration.test.ts` and `tsc` after the migration test was extended | `8ae4532` | light | migration 002 on a 1.1.0 database | Persisted data transition | Pass | this row (1 test, 1 passed; `tsc` clean). The other Lead Radar files did not change since IMP-09 | `Tests  1 passed (1)` |
| IMP-11 | Lead Radar page render check: the real page bundle with only `startApplication` faked, desktop width and 390 px | panel and page as in `8ab279b82b` / `d091a1f` | load about 21 (esbuild and a static server) | `app.ts`, renderers, styles, the `agent-chat` panel | UC-001, UC-002, UC-004..UC-007, UC-009; VIS-L* | Pass after one fix | `<ticket>/evidence/implementation/lead-radar-render/result.md` + PNGs | the table in `result.md`; the defect "a note cuts a streaming reply" fixed in `8ab279b82b` |
| IMP-12 | Phone rows and sheets render check in Nuxt dev (temporary page, not committed), 390 px frames and DOM reads | `8ab279b82b` | load 18 | `MobileSettingRowShell`, `MobileTextSheet`, `MobileMultiChoiceSheet`, `MobileApplicationSettingRow`, `MobileModelSettingRows` | UC-014, UC-017; VIS-W02, W03, W05, W06, W08, W09, W10 | Pass | `<ticket>/evidence/implementation/phone-rows-render/result.md`, `phone-rows-390-refused-and-saved-key.png` | the table in `result.md`; no defects |
| IMP-13 | Lead Radar `npm run build` (devkit `pack`), then `npx autobyteus-app validate --package-root dist/importable-package --autobyteus ../autobyteus-789-lead-radar/autobyteus-server-ts` under `env -i` | Lead Radar `8ae4532`, engine AutoByteus `c7bb93bcc9` (server built by IMP-04's prepare) | load 20 | the packed 1.2.0 package (contract "7", the two new tools, migration 002) against this branch's engine | UC-015; the Lead Radar manifest | Pass | `<ticket>/evidence/implementation/lead-radar-validate.log` | `Package is valid: …/dist/importable-package`. Run against the installed AutoByteus 1.5.16-beta.5 it refuses "Unsupported ui.frontendSdkContractVersion '7'", as expected before the release |
| IMP-15 | `pnpm -C autobyteus-server-ts test:unit --maxWorkers=4` (the whole unit suite) | IR-003 working tree on `4e64142ecb` (the IR-003 commit's content before the two test fixes below) | load 73 at the start (other sessions; the founder's standing word: run and record) | all server code; the projector, filter, subscription, mapper, conversation cursor, team event type; the app-data migrations that restore snapshots | UC-005, UC-010, UC-011, UC-016; CR-003, CR-005, CR-006, AR-009 | Pass after two test fixes | `<ticket>/evidence/implementation/ir003-server-unit.log` | `Test Files  2 failed \| 1237 passed \| 5 skipped (1244)`, `Tests  2 failed \| 10641 passed`. (1) `tracked-imports`: the new filter file was not yet tracked; staged, rerun 2/2. (2) `migrate-native-working-context-snapshots-v5`: it asserted the old restore ("Ignored current system prompt"); updated to DEC-017 (current prompt first), rerun 22/22. Both follow-ups are at the end of the log |
| IMP-16 | `test:integration:prepare`, then the whole `test:integration --maxWorkers=2`, under `env -i PATH HOME=<temp> TMPDIR` | IR-003 working tree | load 63 at the start | in-process integration: app WS stream (raw `ERROR` + `TURN_FAILED` + trailing `TURN_COMPLETED`, agent and team), team admission, the rest | CR-006, AR-009 | Pass after one test fix | `<ticket>/evidence/implementation/ir003-server-integration.log` | `Test Files  1 failed \| 101 passed \| 21 skipped (123)`, `Tests  1 failed \| 599 passed`. `team-agent-segment-admission` asserted a raw team `ERROR` projects to the app's `ERROR` (the old rule); now `null` (contract A). That file rerun under `env -i`: 11/11. The WS test rerun after its type cast: 1/1 |
| IMP-17 | `pnpm -C autobyteus-web typecheck` | IR-003 working tree (all server `src` changes in; only server test files and Lead Radar changed after) | load about 38 | web app, Electron main, cross-package tests over server `src` | all TS | Pass | this row | `test-file errors: 85 in 35 files (baseline 85 in 35 files)` / `PASS` |
| IMP-18 | Lead Radar: `npm run typecheck`; `npx vitest run --no-watch --maxWorkers=2`; `scripts/check_secrets.sh`; `npm run build`; `npx autobyteus-app validate --package-root dist/importable-package --autobyteus ../autobyteus-789-lead-radar/autobyteus-server-ts` under `env -i`; the frontend SDK tarball repacked from this tree into `.local-sdk` and reinstalled (lock unchanged) | Lead Radar IR-003 working tree on `7f027b8`; engine built by IMP-16's prepare | load 40 | launch order, monitor, rule table, chat, the panel model from the SDK | UC-001, UC-005, UC-016; CR-004, AR-009 | Pass after one fix | `<ticket>/evidence/implementation/lead-radar-checks-ir003.log` | `Tests  254 passed \| 28 skipped`; tsc exit 0; `No secret-like value in 111 files.`; `Package is valid`. The first run failed one test by timeout: a subscribe failure inside the per-search queue waited for its own queued `followFailed` (a deadlock; the chat send had the same pattern since IR-001). Fixed: `watchSearchRun` returns whether it follows and queues the signal; launch and chat do not send when it fails (new chat test) |
| IMP-19 | `pnpm -C autobyteus-server-ts typecheck` | IR-003 final working tree | load 48 | server `src` and tests | all TS | Pass | `<ticket>/evidence/implementation/ir003-server-typecheck.log` | `test-file errors: 869 in 283 files (baseline 869 in 283 files)` / `PASS`. The run before it found one new test-file error (the WS test's added raw team event); cast, then PASS |
| IMP-20 | `autobyteus-ts`: `vitest run --maxWorkers=2` over `tests/unit/memory`, `tests/unit/agent/bootstrap-steps`, `agent-factory`, `anthropic-conversation-prefix-flow`, and the restore integration tests (`incomplete-tool-call-resume-recovery`, `working-context-snapshot-restore-flow`, `agent-runtime`); server `immediate-tool-list-apply` | IR-003 final working tree | load 52 | the native restore and every test that bootstraps a snapshot | UC-011, CR-005 / DEC-017 | Pass | `<ticket>/evidence/implementation/ir003-autobyteus-ts-restore.log` | `Tests  424 passed (424)`; `Tests  7 passed (7)` |
| IMP-22 | IR-004 in Lead Radar: the old texts checked against the new test's patterns; `npm run typecheck`; `npx vitest run --no-watch --maxWorkers=2`; `scripts/check_secrets.sh`; `npm run build`; `npx autobyteus-app validate … --autobyteus ../autobyteus-789-lead-radar/autobyteus-server-ts` under `env -i`; the packed `agent.md` step 5 read back | Lead Radar IR-004 working tree on `9ba0f15`; engine: the IR-003 server build (the API/E2E commits since change no AutoByteus source) | load 21 | the first `submit_drafts` reply, the agent instructions, the whole Lead Radar suite with API/E2E's added tests | CR-008; UC-007 / AC-007, UC-012 / AC-003 | Pass | `<ticket>/evidence/implementation/lead-radar-checks-ir004.log` | both old texts match the forbidden patterns (`true`); tsc exit 0; `Tests  256 passed \| 41 skipped`; `Package is valid`; packed step 5 reads "This ends the first search: write nothing more in this turn." Whether gpt-5.4-mini now calls the tools is API-10n (API/E2E's rerun) |
| IMP-21 | `pnpm -C autobyteus-application-frontend-sdk test` (build, `node --test`, type tests) | IR-003 final working tree | load 50 | the panel model (`ERROR` ends the turn) | UC-005, AR-009 | Pass | `<ticket>/evidence/implementation/ir003-frontend-sdk-test.log` | `# pass 43`, `# fail 0` |
| IMP-23 | `pnpm -C <pkg> test` for contracts, backend SDK and frontend SDK (the frontend's runs build, `node --test` incl. `application-agent-conversations.test.mjs`, and `tsc -p tsconfig.type-tests.json`, with the agent-chat call added to `typed-backend-calls.type-test.ts`) | the merge tree of `9615304e19` (run before the commit; the commit adds nothing else) | load 84 (founder's word: run and record) | the merged `application-client.ts` and `index.ts`; the typed client with this ticket's conversation members; the panel model | 810 Step 0 items 1–3; UC-005, UC-015 | Pass | `<ticket>/evidence/implementation/ir004-merge-sdk-tests.log` | `# pass 15`; `Tests  14 passed (14)`; `# pass 43`, `# fail 0`, type tests exit 0 |
| IMP-24 | `pnpm -C autobyteus-application-devkit test` under `env -i PATH HOME=<temp> TMPDIR` | as IMP-23 | load 85 | 810's devkit (typecheck, release, starter) with contract 7; AC-008's 0.2.0 starter with the fixture at "7" | 810 Step 0 item 3; contract 7 | Pass | `<ticket>/evidence/implementation/ir004-merge-devkit-test.log` | `# pass 116`, `# fail 0` |
| IMP-25 | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | as IMP-23 | load 87 / 81 | all server and web TS over the merged SDK types | 810 Step 0 item 3 | Pass | `<ticket>/evidence/implementation/ir004-merge-typechecks.log` | server `test-file errors: 860 in 278 files (baseline 860 in 278 files)` / `PASS` (810's baseline; 869 before the merge); web `85 in 35 files (baseline 85 in 35 files)` / `PASS` |
| IMP-26 | `test:integration:prepare`, then `tests/architecture/application-framework-boundaries.test.ts` and the whole `tests/integration/application-backend` folder (incl. `application-configuration-worker`, the worker stack-report, the agent-communication WS stream) under `env -i` | as IMP-23 | load 31 | application backend, worker, configuration worker and the app stream over the merged SDK; the stack-report fixture at contract "7" | 810 Step 0 item 3; CR-006, AR-009 | Pass | `<ticket>/evidence/implementation/ir004-merge-server-meeting-tests.log` | `Test Files  17 passed (17)`, `Tests  68 passed (68)` |
| IMP-27 | `typecheck` and `test` of brief-studio, socratic-math-teacher, computer-desk; their and the devkit template's `application.json` checked at contract "7" | as IMP-23 | load 27 | the three apps on 810's typed SDK with this ticket's contract | 810 Step 0 item 3 | Pass | `<ticket>/evidence/implementation/ir004-merge-apps.log` | `Type check passed.` ×3; `Tests  1 / 27 / 3 passed` |
| IMP-28 | `pnpm application-sdk:verify-packed` under `env -i PATH HOME=<temp> TMPDIR COREPACK_HOME=~/.cache/node/corepack` | as IMP-23 | load 21 | the four packed packages at 0.3.0 with this ticket's sources: install with npm and pnpm 10, 11, 12; starter typecheck, test, type error refused, pack, validate, release | 810 Step 0 item 3 | Pass on the second run | `<ticket>/evidence/implementation/ir004-merge-verify-packed.log` | `the packed packages at 0.3.0 install, create a starter, typecheck, test, pack, validate and release`, `exit 0`. The first run failed before packing: corepack under the empty temp HOME had no pnpm 12.29.0 (environment); the second gives corepack the machine's cache |
| IMP-29 | Lead Radar `6d7e094` on a temporary copy with the merged SDK packed from `9615304e19` (copy's lock and `node_modules` removed): `npm install`, `npm run typecheck`, `npx vitest run --no-watch --maxWorkers=2`, `npm run build`, `autobyteus-app validate … --autobyteus <worktree>/autobyteus-server-ts` (built by IMP-26's prepare), all under `env -i` | Lead Radar `6d7e094`; AutoByteus `9615304e19` | load 51 → 48 | Lead Radar's backend on 810's typed `defineApplication` and handler contexts; its page on the typed client and the panel; the packed package against the merged engine | where 810 meets this ticket's app; CR-008 | Pass | `<ticket>/evidence/implementation/ir004-merge-lead-radar.log` | installed versions all `0.3.0`, `NoUndeclaredAgentTools` present; typecheck exit 0; `Tests  256 passed \| 41 skipped`; `Package is valid`. The log's first typecheck is not the check (npm kept the copied lock's 0.2.0 entries; the log says so) |
| IMP-30 | `npx vitest run` (server) over every `tests/unit/application-*` folder, `standalone-application-host`, `standalone-agent-run-root`, `tests/app-data-migrations`, `tests/architecture`, `--maxWorkers=2` under `env -i` | `9615304e19` | load 46 | 810's `workerStderrEcho` threaded through `create-application-orchestration-services.ts` and `build-application-platform-runtime.ts` (both also carry this ticket's `queue` and `continuation`; they merged without a conflict), the engine launcher, worker supervisor and entry, the standalone host; 810's new app-data migration beside this ticket's v5 snapshot test | where 810's server change meets this ticket's application stack | Pass | `<ticket>/evidence/implementation/ir004-merge-server-unit-application.log` | `Test Files  193 passed (193)`, `Tests  1474 passed (1474)`. The `…_FAILED` stderr lines are logs that passing tests expect |
| IMP-31 | Reproduction: strict `pnpm check:module-cycles` before the repair | `1fca4e1566` (contains `origin/personal` `ef4ec629c4`) | load 33 | the folder graphs of the SDK and server | DR-001 | Fails as delivery found (expected) | `<ticket>/evidence/implementation/ir005-module-cycles-before.log` | `result: 4 new reciprocal folder pair(s) (exit 1)`: SDK depths 1–3 `.` ↔ `agent-chat`; server depth 1 `application-agent-communication` ↔ `application-platform` |
| IMP-32 | `pnpm -C <pkg> test` for contracts, backend SDK, frontend SDK (build, `node --test`, type tests) | the content of `4718ef655c` (working tree just before the commit) | load 58 | the moved entry; the type test's import of `../dist/agent-chat/index.js` | SR-013 repair 1 | Pass | `<ticket>/evidence/implementation/ir005-sdk-tests.log` | `# pass 15`; `Tests  14 passed`; `# pass 43`, exit 0; `dist/agent-chat/index.js` present, no `dist/agent-chat.js` |
| IMP-33 | `pnpm -C autobyteus-server-ts typecheck` | as IMP-32 | load 55 | server `src` and tests with the moved port | SR-013 repair 2 | Pass | `<ticket>/evidence/implementation/ir005-server-typecheck.log` | `test-file errors: 860 in 278 files (baseline 860 in 278 files)` / `PASS` |
| IMP-34 | `npx vitest run` (server) over `tests/architecture` (incl. `application-framework-boundaries`, `tracked-imports`), `tests/unit/application-agent-communication` (the conversation service), `tests/unit/application-platform`, `tests/unit/api/rest/application-page-agent-conversations.test.ts`, `tests/unit/node-access/node-route-permissions.test.ts`, under `env -i` | as IMP-32, the new port file staged | load 66 | the conversation service with its port, the scope, the page conversation routes, the boundary rules (AFB-004) | SR-013 repair 2; DS-F3 | Pass | `<ticket>/evidence/implementation/ir005-server-tests.log` | `Test Files  35 passed (35)`, `Tests  258 passed (258)` |
| IMP-35 | `pnpm check:module-cycles --ticket`, then strict `pnpm check:module-cycles` | `4718ef655c` (clean tracked tree; `origin/personal` fetched = `ef4ec629c4` = the merge base, contained in HEAD) | load 30 | the folder and file graphs | DR-001, SR-013 | Pass (exit 0 both); review items dispositioned below | `<ticket>/evidence/implementation/ir005-module-cycles.log` | `new reciprocal folder pairs: 0`, `result: no new reciprocal folder pair (exit 0)` twice; 4 review items |
| IMP-36 | `pnpm -C autobyteus-application-devkit test` under `env -i` | `4718ef655c` | load 35 | the devkit over the SDK with the moved entry | SR-013 | Pass | `<ticket>/evidence/implementation/ir005-devkit-test.log` | `# pass 116`, `# fail 0` |
| IMP-37 | `pnpm application-sdk:verify-packed` under `env -i PATH HOME=<temp> TMPDIR COREPACK_HOME=~/.cache/node/corepack` | `4718ef655c` | load about 35 | the four packed packages, starter on npm and pnpm 10, 11, 12 | SR-013 | Pass | `<ticket>/evidence/implementation/ir005-verify-packed.log` | `the packed packages at 0.3.0 install, create a starter, typecheck, test, pack, validate and release`, `exit 0`. It does not import `agent-chat`; IMP-38 proves the subpath from the tarball |
| IMP-38 | Lead Radar `01b4d07` (temp copy, no lock, no `node_modules`) on the four packages packed at `4718ef655c`: the tarball's `agent-chat` files and export; `npm install`; `import.meta.resolve('@autobyteus/application-frontend-sdk/agent-chat')`; `npm run typecheck`; `npx vitest run --maxWorkers=2`; `npm run build`; all under `env -i` | Lead Radar `01b4d07`; AutoByteus `4718ef655c` | load 110–122 (other work on the machine; recorded, run per the founder's word) | the page's imports of the subpath (`app.ts`, `search-chat.ts`), its bundle | SR-013 repair 1 | Pass | `<ticket>/evidence/implementation/ir005-lead-radar-agent-chat.log` | tarball has `dist/agent-chat/index.js` and `.d.ts`, no root entry; `exports[./agent-chat] = {"import":"./dist/agent-chat/index.js",…}`; resolves to `…/dist/agent-chat/index.js`; typecheck exit 0; `Tests  256 passed \| 41 skipped`; build exit 0, the bundle carries the panel |
| IMP-39 | Cheap gates: `pnpm -C autobyteus-web typecheck`, `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` | `4718ef655c` | load 138 | web and cross-package TS over server `src`; tracked files | — | Pass | `<ticket>/evidence/implementation/ir005-cheap-gates.log` | `85 in 35 files (baseline 85 in 35 files)` / `PASS`; `Licensing is consistent.`; hygiene exit 0 |
| IMP-40 | Reproduction: the new `tests/agent-chat-controller.test.mjs` against the unfixed panel (build, then `node --test`) | `067fe5d0e3` + the new test files | load 20 | `mountAgentChat`'s send, load and close paths | CR-010 | Fails as reported (expected): tests 1 and 2 fail, 3 passes | `<ticket>/evidence/implementation/ir006-controller-tests-before-fix.log` | `not ok 1 … Working is off … expected: false actual: true`; `not ok 2` the same; `ok 3` |
| IMP-41 | `pnpm -C autobyteus-application-frontend-sdk test` (build, `node --test` including the controller tests, type tests) | the content of `5520d355c8` | load 18 | the panel's `onClose` catch-up; the whole frontend SDK suite | CR-010; DS-F4, UC-005 | Pass | `<ticket>/evidence/implementation/ir006-frontend-sdk-test.log` | `# pass 46`, `# fail 0`, `exit 0` |
| IMP-42 | `pnpm check:module-cycles --ticket`: first in this worktree (exit 2: it refuses while files it reads are uncommitted, here the devkit's untracked `.tmp-tests`, left intact as asked), then this worktree's script run from a temporary detached worktree of the same commit (removed after) | `5520d355c8`; target `origin/personal` `5e81330a61` (beta.8, not contained in HEAD), merge base `a8269cb0ed` | load 18 | the folder and file graphs | — | Pass | `<ticket>/evidence/implementation/ir006-module-cycles.log` | `new reciprocal folder pairs: 0`, `review: no finding`, `exit 0`. Strict mode needs `origin/personal` in HEAD: delivery's, after its base refresh |
| IMP-43 | Lead Radar `2bab84a` (temp copy, no lock, no `node_modules`) on the four packages packed at `5520d355c8` (`file:` dependencies and the contracts override in the copy only): install, `npm run typecheck`, `npx vitest run --maxWorkers=2`, `npm run build`, under `env -i` | Lead Radar `2bab84a`; AutoByteus `5520d355c8` | load 18 | the page on the fixed panel (types, unit tests, bundle) | CR-010 | Pass | `<ticket>/evidence/implementation/ir006-lead-radar.log` | the installed panel carries the fix (`1`); typecheck exit 0; `Tests  256 passed \| 42 skipped`; build exit 0. The real-node proof (UI-789-02, UI-789-01) is API/E2E's |
| IMP-14 | IR-002 rerun in Lead Radar: `npm run typecheck`; `npx vitest run --no-watch --maxWorkers=2`; `scripts/check_secrets.sh`; `npm run build`; `npx autobyteus-app validate --package-root dist/importable-package --autobyteus ../autobyteus-789-lead-radar/autobyteus-server-ts`; the packed `agent-config.json` read back | Lead Radar `7f027b8` (run on its working tree; the DESIGN.md sentence was added after, text only); engine AutoByteus `c7bb93bcc9` build | load 14 | the agent's tool selection, the manifest test, the whole Lead Radar suite, the packed package | CR-001, CR-002; UC-007, UC-011, UC-012 | Pass | `<ticket>/evidence/implementation/lead-radar-checks-ir002.log` | `Tests  249 passed \| 28 skipped`; `Package is valid`; packed `toolNames` lists `rank_leads` and `rewrite_drafts`. The new manifest case failed without the fix (`×`) and passes with it. IMP-09 and IMP-10 are superseded for Lead Radar; the AutoByteus rows stand (no AutoByteus code changed) |

- IR-003 reuse: IMP-01..IMP-13 are superseded where IR-003 reached (server unit and integration, both typechecks, the frontend SDK, Lead Radar). Not rerun because IR-003 did not touch them: the web tests and icon bundle (IMP-07, IMP-08), the contracts and backend SDK tests (IMP-06: their source is unchanged), and the two render checks (IMP-11, IMP-12; the panel's look did not change, only when it settles).
- IR-006 (no base merged; `origin/personal` moved on to `5e81330a61`, beta.8, which delivery integrates): the change is one handler in the frontend SDK panel and two test files, so only the frontend SDK suite (IMP-41), the cycle check (IMP-42) and Lead Radar on the packed SDK (IMP-43) ran. Not rerun, because nothing they exercise changed: the server suites and typechecks (no server or contract source changed), the devkit test and `verify-packed` (neither imports `agent-chat`; the packed panel is covered by IMP-43), the web checks and the render checks (the panel's look is unchanged; only when it settles). The Lead Radar gated UI suite (UI-789-01, UI-789-02) and the reproducer `api-07-dr003.sh` are API/E2E's next round.
- IR-005 (no base merged by this round; the branch already carries delivery's merge `22179edc85` of `origin/personal` `ef4ec629c4`, which is still the fetched `origin/personal`):
  - Module-cycle review items after the repair (IMP-35; mode `--ticket` and strict, target and base `ef4ec629c4`, HEAD `4718ef655c`), with dispositions:
    1. Server file group 397 → 400 (the continuation service and the two run-view projections join): kept, as the design's table and FU-010 record.
    2. Server folders depth 1, `application-agent-communication → run-history` (now T/V/D 2/2/0: the mapper and the port's `HistoryRead` types): kept, the planned history read (DS-F3); no reverse edge.
    3. and 4. Server folders depths 2 and 3: `api/rest → run-history/projection`, `application-agent-communication/services → run-history/projection` (in the design's table, kept); `application-agent-communication/domain → run-history/projection` (the port's types; the same planned read); `application-platform/execution → application-agent-communication/domain` and `application-platform/runtime → application-agent-communication/domain` (the design's named direction, platform → communication). The design's `application-platform/execution → run-history/projection` edge is gone (the scope contracts no longer import `history-window`), as is `application-agent-communication/services → application-platform/execution`.
    - **One difference from the design's table:** the design expected the groups' membership to stay 77 / 240 / 273. It is 77 / 241 / 274: `application-agent-communication/domain`, which was in no group, joins at depths 2 and 3. It is not a pair. The cycle (shortest path, appended to the log): `application-agent-communication/domain → run-history/projection → agent-execution/domain → agent-execution/backends → application-agent-tools/services → application-orchestration/services → application-platform/execution → application-agent-communication/domain`. Two edges are this ticket's (the port's types, the scope implementing the port); five are the pre-existing chain FU-010 names. Recorded as FU-011 in `follow-ups.md`, to go with FU-010. Placing the port in `services/` (already in the group) would avoid the new member but not the new internal edge, and is not the design's placement; I kept the design's `domain/`.
  - Reused, because the repair reaches nothing else (type and file moves, no runtime change): the whole server unit and integration suites (IMP-15, IMP-16, and IR-004's IMP-26, IMP-30), the web tests, `autobyteus-ts`, the render checks, and API/E2E's runs. The design asks API/E2E to rerun only where the files meet: the panel's entry import and the conversation read (CONV cases).
- Base merged this round: `Yes` (IR-004: `origin/personal` `c76435dee5` into this branch, merge commit `9615304e19`). Rerun plan, where the two sides meet:
  - The two sides: 810 changed the four SDK packages (typed `ApplicationClient<D>`, typed backend definition and handler contexts, `JsonSerialized`), the devkit (typecheck, release, starter), the starter fixtures, and in the server only the worker's stderr path (`workerStderrEcho` through the orchestration services, platform runtime, engine launcher, worker supervisor and entry, Studio and standalone compositions) plus one app-data migration (`20261211_remove_docker_desktop_computers`); in the web only its version; this ticket changed the frontend SDK client (conversation members, agent-chat entry), the contracts (contract 7), the server's application stack and the apps' manifests.
  - Where they meet, and the rerun that covers it: `application-client.ts` / `index.ts` (IMP-23 tests and type tests); the agent chat with the typed client (IMP-23 type test); contract 7 against 810's devkit, starter and fixtures (IMP-24, IMP-26, IMP-27); the server and web over the merged SDK types (IMP-25); the server's application backend and configuration worker (IMP-26); the two server files both sides changed, with 810's worker stderr path and its migration (IMP-30); the packed packages (IMP-28); Lead Radar on the typed SDK (IMP-29). This is 810's Step 0 plan, item 3, plus IMP-29 and IMP-30.
  - Reused, because the merge reached nothing more they exercise: IMP-15/IMP-16 (the whole server unit and integration suites: 810's server change is the worker stderr path and one migration, rerun by IMP-26 and IMP-30); IMP-20 (`autobyteus-ts` restore: 810 changed no `autobyteus-ts` source); IMP-07, IMP-08, IMP-12 (web phone rows and icons: 810 changed only the web's version); IMP-11 (the page render: the panel's code is unchanged by the merge); IMP-22 (Lead Radar IR-004, now also covered by IMP-29).
- Earlier rounds, superseded by the rows above. Focused server runs during implementation, at `7d93860e72`, had no log files and are not counted:
  - application orchestration, REST, architecture, application backend and delegated team idle: 65 files, 439 tests;
  - the application engine: 11 files, 64 tests;
  - the new continuation, projector and conversation tests.
  The whole-suite run replaces them.

- Not run, and why:
  - **Server E2E suite** (`pnpm test:e2e`) and **Lead Radar's gated E2E suites**: API/E2E's. Lead Radar's are stale and need rewriting first (Downstream Coverage Hints). Heavy, and the load was 15–65 during this round.
  - **Real-node and live checks** (AC-003..AC-012, the Claude background-task case of Known Risks 1, AC-011's 1.1.0 restore): they need a real node with runtimes signed in and test-vault keys. They are API/E2E's environment.
  - **Application SDK release checks**: devkit `test` (IMP-24) and `verify-packed` (IMP-28) ran in IR-004 as 810's Step 0 asks. Not run: `pnpm application-sdk:verify`, devkit `test:engine-config` and `verify-packed --registry`. They belong to the SDK release (RELEASE.md), which comes after the AutoByteus release that carries this ticket.
  - **IR-004, not rerun after the merge:** the whole server unit and integration suites, `autobyteus-ts`, the web tests and the two render checks. See the rerun plan above for why each is reused.
  - **Conversation order invariant** (`pnpm test:conversation-order`): the history projection itself did not change. The conversation read is a new mapper over the existing replay events (unit-tested). API/E2E may add it.
  - **Phone on devices** (iOS Simulator, Android emulator; AC-013): API/E2E's.
  - **`pnpm -C autobyteus-web test:nuxt` whole suite and `test:electron`**: only the changed folders ran (IMP-07; 73 files). The desktop `ModelConfigSection` tests are among them.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces and journeys:
  - Lead Radar page (search box, list, detail, chat panel, notes, phone sheet);
  - the framework panel (`agent-chat`);
  - the phone's Configure, New run and Run settings rows.
- Approved references:
  - the Lead Radar UI/UX spec (VIS-L01..L29) and the phone UI/UX spec (VIS-W01..W10);
  - `mock-consistency-check.md`.
- Existing design system and adjacent surfaces reviewed:
  - Lead Radar `styles.css` tokens (the panel's `--agent-chat-*` variables map to them);
  - the phone's `MobileBottomSheet` and `MobileChoiceSheet` (Runtime, Model, Folder rows), which the new rows match.
- Surfaces used:
  - Lead Radar: the real page bundle with only `startApplication` replaced (`evidence/implementation/lead-radar-render/`; see its `result.md` for why).
  - Phone rows: Nuxt dev (`pnpm -C autobyteus-web dev`, as TESTING.md asks for new screens), with a temporary page, not committed, that mounts the real rows with Lead Radar's real settings.
  - The full Configure screen needs a node with an installed app, so it is API/E2E's (AC-013).
- States, layouts and interactions inspected: see IMP-11 and IMP-12.
- Issues found and corrected:
  - A note arriving while the reply streamed cut the reply in two. Fixed in the SDK panel model (`8ab279b82b`) with a unit test.
  - Phone rows: none found (IMP-12).
- Remaining unverified states: the full Configure screen with a real node (save bar, Saving, the node's refusal), the iOS Simulator and Android emulator (AC-013), and the Studio iframe and host bootstrap of the Lead Radar page.

## Downstream Coverage Hints / Suggested Scenarios

- **Lead Radar gated E2E suites are stale** and must be rewritten to the new behavior (DESIGN.md rule 11, TESTING.md "A behavior removed or replaced"). In `tests/e2e/lead-radar.e2e.test.ts` and `lead-radar.ui.e2e.test.ts`:
  - `startSearch({target})` → `{request}`;
  - `#target` → `#request`;
  - the refusal "…up to 300 characters" → "That is N characters. Keep it to 1,000.";
  - the launch prefix "Find leads for this target: " → "The user's request: " plus "Settings for this search:";
  - the run is no longer terminated at every turn end (idle shutdown; the binding ends TERMINATED with reason `idle_shutdown`);
  - `search.target` → `search.request`;
  - the leads order is the agent's (position), not the score.
- **AutoByteus server E2E files changed only for contract 7** (`frontendSdkContractVersion: "7"`, fixture packages): `tests/e2e/applications/native-application-tool-search.e2e.test.ts`, `remote-collaboration/list-running-agents-native-and-mcp.e2e.test.ts`, `projects/projects-startup-migration.e2e.test.ts`, `app-data-migrations/remove-built-in-project-task-manager-startup.e2e.test.ts`, `helpers/context-file-process-fixture.ts`.
- **Scenarios**
  - Reopen on Codex, Claude and native after a node restart: history, then a new message continues with context (AC-010).
  - A signed-out runtime's reopen shows the node's text in the panel (UC-005).
  - A 1.1.0 search: re-rank with `rank_leads` after the upgrade (AC-011, escalation trigger).
  - A message sent during the first search (AC-008): no failure, the search finishes, and the message is answered in the same run.
  - Stop during chat work, then a new message (AC-009).
  - Claude background task left running at a turn end (Known Risks 1).
  - Tool names on Codex arrive as declared (`submit_leads`, not `mcp__…`) in events and in history.
  - A tool argument larger than the event text limit gives `arguments: null`, live and in history.
  - Phone Configure on a real node for Lead Radar and one other app, at 390×844 (AC-013), and Run settings for a live run (disabled) and a stopped run (edit, Save) (AC-015).
  - `autobyteus-app validate` of Lead Radar 1.2.0 against this branch's engine (contract 7). See IMP-10.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- AC-001..AC-015 on a real node, as the requirements' verification column says:
  - real-node, browser and restart cases;
  - live model and Tavily runs with test-vault keys: AC-003, AC-004, AC-006;
  - phone devices: AC-013.
- Rewrite and run Lead Radar's gated E2E suites (list above) and the AutoByteus server E2E suite (`pnpm test:e2e` under `env -i`). The node's application routes, the worker protocol and fixtures changed.
- The AutoByteus browser probes and isolated instance for the phone Configure rows on a real node.
- The application SDK release checks: `pnpm application-sdk:verify`, `verify-packed` and devkit `test`. They are heavy, and they are the release gate.
- Known Risks 1 (Claude background task) and 5 (AC-011).
