# autobyteus-688 Part B — delivery's base refresh: conflicts and the rerun plan (Local Fix to implementation)

Written by delivery, 2026-12-02. Nothing is merged or pushed anywhere. My trial merge in my own worktree
(`/Users/normy/autobyteus_org/autobyteus-worktrees/conversation-order-688-delivery`, branch `delivery/conversation-order-688-part-b`) was aborted:
no merge state is left.

## State

- Ticket branch `codex/conversation-order-688` = `0a8228a463` = reviewed `63d2f62a1d` (CRR-009) + API/E2E round 4's report and
  `evidence/API-B4/` cherry-picked (`4ae70313f6`, docs and evidence only, unpushed). I made that commit in the ticket worktree
  before I saw the working rule that it is yours alone; nothing else of mine is there.
- Base `origin/personal` = `9a77fba5bc`; merge base `fd23fe4326` (Part A's finalization). 218 base commits since; 2,295 files changed
  by the base, 752 by the ticket, **80 non-ticket files changed by both**.
- Reproduce: `git merge origin/personal` on `0a8228a463` gives 15 conflicts (below). `git fetch` first: the tip moves.

## The 15 conflicts, and what the base did there

| Conflict | Kind | The base's change (commit) | What it needs |
| --- | --- | --- | --- |
| `autobyteus-server-ts/src/api/graphql/types/event-monitor-active-trace-page.ts`, `src/run-history/projection/event-monitor-active-trace-page-projection.ts`, `...-page-types.ts`, `tests/unit/run-history/projection/event-monitor-active-trace-page-projection.test.ts` | modify/delete (Part B deletes them, DEC-014) | `da270178b0` autobyteus-685 Round D1 (677 FU-001): a stored system notice becomes a `notice` visual on an earlier trace page | Part B's deletion stands; **carry the behavior**: an earlier page shows a stored notice as its own row, with its label, through the one fold |
| `autobyteus-web/services/eventMonitor/eventMonitorActiveTraceBrowsePresentation.ts` and its spec | modify/delete | `da270178b0`; `e7b8eb6800` (a browse page's background-task notice gets its label) | same |
| `autobyteus-web/components/workspace/agent/AgentConversationFeed.vue` and `__tests__/AgentConversationFeed.spec.ts` | content | `da270178b0` (notice row on the browse feed); `863bc94abd` Round D2 (677 FU-002: who wrote a person message in a run another node holds) | Part B removed the browse view; keep D2's rule on the new feed |
| `autobyteus-web/graphql/queries/runHistoryQueries.ts`, `autobyteus-web/generated/graphql.ts` | content (generated file) | D1's notice fragment; `generated/graphql.ts` was also changed by 661, autobyteus-39 | resolve the queries, then regenerate with `codegen:local`; do not hand-merge the generated file |
| `autobyteus-server-ts/tests/e2e/run-history/recent-run-projection-graphql.e2e.test.ts` | content (reviewed test, DEC-014 rewrite) | `da270178b0` added a notice case to the page query test | the notice case moves to the history read (`agentRunHistoryPage`) |
| `autobyteus-server-ts/tests/e2e/projects/project-change-feed.e2e.test.ts` | content (reviewed test) | `e17fe407b7` autobyteus-696 (a Task an Org delegated opens its worker from its card again) | |
| `autobyteus-server-ts/tests/e2e/remote-collaboration/list-running-agents-native-and-mcp.e2e.test.ts` | content (reviewed test) | `78d8aca27a` autobyteus-661 T-3 (node keys and one pairing model) | |
| `autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` | content (reviewed test) | `c66b5f09a2`, `3890401ff3`, `960a28f887` (685 Round E/E2; RC-57 signs with the sender's node key) | |
| `autobyteus-web/docs/agent_execution_architecture.md` | content (doc) | `d5cecbc721` (earlier trace pages show a notice as its own row) | resolve the markers so the merge commits; delivery syncs the docs afterwards |

## Collisions that merge without a conflict and need a check (not textual)

- **D2 on Part B's rows** (`863bc94abd`: `UserMessage.vue`, `AgentEventMonitor.vue`, `EventMonitorLatestRow.vue`, `AgentConversationFeed.vue`;
  probes MSP-685-2 and MSP-124 in `mobile-person-avatar-cases.mjs`): a peer run's person message shows "You" with this node's picture when
  the run's node marks a peer owner, else "Owner of node <the run's node>". A peer run's rows now come from the peer relay's snapshot frames
  (`earlier: null`), and Part B removed the peer `agentProjection` chain. If the mark does not reach the rows, say so: that is a Design Impact
  for the Solution Designer, not a quiet drop of D2.
- **D1's probe case MSP-685-1** (`autobyteus-web/tests/e2e/earlier-page-notice-cases.mjs`, a delegated run past 100 events shows "New task" on
  its first page, desktop and phone): written for the browse view Part B removed.
- **autobyteus-661's pairing and node-access changes** touch `peer-client.ts`, `peer-gateway.ts`, `rest/remote.ts`, `remote-requests.ts`,
  `remote-collaboration-composition.ts` in the places where Part B removed the peer `agentProjection` chain; they merged without a conflict.
- **The base's shared test foundations** that the ticket's rewritten suites use changed: `tests/helpers/explicit-host-collaborators.ts`,
  `pair-nodes`, `test-runtime-bootstrap`, `context-file-process-fixture` (server) and `probe-node-access` (web).
- **701.** `agy-delegated-background-task` and `claude-delegated-background-task` are not changed on `origin/personal` yet (701 has not landed),
  so no conflict now; the merge note (take 701's version of both gates) applies when it lands, at the next refresh.
- **Build inputs the base changed** (TESTING.md "Fresh-start build" applies to the merged state): `pnpm-lock.yaml`,
  `autobyteus-server-ts/package.json`, `autobyteus-web/package.json`, `autobyteus-web/tsconfig.cross-package-tests.json`,
  `autobyteus-web/electron/tsconfig.json`, `autobyteus-web/nuxt.config.ts`, `autobyteus-application-sdk-contracts/src/*`, workflows.
  Both typecheck baselines (`typecheck-baseline.json`) may have moved.

## The rerun plan (reusing-test-results.md, "After a merge or rebase of the base"): the groups, for you to run and record once

1. **Cheap whole-tree checks:** `pnpm install --frozen-lockfile` (the lockfile moved); `codegen:local` leaves `generated/graphql.ts` as committed;
   web and server typecheck against their baselines (a lower count must be shrunk); server build; `pnpm -C autobyteus-web build:mobile-web`;
   the phone probe's case-ID guard spec (`tests/e2e/__tests__/mobile-shell-case-ids.spec.ts`), since both sides added `MSP-*` cases;
   `pnpm test:conversation-order`.
2. **The tests of each file you resolve by hand** (the 15 above, and the notice and D2 cases they carry).
3. **The ticket's own tests whose code, fixtures or data the base changed.** Computed from imports: 73 of the ticket's 353 changed test files
   import a file only the base changed. The foundations: `explicit-host-collaborators` (about 20 server suites and helpers, such as
   `e2e-run-history-services.ts`, `agent-websocket.integration`, `agent-status-websocket.integration`, `run-file-changes-api.integration`,
   `memory-layout-and-projection.integration`), `pair-nodes` (the two-server suites: `message-sender-built-server`, `message-sender-upgrade`,
   `peer-background-task-status`, `peer-runtime-switch-two-server`, `remote-delegation-two-server`, `usage-limit-switch-peer-run`,
   `collaboration-contract-stories`), `test-runtime-bootstrap` (`team-run-v1-production-upgrade`, `running-runs-external-runtimes`,
   `native-model-handover-built-server`, `runtime-switch-members-built-server`), `probe-node-access` (about 25 web probes), and the peer unit tests
   (`remote-run-observations-route`, `peer-run-views-client`, `remote-run-view-provider`, `standalone-remote-delegation`). The full list
   is `/tmp/del688b/group3-output.txt` (group 4's candidates: `group4-output.txt`; both are import-name matches, so generic names such as `models` over-match).
4. **Incoming tests that exercise code Part B changed:** the base's remote-collaboration unit tests (`peer-client`, `peer-gateway`, `peer-run-members`,
   `peer-connector`, `peer-node-discovery`, `private-network-reachability`, `node-identity-hold-back`, `remote-message-receiver`,
   `running-agents-messaging`, `team-remote-delegation`), `tests/architecture/node-access-boundaries.test.ts`,
   `tests/e2e/node-access/node-access-model.e2e.test.ts`, `claude-agent-run-backend-factory.integration.test.ts`,
   `private-network/found-nodes.test.ts`, `live-e2e-harness`, the web's `AgentEventMonitor.messageSender.spec.ts`, `UserMessage.spec.ts`,
   and the probe cases MSP-685-1, MSP-685-2, MSP-124.

Everything else stands (the 11 API/E2E test commits, the review rounds). Later stages rerun only their own checks that your merge reached: say in
your handoff which suites and probes your resolutions touch so API/E2E can plan from it.

## Not asked

- No push, no merge into `personal`, no release (DEC-019 holds the merge until the PM says stable v1.5.15 is out). There is no deadline from
  delivery: the refresh must be done and verified before Part B can be called ready, and a second, smaller refresh follows when the hold ends.
- Do not edit the delegated background-task gates for 701.
