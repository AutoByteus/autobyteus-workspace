# Implementation Revision Record — autobyteus-789

The current code and `implementation-handoff.md` are the authority. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, round 2 (Pass) | N/A | `Initial Baseline` | SR-005, ARCH-REV-002 | Implemented; to Code Review |
| IR-002 | Code Reviewer, `code-review-report.md`, round 1 (CRR-001, Fail) | CR-001, CR-002 | `Local Fix` | SR-005, ARCH-REV-002, CRR-001 | Fixed in Lead Radar `7f027b8`; to Code Review (delta) |

## Revision Entries

### IR-001 — Initial implementation: framework chat (contract 7), phone Configure rows, Lead Radar 1.2.0

- Triggering role, report path, and round: Architecture Reviewer, `tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/design-review-report.md`, round 2, Pass (the founder's design approval under his standing rule).
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: the design's Change / Refactor Sequence steps 1–5 are implemented. Step 6 (release order) is the release owner's and waits for the founder's word.
- Related solution revision IDs: SR-005 (design and requirements).
- Related architecture-review revision IDs: ARCH-REV-002.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: first implementation handoff.
- Approved behavior or requirement IDs affected: UC-001..UC-015 and UC-017 (UC-016 passes through); REQ-001..REQ-022; AC-001..AC-015 (the live and real-node ACs are API/E2E's).
- Implementation delta: see `implementation-handoff.md`, "Reviewed Behavior Implementation Trace" and "Key Files Or Areas".
- Changed files or areas:
  - AutoByteus, branch `codex/autobyteus-789-lead-radar-chat-order-phone`, base `a8d348cd22`. Commits:
    - `7d93860e72`: server and contracts;
    - `cf6643c5eb`: frontend SDK, conversation client and `agent-chat`;
    - `e8a808f297`: phone Configure rows and sheets;
    - `8ab279b82b`: panel note fix and type test;
    - `c7bb93bcc9`: test fixes found by the checks (two integration host constructions, the phone rows spec types);
    - the IR-001 documents commit.
  - Lead Radar clone `autobyteus-789-lead-radar-app`, branch `codex/autobyteus-789-chat-order-phone`, base `bbf2ced`, commits `d091a1f` and `8ae4532` (migration test).
- Local validation and result: `implementation-handoff.md` "Checks Run" (IMP-01..IMP-13). All pass. The whole server unit and integration suites, both typechecks, the SDK package tests, the web tests of the changed folders, Lead Radar's suite and its validate against this branch's engine, and two render checks.
- Next recipient or routing: Code Review (Large/High), the recipient `get_handoff_rules` returns.
- Remaining limitations or risks: `implementation-handoff.md` "Known Risks" and "Not run".

### IR-002 — Local Fix: the agent selects its two new tools; an unused constant removed

- Triggering role, report path, and round: Code Reviewer, `tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/code-review-report.md`, round 1 (CRR-001, committed in AutoByteus `a2d4652a9b`).
- Triggering finding IDs: CR-001 (High), CR-002 (Low).
- Classification: `Local Fix`.
- Prior authoritative result: IR-001. Lead Radar declared `rank_leads` and `rewrite_drafts` in `application.json` but its agent did not select them, so the node never exposed them to a run. Chat re-rank and rewrite would fail on the first live run.
- Current authoritative result: Lead Radar `7f027b8`. The agent selects every declared tool, and a test keeps the two lists equal.
- Related solution revision IDs: SR-005.
- Related architecture-review revision IDs: ARCH-REV-002.
- Related code-review revision IDs: CRR-001.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this implementation revision is recorded: the code review's Local Fix.
- Approved behavior or requirement IDs affected: UC-007 / AC-007 (rewrite), UC-012 / REQ-011 / AC-003 (re-rank), UC-011 / AC-011 (a reopened 1.1.0 run resolves its tools from the current definition, so it gets them too).
- Implementation delta (Lead Radar only; AutoByteus code unchanged):
  - `src/agents/lead-radar/agent-config.json`: `toolNames` gains `rank_leads` and `rewrite_drafts`.
  - `tests/manifest.test.ts`: new case "gives its agent every tool it declares". The agent's `toolNames`, sorted, equal the manifest's `agentTools` names. It failed without the fix and passes with it.
  - `src/backend/domain/lead-radar-model.ts`: `TAVILY_TIME_RANGES` removed (no readers; the manifest enum validates `timeRange`; the `TavilyTimeRange` type stays and is used).
  - `DESIGN.md` (Lead Radar's project document): a declared tool reaches the agent only when `agent-config.json` selects it; the manifest test keeps the lists equal. Written so the next tool does not repeat CR-001.
- Changed files or areas: the four Lead Radar files above.
- Local validation and result (IMP-14 in `implementation-handoff.md`; log `evidence/implementation/lead-radar-checks-ir002.log`; load 14):
  - Lead Radar typecheck passes.
  - Vitest: 15 files passed, 3 skipped (the gated E2E suites); 249 tests passed, 28 skipped.
  - The secret check passes.
  - `npm run build` passes.
  - `autobyteus-app validate` against this branch's engine: "Package is valid".
  - The packed `agent-config.json` lists all nine tools.
  - The DESIGN.md sentence was added after this run (text only).
- Next recipient or routing: Code Review (Large/High), a targeted delta review.
- Remaining limitations or risks: unchanged from IR-001 (Known Risks). Live runs of re-rank and rewrite remain API/E2E's (AC-003, AC-007).

### IR-003 — One app turn end per turn; native restore takes the current prompt; launch order; conversation cursor

- Triggering role, report path, and round: Architecture Reviewer, `tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/design-review-report.md`, round 4 (ARCH-REV-004, Pass 10/10, design SR-009), after Code Reviewer `code-review-report.md` round 3 (CRR-003, failure-origin review of API/E2E round 1) and ARCH-REV-003 (AR-009).
- Triggering finding IDs: CR-003, CR-004 (Local Fix, implementation); CR-005, CR-006 (Design Impact, designed in SR-008/SR-009; DEC-017); AR-009.
- Classification: `Local Fix` (CR-003, CR-004) and the implementation of the revised design (CR-005, CR-006, AR-009).
- Prior authoritative result: IR-002.
  - Earlier conversation pages always expired: the cursor named the page's first turn by its replay group ID, and the history window looks for a turn ID (CR-003).
  - Lead Radar sent the launch message with `startAgent`, before it watched the run, so a first turn that ended at once was missed (CR-004).
  - A native restore kept the stored system prompt (CR-005).
  - The app saw no end for a failed turn on Codex and for runtime-global failures, nothing at all for a native failure, and three `ERROR`s for one Codex failure (CR-006, AR-009).
- Current authoritative result: AutoByteus `42c2c678ee` (after `10ee21e974`, the design and review documents committed as found); Lead Radar `ca6e1a3`.
- Related solution revision IDs: SR-008, SR-009 (requirements SR-007, DEC-015..DEC-017).
- Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-004.
- Related code-review revision IDs: CRR-003.
- Related API/E2E revision IDs: API/E2E round 1 (its failures).
- Related delivery revision IDs: N/A.
- Why this implementation revision is recorded: the design revision and the two Local Fixes, implemented in one round as ARCH-REV-004 asked.
- Approved behavior or requirement IDs affected: UC-001 (launch), UC-005 and UC-016 (failed turns), UC-010 (earlier pages), UC-011 / AC-011 (restored instructions); contract A "Turn ends".
- Implementation delta:
  - AutoByteus server:
    - `application-agent-stream-event-projector.ts`: `TURN_FAILED` (agent, via `readTurnFailedPayload`; team member, `details`) → `ERROR {message}` (its message, else its code). The raw `ERROR` cases, `isDiagnostic` and `requiredErrorMessage` are removed.
    - `team-agent-event.ts`: the `TURN_FAILED` variant.
    - `application-agent-stream-event-mapper.ts`: the mapped event carries the source turn ID (internal, not sent).
    - `application-agent-turn-end-filter.ts` (new) and `application-agent-stream-subscription.ts`: one end per turn per producer. After an `ERROR` of turn T, the next `TURN_COMPLETED` / `TURN_INTERRUPTED` of T or without a turn ID is dropped, until the next `TURN_STARTED`. A repeated failure of a reported turn is dropped; the last 32 failed turns are remembered.
    - `application-agent-conversation-mapper.ts`: `toCursor` unwraps the turn ID with `turnIdOfReplayTurnGroup`; an ungrouped first row gives no cursor.
  - autobyteus-ts:
    - `MemoryManagerWorkingContextController.replaceSystemMessage` (replace the leading system message's content, provenance kept, or put one first);
    - `MemoryManager.replaceWorkingContextSystemMessage` (an empty prompt keeps the stored one);
    - `WorkingContextSnapshotBootstrapper.bootstrap` calls it after installing the snapshot and before the repair and the persist;
    - `docs/agent_memory_design.md`.
  - Frontend SDK: `agent-chat-model.ts`, where `ERROR` returns `turn_ended` (the panel settles).
  - Docs: `docs/custom-application-development.md` ("Turn ends"; `shutDownIfIdle` on a FAILED binding).
  - Lead Radar:
    - `search-launch-service.ts`: in the per-search queue, `startAgent` (no input) → `watchSearchRun` → `sendInput`; a refused send → `failLaunch` with the node's text → `terminate` → unwatch.
    - `search-run-monitor.ts`: each of the three ends is one `turnEnded`; no pairing state. `watchSearchRun` resolves whether it follows and queues `followFailed` instead of awaiting it (a subscribe failure inside the per-search queue waited for itself; found by IMP-18). `search-chat-service.ts` does not send when the watch fails (rejects with `FOLLOW_FAILED`).
    - `search-lifecycle-service.ts`:
      - RUN_FAILED → writes → `shutDownIfIdle` → unwatch only when it shut down;
      - `recoverOnStart` terminates ATTACHED and FAILED bindings;
      - `terminateBinding` covers FAILED.
- Tests:
  - server:
    - projector: `TURN_FAILED` agent and team; raw `ERROR` not projected;
    - the filter (new file);
    - the subscription (native failed turn: one `ERROR`, trailing end and repeat dropped, sequence contiguous);
    - the runtime-source mapper expectation;
    - the conversation mapper with real `buildReplayTurnGroupId` values, an ungrouped first row, and newest → earlier → first page through the real `readHistoryByTurns`;
    - the app WS integration test (raw `ERROR` + `TURN_FAILED` + trailing `TURN_COMPLETED`, agent and team).
  - autobyteus-ts bootstrapper: the current prompt replaces the stored one and is persisted; put first when none; an empty prompt keeps the stored one.
  - Frontend SDK: the panel model (`ERROR` → `turn_ended`, busy off, running steps failed).
  - Lead Radar:
    - launch order and the stored launch text;
    - a first turn that ends at once (gives up / fails);
    - a refused first message;
    - `ERROR` alone → `run_failed`;
    - no pairing;
    - RUN_FAILED quiet and busy;
    - worker start ends FAILED bindings.
  - The chat and settings tests follow the launch's `sendInput`; a new chat test covers a watch that fails after a reopen.
  - Test expectations moved to the new rules: server `migrate-native-working-context-snapshots-v5` (restore takes the current prompt) and `team-agent-segment-admission` (a raw team `ERROR` is not projected to apps).
- Changed files or areas: as listed above.
- Local validation and result: `implementation-handoff.md` "Checks Run" IMP-15..IMP-21. All pass after the fixes those runs found:
  - server unit suite, 1244 files (2 test expectations moved, 1 file staged);
  - whole integration suite under `env -i` (1 test expectation moved);
  - both typechecks at baseline;
  - `autobyteus-ts` restore tests, 424;
  - frontend SDK, 43;
  - Lead Radar, 254 tests, plus build and validate (1 deadlock fixed).
- Next recipient or routing: Code Review (Large/High), the recipient `get_handoff_rules` returns.
- Remaining limitations or risks: `implementation-handoff.md` "Known Risks" 5–7.
  - The reviewer's suggestion 1 (await `whenPersisted` before the newest-page read) is not done. It is recorded as risk 6, with the API/E2E check asked for.
  - Suggestion 2 (key the trailing-end drop by member) is done.

### IR-004 — Local Fix: the first search's end no longer forbids the chat's tools; base merge of autobyteus-810 (SR-012)

- Triggering role, report path, and round: Code Reviewer, `tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/code-review-report.md`, "Failure-Origin Review Round 5 (CRR-005)", the failure-origin review of API-REV-002 F-6 (committed `913d8f5f18` on `codex/autobyteus-789-api-e2e`).
- Triggering finding IDs: CR-008 (High). The CRR-005 supplement (base update SR-012): merge `origin/personal` `c76435dee5` (autobyteus-810), run 810's Step 0 rerun plan item 3, SDK 0.4.0 with a compatibility row.
- Classification: `Local Fix` (implementation, Lead Radar only), plus the base merge. Classification stays Large/High.
- Prior authoritative result: IR-003 (Lead Radar `ca6e1a3`, plus API/E2E's tests at `9ba0f15`). Two 1.1.0 texts forbade acting after the first search, and the chat this ticket added contradicted them: the first `submit_drafts` reply "… drafts saved. The search is complete; do not call any more tools." (it stays in the run's context) and `agent.md` step 5 "This ends the search; write nothing after it." On native gpt-5.4-mini a chat re-rank or rewrite produced no text and no tool call (API-10n).
- Current authoritative result: the Lead Radar IR-004 commit (see `implementation-handoff.md`). Both texts end only the first search's turn and send later chat messages to the tools.
- Related solution revision IDs: SR-009 (unchanged; SR-011/DEC-019 recorded by API/E2E for F-5); SR-012 (base update).
- Related architecture-review revision IDs: ARCH-REV-004.
- Related code-review revision IDs: CRR-004, CRR-005.
- Related API/E2E revision IDs: API-REV-002.
- Related delivery revision IDs: N/A.
- Why this implementation revision is recorded: the code review's Local Fix, and the base merge its supplement asked for.
- Approved behavior or requirement IDs affected: UC-007 / AC-007 (rewrite drafts), UC-012 / AC-003 (another order); the chat's tools in general. The merge changes no approved behavior.
- Implementation delta:
  - Lead Radar `6d7e094`, `src/backend/services/search-result-service.ts`: `FIRST_SEARCH_COMPLETE`, the end of the first `submit_drafts` reply: "The first search is complete: end this turn now and write nothing more in it. When the user writes in the chat later, use the tools as the chat asks." The "N drafts saved." prefix, `searches.complete`, the chat reply "N drafts added." and every refusal are unchanged.
  - `src/agents/lead-radar/agent.md` step 5: "This ends the first search: write nothing more in this turn. When the user writes to you in the chat later, that is new work: use the tools as "The chat" below describes."
  - `tests/agent-instructions.test.ts`: neither text may forbid tools for the rest of the run (`do not call any more tools`, `ends the search; write nothing after it`, `the search is complete;`); the new wording is pinned. Both old texts match those patterns (IMP-22).
  - `tests/search-result-service.test.ts`: the first `submit_drafts` reply is pinned in full.
  - AutoByteus, merge `9615304e19` of `origin/personal` `c76435dee5` (autobyteus-810) into this branch at `4eabec4962`:
    - conflicts: frontend SDK `application-client.ts` (810's typed `ApplicationClient<D>` kept; this ticket's `readConversation`, `reopen`, `interrupt` added to its `agentCommunication`), `index.ts` (both export lists), `package.json` (810's test script), devkit `application-config-terminal.test.mjs` (the base's version of the same fix);
    - meeting points: `typed-backend-calls.type-test.ts` gains the agent-chat call with the typed client and the conversation calls; 810's `starter-0.2.0` fixture and the worker stack-report fixture go to frontend contract "7".
  - Not done, recorded as a deviation in the handoff: SDK 0.4.0 and its compatibility row. RELEASE.md puts both in the SDK release step (`pnpm application-sdk:version`, which also sets the starter's ranges and the devkit's minimum, and refuses before an AutoByteus release carries the sources).
- Changed files or areas: the four Lead Radar files above; the merge's four conflict files and four meeting-point files.
- Local validation and result: IMP-22 (`evidence/implementation/lead-radar-checks-ir004.log`, load 21): tsc exit 0; 256 tests passed, 41 skipped (the gated suites); secret check; build; "Package is valid" against this branch's engine; the packed step 5 carries the new text.
- Base merge validation (rerun plan in the handoff, "Checks Run"): IMP-23 SDK tests 15/14/43 + type tests; IMP-24 devkit 116/116; IMP-25 server typecheck 860 = baseline, web 85 = baseline; IMP-26 application-backend integration + boundaries 68/68; IMP-27 the three apps; IMP-28 verify-packed (second run; the first failed on corepack's cache in the empty temp HOME); IMP-29 Lead Radar on the merged SDK, 256 tests, build, valid; IMP-30 server application unit, migrations and architecture, 1474/1474.
- Next recipient or routing: Code Review (Large/High), a source review of the merge and the CR-008 fix together; then API/E2E reruns API-10n on native and the Codex chat case.
- Remaining limitations or risks: whether gpt-5.4-mini now calls the chat's tools is a live model check (API-10n). The reviewer's replay that limited only these two clauses produced the tool calls (`API-10n-reverse.log:170-175`).


### IR-005 — Design revision SR-013: the two DR-001 folder cycles removed

- Triggering role, report path, and round: Delivery Engineer, DR-001 (`evidence/delivery/dr-001/check-module-cycles.log`: strict `pnpm check:module-cycles` on the integrated commit `22179edc85`, four new reciprocal folder pairs); answered by the Solution Designer's SR-013 (`design-spec.md` "Delivery Response (DR-001): Folder Cycles"), passed by the Architecture Reviewer, ARCH-REV-005 round 5 (`design-review-report.md`).
- Triggering finding IDs: DR-001.
- Classification: design revision implemented (no requirement or behavior change). Classification stays Large/High.
- Prior authoritative result: IR-004 (CRR-006 Pass), API/E2E API-REV-003 Pass; delivery's strict check failed (exit 1).
- Current authoritative result: AutoByteus `4718ef655c` on `codex/autobyteus-789-api-e2e`; strict and `--ticket` checks exit 0.
- Related solution revision IDs: SR-013.
- Related architecture-review revision IDs: ARCH-REV-005.
- Related code-review revision IDs: CRR-006 (Low CR-009 still open; Lead Radar is unchanged this round).
- Related API/E2E revision IDs: API-REV-003.
- Related delivery revision IDs: DR-001.
- Why this implementation revision is recorded: the design revision for the delivery finding.
- Approved behavior or requirement IDs affected: none (the public subpath, the page routes, the contract versions and behavior are unchanged).
- Implementation delta:
  - `6eba0899d3`: ARCH-REV-005's documents, committed as found.
  - `4718ef655c`:
    - frontend SDK `src/agent-chat.ts` → `src/agent-chat/index.ts` (re-exports now relative to the folder); `package.json` `exports["./agent-chat"]` → `./dist/agent-chat/index.js` / `.d.ts`; `tests/typed-backend-calls.type-test.ts` imports `../dist/agent-chat/index.js`;
    - server: new `application-agent-communication/domain/application-agent-conversation-history.ts` (`ApplicationAgentConversationHistory`); `ApplicationExecutionHistory` removed from `application-execution-scope-contracts.ts`; `application-agent-conversation-service.ts`, `application-execution-scope.ts`, `create-application-orchestration-services.ts` use the new port.
- Changed files or areas: the eight files above.
- Local validation and result (handoff IMP-31..IMP-39): the failure reproduced (exit 1, 4 pairs); SDK tests 15/14/43 with type tests; server typecheck 860 = baseline; server architecture, conversation, platform and route tests 258/258; `check:module-cycles --ticket` and strict exit 0; devkit 116/116; verify-packed; Lead Radar `01b4d07` from the packed tarballs (subpath resolves to `dist/agent-chat/index.js`, typecheck, 256 tests, build); web typecheck 85 = baseline, licensing, hygiene.
- Next recipient or routing: Code Review (Large/High), the recipient `get_handoff_rules` returns; then API/E2E reruns only where the files meet (the panel's entry import, the conversation read), and delivery reruns the strict check on the integrated commit.
- Remaining limitations or risks: one review item differs from the design's table: `application-agent-communication/domain` joins the server folder group at depths 2 and 3 (240 → 241, 273 → 274) through the pre-existing chain of FU-010. No pair; recorded as FU-011 with its cycle path.

### IR-006 — Local Fix: the chat panel settles from the stored page on any connection close

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` CRR-010, the failure-origin review of API-REV-005 F-7 (delivery DR-003; `evidence/api-e2e/logs/API-07-r5-delay.log:46-52`).
- Triggering finding IDs: CR-010 (High).
- Classification: `Local Fix` (implementation, frontend SDK chat panel). Classification stays Large/High. No design or requirement change: DS-F4 (`design-spec.md:528-534`) states the behavior.
- Prior authoritative result: IR-005 (CRR-008 Pass). The panel stayed Working when its connection never became ready (a refused attach, `ESTABLISHMENT_FAILED`) or closed for a reason other than `BINDING_ENDED`, and never read the stored `TURN_FAILURE`. Present since the panel was written (`cf6643c5eb`, IR-001).
- Current authoritative result: AutoByteus `5520d355c8` on `codex/autobyteus-789-api-e2e`.
- Related solution revision IDs: SR-013 (unchanged).
- Related architecture-review revision IDs: ARCH-REV-005.
- Related code-review revision IDs: CRR-008, CRR-010 (CR-009, Low, Lead Radar, still open).
- Related API/E2E revision IDs: API-REV-005 (F-7).
- Related delivery revision IDs: DR-003.
- Why this implementation revision is recorded: the code review's Local Fix.
- Approved behavior or requirement IDs affected: UC-005 / DS-F4 (the panel settles every turn from the stored history), restored for refused attaches and dropped connections.
- Implementation delta:
  - `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts`, `connect`'s `onClose`: every close of the current connection runs `settle(true)` (one read of the newest page; with no connection it takes the page's `working` and ends the turn). `BINDING_ENDED` keeps its own steps before that read. No reconnect, resend or timer. `defaultSend`'s connect failure still gives the send's error box.
  - `tests/agent-chat-controller.test.mjs` (new): three controller tests (custom send + refused attach; close after READY with `TRANSPORT_FAILED`; the default send's error box). `tests/agent-chat-fake-dom.mjs` (new): the minimal DOM the panel's view needs under `node --test`. `package.json`: the new test file in `test`.
- Changed files or areas: the four files above.
- Local validation and result (handoff IMP-40..IMP-43): the new tests 1 and 2 failed on the unfixed panel, 3 passed; with the fix the frontend SDK suite passes 46/46 with the type tests; `check:module-cycles --ticket` exit 0, no finding (run from a clean temporary worktree: this one keeps the devkit's `.tmp-tests`); Lead Radar `2bab84a` on the packed fixed SDK: typecheck, 256 tests, build.
- Next recipient or routing: Code Review (Large/High), source review; then API/E2E (UI-789-02, the UI-789-01 five-error round, `api-07-dr003.sh`), then the test-code review.
- Remaining limitations or risks: the SDK stays 0.4.0 on the branch; the fix ships as a patch (0.4.1) through the release step, and Lead Radar depends on it before its v1.2.0 tag (delivery, on the founder's word). The catch-up read can race the native failure record (Known Risks 6): Working still ends, the line shows at the next read. A transport drop while the stored turn is still working leaves the panel Working until the next read (send, reload): no reconnect, as CR-010 bounds the fix.
