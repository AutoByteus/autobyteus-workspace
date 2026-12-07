# Design Spec

## Basis

- Requirements: `requirements-doc.md` SR-001, Round A (`Approved`).
- Evidence: `investigation-notes.md`. Every item was verified present on `b835c56f5c`.
- Round B: SR-002. Round C: SR-003. Round D1: SR-004. Round D2 (677 FU-002) is designed in a later solution revision: data contract first, with a prototype, then architecture review.

## Round A: test code only

### Task Size And Architectural Risk

- `task_size`: **Small**. Three test files and possibly the load-limit helper. No product code.
- `architectural_risk`: **Low**. Tests only, with no contract, store or wire change.
- Route: **direct to implementation** (`get_handoff_rules`).

### Design

**A-1. `autobyteus-web/utils/highlighting/__tests__/languageDetector.spec.ts`**
- Give the `beforeAll` at line 37 its own hook timeout, long enough for a cold Monaco import under load. 654 measured about 10 s at load ~100, and it passed with 120 s.
- If the web specs already have a shared constant for load-bound imports, use it; otherwise use a named constant in the file.
- No global `hookTimeout` change.

**A-2. RC-50 (`remote-delegation-two-server.e2e.test.ts:2100`)**
- Compute the expected order from what the node returns per message (`createdAt`, then message id, the `participantMessageOrder` rule). Do not use the send order.
- Assert that the pages are that order: newest first, every message once, no duplicates across "Load more".
- Remove the "30 ms apart" assumption: drop the spacing or keep it only for realism, but never rely on it.
- Prove it by forcing ties.

**A-3. RC-12, RC-31, RC-35, RC-37**
- Classify each failure from 677's evidence (`tickets/done/message-sender-677/evidence/delivery/DEL-14-investigation/`, `README.md`) by cause, following TESTING.md's failure classification.
- Where the wait is load latency, give it the limit the helper owns. `tests/helpers/os-latency-under-load.ts` is the one owner of load-latency limits; add a named limit with its measured basis if none fits.
- RC-35's failure was a request built from an earlier step's undefined run id. Make RC-35 set up its own run, or assert its precondition with a clear message. Do not lengthen a wait for it.
- A wait that proves something does **not** happen keeps its short quiet window (the helper's own rule).

**A-4. `peer-runtime-switch-two-server.e2e.test.ts`**
- Replace each read of `activeRecords(runId)` taken right after a `receives` with a wait for the trace it asserts on: `until(() => …)` with the file's own helper and a bounded limit. This applies to line 349, and to 420→426 and 436→446 if they assert on traces the turn's end writes.
- Prove it with 677's reproduction: delay the scripted CLI's answer by 600 ms (`agy-failure-cli.mjs` line 316, an uncommitted edit, restored afterwards).

### Isolation

Every server these suites start is the suites' own, under `env -i` with an explicit allowlist. Never inherit `DATABASE_URL`, `ENABLE_*` or `*_API_KEY`, and refuse a data root under `~/.autobyteus` (the PM's rule after autobyteus-675, until autobyteus-623).

### Change Scope

- **Changed:**
  - `autobyteus-web/utils/highlighting/__tests__/languageDetector.spec.ts`;
  - `autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts`;
  - `autobyteus-server-ts/tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts`;
  - possibly `autobyteus-server-ts/tests/helpers/os-latency-under-load.ts`.
- **Not changed:** product code.
- **Follow-ups:** if a case turns out to be a product defect, stop and report it; do not paper over it with a wait.

## Round B: test code and test infrastructure (SR-002)

### Task Size And Architectural Risk

- `task_size`: **Medium**. Five e2e files and three live suites, plus the tracing of three causes.
- `architectural_risk`: **Low**. Tests and test setup only.
- Route: **direct** (`get_handoff_rules`). It starts after Round A is handed to API/E2E, in the same worktree.

### Design

