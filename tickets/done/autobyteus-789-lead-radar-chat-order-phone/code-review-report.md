# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-005; UC-001..UC-017, REQ-001..REQ-022, AC-001..AC-015)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-005)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001..FU-004), `evidence/implementation/lead-radar-render/result.md`, `evidence/implementation/phone-rows-render/result.md`
- Relevant Solution Revision IDs: `SR-005`
- Design Review Report Reviewed As Context: `design-review-report.md` (round 2, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-002`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (checks IMP-01..IMP-13, 11 deviations, Known Risks)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`, `IR-002`, `IR-003`
- Relevant Solution / Architecture Revision IDs (round 4): `SR-008`, `SR-009`; `ARCH-REV-003`, `ARCH-REV-004`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-011` (implementation review of IR-006: the CR-010 fix; CRR-010 is the failure-origin review of API-REV-005 F-7, delivery DR-003; CRR-009 is the test-code review of the API-REV-004 delta; CRR-008 is the implementation review of IR-005: the SR-013 folder-cycle repair for delivery DR-001; CRR-007 is the proportional test-code review in `api-e2e-test-review-report.md`; CRR-006 is the implementation review of IR-004: CR-008 fix and the SR-012 base merge; CRR-005 is the failure-origin review of API-REV-002 F-6; CRR-004 is the implementation review of IR-003; the CRR-003 failure-origin section and the CRR-002 implementation-review sections below are kept as context)
- Current Review Round: 7
- Round-7 trigger: implementation engineer, IR-005 (AutoByteus `codex/autobyteus-789-api-e2e`: repair `4718ef655c`, docs `8df182beca`, on `1fca4e1566`, which carries delivery's merge `22179edc85` of `origin/personal` `ef4ec629c4`; Lead Radar unchanged at `01b4d07`). Design SR-013, ARCH-REV-005 Pass.
- Round-7 Review Scope: `Targeted Delta Review` of the 8 files of `4718ef655c` (two type and file moves the design names, no runtime change), with category 5 (dependency graph) re-scored from the module-cycle checker's output. Evidence for everything else is carried from CRR-006.
- Review Scope: `Full Re-Audit` of the IR-003 delta. It changes the event spine (projection, subscription), a shared type (`TeamAgentEvent`), the native restore in `autobyteus-ts`, and the Lead Radar launch and run-end rules, beyond the files of CR-003..CR-006. All structural checks were rerun on the delta; evidence for unchanged code is carried from CRR-001/CRR-002
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md` (round 1, Fail, confidence 76%)
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API/E2E round 1 (AutoByteus `e573930f8a`, fixtures `7bc072f712`; Lead Radar `34405a4` on `7f027b8`)
- Failing Case IDs: F-1 API-17, API-80-02 (AC-008, AC-012, AC-015); F-2 CONV-06 (AC-014, AC-005); F-3 API-09 (AC-011); F-4 CONV-03 (AC-014, AC-005)
- Exact Failing Commands: `evidence/api-e2e/scripts/lead-radar-suites.sh tests/e2e/lead-radar.e2e.test.ts` and `… tests/e2e/search-deletion.e2e.test.ts`; `scripts/server-e2e-file.sh tests/e2e/applications/application-agent-conversation.e2e.test.ts`; `RELEASE_FILE=/private/tmp/api789/lr120-nometa/lead-radar-1.2.0.tar.gz scripts/lead-radar-suites.sh tests/e2e/upgrade-from-1.1.0.e2e.test.ts`
- Failure Evidence Paths: `evidence/api-e2e/logs/` (API-17-worker-log-excerpt.txt, PROBE-first-turn-race.log, API-08-search-deletion.log, API-05-application-agent-conversation.log, API-09-upgrade-from-1.1.0.log)
- CRR-002 Review Scope Evidence: IR-002 is one Lead Radar commit `7f027b8` (`8ae4532..7f027b8`): `agent-config.json` (+2 tool names), `tests/manifest.test.ts` (+1 case), `lead-radar-model.ts` (−1 constant), `DESIGN.md` (+1 sentence). All inside CR-001/CR-002's files and behavior; no AutoByteus code changed (`480e1a8b23` is ticket docs and a log only). Round-1 evidence for every other check is carried forward.
- Trigger (round 4): implementation engineer, IR-003 (AutoByteus `42c2c678ee` on `10ee21e974`, docs `339712526f`; Lead Radar `ca6e1a3` on `7f027b8`)
- Round-3 trigger: API/E2E engineer, round 1 Fail (F-1..F-4), failure-origin review requested
- Prior Review Round Reviewed: 3 (`CRR-003`, Fail)
- Latest Authoritative Round: 7 (`CRR-008`)
- Round-6 trigger: implementation engineer, IR-004. Lead Radar `6d7e094` on `9ba0f15`; AutoByteus `4eabec4962` (docs), merge `9615304e19` of `origin/personal` `c76435dee5` (autobyteus-810), `5016c5cb52` (docs and evidence)
- Round-6 Review Scope: `Targeted Delta Review` of CR-008's files, plus a base-merge review: the conflict resolutions, the meeting-point edits, and the rerun plan against the four places the sides meet
- Round-5 trigger: API/E2E engineer, API-REV-002 Fail (87%), focused failure-origin review of F-6 only. AutoByteus `992cd115a4` (code = IR-003 `42c2c678ee`); Lead Radar `9ba0f15` (code = `ca6e1a3`; tests only on top)
- Delivery fields: N/A

## Implementation Review Round 9 (CRR-011, latest authoritative result): IR-006, the CR-010 fix

Result: **Pass**. CR-010 is resolved. CR-009 (Low, category 8, Lead Radar, unchanged at `2bab84a`) stays open. Score: category 8 = 9.5, all others 10; overall 10.0 (9.95). Review scope: `Targeted Delta Review` of `5520d355c8`, which is within CR-010's file and behavior (one handler in `agent-chat.ts`, its tests, and the test script).

### CR-010 (resolved)

- **The fix:** `connect`'s `onClose` (`agent-chat.ts:163-176`) now runs `void settle(true)` for every close of the current connection. `BINDING_ENDED` keeps its own steps (ended, `endTurn`, the Stopped line) before that same read.
  - `connection` is set to `null` first, so `settle`'s `catchUp || !connection` takes the page's `working` and ends the turn when the page is not working. That is DS-F4's catch-up rule.
  - For `BINDING_ENDED` the effect is unchanged: the old `settle()` also ran with no connection.
- **Paths traced:**
  - *Custom send with a refused attach.* `fail()` rejects `ready` and later emits the close (`application-agent-connection.ts:84-91`). The existing SDK test "standard establishment failure settles ready, error, and close once" covers it, and the wire trace `CLOSED ESTABLISHMENT_FAILED` matches. The handler then reads once.
  - *Load.* The same handler covers it.
  - *Transport drop after READY.* The same handler covers it.
  - *The panel's own `disconnect()`.* It releases its listeners before `close()` (`:114-118`), so it never triggers a settle.
  - *Generation change.* `settle` returns when the generation has changed.
- **No new machinery:** no reconnect, no resend, no timer.
- **`defaultSend` keeps its behavior:** a connect failure rejects the send, `sendText` shows the error box and restores the input, and the later catch-up keeps that local item (test 3).
- **Tests:** `tests/agent-chat-controller.test.mjs` (3 cases) drives `mountAgentChat` with a fake `agentCommunication`, a scripted connection and a minimal fake DOM (`tests/agent-chat-fake-dom.mjs`).
  - The assertions check what DS-F4 defines: Working off, the stored failure shown, one send, one catch-up read, no reconnect.
  - IMP-40: tests 1 and 2 fail on the unfixed panel ("expected false, actual true"). IMP-41: 46/46 plus the type tests.
  - IMP-43: Lead Radar `2bab84a` on the packages packed from the fix gets the fix, and its typecheck, 256 tests and build pass.
  - I did not rerun these: they cover exactly this commit.
- **Dependencies:** none changed (one handler line, two test files). IMP-42's `--ticket` check exits 0 when run from a clean detached worktree. Strict mode belongs to delivery after its base refresh (`origin/personal` is now `5e81330a61`).

### Candidates

- **C-R9-1, Known Risk 8** (a dropped connection while the stored turn still works leaves the panel Working until the next read): **Reject as a finding; follow-up FU-014.**
  - This is not the CR-010 defect. CR-010 is a turn that has *ended* and never shows; that is now fixed.
  - A reconnect policy is not in DS-F4, so it is a design decision.
  - The fix makes this case no worse: before it, the panel never re-read at all.
- **C-R9-2, Known Risk 6** (the catch-up read can win the race with the native `turn_failure` recorder, so Working ends but the failure line shows only at the next read): **carried as already recorded.**
  - In F-7's path the binding had already ended after the failure was stored (`API-07-r5-delay.log`: 5 `TURN_FAILURE`s before the close).
  - API/E2E checks the native panel after the settle, as Known Risk 6 says.

### Release note (unchanged from CRR-010)

- The SDK stays at 0.4.0 on the branch.
- Delivery publishes the fix as a new patch (for example 0.4.1), without overwriting 0.4.0, and moves Lead Radar's dependency onto it before the v1.2.0 tag.

## Failure-Origin Review Round 8 (CRR-010, superseded by CRR-011): API-REV-005 F-7 (delivery DR-003)

Result: **Fail**. `Local Fix`, owned by implementation, in the frontend SDK chat panel (CR-010). This is this ticket's code (AC-005, AC-014; DS-F4), not a prerequisite or a follow-up.

### Failure context

- Trigger: API/E2E `API-REV-005` Fail, 77%. Delivery found it (DR-003) before the Lead Radar v1.2.0 tag. AutoByteus beta.7 and SDK 0.4.0 are already published.
- Heads:
  - AutoByteus `codex/autobyteus-789-api-e2e` `90042b090a` (evidence `6ee80edc92`).
  - Lead Radar `2bab84a` on main `21aa4cc` (published SDK 0.4.0). Lead Radar's only change is the test file `tests/e2e/lead-radar.ui.e2e.test.ts`.
- Failing cases:
  - UI-789-01 round 5 (original, delivery): "Timed out after 60000 ms waiting for: the failed turn's error line (5)".
  - UI-789-02 (new, durable): `lead-radar.ui.e2e.test.ts:861`, no visible `agent-chat-error` after a real failed send. `API-07-r5-full.log`: 8 pass, 1 fail.
- Commands: `evidence/api-e2e/scripts/api-07-dr003.sh build <new dir>` and `… ui <new dir>`.
- Expected (DS-F4, `design-spec.md:528-534`):
  - A send's failed turn shows its error line and Working clears.
  - "The settle re-read makes the stored history the source of truth, so events missed before connecting never leave the chat wrong."
- Observed (`API-07-r5-delay.log:46-52`):
  - `send 5`, `command reply 200`.
  - The history already holds the user message and the 5th `TURN_FAILURE`, with `ended=true`.
  - Then the panel's connect gets `ERROR TARGET_NOT_AVAILABLE`, then `CLOSED ESTABLISHMENT_FAILED`. No READY follows, and no catch-up read.
  - The DOM keeps 4 error lines, `workingBar: true`, at 60 s.
  - In rounds 1–4 the panel connected (READY, catch-up) before the binding ended.

### Supported scenario basis (gate)

- **Scenario:** Supported Explicit Edge Scenario. The user sends a chat message in Lead Radar's panel (UC-005, UC-015), and the provider rejects the turn at once (a 400, a limit, not signed in: AC-005's error column). Lead Radar's run-end rule then calls `shutDownIfIdle` at that turn end (DS-L2/DS-L6; CONV-03 shows a FAILED binding ending by idle shutdown). So the binding can end before the page's live attach.
- **Independent trigger:** a fast provider refusal. Lead Radar's custom `send` (`src/frontend/search-chat.ts:86`, the `sendChatMessage` command) returns only after the input is accepted. The attach starts only after that reply, so a turn that fails and ends within one round trip is enough.
- **The test's network hold:** UI-789-02 keeps the real 200 in transit. That makes the slow case happen every time (TESTING.md Rule 12, "make that start late on purpose"). It adds no setup that real use does not produce.
- Delivery's original run hit the same 5th-error timeout without the hold.

