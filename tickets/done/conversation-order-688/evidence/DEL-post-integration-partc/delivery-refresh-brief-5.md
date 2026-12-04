# autobyteus-688 Part B — delivery's sixth base refresh (the fifth for you): 5 conflicts, all test code (Local Fix to implementation)

Delivery, 2026-12-04. Nothing is merged or pushed. My trial merge ran in my own worktree
(`/Users/normy/autobyteus_org/autobyteus-worktrees/conversation-order-688-delivery`) and was aborted: no merge state is left anywhere.
This is the last round: the ticket is finalized right after it.

## State

- Ticket branch `codex/conversation-order-688` = `dab2ea9243` (CRR-021; code `93c0f97868`).
- Base `origin/personal` = `bade199959` when I looked (it keeps moving: merge the head you see and record its hash). Merge base with your branch: `c91d5ce471`.
- New on the base since your IR-014 merge: autobyteus-46 (the applications catalog), 710 (mcps.json preserved), and 725 Round A (test fixes).
  **46 and 710 merge cleanly:** I merged `cea3d26c5b` in my own tree (`8cf669241c`) and ran the plan on it (results below), so you need not rerun the plan for them.
  **725 is what conflicts:** its commit `056f117a23` (test code only, no product source) and its follow-ups.
- Reproduce: `git fetch` and `git merge origin/personal` on `dab2ea9243`.

## What 725 did (its commit message, and what it means for Part B)

- A4: every test-built `TURN_STARTED` run event carries `origin: "input"` (695 made it required).
- A3: `runtime-switch-members-probe` reads Org members through units and waits for turns by status.
- A2: the credential-proxy Team cells wait for `CONNECTED` before sending.
- A1b: the OS file-event probe test and helper.
- RC-13: `remote-delegation-two-server` counts launches before `alpha.start()`.
- 21 files outside `tickets/`, all tests or a test helper. 14 of them the ticket changed too; 5 conflict.

## The five conflicts (all reviewed test code)

