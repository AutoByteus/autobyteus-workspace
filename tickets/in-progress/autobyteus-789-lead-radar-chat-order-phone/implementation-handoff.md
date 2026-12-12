# Implementation Handoff — autobyteus-789 (Lead Radar chat, order and dates; framework chat; phone Configure)

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar/tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/` (below: `<ticket>`).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large/High, so independent architecture review was selected. ARCH-REV-002 round 2 passed; under the founder's standing rule that Pass is his design approval.
- Requirements doc: `<ticket>/requirements-doc.md` (SR-005).
- Investigation notes: `<ticket>/investigation-notes.md`.
- Solution revision record: `<ticket>/solution-revision-record.md`.
- Design spec: `<ticket>/design-spec.md` (SR-005).
- Supplemental task artifacts:
  - Lead Radar UI/UX spec `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md` (VIS-L01..L29);
  - AutoByteus phone UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md` (VIS-W01..W10);
  - `<ticket>/mock-consistency-check.md`;
  - `<ticket>/evidence/prototype/`.
- Design review report: `<ticket>/design-review-report.md`.
- Architecture review revision record: `<ticket>/architecture-review-revision-record.md`.
- Triggering rework report: `<ticket>/code-review-report.md` and `<ticket>/code-review-revision-record.md` (CRR-001, Fail, Local Fix CR-001 and CR-002), for IR-002.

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

**Lead Radar** (`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-app`)
- Branch `codex/autobyteus-789-chat-order-phone`, base `bbf2ced`, version 1.2.0. Commits:
  - `d091a1f`: the feature;
  - `8ae4532`: the migration test extended to the design's 1.1.0 free-text dates;
  - `7f027b8` (IR-002): the agent selects `rank_leads` and `rewrite_drafts` (CR-001), with a test that the agent's `toolNames` equal the declared tools, and `TAVILY_TIME_RANGES` removed (CR-002).
- Migration 002 (`target`→`request`, `chat_work_since`).
- The `canWork` gate; add semantics for `submit_leads` and `submit_drafts`; new `rank_leads` and `rewrite_drafts`; `ORDER BY position`.
- Monitor `turnEnded`, the run-end rule table and the per-search queue; the chat service (chat work → reopen → watch → send).
- Tavily dates and `timeRange`; the launch request ("The user's request: …"); agent instructions.
- Page: request box, chat panel, step words, change notes with Show, dates, Working and Stopped pills.
- README and DESIGN.md.
- It builds from locally packed SDK tarballs (`.local-sdk/`, gitignored) until publication.

**Revision IDs**
- Implementation cycle: `Rework` (IR-002 after CRR-001; IR-001 was the initial round).
- Implementation revision record: `<ticket>/implementation-revision-record.md`.
- Current implementation revision ID: `IR-002`.
- Related solution revision IDs: SR-005.
- Related architecture-review revision IDs: ARCH-REV-002.
- Related code-review revision IDs: CRR-001.
- Related API/E2E and delivery revision IDs: N/A.
- Triggering finding IDs: CR-001, CR-002.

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
  - The two runtime triggers, AC-011 (a restored 1.1.0 run) and a long-ended Codex or Claude restore, can only be judged on a real node. They are API/E2E's.