### CR-010: After an accepted custom send, a refused connect is ignored; the panel stays Working and never reads the failure (High, category 1)

- **Protects:** AC-005 (the failure reason in the chat), AC-014 (history, send and activity in the SDK panel), the DS-F4 catch-up guarantee, and SR-009 (every turn shows its one end).
- **Path** (`autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts`):
  1. `sendText` (`:243-249`): with `current.send`, after the app's command resolves it sets `ended = false; model.working = true; draw()`, then calls `await connect().catch(() => undefined)`.
  2. `connect` (`:148-178`): `agent.connect(address)`. The node refuses the attach to the ended binding (`application-agent-communication-session.ts:103/181/194`, `failBeforeReady("TARGET_NOT_AVAILABLE")`). The SDK closes with `ESTABLISHMENT_FAILED` (`application-agent-connection.ts:105`).
  3. The `onClose` handler (`:163-172`) clears `connection` but settles only for `BINDING_ENDED`.
  4. `await next.ready` rejects, so the catch-up `settle(true)` on `:177` never runs. The rejection is swallowed in `sendText`.
- **Result:**
  - `model.working` stays `true`, with no connection left to deliver a turn end.
  - Nothing re-reads the newest page, so the stored `TURN_FAILURE` never replaces the pending turn.
  - The panel shows Working forever, and the failure only appears after a reload.
- **Why it contradicts the design:** `settle()` already handles the "no connection" case: `catchUp || !connection` takes the page's `working` and calls `endTurn()`. The failure path just never calls it.
- **Same shape elsewhere:** the `load` path (`:194`, `connect().catch(() => undefined)`) has the same gap, but there `model.working` already comes from the page read. A close after READY for any reason other than `BINDING_ENDED` (`TRANSPORT_FAILED`, `BACKPRESSURE_LIMIT`) also leaves a running turn with no settle.
- **Required action (bounded):** when the panel's connection fails to establish, or closes for any reason other than `BINDING_ENDED` (which already settles), re-read the newest page as a catch-up: `settle(true)`, so the page's `working` and `ended` decide.
  - Do this in one place, for example the `onClose` handler, so the send path, the load path and transport drops are all covered.
  - Do not resend, and do not add a retry loop or timer.
  - The default send path (`defaultSend`: reopen → connect → `sendInput`) already turns a connect failure into the send's error box. Keep that: there the message was not sent.
- **Unit coverage:** add controller-level tests to `tests/application-agent-conversations.test.mjs`. Its current cases cover the model only (`AgentChatModel`); none drives `mountAgentChat`'s connect and close lifecycle. Use a fake `agent`:
  - `readConversation` first returns working, then returns `USER_MESSAGE` + `TURN_FAILURE` with `ended: true, working: false`.
  - `connect` returns a connection whose `ready` rejects and whose `onClose` fires `ESTABLISHMENT_FAILED`.
  - Assert: after a custom `send`, the panel shows the failure line, Working is off, and `send` was called once. Add the same check for a close after READY with `TRANSPORT_FAILED`.
- **Real-node proof:** Lead Radar UI-789-02 (durable, red now) and the original UI-789-01 five-error round.
- **Classification:** `Local Fix`, owned by implementation. No requirement or design change: DS-F4 already states the intended behavior, and the fix is that rule applied to the one path that skipped it.

### Origin

- **Implementation defect, present since the panel was written** (`cf6643c5eb`, IR-001). `git log -L` shows the lines unchanged since.
- **Review gap (mine):**
  - CRR-001, CRR-002 and CRR-004 traced the panel's live path (READY → catch-up, turn ends → settle, `BINDING_ENDED`). None traced the custom-send path when the attach is refused.
  - The swallowed `connect()` rejection directly after `model.working = true`, against DS-F4's "events missed before connecting never leave the chat wrong", was detectable from source.
  - It has the same shape as CR-004 (start before watch): a turn that ends before its observer is attached. That ordering rule should have been applied to every path that attaches after starting a turn.
- **Not a test, environment or model problem.** The node behaves as designed (an ended binding refuses attach with `TARGET_NOT_AVAILABLE`), and the history is correct (5 `TURN_FAILURE`s, `ended=true`).
- **Not FU-009.** That is standalone failure-card feedback.
- **Test-only DR-003 failures:** the other DR-003 failures were test-only (wrong Stop button, deleted ID, a loose name). API/E2E fixed them in `2bab84a`, and they are not part of this classification.

### Score rationale affected

Category 1 (runtime correctness) drops 10 → 7 for CR-010. The other categories are as CRR-008 (category 8 = 9.5 for CR-009, Low, Lead Radar). The fix brings category 1 back once it is verified.

