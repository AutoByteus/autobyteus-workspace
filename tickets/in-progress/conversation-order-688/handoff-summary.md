# Handoff Summary — conversation-order-688 (autobyteus-688), Part A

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