- Selected route: `Code Review`.
- Lightweight self-review for the direct route: `Not Applicable` (Large/High).
- New design impact or escalation trigger: `None`. Known Risks below carries the reviewer's residual risks.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Free sentence, ≤ 1,000 characters; target website from the sentence or else the profile; launch message "The user's request: …" | Lead Radar `search-launch-service.ts` (`MAX_REQUEST_LENGTH`, `websiteIn`), `domain/launch-message.ts`, `index.html` / `app.ts` (`#request`, `fitRequestBox`, Enter submits), `lead-radar-renderer.ts` ("You asked") | Done. Refusal text "That is N characters. Keep it to 1,000." (UI spec) |
| UC-002 | List in the agent's order; age from an ISO date or "Date unknown" | `lead-repository.ts` (`ORDER BY position`, `appendForSearch`, `setOrder`), `search-read-service.ts`, `results-renderer.ts`, `post-age.ts` | Done. Older than 182 days shows amber |
| UC-003 | Tavily `include_published_date`, `publishedDate` per result, optional `timeRange`; 12- and 6-month rules in the instructions | `tavily-client.ts`, `tavily-search-service.ts`, `agent-tools/search-tavily.ts`, `agents/lead-radar/agent.md` | Done. Whether the model follows the rules is AC-004 (live) |
| UC-004 | Page mounts the framework panel for the selected search's binding | `app.ts` (`mountAgentChat` once, `showSearchInChat` → `setConversation` keyed by binding), `search-chat.ts` (`searchConversation`) | Done (render check) |
| UC-005 | Message → `sendChatMessage` → reopen if needed → watch → send; refusals shown | Lead Radar `search-chat-service.ts` (inside `runInSearchQueue`); framework `ApplicationRunBindingContinuationService.reopen` (`restoreAgentRun` / `restoreForInput` first, then `attachBinding({awaitInitialAttached})`; refusal `RUN_NOT_RESTORED` with the node's text); panel `presentUserMessage` drops the launch prefix | Done. Unit tests on refusal and order. Real restore is AC-005/AC-010 (real node) |
| UC-006 | `submit_leads` and `submit_drafts` add; each accepted call notifies; page redraws and adds a note with Show | `search-result-service.ts`, `tool-call.ts` (`countOf`), `change-notes.ts`, `app.ts` (`showInPage`) | Done. Unit and render check |
| UC-007 | `rewrite_drafts` replaces the text and resets the decision to pending | `agent-tools/rewrite-drafts.ts`, `draft-repository.ts`, `search-result-service.ts`; the agent selects the tool in `agents/lead-radar/agent-config.json` (IR-002) | Done. Unit; `manifest.test.ts` pins the selection |
| UC-008 | A message while the agent works is queued by the run; idle shutdown does nothing while input waits | Lead Radar turn end → `shutDownIfIdle` → write only when `shutDown`; framework `prepareIdleShutdownAsOwner` over `tryPrepareAgentRunTerminationIfQuiescent`, serialized with send by `ApplicationBindingOperationQueue` | Done. Unit (framework and Lead Radar). See Known Risks 1 |
| UC-009 | Stop: the first search fails "stopped" and terminates; in chat work, the chat work is cleared and the run terminated; the chat stays usable | `search-lifecycle-service.ts` (`stop`), `search-chat.ts` (stop → `stopSearch`), `lead-radar-renderer.ts` (Stopped pill, no failure alert) | Done |
| UC-010 | Panel reads history; a new message reopens and continues | Framework `ApplicationAgentConversationService` and mapper (`application-agent-communication/services/`), routes `GET …/agent-conversations/:bindingId`, `POST …/reopen`, `POST …/interrupt` (Studio and standalone); SDK `application-agent-conversation-client.ts`, panel model settle | Done. Real restart is AC-010 |
| UC-011 | A 1.1.0 binding reopens with its memory | Same as UC-010; `requestOfLaunchMessage` also reads the 1.1.0 prefix "Find leads for this target: " so the old first message shows as the request | Code path done; AC-011 (real 1.1.0 data on a real node) is an escalation trigger for API/E2E |
| UC-012 | `rank_leads` | `agent-tools/rank-leads.ts`, `search-result-service.ts` (exact URL match), `lead-repository.setOrder`; the agent selects the tool in `agent-config.json` (IR-002) | Done. Unit; `manifest.test.ts` pins the selection |
| UC-013 | Delete removes the one binding and its rows | Unchanged path; `search-deletion` tests updated | Done |
| UC-014 | Phone Configure: rows open sheets, help under the rows, Save bar after a change, refusal at the setting | `MobileSettingRowShell.vue`, `MobileTextSheet.vue`, `MobileMultiChoiceSheet.vue`, `MobileChoiceSheet.vue`, `MobileApplicationSettingRow.vue`, `MobileApplicationConfigure.vue` | Done. Component tests and render check IMP-12 |
| UC-015 | `mountAgentChat` + `readConversation` + `reopen` + `interrupt` + activity events; backend `reopen` and `shutDownIfIdle` | SDK `agent-chat/` (model, view, styles, `agent-chat.ts`), `application-client.ts`; backend SDK types; worker protocol (`application-handler-context-factory.ts`, `application-worker-host-bridge-client.ts`, `application-engine-context-capability-handler.ts`); docs `docs/custom-application-development.md`, SDK READMEs | Done. Used by Lead Radar |
| UC-016 | Existing Lead Radar flows unchanged except the approved changes; the failure kinds per cause stay those of today | Lead Radar run-end rule table (`search-lifecycle-service.ts` `onTurnEnded` / `onClosed` / `onFollowFailed` / `onRunEnded`, `on-run-ended.ts`) | Done. `search-lifecycle.test.ts` walks the table |
| UC-017 | New run and Run settings use the same rows over the same rules; a live run's rows are disabled | `MobileRuntimeModelRows.vue` → `MobileModelSettingRows.vue`; `useModelConfigEditing.ts`; desktop `ModelConfigSection.vue` now uses the composable | Done. Desktop config tests green |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`.

## Key Files Or Areas

**AutoByteus server**
- `src/application-orchestration/services/application-run-binding-continuation-service.ts`: reopen and idle shutdown. The order is prepare → detach → finish → transition. Before `finish`, a failure cancels and re-attaches; after it, the owner's Stop runs.
- `application-binding-operation-queue.ts` and `application-orchestration-host-service.ts`: the entries.
- `application-run-observer-service.ts`: `awaitInitialAttached`.
- `src/agent-execution/domain/run-idle-shutdown-preparation.ts`, `services/agent-run-service.ts` and `src/agent-team-execution/services/team-run-service.ts`: `prepareIdleShutdownAsOwner`.
- `src/agent-team-execution/domain/root-team-run.ts`: `tryPrepareShutdownIfQuiet`; `shutDownIfQuiet` is rewritten on it.
- `src/application-agent-streaming/`: the projector and `application-agent-tool-call-fields.ts` (one size function for arguments in events and history).
- `src/application-agent-communication/services/`: the conversation service and mapper.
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
5. **AC-011:** whether a 1.1.0 run restores with its 1.1.0 instructions and tools is unknown until a real node tries it (the design's escalation trigger).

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

- **SDK versions stay 0.2.0** (the npm version).
  - RELEASE.md makes the version bump the release owner's step (`pnpm application-sdk:version X.Y.Z` after the AutoByteus release).
  - Lead Radar depends on `file:.local-sdk/autobyteus-application-{backend,frontend,devkit}-sdk-0.2.0.tgz`, with an `overrides` entry for the contracts tarball. These are packed from this branch.
  - The publication step replaces them with the published versions (R-001).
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
| IMP-14 | IR-002 rerun in Lead Radar: `npm run typecheck`; `npx vitest run --no-watch --maxWorkers=2`; `scripts/check_secrets.sh`; `npm run build`; `npx autobyteus-app validate --package-root dist/importable-package --autobyteus ../autobyteus-789-lead-radar/autobyteus-server-ts`; the packed `agent-config.json` read back | Lead Radar `7f027b8` (run on its working tree; the DESIGN.md sentence was added after, text only); engine AutoByteus `c7bb93bcc9` build | load 14 | the agent's tool selection, the manifest test, the whole Lead Radar suite, the packed package | CR-001, CR-002; UC-007, UC-011, UC-012 | Pass | `<ticket>/evidence/implementation/lead-radar-checks-ir002.log` | `Tests  249 passed \| 28 skipped`; `Package is valid`; packed `toolNames` lists `rank_leads` and `rewrite_drafts`. The new manifest case failed without the fix (`×`) and passes with it. IMP-09 and IMP-10 are superseded for Lead Radar; the AutoByteus rows stand (no AutoByteus code changed) |

- Base merged this round: `No`.
- Earlier rounds, superseded by the rows above. Focused server runs during implementation, at `7d93860e72`, had no log files and are not counted:
  - application orchestration, REST, architecture, application backend and delegated team idle: 65 files, 439 tests;
  - the application engine: 11 files, 64 tests;
  - the new continuation, projector and conversation tests.
  The whole-suite run replaces them.

- Not run, and why:
  - **Server E2E suite** (`pnpm test:e2e`) and **Lead Radar's gated E2E suites**: API/E2E's. Lead Radar's are stale and need rewriting first (Downstream Coverage Hints). Heavy, and the load was 15–65 during this round.
  - **Real-node and live checks** (AC-003..AC-012, the Claude background-task case of Known Risks 1, AC-011's 1.1.0 restore): they need a real node with runtimes signed in and test-vault keys. They are API/E2E's environment.
  - **Application SDK release checks** (`pnpm application-sdk:verify`, `verify-packed`, devkit `test`, `test:engine-config`): the release gate (RELEASE.md), heavy. Only the three SDK package tests ran (IMP-06).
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
