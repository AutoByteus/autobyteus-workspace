# Handoff Summary — conversation-order-688 (autobyteus-688)

## Ticket-Level Summary

- **The ticket:** the founder asked why conversation-order bugs keep coming back. Part A (finalized on `personal`, `4b36098b6c`, 2026-12-01) added the test that every way of opening a conversation shows the same rows in the same order, and fixed two small things it found. Part B (delivery DR-002 and DR-003) removed the cause: a conversation is its run's own events, in the run's order, folded once by one builder, and the node sends the events.
- **State now:** Part B is **verified from the evidence and finalized on `personal`** (DR-003); its merge commit and the push are in the Finalization Record at the end of `release-deployment-report.md`. The PM's hold (DEC-019, until the stable v1.5.15) was lifted by the founder himself (DEC-022). No release.
- **Rounds delivered:** Part A (DR-001, merged); Part B (DR-002 verified and held; DR-003 base refreshes 4 to 7 and finalization). Part B was the last part, so the ticket folder moved to `tickets/done/conversation-order-688/` in the finalization commit. Paths in the earlier documents that say `tickets/in-progress/conversation-order-688/` mean this folder.
- **Follow-ups (the Solution Designer's file, `follow-ups.md`; delivery edited none of the rows):** FU-001 and FU-002 (not urgent). By my own runs on the final tree: FU-003 (SDV-06) passes, with all of SDV-01…08, since autobyteus-696 landed; FU-004 (the delegated background-task gate) passes in autobyteus-701's version (API/E2E round 8); FU-006's cases pass now: RSM-01…07, the Org cases included, with autobyteus-725's version of the probe (I did not touch autobyteus-711); FU-005 (`context-file-startup-recovery`) passed 4/4 on my third-refresh tree after autobyteus-707, and the Solution Designer decides its status. Open and outside the ticket: FU-007 (urgent, sent; autobyteus-725 D3): `agy-actual-solution-designer-skill-org-probe` stops at its own precondition, the mounted skill's links now being under `references/`; it fails on the base too.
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
- Date: `2026-12-03` to `2026-12-04`
- Classification: `task_size: Large`, `architectural_risk: High`.
- Route: reviewed. Architecture review ARCH-REV-001…004 (Pass, score 9). Implementation IR-002…IR-016 (the steps, then Local Fixes and four base merges). Source review rounds 1–17 (CRR-001…CRR-024; Pass, 9.4 of 10, no category below 9.2). API/E2E API-REV-002…API-REV-013 (Pass; findings F-API-2…F-API-11 all closed). Test-code review CRR-009, 010, 016, 018, 019, 021, 023, 025 (Pass or Not Applicable).
- Current Status: `Verified from evidence; finalized on personal (DR-003); no release`.
- Branches: ticket branch `codex/conversation-order-688` (implementation's) reviewed through `989b2a3eee` (CRR-025). Delivery branch `delivery/conversation-order-688-part-b` = that tip + API/E2E's eleven report and test commits (cherry-picked, each patch-identical to the original) + my docs syncs and delivery documents; it is what finalizes. API/E2E's older runtime-switch-members change was not taken: 725's version of that probe is the one on the branch.
- Base: Part A's finalization `fd23fe4326`. Seven refreshes of `origin/personal`: `9a77fba5bc` (IR-010, 15 conflicts), `f50a80e57e` (IR-013, 3 conflicts), `8b912c1ee4` (delivery, clean), `c91d5ce471` (IR-014, 3 conflicts, one in production code: 695's turn origin in Part B's row step), `cea3d26c5b` (delivery, clean: autobyteus-46 and 710), `bade199959` (IR-015, 5 conflicts, test code: 725 Round A), `464bda0e9b` (IR-016, 3 conflicts, one in production source: the base's delegated work packet as saved conversation against Part B's recorder). The last one is the finalization base; the PM froze merges into `origin/personal` from implementation's merge until the push.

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
- Final tree (DR-003, `evidence/DEL-post-integration-partc/DEL-D-*`; code identical to implementation's merge `b730f7fbdf`, which three reviews and API/E2E round 12 cover): install; both typechecks at baseline (server 925 in 291, web 85 in 35); `codegen:check` and `check:contract-dist`; the harness 52/52; the server rebuilt; `message-sender-built-server` 5/5; `runtime-switch-native-built-server` 10/10 with its gate open (RS-10 is the base's delegated-work-packet case); SDV-01…08 Pass (SDV-06 included); RSM-01…07 Pass; SIR-001/002, LRL-001/002 Pass. The fifth refresh's plan (`DEL-C-*`) ran on the clean merge of the applications catalog and mcps.json: the demo build (271 operations), both guards, 149 server unit files, 137 web spec files, the applications e2e (45 tests), the phone cases (three peer cases failed in a long run and passed alone: the known order dependence), the whole `delegated-launch-defaults-probe` (31 of 32; LRL-002 timed out once on its wait for the Org's row and passed alone and with LRL-001, the code on that path being unchanged) and the base's `application-listing-probe`. Implementation's IMP-30 and IMP-31 carry the plans of refreshes 6 and 7, including a fresh-start build each.
- Secret Gate and hygiene: see the Finalization Record in `release-deployment-report.md`.

## Residual Risks For The User

- **The merge is a large change to how every conversation reaches the screen.** The PM wanted it to soak in its own beta (DEC-019); the founder lifted the hold himself (DEC-022), so it reaches users with the next release cut from `personal`.
- **The iOS app's native media UI tests were not run** (`native-video-node`: native media playback and a Team's message references on a simulator or device). DEC-021 accepts this: Part B changes neither the node's media routes nor the native player, and a Team's message references come from the root-owned lists that Part B keeps (C-6). The phone web bundle was, in Chrome: the whole phone probe in round 3 (119 cases passing, the rest fixed and rerun in round 4), and MSP-21…23/32, MSP-85…88, MSP-685-1/2/3, MSP-124, MSP-688-1/2 on the merged tree.
- **DEC-009** (an unfocused member's `open_tab` no longer moves the browser panel) is proven by its spec only (DEC-020); no rendered or real check.
- **A failed-start card is live only** (DEC-018, ARCH-REV-004 N-4): a reopen does not show it.
- **The retry control after a failed earlier page, and the renewal after an expired cursor**, are covered by specs (`earlierHistory.spec.ts`, `agentRunStreamReconnection.spec.ts`, `AgentConversationFeed.spec.ts`), not in a browser (IMP-19).
- **A huge newest turn makes a large first screen** (DEC-004, measured on synthetic data only; the founder's data was not read).
- **Version mismatch:** an older desktop against this node, or the reverse, does not work (rule 9). The release notes say update both.
- **Four of delivery's own runs started above the load-40 rule** (server typecheck 62.7, web typecheck 67.4, the gated server e2e 47.2, the harness 62.7); the other runs started at 23–37. None of the four has a timing assertion, and each passed. API/E2E's round 9 recorded three starts above 40 (stop generation 53, runtime switch 79, runtime-switch-members 69, which it reran at 36); all passed.

## Follow-ups

`follow-ups.md` is the Solution Designer's; delivery added no row. Their statuses are in the Ticket-Level Summary above.

## Release

- No release. Not asked for, and RELEASE.md's default is no release. The founder lifted the Part B merge hold (DEC-022); the PM cuts the next beta from `personal` as it decides.
- `release-notes.md` holds the ticket-level note for the release that carries Part B.

## What Happened At The Hold's End

1. The founder lifted the hold (DEC-022). Refreshes 4 to 7 followed; three of them went to implementation as Local Fixes because they conflicted with reviewed code or tests, each with a brief (`evidence/DEL-post-integration-partc/delivery-refresh-brief-4.md`, `-5.md`, `-6.md`) and the merged TESTING.md's rerun plan.
2. The base kept moving during review rounds, so the PM froze merges into `origin/personal` from implementation's last merge until the push.
3. The ticket folder moved to `tickets/done/conversation-order-688/`; the Secret Gate ran on the ticket range and on the merged state; the ticket branch was pushed; a `finalize/conversation-order-688-part-b` branch from `origin/personal` was merged `--no-ff` and pushed; the founder's checkout was fast-forwarded; the cleanup is in the Finalization Record.
