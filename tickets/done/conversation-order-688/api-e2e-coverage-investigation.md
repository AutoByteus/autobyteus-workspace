# API/E2E Coverage Investigation — conversation-order-688 (autobyteus-688), Part A

## Investigation Meta

- Requirements: `requirements-doc.md` (Part A: REQ-A1 … REQ-A5; DEC-005, DEC-007/010, DEC-008). Design spec: `design-spec.md`.
- Implementation handoff: `implementation-handoff.md` (IR-001, Part A). Route: direct (Medium / Low). Part B is a later package.
- API/E2E revision record: `api-e2e-revision-record.md`. Current revision ID: `API-REV-001`.
- Round 1. Trigger: IR-001 (`15a626a095`; base `origin/personal` `373d9e42cd`).
- Testing guideline: `TESTING.md` (root), plus the package's rules:
  - one heavy run at a time with `--maxWorkers=2`, waiting while the load is over 40;
  - every test server and the harness under `env -i`;
  - synthesized data only.
- Build inputs: the root `package.json` gained a script. The implementation's fresh-start build (IMP-06) covers it, and nothing that build reads changed since.

## Current Requirement And Design Basis

- **A-1:** an invariant harness. One synthetic history goes through every way a conversation is opened, with the real node writers and readers and the real web parsers and handlers. Part B's known defects (F-2, F-3, F-4) are recorded as `it.fails` (DEC-008). Phone case MSP-688-1 (DEC-010).
- **A-2:** the run list's live activity time is the frame's node time; a frame with no node time leaves it unchanged (DEC-005).
- **A-3:** a doc sentence.
- **F-1 (REQ-A5):** the direct inter-agent builder writes `inter_agent_delivery`.

## Supported Scenarios And Real Usage

- SC-1 … SC-6 (requirements).
- For A-2: every live frame of an open run moves the run list's time. For F-1: an agent messages another run with `send_message_to`, and the receiver's conversation is read back after a reload.

## Changed Surface And Boundary Classification