Part B removed `AgentRunMemoryRecorder.recordForwardedUserMessage` and `RuntimeMemoryEventAccumulator.recordForwardedUserMessage` (C-3: an input's row is a run event
published right after its turn's start; I checked: the method is gone from the ticket's `src`, and still on the base). The base's fixtures use it. So for the four
fixture files below the resolution is **Part B's input-row events with 725's `origin: "input"` added to the `TURN_STARTED` event** (the base's A4 intent), not the base's
forwarded-message calls.

1. `autobyteus-server-ts/tests/agent-work-journal/services/work-journal-run-updater.test.ts` (~line 97): ours waits for `dispatchUserInput` and emits the turn start through
   `emitSource([...TURN_STARTED { turnId, turn_id }])` (the row is published right after it); the base waits for a `forwarded` mock and `run.publishEvent`. Keep ours, add `origin: "input"`.
2. `.../tests/unit/agent-memory/runtime-memory-event-accumulator.test.ts` (~line 648): ours records a `USER_MESSAGE` run event after the turn start; the base records a forwarded
   user message. Keep ours, add `origin: "input"` to the `TURN_STARTED`.
3. `.../tests/unit/agent-memory/runtime-memory-system-task-notification.test.ts` (two hunks, ~83 and ~114): ours drives `rowEvents(...)` (the row, then the notice it carried);
   the base records a forwarded message then a `SYSTEM_TASK_NOTIFICATION`. Keep ours (the row events), add `origin: "input"` to both `TURN_STARTED`.
4. `.../tests/unit/restart-resume/restart-notice.test.ts` (~line 101): ours uses `inputRowEvents(...)`; add `origin: "input"` to the `TURN_STARTED`.
5. `autobyteus-web/tests/e2e/runtime-switch-members-probe.mjs` (~line 160, `socketSend` and the talk helpers): ours (CRR-019) waits for a Team member's `AGENT_STATUS`
   `running` then `idle` in frame order (`memberTurnEnded`, `ended.overFrames`); the base (725 A3) has `socketSend` take `until.turnOf` and read the turn from the run-status feed
   (`openRunStatus`, `feed.subscribe`), and reads Org members through units. The two aim at the same thing from different sides. Read both and keep the one that is right under
   C-6 and C-8 (a member's turn end is its status on the root stream; `/ws/run-status` carries `lastActivityAt`), recording why. **RSM's Org cases (RSM-02/03/07) are
   autobyteus-711 (FU-006): do not fix them.** But 725 A3's "reads Org members through units" may make them pass or fail differently: report their status after the merge, as it is.

## Collisions that merge without a conflict and need a read

725 changed these files that the ticket also changed (the textual merge hid them; read what each drives against Part B's input rows and history frames):
`tests/unit/agent-execution/agent-run-input-preface.test.ts`, `agent-run-background-task-status.test.ts`, `agent-run-event-time.test.ts`,
`tests/unit/services/agent-streaming/agent-stream-handler.test.ts`, `tests/unit/run-history/projection/stopped-tool-call-read-back.test.ts`,
`tests/integration/run-history/codex-mcp-tool-args-projection.integration.test.ts`, `tests/e2e/run-history/run-projection-toolcalls-graphql.e2e.test.ts`,
`tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` (RC-13), `tests/e2e/agent-definitions/agent-package-definitions-live-refresh.e2e.test.ts`.
Also 725 changed, without the ticket: `agent-run-event-pipeline.test.ts`, `agent-segment-lifecycle-event-transformer.test.ts`, `lifecycle-status-event-transformer.test.ts`,
`application-agent-stream-subscription.test.ts`, `github-credential-proxy-runtime-shells.e2e.test.ts`, `os-file-event-probe` (test and helper). The pipeline and lifecycle tests
exercise the code Part B changed (the row step, the segment lifecycle, `agent-run-input-lifecycle`): they are the incoming tests that reach the ticket's files.

## The rerun plan (merged TESTING.md "Rerun by impact"): what is left to run

Run it once and record it. For 46 and 710 I ran it already, on `8cf669241c` (ticket tip `dab2ea9243` + base `cea3d26c5b`, no conflict), and those results stand:
both typechecks at baseline (server 925 in 291, web 85 in 35), `codegen:check`, `check:contract-dist`, the three web guards, the server build, the iOS demo build (271 operations),
the ticket's own 149 server unit files (1487 tests) and 152 web specs (137 files run, 1345 tests), the harness 52/52, the applications e2e (45 tests), `message-sender-built-server` 5/5,
the phone cases of the ticket, SDV-01…08, the full `delegated-launch-defaults-probe` (31 of 32; LRL-002 timed out once in the full run, passed alone and with LRL-001), and the base's
`application-listing-probe`. **725's changes are new since**, so:

1. **Cheap gates** on your new tree: both typechecks against their baselines (the server baseline changed on both sides before; it must equal the count), `codegen:check`,
   `check:contract-dist`, the case-ID spec, `pnpm test:conversation-order`.
2. **Tests of both:** the 14 files above that both sides changed, each run (the five resolved ones, and the nine that merged textually); the probe cases in
   `runtime-switch-members-probe` (RSM-01, 04, 05, 06 should pass; report RSM-02/03/07 as they are).
3. **Own tests that exercise an incoming file:** the ticket's own unit specs are cheap, run them all again (149 server unit files, the web specs) since 725 changed fixtures under them;
   plus the ticket's tests that build `TURN_STARTED` or input rows.
4. **Incoming tests that exercise a ticket file:** 725's pipeline, lifecycle and stream-handler tests (above), and `application-agent-stream-subscription.test.ts`.
5. **Step 5:** 725 changed `tests/helpers/os-file-event-probe.ts` (a helper used by the live-refresh and file-event tests). I read nothing else under `tests/setup` or
   `tests/e2e/helpers`; say if you find otherwise.
6. **Lists both sides add to:** no phone case IDs and no `released-migration-order.json` change in 725.

Everything else stands.

## Please include in your handoff

The plan you ran with results (the merge commit, the commit validated before it, the three sets, what each step reran, what stands), the product behavior your resolutions
decided (especially conflict 5), and RSM's and SDV's status. The code reviewer then checks the five hunks; API/E2E reruns what your merge reached.

## Not asked

No push, no release. After your merge, review and API/E2E, I rebuild my delivery branch on your tip, take the base once more if it moved, move the ticket folder to
`tickets/done/`, finalize and clean up. **Nothing else of 688 is planned.**