### Routing and release note

- Recommended recipient: `/implementation_engineer` (implementation-owned `Local Fix`). After the fix: source review, then API/E2E (UI-789-01 and UI-789-02 on Lead Radar), then this test-code review.
- **Release consequence (for implementation, then delivery):**
  - SDK 0.4.0 is published with this defect. The fix ships as a new SDK patch release (for example 0.4.1); 0.4.0 is not overwritten and no release is reversed.
  - Lead Radar must depend on the fixed SDK before its v1.2.0 tag. Its source does not change.
  - The panel's public API and contract 7 do not change, so no compatibility change follows beyond the new version row that RELEASE.md asks for.
  - Lead Radar stays held until then.

## Implementation Review Round 7 (CRR-008, superseded by CRR-010): IR-005, the DR-001 folder-cycle repair

Result: **Pass**. No new finding. CR-009 (Low, category 8, Lead Radar, unchanged at `01b4d07`) stays open. Category 8 scores 9.5; every other category scores 10. Overall 10.0 (9.95).

### What changed (`4718ef655c`, 8 files, +24/−20)

- **Repair 1 (frontend SDK):** `src/agent-chat.ts` moved to `src/agent-chat/index.ts`.
  - Its imports now point at the siblings `./agent-chat.js` and `./agent-chat-model.js`.
  - `exports["./agent-chat"]` points at `dist/agent-chat/index.js` and its `.d.ts`, so the public subpath is unchanged.
  - The type test imports `../dist/agent-chat/index.js`.
  - `git grep` at HEAD finds no root `src/*.ts` importing `agent-chat/`, and no reference to `src/agent-chat.ts` or `dist/agent-chat.js` outside the ticket folder.
- **Repair 2 (server):**
  - `ApplicationAgentConversationHistory` (the same two methods, returning run-history's `HistoryRead`) is declared in `application-agent-communication/domain/application-agent-conversation-history.ts`, beside the existing `application-agent-communication-models.ts`.
  - `ApplicationExecutionHistory` and the scope contracts' `history-window` import are removed. No alias is left; `git grep ApplicationExecutionHistory` over the repo finds nothing.
  - The scope's `history` still delegates to `access.runViews.agentViews/teamMemberViews.getHistory` (AFB-004 unchanged). The service and the composition input take the new type.
  - `application-agent-communication` imports nothing from `application-platform` (`git grep` at HEAD).

### Checks against the design (SR-013) and the categories

- **Category 1:** type and file moves only. The runtime path of the conversation read and the panel's code are unchanged, which IMP-34 (258/258, including the conversation service and the page routes) and IMP-38 (Lead Radar builds and resolves the subpath from the packed tarball) confirm.
- **Categories 4 and 7:** the port now lives with its asker, as DESIGN Case 45 and the design's dependency table say. The implementer imports it in the platform → communication direction the composition already had.
- **Category 9:** the old type is removed with no shim.
- **Category 5 (dependency graph):** I used the project checker's output for `4718ef655c` (`ir005-module-cycles.log`; `--ticket` and strict, base and target `ef4ec629c4`). I did not rerun it: the machine load was 135, and `8df182beca` changes docs only.
  - New reciprocal folder pairs: 0. The four DR-001 pairs are gone; IMP-31 reproduced them first.
  - The frontend SDK keeps its one pre-existing pair (`2/2/1 -> 3/3/1`).
  - The new folder edges are the planned ones: `application-agent-communication/domain → run-history/projection` (the port's types, DS-F3), and `application-platform/{execution,runtime} → application-agent-communication/domain` (the design's direction).
  - The edges `application-platform/execution → run-history/projection` and `application-agent-communication/services → application-platform/execution` are gone.

### Candidate C-R7-1: group membership differs from the design's table (Reject as a finding; follow-up FU-011)

- **What differs:** the design's DR-001 table says the folder group membership stays 77 / 240 / 273. It is 77 / 241 / 274, because `application-agent-communication/domain`, which was in no group, joins at depths 2 and 3.
- **The cycle:** `communication/domain → run-history/projection → agent-execution/domain → agent-execution/backends → application-agent-tools/services → application-orchestration/services → application-platform/execution → communication/domain`.
  - I checked at `ef4ec629c4` that the five middle edges already exist on the base. Each named import is present: `history-run-events.ts`, `agent-run-context.ts`, `application-agent-tool-composer.ts`, `application-agent-tool-gateway.ts`, `application-agent-target-authorization-service.ts`.
  - The two edges this ticket adds are both planned ones with the right owner: run-history owns the window types, and the platform implements the port.
- **Decision:** no reciprocal pair, and the strict check exits 0. The project rule (Case 45: longer cycles closed by edges that already existed go to a follow-up) applies, and moving the port to `services/` would only hide the new member. So this is a follow-up, FU-011, bundled with FU-010, with no score deduction.
- **Design doc:** the design table's "membership unchanged" sentence is now inaccurate. That is a design-doc correction for the Solution Designer or delivery's doc sync, not code.

### Delivery's merge `22179edc85` (context)

`origin/personal` `ef4ec629c4` (autobyteus-98: the module-cycle checker, TESTING.md, three one-line type imports). It touches none of this ticket's changed files (`git diff --name-only` intersection is empty). It is delivery's integration, and delivery reruns strict mode on the integrated commit.

### Checks reused

- IMP-31..IMP-39 as recorded:
  - SDK 15/14/43 with the type tests
  - server typecheck 860 = baseline
  - server 258/258
  - devkit 116/116
  - verify-packed
  - Lead Radar on the packed tarballs: typecheck, 256 tests, build
  - web typecheck 85 = baseline, licensing, hygiene
- Nothing was rerun: the code these checks exercise has not changed since. The handoff records machine loads of 55–138 during the runs ("per the founder's word"). I note it here without making it a finding.

### For API/E2E

Rerun only where the files meet, as the design says:
- the panel's entry import (the subpath from the packed SDK in Lead Radar's page)
- the conversation read (CONV cases that read history)

## Implementation Review Round 6 (CRR-006, superseded by CRR-008): IR-004

Result: **Pass** with one `Low` (CR-009, category 8). Category 8 scores 9.5; every other category scores 10.

### CR-008 (resolved)

Lead Radar `6d7e094`:
- `agent.md:55` now reads "This ends the first search: write nothing more in this turn. When the user writes to you in the chat later, that is new work: use the tools as "The chat" below describes."
- The first `submit_drafts` reply is now `${n} drafts saved. ${FIRST_SEARCH_COMPLETE}` ("The first search is complete: end this turn now and write nothing more in it. When the user writes in the chat later, use the tools as the chat asks.").
- `tests/agent-instructions.test.ts` checks that neither text contains the old stop phrases and pins the new wording; `search-result-service.test.ts` asserts the exact reply.
- No other behavior changed: `searches.complete`, "N drafts added." and the refusals are untouched (diff checked).
- The live proof is API-10n on native, which API/E2E reruns.

### CR-009 — The new constant separates `eligibleResults` from its doc comment (Low, category 8)

`search-result-service.ts:23-35`: `FIRST_SEARCH_COMPLETE` and its comment were inserted between the existing doc comment of `eligibleResults` ("The recorded `posts` results a lead may come from …") and the function. That comment now sits on top of the constant's own comment, so editors and readers attach it to the wrong declaration. Required action: move the constant (with its comment) above that doc comment, or below `eligibleResults`. Local readability only; it does not block the pass.

### Base merge `9615304e19` (autobyteus-810, SR-012)

- Conflict resolutions (`git show --cc`):
  - `application-client.ts` keeps 810's `ApplicationBackendClient<D>` / `ApplicationClient<D>` and adds `readConversation`, `reopen` and `interrupt` to the `agentCommunication` type and to the object. Their behavior is unchanged: the same `conversations()` guard.
  - `index.ts` keeps both export lists.
  - `package.json` takes 810's build filter and keeps this ticket's conversation test file.
  - The devkit test change is a comment only.
- Meeting-point edits:
  - `typed-backend-calls.type-test.ts` mounts the chat with a typed client and types the three conversation calls.
  - The `starter-0.2.0` fixture and the worker stack-report fixture declare frontend contract "7". I checked this cross-ticket decision. It follows this ticket's approved clean cut (contract 6→7), and SR-012 restates it ("the frontend SDK contract stays 7; 810 left it at 6"). The merged tree has no remaining "6" declaration: the devkit template declares "7", and the validators use `APPLICATION_FRONTEND_SDK_CONTRACT_VERSION`. Consequence for the release notes: a project made with the 0.2.0/0.3.0 starter must declare contract "7" when it moves to this SDK. 810's AC-008 test name still says "unchanged", with an in-test comment naming the one-line difference (not a finding).