| Surface | Affected | Repository evidence | Not exercised by it | Broader mode |
| --- | --- | --- | --- | --- |
| A-1 harness (node writers/readers + web parsers/handlers, no socket) | New | IMP-03 (33/33; founder's case fails on beta.5) | the real wire | MSP-688-1, the whole phone probe |
| A-2: every live frame's run-list effect (web) | Yes | IMP-01 spec | real frames carrying the node times DEC-005 reads | the contract requires them (`serverTimeSchema`); the whole phone probe exercises live frames on real nodes |
| F-1: the direct inter-agent builder (server) | Yes | IMP-02 unit; H-mixed (harness) | a real `send_message_to` stored and read back on a built node | new built-server case MS-E2E-005, with a control |
| A-3 doc | Yes | — | — | read against the code |
| Phone (MSP-688-1) | New | IMP-04 (alone) | the rest of the phone probe on this branch | the whole phone probe |

## Existing Durable Coverage Inventory

| Path / Test | Decision | Action |
| --- | --- | --- |
| `test-support/conversation-order/` (`pnpm test:conversation-order`) | New (implementation) | rerun |
| `services/agentStreaming/__tests__/agentStreamMessageProjector.spec.ts`, `services/runHydration/__tests__/handOverReadingMemberLoad.spec.ts` | Valid | rerun |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts` (MS-E2E-001…004, autobyteus-677) | Valid; no message between two runs | add MS-E2E-005 |
| `autobyteus-web/tests/e2e/mobile-conversation-order-688-cases.mjs` (MSP-688-1) | New (implementation) | the whole probe |

## Planned Cases

| Case ID | Criteria | Boundary | Kind | Command |
| --- | --- | --- | --- | --- |
| API-01 | AC-A1 | the invariant harness | Existing (new suite) | `env -i … pnpm test:conversation-order --maxWorkers=2` |
| API-02 | AC-A2, AC-A4's spec | web specs | Existing | `vitest run agentStreamMessageProjector.spec.ts handOverReadingMemberLoad.spec.ts` |
| API-03 | AC-A5 (REQ-A5's outcome) | two built nodes' suite; a message between two standalone runs; an AGY receiver | Durable (new MS-E2E-005) + control | `env -i … vitest run tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts` |
| API-04 | AC-A3 | doc against code | Review | read |
| API-05 | AC-A1 (phone), A-2 regression | the whole phone probe (MSP-688-1 included) | Existing | `build:mobile-web`; `test:e2e:mobile-shell --output-dir=<dir>` |
| API-06 | — | neighbouring server unit tests (F-1); hygiene | Existing | `vitest run tests/unit/agent-communication tests/unit/agent-memory`; hygiene script |

## Not Tested / Infeasible / Deferred (planned)

| Behavior | Reason | Risk |
| --- | --- | --- |
| AC-A4 (merge after the PM's word) | Delivery's step (beta.6 is out, SR-011) | — |
| Eleven reads and a runtime switch on the phone | DEC-010 (the integration layer proves them, IMP-03) | Low |
| The beta.5 control of the founder's case | IMP-03 ran it with this harness; the harness and product are unchanged since | — |

## Investigation Decision

- Proceed: `Yes`. Durable coverage added: `Yes` (MS-E2E-005). Reroute: `No`.

---

# Part B — API/E2E round 1 (API-REV-002)

## Investigation Meta

- Trigger: the code reviewer's CRR-002 Pass for Part B (round 2, 9.5/10). Code `6819358de4`; review documents `74b996efa5`.
- Classification: Large / High (code review route); test-code review required.
- DEC-014: the ticket cannot pass until the server E2E suites (`evidence/IMP-18-e2e-suites-for-api-e2e.txt`, 94 files) and the web probes (`evidence/IMP-19-web-e2e-probes-for-api-e2e.txt`, 43 files) read stored history through `agentRunHistoryPage`.

## Current Behavior Basis (Part B)

- Every agent conversation is its own run's events folded once by the web (C-1, C-2): stored history becomes frames through the one live mapper; the `/ws/agent` snapshot carries frames.
- A Team or Org member has its own stream (`/ws/agent/<run>?root_kind=…&root_run_id=…`); root streams carry members' status, token usage and errors only (C-6); `/ws/run-status` carries `lastActivityAt` (C-8).
- The window and earlier pages are whole turns (C-5); `agentRunHistoryPage(agentRunId, root, before, beforeTurnId)` is the one read of stored history (C-4, DEC-014, DEC-015); an expired cursor renews the view's snapshot.

## Changed Surface And Boundary Classification

| Surface | Affected | Existing evidence | Gap | This round |
| --- | --- | --- | --- | --- |
| Server: history read, snapshot, member streams, root streams | Yes | unit/integration (IMP-16/18) | built servers with real clients | the IMP-18 suites rewritten and run; the whole ungated server E2E |
| Peer reads (`/ws/peer-run`) | Yes | — | the removed peer projection route | two-server suite rewritten |
| Web views (desktop, phone) | Yes | IMP-20 (MSP-688-1/2) | every other probe still on removed queries | the IMP-19 probes rewritten (in part this round) |
| Live providers (Codex, Claude, DeepSeek, Grok live, live AGY) | Yes (recorders feed the one read) | — | real runtimes | rewritten; running them needs an evidence decision |

## Coverage Changes (Durable)

- Shared helpers: `tests/e2e/helpers/agent-stream-frames.ts` (`shownText` folds the snapshot's frames and the live frames as one sequence).
- Server suites: the projection reads become the history read (a member with its root); member conversations are read on members' own streams; member turn ends from their status on the root stream; snapshot readers use `frames`; the delivery header is checked in what the receiving agent read.
- Suites found affected that were not on IMP-18: `own-stream-turns-read-once`, `agy-linked-skills-transport`, `autobyteus-anthropic-stored-config-resume` (and the shared `agent-stream-frames.ts`).

## Not Tested / Deferred (this round)

| Behavior | Reason |
| --- | --- |
| The live-provider suites (18 using the vault, the live AGY suites) | Real providers; an evidence decision is asked (scripted runtimes cover the server's read path) |
| `message-sender-upgrade` (UP-001/002) | Needs a released build's `dist`; its gate is fixed so it no longer runs without one |
| Four mocked web probes and the large-hub probe | Their emulated backends need the new protocol; reworked next round (Q-1 open for the sidebar's failure path) |

---

# Part B — API/E2E round 2 (API-REV-003)

## Trigger And Basis

- CRR-004 Pass for IR-007 (`dcd3419f89`): F-API-2 (a runtime switch marker is a row of no turn), F-API-3 (a Team member's stream follows the member through its Team root), F-API-4 (outcome frames carry arguments, result and provider state), DEC-018 (a member's failed-start card on its own stream, live and unnumbered, not stored).
- DEC-016 (Q-1): a member open's success point is its own stream's first snapshot; failing before it is today's selection failure (error with Retry, earlier focus kept); after it, a lost connection is the stream's reconnection.
- DEC-017: one live suite per runtime family (Codex, Claude, live Antigravity with the delegated background-task gate), with the test vault, after the fixes.

## Coverage Changes (Durable)

| Path | Change |
| --- | --- |
| `delegated-team-lazy-member-activation` DTL-003 | the card on the member's own stream; none on the Team stream; a stream opened afterwards shows none (not stored) |
| `tests/helpers/history-entries.ts`, web `tests/e2e/history-entries.mjs` | every outcome frame's `result` read (F-API-4's frames) |
| `tests/e2e/fixtures/agent-stream-emulation.mjs` (new) | `/ws/agent/<run>` in the node's shapes for probes without a node: CONNECTED, snapshot of history frames, AGENT_NOT_FOUND + 4004, drop, passthrough |
| `task-agent-sibling-sidebar-probe` + fixture | member streams with their root; delegated tasks as own runs shown in the delegator's view (461); DEC-016 (refused open: error with Retry, earlier selection kept; loading until the first snapshot); SIBLING-004 (reconnection after a successful open); the 461 tree's levels |
| `agent-org-draft-retention-probe` | member streams answered as the node does; dead projection answer removed |
| `event-monitor-file-preview-probe` | the copy member's conversation from its own stream (others pass through to the node) |
| `interrupt-result-presentation-probe` | member streams their own kind (no standalone status on them); no command on a member stream |
| `delegated-copies-large-hub-probe` | loaded = shown from its own stream with its snapshot; member opens counted as stream opens; history reads; L-011's failure is the stream's refusal |

---

# Part B — API/E2E round 3 (API-REV-004)

- Basis: CRR-006 (IR-008, `c9572600a4`, web only): a member's open succeeds at its stream's first applied snapshot (DEC-016) for Team rows, recovery reselects, delegated member rows and the Org's agent selection; a member's snapshot reads its file changes by its kind (F-API-7).
- Tree: my own worktree on `c9572600a4` with my test commits (the report lists them); nothing runs in the ticket worktree.
- Rerun plan: the server is unchanged since `dcd3419f89` (round 2's server results stand); every IMP-19 web probe and the whole phone probe rerun; the timed probes in the PM's quiet window; DEC-017's live suites.
- Coverage changes (durable), beyond round 2's: SIBLING-003's level; the emulated refusal's `occurred_at`; LRL-001's going-back loads (the member's file-change read); large-hub L-004 (input state on the member's stream) and L-011 (its route set before the page loads); message-sender's Team turn end; file-preview's renderer reload after the route; the phone live-reconnect cases' lead stream; the live AGY suites (current model, content batches, coordinator steps).

# Part B — API/E2E round 10 (API-REV-011)

- Basis: CRR-020 (the fourth base refresh: merge `2ee980e082` of `origin/personal` `c91d5ce471`, the contract dist `93c0f97868`, IMP-29). The merge carries autobyteus-695's turn origin into C-3's row step: a turn the runtime starts on its own (origin `provider`) gets no input row; a message's own turn shows its row right after its start; a message joined to an open turn shows it at its forward, in that turn.
- Rerun plan (CRR-020): the live suites the merge reaches, `claude-self-turn-input` (real Claude, test vault), `agy-background-task-live` and `agy-native-image-app-chat` (host `agy` login); IMP-29 covers the rest.
- Coverage changes (durable): `claude-self-turn-input`'s Team cases (STI-02 idle/loaded, STI-03 team) read the lead's own stream (C-6) and send on the Team stream; the wake turn must be origin `provider` in every case; every case now asserts where the input rows land (one per message, in order, no other; own turn right after its start; a joined message inside the open turn before its reply) and records each row's place.

# Part B — API/E2E round 12 (API-REV-013)

- Basis: CRR-024 (merge `b730f7fbdf` of `origin/personal` `464bda0e9b`, IMP-31). Coverage change (durable): `claude-self-started-turn-lifecycle` initializes the in-process vault, so it runs test-owned (throwaway HOME, api-key mode, the test vault) as TESTING.md asks. FU-007: the AGY org probe's mounted-skill precondition is stale (on the base too).
