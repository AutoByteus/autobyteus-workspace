# Handoff Summary — conversation-order-688 (autobyteus-688)

## Ticket-Level Summary

- **The ticket:** the founder asked why conversation-order bugs keep coming back. Part A (finalized on `personal`, `4b36098b6c`, 2026-12-01) added the test that every way of opening a conversation shows the same rows in the same order, and fixed two small things it found. Part B (this delivery, DR-002) removed the cause: a conversation is its run's own events, in the run's order, folded once by one builder, and the node sends the events.
- **State now:** Part B is **verified from the evidence and ready; its merge into `personal` is held by DEC-019** until the PM says the stable v1.5.15 is released. Nothing of Part B is pushed or merged. No release.
- **Rounds delivered:** Part A (DR-001, merged); Part B (DR-002, held). Part B is the last part (`solution-revision-record.md` plans no other). The ticket folder therefore moves to `tickets/done/` in the finalization commit, after the hold, not before.
- **Open follow-ups (the Solution Designer's file, `follow-ups.md`):** FU-001 and FU-002 (not urgent). FU-006 (urgent, sent): `runtime-switch-members-probe` RSM-02/03/07 fail on the base. By my own runs on the merged tree: FU-003 (SDV-06) passes now that autobyteus-696 landed, FU-004 (the delegated background-task gate) passes in autobyteus-701's version, FU-005 (`context-file-startup-recovery`) passes 4/4 after autobyteus-707. The Solution Designer decides their status; delivery edited none of these rows.
- **Not tested, said plainly:** `native-video-node` (the iOS app's native media UI tests against a real node, `docs/ios_mobile_access.md:67`; accepted untested scope, DEC-021). The live suites of DeepSeek, LM Studio and Grok live (DEC-017). The rendered or real check of DEC-009's browser focus (DEC-020). The runner-only release steps (signing, notarization, other operating systems, the server Docker job).
- **Compatibility, by DESIGN.md rule 9:** the stream and GraphQL contracts changed as a clean cut. The desktop app and every server node it connects must run the same release.

---

# Part A

## Summary Meta

- Ticket: `conversation-order-688` (Project Task `autobyteus-688`), Part A of two: a test that every way of opening a conversation shows the same rows in the same order, the run list's clock, one stored-window sentence, one inter-agent origin name, and the regression spec.
- Date: `2026-12-01`
- Classification: `task_size: Medium`, `architectural_risk: Low` (Part A). Part B is a later, Large/High package of the same ticket.
- Route: direct (implementation IR-001 → API/E2E API-REV-001 Pass 94% → delivery DR-001). Architecture review, source review and test-code review: `Not Applicable` for Part A.
- Current Status: `Verified from evidence; finalized on personal (Part A only); no release` (the commits are in `release-deployment-report.md`).
- Branch: `codex/conversation-order-688`, base `origin/personal` @ `373d9e42cd` (the beta.6 records); delivery merged `origin/personal` @ `a337db18e7` (28 commits of autobyteus-685 Rounds B and C, `eeaab8671b`) with no file changed by both sides and no build input. Part B continues in the same worktree and branch.
- The ticket folder stays at `tickets/in-progress/conversation-order-688/` (Part B remains), as autobyteus-685 did between rounds.

## Delivery Summary

- **A-1, the conversation order test (`d43e78a523`, `2486e69e5a`):** `test-support/conversation-order/`, run with `pnpm test:conversation-order` under `env -i`. One synthetic history (four shapes: 45 turns, the founder's hand-over, a 120-call turn, mixed notices/inter-agent/compaction) is played through the real node recorder, stored window, stream sequence and Team/Org adapters, and the real web handlers and feed builder, once for every way of opening a run. 33 cases. The founder's shape fails on `v1.5.15-beta.5` (the last row is a read's tool card, not the summary). Five known defects (F-2 ×2, F-3 ×2, F-4) are `it.fails` cases named with their finding and the Part B step that fixes each (DEC-008): they pass today and turn red when Part B removes the defect.
- **A-2, the run list's clock (`d3de59a341`):** a live frame moves a run's activity time in the run list to its own node time (`occurred_at`, `received_at`, or the newest `accepted_at` of an input state); a frame with none leaves it as it is. The viewer's clock is never used.
- **A-3 (`3e48a5379d`):** `agent_execution_architecture.md` says the stored window reads the runtime-switch segments, then `raw_traces_active.jsonl`.
- **F-1 / REQ-A5 (`6890c65051`):** a direct `send_message_to` delivery used a second origin name, `direct_inter_agent_delivery`, that no reader knows, so its sender was lost on reload. It now carries `inter_agent_delivery`. Traces stored before keep no sender (unchanged).
- **A-4, the regression spec (`e67eb1a274`):** `handOverReadingMemberLoad.spec.ts` merges with this ticket. The PM's word that beta.6 is out was given to the Solution Designer on 2026-12-01 (the hold is lifted), and the PM then answered that the beta.7 cut had not started, so Part A merges now.
- **Durable tests:** `MSP-688-1` (the founder's shape on the phone, in the phone probe), `MS-E2E-005` (built nodes: two standalone runs, the receiver on the scripted AGY CLI), the projector specs, the router and recorder unit tests.

## Verification Summary

- Verified from evidence by delivery. No user check is needed: AC-A1, AC-A2, AC-A3 and AC-A5 are directly proven; AC-A4's condition is met and its merge is the finalization.
- Key evidence (under `evidence/`):
  - AC-A1: `API/API-01-conversation-order.log` 33/33; `IMP-03-…` (the founder's case fails on beta.5 with `expected [ 'tool', null, 'run_bash', …(1) ] to deeply equal [ 'text', null, …(2) ]`, its precondition asserted first); `API/API-05-whole-phone-probe.log` 122/122; on the merged state `DEL-post-integration/DEL-03` 33/33 and `DEL-06` MSP-688-1 `Pass` (`storedHasEarlier: true`, `storedHoldsReading: false`, the last row the summary's reply after the 4 tool cards).
  - AC-A2: `IMP-01-…` (the new specs fail on the base source with the viewer's clock `2026-12-02T08:00Z` where the node's `2026-11-30T19:39Z` is expected); `DEL-04` (65 web spec files pass).
  - AC-A3: `API/API-04`, and my own read of `readChatRawTraces` (`memory-file-store.ts:166`).
  - AC-A5: `IMP-02-…` (the new case fails on the base writer: `expected 'direct_inter_agent_delivery' to be 'inter_agent_delivery'`); `API/API-03` and `DEL-05` (MS-E2E-005 `Pass`); the harness H-mixed E1-against-E2 case in `DEL-03`.
- Integrated state (`evidence/DEL-post-integration/`): both typechecks at baseline (web 85/35, server 969/298, the baseline the base moved); the harness 33/33; 65 web spec files (676 tests); the server `dist` rebuilt and the built-node suite 5/5; 142 server unit files (1205 tests); the phone bundle rebuilt and MSP-688-1, MSP-82, MSP-87 and MSP-684-1 `Pass`; hygiene and licensing consistent.
- Final confidence 94% (API-REV-001); no category below 92%.
- Secret Gate and artifact hygiene: see the release/deployment report.

## Residual Risks For The User

- **F-1's visible symptom is on a rare path.** A standalone-to-standalone send on one node already used `inter_agent_delivery` through `CrossRunMessageDelivery`. The direct post that F-1 changed is the router's last fallback (a sender with no collaboration context, such as a helper or application-owned run, or a receiver the cross-run route declines). It is proven by its unit test and the harness, and MS-E2E-005 guards the outcome on the common path; no built-node case drives the fallback itself.
- **Five known defects stay open as `it.fails` cases** (F-2, F-3, F-4): the harness proves them, and Part B removes them. They are not regressions of this ticket.
- **DEC-010's phone shapes are not all tested:** MSP-688-1 reads 4 tool calls, not the founder's 11, with 12 more turns pushing the reading turn out of the window.
- **Machine load.** Three delivery reruns started above the 40 rule (web specs at 47, server unit at 49, phone bundle build at 61); none has timing assertions. The phone probe and the built-node suite ran at 36–38.
- Electron's packaged window was not run; no Electron code changed.

## Follow-ups

`follow-ups.md` is the Solution Designer's and is unchanged by delivery; Part B's findings (F-2 to F-4, the audit) are its own scope.

## Release

- No release. Not asked for, and RELEASE.md's default is no release. The PM's beta.7 cut has not started and takes `personal` as it is. `release-notes.md` holds the user-facing note.

---

# Part B (DR-002)

## Summary Meta

- Ticket: `conversation-order-688` (Project Task `autobyteus-688`), Part B: one owner per fact, every agent conversation is its own run's events folded once. The founder approved the design on 2026-12-01 ("as long as you are following the design principle and make our architecture better, then it's automatically approved ... the ownership is extremely important").
- Date: `2026-12-03`
- Classification: `task_size: Large`, `architectural_risk: High`.
- Route: reviewed. Architecture review ARCH-REV-001…004 (Pass, score 9). Implementation IR-002…IR-013 (the steps, then Local Fixes). Source review rounds 1–14 (CRR-001…CRR-017; Pass, 9.4 of 10, no category below 9.2). API/E2E API-REV-002…API-REV-010 (Pass; findings F-API-2…F-API-11 all closed). Test-code review CRR-009, 010, 016, 018, 019 (Pass).
- Current Status: `Verified from evidence; merge into personal held (DEC-019); no release`.
- Branches: ticket branch `codex/conversation-order-688` at `a99c95bdff` (implementation's; reviewed through `e8e815dce2`, then DEC-021). Delivery branch `delivery/conversation-order-688-part-b` (reviewed tip + API/E2E's report and test commits + my docs sync + the base merge `39aba82481`); it is what finalizes.
- Base: Part A's finalization `fd23fe4326`. Merged into the ticket by implementation as delivery's Local Fix: `9a77fba5bc` (IR-010, 15 conflicts) and `f50a80e57e` (IR-013, 3 conflicts). Merged by delivery: `8b912c1ee4` (clean).

## Delivery Summary

- **What the product does now:**
  - A run's stored history reaches the screen one way: history frames inside the `/ws/agent` snapshot, folded by the same handlers as live frames. A reload, the phone and a live view are the same rows in the same order.
  - A Team or Org member shows from its own stream (`/ws/agent/<run>?root_kind=…&root_run_id=…`); root streams carry statuses, token usage and errors only.
  - The window is the newest whole turns holding at least 100 rows; scrolling up reads earlier whole turns (`agentRunHistoryPage`) into the same conversation, notices included.
  - Pending input (queued, held, forwarded) waits in a tray after the rows, so a message queued during a turn never splits it.
  - The run list's activity time comes from the node (`/ws/run-status`, C-8).
- **What it removed:** the three projection queries and three page queries, the peer `agentProjection` chain, 33 source files (the projection and its dedupe, the browse view, the member merge, the hydration services, the Team message processor). Code review measured +2,764/−6,559 lines over 218 source files; API/E2E rewrote 94 server e2e suites and 43 web probes to read history through the one read (DEC-014).
- **Decisions taken on the way** (`requirements-doc.md`): DEC-009 (browser focus follows the shown agent), DEC-011 (one owner of a tool row's card kind), DEC-012 (no delivery run event; the Team message processor removed), DEC-013 (one owner of the delivery envelope), DEC-014/015 (the one read, `beforeTurnId`), DEC-016 (a member open fails as a selection before its first snapshot), DEC-017 (live proof per runtime family), DEC-018 (a failed-start card relayed by the member's own stream), DEC-019 (the merge hold), DEC-020 (DEC-009's evidence).
- **Docs:** delivery fixed the passages the change made false in seven long-lived docs (`docs-sync-report.md` Part B).

## Verification Summary

- Verified from the evidence by delivery. No user check is needed. Nothing is marked for the user.
- The harness (Part A's test, now at full equality, no known-failure cases left) is 52/52 on the tree I verified (`evidence/DEL-post-integration-partb/DEL-B-08-harness.log`), as in implementation's IMP-28.
- Integration (three refreshes; the last by delivery, validated on `39aba82481`, rebuilt on the ticket tip `a99c95bdff` as `c37d226ce0` with the same tree but for DEC-021's two doc lines): both typechecks at baseline (web 85 in 35, server 927 in 292), the server build, the case-ID guard 16/16, the built-server suites the base's autobyteus-707 change reaches (7 passed files ungated; the three gated suites 21/21 with the scripted AGY CLI, among them `context-file-startup-recovery` 4/4), `delegated-launch-defaults-probe` 32/32. Details and the plan's four groups are in the release/deployment report.
- Delivery's own evidence request (API/E2E round 9, API-REV-010): the base's browser probes that reach rewritten surfaces pass on the merged tree (stop generation SGD-01…08, runtime switch RSW-01/02 and RSM-01/04/05/06, Team status TS-001…009, BTR-01, owner-scoped file reads, SDV-01…07).
- Confidence: Part B's API/E2E rounds carry no numeric score; the test review calls it high for the server, the web and the phone. Code review's last score is 9.4 of 10.
- Secret Gate: pass over the 80 ticket commits on the earlier delivery tree (`scripts/check_secrets.sh origin/personal..HEAD`); it runs again on the merged range before any push.

## Residual Risks For The User

- **The merge is a large change to how every conversation reaches the screen.** The PM's hold (DEC-019) is the right frame: it should soak in its own beta.
- **The iOS app's native media UI tests were not run** (`native-video-node`: native media playback and a Team's message references on a simulator or device). DEC-021 accepts this: Part B changes neither the node's media routes nor the native player, and a Team's message references come from the root-owned lists that Part B keeps (C-6). The phone web bundle was, in Chrome: the whole phone probe in round 3 (119 cases passing, the rest fixed and rerun in round 4), and MSP-21…23/32, MSP-85…88, MSP-685-1/2/3, MSP-124, MSP-688-1/2 on the merged tree.
- **DEC-009** (an unfocused member's `open_tab` no longer moves the browser panel) is proven by its spec only (DEC-020); no rendered or real check.
- **A failed-start card is live only** (DEC-018, ARCH-REV-004 N-4): a reopen does not show it.
- **The retry control after a failed earlier page, and the renewal after an expired cursor**, are covered by specs (`earlierHistory.spec.ts`, `agentRunStreamReconnection.spec.ts`, `AgentConversationFeed.spec.ts`), not in a browser (IMP-19).
- **A huge newest turn makes a large first screen** (DEC-004, measured on synthetic data only; the founder's data was not read).
- **Version mismatch:** an older desktop against this node, or the reverse, does not work (rule 9). The release notes say update both.
- **Four of delivery's own runs started above the load-40 rule** (server typecheck 62.7, web typecheck 67.4, the gated server e2e 47.2, the harness 62.7); the other runs started at 23–37. None of the four has a timing assertion, and each passed. API/E2E's round 9 recorded three starts above 40 (stop generation 53, runtime switch 79, runtime-switch-members 69, which it reran at 36); all passed.

## Follow-ups

`follow-ups.md` is the Solution Designer's; delivery added no row. Statuses on the merged tree are in the Ticket-Level Summary above.

## Release

- No release. Not asked for, and RELEASE.md's default is no release. DEC-019: Part B's merge waits for the PM's word that the stable v1.5.15 is released (planned about 2026-12-07); Part B then soaks in its own beta.
- `release-notes.md` holds the ticket-level note for the release that carries Part B.

## What Happens At The Hold's End

1. `git fetch`; merge the new `origin/personal` into the delivery branch. Conflicts in reviewed code or tests go to implementation as a Local Fix with the plan's groups, as twice before; a clean merge gets the plan run by delivery (the four groups, and the browser probes by name, not by import).
2. Move `tickets/in-progress/conversation-order-688` to `tickets/done/conversation-order-688` (Part B is the last part).
3. Secret Gate on `origin/personal..HEAD`; push the ticket branch with an explicit refspec; a `finalize/conversation-order-688-part-b` branch from `origin/personal`, `--no-ff` merge, Secret Gate again, push `HEAD:personal`; a finalization record commit; fast-forward the user's checkout.
4. Cleanup: remove the ticket worktree and the local `codex/conversation-order-688` branch after confirming nobody has uncommitted work there; the API/E2E worktree and branch and `base-688-sdv06-check` are API/E2E's, to remove with its word.