**B-1. Five Org-root journeys (677 FU-003)**
1. **Trace first.** Run each failing case alone on a built server (`pnpm -C autobyteus-server-ts test:integration:prepare` or the folder's own build step).
   - For the two known causes, read the assertion's diff:
     - `project-change-feed` expects `delegatingRun.kind: "agent_org"`, while the product answers `{ kind: "agent", runId: <the manager's agent run> }`;
     - `owner-scoped-member-file-changes` expects the manager's run-id list to be `[]`, while the product lists `org-manager.png`.
   - For the other three, find the first divergence from the current model: `ad-hoc-task-delegation` "Timed out waiting for own ad-hoc Tasks deleted"; `collaboration-contract-stories` §5.3 "no member at /ceo_agent in []"; and EXC-E2E-003.
2. **Judge each against the Collaboration Model.** Since autobyteus-546 and the Task-agent own-run change, an Org member's own agent run is the delegating run, and file changes are read by run id.
   - Cite the section in the change and in the trace notes.
   - Follow how autobyteus-546 Round A brought the other Org-journey suites to the current model (`tickets/done/test-maintenance-546/`; `delegated-runs-own-runs-startup` DRO-1 and `delegated-team-lazy-member-activation`).
3. **Change the expectation, not the product.** If the model says the product is wrong, stop and report it to me.

**B-2. Live Claude suites on the test vault (654 FU-006)**
1. Follow TESTING.md § "Claude Code (`claude`)" exactly; the example is `tests/e2e/runtime/lost-session-renewal-live.e2e.test.ts`:
   - give each suite a throwaway `HOME` and `CLAUDE_CONFIG_DIR` under its own temporary directory;
   - set `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`;
   - call `initializeLiveServerVault()` in-process;
   - remove both directories in teardown.

   654's "Not logged in" came from initializing the vault without the api-key mode and the throwaway homes.
2. Fix the backend-factory suite's builder so it supplies what `autoByteus.nativeCommandProcessScope` now requires, the same way the production builder does. Do not add a test-only parameter to production code (DESIGN.md rule 11).
3. If two suites prove the same path, retiring one is allowed. Record what the kept suite covers and why the other went.
4. **Proof:** run them with `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault RUN_CLAUDE_E2E=1` (paid, small; use the catalog's haiku). Record the `~/.claude` before/after check: names and modification times only, never contents.

**B-3. An Org delete removes its unit runs' ad-hoc Tasks (SR-005, REQ-B3)**
- In `AgentOrgRunService.deleteStoredRun` (`src/agent-org-execution/services/agent-org-run-service.ts`), after the committed delete, call `deleteAdHocTasksDelegatedFrom(unit)` for each unit run in `result.unitRuns`, as well as for the Org root. This is the same loop that already calls `episodicCatalog.runDeleted(unit)`.
- Keep it best effort: it never throws and never fails the delete, as the existing call does.
- Classification note: this is one product line in an existing owner, with no new state, so the round stays Low risk.
- Specs: the units' ad-hoc Tasks are deleted; a Task of a run outside the Org stays; a cleanup failure does not fail the delete. The existing journey proves it end to end.

**B-4. §5.3 leaves the 461 model (SR-005, REQ-B4)**
- The 461 executable model (`tickets/done/delegated-copies-outlive-delegator-461/evidence/collaboration-model/`) is that ticket's evidence, written before CM-3. It is not a living artifact, so it is not revised here.
- §5.3 stops comparing the Org's states with `contract-states.json`.
- For each O0…O9 step, name the CM-3 Org journey that already proves its behavior (`org-follows-definition`, `org-container-package`, the projects Org-root journeys fixed in B-1, …). Where none does, assert that behavior directly in §5.3 against the product, with CM-3 citations.
- Then remove the model comparison for the Org steps, keeping the two direct reads already fixed. The S and U parts keep their model comparison.
- Record the mapping table in the trace notes.

### Isolation

The same rule as Round A. Live suites read keys only from the test vault; setups delete inherited `*_API_KEY`.

### Change Scope

- **Changed:**
  - the five files in `autobyteus-server-ts/tests/e2e/projects/`;
  - the three Claude live suites (`tests/integration/agent-execution/…`, `tests/integration/runtime-management/claude/client/…`);
  - their helpers, if needed;
  - `src/agent-org-execution/services/agent-org-run-service.ts` (B-3, one loop) and its spec.
- **Not changed:**
  - other product code;
  - the 461 model;
  - **project rule files** (TESTING.md, DESIGN.md, RELEASE.md and the like) without the founder's agreement. This is the PM's rule of 2026-12-01; record a lesson for them in the handoff instead.

## Round C: web (SR-003)

### Task Size And Architectural Risk

- `task_size`: **Small–Medium**. It touches one open path, one form and one probe case, with specs.
- `architectural_risk`: **Low**. It stays within existing owners, with no store, wire or data change.
- Route: **direct**. It follows Round B in the same worktree.
- **autobyteus-684 merged** (`d8df477ad6`, `agentOrgContextsStore.ts` plus specs and probes). Merge `origin/personal` before this round's handoff and check C-1 against it.
- **Before merging, check for overlap with autobyteus-684.** That ticket covers the Org view's live stream; C-1 touches the web's Team open path.

### Design

**C-1. A Team mounted by another caller (654 FU-007)**
- **Cause.** `openTeamRun` (`services/runOpen/teamRunOpenCoordinator.ts`) throws when the Team is already mounted (line 46) or became mounted while it loaded (line 61). The history sync mounts every active Team itself (`stores/runHistoryLoadActions.ts:379`, `selectRun: false`). A member tap's open that races it therefore fails, and the phone stays on the list.
- **Rule.** An open that finds the Team mounted by another caller **continues on the mounted Team**, exactly as if its caller had found it mounted at the start:
  - for a member: the mounted path `inspectTeamMember(teamRunId, agentRunId, { selectionIntent })`, which `workspaceNavigationService.ts:146` already uses;
  - for the Team only: select it.
- **Mechanics.**
  - `openTeamRun` signals "mounted by another caller" as a **typed outcome or error**, not a message string, in both places.
  - The selecting callers continue once on the mounted Team under the same selection intent: `openTeamMemberRunFromHistory` (`stores/runHistorySelectionActions.ts`), the Team-only branch of `openWorkspaceExecutionLink`, and `delegatedRunsStore.ts:103`.
  - The history sync (`selectRun: false`) keeps ignoring it.
  - Its own loaded hydration is discarded. The mounted context is the one owner.
- **Specs:** both race points; the member and Team-only cases; desktop and mobile selection modes; a superseded intent still returns `superseded`.

**C-2. The add-node form wraps by card width (654 FU-005)**
- `components/settings/nodes/AddNodePanel.vue:3` switches its grid at the viewport breakpoint `md:`. Make it a **container** layout, as `NodeRow.vue:170` already does (`@container (min-width: 48rem)` in scoped CSS, with the form as the container).
- Below the threshold, everything goes in one column: the inputs full width, then the switch and the button on one line.
- Choose the threshold so the zh-CN labels at Extra Large still fit, and record the measured width.
- **Screenshots** with synthetic node data, before and after: smallest window × the largest Display size × en and zh-CN, plus one wide window.

**C-3. The Projects Refresh error (654 FU-002)**
- **Decision DEC-C1:** a successful read of the Task list, from any trigger, clears the Refresh error. The list is current again, and the error would then be false. This is the product's behavior today (`ProjectTaskBoard.vue:16`, `list.error`). The time-based "auto-dismiss" never existed.
- **Cause of the probe failure (to confirm):** `PT-E2E-008` (`tests/e2e/projects-feature-probe.mjs:529`) removes its failing route right after the error shows. Under heavy load, a background re-read inside the 3.2 s window (a `/ws/projects` reconnect's `connected` frame, or the change feed) then succeeds and clears the error.
- **Fix the probe:**
  - keep the failing route through the persistence window;
  - count the `projectTasks(` reads in that window and record them (`obs`);
  - remove the route only before "Try again".
- Add a web spec: a background re-read's success clears `list.error`, and a background re-read's failure keeps it.
- If the count shows no background read in a failing window, stop and report: the cause is then something else.
- **SR-008, the result:** in 34 runs at load 166–335 there were 0 background reads in the window, so the original trigger is not reproduced. One mechanism was found instead: `read()` sets `error: null` when **any** read starts (`stores/projectTaskStore.ts:117`), so the banner disappears for the length of every read, failing ones included.
- **Product change (DEC-C1 made exact):**
  - a read no longer clears the error when it starts;
  - success sets `error: null`, and failure sets the new error;
  - during a "Try again", the Refresh button's pending state is the feedback, and the error stays until the outcome;
  - an initial load with no data keeps today's loading and failure states.
- **Specs:** the error stays while a read is in flight (red on the base); success clears it; failure keeps or replaces it.

**C-4. Root execution frames in the stop probes' capture (684 FU-01, SR-006)**
- Add `ROOT_EXECUTION_EVENT` to the `KEEP` pattern in `tests/e2e/fixtures/stop-generation-wire.mjs:33`.
- `summarize` records only `type` and the event's kind for it: the field that names the root event's kind in the frame (read it from the protocol type). It records no content.
- Check that every case that counts frames from the log filters by the types it counts, so the new lines change no count.

### Change Scope

- **Changed:**
  - `autobyteus-web/tests/e2e/fixtures/stop-generation-wire.mjs` (C-4);
  - `autobyteus-web/services/runOpen/teamRunOpenCoordinator.ts`, `stores/runHistorySelectionActions.ts`, `services/workspace/workspaceNavigationService.ts`, `stores/delegatedRunsStore.ts` (as needed);
  - `components/settings/nodes/AddNodePanel.vue`;
  - `tests/e2e/projects-feature-probe.mjs`;
  - `stores/projectTaskStore.ts` (SR-008: the error is cleared on success, not when a read starts);
  - their specs.
- **Not changed:**
  - the history sync's behavior;
  - the Projects store's rule that a successful read clears the error (only "clears when a read starts" is removed, SR-008);
  - stored data and the wire;
  - project rule files.

## Round D1: notices on earlier trace pages (SR-004)

### Task Size And Architectural Risk

- `task_size`: **Small–Medium**. One server projection, one GraphQL union member, the web fragment, the browse presentation and the browse row, with specs.
- `architectural_risk`: **Low**.
  - It is an additive contract between the web and server of one release (DESIGN.md rule 9: a clean cut).
  - No stored data changes: the notice traces are already stored and already replayed into `EventMonitorReplayEvent` (`historical-replay-event-types.ts:88–95`).
- Route: **direct**. It follows Round C.

### Data Contract

**Server, `EventMonitorActiveTracePageVisual`** (`event-monitor-active-trace-page-types.ts`) gains:

```ts
{ kind: "notice"; visualId: string; eventId: string; kindOrdinal: number;
  senderId: string | null; content: string; messageId: string | null }
```

Every field has a reader:
- `senderId` feeds the label rule;
- `content` is the notice text;
- `messageId` gives the notice its one identity (autobyteus-526), the same as the conversation's segment;
- the others are the existing visual identity fields.

**GraphQL:** `EventMonitorNoticeVisual` in the visual union (`api/graphql/types/event-monitor-active-trace-page.ts`), plus the same fields in the web fragment (`graphql/queries/runHistoryQueries.ts` `EventMonitorActiveTracePageFields`). Run codegen.

### Design

**D1-1. Server.** `event-monitor-active-trace-page-projection.ts:137–138` replaces "no system-notice visual" with one `notice` visual from the replay event's `senderId`, `content` and `messageId`.

**D1-2. Web.** `eventMonitorActiveTraceBrowsePresentation.ts` maps an `EventMonitorNoticeVisual` to its own browse item `{ kind: 'notice', segment: SystemTaskNotificationSegment }`. That segment is the type the latest feed uses (`types/segments.ts:71`).
- A notice **ends** the agent's run of visuals, as in the latest feed (`recentEventMonitorWindow.ts:234`, "a notice ends the agent's run of segments"). The next assistant visual of the same turn group starts a new assistant item after the notice.
- The browse row renders it with the same `SystemTaskNotificationSegment` component that `EventMonitorLatestRow.vue:22` uses, so the label rule has one owner.

**D1-3. Specs and probe.**
- Server projection specs: a delegation notice and a background-task notice become notice visuals with their sender.
- Web browse presentation spec: a notice is its own item and splits the agent's run.
- A rendered probe of a synthetic delegated run with more than 100 events: its first page shows the "New task" row, desktop and phone, en (and one zh-CN shot).

### Change Scope

- **Changed:**
  - server: `run-history/projection/event-monitor-active-trace-page-projection.ts`, `event-monitor-active-trace-page-types.ts`, `api/graphql/types/event-monitor-active-trace-page.ts`;
  - web: `graphql/queries/runHistoryQueries.ts` and the generated types, `services/eventMonitor/eventMonitorActiveTraceBrowsePresentation.ts`, the browse row component;
  - their specs.
- **Not changed:**
  - stored data;
  - the latest feed;
  - the label rule;
  - project rule files.

## Round D2: who wrote a person message in a run another node holds (677 FU-002; SR-010)

SR-009's stored node ID is withdrawn (ARCH-REV-001 AR-001…AR-003). The history is in the revision record, and the prototype evidence stays in `evidence/investigation/D2-*`.

### The invariant that decides it

- **Only the node whose delegation started a run can post an owner message into it or read it.** Every peer outlet (`projection`, `agentStreamSnapshot`, `observe`, the per-agent stream behind `/ws/peer-run`, and `command`) passes `check` → `storedLinkCheck({ kind: "owner" })` → `admitsOwner` (`autobyteus-server-ts/src/agent-collaboration/execution/remote/remote-run-links.ts:151`). That refuses any node but the back-link's `delegatedFrom.nodeId`, and the back-link "never changes for a run" (line 62).
- RC-35 proves the refusal on every route ("a registered peer that did not start the run is refused on every route").
- The `peer_owner` mark's only producer is `remoteOwnerUserMessage`, reached only through `command`.
- **Therefore, on node A viewing a run that node B holds:**
  - every person message B marks with a peer owner was posted by **A's own owner**;
  - every unmarked one was written by **B's owner**;
  - no third node can post or read.

### Task Size And Architectural Risk

- `task_size`: **Small**. A web label rule in `UserMessage.vue`, the picture binding in `AgentEventMonitor.vue`, specs, one product-doc line and a rendered check.
- `architectural_risk`: **Low**. There is no stored, wire, contract or server change, and the rule rests on an existing, tested access invariant.
- Route: **direct to implementation** (`get_handoff_rules`), after Round D1 is handed to API/E2E.

### Design

**D2-1. The label rule on a peer run** (`components/conversation/UserMessage.vue`; `AgentEventMonitor.vue`'s `peerRun`, `remoteRunFileNode`):
- **marked** (`peerOwnerNode` present; stored, or the live pending entry's `sender_peer_node`, 677 S-7) → "You", with **this node's person picture**;
- **unmarked** → "Owner of node <the run's node, as this node labels it>" (`remoteRunFileNode`'s `nodeName`), with the default person icon, using the existing `UserMessage.peerOwner` text (en and zh-CN);
- **runs of this node:** unchanged (677 W-2).

The picture binding changes from "no picture on a peer run" to "the picture only on a marked message of a peer run, or on an unmarked message of this node's run". The code comment cites the invariant (`admitsOwner`, RC-35).

**D2-2. Walk** (AR-002's sequence, now with no wire involved): alpha's owner's message in beta's run, standalone and Team member.
1. **Queued or held:** alpha's own pending row (alpha's window), "You".
2. **Forwarded:** beta's input state entry with `sender_peer_node` = beta's label for alpha → marked → "You".
3. **Confirmed or stored:** beta's `user` trace with `peer_owner_node` → marked → "You".
4. **After a reload:** the same.

Beta's owner's message is unmarked at every step, so it shows "Owner of node <beta>". Older marks (677's migration included) follow the same rule, which is correct by the invariant.

**D2-3. Doc.** In `autobyteus-web/docs/` (the conversation or remote-runs doc) state the rule and the invariant it relies on. If the access model ever admits another poster, this rule must change with it. Name that in `docs/design/node_access_model.md`'s owner-access text only if it already describes the back-link check (a product doc, not a project rule file).

### Tests

- **Web specs:** a marked message on a peer run gives "You" with the picture; an unmarked one gives "Owner of node <run's node>" with the default icon; a pending entry with `sender_peer_node` on a peer run gives "You"; this node's runs are unchanged (677's specs stay green).
- **Rendered:** in an existing two-node browser probe if one opens a peer run (find it), otherwise add one step to the nearest. Alpha's view of beta's run shows alpha's owner's message as "You" with a synthetic picture, and beta's owner's message as "Owner of node <beta>", live and after a reload, desktop and phone.
- RC-35 stays the proof of the invariant; it is not changed.

### Change Scope

- **Changed:** `autobyteus-web/components/conversation/UserMessage.vue`, `components/workspace/agent/AgentEventMonitor.vue`, their specs, the probe step, and one web doc.
- **Not changed:**
  - the server and the contracts packages;
  - stored data;
  - the peer access rules;
  - project rule files.

## Round E: load-sensitive tests and two product candidates (SR-011)

### Task Size And Architectural Risk

- `task_size`: **Medium**. Four test fixes, one error message, and one trace with a possible fix in the peer client.
- `architectural_risk`: **Low**. E-4's possible retry is the only behavior change; it is bounded by AC-E4's delivered-once proof and comes back to me if it needs more than a narrowly scoped retry.
- Route: **direct**. It starts after Round D2 is handed to API/E2E.

### Design

**E-1 (FU-A1).** The route refuses an oversize piece before reading its body and closes while the client is still writing, so the client can see `ECONNRESET` before the 413. Make the case read the refusal without the race:
- declare the oversize length and send a short body, if the route refuses on the declared length; or
- use a raw request that reads the response while writing.

Keep the assertion of the refusal (status and code).

**E-2 (FU-A2).** `agy-stream-process.ts` stores the discovery error (`groupDiscoveryFailure`) and throws an `AggregateError` with a fixed message (line 134). Make the Stop's message include the cause from `readProcessTable` (`process-tree.ts:25`):
- a `spawnSync` timeout ("`ps` did not answer within 2 s");
- a non-zero exit ("`ps` exited with …");
- a spawn error.

It is the same error, made readable, with no new branch. The 2 s limit stays: `ps` took 48–237 ms at load 115–233.

**E-3 (FU-A3).** Make RC-33 wake the studio Team's coordinator before its live-answer wait and assert that precondition, as Round A did for RC-12. Do not lengthen the 30 s wait.

**E-4 (FU-A4).**
1. **Trace first, deterministically, with no load.** In a spec or a small two-process check:
   - restart a peer on the same port;
   - send the next peer request immediately;
   - observe whether the client reuses a pooled keep-alive socket to the old process, and which error it gets.
2. **If it does:** the fix belongs in the one peer HTTP client (`remote-collaboration/channel/peer-client.ts` or its fetch dispatcher). Retry **once**, only on the error that proves the request did not reach a live server (a socket closed before any response byte).
   - Show that every retried request is delivered once, through the receiver's existing dedupe (message id or dedupe key), before relying on it.
   - If any request lacks a dedupe, stop and report: that is a design addition.
3. **If it does not:** record what the trace found. RC-60 then waits for beta to answer a peer request after RC-52's restart before delegating, and the product candidate is closed as not reproduced.

**E-7 (SR-012, REQ-E7).** E-2's named cause appeared live: "ps did not answer within 2 s" at load about 59, while ten reads right afterwards took 23–27 ms, so it is a rare transient stall.
- In the AGY stop's process-group discovery (`agy-stream-process.ts`, where `groupDiscoveryFailure` is caught), retry `readProcessTable` **once** on a timeout, with the same 2 s limit, before recording the failure.
- Other errors (a non-zero exit, a spawn error) are not retried.
- The stop's existing 5 s deadline still bounds the whole stop.
- No change to the limit, and no other caller (the shutdown sweep keeps its own behavior).

**E-8 (SR-012, REQ-E8).** The E-4 trace closed the product candidate: undici `fetch` never reused a stale socket. The file's capturing proxy (the `http` global agent) did, and its `socket hang up` reached alpha as "fetch failed". The proxy forwards with `agent: false`. RC-60's wait for beta stays.

**E-9 (SR-014, REQ-E4's outcome).** API/E2E's rerun of the trace (API-F03) reproduced the stale socket with Node's global `fetch`: 3 of 18 trials with the client's event loop blocked across the restart. E-4's branch 3 is withdrawn.
- **The owner:** `PeerConnector` (`src/remote-collaboration/channel/peer-connector.ts`), which already picks every peer request's dispatcher (`fetchOptionsOf`). A direct target today gets `dispatcher: null`, Node's shared pooled dispatcher.
- **The change:** the connector holds one `undici` `Agent({ pipelining: 0 })` (keep-alive off) for direct targets and returns it as their dispatcher. It closes it in the connector's existing close path. Relayed targets keep their per-relay `Agent`: they reach the local relay, which is replaced on each relay start.
- **Why not a retry:** a reset can come from a live server that refused mid-write (RC-57). A safe retry needs every peer request deduplicated on the receiving side, which is not true of all of them (piece uploads, owner commands).
- **Why not a follow-up:** a delegation that fails right after a peer restart is a user-visible failure.
- **Cost:** a new TCP connection per direct peer request. Peer traffic is low-rate, and the WebSockets are long-lived.
- **Proof:** AC-E10.

**E-5 (FU-B1).** The three suites gate on `liveClaudeTestVault() !== ""` (vault given). Gate on the capability instead:
- the vault holds `provider.anthropic.api-key`;
- otherwise skip with TESTING.md's reason text, using the shared capability helper if the server tests have one (find it; e.g. what other live suites use).

**E-6 (FU-C1).** `stop-generation-probe.mjs:358` samples the Stop button once, 300 ms after the click. Observe it from the click on: record its state transitions until the case's own end condition, then assert the product's sequence (pending → stopped, or the reconnect variant). Prove it with a mutated fixture.

### Change Scope

- **Changed:**
  - `autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` (E-1, E-3, E-4's test side);
  - `src/agent-execution/backends/antigravity/stream/agy-stream-process.ts` and possibly `src/utils/process-tree.ts` (E-2);
  - `src/remote-collaboration/channel/peer-connector.ts` (E-9: a no-keep-alive dispatcher for direct peers);
  - the three live Claude suites or `tests/helpers/live-claude-home.ts` (E-5);
  - `autobyteus-web/tests/e2e/stop-generation-probe.mjs` (E-6);
  - `agy-stream-process.ts` (E-7, one retry on a `ps` timeout);
  - the RC file's capturing proxy (E-8);
  - specs.
- **Not changed:**
  - project rule files;
  - stored data;
  - the 2 s `ps` limit (unless E-2's named cause later shows otherwise; that would be a new item).

## Round E2: tests and one docs item from autobyteus-661 (SR-013)

### Task Size And Architectural Risk

- `task_size`: **Small**. Three test files and two documents. No product code.
- `architectural_risk`: **Low**.
- Route: **direct**. It starts after Round E is handed to API/E2E, in the same worktree. The name E2 avoids clashing with the founder's items F and G.

### Design

- **E2-1 (661 FU-04).** Replace the 200-tick wait with a wait on the removal: await the manager's removal promise if the test can reach it through the public API, or poll the record's state with a bounded, labelled limit. Keep the assertion that the folders stay.
- **E2-2 (661 FU-11).** In the two-server file's liveness helper, call `lsof` and `pgrep` by absolute path (`/usr/sbin/lsof`, `/usr/bin/pgrep` on macOS; resolve once, fail clearly if missing), or check them in the file's setup and fail with the tool named. Never treat an exec error as "no process".
- **E2-3 (661 FU-15).** Give `mobile-shell-probe.mjs` cases one shared "start from the run list" step, by navigation or a reload, at the start of each case that needs it, starting with MSP-124, MSP-685-2 and MSP-685-3. MSP-688-1 may also restore the page at its end, but the start step is what makes order irrelevant.
- **E2-4 (661 / 692 docs).**
  - Write the paragraph in `private_network.md` from the Task comment's facts. Check each against the network program's code or its pinned dependency (listener addresses, the magicsock sockets, the control and DERP URLs), and cite them.
  - In `tickets/done/autobyteus-661-private-network/requirements-doc.md` REQ-014, add a dated clarification line: "Clarified 2026-12-02 (autobyteus-685): applies to listening services; WireGuard's UDP transport (magicsock) is inherent and accepts only authenticated peer packets." Do not rewrite the original text. This is a record clarification asked by the Task, not a project rule file.

- **E2-6 (SR-016).** Add `AUTOBYTEUS_LIVE_STRICT` to `TEST_ENVIRONMENT_ALLOWLIST` (`tests/setup/test-environment-isolation.ts:35`), which makes TESTING.md's existing sentence true for the server's live suites, with no rule change. Correct the `requireLiveClaudeKey` comment to match.
- **E2-5 (SR-015, refined SR-017).** In the registry-order test, the rule cases call `orderProblems` with a synthetic released list defined in the test (for example `["20200101_a", "20200102_b"]`) and synthetic new entries dated relative to it. Only a case that checks the real registry against the real file reads `released-migration-order.json`. Every assertion stays. Test code only.

### Change Scope

- **Changed:**
  - `autobyteus-server-ts/tests/unit/app-data-migrations/app-data-migration-registry-order.test.ts` (E2-5);
  - `autobyteus-server-ts/tests/setup/test-environment-isolation.ts` and `tests/helpers/live-claude-home.ts` (E2-6);
  - `autobyteus-server-ts/tests/unit/sandboxes/sandbox-manager.test.ts`;
  - `autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` (its liveness helper);
  - `autobyteus-web/tests/e2e/mobile-shell-probe.mjs`;
  - `autobyteus-server-ts/docs/modules/private_network.md`;
  - `tickets/done/autobyteus-661-private-network/requirements-doc.md` (one dated line).
- **Not changed:** product code; project rule files.

## Round E3: Remove/Unpair outcome and a desktop node's version (SR-018)

### Task Size And Architectural Risk

- `task_size`: **Medium**. The web Remove flow and its dialog, one IPC result, one server route answer, one desktop environment variable, specs and a two-node check.
- `architectural_risk`: **Low**. These are existing owners; the steps' goals and the routes are unchanged. E3-2 touches the frozen C1 contract (DESIGN.md rule 9 exception) only by filling its existing `version` field. That growth is allowed, and older desktops read it as before.
- Route: **direct**. It starts after Round E2 is handed to API/E2E. It is the last build round.

### Design

**E3-1. Remove/Unpair reports what really happened**

- **Cause** (`autobyteus-web/services/nodeCollaboration/nodeCollaborationConnector.ts` `perform`; server `peer-pairing.ts`):
  1. `removeHere` runs this node's `unpair`, which first sends the other node a signed `unpaired`; that node deletes its record on receipt (`receiveUnpaired`).
  2. `removeThere` then asks that node, as its owner, to unpair this node. The record is gone, so it answers `PEER_NOT_FOUND`.
  3. The dialog (`NodeChangeDialog.vue:155`, `dialog.removeFailedThere`) then says "could not be reached" for any failed `removeThere`.
- **Rule:** a removal step means "ensure the record is absent". In `perform`, `removeHere` and `removeThere` treat `PEER_NOT_FOUND` as **done**. That is the step's goal already met, and it works in either order and on a retry. No other error is softened.
- **Dialog:** a failed step's text comes from its failure kind.
  - The node answered with a refusal → "refused: <reason>", with a new text, en and zh-CN.
  - No answer (network or timeout) → "could not be reached", the existing text.
  - `removeFailedThere`'s summary sentence is used only for the unreachable case. A refused case gets its own summary text.
- **Credential revocation:** today `commitNodeRegistrySnapshot` (`electron/application/electronApplication.ts:147`) fires `nodeAccess.nodeRemoved` and forgets it (`nodeConnectService.ts:194`; `revoke` already returns a result).
  - Make the remove-from-list path await the revocation and return its result to the window, through the same IPC that removes the entry.
  - Add a dialog step, "Revoke this app's access on <node>", whose status is that result: done (including 204, 404 or 401, as `revoke` already treats them), refused with its reason, or unreachable.
  - The registry change itself still commits whatever the revocation does.
- **Specs:**
  - the connector: `PEER_NOT_FOUND` is done; another refusal fails with its reason; a network error is unreachable;
  - the dialog texts per kind;
  - the revocation result reaches the dialog.
- **Proof:** a two-node check of a fresh pair, then Remove, shows every step Done and no record on either side. Use isolated nodes under `env -i`, never the founder's.

**E3-2. A desktop-app node reports its server version**

- **Cause:** `GET /rest/node-update` (`autobyteus-server-ts/src/node-update/node-update-routes.ts`, C1) answers `{ inPlaceUpdate: "unavailable", version: null }` when no starter runs the server. That is every embedded desktop server. `NodeServerUpdate.vue:108` then shows "Server version unknown".
- **Rule:** the desktop app starts its embedded server with its own version in the environment (one variable, e.g. `AUTOBYTEUS_SERVER_VERSION`, from `app.getVersion()`; the desktop ships both in one build). Set it in the one place the server managers build the server's environment (`electron/server/baseServerManager.ts`, or the shared builder the platform managers use).
- The route answers `{ inPlaceUpdate: "unavailable", version: <that version, or null when absent> }`.
- **C1:** the field and its type are unchanged; only its value is filled. Update the route's doc comment ("the starter alone knows the node's version" no longer holds for an embedded server) and the node-update docs.
- The web needs no change. `versionText` already shows a non-null version, and `inPlaceUpdate: "unavailable"` already hides the update button. Check that, and that the "unknown" text remains only for a null version.
- **Specs:** the route with and without the variable, with a starter unchanged, and the server manager's environment.

### Change Scope

- **Changed:**
  - web: `services/nodeCollaboration/nodeCollaborationConnector.ts`, `components/settings/nodes/NodeChangeDialog.vue`, the localization texts (en, zh-CN), `electron/application/electronApplication.ts`, `electron/nodeAccess/nodeConnectService.ts` and the IPC that removes a list entry, `electron/server/*ServerManager.ts` (the environment);
  - server: `src/node-update/node-update-routes.ts`;
  - docs: the node-update and settings docs;
  - specs.
- **Not changed:** stored data, the pairing protocol, the starter (C2), project rule files.

## Round H: two small items (SR-019)

### Task Size And Architectural Risk

- `task_size`: **Small**: one web composable (or its caller) and one doc bullet.
- `architectural_risk`: **Low**: no data, server or contract change.
- Route: **direct**.

### H1: a tab picked during an Org's open is taken back

- **The code:** `autobyteus-web/composables/useRightSideTabs.ts`.
  - `applyContextualDefault` runs when a tab host mounts and whenever `contextualScopeKey` changes.
  - When the key differs from `lastAppliedScopeKey`, it sets Team or Org → `teamMembers` (the Messages tab), standalone → `progress`.
  - `selectTabExplicitly` records the user's pick only by setting `lastAppliedScopeKey` to the key **at the moment of the pick**, or as `pendingExplicitTab` when no host is mounted.
- **The likely cause** (from reading the code; to confirm first): opening an Org at a member shows the member's view before the Org's collaboration scope is the active target's. The user's Artifacts pick records an interim key (null, or another target's). When the Org's `collaborationMessages` arrive, the key changes to `agent_org:<id>`, the default applies, and the pick is lost. B-003 fits this: a pick 3 s later sticks, after the scope settled.
  - **Before writing the fix**, log the key's sequence in the spec or the probe: at the click, at the pick, and when the Org's scope arrives. If the cause is different (for example a host remount that consumes no pending pick), fix that cause instead and say so.
- **Fix rule:** the user's explicit pick belongs to the open that is in progress. A contextual default for the same open does not override it.
  - **Where:** in `useRightSideTabs`, in its one owner.
  - **The open's identity:** for example the selection the run-tree click starts, or the target's root run. When the scope key's next change belongs to the same root run as the open in progress at the pick, take that key as applied without changing the tab.
  - **Keep** the existing rules: the default applies when nothing was picked; reopening the same scope keeps its tab; Projects is kept; a pick with no mounted host wins at the next mount.
  - **No timers:** no delay window, and no "ignore defaults for N seconds".
- **Proof (AC-H1):**
  - the red spec first;
  - `RightSideTabs.spec.ts` and the specs of the files changed;
  - the web typecheck;
  - one rendered probe of B-003 on the desktop real stack: `env -i`, a synthetic data root under `/tmp/imp685h`, one browser probe at a time.
  - API/E2E may reuse autobyteus-751's B-003 harness (`tickets/done/run-row-arrow-751/evidence/api-e2e/API-09-real-stack/`).

### SR-020: IR-H3 decided, option (b)

- **The evidence:** the confirmed cause (IR-H1, H-03/H-04, real stack). At the user's pick there is **no target yet**: the scope key is `null`, and the route and the selection subject are empty. The open's token is cleared by the route push before the scope arrives, so it cannot mark the open. Every round that tracked the open (token, settle, shown run) met a case it could not tell apart: X5, the no-change open (H-17, a D-17 regression), and the gap. The rule needs the one fact the composable does know at the pick: whether a scope is shown.
- **Decision (b), in plain words:** a tab you pick while no run is shown yet stays when the next run's scope arrives. A tab picked while a run is shown is an ordinary pick, as on the base.
- **The rule's code:**
  - **Remove the open tracking:** `openInProgress`, `explicitTabOpen`, `pickedScopeKey`, `followOpen`, `settleOpen`, `shownRunKey`, `followShownRun`, the `selectionIntent` and `shownRunKey` watchers, and the `agentSelectionStore` import.
  - **Add one flag:** `selectTabExplicitly` records `pickHeldForNextScope = contextualScopeKey.value === null`, alongside the existing mounted or pending logic.
  - **`applyContextualDefault` on a new non-null key:**
    - if the flag is set, keep the tab, record the key and clear the flag;
    - otherwise, the existing default.
  - A null key still changes nothing. `pendingExplicitTab` (no host mounted) is unchanged.
- **Why not (a):** about 25 callers would carry an open's target to fix a case the composable can decide from what it sees (DESIGN.md rule 5).
- **Why not (c):** H-17 is a D-17 regression on an ordinary path (a click on the selected Team); it must not ship.
- **Accepted consequences**, approved within the direction and stated in the docs (`chat.md`'s tab paragraph):
  - (1) a pick made in an empty workspace (nothing open) also holds for the first run opened; the user's own pick wins, consistent with REQ-H1;
  - (2) the gap pick (Org A shown, during an open of Org B) gives way to B's default, as on the base. That is a residual, not a regression, and no follow-up is needed.
- **Specs:** replace the token-based cases (X4, X5, S-H4) with the behavior cases of AC-H1. Keep X1–X3, "open C", the same-scope reopen, Projects and the pick with no host mounted. H-17 becomes a committed case (Back to a chat → Activity).
- **Proof:** the red spec first, on `f40cb87d18`'s composable; then the reviewer's rerun plan.

### H2: the stale doc bullet

- Remove the last bullet of "Live Run Stream Reconnection" (`agent_execution_architecture.md`, about line 1974), or rewrite it to what the code does.
- The code: `services/agentStreaming/agentRunStreamReconnection.ts`. Each attempt only opens the socket, and the socket's first snapshot is the catch-up; there is no stored-state read before the socket.
- Check that no other line in the section or the doc repeats the old claim.

### Change Scope

- **Changed:**
  - `autobyteus-web/composables/useRightSideTabs.ts` (or the one place the cause lies);
  - its specs;
  - `autobyteus-web/docs/agent_execution_architecture.md`: one bullet, plus a sentence in the right-panel tab docs if they describe the default.
- **Not changed:** the server, stored data, contracts, project rule files.