- Rerun plan against the four places the sides meet:
  1. Whole-tree checks: server typecheck 860 and web 85, both equal to baseline; SDK builds and type tests; verify-packed.
  2. Hand-resolved files: SDK 43/43 including type tests; devkit 116/116.
  3. This ticket's tests whose code the base changed (810 changed `build-application-platform-runtime.ts`, `create-application-orchestration-services.ts`, the worker supervisor/entry and launcher, and the SDK types): server application units, app-data migrations and architecture tests 1474/1474 (IMP-30); application-backend integration and boundaries 68/68; Lead Radar on the merged SDK 256 and validate (IMP-29); the three apps.
  4. Incoming 810 tests on code this ticket changed: the typed-backend type test, devkit (starter 0.2.0), worker stack report, framework boundaries.
  Covered. The standalone host and 810's typed examples and starter against this SDK are API/E2E's overlap cases (SR-012).
- Recorded deviation (SDK 0.4.0 and the compatibility row deferred to RELEASE.md Steps 1-2): the reason holds. `pnpm application-sdk:version` sets the versions, the starter ranges and the devkit minimum together, and the row's minimum, "this ticket's release", does not exist yet. A bump by hand would pin the devkit minimum to a node that cannot run contract 7. This is for delivery's release step; not a finding.

### Docs impact (for delivery)

Release notes: existing contract-6 projects must declare frontend contract "7" with SDK 0.4.0. The CRR-004 note on `application_communication_model.md` (the ERROR turn-end rule) still stands.

## Failure-Origin Review Round 5 (CRR-005, superseded by CRR-006): F-6

Scope: F-6 only, as requested. F-5 was withdrawn by the founder's decision (DEC-019/SR-011, model adherence, not an app issue). F-1..F-4 were rechecked as resolved by API/E2E. No other case is reviewed here.

- Failing case: API-10n (UC-007, UC-012; AC-003, AC-007). Native runtime, real `gpt-5.4-mini`, controlled Tavily. A finished search with four drafts, then two chat messages: "Reorder my list with the oldest dated post first and undated posts last." and "Rewrite the first reply draft shorter, at most two sentences."
- Command: `RUN_LIVE_PROVIDER_TESTS=1 AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault node evidence/api-e2e/scripts/api-10n-real-model.mjs --reverse` (also `--question`), from the AutoByteus API/E2E worktree on a built server and the 1.2.0 package.
- Expected: `rank_leads` with the asked order, and `rewrite_drafts` with a shorter draft. Observed: both messages are accepted and present at inference. The model answers with 0 characters, no function call and `finish: stop`, both times. The leads, order and drafts are unchanged (`API-10n-reverse.log:88-109, 161-165`). A plain question got a 422-character answer (`API-10n-question.log`); requests that needed tools stayed silent.

### CR-008 — The first search's "stop" instructions are still in force in the chat (F-6)

