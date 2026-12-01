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

## Round D2: who wrote a person message in a run another node holds (677 FU-002; SR-009)

Status: **contract proven by its prototype** (DESIGN.md rule 13). The full design follows.

### Task Size And Architectural Risk

- `task_size`: **Large**. It touches autobyteus-ts (metadata, the trace model, native ingest), the server's two memory writers, the replay and projection read path, the local outlets, three peer outlets plus the live peer observation, and the web labels.
- `architectural_risk`: **High**. It adds a stored field and a field between nodes, and it decides who a message is shown as. A wrong "You" would show this node's person's picture beside another person's words.
- Route: **architecture review** (`/architecture_reviewer`) before implementation.

### The problem, from the code

- Node A views a run that node B holds (A's web `peerRun`, `remoteRunFileNode`).
- B's stored `user` traces distinguish two cases:
  - unmarked: B's own owner wrote it;
  - marked `peer_owner_node: <name>`: another node's owner posted it through `executeOwnerCommand`.
- The mark's name is **B's label** for that peer (`remote-run-view-provider.ts` `command`, `{ nodeName: from.name }`). A label is unique on B but can be renamed or reused, and A cannot know which label B gave it.
- A's `UserMessage.vue:123` ignores the mark on a peer run, so every person message reads "You".

### Identity

Each node's ID is pinned by its peers at pairing (`PeerNode.nodeId`). B knows the posting peer's ID at post time (`from.nodeId` in `command`) and the requesting peer's ID at every read (`projection`, `agentStreamSnapshot` and `observe` all receive `from: PeerNode`). The ID, not the label, recognizes "the viewer's own owner".

### Data Contract

1. **Input metadata** (`autobyteus-ts/src/agent/message/peer-owner-metadata.ts`): `peer_owner: { node_name, node_id }`. `peerOwnerMetadata({ nodeName, nodeId })` requires both; its one producer, `remoteOwnerUserMessage`, has both from `PeerNode`. Add a reader, `readPeerOwnerNodeId`.
   - Readers: both memory writers (item 2) and the live input event builders (item 5).
2. **Stored `user` trace (B), additive:** `peer_owner_node_id: <the posting peer's node ID>`, beside `peer_owner_node`.
   - It is written by the native ingest (`autobyteus-ts` `memory-ingest-input-processor.ts` → `RawTraceItem.peerOwnerNodeId`) and the external-runtime accumulator (`runtime-memory-event-accumulator.ts` → `external-runtime-memory-writer.ts`).
   - Read by `raw-trace-record-normalizer.ts`, then the replay event and the projection conversation entry (`peerOwnerNodeId`, **server-internal**).
   - Older marks without an ID are not migrated (the Data Migration Guideline prefers tolerant readers). They are never recognized as the viewer's own (item 4).
3. **No travel of the ID.** `peerOwnerNodeId` never leaves the server that stores it:
   - every peer outlet replaces it by `postedByViewer` (item 4);
   - every local outlet (the GraphQL run, Team member and Org member projections and the local stream) drops it.

   Each outlet owner has a spec that the ID is absent.
4. **Peer wire (B → requesting peer A):** a person message gains **`postedByViewer: true`** exactly when its `peerOwnerNodeId` equals `from.nodeId`. It applies in:
   - the agent projection (`projection`);
   - the agent stream snapshot's stored conversation (`agentStreamSnapshot`);
   - the live observation's input frames (`observe`: the `MEMBER_INPUT_MESSAGE` it sends to the sink gains `posted_by_viewer: true`);
   - any other peer-served read of a run's person messages that the implementation finds, such as earlier trace pages of a peer run. List each.

   One helper in `remote-run-view-provider.ts` owns the comparison, as in the prototype's `forViewer`.
   - Reader: A's web (item 6).
5. **Live input events (B):** `member-input-presentation-event-builder.ts` and `team-member-input-event-builder.ts` carry `senderPeerNodeId` beside `senderPeerNode`, read from the metadata. The local projector (`agent-presentation-message-projector.ts`, `team-execution-view-projector.ts`) does not send it. The peer observation converts it as in item 4.
6. **A's web, on a peer run** (`UserMessage.vue`, `AgentEventMonitor.vue`; types for the entry `postedByViewer` and the frame `posted_by_viewer`):
   - `postedByViewer` → "You", with this node's person picture (674's picture rule now allows it, since the person is this node's);
   - `peerOwnerNode` → "Owner of node <name>", with the default icon;
   - unmarked → "Owner of node <the run's node, as this node labels it>" (`remoteRunFileNode`'s node label), with the default icon.
   - Runs of this node are unchanged.
   - en and zh-CN use the existing `UserMessage.peerOwner` text; no new text unless the run's node label needs one.

### Prototype (done)

- `evidence/investigation/D2-prototype.patch` (13 files) implements items 1, 2 (external writer), 3 and 4 (projection and snapshot).
- The whole `remote-delegation-two-server` file passed 62/62 (`D2-prototype-run.txt`).
- `D2-prototype-result.json` shows:
  - **beta's** stored trace: `peer_owner_node: "alpha-node"`, `peer_owner_node_id: "srv_…"`;
  - **alpha's** read of the run's snapshot: alpha's owner's message has `postedByViewer: true` and **no** ID field;
  - beta's owner's message is unmarked.
- **Not prototyped:** the native ingest, the live observation, and a third node's read. The design covers them by item, and the specs and E2E below prove them.

### Tests

- **Unit:**
  - metadata and `RawTraceItem` round trip;
  - both writers store the ID;
  - the normalizer, replay and projection carry it server-internally;
  - each outlet: peer marks and drops it, local drops it;
  - the web labels for the three cases on a peer run, and an unchanged run of this node.
- **Two-server E2E** (in the remote-collaboration file, RC-31's path):
  - alpha's owner's message is "You" on alpha;
  - beta's owner's message is "Owner of node <beta>" on alpha;
  - a third node's owner's message (RC-60's kappa, or a third node) is "Owner of node <name>" on alpha, and a read from that third node marks only its own;
  - the same live and after a reload;
  - the ID appears in no peer payload.
- **Rendered:** desktop and phone screenshots of alpha viewing beta's run with synthetic pictures. Only alpha's own message shows the picture.

### Change Scope

- **Changed:** as listed in items 1–6, and their specs. Docs: `docs/design/collaboration_model.md` or the remote-collaboration module doc on what a peer read tells the viewer. It is a product doc, not a project rule file.
- **Not changed:**
  - node identity and pairing;
  - stored data of older runs (no migration);
  - runs of this node;
  - project rule files.