- Severity `High`, category 1. Protects UC-007 / AC-007 (another order) and UC-012 / AC-003 (rewrite drafts) on a supported runtime and model (the native runtime with a real model; the slot's model is user-configurable).
- Problem: two texts from 1.1.0, written when a search had no chat, tell the agent never to act again after the first search:
  - Lead Radar `src/backend/services/search-result-service.ts:217` (`submitDrafts`, first call): the tool reply "`… drafts saved. The search is complete; do not call any more tools.`". It stays in the run's context for the whole conversation; it is the tool result shown in every chat request (`API-10n-reverse.log:89, 99`).
  - `src/agents/lead-radar/agent.md:55` (step 5): "This ends the search; write nothing after it."
  This ticket added the chat section (`agent.md:57-67`), which asks for `rank_leads`, `rewrite_drafts` and `submit_drafts` after the first search. Both stop texts were kept unchanged (both are at `bbf2ced`: `search-result-service.ts:186`, `agent.md:46`). The agent's instructions now contradict each other, and the native model follows the stop: it ends each chat turn with nothing.
- Evidence for the cause: the engineer replayed the same captured requests outside the app (`API-10n-reverse.log:170-175`). Unchanged, the model stops silently. With only the two stop clauses limited to the first search's turn, it calls `search_tools` / `call_tool`. This isolates the two texts as the cause; it is diagnostic, not proof of a product fix. Codex passed the same chat with the same text (`API-10-live-codex-chat-r2.log`), so it is a contradiction that one model resolves and another does not, not a stream or framework defect. Nothing in the evidence shows the stream dropping generated events.
- Origin: implementation defect in this ticket's change. The design's file mapping gives `agent.md` "chat behaviour" to implementation, and the stop texts are agent-facing wording, not app behavior. Review gap: yes. CRR-001 read `agent.md:30-80`, including line 55, for the tool calls (CR-001) and did not see that the kept stop clause contradicts the new chat section.
- Required action (implementation, Lead Radar):
  1. Limit both texts to the first search's turn, without changing what the app does. The `submitDrafts` first-call reply should say the first search is complete and the agent should end this turn. `agent.md` step 5 should say this ends the first search, so the agent writes nothing more in this turn. Both must make clear that chat messages that come later may use the tools as "The chat" says.
  2. Add a check to `tests/agent-instructions.test.ts` that no instruction or tool reply forbids tools after the first search (pin the new wording).
  3. Leave every other behavior alone: `searches.complete`, the "N drafts added." reply in the chat, and the refusal texts.
- Scope: this ticket (AC-003, AC-007 in scope). No requirement or design change.
- Classification: `Local Fix`, implementation-owned. Then source review (targeted delta) and the API-10n rerun on native, plus the Codex chat case to show nothing regressed.

### Score rationale affected

CRR-004's category 1 drops from 10 to 7 (CR-008 open). The other categories are unchanged. There is no new scorecard for a failure-origin round.

## Implementation Review Round 4 (CRR-004, superseded by CRR-005)

Result: **Pass**. Score 10 in every category; no open findings.

### Prior findings

| Finding | Status | Verification |
| --- | --- | --- |
| CR-003 cursor turn ID | Resolved | `application-agent-conversation-mapper.ts` `toCursor` unwraps with `turnIdOfReplayTurnGroup`, and returns `null` when the first rows have no turn. Tests use real group IDs and page newest → earlier → first through the real `readHistoryByTurns` |
| CR-004 launch order | Resolved | Lead Radar `search-launch-service.ts`: in `runInSearchQueue`, `startAgent` (no input) → `watchSearchRun` → `sendInput`. A refused send calls `failLaunch`, then `terminate`, then unwatches; a failed watch returns before sending (the queued `followFailed` fails the search and ends the run) |
| CR-005 restored instructions | Resolved as designed (DEC-017) | `working-context-snapshot-bootstrapper.ts:48-50` calls `MemoryManager.replaceWorkingContextSystemMessage(systemPrompt)` before the tool-protocol repair, the validation and `persistWorkingContextSnapshot`. The controller replaces the leading system message's content (keeping its provenance) or puts one first. An empty prompt keeps the stored message. Live AC-011 stays with API/E2E |
| CR-006 failed-turn ERROR | Resolved as designed (SR-008/SR-009, AR-009) | The projector maps `TURN_FAILED` → `ERROR` (agent via `readTurnFailedPayload`, team via the new `TeamAgentEvent` variant); the raw `ERROR` case is removed. `ApplicationAgentTurnEndFilter` (per subscription, keyed by producer run) drops native's trailing completed/interrupted end of the failed turn (or of an end with no turn ID) until the next `TURN_STARTED`, and drops a repeated failure of a reported turn (last 32). The mapper reads the turn ID from `turn_id` or `turnId` (runtimes use both). The panel model returns `turn_ended` on `ERROR`. Lead Radar's monitor maps each of the three ends to one `turnEnded`, with no pairing state |

### Traced paths and lifecycle

- The rule table changes: `onRunEnded` for `failed` runs `shutDownIfIdle` after its writes and unwatches only on `shutDown: true`; `onTurnEnded` retries later. `terminateBinding` and `recoverOnStart` now cover FAILED bindings, and the host's `endBinding` accepts FAILED (it refuses only TERMINATED and ORPHANED).
- Deadlock fix (handoff deviation 15): `watchSearchRun` returns a boolean and queues `followFailed` with `void forward(...)`, because launch and chat both call it inside the search queue that the signal also uses. I checked for a further lock: the worker drains stream events in a per-subscription queue (`application-agent-stream-observer-registry.ts` `enqueue`/`drain`), so a turn end blocked on the search queue does not hold up the `sendInput` reply. No agent tool handler uses the search queue (`git grep runInSearchQueue`: chat, launch and lifecycle only), so a running turn's tools never wait on launch. `sendInput` returns once the run accepts the input (`application-execution-scope.ts` `postAgentInput`), so launch holds the queue briefly; a Stop during it waits only that long.
- Test expectations moved by IR-003 (snapshot v5, team admission, app WS integration) now assert the new contract more strictly: the WS test checks the delivered sequence `["TEXT_DELTA", "ERROR"]` and that the raw provider secret is absent. None was weakened.

### Structural checks (delta)

- Dependency graph (madge, `10ee21e974` vs `42c2c678ee`, server): new edges are `conversation-mapper → run-history/projection/historical-replay-event-identity`, `stream-event-projector → agent-execution/domain/turn-failure-payload` (replacing `→ agent-run-error-evidence`), and `stream-subscription → turn-end-filter`. There is no new folder edge, and file SCC sizes are unchanged ([6, 10, 400]).
- Sizes (effective lines): `memory-manager.ts` 481 → 486, `stream-subscription.ts` 258 → 260, new `turn-end-filter.ts` 34, Lead Radar `search-launch-service.ts` 80 → 92. All under the limits.
- Unused code: Lead Radar `tsc --noUnusedLocals --noUnusedParameters` gives 0 errors; the removed `isDiagnostic` and `requiredErrorMessage` have no remaining callers. (Non-finding: `replaceWorkingContextSystemMessage` returns a boolean that the bootstrapper does not read.)
- Ownership: the one-end-per-turn rule has one owner, the subscription's filter; the projector only maps events; the panel and Lead Radar consume ends without de-duplicating them. Restore stays in `autobyteus-ts` memory, where the design placed it.
- Checks recorded (IMP-15..IMP-21): server unit 10,641 passed after 2 recorded fixes; integration rerun after 1 fix; typechecks; `autobyteus-ts` restore 424; SDK 43; Lead Radar 254 passed, build and validate.

### Docs impact (for delivery)

`custom-application-development.md` and `autobyteus-ts/docs/agent_memory_design.md` are updated. `autobyteus-server-ts/docs/modules/application_communication_model.md` (lines 45-52) still describes the stream's `ERROR` only as a redacted message. It should also say that `ERROR` is the failed turn's end, projected from `TURN_FAILED` once per turn, and describe the subscription's one-end rule. This is a documentation sync item, not a code finding.

### Residual risks for API/E2E

- Known Risk 6 (suggestion 1, not done): the newest-page read does not await the memory recorder's `whenPersisted`, so a read right after a turn end might miss its last rows until the next settle.
- Codex honouring `baseInstructions` on `thread/resume` (AC-011 on Codex live), the Codex failed-turn case, Claude Known Risk 1, and the round-1 cases that were not run.

## Failure-Origin Review (CRR-003, superseded by CRR-004)

Each failing scenario still represents approved behavior. Each was checked against its supported scenario and traced in the production code at `c7bb93bcc9` (AutoByteus) and `7f027b8` (Lead Radar).

| Failure | Finding | Origin | Classification | Owner |
| --- | --- | --- | --- | --- |
| F-2 earlier pages always expire | CR-003 | Implementation defect; earlier review gap | `Local Fix` | implementation |
| F-1 first turn ends before the watch | CR-004 | Lead Radar launch order (unchanged since 1.1.0) on a path this ticket makes the only way to free the run; partial review gap | `Local Fix` | implementation |
| F-3 restored 1.1.0 run keeps its 1.1.0 system prompt | CR-005 | Runtime-only behavior; the design's escalation trigger (design-spec lines 72, 1023) fired | `Design Impact` | Solution Designer |
| F-4 no ERROR on the app stream for a failed turn | CR-006 | Design premise contradicted (design-spec line 94): runtimes report a failed turn as `TURN_FAILED`, which the app projector does not map | `Design Impact` | Solution Designer |

### CR-003 — The conversation cursor carries a turn group ID where the history window expects a turn ID (F-2)

- Severity `High`, category 1. Protects UC-002 / AC-014 and AC-005 ("earlier messages"); scenario: the user scrolls up and loads earlier messages (Supported Normal).
- Path: `ApplicationAgentConversationMapper.toCursor` (`application-agent-conversation-mapper.ts:36-40`) puts `read.replay[…].turnGroupId` (`turn:v1:<len>:<turnId>`, built by `buildReplayTurnGroupId`) into `beforeTurnId`. `history-window.ts:93-95` treats `beforeTurnId` as a raw turn ID and wraps it again (`buildReplayTurnGroupId(turnId, "")`), so the anchor never matches and every `?before=` read throws `HistoryCursorExpiredError` → 409 `HISTORY_PAGE_EXPIRED`. The desktop's GraphQL page passes the raw turn ID (`agent-run-history-page.ts:37-41`).
- Required action: unwrap with the existing `turnIdOfReplayTurnGroup` (`historical-replay-event-identity.ts:30-35`) when building the cursor. If the first event is ungrouped, return `null` rather than a cursor that cannot work. Make the mapper unit test use a real `buildReplayTurnGroupId` value instead of `"t1"`, and add a read → earlier-page test through the real `history-window`.
- Review gap: yes. CRR-001 read the mapper but did not follow `beforeTurnId` into `history-window.ts:93-95`, where the mismatch is visible in the source.

### CR-004 — Lead Radar starts the first turn before it watches the run (F-1)

- Severity `High`, category 1. Protects UC-001/UC-013 run-end rules, AC-008, AC-012, AC-015. Scenario: a search whose first turn ends quickly. Examples are the agent giving up at once (`report_search_failure`), or answering with text and no tool. Both are real model behavior (Supported Explicit Edge).
- Path: `search-launch-service.ts` calls `startAgent({ …, initialInput })` and then `watchSearchRun`. The host's `startAgent` returns only after `postAgentInput` resolves (`application-orchestration-host-service.ts:171-183`, unchanged in this branch). The worker log shows the first turn's tool call and result before `subscribeEventStream` (`API-17-worker-log-excerpt.txt`, lines 11-16). The turn end is therefore never seen. `onTurnEnded` / `shutDownIfIdle` never run, and the search stays `running` with its binding ATTACHED. In the probe, the text reply was still `running` after 44 s.
- Origin: the order is unchanged since 1.1.0, where the turn end also freed the run (`endRun`). In this ticket, the watched turn end becomes the only thing that ends work and frees an idle run. The design's own rule for chat (design-spec line 974: "sendInput → watch misses the first turn's end") applies equally to launch. The design's launch spine (line 495) kept the old order. API-80-02 passed in 854 ms when autobyteus-80 was delivered (`tickets/done/application-runs-delete-and-status-80/evidence/API-80-01-07-search-deletion.txt:12`), so the timing that exposes the race is newer or depends on the environment. Either way the failure blocks in-scope ACs, so it belongs to this ticket (ticket-scope).
- Required action: start the run without `initialInput`, then `watchSearchRun`, then `sendInput(launch message)`. Keep the existing "the binding decides" handling when `startAgent` throws. A refused first `sendInput` fails the search as a launch failure and frees the run. Add a test with a first turn that ends at once. The Solution Designer should update the launch spine at design-spec line 495 to match.
- Review gap: partial. The rule at design line 974 was available, and CRR-001 did not apply it to the launch path.

### CR-005 — A reopened 1.1.0 run keeps its 1.1.0 instructions (F-3)

- Protects UC-011 / AC-011 ("follows the 1.2.0 instructions"). Evidence: `API-09-upgrade-from-1.1.0.log:19`: "the reopened run's system prompt is the one 1.1.0 sent: true | holds 1.2.0's "**Another order**": false". The tools are refreshed: `rank_leads` resolves and re-ranks.
- Origin: runtime restore behavior, which design-spec lines 72 and 1023 name as the escalation trigger. The options listed there are a fresh run seeded from the search's data, or a restore that refreshes the app's agent definition. Source review could not detect this; the design gave it to validation.
- Classification: `Design Impact`, Solution Designer.

### CR-006 — A failed turn reaches the app stream without ERROR (F-4)

- Protects AC-014 (streaming) and AC-005's "runtime error: the reason in the chat" live path; the Lead Radar monitor's `errorMessage` (design rule table AR-003).
- Evidence: CONV-03 stream for the failed turn has only `TURN_STARTED`, `TURN_COMPLETED`. The binding goes FAILED with the message (RUN_FAILED), and the read's `TURN_FAILURE` holds it.
- Origin: design-spec line 94 says "A failed turn: ERROR, then TURN_FAILED, then the event that ends the turn". Its cited source (`agent-run-resource-manager.ts:95-97`) shows only that TURN_FAILED comes before the turn's end. All runtimes report the failure as `AgentRunEventType.TURN_FAILED` (`turn-failure-payload.ts`, `codex-turn-event-converter.ts:75`, `claude-session-output-events.ts:129-139`). `application-agent-stream-event-projector.ts:43-46` maps only `ERROR`, and it is unchanged since base. The approved contract (a failed turn sends ERROR) therefore rests on a false premise.
- What the design must decide: the app's ERROR for a failed turn, i.e. map `TURN_FAILED` (and avoid a duplicate where a runtime also sends ERROR), or rely on the settle re-read's `TURN_FAILURE`. Lead Radar's `failureOfTurn` must also not read a failed turn as "incomplete" when the turn end is handled before RUN_FAILED.
- Source review did not check the cited premise against its source. The defect is in the design, not the code.
- Classification: `Design Impact`, Solution Designer.

### Score rationale affected

CRR-002 scored category 1 (Runtime Correctness) 10. With CR-003 and CR-004 open, category 1 is 7; the other categories are unchanged. CR-005 and CR-006 are design findings and do not change the code score. No new scorecard is written for a failure-origin round.

### Also reported, not failures

- FU-005 (AppleDouble `._` entries in the macOS release file; RELEASE.md's check hides them) was recorded by API/E2E as urgent for this ticket's release. It is the Solution Designer's to send on.
- A FAILED binding reads `ended: true` and never `working`. This matches the design's definition of `ended`; not a finding.

### Routing

Mixed owners. Design Impact (CR-005, CR-006) goes to the Solution Designer. The package also includes the two bounded implementation Local Fixes (CR-003, CR-004), so one implementation round can carry the design revision and both fixes. Then source review and API/E2E run again.

Code reviewed:

- AutoByteus worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar`, branch `codex/autobyteus-789-lead-radar-chat-order-phone`, `a8d348cd22..c7bb93bcc9` (5fa686b52f adds ticket docs only).
- Lead Radar worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-app`, branch `codex/autobyteus-789-chat-order-phone`, `bbf2ced..8ae4532` (round 1) and `8ae4532..7f027b8` (round 2, IR-002).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none; the classification holds (framework contract 7, binding lifecycle, two repositories).

## Review Scope

- Changed implementation and behavior reviewed: framework contract 7 (tool events, conversation read, `reopen`, `shutDownIfIdle`, page `interrupt`), binding operation queue and continuation service, run access and history port, page and standalone conversation routes, worker protocol and error codes; frontend SDK conversation client and `agent-chat` panel; phone Configure / New run / Run settings rows and `useModelConfigEditing`; Lead Radar chat, order, dates, run-end rules, migration 002, Tavily `timeRange` and `publishedDate`, page notes and chat panel.
- Files / areas reviewed: every changed source file in both ranges, with tests read where they confirm a traced path; changed docs (`GLOSSARY.md`, `docs/custom-application-development.md`, server module docs, SDK READMEs, Lead Radar `DESIGN.md`/`README.md`).
- Explicit exclusions: none in the changed source. Live/real-node behavior is API/E2E's (handoff "Left to API/E2E").

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes (SR-005).
- Design spec's use cases and production paths verified against the implementation: Yes, by tracing each DS spine in the code (below).
- Design review report and round confirmed: ARCH-REV-002 round 2, Pass.
- Behavior-basis status: `Confirmed`. The paths CR-001 broke are restored in round 2.
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001..UC-006 (chat panel, conversation read, send, Stop, tool steps) | Confirmed | `application-agent-conversation-service.ts` / `-mapper.ts` (entries, cursor, RUNNING only on the newest working turn), `application-page-agent-conversations.ts` (GET / reopen / interrupt, 409 mapping), host `interruptRun`, SDK `agent-chat.ts` (load → connect → `defaultSend` = reopen → connect → sendInput), `agent-chat-model.ts`, `agent-chat-view.ts`; Lead Radar `search-chat-service.ts` in the per-search queue | — |
| UC-007, UC-012 (more leads, another order, rewrite drafts by chat) | Confirmed (CR-001 resolved in `7f027b8`) | `search-result-service.ts` `rankLeads`, `rewriteDrafts`, `submitLeads` add semantics; handlers `rank-leads.ts`, `rewrite-drafts.ts`; manifest declares both; `agent-config.json` now selects both | — |
| UC-008..UC-010 (dates, ages, continuity after close/reload/restart) | Confirmed | `tavily-client.ts` `include_published_date` / `toPublishedDate`; `post-age.ts`; continuation `reopen` (restore → `attachBinding({awaitInitialAttached:true})`); `recoverOnStart` | — |
| UC-011 (1.1.0 search chat) | Confirmed (CR-001 resolved in `7f027b8`) | reopen of TERMINATED binding; `requestOfLaunchMessage` reads the 1.1.0 prefix; restore re-resolves tool exposure from the current definition (`resolveRuntimeAgentToolExposure`), so the new tools reach a reopened 1.1.0 run now that the definition selects them | — |
| UC-013..UC-014 (idle shutdown, run-end table) | Confirmed | `application-run-binding-continuation-service.ts` (prepare → detach → finish → transition; cancel + reattach; owner Stop when finish fails), `RootTeamRun.tryPrepareShutdownIfQuiet`; Lead Radar `search-lifecycle-service.ts` `onTurnEnded` / `onRunEnded` (ignores `idle_shutdown` and stale non-failed ends of a re-ATTACHED binding) | — |
| UC-015..UC-017 (phone Configure / New run / Run settings) | Confirmed | `useModelConfigEditing.ts` (extraction of `ModelConfigSection.vue` logic), `MobileModelSettingRows.vue`, `MobileApplicationSettingRow.vue`, `MobileApplicationConfigure.vue` (save bar only when dirty or saving; refusal at the first changed setting), `MobileTextSheet.vue`, `MobileMultiChoiceSheet.vue` | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | UC-007, REQ-011, AC-007 | User | Lead Radar user | Ask the chat for another order ("newest first") | Lead Radar chat panel | Normal | chat send → `search-chat-service.send` → reopen/sendInput → agent turn → `rank_leads` tool call → `searchResultService.rankLeads` → `setOrder` → page reads new order | Leads shown in the asked order | requirements AC-007; `agent.md:62` | Supported Normal | Use |
| S-02 | UC-012, REQ-011, AC-003 | User | Lead Radar user | Ask to rewrite drafts | chat panel | Normal | same as S-01 → `rewrite_drafts` → `rewriteDrafts` (resets decision) | Drafts rewritten, waiting for decision | AC-003; `agent.md:63` | Supported Normal | Use |
| S-03 | UC-011, REQ-008, AC-011 | User | Lead Radar user after upgrade | Chat with a 1.1.0 search and ask for a re-rank | chat panel | Explicit Edge | reopen TERMINATED → restore resolves exposure from current definition → `rank_leads` | Re-rank works | AC-011 text names `rank_leads`, `rewrite_drafts` | Supported Explicit Edge | Use |
| S-04 | Page conversation routes, REQ-006 | Contract | Phone (paired device) | Phone opens an app page that uses the chat | page REST under `/rest/application-pages/` | Normal | `node-route-permissions.ts` default owner+phone for page routes | Phone can read and send | REQ-006; handoff deviation | Supported Normal | Use |
| S-05 | UC-014 run-end table | System | Lead Radar backend | A late `RUN_TERMINATED` of the previous run arrives after the user reopened | runtime events | Explicit Edge | `onRunEnded` ignores a non-failed end when the binding is ATTACHED again | Search keeps working | design run-end table; handoff deviation | Supported Explicit Edge | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Lead Finder agent's `toolNames` omit `rank_leads` and `rewrite_drafts` | S-01, S-02, S-03 | User asks for another order / rewrite | Framework exposes only the definition's `toolNames` (+ platform tools): `runtime-agent-tool-exposure.ts` `buildRuntimeAgentToolExposure`; `application-agent-tool-capability.ts` `resolveSelectedRoutes` iterates requested names only; docs `custom-application-development.md:316-318` "A declaration is also not a grant". The agent is told to call tools it does not have | `src/agents/lead-radar/agent-config.json:2-10` (unchanged by the branch); `agent.md:61-63`; `application.json` declares 9 tools | Promote → CR-001 (resolved round 2) | This ticket | Add the two names; add a check that keeps the manifest and the agent selection in step |
| C-02 | `TAVILY_TIME_RANGES` exported, read nowhere | Principle 17 | — | Dead constant in a touched file; `timeRange` is validated by the manifest enum | `src/backend/domain/lead-radar-model.ts:44`; `git grep -w TAVILY_TIME_RANGES` = definition only | Promote → CR-002 (resolved round 2) | This ticket | Remove it |
| C-03 | Page conversation routes allowed for owner and phone, design text says owner-only | S-04 | — | REQ-006 needs the phone to chat; only `/computers` page routes are owner-only | `node-route-permissions.ts` (unchanged), handoff deviation | Reject (deviation recorded, reason holds) | — | Design text is stale: docs note for Solution Designer |
| C-04 | Lead Radar ignores a stale non-failed `RUN_TERMINATED` after reopen | S-05 | — | Without it a late end would end chat work of the new run | `search-lifecycle-service.ts` `onRunEnded`; handoff deviation | Reject (supported, correct) | — | — |
| C-05 | `stopAsOwner` throwing after a failed finish skips the terminal transition | UC-013 | Runtime failure during finish and then Stop | Same as `endBinding`'s behavior when terminate throws; the error surfaces to the caller | continuation service | Reject (consistent with the existing owner) | — | — |
| C-06 | `requestOfLaunchMessage` reads the 1.1.0 `TARGET_PREFIX` | UC-011 | Reading stored 1.1.0 history | Needed to show the 1.1.0 search's request; a reader of stored data, not a dual write | `launch-message.ts:7-13` | Reject (required by UC-011) | — | — |
| C-07 | Server file-level cycle grows 397 → 400 files | Principle 11 | — | New files join through the design's planned edges: `process-run-supervisor`/`application-run-access` → run-view projection services (design rows 746-747, AFB-004), and the continuation service extracted from the host; no new folder-level edge or folder cycle | madge base/head (below) | Reject (planned edge into a pre-existing cycle; placing the construction in the supervisor gives the same membership) | — | — |
| C-08 | `createApplicationRunViews` constructs new projection-service instances instead of "the process's" | AFB-004 | — | Services are stateless readers over `memoryDir`; other compositions construct their own too | `application-run-access.ts:79-82`, `collaboration-composition.ts:374-379` | Reject | — | — |
| C-09 | Known Risk 1: Claude background-task case of `shutDownIfIdle` not validated | UC-013 | — | Lead Radar's agent runs Codex and selects no background tools | `agent-config.json` | Hold for API/E2E evidence (not a source finding) | — | Residual risk |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Round 2: `agent-config.json:2-12` selects all nine declared tools, so S-01..S-03 reach `rank_leads` / `rewrite_drafts` (CR-001 resolved). All other traced paths produce the approved outcome, refusals included (target errors → 409 with code; cursor expiry → `HISTORY_PAGE_EXPIRED`; `canWork` → `WORK_STOPPED`; Configure refusal at the first changed setting) | — |
| Behavior-defining supplemental artifacts | 1 | Pass | Render evidence matches the code (Stop shown when working and the box is empty; save bar only when dirty) | — |
| Data contract | 2 | Pass | Conversation page / entries / tool events as designed; tool `arguments` null over the size limit; Lead Radar `position`, `chat_work_since`, `request`, `publishedDate` passed to the agent but not stored | — |
| Persisted-data transition | 2 | Pass | Migration 002 (rename `target`→`request`, add `chat_work_since`) as designed; 1.1.0 launch-message reader is UC-011's stored-history reader (C-06) | — |
| Reusable owned structures | 2 | Pass | `useModelConfigEditing` extracted and used by `ModelConfigSection.vue` and the phone rows | — |
| Shared-structure tightness | 2 | Pass | `RunIdleShutdownPreparation` union; `ApplicationAgentConversationPage` one shape | — |
| Data-flow spine preserved | 3 | Pass | DS spines traced: page → route → contract → conversation service → host + scope history → mapper; continuation through host queue; Lead Radar send in per-search queue | — |
| Off-spine concerns | 3 | Pass | Notes (`change-notes.ts`) computed on the page; tool-call fields helper | — |
| Design health | 4 | Pass | Design's owners kept | — |
| Ownership boundaries | 4 | Pass | Binding status stays with the host/transition service; idle decision with run services (`prepareIdleShutdownAsOwner`); Lead Radar chat work with the search repository | — |
| Reuse | 4 | Pass | History via existing projection services and `history-window`; target authorization reused | — |
| Coordination ownership | 4 | Pass | One queue per binding (`ApplicationBindingOperationQueue`) for send/terminate/delete/stop/reopen/idle | — |
| Duplication | 4 | Pass | None found | — |
| Empty indirection | 4 | Pass | Continuation service owns real sequencing; queue owns ordering | — |
| Authoritative Boundary Rule | 4 | Pass | Conversation service uses host + scope port, not stores | — |
| Dependency graph | 5 | Pass | madge base/head, server: files 2339→2346, folder edges new at depth 1: `application-agent-communication → application-platform`, `→ run-history` (planned: scope history port, replay types, `history-window`); depth 2 also `api/rest → run-history/projection` (cursor error class for 409; `api → run-history` existed). Folder SCCs unchanged ([2, 76] depth 1; [2, 6, 205] depth 2). File SCC 397→400 (C-07). Frontend SDK: no cycles base or head | — |
| Visible dependencies | 5 | Pass | Continuation service and conversation service receive their dependencies in construction | — |
| Interface clarity | 6 | Pass | `reopen(bindingId)`, `shutDownIfIdle(bindingId)`, `interrupt(address)`, `readConversation(address, before)` each one subject | — |
| Separation / file responsibility | 7 | Pass | See size audit | — |
| File placement | 7 | Pass | Conversation read in `application-agent-communication/services`; continuation in `application-orchestration/services`; panel in its own SDK entry | — |
| Flat-vs-over-split | 7 | Pass | `agent-chat` split into controller / model / view / styles | — |
| Naming | 8 | Pass | `request` replaces `target` consistently (migration, model, launch); `working`, `ended` match the glossary entries added | — |
| Patch-on-patch | 9 | Pass | `shutDownIfQuiet` rewritten on `tryPrepareShutdownIfQuiet` rather than wrapped | — |
| Test scenarios | 11 | Pass | Continuation, queue, mapper, projector, SDK panel, Lead Radar lifecycle/result/migration tests read against the traced paths. Round 2: `tests/manifest.test.ts` "gives its agent every tool it declares" asserts the agent's `toolNames` equal the manifest's `agentTools` (it failed before the fix, per IR-002) | — |
| Test fixtures | 11 | Pass | — | — |
| No stale tests | 11 | Pass | Lead Radar gated E2E suites are stale and skipped; handoff hands them to API/E2E explicitly | — |
| API/E2E readiness | 11 | Pass | CR-001 resolved; IMP-14 (`evidence/implementation/lead-radar-checks-ir002.log`): typecheck, 249 passed / 28 skipped, build, `validate` "Package is valid", packed `agent-config.json` lists all nine tools | — |

## Source File Size And Structure Audit (If Applicable)

Effective lines = non-blank, non-comment lines.

| Source File | Base | Head | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/.../root-team-run.ts` | 430 | 432 | Pass | Small | Pass | Pass | — | — |
| `autobyteus-server-ts/.../process-run-supervisor.ts` | 481 | 481 | Pass | Small | Pass | Pass | — | — |
| `autobyteus-server-ts/.../application-orchestration-host-service.ts` | 437 | 426 | Pass | Shrinks (continuation extracted) | Pass | Pass | — | — |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts` | new | 384 raw | Pass | New view file, one owner | Pass | Pass | — | — |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` | new | 295 raw | Pass | New controller | Pass | Pass | — | — |
| Lead Radar `src/frontend/app.ts` | 202 | 269 | Pass | +67, chat mount and notes | Pass | Pass | — | — |
| Lead Radar `src/backend/services/search-result-service.ts` | 177 | 208 | Pass | Small | Pass | Pass | — | — |
| Other changed source files | — | ≤ 221 effective | Pass | — | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Contract 6→7 is a clean cut; the 1.1.0 launch-message reader serves UC-011 |
| No legacy old-behavior retention | Pass | `isUrlTarget`, `MAX_TARGET_LENGTH` removed |
| Dead code removed in touched files | Pass | CR-002 resolved: `TAVILY_TIME_RANGES` removed in `7f027b8`; `git grep -w TAVILY_TIME_RANGES 7f027b8` finds nothing |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why | Action |
| --- | --- | --- | --- | --- |
None open. (Round 1: `TAVILY_TIME_RANGES`, CR-002, removed in `7f027b8`.)

`tsc --noUnusedLocals --noUnusedParameters`: 0 errors in the server and in Lead Radar.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the branch.
- Why: new contract surfaces (conversation read, `reopen`, `shutDownIfIdle`, `interrupt`, `agent-chat`).
- Files: `GLOSSARY.md`, `docs/custom-application-development.md`, `autobyteus-server-ts/docs/modules/application_communication_model.md`, `application_orchestration.md`, SDK READMEs, Lead Radar `DESIGN.md`, `README.md`. Up to date with the code.
- For the Solution Designer (not a code finding): `design-spec.md` still says the page conversation routes are owner-only (C-03), and its file mapping does not list `src/agents/lead-radar/agent-config.json` (C-01). Lead Radar `DESIGN.md` now states the declaration-is-not-a-grant rule (round 2).

## Additional Material Premise Validation (When Required)

None new or reclassified.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — (CR-001 resolved) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — (CR-002 resolved) |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10 / 10 (round 2; categories 2-9 and 11 carried from CRR-001, unaffected by the delta). Pass bar met.

## Findings

No open findings. Round-1 findings, both resolved in round 2 (CRR-002):

### CR-001 — The Lead Finder agent cannot call `rank_leads` or `rewrite_drafts`

- Severity: `High`, category 1.
- Protects: UC-007 / AC-007 (another order), UC-012 / REQ-011 / AC-003 (rewrite drafts, more leads then rank), UC-011 / AC-011 (a 1.1.0 search "can call the new tools"). Candidate C-01.
- Problem: Lead Radar `src/agents/lead-radar/agent-config.json:2-10` selects `submit_profile, read_web_page, search_tavily, submit_leads, submit_companies, submit_drafts, report_search_failure`; the branch does not change it. The framework gives an agent only the tools its definition selects: `autobyteus-server-ts/src/agent-execution/shared/runtime-agent-tool-exposure.ts` (`buildRuntimeAgentToolExposure` builds `requestedToolNames` from the definition's `toolNames` plus collaboration and platform names) and `ApplicationAgentToolCapability.resolveSelectedRoutes` resolves only requested names; `docs/custom-application-development.md:316-318` says "A declaration is also not a grant". So `application.json`'s new declarations and handlers are unreachable, while `agent.md:61-63` instructs the agent to call them. A chat request for another order or for rewritten drafts fails at the first live run. The unit tests call the services directly, `tests/manifest.test.ts:20` only compares the manifest with the handlers, and `autobyteus-app validate` checks only that selected names exist, so no check run catches it.
- Required action: add `rank_leads` and `rewrite_drafts` to `agent-config.json` `toolNames`, and add a Lead Radar test that every declared agent tool the agent uses is in the agent's `toolNames` (or that the two sets are equal). Restore resolves exposure from the current definition (`resolveRuntimeAgentToolExposure` in each backend), so this also covers a reopened 1.1.0 run; API/E2E confirms AC-011 live.
- Classification: `Local Fix`, implementation-owned.
- Status: Resolved in Lead Radar `7f027b8` (both names added; manifest test asserts equality of the two lists).

### CR-002 — Dead constant `TAVILY_TIME_RANGES`

- Severity: `Low`, category 10.
- Protects: Principle 17 (no dead code in touched files). Candidate C-02.
- Problem: Lead Radar `src/backend/domain/lead-radar-model.ts:44` exports `TAVILY_TIME_RANGES`; nothing reads it (source or tests). `timeRange` is validated by the `search_tavily` input-schema enum in `application.json`.
- Required action: remove it (or use it where a reader needs it, e.g. a manifest test comparing it with the schema enum).
- Classification: `Local Fix`, implementation-owned.
- Status: Resolved in `7f027b8` (removed; the `TavilyTimeRange` type stays and is used).

## Follow-ups

- Follow-ups this review added: None.

## Classification

- None open (round 2 passes). Round 1: `Local Fix` (CR-001, CR-002), implementation-owned, resolved.

## Recommended Recipient

- API/E2E engineer (`/api_e2e_engineer`), per `get_handoff_rules`; informational pass note to `/implementation_engineer`.

## Residual Risks

- Known Risk 1 (Claude background-task case of `shutDownIfIdle`) is unvalidated; Lead Radar's agent runs Codex with no background tools, so its use cases are unaffected (C-09). API/E2E should note it.
- FU-004 (team restore refusal text) stays a follow-up; Lead Radar's binding is a single agent.
- Live behavior (real node, phone devices, 1.1.0 upgrade AC-011, Tavily dates) is API/E2E's; Lead Radar gated E2E suites are stale and need updating there.

## Latest Authoritative Result

CRR-011 (implementation review of IR-006, the CR-010 fix): **Pass**. CR-010 resolved; CR-009 (Low, category 8, Lead Radar) still open. Score: category 8 = 9.5, all others 10; overall 10.0 (9.95). Follow-up added: FU-014 (panel reconnect policy, Known Risk 8). Recommended recipient: `/api_e2e_engineer` (UI-789-02, the UI-789-01 five-error round, `api-07-dr003.sh`).

CRR-010 (failure-origin review of API-REV-005 F-7, DR-003, superseded): **Fail**, `Local Fix` owned by implementation (CR-010, High, category 1). The frontend SDK chat panel ignores a refused connect after an accepted custom send, so it stays Working and never reads the stored failure. Origin: an implementation defect since IR-001, and a review gap. Code score effect: category 1 = 7, category 8 = 9.5 (CR-009), the others 10. A new SDK patch release is needed (0.4.0 is published), and Lead Radar must depend on it before its v1.2.0 tag. Recommended recipient: `/implementation_engineer`.

CRR-008 (implementation review of IR-005, the SR-013 folder-cycle repair, superseded): **Pass**. No new finding. CR-009 (Low, category 8, Lead Radar) is still open. Score: category 8 = 9.5, all others 10; overall 10.0 (9.95). The new folder-group member is follow-up FU-011 (with FU-010), with no deduction. Recommended recipient: `/api_e2e_engineer`, to rerun where the files meet (the panel's subpath import, the conversation read).

CRR-006 (implementation review of IR-004, superseded): **Pass**. One `Low`: CR-009 (category 8, doc comment placement). Score: category 8 = 9.5, all others 10; overall 10.0 (9.95). CR-008 resolved; base merge `9615304e19` verified. Recommended recipient: `/api_e2e_engineer`.

CRR-005 (failure-origin review of API-REV-002 F-6, superseded): **Fail**, `Local Fix` (CR-008, implementation, Lead Radar). Origin: an implementation defect (two 1.1.0 stop texts kept, contradicting the new chat instructions); review gap. Code score effect: category 1 = 7 (CR-008). Recommended recipient: `/implementation_engineer`.

CRR-004 (implementation review of IR-003, superseded): **Pass**. Score 10/10 in every category; no open findings (CR-003, CR-004 resolved; CR-005, CR-006 resolved as designed in SR-008/SR-009). Recommended recipient: `/api_e2e_engineer`.

CRR-003 (failure-origin, superseded):

- Review Decision: `Fail` (API/E2E failure-origin review)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Failure Origin: CR-003 implementation defect (review gap); CR-004 Lead Radar launch order (partial review gap); CR-005 runtime restore behavior, design escalation trigger; CR-006 design premise contradicted
- Classification: `Design Impact` (CR-005, CR-006) with `Local Fix` (CR-003, CR-004) carried in the same package
- Recommended Recipient: `/solution_designer`
- Code score effect: category 1 = 7 (CR-003, CR-004); others as CRR-002

CRR-002 (implementation review, superseded):

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 / 10; every category 10.
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: Round 2 (targeted delta) verified CR-001 and CR-002 resolved in `7f027b8`. Apart from those, the framework, SDK, phone and Lead Radar changes follow the design; the 11 recorded deviations were checked and their reasons hold.
